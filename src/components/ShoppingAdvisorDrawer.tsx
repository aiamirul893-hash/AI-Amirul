import React, { useState } from 'react';
import { X, Sparkles, Send } from 'lucide-react';
import { formatBDT } from '../lib/marketplaceLogic';
import type { Product } from '../lib/types';
import { ProductVisual } from './ProductVisual';

const QUICK_PROMPTS = [
  'Compare Samsung A55 and Redmi Note 13 Pro for photography and value',
  'Best gift bundle under ৳3,500 for Dhaka delivery',
  'Which kitchen appliance is best for healthy low-oil cooking?',
];

export function ShoppingAdvisorDrawer({
  open,
  onClose,
  products,
  onQuickView,
}: {
  open: boolean;
  onClose: () => void;
  products: Product[];
  onQuickView: (p: Product) => void;
}) {
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [answer, setAnswer] = useState('');
  const [recommendedIds, setRecommendedIds] = useState<string[]>([]);
  const [error, setError] = useState('');

  if (!open) return null;

  async function submitQuestion(text: string) {
    const q = text.trim();
    if (!q) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/ai/shopping-advisor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: q }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Unable to reach AI Shopping Advisor.');
      } else {
        setAnswer(data.answer || '');
        setRecommendedIds(data.recommendedProductIds || []);
      }
    } catch {
      setError('Network error while contacting Shopping Advisor.');
    } finally {
      setLoading(false);
    }
  }

  const matchedProducts = products.filter((p) => recommendedIds.includes(p.id));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="AI Shopping Advisor"
      className="fixed inset-0 z-50 bg-black/50 flex justify-end"
    >
      <div className="bg-white w-full max-w-md h-full flex flex-col shadow-2xl">
        <div className="px-4 py-3.5 bg-[#1A202C] text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#FF6801]" />
            <h3 className="font-display font-bold text-sm">Daraz Shopping Advisor</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close advisor"
            className="p-1.5 hover:bg-white/10 rounded"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          <p className="text-xs text-gray-600 leading-relaxed">
            Ask for product comparisons, gift recommendations under your BDT budget, or Dhaka vs.
            nationwide delivery advice.
          </p>

          <div className="space-y-1.5">
            <p className="text-[11px] font-semibold text-gray-500">Suggested Questions</p>
            <div className="flex flex-col gap-1.5">
              {QUICK_PROMPTS.map((p) => (
                <button
                  type="button"
                  key={p}
                  onClick={() => {
                    setQuestion(p);
                    void submitQuestion(p);
                  }}
                  className="text-left text-xs p-2.5 rounded border border-gray-200 hover:border-[#F85606] hover:bg-orange-50/50 text-gray-700 transition-colors"
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          {loading && (
            <div className="p-4 rounded-md bg-gray-50 border border-gray-200 text-xs text-gray-600">
              Analyzing catalog options and BDT value...
            </div>
          )}

          {error && (
            <div className="p-3 rounded-md bg-red-50 border border-red-200 text-xs text-red-700">
              {error}
            </div>
          )}

          {answer && !loading && (
            <div className="space-y-3">
              <div className="p-3.5 rounded-md bg-orange-50/60 border border-orange-200 text-xs text-gray-800 leading-relaxed whitespace-pre-line">
                {answer}
              </div>

              {matchedProducts.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-bold text-gray-800">Recommended Matches</p>
                  {matchedProducts.map((p) => (
                    <button
                      type="button"
                      key={p.id}
                      onClick={() => {
                        onClose();
                        onQuickView(p);
                      }}
                      className="w-full flex items-center gap-3 p-2 border border-gray-200 rounded-md hover:border-[#F85606] text-left bg-white"
                    >
                      <div className="w-12 h-12 rounded overflow-hidden shrink-0 bg-gray-50">
                        <ProductVisual
                          src={p.images[0]}
                          alt={p.title}
                          visualKey={p.visualKey}
                          category={p.category}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-gray-900 truncate">{p.title}</p>
                        <p className="text-xs font-bold text-[#F85606] tabular-nums">
                          {formatBDT(p.price)}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void submitQuestion(question);
          }}
          className="p-3 border-t border-gray-200 bg-gray-50 flex gap-2"
        >
          <input
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            aria-label="Ask shopping advisor"
            placeholder="Ask about phones, appliances, budget..."
            className="flex-1 bg-white border border-gray-300 rounded px-3 py-2 text-xs focus:outline-none focus:border-[#F85606]"
          />
          <button
            type="submit"
            disabled={loading || question.trim().length < 3}
            aria-label="Send question"
            className="bg-[#F85606] hover:bg-[#E04A00] disabled:opacity-50 text-white px-3.5 py-2 rounded text-xs font-bold flex items-center gap-1"
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </form>
      </div>
    </div>
  );
}
