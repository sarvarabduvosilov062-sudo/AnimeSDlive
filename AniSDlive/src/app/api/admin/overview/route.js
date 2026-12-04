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
    const db = getDb();

    const usersRes = await db.execute(
      'SELECT id, username, role, telegram_id, created_at FROM users ORDER BY id DESC'
    );
    const animesRes = await db.execute('SELECT * FROM animes ORDER BY views DESC, id DESC');
    const commentsRes = await db.execute('SELECT * FROM comments ORDER BY id DESC LIMIT 50');
    const requestsRes = await db.execute('SELECT * FROM anime_requests ORDER BY id DESC LIMIT 30');

    const totalViews = animesRes.rows.reduce((acc, a) => acc + Number(a.views || 0), 0);

    return NextResponse.json({
      stats: {
        usersCount: usersRes.rows.length,
        animesCount: animesRes.rows.length,
        commentsCount: commentsRes.rows.length,
        totalViews,
      },
      users: usersRes.rows,
      animes: animesRes.rows,
      comments: commentsRes.rows,
      requests: requestsRes.rows,
    });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE(req) {
  try {
    const session = await getSessionUser();
    if (!session || session.role !== 'admin') {
      return NextResponse.json({ error: 'Ruxsat yo‘q' }, { status: 403 });
    }
    const { searchParams } = new URL(req.url);
    const commentId = searchParams.get('commentId');
    if (commentId) {
      await initDb();
      const db = getDb();
      await db.execute({ sql: 'DELETE FROM comments WHERE id = ?', args: [Number(commentId)] });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
