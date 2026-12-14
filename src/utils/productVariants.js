// Dynamic weight, volume, and portion variant calculator for Cooking Essentials, Produce, Oils & Fresh Meat

function roundPrice(raw, isDefault = false, basePrice = 0) {
  if (isDefault) return basePrice;
  if (raw <= 100) return Math.max(10, Math.round(raw / 5) * 5);
  return Math.max(20, Math.round(raw / 5) * 5);
}

/**
 * Parses the base numeric amount & unit kind from product.unit string.
 * Examples:
 * - "1 kg pack" -> { kind: 'mass', baseGrams: 1000 }
 * - "5 kg bag" -> { kind: 'mass', baseGrams: 5000 }
 * - "250 g pack" -> { kind: 'mass', baseGrams: 250 }
 * - "1 Liter bottle" / "1 L bottle" -> { kind: 'volume', baseMl: 1000 }
 * - "500 ml glass jar" -> { kind: 'volume', baseMl: 500 }
 * - "1 whole melon (~2.5 kg)" -> { kind: 'whole', label: '1 Whole' }
 * - "4 fruit pack" -> { kind: 'count', baseCount: 4 }
 */
export function parseUnitMeta(product) {
  const unit = String(product?.unit || '').toLowerCase();
  const name = String(product?.name || '').toLowerCase();

  // Whole single-piece fruits / melons / cabbages
  if (/1 whole head|1 whole melon|1 whole fruit/.test(unit)) {
    return { kind: 'whole', canHalf: /melon|papaya|pineapple|pumpkin|cabbage/.test(name + ' ' + unit) };
  }

  // Piece packs (apples 4 fruit pack, mangoes 4 fruit pack, oranges 2 fruits, pomegranate 1 large fruit)
  const fruitPackMatch = unit.match(/(\d+)\s*(?:large\s*)?(?:fruit|fruits)\b/);
  if (fruitPackMatch) {
    return { kind: 'count', baseCount: parseInt(fruitPackMatch[1], 10) };
  }

  // Volume (L, Liter, ml)
  const literMatch = unit.match(/(\d+(?:\.\d+)?)\s*(?:liter|liters|litre|litres|\bl)\b/);
  if (literMatch) {
    return { kind: 'volume', baseMl: Math.round(parseFloat(literMatch[1]) * 1000) };
  }
  const mlMatch = unit.match(/(\d+(?:\.\d+)?)\s*ml\b/);
  if (mlMatch) {
    return { kind: 'volume', baseMl: Math.round(parseFloat(mlMatch[1])) };
  }

  // Mass (kg, g)
  const kgMatch = unit.match(/(\d+(?:\.\d+)?)\s*kg\b/);
  if (kgMatch) {
    return { kind: 'mass', baseGrams: Math.round(parseFloat(kgMatch[1]) * 1000) };
  }
  const gMatch = unit.match(/(\d+(?:\.\d+)?)\s*g\b/);
  if (gMatch) {
    return { kind: 'mass', baseGrams: Math.round(parseFloat(gMatch[1])) };
  }

  return null;
}

/**
 * Determines whether a product supports customer-selectable weights/volumes/portions
 * and returns preset options + custom measurement config.
 */
