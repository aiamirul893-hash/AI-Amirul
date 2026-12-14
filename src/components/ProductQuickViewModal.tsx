import React, { useState } from 'react';
import {
  X,
  Star,
  Minus,
  Plus,
  ShoppingCart,
  ShieldCheck,
  Truck,
  MapPin,
  RotateCcw,
  Store,
  Zap,
  Banknote,
  MessageSquareText,
} from 'lucide-react';
import { formatBDT } from '../lib/marketplaceLogic';
import type { Product } from '../lib/types';
import { ProductVisual, resolveFallbackPhoto } from './ProductVisual';

const DELIVERY_LOCATIONS = [
  { id: 'dhaka', label: 'Dhaka, Dhanmondi / Gulshan', fee: 60, eta: '1–2 Days' },
  { id: 'gazipur', label: 'Tongi / Gazipur', fee: 80, eta: '2–3 Days' },
  { id: 'chattogram', label: 'Chattogram Metro', fee: 120, eta: '3–4 Days' },
  { id: 'sylhet', label: 'Sylhet / Nationwide', fee: 120, eta: '3–5 Days' },
];

export function ProductQuickViewModal({
  product,
  onClose,
  onAddToCart,
  onBuyNow,
  onSelectBrand,
}: {
  product: Product;
  onClose: () => void;
  onAddToCart: (product: Product, variant: string, quantity: number) => void;
  onBuyNow: (product: Product, variant: string, quantity: number) => void;
  onSelectBrand: (brand: string) => void;
}) {
  const gallery =
    product.images && product.images.length > 0
      ? product.images
      : [resolveFallbackPhoto(product.visualKey, product.category)];

  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [selectedVariant, setSelectedVariant] = useState(product.variants[0] || 'Standard');
  const [quantity, setQuantity] = useState(1);
  const [locationId, setLocationId] = useState(DELIVERY_LOCATIONS[0].id);

  const selectedLocation =
    DELIVERY_LOCATIONS.find((l) => l.id === locationId) || DELIVERY_LOCATIONS[0];
  const answeredCount = product.answeredQuestions ?? 36;
  const sellerName = product.sellerName || `${product.brand} Official Store`;
  const sellerRating = product.sellerRating ?? 94;
  const warrantyText = product.warranty || '1 Year Brand Warranty';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={product.title}
      className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-2.5 sm:p-4"
    >
      <div className="bg-white rounded-md max-w-5xl w-full overflow-hidden shadow-2xl relative max-h-[92vh] overflow-y-auto">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-3 right-3 z-20 bg-gray-100 hover:bg-gray-200 p-2 rounded-md text-gray-700"
          aria-label="Close product modal"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 p-4 sm:p-6">
          {/* Left: Multi-Image Gallery */}
          <div className="lg:col-span-4 space-y-2.5">
            <div className="aspect-square bg-gray-50 rounded-md overflow-hidden border border-gray-200/80">
              <ProductVisual
                src={gallery[activeImageIdx] || gallery[0]}
                alt={product.title}
                visualKey={product.visualKey}
                category={product.category}
                className="w-full h-full object-cover"
              />
            </div>

            {gallery.length > 1 && (
              <div className="flex gap-2 overflow-x-auto pb-1">
                {gallery.map((imgUrl, idx) => (
                  <button
                    type="button"
                    key={`${imgUrl}_${idx}`}
                    onClick={() => setActiveImageIdx(idx)}
                    aria-label={`View product image ${idx + 1}`}
                    className={`w-16 h-16 rounded border overflow-hidden shrink-0 transition-all ${
                      idx === activeImageIdx
                        ? 'border-[#F85606] ring-1 ring-[#F85606]'
                        : 'border-gray-200 hover:border-gray-400'
                    }`}
                  >
                    <ProductVisual
                      src={imgUrl}
                      alt={`${product.title} angle ${idx + 1}`}
                      visualKey={product.visualKey}
                      category={product.category}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Center: Product Specs, Ratings, Price & Actions */}
          <div className="lg:col-span-5 flex flex-col justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-1.5 text-xs text-gray-500 mb-1.5 pr-8">
                <span>Brand:</span>
                <button
                  type="button"
                  onClick={() => {
                    onSelectBrand(product.brand);
                    onClose();
                  }}
                  className="text-[#1677FF] hover:underline font-semibold"
                >
                  {product.brand}
                </button>
                <span aria-hidden="true">|</span>
                <span>{product.category}</span>
                <span aria-hidden="true">·</span>
                <span>{product.subCategory}</span>
              </div>

              <h2 className="text-lg sm:text-xl font-display font-bold text-gray-900 leading-snug mb-2.5 pr-6">
                {product.title}
              </h2>

              <div className="flex flex-wrap items-center gap-2.5 mb-3.5 text-xs text-gray-600 tabular-nums">
                <span className="flex items-center gap-1 text-amber-500 font-semibold">
                  <Star className="w-4 h-4 fill-amber-400" />
                  {product.rating.toFixed(1)}
                </span>
                <span className="text-[#1677FF] font-medium">{product.reviewCount} Ratings</span>
                <span className="text-gray-300" aria-hidden="true">|</span>
                <span className="flex items-center gap-1 text-[#1677FF] font-medium">
                  <MessageSquareText className="w-3.5 h-3.5" />
                  {answeredCount} Answered Questions
                </span>
                <span className="text-gray-300" aria-hidden="true">|</span>
                <span>{product.soldCount} Sold</span>
              </div>

              <div className="bg-orange-50/70 border border-orange-100 p-3.5 rounded-md mb-4">
                <div className="flex items-baseline gap-2.5 flex-wrap">
                  <span className="text-2xl sm:text-3xl font-extrabold text-[#F85606] tabular-nums">
                    {formatBDT(product.price)}
                  </span>
                  {product.originalPrice > product.price && (
                    <>
                      <span className="text-sm text-gray-400 line-through tabular-nums">
                        {formatBDT(product.originalPrice)}
                      </span>
                      <span className="text-xs font-bold bg-[#F85606] text-white px-1.5 py-0.5 rounded-sm tabular-nums">
                        -{product.discountPercent}%
                      </span>
                    </>
                  )}
                </div>
              </div>

              <div className="mb-4">
                <p className="text-xs font-semibold text-gray-700 mb-2">
                  Variant / Option: <span className="text-gray-900">{selectedVariant}</span>
                </p>
                <div className="flex flex-wrap gap-2">
                  {product.variants.map((v) => (
                    <button
                      type="button"
                      key={v}
                      onClick={() => setSelectedVariant(v)}
                      className={`px-3 py-1.5 rounded text-xs font-medium border transition-colors whitespace-nowrap ${
                        selectedVariant === v
                          ? 'border-[#F85606] bg-orange-50 text-[#F85606]'
                          : 'border-gray-200 text-gray-700 hover:border-gray-300'
                      }`}
                    >
                      {v}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-4 mb-4">
                <span className="text-xs font-semibold text-gray-700">Quantity</span>
                <div className="flex items-center border border-gray-200 rounded bg-white">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="p-2 hover:bg-gray-100"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="px-3.5 text-sm font-semibold tabular-nums">{quantity}</span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    onClick={() => setQuantity((q) => Math.min(Math.max(1, product.stock), q + 1))}
                    className="p-2 hover:bg-gray-100"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
                <span className="text-xs text-gray-500 tabular-nums">{product.stock} items left</span>
              </div>

              <p className="text-xs text-gray-600 leading-relaxed mb-5">{product.description}</p>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-2">
              <button
                type="button"
                disabled={product.stock === 0}
                onClick={() => {
                  onBuyNow(product, selectedVariant, quantity);
                  onClose();
                }}
                className="bg-[#2ABBE8] hover:bg-[#19A7D4] disabled:bg-gray-300 text-white font-bold py-3 rounded-md flex items-center justify-center gap-1.5 transition-colors text-xs sm:text-sm shadow-sm"
              >
                <Zap className="w-4 h-4" />
                Buy Now
              </button>
              <button
                type="button"
                disabled={product.stock === 0}
                onClick={() => {
                  onAddToCart(product, selectedVariant, quantity);
                  onClose();
                }}
                className="bg-[#F85606] hover:bg-[#E04A00] disabled:bg-gray-300 text-white font-bold py-3 rounded-md flex items-center justify-center gap-1.5 transition-colors text-xs sm:text-sm shadow-sm"
              >
                <ShoppingCart className="w-4 h-4" />
                {product.stock === 0 ? 'Out of Stock' : 'Add to Cart'}
              </button>
            </div>
          </div>

          {/* Right Sidebar: Delivery, COD, Warranty & Seller Ratings */}
          <aside
            aria-label="Delivery and Warranty Information"
            className="lg:col-span-3 bg-[#FAFAFA] border border-gray-200/80 rounded-md p-4 space-y-4 text-xs self-start"
          >
            {/* Delivery Section */}
            <div className="space-y-2.5 pb-3.5 border-b border-gray-200">
              <p className="text-[11px] font-bold text-gray-500 uppercase tracking-wider pr-8">
                Delivery Options
              </p>

              <div>
                <label
                  htmlFor="pdp-location"
                  className="flex items-center gap-1.5 text-[11px] text-gray-500 mb-1"
                >
                  <MapPin className="w-3.5 h-3.5 text-[#F85606]" />
                  Delivery Location
                </label>
                <select
                  id="pdp-location"
                  value={locationId}
                  onChange={(e) => setLocationId(e.target.value)}
                  className="w-full bg-white border border-gray-300 rounded px-2.5 py-1.5 text-xs font-medium text-gray-800 focus:outline-none focus:border-[#F85606]"
                >
                  {DELIVERY_LOCATIONS.map((loc) => (
                    <option key={loc.id} value={loc.id}>
                      {loc.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-start justify-between gap-2 pt-1">
                <div className="flex items-start gap-2">
                  <Truck className="w-4 h-4 text-gray-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-gray-900">Standard Delivery</p>
                    <p className="text-[11px] text-gray-500">
                      Estimated in {selectedLocation.eta}
                    </p>
                  </div>
                </div>
                <span className="font-bold text-gray-900 tabular-nums">
                  {formatBDT(selectedLocation.fee)}
                </span>
              </div>

              <div className="flex items-center gap-2 pt-0.5">
                <Banknote className="w-4 h-4 text-emerald-600 shrink-0" />
                <span className="font-semibold text-emerald-800">
                  Cash on Delivery Available
                </span>
              </div>
            </div>

            {/* Return & Warranty Section */}
            <div className="space-y-2.5 pb-3.5 border-b border-gray-200">
              <p className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">
                Return &amp; Warranty
              </p>
              <div className="flex items-start gap-2">
                <RotateCcw className="w-4 h-4 text-[#F85606] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-gray-900">7 Days Free Return</p>
                  <p className="text-[11px] text-gray-500">
                    Easy doorstep pickup for eligible items
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-gray-900">{warrantyText}</p>
                  <p className="text-[11px] text-gray-500">100% Authentic DarazMall Guarantee</p>
                </div>
              </div>
            </div>

            {/* Seller Information */}
            <div className="space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[11px] text-gray-500">Sold by</p>
                  <p className="font-bold text-gray-900 flex items-center gap-1 mt-0.5">
                    <Store className="w-3.5 h-3.5 text-[#F85606]" />
                    {sellerName}
                  </p>
                </div>
                <span className="bg-[#F85606]/10 text-[#F85606] text-[10px] font-bold px-1.5 py-0.5 rounded-sm">
                  DarazMall
                </span>
              </div>

              <div className="grid grid-cols-3 gap-1.5 pt-1 text-center">
                <div className="bg-white border border-gray-200/80 rounded p-2">
                  <p className="text-[10px] text-gray-500">Seller Rating</p>
                  <p className="text-sm font-extrabold text-gray-900 tabular-nums mt-0.5">
                    {sellerRating}%
                  </p>
                </div>
                <div className="bg-white border border-gray-200/80 rounded p-2">
                  <p className="text-[10px] text-gray-500">Ship on Time</p>
                  <p className="text-sm font-extrabold text-gray-900 tabular-nums mt-0.5">97%</p>
                </div>
                <div className="bg-white border border-gray-200/80 rounded p-2">
                  <p className="text-[10px] text-gray-500">Chat Reply</p>
                  <p className="text-sm font-extrabold text-gray-900 tabular-nums mt-0.5">95%</p>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
