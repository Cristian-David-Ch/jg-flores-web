/**
 * Microinteracciones fluidas y accesibles para Neumorfismo Negro Híbrido:
 * - Onda circular (clip-path) en superficies interactivas y cambios de vista.
 * - Botones morphing (se encogen en círculo de carga -> check).
 * - Interruptores elásticos tipo "gota" (role="switch").
 * - Reordenamiento suave FLIP para tarjetas y tablas ordenables.
 *
 * 100% DOM seguro (createElement / createElementNS / textContent).
 */

const SVG_NS = 'http://www.w3.org/2000/svg';

export function prefersReducedMotion() {
  return typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function createCheckIcon() {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('width', '20');
  svg.setAttribute('height', '20');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('aria-hidden', 'true');

  const path = document.createElementNS(SVG_NS, 'path');
  path.setAttribute('d', 'M5 12.5L9.5 17L19 7.5');
  path.setAttribute('stroke', 'currentColor');
  path.setAttribute('stroke-width', '2.5');
  path.setAttribute('stroke-linecap', 'round');
  path.setAttribute('stroke-linejoin', 'round');
  svg.append(path);
  return svg;
}

/**
 * Expande una onda circular desde el punto de toque/clic sobre la superficie indicada.
 */
export function triggerCircularWave(element, event) {
  if (!element || prefersReducedMotion()) return;
  const rect = element.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) return;

  const clientX = typeof event?.clientX === 'number' ? event.clientX : rect.left + rect.width / 2;
  const clientY = typeof event?.clientY === 'number' ? event.clientY : rect.top + rect.height / 2;
  const xPercent = Math.min(Math.max(((clientX - rect.left) / rect.width) * 100, 0), 100);
  const yPercent = Math.min(Math.max(((clientY - rect.top) / rect.height) * 100, 0), 100);

  element.classList.add('wave-surface');

  const ripple = document.createElement('span');
  ripple.className = 'wave-ripple';
  ripple.setAttribute('aria-hidden', 'true');
  ripple.style.setProperty('--wave-x', `${xPercent.toFixed(1)}%`);
  ripple.style.setProperty('--wave-y', `${yPercent.toFixed(1)}%`);
  element.append(ripple);

  const cleanup = () => {
    ripple.remove();
  };
  ripple.addEventListener('animationend', cleanup, { once: true });
  setTimeout(cleanup, 680);
}

/**
 * Conecta una superficie para emitir ondas circulares al hacer clic/toque.
 */
export function attachCircularWave(element) {
  if (!element || element.dataset.waveBound === 'true') return;
  element.dataset.waveBound = 'true';
  element.classList.add('wave-surface');
  element.addEventListener('pointerdown', (event) => {
    if (event.button && event.button !== 0) return;
    triggerCircularWave(element, event);
  });
}

/**
 * Revela un panel, tarjeta o diapositiva con expansión circular clip-path.
 */
export function playCircularReveal(element, originXPercent = 50, originYPercent = 50) {
  if (!element || prefersReducedMotion()) return;
  element.style.setProperty('--reveal-x', `${originXPercent}%`);
  element.style.setProperty('--reveal-y', `${originYPercent}%`);
  element.classList.remove('circular-reveal');
  void element.offsetWidth;
  element.classList.add('circular-reveal');
}

/**
 * Prepara un botón para transformarse suavemente en círculo de carga -> check.
 */
export function createMorphButton(button) {
  if (!button || button.dataset.morphReady === 'true') return button;
  const labelText = button.textContent.trim();
  const labelSpan = document.createElement('span');
  labelSpan.className = 'btn-label';
  labelSpan.textContent = labelText;

  const spinner = document.createElement('span');
  spinner.className = 'btn-spinner';
  spinner.setAttribute('aria-hidden', 'true');

  const check = document.createElement('span');
  check.className = 'btn-check';
  check.setAttribute('aria-hidden', 'true');
  check.append(createCheckIcon());

  button.replaceChildren(labelSpan, spinner, check);
  button.classList.add('btn--morph');
  button.dataset.morphReady = 'true';
  button.dataset.morphState = 'idle';
  return button;
}

/**
 * Ejecuta una acción con transición morphing (encoger -> giro -> check -> restaurar).
 * Cuando immediateAction es true, ejecuta actionFn de forma síncrona dentro del
 * gesto de usuario (necesario para evitar bloqueos de pop-up en Safari/iOS).
 */
