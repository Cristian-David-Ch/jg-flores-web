/**
 * Configuración de entorno de ejecución para la página web pública (Fase 2.B).
 * Separa explícitamente los modos: development, pilot y production.
 * Impide que datos simulados (isMockData: true) operen como datos comerciales reales.
 */

export const APP_ENV_MODES = Object.freeze({
  DEVELOPMENT: 'development',
  PILOT: 'pilot',
  PRODUCTION: 'production',
});

export const DEFAULT_CATALOG_URL = './data/catalog.mock.json';

const VALID_MODES = new Set(Object.values(APP_ENV_MODES));

const SAFE_RELATIVE_DATA_URL_RE = /^(?:\.\/|\.\.\/)data\/[A-Za-z0-9._-]+\.json$/;

function isSafeRelativeDataUrl(rawUrl) {
  if (typeof rawUrl !== 'string') return false;
  return SAFE_RELATIVE_DATA_URL_RE.test(rawUrl.trim());
}

/**
 * Resuelve la ruta de un recurso relativo al directorio raíz del sitio (./ o ../).
 */
export function resolveSiteAssetUrl(rawUrl, basePath = './') {
  if (typeof rawUrl !== 'string') return '';
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  if (basePath === '../' && trimmed.startsWith('./')) {
    return `../${trimmed.slice(2)}`;
  }
  return trimmed;
}

/**
 * Resuelve la configuración de entorno desde los atributos data-* de <html>.
 */
export function resolveRuntimeConfig({ dataset = {} } = {}) {
  const rawEnv = String(dataset.appEnv ?? '').trim().toLowerCase();
  const env = VALID_MODES.has(rawEnv) ? rawEnv : APP_ENV_MODES.PILOT;

  const basePath = dataset.basePath === '../' ? '../' : './';
  const page = String(dataset.page ?? 'inicio').trim().toLowerCase() || 'inicio';
  const fallbackCatalogUrl = basePath === './'
    ? DEFAULT_CATALOG_URL
    : `${basePath}data/catalog.mock.json`;

  const rawCatalogUrl = dataset.catalogUrl;
  const catalogUrl = isSafeRelativeDataUrl(rawCatalogUrl)
    ? rawCatalogUrl.trim()
    : fallbackCatalogUrl;

  return {
    env,
    basePath,
    page,
    catalogUrl,
    isDevelopment: env === APP_ENV_MODES.DEVELOPMENT,
    isPilot: env === APP_ENV_MODES.PILOT,
    isProduction: env === APP_ENV_MODES.PRODUCTION,
  };
}

/**
 * Evalúa la compatibilidad entre el entorno configurado y la bandera isMockData del catálogo.
 */
export function resolveCatalogMode(catalog, runtimeEnv = APP_ENV_MODES.PILOT) {
  const isMockData = catalog?.isMockData === true;
  const liveTest = catalog?.brand?.whatsappLiveTest === true;
  const isProduction = runtimeEnv === APP_ENV_MODES.PRODUCTION;

  if (isProduction && isMockData) {
    return {
      env: runtimeEnv,
      isMockData,
      liveTest: false,
      mismatch: true,
      allowLiveWhatsApp: false,
      showMockBanner: true,
      bannerText:
        'Configuración incompleta: datos de prueba detectados en modo producción. Los pedidos por WhatsApp están deshabilitados hasta cargar datos comerciales reales.',
      footerText: 'Entorno pendiente de configuración comercial real.',
    };
  }

  if (isMockData) {
    return {
      env: runtimeEnv,
      isMockData: true,
      liveTest,
      mismatch: false,
      allowLiveWhatsApp: liveTest,
      showMockBanner: true,
      bannerText:
        catalog?.notice ||
        'Datos de prueba ficticios. No corresponden a precios ni sedes reales.',
      footerText: liveTest
        ? 'Precios y sedes ficticias (isMockData: true) · WhatsApp en prueba en vivo.'
        : 'Precios, teléfonos y sedes ficticias (isMockData: true).',
    };
  }

  return {
    env: runtimeEnv,
    isMockData: false,
    liveTest: false,
    mismatch: false,
    allowLiveWhatsApp: true,
    showMockBanner: false,
    bannerText: '',
    footerText: 'Atención directa por WhatsApp.',
  };
}
