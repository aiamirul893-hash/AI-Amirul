import { getApp, getApps, initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  getAuth,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type { CartItem, Inquiry, Order, Product, UserProfile } from './types';

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
const databaseId = (firebaseConfig as { firestoreDatabaseId?: string }).firestoreDatabaseId;
export const db = databaseId ? getFirestore(app, databaseId) : getFirestore(app);
export const auth = getAuth(app);

const ADMIN_EMAIL = 'aiamirul893@gmail.com';

const googleProvider = new GoogleAuthProvider();
googleProvider.addScope('https://www.googleapis.com/auth/drive.file');
googleProvider.addScope('https://www.googleapis.com/auth/drive.readonly');

let cachedDriveAccessToken: string | null = null;

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

export function getCachedDriveToken(): string | null {
  return cachedDriveAccessToken;
}

export function subscribeAuth(
  onUser: (profile: UserProfile | null, firebaseUser: User | null) => void
): () => void {
  return onAuthStateChanged(auth, async (user) => {
    if (!user) {
      cachedDriveAccessToken = null;
      onUser(null, null);
      return;
    }

    const isAdmin =
      user.email?.toLowerCase() === ADMIN_EMAIL && user.emailVerified === true;
    const baseProfile: UserProfile = {
      uid: user.uid,
      name: user.displayName || user.email || 'Shopper',
      email: user.email || '',
      photoURL: user.photoURL || undefined,
      role: isAdmin ? 'ADMIN' : 'CUSTOMER',
    };

    try {
      const publicRef = doc(db, 'users', user.uid);
      const publicSnap = await getDoc(publicRef);
      if (!publicSnap.exists()) {
        await setDoc(publicRef, {
          uid: user.uid,
          displayName: baseProfile.name.slice(0, 120),
          ...(baseProfile.photoURL ? { photoURL: baseProfile.photoURL.slice(0, 500) } : {}),
          role: 'CUSTOMER',
          createdAt: serverTimestamp(),
        });
      }

      const privRef = doc(db, 'users', user.uid, 'private', 'info');
      const privSnap = await getDoc(privRef);
      if (privSnap.exists()) {
        const priv = privSnap.data();
        onUser(
          {
            ...baseProfile,
            phone: priv.phone || '',
            division: priv.division || 'Dhaka',
            city: priv.city || '',
            address: priv.address || '',
          },
          user
        );
      } else {
        await setDoc(privRef, {
          email: baseProfile.email.slice(0, 160),
          updatedAt: serverTimestamp(),
        });
        onUser(baseProfile, user);
      }
    } catch (err) {
      console.error('Profile sync notice:', err);
      onUser(baseProfile, user);
    }
  });
}

export async function signInWithGoogleDrive(): Promise<{
  user: User;
  accessToken: string | null;
}> {
  const result = await signInWithPopup(auth, googleProvider);
  const credential = GoogleAuthProvider.credentialFromResult(result);
  cachedDriveAccessToken = credential?.accessToken ?? null;
  return { user: result.user, accessToken: cachedDriveAccessToken };
}

export async function signOutFirebase(): Promise<void> {
  cachedDriveAccessToken = null;
  await signOut(auth);
}

export async function saveUserShippingToFirestore(
  uid: string,
  info: { email: string; phone: string; division: string; city: string; address: string }
): Promise<void> {
  const path = `users/${uid}/private/info`;
  try {
    await setDoc(doc(db, 'users', uid, 'private', 'info'), {
      email: info.email.slice(0, 160),
      phone: info.phone.slice(0, 32),
      division: info.division.slice(0, 48),
      city: info.city.slice(0, 80),
      address: info.address.slice(0, 300),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function loadCartFromFirestore(
  uid: string,
  catalog: Product[]
): Promise<CartItem[]> {
  const path = `users/${uid}/cartItems`;
  try {
    const q = query(collection(db, path), limit(50));
    const snap = await getDocs(q);
    const items: CartItem[] = [];
    for (const d of snap.docs) {
      const data = d.data();
      const prod = catalog.find((p) => p.id === data.productId);
      if (prod) {
        items.push({
          id: d.id,
          productId: data.productId,
          variant: data.variant || 'Standard',
          quantity: Number(data.quantity || 1),
          product: prod,
        });
      }
    }
    return items;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function upsertCartItemFirestore(
  uid: string,
  item: CartItem
): Promise<void> {
  const path = `users/${uid}/cartItems/${item.id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'cartItems', item.id), {
      userId: uid,
      productId: item.productId,
      title: item.product.title.slice(0, 160),
      price: item.product.price,
      variant: item.variant.slice(0, 64),
      quantity: Math.min(99, Math.max(1, item.quantity)),
      image: (item.product.images[0] || '').slice(0, 400),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteCartItemFirestore(uid: string, itemId: string): Promise<void> {
  const path = `users/${uid}/cartItems/${itemId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'cartItems', itemId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveOrderToFirestore(uid: string, order: Order): Promise<void> {
  const path = `orders/${order.id}`;
  try {
    await setDoc(doc(db, 'orders', order.id), {
      orderNumber: order.orderNumber,
      userId: uid,
      customerName: order.customerName.slice(0, 120),
      phone: order.phone.slice(0, 24),
      division: order.division.slice(0, 48),
      city: order.city.slice(0, 80),
      address: order.address.slice(0, 300),
      paymentMethod: order.paymentMethod,
      shippingFee: order.shippingFee,
      discount: order.discount,
      ...(order.voucherCode ? { voucherCode: order.voucherCode.slice(0, 32) } : {}),
      subtotal: order.subtotal,
      total: order.total,
      status: 'Pending',
      items: order.items.slice(0, 30),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function loadMyOrdersFromFirestore(uid: string): Promise<Order[]> {
  const path = 'orders';
  try {
    const q = query(
      collection(db, path),
      where('userId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(25)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        orderNumber: data.orderNumber,
        userId: data.userId,
        customerName: data.customerName,
        phone: data.phone,
        division: data.division,
        city: data.city,
        address: data.address,
        paymentMethod: data.paymentMethod,
        shippingFee: data.shippingFee,
        discount: data.discount,
        voucherCode: data.voucherCode || null,
        subtotal: data.subtotal,
        total: data.total,
        status: data.status,
        items: data.items || [],
        createdAt: data.createdAt?.toDate?.()?.toISOString() || new Date().toISOString(),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveInquiryToFirestore(uid: string, inquiry: Inquiry): Promise<void> {
  const path = `inquiries/${inquiry.id}`;
  try {
    await setDoc(doc(db, 'inquiries', inquiry.id), {
      userId: uid,
      type: inquiry.type,
      name: inquiry.name.slice(0, 120),
      email: inquiry.email.slice(0, 160),
      ...(inquiry.phone ? { phone: inquiry.phone.slice(0, 24) } : {}),
      subject: inquiry.subject.slice(0, 160),
      message: inquiry.message.slice(0, 2000),
      status: 'Open',
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}
