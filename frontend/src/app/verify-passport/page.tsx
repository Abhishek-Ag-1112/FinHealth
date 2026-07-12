'use client';

import { useEffect, useState, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { scoreApi } from '@/lib/api';
import { ShieldCheck, ShieldAlert, Loader2, Calendar, CheckCircle2, Building, Activity, Zap } from 'lucide-react';
import ThemeToggle from '@/components/ThemeToggle';

function VerifyPassportContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get('token');

  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!token) {
      setError('No verification token provided. Please scan a valid QR code from an official MSME Credit Passport.');
      setLoading(false);
      return;
    }

    const verify = async () => {
      try {
        const res = await scoreApi.verifyPassport(token);
        setData(res.data);
      } catch (err: any) {
        console.error('Verification failed:', err);
        setError(err.response?.data?.detail || 'Signature verification failed. The document has been tampered with or is invalid.');
      } finally {
        setLoading(false);
      }
    };

    verify();
  }, [token]);

  const getScoreColor = (score: number) => {
    if (score >= 750) return 'text-emerald-500';
    if (score >= 650) return 'text-sky-500';
    return 'text-rose-500';
  };

  const getSubscoreColor = (val: number) => {
    if (val >= 75) return 'bg-emerald-500';
    if (val >= 50) return 'bg-sky-500';
    return 'bg-rose-500';
  };

  return (
    <div className="max-w-xl mx-auto px-4 py-12 animate-fade-in w-full">
      {loading ? (
        <div className="card-dark p-12 text-center border border-white/[0.06] flex flex-col items-center justify-center min-h-[300px]">
          <Loader2 className="w-8 h-8 text-[#006e51] animate-spin mb-4" />
          <p className="text-slate-400 text-sm">Verifying cryptographic signature...</p>
        </div>
      ) : error ? (
        <div className="card-dark p-8 border border-red-500/20 text-center space-y-6">
          <div className="w-16 h-16 rounded-full bg-red-500/10 border border-red-500/20 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-8 h-8 text-red-500" />
          </div>
          <div className="space-y-2">
            <h1 className="text-xl font-bold text-white">Verification Failed</h1>
            <p className="text-slate-500 text-xs leading-relaxed">{error}</p>
          </div>
          <button
            onClick={() => router.push('/')}
            className="btn-outline w-full py-2.5 text-xs"
          >
            Back to Homepage
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Status Header */}
          <div className="card-dark p-6 border border-[#006e51]/20 bg-[#006e51]/[0.01] text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-[#006e51]/10 border border-[#006e51]/20 flex items-center justify-center mx-auto">
              <ShieldCheck className="w-6 h-6 text-emerald-500" />
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold tracking-wider text-emerald-500 bg-[#006e51]/5 px-2.5 py-0.5 rounded-full border border-[#006e51]/10">
                Authenticity Guaranteed
              </span>
              <h1 className="text-lg font-bold text-white mt-2">Credit Passport Verified</h1>
              <p className="text-[10px] text-slate-500 mt-0.5">
                Cryptographic integrity checks passed. Document details match issuer records.
              </p>
            </div>
          </div>

          {/* Main Details */}
          <div className="card-dark p-6 border border-white/[0.06] space-y-6">
            <div className="flex items-center gap-3 pb-4 border-b border-white/[0.04]">
              <div className="p-2.5 rounded-xl bg-white/[0.03] border border-white/[0.06] text-slate-400">
                <Building className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[9px] uppercase tracking-wider text-slate-500 font-semibold">Registered Entity</span>
                <h2 className="text-base font-bold text-white mt-0.5">{data.business_name}</h2>
              </div>
            </div>

            {/* Score & Risk Row */}
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 rounded-2xl bg-white/[0.01] border border-white/[0.04] text-center">
                <span className="text-[9px] uppercase tracking-wider text-slate-500 font-semibold block mb-1">Health Score</span>
                <span className={`text-4xl font-black font-mono ${getScoreColor(data.composite_score)}`}>
                  {Math.round(data.composite_score)}
                </span>
                <span className="text-[10px] text-slate-600 block mt-0.5">out of 900</span>
              </div>
              <div className="p-4 rounded-2xl bg-white/[0.01] border border-white/[0.04] text-center flex flex-col justify-center">
                <span className="text-[9px] uppercase tracking-wider text-slate-500 font-semibold block mb-1">Risk Classification</span>
                <span className="text-sm font-bold text-white block">
                  {data.risk_band.replace(/_/g, ' ')}
                </span>
                <span className="text-[9px] text-slate-600 block mt-1">Calibrated Bank Tier</span>
              </div>
            </div>

            {/* Sub-scores */}
            <div className="space-y-3.5 pt-2">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                <Activity className="w-3.5 h-3.5" /> Component Breakdown
              </h3>
              
              <div className="space-y-3">
                {[
                  { label: 'Cash Flow', value: data.sub_scores.cash_flow },
                  { label: 'GST Compliance', value: data.sub_scores.gst_compliance },
                  { label: 'UPI Velocity', value: data.sub_scores.upi_velocity },
                  { label: 'EPFO', value: data.sub_scores.epfo },
                  { label: 'Debt Ratio', value: data.sub_scores.debt_ratio },
                ].map((sub) => (
                  <div key={sub.label} className="space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-slate-400">{sub.label}</span>
                      <span className="text-white font-semibold">{sub.value.toFixed(1)}/100</span>
                    </div>
                    <div className="h-1.5 w-full bg-white/[0.04] rounded-full overflow-hidden">
                      <div
                        className={`h-full ${getSubscoreColor(sub.value)} rounded-full`}
                        style={{ width: `${sub.value}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Metadata Footer */}
            <div className="border-t border-white/[0.04] pt-4 flex flex-col gap-2 text-[10px] text-slate-500">
              <div className="flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-slate-600" />
                <span>Computed At: {new Date(data.computed_at).toLocaleString('en-IN')}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                <span>Digital Signature Verified Offline via System Keys</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function VerifyPassportPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#0a0f1d]">
      <header className="flex items-center justify-between px-6 py-4 border-b border-white/[0.04] bg-[#060a13]">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#006e51] to-[#e45b25] flex items-center justify-center">
            <Zap className="w-5 h-5 text-white" />
          </div>
          <span className="text-lg font-bold text-white tracking-tight">FinHealth Passport Validator</span>
        </div>
        <ThemeToggle />
      </header>

      <div className="flex-1 flex items-center justify-center bg-[#0a0f1d]">
        <Suspense fallback={
          <div className="py-8 flex justify-center">
            <Loader2 className="w-6 h-6 text-[#006e51] animate-spin" />
          </div>
        }>
          <VerifyPassportContent />
        </Suspense>
      </div>
    </div>
  );
}
