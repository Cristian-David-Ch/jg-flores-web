/**
 * Utilidades de SEO técnico dinámico y datos estructurados Schema.org (Florist).
 * Solo inyecta JSON-LD indexable cuando isMockData es false para evitar publicar
 * precios o sedes ficticias en buscadores.
 */

const STRUCTURED_DATA_ID = 'structured-data';

export function buildFloristJsonLd(catalog) {
  if (!catalog || typeof catalog !== 'object' || !catalog.brand) {
    return null;
  }

  const brand = catalog.brand;
  const siteUrl = typeof catalog.siteUrl === 'string' && /^https?:\/\//i.test(catalog.siteUrl)
    ? catalog.siteUrl
    : '';
  const products = Array.isArray(catalog.products)
    ? catalog.products.filter((item) => item.available !== false)
    : [];
  const branches = Array.isArray(catalog.branches)
    ? catalog.branches.filter((item) => item.active !== false)
    : [];

  const schema = {
    '@context': 'https://schema.org',
    '@type': 'Florist',
    name: brand.brandName,
    description: brand.tagline || 'Catálogo de arreglos florales de autor.',
    priceRange: 'COP',
    telephone: brand.whatsappNumber ? `+${String(brand.whatsappNumber).replace(/[^\d]/g, '')}` : undefined,
    url: siteUrl || undefined,
    areaServed: branches.map((b) => b.city).filter(Boolean),
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: `Catálogo ${brand.brandName}`,
      itemListElement: products.map((product) => ({
        '@type': 'Offer',
        price: product.price,
        priceCurrency: product.currency || catalog.currency || 'COP',
        availability: product.stockStatus === 'made_to_order'
          ? 'https://schema.org/PreOrder'
          : 'https://schema.org/InStock',
        itemOffered: {
          '@type': 'Product',
          name: product.name,
          sku: product.sku,
          description: product.shortDescription || product.description,
          image: product.image?.url || undefined,
        },
      })),
    },
  };

  return JSON.parse(JSON.stringify(schema));
}

export function setDocumentTitle(sectionLabel, brandName = 'J&G Flores') {
  if (typeof document === 'undefined') return;
  const cleanSection = String(sectionLabel ?? '').trim();
  const cleanBrand = String(brandName ?? 'J&G Flores').trim();
  document.title = cleanSection
    ? `${cleanSection} | ${cleanBrand}`
    : `${cleanBrand} — Arreglos Florales de Autor`;
}

export function syncSeoMetadata(catalog, { isMockData = true } = {}) {
  if (typeof document === 'undefined') return false;

  const existing = document.getElementById(STRUCTURED_DATA_ID);
  if (isMockData) {
    if (existing) existing.remove();
    return false;
  }

  const payload = buildFloristJsonLd(catalog);
  if (!payload) return false;

  const script = existing || document.createElement('script');
  script.id = STRUCTURED_DATA_ID;
  script.type = 'application/ld+json';
  script.textContent = JSON.stringify(payload);
  if (!existing) {
    document.head.append(script);
  }
  return true;
}
