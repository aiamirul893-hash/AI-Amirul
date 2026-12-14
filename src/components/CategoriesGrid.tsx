import React from 'react';
import { ProductVisual } from './ProductVisual';

export interface CategoryTile {
  id: string;
  label: string;
  category: string;
  subCategory?: string;
  query?: string;
  image: string;
}

export const CATEGORY_TILES: CategoryTile[] = [
  {
    id: 'tile_smartphones',
    label: 'Smartphones',
    category: 'Mobiles',
    subCategory: 'Smartphones',
    image: '/src/assets/images/prod_smartphone_flagship_1797220770975.jpg',
  },
  {
    id: 'tile_earbuds',
    label: 'Earbuds',
    category: 'Electronics',
    query: 'Earbuds',
    image: 'https://images.unsplash.com/photo-1572569511254-d8f925fe2cbb?auto=format&fit=crop&w=500&q=80',
  },
  {
    id: 'tile_mens_fashion',
    label: "Men's Fashion",
    category: 'Fashion',
    subCategory: "Men's Traditional",
    image: 'https://upload.wikimedia.org/wikipedia/commons/c/c5/Blue_khadi_kurta.jpg',
  },
  {
    id: 'tile_womens_fashion',
    label: "Women's Fashion",
    category: 'Fashion',
    subCategory: "Women's Clothing",
    image: 'https://images.unsplash.com/photo-1753981031189-27bb7bd1c079?auto=format&fit=crop&w=500&q=80',
  },
  {
    id: 'tile_watches',
    label: 'Watches',
    category: 'Electronics',
    subCategory: 'Wearables',
    image: 'https://images.unsplash.com/photo-1660844817855-3ecc7ef21f12?auto=format&fit=crop&w=500&q=80',
  },
  {
    id: 'tile_appliances',
    label: 'Home Appliances',
    category: 'Appliances',
    subCategory: 'Air Conditioners',
    image: 'https://images.unsplash.com/photo-1702443418982-9aeb9e04b322?auto=format&fit=crop&w=500&q=80',
  },
  {
    id: 'tile_kitchen',
    label: 'Kitchen & Dining',
    category: 'Appliances',
    subCategory: 'Kitchen Appliances',
    image: '/src/assets/images/prod_air_fryer_1797220770470.jpg',
  },
  {
    id: 'tile_skincare',
    label: 'Skincare',
    category: 'Beauty',
    subCategory: 'Skincare',
    image: '/src/assets/images/prod_skincare_serum_1797220770692.jpg',
  },
  {
    id: 'tile_backpacks',
    label: 'Backpacks',
    category: 'Fashion',
    subCategory: 'Bags',
    image: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=500&q=80',
  },
  {
    id: 'tile_gaming',
    label: 'Gaming',
    category: 'Electronics',
    subCategory: 'Gaming',
    image: 'https://images.unsplash.com/photo-1673669231301-09baa4d7761b?auto=format&fit=crop&w=500&q=80',
  },
  {
    id: 'tile_fitness',
    label: 'Fitness',
    category: 'Sports',
    image: 'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&w=500&q=80',
  },
  {
    id: 'tile_groceries',
    label: 'Groceries',
    category: 'Groceries',
    image: 'https://images.unsplash.com/photo-1568657704598-602700bd9694?auto=format&fit=crop&w=500&q=80',
  },
  {
    id: 'tile_headphones',
    label: 'Audio & Headphones',
    category: 'Electronics',
    subCategory: 'Audio',
    image: '/src/assets/images/prod_anc_headphones_1797220770632.jpg',
  },
  {
    id: 'tile_footwear',
    label: 'Footwear',
    category: 'Fashion',
    subCategory: 'Footwear',
    image: 'https://images.unsplash.com/photo-1611541414694-e7d01443e594?auto=format&fit=crop&w=500&q=80',
  },
  {
    id: 'tile_bedding',
    label: 'Bedding & Living',
    category: 'Home & Living',
    subCategory: 'Bedding',
    image: 'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=500&q=80',
  },
  {
    id: 'tile_power',
    label: 'Power & Chargers',
    category: 'Electronics',
    subCategory: 'Accessories',
    image: 'https://images.unsplash.com/photo-1564286027156-9ad736dfbbbb?auto=format&fit=crop&w=500&q=80',
  },
];

export function CategoriesGrid({
  activeTileId,
  onSelectTile,
}: {
  activeTileId: string;
  onSelectTile: (tile: CategoryTile) => void;
}) {
  return (
    <section className="max-w-7xl mx-auto px-3 sm:px-6 mt-6" aria-label="Categories">
      <h2 className="text-base sm:text-lg font-display font-bold text-gray-900 mb-3">
        Categories
      </h2>
      <div
        data-testid="categories-grid"
        className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 bg-white rounded-md border border-gray-200/80 overflow-hidden"
      >
        {CATEGORY_TILES.map((tile) => {
          const active = activeTileId === tile.id;
          return (
            <button
              type="button"
              key={tile.id}
              onClick={() => onSelectTile(tile)}
              className={`p-3 border-r border-b border-gray-100 text-center hover:shadow-md hover:z-10 transition-all flex flex-col items-center justify-between gap-2 bg-white ${
                active ? 'ring-2 ring-inset ring-[#F85606] bg-orange-50/40' : ''
              }`}
            >
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-md overflow-hidden bg-gray-50 border border-gray-100 shrink-0">
                <ProductVisual
                  src={tile.image}
                  alt={tile.label}
                  category={tile.category}
                  className="w-full h-full object-cover"
                />
              </div>
              <span
                className={`text-[11px] sm:text-xs font-medium leading-tight line-clamp-2 ${
                  active ? 'text-[#F85606] font-bold' : 'text-gray-800'
                }`}
              >
                {tile.label}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
