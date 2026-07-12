'use client';

import { useState, useEffect, useRef } from 'react';
import { scoreApi, type ScoreResponse, type ScoreSimulationRequest } from '@/lib/api';
import { Loader2, Sparkles, TrendingUp, HelpCircle } from 'lucide-react';

interface ScoreSimulatorProps {
  msmeId: string;
  currentScore: number;
}

export default function ScoreSimulator({ msmeId, currentScore }: ScoreSimulatorProps) {
  const [loading, setLoading] = useState(false);
  const [simulatedScore, setSimulatedScore] = useState<number | null>(null);
  const [simulatedRisk, setSimulatedRisk] = useState<string | null>(null);

  // Core adjustable drivers
  const [gstCompliance, setGstCompliance] = useState(85);
  const [emiToRevenue, setEmiToRevenue] = useState(25);
  const [bankBalance, setBankBalance] = useState(500000);
  const [upiInflowRatio, setUpiInflowRatio] = useState(70);
  const [epfoRegular, setEpfoRegular] = useState(90);

  const debounceTimer = useRef<NodeJS.Timeout | null>(null);

  const triggerSimulation = async () => {
    setLoading(true);
    try {
      // Assemble full 10-feature request expected by ML model
      const requestPayload: ScoreSimulationRequest = {
        monthly_revenue: 1200000.0, // Fixed baseline values for non-adjustable ones
        gst_compliance_rate: gstCompliance / 100,
        upi_inflow_ratio: upiInflowRatio / 100,
        upi_unique_payers: 240,
        upi_txn_count: 1800,
        epfo_regular: epfoRegular / 100,
        employee_count: 18,
        emi_to_revenue_ratio: emiToRevenue / 100,
        credit_history_months: 36,
        bank_balance_avg: bankBalance,
      };

      const res = await scoreApi.simulate(msmeId, requestPayload);
      setSimulatedScore(Math.round(res.data.composite_score));
      setSimulatedRisk(res.data.risk_band.replace(/_/g, ' '));
    } catch (err) {
      console.error('Simulation failed:', err);
    } finally {
      setLoading(false);
    }
  };

  // Run simulation when sliders change (debounced)
  useEffect(() => {
    if (debounceTimer.current) clearTimeout(debounceTimer.current);

    debounceTimer.current = setTimeout(() => {
      triggerSimulation();
    }, 400);

    return () => {
      if (debounceTimer.current) clearTimeout(debounceTimer.current);
    };
  }, [gstCompliance, emiToRevenue, bankBalance, upiInflowRatio, epfoRegular]);

  const scoreDiff = simulatedScore ? simulatedScore - Math.round(currentScore) : 0;

  return (
    <div className="card-dark p-6 border border-white/[0.06] no-print relative overflow-hidden">
      {/* Background glow decoration */}
      <div className="absolute top-0 right-0 w-32 h-32 bg-[#006e51]/5 rounded-full blur-2xl" />

      <div className="flex items-center gap-2 mb-6">
        <Sparkles className="w-5 h-5 text-emerald-500" />
        <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider">
          "What-If" Credit Score Simulator
        </h3>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Sliders panel */}
        <div className="space-y-5">
          {/* GST compliance */}
          <div>
            <div className="flex justify-between text-sm mb-2">
              <span className="text-slate-400">GST Filing Compliance</span>
              <span className="text-emerald-500 font-semibold">{gstCompliance}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="100"
              value={gstCompliance}
              onChange={(e) => setGstCompliance(Number(e.target.value))}
              className="w-full accent-[#006e51] cursor-pointer h-1 bg-white/10 rounded-full"
            />
          </div>

          {/* EMI to revenue */}
          <div>
            <div className="flex justify-between text-sm mb-2">
              <span className="text-slate-400">EMI-to-Revenue Ratio</span>
              <span className="text-amber-500 font-semibold">{emiToRevenue}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="80"
              value={emiToRevenue}
              onChange={(e) => setEmiToRevenue(Number(e.target.value))}
              className="w-full accent-[#006e51] cursor-pointer h-1 bg-white/10 rounded-full"
            />
          </div>

          {/* Average bank balance */}
          <div>
            <div className="flex justify-between text-sm mb-2">
              <span className="text-slate-400">Average Bank Balance</span>
              <span className="text-emerald-500 font-semibold">₹{(bankBalance / 100000).toFixed(1)} Lakhs</span>
            </div>
            <input
              type="range"
              min="0"
              max="2000000"
              step="50000"
              value={bankBalance}
              onChange={(e) => setBankBalance(Number(e.target.value))}
              className="w-full accent-[#006e51] cursor-pointer h-1 bg-white/10 rounded-full"
            />
          </div>

          {/* UPI inflow */}
          <div>
            <div className="flex justify-between text-sm mb-2">
              <span className="text-slate-400">UPI Inflow Ratio</span>
              <span className="text-emerald-500 font-semibold">{upiInflowRatio}%</span>
            </div>
            <input
              type="range"
              min="10"
              max="100"
              value={upiInflowRatio}
              onChange={(e) => setUpiInflowRatio(Number(e.target.value))}
              className="w-full accent-[#006e51] cursor-pointer h-1 bg-white/10 rounded-full"
            />
          </div>

          {/* EPFO regularity */}
          <div>
            <div className="flex justify-between text-sm mb-2">
              <span className="text-slate-400">EPFO Contribution Regularity</span>
              <span className="text-emerald-500 font-semibold">{epfoRegular}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="100"
              value={epfoRegular}
              onChange={(e) => setEpfoRegular(Number(e.target.value))}
              className="w-full accent-[#006e51] cursor-pointer h-1 bg-white/10 rounded-full"
            />
          </div>
        </div>

        {/* Live Preview Score panel */}
        <div className="flex flex-col items-center justify-center p-6 rounded-2xl bg-white/[0.02] border border-white/[0.04] text-center min-h-[220px]">
          {loading ? (
            <div className="space-y-3">
              <Loader2 className="w-8 h-8 text-[#006e51] animate-spin mx-auto" />
              <p className="text-sm text-slate-500 font-medium">Re-calculating credit model...</p>
            </div>
          ) : (
            <div className="space-y-4 animate-fade-in">
              <p className="text-xs text-slate-500 uppercase tracking-widest font-semibold">Simulated Credit Score</p>
              
              <div className="relative inline-block">
                <span className="text-7xl font-black text-white tracking-tighter">
                  {simulatedScore || Math.round(currentScore)}
                </span>
                {scoreDiff !== 0 && (
                  <span className={`absolute -top-1.5 -right-16 text-xs px-2 py-0.5 rounded-full font-bold flex items-center gap-0.5 ${
                    scoreDiff > 0 ? 'bg-[#006e51]/10 text-emerald-500 border border-[#006e51]/20' : 'bg-red-500/10 text-red-400 border border-red-500/20'
                  }`}>
                    {scoreDiff > 0 ? `+${scoreDiff}` : scoreDiff} pts
                  </span>
                )}
              </div>

              <div className="flex items-center justify-center gap-2">
                <span className="text-slate-400 text-sm font-semibold">Risk Level:</span>
                <span className={`text-sm font-bold uppercase tracking-wider ${
                  (simulatedScore || currentScore) >= 750 ? 'text-emerald-500' : (simulatedScore || currentScore) >= 650 ? 'text-amber-500' : 'text-red-400'
                }`}>
                  {simulatedRisk || 'Calculating...'}
                </span>
              </div>

              <p className="text-xs text-slate-600 max-w-[280px] leading-normal">
                Adjust sliders on the left to see how GST filings, debt ratio, and cash flow affect your lender eligibility.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
