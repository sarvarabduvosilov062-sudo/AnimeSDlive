import { NextResponse } from 'next/server';
import { getDb, initDb, normalizeArchiveEmbedUrl } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';

export async function GET(req, { params }) {
  try {
    const session = await getSessionUser();
    if (!session || session.role !== 'admin') {
      return NextResponse.json({ error: 'Ruxsat yo‘q' }, { status: 403 });
    }
    await initDb();
    const { id } = await params;
    const res = await getDb().execute({
      sql: 'SELECT * FROM episodes WHERE anime_id = ? ORDER BY episode_number ASC, id ASC',
      args: [Number(id)],
    });
    return NextResponse.json({ episodes: res.rows });
  } catch (err) {
    console.error('[episodes GET]', err);
    return NextResponse.json({ error: 'Server xatoligi' }, { status: 500 });
  }
}

export async function POST(req, { params }) {
  try {
    const session = await getSessionUser();
    if (!session || session.role !== 'admin') {
      return NextResponse.json({ error: 'Faqat admin qism qo‘sha oladi' }, { status: 403 });
    }

    await initDb();
    const { id } = await params;
    const { episode_number, title, embed_url } = await req.json();

    const cleanEmbed = normalizeArchiveEmbedUrl(embed_url);
    if (!cleanEmbed) {
      return NextResponse.json({ error: 'To‘g‘ri Archive.org embed havolasini kiriting' }, { status: 400 });
    }

    const num = Number(episode_number) || 1;
    const res = await getDb().execute({
      sql: `INSERT INTO episodes (anime_id, episode_number, title, embed_url) VALUES (?, ?, ?, ?)`,
      args: [Number(id), num, String(title || `${num}-qism`).trim(), cleanEmbed],
    });

    return NextResponse.json({ id: Number(res.lastInsertRowid), ok: true }, { status: 201 });
  } catch (err) {
    console.error('[episodes POST]', err);
    return NextResponse.json({ error: 'Server xatoligi' }, { status: 500 });
  }
}
