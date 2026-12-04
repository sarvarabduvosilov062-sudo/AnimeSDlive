'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  Star,
  Eye,
  MessageSquare,
  PlayCircle,
  Send,
} from 'lucide-react';

export default function AnimeDetailPage() {
  const params = useParams();
  const animeId = params?.id;

  const [anime, setAnime] = useState(null);
  const [episodes, setEpisodes] = useState([]);
  const [comments, setComments] = useState([]);
  const [activeEp, setActiveEp] = useState(null);
  const [user, setUser] = useState(null);
  const [commentText, setCommentText] = useState('');
  const [commentRating, setCommentRating] = useState(9);
  const [msg, setMsg] = useState('');
  const [loading, setLoading] = useState(true);

  async function loadDetail() {
    if (!animeId) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/animes/${animeId}`);
      const data = await res.json();
      if (res.ok && data.anime) {
        setAnime(data.anime);
        setEpisodes(data.episodes || []);
        setComments(data.comments || []);
        if (data.episodes?.length > 0 && !activeEp) {
          setActiveEp(data.episodes[0]);
        }
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDetail();
    if (animeId) {
      fetch(`/api/animes/${animeId}/view`, { method: 'POST' }).catch(() => {});
    }
    fetch('/api/auth/me')
      .then((r) => r.json())
      .then((d) => setUser(d.user))
      .catch(() => {});
  }, [animeId]);

  async function handleCommentSubmit(e) {
    e.preventDefault();
    setMsg('');
    if (!user) {
      setMsg('Izoh qoldirish uchun avval akkauntga kiring.');
      return;
    }
    const res = await fetch(`/api/animes/${animeId}/comments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: commentText, rating: commentRating }),
    });
    const data = await res.json();
    if (!res.ok) {
      setMsg(data.error || 'Xatolik yuz berdi');
      return;
    }
    setCommentText('');
    setMsg('Izohingiz saqlandi!');
    await loadDetail();
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-10">
        <div className="h-96 rounded-[2rem] liquid-glass animate-pulse" />
      </div>
    );
  }

  if (!anime) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center">
        <div className="rounded-[2rem] liquid-glass p-8">
          <p className="text-lg font-bold text-white">Anime topilmadi</p>
          <Link href="/" className="liquid-btn mt-4 inline-flex items-center gap-2 rounded-2xl px-4 py-2 text-sm">
            <ArrowLeft className="h-4 w-4" />
            <span>Bosh sahifaga</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-16 px-4 pt-6">
      <div className="mx-auto max-w-5xl space-y-6">
        <Link
          href="/"
          className="liquid-btn inline-flex items-center gap-2 rounded-2xl px-4 py-2 text-xs font-semibold text-cyan-200"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Barcha animelar</span>
        </Link>

        {/* Archive.org Responsive Player */}
        <section className="rounded-[2rem] liquid-glass-strong p-4 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <span className="text-xs font-bold text-cyan-300">KOD: #{anime.code}</span>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-white">{anime.title}</h1>
            </div>
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1 rounded-2xl bg-amber-400/15 border border-amber-300/30 px-3 py-1.5 text-sm font-bold text-amber-300">
                <Star className="h-4 w-4 fill-amber-300" />
                IMDb {Number(anime.rating || 0).toFixed(1)}
              </span>
              <span className="inline-flex items-center gap-1 rounded-2xl bg-white/10 border border-white/15 px-3 py-1.5 text-sm text-slate-200">
                <Eye className="h-4 w-4 text-cyan-300" />
                {anime.views || 0}
              </span>
            </div>
          </div>

          {activeEp?.embed_url ? (
            <div className="aspect-video w-full overflow-hidden rounded-2xl border border-white/20 bg-black shadow-2xl">
              <iframe
                src={activeEp.embed_url}
                title={activeEp.title || anime.title}
                className="h-full w-full"
                frameBorder="0"
                allowFullScreen
              />
            </div>
          ) : (
            <div className="aspect-video w-full rounded-2xl border border-white/15 bg-black/50 flex flex-col items-center justify-center p-6 text-center">
              <PlayCircle className="h-12 w-12 text-cyan-300/70 mb-2" />
              <p className="text-sm text-slate-300">
                Bu anime uchun hali Archive.org pleyer havolasi qo‘shilmagan. Admin paneldan qism qo‘shing.
              </p>
            </div>
          )}

          {/* Episodes Selector */}
          {episodes.length > 0 && (
            <div className="mt-5">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-300 mb-2.5">
                Qismlar ({episodes.length})
              </div>
              <div className="flex flex-wrap gap-2">
                {episodes.map((ep) => {
                  const selected = activeEp?.id === ep.id;
                  return (
                    <button
                      key={ep.id}
                      onClick={() => setActiveEp(ep)}
                      className={`rounded-2xl px-4 py-2 text-xs font-semibold transition ${
                        selected
                          ? 'bg-cyan-400/25 text-cyan-200 border border-cyan-300/60'
                          : 'liquid-btn text-slate-200'
                      }`}
                    >
                      {ep.episode_number}-qism {ep.title ? `• ${ep.title}` : ''}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {/* Poster + Description */}
        <section className="rounded-[2rem] liquid-glass p-6 grid grid-cols-1 md:grid-cols-12 gap-6">
          <div className="md:col-span-3">
            <img
              src={anime.poster_url}
              alt={anime.title}
              className="w-full aspect-[2/3] object-cover rounded-2xl border border-white/15"
            />
          </div>
          <div className="md:col-span-9 flex flex-col justify-center">
            <div className="text-xs font-semibold text-cyan-300 uppercase tracking-wider">
              {anime.genre} • {anime.release_year || 2026}
            </div>
            <h2 className="text-xl font-bold text-white mt-1">Tavsif</h2>
            <p className="mt-3 text-sm text-slate-300 leading-relaxed">{anime.description}</p>
          </div>
        </section>

        {/* Comments Section */}
        <section className="rounded-[2rem] liquid-glass p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <MessageSquare className="h-5 w-5 text-cyan-300" />
              <span>Izohlar ({comments.length})</span>
            </h2>
            {!user && (
              <Link href="/auth" className="text-xs font-semibold text-cyan-300 underline">
                Izoh yozish uchun kiring
              </Link>
            )}
          </div>

          <form onSubmit={handleCommentSubmit} className="space-y-3">
            <div className="flex flex-col sm:flex-row gap-3">
              <select
                value={commentRating}
                onChange={(e) => setCommentRating(Number(e.target.value))}
                className="rounded-2xl liquid-input px-4 py-2.5 text-sm text-white sm:w-44"
              >
                {[10, 9, 8, 7, 6, 5, 4, 3, 2, 1].map((num) => (
                  <option key={num} value={num} className="bg-slate-900">
                    Baho: ★ {num}/10
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Anime haqida fikringizni yozing..."
                className="flex-1 rounded-2xl liquid-input px-4 py-2.5 text-sm text-white placeholder:text-slate-400"
              />
              <button
                type="submit"
                className="liquid-btn inline-flex items-center justify-center gap-2 rounded-2xl px-5 py-2.5 text-sm font-semibold text-cyan-200"
              >
                <Send className="h-4 w-4" />
                <span>Yuborish</span>
              </button>
            </div>
            {msg && <p className="text-xs text-cyan-300">{msg}</p>}
          </form>

          <div className="space-y-3">
            {comments.length === 0 ? (
              <p className="text-sm text-slate-400">Hozircha izohlar yo‘q. Birinchi bo‘lib yozing!</p>
            ) : (
              comments.map((c) => (
                <div
                  key={c.id}
                  className="rounded-2xl bg-white/5 border border-white/10 p-4 flex flex-col gap-1"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-cyan-200">@{c.username}</span>
                    <span className="text-amber-300 font-semibold">★ {c.rating}/10</span>
                  </div>
                  <p className="text-sm text-slate-200 mt-1">{c.content}</p>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
