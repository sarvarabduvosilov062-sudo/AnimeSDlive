import { NextResponse } from 'next/server';
import { getDb, initDb, normalizeArchiveEmbedUrl, isHttpUrl } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';

export async function GET(req) {
  try {
    await initDb();
    const { searchParams } = new URL(req.url);
    const q = (searchParams.get('q') || '').trim().toLowerCase().slice(0, 80);
    const code = (searchParams.get('code') || '').trim().toLowerCase();
    const genre = (searchParams.get('genre') || '').trim();
    const sort = (searchParams.get('sort') || 'new').trim();

    let sql = `SELECT a.*, (SELECT COUNT(*) FROM episodes e WHERE e.anime_id = a.id) AS episode_count
               FROM animes a WHERE 1=1`;
    const args = [];

    if (code) {
      sql += ' AND LOWER(a.code) = ?';
      args.push(code);
    }
    if (q) {
      sql += ' AND (LOWER(a.title) LIKE ? OR LOWER(a.code) LIKE ? OR LOWER(a.genre) LIKE ?)';
      args.push(`%${q}%`, `%${q}%`, `%${q}%`);
    }
    if (genre && genre !== 'All') {
      sql += ' AND LOWER(a.genre) LIKE LOWER(?)';
      args.push(`%${genre}%`);
    }

    if (sort === 'views') sql += ' ORDER BY a.views DESC, a.rating DESC';
    else if (sort === 'rating') sql += ' ORDER BY a.rating DESC, a.views DESC';
    else sql += ' ORDER BY a.id DESC';

    const res = await getDb().execute({ sql, args });
    return NextResponse.json({ animes: res.rows });
  } catch (err) {
    console.error('[animes GET]', err);
    return NextResponse.json({ error: 'Server xatoligi', animes: [] }, { status: 500 });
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
    const genre = String(body.genre || 'Action').trim() || 'Action';
    const releaseYear = Number(body.release_year) || new Date().getFullYear();
    const rating = Math.min(10, Math.max(0, Number(body.rating ?? 8.5) || 0));
    const description = String(body.description || '').trim();

    if (!code || !title || !posterUrl || !description) {
      return NextResponse.json(
        { error: 'Kod, nom, poster rasm havolasi va tavsif majburiy' },
        { status: 400 }
      );
    }
    if (!isHttpUrl(posterUrl)) {
      return NextResponse.json({ error: 'Poster havolasi https:// bilan boshlansin' }, { status: 400 });
    }

    const db = getDb();
    const ins = await db.execute({
      sql: `INSERT INTO animes (code, title, poster_url, genre, release_year, rating, description)
            VALUES (?, ?, ?, ?, ?, ?, ?)`,
      args: [code, title, posterUrl, genre, releaseYear, rating, description],
    });
    const animeId = Number(ins.lastInsertRowid);

    if (body.episode_embed_url) {
      const embedUrl = normalizeArchiveEmbedUrl(body.episode_embed_url);
      if (embedUrl) {
        await db.execute({
          sql: `INSERT INTO episodes (anime_id, episode_number, title, embed_url) VALUES (?, ?, ?, ?)`,
          args: [
            animeId,
            Number(body.episode_number) || 1,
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
    console.error('[animes POST]', err);
    return NextResponse.json({ error: 'Server xatoligi' }, { status: 500 });
  }
}
