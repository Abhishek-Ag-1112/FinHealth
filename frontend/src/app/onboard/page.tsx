'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { msmeApi, consentApi } from '@/lib/api';
import {
  Building2, FileText, CheckCircle2, ArrowRight, ArrowLeft,
  Loader2, Shield, Landmark, Receipt, Smartphone, Users
} from 'lucide-react';

const BUSINESS_TYPES = [
  { value: 'retail', label: 'Retail / Kirana' },
  { value: 'manufacturing', label: 'Manufacturing' },
  { value: 'services', label: 'Services' },
  { value: 'trading', label: 'Trading / Wholesale' },
  { value: 'food', label: 'Food & Beverages' },
  { value: 'other', label: 'Other' },
];

const DATA_SOURCES = [
  {
    id: 'AA',
    label: 'Account Aggregator (Bank Data)',
    icon: Landmark,
    description: 'Access your bank account statements to analyze cash flow patterns, balance trends, and transaction history.',
  },
  {
    id: 'GST',
    label: 'GST Returns',
    icon: Receipt,
    description: 'Verify your GST filing compliance, turnover declarations, and tax payment regularity.',
  },
  {
    id: 'UPI',
    label: 'UPI Transactions',
    icon: Smartphone,
    description: 'Analyze your digital payment volume, unique customers, and transaction velocity.',
  },
  {
    id: 'EPFO',
    label: 'EPFO (Provident Fund)',
    icon: Users,
    description: 'Check employee provident fund contribution regularity and workforce stability.',
  },
];

