/**
 * Ilustraciones editoriales SVG y soporte automático de fotografías reales.
 * Construidas de forma segura mediante createElementNS (sin innerHTML).
 */

const SVG_NS = 'http://www.w3.org/2000/svg';

function svgEl(tag, attrs = {}) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [key, value] of Object.entries(attrs)) {
    el.setAttribute(key, String(value));
  }
  return el;
}

function buildFloralSvg(type) {
  const svg = svgEl('svg', { viewBox: '0 0 160 120', fill: 'none', 'aria-hidden': 'true' });

  if (type === 'hatbox') {
    svg.append(
      svgEl('rect', { x: 30, y: 64, width: 100, height: 42, rx: 8, stroke: 'var(--color-gold)', 'stroke-width': 1.6 }),
      svgEl('line', { x1: 30, y1: 78, x2: 130, y2: 78, stroke: 'var(--color-border-strong)', 'stroke-width': 1.2 }),
      svgEl('circle', { cx: 80, cy: 40, r: 15, stroke: 'var(--color-gold)', 'stroke-width': 1.5 }),
      svgEl('circle', { cx: 58, cy: 52, r: 12, stroke: 'var(--color-border-strong)', 'stroke-width': 1.3 }),
      svgEl('circle', { cx: 102, cy: 52, r: 12, stroke: 'var(--color-border-strong)', 'stroke-width': 1.3 }),
      svgEl('path', { d: 'M80 32C84 36 84 44 80 48C76 44 76 36 80 32Z', stroke: 'var(--color-gold)', 'stroke-width': 1.2 })
    );
  } else if (type === 'roses') {
    svg.append(
      svgEl('path', { d: 'M64 100L78 48M96 100L82 48', stroke: 'var(--color-gold)', 'stroke-width': 1.5, 'stroke-linecap': 'round' }),
      svgEl('circle', { cx: 74, cy: 38, r: 13, stroke: 'var(--color-gold)', 'stroke-width': 1.5 }),
      svgEl('circle', { cx: 94, cy: 44, r: 11, stroke: 'var(--color-border-strong)', 'stroke-width': 1.4 }),
      svgEl('path', { d: 'M58 82H102', stroke: 'var(--color-border-strong)', 'stroke-width': 1.2, 'stroke-dasharray': '3 3' })
    );
  } else if (type === 'orchid') {
    svg.append(
      svgEl('path', { d: 'M60 104H100L94 82H66L60 104Z', stroke: 'var(--color-gold)', 'stroke-width': 1.5, 'stroke-linejoin': 'round' }),
      svgEl('path', { d: 'M78 82C76 62 72 44 96 24', stroke: 'var(--color-gold)', 'stroke-width': 1.6, 'stroke-linecap': 'round' }),
      svgEl('circle', { cx: 96, cy: 26, r: 8, stroke: 'var(--color-gold)', 'stroke-width': 1.4 }),
      svgEl('circle', { cx: 84, cy: 44, r: 9, stroke: 'var(--color-border-strong)', 'stroke-width': 1.4 }),
      svgEl('circle', { cx: 94, cy: 56, r: 7, stroke: 'var(--color-border-strong)', 'stroke-width': 1.3 })
    );
  } else if (type === 'centerpiece') {
    svg.append(
      svgEl('path', { d: 'M54 98C56 76 68 68 80 68C92 68 104 76 106 98H54Z', stroke: 'var(--color-gold)', 'stroke-width': 1.5, 'stroke-linejoin': 'round' }),
      svgEl('path', { d: 'M80 68V38M62 70L48 48M98 70L112 48', stroke: 'var(--color-border-strong)', 'stroke-width': 1.3, 'stroke-linecap': 'round' }),
      svgEl('circle', { cx: 80, cy: 32, r: 12, stroke: 'var(--color-gold)', 'stroke-width': 1.5 }),
      svgEl('circle', { cx: 48, cy: 44, r: 9, stroke: 'var(--color-border-strong)', 'stroke-width': 1.3 }),
      svgEl('circle', { cx: 112, cy: 44, r: 9, stroke: 'var(--color-border-strong)', 'stroke-width': 1.3 })
    );
  } else if (type === 'corporate') {
    svg.append(
      svgEl('rect', { x: 24, y: 74, width: 112, height: 26, rx: 4, stroke: 'var(--color-gold)', 'stroke-width': 1.5 }),
      svgEl('path', { d: 'M46 74L42 46M80 74V32M114 74L118 46', stroke: 'var(--color-border-strong)', 'stroke-width': 1.4 }),
      svgEl('circle', { cx: 42, cy: 42, r: 9, stroke: 'var(--color-border-strong)', 'stroke-width': 1.3 }),
      svgEl('circle', { cx: 80, cy: 30, r: 12, stroke: 'var(--color-gold)', 'stroke-width': 1.5 }),
      svgEl('circle', { cx: 118, cy: 42, r: 9, stroke: 'var(--color-border-strong)', 'stroke-width': 1.3 })
    );
  } else {
    svg.append(
      svgEl('path', { d: 'M80 102V48', stroke: 'var(--color-gold)', 'stroke-width': 1.6, 'stroke-linecap': 'round' }),
      svgEl('path', { d: 'M80 82C65 79 58 67 60 58C71 59 78 68 80 82Z', stroke: 'var(--color-border-strong)', 'stroke-width': 1.4, 'stroke-linejoin': 'round' }),
      svgEl('path', { d: 'M80 74C95 71 102 59 100 50C89 51 82 60 80 74Z', stroke: 'var(--color-border-strong)', 'stroke-width': 1.4, 'stroke-linejoin': 'round' }),
      svgEl('path', { d: 'M80 48C68 48 60 39 62 28C69 32 75 30 80 20C85 30 91 32 98 28C100 39 92 48 80 48Z', stroke: 'var(--color-gold)', 'stroke-width': 1.6, 'stroke-linejoin': 'round' }),
      svgEl('circle', { cx: 80, cy: 36, r: 5, stroke: 'var(--color-gold)', 'stroke-width': 1.2 })
    );
  }

  return svg;
}

