/**
 * Adaptador de datos del catálogo público — Contrato v1.0.0 / v2.0.0.
 *
 * Módulo puro (sin dependencias del DOM) para facilitar pruebas unitarias en Node.js
 * y permitir cambiar el origen de datos (JSON estático hoy → exportación del CRM
 * en Google Apps Script + Google Sheets mañana, PM-003) sin modificar la interfaz.
 */

const SUPPORTED_SCHEMA_PREFIXES = ['1.', '2.'];

const COP_FORMATTER = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  maximumFractionDigits: 0,
});

const DEFAULT_PRICE_RANGES = [
  { id: 'all', label: 'Todos los precios', min: null, max: null },
  { id: 'under-200', label: 'Hasta $200.000', min: null, max: 200000 },
  { id: '200-300', label: '$200.000 – $300.000', min: 200001, max: 300000 },
  { id: 'over-300', label: 'Más de $300.000', min: 300001, max: null },
];

const DELIVERY_MODE_LABELS = {
  domicilio: 'Domicilio',
  recoger: 'Recoger en sede',
};

/**
 * Normaliza texto para comparaciones sin distinción de mayúsculas ni tildes.
 */
export function normalizeText(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/**
 * Formatea un valor numérico entero en pesos colombianos.
 */
export function formatPriceCOP(amount) {
  if (!Number.isFinite(amount) || amount < 0) {
    throw new RangeError(`Precio COP inválido: ${amount}`);
  }
  return `${COP_FORMATTER.format(Math.round(amount))} COP`;
}

/**
 * Verifica que un número telefónico internacional tenga entre 10 y 15 dígitos.
 */
export function isValidWhatsAppNumber(number) {
  const digits = String(number ?? '').replace(/[^\d]/g, '');
  return /^\d{10,15}$/.test(digits);
}

/**
 * Devuelve los rangos de precio configurados en el catálogo (fuente única).
 */
export function getPriceRanges(catalog) {
  const configured = catalog?.catalogConfig?.priceRanges;
  if (Array.isArray(configured) && configured.length > 0) {
    return configured;
  }
  return DEFAULT_PRICE_RANGES;
}

/**
 * Devuelve las modalidades de entrega configuradas en el catálogo.
 */
export function getDeliveryModes(catalog) {
  const configured = catalog?.catalogConfig?.deliveryModes;
  if (Array.isArray(configured) && configured.length > 0) {
    return configured;
  }
  return [
    { id: 'domicilio', label: 'Domicilio', note: 'Costo según zona (confirmado por WhatsApp)' },
    { id: 'recoger', label: 'Recoger en sede', note: 'Sin costo de domicilio' },
  ];
}

/**
 * Devuelve las ocasiones activas ordenadas para descubrimiento comercial.
 */
export function getOccasions(catalog) {
  const list = Array.isArray(catalog?.occasions) ? catalog.occasions : [];
  return [...list]
    .filter((item) => item && item.active !== false)
    .sort((a, b) => (a.displayOrder ?? 999) - (b.displayOrder ?? 999));
}

/**
 * Carga y valida la estructura mínima del catálogo desde una URL relativa o remota.
 */
export async function loadCatalog(sourceUrl = './data/catalog.mock.json', fetchImpl = globalThis.fetch) {
  if (typeof fetchImpl !== 'function') {
    throw new Error('No hay una implementación de fetch disponible.');
  }

  const response = await fetchImpl(sourceUrl, { cache: 'no-cache' });
  if (!response.ok) {
    throw new Error(`No se pudo obtener el catálogo (HTTP ${response.status}).`);
  }

  const data = await response.json();
  if (
    !data ||
    typeof data !== 'object' ||
    !data.brand ||
    !Array.isArray(data.categories) ||
    !Array.isArray(data.branches) ||
    !Array.isArray(data.products)
  ) {
    throw new Error('El formato del catálogo no cumple el contrato v1.0.0 / v2.0.0.');
  }

  if (
    data.schemaVersion &&
    !SUPPORTED_SCHEMA_PREFIXES.some((prefix) => String(data.schemaVersion).startsWith(prefix))
  ) {
    throw new Error(`Versión de contrato no soportada: ${data.schemaVersion}.`);
  }

  const categories = [...data.categories]
    .filter((cat) => cat.active !== false)
    .sort((a, b) => (a.displayOrder ?? 999) - (b.displayOrder ?? 999));

  const occasions = Array.isArray(data.occasions)
    ? [...data.occasions]
      .filter((occ) => occ.active !== false)
      .sort((a, b) => (a.displayOrder ?? 999) - (b.displayOrder ?? 999))
    : [];

  const branches = data.branches.filter((branch) => branch.active !== false);
  const products = data.products.filter(
    (product) => product.available !== false && Number.isFinite(product.price) && product.price > 0
  );

  return {
    ...data,
    categories,
    occasions,
    branches,
    products,
  };
}

function matchesPriceRange(price, priceRangeId, priceRanges = DEFAULT_PRICE_RANGES) {
  if (!priceRangeId || priceRangeId === 'all') return true;
  const range = (Array.isArray(priceRanges) ? priceRanges : DEFAULT_PRICE_RANGES)
    .find((item) => item.id === priceRangeId);
  if (!range) return true;
  if (Number.isFinite(range.min) && price < range.min) return false;
  if (Number.isFinite(range.max) && price > range.max) return false;
  return true;
}

/**
 * Filtra y ordena productos por categoría, ocasión, rango de precio COP,
 * destacados, favoritos y término de búsqueda libre.
 */
export function filterProducts(
  products,
  {
    categoryId = 'all',
    occasionId = 'all',
    query = '',
    priceRange = 'all',
    sortBy = 'featured',
    featuredOnly = false,
    favoriteIds = null,
    favoritesOnly = false,
    priceRanges = null,
  } = {},
  categories = [],
  occasions = []
) {
  const categoryNames = new Map(categories.map((cat) => [cat.id, normalizeText(cat.name)]));
  const occasionNames = new Map(occasions.map((occ) => [occ.id, normalizeText(occ.name)]));
  const normalizedQuery = normalizeText(query);
  const activeRanges = Array.isArray(priceRanges) && priceRanges.length > 0
    ? priceRanges
    : DEFAULT_PRICE_RANGES;
  const favSet = favoriteIds instanceof Set
    ? favoriteIds
    : Array.isArray(favoriteIds)
      ? new Set(favoriteIds)
      : null;

  const filtered = products.filter((product) => {
    if (product.available === false) return false;
    if (featuredOnly && product.featured !== true) return false;
    if (favoritesOnly && (!favSet || !favSet.has(product.id))) return false;
    if (categoryId !== 'all' && product.categoryId !== categoryId) return false;
    if (occasionId !== 'all') {
      const prodOccasions = Array.isArray(product.occasionIds) ? product.occasionIds : [];
      if (!prodOccasions.includes(occasionId)) return false;
    }
    if (!matchesPriceRange(product.price, priceRange, activeRanges)) return false;

    if (!normalizedQuery) return true;

    const prodOccasionLabels = (Array.isArray(product.occasionIds) ? product.occasionIds : [])
      .map((id) => occasionNames.get(id) ?? '')
      .join(' ');

    const haystack = [
      product.name,
      product.shortDescription,
      product.description,
      product.sku,
      categoryNames.get(product.categoryId) ?? '',
      prodOccasionLabels,
    ]
      .map(normalizeText)
      .join(' ');

    return haystack.includes(normalizedQuery);
  });

  const sorted = [...filtered];
  if (sortBy === 'price-asc') {
    sorted.sort((a, b) => a.price - b.price);
  } else if (sortBy === 'price-desc') {
    sorted.sort((a, b) => b.price - a.price);
  } else if (sortBy === 'name-asc') {
    sorted.sort((a, b) => a.name.localeCompare(b.name, 'es'));
  } else {
    sorted.sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)));
  }

  return sorted;
}

