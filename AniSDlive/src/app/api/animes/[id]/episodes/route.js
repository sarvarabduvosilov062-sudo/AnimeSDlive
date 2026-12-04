import { NextResponse } from 'next/server';
import { getDb, initDb, normalizeArchiveEmbedUrl } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';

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
      return NextResponse.json(
        { error: 'Archive.org embed havolasini kiriting' },
        { status: 400 }
      );
    }

    const db = getDb();
    const res = await db.execute({
      sql: `INSERT INTO episodes (anime_id, episode_number, title, embed_url)
            VALUES (?, ?, ?, ?)`,
      args: [
        Number(id),
        Number(episode_number || 1),
        String(title || `${episode_number || 1}-qism`).trim(),
        cleanEmbed,
      ],
    });

    return NextResponse.json({ id: Number(res.lastInsertRowid), ok: true }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
