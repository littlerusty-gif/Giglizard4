import React from "react";
import {
  X, ShieldCheck, CheckCircle2, RotateCcw, HeartHandshake,
  CreditCard, Lock
} from "lucide-react";

interface SatisfactionGuaranteeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenCheckout?: () => void;
}

export default function SatisfactionGuaranteeModal({
  isOpen,
  onClose,
  onOpenCheckout
}: SatisfactionGuaranteeModalProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in overflow-y-auto"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="bg-[#11161C] border border-white/15 border-t-2 border-t-[#4ADE80] text-slate-100 rounded-3xl max-w-lg w-full p-6 md:p-8 space-y-6 shadow-2xl relative animate-scale-up my-8 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 right-5 p-2 text-slate-400 hover:text-white hover:bg-white/[0.08] rounded-full transition-colors cursor-pointer"
          title="Close Modal"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Icon & Title */}
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-[#4ADE80]/15 border border-[#4ADE80]/30 text-[#4ADE80] flex items-center justify-center mx-auto">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#4ADE80]">
              Risk-Free Touring
            </p>
            <h3 className="font-display text-2xl font-bold uppercase text-white tracking-tight mt-1">
              100% Artist Satisfaction Guarantee
            </h3>
            <p className="text-xs text-slate-400 max-w-sm mx-auto mt-1 leading-relaxed">
              We stand behind our musician directory. If GigLizard doesn't help your touring plans, we'll refund every penny.
            </p>
          </div>
        </div>

        {/* Guarantee Points */}
        <div className="space-y-3 text-xs">
          <div className="p-4 bg-[#0B0E11] border border-white/10 rounded-2xl flex items-start gap-3">
            <div className="w-7 h-7 rounded-lg bg-[#4ADE80]/15 text-[#4ADE80] flex items-center justify-center shrink-0 mt-0.5">
              <RotateCcw className="w-4 h-4" />
            </div>
            <div>
              <p className="font-semibold text-white">7-Day Full Money-Back Refund</p>
              <p className="text-slate-400 mt-1 leading-relaxed">
                If you subscribe to Band &amp; Radio Contacts ($9.99/mo) and can't find active co-bill acts or booking contacts for your tour corridor, email us within 7 days for an immediate 100% refund.
              </p>
            </div>
          </div>

          <div className="p-4 bg-[#0B0E11] border border-white/10 rounded-2xl flex items-start gap-3">
            <div className="w-7 h-7 rounded-lg bg-[#4ADE80]/15 text-[#4ADE80] flex items-center justify-center shrink-0 mt-0.5">
              <Lock className="w-4 h-4" />
            </div>
            <div>
              <p className="font-semibold text-white">Cancel Anytime · Zero Annual Lock-In</p>
              <p className="text-slate-400 mt-1 leading-relaxed">
                Unlike corporate music platforms that lock you into $300+ annual contracts, our $9.99/mo plan lets you toggle auto-renewal right at checkout or cancel anytime from Account Settings.
              </p>
            </div>
          </div>

          <div className="p-4 bg-[#0B0E11] border border-white/10 rounded-2xl flex items-start gap-3">
            <div className="w-7 h-7 rounded-lg bg-[#4ADE80]/15 text-[#4ADE80] flex items-center justify-center shrink-0 mt-0.5">
              <HeartHandshake className="w-4 h-4" />
            </div>
            <div>
              <p className="font-semibold text-white">Human Musician Support (&lt;4h Reply)</p>
              <p className="text-slate-400 mt-1 leading-relaxed">
                When you email <strong className="text-white">giglizard.us@gmail.com</strong>, you speak with working musicians who maintain the database, not an automated bot.
              </p>
            </div>
          </div>
        </div>

        {/* Security Footer */}
        <div className="pt-2 border-t border-white/[0.08] flex flex-wrap items-center justify-between text-[11px] text-slate-400 gap-2">
          <span className="flex items-center gap-1.5 text-[#4ADE80] font-semibold">
            <CheckCircle2 className="w-3.5 h-3.5" />
            PayPal Verified Security
          </span>
          <span>256-Bit SSL Encrypted</span>
        </div>

        {/* Buttons */}
        <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-white font-semibold text-xs rounded-full cursor-pointer transition-colors"
          >
            Got It
          </button>
          {onOpenCheckout && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenCheckout();
              }}
              className="px-5 py-2.5 bg-[#4ADE80] hover:bg-[#5CE68F] text-[#0B0E11] font-bold text-xs rounded-full cursor-pointer transition-colors flex items-center gap-1.5"
            >
              <CreditCard className="w-3.5 h-3.5" />
              <span>Unlock Contacts ($9.99/mo)</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
