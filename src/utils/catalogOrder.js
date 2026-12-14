// Clean Supermarket Aisle & Shelf Ordering for Go Mart (keeps product IDs p-1..p-340 intact)

export const SUPERMARKET_SECTIONS = [
  { key: 'vegetables', title: 'Fresh Vegetables & Greens', sinhala: 'නැවුම් එළවළු හා පළා වර්ග', emoji: '🥬' },
  { key: 'fruits', title: 'Fresh Fruits', sinhala: 'නැවුම් පලතුරු', emoji: '🍎' },
  { key: 'rice_staples', title: 'Rice, Sugar, Dhal, Flour & Grains', sinhala: 'සහල්, සීනි, පරිප්පු හා පිටි', emoji: '🌾' },
  { key: 'oils', title: 'Coconut Oil & Cooking Oils', sinhala: 'පොල් තෙල් හා පිසින තෙල්', emoji: '🥥' },
  { key: 'spices_cooking', title: 'Spices, Soya Meat, Noodles & Sauces', sinhala: 'තුනපහ, සෝයා, නූඩ්ල්ස් හා සෝස්', emoji: '🌶️' },
  { key: 'meat_fish', title: 'Fresh Meat, Fish, Sausages & Canned Fish', sinhala: 'මස්, මාළු, සොසේජස් හා සැමන්', emoji: '🐟' },
  { key: 'bakery_spreads', title: 'Bakery, Bread, Jam & Margarine', sinhala: 'බේකරි අයිතම, ජෑම් හා බටර්/මාගරින්', emoji: '🍞' },
  { key: 'dairy_milk', title: 'Milk Powder, Fresh Milk, Yoghurt & Cheese', sinhala: 'කිරිපිටි, නැවුම් කිරි, යෝගට් හා චීස්', emoji: '🥛' },
  { key: 'ice_cream', title: 'Ice Cream & Frozen Desserts', sinhala: 'අයිස්ක්‍රීම් වර්ග', emoji: '🍨' },
  { key: 'biscuits_choco', title: 'Biscuits, Cakes & Chocolates', sinhala: 'බිස්කට් සහ චොකලට් වර්ග', emoji: '🍫' },
  { key: 'beverages', title: 'Tea, Coffee, Water, Soft Drinks & Energy', sinhala: 'තේ, කෝපි, ජලය සහ බීම වර්ග', emoji: '🥤' },
  { key: 'personal_baby', title: 'Toothpaste, Toothbrushes, Shampoo, Soap & Diapers', sinhala: 'දත් බුරුසු, ෂැම්පූ, සබන් සහ ඩයපර්', emoji: '🧴' },
  { key: 'cleaning_pest', title: 'Laundry, Cleaning & Mosquito Coils', sinhala: 'රෙදි සේදුම්, පිරිසිදුකාරක හා මදුරු දඟර', emoji: '🧹' },
];

const SECTION_INDEX = Object.fromEntries(SUPERMARKET_SECTIONS.map((s, idx) => [s.key, idx]));

/**
 * Classifies a product into its logical Sri Lankan supermarket aisle key and sub-priority.
 */
