'use client';

import { useEffect, useState, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { msmeApi, scoreApi, type MSMEProfile, type ScoreResponse } from '@/lib/api';
import { getUserData, isAuthenticated, clearAuth, setupAutoLogout } from '@/lib/auth';
import {
  Plus, RefreshCw, LogOut, TrendingUp,
  Building2, Clock, Loader2, AlertCircle, History,
  ChevronRight, Activity, Zap, ArrowUpRight, TrendingDown
} from 'lucide-react';
import ThemeToggle from '@/components/ThemeToggle';
import SecurityControls from '@/components/SecurityControls';

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [profiles, setProfiles] = useState<MSMEProfile[]>([]);
  const [latestScore, setLatestScore] = useState<ScoreResponse | null>(null);
  const [history, setHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [computing, setComputing] = useState(false);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    try {
      const profileRes = await msmeApi.list();
      setProfiles(profileRes.data.profiles);

      if (profileRes.data.profiles.length > 0) {
        const msmeId = profileRes.data.profiles[0].id;
        try {
          const scoreRes = await scoreApi.getLatest(msmeId);
          setLatestScore(scoreRes.data);

          const historyRes = await scoreApi.getHistory(msmeId);
          setHistory(historyRes.data.scores || []);
        } catch {
          // No scores yet — that's ok
        }
      }
    } catch (err: any) {
      if (err.response?.status !== 401) {
        setError('Failed to load data');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isAuthenticated()) {
      router.push('/login');
      return;
    }
    setUser(getUserData());

    // Auto-logout after 15 min
    const cleanup = setupAutoLogout(() => {
      router.push('/login');
    });

    loadData();
    return cleanup;
  }, [router, loadData]);

  const handleCompute = async () => {
    if (!profiles[0]) return;
    setComputing(true);
    setError('');

    try {
      const res = await scoreApi.compute(profiles[0].id);
      setLatestScore(res.data);
      // Reload history to update trend
      const historyRes = await scoreApi.getHistory(profiles[0].id);
      setHistory(historyRes.data.scores || []);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to compute score');
    } finally {
      setComputing(false);
    }
  };

  const handleLogout = () => {
    clearAuth();
    router.push('/login');
  };

  const scoreColor = useMemo(() => {
    if (!latestScore) return '#475569';
    if (latestScore.composite_score >= 750) return '#2dd4bf';
    if (latestScore.composite_score >= 700) return '#2dd4bf';
    if (latestScore.composite_score >= 650) return '#fbbf24';
    return '#f87171';
  }, [latestScore]);

  const riskLabel = useMemo(() => {
    if (!latestScore) return '';
    if (latestScore.composite_score >= 750) return 'Excellent';
    if (latestScore.composite_score >= 700) return 'Good';
    if (latestScore.composite_score >= 650) return 'Fair';
    return 'Needs Work';
  }, [latestScore]);

  const riskBadgeClass = useMemo(() => {
    if (!latestScore) return '';
    switch (latestScore.risk_band) {
      case 'LOW_RISK': return 'badge-low-risk';
      case 'MEDIUM_RISK': return 'badge-medium-risk';
      case 'HIGH_RISK': return 'badge-high-risk';
      case 'VERY_HIGH_RISK': return 'badge-very-high-risk';
      default: return 'badge-medium-risk';
    }
  }, [latestScore]);

  // Calculate dynamic trend compared to previous score
  const trend = useMemo(() => {
    if (history.length < 2) return null;
    const sorted = [...history].sort((a, b) => new Date(a.computed_at).getTime() - new Date(b.computed_at).getTime());
    const latest = sorted[sorted.length - 1].composite_score;
    const previous = sorted[sorted.length - 2].composite_score;
    const diff = latest - previous;
    return {
      diff,
      isPositive: diff >= 0,
      label: `${diff >= 0 ? '+' : ''}${Math.round(diff)} pts`,
    };
  }, [history]);

  // Generate score segments (like the segmented bar in reference)
  const scoreSegments = useMemo(() => {
    if (!latestScore) return [];
    const score = latestScore.composite_score;
    const segments = 8;
    const filled = Math.round((score / 900) * segments);
    return Array.from({ length: segments }, (_, i) => ({
      filled: i < filled,
      color: i < filled
        ? `linear-gradient(135deg, ${i < filled - 1 ? 'rgba(0, 110, 81, 0.6)' : 'rgba(0, 110, 81, 1)'}, rgba(14, 165, 233, ${0.4 + (i / segments) * 0.6}))`
        : 'rgba(255,255,255,0.04)',
    }));
  }, [latestScore]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0a0f1d]">
        <Loader2 className="w-8 h-8 text-[#006e51] animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-8 bg-[#0a0f1d]">
      {/* ── Top Nav ─────────────────────────────────── */}
      <nav className="sticky top-0 z-50 px-6 py-4 flex items-center justify-between border-b border-white/[0.04]" style={{ background: 'rgba(10, 15, 29, 0.85)', backdropFilter: 'blur(20px)' }}>
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#006e51] to-[#e45b25] flex items-center justify-center">
            <Zap className="w-5 h-5 text-white" />
          </div>
          <span className="text-lg font-bold text-white tracking-tight">FinHealth</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm text-slate-500 hidden sm:block">{user?.email}</span>
          <ThemeToggle />
          <button
            onClick={handleLogout}
            className="w-9 h-9 rounded-xl bg-white/[0.04] border border-white/[0.06] flex items-center justify-center hover:bg-white/[0.08] transition-colors"
            title="Logout"
          >
            <LogOut className="w-4 h-4 text-slate-400" />
          </button>
        </div>
      </nav>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-4">
        {/* ── No profile — onboard CTA ──────────────── */}
        {profiles.length === 0 && (
          <div className="card-dark p-12 text-center">
            <Building2 className="w-16 h-16 text-slate-700 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-white mb-2">Welcome!</h2>
            <p className="text-slate-500 mb-6">Set up your business profile to get started.</p>
            <button onClick={() => router.push('/onboard')} className="btn-primary">
              <Plus className="w-5 h-5 inline mr-2" /> Onboard Your Business
            </button>
          </div>
        )}

        {/* ── Has profile ──────────────────────────────── */}
        {profiles.length > 0 && (
          <div className="space-y-5 animate-fade-in">
            {/* Welcome header */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pt-2">
              <div>
                <p className="text-slate-500 text-sm mb-0.5">👋 Welcome back,</p>
                <h1 className="text-2xl font-bold text-white">{profiles[0].business_name}</h1>
              </div>
              <button
                onClick={handleCompute}
                disabled={computing}
                className="btn-primary flex items-center gap-2 text-sm"
              >
                {computing ? (
                  <><Loader2 className="w-4 h-4 animate-spin" /> Computing...</>
                ) : (
                  <><RefreshCw className="w-4 h-4" /> Compute New Score</>
                )}
              </button>
            </div>

            {/* Business pill badges */}
            <div className="flex flex-wrap gap-2">
              <span className="pill-active text-xs">
                {profiles[0].business_type.charAt(0).toUpperCase() + profiles[0].business_type.slice(1)}
              </span>
              {profiles[0].gstin && (
                <span className="pill text-xs">GSTIN: {profiles[0].gstin}</span>
              )}
            </div>

            {error && (
              <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm flex items-center gap-2">
                <AlertCircle className="w-5 h-5 flex-shrink-0" />
                {error}
              </div>
            )}

            {/* ── Score Display ────────────────────────── */}
            {latestScore ? (
              <div className="space-y-4">
                {/* Big Score Card — like the reference app */}
                <div
                  className="card-gradient-subtle p-8 cursor-pointer hover:border-[#006e51]/20 transition-all animate-pulse-glow"
                  onClick={() => router.push(`/score/${latestScore.score_id}`)}
                >
                  <div className="flex items-start justify-between mb-6">
                    <div>
                      <div className="flex items-baseline gap-3">
                        <span className="text-9xl font-black tracking-tighter leading-none" style={{ color: scoreColor }}>
                          {Math.round(latestScore.composite_score)}
                        </span>
                        {trend && (
                          <span className={`text-xs px-2.5 py-1 rounded-full font-bold flex items-center gap-1 ${
                            trend.isPositive
                              ? 'bg-[#006e51]/10 text-emerald-500 border border-[#006e51]/20'
                              : 'bg-red-500/10 text-red-400 border border-red-500/20'
                          }`}>
                            {trend.isPositive ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                            {trend.label}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-3 mt-3">
                        <span className="text-2xl font-semibold text-white">{riskLabel}</span>
                        <span className={riskBadgeClass}>
                          {latestScore.risk_band.replace(/_/g, ' ')}
                        </span>
                      </div>
                    </div>
                    <div className="w-12 h-12 rounded-full border-2 flex items-center justify-center" style={{ borderColor: scoreColor }}>
                      <ArrowUpRight className="w-5 h-5" style={{ color: scoreColor }} />
                    </div>
                  </div>

                  {/* Segmented score bar */}
                  <div className="score-segment-bar mb-4">
                    {scoreSegments.map((seg, i) => (
                      <div
                        key={i}
                        className="score-segment"
                        style={{ background: seg.color }}
                      />
                    ))}
                  </div>
                  <div className="flex justify-between text-xs text-slate-600 mb-6">
                    <span>300</span>
                    <span>630</span>
                    <span>690</span>
                    <span>{Math.round(latestScore.composite_score)}</span>
                  </div>

                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span>Updated {new Date(latestScore.computed_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                    <span className="flex items-center gap-1 text-emerald-500">View details <ChevronRight className="w-3 h-3" /></span>
                  </div>
                </div>

                {/* Sub-Scores + Stats Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                  {/* Sub-scores card */}
                  <div className="card-dark p-6 lg:col-span-2">
                    <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-5">Sub-Scores</h3>
                    <div className="space-y-4">
                      {[
                        { label: 'Cash Flow', value: latestScore.sub_scores.cash_flow, color: '#006e51' },
                        { label: 'GST Compliance', value: latestScore.sub_scores.gst_compliance, color: '#0ea5e9' },
                        { label: 'UPI Velocity', value: latestScore.sub_scores.upi_velocity, color: '#0284c7' },
                        { label: 'EPFO', value: latestScore.sub_scores.epfo, color: '#10b981' },
                        { label: 'Debt Ratio', value: latestScore.sub_scores.debt_ratio, color: '#e45b25' },
                      ].map((item) => (
                        <div key={item.label}>
                          <div className="flex justify-between text-xs mb-1.5">
                            <span className="text-slate-400">{item.label}</span>
                            <span style={{ color: item.color }} className="font-semibold">{item.value.toFixed(0)}</span>
                          </div>
                          <div className="progress-bar h-2">
                            <div
                              className="progress-bar-fill"
                              style={{ width: `${item.value}%`, background: item.color }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Quick stats */}
                  <div className="space-y-4">
                    {/* Default Probability */}
                    <div className="card-dark p-5">
                      <div className="flex items-center gap-2 text-slate-500 text-xs mb-3">
                        <Activity className="w-3.5 h-3.5" />
                        Default Probability
                      </div>
                      <p className="text-3xl font-black text-white">
                        {(latestScore.default_probability * 100).toFixed(2)}
                        <span className="text-lg text-slate-500">%</span>
                      </p>
                    </div>

                    {/* Last Computed */}
                    <div className="card-dark p-5">
                      <div className="flex items-center gap-2 text-slate-500 text-xs mb-3">
                        <Clock className="w-3.5 h-3.5" />
                        Last Computed
                      </div>
                      <p className="text-sm font-medium text-white">
                        {new Date(latestScore.computed_at).toLocaleDateString('en-IN', {
                          day: 'numeric', month: 'long', year: 'numeric'
                        })}
                      </p>
                    </div>

                    {/* Score History link */}
                    <button
                      onClick={() => router.push(`/score/${latestScore.score_id}/history`)}
                      className="card-dark p-5 w-full text-left hover:border-[#006e51]/20 transition-all group"
                    >
                      <div className="flex items-center gap-2 text-slate-500 text-xs mb-2 group-hover:text-emerald-500 transition-colors">
                        <History className="w-3.5 h-3.5" />
                        Score History
                      </div>
                      <p className="text-sm text-slate-400 flex items-center gap-1">
                        View score trend <ChevronRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                      </p>
                    </button>
                  </div>
                </div>

                {/* Security, Consent & Data Governance Controls */}
                <div className="mt-8">
                  <h3 className="text-lg font-bold text-white mb-4">Security & Consent Governance</h3>
                  <SecurityControls msmeId={profiles[0].id} onConsentChange={loadData} />
                </div>
              </div>
            ) : (
              <div className="card-dark p-12 text-center">
                <TrendingUp className="w-16 h-16 text-slate-700 mx-auto mb-4" />
                <h3 className="text-xl font-bold text-white mb-2">No Score Yet</h3>
                <p className="text-slate-500 mb-6">
                  Click &quot;Compute New Score&quot; to generate your first Financial Health Score.
                </p>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
