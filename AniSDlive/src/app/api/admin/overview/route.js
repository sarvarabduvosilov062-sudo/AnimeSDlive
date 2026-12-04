import { NextResponse } from 'next/server';
import { getDb, initDb } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';

export async function GET() {
  try {
    const session = await getSessionUser();
    if (!session || session.role !== 'admin') {
      return NextResponse.json({ error: 'Faqat admin ko‘ra oladi' }, { status: 403 });
    }

    await initDb();
    const [statsRes, usersRes, animesRes, commentsRes, requestsRes] = await getDb().batch(
      [
        `SELECT
           (SELECT COUNT(*) FROM users) AS usersCount,
           (SELECT COUNT(*) FROM animes) AS animesCount,
           (SELECT COUNT(*) FROM comments) AS commentsCount,
           (SELECT COALESCE(SUM(views), 0) FROM animes) AS totalViews`,
        'SELECT id, username, role, telegram_id, created_at FROM users ORDER BY id DESC LIMIT 100',
        `SELECT a.*, (SELECT COUNT(*) FROM episodes e WHERE e.anime_id = a.id) AS episode_count
         FROM animes a ORDER BY a.views DESC, a.id DESC`,
        'SELECT * FROM comments ORDER BY id DESC LIMIT 50',
        'SELECT * FROM anime_requests ORDER BY id DESC LIMIT 30',
      ],
      'read'
    );

    const s = statsRes.rows[0] || {};
    return NextResponse.json({
      stats: {
        usersCount: Number(s.usersCount || 0),
        animesCount: Number(s.animesCount || 0),
        commentsCount: Number(s.commentsCount || 0),
        totalViews: Number(s.totalViews || 0),
      },
      users: usersRes.rows,
      animes: animesRes.rows,
      comments: commentsRes.rows,
      requests: requestsRes.rows,
    });
  } catch (err) {
    console.error('[admin overview]', err);
    return NextResponse.json({ error: 'Server xatoligi' }, { status: 500 });
  }
}

export async function DELETE(req) {
  try {
    const session = await getSessionUser();
    if (!session || session.role !== 'admin') {
      return NextResponse.json({ error: 'Ruxsat yo‘q' }, { status: 403 });
    }
    const { searchParams } = new URL(req.url);
    const commentId = Number(searchParams.get('commentId'));
    if (commentId) {
      await initDb();
      await getDb().execute({ sql: 'DELETE FROM comments WHERE id = ?', args: [commentId] });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[admin delete comment]', err);
    return NextResponse.json({ error: 'Server xatoligi' }, { status: 500 });
  }
}
