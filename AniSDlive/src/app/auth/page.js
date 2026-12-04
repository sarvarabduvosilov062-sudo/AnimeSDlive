'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, UserPlus, LogIn } from 'lucide-react';

export default function AuthPage() {
  const router = useRouter();
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Xatolik yuz berdi');
        setLoading(false);
        return;
      }
      if (data.user?.role === 'admin') {
        router.push('/admin');
      } else {
        router.push('/');
      }
      router.refresh();
    } catch {
      setError('Server bilan bog‘lanishda xatolik');
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md rounded-[2rem] liquid-glass-strong p-7">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs text-cyan-200 hover:underline mb-5"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Bosh sahifaga qaytish</span>
        </Link>

        <h1 className="text-2xl font-extrabold text-white">
          {mode === 'login' ? 'AniSDlive Akkauntga Kirish' : 'Yangi Akkaunt Yaratish'}
        </h1>
        <p className="mt-1 text-xs text-slate-300">
          Foydalanuvchilar ham, Admin ham shu sahifa orqali username va parol bilan kiradi.
        </p>

        <div className="mt-5 grid grid-cols-2 gap-2 rounded-2xl bg-black/35 p-1 border border-white/10">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
            }}
            className={`rounded-xl py-2 text-xs font-bold flex items-center justify-center gap-1.5 transition ${
              mode === 'login' ? 'bg-cyan-400/25 text-cyan-200 border border-cyan-300/40' : 'text-slate-400'
            }`}
          >
            <LogIn className="h-3.5 w-3.5" />
            <span>Kirish</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError('');
            }}
            className={`rounded-xl py-2 text-xs font-bold flex items-center justify-center gap-1.5 transition ${
              mode === 'register' ? 'bg-cyan-400/25 text-cyan-200 border border-cyan-300/40' : 'text-slate-400'
            }`}
          >
            <UserPlus className="h-3.5 w-3.5" />
            <span>Ro‘yxatdan o‘tish</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">Username</label>
            <input
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="username kiriting"
              className="w-full rounded-2xl liquid-input px-4 py-3 text-sm text-white placeholder:text-slate-400"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">Parol</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-2xl liquid-input px-4 py-3 text-sm text-white placeholder:text-slate-400"
            />
          </div>

          {error && (
            <div className="rounded-2xl bg-rose-500/15 border border-rose-400/30 px-4 py-2.5 text-xs text-rose-200">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full liquid-btn rounded-2xl py-3 text-sm font-bold text-cyan-200"
          >
            {loading ? 'Kutilmoqda...' : mode === 'login' ? 'Kirish' : 'Ro‘yxatdan o‘tish'}
          </button>
        </form>
      </div>
    </div>
  );
}
