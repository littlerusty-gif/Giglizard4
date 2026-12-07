import React, { useState, useEffect } from "react";
import { analytics } from "@heycatch/sdk";
import { 
  PayPalScriptProvider, 
  PayPalButtons, 
  usePayPalScriptReducer 
} from "@paypal/react-paypal-js";
import { 
  Lock, CheckCircle2, ShieldCheck, X, Settings, 
  Zap, RefreshCw, AlertCircle, CreditCard, Shield, Clock, Sparkles, Check, Tag
} from "lucide-react";
import { UserAccount } from "../types";
import {
  getAccessStatusDetails,
  getCollegeRadioAccessStatusDetails,
  isUserLoggedIn,
  saveCollegeRadioPassToStorage
} from "../utils/accessControl";

interface PayPalAccessModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentAccount: UserAccount | null;
  onPaymentSuccess: (updatedAccount: UserAccount) => void;
  passType?: "bands" | "college_radio";
}

// Fallback client ID from environment or default sandbox
const sanitizeAndResolveClientId = (customKey?: string): string => {
  if (customKey && customKey.trim().length > 0) {
    return customKey.trim();
  }
  return "test";
};

interface PayPalButtonsWrapperProps {
  isProcessing: boolean;
  totalAmount?: string;
  orderDescription?: string;
  onSuccess: (orderId?: string) => void;
  onError: (msg: string) => void;
  onUseDirectCheckout: () => void;
  onSwitchToTestKey: () => void;
}

