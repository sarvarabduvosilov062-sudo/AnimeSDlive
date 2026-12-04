import 'dotenv/config';
import { Telegraf, Markup } from 'telegraf';
import { createClient } from '@libsql/client';

const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const CHANNEL = process.env.TELEGRAM_CHANNEL || '@AniSDlive';
const CHANNEL_URL = process.env.TELEGRAM_CHANNEL_URL || 'https://t.me/AniSDlive';
const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'https://anisdlive.vercel.app';
const IG_HANDLE = process.env.NEXT_PUBLIC_INSTAGRAM || '@justlsarvar';
const TG_HANDLE = process.env.NEXT_PUBLIC_TELEGRAM || '@abduvosilovs';
const ADMIN_USERNAME = (process.env.ADMIN_USERNAME || 'anisd_admin').trim();

if (!BOT_TOKEN) {
  console.error('XATO: .env faylda TELEGRAM_BOT_TOKEN ko‘rsatilmagan!');
  process.exit(1);
}

const db = createClient({
  url: process.env.TURSO_DATABASE_URL,
  authToken: process.env.TURSO_AUTH_TOKEN,
});

const bot = new Telegraf(BOT_TOKEN);

// Majburiy obuna tekshiruvi (@AniSDlive)
async function isSubscribed(ctx) {
  try {
    const userId = ctx.from?.id;
    if (!userId) return false;
    const member = await ctx.telegram.getChatMember(CHANNEL, userId);
    return ['member', 'administrator', 'creator'].includes(member.status);
  } catch {
    return false;
  }
}

async function requireSubscription(ctx) {
  const ok = await isSubscribed(ctx);
  if (ok) return true;

  await ctx.reply(
    `🔒 <b>AniSDlive</b> botidan va Mini App’dan foydalanish uchun avval rasmiy kanalimizga obuna bo‘ling:\n\n👉 ${CHANNEL}`,
    {
      parse_mode: 'HTML',
      ...Markup.inlineKeyboard([
        [Markup.button.url('📢 Kanalga obuna bo‘lish', CHANNEL_URL)],
        [Markup.button.callback('✅ Obunani tekshirish', 'check_sub')],
      ]),
    }
  );
  return false;
}

function mainMenuKeyboard() {
  return Markup.keyboard([
    [Markup.button.webApp('✨ AniSDlive Mini App', APP_URL)],
    ['🔢 Kod orqali topish', '🔎 Nom bo‘yicha qidirish'],
    ['🔥 Eng ko‘p ko‘rilganlar', '🆕 Yangi animelar'],
    ['🎭 Janrlar', '🎲 Tasodifiy anime'],
    ['📢 Kanal (@AniSDlive)', '❓ Yordam'],
  ]).resize();
}

async function sendAnimeCard(ctx, anime) {
  const epsRes = await db.execute({
    sql: 'SELECT episode_number, title, embed_url FROM episodes WHERE anime_id = ? ORDER BY episode_number ASC',
    args: [anime.id],
  });

  await db.execute({
    sql: 'UPDATE animes SET views = views + 1 WHERE id = ?',
    args: [anime.id],
  });

  const epLines =
    epsRes.rows.length > 0
      ? epsRes.rows
          .slice(0, 10)
          .map((e) => `• ${e.episode_number}-qism (${e.title}): <a href="${e.embed_url}">Pleyer</a>`)
          .join('\n')
      : 'Hozircha qismlar qo‘shilmagan.';

  const caption =
    `🎬 <b>${anime.title}</b>\n` +
    `🔢 Kod: <code>${anime.code}</code>\n` +
    `🎭 Janr: ${anime.genre} (${anime.release_year || 2026})\n` +
    `⭐ IMDb Reyting: <b>${Number(anime.rating || 0).toFixed(1)}/10</b>\n` +
    `👁 Ko‘rishlar: <b>${Number(anime.views || 0) + 1}</b>\n\n` +
    `📝 ${anime.description}\n\n` +
    `📺 <b>Qismlar:</b>\n${epLines}`;

  const buttons = [
    [Markup.button.webApp('🌐 Sayt / Pleyerda ochish', `${APP_URL}/anime/${anime.id}`)],
  ];

  try {
    await ctx.replyWithPhoto(anime.poster_url, {
      caption,
      parse_mode: 'HTML',
      ...Markup.inlineKeyboard(buttons),
    });
  } catch {
    await ctx.reply(caption, {
      parse_mode: 'HTML',
      ...Markup.inlineKeyboard(buttons),
    });
  }
}

