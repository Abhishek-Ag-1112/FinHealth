'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { authApi } from '@/lib/api';
import { QRCodeSVG } from 'qrcode.react';
import { UserPlus, Mail, Lock, Loader2, ArrowLeft, CheckCircle2, Smartphone } from 'lucide-react';
import Link from 'next/link';

export default function RegisterPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [role, setRole] = useState('MSME_OWNER');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [totpUri, setTotpUri] = useState('');
  const [totpSecret, setTotpSecret] = useState('');
  const [step, setStep] = useState<'form' | 'qr'>('form');

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (password.length < 8) {
      setError('Password must be at least 8 characters');
      return;
    }

    setLoading(true);

    try {
      const res = await authApi.register({ email, password, role });
      setTotpUri(res.data.totp_uri);
      setTotpSecret(res.data.totp_secret);
      setStep('qr');
    } catch (err: any) {
      const message = err.response?.data?.detail || 'Registration failed. Please try again.';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  if (step === 'qr') {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="w-full max-w-md">
          <div className="card-dark p-8 animate-fade-in">
            {/* Success header */}
            <div className="text-center mb-8">
              <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 flex items-center justify-center mx-auto mb-4">
                <CheckCircle2 className="w-8 h-8 text-emerald-400" />
              </div>
              <h1 className="text-2xl font-bold text-white">Account Created!</h1>
              <p className="text-slate-500 mt-2">Set up Two-Factor Authentication</p>
            </div>

            {/* QR Code */}
            <div className="flex flex-col items-center mb-6">
              <div className="bg-white p-4 rounded-2xl mb-4">
                <QRCodeSVG value={totpUri} size={200} level="M" />
              </div>

              <div className="flex items-center gap-2 text-emerald-500 mb-2">
                <Smartphone className="w-5 h-5 text-emerald-500" />
                <span className="font-medium">Scan with Google Authenticator</span>
              </div>

              <p className="text-sm text-slate-500 text-center mb-4">
                Open Google Authenticator app, tap &quot;+&quot; and scan this QR code.
              </p>

              {/* Manual entry */}
              <div className="w-full p-4 rounded-2xl bg-white/[0.03] border border-white/10">
                <p className="text-xs text-slate-600 mb-1">Manual entry key:</p>
                <p className="font-mono text-sm text-slate-300 break-all select-all">
                  {totpSecret}
                </p>
              </div>
            </div>

            {/* Warning */}
            <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-400 text-sm mb-6">
              ⚠️ Save this code somewhere safe. You&apos;ll need it to log in every time.
            </div>

            {/* Continue to login */}
            <button
              onClick={() => router.push('/login')}
              className="btn-primary w-full py-3.5"
            >
              Continue to Login
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        {/* Back link */}
        <Link href="/" className="inline-flex items-center gap-2 text-slate-500 hover:text-white mb-8 transition-colors">
          <ArrowLeft className="w-4 h-4" />
          <span className="text-sm">Back to home</span>
        </Link>

        {/* Register card */}
        <div className="card-dark p-8 animate-fade-in">
          <div className="text-center mb-8">
            <div className="w-16 h-16 rounded-2xl bg-[#006e51]/10 flex items-center justify-center mx-auto mb-4">
              <UserPlus className="w-8 h-8 text-emerald-500" />
            </div>
            <h1 className="text-2xl font-bold text-white">Create Account</h1>
            <p className="text-slate-500 mt-2">Start your financial health journey</p>
          </div>

          {error && (
            <div className="mb-6 p-4 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleRegister} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-slate-400 mb-2">Email</label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-600" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="input-dark pl-12"
                  placeholder="you@business.com"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-400 mb-2">Account Type (Role)</label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="input-dark px-4"
                required
              >
                <option value="MSME_OWNER">MSME Business Owner</option>
                <option value="LOAN_OFFICER">Bank Loan Officer (Lender)</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-400 mb-2">Password</label>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-600" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="input-dark pl-12"
                  placeholder="Min. 8 characters"
                  required
                  minLength={8}
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-400 mb-2">Confirm Password</label>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-600" />
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="input-dark pl-12"
                  placeholder="Re-enter password"
                  required
                  minLength={8}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full flex items-center justify-center gap-2 py-3.5"
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Creating account...
                </>
              ) : (
                'Create Account'
              )}
            </button>
          </form>

          <p className="text-center text-sm text-slate-600 mt-6">
            Already have an account?{' '}
            <Link href="/login" className="text-emerald-500 hover:text-emerald-400 font-medium">
              Sign In
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
