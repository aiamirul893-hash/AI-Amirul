import React from 'react';
import { Award, ChevronRight, ShieldCheck } from 'lucide-react';
import { ProductVisual } from './ProductVisual';

export interface OfficialStoreItem {
  brand: string;
  tagline: string;
  category: string;
  image: string;
  accent: string;
  initials: string;
}

export const OFFICIAL_STORES: OfficialStoreItem[] = [
  {
    brand: 'Samsung',
    tagline: 'Galaxy Official Store',
    category: 'Mobiles',
    image: '/src/assets/images/prod_smartphone_flagship_1797220770975.jpg',
    accent: 'bg-[#1428A0]',
    initials: 'SAM',
  },
  {
    brand: 'Xiaomi',
    tagline: 'Mi Authorized BD',
    category: 'Mobiles',
    image: 'https://images.unsplash.com/photo-1592890288564-76628a30a657?auto=format&fit=crop&w=600&q=80',
    accent: 'bg-[#FF6900]',
    initials: 'MI',
  },
  {
    brand: 'Anker',
    tagline: 'Soundcore & Charging',
    category: 'Electronics',
    image: 'https://images.unsplash.com/photo-1572569511254-d8f925fe2cbb?auto=format&fit=crop&w=600&q=80',
    accent: 'bg-[#00A3E0]',
    initials: 'ANK',
  },
  {
    brand: 'Sony',
    tagline: 'Sony Center BD',
    category: 'Electronics',
    image: '/src/assets/images/prod_anc_headphones_1797220770632.jpg',
    accent: 'bg-[#111827]',
    initials: 'SONY',
  },
  {
    brand: 'Apex',
    tagline: 'Footwear Official',
    category: 'Fashion',
    image: 'https://images.unsplash.com/photo-1760616172899-0681b97a2de3?auto=format&fit=crop&w=600&q=80',
    accent: 'bg-[#7C2D12]',
    initials: 'APEX',
  },
  {
    brand: 'Bata',
    tagline: 'Bata Bangladesh',
    category: 'Fashion',
    image: 'https://images.unsplash.com/photo-1611541414694-e7d01443e594?auto=format&fit=crop&w=600&q=80',
    accent: 'bg-[#DC2626]',
    initials: 'BATA',
  },
  {
    brand: 'Walton',
    tagline: 'Walton Plaza Official',
    category: 'Appliances',
    image: 'https://images.unsplash.com/photo-1702443418982-9aeb9e04b322?auto=format&fit=crop&w=600&q=80',
    accent: 'bg-[#0369A1]',
    initials: 'WLT',
  },
  {
    brand: "L'Oreal",
    tagline: "L'Oreal Paris Mall",
    category: 'Beauty',
    image: 'https://images.unsplash.com/photo-1764694187667-f28a05a52c0e?auto=format&fit=crop&w=600&q=80',
    accent: 'bg-[#1E293B]',
    initials: 'LOR',
  },
];

export function DarazMallStrip({
  activeBrand,
  onSelectBrand,
  onShopMore,
}: {
  activeBrand: string;
  onSelectBrand: (brand: string) => void;
  onShopMore: () => void;
}) {
  return (
    <section className="max-w-7xl mx-auto px-3 sm:px-6 mt-6" aria-label="DarazMall Official Stores">
      <div className="bg-white rounded-md border border-gray-200/80 p-4 sm:p-5">
        <div className="flex items-center justify-between gap-3 mb-3.5">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h2 className="text-base sm:text-lg font-display font-extrabold text-gray-900 flex items-center gap-1.5">
              <Award className="w-5 h-5 text-[#F85606]" />
              DarazMall
            </h2>
            <span className="text-xs text-gray-500 font-medium">
              100% Authentic Official Brand Stores
            </span>
          </div>
          <button
            type="button"
            onClick={onShopMore}
            className="text-xs font-bold text-[#F85606] hover:underline flex items-center gap-0.5 whitespace-nowrap"
          >
            Shop More <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
          {OFFICIAL_STORES.map((store) => {
            const isActive = activeBrand.toLowerCase() === store.brand.toLowerCase();
            return (
              <button
                type="button"
                key={store.brand}
                onClick={() => onSelectBrand(isActive ? '' : store.brand)}
                className={`group rounded-md border overflow-hidden bg-white text-center hover:shadow-md transition-all flex flex-col ${
                  isActive
                    ? 'border-[#F85606] ring-1 ring-[#F85606]'
                    : 'border-gray-200/80 hover:border-orange-200'
                }`}
              >
                <div className="relative h-24 w-full bg-gray-100 overflow-hidden">
                  <ProductVisual
                    src={store.image}
                    alt={`${store.brand} Official Store`}
                    category={store.category}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                  />
                  <div className="absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-black/35 to-transparent" />
                </div>

                <div className="relative px-2 pb-2.5 pt-5 flex-1 flex flex-col items-center justify-between w-full">
                  <div
                    className={`-mt-9 mb-1.5 w-10 h-10 rounded-md ${store.accent} text-white font-display font-extrabold text-[10px] tracking-tight flex items-center justify-center shadow-md border-2 border-white`}
                  >
                    {store.initials}
                  </div>
                  <div>
                    <p className="text-xs font-bold text-gray-900 leading-tight group-hover:text-[#F85606]">
                      {store.brand}
                    </p>
                    <p className="text-[10px] text-emerald-700 font-semibold flex items-center justify-center gap-0.5 mt-0.5">
                      <ShieldCheck className="w-3 h-3 shrink-0" />
                      Official Store
                    </p>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
