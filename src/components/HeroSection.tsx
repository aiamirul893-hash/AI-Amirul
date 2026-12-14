import React, { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Star,
  Truck,
  Ticket,
  Smartphone,
  Download,
} from 'lucide-react';

export interface HeroSlide {
  id: string;
  kicker: string;
  title: string;
  subtitle: string;
  cta: string;
  category: string;
  bg: string;
  imageUrl: string;
}

/**
 * Configurable Hero Slider items.
 * Swap `imageUrl` with any custom campaign banner image URL.
 */
export const HERO_SLIDES: HeroSlide[] = [
  {
    id: 'mega-electronics',
    kicker: '12.12 MEGA CAMPAIGN',
    title: 'Flagship Smartphones & Wireless Audio Deals',
    subtitle: 'Official Bangladesh warranty with 24-hour express courier inside Dhaka.',
    cta: 'Shop Mobiles & Tech',
    category: 'Mobiles',
    bg: 'bg-gradient-to-r from-[#1A202C] via-[#2D3748] to-[#1A202C]',
    imageUrl: '/src/assets/images/hero_mega_electronics_1797220770099.jpg',
  },
  {
    id: 'winter-fashion',
    kicker: 'WINTER HERITAGE & MENSWEAR',
    title: 'Deshi Cotton Panjabi, Footwear & Travel Gear',
    subtitle: 'Apply code SAVE10 at checkout for 10% instant savings across all fashion.',
    cta: 'Explore Fashion',
    category: 'Fashion',
    bg: 'bg-gradient-to-r from-[#292524] via-[#44403C] to-[#292524]',
    imageUrl: '/src/assets/images/hero_winter_fashion_1797220770737.jpg',
  },
  {
    id: 'home-appliances',
    kicker: 'HOME & KITCHEN UPGRADE',
    title: 'Inverter Cooling & Smart Kitchen Appliances',
    subtitle: 'Use voucher FREESHIP to waive nationwide courier fees on orders over ৳300.',
    cta: 'Browse Appliances',
    category: 'Appliances',
    bg: 'bg-gradient-to-r from-[#9A3412] via-[#F85606] to-[#C2410C]',
    imageUrl: '/src/assets/images/prod_air_fryer_1797220770470.jpg',
  },
];

/**
 * Configurable full-width slim landscape banner below the hero block.
 * Swap `imageUrl` with any custom horizontal campaign artwork.
 */
export const STRIP_BANNER = {
  alt: '12.12 Grand Year End Sale - Campaign is Live Now - Shop Now',
  imageUrl:
    '/assets/aistudio/de9b0b4b-207a-4826-b390-50da150a85dd_BD-1188-140.gif_2200x2200q80.gif__9e82a567.webp',
};

function AppDownloadQrCode() {
  // Structured deterministic 11x11 QR matrix for clean crisp UI rendering
  const matrix = [
    [1, 1, 1, 0, 1, 0, 1, 0, 1, 1, 1],
    [1, 0, 1, 0, 0, 1, 0, 0, 1, 0, 1],
    [1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1],
    [0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0],
    [1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1],
    [0, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0],
    [1, 1, 0, 0, 1, 1, 0, 1, 0, 0, 1],
    [0, 0, 0, 0, 1, 0, 1, 0, 1, 0, 1],
    [1, 1, 1, 0, 0, 1, 1, 0, 1, 1, 0],
    [1, 0, 1, 0, 1, 0, 0, 1, 0, 0, 1],
    [1, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1],
  ];

  return (
    <div
      aria-label="Daraz App QR Code"
      className="bg-white border border-gray-200 rounded p-1.5 w-[74px] h-[74px] shrink-0 grid grid-cols-11 gap-[1px]"
    >
      {matrix.flatMap((row, r) =>
        row.map((cell, c) => (
          <span
            key={`${r}-${c}`}
            className={cell ? 'bg-[#1A202C] rounded-[0.5px]' : 'bg-white'}
          />
        ))
      )}
    </div>
  );
}

