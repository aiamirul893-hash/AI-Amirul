import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {
  applyVoucherDiscount,
  calculateCheckoutTotals,
  calculateDiscountPercent,
  filterAndSortProducts,
  generateOrderNumber,
  validateInquiryInput,
  validateOrderInput,
} from './src/lib/marketplaceLogic.ts';
import type { Inquiry, Order, OrderStatus, Product } from './src/lib/types.ts';
import { readDatabase, writeDatabase } from './src/server/store.ts';
import { askShoppingAdvisor, generateSellerListing } from './src/server/gemini.ts';

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Products REST API
  app.get('/api/products', (req, res) => {
    const db = readDatabase();
    const products = filterAndSortProducts(db.products, {
      query: typeof req.query.q === 'string' ? req.query.q : '',
      category: typeof req.query.category === 'string' ? req.query.category : 'All',
      flashOnly: req.query.flash === 'true',
      minPrice: Number(req.query.minPrice || 0),
      maxPrice: Number(req.query.maxPrice || 0),
      sort: typeof req.query.sort === 'string' ? req.query.sort : 'popular',
    });
    res.json({ products });
  });

  app.post('/api/products', (req, res) => {
    const body = req.body ?? {};
    const title = String(body.title ?? '').trim();
    const brand = String(body.brand ?? 'Generic').trim();
    const category = String(body.category ?? 'Electronics').trim();
    const subCategory = String(body.subCategory ?? 'General').trim();
    const price = Number(body.price);
    const originalPrice = Number(body.originalPrice || price);
    const stock = Math.max(0, Number(body.stock ?? 20));
    const description = String(body.description ?? '').trim();

    if (title.length < 2 || !Number.isFinite(price) || price <= 0) {
      res.status(400).json({ error: 'Valid product title and positive BDT price are required.' });
      return;
    }

    const db = readDatabase();
    const slug = `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')}-${Date.now().toString().slice(-4)}`;
    const newProduct: Product = {
      id: `prod_${crypto.randomBytes(4).toString('hex')}`,
      title,
      slug,
      category,
      subCategory,
      brand: brand || 'AmarBazar',
      price: Math.round(price),
      originalPrice: Math.max(Math.round(price), Math.round(originalPrice)),
      discountPercent: calculateDiscountPercent(price, originalPrice),
      rating: 4.7,
      reviewCount: 1,
      stock,
      soldCount: 0,
      isFlashSale: Boolean(body.isFlashSale),
      flashEndAt: body.isFlashSale ? new Date(Date.now() + 8 * 3600 * 1000).toISOString() : null,
      images: Array.isArray(body.images) ? body.images.slice(0, 6) : [],
      visualKey: String(body.visualKey || category.toLowerCase()),
      variants:
        Array.isArray(body.variants) && body.variants.length > 0
          ? body.variants.map((v: unknown) => String(v))
          : ['Standard'],
      description: description || 'Quality verified marketplace product.',
      createdAt: new Date().toISOString(),
    };

    db.products.unshift(newProduct);
    writeDatabase(db);
    res.status(201).json({ product: newProduct });
  });

  app.patch('/api/products/:id', (req, res) => {
    const db = readDatabase();
    const idx = db.products.findIndex((p) => p.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    const existing = db.products[idx];
    const body = req.body ?? {};
    const nextPrice = body.price !== undefined ? Math.max(1, Number(body.price)) : existing.price;
    const nextOriginal =
      body.originalPrice !== undefined ? Math.max(nextPrice, Number(body.originalPrice)) : existing.originalPrice;

    const updated: Product = {
      ...existing,
      ...(body.title !== undefined ? { title: String(body.title).trim() } : {}),
      ...(body.category !== undefined ? { category: String(body.category) } : {}),
      ...(body.brand !== undefined ? { brand: String(body.brand) } : {}),
      ...(body.stock !== undefined ? { stock: Math.max(0, Number(body.stock)) } : {}),
      ...(body.description !== undefined ? { description: String(body.description) } : {}),
      ...(body.isFlashSale !== undefined
        ? {
            isFlashSale: Boolean(body.isFlashSale),
            flashEndAt: body.isFlashSale ? new Date(Date.now() + 8 * 3600 * 1000).toISOString() : null,
          }
        : {}),
      price: nextPrice,
      originalPrice: nextOriginal,
      discountPercent: calculateDiscountPercent(nextPrice, nextOriginal),
    };

    db.products[idx] = updated;
    writeDatabase(db);
    res.json({ product: updated });
  });

  app.delete('/api/products/:id', (req, res) => {
    const db = readDatabase();
    const next = db.products.filter((p) => p.id !== req.params.id);
    if (next.length === db.products.length) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    db.products = next;
    writeDatabase(db);
    res.json({ success: true });
  });

  // Vouchers REST API
  app.get('/api/vouchers', (_req, res) => {
    const db = readDatabase();
    res.json({ vouchers: db.vouchers.filter((v) => v.isActive) });
  });

  app.post('/api/vouchers/validate', (req, res) => {
    const db = readDatabase();
    const { code = '', subtotal = 0, shippingFee = 0 } = req.body ?? {};
    const result = applyVoucherDiscount(String(code), Number(subtotal), Number(shippingFee), db.vouchers);
    if (!result.valid) {
      res.status(400).json({ error: result.error });
      return;
    }
    res.json({ voucher: { code: result.code, discount: result.discount } });
  });

  // Orders REST API
  app.get('/api/orders', (_req, res) => {
    const db = readDatabase();
    res.json({ orders: db.orders });
  });

  app.get('/api/orders/track', (req, res) => {
    const orderNumber = String(req.query.orderNumber ?? '').trim().toUpperCase();
    if (!orderNumber) {
      res.status(400).json({ error: 'Order ID is required.' });
      return;
    }
    const db = readDatabase();
    const order = db.orders.find((o) => o.orderNumber.toUpperCase() === orderNumber);
    if (!order) {
      res.status(404).json({ error: 'Order not found. Try sample Order ID: BD-2026-88412.' });
      return;
    }
    res.json({ order });
  });

  app.post('/api/orders', (req, res) => {
    const body = req.body ?? {};
    const validationErr = validateOrderInput(body);
    if (validationErr) {
      res.status(400).json({ error: validationErr });
      return;
    }
    const rawItems = Array.isArray(body.items) ? body.items : [];
    if (rawItems.length === 0) {
      res.status(400).json({ error: 'Your cart is empty.' });
      return;
    }

    const db = readDatabase();
    const resolvedItems = [];
    for (const item of rawItems) {
      const prod = db.products.find((p) => p.id === item.productId);
      if (!prod) {
        res.status(400).json({ error: 'One or more cart items are no longer available.' });
        return;
      }
      const qty = Math.max(1, Math.min(prod.stock || 99, Number(item.quantity || 1)));
      resolvedItems.push({
        productId: prod.id,
        title: prod.title,
        variant: String(item.variant || prod.variants[0] || 'Standard'),
        price: prod.price,
        quantity: qty,
      });
    }

    const prelimTotals = calculateCheckoutTotals(resolvedItems, String(body.division), 0);
    let discount = 0;
    let appliedCode: string | null = null;
    if (body.voucherCode) {
      const voucherRes = applyVoucherDiscount(
        String(body.voucherCode),
        prelimTotals.subtotal,
        prelimTotals.shippingFee,
        db.vouchers
      );
      if (voucherRes.valid) {
        discount = voucherRes.discount;
        appliedCode = voucherRes.code ?? null;
      }
    }

    const finalTotals = calculateCheckoutTotals(resolvedItems, String(body.division), discount);
    const order: Order = {
      id: `ord_${crypto.randomBytes(4).toString('hex')}`,
      orderNumber: generateOrderNumber(),
      userId: body.userId ? String(body.userId) : null,
      customerName: String(body.customerName).trim(),
      phone: String(body.phone).trim(),
      division: String(body.division).trim(),
      city: String(body.city).trim(),
      address: String(body.address).trim(),
      paymentMethod: body.paymentMethod,
      shippingFee: finalTotals.shippingFee,
      discount: finalTotals.discount,
      voucherCode: appliedCode,
      subtotal: finalTotals.subtotal,
      total: finalTotals.total,
      status: 'Pending',
      items: resolvedItems,
      createdAt: new Date().toISOString(),
    };

    for (const item of resolvedItems) {
      const prod = db.products.find((p) => p.id === item.productId);
      if (prod) {
        prod.stock = Math.max(0, prod.stock - item.quantity);
        prod.soldCount += item.quantity;
      }
    }

    db.orders.unshift(order);
    writeDatabase(db);
    res.status(201).json({ order });
  });

  app.patch('/api/orders/:id', (req, res) => {
    const status = String(req.body?.status ?? '') as OrderStatus;
    if (!['Pending', 'Packed', 'Shipped', 'Delivered'].includes(status)) {
      res.status(400).json({ error: 'Invalid order status.' });
      return;
    }
    const db = readDatabase();
    const order = db.orders.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    order.status = status;
    writeDatabase(db);
    res.json({ order });
  });

  // Seller & Support Inquiries REST API
  app.get('/api/inquiries', (_req, res) => {
    const db = readDatabase();
    res.json({ inquiries: db.inquiries });
  });

  app.post('/api/inquiries', (req, res) => {
    const body = req.body ?? {};
    const err = validateInquiryInput(body);
    if (err) {
      res.status(400).json({ error: err });
      return;
    }
    const db = readDatabase();
    const inquiry: Inquiry = {
      id: `inq_${crypto.randomBytes(4).toString('hex')}`,
      type: body.type === 'SELLER' ? 'SELLER' : 'SUPPORT',
      userId: body.userId ? String(body.userId) : null,
      name: String(body.name).trim(),
      email: String(body.email).trim(),
      phone: String(body.phone || '').trim(),
      subject: String(body.subject).trim(),
      message: String(body.message).trim(),
      status: 'Open',
      createdAt: new Date().toISOString(),
    };
    db.inquiries.unshift(inquiry);
    writeDatabase(db);
    res.status(201).json({ inquiry });
  });

  app.patch('/api/inquiries/:id', (req, res) => {
    const status = String(req.body?.status ?? '');
    if (!['Open', 'Reviewed', 'Resolved'].includes(status)) {
      res.status(400).json({ error: 'Invalid inquiry status.' });
      return;
    }
    const db = readDatabase();
    const inquiry = db.inquiries.find((i) => i.id === req.params.id);
    if (!inquiry) {
      res.status(404).json({ error: 'Inquiry not found.' });
      return;
    }
    inquiry.status = status as Inquiry['status'];
    writeDatabase(db);
    res.json({ inquiry });
  });

  // Gemini AI Routes (Server-Side Only)
  app.post('/api/ai/shopping-advisor', async (req, res) => {
    try {
      const question = String(req.body?.question ?? '').trim();
      if (!question || question.length < 3) {
        res.status(400).json({ error: 'Please enter a shopping question (at least 3 characters).' });
        return;
      }
      const db = readDatabase();
      const result = await askShoppingAdvisor(question, db.products);
      res.json(result);
    } catch (error) {
      console.error('Shopping advisor error:', error);
      const message = error instanceof Error ? error.message : 'Unable to reach AI advisor.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/ai/seller-assistant', async (req, res) => {
    try {
      const prompt = String(req.body?.prompt ?? '').trim();
      if (!prompt || prompt.length < 3) {
        res.status(400).json({ error: 'Describe the product you want to draft.' });
        return;
      }
      const draft = await generateSellerListing(prompt);
      res.json({ draft });
    } catch (error) {
      console.error('Seller assistant error:', error);
      const message = error instanceof Error ? error.message : 'Unable to generate listing draft.';
      res.status(500).json({ error: message });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AmarBazar BD server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
