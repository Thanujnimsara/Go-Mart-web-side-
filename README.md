# Go Mart - Cross-Platform Grocery & Home Delivery Web Application (PWA)

A complete, production-ready, responsive Cross-Platform Grocery & Home Delivery Web Application (PWA) built for Sri Lankan households, optimized for **Android**, **iOS**, and **Windows** devices.

---

## 🎨 1. Brand Identity & Color Theme
Strictly crafted using the official Go Mart logo brand palette:
- **Primary Green (Cart & "Go"):** `#36A84C`
- **Secondary Leaf Green (Leaves accent):** `#7DC242`
- **Primary Orange ("Mart" & CTA buttons/highlights):** `#F69B19`
- **Backgrounds:** Clean White (`#FFFFFF`) and Soft Off-White (`#F8FAFC`)
- **Typography:** Dark Charcoal (`#1E293B`) for high readability

---

## 📍 2. Mandatory Location Permission & Geofencing Flow (Critical Requirement)
- **Automatic App Launch Prompt:** On opening the app or logging in, a prominent custom modal and browser Geolocation API request asks:
  > *"Allow Go Mart to access your live location for accurate home delivery?"*
- **Strict Order Block:** Customers **cannot place or checkout an order** if location permission is missing or denied. The checkout button is locked, displaying an alert banner with a one-click button to retry or pick the doorstep pin.
- **Pin Drop & Reverse Geocoding:** Captures exact GPS coordinates (Latitude & Longitude) and reverse-geocodes them into a readable street address using OpenStreetMap / Sri Lankan fallbacks (Colombo, Kandy, Galle, Gampaha, Dehiwala, etc.).
- **Interactive Leaflet Map:** Customers can drag the custom green pin to fine-tune their exact doorstep, with fields for House/Apt No., prominent Landmark, and Rider Instructions.

---

## 🛒 3. Customer Storefront Features
- **Sri Lankan Household Grocery Categories:**
  1. **Cooking Essentials** (හාල් / Rice, පරිප්පු / Dhal, Spices, Cooking Oil, Flour, Sugar, Tea)
  2. **Fresh Vegetables & Fruits** (එළවළු සහ පලතුරු)
  3. **Meat & Seafood** (Fresh Chicken, Fish, Prawns, Eggs)
  4. **Dairy & Milk Powder** (කිරිපිටි, Fresh Milk, Curd, Butter, Cheese)
  5. **Bakery, Beverages & Household Cleaning Items**
- **Dual-Language Product Cards:** Sinhala and English product names, unit weights (e.g., 250g, 500g, 1kg, 5kg), LKR (Rs.) pricing, discount tags, and `+` / `-` steppers.
- **Smart Basket & Free Delivery Progress:** Real-time calculation with free delivery unlock for orders over Rs. 3,500.
- **Smart Checkout:**
  - Cash on Delivery (COD) with cash collection indicator.
  - Bank Transfer / Card with Commercial Bank deposit account details and receipt slip upload.
- **Itemized Digital Invoice / Bill:**
  - Auto-generated immediately upon order placement with festive confetti.
  - Complete with Order ID, Date/Time, Customer Details, Exact GPS Coordinates, Itemized breakdown, and **one-click "Print / Download PDF"**.

---

## 🛠️ 4. Admin & Delivery Rider Portals
Seamlessly switch roles anytime via the top-bar switcher:
- **Admin Control Center (`/admin`):**
  - Protected with passcode (Default: `admin123` or **One-Click Demo Unlock**).
  - Real-time incoming order chime alerts using Web Audio API (`sound.playIncomingOrderAlert()`).
  - Active orders with customer details, click-to-call phone link (`tel:`), itemized breakdown, embedded map, and **"Open in Google Maps Navigation"** button.
  - Live status pipeline: `Pending` ➔ `Packing` ➔ `Out for Delivery` ➔ `Delivered` that syncs instantly to the customer.
  - Inventory Manager: Add new products, edit prices, update unit weights, and 1-click stock status toggle.
- **Delivery Rider App (`/delivery`):**
  - Mobile-first interface for delivery personnel.
  - Instant click-to-call for customer doorstep coordination.
  - One-click turn-by-turn navigation via Google Maps.
  - Cash-to-collect indicators (COD vs. Pre-paid).

---

## 📱 5. Cross-Platform PWA Support (Android, iOS, Windows)
- **`manifest.json`:** Configured with `display: standalone`, `#36A84C` theme color, and icons.
- **Service Worker (`sw.js`):** Offline asset caching and fast load times.
- **"Install Go Mart App" Banner:** Automatically captures `beforeinstallprompt` on Android & Windows Chrome/Edge, and provides a 3-step visual guide for iOS Safari users ("Share" ➔ "Add to Home Screen").

---

## 🚀 Running the Project

### Development Server
```bash
npm run dev
```
Open [http://localhost:5173](http://localhost:5173) in your browser.

### Production Build & Preview
```bash
npm run build
npm run preview
```