/**
 * Devuelve los productos destacados para el carrusel principal (respaldo a los 3 primeros).
 */
export function getFeaturedProducts(catalog) {
  const products = Array.isArray(catalog?.products)
    ? catalog.products.filter((product) => product.available !== false)
    : [];
  const featured = products.filter((product) => product.featured === true);
  return featured.length > 0 ? featured : products.slice(0, 3);
}

/**
 * Devuelve productos relacionados por categoría u ocasiones compartidas.
 */
export function getRelatedProducts(catalog, product, limit = 3) {
  if (!product || !Array.isArray(catalog?.products)) return [];
  const targetOccasions = new Set(Array.isArray(product.occasionIds) ? product.occasionIds : []);

  const candidates = catalog.products
    .filter((item) => item.id !== product.id && item.available !== false)
    .map((item) => {
      let score = 0;
      if (item.categoryId === product.categoryId) score += 2;
      for (const occId of item.occasionIds || []) {
        if (targetOccasions.has(occId)) score += 1;
      }
      if (item.featured) score += 0.25;
      return { item, score };
    })
    .sort((a, b) => b.score - a.score || a.item.price - b.item.price);

  return candidates.slice(0, Math.max(0, limit)).map((entry) => entry.item);
}

/**
 * Devuelve un resumen por categoría activa (cantidad de arreglos y precio mínimo)
 * para alimentar el carrusel deslizable de colecciones.
 */