// /start
bot.start(async (ctx) => {
  const sub = await requireSubscription(ctx);
  if (!sub) return;

  await ctx.reply(
    `👋 Xush kelibsiz, <b>${ctx.from.first_name || 'do‘st'}</b>!\n\n` +
      `<b>AniSDlive</b> — iOS 27 Liquid Glass uslubidagi anime sayti, Mini App va qidiruv boti.\n` +
      `Anime kodi (masalan: <code>101</code>) yoki nomini yozib darrov toping!`,
    { parse_mode: 'HTML', ...mainMenuKeyboard() }
  );
});

bot.action('check_sub', async (ctx) => {
  const ok = await isSubscribed(ctx);
  if (!ok) {
    await ctx.answerCbQuery('Hali kanalga obuna bo‘lmagansiz!', { show_alert: true });
    return;
  }
  await ctx.answerCbQuery('Obuna tasdiqlandi!');
  await ctx.reply('✅ Rahmat! Obuna tasdiqlandi. Endi AniSDlive’dan foydalanishingiz mumkin.', mainMenuKeyboard());
});

// /help
bot.command('help', async (ctx) => {
  if (!(await requireSubscription(ctx))) return;
  await ctx.reply(
    `📖 <b>AniSDlive Botdan Foydalanish Qo‘llanmasi</b>\n\n` +
      `1️⃣ <b>Kod orqali topish:</b> <code>/code 101</code> deb yozing yoki shunchaki kod raqamini yuboring.\n` +
      `2️⃣ <b>Nom orqali qidirish:</b> <code>/search Naruto</code> deb yozing yoki anime nomini kiriting.\n` +
      `3️⃣ <b>Top / Yangi:</b> <code>/top</code> — eng ko‘p ko‘rilganlar, <code>/latest</code> — yangilari.\n` +
      `4️⃣ <b>Mini App:</b> <code>/webapp</code> orqali shaffof saytni ochib, izoh va reyting qoldiring.\n` +
      `5️⃣ <b>Kanal:</b> <code>/channel</code> — rasmiy ${CHANNEL} kanaliga o‘tish.`,
    { parse_mode: 'HTML' }
  );
});

// /channel
bot.command('channel', async (ctx) => {
  await ctx.reply(
    `📢 <b>AniSDlive Rasmiy Anime Kanali</b>\n\nYangi animelar, kodlar va e’lonlar: ${CHANNEL}`,
    {
      parse_mode: 'HTML',
      ...Markup.inlineKeyboard([[Markup.button.url('📢 Kanalga kirish', CHANNEL_URL)]]),
    }
  );
});

// /webapp
bot.command('webapp', async (ctx) => {
  if (!(await requireSubscription(ctx))) return;
  await ctx.reply(
    '✨ <b>AniSDlive Mini App</b>ni oching:',
    {
      parse_mode: 'HTML',
      ...Markup.inlineKeyboard([[Markup.button.webApp('🚀 AniSDlive Ochish', APP_URL)]]),
    }
  );
});

// /code <kod>
bot.command('code', async (ctx) => {
  if (!(await requireSubscription(ctx))) return;
  const code = ctx.message.text.split(' ').slice(1).join(' ').trim();
  if (!code) {
    return ctx.reply('🔢 Kod kiriting. Masalan: <code>/code 101</code>', { parse_mode: 'HTML' });
  }
  const res = await db.execute({
    sql: 'SELECT * FROM animes WHERE LOWER(code) = LOWER(?) LIMIT 1',
    args: [code],
  });
  if (res.rows.length === 0) {
    return ctx.reply(`❌ <code>${code}</code> kodi bo‘yicha anime topilmadi.`, { parse_mode: 'HTML' });
  }
  await sendAnimeCard(ctx, res.rows[0]);
});

// /search <nom>
bot.command('search', async (ctx) => {
  if (!(await requireSubscription(ctx))) return;
  const q = ctx.message.text.split(' ').slice(1).join(' ').trim();
  if (!q) {
    return ctx.reply('🔎 Qidirish uchun nom yozing. Masalan: <code>/search Solo</code>', { parse_mode: 'HTML' });
  }
  const res = await db.execute({
    sql: 'SELECT * FROM animes WHERE LOWER(title) LIKE LOWER(?) ORDER BY views DESC LIMIT 8',
    args: [`%${q}%`],
  });
  if (res.rows.length === 0) {
    return ctx.reply(`❌ "<b>${q}</b>" bo‘yicha hech narsa topilmadi.`, { parse_mode: 'HTML' });
  }
  for (const anime of res.rows) {
    await sendAnimeCard(ctx, anime);
  }
});

