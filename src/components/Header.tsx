import React, { useEffect, useState } from 'react';
import {
  Search,
  ShoppingCart,
  ChevronDown,
  ShieldCheck,
  LogOut,
  X,
  Sparkles,
  PackageCheck,
} from 'lucide-react';
import type { UserProfile } from '../lib/types';
import type { InfoModalMode } from './InquiryTrackModal';

interface HeaderProps {
  logoUrl?: string;
  language: 'EN' | 'BN';
  onToggleLanguage: () => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onResetFilters: () => void;
  cartCount: number;
  onOpenCart: () => void;
  user: UserProfile | null;
  onLogout: () => void;
  onOpenModal: (tab: InfoModalMode) => void;
  onOpenAdvisor: () => void;
  viewMode: 'STORE' | 'ADMIN';
  onToggleView: (mode: 'STORE' | 'ADMIN') => void;
}

function WhiteVectorDarazLogo() {
  return (
    <span className="inline-flex items-center gap-2 select-none">
      <svg
        width="32"
        height="34"
        viewBox="0 0 100 108"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="w-7 h-7 sm:w-8 sm:h-8 shrink-0"
      >
        <path
          d="M52 2L92 22V80C92 86 88 91 82 94L52 106L12 85C6 82 4 76 4 70V42L52 18V2Z"
          fill="#FFFFFF"
        />
        <path d="M52 38L84 54L52 72V38Z" fill="#F85606" />
      </svg>
      <span className="font-display font-extrabold text-[23px] sm:text-[26px] tracking-tight text-white leading-none">
        Daraz
      </span>
    </span>
  );
}

function TransparentBrandLogo({ logoUrl }: { logoUrl: string }) {
  const [processedSrc, setProcessedSrc] = useState<string>('');
  const [loadFailed, setLoadFailed] = useState(false);

  useEffect(() => {
    let active = true;
    setProcessedSrc('');
    setLoadFailed(false);

    if (!logoUrl) return;

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (!active) return;
      try {
        const w = img.naturalWidth;
        const h = img.naturalHeight;
        if (!w || !h) {
          setLoadFailed(true);
          return;
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        ctx.drawImage(img, 0, 0);
        const imageData = ctx.getImageData(0, 0, w, h);
        const data = imageData.data;

        let minX = w;
        let minY = h;
        let maxX = -1;
        let maxY = -1;

        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          let a = data[i + 3];

          if (a < 10) {
            data[i + 3] = 0;
            continue;
          }

          const lum = 0.299 * r + 0.587 * g + 0.114 * b;
          const chroma = Math.max(r, g, b) - Math.min(r, g, b);

          // Remove black / near-black pixels cleanly
          if (lum < 36) {
            data[i + 3] = 0;
            continue;
          }

          // Smooth anti-aliased fringe for grayscale/white-on-black logos
          if (chroma < 38) {
            if (lum < 150) {
              a = Math.round(a * ((lum - 36) / 114));
            }
            data[i] = 255;
            data[i + 1] = 255;
            data[i + 2] = 255;
            data[i + 3] = a;
          }

          if (data[i + 3] > 12) {
            const pxIdx = i / 4;
            const x = pxIdx % w;
            const y = Math.floor(pxIdx / w);
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }

        ctx.putImageData(imageData, 0, 0);

        if (maxX >= minX && maxY >= minY) {
          const pad = 2;
          const sx = Math.max(0, minX - pad);
          const sy = Math.max(0, minY - pad);
          const sw = Math.min(w - sx, maxX - minX + 1 + pad * 2);
          const sh = Math.min(h - sy, maxY - minY + 1 + pad * 2);

          const out = document.createElement('canvas');
          out.width = sw;
          out.height = sh;
          const outCtx = out.getContext('2d');
          if (outCtx) {
            outCtx.drawImage(canvas, sx, sy, sw, sh, 0, 0, sw, sh);
            setProcessedSrc(out.toDataURL('image/png'));
            return;
          }
        }

        setProcessedSrc(canvas.toDataURL('image/png'));
      } catch {
        // Fallback to CSS screen blend if cross-origin prevents pixel readback
        setProcessedSrc('');
      }
    };
    img.onerror = () => {
      if (active) setLoadFailed(true);
    };
    img.src = logoUrl;

    return () => {
      active = false;
    };
  }, [logoUrl]);

  if (!logoUrl || loadFailed) {
    return <WhiteVectorDarazLogo />;
  }

  return (
    <img
      src={processedSrc || logoUrl}
      alt="Daraz"
      onError={() => setLoadFailed(true)}
      className={`h-8 sm:h-9 w-auto max-w-[155px] object-contain select-none ${
        processedSrc ? '' : 'mix-blend-screen'
      }`}
    />
  );
}

