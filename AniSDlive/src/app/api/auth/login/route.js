import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { getDb, initDb } from '@/lib/db';
import { signSession, COOKIE_NAME } from '@/lib/auth';

export async function POST(req) {
  try {
    await initDb();
    const { username, password } = await req.json();

    const cleanUser = String(username || '').trim();
    const cleanPass = String(password || '');

    if (!cleanUser || !cleanPass) {
      return NextResponse.json(
        { error: 'Username va parolni kiriting' },
        { status: 400 }
      );
    }

    // Alohida Admin Username va Parol tekshiruvi
    const adminUser = (process.env.ADMIN_USERNAME || 'anisd_admin').trim();
    const adminPass = process.env.ADMIN_PASSWORD || 'AniSD2026#AdminPass';

    if (cleanUser === adminUser && cleanPass === adminPass) {
      const adminSession = {
        id: 0,
        username: adminUser,
        role: 'admin',
      };
      const token = signSession(adminSession);
      const res = NextResponse.json({ user: adminSession });
      res.cookies.set(COOKIE_NAME, token, {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        maxAge: 60 * 60 * 24 * 14,
      });
      return res;
    }

    const db = getDb();
    const found = await db.execute({
      sql: 'SELECT id, username, password_hash, role FROM users WHERE username = ?',
      args: [cleanUser.toLowerCase()],
    });

    if (found.rows.length === 0) {
      return NextResponse.json(
        { error: 'Username yoki parol noto‘g‘ri' },
        { status: 401 }
      );
    }

    const row = found.rows[0];
    const ok = await bcrypt.compare(cleanPass, row.password_hash);
    if (!ok) {
      return NextResponse.json(
        { error: 'Username yoki parol noto‘g‘ri' },
        { status: 401 }
      );
    }

    const user = {
      id: Number(row.id),
      username: row.username,
      role: row.role || 'user',
    };

    const token = signSession(user);
    const res = NextResponse.json({ user });
    res.cookies.set(COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 14,
    });
    return res;
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
