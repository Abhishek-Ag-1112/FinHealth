'use client';

import { useEffect, useState } from 'react';
import api, { consentApi, authApi, type ConsentRecord, msmeApi, type MSMEProfile, scoreApi } from '@/lib/api';
import { clearAuth } from '@/lib/auth';
import { useRouter } from 'next/navigation';
import {
  ShieldAlert, ShieldCheck, Key, History, Smartphone,
  Loader2, AlertCircle, AlertTriangle, LogOut, CheckCircle2, ShieldX,
  Download, Share2
} from 'lucide-react';

interface SecurityControlsProps {
  msmeId: string;
  onConsentChange?: () => void;
}

export default function SecurityControls({ msmeId, onConsentChange }: SecurityControlsProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'consent' | 'sessions' | 'audit'>('consent');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [consents, setConsents] = useState<ConsentRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [profile, setProfile] = useState<MSMEProfile | null>(null);
  const [sharing, setSharing] = useState(false);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      // 1. Fetch consents
      const consentRes = await consentApi.list(msmeId);
      setConsents(consentRes.data.consents || []);

      // 2. Fetch audit logs
      const auditRes = await authApi.getAuditLogs();
      setAuditLogs(auditRes.data || []);

      // 3. Fetch MSME profile details (for sharing status)
      const profileRes = await msmeApi.get(msmeId);
      setProfile(profileRes.data);
      setSharing(profileRes.data.is_shared || false);
    } catch (err: any) {
      console.error('Failed to load security controls data:', err);
      setError('Failed to load security logs.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [msmeId]);

  const handleRevokeConsent = async (consentId: string) => {
    setError('');
    setSuccessMsg('');
    try {
      await consentApi.revoke(consentId);
      setSuccessMsg('Consent successfully revoked.');
      loadData();
      if (onConsentChange) onConsentChange();
    } catch (err) {
      setError('Failed to revoke consent.');
    }
  };

  const handleToggleSharing = async () => {
    if (!profile) return;
    setError('');
    setSuccessMsg('');
    try {
      const nextShared = !sharing;
      const res = await msmeApi.update(msmeId, { is_shared: nextShared });
      setSharing(res.data.is_shared || false);
      setSuccessMsg(nextShared ? 'Profile is now shared with verified lenders.' : 'Profile sharing with lenders has been disabled.');
    } catch (err) {
      setError('Failed to update sharing preference.');
    }
  };

  const handleDownloadPassport = async () => {
    setError('');
    setSuccessMsg('');
    try {
      const url = scoreApi.getPassportDownloadUrl(msmeId);
      const response = await api.get(url, { responseType: 'blob' });
      
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const downloadUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.setAttribute('download', `credit_passport_${msmeId.substring(0, 8)}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.parentNode?.removeChild(link);
      window.URL.revokeObjectURL(downloadUrl);
      
      setSuccessMsg('Credit passport PDF downloaded successfully.');
    } catch (err: any) {
      console.error('Failed to download passport:', err);
      let errorMsg = 'Failed to download credit passport. Make sure you have computed a score first.';
      
      if (err.response?.data instanceof Blob) {
        try {
          const text = await err.response.data.text();
          const parsed = JSON.parse(text);
          if (parsed.detail) {
            errorMsg = parsed.detail;
          }
        } catch (e) {
          // ignore parsing error
        }
      } else if (err.response?.data?.detail) {
        errorMsg = err.response.data.detail;
      }
      
      setError(errorMsg);
    }
  };

  const handleLogoutAll = async () => {
    setError('');
    try {
      await authApi.logoutAll();
      clearAuth();
      router.push('/login');
    } catch (err) {
      setError('Failed to logout other devices.');
    }
  };

  // Derive unique sessions from LOGIN audit events
  const sessions = auditLogs
    .filter((log) => log.action === 'LOGIN' && !log.metadata?.logout_all)
    .slice(0, 3)
    .map((log, index) => ({
      id: log.id,
      ip: log.ip_address || '127.0.0.1',
      device: index === 0 ? 'Current Device (Web Session)' : 'Secondary Device (Web Session)',
      active: index === 0,
      timestamp: log.created_at,
    }));

  return (
    <div className="card-dark border border-white/[0.06] overflow-hidden no-print">
      {/* Tabs */}
      <div className="flex border-b border-white/[0.06] bg-white/[0.01]">
        {[
          { id: 'consent', label: 'Consent Registry', icon: ShieldCheck },
          { id: 'sessions', label: 'Device Sessions', icon: Smartphone },
          { id: 'audit', label: 'Audit Trail', icon: History },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex-1 py-4 flex items-center justify-center gap-2 text-xs font-semibold uppercase tracking-wider transition-all border-b-2 ${
                 isActive
                   ? 'border-[#006e51] text-emerald-500 bg-[#006e51]/[0.02]'
                   : 'border-transparent text-slate-500 hover:text-slate-300 hover:bg-white/[0.01]'
               }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      <div className="p-6">
        {error && (
          <div className="mb-4 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4" />
            {error}
          </div>
        )}
        {successMsg && (
           <div className="mb-4 p-4 rounded-xl bg-[#006e51]/10 border border-[#006e51]/20 text-emerald-500 text-xs flex items-center gap-2">
             <CheckCircle2 className="w-4 h-4" />
             {successMsg}
           </div>
         )}

         {loading ? (
           <div className="py-8 flex justify-center">
             <Loader2 className="w-6 h-6 text-[#006e51] animate-spin" />
           </div>
        ) : (
          <>
            {/* Consent Tab */}
            {activeTab === 'consent' && (
              <div className="space-y-4 animate-fade-in">
                {/* Lender Sharing & Passport Section */}
                <div className="p-4 rounded-2xl bg-[#006e51]/[0.02] border border-[#006e51]/10 mb-6 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <h4 className="text-sm font-semibold text-white flex items-center gap-1.5">
                        <Share2 className="w-4 h-4 text-emerald-500" /> Share Profile with Partner Lenders
                      </h4>
                      <p className="text-[10px] text-slate-500 mt-1 leading-normal">
                        Enabling this allows verified loan officers to view your business profile, scores, and SHAP explainability charts.
                      </p>
                    </div>
                    <button
                      onClick={handleToggleSharing}
                      className={`px-4 py-2 rounded-xl text-xs font-bold transition-all border shrink-0 ${
                        sharing
                          ? 'bg-[#006e51]/10 border-[#006e51]/30 text-emerald-500 hover:bg-[#006e51]/15'
                          : 'bg-white/[0.02] border-white/[0.06] text-slate-400 hover:bg-white/[0.04]'
                      }`}
                    >
                      {sharing ? 'Sharing Enabled' : 'Enable Sharing'}
                    </button>
                  </div>
                  
                  <div className="border-t border-white/[0.04] pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <h4 className="text-sm font-semibold text-white flex items-center gap-1.5">
                        <Download className="w-4 h-4 text-emerald-500" /> Cryptographic Credit Passport
                      </h4>
                      <p className="text-[10px] text-slate-500 mt-1 leading-normal">
                        Download a signed PDF containing your official credit health score and a scannable verification QR code.
                      </p>
                    </div>
                    <button
                      onClick={handleDownloadPassport}
                      className="px-4 py-2 rounded-xl bg-gradient-to-br from-[#006e51] to-[#0ea5e9] hover:from-[#005a42] hover:to-[#0284c7] text-white text-xs font-bold text-center transition-all inline-flex items-center justify-center gap-1.5 shrink-0"
                    >
                      Download Signed PDF
                    </button>
                  </div>
                </div>

                <div className="flex items-start gap-2.5 text-xs text-slate-500 mb-2">
                  <ShieldAlert className="w-4 h-4 text-slate-500 flex-shrink-0 mt-0.5" />
                  <p>
                    Lenders can query financial parameters only if active consent is granted. Revoking consent restricts live API pulls and halts automated scoring.
                  </p>
                </div>

                <div className="space-y-3">
                  {[
                    { id: 'AA', label: 'Account Aggregator (Bank Statements)' },
                    { id: 'GST', label: 'GST Returns Compliance' },
                    { id: 'UPI', label: 'UPI Business Transactions' },
                    { id: 'EPFO', label: 'EPFO Employee Contributions' },
                  ].map((source) => {
                    const activeConsent = consents.find((c) => c.data_source === source.id && c.status === 'ACTIVE');
                    return (
                      <div
                        key={source.id}
                        className="flex items-center justify-between p-4 rounded-2xl bg-white/[0.01] border border-white/[0.04]"
                      >
                        <div>
                          <p className="text-sm font-semibold text-white">{source.label}</p>
                          {activeConsent ? (
                            <p className="text-[10px] text-emerald-500 font-medium mt-0.5">
                              Authorized until {new Date(activeConsent.consent_expires_at).toLocaleDateString('en-IN')}
                            </p>
                          ) : (
                            <p className="text-[10px] text-slate-600 font-medium mt-0.5">
                              Access Not Granted / Revoked
                            </p>
                          )}
                        </div>

                        {activeConsent ? (
                          <button
                            onClick={() => handleRevokeConsent(activeConsent.id)}
                            className="px-3.5 py-1.5 rounded-xl border border-red-500/30 hover:border-red-500 bg-red-500/5 hover:bg-red-500/10 text-red-400 text-xs font-semibold transition-all flex items-center gap-1"
                          >
                            <ShieldX className="w-3.5 h-3.5" /> Revoke Access
                          </button>
                        ) : (
                          <span className="text-[10px] uppercase font-bold text-slate-600 border border-white/5 bg-white/[0.02] px-2.5 py-1 rounded-full">
                            Inactive
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Sessions Tab */}
            {activeTab === 'sessions' && (
              <div className="space-y-5">
                <div className="space-y-3">
                  {sessions.map((session) => (
                    <div
                      key={session.id}
                      className="flex items-center justify-between p-4 rounded-2xl bg-white/[0.01] border border-white/[0.04]"
                    >
                      <div className="flex items-start gap-3">
                        <div className="p-2 rounded-xl bg-white/[0.04] border border-white/[0.06] mt-0.5">
                          <Smartphone className={`w-4 h-4 ${session.active ? 'text-emerald-500' : 'text-slate-500'}`} />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold text-white">{session.device}</span>
                            {session.active && (
                              <span className="text-[9px] bg-[#006e51]/10 border border-[#006e51]/20 text-emerald-500 px-2 py-0.5 rounded-full font-bold uppercase">
                                Active
                              </span>
                            )}
                          </div>
                          <p className="text-[10px] text-slate-600 font-mono mt-0.5">
                            IP: {session.ip} · Login: {new Date(session.timestamp).toLocaleString('en-IN')}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="border-t border-white/[0.04] pt-4 flex justify-between items-center">
                  <div className="flex items-start gap-2 max-w-[280px]">
                    <AlertTriangle className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
                    <p className="text-[10px] text-slate-600 leading-normal">
                      Suspect unauthorized access? Logging out of all devices immediately invalidates active session keys on other browsers.
                    </p>
                  </div>
                  <button
                    onClick={handleLogoutAll}
                    className="px-4 py-2.5 rounded-xl bg-white/[0.03] border border-white/[0.06] hover:bg-red-500/15 hover:text-red-400 hover:border-red-500/30 text-xs font-semibold text-slate-300 flex items-center justify-center gap-1.5 transition-all"
                  >
                    <LogOut className="w-3.5 h-3.5" /> Terminate Other Sessions
                  </button>
                </div>
              </div>
            )}

            {/* Audit Tab */}
            {activeTab === 'audit' && (
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-xs text-slate-500 mb-2">
                  <Key className="w-3.5 h-3.5 text-slate-500" />
                  <span>Immutable security ledger (Supabase Trigger Enforcement)</span>
                </div>

                <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
                  {auditLogs.slice(0, 10).map((log) => {
                    let title = log.action;
                    let desc = 'System operation performed';
                    
                    if (log.action === 'LOGIN') {
                      title = log.metadata?.action === 'LOGOUT_ALL_DEVICES' ? 'All Sessions Revoked' : 'User Session Started';
                      desc = 'Successful authentication with TOTP 2-Factor verification';
                    } else if (log.action === 'REGISTER') {
                      title = 'Security Setup Registered';
                      desc = 'Account initialized with Google Authenticator configuration';
                    } else if (log.action === 'SCORE_COMPUTED') {
                      title = 'Health Score Computed';
                      desc = `Credit evaluation run. Output score: ${log.metadata?.composite_score || 'Simulated'}`;
                    } else if (log.action === 'CONSENT_GIVEN') {
                      title = 'Data Source Authorization Granted';
                      desc = `Authorized access for: ${log.metadata?.data_sources?.join(', ') || 'Sources'}`;
                    } else if (log.action === 'DATA_FETCHED') {
                      title = 'External Ledger Integration Pull';
                      desc = `Secured credit bureau & API parameters synced: ${log.metadata?.sources?.join(', ') || 'Ledgers'}`;
                    }

                    return (
                      <div
                        key={log.id}
                        className="p-3.5 rounded-2xl bg-white/[0.01] border border-white/[0.04] flex justify-between items-start gap-4"
                      >
                        <div className="space-y-1">
                          <span className="text-xs font-semibold text-white block">{title}</span>
                          <span className="text-[10px] text-slate-500 block leading-normal">{desc}</span>
                          <span className="text-[9px] text-slate-600 font-mono block">
                            IP Address: {log.ip_address || '127.0.0.1'}
                          </span>
                        </div>
                        <span className="text-[9px] text-slate-600 font-medium whitespace-nowrap pt-0.5">
                          {new Date(log.created_at).toLocaleDateString('en-IN', {
                            day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'
                          })}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