export function getProductAisleMeta(product) {
  if (!product) return { sectionKey: 'cleaning_pest', subRank: 999 };
  if (product.category === 'adult18') return { sectionKey: 'adult18', subRank: 999 };

  const cat = product.category;
  const name = String(product.name || '').toLowerCase();
  const unit = String(product.unit || '').toLowerCase();
  const hay = `${name} ${unit}`;

  // 1 & 2. Produce -> Split cleanly into Vegetables vs Fruits
  if (cat === 'produce') {
    const isFruit =
      /(banana|plantain|papaya|mango(?!steen)?|mangosteen|watermelon|pineapple|apple|passion fruit|pomegranate|grape|orange)/i.test(
        name
      );
    if (isFruit) {
      let sub = 50;
      if (/banana|plantain/.test(name)) sub = 10;
      else if (/apple/.test(name)) sub = 20;
      else if (/grape/.test(name)) sub = 30;
      else if (/papaya|pineapple|watermelon|mango/.test(name)) sub = 40;
      return { sectionKey: 'fruits', subRank: sub };
    }
    let vegSub = 50;
    if (/carrot|leeks|beans|potato|onion|shallot|tomato|cabbage/.test(name)) vegSub = 10;
    else if (/garlic|ginger|chill|lime/.test(name)) vegSub = 20;
    else if (/gotukola|cucumber|capsicum/.test(name)) vegSub = 40;
    return { sectionKey: 'vegetables', subRank: vegSub };
  }

  // 6. Meat, Fresh Fish, Seafood, Dry Fish, Eggs, Sausages & Canned Tin Fish
  if (cat === 'meat') {
    let sub = 50;
    if (/canned|tin\b|jack mackerel|tuna chunks/.test(name + ' ' + unit)) sub = 40;
    else if (/sausage|fish finger|chinese roll/.test(name)) sub = 30;
    else if (/dried|karawala|sprats|umbalkada|maldive fish/.test(name)) sub = 25;
    else if (/egg/.test(name)) sub = 20;
    else if (/chicken/.test(name)) sub = 10;
    else sub = 12; // Fresh Fish, Prawns, Cuttlefish, Crabs & Fillets
    return { sectionKey: 'meat_fish', subRank: sub };
  }

  // 9. Ice Cream & Frozen Yoghurt
  if (
    /(ice cream|gelato|frozen yoghurt|feelgood|wonder cone|wonder bar|wonder choc|imorich|cargills magic cubes|cargills magic chocolate coated|magic fantastick|necto ice pop|2bar)/i.test(
      name
    )
  ) {
    let sub = 30;
    if (/elephant house.*1l|vanilla|chocolate ice|fruit & nut|strawberry|twist|delight|hakuru|karutha/.test(name)) sub = 10;
    else if (/imorich.*1l|gelato/.test(name)) sub = 20;
    else if (/kotmale|highland/.test(name)) sub = 25;
    else if (/feelgood/.test(name)) sub = 35;
    else if (/cone|bar|pop|cubes|fantastick/.test(name)) sub = 45;
    return { sectionKey: 'ice_cream', subRank: sub };
  }

  // 4. Coconut Oil & Cooking Oils
  if (/(coconut oil|cooking oil|vegetable oil)/.test(name)) {
    const isVirgin = /virgin/.test(name);
    return { sectionKey: 'oils', subRank: isVirgin ? 20 : 10 };
  }

  // 5a. Whole Coconut & Coconut Milk / Coconut Milk Powder -> Cooking Essentials
  if (/(whole coconut|coconut milk)/.test(name)) {
    return { sectionKey: 'spices_cooking', subRank: 10 };
  }

  // 7. Bakery, Bread, Jam, Butter, Margarine & Treacle
  if (
    /(bread|bun\b|buns|butter cake|jam\b|butter|fat spread|margarine|treacle)/.test(name) &&
    !/biscuit|wafer|cracker|cookie|milk|shampoo/.test(name)
  ) {
    let sub = 40;
    if (/bread/.test(name)) sub = 10;
    else if (/bun/.test(name)) sub = 20;
    else if (/butter cake/.test(name)) sub = 25;
    else if (/butter|spread|margarine/.test(name)) sub = 30;
    else if (/jam/.test(name)) sub = 40;
    else if (/treacle/.test(name)) sub = 45;
    return { sectionKey: 'bakery_spreads', subRank: sub };
  }

  // 10. Biscuits, Layer Cakes, Wafers & Chocolates (check BEFORE dairy_milk so Milk Chocolate & Milk Shortcake stay here!)
  if (
    /(biscuit|cracker|wafer|cookie|layer cake|soft log|choky magic|magic olo|cheese buttons|dark fantasy|parle-g|biscoff|digestive|bourbon|gluco|chocolate|ferrero|snickers|kitkat|cadbury|dairy milk|roccoa|pebbles|kandos|ritzbury)/i.test(
      name
    ) &&
    !/(milk powder|fresh milk|flavoured milk|milo|ice cream|gelato|frozen|wonder|imorich|cargills magic)/i.test(name)
  ) {
    const isChoco = /(kandos|ritzbury|ferrero|snickers|kitkat|cadbury|dairy milk)/.test(name) && !/biscuit|wafer|cookie|cracker/.test(name);
    return { sectionKey: 'biscuits_choco', subRank: isChoco ? 30 : 10 };
  }

  // 11. Tea, Coffee, Herbal Drinks, Water & Soft / Energy Drinks
  if (
    /(^dilmah|\btea\b|coffee|samahan|drinking water|mineral water|coconut water|ginger beer|cream soda|necto|orange crush|kik cola|coca-cola|sprite|fanta|pepsi|mango nectar|squash|tonic water|red bull|monster energy|energy drink)/i.test(
      name
    ) &&
    !/tea bun|milk tea|ice cream|ice pop/.test(name)
  ) {
    let sub = 50;
    if (/\btea\b|coffee|samahan/.test(name)) sub = 10;
    else if (/red bull|monster|energy/.test(name)) sub = 40;
    else if (/\bwater\b/.test(name) && !/tonic/.test(name)) sub = 20;
    else sub = 30;
    return { sectionKey: 'beverages', subRank: sub };
  }

  // 8. Milk Powder, Fresh Milk, Yoghurt & Cheese
  if (
    cat === 'dairy' ||
    /(milk powder|nestomalt|milo|viva|fresh milk|curd|yoghurt|yogurt|cheese)/.test(name)
  ) {
    let sub = 50;
    if (/milk powder|nestomalt|milo|viva/.test(name)) sub = 10;
    else if (/fresh milk/.test(name)) sub = 20;
    else if (/drinking yoghurt/.test(name)) sub = 35;
    else if (/yoghurt|yogurt|curd/.test(name)) sub = 30;
    else if (/cheese/.test(name)) sub = 40;
    return { sectionKey: 'dairy_milk', subRank: sub };
  }

  // 3. Rice, Sugar, Dhal, Salt, Wheat Flour, Oats & Corn Flakes
  if (/(rice|samba|nadu|kakulu|basmati|suwadel|dhal|sugar|salt|flour|oats|corn flakes)/.test(name)) {
    let sub = 50;
    if (/rice|samba|nadu|kakulu|basmati|suwadel/.test(name)) sub = 10;
    else if (/dhal/.test(name)) sub = 20;
    else if (/sugar/.test(name)) sub = 30;
    else if (/flour|salt/.test(name)) sub = 40;
    else if (/oats|corn flakes/.test(name)) sub = 50;
    return { sectionKey: 'rice_staples', subRank: sub };
  }

  // 5b. Spices, Soya Meat, Noodles, Pasta & Sauces
  if (
    cat === 'essentials' ||
    /(soya|noodle|kottu mee|pasta|curry powder|chilli|turmeric|pepper|cinnamon|sauce|ketchup|seasoning|coconut)/.test(
      name
    )
  ) {
    let sub = 50;
    if (/whole coconut|coconut milk/.test(name)) sub = 10;
    else if (/curry powder|chilli|turmeric|pepper|cinnamon|seasoning/.test(name)) sub = 20;
    else if (/soya/.test(name)) sub = 30;
    else if (/noodle|kottu|pasta/.test(name)) sub = 40;
    else if (/sauce|ketchup/.test(name)) sub = 50;
    return { sectionKey: 'spices_cooking', subRank: sub };
  }

  // 12. Oral Care, Shampoo, Soap, Sanitary & Baby Diapers
  if (
    /(toothpaste|toothbrush|close-up|shampoo|soap|handwash|sanitary|diaper|baby pants)/i.test(hay) &&
    !/dishwash/.test(name)
  ) {
    let sub = 50;
    if (/toothpaste|close-up/.test(name)) sub = 10;
    else if (/toothbrush/.test(name)) sub = 15;
    else if (/shampoo/.test(name)) sub = 25;
    else if (/soap|handwash/.test(name)) sub = 35;
    else if (/sanitary/.test(name)) sub = 45;
    else if (/diaper|baby pants/.test(name)) sub = 55;
    return { sectionKey: 'personal_baby', subRank: sub };
  }

  // 13. Laundry, Cleaning & Mosquito Coils
  let cleanSub = 50;
  if (/laundry|washing|detergent|fabric conditioner/.test(name)) cleanSub = 10;
  else if (/dishwash|vim bar|vim dishwash/.test(name)) cleanSub = 20;
  else if (/toilet|floor cleaner|bleach|antiseptic|garbage bag/.test(name)) cleanSub = 30;
  else if (/mosquito|vaporizer|insect spray/.test(name)) cleanSub = 40;
  return { sectionKey: 'cleaning_pest', subRank: cleanSub };
}

