import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import fs from 'fs'
import path from 'path'

// Custom lightweight backend plugin for instantaneous multi-device cross-platform synchronization
function gomartBackendPlugin() {
  const dbPath = path.resolve('gomart_db.json');

  const getDb = () => {
    try {
      if (fs.existsSync(dbPath)) {
        return JSON.parse(fs.readFileSync(dbPath, 'utf8'));
      }
    } catch (e) {
      console.warn('Error reading gomart_db.json:', e);
    }
    return { version: 1, products: [], orders: [] };
  };

  const saveDb = (db) => {
    try {
      db.version = (db.version || 1) + 1;
      fs.writeFileSync(dbPath, JSON.stringify(db, null, 2), 'utf8');
    } catch (e) {
      console.error('Error saving gomart_db.json:', e);
    }
    return db;
  };

  return {
    name: 'gomart-backend-api',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (!req.url?.startsWith('/api/')) {
          return next();
        }

        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

        if (req.method === 'OPTIONS') {
          res.statusCode = 200;
          return res.end();
        }

        let body = '';
        req.on('data', (chunk) => (body += chunk));
        req.on('end', () => {
          let parsedData = {};
          if (body) {
            try {
              parsedData = JSON.parse(body);
            } catch (e) {}
          }

          const db = getDb();

          // 1. GET /api/sync -> Returns full products and orders
          if (req.url === '/api/sync' && req.method === 'GET') {
            res.statusCode = 200;
            return res.end(JSON.stringify(db));
          }

          // 2. GET /api/version -> Fast ping for changes
          if (req.url === '/api/version' && req.method === 'GET') {
            res.statusCode = 200;
            return res.end(JSON.stringify({ version: db.version }));
          }

          // 3. POST /api/products/price
          if (req.url === '/api/products/price' && req.method === 'POST') {
            const { productId, price } = parsedData;
            db.products = db.products.map((p) => {
              if (p.id === productId) {
                return {
                  ...p,
                  price: Number(price),
                  oldPrice: p.price,
                  lastPriceUpdated: new Date().toISOString(),
                };
              }
              return p;
            });
            saveDb(db);
            res.statusCode = 200;
            return res.end(JSON.stringify({ success: true, version: db.version, products: db.products }));
          }

          // 4. POST /api/products/bulk-prices & discounts
          if (req.url === '/api/products/bulk-prices' && req.method === 'POST') {
            const { priceMap, discountMap } = parsedData;
            db.products = db.products.map((p) => {
              let updated = { ...p };
              if (priceMap && priceMap[p.id] !== undefined && !isNaN(Number(priceMap[p.id]))) {
                const numPrice = Number(priceMap[p.id]);
                if (p.price !== numPrice) {
                  updated.oldPrice = p.price;
                  updated.lastPriceUpdated = new Date().toISOString();
                }
                updated.price = numPrice;
              }
              if (discountMap && discountMap[p.id] !== undefined && !isNaN(Number(discountMap[p.id]))) {
                updated.discountPercent = Math.max(0, Math.min(99, Number(discountMap[p.id])));
              }
              return updated;
            });
            saveDb(db);
            res.statusCode = 200;
            return res.end(JSON.stringify({ success: true, version: db.version, products: db.products }));
          }

          // 4b. POST /api/products/discount
          if (req.url === '/api/products/discount' && req.method === 'POST') {
            const { productId, discountPercent } = parsedData;
            db.products = db.products.map((p) => {
              if (p.id === productId) {
                return { ...p, discountPercent: Math.max(0, Math.min(99, Number(discountPercent))) };
              }
              return p;
            });
            saveDb(db);
            res.statusCode = 200;
            return res.end(JSON.stringify({ success: true, version: db.version, products: db.products }));
          }

          // 5. POST /api/products (Save or update product)
          if (req.url === '/api/products' && req.method === 'POST') {
            const product = parsedData;
            const idx = db.products.findIndex((p) => p.id === product.id);
            if (idx >= 0) {
              db.products[idx] = { ...db.products[idx], ...product };
            } else {
              db.products.unshift({
                ...product,
                id: product.id || `p-${Date.now()}`,
              });
            }
            saveDb(db);
            res.statusCode = 200;
            return res.end(JSON.stringify({ success: true, version: db.version, products: db.products }));
          }

          // 6. POST /api/products/delete
          if (req.url === '/api/products/delete' && req.method === 'POST') {
            const { productId } = parsedData;
            db.products = db.products.filter((p) => p.id !== productId);
            saveDb(db);
            res.statusCode = 200;
            return res.end(JSON.stringify({ success: true, version: db.version, products: db.products }));
          }

          // 7. POST /api/orders (Create order)
          if (req.url === '/api/orders' && req.method === 'POST') {
            const newOrder = {
              ...parsedData,
              id: parsedData.id || `GM-${Math.floor(1000 + Math.random() * 9000)}`,
              createdAt: new Date().toISOString(),
              orderStatus: 'Pending',
            };
            db.orders.unshift(newOrder);
            saveDb(db);
            res.statusCode = 200;
            return res.end(JSON.stringify({ success: true, version: db.version, order: newOrder }));
          }

          // 8. PUT /api/orders/status
          if (req.url === '/api/orders/status' && (req.method === 'PUT' || req.method === 'POST')) {
            const { orderId, status, riderNotes } = parsedData;
            db.orders = db.orders.map((o) => {
              if (o.id === orderId) {
                return {
                  ...o,
                  orderStatus: status,
                  riderNotes: riderNotes || o.riderNotes,
                  updatedAt: new Date().toISOString(),
                };
              }
              return o;
            });
            saveDb(db);
            res.statusCode = 200;
            return res.end(JSON.stringify({ success: true, version: db.version, orders: db.orders }));
          }

          next();
        });
      });
    },
  };
}

// https://vite.dev/config/
export default defineConfig({
  base: './',
  plugins: [
    react(),
    tailwindcss(),
    gomartBackendPlugin(),
  ],
})
