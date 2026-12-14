import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyVoucherDiscount,
  calculateCheckoutTotals,
  calculateDiscountPercent,
  calculateShippingFee,
  filterAndSortProducts,
  formatBDT,
  validateInquiryInput,
  validateOrderInput,
} from './marketplaceLogic';
import type { Product, Voucher } from './types';

const SAMPLE_VOUCHERS: Voucher[] = [
  { id: 'v1', code: 'SAVE10', discountType: 'PERCENT', discountValue: 10, minSpend: 500, isActive: true },
  { id: 'v2', code: 'FREESHIP', discountType: 'FREESHIP', discountValue: 120, minSpend: 300, isActive: true },
  { id: 'v3', code: 'DARAZ100', discountType: 'FIXED', discountValue: 100, minSpend: 1000, isActive: true },
];

const SAMPLE_PRODUCTS: Product[] = [
  {
    id: 'p1',
    title: 'Samsung Galaxy A55 5G',
    slug: 'samsung-a55',
    category: 'Mobiles',
    subCategory: 'Smartphones',
    brand: 'Samsung',
    price: 42999,
    originalPrice: 49999,
    discountPercent: 14,
    rating: 4.8,
    reviewCount: 312,
    stock: 18,
    soldCount: 142,
    isFlashSale: true,
    flashEndAt: null,
    images: [],
    variants: ['Awesome Navy'],
    description: 'Super AMOLED 120Hz',
    createdAt: '2026-12-01T00:00:00Z',
  },
  {
    id: 'p2',
    title: 'Cotton Embroidered Panjabi',
    slug: 'cotton-panjabi',
    category: 'Fashion',
    subCategory: 'Mens',
    brand: 'Deshi Craft',
    price: 1850,
    originalPrice: 2650,
    discountPercent: 30,
    rating: 4.6,
    reviewCount: 215,
    stock: 40,
    soldCount: 300,
    isFlashSale: false,
    flashEndAt: null,
    images: [],
    variants: ['L - Olive'],
    description: 'Combed cotton panjabi',
    createdAt: '2026-12-02T00:00:00Z',
  },
];

test('BDT formatting and discount percentage calculation', () => {
  assert.equal(formatBDT(42999), '৳42,999');
  assert.equal(calculateDiscountPercent(1650, 2490), 34);
  assert.equal(calculateDiscountPercent(3000, 2500), 0);
});

test('Shipping fee calculates Inside Dhaka (60) and Outside Dhaka (120)', () => {
  assert.equal(calculateShippingFee('Dhaka', 2), 60);
  assert.equal(calculateShippingFee('Sylhet', 1), 120);
  assert.equal(calculateShippingFee('Dhaka', 0), 0);
});

test('Voucher validation enforces minSpend and computes PERCENT, FREESHIP, and FIXED discounts', () => {
  const percentRes = applyVoucherDiscount('save10', 2000, 60, SAMPLE_VOUCHERS);
  assert.equal(percentRes.valid, true);
  assert.equal(percentRes.discount, 200);

  const freeshipRes = applyVoucherDiscount('FREESHIP', 1000, 120, SAMPLE_VOUCHERS);
  assert.equal(freeshipRes.valid, true);
  assert.equal(freeshipRes.discount, 120);

  const belowMin = applyVoucherDiscount('DARAZ100', 800, 60, SAMPLE_VOUCHERS);
  assert.equal(belowMin.valid, false);
});

test('Checkout totals combine subtotal, shipping, and voucher discount cleanly', () => {
  const totals = calculateCheckoutTotals(
    [
      { price: 1000, quantity: 2 },
      { price: 500, quantity: 1 },
    ],
    'Chattogram',
    250
  );
  assert.deepEqual(totals, {
    subtotal: 2500,
    shippingFee: 120,
    discount: 250,
    total: 2370,
  });
});

test('Product filtering and sorting works across query, category, flashOnly, and price_asc', () => {
  const mobiles = filterAndSortProducts(SAMPLE_PRODUCTS, { category: 'Mobiles' });
  assert.equal(mobiles.length, 1);
  assert.equal(mobiles[0].id, 'p1');

  const flash = filterAndSortProducts(SAMPLE_PRODUCTS, { flashOnly: true });
  assert.equal(flash.length, 1);

  const byBrand = filterAndSortProducts(SAMPLE_PRODUCTS, { brand: 'Samsung' });
  assert.equal(byBrand.length, 1);
  assert.equal(byBrand[0].id, 'p1');

  const bySub = filterAndSortProducts(SAMPLE_PRODUCTS, { subCategory: 'Smartphones' });
  assert.equal(bySub.length, 1);

  const asc = filterAndSortProducts(SAMPLE_PRODUCTS, { sort: 'price_asc' });
  assert.equal(asc[0].id, 'p2');
});

test('Order and inquiry validators reject malformed inputs and accept valid Bangladesh data', () => {
  assert.ok(validateOrderInput({ customerName: 'A', phone: '123', division: 'Dhaka', city: 'D', address: '1', paymentMethod: 'bKash' }));
  assert.equal(
    validateOrderInput({
      customerName: 'Nusrat Jahan',
      phone: '01812345678',
      division: 'Dhaka',
      city: 'Dhanmondi',
      address: 'Flat 4B, Satmasjid Road, Dhaka',
      paymentMethod: 'bKash',
    }),
    null
  );
  assert.ok(validateInquiryInput({ name: 'Karim', email: 'bad-email', subject: 'Hi', message: 'Hello world' }));
  assert.equal(
    validateInquiryInput({ name: 'Karim', email: 'karim@bd.com', subject: 'Seller', message: 'Want to join AmarBazar' }),
    null
  );
});