export default function OnboardPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Step 1: Business details
  const [businessName, setBusinessName] = useState('');
  const [gstin, setGstin] = useState('');
  const [pan, setPan] = useState('');
  const [businessType, setBusinessType] = useState('retail');

  // Step 2: Consent
  const [consents, setConsents] = useState<string[]>([]);

  // Step 3: Created MSME ID
  const [msmeId, setMsmeId] = useState('');

  const handleStep1 = async () => {
    setError('');
    setLoading(true);

    try {
      const res = await msmeApi.create({
        business_name: businessName,
        gstin: gstin || undefined,
        pan: pan || undefined,
        business_type: businessType,
      });
      setMsmeId(res.data.id);
      setStep(2);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to create profile');
    } finally {
      setLoading(false);
    }
  };

  const handleStep2 = async () => {
    if (consents.length === 0) {
      setError('Please select at least one data source');
      return;
    }

    setError('');
    setLoading(true);

    try {
      await consentApi.grant({
        msme_id: msmeId,
        data_sources: consents,
      });
      setStep(3);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to record consent');
    } finally {
      setLoading(false);
    }
  };

  const toggleConsent = (source: string) => {
    setConsents((prev) =>
      prev.includes(source) ? prev.filter((s) => s !== source) : [...prev, source]
    );
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-2xl">
        {/* Progress stepper */}
        <div className="flex items-center justify-center gap-4 mb-10">
          {[1, 2, 3].map((s) => (
            <div key={s} className="flex items-center gap-2">
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold transition-all duration-300 ${
                  s <= step
                    ? 'bg-gradient-to-br from-[#006e51] to-[#0ea5e9] text-white'
                    : 'bg-white/[0.04] text-slate-600 border border-white/10'
                }`}
              >
                {s < step ? <CheckCircle2 className="w-5 h-5 text-white" /> : s}
              </div>
              {s < 3 && (
                <div className={`w-16 h-0.5 transition-all duration-300 ${
                  s < step ? 'bg-[#006e51]' : 'bg-white/10'
                }`} />
              )}
            </div>
          ))}
        </div>

        {/* Step 1: Business Details */}
        {step === 1 && (
          <div className="card-dark p-8 animate-fade-in">
            <div className="flex items-center gap-3 mb-6">
              <Building2 className="w-6 h-6 text-emerald-500" />
              <h2 className="text-2xl font-bold text-white">Business Details</h2>
            </div>
            <p className="text-slate-500 mb-8">Tell us about your business to set up your financial health profile.</p>

            {error && (
              <div className="mb-6 p-4 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">{error}</div>
            )}

            <div className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-slate-400 mb-2">Business Name *</label>
                <input
                  type="text"
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  className="input-dark"
                  placeholder="e.g., Ramesh Kirana Store"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-400 mb-2">Business Type *</label>
                <select
                  value={businessType}
                  onChange={(e) => setBusinessType(e.target.value)}
                  className="input-dark"
                >
                  {BUSINESS_TYPES.map((bt) => (
                    <option key={bt.value} value={bt.value}>{bt.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-400 mb-2">GSTIN</label>
                <input
                  type="text"
                  value={gstin}
                  onChange={(e) => setGstin(e.target.value.toUpperCase())}
                  className="input-dark font-mono"
                  placeholder="27ABCDE1234F1Z5"
                  maxLength={15}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-400 mb-2">PAN</label>
                <input
                  type="text"
                  value={pan}
                  onChange={(e) => setPan(e.target.value.toUpperCase())}
                  className="input-dark font-mono"
                  placeholder="ABCDE1234F"
                  maxLength={10}
                />
                <p className="text-xs text-slate-600 mt-1">🔒 Encrypted before storage. Never visible in plain text.</p>
              </div>
            </div>

            <button
              onClick={handleStep1}
              disabled={loading || !businessName}
              className="btn-primary w-full mt-8 flex items-center justify-center gap-2 py-3.5"
            >
              {loading ? (
                <><Loader2 className="w-5 h-5 animate-spin" /> Creating...</>
              ) : (
                <>Continue <ArrowRight className="w-5 h-5" /></>
              )}
            </button>
          </div>
        )}

        {/* Step 2: Consent */}
        {step === 2 && (
          <div className="card-dark p-8 animate-fade-in">
            <div className="flex items-center gap-3 mb-6">
              <Shield className="w-6 h-6 text-emerald-400" />
              <h2 className="text-2xl font-bold text-white">Data Consent</h2>
            </div>
            <p className="text-slate-500 mb-8">
              Choose which data sources to authorize. We&apos;ll use this data only to compute your financial health score.
            </p>

            {error && (
              <div className="mb-6 p-4 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">{error}</div>
            )}

            <div className="space-y-3">
              {DATA_SOURCES.map((source) => {
                const Icon = source.icon;
                const isChecked = consents.includes(source.id);
                return (
                  <label
                    key={source.id}
                    className={`flex items-start gap-4 p-4 rounded-2xl cursor-pointer transition-all duration-200 ${
                      isChecked
                        ? 'bg-[#006e51]/10 border border-[#006e51]/30'
                        : 'bg-white/[0.02] border border-white/[0.06] hover:border-white/15'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => toggleConsent(source.id)}
                      className="mt-1 w-5 h-5 rounded accent-[#006e51]"
                    />
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <Icon className={`w-5 h-5 ${isChecked ? 'text-emerald-500' : 'text-slate-600'}`} />
                        <span className="font-medium text-white">{source.label}</span>
                      </div>
                      <p className="text-sm text-slate-500 mt-1">{source.description}</p>
                    </div>
                  </label>
                );
              })}
            </div>

            <div className="flex gap-3 mt-8">
              <button
                onClick={() => setStep(1)}
                className="btn-outline px-4 py-3"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <button
                onClick={handleStep2}
                disabled={loading || consents.length === 0}
                className="btn-primary flex-1 flex items-center justify-center gap-2 py-3.5"
              >
                {loading ? (
                  <><Loader2 className="w-5 h-5 animate-spin" /> Recording consent...</>
                ) : (
                  <>Grant Consent & Continue <ArrowRight className="w-5 h-5" /></>
                )}
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Success */}
        {step === 3 && (
          <div className="card-dark p-8 animate-fade-in text-center">
            <div className="w-20 h-20 rounded-full bg-emerald-500/10 flex items-center justify-center mx-auto mb-6">
              <CheckCircle2 className="w-10 h-10 text-emerald-400" />
            </div>
            <h2 className="text-3xl font-bold text-white mb-4">You&apos;re All Set!</h2>
            <p className="text-lg text-slate-500 mb-8">
              Your business profile is ready. Head to the dashboard to compute your first Financial Health Score.
            </p>
            <button
              onClick={() => router.push('/dashboard')}
              className="btn-primary text-lg px-8 py-4"
            >
              Go to Dashboard
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
