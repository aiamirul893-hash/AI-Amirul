export type UserRole = 'CUSTOMER' | 'ADMIN';

export type OrderStatus = 'Pending' | 'Packed' | 'Shipped' | 'Delivered';

export type PaymentMethod = 'Cash on Delivery' | 'bKash' | 'Nagad' | 'Card';

export interface Product {
  id: string;
  title: string;
  slug: string;
  category: string;
  subCategory: string;
  brand: string;
  price: number;
  originalPrice: number;
  discountPercent: number;
  rating: number;
  reviewCount: number;
  stock: number;
  soldCount: number;
  isFlashSale: boolean;
  flashEndAt: string | null;
  images: string[];
  visualKey?: string;
  variants: string[];
  description: string;
  answeredQuestions?: number;
  sellerName?: string;
  sellerRating?: number;
  warranty?: string;
  createdAt: string;
}

export interface Voucher {
  id: string;
  code: string;
  discountType: 'PERCENT' | 'FIXED' | 'FREESHIP';
  discountValue: number;
  minSpend: number;
  isActive: boolean;
}

export interface CartItem {
  id: string;
  productId: string;
  variant: string;
  quantity: number;
  product: Product;
}

export interface OrderItem {
  productId: string;
  title: string;
  variant: string;
  price: number;
  quantity: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId: string | null;
  customerName: string;
  phone: string;
  division: string;
  city: string;
  address: string;
  paymentMethod: PaymentMethod;
  shippingFee: number;
  discount: number;
  voucherCode: string | null;
  subtotal: number;
  total: number;
  status: OrderStatus;
  items: OrderItem[];
  createdAt: string;
}

export interface Inquiry {
  id: string;
  type: 'SELLER' | 'SUPPORT';
  userId?: string | null;
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  status: 'Open' | 'Reviewed' | 'Resolved';
  createdAt: string;
}

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  photoURL?: string;
  role: UserRole;
  phone?: string;
  division?: string;
  city?: string;
  address?: string;
}