export function HeroSection({
  onSelectCategory,
  onJumpFlashSale,
  onOpenAppModal,
}: {
  onSelectCategory: (cat: string) => void;
  onJumpFlashSale: () => void;
  onOpenAppModal: () => void;
}) {
  const [slideIdx, setSlideIdx] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 6000);
    return () => clearInterval(timer);
  }, []);

  const current = HERO_SLIDES[slideIdx];

  return (
    <section className="max-w-7xl mx-auto px-3 sm:px-6 pt-3">
      {/* Main Hero Row: ~78% Banner Slider + ~22% Vertical Download App Card */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_248px] gap-3 items-stretch">
        {/* Left Promotional Banner Slider */}
        <div className="relative rounded-md overflow-hidden border border-gray-200/70 min-h-[240px] sm:h-[344px]">
          <div
            className={`w-full h-full min-h-[240px] sm:min-h-0 ${current.bg} text-white flex items-center relative`}
          >
            <img
              src={current.imageUrl}
              alt={current.title}
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover opacity-65"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/45 to-transparent" />
            <div className="relative z-10 px-6 pt-6 pb-11 sm:py-0 sm:px-14 max-w-xl">
              <p className="text-[11px] sm:text-xs font-bold text-[#FF8C42] tracking-wider mb-1.5 sm:mb-2">
                {current.kicker}
              </p>
              <h1 className="text-xl sm:text-3xl font-display font-extrabold leading-tight text-balance mb-2.5">
                {current.title}
              </h1>
              <p className="text-xs sm:text-sm text-gray-100 mb-4 sm:mb-5 max-w-md">
                {current.subtitle}
              </p>
              <button
                type="button"
                onClick={() => onSelectCategory(current.category)}
                className="bg-[#F85606] hover:bg-[#E04A00] text-white font-semibold text-xs sm:text-sm px-5 py-2.5 rounded-sm shadow-sm transition-colors whitespace-nowrap"
              >
                {current.cta}
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setSlideIdx((slideIdx - 1 + HERO_SLIDES.length) % HERO_SLIDES.length)}
            aria-label="Previous Slide"
            className="hidden sm:flex items-center justify-center absolute left-3 top-1/2 -translate-y-1/2 bg-black/45 hover:bg-black/70 text-white p-2 rounded-sm transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setSlideIdx((slideIdx + 1) % HERO_SLIDES.length)}
            aria-label="Next Slide"
            className="hidden sm:flex items-center justify-center absolute right-3 top-1/2 -translate-y-1/2 bg-black/45 hover:bg-black/70 text-white p-2 rounded-sm transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-2">
            {HERO_SLIDES.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setSlideIdx(idx)}
                aria-label={`Go to slide ${idx + 1}`}
                className={`h-2 rounded-sm transition-all ${
                  idx === slideIdx ? 'w-6 bg-[#F85606]' : 'w-2 bg-white/70'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Right Vertical "Download App" Promo Card */}
        <aside
          aria-label="Download Daraz App"
          className="bg-white rounded-md border border-gray-200/80 overflow-hidden flex flex-col justify-between shadow-sm"
        >
          {/* Orange/Coral Gradient Header */}
          <div className="bg-gradient-to-br from-[#FF7E29] via-[#F85606] to-[#D93800] text-white p-3.5">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-7 h-7 rounded bg-white/20 flex items-center justify-center shrink-0">
                <Smartphone className="w-4 h-4 text-white" />
              </div>
              <div>
                <p className="text-[11px] font-bold tracking-wide uppercase opacity-95">
                  Try Daraz App
                </p>
                <p className="text-xs font-extrabold flex items-center gap-1">
                  <Star className="w-3 h-3 fill-amber-300 text-amber-300" />
                  <span>4.8 Rated</span>
                </p>
              </div>
            </div>

            <div className="bg-white/15 rounded p-2 space-y-1.5 text-[11px] font-semibold">
              <div className="flex items-center gap-2">
                <Truck className="w-3.5 h-3.5 text-amber-200 shrink-0" />
                <span>Free Delivery on 1st Order</span>
              </div>
              <div className="flex items-center gap-2">
                <Ticket className="w-3.5 h-3.5 text-amber-200 shrink-0" />
                <span>Exclusive App Vouchers</span>
              </div>
            </div>
          </div>

          {/* QR Code + Store Buttons */}
          <div className="p-3.5 flex flex-col gap-3 flex-1 justify-between bg-gradient-to-b from-orange-50/40 to-white">
            <div className="flex items-center gap-2.5">
              <AppDownloadQrCode />
              <div className="flex flex-col gap-1.5 flex-1 min-w-0">
                <button
                  type="button"
                  onClick={onOpenAppModal}
                  className="w-full bg-[#1A202C] hover:bg-slate-800 text-white text-[11px] font-semibold px-2.5 py-1.5 rounded text-left flex items-center gap-1.5 transition-colors"
                >
                  <Download className="w-3 h-3 shrink-0 text-[#FF8C42]" />
                  <span className="truncate">App Store</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenAppModal}
                  className="w-full bg-[#1A202C] hover:bg-slate-800 text-white text-[11px] font-semibold px-2.5 py-1.5 rounded text-left flex items-center gap-1.5 transition-colors"
                >
                  <Download className="w-3 h-3 shrink-0 text-[#FF8C42]" />
                  <span className="truncate">Google Play</span>
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={onOpenAppModal}
              className="w-full bg-[#FFE1D2] hover:bg-[#ffd2bc] text-[#F85606] text-xs font-bold py-2 px-3 rounded-sm transition-colors text-center"
            >
              Download the App Now
            </button>
          </div>
        </aside>
      </div>

      {/* Full-Width Slim Landscape Banner Directly Below Hero */}
      <button
        type="button"
        onClick={onJumpFlashSale}
        aria-label={STRIP_BANNER.alt}
        className="mt-3 block w-full overflow-hidden rounded-md focus-visible:outline-2 focus-visible:outline-[#F85606] hover:opacity-95 transition-opacity cursor-pointer"
      >
        <img
          src={STRIP_BANNER.imageUrl}
          alt={STRIP_BANNER.alt}
          className="w-full h-auto block object-contain"
        />
      </button>
    </section>
  );
}