/**
 * Sorts products cleanly by Supermarket Aisle -> Sub-shelf -> Numeric ID order.
 */
export function sortProductsByAisle(products) {
  return [...products].sort((a, b) => {
    const ma = getProductAisleMeta(a);
    const mb = getProductAisleMeta(b);
    const ia = SECTION_INDEX[ma.sectionKey] ?? 998;
    const ib = SECTION_INDEX[mb.sectionKey] ?? 998;
    if (ia !== ib) return ia - ib;
    if (ma.subRank !== mb.subRank) return ma.subRank - mb.subRank;

    const aNum = /^p-(\d+)$/.exec(a.id || '');
    const bNum = /^p-(\d+)$/.exec(b.id || '');
    if (aNum && bNum) return Number(aNum[1]) - Number(bNum[1]);
    return String(a.id || '').localeCompare(String(b.id || ''));
  });
}

/**
 * Groups sorted non-18+ products into ordered section blocks for the All Items view.
 */
export function groupProductsIntoSections(products) {
  const ordered = sortProductsByAisle(products);
  const buckets = new Map();
  SUPERMARKET_SECTIONS.forEach((sec) => buckets.set(sec.key, []));

  for (const item of ordered) {
    const { sectionKey } = getProductAisleMeta(item);
    if (buckets.has(sectionKey)) {
      buckets.get(sectionKey).push(item);
    } else {
      buckets.get('cleaning_pest').push(item);
    }
  }

  return SUPERMARKET_SECTIONS.map((sec) => ({
    ...sec,
    items: buckets.get(sec.key) || [],
  })).filter((sec) => sec.items.length > 0);
}
