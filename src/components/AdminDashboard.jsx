import React, { useState, useEffect, useMemo } from 'react';
import { 
  Package, 
  MapPin, 
  Phone, 
  ExternalLink, 
  CheckCircle2, 
  Clock, 
  Truck, 
  DollarSign, 
  ShoppingBag, 
  SlidersHorizontal, 
  Plus, 
  Edit2, 
  Trash2,
  Camera,
  Image as ImageIcon,
  Volume2, 
  VolumeX, 
  Lock, 
  Unlock, 
  Search, 
  FileText,
  AlertCircle,
  Eye,
  Flame,
  Check,
  X,
  Zap,
  TrendingUp,
  Tag,
  Percent,
  Bike,
  ShieldCheck,
  Store,
  Landmark,
  CreditCard,
  BellRing,
  Wrench,
  Compass,
  Home,
  Printer,
  CheckSquare,
  Square
} from 'lucide-react';
import { sound } from '../services/sound';
import { DataStore, DEFAULT_STORE_PICKUP, DEFAULT_PARTNER_SHOPS } from '../services/dataStore';
import { printOrderInvoice, computeOrderFinancials } from '../utils/printInvoice';
import InteractiveMap from './InteractiveMap';
import DigitalInvoice from './DigitalInvoice';
import AdminServicesTab from './AdminServicesTab';

// Sri Lankan grocery preset photos for instant 1-tap selection
const PRESET_GROCERY_PHOTOS = [
  { label: 'Rice / හාල්', url: './products/p-1.jpg' },
  { label: 'Dhal / පරිප්පු', url: './products/p-5.jpg' },
  { label: 'Vegetables / එළවළු', url: './products/p-20.jpg' },
  { label: 'Fruits / පලතුරු', url: './products/p-32.jpg' },
  { label: 'Chicken / මස්', url: './products/p-38.jpg' },
  { label: 'Fish / මාළු', url: './products/p-42.jpg' },
  { label: 'Eggs / බිත්තර', url: './products/p-40.jpg' },
  { label: 'Milk / කිරි', url: './products/p-44.jpg' },
  { label: 'Spices / කුළුබඩු', url: './products/p-12.jpg' },
  { label: 'Bread / පාන්', url: './products/p-50.jpg' },
  { label: 'Beverages / බීම', url: './products/p-53.jpg' },
  { label: 'Soap / පිරිසිදු', url: './products/p-54.jpg' },
];

// Curated Sri Lankan grocery catalog templates for 2-3 character autocomplete
const COMMON_SL_PRODUCT_SUGGESTIONS = [
  // Rice & Grains
  { name: 'Keeri Samba Rice (5kg)', sinhalaName: 'කීරි සම්බා සහල්', category: 'essentials', unit: '5 kg bag', image: './products/p-1.jpg' },
  { name: 'Samba Rice (1kg)', sinhalaName: 'සම්බා සහල්', category: 'essentials', unit: '1 kg pack', image: './products/p-1.jpg' },
  { name: 'Nadu White Rice (1kg)', sinhalaName: 'සුදු නාඩු සහල්', category: 'essentials', unit: '1 kg pack', image: './products/p-2.jpg' },
  { name: 'Red Kekulu Rice (1kg)', sinhalaName: 'රතු කැකුළු සහල්', category: 'essentials', unit: '1 kg pack', image: './products/p-3.jpg' },
  { name: 'White Kekulu Rice (1kg)', sinhalaName: 'සුදු කැකුළු සහල්', category: 'essentials', unit: '1 kg pack', image: './products/p-4.jpg' },
  { name: 'Basmati Rice (1kg)', sinhalaName: 'බාස්මති සහල්', category: 'essentials', unit: '1 kg pack', image: './products/p-1.jpg' },
  { name: 'Red Raw Rice (5kg)', sinhalaName: 'රතු කැකුළු සහල් 5kg', category: 'essentials', unit: '5 kg bag', image: './products/p-3.jpg' },
  { name: 'Suwadel Traditional Rice', sinhalaName: 'සුවඳැල් සහල්', category: 'essentials', unit: '1 kg pack', image: './products/p-1.jpg' },

  // Dhal, Flour & Cooking Essentials
  { name: 'Mysore Red Dhal (500g)', sinhalaName: 'රතු පරිප්පු', category: 'essentials', unit: '500 g pack', image: './products/p-5.jpg' },
  { name: 'Mysore Red Dhal (1kg)', sinhalaName: 'රතු පරිප්පු 1kg', category: 'essentials', unit: '1 kg pack', image: './products/p-5.jpg' },
  { name: 'Green Gram / Mung Beans', sinhalaName: 'මුං ඇට', category: 'essentials', unit: '500 g pack', image: './products/p-6.jpg' },
  { name: 'Chickpeas / Kadala', sinhalaName: 'කඩල', category: 'essentials', unit: '500 g pack', image: './products/p-7.jpg' },
  { name: 'Cowpea / Kawupi', sinhalaName: 'කව්පි', category: 'essentials', unit: '500 g pack', image: './products/p-7.jpg' },
  { name: 'White Sugar (1kg)', sinhalaName: 'සුදු සීනි', category: 'essentials', unit: '1 kg pack', image: './products/p-8.jpg' },
  { name: 'Brown Sugar / Rathu Seeni', sinhalaName: 'රතු සීනි', category: 'essentials', unit: '1 kg pack', image: './products/p-8.jpg' },
  { name: 'Wheat Flour / Paan Piti', sinhalaName: 'පාන් පිටි', category: 'essentials', unit: '1 kg pack', image: './products/p-9.jpg' },
  { name: 'Red Rice Flour / Kurakkan', sinhalaName: 'රතු හාල් පිටි', category: 'essentials', unit: '500 g pack', image: './products/p-9.jpg' },
  { name: 'Kurakkan Flour', sinhalaName: 'කුරක්කන් පිටි', category: 'essentials', unit: '400 g pack', image: './products/p-9.jpg' },
  { name: 'White Coconut Oil (750ml)', sinhalaName: 'පිරිසිදු පොල් තෙල්', category: 'essentials', unit: '750 ml bottle', image: './products/p-10.jpg' },
  { name: 'Vegetable Cooking Oil (1L)', sinhalaName: 'එළවළු තෙල්', category: 'essentials', unit: '1 Liter bottle', image: './products/p-10.jpg' },
  { name: 'Iodized Table Salt (400g)', sinhalaName: 'ලුණු කුඩු', category: 'essentials', unit: '400 g pack', image: './products/p-11.jpg' },
  { name: 'Rock Salt / Kata Lunu', sinhalaName: 'කැට ලුණු', category: 'essentials', unit: '1 kg pack', image: './products/p-11.jpg' },
  { name: 'Kottu Mee Instant Noodles', sinhalaName: 'කොත්තු මී නූඩ්ල්ස්', category: 'essentials', unit: '78 g pack', image: './products/p-18.jpg' },
  { name: 'Maggi 2-Minute Noodles', sinhalaName: 'මැගී නූඩ්ල්ස්', category: 'essentials', unit: '73 g pack', image: './products/p-18.jpg' },
  { name: 'Harischandra Noodles (400g)', sinhalaName: 'හරිස්චන්ද්‍ර නූඩ්ල්ස්', category: 'essentials', unit: '400 g pack', image: './products/p-18.jpg' },
  { name: 'Prima String Hopper Flour', sinhalaName: 'ඉඳිආප්ප පිටි', category: 'essentials', unit: '1 kg pack', image: './products/p-9.jpg' },
  { name: 'Maldive Fish / Umbalakada', sinhalaName: 'උම්බලකඩ', category: 'essentials', unit: '100 g pack', image: './products/p-43.jpg' },
  { name: 'Soya Meat / Lankasoy Curry', sinhalaName: 'සෝයා මීට්', category: 'essentials', unit: '90 g pack', image: './products/p-5.jpg' },

  // Spices & Condiments
  { name: 'Chili Powder (100g)', sinhalaName: 'මිරිස් කුඩු', category: 'essentials', unit: '100 g pack', image: './products/p-12.jpg' },
  { name: 'Chili Flakes / Kaeli Miris', sinhalaName: 'කෑලි මිරිස්', category: 'essentials', unit: '100 g pack', image: './products/p-12.jpg' },
  { name: 'Curry Powder / Thuna Paha', sinhalaName: 'තුනපහ කුඩු', category: 'essentials', unit: '100 g pack', image: './products/p-13.jpg' },
  { name: 'Roasted Curry Powder', sinhalaName: 'බැදපු තුනපහ', category: 'essentials', unit: '100 g pack', image: './products/p-13.jpg' },
  { name: 'Turmeric Powder / Kaha', sinhalaName: 'කහ කුඩු', category: 'essentials', unit: '100 g pack', image: './products/p-14.jpg' },
  { name: 'Black Pepper Powder / Gammiris', sinhalaName: 'ගම්මිරිස් කුඩු', category: 'essentials', unit: '100 g pack', image: './products/p-15.jpg' },
  { name: 'Goraka / Malabar Tamarind', sinhalaName: 'ගොරකා', category: 'essentials', unit: '100 g pack', image: './products/p-13.jpg' },
  { name: 'Tamarind / Siyambala', sinhalaName: 'සියඹලා', category: 'essentials', unit: '200 g pack', image: './products/p-13.jpg' },
  { name: 'Cinnamon Sticks / Kurundu', sinhalaName: 'කුරුඳු පොතු', category: 'essentials', unit: '50 g pack', image: './products/p-13.jpg' },
  { name: 'Cardamom / Enasal', sinhalaName: 'එනසාල්', category: 'essentials', unit: '25 g pack', image: './products/p-13.jpg' },
  { name: 'Soy Sauce / MD Soya Sauce', sinhalaName: 'සෝයා සෝස්', category: 'essentials', unit: '360 ml bottle', image: './products/p-19.jpg' },
  { name: 'Tomato Sauce / Ketchup', sinhalaName: 'තක්කාලි සෝස්', category: 'essentials', unit: '400 g bottle', image: './products/p-19.jpg' },

  // Vegetables & Fruits
  { name: 'Carrots (Upcountry Fresh)', sinhalaName: 'කැරට්', category: 'produce', unit: '500 g pack', image: './products/p-20.jpg' },
  { name: 'Beans / Bonchi', sinhalaName: 'බෝංචි', category: 'produce', unit: '500 g pack', image: './products/p-21.jpg' },
  { name: 'Leeks / Leeks Leaves', sinhalaName: 'ලීක්ස්', category: 'produce', unit: '500 g pack', image: './products/p-22.jpg' },
  { name: 'Tomatoes / Thakkali', sinhalaName: 'තක්කාලි', category: 'produce', unit: '500 g pack', image: './products/p-23.jpg' },
  { name: 'Big Onions / Loku Lunu', sinhalaName: 'ලොකු ළූණු', category: 'produce', unit: '1 kg pack', image: './products/p-24.jpg' },
  { name: 'Red Onions / Rathu Lunu', sinhalaName: 'රතු ළූණු', category: 'produce', unit: '500 g pack', image: './products/p-25.jpg' },
  { name: 'Potatoes / Ala', category: 'produce', unit: '1 kg pack', image: './products/p-26.jpg' },
  { name: 'Garlic / Sudu Lunu', sinhalaName: 'සුදු ළූණු', category: 'produce', unit: '250 g pack', image: './products/p-27.jpg' },
  { name: 'Green Chili / Amu Miris', sinhalaName: 'අමු මිරිස්', category: 'produce', unit: '250 g pack', image: './products/p-28.jpg' },
  { name: 'Beetroot / Beet', category: 'produce', unit: '500 g pack', image: './products/p-29.jpg' },
  { name: 'Cabbage / Gova', category: 'produce', unit: '500 g pack', image: './products/p-30.jpg' },
  { name: 'Brinjal / Wambatu', sinhalaName: 'වම්බටු', category: 'produce', unit: '500 g pack', image: './products/p-31.jpg' },
  { name: 'Fresh Coconut / Pol', sinhalaName: 'පොල් ගෙඩි', category: 'produce', unit: '1 item', image: './products/p-35.jpg' },
  { name: 'Lime / Dehi', sinhalaName: 'දෙහි', category: 'produce', unit: '250 g pack', image: './products/p-36.jpg' },
  { name: 'Pumpkin / Wattakka', sinhalaName: 'වට්ටක්කා', category: 'produce', unit: '1 kg pack', image: './products/p-20.jpg' },
  { name: 'Okra / Bandakka', sinhalaName: 'බණ්ඩක්කා', category: 'produce', unit: '500 g pack', image: './products/p-21.jpg' },
  { name: 'Bitter Gourd / Karawila', sinhalaName: 'කරවිල', category: 'produce', unit: '500 g pack', image: './products/p-21.jpg' },
  { name: 'Ambul Banana / Kesel', sinhalaName: 'ඇඹුල් කෙසෙල්', category: 'produce', unit: '1 kg pack', image: './products/p-32.jpg' },
  { name: 'Kolikuttu Banana', sinhalaName: 'කෝලිකුට්ටු කෙසෙල්', category: 'produce', unit: '1 kg pack', image: './products/p-32.jpg' },
  { name: 'Red Papaya / Gaslabu', sinhalaName: 'ගස්ලබු', category: 'produce', unit: '1 kg pack', image: './products/p-33.jpg' },
  { name: 'Watermelon / Komadu', sinhalaName: 'කොමඩු', category: 'produce', unit: '1 item', image: './products/p-34.jpg' },
  { name: 'Pineapple / Annasi', sinhalaName: 'අන්නාසි', category: 'produce', unit: '1 item', image: './products/p-33.jpg' },
  { name: 'Mango / Karthakolomban', sinhalaName: 'අඹ', category: 'produce', unit: '1 kg pack', image: './products/p-32.jpg' },

  // Meat, Fish & Eggs
  { name: 'Skinless Chicken Breast', sinhalaName: 'කුකුල් මස් (සම රහිත)', category: 'meat', unit: '1 kg pack', image: './products/p-38.jpg' },
  { name: 'Whole Chicken / Curry Cut', sinhalaName: 'කුකුල් මස්', category: 'meat', unit: '1 kg pack', image: './products/p-38.jpg' },
  { name: 'Chicken Drumsticks', sinhalaName: 'කුකුල් මස් කකුල්', category: 'meat', unit: '1 kg pack', image: './products/p-39.jpg' },
  { name: 'Chicken Sausages (250g)', sinhalaName: 'චිකන් සොසේජස්', category: 'meat', unit: '250 g pack', image: './products/p-39.jpg' },
  { name: 'Brown Farm Eggs (10 Pack)', sinhalaName: 'බිත්තර 10', category: 'meat', unit: '10 eggs pack', image: './products/p-40.jpg' },
  { name: 'White Farm Eggs (10 Pack)', sinhalaName: 'සුදු බිත්තර 10', category: 'meat', unit: '10 eggs pack', image: './products/p-40.jpg' },
  { name: 'Thalapath Fish Slices', sinhalaName: 'තලපත් මාළු', category: 'meat', unit: '500 g pack', image: './products/p-41.jpg' },
  { name: 'Kelawalla / Tuna Fish', sinhalaName: 'කෙලවල්ලා මාළු', category: 'meat', unit: '500 g pack', image: './products/p-42.jpg' },
  { name: 'Linna Fish / Mackerel', sinhalaName: 'ලින්නා මාළු', category: 'meat', unit: '500 g pack', image: './products/p-42.jpg' },
  { name: 'Prawns / Isso', sinhalaName: 'ඉස්සෝ', category: 'meat', unit: '500 g pack', image: './products/p-41.jpg' },
  { name: 'Dried Sprats / Haalmassa', sinhalaName: 'හාල්මැස්සන්', category: 'meat', unit: '250 g pack', image: './products/p-43.jpg' },
  { name: 'Canned Jack Mackerel / Salmon', sinhalaName: 'ටින් මාළු', category: 'meat', unit: '425 g tin', image: './products/p-42.jpg' },

  // Dairy, Bakery & Beverages
  { name: 'Anchor Full Cream Milk Powder', sinhalaName: 'ඇන්කර් කිරිපිටි', category: 'dairy', unit: '400 g pack', image: './products/p-44.jpg' },
  { name: 'Ratthi Full Cream Milk Powder', sinhalaName: 'රත්ති කිරිපිටි', category: 'dairy', unit: '400 g pack', image: './products/p-44.jpg' },
  { name: 'Maliban Full Cream Milk Powder', sinhalaName: 'මැලිබන් කිරිපිටි', category: 'dairy', unit: '400 g pack', image: './products/p-44.jpg' },
  { name: 'Highland Fresh Milk (1L)', sinhalaName: 'හයිලන්ඩ් නැවුම් කිරි', category: 'dairy', unit: '1 Liter pack', image: './products/p-45.jpg' },
  { name: 'Kotmale Fresh Milk (1L)', sinhalaName: 'කොත්මලේ නැවුම් කිරි', category: 'dairy', unit: '1 Liter pack', image: './products/p-45.jpg' },
  { name: 'Highland Vanilla Yoghurt', sinhalaName: 'හයිලන්ඩ් යෝගට්', category: 'dairy', unit: '80 g cup', image: './products/p-46.jpg' },
  { name: 'Kotmale Set Yoghurt', sinhalaName: 'කොත්මලේ යෝගට්', category: 'dairy', unit: '80 g cup', image: './products/p-46.jpg' },
  { name: 'Buffalo Curd Clay Pot', sinhalaName: 'මී කිරි හට්ටිය', category: 'dairy', unit: '1 Liter pot', image: './products/p-47.jpg' },
  { name: 'Highland Butter (200g)', sinhalaName: 'හයිලන්ඩ් බටර්', category: 'dairy', unit: '200 g pack', image: './products/p-48.jpg' },
  { name: 'Astra Fat Spread / Margarine', sinhalaName: 'ඇස්ට්‍රා', category: 'dairy', unit: '250 g tub', image: './products/p-48.jpg' },
  { name: 'Happy Cow Cheese Wedges', sinhalaName: 'චීස්', category: 'dairy', unit: '120 g pack', image: './products/p-48.jpg' },
  { name: 'Sliced White Bread Loaf', sinhalaName: 'පෙති පාන්', category: 'dairy', unit: '1 standard loaf', image: './products/p-50.jpg' },
  { name: 'Munchee Cream Cracker', sinhalaName: 'මන්චි ක්‍රීම් ක්‍රැකර්', category: 'dairy', unit: '190 g pack', image: './products/p-51.jpg' },
  { name: 'Maliban Marie Biscuit', sinhalaName: 'මැලිබන් මාරි බිස්කට්', category: 'dairy', unit: '80 g pack', image: './products/p-51.jpg' },
  { name: 'Ceylon Tea Leaves / Watawala', sinhalaName: 'තේ කොළ', category: 'dairy', unit: '200 g pack', image: './products/p-52.jpg' },
  { name: 'Milo Chocolate Drink (400g)', sinhalaName: 'මයිලෝ', category: 'dairy', unit: '400 g pack', image: './products/p-52.jpg' },
  { name: 'Nestomalt Malted Food (400g)', sinhalaName: 'නෙස්ටමෝල්ට්', category: 'dairy', unit: '400 g pack', image: './products/p-52.jpg' },
  { name: 'Elephant House Cream Soda', sinhalaName: 'ක්‍රීම් සෝඩා', category: 'dairy', unit: '1.5 Liter bottle', image: './products/p-53.jpg' },
  { name: 'Elephant House Ginger Beer (EGB)', sinhalaName: 'ජින්ජර් බියර්', category: 'dairy', unit: '1.5 Liter bottle', image: './products/p-53.jpg' },
  { name: 'Coca-Cola (1.5L)', sinhalaName: 'කොකා-කෝලා', category: 'dairy', unit: '1.5 Liter bottle', image: './products/p-53.jpg' },
  { name: 'Sprite (1.5L)', sinhalaName: 'ස්ප්‍රයිට්', category: 'dairy', unit: '1.5 Liter bottle', image: './products/p-53.jpg' },
  { name: 'Drinking Water Bottle (1.5L)', sinhalaName: 'පානීය ජල බෝතලය', category: 'dairy', unit: '1.5 Liter bottle', image: './products/p-53.jpg' },

  // Household & Personal Care
  { name: 'Sunlight Washing Powder (1kg)', sinhalaName: 'සන්ලයිට් රෙදි සෝදන කුඩු', category: 'household', unit: '1 kg pack', image: './products/p-54.jpg' },
  { name: 'Sunlight Laundry Bar Soap', sinhalaName: 'සන්ලයිට් සබන්', category: 'household', unit: '115 g bar', image: './products/p-54.jpg' },
  { name: 'Lifebuoy Bath Soap', sinhalaName: 'ලයිෆ්බෝයි සබන්', category: 'household', unit: '100 g bar', image: './products/p-55.jpg' },
  { name: 'Lux Bath Soap', sinhalaName: 'ලක්ස් සබන්', category: 'household', unit: '100 g bar', image: './products/p-55.jpg' },
  { name: 'Signal Strong Teeth Toothpaste', sinhalaName: 'සිග්නල් දන්තාලේප', category: 'household', unit: '160 g tube', image: './products/p-56.jpg' },
  { name: 'Clogard Toothpaste', sinhalaName: 'ක්ලෝගාඩ් දන්තාලේප', category: 'household', unit: '120 g tube', image: './products/p-56.jpg' },
  { name: 'Vim Dishwash Liquid (500ml)', sinhalaName: 'විම් පිඟන් සෝදන දියර', category: 'household', unit: '500 ml bottle', image: './products/p-57.jpg' },
  { name: 'Harpic Toilet Cleaner (500ml)', sinhalaName: 'හාපික්', category: 'household', unit: '500 ml bottle', image: './products/p-57.jpg' },
  { name: 'Dettol Antiseptic Liquid', sinhalaName: 'ඩෙටෝල්', category: 'household', unit: '250 ml bottle', image: './products/p-57.jpg' },
  { name: 'Sunsilk Shampoo', sinhalaName: 'සන්සිල්ක් ෂැම්පු', category: 'household', unit: '180 ml bottle', image: './products/p-55.jpg' },
  { name: 'Baby Cheramy Soap', sinhalaName: 'බේබි චෙරමි සබන්', category: 'household', unit: '75 g bar', image: './products/p-55.jpg' },
  { name: 'Flora Facial Tissues / Serviettes', sinhalaName: 'ෆ්ලෝරා ටිෂූ', category: 'household', unit: '100 sheets', image: './products/p-58.jpg' },
  { name: 'Mortein Mosquito Coils', sinhalaName: 'මෝර්ටීන් මදුරු දඟර', category: 'household', unit: '10 coils pack', image: './products/p-58.jpg' },

  // 18+ Restricted Items
  { name: 'Gold Leaf King Size (Pack)', sinhalaName: 'ගෝල්ඩ් ලීෆ් සිගරට් (18+)', category: 'adult18', unit: '20 sticks pack', image: './products/p-59.jpg' },
  { name: 'Dunhill Switch (Pack)', sinhalaName: 'ඩන්හිල් ස්විච් (18+)', category: 'adult18', unit: '20 sticks pack', image: './products/p-59.jpg' },
  { name: 'Lion Lager Beer (Can 500ml)', sinhalaName: 'ලයන් ලාගර් බියර් (18+)', category: 'adult18', unit: '500 ml can', image: './products/p-60.jpg' },
  { name: 'Lion Strong Beer (Can 500ml)', sinhalaName: 'ලයන් ස්ට්‍රෝං බියර් (18+)', category: 'adult18', unit: '500 ml can', image: './products/p-60.jpg' },
  { name: 'DCSL Extra Special Arrack (750ml)', sinhalaName: 'අරක්කු (18+)', category: 'adult18', unit: '750 ml bottle', image: './products/p-60.jpg' },
];

