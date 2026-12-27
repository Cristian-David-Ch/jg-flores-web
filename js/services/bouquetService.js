/**
 * Servicio puro para el módulo "Armar mi ramo" y generación de cotizaciones en COP.
 * Sin dependencias del DOM para facilitar pruebas unitarias en Node.js.
 */

import { buildWhatsAppUrl, formatPriceCOP } from './catalogService.js';

const MAX_DEDICATION_LENGTH = 180;

/**
 * Calcula el desglose y total exacto en COP de un ramo personalizado.
 */
export function calculateBouquetQuote(config, selection = {}) {
  if (!config || typeof config !== 'object') {
    throw new Error('La configuración de "Armar mi ramo" no está disponible.');
  }

  const maxFlowers = Number.isInteger(config.maxFlowers) && config.maxFlowers > 0
    ? config.maxFlowers
    : 2;

  const size = (config.sizes || []).find((item) => item.id === selection.sizeId);
  if (!size) {
    throw new Error(`Tamaño de ramo no válido: "${selection.sizeId ?? ''}"`);
  }

  const requestedFlowerIds = Array.isArray(selection.flowerIds)
    ? [...new Set(selection.flowerIds.filter(Boolean))]
    : [];

  if (requestedFlowerIds.length === 0) {
    throw new Error('Debes seleccionar al menos una flor principal.');
  }

  if (requestedFlowerIds.length > maxFlowers) {
    throw new Error(`Solo puedes combinar hasta ${maxFlowers} tipos de flor.`);
  }

  const flowers = requestedFlowerIds.map((id) => {
    const found = (config.flowers || []).find((item) => item.id === id);
    if (!found) {
      throw new Error(`Flor no válida: "${id}"`);
    }
    return found;
  });

  const foliage = (config.foliages || []).find((item) => item.id === selection.foliageId);
  if (!foliage) {
    throw new Error(`Follaje no válido: "${selection.foliageId ?? ''}"`);
  }

  const wrapping = (config.wrappings || []).find((item) => item.id === selection.wrappingId);
  if (!wrapping) {
    throw new Error(`Empaque no válido: "${selection.wrappingId ?? ''}"`);
  }

  const requestedExtraIds = Array.isArray(selection.extraIds)
    ? [...new Set(selection.extraIds.filter(Boolean))]
    : [];

  const extras = requestedExtraIds.map((id) => {
    const found = (config.extras || []).find((item) => item.id === id);
    if (!found) {
      throw new Error(`Extra no válido: "${id}"`);
    }
    return found;
  });

  // Reparto de tallos: 1 flor recibe el 100%; 2 flores reparten mitad (ceil / floor)
  const stems = Number(size.stems);
  const flowerBreakdown = flowers.map((flower, index) => {
    const count = flowers.length === 1
      ? stems
      : index === 0
        ? Math.ceil(stems / 2)
        : stems - Math.ceil(stems / 2);
    const subtotal = count * flower.pricePerStem;
    return {
      ...flower,
      stems: count,
      subtotal,
    };
  });

  const flowersSubtotal = flowerBreakdown.reduce((sum, item) => sum + item.subtotal, 0);
  const foliagePrice = Number(foliage.price) || 0;
  const wrappingPrice = Number(wrapping.price) || 0;
  const laborPrice = Number(size.laborPrice) || 0;
  const extrasSubtotal = extras.reduce((sum, item) => sum + (Number(item.price) || 0), 0);
  const total = flowersSubtotal + foliagePrice + wrappingPrice + laborPrice + extrasSubtotal;

  const occasion = String(selection.occasion ?? '').trim() || (config.occasions?.[0] ?? 'Sin ocasión específica');
  const dedication = String(selection.dedication ?? '')
    .trim()
    .slice(0, MAX_DEDICATION_LENGTH);

  const lineItems = [
    ...flowerBreakdown.map((item) => ({
      label: item.name,
      detail: `${item.stems} tallos × ${formatPriceCOP(item.pricePerStem)}`,
      amount: item.subtotal,
    })),
    {
      label: 'Follaje',
      detail: foliage.name,
      amount: foliagePrice,
    },
    {
      label: 'Presentación',
      detail: wrapping.name,
      amount: wrappingPrice,
    },
    {
      label: 'Diseño y armado',
      detail: `Tamaño ${size.name} (${size.stems} tallos)`,
      amount: laborPrice,
    },
    ...extras.map((extra) => ({
      label: 'Extra',
      detail: extra.name,
      amount: Number(extra.price) || 0,
    })),
  ];

  return {
    size,
    flowers,
    flowerBreakdown,
    foliage,
    wrapping,
    extras,
    occasion,
    dedication,
    flowersSubtotal,
    foliagePrice,
    wrappingPrice,
    laborPrice,
    extrasSubtotal,
    lineItems,
    total,
    formattedTotal: formatPriceCOP(total),
  };
}

