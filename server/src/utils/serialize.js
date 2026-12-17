// Response shapes from docs/API_DOCUMENTATION.md §1 "Shared response shapes".
const { isOpenNow } = require('./time');

const str = (v) => (v === undefined || v === null ? v : v.toString());

function address(a) {
  if (!a) return a;
  return {
    id: str(a._id),
    label: a.label,
    city: a.city,
    district: a.district,
    street: a.street,
    landmark: a.landmark,
    notes: a.notes,
    isDefault: Boolean(a.isDefault),
  };
}

function user(u) {
  const out = {
    id: str(u._id),
    name: u.name,
    phone: u.phone,
    email: u.email || undefined,
    role: u.role,
    createdAt: u.createdAt,
  };
  if (u.role === 'admin') out.restaurant = str(u.restaurant?._id || u.restaurant);
  else out.addresses = (u.addresses || []).map(address);
  return out;
}

function restaurantSummary(r, now = new Date()) {
  const f = r.fulfillment || {};
  return {
    id: str(r._id),
    name: r.name,
    slug: r.slug,
    coverImageUrl: r.coverImageUrl || '',
    logoUrl: r.logoUrl || '',
    cuisines: r.cuisines || [],
    rating: { average: r.rating?.average || 0, count: r.rating?.count || 0 },
    avgPrepMinutes: f.avgPrepMinutes,
    pickupEnabled: Boolean(f.pickupEnabled),
    deliveryEnabled: Boolean(f.deliveryEnabled),
    deliveryFeeCents: f.deliveryFeeCents || 0,
    isOpenNow: isOpenNow(r, now),
    isFeatured: Boolean(r.isFeatured),
    address: { district: r.address?.district, city: r.address?.city },
  };
}

function restaurant(r, now = new Date()) {
  const f = r.fulfillment || {};
  const pm = r.paymentMethods || {};
  const wallet = (w) => ({ enabled: Boolean(w?.enabled), merchantNumber: w?.merchantNumber });
  return {
    ...restaurantSummary(r, now),
    description: r.description || '',
    phone: r.phone,
    email: r.email || undefined,
    address: {
      city: r.address?.city,
      district: r.address?.district,
      street: r.address?.street,
      landmark: r.address?.landmark,
    },
    openingHours: (r.openingHours || []).map((h) => ({
      day: h.day,
      open: h.open,
      close: h.close,
      closed: Boolean(h.closed),
    })),
    isAcceptingOrders: Boolean(r.isAcceptingOrders),
    minOrderCents: f.minOrderCents || 0,
    deliveryAreaNote: f.deliveryAreaNote || undefined,
    paymentMethods: {
      zaad: wallet(pm.zaad),
      edahab: wallet(pm.edahab),
      cash: { enabled: Boolean(pm.cash?.enabled) },
    },
    menuCategories: [...(r.menuCategories || [])]
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((c) => ({ id: str(c._id), name: c.name, sortOrder: c.sortOrder })),
  };
}

/** MenuItem. Pass restaurantName when the list mixes restaurants (popular, offers, search). */
function menuItem(m, { restaurantName } = {}) {
  const out = {
    id: str(m._id),
    restaurant: str(m.restaurant?._id || m.restaurant),
    categoryId: str(m.categoryId),
    name: m.name,
    description: m.description || '',
    priceCents: m.priceCents,
    compareAtPriceCents: m.compareAtPriceCents ?? undefined,
    imageUrl: m.imageUrl || '',
    isAvailable: Boolean(m.isAvailable),
  };
  const rName = restaurantName || (m.restaurant && m.restaurant.name);
  if (rName) out.restaurantName = rName;
  return out;
}

const isDoc = (v) => v && typeof v === 'object' && v._id;

/**
 * Payment. `restaurant` (doc) adds merchantNumber for zaad/edahab instructions.
 * `admin: true` adds attempts. `order` (doc) adds orderNumber.
 */