export function getProductVariantConfig(product) {
  if (!product) return null;

  const cat = product.category;
  const name = String(product.name || '');
  const unit = String(product.unit || '');
  const meta = parseUnitMeta(product);
  if (!meta) return null;

  // 1. Cooking Oils & Coconut Oils -> Volume (ml / L / Bottle)
  const isCookingOil =
    cat === 'essentials' &&
    /(cooking oil|coconut oil|vegetable oil)/i.test(name) &&
    meta.kind === 'volume';

  if (isCookingOil) {
    const mlMap = new Map([
      [250, { key: '250ml', label: '250 ml (Bottle)', shortLabel: '250ml', ml: 250 }],
      [500, { key: '500ml', label: '500 ml (Bottle)', shortLabel: '500ml', ml: 500 }],
      [750, { key: '750ml', label: '750 ml (Bottle)', shortLabel: '750ml', ml: 750 }],
      [1000, { key: '1l', label: '1 L (Bottle)', shortLabel: '1 L', ml: 1000 }],
      [2000, { key: '2l', label: '2 L (Bottle)', shortLabel: '2 L', ml: 2000 }],
    ]);
    if (!mlMap.has(meta.baseMl) && meta.baseMl >= 100 && meta.baseMl <= 5000) {
      mlMap.set(meta.baseMl, {
        key: `${meta.baseMl}ml`,
        label: unit,
        shortLabel: `${meta.baseMl}ml`,
        ml: meta.baseMl,
      });
    }
    const mlPresets = Array.from(mlMap.values()).sort((a, b) => a.ml - b.ml);
    const options = mlPresets.map((p) => {
      const isDefault = p.ml === meta.baseMl;
      return {
        key: p.key,
        label: isDefault ? unit : p.label,
        shortLabel: p.shortLabel,
        price: roundPrice((product.price * p.ml) / meta.baseMl, isDefault, product.price),
        isDefault,
        amount: p.ml,
      };
    });
    return {
      mode: 'volume',
      baseAmount: meta.baseMl,
      basePrice: product.price,
      baseUnit: unit,
      defaultKey: options.find((o) => o.isDefault)?.key || options[0].key,
      options,
      customUnits: ['ml', 'L'],
    };
  }

  // 2. Bulk / Loose Cooking Essentials (Rice, Sugar, Dhal, Salt, Flour, Loose Spices, Loose Tea)
  const isFixedFactoryPack =
    /(soya|biscuit|wafer|cookie|chocolate|ferrero|snickers|kitkat|cadbury|kandos|ritzbury|pasta|macaroni|noodle|kottu|oats|corn flakes|samahan|coffee jar|tea bags|sauce|ketchup|coconut milk|seasoning cube|water)/i.test(
      name + ' ' + unit
    );

  const isBulkEssential =
    cat === 'essentials' &&
    meta.kind === 'mass' &&
    !isFixedFactoryPack &&
    /(rice|samba|nadu|kakulu|basmati|suwadel|dhal|parippu|sugar|salt|flour|curry powder|chilli powder|chilli pieces|turmeric|pepper|cinnamon|coffee|tea)/i.test(
      name
    );

  // 3. Vegetables & Fruits (Produce)
  const isProduce = cat === 'produce';

  // 4. Fresh Loose Meat, Prawns, Fresh Fish & Dry Fish (NOT canned tins or factory sausage/frozen snack packs)
  const isFreshLooseMeat =
    cat === 'meat' &&
    meta.kind === 'mass' &&
    !/(sausage|tin\b|canned|egg|finger|chinese roll|frozen.*fillet)/i.test(name + ' ' + unit);

  if (!isBulkEssential && !isProduce && !isFreshLooseMeat) {
    return null;
  }

  // Whole-piece produce (Watermelon, Papaya, Pineapple, Cabbage)
  if (isProduce && meta.kind === 'whole') {
    const rawOptions = meta.canHalf
      ? [
          { key: 'half', label: 'Half (½ Piece)', shortLabel: '½ Pc', factor: 0.55, isDefault: false },
          { key: '1pc', label: unit, shortLabel: '1 Whole', factor: 1, isDefault: true },
          { key: '2pc', label: '2 Whole', shortLabel: '2 Pcs', factor: 2, isDefault: false },
        ]
      : [
          { key: '1pc', label: unit, shortLabel: '1 Whole', factor: 1, isDefault: true },
          { key: '2pc', label: '2 Whole', shortLabel: '2 Pcs', factor: 2, isDefault: false },
        ];
    return {
      mode: 'portion',
      basePrice: product.price,
      baseUnit: unit,
      defaultKey: '1pc',
      options: rawOptions.map((o) => ({
        ...o,
        price: roundPrice(product.price * o.factor, o.isDefault, product.price),
      })),
      customUnits: null,
    };
  }

  // Piece-count fruits (Apples 4 pack, Mangoes 4 pack, Oranges 2 fruits, Pomegranate 1 fruit)
  if (isProduce && meta.kind === 'count') {
    const baseN = meta.baseCount;
    const countSteps = baseN === 1 ? [1, 2, 4, 6] : baseN === 2 ? [1, 2, 4, 6] : [2, 4, 6, 8];
    const options = countSteps.map((cnt) => {
      const isDefault = cnt === baseN;
      return {
        key: `${cnt}pcs`,
        label: isDefault ? unit : `${cnt} ${cnt === 1 ? 'fruit' : 'fruits'}`,
        shortLabel: `${cnt} pc${cnt > 1 ? 's' : ''}`,
        price: roundPrice((product.price * cnt) / baseN, isDefault, product.price),
        isDefault,
      };
    });
    return {
      mode: 'portion',
      basePrice: product.price,
      baseUnit: unit,
      defaultKey: options.find((o) => o.isDefault)?.key || options[0].key,
      options,
      customUnits: null,
    };
  }

  // Mass-based items (Rice, Sugar, Dhal, Flour, Spices, Vegetables, Bananas, Grapes, Loose Meat/Fish)
  if (meta.kind === 'mass') {
    const isSmallSpiceOrHerb = meta.baseGrams <= 250 && !/potato|onion|dhal|sugar|rice|salt|flour/i.test(name);
    const isStapleKilogram = /(rice|samba|nadu|kakulu|basmati|suwadel|dhal|sugar|flour)/i.test(name);
    const gramSteps = isSmallSpiceOrHerb
      ? [50, 100, 250, 500, 1000]
      : meta.baseGrams >= 5000 || isStapleKilogram
      ? [250, 500, 1000, 2000, 5000]
      : [250, 500, 1000, 2000];

    // Ensure the product's exact base weight is included in presets if unique (e.g. 200g tea / 400g tea)
    const stepsSet = new Set(gramSteps);
    if (!stepsSet.has(meta.baseGrams) && meta.baseGrams >= 50 && meta.baseGrams <= 5000) {
      stepsSet.add(meta.baseGrams);
    }
    const sortedSteps = Array.from(stepsSet).sort((a, b) => a - b).slice(0, 5);
    if (!sortedSteps.includes(meta.baseGrams)) {
      sortedSteps.push(meta.baseGrams);
      sortedSteps.sort((a, b) => a - b);
    }

    const options = sortedSteps.map((g) => {
      const isDefault = g === meta.baseGrams;
      const fmt = g >= 1000 ? `${g % 1000 === 0 ? g / 1000 : (g / 1000).toFixed(1)} kg` : `${g} g`;
      const shortFmt = g >= 1000 ? `${g % 1000 === 0 ? g / 1000 : (g / 1000).toFixed(1)}kg` : `${g}g`;
      return {
        key: `${g}g`,
        label: isDefault ? unit : fmt,
        shortLabel: shortFmt,
        price: roundPrice((product.price * g) / meta.baseGrams, isDefault, product.price),
        isDefault,
        amount: g,
      };
    });

    return {
      mode: 'mass',
      baseAmount: meta.baseGrams,
      basePrice: product.price,
      baseUnit: unit,
      defaultKey: options.find((o) => o.isDefault)?.key || options[0].key,
      options,
      customUnits: ['g', 'kg'],
    };
  }

  return null;
}

/**
 * Calculates custom variant object when customer types a custom mass (g/kg) or volume (ml/L).
 */
export function buildCustomVariant(config, numericValue, chosenUnit) {
  const num = parseFloat(numericValue);
  if (!config || !Number.isFinite(num) || num <= 0) return null;

  const isBigUnit = chosenUnit === 'kg' || chosenUnit === 'L';
  const normalizedBase = isBigUnit ? num * 1000 : num;
  if (normalizedBase < 10) return null; // avoid absurd tiny numbers like 1g

  const cleanNum = Number.isInteger(num) ? String(num) : num.toFixed(2).replace(/\.?0+$/, '');
  const label = `${cleanNum} ${chosenUnit}`;
  const price = roundPrice((config.basePrice * normalizedBase) / config.baseAmount, false, config.basePrice);

  return {
    key: `custom_${normalizedBase}`,
    label,
    shortLabel: label,
    price,
    isDefault: normalizedBase === config.baseAmount,
    isCustom: true,
  };
}
