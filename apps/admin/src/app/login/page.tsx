'use client';

import { useState, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ShieldCheck, Lock, Mail, AlertCircle, CheckCircle2, Eye, EyeOff, ArrowLeft } from 'lucide-react';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';

function AdminLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const unauthorized = searchParams.get('reason') === 'unauthorized';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [mode, setMode] = useState<'login' | 'reset'>('login');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(
    unauthorized ? 'Your account does not have Super Admin portal permissions.' : null
  );
  const [message, setMessage] = useState<string | null>(null);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setMessage(null);

    try {
      const supabase = createSupabaseBrowserClient();
      const { error: authErr } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (authErr) {
        setError(authErr.message);
        setLoading(false);
        return;
      }

      await fetch('/api/admin/audit-login', { method: 'POST' });
      router.push('/dashboard');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in');
      setLoading(false);
    }
  }

  async function handleReset(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setMessage(null);

    try {
      const supabase = createSupabaseBrowserClient();
      const { error: resetErr } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/login`,
      });
      if (resetErr) {
        setError(resetErr.message);
      } else {
        setMessage('Password reset instructions have been sent to your email address.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send reset link');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#003B1B] islamic-pattern px-4 py-10">
      <div className="w-full max-w-md rounded-3xl border border-[#D6A326]/40 bg-[#FFFDF5] p-8 sm:p-9 shadow-2xl">
        <div className="mb-4">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#68756C] hover:text-[#005522] transition"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Home
          </Link>
        </div>
        <div className="flex flex-col items-center text-center mb-8">
          <div className="h-24 w-24 rounded-full p-1 bg-white shadow-md ring-2 ring-[#D6A326]/60 mb-4 overflow-hidden">
            <img
              src="/brand/tnm-logo-192.png"
              alt="Taleemat-e-Naqshbandiya Official Logo"
              className="h-full w-full object-contain"
            />
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E8F4E9] px-3 py-1 text-xs font-semibold text-[#005522] mb-2">
            <ShieldCheck className="h-3.5 w-3.5 text-[#D6A326]" />
            Super Admin Portal
          </span>
          <h1 className="font-serif text-2xl font-bold text-[#18251D] tracking-tight">
            Taleemat-e-Naqshbandiya
          </h1>
          <p className="text-xs text-[#68756C] mt-1.5">
            Authorised Administrators Only · Role-Based Access Control
          </p>
        </div>

        {error && (
          <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-800">
            <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {message && (
          <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-900">
            <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0" />
            <span>{message}</span>
          </div>
        )}

        {mode === 'login' ? (
          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <label
                htmlFor="admin-email"
                className="block text-xs font-semibold uppercase tracking-wider text-[#68756C] mb-2"
              >
                Administrator Email
              </label>
              <div className="relative flex items-center">
                <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-[#68756C]">
                  <Mail className="h-4 w-4" />
                </span>
                <input
                  id="admin-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@taleematenaqshbandiya.org"
                  className="tnm-input pl-11 pr-4 py-3"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="block text-xs font-semibold uppercase tracking-wider text-[#68756C] mb-2"
              >
                Password
              </label>
              <div className="relative flex items-center">
                <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-[#68756C]">
                  <Lock className="h-4 w-4" />
                </span>
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="tnm-input pl-11 pr-11 py-3"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-[#68756C] hover:text-[#005522] transition"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button type="submit" disabled={loading} className="tnm-btn-primary w-full py-3.5 text-sm mt-2">
              {loading ? 'Verifying Credentials...' : 'Sign In to Admin Portal'}
            </button>

            <div className="text-center pt-1">
              <button
                type="button"
                onClick={() => {
                  setMode('reset');
                  setError(null);
                  setMessage(null);
                }}
                className="text-xs font-semibold text-[#005522] hover:underline"
              >
                Forgot administrator password?
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleReset} className="space-y-5">
            <div>
              <label
                htmlFor="reset-email"
                className="block text-xs font-semibold uppercase tracking-wider text-[#68756C] mb-2"
              >
                Administrator Email
              </label>
              <div className="relative flex items-center">
                <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-[#68756C]">
                  <Mail className="h-4 w-4" />
                </span>
                <input
                  id="reset-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@taleematenaqshbandiya.org"
                  className="tnm-input pl-11 pr-4 py-3"
                />
              </div>
            </div>

            <button type="submit" disabled={loading} className="tnm-btn-gold w-full py-3.5">
              {loading ? 'Sending Reset Link...' : 'Send Password Reset Email'}
            </button>

            <div className="text-center pt-1">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                  setMessage(null);
                }}
                className="text-xs font-semibold text-[#005522] hover:underline"
              >
                Back to Sign In
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#003B1B]" />}>
      <AdminLoginForm />
    </Suspense>
  );
}
