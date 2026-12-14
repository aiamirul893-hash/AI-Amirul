import type { PaymentMethod, Product, Voucher } from './types';

export const CATEGORIES = [
  { name: 'Mobiles', label: 'Mobiles', sub: ['Smartphones', 'Feature Phones', 'Tablets'] },
  { name: 'Electronics', label: 'Electronics', sub: ['Audio', 'Wearables', 'Accessories'] },
  { name: 'Fashion', label: 'Fashion', sub: ["Men's Traditional", "Women's Clothing", 'Footwear', 'Bags'] },
  { name: 'Appliances', label: 'Appliances', sub: ['Air Conditioners', 'Kitchen Appliances', 'Cooling'] },
  { name: 'Beauty', label: 'Beauty', sub: ['Skincare', 'Makeup', 'Fragrances'] },
  { name: 'Home & Living', label: 'Home & Living', sub: ['Furniture', 'Bedding', 'Decor'] },
  { name: 'Groceries', label: 'Groceries', sub: ['Organic Food', 'Beverages', 'Daily Essentials'] },
  { name: 'Sports', label: 'Sports', sub: ['Fitness', 'Gym Equipment', 'Outdoor'] },
] as const;

export const BD_DIVISIONS = [
  'Dhaka',
  'Chattogram',
  'Sylhet',
  'Rajshahi',
  'Khulna',
  'Barishal',
  'Rangpur',
  'Mymensingh',
] as const;

export const PAYMENT_METHODS: PaymentMethod[] = [
  'Cash on Delivery',
  'bKash',
  'Nagad',
  'Card',
];

export function formatBDT(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.max(0, Math.round(amount)) : 0;
  return `৳${safe.toLocaleString('en-IN')}`;
}

export function calculateDiscountPercent(price: number, originalPrice: number): number {
  if (originalPrice <= 0 || price >= originalPrice) return 0;
  return Math.min(99, Math.round(((originalPrice - price) / originalPrice) * 100));
}

export function calculateShippingFee(division: string, itemCount: number): number {
  if (itemCount <= 0) return 0;
  return division.trim().toLowerCase() === 'dhaka' ? 60 : 120;
}

export function applyVoucherDiscount(
  rawCode: string,
  subtotal: number,
  shippingFee: number,
  vouchers: Voucher[]
): { valid: boolean; discount: number; code?: string; error?: string } {
  const normalized = rawCode.trim().toUpperCase();
  if (!normalized) {
    return { valid: false, discount: 0, error: 'Please enter a voucher code.' };
  }
  const voucher = vouchers.find((v) => v.code.toUpperCase() === normalized && v.isActive);
  if (!voucher) {
    return { valid: false, discount: 0, error: 'Invalid or expired voucher code.' };
  }
  if (subtotal < voucher.minSpend) {
    return {
      valid: false,
      discount: 0,
      error: `Minimum spend of ${formatBDT(voucher.minSpend)} required for ${voucher.code}.`,
    };
  }

  let discount = 0;
  if (voucher.discountType === 'PERCENT') {
    discount = Math.round((subtotal * voucher.discountValue) / 100);
  } else if (voucher.discountType === 'FIXED') {
    discount = Math.min(subtotal, voucher.discountValue);
  } else if (voucher.discountType === 'FREESHIP') {
    discount = shippingFee;
  }

  return { valid: true, discount, code: voucher.code };
}

export function calculateCheckoutTotals(
  items: Array<{ price: number; quantity: number }>,
  division: string,
  voucherDiscount: number
): { subtotal: number; shippingFee: number; discount: number; total: number } {
  const subtotal = items.reduce(
    (sum, item) => sum + Math.max(0, item.price) * Math.max(0, item.quantity),
    0
  );
  const itemCount = items.reduce((sum, item) => sum + Math.max(0, item.quantity), 0);
  const shippingFee = calculateShippingFee(division, itemCount);
  const discount = Math.max(0, Math.min(subtotal + shippingFee, voucherDiscount));
  const total = Math.max(0, subtotal + shippingFee - discount);
  return { subtotal, shippingFee, discount, total };
}

export function filterAndSortProducts(
  products: Product[],
  options: {
    query?: string;
    category?: string;
    subCategory?: string;
    brand?: string;
    flashOnly?: boolean;
    minPrice?: number;
    maxPrice?: number;
    sort?: string;
  }
): Product[] {
  const q = (options.query ?? '').trim().toLowerCase();
  const cat = (options.category ?? 'All').trim();
  const subCat = (options.subCategory ?? '').trim().toLowerCase();
  const brand = (options.brand ?? '').trim().toLowerCase();
  const minP = options.minPrice ?? 0;
  const maxP = options.maxPrice ?? 0;

  const filtered = products.filter((p) => {
    if (cat && cat !== 'All' && p.category !== cat) return false;
    if (subCat && p.subCategory.toLowerCase() !== subCat) return false;
    if (brand && !p.brand.toLowerCase().includes(brand)) return false;
    if (options.flashOnly && !p.isFlashSale) return false;
    if (minP > 0 && p.price < minP) return false;
    if (maxP > 0 && p.price > maxP) return false;
    if (q) {
      const hay = `${p.title} ${p.brand} ${p.category} ${p.subCategory} ${p.description}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const sorted = [...filtered];
  if (options.sort === 'price_asc') {
    sorted.sort((a, b) => a.price - b.price);
  } else if (options.sort === 'price_desc') {
    sorted.sort((a, b) => b.price - a.price);
  } else if (options.sort === 'newest') {
    sorted.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } else {
    sorted.sort((a, b) => b.soldCount - a.soldCount);
  }
  return sorted;
}

export function generateOrderNumber(year = new Date().getFullYear()): string {
  const rand = Math.floor(10000 + Math.random() * 90000);
  return `BD-${year}-${rand}`;
}

export function validateOrderInput(input: {
  customerName?: string;
  phone?: string;
  division?: string;
  city?: string;
  address?: string;
  paymentMethod?: string;
}): string | null {
  if (!input.customerName || input.customerName.trim().length < 2) {
    return 'Full name is required (minimum 2 characters).';
  }
  if (!input.phone || !/^(\+?880|0)?1[3-9]\d{8}$/.test(input.phone.replace(/[\s-]/g, ''))) {
    return 'Enter a valid Bangladesh phone number (e.g. 017XXXXXXXX).';
  }
  if (!input.division || !BD_DIVISIONS.includes(input.division as (typeof BD_DIVISIONS)[number])) {
    return 'Select a valid Bangladesh division.';
  }
  if (!input.city || input.city.trim().length < 2) {
    return 'City or area is required.';
  }
  if (!input.address || input.address.trim().length < 5) {
    return 'Full delivery address is required.';
  }
  if (!input.paymentMethod || !PAYMENT_METHODS.includes(input.paymentMethod as PaymentMethod)) {
    return 'Select a valid payment method.';
  }
  return null;
}

export function validateInquiryInput(input: {
  name?: string;
  email?: string;
  subject?: string;
  message?: string;
}): string | null {
  if (!input.name || input.name.trim().length < 2) return 'Name is required.';
  if (!input.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim())) {
    return 'Valid email address is required.';
  }
  if (!input.subject || input.subject.trim().length < 2) return 'Subject is required.';
  if (!input.message || input.message.trim().length < 5) return 'Message must be at least 5 characters.';
  return null;
}