export function getCategorySummaries(catalog) {
  const categories = Array.isArray(catalog?.categories)
    ? catalog.categories.filter((cat) => cat.active !== false)
    : [];
  const products = Array.isArray(catalog?.products)
    ? catalog.products.filter((product) => product.available !== false)
    : [];

  return categories.map((cat) => {
    const items = products.filter((product) => product.categoryId === cat.id);
    const minPrice = items.length > 0 ? Math.min(...items.map((item) => item.price)) : null;
    return {
      ...cat,
      count: items.length,
      minPrice,
      illustrationType: items[0]?.illustrationType ?? 'bouquet',
      image: items[0]?.image ?? null,
    };
  });
}

/**
 * Busca un producto por su identificador único.
 */
export function getProductById(products, productId) {
  return products.find((item) => item.id === productId) ?? null;
}

/**
 * Devuelve únicamente las sucursales activas del catálogo.
 */
export function getBranches(catalog) {
  return Array.isArray(catalog?.branches)
    ? catalog.branches.filter((branch) => branch.active !== false)
    : [];
}

/**
 * Formatea una línea legible de modalidad, sede y fecha de entrega.
 */
export function formatDeliveryDetails({ deliveryType = '', deliveryDate = '', branchName = '' } = {}) {
  const parts = [];
  if (deliveryType) {
    parts.push(DELIVERY_MODE_LABELS[deliveryType] || String(deliveryType).trim());
  }
  if (deliveryType === 'recoger' && branchName) {
    parts.push(`Sede: ${String(branchName).trim()}`);
  } else if (branchName && deliveryType !== 'recoger') {
    parts.push(`Sede sugerida: ${String(branchName).trim()}`);
  }
  if (deliveryDate && /^\d{4}-\d{2}-\d{2}$/.test(String(deliveryDate).trim())) {
    parts.push(`Fecha: ${String(deliveryDate).trim()}`);
  }
  return parts.join(' · ');
}

/**
 * Construye y valida una URL estándar de redirección a WhatsApp (wa.me).
 */
export function buildWhatsAppUrl({ number, message }) {
  const digits = String(number ?? '').replace(/[^\d]/g, '');
  if (!/^\d{10,15}$/.test(digits)) {
    throw new Error(`Número de WhatsApp inválido: "${number}"`);
  }
  const url = new URL(`https://wa.me/${digits}`);
  if (message) {
    url.searchParams.set('text', String(message));
  }
  return url.toString();
}

export function buildGeneralWhatsAppPayload(catalog) {
  const number = catalog.brand.whatsappNumber;
  const message = catalog.brand.whatsappGeneralMessage ||
    `Hola ${catalog.brand.brandName}, me gustaría recibir asesoría sobre sus arreglos florales.`;
  return {
    flowLabel: 'Consulta general',
    number,
    message,
    url: buildWhatsAppUrl({ number, message }),
  };
}

