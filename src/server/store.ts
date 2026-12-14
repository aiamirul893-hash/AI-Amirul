import fs from 'node:fs';
import path from 'node:path';
import { SEED_INQUIRIES, SEED_ORDERS, SEED_PRODUCTS, SEED_VOUCHERS } from '../lib/seedCatalog.ts';
import type { Inquiry, Order, Product, Voucher } from '../lib/types.ts';

export interface MarketplaceDatabase {
  products: Product[];
  vouchers: Voucher[];
  orders: Order[];
  inquiries: Inquiry[];
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const DATA_FILE = path.join(DATA_DIR, 'marketplace.json');

const CATEGORY_FALLBACK_IMAGES: Record<string, string[]> = {
  Mobiles: [
    'https://images.unsplash.com/photo-1592890288564-76628a30a657?auto=format&fit=crop&w=800&q=80',
    '/src/assets/images/prod_smartphone_flagship_1797220770975.jpg',
  ],
  Electronics: [
    'https://images.unsplash.com/photo-1564286027156-9ad736dfbbbb?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1581250602537-fc0d1c3a9100?auto=format&fit=crop&w=800&q=80',
  ],
  Fashion: [
    'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=800&q=80',
    '/src/assets/images/hero_winter_fashion_1797220770737.jpg',
  ],
  Appliances: [
    '/src/assets/images/prod_air_fryer_1797220770470.jpg',
    'https://images.unsplash.com/photo-1685131702426-a691d87d10cc?auto=format&fit=crop&w=800&q=80',
  ],
  Beauty: [
    '/src/assets/images/prod_skincare_serum_1797220770692.jpg',
    'https://images.unsplash.com/photo-1764694187667-f28a05a52c0e?auto=format&fit=crop&w=800&q=80',
  ],
  'Home & Living': [
    'https://images.unsplash.com/photo-1748721566880-9e8636f3e5c6?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=800&q=80',
  ],
  Groceries: [
    'https://images.unsplash.com/photo-1568657704598-602700bd9694?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1487099174927-da3cd6408862?auto=format&fit=crop&w=800&q=80',
  ],
  Sports: [
    'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&w=800&q=80',
    'https://images.unsplash.com/photo-1674834727149-00812f907676?auto=format&fit=crop&w=800&q=80',
  ],
};

function hydrateProducts(existing: Product[]): Product[] {
  const seedMap = new Map(SEED_PRODUCTS.map((p) => [p.id, p]));
  const existingIds = new Set(existing.map((p) => p.id));

  const hydrated = existing.map((prod) => {
    const seed = seedMap.get(prod.id);
    if (seed) {
      return {
        ...prod,
        images: seed.images,
        answeredQuestions: prod.answeredQuestions ?? seed.answeredQuestions,
        sellerName: prod.sellerName ?? seed.sellerName,
        sellerRating: prod.sellerRating ?? seed.sellerRating,
        warranty: prod.warranty ?? seed.warranty,
      };
    }
    if (!Array.isArray(prod.images) || prod.images.length === 0) {
      const fallback = CATEGORY_FALLBACK_IMAGES[prod.category] || CATEGORY_FALLBACK_IMAGES.Electronics;
      return {
        ...prod,
        images: fallback,
        answeredQuestions: prod.answeredQuestions ?? 18,
        sellerName: prod.sellerName ?? `${prod.brand || 'Daraz'} Official Store`,
        sellerRating: prod.sellerRating ?? 94,
        warranty: prod.warranty ?? '1 Year Brand Warranty',
      };
    }
    return prod;
  });

  // Include any newly added seed products (e.g. Bata, Havit) cleanly without duplicating
  for (const seed of SEED_PRODUCTS) {
    if (!existingIds.has(seed.id)) {
      hydrated.push(seed);
    }
  }

  return hydrated;
}

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function readDatabase(): MarketplaceDatabase {
  ensureDataDir();
  if (!fs.existsSync(DATA_FILE)) {
    const initial: MarketplaceDatabase = {
      products: SEED_PRODUCTS,
      vouchers: SEED_VOUCHERS,
      orders: SEED_ORDERS,
      inquiries: SEED_INQUIRIES,
    };
    fs.writeFileSync(DATA_FILE, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<MarketplaceDatabase>;
    const products = Array.isArray(parsed.products) ? hydrateProducts(parsed.products) : SEED_PRODUCTS;
    return {
      products,
      vouchers: Array.isArray(parsed.vouchers) ? parsed.vouchers : SEED_VOUCHERS,
      orders: Array.isArray(parsed.orders) ? parsed.orders : SEED_ORDERS,
      inquiries: Array.isArray(parsed.inquiries) ? parsed.inquiries : SEED_INQUIRIES,
    };
  } catch {
    return {
      products: SEED_PRODUCTS,
      vouchers: SEED_VOUCHERS,
      orders: SEED_ORDERS,
      inquiries: SEED_INQUIRIES,
    };
  }
}

export function writeDatabase(db: MarketplaceDatabase): void {
  ensureDataDir();
  fs.writeFileSync(DATA_FILE, JSON.stringify(db, null, 2), 'utf8');
}