// /top
bot.command('top', async (ctx) => {
  if (!(await requireSubscription(ctx))) return;
  const res = await db.execute('SELECT * FROM animes ORDER BY views DESC, rating DESC LIMIT 10');
  if (res.rows.length === 0) {
    return ctx.reply('Hozircha bazada animelar yo‘q.');
  }
  const list = res.rows
    .map((a, i) => `${i + 1}. <b>${a.title}</b> — Kod: <code>${a.code}</code> • 👁 ${a.views} • ⭐ ${Number(a.rating || 0).toFixed(1)}`)
    .join('\n');
  await ctx.reply(`🔥 <b>Eng ko‘p ko‘rilgan animelar:</b>\n\n${list}`, { parse_mode: 'HTML' });
});

// /latest
bot.command('latest', async (ctx) => {
  if (!(await requireSubscription(ctx))) return;
  const res = await db.execute('SELECT * FROM animes ORDER BY id DESC LIMIT 10');
  if (res.rows.length === 0) {
    return ctx.reply('Hozircha yangi animelar yo‘q.');
  }
  const list = res.rows
    .map((a, i) => `${i + 1}. <b>${a.title}</b> — Kod: <code>${a.code}</code> (${a.genre})`)
    .join('\n');
  await ctx.reply(`🆕 <b>So‘nggi qo‘shilgan animelar:</b>\n\n${list}`, { parse_mode: 'HTML' });
});

// /genres
bot.command('genres', async (ctx) => {
  if (!(await requireSubscription(ctx))) return;
  const res = await db.execute('SELECT DISTINCT genre FROM animes');
  const genres = res.rows.map((r) => r.genre).filter(Boolean);
  if (genres.length === 0) {
    return ctx.reply('Hozircha janrlar mavjud emas.');
  }
  await ctx.reply(
    '🎭 <b>Janrni tanlang:</b>',
    {
      parse_mode: 'HTML',
      ...Markup.inlineKeyboard(
        genres.map((g) => [Markup.button.callback(g, `genre_${g}`)])
      ),
    }
  );
});

bot.action(/^genre_(.+)$/, async (ctx) => {
  const g = ctx.match[1];
  const res = await db.execute({
    sql: 'SELECT * FROM animes WHERE LOWER(genre) = LOWER(?) ORDER BY views DESC LIMIT 5',
    args: [g],
  });
  await ctx.answerCbQuery();
  for (const anime of res.rows) {
    await sendAnimeCard(ctx, anime);
  }
});

// /random
bot.command('random', async (ctx) => {
  if (!(await requireSubscription(ctx))) return;
  const res = await db.execute('SELECT * FROM animes ORDER BY RANDOM() LIMIT 1');
  if (res.rows.length === 0) {
    return ctx.reply('Hozircha tasodifiy anime tanlash uchun baza bo‘sh.');
  }
  await sendAnimeCard(ctx, res.rows[0]);
});

// /profile
bot.command('profile', async (ctx) => {
  if (!(await requireSubscription(ctx))) return;
  const tgId = String(ctx.from.id);
  await ctx.reply(
    `👤 <b>Sizning Telegram Profilingiz</b>\n\n` +
      `• Ism: ${ctx.from.first_name || '—'}\n` +
      `• Username: ${ctx.from.username ? '@' + ctx.from.username : '—'}\n` +
      `• Telegram ID: <code>${tgId}</code>`,
    { parse_mode: 'HTML' }
  );
});

// /favorites
bot.command('favorites', async (ctx) => {
  if (!(await requireSubscription(ctx))) return;
  await ctx.reply(
    '⭐ Sevimli animelarni saqlash va izoh qoldirish uchun <b>AniSDlive Mini App</b>ni oching:',
    {
      parse_mode: 'HTML',
      ...Markup.inlineKeyboard([[Markup.button.webApp('✨ Mini App’ni ochish', APP_URL)]]),
    }
  );
});

// /request <anime nomi>
bot.command('request', async (ctx) => {
  if (!(await requireSubscription(ctx))) return;
  const animeName = ctx.message.text.split(' ').slice(1).join(' ').trim();
  if (!animeName) {
    return ctx.reply('📩 Qaysi animeni qo‘shishni xohlaysiz? Masalan: <code>/request Demon Slayer</code>', {
      parse_mode: 'HTML',
    });
  }
  await db.execute({
    sql: 'INSERT INTO anime_requests (requester, anime_name) VALUES (?, ?)',
    args: [ctx.from.username ? '@' + ctx.from.username : String(ctx.from.id), animeName],
  });
  await ctx.reply(`✅ "<b>${animeName}</b>" bo‘yicha so‘rovingiz adminga yuborildi!`, { parse_mode: 'HTML' });
});

