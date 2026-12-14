import React, { useEffect, useState } from 'react';
import {
  X,
  Trash2,
  Plus,
  Minus,
  Tag,
  CheckCircle2,
  ArrowRight,
  HardDrive,
} from 'lucide-react';
import {
  BD_DIVISIONS,
  PAYMENT_METHODS,
  calculateCheckoutTotals,
  formatBDT,
} from '../lib/marketplaceLogic';
import { getCachedDriveToken, saveOrderToFirestore, saveUserShippingToFirestore } from '../lib/firebase';
import { uploadTextFileToDrive } from '../lib/drive';
import type { CartItem, Order, PaymentMethod, UserProfile } from '../lib/types';
import { ProductVisual } from './ProductVisual';
import { GoogleSignInButton } from './GoogleSignInButton';

export function CartCheckoutDrawer({
  open,
  requestedStep = 'CART',
  onClose,
  items,
  user,
  onGoogleSignIn,
  onUpdateQty,
  onRemoveItem,
  onOrderSuccess,
}: {
  open: boolean;
  requestedStep?: 'CART' | 'CHECKOUT';
  onClose: () => void;
  items: CartItem[];
  user: UserProfile | null;
  onGoogleSignIn: () => Promise<void>;
  onUpdateQty: (id: string, qty: number) => void;
  onRemoveItem: (id: string) => void;
  onOrderSuccess: (order: Order) => void;
}) {
  const [step, setStep] = useState<'CART' | 'CHECKOUT' | 'SUCCESS'>('CART');
  const [voucherInput, setVoucherInput] = useState('');
  const [appliedVoucher, setAppliedVoucher] = useState<{ code: string; discount: number } | null>(null);
  const [voucherMsg, setVoucherMsg] = useState('');

  const [customerName, setCustomerName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [division, setDivision] = useState<string>(user?.division || 'Dhaka');
  const [city, setCity] = useState(user?.city || '');
  const [address, setAddress] = useState(user?.address || '');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Cash on Delivery');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [placedOrder, setPlacedOrder] = useState<Order | null>(null);

  const [confirmDriveOpen, setConfirmDriveOpen] = useState(false);
  const [driveSaving, setDriveSaving] = useState(false);
  const [driveNotice, setDriveNotice] = useState('');

  useEffect(() => {
    if (open) {
      setStep((prev) => (prev === 'SUCCESS' ? 'SUCCESS' : requestedStep));
    }
  }, [open, requestedStep]);

  useEffect(() => {
    if (user) {
      if (!customerName) setCustomerName(user.name || '');
      if (!phone && user.phone) setPhone(user.phone);
      if (user.division) setDivision(user.division);
      if (!city && user.city) setCity(user.city);
      if (!address && user.address) setAddress(user.address);
    }
  }, [user]);

  if (!open) return null;

  const baseTotals = calculateCheckoutTotals(
    items.map((i) => ({ price: i.product.price, quantity: i.quantity })),
    division,
    0
  );
  const finalTotals = calculateCheckoutTotals(
    items.map((i) => ({ price: i.product.price, quantity: i.quantity })),
    division,
    appliedVoucher?.discount ?? 0
  );

  async function handleApplyVoucher() {
    setVoucherMsg('');
    try {
      const res = await fetch('/api/vouchers/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: voucherInput,
          subtotal: baseTotals.subtotal,
          shippingFee: baseTotals.shippingFee,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setVoucherMsg(data.error || 'Invalid voucher code.');
        setAppliedVoucher(null);
      } else {
        setAppliedVoucher({ code: data.voucher.code, discount: data.voucher.discount });
        setVoucherMsg(`Applied ${data.voucher.code}: -${formatBDT(data.voucher.discount)}`);
      }
    } catch {
      setVoucherMsg('Unable to validate voucher right now.');
    }
  }

  async function handleCheckout(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user?.uid ?? null,
          customerName,
          phone,
          division,
          city,
          address,
          paymentMethod,
          voucherCode: appliedVoucher?.code || null,
          items: items.map((i) => ({
            productId: i.productId,
            variant: i.variant,
            quantity: i.quantity,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to place order.');
        return;
      }

      const createdOrder = data.order as Order;

      if (user) {
        await Promise.allSettled([
          saveUserShippingToFirestore(user.uid, {
            email: user.email,
            phone,
            division,
            city,
            address,
          }),
          saveOrderToFirestore(user.uid, createdOrder),
        ]);
      }

      setPlacedOrder(createdOrder);
      setAppliedVoucher(null);
      setVoucherInput('');
      setVoucherMsg('');
      setStep('SUCCESS');
      onOrderSuccess(createdOrder);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSaveReceiptToDrive() {
    if (!placedOrder) return;
    setDriveSaving(true);
    setDriveNotice('');
    try {
      let token = getCachedDriveToken();
      if (!token) {
        await onGoogleSignIn();
        token = getCachedDriveToken();
      }
      if (!token) {
        setDriveNotice('Google Drive permission was not granted.');
        setConfirmDriveOpen(false);
        return;
      }
      const receiptText = [
        `Daraz Bangladesh — Order Receipt`,
        `Order Number: ${placedOrder.orderNumber}`,
        `Date: ${new Date(placedOrder.createdAt).toLocaleString()}`,
        `Customer: ${placedOrder.customerName} (${placedOrder.phone})`,
        `Address: ${placedOrder.address}, ${placedOrder.city}, ${placedOrder.division}`,
        `Payment Method: ${placedOrder.paymentMethod}`,
        ``,
        `Items:`,
        ...placedOrder.items.map(
          (i) => `- ${i.title} (${i.variant}) x${i.quantity} = ${formatBDT(i.price * i.quantity)}`
        ),
        ``,
        `Subtotal: ${formatBDT(placedOrder.subtotal)}`,
        `Shipping: ${formatBDT(placedOrder.shippingFee)}`,
        `Discount: -${formatBDT(placedOrder.discount)}`,
        `Total Paid/Due: ${formatBDT(placedOrder.total)}`,
      ].join('\n');

      const uploaded = await uploadTextFileToDrive(
        token,
        `Daraz-Receipt-${placedOrder.orderNumber}.txt`,
        receiptText,
        'text/plain'
      );
      setDriveNotice(`Saved "${uploaded.name}" to your Google Drive.`);
      setConfirmDriveOpen(false);
    } catch (err) {
      setDriveNotice(err instanceof Error ? err.message : 'Failed to save receipt to Drive.');
      setConfirmDriveOpen(false);
    } finally {
      setDriveSaving(false);
    }
  }

  const totalCount = items.reduce((s, i) => s + i.quantity, 0);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Shopping Cart and Checkout"
      className="fixed inset-0 z-50 bg-black/50 flex justify-end"
    >
      <div className="bg-white w-full max-w-md h-full flex flex-col shadow-2xl">
        <div className="px-4 py-3.5 border-b border-gray-200 flex items-center justify-between bg-[#1A202C] text-white">
          <h3 className="font-display font-bold text-sm">
            {step === 'CART'
              ? `My Cart (${totalCount})`
              : step === 'CHECKOUT'
              ? 'Shipping & Payment'
              : 'Order Confirmed'}
          </h3>
          <button
            type="button"
            onClick={() => {
              setStep('CART');
              onClose();
            }}
            aria-label="Close cart drawer"
            className="p-1.5 hover:bg-white/10 rounded"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {step === 'SUCCESS' && placedOrder ? (
            <div className="text-center py-8">
              <CheckCircle2 className="w-14 h-14 text-emerald-600 mx-auto mb-3" />
              <h4 className="text-lg font-display font-extrabold text-gray-900 mb-1">
                Order Confirmed — Preparing Shipment
              </h4>
              <p className="text-xs text-gray-600 mb-4">
                Your order has been received and will be dispatched via courier.
              </p>

              <div className="bg-orange-50 border border-orange-200 rounded-md p-3.5 mb-4">
                <p className="text-[11px] text-gray-500">Order Tracking ID</p>
                <p
                  data-testid="placed-order-number"
                  className="text-lg font-mono-num font-bold text-[#F85606]"
                >
                  {placedOrder.orderNumber}
                </p>
                <p className="text-xs text-gray-700 mt-1 tabular-nums">
                  Total: {formatBDT(placedOrder.total)} · {placedOrder.paymentMethod}
                </p>
              </div>

              <div className="space-y-2.5 mb-4">
                <button
                  type="button"
                  onClick={() => setConfirmDriveOpen(true)}
                  className="w-full flex items-center justify-center gap-2 border border-gray-300 hover:border-[#F85606] text-gray-800 font-semibold text-xs py-2.5 px-4 rounded-md transition-colors"
                >
                  <HardDrive className="w-4 h-4 text-[#F85606]" />
                  Save Receipt to Google Drive
                </button>
                {driveNotice && <p className="text-xs text-emerald-700">{driveNotice}</p>}
              </div>

              <button
                type="button"
                onClick={() => {
                  setStep('CART');
                  onClose();
                }}
                className="bg-[#F85606] hover:bg-[#E04A00] text-white font-bold text-xs px-6 py-2.5 rounded-md transition-colors"
              >
                Continue Shopping
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="text-center py-16 text-gray-500">
              <p className="text-sm font-semibold mb-1">Your cart is empty</p>
              <p className="text-xs text-gray-400">
                Add items from Flash Sale or Just For You to begin checkout.
              </p>
            </div>
          ) : step === 'CART' ? (
            <div className="space-y-3">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="flex gap-3 p-2.5 border border-gray-200 rounded-md bg-white"
                >
                  <div className="w-16 h-16 rounded border border-gray-100 overflow-hidden shrink-0">
                    <ProductVisual
                      src={item.product.images[0]}
                      alt={item.product.title}
                      visualKey={item.product.visualKey}
                      category={item.product.category}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-gray-900 truncate">
                      {item.product.title}
                    </p>
                    <p className="text-[11px] text-gray-500 mb-1">{item.variant}</p>
                    <p className="text-sm font-bold text-[#F85606] tabular-nums">
                      {formatBDT(item.product.price)}
                    </p>
                    <div className="flex items-center justify-between mt-1.5">
                      <div className="flex items-center border border-gray-200 bg-white rounded">
                        <button
                          type="button"
                          aria-label={`Decrease quantity of ${item.product.title}`}
                          onClick={() => onUpdateQty(item.id, item.quantity - 1)}
                          className="p-1.5 hover:bg-gray-100"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="px-2.5 text-xs font-semibold tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          aria-label={`Increase quantity of ${item.product.title}`}
                          onClick={() => onUpdateQty(item.id, item.quantity + 1)}
                          className="p-1.5 hover:bg-gray-100"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                      <button
                        type="button"
                        aria-label={`Remove ${item.product.title} from cart`}
                        onClick={() => onRemoveItem(item.id)}
                        className="text-gray-400 hover:text-red-600 p-1.5"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}

              <div className="pt-3 border-t border-gray-200">
                <label
                  htmlFor="voucher-input"
                  className="text-xs font-semibold text-gray-700 flex items-center gap-1.5 mb-1.5"
                >
                  <Tag className="w-3.5 h-3.5 text-[#F85606]" />
                  Voucher Code (Try: SAVE10, FREESHIP, DARAZ100)
                </label>
                <div className="flex gap-2">
                  <input
                    id="voucher-input"
                    type="text"
                    value={voucherInput}
                    onChange={(e) => setVoucherInput(e.target.value)}
                    placeholder="Enter voucher code"
                    className="flex-1 border border-gray-300 rounded px-2.5 py-2 text-xs uppercase focus:outline-none focus:border-[#F85606]"
                  />
                  <button
                    type="button"
                    onClick={handleApplyVoucher}
                    className="bg-[#1A202C] hover:bg-slate-800 text-white text-xs font-semibold px-3.5 py-2 rounded transition-colors"
                  >
                    Apply
                  </button>
                </div>
                {voucherMsg && (
                  <p
                    className={`text-[11px] mt-1.5 font-medium ${
                      appliedVoucher ? 'text-emerald-700' : 'text-red-600'
                    }`}
                  >
                    {voucherMsg}
                  </p>
                )}
              </div>
            </div>
          ) : (
            <form id="checkout-form" onSubmit={handleCheckout} className="space-y-3">
              {!user && (
                <div className="bg-gray-50 border border-gray-200 rounded-md p-3 flex items-center justify-between gap-2">
                  <span className="text-[11px] text-gray-600">
                    Sign in to save your order &amp; shipping details to your account.
                  </span>
                  <GoogleSignInButton onClick={onGoogleSignIn} label="Sign in" />
                </div>
              )}

              {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 text-xs p-2.5 rounded">
                  {error}
                </div>
              )}

              <div>
                <label htmlFor="chk-name" className="block text-xs font-semibold text-gray-700 mb-1">
                  Full Name *
                </label>
                <input
                  id="chk-name"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="e.g. Nusrat Jahan"
                  className="w-full border border-gray-300 rounded px-3 py-2 text-xs focus:outline-none focus:border-[#F85606]"
                />
              </div>

              <div>
                <label htmlFor="chk-phone" className="block text-xs font-semibold text-gray-700 mb-1">
                  Bangladesh Phone Number *
                </label>
                <input
                  id="chk-phone"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="017XXXXXXXX"
                  className="w-full border border-gray-300 rounded px-3 py-2 text-xs focus:outline-none focus:border-[#F85606]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label htmlFor="chk-div" className="block text-xs font-semibold text-gray-700 mb-1">
                    Division *
                  </label>
                  <select
                    id="chk-div"
                    value={division}
                    onChange={(e) => setDivision(e.target.value)}
                    className="w-full border border-gray-300 rounded px-2.5 py-2 text-xs focus:outline-none focus:border-[#F85606]"
                  >
                    {BD_DIVISIONS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="chk-city" className="block text-xs font-semibold text-gray-700 mb-1">
                    City / Area *
                  </label>
                  <input
                    id="chk-city"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="e.g. Dhanmondi"
                    className="w-full border border-gray-300 rounded px-3 py-2 text-xs focus:outline-none focus:border-[#F85606]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="chk-addr" className="block text-xs font-semibold text-gray-700 mb-1">
                  Full Delivery Address *
                </label>
                <textarea
                  id="chk-addr"
                  required
                  rows={2}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="House, Road, Flat number..."
                  className="w-full border border-gray-300 rounded px-3 py-2 text-xs focus:outline-none focus:border-[#F85606]"
                />
              </div>

              <div>
                <p className="block text-xs font-semibold text-gray-700 mb-1.5">Payment Method *</p>
                <div className="grid grid-cols-2 gap-2">
                  {PAYMENT_METHODS.map((method) => (
                    <button
                      type="button"
                      key={method}
                      onClick={() => setPaymentMethod(method)}
                      className={`py-2 px-2.5 rounded border text-xs font-semibold transition-colors ${
                        paymentMethod === method
                          ? 'border-[#F85606] bg-orange-50 text-[#F85606]'
                          : 'border-gray-200 text-gray-700 hover:border-gray-300'
                      }`}
                    >
                      {method}
                    </button>
                  ))}
                </div>
              </div>
            </form>
          )}
        </div>

        {items.length > 0 && step !== 'SUCCESS' && (
          <div className="p-4 border-t border-gray-200 bg-gray-50 space-y-2">
            <div className="flex justify-between text-xs text-gray-600 tabular-nums">
              <span>Subtotal</span>
              <span>{formatBDT(finalTotals.subtotal)}</span>
            </div>
            <div className="flex justify-between text-xs text-gray-600 tabular-nums">
              <span>Shipping ({division === 'Dhaka' ? 'Inside Dhaka' : 'Outside Dhaka'})</span>
              <span>{formatBDT(finalTotals.shippingFee)}</span>
            </div>
            {finalTotals.discount > 0 && (
              <div className="flex justify-between text-xs text-emerald-700 font-semibold tabular-nums">
                <span>Voucher Discount</span>
                <span>-{formatBDT(finalTotals.discount)}</span>
              </div>
            )}
            <div className="flex justify-between text-sm font-extrabold text-gray-900 pt-1.5 border-t border-gray-200 tabular-nums">
              <span>Total</span>
              <span className="text-[#F85606]">{formatBDT(finalTotals.total)}</span>
            </div>

            {step === 'CART' ? (
              <button
                type="button"
                onClick={() => setStep('CHECKOUT')}
                className="w-full bg-[#F85606] hover:bg-[#E04A00] text-white font-bold py-2.5 rounded-md text-xs flex items-center justify-center gap-1.5 mt-2 transition-colors"
              >
                Proceed to Checkout <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <div className="flex gap-2 mt-2">
                <button
                  type="button"
                  onClick={() => setStep('CART')}
                  className="px-4 py-2.5 border border-gray-300 rounded-md text-xs font-semibold text-gray-700 hover:bg-gray-100"
                >
                  Back
                </button>
                <button
                  type="submit"
                  form="checkout-form"
                  disabled={submitting}
                  className="flex-1 bg-[#F85606] hover:bg-[#E04A00] disabled:opacity-60 text-white font-bold py-2.5 rounded-md text-xs transition-colors"
                >
                  {submitting
                    ? 'Placing Order...'
                    : `Confirm Order (${formatBDT(finalTotals.total)})`}
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {confirmDriveOpen && placedOrder && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Confirm Google Drive Receipt Upload"
          className="fixed inset-0 z-[60] bg-black/60 flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-md max-w-sm w-full p-5 shadow-xl">
            <h4 className="font-display font-bold text-sm text-gray-900 mb-1.5">
              Save Receipt to Google Drive?
            </h4>
            <p className="text-xs text-gray-600 mb-4">
              This will create a new text receipt file named{' '}
              <span className="font-semibold">
                Daraz-Receipt-{placedOrder.orderNumber}.txt
              </span>{' '}
              in your Google Drive.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDriveOpen(false)}
                className="px-3.5 py-2 border border-gray-300 rounded text-xs font-semibold text-gray-700"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={driveSaving}
                onClick={handleSaveReceiptToDrive}
                className="px-4 py-2 bg-[#F85606] hover:bg-[#E04A00] text-white rounded text-xs font-bold"
              >
                {driveSaving ? 'Saving...' : 'Confirm & Save'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
