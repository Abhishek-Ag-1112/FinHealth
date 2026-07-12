'use client';

import { useMemo } from 'react';
import {
  RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  Radar, ResponsiveContainer, Tooltip
} from 'recharts';
import {
  TrendingUp, Clock, Brain,
  Lightbulb, Activity, ArrowUpRight, ShieldAlert, CheckCircle2, AlertTriangle
} from 'lucide-react';
import type { ScoreResponse } from '@/lib/api';

interface HealthCardProps {
  score: ScoreResponse;
}

export default function HealthCard({ score }: HealthCardProps) {
  // Score color
  const scoreColor = useMemo(() => {
    if (score.composite_score >= 750) return { hex: '#2dd4bf', label: 'Excellent' };
    if (score.composite_score >= 700) return { hex: '#2dd4bf', label: 'Good' };
    if (score.composite_score >= 650) return { hex: '#fbbf24', label: 'Fair' };
    return { hex: '#f87171', label: 'Needs Work' };
  }, [score.composite_score]);

  // Risk badge class
  const riskBadgeClass = useMemo(() => {
    switch (score.risk_band) {
      case 'LOW_RISK': return 'badge-low-risk';
      case 'MEDIUM_RISK': return 'badge-medium-risk';
      case 'HIGH_RISK': return 'badge-high-risk';
      case 'VERY_HIGH_RISK': return 'badge-very-high-risk';
      default: return 'badge-medium-risk';
    }
  }, [score.risk_band]);

  // Radar chart data
  const radarData = useMemo(() => [
    { subject: 'Cash Flow', value: score.sub_scores.cash_flow, fullMark: 100 },
    { subject: 'GST', value: score.sub_scores.gst_compliance, fullMark: 100 },
    { subject: 'UPI', value: score.sub_scores.upi_velocity, fullMark: 100 },
    { subject: 'EPFO', value: score.sub_scores.epfo, fullMark: 100 },
    { subject: 'Debt', value: score.sub_scores.debt_ratio, fullMark: 100 },
  ], [score.sub_scores]);

  // Sub-score items
  const subScoreItems = useMemo(() => [
    { label: 'Cash Flow', value: score.sub_scores.cash_flow, color: '#2dd4bf' },
    { label: 'GST Compliance', value: score.sub_scores.gst_compliance, color: '#06b6d4' },
    { label: 'UPI Velocity', value: score.sub_scores.upi_velocity, color: '#22d3ee' },
    { label: 'EPFO', value: score.sub_scores.epfo, color: '#34d399' },
    { label: 'Debt Ratio', value: score.sub_scores.debt_ratio, color: '#fbbf24' },
  ], [score.sub_scores]);

  // Score segments
  const scoreSegments = useMemo(() => {
    const s = score.composite_score;
    const segments = 8;
    const filled = Math.round((s / 900) * segments);
    return Array.from({ length: segments }, (_, i) => ({
      filled: i < filled,
      color: i < filled
        ? `linear-gradient(135deg, rgba(45, 212, 191, ${0.4 + (i / segments) * 0.6}), rgba(6, 182, 212, ${0.3 + (i / segments) * 0.7}))`
        : 'rgba(255,255,255,0.04)',
    }));
  }, [score.composite_score]);

  // SHAP items parsed for visualization
  const shapItems = useMemo(() => {
    if (!score.shap_values) return [];
    
    const featureLabels: Record<string, string> = {
      monthly_revenue: "Monthly Revenue",
      gst_compliance_rate: "GST Filing Compliance",
      upi_inflow_ratio: "UPI Inward Payment Ratio",
      upi_unique_payers: "Unique UPI Customers",
      upi_txn_count: "Total UPI Transactions",
      epfo_regular: "EPFO Contribution Regularity",
      employee_count: "Workforce Employee Count",
      emi_to_revenue_ratio: "EMI to Monthly Revenue",
      credit_history_months: "Credit History Duration",
      bank_balance_avg: "Average Monthly Bank Balance",
    };

    return Object.entries(score.shap_values).map(([key, val]) => {
      // In binary classification:
      // Negative SHAP value = reduces probability of default (positive/improves score)
      // Positive SHAP value = increases probability of default (negative/reduces score)
      const helpsScore = val < 0; 
      const impactScore = Math.min(100, Math.round(Math.abs(val) * 1500));
      return {
        key,
        label: featureLabels[key] || key,
        value: val,
        helpsScore,
        impactScore,
      };
    }).sort((a, b) => b.impactScore - a.impactScore); // Sort by highest absolute impact
  }, [score.shap_values]);

  // Extract improvement tips from claude explanation
  const improvementTips = useMemo(() => {
    const text = score.claude_explanation || '';
    const lines = text.split('\n').filter(l => l.trim());
    const tips: string[] = [];
    for (const line of lines) {
      const match = line.match(/^\d+[\)\.]\s*(.+)/);
      if (match) tips.push(match[1]);
    }
    if (tips.length === 0) {
      const lastPara = lines[lines.length - 1] || '';
      const sentences = lastPara.split(/(?<=[.!?])\s+/);
      return sentences.slice(-2);
    }
    return tips.slice(0, 3);
  }, [score.claude_explanation]);

  const formattedDate = new Date(score.computed_at).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <div className="space-y-5 animate-fade-in">
      {/* ── Top Row: Score + Radar ─────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Composite Score Card */}
        <div className="card-gradient-subtle p-8 flex flex-col items-center justify-center text-center relative overflow-hidden">
          {/* Decorative glow */}
          <div
            className="absolute -top-24 -right-24 w-64 h-64 rounded-full opacity-15 blur-[80px]"
            style={{ background: scoreColor.hex }}
          />

          <p className="text-xs text-slate-500 uppercase tracking-widest mb-4">Financial Health Score</p>

          <span
            className="text-9xl font-black tracking-tighter leading-none"
            style={{ color: scoreColor.hex }}
          >
            {Math.round(score.composite_score)}
          </span>

          <div className="flex items-center gap-3 mt-4 mb-5">
            <span className="text-xl font-semibold text-white">{scoreColor.label}</span>
            <span className={riskBadgeClass}>
              {score.risk_band.replace(/_/g, ' ')}
            </span>
          </div>

          {/* Segmented bar */}
          <div className="score-segment-bar w-full max-w-xs mb-3">
            {scoreSegments.map((seg, i) => (
              <div
                key={i}
                className="score-segment"
                style={{ background: seg.color }}
              />
            ))}
          </div>
          <div className="flex justify-between w-full max-w-xs text-[10px] text-slate-600 mb-5">
            <span>300</span>
            <span>630</span>
            <span>690</span>
            <span>{Math.round(score.composite_score)}</span>
          </div>

          {/* Stats row */}
          <div className="flex items-center gap-6 text-slate-500 text-xs">
            <div className="flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5" />
              Default: <strong className="text-slate-300">{(score.default_probability * 100).toFixed(2)}%</strong>
            </div>
            <div className="flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" />
              {formattedDate}
            </div>
          </div>
        </div>

        {/* Radar Chart */}
        <div className="card-dark p-6">
          <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-4">
            Score Breakdown
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            <RadarChart data={radarData}>
              <PolarGrid stroke="rgba(255, 255, 255, 0.06)" />
              <PolarAngleAxis
                dataKey="subject"
                tick={{ fill: '#64748b', fontSize: 11 }}
              />
              <PolarRadiusAxis
                angle={90}
                domain={[0, 100]}
                tick={{ fill: '#334155', fontSize: 10 }}
                axisLine={false}
              />
              <Radar
                name="Score"
                dataKey="value"
                stroke={scoreColor.hex}
                fill={scoreColor.hex}
                fillOpacity={0.15}
                strokeWidth={2}
              />
              <Tooltip
                contentStyle={{
                  background: '#111111',
                  border: '1px solid rgba(255, 255, 255, 0.08)',
                  borderRadius: '16px',
                  color: '#e2e8f0',
                }}
              />
            </RadarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* ── Sub-Score Progress Bars ────────────────── */}
      <div className="card-dark p-6">
        <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-6">
          Detailed Sub-Scores
        </h3>
        <div className="space-y-5">
          {subScoreItems.map((item) => (
            <div key={item.label}>
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm font-medium text-slate-400">{item.label}</span>
                <span className="text-sm font-bold" style={{ color: item.color }}>
                  {item.value.toFixed(0)}/100
                </span>
              </div>
              <div className="progress-bar">
                <div
                  className="progress-bar-fill"
                  style={{
                    width: `${item.value}%`,
                    background: item.color,
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── explainable AI: SHAP Force Plot Breakdown ── */}
      <div className="card-dark p-6">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider">
            Model Feature Impact (Explainable AI)
          </h3>
          <span className="text-[10px] text-slate-600 bg-white/[0.03] px-2.5 py-1 rounded-full border border-white/[0.06]">
            SHAP Engine v1.0
          </span>
        </div>
        <div className="space-y-4">
          {shapItems.map((item) => (
            <div key={item.key} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3.5 rounded-2xl bg-white/[0.01] border border-white/[0.04]">
              <div className="flex items-start gap-3">
                <div className="mt-0.5">
                  {item.helpsScore ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  ) : (
                    <ShieldAlert className="w-4 h-4 text-red-400" />
                  )}
                </div>
                <div>
                  <span className="text-sm font-medium text-white block">{item.label}</span>
                  <span className="text-xs text-slate-600 font-mono">
                    Value: {item.value > 0 ? `+${item.value.toFixed(4)}` : item.value.toFixed(4)}
                  </span>
                </div>
              </div>

              {/* SHAP impact slider */}
              <div className="flex items-center gap-3 min-w-[200px]">
                <div className="text-xs text-slate-500 w-12 text-right">
                  {item.helpsScore ? 'Positive' : 'Negative'}
                </div>
                <div className="flex-1 bg-white/[0.04] h-2.5 rounded-full overflow-hidden relative">
                  <div
                    className={`h-full rounded-full ${item.helpsScore ? 'bg-emerald-500' : 'bg-red-400'}`}
                    style={{
                      width: `${item.impactScore}%`,
                      marginLeft: item.helpsScore ? '0' : 'auto',
                    }}
                  />
                </div>
                <div className="text-xs font-bold font-mono text-slate-400 w-8">
                  {item.impactScore}%
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── AI Explanation ─────────────────────────── */}
      <div className="card-dark p-6 border-l-2" style={{ borderLeftColor: '#006e51' }}>
        <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-4 flex items-center gap-2">
          <Brain className="w-4 h-4 text-emerald-500" />
          AI-Powered Analysis
        </h3>
        <div className="p-5 rounded-2xl bg-[#006e51]/[0.04] border border-[#006e51]/10">
          <p className="text-sm text-slate-400 leading-relaxed whitespace-pre-line">
            {score.claude_explanation}
          </p>
        </div>
      </div>

      {/* ── Improvement Tips ──────────────────────── */}
      {improvementTips.length > 0 && (
        <div className="card-dark p-6">
          <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-4 flex items-center gap-2">
            <Lightbulb className="w-4 h-4 text-amber-400" />
            What Improves Your Score
          </h3>
          <div className="space-y-3">
            {improvementTips.map((tip, i) => (
              <div key={i} className="flex items-start gap-3 p-4 rounded-2xl bg-amber-500/[0.04] border border-amber-500/10">
                <div className="w-6 h-6 rounded-full bg-amber-500/15 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <span className="text-xs font-bold text-amber-400">{i + 1}</span>
                </div>
                <p className="text-sm text-slate-400">{tip}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
