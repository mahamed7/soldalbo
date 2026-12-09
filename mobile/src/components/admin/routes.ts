// Admin screen addresses. The group segments are kept on purpose: the customer portal may use the
// same short paths, and "(admin)" makes every link land in the admin portal. Admin URLs are also
// unique (/order-queue, /account) so a short link can never open the wrong portal.
export const adminRoutes = {
  dashboard: '/(admin)/(tabs)/dashboard',
  orders: '/(admin)/(tabs)/order-queue',
  menu: '/(admin)/(tabs)/menu',
  more: '/(admin)/(tabs)/more',
  order: (id: string) => `/(admin)/orders/${id}`,
  newMenuItem: '/(admin)/menu/new',
  menuItem: (id: string) => `/(admin)/menu/${id}`,
  categories: '/(admin)/menu/categories',
  payments: '/(admin)/payments',
  payment: (id: string) => `/(admin)/payments/${id}`,
  restaurant: '/(admin)/restaurant',
  customers: '/(admin)/customers',
  customer: (id: string) => `/(admin)/customers/${id}`,
  profile: '/(admin)/account',
} as const;
