import { NextResponse } from 'next/server';
import { getDb, initDb } from '@/lib/db';

export async function POST(req, { params }) {
  try {
    await initDb();
    const { id } = await params;
    const animeId = Number(id);
    const cookieName = `viewed_${animeId}`;

    if (req.cookies.get(cookieName)) {
      return NextResponse.json({ ok: true, counted: false });
    }

    await getDb().execute({
      sql: 'UPDATE animes SET views = views + 1 WHERE id = ?',
      args: [animeId],
    });

    const res = NextResponse.json({ ok: true, counted: true });
    res.cookies.set(cookieName, '1', {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 6,
    });
    return res;
  } catch (err) {
    console.error('[anime view]', err);
    return NextResponse.json({ error: 'Server xatoligi' }, { status: 500 });
  }
}
