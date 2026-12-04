import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { getDb, initDb } from '@/lib/db';
import { getAdminCredentials, setSessionCookie } from '@/lib/auth';

export async function POST(req) {
  try {
    const { username, password, telegramId } = await req.json();
    const cleanUser = String(username || '').trim().toLowerCase();
    const cleanPass = String(password || '');

    if (!/^[a-z0-9_]{3,24}$/.test(cleanUser)) {
      return NextResponse.json(
        { error: 'Username 3-24 ta harf, raqam yoki _ dan iborat bo‘lishi kerak' },
        { status: 400 }
      );
    }
    if (cleanPass.length < 6 || cleanPass.length > 128) {
      return NextResponse.json(
        { error: 'Parol 6 tadan 128 tagacha belgidan iborat bo‘lsin' },
        { status: 400 }
      );
    }

    const admin = getAdminCredentials();
    if (admin && cleanUser === admin.username.toLowerCase()) {
      return NextResponse.json({ error: 'Bu username allaqachon band' }, { status: 409 });
    }

    await initDb();
    const db = getDb();
    const existing = await db.execute({
      sql: 'SELECT id FROM users WHERE username = ?',
      args: [cleanUser],
    });
    if (existing.rows.length > 0) {
      return NextResponse.json({ error: 'Bu username allaqachon band' }, { status: 409 });
    }

    const hash = await bcrypt.hash(cleanPass, 10);
    const tgId = telegramId ? String(telegramId).trim().slice(0, 32) : null;
    const insertRes = await db.execute({
      sql: 'INSERT INTO users (username, password_hash, role, telegram_id) VALUES (?, ?, ?, ?)',
      args: [cleanUser, hash, 'user', tgId],
    });

    const user = { id: Number(insertRes.lastInsertRowid), username: cleanUser, role: 'user' };
    return setSessionCookie(NextResponse.json({ user }, { status: 201 }), user);
  } catch (err) {
    console.error('[register]', err);
    return NextResponse.json({ error: 'Server xatoligi' }, { status: 500 });
  }
}
