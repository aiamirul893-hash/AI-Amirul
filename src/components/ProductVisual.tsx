import React, { useEffect, useState } from 'react';
import {
  Smartphone,
  Headphones,
  Shirt,
  Wind,
  Sparkles,
  Armchair,
  ShoppingBasket,
  Dumbbell,
  Package,
} from 'lucide-react';

export function CategoryIcon({ category, className = 'w-5 h-5' }: { category: string; className?: string }) {
  switch (category) {
    case 'Mobiles':
      return <Smartphone className={className} />;
    case 'Electronics':
      return <Headphones className={className} />;
    case 'Fashion':
      return <Shirt className={className} />;
    case 'Appliances':
      return <Wind className={className} />;
    case 'Beauty':
      return <Sparkles className={className} />;
    case 'Home & Living':
      return <Armchair className={className} />;
    case 'Groceries':
      return <ShoppingBasket className={className} />;
    case 'Sports':
      return <Dumbbell className={className} />;
    default:
      return <Package className={className} />;
  }
}

const PHOTO_FALLBACK_BY_KEY: Record<string, string> = {
  smartphone: '/src/assets/images/prod_smartphone_flagship_1797220770975.jpg',
  smartphone_emerald: 'https://images.unsplash.com/photo-1592890288564-76628a30a657?auto=format&fit=crop&w=800&q=80',
  headphones: '/src/assets/images/prod_anc_headphones_1797220770632.jpg',
  earbuds: 'https://images.unsplash.com/photo-1572569511254-d8f925fe2cbb?auto=format&fit=crop&w=800&q=80',
  smartwatch: 'https://images.unsplash.com/photo-1660844817855-3ecc7ef21f12?auto=format&fit=crop&w=800&q=80',
  powerbank: 'https://images.unsplash.com/photo-1564286027156-9ad736dfbbbb?auto=format&fit=crop&w=800&q=80',
  gaming: 'https://images.unsplash.com/photo-1673669231301-09baa4d7761b?auto=format&fit=crop&w=800&q=80',
  panjabi: 'https://upload.wikimedia.org/wikipedia/commons/c/c5/Blue_khadi_kurta.jpg',
  salwar: 'https://images.unsplash.com/photo-1753981031189-27bb7bd1c079?auto=format&fit=crop&w=800&q=80',
  loafer: 'https://images.unsplash.com/photo-1760616172899-0681b97a2de3?auto=format&fit=crop&w=800&q=80',
  sneakers: 'https://images.unsplash.com/photo-1611541414694-e7d01443e594?auto=format&fit=crop&w=800&q=80',
  backpack: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=800&q=80',
  ac: 'https://images.unsplash.com/photo-1702443418982-9aeb9e04b322?auto=format&fit=crop&w=800&q=80',
  airfryer: '/src/assets/images/prod_air_fryer_1797220770470.jpg',
  blender: 'https://images.unsplash.com/photo-1685131702426-a691d87d10cc?auto=format&fit=crop&w=800&q=80',
  serum: '/src/assets/images/prod_skincare_serum_1797220770692.jpg',
  cleanser: 'https://images.unsplash.com/photo-1656147961287-3f91d30e086e?auto=format&fit=crop&w=800&q=80',
  dropper: 'https://images.unsplash.com/photo-1764694187667-f28a05a52c0e?auto=format&fit=crop&w=800&q=80',
  chair: 'https://images.unsplash.com/photo-1748721566880-9e8636f3e5c6?auto=format&fit=crop&w=800&q=80',
  bedsheet: 'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=800&q=80',
  honey: 'https://images.unsplash.com/photo-1568657704598-602700bd9694?auto=format&fit=crop&w=800&q=80',
  tea: 'https://images.unsplash.com/photo-1487099174927-da3cd6408862?auto=format&fit=crop&w=800&q=80',
  yogamat: 'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&w=800&q=80',
  dumbbell: 'https://images.unsplash.com/photo-1674834727149-00812f907676?auto=format&fit=crop&w=800&q=80',
};

const PHOTO_FALLBACK_BY_CATEGORY: Record<string, string> = {
  Mobiles: '/src/assets/images/prod_smartphone_flagship_1797220770975.jpg',
  Electronics: 'https://images.unsplash.com/photo-1564286027156-9ad736dfbbbb?auto=format&fit=crop&w=800&q=80',
  Fashion: '/src/assets/images/hero_winter_fashion_1797220770737.jpg',
  Appliances: '/src/assets/images/prod_air_fryer_1797220770470.jpg',
  Beauty: '/src/assets/images/prod_skincare_serum_1797220770692.jpg',
  'Home & Living': 'https://images.unsplash.com/photo-1748721566880-9e8636f3e5c6?auto=format&fit=crop&w=800&q=80',
  Groceries: 'https://images.unsplash.com/photo-1568657704598-602700bd9694?auto=format&fit=crop&w=800&q=80',
  Sports: 'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&w=800&q=80',
};

const SAFE_LOCAL_FALLBACK = '/src/assets/images/hero_mega_electronics_1797220770099.jpg';

export function resolveFallbackPhoto(visualKey?: string, category = 'Electronics'): string {
  const k = (visualKey || '').toLowerCase();
  return (
    PHOTO_FALLBACK_BY_KEY[k] ||
    PHOTO_FALLBACK_BY_CATEGORY[category] ||
    SAFE_LOCAL_FALLBACK
  );
}

export function ProductVisual({
  src,
  alt,
  visualKey,
  category,
  className = 'w-full h-full object-cover',
}: {
  src?: string;
  alt: string;
  visualKey?: string;
  category: string;
  className?: string;
}) {
  const categoryFallback = resolveFallbackPhoto(visualKey, category);
  const initialSrc = src || categoryFallback;
  const [activeSrc, setActiveSrc] = useState(initialSrc);

  useEffect(() => {
    setActiveSrc(src || categoryFallback);
  }, [src, categoryFallback]);

  return (
    <img
      src={activeSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      loading="lazy"
      className={className}
      onError={() => {
        if (activeSrc !== categoryFallback) {
          setActiveSrc(categoryFallback);
        } else if (activeSrc !== SAFE_LOCAL_FALLBACK) {
          setActiveSrc(SAFE_LOCAL_FALLBACK);
        }
      }}
    />
  );
}