// /support
bot.command('support', async (ctx) => {
  await ctx.reply(
    `🛠️ <b>Qo‘llab-quvvatlash va Aloqa</b>\n\n` +
      `• Kanal: ${CHANNEL}\n` +
      `• Telegram: ${TG_HANDLE}\n` +
      `• Instagram: ${IG_HANDLE}`,
    { parse_mode: 'HTML' }
  );
});

// /stats (admin uchun tezkor statistika)
bot.command('stats', async (ctx) => {
  const aRes = await db.execute('SELECT COUNT(*) as cnt, COALESCE(SUM(views),0) as v FROM animes');
  const uRes = await db.execute('SELECT COUNT(*) as cnt FROM users');
  await ctx.reply(
    `📊 <b>AniSDlive Statistika</b>\n\n` +
      `• Animelar soni: <b>${aRes.rows[0]?.cnt || 0}</b>\n` +
      `• Jami ko‘rishlar: <b>${aRes.rows[0]?.v || 0}</b>\n` +
      `• Sayt foydalanuvchilari: <b>${uRes.rows[0]?.cnt || 0}</b>\n` +
      `• Admin username: <code>${ADMIN_USERNAME}</code>`,
    { parse_mode: 'HTML' }
  );
});

// Oddiy matn yoki kod yuborilganda
bot.on('text', async (ctx) => {
  const text = ctx.message.text.trim();
  if (text.startsWith('/')) return;

  if (text === '🔢 Kod orqali topish') {
    return ctx.reply('Anime kodini yuboring (masalan: <code>101</code>):', { parse_mode: 'HTML' });
  }
  if (text === '🔎 Nom bo‘yicha qidirish') {
    return ctx.reply('Anime nomini yuboring:', { parse_mode: 'HTML' });
  }
  if (text === '🔥 Eng ko‘p ko‘rilganlar') {
    return ctx.telegram.sendMessage(ctx.chat.id, 'Top ro‘yxat uchun /top buyrug‘ini bosing.');
  }
  if (text === '🆕 Yangi animelar') {
    return ctx.telegram.sendMessage(ctx.chat.id, 'Yangi animelar uchun /latest buyrug‘ini bosing.');
  }
  if (text === '🎭 Janrlar') {
    return ctx.telegram.sendMessage(ctx.chat.id, 'Janrlar uchun /genres buyrug‘ini bosing.');
  }
  if (text === '🎲 Tasodifiy anime') {
    const res = await db.execute('SELECT * FROM animes ORDER BY RANDOM() LIMIT 1');
    if (res.rows.length > 0) return sendAnimeCard(ctx, res.rows[0]);
    return ctx.reply('Hozircha baza bo‘sh.');
  }
  if (text === '📢 Kanal (@AniSDlive)') {
    return ctx.reply(`📢 Rasmiy kanal: ${CHANNEL_URL}`);
  }
  if (text === '❓ Yordam') {
    return ctx.reply('Qo‘llanma uchun /help buyrug‘ini bosing.');
  }

  if (!(await requireSubscription(ctx))) return;

  // Avval aniq kod bo'yicha tekshiramiz
  const byCode = await db.execute({
    sql: 'SELECT * FROM animes WHERE LOWER(code) = LOWER(?) LIMIT 1',
    args: [text],
  });
  if (byCode.rows.length > 0) {
    return sendAnimeCard(ctx, byCode.rows[0]);
  }

  // Keyin nom bo'yicha qidiramiz
  const byTitle = await db.execute({
    sql: 'SELECT * FROM animes WHERE LOWER(title) LIKE LOWER(?) ORDER BY views DESC LIMIT 5',
    args: [`%${text}%`],
  });

  if (byTitle.rows.length === 0) {
    return ctx.reply(
      `❌ "<b>${text}</b>" bo‘yicha kod yoki anime topilmadi.\nBoshqa nom yoki kod yozib ko‘ring, yoki <code>/request ${text}</code> orqali so‘rov yuboring.`,
      { parse_mode: 'HTML' }
    );
  }

  for (const anime of byTitle.rows) {
    await sendAnimeCard(ctx, anime);
  }
});

bot.launch().then(() => {
  console.log('AniSDlive Telegram Bot ishga tushdi!');
});

process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));
