'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Search,
  Star,
  Eye,
  Film,
  ShieldCheck,
  LogIn,
  LogOut,
  Send,
  Sparkles,
  Tv,
} from 'lucide-react';

const GENRES = ['All', 'Action', 'Fantasy', 'Sci-Fi', 'Drama', 'Comedy', 'Mystery', 'Sports'];

export default function HomePage() {
  const [animes, setAnimes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [genre, setGenre] = useState('All');
  const [sort, setSort] = useState('new');
  const [user, setUser] = useState(null);
  const [tgUser, setTgUser] = useState(null);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.Telegram?.WebApp) {
      const twa = window.Telegram.WebApp;
      twa.ready();
      twa.expand();
      if (twa.initDataUnsafe?.user) {
        setTgUser(twa.initDataUnsafe.user);
      }
    }
    fetch('/api/auth/me')
      .then((r) => r.json())
      .then((d) => setUser(d.user))
      .catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const params = new URLSearchParams();
    if (query.trim()) params.set('q', query.trim());
    if (genre !== 'All') params.set('genre', genre);
    if (sort) params.set('sort', sort);

    fetch(`/api/animes?${params.toString()}`)
      .then((r) => r.json())
      .then((d) => {
        if (active) {
          setAnimes(Array.isArray(d.animes) ? d.animes : []);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [query, genre, sort]);

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    setUser(null);
  }

  const igHandle = process.env.NEXT_PUBLIC_INSTAGRAM || '@justlsarvar';
  const tgHandle = process.env.NEXT_PUBLIC_TELEGRAM || '@abduvosilovs';

  return (
    <div className="min-h-screen pb-16">
      {/* iOS 27 Liquid Glass Floating Header */}
      <header className="sticky top-0 z-40 px-4 pt-3">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 rounded-3xl liquid-glass-strong px-5 py-3">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-400/30 to-purple-500/30 border border-white/25">
              <Film className="h-5 w-5 text-cyan-300" />
            </div>
            <div>
              <div className="text-lg font-bold tracking-tight text-white">AniSDlive</div>
              <div className="text-[11px] text-cyan-200/75">
                {tgUser ? `TG: @${tgUser.username || tgUser.first_name}` : 'iOS 27 Liquid Glass'}
              </div>
            </div>
          </Link>

          <div className="flex items-center gap-2">
            {user?.role === 'admin' && (
              <Link
                href="/admin"
                className="liquid-btn flex items-center gap-1.5 rounded-2xl px-3.5 py-2 text-xs font-semibold text-cyan-200"
              >
                <ShieldCheck className="h-4 w-4" />
                <span>Admin</span>
              </Link>
            )}

            {user ? (
              <div className="flex items-center gap-2">
                <span className="hidden sm:inline rounded-2xl bg-white/10 px-3 py-1.5 text-xs font-medium text-white/90 border border-white/15">
                  @{user.username}
                </span>
                <button
                  onClick={handleLogout}
                  className="liquid-btn flex items-center gap-1.5 rounded-2xl px-3 py-2 text-xs text-rose-200"
                  title="Chiqish"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <Link
                href="/auth"
                className="liquid-btn flex items-center gap-1.5 rounded-2xl px-4 py-2 text-xs font-semibold text-white"
              >
                <LogIn className="h-4 w-4 text-cyan-300" />
                <span>Kirish / Ro‘yxat</span>
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pt-7">
        {/* Hero Glass Card */}
        <section className="rounded-[2rem] liquid-glass-strong p-6 sm:p-8 mb-7">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full bg-cyan-400/15 border border-cyan-300/30 px-3.5 py-1 text-xs font-medium text-cyan-200 mb-3">
                <Sparkles className="h-3.5 w-3.5" />
                <span>IMDb Reyting • Shaffof Shisha Dizayn • Archive.org Pleyer</span>
              </div>
              <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
                AniSDlive — Zamonaviy Anime & Reyting Markazi
              </h1>
              <p className="mt-2.5 text-sm sm:text-base text-slate-300/90 leading-relaxed">
                Barcha animelar va qismlar Admin panel orqali sizning Archive.org havolalaringiz asosida qo‘shiladi. Reyting qo‘ying, izoh qoldiring va Telegram Mini App orqali tez kiring.
              </p>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <a
                href="https://t.me/AniSDlive"
                target="_blank"
                rel="noreferrer"
                className="liquid-btn flex items-center gap-2 rounded-2xl px-4 py-3 text-sm font-semibold text-cyan-200"
              >
                <Send className="h-4 w-4" />
                <span>@AniSDlive Kanal</span>
              </a>
              <Link
                href="/admin"
                className="liquid-btn flex items-center gap-2 rounded-2xl px-4 py-3 text-sm font-semibold text-white"
              >
                <ShieldCheck className="h-4 w-4 text-purple-300" />
                <span>Admin Panel</span>
              </Link>
            </div>
          </div>

          {/* Search & Sort Bar */}
          <div className="mt-6 grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-8 relative">
              <Search className="h-4 w-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Anime nomi yoki kodi bo‘yicha qidirish..."
                className="w-full rounded-2xl liquid-input pl-11 pr-4 py-3 text-sm text-white placeholder:text-slate-400"
              />
            </div>

            <div className="md:col-span-4 flex gap-2">
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className="w-full rounded-2xl liquid-input px-4 py-3 text-sm text-white"
              >
                <option value="new" className="bg-slate-900">Yangi qo‘shilganlar</option>
                <option value="views" className="bg-slate-900">Eng ko‘p ko‘rilganlar</option>
                <option value="rating" className="bg-slate-900">IMDb Reyting bo‘yicha</option>
              </select>
            </div>
          </div>

          {/* Genres */}
          <div className="mt-4 flex items-center gap-2 overflow-x-auto pb-1">
            {GENRES.map((g) => {
              const active = genre === g;
              return (
                <button
                  key={g}
                  onClick={() => setGenre(g)}
                  className={`shrink-0 rounded-2xl px-3.5 py-1.5 text-xs font-semibold transition ${
                    active
                      ? 'bg-cyan-400/25 text-cyan-200 border border-cyan-300/50'
                      : 'bg-white/5 text-slate-300 border border-white/10 hover:bg-white/10'
                  }`}
                >
                  {g}
                </button>
              );
            })}
          </div>
        </section>

        {/* Anime Catalog Grid (Bo'sh baza bilan boshlanadi — ortiqcha afisha yo'q) */}
        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {Array.from({ length: 5 }).map((_, idx) => (
              <div
                key={idx}
                className="h-80 rounded-3xl liquid-glass animate-pulse p-3"
              />
            ))}
          </div>
        ) : animes.length === 0 ? (
          <div className="rounded-[2rem] liquid-glass p-10 text-center">
            <Tv className="h-12 w-12 text-cyan-300/80 mx-auto mb-3" />
            <h2 className="text-xl font-bold text-white">Hozircha anime qo‘shilmagan</h2>
            <p className="mt-2 text-sm text-slate-300 max-w-md mx-auto">
              Baza toza holatda tayyor. Admin panelga kirib, o‘zingizning Archive.org havolalaringiz bilan birinchi animeni qo‘shing.
            </p>
            <div className="mt-5 flex justify-center gap-3">
              <Link
                href="/admin"
                className="liquid-btn inline-flex items-center gap-2 rounded-2xl px-5 py-2.5 text-sm font-semibold text-cyan-200"
              >
                <ShieldCheck className="h-4 w-4" />
                <span>Admin Panelga o‘tish</span>
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {animes.map((anime) => (
              <Link
                key={anime.id}
                href={`/anime/${anime.id}`}
                className="group rounded-3xl liquid-glass overflow-hidden flex flex-col hover:border-cyan-300/50 transition"
              >
                <div className="relative aspect-[2/3] w-full overflow-hidden bg-slate-900/60">
                  <img
                    src={anime.poster_url}
                    alt={anime.title}
                    className="h-full w-full object-cover group-hover:scale-105 transition duration-300"
                  />
                  <div className="absolute top-2.5 left-2.5 rounded-xl bg-black/65 backdrop-blur-md border border-white/15 px-2.5 py-1 text-[11px] font-bold text-cyan-300">
                    #{anime.code}
                  </div>
                  <div className="absolute top-2.5 right-2.5 flex items-center gap-1 rounded-xl bg-black/65 backdrop-blur-md border border-white/15 px-2.5 py-1 text-[11px] font-bold text-amber-300">
                    <Star className="h-3 w-3 fill-amber-300" />
                    <span>{Number(anime.rating || 0).toFixed(1)}</span>
                  </div>
                </div>

                <div className="p-3.5 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="text-[11px] uppercase tracking-wider text-cyan-300/80 font-semibold">
                      {anime.genre} • {anime.release_year || 2026}
                    </div>
                    <h3 className="mt-1 font-bold text-sm text-white line-clamp-1 group-hover:text-cyan-200 transition">
                      {anime.title}
                    </h3>
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-white/10 flex items-center justify-between text-xs text-slate-300">
                    <span className="inline-flex items-center gap-1">
                      <Eye className="h-3.5 w-3.5 text-cyan-300" />
                      {anime.views || 0}
                    </span>
                    <span className="text-cyan-300 font-medium">Ko‘rish →</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>

      {/* Footer with Instagram & Telegram */}
      <footer className="mx-auto max-w-6xl px-4 mt-14">
        <div className="rounded-3xl liquid-glass px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-300">
          <div className="font-semibold text-white">AniSDlive • Liquid Glass Platform</div>
          <div className="flex items-center gap-4">
            <span>Instagram: <strong className="text-cyan-300">{igHandle}</strong></span>
            <span>Telegram: <strong className="text-cyan-300">{tgHandle}</strong></span>
          </div>
        </div>
      </footer>
    </div>
  );
}