export function runMorphButtonAction(
  button,
  actionFn,
  { loadingMs = 360, successMs = 420, immediateAction = false } = {}
) {
  if (typeof actionFn !== 'function') return;
  if (!button || button.classList.contains('wa-fab') || prefersReducedMotion()) {
    actionFn();
    return;
  }

  createMorphButton(button);
  if (button.dataset.morphState === 'loading' || button.dataset.morphState === 'success') {
    return;
  }

  const idleWidth = Math.round(button.getBoundingClientRect().width);
  if (idleWidth > 0) {
    button.style.setProperty('--btn-idle-width', `${idleWidth}px`);
  }

  button.dataset.morphState = 'loading';
  button.setAttribute('aria-busy', 'true');

  if (immediateAction) {
    actionFn();
  }

  setTimeout(() => {
    button.dataset.morphState = 'success';
    if (!immediateAction) {
      actionFn();
    }

    setTimeout(() => {
      button.dataset.morphState = 'idle';
      button.removeAttribute('aria-busy');
      button.style.removeProperty('--btn-idle-width');
    }, successMs);
  }, loadingMs);
}

/**
 * Construye un interruptor elástico tipo "gota" accesible (role="switch").
 */
export function createElasticSwitch({
  id,
  label,
  sublabel = '',
  checked = false,
  onChange = () => {},
}) {
  const btn = document.createElement('button');
  btn.type = 'button';
  if (id) btn.id = id;
  btn.className = 'elastic-switch-control wave-surface';
  btn.setAttribute('role', 'switch');
  btn.setAttribute('aria-checked', String(Boolean(checked)));

  const textWrap = document.createElement('span');
  textWrap.className = 'elastic-switch-copy';

  const labelEl = document.createElement('span');
  labelEl.className = 'elastic-switch-label';
  labelEl.textContent = label;
  textWrap.append(labelEl);

  if (sublabel) {
    const subEl = document.createElement('span');
    subEl.className = 'elastic-switch-sublabel tabular';
    subEl.textContent = sublabel;
    textWrap.append(subEl);
  }

  const track = document.createElement('span');
  track.className = 'elastic-switch-track';
  track.setAttribute('aria-hidden', 'true');

  const thumb = document.createElement('span');
  thumb.className = 'elastic-switch-thumb';
  track.append(thumb);

  btn.append(textWrap, track);

  let stretchTimer = null;
  btn.addEventListener('click', (event) => {
    const current = btn.getAttribute('aria-checked') === 'true';
    const next = !current;
    btn.setAttribute('aria-checked', String(next));
    btn.dataset.stretching = next ? 'on' : 'off';
    clearTimeout(stretchTimer);
    stretchTimer = setTimeout(() => {
      delete btn.dataset.stretching;
    }, 380);
    triggerCircularWave(btn, event);
    onChange(next);
  });

  return btn;
}

/**
 * Anima suavemente el reordenamiento de nodos hijos existentes mediante técnica FLIP.
 */
export function animateFlipReorder(container, getKey, mutateDomFn) {
  if (!container || typeof mutateDomFn !== 'function') return;

  if (prefersReducedMotion()) {
    mutateDomFn();
    return;
  }

  const firstRects = new Map();
  for (const child of container.children) {
    const key = getKey(child);
    if (key) {
      firstRects.set(key, child.getBoundingClientRect());
    }
  }

  mutateDomFn();

  const moved = [];
  for (const child of container.children) {
    const key = getKey(child);
    if (!key) continue;
    const first = firstRects.get(key);
    if (!first) continue;
    const last = child.getBoundingClientRect();
    const dx = first.left - last.left;
    const dy = first.top - last.top;
    if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) continue;

    child.style.transition = 'none';
    child.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
    moved.push(child);
  }

  if (moved.length === 0) return;

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      for (const el of moved) {
        el.style.transition = 'transform 420ms cubic-bezier(0.22, 1, 0.36, 1)';
        el.style.transform = 'translate3d(0, 0, 0)';
        const clean = (event) => {
          if (event && event.propertyName !== 'transform') return;
          el.style.removeProperty('transition');
          el.style.removeProperty('transform');
          el.removeEventListener('transitionend', clean);
        };
        el.addEventListener('transitionend', clean);
        setTimeout(() => clean(), 480);
      }
    });
  });
}
