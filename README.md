# J&G Flores — Página Web Pública

Este repositorio aloja únicamente los artefactos estáticos publicados de la página web pública de **J&G Flores** para su despliegue mediante **GitHub Pages** (Opción A).

- **URL pública:** https://cristian-david-ch.github.io/jg-flores-web/
- **Versión actual:** `web-v0.5.1` (publicación piloto)
- **Tag de rollback anterior:** `web-v0.5.0` (`56411cb`)
- **Novedades de `web-v0.5.1`:**
  - **Barra superior neumórfica** persistente (`--neu-header`) con barra vertical dorada junto a la marca, pista hundida tipo píldora (`.nav-pill-rail`) en escritorio, botón biselado de WhatsApp y acciones compactas en móvil (`Armar ramo` + orbe circular `#menu-toggle` con morph a `X`).
  - **Diseño móvil refinado** con píldoras biseladas gemelas bajo la portada, superficies redondeadas (`22px–24px`) y **dock inferior flotante** (`< 768px`) con botón central elevado de WhatsApp sincronizado con modales.
  - **Nueva tipografía editorial:** `Cormorant Garamond` (títulos, portada y marca) + `Jost` (cuerpo, controles y precios tabulares en COP).
  - **Correcciones de QA:** limpieza de `.circular-reveal` y `visibility`/`z-index` en diapositivas inactivas del carrusel principal (cero superposición de texto al rotar) y `flex-wrap` en la barra de herramientas del catálogo (`0px` de desbordamiento horizontal en tablet `768px`).
- **Base heredada de `web-v0.5.0`:** estabilización con recuperación ante errores (`loading skeletons`, **Reintentar carga**, separación `development` / `pilot` / `production`), contrato de datos `v2.0.0` listo para futura exportación estática `PM-003` desde Google Apps Script + Google Sheets, filtros administrables por ocasión/presupuesto, favoritos, configurador `"Armar mi ramo"` con cantidades personalizables y tabla reactiva, políticas/FAQ sin testimonios ficticios y base SEO.
- **Estado de datos:** Precios y sedes ficticias (`isMockData: true`), WhatsApp conectado en modo prueba en vivo (`573118036209`) e indexación bloqueada temporalmente (`robots.txt` `Disallow: /` + `noindex, nofollow`) hasta publicar los datos reales (`web-v1.0.0`).

No contiene credenciales, código fuente de desarrollo ni el ERP/CRM administrativo.
