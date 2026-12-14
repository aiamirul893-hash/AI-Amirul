# Firestore Security Specification (Phase 0)

## 1. Data Invariants
1. **Catalog Integrity**: Products and vouchers are readable on the public storefront, but only verified admins can create, update, or delete them.
2. **PII Isolation**: User email, phone, division, city, and delivery address reside exclusively in `users/{userId}/private/info`, readable and writable only by the owning user or an admin.
3. **No Self-Assigned Roles**: Users creating `users/{userId}` can only set `role: "CUSTOMER"` and cannot escalate `role` to `"ADMIN"` on update.
4. **Cart Ownership & Reference Check**: A cart item under `users/{userId}/cartItems/{itemId}` must belong to `request.auth.uid == userId`, must reference an existing product, and cannot exceed reasonable quantity bounds (`1..99`).
5. **Order Integrity & Status Locking**: Orders must be created with `userId == request.auth.uid`, `status == "Pending"`, and server timestamps (`request.time`). Only admins can advance order statuses (`Pending` -> `Packed` -> `Shipped` -> `Delivered`), and `Delivered` orders cannot be modified by non-admins.
6. **Inquiry Scoping**: Support and seller onboarding inquiries must carry `userId == request.auth.uid` and `status == "Open"` on creation; only the owner or an admin can read them.
7. **Strict Key & Size Limits**: Every document create/update validates `keys().hasAll(...)` and `keys().hasOnly(...)`, enforces `.size()` limits on all strings and lists, and validates ID path variables against `^[a-zA-Z0-9_\-]+$`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Product Write**: Anonymous `create` on `/products/p1` -> `PERMISSION_DENIED`.
2. **Non-Admin Flash Sale Toggle**: Authenticated customer `update` on `/products/p1` changing `isFlashSale` -> `PERMISSION_DENIED`.
3. **Self-Role Escalation on Registration**: User `create` on `/users/u1` with `role: "ADMIN"` -> `PERMISSION_DENIED`.
4. **Shadow Field Injection on User Profile**: User `update` on `/users/u1` adding `isAdmin: true` -> `PERMISSION_DENIED`.
5. **Cross-User PII Read**: Authenticated user `u2` attempting `get` on `/users/u1/private/info` -> `PERMISSION_DENIED`.
6. **Unverified Email Admin Spoof**: Token with `email: "aiamirul893@gmail.com"` and `email_verified: false` attempting admin write -> `PERMISSION_DENIED`.
7. **Orphaned Cart Item**: User `u1` creating `/users/u1/cartItems/c1` with non-existent `productId: "missing-prod"` -> `PERMISSION_DENIED`.
8. **Order Identity Spoofing**: User `u1` creating `/orders/o1` with `userId: "u2"` -> `PERMISSION_DENIED`.
9. **Order Status Shortcutting**: User `u1` creating `/orders/o1` with `status: "Delivered"` -> `PERMISSION_DENIED`.
10. **Order Total / Status Tampering**: User `u1` updating `/orders/o1` to change `total` or `status` -> `PERMISSION_DENIED`.
11. **Blanket Order List Scraping**: Authenticated user `u1` running unconstrained `list` on `/orders` without `where('userId', '==', 'u1')` -> `PERMISSION_DENIED`.
12. **Resource Poisoning via Oversized ID**: Creating `/orders/<1500-char-id>` or injecting > 2000 char string into `title` -> `PERMISSION_DENIED`.
