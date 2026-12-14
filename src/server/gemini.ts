import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type { Product } from '../lib/types.ts';

function getClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('Gemini API key is not configured in Settings > Secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export async function askShoppingAdvisor(
  question: string,
  catalog: Product[]
): Promise<{ answer: string; recommendedProductIds: string[] }> {
  const ai = getClient();
  const compactCatalog = catalog.slice(0, 25).map((p) => ({
    id: p.id,
    title: p.title,
    category: p.category,
    brand: p.brand,
    priceBDT: p.price,
    originalPriceBDT: p.originalPrice,
    discountPercent: p.discountPercent,
    rating: p.rating,
    stock: p.stock,
    isFlashSale: p.isFlashSale,
    description: p.description,
  }));

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Customer Question: ${question}\n\nMarketplace Catalog (JSON):\n${JSON.stringify(compactCatalog)}`,
    config: {
      systemInstruction:
        'You are the Daraz Bangladesh Shopping Advisor. Answer concisely and helpfully in plain language, citing real products and exact BDT (৳) prices from the provided catalog JSON. Mention Dhaka (৳60) / Outside Dhaka (৳120) shipping and active promo codes (SAVE10 for 10% off, FREESHIP for free delivery, DARAZ100 for ৳100 off orders >= ৳1,000) when relevant. Return structured JSON with answer and matching recommendedProductIds.',
      thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          answer: {
            type: Type.STRING,
            description: 'Helpful concise shopping advice referencing BDT prices and catalog products.',
          },
          recommendedProductIds: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: 'IDs of up to 3 relevant products from the catalog JSON.',
          },
        },
        required: ['answer', 'recommendedProductIds'],
      },
    },
  });

  const raw = (response.text ?? '{}').trim();
  const parsed = JSON.parse(raw) as { answer?: string; recommendedProductIds?: string[] };
  return {
    answer: parsed.answer || 'I could not generate a recommendation right now.',
    recommendedProductIds: Array.isArray(parsed.recommendedProductIds)
      ? parsed.recommendedProductIds.slice(0, 3)
      : [],
  };
}

export async function generateSellerListing(prompt: string): Promise<{
  title: string;
  brand: string;
  category: string;
  subCategory: string;
  price: number;
  originalPrice: number;
  description: string;
  variants: string[];
}> {
  const ai = getClient();
  const response = await ai.models.generateContent({
    model: 'gemini-3.5-flash-lite',
    contents: `Draft a realistic Bangladesh e-commerce product listing for: ${prompt}`,
    config: {
      systemInstruction:
        'Generate a Daraz Bangladesh style product listing with realistic BDT prices. Category must be one of: Mobiles, Electronics, Fashion, Appliances, Beauty, Home & Living, Groceries, Sports.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          brand: { type: Type.STRING },
          category: { type: Type.STRING },
          subCategory: { type: Type.STRING },
          price: { type: Type.INTEGER },
          originalPrice: { type: Type.INTEGER },
          description: { type: Type.STRING },
          variants: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
        },
        required: ['title', 'brand', 'category', 'subCategory', 'price', 'originalPrice', 'description', 'variants'],
      },
    },
  });

  const raw = (response.text ?? '{}').trim();
  return JSON.parse(raw);
}
