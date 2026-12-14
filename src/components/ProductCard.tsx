import React from 'react';
import { Star, ShoppingCart } from 'lucide-react';
import { formatBDT } from '../lib/marketplaceLogic';
import type { Product } from '../lib/types';
import { ProductVisual } from './ProductVisual';

export function ProductCard({
  product,
  onQuickView,
  onAddToCart,
  showProgress = false,
}: {
  product: Product;
  onQuickView: (p: Product) => void;
  onAddToCart: (p: Product) => void;
  showProgress?: boolean;
}) {
  const soldRatio = Math.min(
    100,
    Math.round((product.soldCount / Math.max(1, product.soldCount + product.stock)) * 100)
  );

  return (
    <article className="bg-white rounded-md border border-gray-200/80 hover:shadow-md hover:-translate-y-0.5 transition-all duration-150 flex flex-col overflow-hidden">
      <button
        type="button"
        onClick={() => onQuickView(product)}
        aria-label={`View details for ${product.title}`}
        className="relative aspect-square bg-gray-50 overflow-hidden cursor-pointer text-left w-full"
      >
        <ProductVisual
          src={product.images[0]}
          alt={product.title}
          visualKey={product.visualKey}
          category={product.category}
          className="w-full h-full object-cover"
        />
        {product.discountPercent > 0 && (
          <span className="absolute top-2 left-2 bg-[#F85606] text-white font-mono-num text-[11px] font-bold px-1.5 py-0.5 rounded-sm">
            -{product.discountPercent}%
          </span>
        )}
        {product.stock === 0 && (
          <div className="absolute inset-0 bg-black/55 flex items-center justify-center text-white text-xs font-bold">
            Out of Stock
          </div>
        )}
      </button>

      <div className="p-3 flex-1 flex flex-col justify-between">
        <div>
          <p className="text-[11px] text-gray-500 mb-1 truncate">
            {product.brand} <span aria-hidden="true">·</span> {product.category}
          </p>
          <button
            type="button"
            onClick={() => onQuickView(product)}
            className="text-left w-full text-[13px] font-semibold text-gray-900 line-clamp-2 hover:text-[#F85606] leading-snug mb-2"
          >
            {product.title}
          </button>

          <div className="flex items-baseline gap-1.5 flex-wrap">
            <span className="text-base font-bold text-[#F85606] tabular-nums">
              {formatBDT(product.price)}
            </span>
            {product.originalPrice > product.price && (
              <span className="text-[11px] text-gray-400 line-through tabular-nums">
                {formatBDT(product.originalPrice)}
              </span>
            )}
          </div>
        </div>

        <div className="mt-2.5">
          {showProgress ? (
            <div>
              <div className="w-full bg-orange-100 h-2 rounded-sm overflow-hidden">
                <div
                  className="bg-gradient-to-r from-[#F85606] to-[#FF6801] h-full"
                  style={{ width: `${Math.max(15, soldRatio)}%` }}
                />
              </div>
              <p className="text-[11px] text-gray-500 mt-1 tabular-nums">
                {product.soldCount} sold <span aria-hidden="true">·</span> {product.stock} left
              </p>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1 text-[11px] text-gray-600 tabular-nums">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                <span>{product.rating.toFixed(1)}</span>
                <span className="text-gray-400">({product.reviewCount})</span>
              </div>
              <button
                type="button"
                disabled={product.stock === 0}
                onClick={() => onAddToCart(product)}
                aria-label={`Add ${product.title} to cart`}
                className="px-2.5 py-1.5 rounded bg-orange-50 hover:bg-[#F85606] text-[#F85606] hover:text-white disabled:opacity-40 transition-colors flex items-center gap-1 text-[11px] font-semibold whitespace-nowrap"
              >
                <ShoppingCart className="w-3.5 h-3.5" />
                <span>Add</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