export default function AdminDashboard({
  orders = [],
  products = [],
  customers = [],
  riders = [],
  technicians = [],
  serviceBookings = [],
  storePickup = DEFAULT_STORE_PICKUP,
  partnerShops = DEFAULT_PARTNER_SHOPS,
  onUpdateStorePickup,
  onUpdatePartnerShops,
  onAssignOrderShop,
  onUpdateRiderStatus,
  onUpdateOrderStatus,
  onDeleteOrder,
  onUpdateProductStock,
  onSaveProduct,
  onDeleteProduct,
  onUpdateProductPrice,
  onUpdateProductDiscount,
  onBulkUpdatePrices,
  onBackToStore,
}) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [authError, setAuthError] = useState('');
  
  const [activeTab, setActiveTab] = useState('inventory'); // Default to inventory so user directly sees product manager
  const [statusFilter, setStatusFilter] = useState('all');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [adminRingMutedForIds, setAdminRingMutedForIds] = useState([]);
  const [adminServiceMutedForIds, setAdminServiceMutedForIds] = useState([]);
  const [selectedInvoiceOrder, setSelectedInvoiceOrder] = useState(null);
  const [confirmDeleteOrderId, setConfirmDeleteOrderId] = useState(null);
  const [deletingOrderId, setDeletingOrderId] = useState(null);
  const [packedItemsByOrder, setPackedItemsByOrder] = useState(() => {
    try {
      const saved = localStorage.getItem('gomart_admin_packed_items_v1');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });
  const togglePackItem = (orderId, itemKey) => {
    setPackedItemsByOrder((prev) => {
      const current = { ...(prev[orderId] || {}) };
      current[itemKey] = !current[itemKey];
      const next = { ...prev, [orderId]: current };
      try {
        localStorage.setItem('gomart_admin_packed_items_v1', JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  };
  const togglePackAllOrder = (order) => {
    const items = order?.items || [];
    const current = packedItemsByOrder[order.id] || {};
    const allChecked = items.length > 0 && items.every((item, idx) => Boolean(current[`${item.id || idx}-${idx}`]));
    const nextOrderMap = {};
    if (!allChecked) {
      items.forEach((item, idx) => {
        nextOrderMap[`${item.id || idx}-${idx}`] = true;
      });
    }
    setPackedItemsByOrder((prev) => {
      const next = { ...prev, [order.id]: nextOrderMap };
      try {
        localStorage.setItem('gomart_admin_packed_items_v1', JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  };
  const [editingPickup, setEditingPickup] = useState(false);
  const [pickupForm, setPickupForm] = useState(() => storePickup || DEFAULT_STORE_PICKUP);
  const [newShopForm, setNewShopForm] = useState({ name: '', formattedAddress: '', phone: '', lat: 6.9271, lng: 79.8612 });
  const [showAddShopForm, setShowAddShopForm] = useState(false);
  const [expandedRiderDocs, setExpandedRiderDocs] = useState({});
  
  // Inventory form state
  const [showProductModal, setShowProductModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [productSearch, setProductSearch] = useState('');

  // Daily Fast Price & Discount Updater State
  const [showBulkPriceModal, setShowBulkPriceModal] = useState(false);
  const [inlineEditingPrices, setInlineEditingPrices] = useState({});
  const [inlineEditingDiscounts, setInlineEditingDiscounts] = useState({});
  const [toastMessage, setToastMessage] = useState('');
  const [syncMode, setSyncMode] = useState(() => DataStore.getSyncMode());

  useEffect(() => {
    const unsub = DataStore.subscribe((evt) => {
      if (evt.type === 'SYNC_STATUS_CHANGED') {
        setSyncMode(evt.payload);
      }
    });
    return () => unsub();
  }, []);

  const unackedPendingOrder = orders.find(
    (o) => o.orderStatus === 'Pending' && !adminRingMutedForIds.includes(o.id)
  );
  const unackedServiceBooking = serviceBookings.find(
    (b) => b.status === 'Pending Admin Approval' && !adminServiceMutedForIds.includes(b.id)
  );

  // Uber-style repeating ping on Admin dashboard whenever a Pending grocery order OR Pending service booking arrives
  useEffect(() => {
    if (isAuthenticated && (unackedPendingOrder || unackedServiceBooking) && soundEnabled) {
      sound.startUberOrderRing(2800);
    } else {
      sound.stopUberOrderRing();
    }
    return () => {
      sound.stopUberOrderRing();
    };
  }, [isAuthenticated, unackedPendingOrder?.id, unackedServiceBooking?.id, soundEnabled]);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3500);
  };

  const handleLogin = (e) => {
    e?.preventDefault();
    if (passwordInput === 'admin123' || passwordInput.trim() === 'admin') {
      setIsAuthenticated(true);
      setAuthError('');
      sound.playSuccessChime();
    } else {
      setAuthError('Invalid Admin Passcode. (Hint: use admin123 or click Quick Unlock)');
    }
  };

  const handleQuickUnlock = () => {
    setIsAuthenticated(true);
    setAuthError('');
    sound.playSuccessChime();
  };

  // Inline price editing handler
  const handleInlinePriceChange = (prodId, val) => {
    setInlineEditingPrices((prev) => ({
      ...prev,
      [prodId]: val,
    }));
  };

  const handleSaveInlinePrice = (prod) => {
    const newPriceVal = inlineEditingPrices[prod.id];
    if (newPriceVal === undefined || newPriceVal === '' || isNaN(Number(newPriceVal))) {
      return;
    }
    const newPrice = Number(newPriceVal);
    if (newPrice <= 0) return;

    sound.playSuccessChime();
    if (onUpdateProductPrice) {
      onUpdateProductPrice(prod.id, newPrice);
    }
    setInlineEditingPrices((prev) => {
      const copy = { ...prev };
      delete copy[prod.id];
      return copy;
    });
    showToast(`✓ Updated price of "${prod.name}" to Rs. ${newPrice.toLocaleString()}`);
  };

  // Inline discount editing handler
  const handleInlineDiscountChange = (prodId, val) => {
    setInlineEditingDiscounts((prev) => ({
      ...prev,
      [prodId]: val,
    }));
  };

  const handleSaveInlineDiscount = (prod) => {
    const newDiscountVal = inlineEditingDiscounts[prod.id];
    if (newDiscountVal === undefined || newDiscountVal === '' || isNaN(Number(newDiscountVal))) {
      return;
    }
    const newDiscount = Math.max(0, Math.min(99, Number(newDiscountVal)));

    sound.playSuccessChime();
    if (onUpdateProductDiscount) {
      onUpdateProductDiscount(prod.id, newDiscount);
    }
    setInlineEditingDiscounts((prev) => {
      const copy = { ...prev };
      delete copy[prod.id];
      return copy;
    });
    showToast(`✓ Updated discount of "${prod.name}" to ${newDiscount}% OFF`);
  };

  // Filtered orders
  const filteredOrders = orders.filter((o) => {
    if (statusFilter === 'all') return true;
    return o.orderStatus === statusFilter;
  });

  // Analytics stats
  const pendingCount = orders.filter((o) => o.orderStatus === 'Pending').length;
  const packingCount = orders.filter((o) => o.orderStatus === 'Packing').length;
  const deliveryCount = orders.filter((o) => o.orderStatus === 'Out for Delivery').length;
  const deliveredCount = orders.filter((o) => o.orderStatus === 'Delivered').length;
  const totalRevenue = orders.reduce((sum, o) => sum + (o.grandTotal || 0), 0);

  // If not authenticated, show password prompt
  if (!isAuthenticated) {
    return (
      <div className="min-h-[75vh] flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white rounded-3xl p-6 sm:p-8 shadow-xl border border-slate-200 text-center space-y-5 animate-in fade-in">
          <div className="w-16 h-16 rounded-3xl bg-[#F69B19]/10 text-[#F69B19] flex items-center justify-center mx-auto">
            <Lock className="w-8 h-8" />
          </div>

          <div>
            <h2 className="text-xl font-black text-slate-900">Go Mart Admin Portal</h2>
            <p className="text-xs text-slate-500 mt-1">
              Enter admin passcode to update market prices, set manual discounts, and track live customer orders.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-3">
            <input
              type="password"
              value={passwordInput}
              onChange={(e) => setPasswordInput(e.target.value)}
              placeholder="Admin Passcode (Default: admin123)"
              className="w-full px-4 py-3 rounded-2xl border border-slate-200 text-center text-sm focus:ring-2 focus:ring-[#36A84C] outline-none font-mono"
            />

            {authError && (
              <p className="text-xs text-red-600 font-semibold">{authError}</p>
            )}

            <button
              type="submit"
              className="w-full py-3 px-4 rounded-2xl bg-[#36A84C] hover:bg-[#2d8d3f] text-white font-bold text-sm shadow-md transition cursor-pointer"
            >
              Sign In to Admin
            </button>
          </form>

          <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
            <button
              onClick={onBackToStore}
              className="text-xs text-slate-500 hover:text-slate-800 cursor-pointer"
            >
              Back to Storefront
            </button>
            <button
              onClick={handleQuickUnlock}
              className="text-xs font-bold text-[#F69B19] hover:underline cursor-pointer"
            >
              One-Click Demo Unlock
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-16">
      
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-16 right-4 z-50 bg-[#36A84C] text-white px-4 py-2.5 rounded-2xl shadow-xl flex items-center gap-2 text-xs font-bold animate-in slide-in-from-top">
          <CheckCircle2 className="w-4 h-4 text-white" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Admin Top Dashboard Bar */}
      <div className="bg-white border-b border-slate-200/80 px-4 py-3.5 sticky top-14 z-30 shadow-2xs">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-[#F69B19]/10 text-[#F69B19]">
              <SlidersHorizontal className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-lg font-black text-slate-900">Admin Control Center</h1>
                <span
                  className={`text-[10px] font-black px-2.5 py-0.5 rounded-full uppercase ${
                    syncMode.status === 'connected'
                      ? 'bg-emerald-100 text-emerald-800'
                      : syncMode.status === 'error'
                      ? 'bg-red-100 text-red-700'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {syncMode.label}
                </span>
              </div>
              <p className="text-xs text-slate-500 font-medium">
                Instant market price & discount adjustments, inventory & live GPS dispatch
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-stretch sm:self-auto justify-end">
            
            {/* DAILY QUICK PRICE & DISCOUNT UPDATER BUTTON */}
            <button
              onClick={() => {
                sound.playClick();
                setShowBulkPriceModal(true);
              }}
              className="py-2 px-3.5 rounded-xl bg-[#F69B19] hover:bg-[#e0890f] active:scale-95 text-white font-black text-xs flex items-center gap-1.5 shadow-md shadow-[#F69B19]/25 transition cursor-pointer"
              title="Quickly change prices and add manual discounts to all items"
            >
              <Zap className="w-4 h-4" />
              <span>⚡ Daily Price & Discount (දෛනික මිල / වට්ටම්)</span>
            </button>

            {/* ADD PRODUCT BUTTON IN HEADER */}
            <button
              onClick={() => {
                sound.playClick();
                setEditingProduct(null);
                setShowProductModal(true);
              }}
              className="py-2 px-3.5 rounded-xl bg-[#36A84C] hover:bg-[#2d8d3f] active:scale-95 text-white font-black text-xs flex items-center gap-1.5 shadow-md shadow-[#36A84C]/25 transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>+ Add New Product</span>
            </button>

            {/* Audio Alert Toggle */}
            <button
              onClick={() => {
                const next = !soundEnabled;
                setSoundEnabled(next);
                if (next) sound.playUberDriverPing();
                else sound.stopUberOrderRing();
              }}
              className={`px-3 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                soundEnabled
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-slate-100 border-slate-200 text-slate-500'
              }`}
              title="Toggle audio alerts for new orders"
            >
              {soundEnabled ? <Volume2 className="w-4 h-4 text-[#36A84C]" /> : <VolumeX className="w-4 h-4" />}
              <span className="hidden md:inline">{soundEnabled ? 'Alerts ON' : 'Muted'}</span>
            </button>

            {/* Lock / Exit */}
            <button
              onClick={() => setIsAuthenticated(false)}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              title="Lock Admin Portal"
            >
              <Unlock className="w-4 h-4" />
            </button>
          </div>

        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">

        {/* UBER-STYLE INCOMING ORDER ALERT BANNER FOR ADMIN */}
        {unackedPendingOrder && (
          <div className="bg-slate-900 text-white rounded-3xl p-4 sm:p-5 border-2 border-[#36A84C] shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-in fade-in">
            <div className="flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-[#36A84C] flex items-center justify-center shrink-0 animate-bounce">
                <BellRing className="w-6 h-6 text-white" />
              </div>
              <div className="text-xs space-y-0.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[10px] font-black uppercase tracking-wider bg-[#F69B19] text-white px-2 py-0.5 rounded-full">
                    New Incoming Order Ringing
                  </span>
                  <span className="font-black text-sm text-white">{unackedPendingOrder.id}</span>
                  <span className="font-bold text-[#7DC242]">
                    Rs. {unackedPendingOrder.grandTotal?.toLocaleString()}
                  </span>
                </div>
                <p className="text-slate-200 font-semibold">
                  🏪 <strong>Pickup Shop:</strong> {unackedPendingOrder.pickupLocation?.name || storePickup?.name || DEFAULT_STORE_PICKUP.name}
                </p>
                <p className="text-slate-300">
                  🏠 <strong>Deliver To ({unackedPendingOrder.location?.deliveryLabel || 'Drop'}):</strong> {unackedPendingOrder.customer?.name} ({unackedPendingOrder.customer?.phone}) — {unackedPendingOrder.location?.formattedAddress}
                </p>
                {unackedPendingOrder.customerLiveLocation?.lat && (
                  <p className="text-sky-300 font-semibold">
                    📍 <strong>Customer Now At (Live GPS):</strong> {unackedPendingOrder.customerLiveLocation.formattedAddress} ({unackedPendingOrder.customerLiveLocation.lat.toFixed(4)}, {unackedPendingOrder.customerLiveLocation.lng.toFixed(4)})
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  sound.stopUberOrderRing();
                  setAdminRingMutedForIds((prev) => [...prev, unackedPendingOrder.id]);
                  sound.playClick();
                }}
                className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs cursor-pointer"
              >
                Silence Ring
              </button>
              <button
                type="button"
                onClick={() => {
                  sound.stopUberOrderRing();
                  setAdminRingMutedForIds((prev) => [...prev, unackedPendingOrder.id]);
                  setActiveTab('orders');
                  setStatusFilter('Pending');
                  sound.playSuccessChime();
                }}
                className="px-4 py-2 rounded-xl bg-[#36A84C] hover:bg-[#2d8d3f] text-white font-black text-xs shadow-md cursor-pointer"
              >
                Open & Dispatch Order →
              </button>
            </div>
          </div>
        )}

        {/* LIVE POPUP ALERT BANNER FOR NEW CUSTOMER SERVICE BOOKINGS */}
        {unackedServiceBooking && (
          <div className="bg-[#0F172A] text-white rounded-3xl p-4 sm:p-5 border-2 border-[#0284C7] shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-in fade-in">
            <div className="flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-[#0284C7] flex items-center justify-center shrink-0 animate-bounce">
                <Wrench className="w-6 h-6 text-white" />
              </div>
              <div className="text-xs space-y-0.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[10px] font-black uppercase tracking-wider bg-[#F69B19] text-white px-2 py-0.5 rounded-full">
                    New Service Technician Requested!
                  </span>
                  <span className="font-black text-sm text-white">{unackedServiceBooking.id}</span>
                  <span className="font-bold text-sky-300">{unackedServiceBooking.serviceLabel}</span>
                </div>
                <p className="text-slate-200 font-semibold">
                  👷 <strong>Selected Tech:</strong> {unackedServiceBooking.technicianName} ({unackedServiceBooking.technicianPhone})
                </p>
                <p className="text-slate-300">
                  🏠 <strong>Customer:</strong> {unackedServiceBooking.customer?.name} ({unackedServiceBooking.customer?.phone}) — "{unackedServiceBooking.issueDescription}"
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  sound.stopUberOrderRing();
                  setAdminServiceMutedForIds((prev) => [...prev, unackedServiceBooking.id]);
                  sound.playClick();
                }}
                className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs cursor-pointer"
              >
                Silence
              </button>
              <button
                type="button"
                onClick={async () => {
                  sound.stopUberOrderRing();
                  sound.playSuccessChime();
                  setAdminServiceMutedForIds((prev) => [...prev, unackedServiceBooking.id]);
                  await DataStore.updateServiceBooking(unackedServiceBooking.id, {
                    status: 'Approved & Sent to Technician',
                    adminApprovedAt: new Date().toISOString(),
                  });
                  setActiveTab('services');
                  showToast(`✓ Access granted to ${unackedServiceBooking.technicianName}!`);
                }}
                className="px-4 py-2 rounded-xl bg-[#36A84C] hover:bg-[#2d8d3f] text-white font-black text-xs shadow-md cursor-pointer"
              >
                Approve & Send to Tech ✓
              </button>
              <button
                type="button"
                onClick={() => {
                  setAdminServiceMutedForIds((prev) => [...prev, unackedServiceBooking.id]);
                  setActiveTab('services');
                }}
                className="px-3 py-2 rounded-xl bg-[#0284C7] hover:bg-[#0369a1] text-white font-bold text-xs cursor-pointer"
              >
                View Services →
              </button>
            </div>
          </div>
        )}
        
        {/* KPI Analytics Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 sm:gap-4">
          <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Products</span>
            <div className="text-2xl font-black text-slate-900 mt-1">{products.length}</div>
            <span className="text-[11px] text-[#36A84C] font-semibold">{products.filter(p => p.inStock).length} in stock</span>
          </div>

          <div className="bg-amber-50/70 p-4 rounded-2xl border border-amber-200 shadow-2xs">
            <span className="text-[10px] font-bold text-amber-800 uppercase tracking-wider">Discounted Items</span>
            <div className="text-2xl font-black text-[#36A84C] mt-1">
              {products.filter(p => p.discountPercent > 0).length}
            </div>
            <span className="text-[11px] text-emerald-700 font-medium">Offers active</span>
          </div>

          <div className="bg-blue-50/70 p-4 rounded-2xl border border-blue-200 shadow-2xs">
            <span className="text-[10px] font-bold text-blue-800 uppercase tracking-wider">In Packing</span>
            <div className="text-2xl font-black text-blue-600 mt-1">{packingCount}</div>
            <span className="text-[11px] text-blue-700 font-medium">At dispatch desk</span>
          </div>

          <div className="bg-purple-50/70 p-4 rounded-2xl border border-purple-200 shadow-2xs">
            <span className="text-[10px] font-bold text-purple-800 uppercase tracking-wider">Out for Delivery</span>
            <div className="text-2xl font-black text-purple-600 mt-1">{deliveryCount}</div>
            <span className="text-[11px] text-purple-700 font-medium">With rider on road</span>
          </div>

          <div className="bg-emerald-50/70 p-4 rounded-2xl border border-emerald-200 shadow-2xs">
            <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider">Delivered</span>
            <div className="text-2xl font-black text-emerald-600 mt-1">{deliveredCount}</div>
            <span className="text-[11px] text-emerald-700 font-medium">Total: Rs. {totalRevenue.toLocaleString()}</span>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center justify-between border-b border-slate-200 pb-2 overflow-x-auto">
          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setActiveTab('inventory')}
              className={`px-4 py-2 rounded-2xl text-xs sm:text-sm font-bold whitespace-nowrap transition cursor-pointer ${
                activeTab === 'inventory'
                  ? 'bg-[#36A84C] text-white shadow-md shadow-[#36A84C]/20'
                  : 'bg-white text-slate-600 hover:bg-slate-100'
              }`}
            >
              Grocery Inventory, Prices & Discounts ({products.length})
            </button>
            <button
              onClick={() => setActiveTab('orders')}
              className={`px-4 py-2 rounded-2xl text-xs sm:text-sm font-bold whitespace-nowrap transition cursor-pointer ${
                activeTab === 'orders'
                  ? 'bg-[#F69B19] text-white shadow-md shadow-[#F69B19]/20'
                  : 'bg-white text-slate-600 hover:bg-slate-100'
              }`}
            >
              Live Orders & Dispatch ({orders.length})
            </button>
            <button
              onClick={() => setActiveTab('customers')}
              className={`px-4 py-2 rounded-2xl text-xs sm:text-sm font-bold whitespace-nowrap transition cursor-pointer ${
                activeTab === 'customers'
                  ? 'bg-slate-900 text-white shadow-md'
                  : 'bg-white text-slate-600 hover:bg-slate-100'
              }`}
            >
              Registered Customers ({customers.length})
            </button>
            <button
              onClick={() => setActiveTab('riders')}
              className={`px-4 py-2 rounded-2xl text-xs sm:text-sm font-bold whitespace-nowrap flex items-center gap-1.5 transition cursor-pointer ${
                activeTab === 'riders'
                  ? 'bg-emerald-800 text-white shadow-md'
                  : 'bg-white text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Bike className="w-4 h-4" />
              <span>Riders ({riders.length})</span>
            </button>
            <button
              onClick={() => setActiveTab('services')}
              className={`px-4 py-2 rounded-2xl text-xs sm:text-sm font-bold whitespace-nowrap flex items-center gap-1.5 transition cursor-pointer ${
                activeTab === 'services'
                  ? 'bg-[#0284C7] text-white shadow-md'
                  : 'bg-white text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Wrench className="w-4 h-4" />
              <span>Services & Technicians ({serviceBookings.length})</span>
            </button>
          </div>
        </div>

        {/* TAB 1: INVENTORY & PRODUCT MANAGEMENT */}
        {activeTab === 'inventory' && (
          <div className="bg-white rounded-3xl p-5 border border-slate-200/90 shadow-sm space-y-4">
            
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="relative w-full sm:w-80">
                <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                <input
                  type="text"
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                  placeholder="Search products to change price or discount..."
                  className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-[#36A84C] outline-none"
                />
              </div>

              <div className="text-xs text-slate-500 font-medium hidden sm:block">
                Type price or discount % directly in the table & click <strong>✓</strong> to save
              </div>
            </div>

            {/* Products Table with Quick Inline Price & Discount Editors */}
            <div className="border border-slate-200 rounded-2xl overflow-hidden overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-4">Item & Photo</th>
                    <th className="py-3 px-3">Category</th>
                    <th className="py-3 px-3">Unit</th>
                    <th className="py-3 px-3 min-w-[150px]">
                      <div className="flex items-center gap-1 text-[#36A84C]">
                        <Tag className="w-3.5 h-3.5" />
                        <span>Price (Rs.)</span>
                      </div>
                    </th>
                    <th className="py-3 px-3 min-w-[150px]">
                      <div className="flex items-center gap-1 text-[#F69B19]">
                        <Percent className="w-3.5 h-3.5" />
                        <span>Discount (%)</span>
                      </div>
                    </th>
                    <th className="py-3 px-3">Stock Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {products
                    .filter((p) =>
                      p.name.toLowerCase().includes(productSearch.toLowerCase()) ||
                      p.sinhalaName?.toLowerCase().includes(productSearch.toLowerCase())
                    )
                    .map((prod) => {
                      // Price editing
                      const isEditingPrice = inlineEditingPrices[prod.id] !== undefined;
                      const currentPriceVal = isEditingPrice ? inlineEditingPrices[prod.id] : prod.price;
                      const priceChanged = isEditingPrice && Number(inlineEditingPrices[prod.id]) !== prod.price;

                      // Discount editing
                      const isEditingDiscount = inlineEditingDiscounts[prod.id] !== undefined;
                      const currentDiscountVal = isEditingDiscount ? inlineEditingDiscounts[prod.id] : (prod.discountPercent || 0);
                      const discountChanged = isEditingDiscount && Number(inlineEditingDiscounts[prod.id]) !== (prod.discountPercent || 0);

                      return (
                        <tr key={prod.id} className="hover:bg-slate-50/50">
                          <td className="py-3 px-4 flex items-center gap-3">
                            <img
                              src={prod.image}
                              alt={prod.name}
                              onError={(e) => {
                                e.target.onerror = null;
                                e.target.src = './logo.jpg';
                              }}
                              className="w-11 h-11 rounded-xl object-cover border border-slate-200 shrink-0"
                            />
                            <div>
                              <div className="font-bold text-slate-900 flex items-center gap-1.5">
                                <span>{prod.name}</span>
                                {prod.popular && (
                                  <span className="bg-[#F69B19] text-white text-[9px] font-black px-1.5 py-0.2 rounded-full">
                                    HOT
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-slate-400 font-medium">{prod.sinhalaName}</div>
                            </div>
                          </td>
                          <td className="py-3 px-3 capitalize text-slate-600">{prod.category}</td>
                          <td className="py-3 px-3 text-slate-600 font-semibold">{prod.unit}</td>
                          
                          {/* INLINE QUICK PRICE INPUT & SAVE BUTTON */}
                          <td className="py-3 px-3">
                            <div className="flex items-center gap-1.5">
                              <div className="relative flex items-center">
                                <span className="absolute left-2.5 text-[11px] text-slate-400 font-bold select-none">
                                  Rs.
                                </span>
                                <input
                                  type="number"
                                  value={currentPriceVal}
                                  onChange={(e) => handleInlinePriceChange(prod.id, e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') handleSaveInlinePrice(prod);
                                  }}
                                  className={`pl-8 pr-2 py-1.5 w-24 rounded-xl font-mono font-bold text-xs border outline-none transition ${
                                    priceChanged
                                      ? 'border-[#F69B19] bg-amber-50/70 text-slate-900 ring-2 ring-[#F69B19]/30'
                                      : 'border-slate-200 bg-white text-slate-800 focus:border-[#36A84C] focus:ring-1 focus:ring-[#36A84C]'
                                  }`}
                                  placeholder="0"
                                />
                              </div>

                              {priceChanged && (
                                <button
                                  onClick={() => handleSaveInlinePrice(prod)}
                                  className="p-1.5 rounded-xl bg-[#36A84C] hover:bg-[#2d8d3f] text-white shadow-xs transition cursor-pointer"
                                  title="Save New Price"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                            {prod.oldPrice && prod.oldPrice !== prod.price && (
                              <div className="text-[10px] text-slate-400 line-through mt-0.5">
                                was Rs. {prod.oldPrice.toLocaleString()}
                              </div>
                            )}
                          </td>

                          {/* INLINE MANUAL DISCOUNT INPUT & SAVE */}
                          <td className="py-3 px-3">
                            <div className="flex items-center gap-1.5">
                              <div className="relative flex items-center">
                                <input
                                  type="number"
                                  min="0"
                                  max="90"
                                  value={currentDiscountVal}
                                  onChange={(e) => handleInlineDiscountChange(prod.id, e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') handleSaveInlineDiscount(prod);
                                  }}
                                  className={`pl-2 pr-6 py-1.5 w-20 rounded-xl font-mono font-bold text-xs border outline-none transition ${
                                    discountChanged
                                      ? 'border-[#36A84C] bg-emerald-50 text-slate-900 ring-2 ring-[#36A84C]/30'
                                      : Number(currentDiscountVal) > 0
                                      ? 'border-emerald-300 bg-emerald-50/60 text-[#36A84C]'
                                      : 'border-slate-200 bg-white text-slate-800'
                                  }`}
                                />
                                <span className="absolute right-2 text-[11px] text-slate-400 font-bold select-none">
                                  %
                                </span>
                              </div>

                              {discountChanged && (
                                <button
                                  onClick={() => handleSaveInlineDiscount(prod)}
                                  className="p-1.5 rounded-xl bg-[#36A84C] hover:bg-[#2d8d3f] text-white shadow-xs transition cursor-pointer"
                                  title="Save Discount"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>

                            {Number(prod.discountPercent) > 0 && !discountChanged && (
                              <div className="text-[10px] text-[#36A84C] font-extrabold mt-0.5">
                                {prod.discountPercent}% OFF Active
                              </div>
                            )}
                          </td>

                          <td className="py-3 px-3">
                            <button
                              onClick={() => {
                                sound.playClick();
                                onUpdateProductStock(prod.id, !prod.inStock);
                              }}
                              className={`px-3 py-1 rounded-full font-bold text-[11px] transition cursor-pointer ${
                                prod.inStock
                                  ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                                  : 'bg-red-100 text-red-800 hover:bg-red-200'
                              }`}
                            >
                              {prod.inStock ? 'In Stock (Active)' : 'Out of Stock'}
                            </button>
                          </td>
                          <td className="py-3 px-4 text-right">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                onClick={() => {
                                  sound.playClick();
                                  setEditingProduct(prod);
                                  setShowProductModal(true);
                                }}
                                className="p-1.5 rounded-lg hover:bg-emerald-50 text-[#36A84C] hover:text-[#2d8d3f] transition cursor-pointer"
                                title="Edit Item Details"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>

                              {onDeleteProduct && (
                                <button
                                  onClick={() => {
                                    if (confirm(`Are you sure you want to delete "${prod.name}" from store?`)) {
                                      sound.playClick();
                                      onDeleteProduct(prod.id);
                                    }
                                  }}
                                  className="p-1.5 rounded-lg hover:bg-red-50 text-slate-400 hover:text-red-600 transition cursor-pointer"
                                  title="Delete Item"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>

          </div>
        )}

        {/* TAB 2: LIVE ORDERS & DISPATCH */}
        {activeTab === 'orders' && (
          <div className="space-y-4">

            {/* Store Pickup Hub Configuration Card (Synced to Rider Pickup Maps) */}
            <div className="bg-white rounded-3xl p-4 border border-emerald-200 shadow-2xs space-y-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-emerald-100 text-[#15803D] flex items-center justify-center">
                    <Store className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="font-black text-slate-900">
                      Store Pickup Location (Riders Pick Up Orders Here)
                    </div>
                    <div className="text-[11px] text-slate-500">
                      <strong>{storePickup?.name || DEFAULT_STORE_PICKUP.name}</strong> — {storePickup?.formattedAddress || DEFAULT_STORE_PICKUP.formattedAddress}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setPickupForm(storePickup || DEFAULT_STORE_PICKUP);
                    setEditingPickup(!editingPickup);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-[#15803D] font-bold transition cursor-pointer"
                >
                  {editingPickup ? 'Close' : 'Edit Store Pickup Location'}
                </button>
              </div>

              {editingPickup && (
                <div className="space-y-3 pt-3 border-t border-slate-100">
                  {/* Partner Shops Quick Switcher */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-bold text-slate-500 mr-1">Switch Active Shop:</span>
                    {partnerShops.map((shop) => {
                      const active = storePickup?.name === shop.name;
                      return (
                        <button
                          key={shop.id || shop.name}
                          type="button"
                          onClick={() => {
                            setPickupForm(shop);
                            sound.playClick();
                          }}
                          className={`px-2.5 py-1 rounded-xl text-[11px] font-bold border transition cursor-pointer ${
                            active
                              ? 'bg-[#36A84C] text-white border-[#36A84C]'
                              : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-emerald-50'
                          }`}
                        >
                          {shop.name}
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      onClick={() => setShowAddShopForm(!showAddShopForm)}
                      className="px-2.5 py-1 rounded-xl text-[11px] font-black bg-[#F69B19]/15 text-[#d97706] hover:bg-[#F69B19]/25 cursor-pointer"
                    >
                      + Add Partner Shop
                    </button>
                  </div>

                  {showAddShopForm && (
                    <div className="p-3 rounded-2xl bg-amber-50/70 border border-amber-200 grid grid-cols-1 sm:grid-cols-4 gap-2">
                      <input
                        type="text"
                        placeholder="New Shop Name (e.g. Cargills Food City)"
                        value={newShopForm.name}
                        onChange={(e) => setNewShopForm({ ...newShopForm, name: e.target.value })}
                        className="px-2.5 py-1.5 rounded-xl border border-amber-200 bg-white outline-none"
                      />
                      <input
                        type="text"
                        placeholder="Shop Address"
                        value={newShopForm.formattedAddress}
                        onChange={(e) => setNewShopForm({ ...newShopForm, formattedAddress: e.target.value })}
                        className="px-2.5 py-1.5 rounded-xl border border-amber-200 bg-white outline-none sm:col-span-2"
                      />
                      <div className="flex gap-1.5">
                        <input
                          type="text"
                          placeholder="Shop Phone"
                          value={newShopForm.phone}
                          onChange={(e) => setNewShopForm({ ...newShopForm, phone: e.target.value })}
                          className="w-full px-2.5 py-1.5 rounded-xl border border-amber-200 bg-white outline-none"
                        />
                        <button
                          type="button"
                          onClick={async () => {
                            if (!newShopForm.name.trim() || !newShopForm.formattedAddress.trim()) return;
                            const createdShop = {
                              id: `shop-${Date.now()}`,
                              name: newShopForm.name.trim(),
                              formattedAddress: newShopForm.formattedAddress.trim(),
                              phone: newShopForm.phone.trim(),
                              lat: Number(newShopForm.lat) || 6.9271,
                              lng: Number(newShopForm.lng) || 79.8612,
                            };
                            const nextList = [...partnerShops, createdShop];
                            if (onUpdatePartnerShops) await onUpdatePartnerShops(nextList);
                            setPickupForm(createdShop);
                            setNewShopForm({ name: '', formattedAddress: '', phone: '', lat: 6.9271, lng: 79.8612 });
                            setShowAddShopForm(false);
                            showToast(`✓ Added "${createdShop.name}" to Partner Shops!`);
                          }}
                          className="px-3 py-1.5 rounded-xl bg-[#F69B19] text-white font-black shrink-0 cursor-pointer"
                        >
                          Add
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                    <input
                      type="text"
                      placeholder="Store / Branch Name"
                      value={pickupForm.name || ''}
                      onChange={(e) => setPickupForm({ ...pickupForm, name: e.target.value })}
                      className="px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#36A84C]"
                    />
                    <input
                      type="text"
                      placeholder="Store Full Address"
                      value={pickupForm.formattedAddress || ''}
                      onChange={(e) => setPickupForm({ ...pickupForm, formattedAddress: e.target.value })}
                      className="px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#36A84C] sm:col-span-2"
                    />
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          if (!navigator.geolocation) return;
                          navigator.geolocation.getCurrentPosition((pos) => {
                            setPickupForm((prev) => ({
                              ...prev,
                              lat: Number(pos.coords.latitude.toFixed(6)),
                              lng: Number(pos.coords.longitude.toFixed(6)),
                            }));
                          });
                        }}
                        className="px-2.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[11px] cursor-pointer"
                      >
                        Use GPS
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          sound.playSuccessChime();
                          if (onUpdateStorePickup) {
                            await onUpdateStorePickup(pickupForm);
                          }
                          setEditingPickup(false);
                          showToast('✓ Default Store Pickup Location synced live to all Riders!');
                        }}
                        className="flex-1 px-3 py-2 rounded-xl bg-[#36A84C] hover:bg-[#2d8d3f] text-white font-black cursor-pointer"
                      >
                        Save Pickup Hub
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
            
            {/* Filter Pills */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs">
              {['all', 'Pending', 'Packing', 'Out for Delivery', 'Delivered'].map((status) => (
                <button
                  key={status}
                  onClick={() => setStatusFilter(status)}
                  className={`px-3 py-1.5 rounded-xl font-bold whitespace-nowrap transition cursor-pointer ${
                    statusFilter === status
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {status === 'all' ? 'All Orders' : status}
                </button>
              ))}
            </div>

            {/* Order Cards */}
            <div className="space-y-4">
              {filteredOrders.length === 0 ? (
                <div className="bg-white rounded-3xl p-10 text-center border border-slate-200 text-slate-400">
                  <Package className="w-12 h-12 mx-auto mb-2 opacity-50" />
                  <p className="font-bold text-sm text-slate-700">No orders found in this filter</p>
                </div>
              ) : (
                filteredOrders.map((order) => {
                  const googleMapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${order.location.lat},${order.location.lng}`;
                  
                  return (
                    <div
                      key={order.id}
                      className="bg-white rounded-3xl p-5 border border-slate-200/90 shadow-sm hover:shadow-md transition space-y-4"
                    >
                      {/* Order Header Bar */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                        <div className="flex items-center gap-2.5 flex-wrap">
                          <span className="font-black text-slate-900 text-base">{order.id}</span>
                          <span className="text-xs text-slate-500 font-medium">
                            {new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} • {new Date(order.createdAt).toLocaleDateString()}
                          </span>
                          <span
                            className={`text-xs font-black px-2.5 py-0.5 rounded-full ${
                              order.orderStatus === 'Pending'
                                ? 'bg-amber-100 text-amber-800 animate-pulse'
                                : order.orderStatus === 'Packing'
                                ? 'bg-blue-100 text-blue-800'
                                : order.orderStatus === 'Out for Delivery'
                                ? 'bg-purple-100 text-purple-800'
                                : 'bg-emerald-100 text-emerald-800'
                            }`}
                          >
                            {order.orderStatus}
                          </span>
                          {order.assignedRider?.name && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold bg-emerald-50 text-[#15803D] border border-emerald-200 px-2 py-0.5 rounded-full">
                              <Bike className="w-3 h-3" /> {order.assignedRider.name} ({order.deliveryStage || 'active'})
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-2 flex-wrap">
                          <div className="flex items-center gap-1 bg-emerald-50 border border-emerald-200 rounded-xl px-2 py-1 text-[11px]">
                            <Store className="w-3.5 h-3.5 text-[#15803D]" />
                            <select
                              value={order.pickupLocation?.name || storePickup?.name || DEFAULT_STORE_PICKUP.name}
                              onChange={(e) => {
                                const chosen = partnerShops.find((s) => s.name === e.target.value);
                                if (chosen && onAssignOrderShop) {
                                  sound.playClick();
                                  onAssignOrderShop(order.id, chosen);
                                  showToast(`✓ Order ${order.id} pickup set to ${chosen.name}`);
                                }
                              }}
                              className="bg-transparent font-bold text-[#15803D] outline-none cursor-pointer max-w-[180px]"
                              title="Select which Pickup Shop the Rider picks up this order from"
                            >
                              {partnerShops.map((s) => (
                                <option key={s.id || s.name} value={s.name}>
                                  {s.name}
                                </option>
                              ))}
                            </select>
                          </div>

                          <button
                            onClick={() => {
                              sound.playClick();
                              setSelectedInvoiceOrder(order);
                            }}
                            className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs flex items-center gap-1.5 transition cursor-pointer"
                          >
                            <FileText className="w-3.5 h-3.5 text-[#36A84C]" />
                            <span>Full Bill & Pack</span>
                          </button>

                          <button
                            onClick={() => {
                              sound.playClick();
                              printOrderInvoice(order);
                            }}
                            className="px-3 py-1.5 rounded-xl bg-[#F69B19] hover:bg-[#e0890f] text-white font-black text-xs flex items-center gap-1.5 shadow-xs transition cursor-pointer"
                            title="Print Customer Bill & Packing Slip"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            <span>Print Bill</span>
                          </button>

                          <a
                            href={googleMapsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-3 py-1 rounded-xl bg-[#36A84C] hover:bg-[#2e9241] text-white font-bold text-xs flex items-center gap-1.5 shadow-2xs transition"
                          >
                            <MapPin className="w-3.5 h-3.5" />
                            <span>Open in Google Maps Navigation</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </div>
                      </div>

                      {/* Main Order Details & Map Grid */}
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        
                        {/* Customer & Address Details */}
                        <div className="space-y-2 text-xs text-slate-600 bg-slate-50/70 p-3.5 rounded-2xl border border-slate-100">
                          <div className="font-bold text-slate-900 uppercase text-[11px] text-slate-400">
                            Customer & Delivery
                          </div>
                          <div className="font-bold text-slate-900 text-sm flex items-center gap-1.5 flex-wrap">
                            <span>{order.customer.name}</span>
                            {order.customer.username && (
                              <span className="text-[10px] font-bold bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded-full">
                                @{order.customer.username}
                              </span>
                            )}
                          </div>
                          
                          <div className="flex items-center gap-1.5 font-bold text-[#36A84C] flex-wrap">
                            <Phone className="w-3.5 h-3.5" />
                            <a href={`tel:${order.customer.phone}`} className="hover:underline">
                              {order.customer.phone} (Click to Call)
                            </a>
                            {order.customer.altPhone && (
                              <span className="text-[11px] text-slate-500 font-semibold">
                                • Alt: {order.customer.altPhone}
                              </span>
                            )}
                          </div>
                          {order.customer.email && (
                            <div className="text-[11px] text-slate-500">{order.customer.email}</div>
                          )}

                          <div className="pt-1.5 space-y-2">
                            {/* Delivery Destination Box */}
                            <div className="bg-emerald-50/70 border border-emerald-200 p-2.5 rounded-xl space-y-0.5">
                              <div className="flex items-center justify-between gap-2 flex-wrap">
                                <span className="text-[10px] font-black uppercase tracking-wider text-emerald-800 flex items-center gap-1">
                                  <Home className="w-3 h-3" />
                                  Deliver To ({order.location?.deliveryLabel || 'Drop Destination'})
                                </span>
                                {order.hasDifferentDeliveryAddress && (
                                  <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 border border-amber-200">
                                    Custom Address
                                  </span>
                                )}
                              </div>
                              <div className="font-semibold text-slate-800">
                                {order.location.houseNo ? `${order.location.houseNo}, ` : ''}
                                {order.location.streetAddress ? `${order.location.streetAddress}, ` : ''}
                                {order.location.formattedAddress}
                              </div>
                              <div className="text-[11px] text-slate-500 font-mono">
                                Drop GPS: {order.location.lat.toFixed(5)}, {order.location.lng.toFixed(5)}
                              </div>
                            </div>

                            {/* Customer's Current Ordering Location (Live GPS) */}
                            {order.customerLiveLocation?.lat && (
                              <div className="bg-sky-50 border border-sky-200 p-2.5 rounded-xl space-y-0.5">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-[10px] font-black uppercase tracking-wider text-sky-900 flex items-center gap-1">
                                    <Compass className="w-3 h-3 text-sky-600" />
                                    Customer Currently At (Live GPS)
                                  </span>
                                  <a
                                    href={`https://www.google.com/maps?q=${order.customerLiveLocation.lat},${order.customerLiveLocation.lng}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 text-[10px] font-bold text-sky-700 hover:underline"
                                  >
                                    <span>View Map</span>
                                    <ExternalLink className="w-2.5 h-2.5" />
                                  </a>
                                </div>
                                <div className="font-semibold text-sky-950 text-[11px]">
                                  {order.customerLiveLocation.formattedAddress}
                                </div>
                                <div className="text-[10px] text-sky-700 font-mono">
                                  GPS: {order.customerLiveLocation.lat.toFixed(5)}, {order.customerLiveLocation.lng.toFixed(5)}
                                </div>
                              </div>
                            )}

                            {order.location.landmark && (
                              <div className="text-slate-600">
                                <strong>Landmark:</strong> {order.location.landmark}
                              </div>
                            )}
                            {order.location.notes && (
                              <div className="text-amber-800 bg-amber-50 p-1.5 rounded-lg border border-amber-200">
                                <strong>Note:</strong> "{order.location.notes}"
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Itemized Packing List & Complete Customer Bill */}
                        <div className="space-y-2.5 text-xs bg-slate-50/70 p-3.5 rounded-2xl border border-slate-200/80 flex flex-col justify-between">
                          {(() => {
                            const fin = computeOrderFinancials(order);
                            const orderPackedMap = packedItemsByOrder[order.id] || {};
                            const packedCount = fin.items.filter(
                              (item, idx) => Boolean(orderPackedMap[`${item.id || idx}-${idx}`])
                            ).length;

                            return (
                              <>
                                <div>
                                  <div className="flex items-center justify-between gap-2 mb-2">
                                    <div className="font-bold uppercase text-[11px] text-slate-500">
                                      Packing List &amp; Bill ({packedCount}/{fin.items.length} packed • {fin.totalUnits} pcs)
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        sound.playClick();
                                        togglePackAllOrder(order);
                                      }}
                                      className="text-[10px] font-black px-2 py-0.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 cursor-pointer"
                                    >
                                      {packedCount === fin.items.length && fin.items.length > 0 ? 'Uncheck All' : 'Check All'}
                                    </button>
                                  </div>

                                  <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
                                    {fin.items.map((item, idx) => {
                                      const itemKey = `${item.id || idx}-${idx}`;
                                      const isPacked = Boolean(orderPackedMap[itemKey]);
                                      const qty = Number(item.quantity || 1);
                                      const unitPrice = Number(item.price || 0);
                                      const origPrice = Number(item.originalPrice) > unitPrice ? Number(item.originalPrice) : unitPrice;
                                      const lineDisc = Math.max(0, (origPrice - unitPrice) * qty);

                                      return (
                                        <div
                                          key={itemKey}
                                          onClick={() => {
                                            sound.playClick();
                                            togglePackItem(order.id, itemKey);
                                          }}
                                          className={`flex items-start justify-between gap-2 p-1.5 rounded-xl border transition cursor-pointer ${
                                            isPacked
                                              ? 'bg-emerald-50/80 border-emerald-200'
                                              : 'bg-white border-slate-100 hover:border-slate-300'
                                          }`}
                                        >
                                          <div className="flex items-start gap-2 min-w-0">
                                            {isPacked ? (
                                              <CheckSquare className="w-4 h-4 text-[#36A84C] shrink-0 mt-0.5" />
                                            ) : (
                                              <Square className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                                            )}
                                            <div className="min-w-0">
                                              <div className={`font-bold text-slate-800 leading-snug ${isPacked ? 'line-through text-slate-500' : ''}`}>
                                                <span className="inline-block bg-slate-900 text-white text-[10px] font-black px-1.5 py-0.2 rounded mr-1">
                                                  {qty}x
                                                </span>
                                                {item.name}
                                              </div>
                                              <div className="text-[10px] text-slate-500 flex items-center gap-1.5 flex-wrap mt-0.5">
                                                <span>{item.unit}</span>
                                                <span>•</span>
                                                <span>@ Rs. {unitPrice.toLocaleString()}</span>
                                                {lineDisc > 0 && (
                                                  <span className="text-[#36A84C] font-extrabold">
                                                    (-Rs. {lineDisc.toLocaleString()} off)
                                                  </span>
                                                )}
                                              </div>
                                            </div>
                                          </div>
                                          <span className="font-mono font-bold text-slate-900 shrink-0">
                                            Rs. {(unitPrice * qty).toLocaleString()}
                                          </span>
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>

                                <div className="pt-2.5 border-t border-slate-200 space-y-1 text-[11px]">
                                  <div className="flex justify-between text-slate-600">
                                    <span>Items Subtotal</span>
                                    <span className="font-semibold">Rs. {fin.subtotalGross.toLocaleString()}</span>
                                  </div>
                                  <div className="flex justify-between text-[#36A84C] font-bold">
                                    <span>Discount</span>
                                    <span>{fin.effectiveDiscount > 0 ? `- Rs. ${fin.effectiveDiscount.toLocaleString()}` : 'Rs. 0'}</span>
                                  </div>
                                  <div className="flex justify-between text-slate-600">
                                    <span>Delivery Fee</span>
                                    <span className="font-semibold">
                                      {fin.deliveryFee === 0 ? 'FREE' : `Rs. ${fin.deliveryFee.toLocaleString()}`}
                                    </span>
                                  </div>
                                  <div className="pt-1.5 border-t border-slate-200 flex justify-between items-center font-black text-slate-900 text-sm">
                                    <div>
                                      <div>Grand Total</div>
                                      <div className="text-[10px] font-semibold text-slate-500">
                                        {order.paymentMethod}
                                      </div>
                                    </div>
                                    <span className="text-[#36A84C] text-base">Rs. {fin.grandTotal.toLocaleString()}</span>
                                  </div>
                                </div>
                              </>
                            );
                          })()}
                        </div>

                        {/* Embedded Interactive Map Preview */}
                        <div className="h-44 rounded-2xl overflow-hidden border border-slate-200">
                          <InteractiveMap
                            coords={order.location}
                            interactive={false}
                            height="100%"
                            showDeliveryRadius={true}
                          />
                        </div>

                      </div>

                      {/* One-Click Status Update Actions */}
                      <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                        <div className="text-xs text-slate-500 font-semibold">
                          Advance Delivery Pipeline:
                        </div>

                        <div className="flex items-center gap-2 flex-wrap">
                          <button
                            onClick={() => {
                              sound.playClick();
                              onUpdateOrderStatus(order.id, 'Packing');
                            }}
                            className={`px-3 py-1.5 rounded-xl font-bold text-xs transition cursor-pointer ${
                              order.orderStatus === 'Packing'
                                ? 'bg-blue-600 text-white'
                                : 'bg-slate-100 text-slate-700 hover:bg-blue-50 hover:text-blue-700'
                            }`}
                          >
                            1. Packing Order
                          </button>

                          <button
                            onClick={() => {
                              sound.playClick();
                              onUpdateOrderStatus(order.id, 'Out for Delivery');
                            }}
                            className={`px-3 py-1.5 rounded-xl font-bold text-xs transition cursor-pointer ${
                              order.orderStatus === 'Out for Delivery'
                                ? 'bg-purple-600 text-white'
                                : 'bg-slate-100 text-slate-700 hover:bg-purple-50 hover:text-purple-700'
                            }`}
                          >
                            2. Out for Delivery
                          </button>

                          <button
                            onClick={() => {
                              sound.playSuccessChime();
                              onUpdateOrderStatus(order.id, 'Delivered');
                            }}
                            className={`px-3 py-1.5 rounded-xl font-bold text-xs transition cursor-pointer ${
                              order.orderStatus === 'Delivered'
                                ? 'bg-[#36A84C] text-white'
                                : 'bg-slate-100 text-slate-700 hover:bg-emerald-50 hover:text-emerald-700'
                            }`}
                          >
                            3. Mark Delivered ✓
                          </button>

                          {onDeleteOrder && (
                            confirmDeleteOrderId === order.id ? (
                              <div className="flex items-center gap-1.5 bg-red-50 border border-red-200 px-2 py-1 rounded-xl">
                                <span className="text-[11px] font-black text-red-700">Delete?</span>
                                <button
                                  type="button"
                                  disabled={deletingOrderId === order.id}
                                  onClick={async () => {
                                    sound.playClick();
                                    setDeletingOrderId(order.id);
                                    try {
                                      await onDeleteOrder(order.id);
                                      if (selectedInvoiceOrder?.id === order.id) {
                                        setSelectedInvoiceOrder(null);
                                      }
                                      setConfirmDeleteOrderId(null);
                                      showToast(`✓ Order ${order.id} deleted permanently.`);
                                    } finally {
                                      setDeletingOrderId(null);
                                    }
                                  }}
                                  className="px-2.5 py-1 rounded-lg bg-red-600 hover:bg-red-700 text-white font-black text-[11px] cursor-pointer disabled:opacity-60"
                                >
                                  {deletingOrderId === order.id ? 'Deleting...' : 'Yes, Delete'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteOrderId(null)}
                                  className="px-2 py-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-600 font-bold text-[11px] cursor-pointer"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  sound.playClick();
                                  setConfirmDeleteOrderId(order.id);
                                }}
                                className="px-3 py-1.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 font-bold text-xs flex items-center gap-1.5 transition cursor-pointer"
                                title="Delete this order from Live Orders & Dispatch"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Delete Order</span>
                              </button>
                            )
                          )}
                        </div>
                      </div>

                    </div>
                  );
                })
              )}
            </div>

          </div>
        )}

        {/* TAB 3: REGISTERED CUSTOMERS DIRECTORY (FULL DELIVERY DETAILS) */}
        {activeTab === 'customers' && (
          <div className="bg-white rounded-3xl p-5 border border-slate-200/90 shadow-sm space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div>
                <h2 className="text-base font-black text-slate-900">
                  Registered Customers & Full Delivery Details ({customers.length})
                </h2>
                <p className="text-xs text-slate-500">
                  All customer profiles synced from Firebase Cloud with full phone & doorstep delivery addresses
                </p>
              </div>
            </div>

            {customers.length === 0 ? (
              <div className="py-12 text-center text-slate-400 text-xs space-y-1">
                <p className="font-bold text-slate-600 text-sm">No registered customers yet</p>
                <p>When customers sign up on the storefront, their complete delivery profiles appear here live.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {customers.map((cust) => (
                  <div
                    key={cust.username || cust.id}
                    className="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-2 text-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-black text-slate-900 text-sm">{cust.name}</div>
                        <span className="inline-block text-[10px] font-bold bg-[#36A84C]/10 text-[#36A84C] px-2 py-0.5 rounded-full mt-0.5">
                          @{cust.username}
                        </span>
                      </div>
                      <a
                        href={`tel:${cust.phone}`}
                        className="px-2.5 py-1.5 rounded-xl bg-[#36A84C] text-white font-bold text-[11px] flex items-center gap-1 hover:bg-[#2d8d3f]"
                      >
                        <Phone className="w-3 h-3" />
                        <span>Call</span>
                      </a>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-slate-600 pt-1">
                      <div>
                        <strong>Phone:</strong> {cust.phone}
                      </div>
                      {cust.altPhone && (
                        <div>
                          <strong>WhatsApp / Alt:</strong> {cust.altPhone}
                        </div>
                      )}
                      {cust.email && (
                        <div className="sm:col-span-2">
                          <strong>Email:</strong> {cust.email}
                        </div>
                      )}
                    </div>

                    <div className="bg-white p-2.5 rounded-xl border border-slate-200/80 space-y-1 text-slate-700">
                      <div>
                        <strong>Address:</strong>{' '}
                        {[cust.houseNo, cust.streetAddress, cust.city].filter(Boolean).join(', ')}
                      </div>
                      {cust.landmark && (
                        <div>
                          <strong>Landmark:</strong> {cust.landmark}
                        </div>
                      )}
                      {cust.deliveryNotes && (
                        <div className="text-amber-800">
                          <strong>Notes:</strong> {cust.deliveryNotes}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 4: PICKME-STYLE REGISTERED RIDERS DIRECTORY & DOCUMENT VERIFICATION */}
        {activeTab === 'riders' && (
          <div className="bg-white rounded-3xl p-5 border border-slate-200/90 shadow-sm space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div>
                <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
                  <Bike className="w-5 h-5 text-[#36A84C]" />
                  <span>Registered Delivery Riders & Verification ({riders.length})</span>
                </h2>
                <p className="text-xs text-slate-500">
                  Full PickMe-style Rider KYC profiles (NIC, Driving License, Vehicle Plate, Bank Details & Uploaded Verification Photos)
                </p>
              </div>
            </div>

            {riders.length === 0 ? (
              <div className="py-12 text-center text-slate-400 text-xs space-y-1">
                <Bike className="w-10 h-10 mx-auto opacity-40 text-[#36A84C]" />
                <p className="font-bold text-slate-600 text-sm">No riders registered yet</p>
                <p>When riders sign up in Rider Dispatch, their complete verification profiles appear here live.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {riders.map((rider) => {
                  const isExpanded = Boolean(expandedRiderDocs[rider.username]);
                  const vStatus = rider.verificationStatus || 'Approved';
                  return (
                    <div
                      key={rider.username || rider.id}
                      className="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-3 text-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 rounded-2xl bg-white border border-slate-200 overflow-hidden flex items-center justify-center shrink-0">
                            {rider.profilePhoto ? (
                              <img src={rider.profilePhoto} alt={rider.fullName} className="w-full h-full object-cover" />
                            ) : (
                              <Bike className="w-5 h-5 text-[#36A84C]" />
                            )}
                          </div>
                          <div>
                            <div className="font-black text-slate-900 text-sm flex items-center gap-2 flex-wrap">
                              <span>{rider.fullName}</span>
                              <span
                                className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                                  vStatus === 'Suspended'
                                    ? 'bg-red-100 text-red-700'
                                    : vStatus === 'Pending Review'
                                    ? 'bg-amber-100 text-amber-800'
                                    : 'bg-emerald-100 text-[#15803D]'
                                }`}
                              >
                                {vStatus}
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-500">
                              {rider.riderCode || `@${rider.username}`} • {rider.operatingZone} •{' '}
                              <span className={rider.isOnline ? 'text-[#36A84C] font-bold' : 'text-slate-400'}>
                                {rider.isOnline ? '● Online' : '○ Offline'}
                              </span>
                            </div>
                          </div>
                        </div>

                        <a
                          href={`tel:${rider.phone}`}
                          className="px-2.5 py-1.5 rounded-xl bg-[#36A84C] text-white font-bold text-[11px] flex items-center gap-1 hover:bg-[#2d8d3f]"
                        >
                          <Phone className="w-3 h-3" />
                          <span>Call</span>
                        </a>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 bg-white p-3 rounded-xl border border-slate-200/80 text-slate-700">
                        <div className="space-y-1">
                          <div className="font-black text-slate-900 flex items-center gap-1 text-[11px]">
                            <CreditCard className="w-3.5 h-3.5 text-[#36A84C]" /> ID & Contact
                          </div>
                          <div><strong>Phone:</strong> {rider.phone}</div>
                          {rider.emergencyContactPhone && (
                            <div><strong>Emergency:</strong> {rider.emergencyContactName} ({rider.emergencyContactPhone})</div>
                          )}
                          <div><strong>NIC:</strong> <span className="font-mono">{rider.nicNumber}</span></div>
                          <div><strong>License:</strong> <span className="font-mono">{rider.licenseNumber}</span></div>
                        </div>

                        <div className="space-y-1">
                          <div className="font-black text-slate-900 flex items-center gap-1 text-[11px]">
                            <Landmark className="w-3.5 h-3.5 text-[#F69B19]" /> Vehicle & Bank
                          </div>
                          <div><strong>Vehicle:</strong> {rider.vehicleType} ({rider.vehicleBrandModel})</div>
                          <div><strong>Plate:</strong> <span className="font-mono font-bold">{rider.vehiclePlateNumber}</span></div>
                          <div><strong>Bank:</strong> {rider.bankName} ({rider.bankBranch || 'Branch'})</div>
                          <div><strong>Acc No:</strong> <span className="font-mono">{rider.accountNumber}</span></div>
                        </div>
                      </div>

                      {/* Toggle Uploaded Docs */}
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedRiderDocs((prev) => ({
                              ...prev,
                              [rider.username]: !prev[rider.username],
                            }))
                          }
                          className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 font-bold text-[11px] cursor-pointer"
                        >
                          {isExpanded ? 'Hide Uploaded Docs ▲' : 'View NIC / License / Vehicle Photos ▼'}
                        </button>

                        <div className="flex items-center gap-1.5">
                          {vStatus !== 'Approved' && (
                            <button
                              type="button"
                              onClick={() => {
                                sound.playSuccessChime();
                                if (onUpdateRiderStatus) onUpdateRiderStatus(rider.username, 'Approved');
                                showToast(`✓ ${rider.fullName} approved & verified!`);
                              }}
                              className="px-3 py-1.5 rounded-xl bg-[#36A84C] hover:bg-[#2d8d3f] text-white font-bold text-[11px] flex items-center gap-1 cursor-pointer"
                            >
                              <ShieldCheck className="w-3.5 h-3.5" />
                              <span>Verify / Approve</span>
                            </button>
                          )}
                          {vStatus !== 'Suspended' && (
                            <button
                              type="button"
                              onClick={() => {
                                sound.playClick();
                                if (onUpdateRiderStatus) onUpdateRiderStatus(rider.username, 'Suspended');
                                showToast(`Rider ${rider.fullName} suspended.`);
                              }}
                              className="px-3 py-1.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 font-bold text-[11px] cursor-pointer"
                            >
                              Suspend
                            </button>
                          )}
                        </div>
                      </div>

                      {isExpanded && (
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-slate-200">
                          {[
                            { label: 'NIC Front', img: rider.nicFrontPhoto },
                            { label: 'NIC Back', img: rider.nicBackPhoto },
                            { label: 'License', img: rider.licensePhoto },
                            { label: 'Vehicle', img: rider.vehiclePhoto },
                          ].map((docItem) => (
                            <div key={docItem.label} className="bg-white rounded-xl p-1.5 border border-slate-200 text-center">
                              {docItem.img ? (
                                <img src={docItem.img} alt={docItem.label} className="w-full h-20 object-cover rounded-lg mb-1" />
                              ) : (
                                <div className="w-full h-20 rounded-lg bg-slate-100 flex items-center justify-center text-[10px] text-slate-400 mb-1">
                                  None
                                </div>
                              )}
                              <span className="text-[10px] font-bold text-slate-600">{docItem.label}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 5: HOME & OFFICE SERVICES + TECHNICIANS MANAGEMENT */}
        {activeTab === 'services' && (
          <AdminServicesTab
            technicians={technicians}
            serviceBookings={serviceBookings}
            onToast={showToast}
          />
        )}

      </div>

      {/* Bulk Daily Fast Price & Manual Discount Updater Modal */}
      {showBulkPriceModal && (
        <BulkPriceAndDiscountModal
          products={products}
          onClose={() => setShowBulkPriceModal(false)}
          onSaveAll={(priceMap, discountMap) => {
            sound.playSuccessChime();
            if (onBulkUpdatePrices) {
              onBulkUpdatePrices(priceMap, discountMap);
            }
            setShowBulkPriceModal(false);
            showToast('✓ All market prices and discounts updated successfully across store!');
          }}
        />
      )}

      {/* Product Add / Edit Modal */}
      {showProductModal && (
        <ProductEditModal
          product={editingProduct}
          existingProducts={products}
          onClose={() => setShowProductModal(false)}
          onSave={(prod) => {
            onSaveProduct(prod);
            setShowProductModal(false);
            showToast(`✓ "${prod.name}" saved successfully!`);
          }}
          onDelete={onDeleteProduct ? (id) => {
            onDeleteProduct(id);
            setShowProductModal(false);
            showToast('✓ Product removed from store.');
          } : null}
        />
      )}

      {/* Digital Bill & Packing Slip Modal */}
      {selectedInvoiceOrder && (
        <DigitalInvoice
          order={selectedInvoiceOrder}
          isAdminMode={true}
          packedMap={packedItemsByOrder[selectedInvoiceOrder.id] || {}}
          onTogglePack={(itemKey) => togglePackItem(selectedInvoiceOrder.id, itemKey)}
          onClose={() => setSelectedInvoiceOrder(null)}
        />
      )}

    </div>
  );
}

// Bulk / Daily Fast Price & Manual Discount Updater Modal Component
function BulkPriceAndDiscountModal({ products, onClose, onSaveAll }) {
  const [prices, setPrices] = useState(() => {
    const init = {};
    products.forEach((p) => {
      init[p.id] = p.price;
    });
    return init;
  });

  const [discounts, setDiscounts] = useState(() => {
    const init = {};
    products.forEach((p) => {
      init[p.id] = p.discountPercent || 0;
    });
    return init;
  });

  const [activeCategoryFilter, setActiveCategoryFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [batchDiscountVal, setBatchDiscountVal] = useState(10);

  const filtered = products.filter((p) => {
    const matchCat = activeCategoryFilter === 'all' || p.category === activeCategoryFilter;
    const matchQ = !searchTerm || p.name.toLowerCase().includes(searchTerm.toLowerCase()) || p.sinhalaName?.toLowerCase().includes(searchTerm.toLowerCase());
    return matchCat && matchQ;
  });

  const handlePriceChange = (id, val) => {
    setPrices((prev) => ({
      ...prev,
      [id]: val,
    }));
  };

  const handleDiscountChange = (id, val) => {
    setDiscounts((prev) => ({
      ...prev,
      [id]: Math.max(0, Math.min(99, Number(val) || 0)),
    }));
  };

  const handleApplyDiscountToAllFiltered = () => {
    const updated = { ...discounts };
    filtered.forEach((p) => {
      updated[p.id] = Number(batchDiscountVal) || 0;
    });
    setDiscounts(updated);
    sound.playClick();
  };

  const handleSave = () => {
    onSaveAll(prices, discounts);
  };

  const DISCOUNT_PRESETS = [0, 5, 10, 15, 20];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in overflow-y-auto">
      <div className="relative w-full max-w-3xl bg-white rounded-3xl p-5 sm:p-7 shadow-2xl border border-slate-200 space-y-4 my-6 flex flex-col max-h-[92vh]">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 rounded-2xl bg-[#F69B19]/10 text-[#F69B19]">
              <Zap className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-black text-slate-900 text-lg">
                Daily Price & Manual Discount Updater (දෛනික මිල සහ වට්ටම්)
              </h3>
              <p className="text-xs text-slate-500 font-medium">
                Change wholesale prices and set individual discounts (වට්ටම් %) for any grocery item
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Filter & Batch Discount Bar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 text-xs bg-slate-50 p-3 rounded-2xl border border-slate-100">
          
          <div className="relative w-full sm:w-56">
            <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search items..."
              className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 bg-white outline-none text-xs"
            />
          </div>

          {/* Category filter pills */}
          <div className="flex items-center gap-1 overflow-x-auto pb-1 text-[11px]">
            {['all', 'essentials', 'produce', 'meat', 'dairy', 'household'].map((c) => (
              <button
                key={c}
                onClick={() => setActiveCategoryFilter(c)}
                className={`px-2.5 py-1 rounded-lg font-bold capitalize transition cursor-pointer whitespace-nowrap ${
                  activeCategoryFilter === c
                    ? 'bg-[#36A84C] text-white shadow-2xs'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                }`}
              >
                {c === 'all' ? 'All' : c}
              </button>
            ))}
          </div>

          {/* Quick Apply Discount to All in current filter */}
          <div className="flex items-center gap-1.5 bg-white px-2.5 py-1.5 rounded-xl border border-slate-200 shrink-0">
            <span className="text-[11px] font-bold text-slate-600">Bulk %:</span>
            <input
              type="number"
              min="0"
              max="90"
              value={batchDiscountVal}
              onChange={(e) => setBatchDiscountVal(e.target.value)}
              className="w-12 px-1.5 py-0.5 rounded border border-slate-200 text-center font-bold text-xs"
            />
            <button
              onClick={handleApplyDiscountToAllFiltered}
              className="px-2 py-0.5 rounded-lg bg-[#F69B19] hover:bg-[#e0890f] text-white font-bold text-[10px] cursor-pointer transition"
            >
              Apply to All Visible
            </button>
          </div>

        </div>

        {/* Scrollable list of products with Price & Manual Discount Input */}
        <div className="flex-1 overflow-y-auto space-y-2.5 pr-1 border border-slate-100 rounded-2xl p-2.5 bg-slate-50/40">
          {filtered.map((prod) => {
            const currentPrice = prices[prod.id] !== undefined ? prices[prod.id] : prod.price;
            const currentDiscount = discounts[prod.id] !== undefined ? discounts[prod.id] : (prod.discountPercent || 0);
            
            const isPriceChanged = Number(currentPrice) !== prod.price;
            const isDiscountChanged = Number(currentDiscount) !== (prod.discountPercent || 0);

            const numPrice = Number(currentPrice) || 0;
            const numDiscount = Number(currentDiscount) || 0;
            const finalCustomerPrice = numDiscount > 0 ? Math.round(numPrice * (1 - numDiscount / 100)) : numPrice;

            return (
              <div
                key={prod.id}
                className={`p-3 rounded-2xl border bg-white transition space-y-2 sm:space-y-0 sm:flex sm:items-center sm:justify-between sm:gap-4 ${
                  isPriceChanged || isDiscountChanged ? 'border-[#F69B19] bg-amber-50/30 shadow-xs' : 'border-slate-200/80'
                }`}
              >
                {/* Product Name & Photo */}
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <img
                    src={prod.image}
                    alt={prod.name}
                    onError={(e) => {
                      e.target.onerror = null;
                      e.target.src = './logo.jpg';
                    }}
                    className="w-12 h-12 rounded-xl object-cover border border-slate-100 shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="font-bold text-slate-900 text-xs sm:text-sm truncate">
                      {prod.name}
                    </div>
                    <div className="text-[11px] text-slate-500 font-medium">
                      {prod.unit} • {prod.sinhalaName}
                    </div>
                    {numDiscount > 0 ? (
                      <div className="text-[11px] text-[#36A84C] font-black flex items-center gap-1.5 mt-0.5">
                        <span className="bg-[#36A84C]/15 text-[#36A84C] px-1.5 py-0.2 rounded font-black text-[10px]">
                          {numDiscount}% OFF
                        </span>
                        <span>Customer pays: Rs. {finalCustomerPrice.toLocaleString()}</span>
                        <span className="text-slate-400 line-through text-[10px]">Rs. {numPrice.toLocaleString()}</span>
                      </div>
                    ) : (
                      <div className="text-[10px] text-slate-400 mt-0.5">
                        No discount applied (Regular Price)
                      </div>
                    )}
                  </div>
                </div>

                {/* Right controls: Price box + Manual Discount box */}
                <div className="flex flex-wrap items-center gap-3 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                  
                  {/* Price Input */}
                  <div className="space-y-1">
                    <label className="block text-[10px] font-bold text-slate-500 uppercase">
                      Price (Rs.)
                    </label>
                    <div className="relative flex items-center">
                      <span className="absolute left-2.5 text-xs text-slate-400 font-bold select-none">
                        Rs.
                      </span>
                      <input
                        type="number"
                        value={currentPrice}
                        onChange={(e) => handlePriceChange(prod.id, e.target.value)}
                        className={`w-24 pl-8 pr-2 py-1.5 rounded-xl font-mono font-bold text-xs border outline-none text-right transition ${
                          isPriceChanged
                            ? 'border-[#F69B19] bg-amber-100/60 text-amber-950 ring-2 ring-[#F69B19]/30'
                            : 'border-slate-200 bg-slate-50 text-slate-800 focus:bg-white'
                        }`}
                      />
                    </div>
                  </div>

                  {/* Manual Discount % Input & Shortcuts */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <label className="block text-[10px] font-bold text-[#36A84C] uppercase">
                        Discount % (වට්ටම)
                      </label>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <div className="relative flex items-center">
                        <input
                          type="number"
                          min="0"
                          max="90"
                          value={currentDiscount}
                          onChange={(e) => handleDiscountChange(prod.id, e.target.value)}
                          className={`w-16 pl-2 pr-5 py-1.5 rounded-xl font-mono font-bold text-xs border outline-none text-right transition ${
                            numDiscount > 0
                              ? 'border-[#36A84C] bg-emerald-50 text-[#36A84C] ring-2 ring-[#36A84C]/25'
                              : 'border-slate-200 bg-slate-50 text-slate-800 focus:bg-white'
                          }`}
                        />
                        <span className="absolute right-1.5 text-xs text-slate-400 font-bold select-none">
                          %
                        </span>
                      </div>

                      {/* Quick 1-click discount pills */}
                      <div className="flex items-center gap-1">
                        {DISCOUNT_PRESETS.map((d) => (
                          <button
                            key={d}
                            type="button"
                            onClick={() => handleDiscountChange(prod.id, d)}
                            className={`px-1.5 py-1 rounded-lg text-[10px] font-bold transition cursor-pointer ${
                              numDiscount === d
                                ? 'bg-[#36A84C] text-white shadow-2xs'
                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}
                          >
                            {d}%
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                </div>

              </div>
            );
          })}
        </div>

        {/* Footer actions */}
        <div className="flex items-center justify-between border-t border-slate-100 pt-3">
          <button
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl border border-slate-200 font-bold text-xs text-slate-600 hover:bg-slate-50 cursor-pointer"
          >
            Cancel
          </button>

          <button
            onClick={handleSave}
            className="px-6 py-2.5 rounded-xl bg-[#F69B19] hover:bg-[#e0890f] active:scale-95 text-white font-black text-xs flex items-center gap-1.5 shadow-md shadow-[#F69B19]/25 transition cursor-pointer"
          >
            <Check className="w-4 h-4" />
            <span>Save All Prices & Discounts (මිල සහ වට්ටම් සියල්ල සුරකින්න)</span>
          </button>
        </div>

      </div>
    </div>
  );
}

// Product Edit / Add Submodal with Photo Upload and Presets
function ProductEditModal({ product, existingProducts = [], onClose, onSave, onDelete }) {
  const [formData, setFormData] = useState({
    id: product?.id || '',
    name: product?.name || '',
    sinhalaName: product?.sinhalaName || '',
    category: product?.category || 'essentials',
    price: product?.price || '',
    unit: product?.unit || '1 kg pack',
    image: product?.image || PRESET_GROCERY_PHOTOS[0].url,
    inStock: product ? product.inStock : true,
    stockCount: product?.stockCount || 30,
    discountPercent: product?.discountPercent || 0,
    popular: product?.popular || false,
    description: product?.description || '',
  });

  const [imageTab, setImageTab] = useState('preset'); // 'preset', 'upload', 'url'
  const [activeSuggestField, setActiveSuggestField] = useState(null); // null | 'en' | 'si'
  const [highlightedIdx, setHighlightedIdx] = useState(0);

  // Merge live store catalog + Sri Lankan supermarket templates (deduplicated)
  const suggestionCatalog = useMemo(() => {
    const seen = new Set();
    const merged = [];

    for (const p of existingProducts) {
      const key = (p.name || '').trim().toLowerCase();
      if (!key || seen.has(key)) continue;
      seen.add(key);
      merged.push({
        name: p.name,
        sinhalaName: p.sinhalaName || '',
        category: p.category || 'essentials',
        unit: p.unit || '1 kg pack',
        image: p.image || PRESET_GROCERY_PHOTOS[0].url,
        price: p.price || '',
        inStore: true,
      });
    }

    for (const tpl of COMMON_SL_PRODUCT_SUGGESTIONS) {
      const key = tpl.name.trim().toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      merged.push({ ...tpl, inStore: false });
    }

    return merged;
  }, [existingProducts]);

  const activeQuery = activeSuggestField === 'si' ? formData.sinhalaName : formData.name;

  const matchingSuggestions = useMemo(() => {
    if (!activeSuggestField) return [];
    const q = (activeQuery || '').trim().toLowerCase();
    if (q.length < 2) return [];

    const matches = suggestionCatalog.filter((item) => {
      const en = (item.name || '').toLowerCase();
      const si = (item.sinhalaName || '').toLowerCase();
      return en.includes(q) || si.includes(q);
    });

    // Prioritize exact prefix matches, then word-prefix matches, then store items
    return matches.sort((a, b) => {
      const aEn = (a.name || '').toLowerCase();
      const bEn = (b.name || '').toLowerCase();
      const aSi = (a.sinhalaName || '').toLowerCase();
      const bSi = (b.sinhalaName || '').toLowerCase();

      const aStarts = aEn.startsWith(q) || aSi.startsWith(q) ? 0 : 1;
      const bStarts = bEn.startsWith(q) || bSi.startsWith(q) ? 0 : 1;
      if (aStarts !== bStarts) return aStarts - bStarts;

      const aWordStarts = aEn.split(/\s+/).some((w) => w.startsWith(q)) ? 0 : 1;
      const bWordStarts = bEn.split(/\s+/).some((w) => w.startsWith(q)) ? 0 : 1;
      if (aWordStarts !== bWordStarts) return aWordStarts - bWordStarts;

      if (a.inStore !== b.inStore) return a.inStore ? -1 : 1;
      return aEn.localeCompare(bEn);
    });
  }, [activeSuggestField, activeQuery, suggestionCatalog]);

  const handleSelectSuggestion = (item) => {
    setFormData((prev) => ({
      ...prev,
      name: item.name,
      sinhalaName: item.sinhalaName || prev.sinhalaName,
      category: item.category || prev.category,
      unit: item.unit || prev.unit,
      image: item.image || prev.image,
      price: !prev.price && item.price ? item.price : prev.price,
    }));
    setActiveSuggestField(null);
    setHighlightedIdx(0);
  };

  const handleSuggestKeyDown = (e) => {
    if (!matchingSuggestions.length) {
      if (e.key === 'Escape') setActiveSuggestField(null);
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIdx((prev) => (prev + 1) % matchingSuggestions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIdx((prev) => (prev - 1 + matchingSuggestions.length) % matchingSuggestions.length);
    } else if (e.key === 'Enter' && activeSuggestField) {
      e.preventDefault();
      const chosen = matchingSuggestions[highlightedIdx] || matchingSuggestions[0];
      if (chosen) handleSelectSuggestion(chosen);
    } else if (e.key === 'Escape') {
      setActiveSuggestField(null);
    }
  };

  const renderHighlightedMatch = (text, query) => {
    if (!text) return null;
    const q = (query || '').trim();
    if (q.length < 2) return text;
    const lowerText = text.toLowerCase();
    const idx = lowerText.indexOf(q.toLowerCase());
    if (idx === -1) return text;
    return (
      <>
        {text.slice(0, idx)}
        <span className="bg-emerald-100 text-[#15803D] font-extrabold rounded px-0.5">
          {text.slice(idx, idx + q.length)}
        </span>
        {text.slice(idx + q.length)}
      </>
    );
  };

  const renderSuggestionDropdown = (field) => {
    if (activeSuggestField !== field || matchingSuggestions.length === 0) return null;
    const q = (field === 'si' ? formData.sinhalaName : formData.name).trim();
    return (
      <div className="absolute left-0 right-0 top-full mt-1.5 z-50 bg-white rounded-2xl border border-emerald-200 shadow-2xl overflow-hidden">
        <div className="px-3 py-1.5 bg-emerald-50/80 border-b border-emerald-100 flex items-center justify-between text-[10px] font-bold text-[#15803D]">
          <span className="flex items-center gap-1">
            <Search className="w-3 h-3" />
            Matching Products ({matchingSuggestions.length})
          </span>
          <span className="text-slate-400 font-medium">Tap to auto-fill</span>
        </div>
        <div className="max-h-60 overflow-y-auto divide-y divide-slate-100">
          {matchingSuggestions.map((item, idx) => (
            <button
              key={`${item.name}-${idx}`}
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                handleSelectSuggestion(item);
              }}
              onMouseEnter={() => setHighlightedIdx(idx)}
              className={`w-full text-left px-3 py-2 flex items-center gap-2.5 transition-colors ${
                idx === highlightedIdx ? 'bg-emerald-50' : 'hover:bg-slate-50'
              }`}
            >
              <img
                src={item.image}
                alt={item.name}
                className="w-9 h-9 rounded-lg object-cover border border-slate-200 shrink-0 bg-white"
              />
              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold text-slate-800 truncate">
                  {renderHighlightedMatch(item.name, q)}
                </p>
                <p className="text-[11px] text-slate-500 truncate">
                  {renderHighlightedMatch(item.sinhalaName, q)} • {item.unit}
                </p>
              </div>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                  item.inStore
                    ? 'bg-emerald-100 text-[#15803D]'
                    : 'bg-slate-100 text-slate-500'
                }`}
              >
                {item.inStore ? `Rs. ${item.price}` : item.category}
              </span>
            </button>
          ))}
        </div>
      </div>
    );
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (uploadEvent) => {
      const img = new Image();
      img.onload = () => {
        const maxSide = 600;
        let { width, height } = img;
        if (width > maxSide || height > maxSide) {
          if (width > height) {
            height = Math.round((height * maxSide) / width);
            width = maxSide;
          } else {
            width = Math.round((width * maxSide) / height);
            height = maxSide;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        const compressed = canvas.toDataURL('image/jpeg', 0.8);
        setFormData((prev) => ({
          ...prev,
          image: compressed,
        }));
      };
      img.onerror = () => {
        setFormData((prev) => ({
          ...prev,
          image: uploadEvent.target.result,
        }));
      };
      img.src = uploadEvent.target.result;
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.price) {
      alert('Please fill in Product Name and Price in LKR (Rs.)');
      return;
    }
    sound.playSuccessChime();
    onSave({
      ...formData,
      price: Number(formData.price),
      stockCount: Number(formData.stockCount) || 20,
      discountPercent: Number(formData.discountPercent) || 0,
    });
  };

  const COMMON_UNITS = ['250 g pack', '500 g pack', '1 kg pack', '5 kg bag', '1 Liter bottle', '10 eggs pack', '1 standard loaf', '1 item'];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in overflow-y-auto">
      <div className="relative w-full max-w-xl bg-white rounded-3xl p-5 sm:p-7 shadow-2xl border border-slate-200 space-y-4 my-6">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-[#36A84C]/10 text-[#36A84C]">
              <Package className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-black text-slate-900 text-lg">
                {product ? 'Edit Grocery Item (වෙනස් කිරීම)' : 'Add New Grocery Item (අලුත් භාණ්ඩයක් ඇතුළත් කිරීම)'}
              </h3>
              <p className="text-xs text-slate-500">
                Immediately updates live on customer storefront & mobile PWA
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          
          {/* 1. Names: English and Sinhala with 2+ char Autocomplete */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="relative">
              <div className="flex items-center justify-between mb-1">
                <label className="block font-bold text-slate-700">
                  Product Name (English) *
                </label>
                <span className="text-[10px] font-medium text-emerald-600">
                  Type 2+ letters
                </span>
              </div>
              <input
                type="text"
                required
                autoComplete="off"
                placeholder="e.g. Samba Rice / Red Dhal"
                value={formData.name}
                onFocus={() => setActiveSuggestField('en')}
                onBlur={() => setTimeout(() => setActiveSuggestField((prev) => (prev === 'en' ? null : prev)), 150)}
                onKeyDown={handleSuggestKeyDown}
                onChange={(e) => {
                  setFormData({ ...formData, name: e.target.value });
                  setActiveSuggestField('en');
                  setHighlightedIdx(0);
                }}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#36A84C]"
              />
              {renderSuggestionDropdown('en')}
            </div>

            <div className="relative">
              <div className="flex items-center justify-between mb-1">
                <label className="block font-bold text-slate-700">
                  Product Name (Sinhala - සිංහලෙන්) *
                </label>
                <span className="text-[10px] font-medium text-slate-400">
                  Auto-fills on select
                </span>
              </div>
              <input
                type="text"
                required
                autoComplete="off"
                placeholder="e.g. සම්බා සහල් / රතු පරිප්පු"
                value={formData.sinhalaName}
                onFocus={() => setActiveSuggestField('si')}
                onBlur={() => setTimeout(() => setActiveSuggestField((prev) => (prev === 'si' ? null : prev)), 150)}
                onKeyDown={handleSuggestKeyDown}
                onChange={(e) => {
                  setFormData({ ...formData, sinhalaName: e.target.value });
                  setActiveSuggestField('si');
                  setHighlightedIdx(0);
                }}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#36A84C]"
              />
              {renderSuggestionDropdown('si')}
            </div>
          </div>

          {/* 2. Category & Price */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Grocery Category *</label>
              <select
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#36A84C] font-medium"
              >
                <option value="essentials">Cooking Essentials (හාල්, පරිප්පු, කුළුබඩු)</option>
                <option value="produce">Fresh Veg & Fruits (එළවළු සහ පලතුරු)</option>
                <option value="meat">Meat & Seafood (මස්, මාළු, බිත්තර)</option>
                <option value="dairy">Dairy & Milk Powder (කිරිපිටි, කිරි)</option>
                <option value="household">Bakery & Household (බේකරි, පිරිසිදුකාරක)</option>
                <option value="adult18">18+ Store (වයස 18+ භාණ්ඩ)</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Price in LKR (රුපියල් මිල) *</label>
              <div className="relative">
                <span className="absolute left-3 top-2 text-slate-400 font-bold">Rs.</span>
                <input
                  type="number"
                  required
                  placeholder="e.g. 450"
                  value={formData.price}
                  onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                  className="w-full pl-10 pr-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#36A84C] font-mono font-bold"
                />
              </div>
            </div>
          </div>

          {/* 3. Unit Weights & Quick Presets */}
          <div>
            <label className="block font-bold text-slate-700 mb-1">Unit Weight / Pack Size</label>
            <input
              type="text"
              value={formData.unit}
              onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
              placeholder="e.g. 500g, 1 kg, 1 pack"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-[#36A84C] mb-1.5"
            />
            {/* Quick click pills */}
            <div className="flex flex-wrap gap-1.5">
              {COMMON_UNITS.map((u) => (
                <button
                  type="button"
                  key={u}
                  onClick={() => setFormData({ ...formData, unit: u })}
                  className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border transition ${
                    formData.unit === u
                      ? 'bg-[#36A84C] text-white border-[#36A84C]'
                      : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {u}
                </button>
              ))}
            </div>
          </div>

          {/* 4. Product Photo Selection: Upload or Presets */}
          <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-800 flex items-center gap-1.5">
                <Camera className="w-3.5 h-3.5 text-[#36A84C]" />
                Product Photo (භාණ්ඩයේ ඡායාරූපය)
              </span>

              {/* Photo Method switcher */}
              <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-slate-200 text-[10px] font-bold">
                <button
                  type="button"
                  onClick={() => setImageTab('preset')}
                  className={`px-2 py-0.5 rounded-lg transition ${imageTab === 'preset' ? 'bg-[#36A84C] text-white' : 'text-slate-600'}`}
                >
                  Presets
                </button>
                <button
                  type="button"
                  onClick={() => setImageTab('upload')}
                  className={`px-2 py-0.5 rounded-lg transition ${imageTab === 'upload' ? 'bg-[#36A84C] text-white' : 'text-slate-600'}`}
                >
                  Upload File
                </button>
                <button
                  type="button"
                  onClick={() => setImageTab('url')}
                  className={`px-2 py-0.5 rounded-lg transition ${imageTab === 'url' ? 'bg-[#36A84C] text-white' : 'text-slate-600'}`}
                >
                  URL
                </button>
              </div>
            </div>

            {/* Current Selected Image Preview */}
            <div className="flex items-center gap-3 bg-white p-2.5 rounded-xl border border-slate-200">
              <img
                src={formData.image}
                alt="Preview"
                className="w-14 h-14 rounded-xl object-cover border border-slate-100 shadow-2xs shrink-0"
              />
              <div className="flex-1 min-w-0 text-[11px] text-slate-500">
                <span className="font-bold text-slate-800 block truncate">Photo Selected</span>
                <span className="line-clamp-1 truncate text-slate-400">{formData.image.slice(0, 50)}...</span>
              </div>
            </div>

            {/* TAB: PRESET PHOTOS */}
            {imageTab === 'preset' && (
              <div className="grid grid-cols-4 sm:grid-cols-6 gap-2 pt-1 max-h-36 overflow-y-auto pr-1">
                {PRESET_GROCERY_PHOTOS.map((preset) => (
                  <button
                    type="button"
                    key={preset.label}
                    onClick={() => setFormData({ ...formData, image: preset.url })}
                    className={`relative rounded-xl overflow-hidden border-2 text-center group transition cursor-pointer ${
                      formData.image === preset.url ? 'border-[#36A84C] ring-2 ring-[#36A84C]/30' : 'border-transparent hover:border-slate-300'
                    }`}
                  >
                    <img src={preset.url} alt={preset.label} className="w-full h-12 object-cover" />
                    <span className="block text-[9px] font-bold text-slate-700 bg-white/90 truncate py-0.5">
                      {preset.label.split('/')[0]}
                    </span>
                    {formData.image === preset.url && (
                      <div className="absolute top-1 right-1 w-3.5 h-3.5 bg-[#36A84C] rounded-full text-white flex items-center justify-center text-[8px]">
                        ✓
                      </div>
                    )}
                  </button>
                ))}
              </div>
            )}

            {/* TAB: UPLOAD FILE FROM PHONE OR PC */}
            {imageTab === 'upload' && (
              <div className="pt-1">
                <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 rounded-xl p-4 bg-white hover:bg-slate-50 cursor-pointer transition">
                  <Camera className="w-6 h-6 text-[#36A84C] mb-1" />
                  <span className="font-bold text-slate-700 text-xs">Take Photo or Choose from Device</span>
                  <span className="text-[10px] text-slate-400 mt-0.5">JPG, PNG, WebP supported</span>
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>
              </div>
            )}

            {/* TAB: PASTE URL */}
            {imageTab === 'url' && (
              <input
                type="url"
                value={formData.image}
                onChange={(e) => setFormData({ ...formData, image: e.target.value })}
                placeholder="Paste web image link..."
                className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none bg-white text-xs"
              />
            )}
          </div>

          {/* 5. Additional Options: Stock count, discount, popular */}
          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Stock Count</label>
              <input
                type="number"
                value={formData.stockCount}
                onChange={(e) => setFormData({ ...formData, stockCount: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Discount %</label>
              <input
                type="number"
                min="0"
                max="90"
                value={formData.discountPercent}
                onChange={(e) => setFormData({ ...formData, discountPercent: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none"
              />
            </div>

            <div className="flex flex-col justify-end">
              <label className="flex items-center gap-2 p-2 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.popular}
                  onChange={(e) => setFormData({ ...formData, popular: e.target.checked })}
                  className="rounded text-[#F69B19] focus:ring-[#F69B19]"
                />
                <span className="font-bold text-[11px] text-slate-800 flex items-center gap-1">
                  <Flame className="w-3 h-3 text-[#F69B19]" />
                  <span>Popular Item</span>
                </span>
              </label>
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block font-bold text-slate-700 mb-1">Product Description (විස්තරය)</label>
            <textarea
              rows="2"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Fresh farm harvest, superior taste, quality guaranteed..."
              className="w-full px-3 py-2 rounded-xl border border-slate-200 outline-none"
            />
          </div>

          {/* Action buttons */}
          <div className="pt-2 flex items-center justify-between border-t border-slate-100">
            {product && onDelete ? (
              <button
                type="button"
                onClick={() => {
                  if (confirm(`Are you sure you want to delete "${product.name}"?`)) {
                    sound.playClick();
                    onDelete(product.id);
                  }
                }}
                className="px-3.5 py-2 rounded-xl text-red-600 bg-red-50 hover:bg-red-100 font-bold flex items-center gap-1.5 transition cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Item</span>
              </button>
            ) : <div />}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl border border-slate-200 font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-[#36A84C] hover:bg-[#2d8d3f] text-white font-black text-xs flex items-center gap-1.5 shadow-md shadow-[#36A84C]/25 transition cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>{product ? 'Save Changes' : 'Publish Product to Store'}</span>
              </button>
            </div>
          </div>

        </form>

      </div>
    </div>
  );
}
