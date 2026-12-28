/**
 * Adaptador de datos del catálogo público — Contrato v1.0.0.
 *
 * Módulo puro (sin dependencias del DOM) para facilitar pruebas unitarias en Node.js
 * y permitir cambiar el origen de datos (JSON estático hoy → exportación del CRM mañana)
 * sin modificar los componentes de la interfaz.
 */

const COP_FORMATTER = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  maximumFractionDigits: 0,
});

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
 * Carga y valida la estructura mínima del catálogo desde una URL relativa o remota.
 */
export async function loadCatalog(sourceUrl = './data/catalog.mock.json', fetchImpl = globalThis.fetch) {
  if (typeof fetchImpl !== 'function') {
    throw new Error('No hay una implementación de fetch disponible.');
  }

  const response = await fetchImpl(sourceUrl);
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
    throw new Error('El formato del catálogo no cumple el contrato v1.0.0.');
  }

  const categories = [...data.categories]
    .filter((cat) => cat.active !== false)
    .sort((a, b) => (a.displayOrder ?? 999) - (b.displayOrder ?? 999));

  const branches = data.branches.filter((branch) => branch.active !== false);
  const products = data.products.filter((product) => product.available !== false);

  return {
    ...data,
    categories,
    branches,
    products,
  };
}

const PRICE_RANGES = {
  all: () => true,
  'under-200': (price) => price <= 200000,
  '200-300': (price) => price > 200000 && price <= 300000,
  'over-300': (price) => price > 300000,
};

/**
 * Filtra y ordena productos por categoría, rango de precio COP y término de búsqueda libre.
 */
export function filterProducts(
  products,
  { categoryId = 'all', query = '', priceRange = 'all', sortBy = 'featured', featuredOnly = false } = {},
  categories = []
) {
  const categoryNames = new Map(categories.map((cat) => [cat.id, normalizeText(cat.name)]));
  const normalizedQuery = normalizeText(query);
  const matchesPrice = PRICE_RANGES[priceRange] ?? PRICE_RANGES.all;

  const filtered = products.filter((product) => {
    if (product.available === false) return false;
    if (featuredOnly && product.featured !== true) return false;
    if (categoryId !== 'all' && product.categoryId !== categoryId) return false;
    if (!matchesPrice(product.price)) return false;

    if (!normalizedQuery) return true;

    const haystack = [
      product.name,
      product.shortDescription,
      product.description,
      product.sku,
      categoryNames.get(product.categoryId) ?? '',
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

export function buildProductWhatsAppPayload(catalog, product) {
  const number = catalog.brand.whatsappNumber;
  const message = `Hola ${catalog.brand.brandName}, me interesa "${product.name}" (${product.sku}) por ${formatPriceCOP(product.price)}.`;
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
