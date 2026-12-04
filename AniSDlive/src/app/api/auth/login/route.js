import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { getDb, initDb } from '@/lib/db';
import { getAdminCredentials, safeEqual, setSessionCookie } from '@/lib/auth';

const INVALID = 'Username yoki parol noto‘g‘ri';

export async function POST(req) {
  try {
    const { username, password } = await req.json();
    const cleanUser = String(username || '').trim();
    const cleanPass = String(password || '');

    if (!cleanUser || !cleanPass) {
      return NextResponse.json({ error: 'Username va parolni kiriting' }, { status: 400 });
    }

    const admin = getAdminCredentials();
    if (admin && safeEqual(cleanUser, admin.username) && safeEqual(cleanPass, admin.password)) {
      const adminSession = { id: 0, username: admin.username, role: 'admin' };
      return setSessionCookie(NextResponse.json({ user: adminSession }), adminSession);
    }

    await initDb();
    const db = getDb();
    const found = await db.execute({
      sql: 'SELECT id, username, password_hash, role FROM users WHERE username = ?',
      args: [cleanUser.toLowerCase()],
    });

    const row = found.rows[0];
    const ok = row ? await bcrypt.compare(cleanPass, row.password_hash) : false;
    if (!ok) {
      return NextResponse.json({ error: INVALID }, { status: 401 });
    }

    const user = { id: Number(row.id), username: row.username, role: row.role || 'user' };
    return setSessionCookie(NextResponse.json({ user }), user);
  } catch (err) {
    console.error('[login]', err);
    return NextResponse.json({ error: 'Server xatoligi' }, { status: 500 });
  }
}
