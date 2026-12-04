import { NextResponse } from 'next/server';
import { getDb, initDb, normalizeArchiveEmbedUrl } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';

export async function GET(req) {
  try {
    await initDb();
    const { searchParams } = new URL(req.url);
    const q = (searchParams.get('q') || '').trim().toLowerCase();
    const code = (searchParams.get('code') || '').trim().toLowerCase();
    const genre = (searchParams.get('genre') || '').trim();
    const sort = (searchParams.get('sort') || 'new').trim();

    const db = getDb();
    let sql = 'SELECT * FROM animes WHERE 1=1';
    const args = [];

    if (code) {
      sql += ' AND LOWER(code) = ?';
      args.push(code);
    }
    if (q) {
      sql += ' AND (LOWER(title) LIKE ? OR LOWER(code) LIKE ? OR LOWER(genre) LIKE ?)';
      args.push(`%${q}%`, `%${q}%`, `%${q}%`);
    }
    if (genre && genre !== 'All') {
      sql += ' AND LOWER(genre) = LOWER(?)';
      args.push(genre);
    }

    if (sort === 'views') {
      sql += ' ORDER BY views DESC, rating DESC';
    } else if (sort === 'rating') {
      sql += ' ORDER BY rating DESC, views DESC';
    } else {
      sql += ' ORDER BY id DESC';
    }

    const res = await db.execute({ sql, args });
    return NextResponse.json({ animes: res.rows });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(req) {
  try {
    const session = await getSessionUser();
    if (!session || session.role !== 'admin') {
      return NextResponse.json({ error: 'Faqat admin anime qo‘sha oladi' }, { status: 403 });
    }

    await initDb();
    const body = await req.json();
    const code = String(body.code || '').trim();
    const title = String(body.title || '').trim();
    const posterUrl = String(body.poster_url || '').trim();
    const genre = String(body.genre || 'Action').trim();
    const releaseYear = Number(body.release_year || 2026);
    const rating = Math.min(10, Math.max(0, Number(body.rating ?? 8.5)));
    const description = String(body.description || '').trim();

    if (!code || !title || !posterUrl || !description) {
      return NextResponse.json(
        { error: 'Kod, nom, poster rasm havolasi va tavsif majburiy' },
        { status: 400 }
      );
    }

    const db = getDb();
    const ins = await db.execute({
      sql: `INSERT INTO animes (code, title, poster_url, genre, release_year, rating, description)
            VALUES (?, ?, ?, ?, ?, ?, ?)`,
      args: [code, title, posterUrl, genre, releaseYear, rating, description],
    });

    const animeId = Number(ins.lastInsertRowid);

    // Agar boshlang'ich qism (episode) ham yuborilgan bo'lsa, qo'shib qo'yadi
    if (body.episode_embed_url) {
      const embedUrl = normalizeArchiveEmbedUrl(body.episode_embed_url);
      if (embedUrl) {
        await db.execute({
          sql: `INSERT INTO episodes (anime_id, episode_number, title, embed_url)
                VALUES (?, ?, ?, ?)`,
          args: [
            animeId,
            Number(body.episode_number || 1),
            String(body.episode_title || '1-qism').trim(),
            embedUrl,
          ],
        });
      }
    }

    return NextResponse.json({ id: animeId, ok: true }, { status: 201 });
  } catch (err) {
    if (String(err.message || '').includes('UNIQUE')) {
      return NextResponse.json({ error: 'Bu anime kodi allaqachon mavjud' }, { status: 409 });
    }
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
