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
    const { content, rating } = await req.json();
    const cleanContent = String(content || '').trim();
    const cleanRating = Math.min(10, Math.max(1, Number(rating ?? 9)));

    if (!cleanContent) {
      return NextResponse.json({ error: 'Izoh matni bo‘sh bo‘lmasin' }, { status: 400 });
    }

    const db = getDb();
    const ins = await db.execute({
      sql: `INSERT INTO comments (anime_id, user_id, username, rating, content)
            VALUES (?, ?, ?, ?, ?)`,
      args: [Number(id), session.id || null, session.username, cleanRating, cleanContent],
    });

    // O'rtacha reytingni yangilash
    const avgRes = await db.execute({
      sql: 'SELECT AVG(rating) as avg_rating FROM comments WHERE anime_id = ?',
      args: [Number(id)],
    });
    const avgVal = avgRes.rows[0]?.avg_rating;
    if (avgVal !== null && avgVal !== undefined) {
      await db.execute({
        sql: 'UPDATE animes SET rating = ? WHERE id = ?',
        args: [Number(Number(avgVal).toFixed(1)), Number(id)],
      });
    }

    return NextResponse.json({ id: Number(ins.lastInsertRowid), ok: true }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
