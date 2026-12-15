import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  writeBatch,
  query,
  orderBy,
} from 'firebase/firestore';
import { INITIAL_PRODUCTS } from '../data/initialProducts';
import { sortProductsByAisle } from '../utils/catalogOrder';
import { sound } from './sound';
import { getFirestoreDb, isFirebaseConfigured } from './firebase';

const STORAGE_KEYS = {
  PRODUCTS: 'gomart_products_v1',
  ORDERS: 'gomart_orders_v1',
  CART: 'gomart_cart_v1',
  USER: 'gomart_user_v1',
  CUSTOMERS: 'gomart_customers_v1',
  RIDERS: 'gomart_riders_v1',
  RIDER_SESSION: 'gomart_rider_session_v1',
  STORE_PICKUP: 'gomart_store_pickup_v1',
  PARTNER_SHOPS: 'gomart_partner_shops_v1',
  TECHNICIANS: 'gomart_technicians_v1',
  TECH_SESSION: 'gomart_tech_session_v1',
  SERVICE_BOOKINGS: 'gomart_service_bookings_v1',
  LOCATION: 'gomart_location_v1',
};

export const DEFAULT_STORE_PICKUP = {
  id: 'shop-gomart-hq',
  name: 'Go Mart Express Hub (Colombo 03)',
  lat: 6.9271,
  lng: 79.8612,
  formattedAddress: 'No. 145, Galle Road, Colombo 03, Sri Lanka',
  phone: '+94 11 234 5678',
};

export const DEFAULT_PARTNER_SHOPS = [
  DEFAULT_STORE_PICKUP,
  {
    id: 'shop-foodcity-cmb03',
    name: 'Cargills Food City - Colombo 03',
    lat: 6.9061,
    lng: 79.8529,
    formattedAddress: 'No. 40, Duplication Road, Colombo 03',
    phone: '+94 11 244 0000',
  },
  {
    id: 'shop-keells-rajagiriya',
    name: 'Keells Super - Rajagiriya',
    lat: 6.9096,
    lng: 79.895,
    formattedAddress: 'Parliament Road, Rajagiriya',
    phone: '+94 11 286 7000',
  },
  {
    id: 'shop-arpico-hydepark',
    name: 'Arpico Supercentre - Hyde Park',
    lat: 6.9189,
    lng: 79.8595,
    formattedAddress: 'No. 69, Hyde Park Corner, Colombo 02',
    phone: '+94 11 268 8800',
  },
  {
    id: 'shop-laugfs-nugegoda',
    name: 'LAUGFS Super - Nugegoda',
    lat: 6.8649,
    lng: 79.8997,
    formattedAddress: 'Stanley Thilakaratne Mawatha, Nugegoda',
    phone: '+94 11 282 1100',
  },
];

// Seed sample orders if none exist
const SEED_ORDERS = [
  {
    id: 'GM-8921',
    createdAt: new Date(Date.now() - 1000 * 60 * 35).toISOString(),
    customer: {
      name: 'Nimal Perera',
      phone: '+94 77 234 5678',
      email: 'nimal.perera@gmail.com',
    },
    location: {
      lat: 6.9056,
      lng: 79.8519,
      formattedAddress: 'No. 42, Bagatalle Road, Colombo 03',
      houseNo: 'Flat 4B, Emerald Court',
      landmark: 'Near British Council & Mahanama College',
      notes: 'Please ring the bell twice, gate will open automatically',
      city: 'Colombo 03',
    },
    items: [
      {
        id: 'p-1',
        name: 'Keeri Samba Rice (Premium)',
        price: 390,
        unit: '1 kg pack',
        quantity: 2,
        image: './products/p-1.jpg',
      },
      {
        id: 'p-5',
        name: 'Mysore Red Dhal (Parippu)',
        price: 380,
        unit: '1 kg pack',
        quantity: 2,
        image: './products/p-5.jpg',
      },
      {
        id: 'p-44',
        name: 'Anchor Full Cream Milk Powder',
        price: 1080,
        unit: '400 g foil pack',
        quantity: 1,
        image: './products/p-44.jpg',
      },
    ],
    subtotal: 2240,
    deliveryFee: 250,
    discount: 0,
    grandTotal: 2490,
    paymentMethod: 'Cash on Delivery (COD)',
    paymentStatus: 'Pending',
    orderStatus: 'Packing',
    riderNotes: 'Assigned to Rider Kamal',
  },
  {
    id: 'GM-8922',
    createdAt: new Date(Date.now() - 1000 * 60 * 12).toISOString(),
    customer: {
      name: 'Dr. Sanduni Jayawardena',
      phone: '+94 71 890 1234',
      email: 'sanduni.j@yahoo.com',
    },
    location: {
      lat: 6.9147,
      lng: 79.8824,
      formattedAddress: 'No. 18, Castle Street, Rajagiriya, Colombo',
      houseNo: 'No. 18/A',
      landmark: 'Opposite Castle Hospital & Municipal Grounds',
      notes: 'Leave at security desk if in conference',
      city: 'Rajagiriya',
    },
    items: [
      {
        id: 'p-38',
        name: 'Fresh Farm Chicken (Curry Cut)',
        price: 1390,
        unit: '1 kg pack',
        quantity: 1,
        image: './products/p-38.jpg',
      },
      {
        id: 'p-40',
        name: 'Fresh Farm Brown Eggs',
        price: 490,
        unit: '10 eggs pack',
        quantity: 1,
        image: './products/p-40.jpg',
      },
    ],
    subtotal: 1880,
    deliveryFee: 250,
    discount: 0,
    grandTotal: 2130,
    paymentMethod: 'Bank Transfer / Card',
    paymentStatus: 'Verified (Slip Attached)',
    orderStatus: 'Out for Delivery',
    riderNotes: 'Rider en route via Baseline Road',
  },
];

// Broadcast channel for instantaneous cross-tab events on same device
let broadcast = null;
if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
  try {
    broadcast = new BroadcastChannel('gomart_realtime_channel');
  } catch {
    // BroadcastChannel unsupported
  }
}

const localListeners = new Set();

let currentDbVersion = 0;
let backendAvailable = null; // null = unknown, true = dev middleware active, false = static host
let cloudStatus = isFirebaseConfigured() ? 'connecting' : 'unconfigured';
let cloudSeedAttempted = false;
let cloudOrdersSeedAttempted = false;

// Hash password using Web Crypto SHA-256 (with safe fallback on non-HTTPS local LAN)
async function hashPassword(password) {
  const input = `gomart_sl_salt:${String(password)}`;
  if (typeof window !== 'undefined' && window.crypto?.subtle) {
    try {
      const encoded = new TextEncoder().encode(input);
      const hashBuffer = await window.crypto.subtle.digest('SHA-256', encoded);
      return Array.from(new Uint8Array(hashBuffer))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    } catch {
      // fallback below
    }
  }
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `fnv1a_${(h >>> 0).toString(16)}`;
}

function sanitizeForFirestore(value) {
  if (Array.isArray(value)) {
    return value.map(sanitizeForFirestore);
  }
  if (value && typeof value === 'object') {
    const clean = {};
    for (const [k, v] of Object.entries(value)) {
      if (v !== undefined) {
        clean[k] = sanitizeForFirestore(v);
      }
    }
    return clean;
  }
  return value;
}