/**
 * Devuelve una fotografía real (<img loading="lazy">) si image.url está definida,
 * o una ilustración floral SVG editorial en caso contrario.
 */
export function createProductMedia(product) {
  if (product.image?.url) {
    const img = document.createElement('img');
    img.src = product.image.url;
    img.alt = product.image.alt || product.name;
    img.loading = 'lazy';
    img.decoding = 'async';
    return img;
  }
  return buildFloralSvg(product.illustrationType);
}

export function createHeroIllustration() {
  const svg = svgEl('svg', {
    viewBox: '0 0 220 160',
    fill: 'none',
    role: 'img',
    'aria-label': 'Ilustración editorial de arreglo floral',
  });
  svg.append(
    svgEl('circle', { cx: 110, cy: 80, r: 68, stroke: 'var(--color-border-strong)', 'stroke-width': 1.2 }),
    svgEl('circle', { cx: 110, cy: 80, r: 58, stroke: 'var(--color-border)', 'stroke-width': 0.9, 'stroke-dasharray': '3 5' }),
    svgEl('path', { d: 'M110 132V68', stroke: 'var(--color-gold)', 'stroke-width': 1.8, 'stroke-linecap': 'round' }),
    svgEl('path', { d: 'M110 106C92 102 82 88 85 77C99 78 107 89 110 106Z', stroke: 'var(--color-border-strong)', 'stroke-width': 1.5, 'stroke-linejoin': 'round' }),
    svgEl('path', { d: 'M110 98C128 94 138 80 135 69C121 70 113 81 110 98Z', stroke: 'var(--color-border-strong)', 'stroke-width': 1.5, 'stroke-linejoin': 'round' }),
    svgEl('path', { d: 'M110 68C94 68 84 57 86 43C95 48 103 45 110 32C117 45 125 48 134 43C136 57 126 68 110 68Z', stroke: 'var(--color-gold)', 'stroke-width': 1.8, 'stroke-linejoin': 'round' }),
    svgEl('circle', { cx: 110, cy: 53, r: 6, stroke: 'var(--color-gold)', 'stroke-width': 1.4 })
  );
  return svg;
}

export function createValueIcon(type) {
  const svg = svgEl('svg', { width: 22, height: 22, viewBox: '0 0 24 24', fill: 'none', 'aria-hidden': 'true' });
  if (type === 'message') {
    svg.append(svgEl('path', { d: 'M4 5h16v11H8l-4 4V5Z', stroke: 'currentColor', 'stroke-width': 1.7, 'stroke-linejoin': 'round' }));
  } else if (type === 'route') {
    svg.append(
      svgEl('circle', { cx: 6, cy: 6, r: 2.5, stroke: 'currentColor', 'stroke-width': 1.7 }),
      svgEl('circle', { cx: 18, cy: 18, r: 2.5, stroke: 'currentColor', 'stroke-width': 1.7 }),
      svgEl('path', { d: 'M8.5 6H14a3 3 0 0 1 0 6h-4a3 3 0 0 0 0 6h5.5', stroke: 'currentColor', 'stroke-width': 1.7, 'stroke-linecap': 'round' })
    );
  } else {
    svg.append(
      svgEl('path', { d: 'M12 3c2 4 6 6 6 10a6 6 0 1 1-12 0c0-4 4-6 6-10Z', stroke: 'currentColor', 'stroke-width': 1.7, 'stroke-linejoin': 'round' }),
      svgEl('path', { d: 'M12 19v-6', stroke: 'currentColor', 'stroke-width': 1.6, 'stroke-linecap': 'round' })
    );
  }
  return svg;
}

export function createWhatsAppIcon(size = 24) {
  const svg = svgEl('svg', { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', 'aria-hidden': 'true' });
  svg.append(
    svgEl('path', { d: 'M12 3a9 9 0 0 0-7.79 13.5L3 21l4.65-1.18A9 9 0 1 0 12 3Z', stroke: 'currentColor', 'stroke-width': 1.8, 'stroke-linejoin': 'round' }),
    svgEl('path', {
      d: 'M9.4 8.7c-.2-.4-.4-.4-.7-.4h-.6c-.2 0-.6.1-.8.4-.3.3-1 1-1 2.4s1 2.7 1.2 2.9c.1.2 2 3.2 5 4.3 2.4.9 2.9.7 3.4.7.5-.1 1.7-.7 1.9-1.4.2-.7.2-1.2.1-1.3-.1-.1-.3-.2-.7-.4l-1.6-.8c-.2-.1-.4-.1-.6.1l-.7.9c-.1.2-.3.2-.6.1-.3-.1-1.2-.4-2.3-1.4-.9-.8-1.4-1.7-1.6-2-.2-.3 0-.4.1-.6l.4-.5c.1-.2.2-.3.2-.5 0-.2 0-.4-.1-.5l-.7-1.6Z',
      fill: 'currentColor',
    })
  );
  return svg;
}
