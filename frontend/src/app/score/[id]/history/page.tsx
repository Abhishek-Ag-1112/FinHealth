'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { scoreApi, msmeApi, type ScoreHistoryItem } from '@/lib/api';
import { isAuthenticated } from '@/lib/auth';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, ReferenceLine, Area, ComposedChart
} from 'recharts';
import { ArrowLeft, Loader2, TrendingUp, TrendingDown, Minus, CheckCircle2, XCircle } from 'lucide-react';
import ThemeToggle from '@/components/ThemeToggle';

export default function ScoreHistoryPage() {
  const params = useParams();
  const router = useRouter();
  const [scores, setScores] = useState<ScoreHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isAuthenticated()) {
      router.push('/login');
      return;
    }

    const loadHistory = async () => {
      try {
        const profileRes = await msmeApi.list();
        if (profileRes.data.profiles.length > 0) {
          const msmeId = profileRes.data.profiles[0].id;
          const historyRes = await scoreApi.getHistory(msmeId);
          // Reverse so oldest is first (for chart)
          setScores([...historyRes.data.scores].reverse());
        }
      } catch (err: any) {
        setError(err.response?.data?.detail || 'Failed to load history');
      } finally {
        setLoading(false);
      }
    };

    loadHistory();
  }, [router]);

  // Chart data
  const chartData = scores.map((s) => ({
    date: new Date(s.computed_at).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' }),
    score: Math.round(s.composite_score),
    cashFlow: s.sub_scores.cash_flow,
    gst: s.sub_scores.gst_compliance,
    upi: s.sub_scores.upi_velocity,
    epfo: s.sub_scores.epfo,
    debtRatio: s.sub_scores.debt_ratio,
  }));

  // Score trend
  const trend = scores.length >= 2
    ? scores[scores.length - 1].composite_score - scores[scores.length - 2].composite_score
    : 0;

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-[#006e51] animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-8">
      {/* Header */}
      <div className="sticky top-0 z-50 px-6 py-4 flex items-center justify-between no-print" style={{ background: 'rgba(10,15,29,0.85)', backdropFilter: 'blur(20px)' }}>
        <button
          onClick={() => router.push('/dashboard')}
          className="flex items-center gap-2 text-slate-500 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
          <span className="text-sm font-medium">Dashboard</span>
        </button>
        <ThemeToggle />
      </div>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 space-y-5">
        {/* Title row */}
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-white">Score History</h1>
          {trend !== 0 && (
            <div className={`pill-active flex items-center gap-1.5 ${trend > 0 ? '' : '!bg-red-500/15 !border-red-500/30 !text-red-400'}`}>
              {trend > 0 ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
              <span className="font-semibold text-sm">{trend > 0 ? '+' : ''}{trend.toFixed(0)} pts</span>
            </div>
          )}
        </div>

        {scores.length === 0 ? (
          <div className="card-dark p-12 text-center">
            <Minus className="w-12 h-12 text-slate-700 mx-auto mb-4" />
            <p className="text-slate-500">No score history available yet.</p>
          </div>
        ) : (
          <>
            {/* Line Chart */}
            <div className="card-dark p-6">
              <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-4">Composite Score Over Time</h3>
              <ResponsiveContainer width="100%" height={350}>
                <ComposedChart data={chartData}>
                  <defs>
                    <linearGradient id="scoreGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2dd4bf" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#2dd4bf" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                  <XAxis
                    dataKey="date"
                    tick={{ fill: '#475569', fontSize: 11 }}
                    axisLine={{ stroke: 'rgba(255,255,255,0.06)' }}
                  />
                  <YAxis
                    domain={[300, 900]}
                    tick={{ fill: '#475569', fontSize: 11 }}
                    axisLine={{ stroke: 'rgba(255,255,255,0.06)' }}
                  />
                  <Tooltip
                    contentStyle={{
                      background: '#111111',
                      border: '1px solid rgba(255, 255, 255, 0.08)',
                      borderRadius: '16px',
                      color: '#e2e8f0',
                    }}
                  />
                  {/* Risk zone reference lines */}
                  <ReferenceLine
                    y={750}
                    stroke="#2dd4bf"
                    strokeDasharray="5 5"
                    strokeOpacity={0.3}
                    label={{ value: 'Low Risk', fill: '#2dd4bf', fontSize: 10, position: 'right' }}
                  />
                  <ReferenceLine
                    y={650}
                    stroke="#fbbf24"
                    strokeDasharray="5 5"
                    strokeOpacity={0.3}
                    label={{ value: 'Medium Risk', fill: '#fbbf24', fontSize: 10, position: 'right' }}
                  />
                  <Area
                    type="monotone"
                    dataKey="score"
                    stroke="#2dd4bf"
                    fill="url(#scoreGradient)"
                    strokeWidth={0}
                  />
                  <Line
                    type="monotone"
                    dataKey="score"
                    stroke="#2dd4bf"
                    strokeWidth={3}
                    dot={{ fill: '#2dd4bf', r: 6, strokeWidth: 2, stroke: '#000000' }}
                    activeDot={{ r: 8, fill: '#2dd4bf', stroke: '#fff', strokeWidth: 2 }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>

            {/* Timeline grid — like the reference app check/cross grid */}
            <div className="card-dark p-6">
              <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-4">Score Timeline</h3>
              <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-3">
                {[...scores].reverse().map((s, i) => {
                  const isGood = s.composite_score >= 650;
                  return (
                    <div key={s.id} className="text-center">
                      <p className="text-[10px] text-slate-600 mb-1.5">
                        {new Date(s.computed_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                      </p>
                      <div className={`timeline-cell mx-auto ${isGood ? 'timeline-check' : 'timeline-cross'}`}>
                        {isGood ? (
                          <CheckCircle2 className="w-4 h-4" />
                        ) : (
                          <XCircle className="w-4 h-4" />
                        )}
                      </div>
                      <p className="text-[10px] mt-1 font-semibold" style={{
                        color: s.composite_score >= 750 ? '#2dd4bf' : s.composite_score >= 650 ? '#fbbf24' : '#f87171'
                      }}>
                        {Math.round(s.composite_score)}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Score table */}
            <div className="card-dark p-6">
              <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-4">All Scores</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-slate-600 border-b border-white/[0.06]">
                      <th className="pb-3 pr-4 font-medium">Date</th>
                      <th className="pb-3 pr-4 font-medium">Score</th>
                      <th className="pb-3 pr-4 font-medium">Risk</th>
                      <th className="pb-3 pr-4 font-medium">Cash Flow</th>
                      <th className="pb-3 pr-4 font-medium">GST</th>
                      <th className="pb-3 pr-4 font-medium">UPI</th>
                      <th className="pb-3 pr-4 font-medium">EPFO</th>
                      <th className="pb-3 font-medium">Debt</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...scores].reverse().map((s) => (
                      <tr key={s.id} className="border-b border-white/[0.03] hover:bg-white/[0.02] transition-colors">
                        <td className="py-3.5 pr-4 text-slate-400">
                          {new Date(s.computed_at).toLocaleDateString('en-IN', {
                            day: 'numeric', month: 'short', year: 'numeric'
                          })}
                        </td>
                        <td className="py-3.5 pr-4 font-bold" style={{
                          color: s.composite_score >= 750 ? '#2dd4bf' : s.composite_score >= 650 ? '#fbbf24' : '#f87171'
                        }}>
                          {Math.round(s.composite_score)}
                        </td>
                        <td className="py-3.5 pr-4">
                          <span className={
                            s.risk_band === 'LOW_RISK' ? 'badge-low-risk' :
                            s.risk_band === 'MEDIUM_RISK' ? 'badge-medium-risk' :
                            s.risk_band === 'HIGH_RISK' ? 'badge-high-risk' :
                            'badge-very-high-risk'
                          }>
                            {s.risk_band.replace(/_/g, ' ')}
                          </span>
                        </td>
                        <td className="py-3.5 pr-4 text-slate-400">{s.sub_scores.cash_flow.toFixed(0)}</td>
                        <td className="py-3.5 pr-4 text-slate-400">{s.sub_scores.gst_compliance.toFixed(0)}</td>
                        <td className="py-3.5 pr-4 text-slate-400">{s.sub_scores.upi_velocity.toFixed(0)}</td>
                        <td className="py-3.5 pr-4 text-slate-400">{s.sub_scores.epfo.toFixed(0)}</td>
                        <td className="py-3.5 text-slate-400">{s.sub_scores.debt_ratio.toFixed(0)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
