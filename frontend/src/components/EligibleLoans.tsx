'use client';

import { useState } from 'react';
import { type LoanProduct } from '@/lib/api';
import { Landmark, ArrowRight, ShieldCheck, CheckCircle2 } from 'lucide-react';

interface EligibleLoansProps {
  loans?: LoanProduct[];
}

export default function EligibleLoans({ loans = [] }: EligibleLoansProps) {
  const [selectedLoan, setSelectedLoan] = useState<LoanProduct | null>(null);
  const [appliedSuccess, setAppliedSuccess] = useState(false);

  const handleApply = (loan: LoanProduct) => {
    setSelectedLoan(loan);
    setAppliedSuccess(false);
  };

  const submitApplication = () => {
    setAppliedSuccess(true);
  };

  return (
    <div className="card-dark p-6 border border-white/[0.06]">
      <div className="flex items-center gap-2.5 mb-6">
        <Landmark className="w-5 h-5 text-emerald-500" />
        <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider">
          Pre-Approved Lender Offers
        </h3>
      </div>

      {loans.length === 0 ? (
        <div className="text-center py-8 rounded-2xl bg-white/[0.01] border border-white/[0.03]">
          <p className="text-sm text-slate-500">
            No pre-approved offers available. Scores above 500 are required to unlock lending options.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {loans.map((loan) => (
            <div
              key={loan.id}
              className="p-5 rounded-2xl bg-white/[0.01] border border-white/[0.04] hover:border-[#006e51]/20 transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex justify-between items-start gap-2 mb-3">
                  <div>
                    <span className="text-[10px] uppercase font-bold tracking-wider text-emerald-500 bg-[#006e51]/5 px-2.5 py-0.5 rounded-full border border-[#006e51]/10">
                      {loan.product_type}
                    </span>
                    <h4 className="text-base font-bold text-white mt-2">{loan.name}</h4>
                    <p className="text-xs text-slate-500 mt-0.5">{loan.lender}</p>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 my-5 border-y border-white/[0.04] py-3.5">
                  <div>
                    <p className="text-[10px] text-slate-600 uppercase font-medium">Max Limit</p>
                    <p className="text-sm font-bold text-white font-mono mt-0.5">
                      ₹{(loan.max_amount / 100000).toFixed(1)}L
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-600 uppercase font-medium">Interest Rate</p>
                    <p className="text-sm font-bold text-emerald-400 font-mono mt-0.5">
                      {loan.interest_rate}% p.a.
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-600 uppercase font-medium">Duration</p>
                    <p className="text-sm font-bold text-slate-300 font-mono mt-0.5">
                      {loan.term_months} mos
                    </p>
                  </div>
                </div>
              </div>

              <button
                onClick={() => handleApply(loan)}
                className="w-full py-2.5 rounded-xl bg-white/[0.03] border border-white/[0.06] hover:bg-[#006e51] hover:text-white hover:border-[#006e51] text-xs font-semibold text-slate-300 flex items-center justify-center gap-1.5 transition-all no-print"
              >
                Apply Now <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Mock Apply Modal Dialog */}
      {selectedLoan && (
        <div className="fixed inset-0 bg-black/85 z-[100] flex items-center justify-center p-4 backdrop-blur-sm animate-fade-in no-print">
          <div className="w-full max-w-md card-dark p-6 relative">
            <button
              onClick={() => setSelectedLoan(null)}
              className="absolute top-4 right-4 text-slate-500 hover:text-white font-bold"
            >
              ✕
            </button>

            {!appliedSuccess ? (
              <div className="space-y-6">
                <div className="text-center">
                  <div className="w-12 h-12 rounded-full bg-[#006e51]/10 flex items-center justify-center mx-auto mb-3">
                    <Landmark className="w-6 h-6 text-emerald-500" />
                  </div>
                  <h3 className="text-lg font-bold text-white">Apply for Credit Product</h3>
                  <p className="text-xs text-slate-500 mt-1">Direct application using certified FinHealth Score</p>
                </div>

                <div className="p-4 rounded-xl bg-white/[0.02] border border-white/[0.06] space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-500">Lender</span>
                    <span className="font-semibold text-white">{selectedLoan.lender}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-500">Product</span>
                    <span className="font-semibold text-white">{selectedLoan.name}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-500">Approved Limit</span>
                    <span className="font-bold text-white font-mono">₹{selectedLoan.max_amount.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-500">Interest Rate</span>
                    <span className="font-bold text-emerald-400">{selectedLoan.interest_rate}% p.a.</span>
                  </div>
                </div>

                <div className="flex items-start gap-2.5 text-xs text-slate-500 bg-[#006e51]/[0.02] border border-[#006e51]/10 p-3.5 rounded-xl">
                  <ShieldCheck className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                  <p>
                    By proceeding, you consent to sharing your compiled MSME score details and historical trends directly with this lender.
                  </p>
                </div>

                <button
                  onClick={submitApplication}
                  className="w-full btn-primary text-sm py-3 flex items-center justify-center gap-1.5"
                >
                  Confirm & Submit Application
                </button>
              </div>
            ) : (
              <div className="text-center py-6 space-y-4">
                <div className="w-12 h-12 rounded-full bg-emerald-500/10 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-6 h-6 text-emerald-400" />
                </div>
                <div className="space-y-1.5">
                  <h3 className="text-lg font-bold text-white">Application Submitted</h3>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Your request was transmitted with verification token signature. {selectedLoan.lender} will reach out directly.
                  </p>
                </div>
                <button
                  onClick={() => setSelectedLoan(null)}
                  className="btn-outline w-full py-2"
                >
                  Done
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
