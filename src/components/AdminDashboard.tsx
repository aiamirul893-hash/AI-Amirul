import React, { useState } from 'react';
import {
  Plus,
  Trash2,
  Zap,
  Package,
  MessageSquare,
  ShoppingBag,
  Sparkles,
  HardDrive,
  Pencil,
  Check,
  X,
} from 'lucide-react';
import { CATEGORIES, formatBDT } from '../lib/marketplaceLogic';
import { getCachedDriveToken } from '../lib/firebase';
import { listDriveFiles, uploadTextFileToDrive, type DriveFileItem } from '../lib/drive';
import type { Inquiry, Order, OrderStatus, Product, UserProfile } from '../lib/types';

export function AdminDashboard({
  products,
  orders,
  inquiries,
  user,
  onGoogleSignIn,
  onRefresh,
}: {
  products: Product[];
  orders: Order[];
  inquiries: Inquiry[];
  user: UserProfile | null;
  onGoogleSignIn: () => Promise<void>;
  onRefresh: () => Promise<void>;
}) {
  const [tab, setTab] = useState<'PRODUCTS' | 'ORDERS' | 'INQUIRIES' | 'DRIVE'>('PRODUCTS');
  const [showCreate, setShowCreate] = useState(false);

  const [title, setTitle] = useState('');
  const [brand, setBrand] = useState('');
  const [category, setCategory] = useState('Electronics');
  const [price, setPrice] = useState('');
  const [originalPrice, setOriginalPrice] = useState('');
  const [stock, setStock] = useState('25');
  const [isFlashSale, setIsFlashSale] = useState(false);
  const [description, setDescription] = useState('');
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiBusy, setAiBusy] = useState(false);
  const [adminMsg, setAdminMsg] = useState('');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editPrice, setEditPrice] = useState('');
  const [editStock, setEditStock] = useState('');

  const [driveFiles, setDriveFiles] = useState<DriveFileItem[]>([]);
  const [driveLoading, setDriveLoading] = useState(false);
  const [driveErr, setDriveErr] = useState('');
  const [confirmExportOpen, setConfirmExportOpen] = useState(false);

  async function handleAiDraft() {
    if (!aiPrompt.trim()) return;
    setAiBusy(true);
    setAdminMsg('');
    try {
      const res = await fetch('/api/ai/seller-assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: aiPrompt }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAdminMsg(data.error || 'AI listing draft failed.');
      } else if (data.draft) {
        setTitle(data.draft.title || '');
        setBrand(data.draft.brand || '');
        if (CATEGORIES.some((c) => c.name === data.draft.category)) {
          setCategory(data.draft.category);
        }
        setPrice(String(data.draft.price || ''));
        setOriginalPrice(String(data.draft.originalPrice || ''));
        setDescription(data.draft.description || '');
      }
    } finally {
      setAiBusy(false);
    }
  }

  async function handleCreateProduct(e: React.FormEvent) {
    e.preventDefault();
    setAdminMsg('');
    const res = await fetch('/api/products', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title,
        brand,
        category,
        price: Number(price),
        originalPrice: Number(originalPrice || price),
        stock: Number(stock),
        isFlashSale,
        description,
      }),
    });
    if (res.ok) {
      setShowCreate(false);
      setTitle('');
      setBrand('');
      setPrice('');
      setOriginalPrice('');
      setDescription('');
      setAiPrompt('');
      setAdminMsg('Product added to catalog.');
      await onRefresh();
    } else {
      const d = await res.json();
      setAdminMsg(d.error || 'Failed to add product.');
    }
  }

  async function saveInlineEdit(id: string) {
    await fetch(`/api/products/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ price: Number(editPrice), stock: Number(editStock) }),
    });
    setEditingId(null);
    await onRefresh();
  }

  async function toggleFlash(p: Product) {
    await fetch(`/api/products/${p.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isFlashSale: !p.isFlashSale }),
    });
    await onRefresh();
  }

  async function deleteProduct(id: string) {
    await fetch(`/api/products/${id}`, { method: 'DELETE' });
    await onRefresh();
  }

  async function updateOrderStatus(id: string, status: OrderStatus) {
    await fetch(`/api/orders/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    await onRefresh();
  }

  async function updateInquiryStatus(id: string, status: Inquiry['status']) {
    await fetch(`/api/inquiries/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    await onRefresh();
  }

  async function handleBrowseDrive() {
    setDriveLoading(true);
    setDriveErr('');
    try {
      let token = getCachedDriveToken();
      if (!token) {
        await onGoogleSignIn();
        token = getCachedDriveToken();
      }
      if (!token) {
        setDriveErr('Sign in with Google and grant Drive access to browse files.');
        return;
      }
      const files = await listDriveFiles(token);
      setDriveFiles(files);
    } catch (err) {
      setDriveErr(err instanceof Error ? err.message : 'Unable to load Google Drive files.');
    } finally {
      setDriveLoading(false);
    }
  }

  async function handleExportCatalogDrive() {
    setDriveLoading(true);
    setDriveErr('');
    try {
      let token = getCachedDriveToken();
      if (!token) {
        await onGoogleSignIn();
        token = getCachedDriveToken();
      }
      if (!token) {
        setDriveErr('Sign in with Google to export catalog to Drive.');
        setConfirmExportOpen(false);
        return;
      }
      const payload = JSON.stringify(
        { exportedAt: new Date().toISOString(), count: products.length, products },
        null,
        2
      );
      const uploaded = await uploadTextFileToDrive(
        token,
        `Daraz-Catalog-${new Date().toISOString().slice(0, 10)}.json`,
        payload,
        'application/json'
      );
      setAdminMsg(`Exported "${uploaded.name}" to Google Drive.`);
      setConfirmExportOpen(false);
      await handleBrowseDrive();
    } catch (err) {
      setDriveErr(err instanceof Error ? err.message : 'Failed to export to Google Drive.');
      setConfirmExportOpen(false);
    } finally {
      setDriveLoading(false);
    }
  }

  return (
    <section className="max-w-7xl mx-auto px-3 sm:px-6 py-6">
      <div className="bg-white rounded-md border border-gray-200 p-4 sm:p-5 mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg sm:text-xl font-display font-extrabold text-[#1A202C]">
            Seller &amp; Admin Center
          </h1>
          <p className="text-xs text-gray-500 mt-0.5 tabular-nums">
            {products.length} Products · {orders.length} Orders · {inquiries.length} Inquiries
            {user ? ` · Signed in as ${user.email}` : ''}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setTab('PRODUCTS')}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded text-xs font-bold transition-colors ${
              tab === 'PRODUCTS'
                ? 'bg-[#F85606] text-white'
                : 'bg-gray-50 text-gray-700 border border-gray-200 hover:bg-gray-100'
            }`}
          >
            <ShoppingBag className="w-3.5 h-3.5" /> Products ({products.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('ORDERS')}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded text-xs font-bold transition-colors ${
              tab === 'ORDERS'
                ? 'bg-[#F85606] text-white'
                : 'bg-gray-50 text-gray-700 border border-gray-200 hover:bg-gray-100'
            }`}
          >
            <Package className="w-3.5 h-3.5" /> Orders ({orders.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('INQUIRIES')}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded text-xs font-bold transition-colors ${
              tab === 'INQUIRIES'
                ? 'bg-[#F85606] text-white'
                : 'bg-gray-50 text-gray-700 border border-gray-200 hover:bg-gray-100'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" /> Inquiries ({inquiries.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('DRIVE')}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded text-xs font-bold transition-colors ${
              tab === 'DRIVE'
                ? 'bg-[#F85606] text-white'
                : 'bg-gray-50 text-gray-700 border border-gray-200 hover:bg-gray-100'
            }`}
          >
            <HardDrive className="w-3.5 h-3.5" /> Google Drive Sync
          </button>
        </div>
      </div>

      {adminMsg && (
        <div className="mb-4 px-4 py-2.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-md text-xs font-medium">
          {adminMsg}
        </div>
      )}

      {tab === 'PRODUCTS' && (
        <div className="bg-white rounded-md border border-gray-200 p-4 sm:p-5">
          <div className="flex justify-between items-center mb-4">
            <h2 className="font-display font-bold text-sm text-gray-900">Catalog Management</h2>
            <button
              type="button"
              onClick={() => setShowCreate((s) => !s)}
              className="bg-[#F85606] hover:bg-[#E04A00] text-white text-xs font-bold px-3.5 py-2 rounded flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" /> Add Product
            </button>
          </div>

          {showCreate && (
            <div className="bg-orange-50/40 border border-orange-200 rounded-md p-4 mb-5 space-y-4">
              <div className="flex flex-col sm:flex-row gap-2 pb-3 border-b border-orange-200/70">
                <input
                  value={aiPrompt}
                  onChange={(e) => setAiPrompt(e.target.value)}
                  aria-label="Describe product for AI listing draft"
                  placeholder="AI Listing Helper: e.g. Anker 65W GaN fast charger for laptops & phones..."
                  className="flex-1 bg-white border border-gray-300 rounded px-3 py-2 text-xs"
                />
                <button
                  type="button"
                  disabled={aiBusy || !aiPrompt.trim()}
                  onClick={handleAiDraft}
                  className="bg-[#1A202C] hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-semibold px-3.5 py-2 rounded flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#FF6801]" />
                  {aiBusy ? 'Drafting...' : 'Draft with AI'}
                </button>
              </div>

              <form onSubmit={handleCreateProduct} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  required
                  aria-label="Product Title"
                  placeholder="Product Title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="border border-gray-300 rounded px-3 py-2 text-xs bg-white sm:col-span-2"
                />
                <input
                  required
                  aria-label="Brand"
                  placeholder="Brand"
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  className="border border-gray-300 rounded px-3 py-2 text-xs bg-white"
                />
                <select
                  aria-label="Category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="border border-gray-300 rounded px-3 py-2 text-xs bg-white"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <input
                  required
                  type="number"
                  aria-label="Sale Price BDT"
                  placeholder="Sale Price (BDT)"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className="border border-gray-300 rounded px-3 py-2 text-xs bg-white"
                />
                <input
                  type="number"
                  aria-label="Original Price BDT"
                  placeholder="Original Price (BDT)"
                  value={originalPrice}
                  onChange={(e) => setOriginalPrice(e.target.value)}
                  className="border border-gray-300 rounded px-3 py-2 text-xs bg-white"
                />
                <input
                  required
                  type="number"
                  aria-label="Stock"
                  placeholder="Stock"
                  value={stock}
                  onChange={(e) => setStock(e.target.value)}
                  className="border border-gray-300 rounded px-3 py-2 text-xs bg-white"
                />
                <label className="flex items-center gap-2 text-xs font-semibold text-gray-700">
                  <input
                    type="checkbox"
                    checked={isFlashSale}
                    onChange={(e) => setIsFlashSale(e.target.checked)}
                  />
                  Include in Flash Sale
                </label>
                <textarea
                  aria-label="Product Description"
                  placeholder="Product Description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="border border-gray-300 rounded px-3 py-2 text-xs bg-white sm:col-span-3"
                />
                <button
                  type="submit"
                  className="bg-[#F85606] hover:bg-[#E04A00] text-white text-xs font-bold py-2.5 rounded sm:col-span-3"
                >
                  Save New Product
                </button>
              </form>
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50 text-gray-600 border-b border-gray-200">
                <tr>
                  <th className="py-2.5 px-3">Product</th>
                  <th className="py-2.5 px-3">Category</th>
                  <th className="py-2.5 px-3">Price</th>
                  <th className="py-2.5 px-3">Stock</th>
                  <th className="py-2.5 px-3">Flash Sale</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {products.map((p) => {
                  const isEditing = editingId === p.id;
                  return (
                    <tr key={p.id} className="hover:bg-gray-50">
                      <td className="py-2.5 px-3 font-medium text-gray-900 max-w-xs truncate">
                        {p.title}
                      </td>
                      <td className="py-2.5 px-3 text-gray-500">{p.category}</td>
                      <td className="py-2.5 px-3 font-bold text-[#F85606] tabular-nums">
                        {isEditing ? (
                          <input
                            type="number"
                            value={editPrice}
                            onChange={(e) => setEditPrice(e.target.value)}
                            aria-label="Edit price"
                            className="w-24 border border-gray-300 rounded px-2 py-1 text-xs text-gray-900"
                          />
                        ) : (
                          formatBDT(p.price)
                        )}
                      </td>
                      <td className="py-2.5 px-3 tabular-nums">
                        {isEditing ? (
                          <input
                            type="number"
                            value={editStock}
                            onChange={(e) => setEditStock(e.target.value)}
                            aria-label="Edit stock"
                            className="w-16 border border-gray-300 rounded px-2 py-1 text-xs text-gray-900"
                          />
                        ) : (
                          p.stock
                        )}
                      </td>
                      <td className="py-2.5 px-3">
                        <button
                          type="button"
                          onClick={() => toggleFlash(p)}
                          className={`px-2.5 py-1 rounded text-[11px] font-bold inline-flex items-center gap-1 ${
                            p.isFlashSale
                              ? 'bg-orange-100 text-[#F85606]'
                              : 'bg-gray-100 text-gray-600'
                          }`}
                        >
                          <Zap className="w-3 h-3" /> {p.isFlashSale ? 'Active' : 'Off'}
                        </button>
                      </td>
                      <td className="py-2.5 px-3 text-right whitespace-nowrap">
                        {isEditing ? (
                          <span className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              aria-label={`Save changes for ${p.title}`}
                              onClick={() => saveInlineEdit(p.id)}
                              className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded"
                            >
                              <Check className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              aria-label="Cancel editing"
                              onClick={() => setEditingId(null)}
                              className="p-1.5 text-gray-500 hover:bg-gray-100 rounded"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              aria-label={`Edit ${p.title}`}
                              onClick={() => {
                                setEditingId(p.id);
                                setEditPrice(String(p.price));
                                setEditStock(String(p.stock));
                              }}
                              className="p-1.5 text-gray-500 hover:text-gray-900 rounded"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              aria-label={`Delete ${p.title}`}
                              onClick={() => deleteProduct(p.id)}
                              className="p-1.5 text-red-500 hover:text-red-700 rounded"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'ORDERS' && (
        <div className="bg-white rounded-md border border-gray-200 p-4 sm:p-5 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-50 text-gray-600 border-b border-gray-200">
              <tr>
                <th className="py-2.5 px-3">Order ID</th>
                <th className="py-2.5 px-3">Customer</th>
                <th className="py-2.5 px-3">Location</th>
                <th className="py-2.5 px-3">Payment</th>
                <th className="py-2.5 px-3">Total</th>
                <th className="py-2.5 px-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {orders.map((o) => (
                <tr key={o.id}>
                  <td className="py-2.5 px-3 font-mono-num font-bold text-[#F85606]">
                    {o.orderNumber}
                  </td>
                  <td className="py-2.5 px-3">
                    <div className="font-medium text-gray-900">{o.customerName}</div>
                    <div className="text-gray-400 tabular-nums">{o.phone}</div>
                  </td>
                  <td className="py-2.5 px-3">
                    {o.city}, {o.division}
                  </td>
                  <td className="py-2.5 px-3">{o.paymentMethod}</td>
                  <td className="py-2.5 px-3 font-bold tabular-nums">{formatBDT(o.total)}</td>
                  <td className="py-2.5 px-3">
                    <select
                      aria-label={`Status for order ${o.orderNumber}`}
                      value={o.status}
                      onChange={(e) => updateOrderStatus(o.id, e.target.value as OrderStatus)}
                      className="border border-gray-300 rounded px-2 py-1 text-xs font-semibold bg-white"
                    >
                      {(['Pending', 'Packed', 'Shipped', 'Delivered'] as OrderStatus[]).map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'INQUIRIES' && (
        <div className="space-y-3">
          {inquiries.length === 0 ? (
            <div className="bg-white rounded-md border border-gray-200 p-8 text-center text-xs text-gray-500">
              No seller or support inquiries yet.
            </div>
          ) : (
            inquiries.map((inq) => (
              <div
                key={inq.id}
                className="bg-white rounded-md border border-gray-200 p-4 text-xs flex flex-wrap justify-between gap-3"
              >
                <div className="space-y-1 flex-1 min-w-[240px]">
                  <p className="font-bold text-gray-900">
                    {inq.subject} <span className="text-[#F85606]">· {inq.type}</span>
                  </p>
                  <p className="text-gray-600">{inq.message}</p>
                  <p className="text-gray-400">
                    From: {inq.name} ({inq.email} {inq.phone ? `· ${inq.phone}` : ''})
                  </p>
                </div>
                <div>
                  <select
                    aria-label={`Status for inquiry ${inq.subject}`}
                    value={inq.status}
                    onChange={(e) =>
                      updateInquiryStatus(inq.id, e.target.value as Inquiry['status'])
                    }
                    className="border border-gray-300 rounded px-2.5 py-1.5 text-xs font-semibold bg-white"
                  >
                    <option value="Open">Open</option>
                    <option value="Reviewed">Reviewed</option>
                    <option value="Resolved">Resolved</option>
                  </select>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'DRIVE' && (
        <div className="bg-white rounded-md border border-gray-200 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display font-bold text-sm text-gray-900">
                Google Drive Catalog Backup &amp; File Browser
              </h2>
              <p className="text-xs text-gray-500">
                Export your marketplace catalog JSON to Google Drive or browse existing Drive files.
              </p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={driveLoading}
                onClick={handleBrowseDrive}
                className="px-3.5 py-2 border border-gray-300 hover:border-gray-400 rounded text-xs font-semibold text-gray-800"
              >
                {driveLoading ? 'Loading...' : 'List Drive Files'}
              </button>
              <button
                type="button"
                disabled={driveLoading}
                onClick={() => setConfirmExportOpen(true)}
                className="px-3.5 py-2 bg-[#F85606] hover:bg-[#E04A00] text-white rounded text-xs font-bold"
              >
                Export Catalog to Drive
              </button>
            </div>
          </div>

          {driveErr && (
            <div className="p-3 rounded bg-red-50 border border-red-200 text-xs text-red-700">
              {driveErr}
            </div>
          )}

          {driveFiles.length > 0 && (
            <div className="divide-y divide-gray-100 border border-gray-200 rounded">
              {driveFiles.map((f) => (
                <div key={f.id} className="px-3.5 py-2.5 flex items-center justify-between text-xs">
                  <div>
                    <p className="font-semibold text-gray-900">{f.name}</p>
                    <p className="text-[11px] text-gray-400">{f.mimeType}</p>
                  </div>
                  {f.webViewLink && (
                    <a
                      href={f.webViewLink}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[#F85606] font-semibold hover:underline"
                    >
                      Open in Drive
                    </a>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {confirmExportOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Confirm Google Drive Export"
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-md max-w-sm w-full p-5 shadow-xl">
            <h4 className="font-display font-bold text-sm text-gray-900 mb-1.5">
              Export Catalog to Google Drive?
            </h4>
            <p className="text-xs text-gray-600 mb-4">
              This will create a JSON backup file containing {products.length} marketplace products
              in your Google Drive.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmExportOpen(false)}
                className="px-3 py-2 border border-gray-300 rounded text-xs font-semibold text-gray-700"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={driveLoading}
                onClick={handleExportCatalogDrive}
                className="px-4 py-2 bg-[#F85606] hover:bg-[#E04A00] text-white rounded text-xs font-bold"
              >
                {driveLoading ? 'Exporting...' : 'Confirm Export'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