export function buildProductWhatsAppPayload(
  catalog,
  product,
  { quantity = 1, deliveryType = '', deliveryDate = '', branchName = '' } = {}
) {
  const number = catalog.brand.whatsappNumber;
  const safeQty = Number.isInteger(quantity) && quantity >= 1 && quantity <= 20 ? quantity : 1;
  if (!Number.isFinite(product?.price) || product.price <= 0) {
    throw new RangeError(`Precio inválido para producto "${product?.sku ?? product?.id ?? ''}"`);
  }
  const subtotal = product.price * safeQty;
  const lines = [
    safeQty > 1
      ? `Hola ${catalog.brand.brandName}, me interesan ${safeQty} unidades de "${product.name}" (${product.sku}).`
      : `Hola ${catalog.brand.brandName}, me interesa "${product.name}" (${product.sku}) por ${formatPriceCOP(product.price)}.`,
  ];

  if (safeQty > 1) {
    lines.push(`• Valor unitario: ${formatPriceCOP(product.price)}`);
    lines.push(`• Subtotal estimado: ${formatPriceCOP(subtotal)}`);
  }

  const deliveryText = formatDeliveryDetails({ deliveryType, deliveryDate, branchName });
  if (deliveryText) {
    lines.push(`• Entrega: ${deliveryText}`);
  }

  const message = lines.join('\n');
  return {
    flowLabel: `Arreglo (${product.sku})`,
    number,
    message,
    url: buildWhatsAppUrl({ number, message }),
  };
}

export function buildBranchWhatsAppPayload(catalog, branch) {
  const number = branch.whatsappNumber;
  const message = `Hola ${catalog.brand.brandName}, deseo comunicarme con ${branch.name}.`;
  return {
    flowLabel: `Sucursal (${branch.code})`,
    number,
    message,
    url: buildWhatsAppUrl({ number, message }),
  };
}

/**
 * Construye un resumen estructurado y legible sobre lo que incluye el precio,
 * el costo de domicilio, la cobertura por sucursal y qué debe confirmar la tienda
 * al continuar la compra por WhatsApp.
 */
export function buildOrderClaritySummary(
  catalog,
  { deliveryType = 'domicilio', branchIds = null, selectedBranchId = '', productIncludes = [] } = {}
) {
  const activeBranches = getBranches(catalog);
  const filteredBranches = Array.isArray(branchIds) && branchIds.length > 0
    ? activeBranches.filter((b) => branchIds.includes(b.id))
    : activeBranches;
  const relevantBranches = filteredBranches.length > 0 ? filteredBranches : activeBranches;
  const selectedBranch = selectedBranchId
    ? relevantBranches.find((b) => b.id === selectedBranchId) || activeBranches.find((b) => b.id === selectedBranchId) || null
    : relevantBranches[0] || null;

  const modes = getDeliveryModes(catalog);
  const cleanType = String(deliveryType || 'domicilio').trim();
  const modeInfo = modes.find((m) => m.id === cleanType) || null;

  const cleanIncludes = Array.isArray(productIncludes)
    ? productIncludes.map((item) => String(item ?? '').trim()).filter(Boolean)
    : [];

  let includesText;
  if (cleanIncludes.length > 0) {
    const preview = cleanIncludes.slice(0, 2).join(', ');
    const restCount = cleanIncludes.length - 2;
    const extraSuffix = restCount > 0 ? ` (+${restCount} más)` : '';
    const hasCardMention = cleanIncludes.some((item) => /tarjeta|dedicatoria/i.test(item));
    includesText = `Incluye: ${preview}${extraSuffix}.${hasCardMention ? '' : ' Tarjeta dedicatoria sin costo.'}`;
  } else {
    includesText = 'Incluye el arreglo seleccionado, presentación y tarjeta dedicatoria según detalle.';
  }

  let deliveryCostText;
  if (cleanType === 'recoger') {
    const branchDetails = selectedBranch
      ? ` (${selectedBranch.name}${selectedBranch.hours ? ` · ${selectedBranch.hours}` : ''})`
      : '';
    deliveryCostText = `Recoger en sede: $ 0 COP de domicilio${branchDetails}.`;
  } else {
    deliveryCostText = modeInfo?.note
      ? `Domicilio no incluido en el subtotal: ${modeInfo.note}.`
      : 'Domicilio no incluido en el subtotal: valor según zona confirmado por WhatsApp.';
  }

  const coverageList = [
    ...new Set(
      relevantBranches
        .map((b) => String(b.deliveryCoverage || '').trim())
        .filter(Boolean)
    ),
  ];
  const coverageText = coverageList.length > 0
    ? coverageList.join(' · ')
    : 'Consulta cobertura por WhatsApp según barrio o sector.';

  return {
    deliveryType: cleanType,
    includesText,
    deliveryCostText,
    coverageText,
    storeConfirmsItems: [
      'Disponibilidad de flor fresca del día',
      'Costo exacto de domicilio según zona (si aplica)',
      'Franja horaria y medio de pago antes de elaborar',
    ],
  };
}

