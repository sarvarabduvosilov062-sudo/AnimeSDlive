import { NextResponse } from 'next/server';
import { getDb, initDb } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';

export async function DELETE(req, { params }) {
  try {
    const session = await getSessionUser();
    if (!session || session.role !== 'admin') {
      return NextResponse.json({ error: 'Ruxsat yo‘q' }, { status: 403 });
    }
    await initDb();
    const { id } = await params;
    await getDb().execute({ sql: 'DELETE FROM episodes WHERE id = ?', args: [Number(id)] });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[episode DELETE]', err);
    return NextResponse.json({ error: 'Server xatoligi' }, { status: 500 });
  }
}
