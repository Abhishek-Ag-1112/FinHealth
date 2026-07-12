'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { scoreApi, msmeApi, type ScoreResponse } from '@/lib/api';
import { isAuthenticated } from '@/lib/auth';
import HealthCard from '@/components/HealthCard';
import PeerBenchmark from '@/components/PeerBenchmark';
import EligibleLoans from '@/components/EligibleLoans';
import ScoreSimulator from '@/components/ScoreSimulator';
import ThemeToggle from '@/components/ThemeToggle';
import { ArrowLeft, Loader2, History, Printer } from 'lucide-react';

export default function ScoreDetailPage() {
  const params = useParams();
  const router = useRouter();
  const scoreId = params.id as string;
  const [score, setScore] = useState<ScoreResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isAuthenticated()) {
      router.push('/login');
      return;
    }

    const loadScore = async () => {
      try {
        // First get profiles to find msme_id
        const profileRes = await msmeApi.list();
        if (profileRes.data.profiles.length > 0) {
          const msmeId = profileRes.data.profiles[0].id;
          // Get the latest score (or could look up by ID if API supported it)
          const scoreRes = await scoreApi.getLatest(msmeId);
          setScore(scoreRes.data);
        }
      } catch (err: any) {
        setError(err.response?.data?.detail || 'Failed to load score');
      } finally {
        setLoading(false);
      }
    };

    loadScore();
  }, [scoreId, router]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-[#006e51] animate-spin" />
      </div>
    );
  }

  if (error || !score) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="card-dark p-8 text-center">
          <p className="text-red-400 mb-4">{error || 'Score not found'}</p>
          <button onClick={() => router.push('/dashboard')} className="btn-primary">
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-8">
      {/* Header */}
      <div className="sticky top-0 z-50 px-6 py-4 flex items-center justify-between no-print" style={{ background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(20px)' }}>
        <button
          onClick={() => router.push('/dashboard')}
          className="flex items-center gap-2 text-slate-500 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
          <span className="text-sm font-medium">Dashboard</span>
        </button>
        <div className="flex items-center gap-3">
          <ThemeToggle />
          <button
            onClick={() => window.print()}
            className="pill flex items-center gap-2 hover:bg-white/5"
            title="Download PDF Report"
          >
            <Printer className="w-4 h-4" />
            <span className="text-sm">Download Report</span>
          </button>
          <button
            onClick={() => router.push(`/score/${scoreId}/history`)}
            className="pill flex items-center gap-2"
          >
            <History className="w-4 h-4" />
            <span className="text-sm">History</span>
          </button>
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 space-y-6">
        {/* Printable header info */}
        <div className="hidden print:block text-center pb-6 border-b border-slate-200 mb-6">
          <h1 className="text-3xl font-bold text-slate-900">Certified Financial Health Report</h1>
          <p className="text-sm text-slate-500 mt-1">Generated for MSME: {scoreId === 'simulated' ? 'Simulated Business' : 'Kirana / Retail Business'}</p>
          <p className="text-xs text-slate-400 mt-0.5">Date: {new Date(score.computed_at).toLocaleDateString('en-IN')}</p>
        </div>

        {/* 1. Overall Score Breakdown */}
        <HealthCard score={score} />

        {/* 2. Peer Benchmarking & Pre-approved Loans */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <PeerBenchmark msmeId={score.msme_id} currentScore={score.composite_score} />
          <EligibleLoans loans={score.eligible_loans} />
        </div>

        {/* 3. Credit Score Simulator */}
        <ScoreSimulator msmeId={score.msme_id} currentScore={score.composite_score} />
      </main>
    </div>
  );
}
