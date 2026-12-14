import React, { useEffect, useState } from 'react';
import {
  X,
  PackageCheck,
  Smartphone,
  CheckCircle2,
  HardDrive,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { formatBDT } from '../lib/marketplaceLogic';
import {
  getCachedDriveToken,
  loadMyOrdersFromFirestore,
  saveInquiryToFirestore,
} from '../lib/firebase';
import { uploadTextFileToDrive } from '../lib/drive';
import type { Inquiry, Order, UserProfile } from '../lib/types';
import { GoogleSignInButton } from './GoogleSignInButton';

export type InfoModalMode =
  | 'SELLER'
  | 'SUPPORT'
  | 'TRACK'
  | 'APP'
  | 'ORDERS'
  | 'LOGIN'
  | 'SIGNUP'
  | null;

export function InquiryTrackModal({
  mode,
  user,
  onGoogleSignIn,
  onOpenAdmin,
  onOpenAdvisor,
  onSwitchMode,
  onClose,
}: {
  mode: InfoModalMode;
  user: UserProfile | null;
  onGoogleSignIn: () => Promise<void>;
  onOpenAdmin?: () => void;
  onOpenAdvisor?: () => void;
  onSwitchMode?: (next: InfoModalMode) => void;
  onClose: () => void;
}) {
  const [orderNum, setOrderNum] = useState('');
  const [trackedOrder, setTrackedOrder] = useState<Order | null>(null);
  const [trackErr, setTrackErr] = useState('');
  const [myOrders, setMyOrders] = useState<Order[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);
  const [formErr, setFormErr] = useState('');

  const [driveTargetOrder, setDriveTargetOrder] = useState<Order | null>(null);
  const [driveStatus, setDriveStatus] = useState('');

  useEffect(() => {
    setSent(false);
    setFormErr('');
    setTrackErr('');
    setTrackedOrder(null);
    setDriveStatus('');
    if (mode === 'ORDERS' && user) {
      setOrdersLoading(true);
      loadMyOrdersFromFirestore(user.uid)
        .then(setMyOrders)
        .catch(() => setMyOrders([]))
        .finally(() => setOrdersLoading(false));
    }
  }, [mode, user]);

  if (!mode) return null;

  async function handleTrack(e: React.FormEvent) {
    e.preventDefault();
    setTrackErr('');
    setTrackedOrder(null);
    const res = await fetch(`/api/orders/track?orderNumber=${encodeURIComponent(orderNum)}`);
    const data = await res.json();
    if (!res.ok) setTrackErr(data.error || 'Order not found.');
    else setTrackedOrder(data.order);
  }

  async function handleInquiry(e: React.FormEvent) {
    e.preventDefault();
    setFormErr('');
    const res = await fetch('/api/inquiries', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: mode === 'SELLER' ? 'SELLER' : 'SUPPORT',
        userId: user?.uid ?? null,
        name,
        email,
        phone,
        subject,
        message,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setFormErr(data.error || 'Failed to submit request.');
      return;
    }
    if (user && data.inquiry) {
      await saveInquiryToFirestore(user.uid, data.inquiry as Inquiry).catch(() => {});
    }
    setSent(true);
  }

  async function confirmSaveOrderDrive() {
    if (!driveTargetOrder) return;
    try {
      let token = getCachedDriveToken();
      if (!token) {
        await onGoogleSignIn();
        token = getCachedDriveToken();
      }
      if (!token) {
        setDriveStatus('Google Drive access was not granted.');
        setDriveTargetOrder(null);
        return;
      }
      const txt = [
        `Daraz Bangladesh — Order Summary`,
        `Order Number: ${driveTargetOrder.orderNumber}`,
        `Status: ${driveTargetOrder.status}`,
        `Customer: ${driveTargetOrder.customerName} (${driveTargetOrder.phone})`,
        `Address: ${driveTargetOrder.address}, ${driveTargetOrder.city}, ${driveTargetOrder.division}`,
        `Total: ${formatBDT(driveTargetOrder.total)} (${driveTargetOrder.paymentMethod})`,
      ].join('\n');
      const uploaded = await uploadTextFileToDrive(
        token,
        `Daraz-${driveTargetOrder.orderNumber}.txt`,
        txt,
        'text/plain'
      );
      setDriveStatus(`Saved "${uploaded.name}" to Google Drive.`);
      setDriveTargetOrder(null);
    } catch (err) {
      setDriveStatus(err instanceof Error ? err.message : 'Drive upload failed.');
      setDriveTargetOrder(null);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Marketplace Information"
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
    >
      <div className="bg-white rounded-md max-w-md w-full p-6 relative shadow-xl max-h-[85vh] overflow-y-auto">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close dialog"
          className="absolute top-3 right-3 text-gray-400 hover:text-gray-600 p-1"
        >
          <X className="w-5 h-5" />
        </button>

        {mode === 'LOGIN' || mode === 'SIGNUP' ? (
          <div className="py-2">
            <h3 className="text-lg font-display font-extrabold text-gray-900 mb-1">
              {mode === 'SIGNUP' ? 'Create Your Daraz Account' : 'Welcome to Daraz Bangladesh'}
            </h3>
            <p className="text-xs text-gray-500 mb-4">
              {mode === 'SIGNUP'
                ? 'Sign up with Google to save your cart, track deliveries across 64 districts, and back up order receipts.'
                : 'Sign in with Google to access your saved cart, orders, and Google Drive receipts.'}
            </p>

            <div className="bg-orange-50/70 border border-orange-100 rounded-md p-4 mb-4 flex flex-col items-center gap-3">
              <GoogleSignInButton
                onClick={async () => {
                  await onGoogleSignIn();
                  onClose();
                }}
                label={mode === 'SIGNUP' ? 'Sign up with Google' : 'Continue with Google'}
              />
              <button
                type="button"
                onClick={() => onSwitchMode?.(mode === 'LOGIN' ? 'SIGNUP' : 'LOGIN')}
                className="text-xs font-medium text-[#F85606] hover:underline"
              >
                {mode === 'LOGIN'
                  ? 'New to Daraz? Create an account'
                  : 'Already have an account? Login'}
              </button>
            </div>

            <div className="border-t border-gray-100 pt-3.5 space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-400">
                Marketplace Tools
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onSwitchMode?.('TRACK')}
                  className="flex items-center gap-2 px-3 py-2 rounded border border-gray-200 hover:border-[#F85606] text-xs font-semibold text-gray-700 hover:text-[#F85606] transition-colors"
                >
                  <PackageCheck className="w-4 h-4 text-[#F85606]" /> Track My Order
                </button>
                {onOpenAdvisor && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenAdvisor();
                    }}
                    className="flex items-center gap-2 px-3 py-2 rounded border border-gray-200 hover:border-[#F85606] text-xs font-semibold text-gray-700 hover:text-[#F85606] transition-colors"
                  >
                    <Sparkles className="w-4 h-4 text-[#F85606]" /> Shopping Advisor
                  </button>
                )}
              </div>
              {onOpenAdmin && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenAdmin();
                  }}
                  className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded bg-[#1A202C] hover:bg-slate-800 text-white text-xs font-semibold transition-colors"
                >
                  <ShieldCheck className="w-4 h-4 text-[#FF6801]" /> Seller &amp; Admin Center
                </button>
              )}
            </div>
          </div>
        ) : mode === 'APP' ? (
          <div className="text-center py-3">
            <div className="w-14 h-14 bg-orange-50 text-[#F85606] rounded-md flex items-center justify-center mx-auto mb-3 border border-orange-100">
              <Smartphone className="w-7 h-7" />
            </div>
            <h3 className="text-lg font-display font-extrabold text-gray-900 mb-1">
              Daraz Bangladesh App Experience
            </h3>
            <p className="text-xs text-gray-600 mb-4">
              Enjoy instant Flash Sale alerts, nationwide Cash on Delivery, bKash, and Nagad
              payments on any device.
            </p>
            <div className="bg-gray-50 border border-gray-200 rounded-md p-3 text-xs text-gray-700 mb-4 space-y-1">
              <p>
                Use voucher <span className="font-mono-num font-bold text-[#F85606]">SAVE10</span>{' '}
                for 10% off orders ≥ ৳500
              </p>
              <p>
                Use voucher{' '}
                <span className="font-mono-num font-bold text-[#F85606]">FREESHIP</span> for free
                delivery
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="bg-[#F85606] hover:bg-[#E04A00] text-white font-bold text-xs px-6 py-2.5 rounded-md"
            >
              Continue Shopping
            </button>
          </div>
        ) : mode === 'TRACK' ? (
          <div>
            <h3 className="text-lg font-display font-extrabold text-gray-900 mb-1 flex items-center gap-2">
              <PackageCheck className="w-5 h-5 text-[#F85606]" /> Track My Order
            </h3>
            <p className="text-xs text-gray-500 mb-4">
              Enter your Order ID (sample:{' '}
              <span className="font-mono-num font-semibold text-gray-800">BD-2026-88412</span>)
            </p>
            <form onSubmit={handleTrack} className="flex gap-2 mb-4">
              <input
                required
                value={orderNum}
                onChange={(e) => setOrderNum(e.target.value)}
                aria-label="Order ID"
                placeholder="BD-2026-88412"
                className="flex-1 border border-gray-300 rounded px-3 py-2 text-xs font-mono-num uppercase focus:outline-none focus:border-[#F85606]"
              />
              <button
                type="submit"
                className="bg-[#F85606] hover:bg-[#E04A00] text-white font-bold px-4 py-2 rounded text-xs"
              >
                Track
              </button>
            </form>
            {trackErr && <p className="text-xs text-red-600">{trackErr}</p>}
            {trackedOrder && (
              <div className="bg-orange-50/70 border border-orange-200 rounded-md p-3.5 text-xs space-y-1.5">
                <div className="flex justify-between font-bold text-gray-900">
                  <span className="font-mono-num">{trackedOrder.orderNumber}</span>
                  <span className="text-[#F85606]">{trackedOrder.status}</span>
                </div>
                <p className="text-gray-700">
                  {trackedOrder.customerName} · {trackedOrder.city}, {trackedOrder.division}
                </p>
                <p className="text-gray-700 tabular-nums">
                  Total: {formatBDT(trackedOrder.total)} · {trackedOrder.paymentMethod}
                </p>
              </div>
            )}
          </div>
        ) : mode === 'ORDERS' ? (
          <div>
            <h3 className="text-lg font-display font-extrabold text-gray-900 mb-3">My Orders</h3>
            {driveStatus && <p className="text-xs text-emerald-700 mb-2">{driveStatus}</p>}
            {ordersLoading ? (
              <p className="text-xs text-gray-500 py-6 text-center">Loading your orders...</p>
            ) : myOrders.length === 0 ? (
              <p className="text-xs text-gray-500 py-6 text-center">
                No orders saved to your account yet. Place an order to view it here.
              </p>
            ) : (
              <div className="space-y-3">
                {myOrders.map((o) => (
                  <div key={o.id} className="border border-gray-200 rounded-md p-3 text-xs space-y-1">
                    <div className="flex justify-between font-bold">
                      <span className="font-mono-num">{o.orderNumber}</span>
                      <span className="text-[#F85606]">{o.status}</span>
                    </div>
                    <p className="text-gray-600 tabular-nums">
                      {formatBDT(o.total)} · {o.paymentMethod} · {o.division}
                    </p>
                    <button
                      type="button"
                      onClick={() => setDriveTargetOrder(o)}
                      className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#1A202C] hover:text-[#F85606] pt-1"
                    >
                      <HardDrive className="w-3.5 h-3.5" /> Save Receipt to Google Drive
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : sent ? (
          <div className="text-center py-6">
            <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto mb-2" />
            <h4 className="font-display font-bold text-gray-900 mb-1">Request Submitted</h4>
            <p className="text-xs text-gray-600 mb-4">
              Our Bangladesh marketplace support team has logged your inquiry.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="bg-[#F85606] text-white text-xs font-bold px-5 py-2 rounded"
            >
              Close
            </button>
          </div>
        ) : (
          <div>
            <h3 className="text-lg font-display font-extrabold text-gray-900 mb-1">
              {mode === 'SELLER' ? 'Become a Seller on Daraz' : 'Help & Customer Support'}
            </h3>
            <p className="text-xs text-gray-500 mb-4">
              {mode === 'SELLER'
                ? 'Reach buyers across 64 districts of Bangladesh.'
                : 'Questions about delivery, returns, or bKash/Nagad payments?'}
            </p>
            {formErr && (
              <div className="bg-red-50 text-red-700 text-xs p-2.5 rounded mb-3">{formErr}</div>
            )}
            <form onSubmit={handleInquiry} className="space-y-2.5">
              <input
                required
                aria-label="Your Name or Business Name"
                placeholder="Your Name / Business Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full border border-gray-300 rounded px-3 py-2 text-xs"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  required
                  type="email"
                  aria-label="Email Address"
                  placeholder="Email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full border border-gray-300 rounded px-3 py-2 text-xs"
                />
                <input
                  aria-label="Phone Number"
                  placeholder="Phone (01XXXXXXXXX)"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full border border-gray-300 rounded px-3 py-2 text-xs"
                />
              </div>
              <input
                required
                aria-label="Subject"
                placeholder="Subject"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full border border-gray-300 rounded px-3 py-2 text-xs"
              />
              <textarea
                required
                rows={3}
                aria-label="Message"
                placeholder="Write your message..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full border border-gray-300 rounded px-3 py-2 text-xs"
              />
              <button
                type="submit"
                className="w-full bg-[#F85606] hover:bg-[#E04A00] text-white font-bold py-2.5 rounded text-xs"
              >
                Submit Request
              </button>
            </form>
          </div>
        )}
      </div>

      {driveTargetOrder && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[60] bg-black/60 flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-md max-w-sm w-full p-5 shadow-xl">
            <h4 className="font-bold text-sm text-gray-900 mb-1.5">
              Save Order Receipt to Google Drive?
            </h4>
            <p className="text-xs text-gray-600 mb-4">
              Creates <span className="font-semibold">Daraz-{driveTargetOrder.orderNumber}.txt</span> in your Google Drive.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDriveTargetOrder(null)}
                className="px-3 py-1.5 border rounded text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmSaveOrderDrive}
                className="px-4 py-1.5 bg-[#F85606] text-white rounded text-xs font-bold"
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
