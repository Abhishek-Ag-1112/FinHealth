'use client';

import { useEffect, useState, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import api, { msmeApi, scoreApi, type MSMEProfile, type ScoreResponse } from '@/lib/api';
import { getUserData, isAuthenticated, clearAuth } from '@/lib/auth';
import {
  Building2, Loader2, AlertCircle, LogOut, ChevronRight,
  ShieldCheck, ShieldAlert, Check, X, Zap, Info, Calculator,
  FileText, Download, BarChart3, Users, HelpCircle
} from 'lucide-react';
import ThemeToggle from '@/components/ThemeToggle';
import HealthCard from '@/components/HealthCard';
import PeerBenchmark from '@/components/PeerBenchmark';

export default function LenderDashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [profiles, setProfiles] = useState<MSMEProfile[]>([]);
  const [selectedProfile, setSelectedProfile] = useState<MSMEProfile | null>(null);
  const [selectedScore, setSelectedScore] = useState<ScoreResponse | null>(null);
  
  // Dashboard modes: 'shared' (inspect opt-in MSMEs) or 'manual' (calculate score for walk-in clients)
  const [activeMode, setActiveMode] = useState<'shared' | 'manual'>('shared');
  
  const [loading, setLoading] = useState(true);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [decisionMsg, setDecisionMsg] = useState<{ type: 'approve' | 'reject'; text: string } | null>(null);

  // ── Manual Calculator Inputs ─────────────────────────────
  const [calcInputs, setCalcInputs] = useState({
    monthly_revenue: 1200000,
    gst_compliance_rate: 0.90,
    upi_inflow_ratio: 0.75,
    upi_unique_payers: 180,
    upi_txn_count: 1450,
    epfo_regular: 0.85,
    employee_count: 12,
    emi_to_revenue_ratio: 0.22,
    credit_history_months: 36,
    bank_balance_avg: 240000,
  });
  const [calcResult, setCalcResult] = useState<ScoreResponse | null>(null);
  const [calculating, setCalculating] = useState(false);

  // Load shared profiles
  const loadSharedProfiles = useCallback(async () => {
    try {
      const res = await msmeApi.listShared();
      setProfiles(res.data.profiles || []);
      if (res.data.profiles && res.data.profiles.length > 0) {
        handleSelectProfile(res.data.profiles[0]);
      } else {
        setLoading(false);
      }
    } catch (err: any) {
      console.error('Failed to load shared profiles:', err);
      setError('Failed to retrieve shared MSME profiles.');
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isAuthenticated()) {
      router.push('/login');
      return;
    }
    const userData = getUserData();
    setUser(userData);

    if (userData?.role !== 'LOAN_OFFICER' && userData?.role !== 'ADMIN') {
      router.push('/dashboard');
      return;
    }

    loadSharedProfiles();
  }, [router, loadSharedProfiles]);

  const handleSelectProfile = async (profile: MSMEProfile) => {
    setSelectedProfile(profile);
    setLoadingDetail(true);
    setDecisionMsg(null);
    setError('');
    setSuccessMsg('');
    try {
      const scoreRes = await scoreApi.getLatest(profile.id);
      setSelectedScore(scoreRes.data);
    } catch (err) {
      console.error('Failed to load score for profile:', profile.id);
      setSelectedScore(null);
    } finally {
      setLoadingDetail(false);
      setLoading(false);
    }
  };

  const handleDecision = (type: 'approve' | 'reject') => {
    if (!selectedProfile) return;
    setDecisionMsg({
      type,
      text: type === 'approve'
        ? `Application Approved! An automated credit offer and term sheet has been generated for ${selectedProfile.business_name}.`
        : `Application Declined. Feedback logs compiled and sent to ${selectedProfile.business_name}.`
    });
  };

  const handleDownloadPassport = async () => {
    if (!selectedProfile) return;
    setError('');
    setSuccessMsg('');
    setDownloadingPdf(true);
    try {
      const url = scoreApi.getPassportDownloadUrl(selectedProfile.id);
      const response = await api.get(url, { responseType: 'blob' });
      
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const downloadUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.setAttribute('download', `credit_passport_${selectedProfile.business_name.replace(/\s+/g, '_')}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.parentNode?.removeChild(link);
      window.URL.revokeObjectURL(downloadUrl);
      
      setSuccessMsg('Verifiable Credit Passport PDF downloaded successfully.');
    } catch (err: any) {
      console.error('Failed to download passport:', err);
      let errorMsg = 'Failed to download credit passport.';
      if (err.response?.data instanceof Blob) {
        try {
          const text = await err.response.data.text();
          const parsed = JSON.parse(text);
          if (parsed.detail) errorMsg = parsed.detail;
        } catch (e) {}
      } else if (err.response?.data?.detail) {
        errorMsg = err.response.data.detail;
      }
      setError(errorMsg);
    } finally {
      setDownloadingPdf(false);
    }
  };

  const [uploadedDocs, setUploadedDocs] = useState({
    bankStatement: false,
    gst: false,
    epfo: false,
  });

  const [parsing, setParsing] = useState(false);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, targetDocType?: 'bankStatement' | 'gst' | 'epfo') => {
    const file = e.target.files?.[0];
    if (!file) return;

    setParsing(true);
    setError('');
    setSuccessMsg('');
    try {
      const res = await scoreApi.parseDocument(file);
      const parsedData = res.data;

      setCalcInputs(prev => ({
        ...prev,
        monthly_revenue: parsedData.monthly_revenue !== undefined ? parsedData.monthly_revenue : prev.monthly_revenue,
        gst_compliance_rate: parsedData.gst_compliance_rate !== undefined ? parsedData.gst_compliance_rate : prev.gst_compliance_rate,
        upi_inflow_ratio: parsedData.upi_inflow_ratio !== undefined ? parsedData.upi_inflow_ratio : prev.upi_inflow_ratio,
        upi_unique_payers: parsedData.upi_unique_payers !== undefined ? parsedData.upi_unique_payers : prev.upi_unique_payers,
        upi_txn_count: parsedData.upi_txn_count !== undefined ? parsedData.upi_txn_count : prev.upi_txn_count,
        epfo_regular: parsedData.epfo_regular !== undefined ? parsedData.epfo_regular : prev.epfo_regular,
        employee_count: parsedData.employee_count !== undefined ? parsedData.employee_count : prev.employee_count,
        emi_to_revenue_ratio: parsedData.emi_to_revenue_ratio !== undefined ? parsedData.emi_to_revenue_ratio : prev.emi_to_revenue_ratio,
        credit_history_months: parsedData.credit_history_months !== undefined ? parsedData.credit_history_months : prev.credit_history_months,
        bank_balance_avg: parsedData.bank_balance_avg !== undefined ? parsedData.bank_balance_avg : prev.bank_balance_avg,
      }));

      // Detect document type
      const typeStr = parsedData.document_type.toLowerCase();
      let detectedType: 'bankStatement' | 'gst' | 'epfo' = targetDocType || 'bankStatement';

      if (typeStr.includes('gst')) {
        detectedType = 'gst';
      } else if (typeStr.includes('epfo') || typeStr.includes('payroll')) {
        detectedType = 'epfo';
      } else if (typeStr.includes('bank') || typeStr.includes('statement')) {
        detectedType = 'bankStatement';
      }

      setUploadedDocs(prev => ({ ...prev, [detectedType]: true }));
      setSuccessMsg(`Successfully parsed ${parsedData.document_name} (${parsedData.document_type}). Extracted parameters auto-populated!`);
    } catch (err: any) {
      console.error('File parsing failed:', err);
      setError(err.response?.data?.detail || 'Failed to parse the uploaded document. Ensure it is a valid format.');
    } finally {
      setParsing(false);
    }
  };

  // ── Manual Calculator Actions ─────────────────────────────
  const loadPreset = (type: 'prime' | 'subprime') => {
    if (type === 'prime') {
      setCalcInputs({
        monthly_revenue: 3500000, // ₹35 Lakhs
        gst_compliance_rate: 0.98, // 98%
        upi_inflow_ratio: 0.90, // 90%
        upi_unique_payers: 420,
        upi_txn_count: 3800,
        epfo_regular: 1.0, // 100%
        employee_count: 24,
        emi_to_revenue_ratio: 0.08, // 8%
        credit_history_months: 72, // 6 years
        bank_balance_avg: 980000, // ₹9.8L
      });
    } else {
      setCalcInputs({
        monthly_revenue: 450000, // ₹4.5 Lakhs
        gst_compliance_rate: 0.55, // 55%
        upi_inflow_ratio: 0.40, // 40%
        upi_unique_payers: 35,
        upi_txn_count: 240,
        epfo_regular: 0.30, // 30%
        employee_count: 3,
        emi_to_revenue_ratio: 0.52, // 52%
        credit_history_months: 8, // 8 months
        bank_balance_avg: 12000, // ₹12k
      });
    }
  };

  const handleCalculateManual = async (e: React.FormEvent) => {
    e.preventDefault();
    setCalculating(true);
    setError('');
    setCalcResult(null);
    try {
      const res = await scoreApi.simulateGeneric(calcInputs);
      setCalcResult(res.data);
    } catch (err: any) {
      console.error('Simulation failed:', err);
      setError(err.response?.data?.detail || 'Failed to calculate simulated credit score.');
    } finally {
      setCalculating(false);
    }
  };

  // Sidebar metrics summaries
  const platformStats = useMemo(() => {
    if (profiles.length === 0) return { count: 0, activeSharing: 0 };
    return {
      count: profiles.length,
      activeSharing: profiles.filter(p => p.is_shared).length
    };
  }, [profiles]);

  const handleLogout = () => {
    clearAuth();
    router.push('/login');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0a0f1d]">
        <Loader2 className="w-8 h-8 text-[#006e51] animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#0a0f1d] text-slate-100">
      {/* ── Top Nav ─────────────────────────────────── */}
      <nav className="sticky top-0 z-50 px-6 py-4 flex items-center justify-between border-b border-white/[0.04]" style={{ background: 'rgba(10, 15, 29, 0.85)', backdropFilter: 'blur(20px)' }}>
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#006e51] to-[#e45b25] flex items-center justify-center">
            <Zap className="w-5 h-5 text-white" />
          </div>
          <div className="flex flex-col">
            <span className="text-sm font-bold text-white tracking-tight leading-none">FinHealth</span>
            <span className="text-[10px] text-emerald-500 font-semibold mt-1">Lender Underwriting Console</span>
          </div>
        </div>
        
        <div className="flex items-center gap-3">
          <div className="flex flex-col text-right hidden sm:flex">
            <span className="text-xs font-semibold text-white">{user?.email}</span>
            <span className="text-[9px] text-slate-500 font-bold uppercase tracking-wider">{user?.role}</span>
          </div>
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

      {/* Main Layout */}
      <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
        {/* Left Side: Modes & Profile List */}
        <aside className="w-full md:w-80 border-r border-white/[0.04] overflow-y-auto bg-white/[0.01] flex flex-col">
          {/* Section Selector */}
          <div className="p-4 border-b border-white/[0.04] space-y-3">
            <div className="flex bg-white/[0.03] p-1 rounded-xl border border-white/[0.06]">
              <button
                onClick={() => { setActiveMode('shared'); setError(''); setSuccessMsg(''); }}
                className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                  activeMode === 'shared'
                    ? 'bg-[#006e51] text-white shadow-md'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Users className="w-3.5 h-3.5" /> Shared Profiles
              </button>
              <button
                onClick={() => { setActiveMode('manual'); setError(''); setSuccessMsg(''); }}
                className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                  activeMode === 'manual'
                    ? 'bg-[#006e51] text-white shadow-md'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Calculator className="w-3.5 h-3.5" /> Score Calculator
              </button>
            </div>
            
            {/* Short stat widgets */}
            {activeMode === 'shared' && (
              <div className="grid grid-cols-2 gap-2 text-center">
                <div className="p-2 rounded-xl bg-white/[0.01] border border-white/[0.03]">
                  <span className="text-[9px] text-slate-500 uppercase block font-semibold">Total Opt-in</span>
                  <span className="text-sm font-black text-white">{platformStats.count}</span>
                </div>
                <div className="p-2 rounded-xl bg-white/[0.01] border border-white/[0.03]">
                  <span className="text-[9px] text-slate-500 uppercase block font-semibold">Lenders Connected</span>
                  <span className="text-sm font-black text-emerald-500">Active</span>
                </div>
              </div>
            )}
          </div>

          {/* Mode content */}
          <div className="flex-1">
            {activeMode === 'shared' ? (
              profiles.length === 0 ? (
                <div className="p-8 text-center text-slate-600 text-xs mt-6">
                  <Building2 className="w-10 h-10 mx-auto mb-3 opacity-20" />
                  No profiles have been shared by MSME owners yet.
                </div>
              ) : (
                <div className="divide-y divide-white/[0.03]">
                  {profiles.map((p) => {
                    const isSelected = selectedProfile?.id === p.id;
                    return (
                      <button
                        key={p.id}
                        onClick={() => handleSelectProfile(p)}
                        className={`w-full text-left p-4 flex items-center justify-between transition-colors ${
                          isSelected
                            ? 'bg-[#006e51]/[0.03] border-l-2 border-[#006e51]'
                            : 'hover:bg-white/[0.01] border-l-2 border-transparent'
                        }`}
                      >
                        <div className="space-y-1 pr-2">
                          <p className="text-sm font-semibold text-white truncate max-w-[200px]">{p.business_name}</p>
                          <p className="text-[10px] text-slate-500 font-medium">
                            {p.business_type.toUpperCase()} · Onboarded {new Date(p.created_at).toLocaleDateString('en-IN')}
                          </p>
                        </div>
                        <ChevronRight className={`w-4 h-4 transition-transform ${isSelected ? 'text-emerald-500 translate-x-0.5' : 'text-slate-600'}`} />
                      </button>
                    );
                  })}
                </div>
              )
            ) : (
              <div className="p-4 space-y-4">
                <div className="p-3.5 rounded-xl bg-[#006e51]/[0.02] border border-[#006e51]/10 space-y-2">
                  <h3 className="text-xs font-bold text-emerald-500 flex items-center gap-1">
                    <Calculator className="w-3.5 h-3.5" /> Manual Risk Assessment
                  </h3>
                  <p className="text-[10px] text-slate-500 leading-normal">
                    Enter the client&apos;s physical statements & documentation data. The calculator executes the full XGBoost & SHAP models.
                  </p>
                </div>

                {/* Document Upload Group */}
                <div className="space-y-2.5">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Required Documents</span>
                  
                  {/* Doc 1: Bank Statement */}
                  <div className="p-3 rounded-xl bg-white/[0.02] border border-white/[0.04] flex items-center justify-between relative hover:bg-white/[0.04] transition-all">
                    <div className="flex items-center gap-2.5">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${uploadedDocs.bankStatement ? 'bg-emerald-500/10 text-emerald-400' : 'bg-[#006e51]/5 text-emerald-500'}`}>
                        {uploadedDocs.bankStatement ? <ShieldCheck className="w-4 h-4" /> : <FileText className="w-4 h-4" />}
                      </div>
                      <div className="text-left">
                        <span className="text-[11px] font-bold text-white block">1. Bank Statement</span>
                        <span className="text-[9px] text-slate-500 block">PDF or CSV format</span>
                      </div>
                    </div>
                    {parsing ? (
                      <Loader2 className="w-3.5 h-3.5 text-[#006e51] animate-spin" />
                    ) : uploadedDocs.bankStatement ? (
                      <span className="text-[9px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-md border border-emerald-500/20">Parsed</span>
                    ) : (
                      <span className="text-[9px] font-bold text-slate-400 border border-white/10 px-2 py-0.5 rounded-md">Upload</span>
                    )}
                    <input
                      type="file"
                      accept=".pdf,.csv"
                      onChange={(e) => handleFileUpload(e, 'bankStatement')}
                      disabled={parsing}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer animate-pulse"
                    />
                  </div>

                  {/* Doc 2: GST GSTR-3B */}
                  <div className="p-3 rounded-xl bg-white/[0.02] border border-white/[0.04] flex items-center justify-between relative hover:bg-white/[0.04] transition-all">
                    <div className="flex items-center gap-2.5">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${uploadedDocs.gst ? 'bg-emerald-500/10 text-emerald-400' : 'bg-[#006e51]/5 text-emerald-500'}`}>
                        {uploadedDocs.gst ? <ShieldCheck className="w-4 h-4" /> : <FileText className="w-4 h-4" />}
                      </div>
                      <div className="text-left">
                        <span className="text-[11px] font-bold text-white block">2. GST Return (GSTR-3B)</span>
                        <span className="text-[9px] text-slate-500 block">PDF, JSON or CSV</span>
                      </div>
                    </div>
                    {parsing ? (
                      <Loader2 className="w-3.5 h-3.5 text-[#006e51] animate-spin" />
                    ) : uploadedDocs.gst ? (
                      <span className="text-[9px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-md border border-emerald-500/20">Parsed</span>
                    ) : (
                      <span className="text-[9px] font-bold text-slate-400 border border-white/10 px-2 py-0.5 rounded-md">Upload</span>
                    )}
                    <input
                      type="file"
                      accept=".pdf,.json,.csv"
                      onChange={(e) => handleFileUpload(e, 'gst')}
                      disabled={parsing}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    />
                  </div>

                  {/* Doc 3: EPFO Challan */}
                  <div className="p-3 rounded-xl bg-white/[0.02] border border-white/[0.04] flex items-center justify-between relative hover:bg-white/[0.04] transition-all">
                    <div className="flex items-center gap-2.5">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${uploadedDocs.epfo ? 'bg-emerald-500/10 text-emerald-400' : 'bg-[#006e51]/5 text-emerald-500'}`}>
                        {uploadedDocs.epfo ? <ShieldCheck className="w-4 h-4" /> : <FileText className="w-4 h-4" />}
                      </div>
                      <div className="text-left">
                        <span className="text-[11px] font-bold text-white block">3. EPFO ECR Challan</span>
                        <span className="text-[9px] text-slate-500 block">PDF, TXT or CSV format</span>
                      </div>
                    </div>
                    {parsing ? (
                      <Loader2 className="w-3.5 h-3.5 text-[#006e51] animate-spin" />
                    ) : uploadedDocs.epfo ? (
                      <span className="text-[9px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-md border border-emerald-500/20">Parsed</span>
                    ) : (
                      <span className="text-[9px] font-bold text-slate-400 border border-white/10 px-2 py-0.5 rounded-md">Upload</span>
                    )}
                    <input
                      type="file"
                      accept=".pdf,.txt,.csv"
                      onChange={(e) => handleFileUpload(e, 'epfo')}
                      disabled={parsing}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    />
                  </div>
                </div>
                
                {/* Presets */}
                <div className="space-y-2">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Demo Presets</span>
                  <div className="flex gap-2">
                    <button
                      onClick={() => loadPreset('prime')}
                      className="flex-1 py-1.5 rounded-lg border border-[#006e51]/20 bg-[#006e51]/5 hover:bg-[#006e51]/10 text-[10px] font-bold text-emerald-500 transition-all"
                    >
                      Low-Risk (Prime)
                    </button>
                    <button
                      onClick={() => loadPreset('subprime')}
                      className="flex-1 py-1.5 rounded-lg border border-red-500/20 bg-red-500/5 hover:bg-red-500/10 text-[10px] font-bold text-red-400 transition-all"
                    >
                      High-Risk (Sub-Prime)
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </aside>

        {/* Right Side: Tab Detail Render */}
        <main className="flex-1 overflow-y-auto p-6 space-y-6">
          {error && (
            <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4" />
              {error}
            </div>
          )}
          {successMsg && (
            <div className="p-4 rounded-xl bg-[#006e51]/10 border border-[#006e51]/20 text-emerald-500 text-xs flex items-center gap-2">
              <ShieldCheck className="w-4 h-4" />
              {successMsg}
            </div>
          )}

          {/* Mode 1: Shared Profiles Review Panel */}
          {activeMode === 'shared' && (
            !selectedProfile ? (
              <div className="h-full flex flex-col items-center justify-center text-slate-600 space-y-4">
                <Building2 className="w-16 h-16 text-slate-800 opacity-20" />
                <p className="text-sm">Select an MSME profile from the side menu to begin underwriting review.</p>
              </div>
            ) : loadingDetail ? (
              <div className="h-full flex items-center justify-center">
                <Loader2 className="w-8 h-8 text-[#006e51] animate-spin" />
              </div>
            ) : !selectedScore ? (
              <div className="card-dark p-8 border border-white/[0.06] text-center space-y-3">
                <Info className="w-8 h-8 text-slate-600 mx-auto" />
                <h3 className="text-sm font-bold text-white">No Scores Available</h3>
                <p className="text-xs text-slate-500 leading-normal max-w-sm mx-auto">
                  {selectedProfile.business_name} has shared their profile, but has not computed a financial health score yet.
                </p>
              </div>
            ) : (
              <div className="space-y-6 max-w-4xl animate-fade-in">
                {/* Profile Card / Header Info */}
                <div className="p-6 rounded-3xl bg-white/[0.01] border border-white/[0.04] flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                  <div>
                    <span className="text-[9px] uppercase tracking-wider text-emerald-500 font-bold bg-[#006e51]/5 px-2.5 py-0.5 rounded-full border border-[#006e51]/10">
                      Consent Active
                    </span>
                    <h1 className="text-xl font-bold text-white mt-2">{selectedProfile.business_name}</h1>
                    <p className="text-[10px] text-slate-500 font-medium mt-0.5">
                      GSTIN: {selectedProfile.gstin || 'Not Provided'} · PAN: {selectedProfile.pan_masked || 'Not Provided'}
                    </p>
                  </div>

                  {/* Actions (Download PDF, Decisions) */}
                  <div className="flex flex-wrap gap-2.5 shrink-0 w-full sm:w-auto">
                    <button
                      onClick={handleDownloadPassport}
                      disabled={downloadingPdf}
                      className="px-4 py-2.5 rounded-xl border border-white/10 hover:border-white/20 bg-white/5 hover:bg-white/10 text-white text-xs font-bold transition-all flex items-center justify-center gap-1.5"
                    >
                      {downloadingPdf ? (
                        <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Fetching...</>
                      ) : (
                        <><Download className="w-3.5 h-3.5 text-emerald-500" /> Export Signed Passport</>
                      )}
                    </button>
                    <button
                      onClick={() => handleDecision('reject')}
                      className="px-4 py-2.5 rounded-xl border border-red-500/20 hover:border-red-500 hover:bg-red-500/5 text-red-400 text-xs font-bold transition-all flex items-center justify-center gap-1.5"
                    >
                      <X className="w-4 h-4" /> Decline
                    </button>
                    <button
                      onClick={() => handleDecision('approve')}
                      className="px-4 py-2.5 rounded-xl bg-gradient-to-br from-[#006e51] to-[#0ea5e9] hover:from-[#005a42] hover:to-[#0284c7] text-white text-xs font-bold transition-all flex items-center justify-center gap-1.5"
                    >
                      <Check className="w-4 h-4" /> Approve Capital
                    </button>
                  </div>
                </div>

                {decisionMsg && (
                  <div className={`p-4 rounded-2xl border text-xs flex items-start gap-2.5 animate-slide-up ${
                    decisionMsg.type === 'approve'
                      ? 'bg-[#006e51]/10 border-[#006e51]/20 text-emerald-500'
                      : 'bg-red-500/10 border-red-500/20 text-red-400'
                  }`}>
                    {decisionMsg.type === 'approve' ? (
                      <ShieldCheck className="w-5 h-5 flex-shrink-0 mt-0.5" />
                    ) : (
                      <ShieldAlert className="w-5 h-5 flex-shrink-0 mt-0.5" />
                    )}
                    <p className="leading-relaxed">{decisionMsg.text}</p>
                  </div>
                )}

                {/* 1. Core Health Evaluation ( radar chart & subscores ) */}
                <HealthCard score={selectedScore} />

                {/* 2. Comparative Benchmarking */}
                <div>
                  <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-4">Peer Analysis</h3>
                  <PeerBenchmark msmeId={selectedProfile.id} currentScore={selectedScore.composite_score} />
                </div>
              </div>
            )
          )}

          {/* Mode 2: Manual Credit Score Calculator */}
          {activeMode === 'manual' && (
            <div className="space-y-6 max-w-4xl animate-fade-in">
              <div className="p-6 rounded-3xl bg-white/[0.01] border border-white/[0.04]">
                <h1 className="text-xl font-bold text-white flex items-center gap-2">
                  <Calculator className="w-5 h-5 text-emerald-500" /> Manual Credit Assessment Calculator
                </h1>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                  Fill in the details below matching the borrower&apos;s physical documents. Results are calculated instantly using our serverless ML model and are not saved to the database.
                </p>
              </div>

              {/* Calculator Inputs Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Form Card */}
                <div className="card-dark p-6 border border-white/[0.06] lg:col-span-1">
                  <form onSubmit={handleCalculateManual} className="space-y-4">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">Monthly Revenue (₹)</label>
                      <input
                        type="number"
                        value={calcInputs.monthly_revenue}
                        onChange={(e) => setCalcInputs({...calcInputs, monthly_revenue: Number(e.target.value)})}
                        className="input-dark text-xs py-2 px-3"
                        required
                        min={0}
                      />
                    </div>
                    
                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">GST Filing compliance (%)</label>
                      <input
                        type="number"
                        step="0.01"
                        value={Math.round(calcInputs.gst_compliance_rate * 100)}
                        onChange={(e) => setCalcInputs({...calcInputs, gst_compliance_rate: Number(e.target.value) / 100})}
                        className="input-dark text-xs py-2 px-3"
                        required
                        min={0}
                        max={100}
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">UPI Inflow Ratio (%)</label>
                      <input
                        type="number"
                        step="0.01"
                        value={Math.round(calcInputs.upi_inflow_ratio * 100)}
                        onChange={(e) => setCalcInputs({...calcInputs, upi_inflow_ratio: Number(e.target.value) / 100})}
                        className="input-dark text-xs py-2 px-3"
                        required
                        min={0}
                        max={100}
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-2">UPI Payers (Count)</label>
                        <input
                          type="number"
                          value={calcInputs.upi_unique_payers}
                          onChange={(e) => setCalcInputs({...calcInputs, upi_unique_payers: Number(e.target.value)})}
                          className="input-dark text-xs py-2 px-3"
                          required
                          min={0}
                        />
                      </div>
                      <div>
                        <label className="block text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-2">UPI Txns (Count)</label>
                        <input
                          type="number"
                          value={calcInputs.upi_txn_count}
                          onChange={(e) => setCalcInputs({...calcInputs, upi_txn_count: Number(e.target.value)})}
                          className="input-dark text-xs py-2 px-3"
                          required
                          min={0}
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">EPFO Regularity (%)</label>
                      <input
                        type="number"
                        step="0.01"
                        value={Math.round(calcInputs.epfo_regular * 100)}
                        onChange={(e) => setCalcInputs({...calcInputs, epfo_regular: Number(e.target.value) / 100})}
                        className="input-dark text-xs py-2 px-3"
                        required
                        min={0}
                        max={100}
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-2">Employees</label>
                        <input
                          type="number"
                          value={calcInputs.employee_count}
                          onChange={(e) => setCalcInputs({...calcInputs, employee_count: Number(e.target.value)})}
                          className="input-dark text-xs py-2 px-3"
                          required
                          min={0}
                        />
                      </div>
                      <div>
                        <label className="block text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-2">EMI / Revenue (%)</label>
                        <input
                          type="number"
                          step="0.01"
                          value={Math.round(calcInputs.emi_to_revenue_ratio * 100)}
                          onChange={(e) => setCalcInputs({...calcInputs, emi_to_revenue_ratio: Number(e.target.value) / 100})}
                          className="input-dark text-xs py-2 px-3"
                          required
                          min={0}
                          max={100}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-2">History (months)</label>
                        <input
                          type="number"
                          value={calcInputs.credit_history_months}
                          onChange={(e) => setCalcInputs({...calcInputs, credit_history_months: Number(e.target.value)})}
                          className="input-dark text-xs py-2 px-3"
                          required
                          min={0}
                        />
                      </div>
                      <div>
                        <label className="block text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-2">Avg Bank Bal (₹)</label>
                        <input
                          type="number"
                          value={calcInputs.bank_balance_avg}
                          onChange={(e) => setCalcInputs({...calcInputs, bank_balance_avg: Number(e.target.value)})}
                          className="input-dark text-xs py-2 px-3"
                          required
                          min={0}
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={calculating}
                      className="btn-primary w-full flex items-center justify-center gap-2 py-3 mt-4 text-xs font-bold"
                    >
                      {calculating ? (
                        <><Loader2 className="w-4 h-4 animate-spin" /> Calculating...</>
                      ) : (
                        <><BarChart3 className="w-4 h-4" /> Run Risk Assessment</>
                      )}
                    </button>
                  </form>
                </div>

                {/* Result Column */}
                <div className="lg:col-span-2 space-y-4">
                  {calcResult ? (
                    <div className="space-y-6">
                      <div className="p-4 rounded-2xl bg-[#006e51]/10 border border-[#006e51]/20 text-emerald-500 text-xs flex items-center gap-2">
                        <ShieldCheck className="w-4 h-4" />
                        Calculated successfully! Verify metrics below.
                      </div>
                      <HealthCard score={calcResult} />
                    </div>
                  ) : (
                    <div className="card-dark border border-white/[0.04] p-12 text-center flex flex-col items-center justify-center h-full min-h-[300px] space-y-4">
                      <Calculator className="w-12 h-12 text-slate-700 opacity-20" />
                      <div className="space-y-1.5">
                        <h3 className="text-sm font-bold text-white">Results Awaiting Input</h3>
                        <p className="text-xs text-slate-500 max-w-sm leading-normal">
                          Fill in the financial inputs on the left side or load a demo preset, then click &quot;Run Risk Assessment&quot; to inspect the generated credit rating.
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