function payment(p, { restaurant: r, admin = false, order: o } = {}) {
  if (!isDoc(p)) return p ? { id: str(p) } : undefined;
  const out = {
    id: str(p._id),
    orderId: str(p.order?._id || p.order),
    method: p.method,
    amountCents: p.amountCents,
    currency: p.currency || 'USD',
    status: p.status,
    transactionRef: p.transactionRef || undefined,
    payerPhone: p.payerPhone || undefined,
    submittedAt: p.submittedAt || undefined,
    reviewedAt: p.reviewedAt || undefined,
    refundedAt: p.refundedAt || undefined,
    rejectionReason: p.rejectionReason || undefined,
    // True when the customer pays inside the app (SifaloPay) instead of sending a reference.
    payInApp: require('../services/payment/walletCharge').inApp(p),
    createdAt: p.createdAt,
  };
  const orderDoc = o || (isDoc(p.order) ? p.order : null);
  if (orderDoc && orderDoc.orderNumber) out.orderNumber = orderDoc.orderNumber;
  if (r && (p.method === 'zaad' || p.method === 'edahab')) {
    out.merchantNumber = r.paymentMethods?.[p.method]?.merchantNumber || undefined;
  }
  if (admin) {
    out.reviewNote = p.reviewNote || undefined;
    out.attempts = (p.attempts || []).map((a) => ({
      transactionRef: a.transactionRef,
      payerPhone: a.payerPhone,
      submittedAt: a.submittedAt,
      result: a.result,
      reason: a.reason || undefined,
    }));
  }
  return out;
}

/**
 * Order. Expects `restaurant` and `payment` populated (ids also work, with less detail).
 * Options: admin (adds customer + payment attempts), summary (drops statusHistory).
 */
function order(o, { admin = false, summary = false } = {}) {
  const r = isDoc(o.restaurant) ? o.restaurant : null;
  const out = {
    id: str(o._id),
    orderNumber: o.orderNumber,
    restaurant: r
      ? { id: str(r._id), name: r.name, phone: r.phone, logoUrl: r.logoUrl || '' }
      : { id: str(o.restaurant) },
    items: (o.items || []).map((i) => ({
      menuItem: str(i.menuItem),
      name: i.name,
      imageUrl: i.imageUrl || '',
      unitPriceCents: i.unitPriceCents,
      quantity: i.quantity,
      specialInstructions: i.specialInstructions || '',
      lineTotalCents: i.lineTotalCents,
    })),
    subtotalCents: o.subtotalCents,
    deliveryFeeCents: o.deliveryFeeCents || 0,
    totalCents: o.totalCents,
    fulfillmentType: o.fulfillmentType,
    deliveryAddress: o.deliveryAddress
      ? {
          label: o.deliveryAddress.label,
          city: o.deliveryAddress.city,
          district: o.deliveryAddress.district,
          street: o.deliveryAddress.street || undefined,
          landmark: o.deliveryAddress.landmark,
          notes: o.deliveryAddress.notes || undefined,
        }
      : undefined,
    contact: { name: o.contact?.name, phone: o.contact?.phone },
    customerNote: o.customerNote || undefined,
    status: o.status,
    estimatedReadyAt: o.estimatedReadyAt || undefined,
    rejectionReason: o.rejectionReason || undefined,
    cancellationReason: o.cancellationReason || undefined,
    paymentMethod: o.paymentMethod,
    paymentStatus: o.paymentStatus,
    payment: payment(o.payment, { restaurant: r, admin }),
    rating: o.rating ?? undefined,
    createdAt: o.createdAt,
    completedAt: o.completedAt || undefined,
  };
  if (!summary) {
    out.statusHistory = (o.statusHistory || []).map((h) => ({
      status: h.status,
      at: h.at,
      byRole: h.byRole,
      note: h.note || undefined,
    }));
  }
  if (admin) {
    const c = isDoc(o.customer) ? o.customer : null;
    out.customer = c ? { id: str(c._id), name: c.name, phone: c.phone } : { id: str(o.customer) };
  }
  return out;
}

/** Populate paths order() needs. Use: Order.find(q).populate(ORDER_POPULATE) */
const ORDER_POPULATE = [
  { path: 'restaurant', select: 'name phone logoUrl paymentMethods' },
  { path: 'payment' },
];
const ADMIN_ORDER_POPULATE = [...ORDER_POPULATE, { path: 'customer', select: 'name phone' }];

module.exports = {
  str,
  address,
  user,
  restaurantSummary,
  restaurant,
  menuItem,
  payment,
  order,
  ORDER_POPULATE,
  ADMIN_ORDER_POPULATE,
};
