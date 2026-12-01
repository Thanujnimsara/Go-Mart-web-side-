import { INITIAL_PRODUCTS } from '../data/initialProducts';
import { sound } from './sound';

const STORAGE_KEYS = {
  PRODUCTS: 'gomart_products_v1',
  ORDERS: 'gomart_orders_v1',
  CART: 'gomart_cart_v1',
  USER: 'gomart_user_v1',
  LOCATION: 'gomart_location_v1',
};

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
  } catch (e) {
    console.warn('BroadcastChannel error:', e);
  }
}

let currentDbVersion = 0;
let backendAvailable = null; // null = unknown, true = dev middleware active, false = static host

export const DataStore = {
  // --- PRODUCTS ---
  getProducts() {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.PRODUCTS);
      if (data) {
        const parsed = JSON.parse(data);
        if (parsed.length > 0) {
          // Ensure any previously cached '/products/...' paths are normalized to './products/...'
          return parsed.map((p) =>
            typeof p.image === 'string' && p.image.startsWith('/products/')
              ? { ...p, image: `.${p.image}` }
              : p
          );
        }
      }
    } catch (e) {}
    localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(INITIAL_PRODUCTS));
    return INITIAL_PRODUCTS;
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
          stockCount: count !== null ? count : inStock ? (p.stockCount || 10) : 0,
        };
      }
      return p;
    });
    this.saveProducts(products);
    this.apiPost('/api/products', products.find((p) => p.id === productId));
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
    this.saveProducts(products);
    this.apiPost('/api/products/price', { productId, price: numPrice });
    return products;
  },

  bulkUpdatePrices(priceMap, discountMap = {}) {
    const products = this.getProducts().map((p) => {
      let updated = { ...p };
      if (priceMap && priceMap[p.id] !== undefined && priceMap[p.id] !== '' && !isNaN(Number(priceMap[p.id]))) {
        const numPrice = Number(priceMap[p.id]);
        if (p.price !== numPrice) {
          updated.oldPrice = p.price;
          updated.lastPriceUpdated = new Date().toISOString();
        }
        updated.price = numPrice;
      }
      if (discountMap && discountMap[p.id] !== undefined && discountMap[p.id] !== '' && !isNaN(Number(discountMap[p.id]))) {
        updated.discountPercent = Math.max(0, Math.min(99, Number(discountMap[p.id])));
      }
      return updated;
    });
    this.saveProducts(products);
    this.apiPost('/api/products/bulk-prices', { priceMap, discountMap });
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
    this.saveProducts(products);
    this.apiPost('/api/products/discount', { productId, discountPercent: numDiscount });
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
      };
      updated = [targetProduct, ...products];
    }
    this.saveProducts(updated);
    this.apiPost('/api/products', targetProduct);
    return updated;
  },

  deleteProduct(productId) {
    const products = this.getProducts().filter((p) => p.id !== productId);
    this.saveProducts(products);
    this.apiPost('/api/products/delete', { productId });
    return products;
  },

  // --- ORDERS ---
  getOrders() {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.ORDERS);
      if (data) {
        const parsed = JSON.parse(data);
        if (parsed.length > 0) return parsed;
      }
    } catch (e) {}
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
    };
    const updated = [newOrder, ...orders];
    this.saveOrders(updated);

    // Broadcast new order to notify admin & rider dashboards
    this.broadcastEvent({ type: 'NEW_ORDER', payload: newOrder });
    sound.playSuccessChime();

    this.apiPost('/api/orders', newOrder);
    return newOrder;
  },

  updateOrderStatus(orderId, newStatus, riderNotes = '') {
    const orders = this.getOrders();
    let updatedOrder = null;
    const updated = orders.map((o) => {
      if (o.id === orderId) {
        updatedOrder = {
          ...o,
          orderStatus: newStatus,
          riderNotes: riderNotes || o.riderNotes || '',
          updatedAt: new Date().toISOString(),
        };
        return updatedOrder;
      }
      return o;
    });

    this.saveOrders(updated);
    if (updatedOrder) {
      this.broadcastEvent({ type: 'ORDER_STATUS_CHANGED', payload: updatedOrder });
    }
    this.apiPost('/api/orders/status', { orderId, status: newStatus, riderNotes });
    return updated;
  },

  // --- CART ---
  getCart() {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.CART);
      return data ? JSON.parse(data) : [];
    } catch (e) {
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

  // --- USER PROFILE ---
  getUser() {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.USER);
      if (data) return JSON.parse(data);
    } catch (e) {}
    const defaultUser = {
      id: 'usr-default',
      name: 'Sunil Wickramasinghe',
      phone: '+94 77 123 4567',
      email: 'sunil.w@gmail.com',
      savedAddresses: [
        {
          id: 'addr-home',
          title: 'Home (Colombo 03)',
          address: 'No. 45, Alfred House Gardens, Colombo 03',
          lat: 6.8984,
          lng: 79.8552,
        },
      ],
    };
    localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(defaultUser));
    return defaultUser;
  },

  saveUser(user) {
    localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user));
  },

  // --- LOCATION PERMISSION & STORED GPS ---
  getLocation() {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.LOCATION);
      if (data) return JSON.parse(data);
    } catch (e) {}
    return {
      status: 'prompt', // 'prompt' | 'granted' | 'denied'
      coords: null, // { lat, lng }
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
  broadcastEvent(event) {
    if (broadcast) {
      try {
        broadcast.postMessage(event);
      } catch (e) {}
    }
  },

  subscribe(listener) {
    if (!broadcast) return () => {};
    const handler = (msgEvent) => {
      listener(msgEvent.data);
    };
    broadcast.addEventListener('message', handler);
    return () => {
      broadcast.removeEventListener('message', handler);
    };
  },

  // Helper to send updates to shared server database
  async apiPost(url, payload) {
    if (backendAvailable === false) return;
    try {
      await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
    } catch (e) {
      // offline / quiet fail
    }
  },

  // Initial Sync from shared server (active in Vite dev server mode)
  async syncFromServer() {
    if (backendAvailable === false) return null;
    try {
      const res = await fetch('/api/sync');
      const contentType = res.headers.get('content-type') || '';
      if (!res.ok || !contentType.includes('application/json')) {
        backendAvailable = false;
        return null;
      }
      backendAvailable = true;
      const data = await res.json();
      if (data && data.products && data.products.length > 0) {
        currentDbVersion = data.version || 1;
        localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(data.products));
        if (data.orders) {
          localStorage.setItem(STORAGE_KEYS.ORDERS, JSON.stringify(data.orders));
          this.broadcastEvent({ type: 'ORDERS_SYNCED', payload: data.orders });
        }
        this.broadcastEvent({ type: 'PRODUCTS_UPDATED', payload: data.products });
        return data;
      }
    } catch (e) {
      backendAvailable = false;
    }
    return null;
  },
};

// Automatic multi-device sync loop (when local dev backend is available)
if (typeof window !== 'undefined') {
  DataStore.syncFromServer().then((synced) => {
    if (!synced) return;
    // Fast 2.5-second poll to detect changes made on any other device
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
      } catch (e) {
        backendAvailable = false;
        clearInterval(pollId);
      }
    }, 2500);
  });
}