export function Header({
  logoUrl = '',
  language,
  onToggleLanguage,
  searchQuery,
  onSearchChange,
  onResetFilters,
  cartCount,
  onOpenCart,
  user,
  onLogout,
  onOpenModal,
  onOpenAdvisor,
  viewMode,
  onToggleView,
}: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 bg-[#F85606] text-white shadow-sm">
      <div className="max-w-7xl mx-auto px-3 sm:px-6">
        {/* Top Utility Row inside Orange Header */}
        <div className="hidden sm:flex items-center justify-end gap-5 lg:gap-7 pt-2 pb-1 text-[11px] font-medium tracking-wider text-white/95">
          <button
            type="button"
            onClick={() => onOpenModal('APP')}
            className="hover:text-white/75 transition-colors uppercase whitespace-nowrap"
          >
            {language === 'BN' ? 'অ্যাপে সাশ্রয়' : 'SAVE MORE ON APP'}
          </button>
          <button
            type="button"
            onClick={() => onOpenModal('SELLER')}
            className="hover:text-white/75 transition-colors uppercase whitespace-nowrap"
          >
            {language === 'BN' ? 'সেলার হোন' : 'BECOME A SELLER'}
          </button>
          <button
            type="button"
            onClick={() => onOpenModal('SUPPORT')}
            className="hover:text-white/75 transition-colors uppercase whitespace-nowrap"
          >
            {language === 'BN' ? 'সাহায্য ও সাপোর্ট' : 'HELP & SUPPORT'}
          </button>

          {user ? (
            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                aria-expanded={menuOpen}
                aria-label="Account menu"
                className="flex items-center gap-1 font-semibold uppercase hover:text-white/80 transition-colors whitespace-nowrap"
              >
                <span className="max-w-[120px] truncate">{user.name}</span>
                <ChevronDown className="w-3.5 h-3.5" />
              </button>
              {menuOpen && (
                <div className="absolute right-0 mt-2 w-60 bg-white text-gray-800 rounded-md shadow-xl border border-gray-200 py-1.5 z-50 normal-case tracking-normal">
                  <div className="px-3.5 py-2 border-b border-gray-100 text-xs">
                    <p className="font-semibold truncate text-gray-900">{user.name}</p>
                    <p className="text-gray-500 truncate">{user.email}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenModal('ORDERS');
                    }}
                    className="w-full flex items-center gap-2 px-3.5 py-2 text-xs hover:bg-gray-50 text-left"
                  >
                    <PackageCheck className="w-4 h-4 text-[#F85606]" /> My Orders &amp; Drive Receipts
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenModal('TRACK');
                    }}
                    className="w-full flex items-center gap-2 px-3.5 py-2 text-xs hover:bg-gray-50 text-left"
                  >
                    <PackageCheck className="w-4 h-4 text-gray-500" /> Track My Order
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenAdvisor();
                    }}
                    className="w-full flex items-center gap-2 px-3.5 py-2 text-xs hover:bg-gray-50 text-left"
                  >
                    <Sparkles className="w-4 h-4 text-[#F85606]" /> Shopping Advisor
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onToggleView(viewMode === 'ADMIN' ? 'STORE' : 'ADMIN');
                    }}
                    className="w-full flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-[#F85606] hover:bg-orange-50 text-left"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    {viewMode === 'ADMIN' ? 'Back to Storefront' : 'Seller & Admin Center'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onLogout();
                    }}
                    className="w-full flex items-center gap-2 px-3.5 py-2 text-xs text-red-600 hover:bg-red-50 text-left border-t border-gray-100 mt-1"
                  >
                    <LogOut className="w-3.5 h-3.5" /> Sign Out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              <button
                type="button"
                onClick={() => onOpenModal('LOGIN')}
                className="hover:text-white/75 transition-colors uppercase whitespace-nowrap"
              >
                {language === 'BN' ? 'লগইন' : 'LOGIN'}
              </button>
              <button
                type="button"
                onClick={() => onOpenModal('SIGNUP')}
                className="hover:text-white/75 transition-colors uppercase whitespace-nowrap"
              >
                {language === 'BN' ? 'সাইন আপ' : 'SIGN UP'}
              </button>
            </>
          )}

          <button
            type="button"
            onClick={onToggleLanguage}
            aria-label="Switch language"
            className="hover:text-white/75 transition-colors whitespace-nowrap font-semibold"
          >
            {language === 'BN' ? 'EN' : 'ভাষা'}
          </button>
        </div>

        {/* Main Header Row */}
        <div className="py-3 sm:pt-2 sm:pb-4 flex items-center gap-3 sm:gap-7">
          {/* Transparent White Brand Logo (No Box/Card) */}
          <button
            type="button"
            onClick={() => {
              onToggleView('STORE');
              onResetFilters();
            }}
            aria-label="Daraz Home"
            className="flex items-center shrink-0 focus-visible:outline-2 focus-visible:outline-white hover:opacity-90 transition-opacity"
          >
            <TransparentBrandLogo logoUrl={logoUrl} />
          </button>

          {/* Wide White Search Bar */}
          <div className="flex-1 max-w-3xl flex items-center bg-white rounded-[3px] overflow-hidden shadow-sm h-10 sm:h-11 min-w-0">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                if (viewMode !== 'STORE') onToggleView('STORE');
                onSearchChange(e.target.value);
              }}
              aria-label="Search in Daraz"
              placeholder={language === 'BN' ? 'দারাজে অনুসন্ধান করুন' : 'Search in Daraz'}
              className="flex-1 min-w-0 px-3.5 sm:px-4 text-sm text-gray-800 placeholder-gray-400 focus:outline-none h-full"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                className="p-2 text-gray-400 hover:text-gray-600"
                aria-label="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={() => onToggleView('STORE')}
              className="bg-[#FFE1D2] hover:bg-[#ffd2bc] text-[#F85606] px-4 sm:px-5 h-full flex items-center justify-center transition-colors shrink-0"
              aria-label="Search marketplace"
            >
              <Search className="w-5 h-5 stroke-[2.4]" />
            </button>
          </div>

          {/* Right White Cart Icon */}
          <div className="flex items-center gap-2 shrink-0 ml-auto sm:ml-0">
            <button
              type="button"
              onClick={onOpenCart}
              className="relative flex items-center justify-center p-2 hover:bg-white/15 rounded-md transition-colors"
              aria-label={`Open shopping cart with ${cartCount} items`}
            >
              <ShoppingCart className="w-6 h-6 sm:w-7 sm:h-7 text-white stroke-[2]" />
              {cartCount > 0 && (
                <span
                  data-testid="cart-badge"
                  className="absolute -top-0.5 -right-0.5 bg-[#1A202C] text-white font-mono-num text-[10px] font-bold min-w-[18px] h-[18px] rounded-full flex items-center justify-center px-1 border border-white/80"
                >
                  {cartCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
