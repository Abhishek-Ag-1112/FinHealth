'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { isAuthenticated, getUserData } from '@/lib/auth';
import {
  Shield, TrendingUp, Brain, Lock, ArrowRight, Zap, CheckCircle2,
  FileText, ShieldCheck, Calculator, Sparkles, Server, Network
} from 'lucide-react';
import ThemeToggle from '@/components/ThemeToggle';
import Link from 'next/link';

export default function HomePage() {
  const router = useRouter();
  const [isLogged, setIsLogged] = useState(false);

  // ── Interactive Landing Page Dial States ──────────────────
  const [revenue, setRevenue] = useState(1500000); // INR
  const [gstCompliance, setGstCompliance] = useState(90); // %
  const [employees, setEmployees] = useState(12); // Count
  const [emiRatio, setEmiRatio] = useState(25); // %

  // Calculate a simulated real-time score on the landing page based on inputs
  const simulatedScore = (() => {
    // Base score is 550
    let score = 550;
    
    // Revenue contribution (up to +120)
    score += Math.min(120, (revenue / 5000000) * 120);
    
    // GST compliance contribution (up to +100)
    score += (gstCompliance / 100) * 100;
    
    // Employees contribution (up to +50)
    score += Math.min(50, (employees / 40) * 50);
    
    // EMI Ratio deduction (up to -200)
    score -= (emiRatio / 100) * 200;
    
    // Cap score between 300 and 900
    return Math.max(300, Math.min(900, Math.round(score)));
  })();

  const scoreRiskBand = (() => {
    if (simulatedScore >= 750) return { label: 'Low Risk (Prime)', color: 'text-emerald-500 border-emerald-500/20 bg-emerald-500/5', bg: 'from-emerald-500/20 to-emerald-600/20' };
    if (simulatedScore >= 650) return { label: 'Medium Risk', color: 'text-sky-500 border-sky-500/20 bg-sky-500/5', bg: 'from-sky-500/20 to-sky-600/20' };
    if (simulatedScore >= 500) return { label: 'High Risk', color: 'text-amber-500 border-amber-500/20 bg-amber-500/5', bg: 'from-amber-500/20 to-orange-500/20' };
    return { label: 'Very High Risk', color: 'text-rose-500 border-rose-500/20 bg-rose-500/5', bg: 'from-rose-500/20 to-red-500/20' };
  })();

  useEffect(() => {
    if (isAuthenticated()) {
      setIsLogged(true);
      const userData = getUserData();
      if (userData?.role === 'LOAN_OFFICER' || userData?.role === 'ADMIN') {
        router.push('/lender-dashboard');
      } else {
        router.push('/dashboard');
      }
    }
  }, [router]);

  return (
    <div className="min-h-screen flex flex-col bg-[#0a0f1d] text-slate-100 selection:bg-[#006e51] selection:text-white">
      {/* ── Navbar ────────────────────────────────────── */}
      <nav className="sticky top-0 z-50 px-6 py-4 flex items-center justify-between border-b border-white/[0.03]" style={{ background: 'rgba(10, 15, 29, 0.75)', backdropFilter: 'blur(20px)' }}>
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#006e51] to-[#e45b25] flex items-center justify-center">
            <Zap className="w-4.5 h-4.5 text-white" />
          </div>
          <span className="text-sm font-bold text-white tracking-tight leading-none">MSME FinHealth</span>
        </div>
        <div className="flex items-center gap-4">
          <ThemeToggle />
          {isLogged ? (
            <button
              onClick={() => {
                const userData = getUserData();
                router.push(userData?.role === 'LOAN_OFFICER' ? '/lender-dashboard' : '/dashboard');
              }}
              className="px-4 py-2.5 rounded-full text-xs font-bold bg-white text-black hover:bg-slate-200 transition-colors"
            >
              Go to Dashboard
            </button>
          ) : (
            <>
              <Link href="/login" className="text-xs font-semibold text-slate-400 hover:text-white transition-colors">
                Sign In
              </Link>
              <Link
                href="/register"
                className="px-4 py-2.5 rounded-full text-xs font-bold bg-gradient-to-br from-[#006e51] to-[#0ea5e9] text-white hover:brightness-110 transition-all shadow-lg shadow-emerald-500/10"
              >
                Register Free
              </Link>
            </>
          )}
        </div>
      </nav>

      {/* Hero Header */}
      <main className="flex-1">
        <section className="px-4 py-20 lg:py-28 max-w-7xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
            {/* Left Column: Heading */}
            <div className="lg:col-span-6 space-y-6 text-center lg:text-left">
              {/* Security Badge */}
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-[#006e51]/20 bg-[#006e51]/5 text-emerald-500 text-xs font-semibold">
                <Shield className="w-3.5 h-3.5" />
                <span>RBI Account Aggregator Privacy Architecture</span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-[1.05] text-white">
                Explainable AI
                <br />
                <span className="bg-gradient-to-r from-[#006e51] via-emerald-500 to-sky-400 bg-clip-text text-transparent">
                  Credit Scoring
                </span>
                <br />
                for Indian MSMEs.
              </h1>

              <p className="text-sm sm:text-base text-slate-500 max-w-lg mx-auto lg:mx-0 leading-relaxed">
                Connect bank statements, GSTIN, UPI transactions, and EPFO payroll records securely. Compute your composite score with real-time SHAP factor impacts and plain-English Claude AI advice.
              </p>

              <div className="flex flex-col sm:flex-row gap-3 justify-center lg:justify-start pt-2">
                <Link
                  href="/register"
                  className="px-6 py-3.5 rounded-full bg-gradient-to-br from-[#006e51] to-[#0ea5e9] hover:brightness-110 transition-all text-white font-bold text-sm flex items-center justify-center gap-1.5 shadow-lg shadow-emerald-500/10"
                >
                  Apply For Score <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/login"
                  className="px-6 py-3.5 rounded-full border border-white/10 hover:border-white/20 bg-white/5 hover:bg-white/10 text-white font-bold text-sm flex items-center justify-center"
                >
                  Underwriter Login
                </Link>
              </div>
            </div>

            {/* Right Column: Live Interactive Credit Score Dial (WOW Factor) */}
            <div className="lg:col-span-6">
              <div className="p-6 sm:p-8 rounded-3xl bg-white/[0.01] border border-white/[0.04] relative overflow-hidden backdrop-blur-md shadow-2xl">
                {/* Glow ring backing */}
                <div className={`absolute -top-1/4 -right-1/4 w-80 h-80 rounded-full bg-gradient-to-br ${scoreRiskBand.bg} filter blur-3xl opacity-20 transition-all duration-500`} />
                
                <div className="flex items-center gap-2 mb-6">
                  <Sparkles className="w-4 h-4 text-emerald-500" />
                  <span className="text-[10px] uppercase font-bold tracking-wider text-slate-500">Live Landing Simulator</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
                  {/* Dial Display */}
                  <div className="text-center space-y-3 flex flex-col items-center">
                    <div className="relative w-36 h-36 rounded-full border border-white/5 flex items-center justify-center shadow-inner">
                      {/* Interactive Glow Border based on score */}
                      <div className="absolute inset-1.5 rounded-full border border-dashed border-[#006e51]/20 animate-spin-slow" />
                      <div className="flex flex-col">
                        <span className="text-3xl font-black text-white font-mono tracking-tight">{simulatedScore}</span>
                        <span className="text-[9px] text-slate-500 font-bold uppercase tracking-wider mt-0.5">Composite Score</span>
                      </div>
                    </div>
                    
                    <span className={`px-2.5 py-0.5 text-[9px] font-bold uppercase tracking-wider border rounded-full ${scoreRiskBand.color}`}>
                      {scoreRiskBand.label}
                    </span>
                  </div>

                  {/* Interactive Sliders */}
                  <div className="space-y-4">
                    <div>
                      <div className="flex justify-between text-[10px] font-bold text-slate-400 mb-1">
                        <span>MONTHLY REVENUE</span>
                        <span className="font-mono text-emerald-500">₹{(revenue / 100000).toFixed(1)}L</span>
                      </div>
                      <input
                        type="range"
                        min="200000"
                        max="5000000"
                        step="100000"
                        value={revenue}
                        onChange={(e) => setRevenue(Number(e.target.value))}
                        className="w-full accent-[#006e51] h-1 rounded-full bg-white/10"
                      />
                    </div>

                    <div>
                      <div className="flex justify-between text-[10px] font-bold text-slate-400 mb-1">
                        <span>GST COMPLIANCE RATE</span>
                        <span className="font-mono text-emerald-500">{gstCompliance}%</span>
                      </div>
                      <input
                        type="range"
                        min="30"
                        max="100"
                        value={gstCompliance}
                        onChange={(e) => setGstCompliance(Number(e.target.value))}
                        className="w-full accent-[#006e51] h-1 rounded-full bg-white/10"
                      />
                    </div>

                    <div>
                      <div className="flex justify-between text-[10px] font-bold text-slate-400 mb-1">
                        <span>EPFO EMPLOYEES</span>
                        <span className="font-mono text-emerald-500">{employees} Workers</span>
                      </div>
                      <input
                        type="range"
                        min="1"
                        max="50"
                        value={employees}
                        onChange={(e) => setEmployees(Number(e.target.value))}
                        className="w-full accent-[#006e51] h-1 rounded-full bg-white/10"
                      />
                    </div>

                    <div>
                      <div className="flex justify-between text-[10px] font-bold text-slate-400 mb-1">
                        <span>EMI TO REVENUE RATIO</span>
                        <span className="font-mono text-rose-400">{emiRatio}%</span>
                      </div>
                      <input
                        type="range"
                        min="5"
                        max="80"
                        value={emiRatio}
                        onChange={(e) => setEmiRatio(Number(e.target.value))}
                        className="w-full accent-rose-400 h-1 rounded-full bg-white/10"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ── Feature Deep-Dive Grid ──────────────────────────────── */}
        <section className="px-4 py-16 bg-white/[0.01] border-y border-white/[0.03]">
          <div className="max-w-7xl mx-auto space-y-12">
            <div className="text-center max-w-2xl mx-auto space-y-3">
              <span className="text-[10px] uppercase font-bold tracking-widest text-emerald-500 bg-[#006e51]/5 px-2.5 py-0.5 rounded-full border border-[#006e51]/10">
                End-To-End Features
              </span>
              <h2 className="text-3xl font-bold text-white tracking-tight">Standardized Core System Capabilities</h2>
              <p className="text-xs text-slate-500 leading-relaxed">
                We bridge alternative data extraction with machine learning explainability and B2B lending execution.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {/* Feature 1 */}
              <div className="p-6 rounded-3xl bg-[#131b2e] border border-white/[0.04] hover:border-[#006e51]/20 hover:bg-white/[0.01] transition-all duration-300 space-y-4">
                <div className="w-10 h-10 rounded-xl bg-[#006e51]/10 flex items-center justify-center">
                  <Lock className="w-5 h-5 text-emerald-500" />
                </div>
                <h3 className="text-sm font-bold text-white">1. Consent-Based RBI Registry</h3>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  MSMEs maintain full authority under the RBI Account Aggregator (AA) framework. Audit-compliant registry lets users grant, view, and revoke data access lines instantly.
                </p>
              </div>

              {/* Feature 2 */}
              <div className="p-6 rounded-3xl bg-[#131b2e] border border-white/[0.04] hover:border-[#006e51]/20 hover:bg-white/[0.01] transition-all duration-300 space-y-4">
                <div className="w-10 h-10 rounded-xl bg-[#006e51]/10 flex items-center justify-center">
                  <TrendingUp className="w-5 h-5 text-emerald-500" />
                </div>
                <h3 className="text-sm font-bold text-white">2. Machine Learning XGBoost Core</h3>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  An optimized XGBoost classifier trained on 10 structural cash-flow and compliance factors predicts credit default probabilities, converting outputs to a standard 300-900 rating.
                </p>
              </div>

              {/* Feature 3 */}
              <div className="p-6 rounded-3xl bg-[#131b2e] border border-white/[0.04] hover:border-[#006e51]/20 hover:bg-white/[0.01] transition-all duration-300 space-y-4">
                <div className="w-10 h-10 rounded-xl bg-[#006e51]/10 flex items-center justify-center">
                  <Brain className="w-5 h-5 text-emerald-500" />
                </div>
                <h3 className="text-sm font-bold text-white">3. SHAP Feature Attribution</h3>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  Shapley Additive Explanation vectors calculate the exact positive or negative impact weight of each transaction parameter, revealing the mathematical logic behind the score.
                </p>
              </div>

              {/* Feature 4 */}
              <div className="p-6 rounded-3xl bg-[#131b2e] border border-white/[0.04] hover:border-[#006e51]/20 hover:bg-white/[0.01] transition-all duration-300 space-y-4">
                <div className="w-10 h-10 rounded-xl bg-[#006e51]/10 flex items-center justify-center">
                  <Sparkles className="w-5 h-5 text-emerald-500" />
                </div>
                <h3 className="text-sm font-bold text-white">4. Claude AI Financial Advisor</h3>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  Anthropic Claude translates complex multi-dimensional SHAP metrics and cash sub-scores into an actionable plan, explaining business strengths and suggesting scoring improvement steps.
                </p>
              </div>

              {/* Feature 5 */}
              <div className="p-6 rounded-3xl bg-[#131b2e] border border-white/[0.04] hover:border-[#006e51]/20 hover:bg-white/[0.01] transition-all duration-300 space-y-4">
                <div className="w-10 h-10 rounded-xl bg-[#006e51]/10 flex items-center justify-center">
                  <ShieldCheck className="w-5 h-5 text-emerald-500" />
                </div>
                <h3 className="text-sm font-bold text-white">5. Verifiable PDF Credit Passport</h3>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  Export a cryptographically signed PDF statement carrying a secure verification QR code. Public validator page decodes and verifies the HMAC-SHA256 token without needing database access.
                </p>
              </div>

              {/* Feature 6 */}
              <div className="p-6 rounded-3xl bg-[#131b2e] border border-white/[0.04] hover:border-[#006e51]/20 hover:bg-white/[0.01] transition-all duration-300 space-y-4">
                <div className="w-10 h-10 rounded-xl bg-[#006e51]/10 flex items-center justify-center">
                  <Calculator className="w-5 h-5 text-emerald-500" />
                </div>
                <h3 className="text-sm font-bold text-white">6. B2B Underwriter Checklist Console</h3>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  A dedicated portal for verified Bank Loan Officers containing document-specific checklist uploaders (GST, Bank Statements, EPFO payroll logs) to parse metrics and run risk models instantly.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ── Architecture & Flow Section ────────────────────────── */}
        <section className="px-4 py-20 max-w-7xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            {/* Left: How it works flow */}
            <div className="lg:col-span-5 space-y-6">
              <span className="text-[10px] uppercase font-bold tracking-widest text-[#0ea5e9] bg-sky-500/5 px-2.5 py-0.5 rounded-full border border-sky-500/10">
                System Workflow
              </span>
              <h2 className="text-3xl font-bold text-white tracking-tight">How the Explainable AI Pipeline Operates</h2>
              <p className="text-xs text-slate-500 leading-relaxed">
                By combining isolated cryptographic consents with structured ledger parsers and local ML explainability tools, we create a secure, transparent decision model:
              </p>
              
              <div className="space-y-4">
                <div className="flex gap-3">
                  <div className="w-6 h-6 rounded-full bg-[#006e51]/10 text-emerald-500 flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">1</div>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    <strong>Unified Document Upload:</strong> Loan officers or MSMEs upload statements. The backend document parser processes tables and calculates 10 core financial parameters.
                  </p>
                </div>
                <div className="flex gap-3">
                  <div className="w-6 h-6 rounded-full bg-[#006e51]/10 text-emerald-500 flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">2</div>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    <strong>XGBoost & SHAP Calculation:</strong> The risk model calculates default probability. The SHAP engine calculates the exact positive or negative impact points of each parameter.
                  </p>
                </div>
                <div className="flex gap-3">
                  <div className="w-6 h-6 rounded-full bg-[#006e51]/10 text-emerald-500 flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">3</div>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    <strong>Claude AI Underwriting Narrative:</strong> Anthropic Claude reviews metrics and SHAP contributions, outputting an explainable audit write-up in plain language.
                  </p>
                </div>
              </div>
            </div>

            {/* Right: Security & Infrastructure Stack */}
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-6 rounded-3xl bg-white/[0.01] border border-white/[0.03] space-y-3 text-left">
                <Server className="w-6 h-6 text-emerald-500" />
                <h4 className="text-sm font-bold text-white">Immutable Database Logs</h4>
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  Trigger-enforced security tables in PostgreSQL/Supabase create un-alterable records of score generations and consent status changes.
                </p>
              </div>

              <div className="p-6 rounded-3xl bg-white/[0.01] border border-white/[0.03] space-y-3 text-left">
                <Lock className="w-6 h-6 text-emerald-500" />
                <h4 className="text-sm font-bold text-white">PII AES Encryption</h4>
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  Sensitive private information (PAN, Aadhaar, GSTIN numbers) is encrypted symmetrically using Fernet AES keys before storing to disk.
                </p>
              </div>

              <div className="p-6 rounded-3xl bg-white/[0.01] border border-white/[0.03] space-y-3 text-left">
                <Network className="w-6 h-6 text-emerald-500" />
                <h4 className="text-sm font-bold text-white">JWT Edge Guarding</h4>
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  Next.js Edge middleware intercepts, reads, and redirects user access based on role permissions (`LOAN_OFFICER` vs `MSME_OWNER`) on the fly.
                </p>
              </div>

              <div className="p-6 rounded-3xl bg-white/[0.01] border border-white/[0.03] space-y-3 text-left">
                <ShieldCheck className="w-6 h-6 text-emerald-500" />
                <h4 className="text-sm font-bold text-white">SlowAPI Rate Limiting</h4>
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  Protects public endpoints, registration routes, and login channels from brute force or automated scripts.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-white/[0.03] py-8 text-center text-xs text-slate-600">
        <p>© 2026 MSME FinHealth — Trust Engineering for Business Lending.</p>
      </footer>
    </div>
  );
}
