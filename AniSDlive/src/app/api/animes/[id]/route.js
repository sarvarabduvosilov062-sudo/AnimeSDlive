import { NextResponse } from 'next/server';
import { getDb, initDb } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';

export async function GET(req, { params }) {
  try {
    await initDb();
    const { id } = await params;
    const db = getDb();

    const animeRes = await db.execute({
      sql: 'SELECT * FROM animes WHERE id = ?',
      args: [Number(id)],
    });

    if (animeRes.rows.length === 0) {
      return NextResponse.json({ error: 'Anime topilmadi' }, { status: 404 });
    }

    // Ko'rishlar sonini +1 oshirish
    await db.execute({
      sql: 'UPDATE animes SET views = views + 1 WHERE id = ?',
      args: [Number(id)],
    });

    const updatedAnime = await db.execute({
      sql: 'SELECT * FROM animes WHERE id = ?',
      args: [Number(id)],
    });

    const episodesRes = await db.execute({
      sql: 'SELECT * FROM episodes WHERE anime_id = ? ORDER BY episode_number ASC, id ASC',
      args: [Number(id)],
    });

    const commentsRes = await db.execute({
      sql: 'SELECT * FROM comments WHERE anime_id = ? ORDER BY id DESC',
      args: [Number(id)],
    });

    return NextResponse.json({
      anime: updatedAnime.rows[0],
      episodes: episodesRes.rows,
      comments: commentsRes.rows,
    });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE(req, { params }) {
  try {
    const session = await getSessionUser();
    if (!session || session.role !== 'admin') {
      return NextResponse.json({ error: 'Ruxsat yo‘q' }, { status: 403 });
    }
    await initDb();
    const { id } = await params;
    const db = getDb();
    await db.execute({
      sql: 'DELETE FROM animes WHERE id = ?',
      args: [Number(id)],
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
