import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { getDb, initDb } from '@/lib/db';
import { signSession, COOKIE_NAME } from '@/lib/auth';

export async function POST(req) {
  try {
    await initDb();
    const { username, password, telegramId } = await req.json();

    const cleanUser = String(username || '').trim().toLowerCase();
    const cleanPass = String(password || '');

    if (!/^[a-zA-Z0-9_]{3,24}$/.test(cleanUser)) {
      return NextResponse.json(
        { error: 'Username 3-24 ta harf, raqam yoki _ dan iborat bo‘lishi kerak' },
        { status: 400 }
      );
    }
    if (cleanPass.length < 5) {
      return NextResponse.json(
        { error: 'Parol kamida 5 ta belgidan iborat bo‘lsin' },
        { status: 400 }
      );
    }

    const db = getDb();
    const existing = await db.execute({
      sql: 'SELECT id FROM users WHERE username = ?',
      args: [cleanUser],
    });
    if (existing.rows.length > 0) {
      return NextResponse.json(
        { error: 'Bu username allaqachon band' },
        { status: 409 }
      );
    }

    const hash = await bcrypt.hash(cleanPass, 10);
    const role = 'user';
    const tgId = telegramId ? String(telegramId).trim() : null;

    const insertRes = await db.execute({
      sql: 'INSERT INTO users (username, password_hash, role, telegram_id) VALUES (?, ?, ?, ?)',
      args: [cleanUser, hash, role, tgId],
    });

    const user = {
      id: Number(insertRes.lastInsertRowid),
      username: cleanUser,
      role,
    };

    const token = signSession(user);
    const res = NextResponse.json({ user }, { status: 201 });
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
