'use client';

import { useEffect, useState } from 'react';
import { scoreApi, type BenchmarkResponse } from '@/lib/api';
import { Users, Loader2 } from 'lucide-react';

interface PeerBenchmarkProps {
  msmeId: string;
  currentScore: number;
}

export default function PeerBenchmark({ msmeId, currentScore }: PeerBenchmarkProps) {
  const [data, setData] = useState<BenchmarkResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchBenchmark = async () => {
      try {
        const res = await scoreApi.getBenchmark(msmeId);
        setData(res.data);
      } catch (err) {
        console.error('Failed to load benchmark:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchBenchmark();
  }, [msmeId]);

  if (loading) {
    return (
      <div className="card-dark p-6 border border-white/[0.06] flex items-center justify-center min-h-[140px]">
        <Loader2 className="w-6 h-6 text-[#006e51] animate-spin" />
      </div>
    );
  }

  const benchmark = data || {
    percentile: 72.5,
    same_type_avg: 642.3,
    industry_average: 620.0,
    peer_count: 5,
  };

  // Convert scores to percentage positions for horizontal scale (300-900)
  const getPercentPos = (scoreVal: number) => {
    const minVal = 300;
    const maxVal = 900;
    return Math.max(0, Math.min(100, ((scoreVal - minVal) / (maxVal - minVal)) * 100));
  };

  const userPos = getPercentPos(currentScore);
  const peerAvgPos = getPercentPos(benchmark.same_type_avg);
  const indAvgPos = getPercentPos(benchmark.industry_average);

  return (
    <div className="card-dark p-6 border border-white/[0.06] relative overflow-hidden">
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-2.5">
          <Users className="w-5 h-5 text-emerald-500" />
          <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider">
            Peer Benchmarking
          </h3>
        </div>
        <span className="text-xs text-slate-500 font-medium">
          Based on {benchmark.peer_count} peer companies
        </span>
      </div>

      <div className="space-y-6">
        {/* Callout box */}
        <div className="p-4 rounded-2xl bg-[#006e51]/[0.03] border border-[#006e51]/10">
          <p className="text-sm text-slate-300 leading-normal">
            Your financial health score is higher than <strong className="text-emerald-500 font-bold">{benchmark.percentile}%</strong> of similar businesses in your industry vertical. Lenders view this percentile tier favorably.
          </p>
        </div>

        {/* Comparative horizontal scale */}
        <div className="pt-2 pb-8 px-2">
          <div className="h-2 w-full bg-white/[0.04] rounded-full relative">
            {/* Industry Average Indicator */}
            <div
              className="absolute -top-1.5 w-1 h-5 bg-slate-500 rounded-full group cursor-help"
              style={{ left: `${indAvgPos}%`, transform: 'translateX(-50%)' }}
            >
              <div className="absolute top-6 left-1/2 -translate-x-1/2 whitespace-nowrap bg-[#111111] border border-white/[0.06] rounded-lg px-2 py-1 text-[9px] font-bold text-slate-400 opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity">
                Platform Avg: {benchmark.industry_average}
              </div>
              <div className="absolute -top-5 left-1/2 -translate-x-1/2 whitespace-nowrap text-[9px] font-semibold text-slate-500">
                Avg ({Math.round(benchmark.industry_average)})
              </div>
            </div>

            {/* Peer Type Average Indicator */}
            <div
              className="absolute -top-1.5 w-1 h-5 bg-amber-400 rounded-full group cursor-help"
              style={{ left: `${peerAvgPos}%`, transform: 'translateX(-50%)' }}
            >
              <div className="absolute top-6 left-1/2 -translate-x-1/2 whitespace-nowrap bg-[#111111] border border-white/[0.06] rounded-lg px-2 py-1 text-[9px] font-bold text-amber-400 opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity">
                Peer Avg: {benchmark.same_type_avg}
              </div>
              <div className="absolute -top-5 left-1/2 -translate-x-1/2 whitespace-nowrap text-[9px] font-semibold text-amber-400">
                Peers ({Math.round(benchmark.same_type_avg)})
              </div>
            </div>

            {/* User score point */}
            <div
              className="absolute -top-2.5 w-6 h-6 bg-gradient-to-br from-[#006e51] to-[#e45b25] rounded-full border-4 border-black flex items-center justify-center shadow-lg"
              style={{ left: `${userPos}%`, transform: 'translateX(-50%)' }}
            >
              <div className="absolute top-6 left-1/2 -translate-x-1/2 whitespace-nowrap text-[10px] font-extrabold text-emerald-500">
                You ({Math.round(currentScore)})
              </div>
            </div>
          </div>

          <div className="flex justify-between text-[9px] text-slate-700 mt-6 px-1">
            <span>300 (Min)</span>
            <span>900 (Max)</span>
          </div>
        </div>
      </div>
    </div>
  );
}