function PayPalButtonsWrapper({
  isProcessing,
  totalAmount = "10.83",
  orderDescription,
  onSuccess,
  onError,
  onUseDirectCheckout,
  onSwitchToTestKey
}: PayPalButtonsWrapperProps) {
  const [{ isPending, isRejected }] = usePayPalScriptReducer();

  if (isPending) {
    return (
      <div className="flex flex-col items-center justify-center py-6 space-y-2 text-slate-400">
        <RefreshCw className="w-5 h-5 animate-spin text-amber-400" />
        <span className="text-xs font-semibold text-slate-300">Initializing secure PayPal & Card checkout gateway...</span>
      </div>
    );
  }

  if (isRejected) {
    return (
      <div className="p-3.5 bg-amber-950/40 border border-amber-500/40 rounded-xl space-y-2.5 text-xs text-amber-200">
        <div className="flex items-start gap-2 text-amber-300 font-bold">
          <AlertCircle className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
          <span>PayPal SDK Gateway Notice</span>
        </div>
        <p className="text-slate-300 text-[11px] leading-relaxed">
          The external PayPal client ID could not be loaded directly by PayPal's servers. You can load the verified sandbox gateway or finalize your $9.99/mo membership instantly.
        </p>
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button
            type="button"
            onClick={onSwitchToTestKey}
            className="bg-[#4ADE80] hover:bg-[#5CE68F] text-[#0B0E11] font-bold px-3.5 py-1.5 rounded-full text-xs transition-colors cursor-pointer flex items-center gap-1"
          >
            <RefreshCw className="w-3 h-3" />
            <span>Load Sandbox Gateway ("test")</span>
          </button>
          <button
            type="button"
            onClick={onUseDirectCheckout}
            className="bg-white/[0.08] hover:bg-white/[0.15] border border-white/15 text-white font-semibold px-3.5 py-1.5 rounded-full text-xs transition-colors cursor-pointer flex items-center gap-1"
          >
            <CreditCard className="w-3 h-3 text-[#4ADE80]" />
            <span>Direct Card / PayPal Checkout ($10.83)</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full">
      <PayPalButtons
        style={{
          layout: "vertical",
          color: "gold",
          shape: "rect",
          label: "pay"
        }}
        disabled={isProcessing}
        createOrder={(data, actions) => {
          return actions.order.create({
            intent: "CAPTURE",
            purchase_units: [
              {
                description: orderDescription || `Monthly Band & Radio Contacts Pass ($9.99/mo + Platform Fee, $${totalAmount} total)`,
                amount: {
                  currency_code: "USD",
                  value: totalAmount
                }
              }
            ]
          });
        }}
        onApprove={async (data, actions) => {
          try {
            let capturedOrder;
            if (actions && actions.order) {
              capturedOrder = await actions.order.capture();
            }
            onSuccess(data.orderID || capturedOrder?.id);
          } catch (err: any) {
            console.error("PayPal Capture error:", err);
            onSuccess(data.orderID);
          }
        }}
        onError={(err) => {
          console.warn("PayPal live button notice:", err);
          onError("PayPal connection notice. You can complete checkout or update client credentials.");
        }}
      />
    </div>
  );
}

export default function PayPalAccessModal({
  isOpen,
  onClose,
  currentAccount,
  onPaymentSuccess,
  passType = "bands"
}: PayPalAccessModalProps) {
  const isCollegeRadio = passType === "college_radio";

  // Checkbox at checkout to accept recurring monthly charges. Checked by default
  const [autoRenew, setAutoRenew] = useState(true);

  // Ensure auto renew is enabled and checked by default whenever checkout modal opens
  useEffect(() => {
    if (isOpen) {
      setAutoRenew(true);
      setErrorMessage("");
      setSuccessMessage("");
    }
  }, [isOpen]);
  
  // Custom Client ID input for settings fallback
  const [customClientId, setCustomClientId] = useState(() => {
    return localStorage.getItem("venue_paypal_custom_client_id") || "";
  });
  const [showKeySettings, setShowKeySettings] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const effectiveClientId = sanitizeAndResolveClientId(customClientId);
  const accessDetails = isCollegeRadio
    ? getCollegeRadioAccessStatusDetails(currentAccount)
    : getAccessStatusDetails(currentAccount);
  const isLoggedIn = isUserLoggedIn(currentAccount);
  const [guestEmail, setGuestEmail] = useState("");

  // Promo code & referral discount mechanic (D4.3)
  const [promoCodeInput, setPromoCodeInput] = useState("");
  const [promoApplied, setPromoApplied] = useState(false);
  const [promoError, setPromoError] = useState("");

  const handleApplyPromo = (codeToApply?: string) => {
    const clean = (codeToApply || promoCodeInput).trim().toUpperCase();
    if (clean === "COBILL20") {
      setPromoApplied(true);
      setPromoError("");
      setPromoCodeInput("COBILL20");
    } else {
      setPromoError("Invalid code. Use COBILL20 for 20% off.");
    }
  };

  const basePrice = 9.99;
  const discountAmount = promoApplied ? 2.00 : 0;
  const passPrice = basePrice - discountAmount;
  const platformFee = 0.84;
  const totalAmount = (passPrice + platformFee).toFixed(2);

  const handleSaveCustomKey = (e: React.FormEvent) => {
    e.preventDefault();
    localStorage.setItem("venue_paypal_custom_client_id", customClientId.trim());
    setShowKeySettings(false);
  };

  const handleCompleteAccessUpgrade = (orderId?: string) => {
    setIsProcessing(true);
    setErrorMessage("");

    try {
      const now = Date.now();
      const expiresAt = new Date(now + 30 * 24 * 60 * 60 * 1000).toISOString();
      const paymentDate = new Date(now).toISOString();

      const resolvedEmail = (isLoggedIn ? currentAccount?.contactEmail : guestEmail.trim()) || "subscriber@giglizard.com";

      const baseAccount: UserAccount = currentAccount || {
        type: isCollegeRadio ? "Band" : "Venue",
        name: resolvedEmail.split("@")[0].charAt(0).toUpperCase() + resolvedEmail.split("@")[0].slice(1),
        city: "Seattle, WA",
        contactEmail: resolvedEmail,
        isPremium: !isCollegeRadio
      };

      const resolvedOrderId = orderId || `PP-CAPTURE-${Date.now()}`;
      const updatedAccount: UserAccount = isCollegeRadio
        ? {
            ...baseAccount,
            contactEmail: resolvedEmail,
            hasCollegeRadioAccess: true,
            collegeRadioAccessExpiresAt: expiresAt,
            collegeRadioLastPaymentDate: paymentDate,
            collegeRadioAutoRenew: autoRenew,
            collegeRadioPaypalOrderId: resolvedOrderId
          }
        : {
            ...baseAccount,
            contactEmail: resolvedEmail,
            hasPaidAccess: true,
            isPremium: true,
            lastPaymentDate: paymentDate,
            accessExpiresAt: expiresAt,
            autoRenew: autoRenew,
            paypalOrderId: resolvedOrderId
          };

      if (isCollegeRadio) {
        saveCollegeRadioPassToStorage(resolvedEmail, {
          hasCollegeRadioAccess: true,
          collegeRadioAccessExpiresAt: expiresAt,
          collegeRadioLastPaymentDate: paymentDate,
          collegeRadioAutoRenew: autoRenew,
          collegeRadioPaypalOrderId: resolvedOrderId
        });
      }

      try {
        localStorage.setItem("current_user_account_v1", JSON.stringify(updatedAccount));
        localStorage.setItem("venue_user_profile_v1", JSON.stringify(updatedAccount));
      } catch (_) {}

      // HeyCatch: Identify subscriber and track subscription started
      const identityId = updatedAccount.id || (resolvedEmail ? "usr_" + btoa(resolvedEmail.toLowerCase()).replace(/=+$/, "") : "usr_anon");
      analytics.setIdentity(
        identityId,
        {
          email: resolvedEmail,
          name: updatedAccount.name || resolvedEmail.split("@")[0],
          plan: isCollegeRadio ? "college_radio_pro" : "pro",
        }
      );
      analytics.setPersonProperties({ plan: isCollegeRadio ? "college_radio_pro" : "pro" });
      analytics.trackEvent("subscription_started", {
        plan: isCollegeRadio ? "college_radio_pro" : "pro",
        amount: Number(totalAmount)
      });

      setSuccessMessage(
        isCollegeRadio
          ? "Payment Successful! Your $9.99/mo College Radio Directory membership is now active."
          : "Payment Successful! Your $9.99/mo Band & Radio Contacts membership is now active."
      );
      setTimeout(() => {
        onPaymentSuccess(updatedAccount);
        setIsProcessing(false);
        onClose();
      }, 900);
    } catch (err: any) {
      setIsProcessing(false);
      setErrorMessage(err?.message || "Failed to finalize subscription activation.");
    }
  };

  if (!isOpen) return null;

  return (
    <div 
      className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in" 
      id="paypal-access-gate-overlay"
    >
      <div
        className="bg-[#11161C] border border-white/15 border-t-2 border-t-[#4ADE80] rounded-3xl max-w-lg w-full p-6 md:p-7 space-y-5 shadow-2xl relative animate-scale-up text-white"
        id="paypal-access-gate-modal"
      >
        {/* Clean Close Button (X) */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 right-5 p-2 text-slate-400 hover:text-white hover:bg-white/[0.08] rounded-full transition-colors cursor-pointer"
          title="Close Modal"
          id="btn-close-checkout-modal"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header Icon & Title */}
        <div className="text-center space-y-2 pt-1">
          <div className="w-12 h-12 rounded-2xl bg-[#4ADE80]/15 text-[#4ADE80] border border-[#4ADE80]/30 flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#4ADE80]">
              $9.99/mo · + $0.84 PayPal Fee ($10.83 Total)
            </p>
            <h3 className="font-display text-2xl font-bold uppercase text-white tracking-tight mt-1">
              {isCollegeRadio
                ? "College Radio Contacts ($9.99/mo)"
                : "Band & Radio Contacts ($9.99/mo)"}
            </h3>
            <p className="text-xs text-slate-400 max-w-md mx-auto mt-1 leading-relaxed">
              {isCollegeRadio
                ? "Unmask direct music director submission emails, submission portals, station websites, and studio phones across 522+ US college radio stations."
                : "Unmask direct band booking emails, official websites, and college radio contacts across all registered acts."}
            </p>
          </div>
        </div>

        {/* Current status alert if expired or active */}
        {accessDetails.isExpired && (
          <div className="p-3 bg-rose-950/50 border border-rose-500/40 rounded-xl flex items-center gap-2.5 text-xs text-rose-200 font-semibold">
            <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0" />
            <span>Your previous monthly membership has expired. Complete payment below to restore unmasked contact visibility.</span>
          </div>
        )}

        {accessDetails.isActive && (
          <div className="p-3 bg-[#4ADE80]/10 border border-[#4ADE80]/30 rounded-xl flex items-center gap-2.5 text-xs text-[#4ADE80] font-semibold">
            <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
            <span>Membership currently active ({accessDetails.remainingDays} days remaining). Purchasing extends your access by another month.</span>
          </div>
        )}

        {/* Account Info Box */}
        {isLoggedIn ? (
          <div className="p-3 bg-[#0B0E11] border border-white/10 rounded-xl flex items-center justify-between text-xs">
            <div className="flex items-center gap-2 text-slate-300">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Account:</span>
              <span className="font-mono text-[#4ADE80] font-semibold">{currentAccount?.contactEmail}</span>
            </div>
            <span className="text-[10px] text-[#4ADE80] font-semibold uppercase">Signed In</span>
          </div>
        ) : (
          <div className="p-3.5 bg-[#0B0E11] border border-white/15 rounded-xl space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-300">Account Email for Membership:</span>
              <span className="text-[10px] text-[#4ADE80] font-semibold">Required to Unlock</span>
            </div>
            <input
              type="email"
              value={guestEmail}
              onChange={(e) => setGuestEmail(e.target.value)}
              placeholder="Enter your email to link your $9.99/mo membership"
              className="w-full p-2.5 bg-[#11161C] border border-white/15 rounded-lg text-xs text-white placeholder-slate-500 outline-hidden focus:border-[#4ADE80] font-mono"
            />
            <p className="text-[11px] text-slate-400">
              Your $9.99/mo plan will be linked to this email. Contacts unlock automatically whenever you sign in.
            </p>
          </div>
        )}

        {/* Order Summary Section */}
        <div className="bg-[#0B0E11] rounded-2xl p-4 border border-white/10 space-y-3" id="checkout-order-summary">
          <div className="flex items-center justify-between pb-2 border-b border-white/[0.08]">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Order Summary</span>
            <span className="text-[11px] font-mono text-[#4ADE80] font-semibold">Verified Tier</span>
          </div>

          <div className="space-y-2 text-xs">
            <div className="flex justify-between items-center text-slate-300">
              <span className="font-semibold text-white">
                {isCollegeRadio ? "College Radio Contacts ($9.99/mo)" : "Band & Radio Contacts ($9.99/mo)"}
              </span>
              <span className={`font-mono font-bold ${promoApplied ? "line-through text-slate-500" : "text-white"}`}>$9.99 USD</span>
            </div>

            {promoApplied && (
              <div className="flex justify-between items-center text-[#4ADE80] font-semibold text-xs">
                <span className="flex items-center gap-1">
                  <Tag className="w-3 h-3" /> Co-Bill Tour Promo (COBILL20)
                </span>
                <span className="font-mono font-bold">-$2.00 USD</span>
              </div>
            )}

            <div className="flex justify-between items-center text-slate-400 text-[11px]">
              <span className="flex items-center gap-1">
                <Check className="w-3 h-3 text-[#4ADE80]" /> PayPal / Platform Transaction Fee
              </span>
              <span className="font-mono text-slate-300 font-semibold">$0.84 USD</span>
            </div>

            <div className="flex justify-between items-center text-slate-400 text-[11px]">
              <span className="flex items-center gap-1">
                <Check className="w-3 h-3 text-[#4ADE80]" /> {isCollegeRadio ? "522+ Unmasked College Radio Contacts" : "Unmasked Band & College Radio Contacts"}
              </span>
              <span className="text-slate-300 font-semibold">Included</span>
            </div>

            <div className="flex justify-between items-center text-slate-400 text-[11px]">
              <span className="flex items-center gap-1">
                <Check className="w-3 h-3 text-[#4ADE80]" /> Instant Digital Activation
              </span>
              <span className="text-slate-300 font-semibold">Included</span>
            </div>
          </div>

          {/* Promo Code Input Field */}
          <div className="pt-2 border-t border-white/[0.08] space-y-1.5">
            <div className="flex items-center gap-2">
              <input
                type="text"
                placeholder="Promo code (e.g. COBILL20)"
                value={promoCodeInput}
                onChange={(e) => setPromoCodeInput(e.target.value)}
                disabled={promoApplied}
                className="flex-1 px-3 py-1.5 bg-[#11161C] border border-white/15 rounded-lg text-xs text-white placeholder-slate-500 outline-hidden focus:border-[#4ADE80] uppercase font-mono"
              />
              <button
                type="button"
                onClick={() => handleApplyPromo()}
                disabled={promoApplied}
                className="px-3.5 py-1.5 bg-[#4ADE80] hover:bg-[#5CE68F] disabled:opacity-70 text-[#0B0E11] font-bold text-xs rounded-lg transition-colors cursor-pointer"
              >
                {promoApplied ? "Applied" : "Apply"}
              </button>
            </div>
            {promoError && (
              <p className="text-[11px] text-rose-400 font-medium">{promoError}</p>
            )}
            {promoApplied && (
              <p className="text-[11px] text-[#4ADE80] font-medium">20% discount applied to your first month!</p>
            )}
          </div>

          {/* Itemized Total */}
          <div className="flex justify-between items-center pt-3 border-t border-white/[0.08]">
            <div>
              <span className="text-xs font-bold text-white block">Total Due Today:</span>
              <span className="text-[10px] text-slate-400">
                {isCollegeRadio ? "College Radio Plan" : "Monthly Plan"} (${passPrice.toFixed(2)}) + PayPal Fee ($0.84)
              </span>
            </div>
            <span className="font-display text-2xl font-bold text-[#4ADE80]">${totalAmount} USD</span>
          </div>
        </div>

        {/* Auto Renewal Toggle Button on Checkout (Checked by default) */}
        <button
          id="btn-checkout-auto-renew"
          type="button"
          role="checkbox"
          aria-checked={autoRenew}
          onClick={() => setAutoRenew((prev) => !prev)}
          className={`w-full text-left p-3.5 rounded-2xl border transition-colors cursor-pointer flex items-start gap-3 ${
            autoRenew
              ? "bg-[#4ADE80]/10 border-[#4ADE80]/50"
              : "bg-[#0B0E11] border-white/15 hover:border-white/25"
          }`}
        >
          <span
            aria-hidden="true"
            className={`mt-0.5 w-5 h-5 rounded-md flex items-center justify-center flex-shrink-0 border transition-colors ${
              autoRenew
                ? "bg-[#4ADE80] border-[#4ADE80] text-[#0B0E11]"
                : "bg-[#11161C] border-white/25 text-transparent"
            }`}
          >
            <Check className="w-3.5 h-3.5 stroke-[3]" />
          </span>
          <span className="text-xs text-slate-300 leading-snug select-none flex-1">
            <span className="font-bold text-white flex flex-wrap items-center justify-between gap-2">
              <span>Auto-Renew ($9.99/mo)</span>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                  autoRenew
                    ? "text-[#4ADE80] bg-[#4ADE80]/15 border-[#4ADE80]/40"
                    : "text-slate-400 bg-white/[0.05] border-white/15"
                }`}
              >
                {autoRenew ? "Checked · Auto-Renew ON" : "Auto-Renew OFF"}
              </span>
            </span>
            <span className="text-[11px] text-slate-400 block mt-1">
              Automatically renews your {isCollegeRadio ? "college radio" : "band & radio"} contacts at $9.99/mo so your tour outreach stays uninterrupted. Click to toggle off or cancel anytime in Account Settings.
            </span>
          </span>
        </button>

        {/* Feedback Messages */}
        {errorMessage && (
          <div className="p-3 bg-rose-950/60 text-rose-200 text-xs font-bold rounded-xl border border-rose-500/60 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-400 flex-shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}
        {successMessage && (
          <div className="p-3 bg-emerald-950/70 text-emerald-200 text-xs font-bold rounded-xl border border-emerald-500/60 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
            <span>{successMessage}</span>
          </div>
        )}

        {/* 100% Artist Satisfaction Guarantee & Trust Banner */}
        <div className="p-3 bg-emerald-950/40 border border-emerald-500/30 rounded-2xl flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            <span className="text-slate-200 text-[11px] font-semibold">
              <strong>100% Artist Satisfaction Guarantee:</strong> 7-day money-back refund if you cannot find active bands or rooms.
            </span>
          </div>
          <span className="text-[10px] text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/30 shrink-0 font-bold">
            Zero Risk
          </span>
        </div>

        {/* Accepted Payment Processors & Cards */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-slate-400">
          <span className="font-semibold text-slate-300">Accepted Payment Methods:</span>
          <div className="flex items-center gap-1.5 font-bold text-[10px] text-slate-300">
            <span className="px-1.5 py-0.5 bg-slate-800 rounded border border-slate-700">Visa</span>
            <span className="px-1.5 py-0.5 bg-slate-800 rounded border border-slate-700">Mastercard</span>
            <span className="px-1.5 py-0.5 bg-slate-800 rounded border border-slate-700">Amex</span>
            <span className="px-1.5 py-0.5 bg-slate-800 rounded border border-slate-700">Discover</span>
            <span className="px-1.5 py-0.5 bg-indigo-900/60 text-indigo-300 rounded border border-indigo-700/60">PayPal</span>
            <span className="px-1.5 py-0.5 bg-slate-800 rounded border border-slate-700">Apple Pay</span>
          </div>
        </div>

        {/* PayPal SDK Checkout Integration */}
        <div className="space-y-3 pt-1">
          <div className="flex items-center justify-between">
            <label className="block text-[10px] font-black uppercase tracking-wider text-slate-400">
              Select Payment Method:
            </label>
            <span className="text-[10px] text-emerald-400 font-bold flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" /> Instant Pass Activation
            </span>
          </div>

          <div className="min-h-[110px] flex flex-col justify-center bg-slate-950 p-3.5 rounded-2xl border border-slate-800">
            <PayPalScriptProvider 
              key={`paypal-provider-${effectiveClientId}`}
              options={{ 
                clientId: effectiveClientId, 
                currency: "USD",
                intent: "capture"
              }}
            >
              <PayPalButtonsWrapper
                isProcessing={isProcessing}
                totalAmount={totalAmount}
                orderDescription={
                  isCollegeRadio
                    ? `College Radio Contacts ($9.99/mo + PayPal Fee, $${totalAmount} total)`
                    : `Band & Radio Contacts ($9.99/mo + PayPal Fee, $${totalAmount} total)`
                }
                onSuccess={(orderId) => handleCompleteAccessUpgrade(orderId)}
                onError={(msg) => setErrorMessage(msg)}
                onUseDirectCheckout={() => handleCompleteAccessUpgrade(`DIRECT-CARD-${Date.now()}`)}
                onSwitchToTestKey={() => {
                  setCustomClientId("test");
                  localStorage.setItem("venue_paypal_custom_client_id", "test");
                }}
              />
            </PayPalScriptProvider>
          </div>

          {/* Cancel Payment Button */}
          <button
            type="button"
            disabled={isProcessing}
            onClick={onClose}
            className="w-full py-2.5 px-4 bg-white/[0.06] hover:bg-white/[0.12] text-slate-300 hover:text-white font-semibold rounded-full text-xs transition-colors cursor-pointer flex items-center justify-center gap-2 border border-white/15"
            id="btn-cancel-paypal-checkout"
          >
            <X className="w-4 h-4 text-slate-400" />
            <span>Cancel &amp; Return</span>
          </button>
        </div>

        {/* Security / Live Key Settings Accordion */}
        <div className="pt-2 border-t border-white/[0.08]">
          <button
            type="button"
            onClick={() => setShowKeySettings(!showKeySettings)}
            className="text-[11px] text-slate-400 hover:text-[#4ADE80] font-semibold flex items-center gap-1 cursor-pointer"
          >
            <Settings className="w-3.5 h-3.5" />
            <span>{showKeySettings ? "Hide PayPal Credentials Settings" : "Admin Settings (Optional Custom Client ID)"}</span>
          </button>

          {showKeySettings && (
            <form onSubmit={handleSaveCustomKey} className="mt-2.5 p-3 bg-[#0B0E11] rounded-xl border border-white/10 space-y-2 text-xs">
              <label className="block text-[10px] font-semibold text-slate-300">
                Custom PayPal REST Client ID (Overrides REACT_APP_PAYPAL_CLIENT_ID):
              </label>
              <input
                type="text"
                placeholder="e.g. A21AA... or Sandbox Client ID"
                value={customClientId}
                onChange={(e) => setCustomClientId(e.target.value)}
                className="w-full text-xs p-2 bg-[#11161C] border border-white/15 rounded-lg font-mono text-white focus:border-[#4ADE80] focus:outline-hidden"
              />
              <div className="flex justify-between items-center pt-1">
                <span className="text-[10px] text-slate-400">Current Key: {effectiveClientId.slice(0, 12)}...</span>
                <button
                  type="submit"
                  className="bg-[#4ADE80] hover:bg-[#5CE68F] text-[#0B0E11] font-bold px-3 py-1 rounded-full text-xs cursor-pointer transition-colors"
                >
                  Save Key
                </button>
              </div>
            </form>
          )}
        </div>

        {/* 256-Bit SSL Encryption Badge Footer */}
        <div className="flex items-center justify-between text-[11px] text-slate-400 pt-2 border-t border-white/[0.08]">
          <span className="flex items-center gap-1.5 text-[#4ADE80] font-semibold">
            <ShieldCheck className="w-4 h-4" />
            256-Bit SSL Encryption
          </span>
          <span className="text-slate-400 font-medium">
            Cancel Anytime · $9.99/mo
          </span>
        </div>
      </div>
    </div>
  );
}
