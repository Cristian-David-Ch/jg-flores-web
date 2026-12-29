/**
 * Vista de confianza comercial: políticas de entrega/cambios, preguntas frecuentes
 * y bloques opcionales de galería/testimonios (solo visibles con datos reales y !isMockData).
 * 100% construcción segura del DOM (createElement, textContent, replaceChildren).
 */

import { resolveSiteAssetUrl } from '../config/env.js?v=49e8e2e6';
import { attachCircularWave } from './microInteractions.js?v=49e8e2e6';

export function renderTrustSection({ catalog, basePath = './' }) {
  const section = document.getElementById('politicas-faq');
  const policiesGrid = document.getElementById('policies-grid');
  const faqList = document.getElementById('faq-list');
  const policiesNote = document.getElementById('policies-note');
  const realTrustBlock = document.getElementById('real-trust-block');
  const testimonialsGrid = document.getElementById('testimonials-grid');
  const galleryGrid = document.getElementById('gallery-grid');

  if (!section || !policiesGrid || !faqList) return;

  const isMockData = catalog?.isMockData === true;
  const policies = Array.isArray(catalog?.commercialPolicies) ? catalog.commercialPolicies : [];
  const faqs = Array.isArray(catalog?.faqs) ? catalog.faqs : [];

  if (policiesNote) {
    if (isMockData) {
      policiesNote.textContent =
        'Políticas y respuestas mostradas como texto de referencia (isMockData: true). Confirmar condiciones definitivas antes de publicar producción.';
      policiesNote.hidden = false;
    } else {
      policiesNote.hidden = true;
    }
  }

  policiesGrid.replaceChildren();
  if (policies.length === 0) {
    const pending = document.createElement('p');
    pending.className = 'module-pending';
    pending.textContent = 'Las políticas comerciales están pendientes de configuración.';
    policiesGrid.append(pending);
  } else {
    for (const policy of policies) {
      const card = document.createElement('article');
      card.className = 'policy-card';
      attachCircularWave(card);

      const title = document.createElement('h3');
      title.textContent = policy.title;

      const desc = document.createElement('p');
      desc.textContent = policy.description;

      card.append(title, desc);
      policiesGrid.append(card);
    }
  }

  faqList.replaceChildren();
  if (faqs.length === 0) {
    const pending = document.createElement('p');
    pending.className = 'module-pending';
    pending.textContent = 'Las preguntas frecuentes están pendientes de configuración.';
    faqList.append(pending);
  } else {
    for (const faq of faqs) {
      const details = document.createElement('details');
      details.className = 'faq-item';

      const summary = document.createElement('summary');
      summary.textContent = faq.question;

      const body = document.createElement('p');
      body.className = 'faq-answer';
      body.textContent = faq.answer;

      details.append(summary, body);
      faqList.append(details);
    }
  }

  // Regla estricta: jamás renderizar testimonios ni galería ficticia en modo piloto.
  const realTestimonials = !isMockData && Array.isArray(catalog?.testimonials)
    ? catalog.testimonials.filter((item) => item && item.quote && item.author)
    : [];
  const realGallery = !isMockData && Array.isArray(catalog?.gallery)
    ? catalog.gallery.filter((item) => item && item.url)
    : [];

  if (realTrustBlock && testimonialsGrid && galleryGrid) {
    testimonialsGrid.replaceChildren();
    galleryGrid.replaceChildren();

    if (realTestimonials.length === 0 && realGallery.length === 0) {
      realTrustBlock.hidden = true;
    } else {
      for (const item of realTestimonials) {
        const quoteCard = document.createElement('blockquote');
        quoteCard.className = 'policy-card';

        const p = document.createElement('p');
        p.textContent = `"${item.quote}"`;

        const cite = document.createElement('cite');
        cite.textContent = item.author;

        quoteCard.append(p, cite);
        testimonialsGrid.append(quoteCard);
      }

      for (const photo of realGallery) {
        const fig = document.createElement('figure');
        fig.className = 'gallery-card';

        const img = document.createElement('img');
        img.src = resolveSiteAssetUrl(photo.url, basePath);
        img.alt = photo.alt || 'Trabajo realizado por J&G Flores';
        img.width = 960;
        img.height = 720;
        img.loading = 'lazy';
        img.decoding = 'async';
        img.referrerPolicy = 'no-referrer';

        fig.append(img);
        if (photo.caption) {
          const cap = document.createElement('figcaption');
          cap.textContent = photo.caption;
          fig.append(cap);
        }
        galleryGrid.append(fig);
      }

      testimonialsGrid.hidden = realTestimonials.length === 0;
      galleryGrid.hidden = realGallery.length === 0;
      realTrustBlock.hidden = false;
    }
  }
}
