import { NextResponse } from 'next/server';
import { getDb, initDb, deleteAnimeCascade } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';

export async function GET(req, { params }) {
  try {
    await initDb();
    const { id } = await params;
    const animeId = Number(id);
    const db = getDb();

    const [animeRes, episodesRes, commentsRes] = await db.batch(
      [
        { sql: 'SELECT * FROM animes WHERE id = ?', args: [animeId] },
        {
          sql: 'SELECT * FROM episodes WHERE anime_id = ? ORDER BY episode_number ASC, id ASC',
          args: [animeId],
        },
        {
          sql: 'SELECT id, username, rating, content, created_at FROM comments WHERE anime_id = ? ORDER BY id DESC LIMIT 100',
          args: [animeId],
        },
      ],
      'read'
    );

    if (animeRes.rows.length === 0) {
      return NextResponse.json({ error: 'Anime topilmadi' }, { status: 404 });
    }

    return NextResponse.json({
      anime: animeRes.rows[0],
      episodes: episodesRes.rows,
      comments: commentsRes.rows,
    });
  } catch (err) {
    console.error('[anime GET]', err);
    return NextResponse.json({ error: 'Server xatoligi' }, { status: 500 });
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
    await deleteAnimeCascade(Number(id));
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[anime DELETE]', err);
    return NextResponse.json({ error: 'Server xatoligi' }, { status: 500 });
  }
}
