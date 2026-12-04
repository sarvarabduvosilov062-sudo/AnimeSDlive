import { NextResponse } from 'next/server';
import { getDb, initDb } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';

export async function POST(req, { params }) {
  try {
    const session = await getSessionUser();
    if (!session) {
      return NextResponse.json(
        { error: 'Izoh qoldirish uchun avval akkauntga kiring' },
        { status: 401 }
      );
    }

    await initDb();
    const { id } = await params;
    const animeId = Number(id);
    const { content, rating } = await req.json();
    const cleanContent = String(content || '').trim();
    const cleanRating = Math.round(Math.min(10, Math.max(1, Number(rating) || 9)));

    if (!cleanContent) {
      return NextResponse.json({ error: 'Izoh matni bo‘sh bo‘lmasin' }, { status: 400 });
    }
    if (cleanContent.length > 1000) {
      return NextResponse.json({ error: 'Izoh 1000 belgidan oshmasin' }, { status: 400 });
    }

    const db = getDb();
    const exists = await db.execute({ sql: 'SELECT id FROM animes WHERE id = ?', args: [animeId] });
    if (exists.rows.length === 0) {
      return NextResponse.json({ error: 'Anime topilmadi' }, { status: 404 });
    }

    const recent = await db.execute({
      sql: `SELECT id FROM comments WHERE anime_id = ? AND username = ?
            AND created_at > datetime('now', '-30 seconds')`,
      args: [animeId, session.username],
    });
    if (recent.rows.length > 0) {
      return NextResponse.json(
        { error: 'Juda tez yozyapsiz. Biroz kutib qayta urinib ko‘ring.' },
        { status: 429 }
      );
    }

    const ins = await db.execute({
      sql: `INSERT INTO comments (anime_id, user_id, username, rating, content)
            VALUES (?, ?, ?, ?, ?)`,
      args: [animeId, session.id || null, session.username, cleanRating, cleanContent],
    });

    await db.execute({
      sql: `UPDATE animes SET rating = (
              SELECT ROUND(AVG(rating), 1) FROM comments WHERE anime_id = ?
            ) WHERE id = ?`,
      args: [animeId, animeId],
    });

    return NextResponse.json({ id: Number(ins.lastInsertRowid), ok: true }, { status: 201 });
  } catch (err) {
    console.error('[comment POST]', err);
    return NextResponse.json({ error: 'Server xatoligi' }, { status: 500 });
  }
}