function sortProducts(list) {
  return sortProductsByAisle(list);
}

function stripSensitiveUserFields(customer) {
  if (!customer) return null;
  const { passwordHash: _ignored, ...safeProfile } = customer;
  return safeProfile;
}

export const DataStore = {
  getSyncMode() {
    if (isFirebaseConfigured()) {
      return {
        mode: 'firebase',
        status: cloudStatus,
        label:
          cloudStatus === 'connected'
            ? 'Firebase Cloud Live Sync'
            : cloudStatus === 'error'
            ? 'Firebase Connection Error'
            : 'Connecting Firebase...',
      };
    }
    if (backendAvailable === true) {
      return {
        mode: 'local-api',
        status: 'connected',
        label: 'Local Wi-Fi Sync Active',
      };
    }
    return {
      mode: 'local-only',
      status: 'unconfigured',
      label: 'Local Device Mode',
    };
  },

  // --- PRODUCTS ---
  getProducts() {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.PRODUCTS);
      if (data) {
        const parsed = JSON.parse(data);
        if (parsed.length > 0) {
          return sortProducts(
            parsed.map((p) =>
              typeof p.image === 'string' && p.image.startsWith('/products/')
                ? { ...p, image: `.${p.image}` }
                : p
            )
          );
        }
      }
    } catch {
      // ignore storage errors
    }
    const sortedInitial = sortProducts(INITIAL_PRODUCTS);
    localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(sortedInitial));
    return sortedInitial;
  },

  saveProducts(products) {
    localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(products));
    this.broadcastEvent({ type: 'PRODUCTS_UPDATED', payload: products });
  },

  updateProductStock(productId, inStock, count = null) {
    const products = this.getProducts().map((p) => {
      if (p.id === productId) {
        return {
          ...p,
          inStock,
          stockCount: count !== null ? count : inStock ? p.stockCount || 10 : 0,
        };
      }
      return p;
    });
    const updatedProduct = products.find((p) => p.id === productId);
    this.saveProducts(products);
    this.apiPost('/api/products', updatedProduct);
    if (updatedProduct) this.cloudSetProduct(updatedProduct);
    return products;
  },

  updateProductPrice(productId, newPrice) {
    const numPrice = Number(newPrice);
    if (isNaN(numPrice) || numPrice < 0) return this.getProducts();

    const products = this.getProducts().map((p) => {
      if (p.id === productId) {
        const oldPrice = p.price;
        return {
          ...p,
          price: numPrice,
          oldPrice: oldPrice !== numPrice ? oldPrice : p.oldPrice,
          lastPriceUpdated: new Date().toISOString(),
        };
      }
      return p;
    });
    const updatedProduct = products.find((p) => p.id === productId);
    this.saveProducts(products);
    this.apiPost('/api/products/price', { productId, price: numPrice });
    if (updatedProduct) this.cloudSetProduct(updatedProduct);
    return products;
  },

  bulkUpdatePrices(priceMap, discountMap = {}) {
    const changedProducts = [];
    const products = this.getProducts().map((p) => {
      let updated = { ...p };
      let changed = false;
      if (priceMap && priceMap[p.id] !== undefined && priceMap[p.id] !== '' && !isNaN(Number(priceMap[p.id]))) {
        const numPrice = Number(priceMap[p.id]);
        if (p.price !== numPrice) {
          updated.oldPrice = p.price;
          updated.lastPriceUpdated = new Date().toISOString();
          updated.price = numPrice;
          changed = true;
        }
      }
      if (discountMap && discountMap[p.id] !== undefined && discountMap[p.id] !== '' && !isNaN(Number(discountMap[p.id]))) {
        const disc = Math.max(0, Math.min(99, Number(discountMap[p.id])));
        if (p.discountPercent !== disc) {
          updated.discountPercent = disc;
          changed = true;
        }
      }
      if (changed) changedProducts.push(updated);
      return updated;
    });
    this.saveProducts(products);
    this.apiPost('/api/products/bulk-prices', { priceMap, discountMap });
    if (changedProducts.length > 0) this.cloudBatchSetProducts(changedProducts);
    return products;
  },

  updateProductDiscount(productId, discountPercent) {
    const numDiscount = Math.max(0, Math.min(99, Number(discountPercent) || 0));
    const products = this.getProducts().map((p) => {
      if (p.id === productId) {
        return {
          ...p,
          discountPercent: numDiscount,
        };
      }
      return p;
    });
    const updatedProduct = products.find((p) => p.id === productId);
    this.saveProducts(products);
    this.apiPost('/api/products/discount', { productId, discountPercent: numDiscount });
    if (updatedProduct) this.cloudSetProduct(updatedProduct);
    return products;
  },

  saveOrUpdateProduct(product) {
    const products = this.getProducts();
    const index = products.findIndex((p) => p.id === product.id);
    let updated;
    let targetProduct;
    if (index >= 0) {
      updated = [...products];
      targetProduct = { ...updated[index], ...product };
      updated[index] = targetProduct;
    } else {
      targetProduct = {
        ...product,
        id: product.id || `p-${Date.now()}`,
        inStock: product.inStock !== false,
        stockCount: Number(product.stockCount) || 20,
        sortOrder: -Date.now(),
      };
      updated = [targetProduct, ...products];
    }
    this.saveProducts(updated);
    this.apiPost('/api/products', targetProduct);
    this.cloudSetProduct(targetProduct);
    return updated;
  },

  deleteProduct(productId) {
    const products = this.getProducts().filter((p) => p.id !== productId);
    this.saveProducts(products);
    this.apiPost('/api/products/delete', { productId });
    this.cloudDeleteProduct(productId);
    return products;
  },

  // --- ORDERS ---
  getOrders() {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.ORDERS);
      if (data !== null) {
        const parsed = JSON.parse(data);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(SEED_ORDERS));
    return SEED_ORDERS;
  },

  saveOrders(orders) {
    localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(orders));
  },

  createOrder(orderData) {
    const orders = this.getOrders();
    const newOrder = {
      ...orderData,
      id: `GM-${Math.floor(1000 + Math.random() * 9000)}`,
      createdAt: new Date().toISOString(),
      orderStatus: 'Pending',
      deliveryStage: 'new_ping',
      pickupLocation: orderData.pickupLocation || this.getStorePickup(),
    };
    const updated = [newOrder, ...orders];
    this.saveOrders(updated);

    this.broadcastEvent({ type: 'NEW_ORDER', payload: newOrder });
    sound.playSuccessChime();

    this.apiPost('/api/orders', newOrder);
    this.cloudCreateOrder(newOrder);
    return newOrder;
  },

  updateOrderStatus(orderId, newStatus, riderNotes = '', assignedRider = null, extraFields = {}) {
    const orders = this.getOrders();
    let updatedOrder = null;
    const updatedAt = new Date().toISOString();
    const updated = orders.map((o) => {
      if (o.id === orderId) {
        updatedOrder = {
          ...o,
          ...extraFields,
          orderStatus: newStatus,
          riderNotes: riderNotes || o.riderNotes || '',
          assignedRider: assignedRider !== null ? assignedRider : o.assignedRider || null,
          updatedAt,
        };
        return updatedOrder;
      }
      return o;
    });

    this.saveOrders(updated);
    if (updatedOrder) {
      this.broadcastEvent({ type: 'ORDER_STATUS_CHANGED', payload: updatedOrder });
      this.cloudUpdateOrderFields(orderId, {
        orderStatus: newStatus,
        riderNotes: updatedOrder.riderNotes,
        assignedRider: updatedOrder.assignedRider,
        deliveryStage: updatedOrder.deliveryStage,
        pickupLocation: updatedOrder.pickupLocation,
        handoverNote: updatedOrder.handoverNote,
        declinedByRiders: updatedOrder.declinedByRiders,
        updatedAt,
      });
    }
    this.apiPost('/api/orders/status', { orderId, status: newStatus, riderNotes });
    return updated;
  },

  updateOrderFields(orderId, fields) {
    const orders = this.getOrders();
    let updatedOrder = null;
    const updatedAt = new Date().toISOString();
    const updated = orders.map((o) => {
      if (o.id === orderId) {
        updatedOrder = {
          ...o,
          ...fields,
          updatedAt,
        };
        return updatedOrder;
      }
      return o;
    });

    this.saveOrders(updated);
    if (updatedOrder) {
      this.broadcastEvent({ type: 'ORDER_STATUS_CHANGED', payload: updatedOrder });
      this.cloudUpdateOrderFields(orderId, { ...fields, updatedAt });
    }
    return updated;
  },

  async deleteOrder(orderId) {
    if (!orderId) return this.getOrders();
    const updated = this.getOrders().filter((o) => o.id !== orderId);
    this.saveOrders(updated);
    this.broadcastEvent({ type: 'ORDERS_SYNCED', payload: updated });

    const db = getFirestoreDb();
    if (db) {
      try {
        await deleteDoc(doc(db, 'orders', orderId));
      } catch (err) {
        console.warn('Firestore order delete failed:', err);
      }
    }
    return updated;
  },

  // --- CART ---
  getCart() {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.CART);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  },

  saveCart(cart) {
    localStorage.setItem(STORAGE_KEYS.CART, JSON.stringify(cart));
    this.broadcastEvent({ type: 'CART_UPDATED', payload: cart });
  },

  clearCart() {
    localStorage.removeItem(STORAGE_KEYS.CART);
    this.broadcastEvent({ type: 'CART_UPDATED', payload: [] });
  },

  // --- CUSTOMER ACCOUNTS & AUTHENTICATION ---
  getUser() {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.USER);
      if (data) {
        const parsed = JSON.parse(data);
        if (parsed && parsed.username) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return null;
  },

  saveUser(user) {
    if (!user) {
      localStorage.removeItem(STORAGE_KEYS.USER);
      this.broadcastEvent({ type: 'USER_UPDATED', payload: null });
      return null;
    }
    const safeUser = stripSensitiveUserFields(user);
    localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(safeUser));
    this.broadcastEvent({ type: 'USER_UPDATED', payload: safeUser });
    return safeUser;
  },

  getCustomers() {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.CUSTOMERS);
      if (data) return JSON.parse(data);
    } catch {
      // ignore storage errors
    }
    return [];
  },

  saveCustomersCache(list) {
    localStorage.setItem(STORAGE_KEYS.CUSTOMERS, JSON.stringify(list));
  },

  async registerCustomer(form) {
    const username = String(form.username || '').trim().toLowerCase().replace(/\s+/g, '');
    if (!username || username.length < 3) {
      throw new Error('Username must be at least 3 characters (no spaces).');
    }
    if (!form.password || form.password.length < 4) {
      throw new Error('Password must be at least 4 characters.');
    }
    if (!form.name?.trim() || !form.phone?.trim() || !form.streetAddress?.trim() || !form.city?.trim()) {
      throw new Error('Please fill in all required customer and delivery address details.');
    }

    const passwordHash = await hashPassword(form.password);
    const localCustomers = this.getCustomers();
    if (localCustomers.some((c) => c.username === username)) {
      throw new Error(`Username "@${username}" is already taken. Please log in or choose another username.`);
    }

    const db = getFirestoreDb();
    if (db) {
      try {
        const existingSnap = await getDoc(doc(db, 'customers', username));
        if (existingSnap.exists()) {
          throw new Error(`Username "@${username}" is already registered. Please sign in with your password.`);
        }
      } catch (err) {
        if (err.message?.includes('already registered')) throw err;
        console.warn('Firestore customer check skipped:', err);
      }
    }

    const fullAddressLine = [form.houseNo?.trim(), form.streetAddress?.trim(), form.city?.trim()]
      .filter(Boolean)
      .join(', ');

    const newCustomer = {
      id: `cust-${username}`,
      username,
      name: form.name.trim(),
      phone: form.phone.trim(),
      altPhone: (form.altPhone || '').trim(),
      email: (form.email || '').trim(),
      houseNo: (form.houseNo || '').trim(),
      streetAddress: form.streetAddress.trim(),
      city: form.city.trim(),
      landmark: (form.landmark || '').trim(),
      deliveryNotes: (form.deliveryNotes || '').trim(),
      fullAddress: fullAddressLine,
      passwordHash,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    if (db) {
      await setDoc(doc(db, 'customers', username), sanitizeForFirestore(newCustomer));
    }

    const updatedCustomers = [newCustomer, ...localCustomers.filter((c) => c.username !== username)];
    this.saveCustomersCache(updatedCustomers);
    this.broadcastEvent({ type: 'CUSTOMERS_SYNCED', payload: updatedCustomers.map(stripSensitiveUserFields) }, true);

    const safeSession = this.saveUser(newCustomer);
    this.applyCustomerDetailsToLocation(safeSession);
    return safeSession;
  },

  async loginCustomer(identifier, password) {
    const cleanId = String(identifier || '').trim().toLowerCase();
    if (!cleanId || !password) {
      throw new Error('Please enter both username and password.');
    }

    const inputHash = await hashPassword(password);
    let matchedCustomer = null;

    // 1. Check Firestore first (cloud source of truth across devices)
    const db = getFirestoreDb();
    if (db) {
      try {
        const directSnap = await getDoc(doc(db, 'customers', cleanId.replace(/\s+/g, '')));
        if (directSnap.exists()) {
          matchedCustomer = { ...directSnap.data(), id: directSnap.id };
        } else {
          const allSnap = await getDocs(collection(db, 'customers'));
          allSnap.forEach((d) => {
            const c = d.data();
            if (
              c.username === cleanId ||
              (c.phone && c.phone.replace(/\s+/g, '').toLowerCase() === cleanId.replace(/\s+/g, '')) ||
              (c.email && c.email.toLowerCase() === cleanId)
            ) {
              matchedCustomer = { ...c, id: d.id };
            }
          });
        }
      } catch (err) {
        console.warn('Firestore login lookup fallback to local:', err);
      }
    }

    // 2. Fallback to local customer cache
    if (!matchedCustomer) {
      const localCustomers = this.getCustomers();
      matchedCustomer = localCustomers.find(
        (c) =>
          c.username === cleanId ||
          (c.phone && c.phone.replace(/\s+/g, '').toLowerCase() === cleanId.replace(/\s+/g, '')) ||
          (c.email && c.email.toLowerCase() === cleanId)
      );
    }

    if (!matchedCustomer) {
      throw new Error('Account not found. Please check your username or register as a new customer.');
    }

    if (matchedCustomer.passwordHash !== inputHash) {
      throw new Error('Incorrect password. Please try again.');
    }

    // Update lastLogin in Firestore silently
    if (db) {
      try {
        await updateDoc(doc(db, 'customers', matchedCustomer.username), {
          lastLoginAt: new Date().toISOString(),
        });
      } catch {
        // ignore non-critical timestamp update
      }
    }

    const safeSession = this.saveUser(matchedCustomer);
    this.applyCustomerDetailsToLocation(safeSession);
    return safeSession;
  },

  async updateCustomerProfile(updates) {
    const current = this.getUser();
    if (!current?.username) return null;

    const merged = {
      ...current,
      ...updates,
      fullAddress: [updates.houseNo ?? current.houseNo, updates.streetAddress ?? current.streetAddress, updates.city ?? current.city]
        .filter(Boolean)
        .join(', '),
      updatedAt: new Date().toISOString(),
    };

    const db = getFirestoreDb();
    if (db) {
      try {
        await setDoc(doc(db, 'customers', current.username), sanitizeForFirestore(merged), { merge: true });
      } catch (err) {
        console.warn('Firestore customer profile update failed:', err);
      }
    }

    const localCustomers = this.getCustomers().map((c) =>
      c.username === current.username ? { ...c, ...merged } : c
    );
    this.saveCustomersCache(localCustomers);
    const safeSession = this.saveUser(merged);
    this.applyCustomerDetailsToLocation(safeSession);
    return safeSession;
  },

  logoutCustomer() {
    this.saveUser(null);
  },

  // --- PICKME-STYLE RIDER ACCOUNTS, VERIFICATION & STORE PICKUP ---
  getRiderSession() {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.RIDER_SESSION);
      if (data) {
        const parsed = JSON.parse(data);
        if (parsed && parsed.username) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return null;
  },

  saveRiderSession(rider) {
    if (!rider) {
      localStorage.removeItem(STORAGE_KEYS.RIDER_SESSION);
      this.broadcastEvent({ type: 'RIDER_SESSION_UPDATED', payload: null });
      return null;
    }
    const safeRider = stripSensitiveUserFields(rider);
    localStorage.setItem(STORAGE_KEYS.RIDER_SESSION, JSON.stringify(safeRider));
    this.broadcastEvent({ type: 'RIDER_SESSION_UPDATED', payload: safeRider });
    return safeRider;
  },

  getRiders() {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.RIDERS);
      if (data) return JSON.parse(data);
    } catch {
      // ignore storage errors
    }
    return [];
  },

  saveRidersCache(list) {
    localStorage.setItem(STORAGE_KEYS.RIDERS, JSON.stringify(list));
  },

  async registerRider(form) {
    const username = String(form.username || '').trim().toLowerCase().replace(/\s+/g, '');
    if (!username || username.length < 3) {
      throw new Error('Rider Username must be at least 3 characters (no spaces).');
    }
    if (!form.password || form.password.length < 4) {
      throw new Error('Password must be at least 4 characters.');
    }
    if (!form.fullName?.trim() || !form.phone?.trim() || !form.nicNumber?.trim()) {
      throw new Error('Full Name, Mobile Number, and NIC Number are required.');
    }
    if (!form.vehicleType?.trim() || !form.vehicleBrandModel?.trim()) {
      throw new Error('Please select your vehicle type and model.');
    }
    if (form.vehicleType !== 'Bicycle / E-Bike' && (!form.licenseNumber?.trim() || !form.vehiclePlateNumber?.trim())) {
      throw new Error('Driving License Number and Vehicle Plate Number are required.');
    }

    const passwordHash = await hashPassword(form.password);
    const localRiders = this.getRiders();
    if (localRiders.some((r) => r.username === username)) {
      throw new Error(`Rider ID "@${username}" already exists. Please sign in or choose another username.`);
    }

    const db = getFirestoreDb();
    if (db) {
      try {
        const existingSnap = await getDoc(doc(db, 'riders', username));
        if (existingSnap.exists()) {
          throw new Error(`Rider ID "@${username}" is already registered. Please sign in with your password.`);
        }
      } catch (err) {
        if (err.message?.includes('already registered')) throw err;
        console.warn('Firestore rider lookup skipped:', err);
      }
    }

    const now = new Date().toISOString();
    const riderIdCode = `GM-R${Math.floor(1000 + Math.random() * 9000)}`;

    const newRider = {
      id: `rider-${username}`,
      riderCode: riderIdCode,
      username,
      fullName: form.fullName.trim(),
      phone: form.phone.trim(),
      emergencyContactName: (form.emergencyContactName || '').trim(),
      emergencyContactPhone: (form.emergencyContactPhone || '').trim(),
      email: (form.email || '').trim(),
      address: (form.address || '').trim(),
      city: (form.city || '').trim(),
      operatingZone: (form.operatingZone || form.city || 'Colombo').trim(),
      nicNumber: form.nicNumber.trim().toUpperCase(),
      licenseNumber: (form.licenseNumber || 'N/A').trim().toUpperCase(),
      licenseExpiry: form.licenseExpiry || '',
      vehicleType: form.vehicleType,
      vehicleBrandModel: form.vehicleBrandModel.trim(),
      vehiclePlateNumber: (form.vehiclePlateNumber || 'N/A').trim().toUpperCase(),
      vehicleColor: (form.vehicleColor || '').trim(),
      bankName: (form.bankName || '').trim(),
      bankBranch: (form.bankBranch || '').trim(),
      accountHolderName: (form.accountHolderName || form.fullName).trim(),
      accountNumber: (form.accountNumber || '').trim(),
      profilePhoto: form.profilePhoto || '',
      nicFrontPhoto: form.nicFrontPhoto || '',
      nicBackPhoto: form.nicBackPhoto || '',
      licensePhoto: form.licensePhoto || '',
      vehiclePhoto: form.vehiclePhoto || '',
      revenueLicensePhoto: form.revenueLicensePhoto || '',
      verificationStatus: 'Approved', // Active right away; Admin can review docs & Verify / Suspend anytime
      isOnline: true,
      rating: 5.0,
      completedDeliveries: 0,
      passwordHash,
      createdAt: now,
      updatedAt: now,
      lastLoginAt: now,
    };

    if (db) {
      await setDoc(doc(db, 'riders', username), sanitizeForFirestore(newRider));
    }

    const updatedRiders = [newRider, ...localRiders.filter((r) => r.username !== username)];
    this.saveRidersCache(updatedRiders);
    this.broadcastEvent({ type: 'RIDERS_SYNCED', payload: updatedRiders.map(stripSensitiveUserFields) }, true);

    return this.saveRiderSession(newRider);
  },

  async loginRider(identifier, password) {
    const cleanId = String(identifier || '').trim().toLowerCase();
    if (!cleanId || !password) {
      throw new Error('Please enter your Rider Username / Phone / NIC and Password.');
    }

    const inputHash = await hashPassword(password);
    let matchedRider = null;

    const db = getFirestoreDb();
    if (db) {
      try {
        const directSnap = await getDoc(doc(db, 'riders', cleanId.replace(/\s+/g, '')));
        if (directSnap.exists()) {
          matchedRider = { ...directSnap.data(), id: directSnap.id };
        } else {
          const allSnap = await getDocs(collection(db, 'riders'));
          allSnap.forEach((d) => {
            const r = d.data();
            if (
              r.username === cleanId ||
              (r.phone && r.phone.replace(/\s+/g, '').toLowerCase() === cleanId.replace(/\s+/g, '')) ||
              (r.nicNumber && r.nicNumber.toLowerCase() === cleanId) ||
              (r.email && r.email.toLowerCase() === cleanId)
            ) {
              matchedRider = { ...r, id: d.id };
            }
          });
        }
      } catch (err) {
        console.warn('Firestore rider login lookup fallback to local:', err);
      }
    }

    if (!matchedRider) {
      const localRiders = this.getRiders();
      matchedRider = localRiders.find(
        (r) =>
          r.username === cleanId ||
          (r.phone && r.phone.replace(/\s+/g, '').toLowerCase() === cleanId.replace(/\s+/g, '')) ||
          (r.nicNumber && r.nicNumber.toLowerCase() === cleanId) ||
          (r.email && r.email.toLowerCase() === cleanId)
      );
    }

    if (!matchedRider) {
      throw new Error('Rider account not found. Please check your details or register as a new rider.');
    }

    if (matchedRider.passwordHash !== inputHash) {
      throw new Error('Incorrect password. Please try again.');
    }

    const now = new Date().toISOString();
    matchedRider = { ...matchedRider, lastLoginAt: now };

    if (db) {
      try {
        await updateDoc(doc(db, 'riders', matchedRider.username), { lastLoginAt: now });
      } catch {
        // ignore non-critical timestamp update
      }
    }

    return this.saveRiderSession(matchedRider);
  },

  async updateRiderProfile(updates) {
    const current = this.getRiderSession();
    if (!current?.username) return null;

    const merged = {
      ...current,
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    const db = getFirestoreDb();
    if (db) {
      try {
        await setDoc(doc(db, 'riders', current.username), sanitizeForFirestore(merged), { merge: true });
      } catch (err) {
        console.warn('Firestore rider update failed:', err);
      }
    }

    const localRiders = this.getRiders().map((r) =>
      r.username === current.username ? { ...r, ...merged } : r
    );
    this.saveRidersCache(localRiders);
    this.broadcastEvent({ type: 'RIDERS_SYNCED', payload: localRiders.map(stripSensitiveUserFields) }, true);
    return this.saveRiderSession(merged);
  },

  async adminUpdateRiderStatus(username, verificationStatus) {
    if (!username) return this.getRiders();
    const now = new Date().toISOString();
    const db = getFirestoreDb();
    if (db) {
      try {
        await updateDoc(doc(db, 'riders', username), {
          verificationStatus,
          isOnline: verificationStatus === 'Suspended' ? false : undefined,
          updatedAt: now,
        });
      } catch (err) {
        console.warn('Firestore admin rider status update failed:', err);
      }
    }

    const updatedRiders = this.getRiders().map((r) =>
      r.username === username
        ? {
            ...r,
            verificationStatus,
            isOnline: verificationStatus === 'Suspended' ? false : r.isOnline,
            updatedAt: now,
          }
        : r
    );
    this.saveRidersCache(updatedRiders);
    this.broadcastEvent({ type: 'RIDERS_SYNCED', payload: updatedRiders.map(stripSensitiveUserFields) }, true);

    const activeSession = this.getRiderSession();
    if (activeSession?.username === username) {
      this.saveRiderSession({
        ...activeSession,
        verificationStatus,
        isOnline: verificationStatus === 'Suspended' ? false : activeSession.isOnline,
      });
    }
    return updatedRiders;
  },

  logoutRider() {
    this.saveRiderSession(null);
  },

  // --- STORE PICKUP HUB LOCATION ---
  getStorePickup() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.STORE_PICKUP);
      if (raw) return { ...DEFAULT_STORE_PICKUP, ...JSON.parse(raw) };
    } catch {
      // ignore storage errors
    }
    return DEFAULT_STORE_PICKUP;
  },

  async saveStorePickup(pickupData) {
    const clean = {
      ...DEFAULT_STORE_PICKUP,
      ...pickupData,
      updatedAt: new Date().toISOString(),
    };
    localStorage.setItem(STORAGE_KEYS.STORE_PICKUP, JSON.stringify(clean));
    this.broadcastEvent({ type: 'STORE_PICKUP_UPDATED', payload: clean }, true);

    const db = getFirestoreDb();
    if (db) {
      try {
        await setDoc(doc(db, 'meta', 'storeConfig'), sanitizeForFirestore(clean), { merge: true });
      } catch (err) {
        console.warn('Firestore store pickup save failed:', err);
      }
    }
    return clean;
  },

  getPartnerShops() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.PARTNER_SHOPS);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return DEFAULT_PARTNER_SHOPS;
  },

  async savePartnerShops(shops) {
    const cleanList = Array.isArray(shops) && shops.length > 0 ? shops : DEFAULT_PARTNER_SHOPS;
    localStorage.setItem(STORAGE_KEYS.PARTNER_SHOPS, JSON.stringify(cleanList));
    this.broadcastEvent({ type: 'PARTNER_SHOPS_UPDATED', payload: cleanList }, true);

    const db = getFirestoreDb();
    if (db) {
      try {
        await setDoc(
          doc(db, 'meta', 'partnerShops'),
          sanitizeForFirestore({ list: cleanList, updatedAt: new Date().toISOString() }),
          { merge: true }
        );
      } catch (err) {
        console.warn('Firestore partner shops save failed:', err);
      }
    }
    return cleanList;
  },

  // --- HOME & OFFICE SERVICE TECHNICIANS & BOOKINGS ---
  getTechnicians() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.TECHNICIANS);
      if (raw) return JSON.parse(raw);
    } catch {
      // ignore storage errors
    }
    return [];
  },

  saveTechniciansCache(list) {
    localStorage.setItem(STORAGE_KEYS.TECHNICIANS, JSON.stringify(list));
  },

  getTechnicianSession() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.TECH_SESSION);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.id) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return null;
  },

  saveTechnicianSession(tech) {
    if (!tech) {
      localStorage.removeItem(STORAGE_KEYS.TECH_SESSION);
      this.broadcastEvent({ type: 'TECH_SESSION_UPDATED', payload: null });
      return null;
    }
    const safeTech = stripSensitiveUserFields(tech);
    localStorage.setItem(STORAGE_KEYS.TECH_SESSION, JSON.stringify(safeTech));
    this.broadcastEvent({ type: 'TECH_SESSION_UPDATED', payload: safeTech });
    return safeTech;
  },

  logoutTechnician() {
    this.saveTechnicianSession(null);
  },

  async saveOrRegisterTechnician(form, { createdByAdmin = false } = {}) {
    if (!form.fullName?.trim() || !form.phone?.trim() || !form.serviceCategory) {
      throw new Error('Full Name, Phone Number, and Service Trade Category are required.');
    }
    if (!form.photo && !form.id) {
      throw new Error('Technician Photo is required so customers can recognize the technician.');
    }

    const cleanUsername = String(
      form.username || form.phone.replace(/[^0-9a-zA-Z]/g, '') || `tech${Date.now()}`
    )
      .trim()
      .toLowerCase()
      .replace(/\s+/g, '');

    if (!form.id && !createdByAdmin && (!form.password || form.password.length < 4)) {
      throw new Error('Password must be at least 4 characters for Services Panel login.');
    }

    const existingList = this.getTechnicians();
    const existingItem = form.id ? existingList.find((t) => t.id === form.id) : null;
    const techId = form.id || `tech-${cleanUsername}-${Math.floor(100 + Math.random() * 900)}`;

    const rawPassword = form.password?.trim() || (createdByAdmin && !existingItem ? '1234' : '');
    const passwordHash = rawPassword
      ? await hashPassword(rawPassword)
      : existingItem?.passwordHash || (await hashPassword('1234'));

    const now = new Date().toISOString();
    const record = {
      id: techId,
      techCode: existingItem?.techCode || form.techCode || `SV-${Math.floor(1000 + Math.random() * 9000)}`,
      username: cleanUsername,
      fullName: form.fullName.trim(),
      phone: form.phone.trim(),
      whatsappPhone: (form.whatsappPhone || form.phone).trim(),
      serviceCategory: form.serviceCategory,
      nicNumber: (form.nicNumber || '').trim().toUpperCase(),
      city: (form.city || '').trim(),
      operatingArea: (form.operatingArea || form.city || 'Colombo').trim(),
      address: (form.address || '').trim(),
      experienceYears: Number(form.experienceYears) || 1,
      visitCharge: Number(form.visitCharge) || 1000,
      specialties: Array.isArray(form.specialties) ? form.specialties : [],
      toolsNote: (form.toolsNote || '').trim(),
      bio: (form.bio || '').trim(),
      photo: form.photo || existingItem?.photo || '',
      verificationStatus: createdByAdmin
        ? form.verificationStatus || 'Approved'
        : existingItem?.verificationStatus || 'Approved',
      isAvailable: form.isAvailable !== undefined ? Boolean(form.isAvailable) : true,
      rating: existingItem?.rating || 5.0,
      completedJobs: existingItem?.completedJobs || 0,
      passwordHash,
      createdAt: existingItem?.createdAt || now,
      updatedAt: now,
    };

    const db = getFirestoreDb();
    if (db) {
      await setDoc(doc(db, 'technicians', techId), sanitizeForFirestore(record), { merge: true });
    }

    const updated = existingItem
      ? existingList.map((t) => (t.id === techId ? record : t))
      : [record, ...existingList];
    this.saveTechniciansCache(updated);
    this.broadcastEvent({ type: 'TECHNICIANS_SYNCED', payload: updated.map(stripSensitiveUserFields) }, true);

    if (!createdByAdmin) {
      this.saveTechnicianSession(record);
    }
    return stripSensitiveUserFields(record);
  },

  async loginTechnician(identifier, password) {
    const cleanId = String(identifier || '').trim().toLowerCase();
    if (!cleanId || !password) {
      throw new Error('Please enter your Username / Mobile Phone and Password.');
    }

    const inputHash = await hashPassword(password);
    let matched = null;

    const db = getFirestoreDb();
    if (db) {
      try {
        const snap = await getDocs(collection(db, 'technicians'));
        snap.forEach((d) => {
          const t = d.data();
          if (
            t.username === cleanId ||
            (t.phone && t.phone.replace(/\s+/g, '').toLowerCase() === cleanId.replace(/\s+/g, '')) ||
            (t.nicNumber && t.nicNumber.toLowerCase() === cleanId)
          ) {
            matched = { ...t, id: d.id };
          }
        });
      } catch (err) {
        console.warn('Firestore technician login lookup fallback:', err);
      }
    }

    if (!matched) {
      matched = this.getTechnicians().find(
        (t) =>
          t.username === cleanId ||
          (t.phone && t.phone.replace(/\s+/g, '').toLowerCase() === cleanId.replace(/\s+/g, '')) ||
          (t.nicNumber && t.nicNumber.toLowerCase() === cleanId)
      );
    }

    if (!matched) {
      throw new Error('Technician account not found. Please check your details or register first.');
    }

    if (matched.passwordHash && matched.passwordHash !== inputHash) {
      throw new Error('Incorrect password. Please try again.');
    }

    return this.saveTechnicianSession(matched);
  },

  async updateTechnicianFields(techId, updates) {
    if (!techId) return this.getTechnicians();
    const now = new Date().toISOString();
    const db = getFirestoreDb();
    if (db) {
      try {
        await updateDoc(doc(db, 'technicians', techId), sanitizeForFirestore({ ...updates, updatedAt: now }));
      } catch (err) {
        console.warn('Firestore technician update failed:', err);
      }
    }

    const updated = this.getTechnicians().map((t) =>
      t.id === techId ? { ...t, ...updates, updatedAt: now } : t
    );
    this.saveTechniciansCache(updated);
    this.broadcastEvent({ type: 'TECHNICIANS_SYNCED', payload: updated.map(stripSensitiveUserFields) }, true);

    const active = this.getTechnicianSession();
    if (active?.id === techId) {
      this.saveTechnicianSession({ ...active, ...updates, updatedAt: now });
    }
    return updated;
  },

  async deleteTechnician(techId) {
    if (!techId) return this.getTechnicians();
    const db = getFirestoreDb();
    if (db) {
      try {
        await deleteDoc(doc(db, 'technicians', techId));
      } catch (err) {
        console.warn('Firestore technician delete failed:', err);
      }
    }
    const updated = this.getTechnicians().filter((t) => t.id !== techId);
    this.saveTechniciansCache(updated);
    this.broadcastEvent({ type: 'TECHNICIANS_SYNCED', payload: updated.map(stripSensitiveUserFields) }, true);
    const active = this.getTechnicianSession();
    if (active?.id === techId) {
      this.logoutTechnician();
    }
    return updated;
  },

  getServiceBookings() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.SERVICE_BOOKINGS);
      if (raw) return JSON.parse(raw);
    } catch {
      // ignore storage errors
    }
    return [];
  },

  saveServiceBookingsCache(list) {
    localStorage.setItem(STORAGE_KEYS.SERVICE_BOOKINGS, JSON.stringify(list));
  },

  async createServiceBooking(payload) {
    const now = new Date().toISOString();
    const booking = {
      ...payload,
      id: `SRV-${Math.floor(1000 + Math.random() * 9000)}`,
      status: 'Pending Admin Approval', // Requires Admin access before technician heads to site
      createdAt: now,
      updatedAt: now,
    };

    const db = getFirestoreDb();
    if (db) {
      await setDoc(doc(db, 'serviceBookings', booking.id), sanitizeForFirestore(booking));
    }

    const updated = [booking, ...this.getServiceBookings()];
    this.saveServiceBookingsCache(updated);
    this.broadcastEvent({ type: 'NEW_SERVICE_BOOKING', payload: booking }, true);
    sound.playSuccessChime();
    return booking;
  },

  async updateServiceBooking(bookingId, updates) {
    if (!bookingId) return this.getServiceBookings();
    const now = new Date().toISOString();
    const cleanUpdates = { ...updates, updatedAt: now };

    const db = getFirestoreDb();
    if (db) {
      try {
        await updateDoc(doc(db, 'serviceBookings', bookingId), sanitizeForFirestore(cleanUpdates));
      } catch (err) {
        console.warn('Firestore service booking update failed:', err);
      }
    }

    const updated = this.getServiceBookings().map((b) =>
      b.id === bookingId ? { ...b, ...cleanUpdates } : b
    );
    this.saveServiceBookingsCache(updated);
    this.broadcastEvent({ type: 'SERVICE_BOOKINGS_SYNCED', payload: updated }, true);
    return updated;
  },

  applyCustomerDetailsToLocation(customer) {
    if (!customer) return;
    const currentLoc = this.getLocation();
    const updatedLoc = {
      ...currentLoc,
      houseNo: customer.houseNo || currentLoc.houseNo || '',
      landmark: customer.landmark || currentLoc.landmark || '',
      deliveryNotes: customer.deliveryNotes || currentLoc.deliveryNotes || '',
      city: customer.city || currentLoc.city || '',
      formattedAddress:
        currentLoc.formattedAddress ||
        customer.fullAddress ||
        [customer.streetAddress, customer.city].filter(Boolean).join(', '),
    };
    this.saveLocation(updatedLoc);
  },

  // --- LOCATION PERMISSION & STORED GPS ---
  getLocation() {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.LOCATION);
      if (data) return JSON.parse(data);
    } catch {
      // ignore storage errors
    }
    return {
      status: 'prompt',
      coords: null,
      formattedAddress: '',
      houseNo: '',
      landmark: '',
      deliveryNotes: '',
      city: '',
    };
  },

  saveLocation(locationState) {
    localStorage.setItem(STORAGE_KEYS.LOCATION, JSON.stringify(locationState));
    this.broadcastEvent({ type: 'LOCATION_UPDATED', payload: locationState });
  },

  // --- REAL-TIME BROADCAST SYNC ---
  broadcastEvent(event, includeCurrentTab = false) {
    if (includeCurrentTab) {
      localListeners.forEach((fn) => {
        try {
          fn(event);
        } catch {
          // ignore listener error
        }
      });
    }
    if (broadcast) {
      try {
        broadcast.postMessage(event);
      } catch {
        // ignore channel closed
      }
    }
  },

  subscribe(listener) {
    localListeners.add(listener);
    const handler = (msgEvent) => {
      listener(msgEvent.data);
    };
    if (broadcast) {
      broadcast.addEventListener('message', handler);
    }
    return () => {
      localListeners.delete(listener);
      if (broadcast) {
        broadcast.removeEventListener('message', handler);
      }
    };
  },

  // --- FIRESTORE CLOUD SYNC OPERATIONS ---
  async cloudSetProduct(product) {
    const db = getFirestoreDb();
    if (!db || !product?.id) return;
    try {
      await setDoc(doc(db, 'products', product.id), sanitizeForFirestore(product), { merge: true });
    } catch (err) {
      console.warn('Firestore product write failed:', err);
    }
  },

  async cloudBatchSetProducts(productsList) {
    const db = getFirestoreDb();
    if (!db || !productsList?.length) return;
    try {
      const batch = writeBatch(db);
      productsList.forEach((p) => {
        if (p?.id) {
          batch.set(doc(db, 'products', p.id), sanitizeForFirestore(p), { merge: true });
        }
      });
      await batch.commit();
    } catch (err) {
      console.warn('Firestore batch product update failed:', err);
    }
  },

  async cloudDeleteProduct(productId) {
    const db = getFirestoreDb();
    if (!db || !productId) return;
    try {
      await deleteDoc(doc(db, 'products', productId));
    } catch (err) {
      console.warn('Firestore product delete failed:', err);
    }
  },

  async cloudCreateOrder(order) {
    const db = getFirestoreDb();
    if (!db || !order?.id) return;
    try {
      await setDoc(doc(db, 'orders', order.id), sanitizeForFirestore(order));
    } catch (err) {
      console.warn('Firestore order create failed:', err);
    }
  },

  async cloudUpdateOrderFields(orderId, fields) {
    const db = getFirestoreDb();
    if (!db || !orderId) return;
    try {
      const clean = sanitizeForFirestore({
        ...fields,
        updatedAt: fields.updatedAt || new Date().toISOString(),
      });
      await updateDoc(doc(db, 'orders', orderId), clean);
    } catch (err) {
      console.warn('Firestore order fields update failed:', err);
    }
  },

  async cloudUpdateOrderStatus(orderId, orderStatus, riderNotes, updatedAt, assignedRider = null) {
    return this.cloudUpdateOrderFields(orderId, {
      orderStatus,
      riderNotes: riderNotes || '',
      assignedRider,
      updatedAt,
    });
  },

  initCloudSync() {
    const db = getFirestoreDb();
    if (!db) return false;

    // 1. Real-time Products Catalog Listener
    onSnapshot(
      collection(db, 'products'),
      async (snapshot) => {
        cloudStatus = 'connected';
        this.broadcastEvent({ type: 'SYNC_STATUS_CHANGED', payload: this.getSyncMode() }, true);

        if (snapshot.empty) {
          if (!cloudSeedAttempted) {
            cloudSeedAttempted = true;
            try {
              const metaRef = doc(db, 'meta', 'catalog');
              const metaSnap = await getDoc(metaRef);
              if (!metaSnap.exists()) {
                const batch = writeBatch(db);
                INITIAL_PRODUCTS.forEach((p, idx) => {
                  batch.set(doc(db, 'products', p.id), sanitizeForFirestore({ ...p, sortOrder: idx }));
                });
                batch.set(metaRef, { seededAt: new Date().toISOString(), count: INITIAL_PRODUCTS.length });
                await batch.commit();
              }
            } catch (err) {
              console.warn('Initial product cloud seed failed:', err);
            }
          }
          return;
        }

        const cloudProducts = sortProducts(snapshot.docs.map((d) => ({ ...d.data(), id: d.id })));
        localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(cloudProducts));
        this.broadcastEvent({ type: 'PRODUCTS_UPDATED', payload: cloudProducts }, true);
      },
      (err) => {
        console.warn('Firestore products listener error:', err);
        cloudStatus = 'error';
        this.broadcastEvent({ type: 'SYNC_STATUS_CHANGED', payload: this.getSyncMode() }, true);
      }
    );

    // 2. Real-time Orders Listener
    const ordersQuery = query(collection(db, 'orders'), orderBy('createdAt', 'desc'));
    onSnapshot(
      ordersQuery,
      async (snapshot) => {
        if (snapshot.empty) {
          if (!cloudOrdersSeedAttempted) {
            cloudOrdersSeedAttempted = true;
            try {
              const metaRef = doc(db, 'meta', 'orders');
              const metaSnap = await getDoc(metaRef);
              if (!metaSnap.exists()) {
                const batch = writeBatch(db);
                SEED_ORDERS.forEach((o) => {
                  batch.set(doc(db, 'orders', o.id), sanitizeForFirestore(o));
                });
                batch.set(metaRef, { seededAt: new Date().toISOString() });
                await batch.commit();
              } else {
                localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify([]));
                this.broadcastEvent({ type: 'ORDERS_SYNCED', payload: [] }, true);
              }
            } catch (err) {
              console.warn('Initial orders cloud seed failed:', err);
            }
          }
          return;
        }

        const cloudOrders = snapshot.docs.map((d) => ({ ...d.data(), id: d.id }));
        localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(cloudOrders));
        this.broadcastEvent({ type: 'ORDERS_SYNCED', payload: cloudOrders }, true);
      },
      (err) => {
        console.warn('Firestore orders listener error:', err);
      }
    );

    // 3. Real-time Registered Customers Directory Listener (for Admin & multi-device profile lookup)
    onSnapshot(
      collection(db, 'customers'),
      (snapshot) => {
        const cloudCustomers = snapshot.docs
          .map((d) => ({ ...d.data(), id: d.id }))
          .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
        this.saveCustomersCache(cloudCustomers);
        this.broadcastEvent(
          { type: 'CUSTOMERS_SYNCED', payload: cloudCustomers.map(stripSensitiveUserFields) },
          true
        );
      },
      (err) => {
        console.warn('Firestore customers listener error:', err);
      }
    );

    // 4. Real-time Registered Riders Directory Listener
    onSnapshot(
      collection(db, 'riders'),
      (snapshot) => {
        const cloudRiders = snapshot.docs
          .map((d) => ({ ...d.data(), id: d.id }))
          .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
        this.saveRidersCache(cloudRiders);
        const safeList = cloudRiders.map(stripSensitiveUserFields);
        this.broadcastEvent({ type: 'RIDERS_SYNCED', payload: safeList }, true);

        const activeSession = this.getRiderSession();
        if (activeSession?.username) {
          const freshSelf = safeList.find((r) => r.username === activeSession.username);
          if (freshSelf && freshSelf.verificationStatus !== activeSession.verificationStatus) {
            this.saveRiderSession(freshSelf);
          }
        }
      },
      (err) => {
        console.warn('Firestore riders listener error:', err);
      }
    );

    // 5. Real-time Store Pickup Hub Listener
    onSnapshot(
      doc(db, 'meta', 'storeConfig'),
      (snap) => {
        if (snap.exists()) {
          const cfg = { ...DEFAULT_STORE_PICKUP, ...snap.data() };
          localStorage.setItem(STORAGE_KEYS.STORE_PICKUP, JSON.stringify(cfg));
          this.broadcastEvent({ type: 'STORE_PICKUP_UPDATED', payload: cfg }, true);
        }
      },
      (err) => {
        console.warn('Firestore storeConfig listener error:', err);
      }
    );

    // 6. Real-time Partner Pickup Shops Listener
    onSnapshot(
      doc(db, 'meta', 'partnerShops'),
      (snap) => {
        if (snap.exists() && Array.isArray(snap.data()?.list) && snap.data().list.length > 0) {
          const shops = snap.data().list;
          localStorage.setItem(STORAGE_KEYS.PARTNER_SHOPS, JSON.stringify(shops));
          this.broadcastEvent({ type: 'PARTNER_SHOPS_UPDATED', payload: shops }, true);
        }
      },
      (err) => {
        console.warn('Firestore partnerShops listener error:', err);
      }
    );

    // 7. Real-time Service Technicians Listener
    onSnapshot(
      collection(db, 'technicians'),
      (snapshot) => {
        const list = snapshot.docs
          .map((d) => ({ ...d.data(), id: d.id }))
          .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
        this.saveTechniciansCache(list);
        const safeList = list.map(stripSensitiveUserFields);
        this.broadcastEvent({ type: 'TECHNICIANS_SYNCED', payload: safeList }, true);

        const activeTech = this.getTechnicianSession();
        if (activeTech?.id) {
          const fresh = safeList.find((t) => t.id === activeTech.id);
          if (!fresh) {
            this.logoutTechnician();
          } else if (fresh.verificationStatus !== activeTech.verificationStatus || fresh.isAvailable !== activeTech.isAvailable) {
            this.saveTechnicianSession(fresh);
          }
        }
      },
      (err) => {
        console.warn('Firestore technicians listener error:', err);
      }
    );

    // 8. Real-time Service Bookings Listener
    const bookingsQuery = query(collection(db, 'serviceBookings'), orderBy('createdAt', 'desc'));
    onSnapshot(
      bookingsQuery,
      (snapshot) => {
        const list = snapshot.docs.map((d) => ({ ...d.data(), id: d.id }));
        this.saveServiceBookingsCache(list);
        this.broadcastEvent({ type: 'SERVICE_BOOKINGS_SYNCED', payload: list }, true);
      },
      (err) => {
        console.warn('Firestore serviceBookings listener error:', err);
      }
    );

    return true;
  },

  // Helper to send updates to local Vite dev server database (when running locally)
  async apiPost(url, payload) {
    if (backendAvailable === false || isFirebaseConfigured()) return;
    try {
      await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
    } catch {
      // offline / quiet fail
    }
  },

  async syncFromServer() {
    if (backendAvailable === false || isFirebaseConfigured()) return null;
    try {
      const res = await fetch('/api/sync');
      const contentType = res.headers.get('content-type') || '';
      if (!res.ok || !contentType.includes('application/json')) {
        backendAvailable = false;
        this.broadcastEvent({ type: 'SYNC_STATUS_CHANGED', payload: this.getSyncMode() }, true);
        return null;
      }
      backendAvailable = true;
      this.broadcastEvent({ type: 'SYNC_STATUS_CHANGED', payload: this.getSyncMode() }, true);
      const data = await res.json();
      if (data && data.products && data.products.length > 0) {
        currentDbVersion = data.version || 1;
        localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(data.products));
        if (data.orders) {
          localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(data.orders));
          this.broadcastEvent({ type: 'ORDERS_SYNCED', payload: data.orders }, true);
        }
        this.broadcastEvent({ type: 'PRODUCTS_UPDATED', payload: data.products }, true);
        return data;
      }
    } catch {
      backendAvailable = false;
      this.broadcastEvent({ type: 'SYNC_STATUS_CHANGED', payload: this.getSyncMode() }, true);
    }
    return null;
  },
};

// Automatic multi-device sync startup
if (typeof window !== 'undefined') {
  const cloudStarted = DataStore.initCloudSync();

  if (!cloudStarted) {
    DataStore.syncFromServer().then((synced) => {
      if (!synced) return;
      const pollId = setInterval(async () => {
        if (backendAvailable === false) {
          clearInterval(pollId);
          return;
        }
        try {
          const res = await fetch('/api/version');
          const contentType = res.headers.get('content-type') || '';
          if (res.ok && contentType.includes('application/json')) {
            const { version } = await res.json();
            if (version && version > currentDbVersion) {
              currentDbVersion = version;
              DataStore.syncFromServer();
            }
          } else {
            backendAvailable = false;
            clearInterval(pollId);
          }
        } catch {
          backendAvailable = false;
          clearInterval(pollId);
        }
      }, 2500);
    });
  }
}