/**
 * Genera una referencia legible de cotización (ej. COT-20261226-A7K2).
 */
export function createQuoteReference(date = new Date()) {
  const safeDate = date instanceof Date && !Number.isNaN(date.getTime()) ? date : new Date();
  const year = safeDate.getFullYear();
  const month = String(safeDate.getMonth() + 1).padStart(2, '0');
  const day = String(safeDate.getDate()).padStart(2, '0');
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 4; i += 1) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `COT-${year}${month}${day}-${suffix}`;
}

/**
 * Formatea un resumen en texto plano de la cotización para copiar o compartir.
 */
export function formatQuoteSummaryText(
  quote,
  { brandName = 'J&G Flores', quoteCode = '', isMockData = false } = {}
) {
  const lines = [
    `Cotización — ${brandName}`,
    quoteCode ? `Código: ${quoteCode}` : null,
    `Tamaño: ${quote.size.name} (${quote.size.stems} tallos)`,
    `Flores: ${quote.flowerBreakdown.map((f) => `${f.stems} ${f.name}`).join(' + ')}`,
    `Follaje: ${quote.foliage.name}`,
    `Presentación: ${quote.wrapping.name}`,
    quote.extras.length > 0
      ? `Extras: ${quote.extras.map((e) => e.name).join(', ')}`
      : 'Extras: Ninguno',
    `Ocasión: ${quote.occasion}`,
    quote.dedication ? `Dedicatoria: "${quote.dedication}"` : null,
    '',
    'Desglose:',
    ...quote.lineItems.map(
      (item) => `- ${item.label} (${item.detail}): ${formatPriceCOP(item.amount)}`
    ),
    '',
    `Total estimado: ${quote.formattedTotal}`,
    isMockData
      ? '(Valores de referencia con datos de prueba — confirmar precio final por WhatsApp.)'
      : '(Precio sujeto a disponibilidad de flor de temporada.)',
  ].filter((line) => line !== null);

  return lines.join('\n');
}

/**
 * Construye el payload seguro de WhatsApp para enviar la cotización de un ramo personalizado.
 */
export function buildCustomBouquetWhatsAppPayload(catalog, quote, quoteCode = '') {
  const number = catalog.brand.whatsappNumber;
  const flowersText = quote.flowerBreakdown
    .map((item) => `${item.stems} ${item.name}`)
    .join(' + ');
  const extrasText = quote.extras.length > 0
    ? quote.extras.map((item) => item.name).join(', ')
    : 'Ninguno';

  const parts = [
    `Hola ${catalog.brand.brandName}, quiero cotizar mi ramo personalizado${quoteCode ? ` (${quoteCode})` : ''}:`,
    `• Tamaño: ${quote.size.name} (${quote.size.stems} tallos)`,
    `• Flores: ${flowersText}`,
    `• Follaje: ${quote.foliage.name}`,
    `• Presentación: ${quote.wrapping.name}`,
    `• Extras: ${extrasText}`,
    `• Ocasión: ${quote.occasion}`,
  ];

  if (quote.dedication) {
    parts.push(`• Dedicatoria: "${quote.dedication}"`);
  }

  parts.push(`• Total estimado: ${quote.formattedTotal}`);

  const message = parts.join('\n');
  return {
    flowLabel: quoteCode ? `Cotización (${quoteCode})` : 'Cotización ramo personalizado',
    number,
    message,
    url: buildWhatsAppUrl({ number, message }),
  };
}
