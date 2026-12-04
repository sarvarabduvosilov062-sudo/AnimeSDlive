'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  PlusCircle,
  Users,
  Film,
  Eye,
  MessageSquare,
  Trash2,
  Lock,
} from 'lucide-react';

export default function AdminPage() {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  // Admin login form state
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');

  // Admin overview data
  const [stats, setStats] = useState({ usersCount: 0, animesCount: 0, commentsCount: 0, totalViews: 0 });
  const [users, setUsers] = useState([]);
  const [animes, setAnimes] = useState([]);
  const [comments, setComments] = useState([]);

  // New anime form
  const [code, setCode] = useState('');
  const [title, setTitle] = useState('');
  const [posterUrl, setPosterUrl] = useState('');
  const [genre, setGenre] = useState('Action');
  const [releaseYear, setReleaseYear] = useState(2026);
  const [rating, setRating] = useState(8.8);
  const [description, setDescription] = useState('');
  const [epNumber, setEpNumber] = useState(1);
  const [epTitle, setEpTitle] = useState('1-qism');
  const [epEmbedUrl, setEpEmbedUrl] = useState('');
  const [adminMsg, setAdminMsg] = useState('');

  // Add episode to existing anime
  const [selectedAnimeId, setSelectedAnimeId] = useState('');
  const [extraEpNum, setExtraEpNum] = useState(2);
  const [extraEpTitle, setExtraEpTitle] = useState('2-qism');
  const [extraEpUrl, setExtraEpUrl] = useState('');

  async function loadOverview() {
    const res = await fetch('/api/admin/overview');
    if (res.ok) {
      const data = await res.json();
      setStats(data.stats);
      setUsers(data.users || []);
      setAnimes(data.animes || []);
      setComments(data.comments || []);
      if (data.animes?.length > 0 && !selectedAnimeId) {
        setSelectedAnimeId(String(data.animes[0].id));
      }
    }
  }

  useEffect(() => {
    fetch('/api/auth/me')
      .then((r) => r.json())
      .then((d) => {
        setUser(d.user || null);
        setAuthLoading(false);
        if (d.user?.role === 'admin') {
          loadOverview();
        }
      })
      .catch(() => setAuthLoading(false));
  }, []);

  async function handleAdminLogin(e) {
    e.preventDefault();
    setLoginError('');
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: loginUsername, password: loginPassword }),
    });
    const data = await res.json();
    if (!res.ok || data.user?.role !== 'admin') {
      setLoginError(data.error || 'Admin username yoki parol noto‘g‘ri');
      return;
    }
    setUser(data.user);
    await loadOverview();
  }

  async function handleCreateAnime(e) {
    e.preventDefault();
    setAdminMsg('');
    const res = await fetch('/api/animes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code,
        title,
        poster_url: posterUrl,
        genre,
        release_year: releaseYear,
        rating,
        description,
        episode_number: epNumber,
        episode_title: epTitle,
        episode_embed_url: epEmbedUrl,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setAdminMsg(data.error || 'Anime qo‘shishda xatolik');
      return;
    }
    setCode('');
    setTitle('');
    setPosterUrl('');
    setDescription('');
    setEpEmbedUrl('');
    setAdminMsg('Yangi anime muvaffaqiyatli qo‘shildi!');
    await loadOverview();
  }

  async function handleAddEpisode(e) {
    e.preventDefault();
    if (!selectedAnimeId) return;
    setAdminMsg('');
    const res = await fetch(`/api/animes/${selectedAnimeId}/episodes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        episode_number: extraEpNum,
        title: extraEpTitle,
        embed_url: extraEpUrl,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setAdminMsg(data.error || 'Qism qo‘shishda xatolik');
      return;
    }
    setExtraEpUrl('');
    setExtraEpNum((n) => Number(n) + 1);
    setExtraEpTitle(`${Number(extraEpNum) + 1}-qism`);
    setAdminMsg('Yangi qism qo‘shildi!');
    await loadOverview();
  }

  async function handleDeleteAnime(id) {
    await fetch(`/api/animes/${id}`, { method: 'DELETE' });
    await loadOverview();
  }

  async function handleDeleteComment(id) {
    await fetch(`/api/admin/overview?commentId=${id}`, { method: 'DELETE' });
    await loadOverview();
  }

  if (authLoading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <div className="h-64 rounded-[2rem] liquid-glass animate-pulse" />
      </div>
    );
  }

  if (!user || user.role !== 'admin') {
    return (
      <div className="min-h-screen flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-md rounded-[2rem] liquid-glass-strong p-7">
          <Link href="/" className="inline-flex items-center gap-1.5 text-xs text-cyan-200 mb-4">
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Bosh sahifa</span>
          </Link>
          <div className="flex items-center gap-2 text-cyan-300 mb-2">
            <Lock className="h-5 w-5" />
            <h1 className="text-xl font-extrabold text-white">AniSDlive Admin Kirish</h1>
          </div>
          <p className="text-xs text-slate-300 mb-5">
            Admin username va parolni kiriting (.env faylidagi `ADMIN_USERNAME` va `ADMIN_PASSWORD`).
          </p>
          <form onSubmit={handleAdminLogin} className="space-y-4">
            <input
              type="text"
              required
              value={loginUsername}
              onChange={(e) => setLoginUsername(e.target.value)}
              placeholder="Admin username"
              className="w-full rounded-2xl liquid-input px-4 py-3 text-sm text-white"
            />
            <input
              type="password"
              required
              value={loginPassword}
              onChange={(e) => setLoginPassword(e.target.value)}
              placeholder="Admin parol"
              className="w-full rounded-2xl liquid-input px-4 py-3 text-sm text-white"
            />
            {loginError && <p className="text-xs text-rose-300">{loginError}</p>}
            <button type="submit" className="w-full liquid-btn rounded-2xl py-3 text-sm font-bold text-cyan-200">
              Admin Panelga Kirish
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-16 px-4 pt-6">
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link href="/" className="liquid-btn inline-flex items-center gap-2 rounded-2xl px-4 py-2 text-xs font-semibold text-cyan-200">
            <ArrowLeft className="h-4 w-4" />
            <span>Saytga qaytish</span>
          </Link>
          <div className="text-xs font-bold text-cyan-300">ADMIN PANEL • @{user.username}</div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-3xl liquid-glass p-5">
            <div className="flex items-center justify-between text-xs text-slate-300">
              <span>Animelar</span>
              <Film className="h-4 w-4 text-cyan-300" />
            </div>
            <div className="mt-2 text-2xl font-extrabold text-white">{stats.animesCount}</div>
          </div>
          <div className="rounded-3xl liquid-glass p-5">
            <div className="flex items-center justify-between text-xs text-slate-300">
              <span>Foydalanuvchilar</span>
              <Users className="h-4 w-4 text-purple-300" />
            </div>
            <div className="mt-2 text-2xl font-extrabold text-white">{stats.usersCount}</div>
          </div>
          <div className="rounded-3xl liquid-glass p-5">
            <div className="flex items-center justify-between text-xs text-slate-300">
              <span>Jami ko‘rishlar</span>
              <Eye className="h-4 w-4 text-emerald-300" />
            </div>
            <div className="mt-2 text-2xl font-extrabold text-white">{stats.totalViews}</div>
          </div>
          <div className="rounded-3xl liquid-glass p-5">
            <div className="flex items-center justify-between text-xs text-slate-300">
              <span>Izohlar</span>
              <MessageSquare className="h-4 w-4 text-amber-300" />
            </div>
            <div className="mt-2 text-2xl font-extrabold text-white">{stats.commentsCount}</div>
          </div>
        </div>

        {adminMsg && (
          <div className="rounded-2xl bg-cyan-400/15 border border-cyan-300/40 px-4 py-3 text-sm text-cyan-200 font-medium">
            {adminMsg}
          </div>
        )}

        {/* Add Anime + Add Episode Forms */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form onSubmit={handleCreateAnime} className="lg:col-span-7 rounded-[2rem] liquid-glass-strong p-6 space-y-4">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <PlusCircle className="h-5 w-5 text-cyan-300" />
              <span>Yangi Anime Qo‘shish (Archive.org)</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                required
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="Kod (masalan: 101)"
                className="rounded-2xl liquid-input px-4 py-2.5 text-sm text-white"
              />
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Anime nomi"
                className="sm:col-span-2 rounded-2xl liquid-input px-4 py-2.5 text-sm text-white"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                required
                value={posterUrl}
                onChange={(e) => setPosterUrl(e.target.value)}
                placeholder="Poster rasm havolasi (https://...)"
                className="sm:col-span-2 rounded-2xl liquid-input px-4 py-2.5 text-sm text-white"
              />
              <input
                type="text"
                value={genre}
                onChange={(e) => setGenre(e.target.value)}
                placeholder="Janr (Action)"
                className="rounded-2xl liquid-input px-4 py-2.5 text-sm text-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <input
                type="number"
                value={releaseYear}
                onChange={(e) => setReleaseYear(e.target.value)}
                placeholder="Yil"
                className="rounded-2xl liquid-input px-4 py-2.5 text-sm text-white"
              />
              <input
                type="number"
                step="0.1"
                min="0"
                max="10"
                value={rating}
                onChange={(e) => setRating(e.target.value)}
                placeholder="IMDb Reyting (0-10)"
                className="rounded-2xl liquid-input px-4 py-2.5 text-sm text-white"
              />
            </div>

            <textarea
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Anime tavsifi..."
              className="w-full rounded-2xl liquid-input px-4 py-2.5 text-sm text-white"
            />

            <div className="rounded-2xl bg-black/30 border border-white/10 p-4 space-y-3">
              <div className="text-xs font-bold text-cyan-300">1-qism (ixtiyoriy, hozir yoki keyin qo‘shsa bo‘ladi)</div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <input
                  type="number"
                  value={epNumber}
                  onChange={(e) => setEpNumber(e.target.value)}
                  placeholder="Qism #"
                  className="rounded-xl liquid-input px-3 py-2 text-xs text-white"
                />
                <input
                  type="text"
                  value={epTitle}
                  onChange={(e) => setEpTitle(e.target.value)}
                  placeholder="Qism nomi"
                  className="sm:col-span-2 rounded-xl liquid-input px-3 py-2 text-xs text-white"
                />
              </div>
              <input
                type="text"
                value={epEmbedUrl}
                onChange={(e) => setEpEmbedUrl(e.target.value)}
                placeholder="https://archive.org/embed/... yoki <iframe> kodi"
                className="w-full rounded-xl liquid-input px-3 py-2 text-xs text-white"
              />
            </div>

            <button type="submit" className="w-full liquid-btn rounded-2xl py-3 text-sm font-bold text-cyan-200">
              Animeni Bazaga Joylash
            </button>
          </form>

          <form onSubmit={handleAddEpisode} className="lg:col-span-5 rounded-[2rem] liquid-glass p-6 space-y-4">
            <h2 className="text-lg font-bold text-white">Mavjud Animega Qism Qo‘shish</h2>
            <select
              value={selectedAnimeId}
              onChange={(e) => setSelectedAnimeId(e.target.value)}
              className="w-full rounded-2xl liquid-input px-4 py-2.5 text-sm text-white"
            >
              {animes.length === 0 ? (
                <option value="" className="bg-slate-900">Avval anime qo‘shing</option>
              ) : (
                animes.map((a) => (
                  <option key={a.id} value={a.id} className="bg-slate-900">
                    [#{a.code}] {a.title}
                  </option>
                ))
              )}
            </select>

            <div className="grid grid-cols-2 gap-3">
              <input
                type="number"
                required
                value={extraEpNum}
                onChange={(e) => setExtraEpNum(e.target.value)}
                placeholder="Qism raqami"
                className="rounded-2xl liquid-input px-4 py-2.5 text-sm text-white"
              />
              <input
                type="text"
                required
                value={extraEpTitle}
                onChange={(e) => setExtraEpTitle(e.target.value)}
                placeholder="Qism nomi"
                className="rounded-2xl liquid-input px-4 py-2.5 text-sm text-white"
              />
            </div>

            <input
              type="text"
              required
              value={extraEpUrl}
              onChange={(e) => setExtraEpUrl(e.target.value)}
              placeholder="https://archive.org/embed/..."
              className="w-full rounded-2xl liquid-input px-4 py-2.5 text-sm text-white"
            />

            <button type="submit" className="w-full liquid-btn rounded-2xl py-3 text-sm font-bold text-white">
              Qismni Qo‘shish
            </button>
          </form>
        </div>

        {/* Animes Table */}
        <div className="rounded-[2rem] liquid-glass p-6">
          <h2 className="text-lg font-bold text-white mb-4">Joylangan Animelar ({animes.length})</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-white/10 text-xs text-slate-400">
                  <th className="py-2.5 px-3">Kod</th>
                  <th className="py-2.5 px-3">Nomi</th>
                  <th className="py-2.5 px-3">Janr</th>
                  <th className="py-2.5 px-3">Reyting</th>
                  <th className="py-2.5 px-3">Ko‘rishlar</th>
                  <th className="py-2.5 px-3">Amal</th>
                </tr>
              </thead>
              <tbody>
                {animes.map((a) => (
                  <tr key={a.id} className="border-b border-white/5">
                    <td className="py-2.5 px-3 font-bold text-cyan-300">#{a.code}</td>
                    <td className="py-2.5 px-3 font-semibold text-white">{a.title}</td>
                    <td className="py-2.5 px-3 text-slate-300">{a.genre}</td>
                    <td className="py-2.5 px-3 text-amber-300">★ {Number(a.rating || 0).toFixed(1)}</td>
                    <td className="py-2.5 px-3 text-slate-300">{a.views || 0}</td>
                    <td className="py-2.5 px-3">
                      <button
                        onClick={() => handleDeleteAnime(a.id)}
                        className="text-rose-300 hover:text-rose-200"
                        title="O‘chirish"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Registered Users & Comments */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-[2rem] liquid-glass p-6">
            <h2 className="text-lg font-bold text-white mb-3">Ro‘yxatdan o‘tgan foydalanuvchilar ({users.length})</h2>
            <div className="space-y-2 max-h-72 overflow-y-auto">
              {users.map((u) => (
                <div key={u.id} className="rounded-2xl bg-white/5 border border-white/10 px-4 py-2.5 flex items-center justify-between text-xs">
                  <span className="font-bold text-white">@{u.username}</span>
                  <span className="text-slate-400">{u.created_at}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-[2rem] liquid-glass p-6">
            <h2 className="text-lg font-bold text-white mb-3">So‘nggi izohlar ({comments.length})</h2>
            <div className="space-y-2 max-h-72 overflow-y-auto">
              {comments.map((c) => (
                <div key={c.id} className="rounded-2xl bg-white/5 border border-white/10 px-4 py-2.5 flex items-center justify-between gap-2 text-xs">
                  <div>
                    <span className="font-bold text-cyan-200">@{c.username}:</span>{' '}
                    <span className="text-slate-200">{c.content}</span>
                  </div>
                  <button onClick={() => handleDeleteComment(c.id)} className="text-rose-300 shrink-0">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
