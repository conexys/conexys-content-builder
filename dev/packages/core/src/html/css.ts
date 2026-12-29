/**
 * CSS base del documento exportado. Clases con prefijo `ccb-` y estilos
 * propios del proyecto.
 */
const BASE_BASE = `:where(.ccb-document) {
  --ccb-color-text: #374151;
  --ccb-color-heading: #111827;
  --ccb-color-muted: #6b7280;
  --ccb-color-border: #e5e7eb;
  --ccb-color-accent: #2563eb;
  --ccb-color-accent-contrast: #ffffff;
  --ccb-font-body: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
  --ccb-font-heading: var(--ccb-font-body);
  --ccb-content-width: 960px;
  --ccb-radius: 8px;
  --ccb-column-gap: 24px;
  color: var(--ccb-color-text);
  font-family: var(--ccb-font-body);
  font-size: 17px;
  line-height: 1.65;
  -webkit-font-smoothing: antialiased;
  text-rendering: optimizeLegibility;
}
.ccb-document *,
.ccb-document *::before,
.ccb-document *::after { box-sizing: border-box; }
.ccb-section { width: 100%; }
.ccb-section__inner {
  width: 100%;
  max-width: var(--ccb-content-width);
  margin: 0 auto;
  padding: 48px 24px;
}
.ccb-row {
  display: flex;
  flex-wrap: wrap;
  align-items: stretch;
  gap: var(--ccb-column-gap);
  width: 100%;
}
.ccb-column {
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-width: 0;
}
.ccb-block { min-width: 0; margin: 0; }
.ccb-text p { margin: 0 0 1em; }
.ccb-text p:last-child { margin-bottom: 0; }
.ccb-text h1, .ccb-text h2, .ccb-text h3,
.ccb-text h4, .ccb-text h5, .ccb-text h6 {
  margin: 1.2em 0 0.5em;
  color: var(--ccb-color-heading);
  font-family: var(--ccb-font-heading);
  line-height: 1.2;
}
.ccb-text > :first-child { margin-top: 0; }
.ccb-text > :last-child { margin-bottom: 0; }
.ccb-text ul, .ccb-text ol { margin: 0 0 1em; padding-inline-start: 1.4em; }
.ccb-text blockquote {
  margin: 1em 0;
  padding-inline-start: 1em;
  border-inline-start: 3px solid var(--ccb-color-border);
  color: var(--ccb-color-muted);
}
.ccb-text a { color: var(--ccb-color-accent); }
.ccb-text img { max-width: 100%; height: auto; }
.ccb-text code {
  padding: 0.15em 0.35em;
  border-radius: 4px;
  background: #f3f4f6;
  font-size: 0.9em;
}
.ccb-heading {
  margin: 0;
  color: var(--ccb-color-heading);
  font-family: var(--ccb-font-heading);
  line-height: 1.15;
  text-wrap: balance;
}
.ccb-heading--1 { font-size: clamp(2.25rem, 5vw, 3.5rem); }
.ccb-heading--2 { font-size: clamp(1.75rem, 4vw, 2.5rem); }
.ccb-heading--3 { font-size: clamp(1.375rem, 3vw, 1.75rem); }
.ccb-heading--4 { font-size: clamp(1.125rem, 2.4vw, 1.375rem); }
.ccb-heading--5 { font-size: 1.05rem; }
.ccb-heading--6 { font-size: 0.95rem; text-transform: uppercase; letter-spacing: 0.04em; }
.ccb-image { margin: 0; }
.ccb-image img {
  display: block;
  max-width: 100%;
  height: auto;
  border-radius: var(--ccb-radius);
}
.ccb-image--center img { margin-inline: auto; }
.ccb-image--right img { margin-inline-start: auto; }
.ccb-image figcaption {
  margin-top: 8px;
  color: var(--ccb-color-muted);
  font-size: 0.875em;
}
.ccb-block--button { display: flex; }
.ccb-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 12px 24px;
  border: 2px solid transparent;
  border-radius: var(--ccb-radius);
  font-weight: 600;
  line-height: 1.2;
  text-decoration: none;
}
.ccb-button--primary { background: var(--ccb-color-accent); color: var(--ccb-color-accent-contrast); }
.ccb-button--secondary { background: var(--ccb-color-heading); color: #ffffff; }
.ccb-button--outline { background: transparent; color: var(--ccb-color-accent); border-color: var(--ccb-color-accent); }
.ccb-divider { width: 100%; margin: 0; border: 0; border-top: 1px solid var(--ccb-color-border); }
.ccb-spacer { width: 100%; }
@media (max-width: 767px) {
  .ccb-section__inner { padding: 32px 18px; }
  .ccb-row--stack { flex-direction: column; }
  .ccb-row--stack > .ccb-column { flex: 0 0 100% !important; width: 100%; max-width: 100%; }
}
`;

const NEW_BLOCK_CSS = `/* Biblioteca F5 */
.ccb-list { margin: 0; padding-inline-start: 1.4em; }
.ccb-list li + li { margin-top: 4px; }
.ccb-quote {
  margin: 0;
  padding-block: 4px;
  padding-inline-start: 20px;
  border-inline-start: 3px solid var(--ccb-color-accent);
  font-size: 1.15em;
  line-height: 1.55;
}
.ccb-quote p { margin: 0; }
.ccb-quote__cite {
  margin-top: 8px;
  color: var(--ccb-color-muted);
  font-size: 0.8em;
  font-style: normal;
}
.ccb-subtitle__title {
  margin: 0;
  color: var(--ccb-color-heading);
  font-family: var(--ccb-font-heading);
  font-size: clamp(1.75rem, 4vw, 2.5rem);
  line-height: 1.15;
}
.ccb-subtitle__subtitle {
  margin: 8px 0 0;
  color: var(--ccb-color-muted);
  font-size: 1.1em;
  line-height: 1.5;
}
.ccb-video, .ccb-audio { margin: 0; }
.ccb-video iframe, .ccb-video video {
  display: block;
  width: 100%;
  border: 0;
  border-radius: var(--ccb-radius);
  background: #000;
}
.ccb-video figcaption, .ccb-audio figcaption {
  margin-top: 8px;
  color: var(--ccb-color-muted);
  font-size: 0.875em;
}
.ccb-audio audio { width: 100%; }
.ccb-audio__title {
  margin-bottom: 8px;
  color: var(--ccb-color-heading);
  font-weight: 600;
}
.ccb-icon { display: inline-block; vertical-align: middle; }
.ccb-icon--custom { object-fit: contain; }
.ccb-embed { position: relative; width: 100%; overflow: hidden; border-radius: var(--ccb-radius); }
.ccb-embed iframe { position: absolute; inset: 0; width: 100%; height: 100%; border: 0; }
.ccb-form { display: flex; flex-direction: column; gap: 12px; max-width: 560px; }
.ccb-form__title {
  margin: 0;
  color: var(--ccb-color-heading);
  font-family: var(--ccb-font-heading);
  font-size: 1.25rem;
}
.ccb-form__field { display: flex; flex-direction: column; gap: 4px; }
.ccb-form__field label { color: var(--ccb-color-text); font-size: 0.875em; }
.ccb-form__field input, .ccb-form__field textarea {
  width: 100%;
  padding: 10px 12px;
  border: 1px solid var(--ccb-color-border);
  border-radius: var(--ccb-radius);
  background: #fff;
  color: var(--ccb-color-text);
  font: inherit;
}
.ccb-form__field textarea { min-height: 100px; resize: vertical; }
.ccb-form__submit { align-self: flex-start; cursor: pointer; }
.ccb-table-wrap { width: 100%; overflow-x: auto; }
.ccb-table { width: 100%; border-collapse: collapse; font-size: 0.95em; }
.ccb-table caption { margin-bottom: 8px; color: var(--ccb-color-muted); text-align: start; }
.ccb-table th, .ccb-table td {
  padding: 10px 12px;
  border-bottom: 1px solid var(--ccb-color-border);
  text-align: start;
  vertical-align: top;
}
.ccb-table th { background: #f8fafc; color: var(--ccb-color-heading); font-weight: 600; }
.ccb-cards {
  display: grid;
  grid-template-columns: repeat(var(--ccb-cards-columns, 3), minmax(0, 1fr));
  gap: 20px;
}
.ccb-card {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 18px;
  border: 1px solid var(--ccb-color-border);
  border-radius: var(--ccb-radius);
  background: #fff;
}
.ccb-card__image {
  width: 100%;
  height: auto;
  aspect-ratio: 16 / 9;
  object-fit: cover;
  border-radius: calc(var(--ccb-radius) - 2px);
}
.ccb-card__title {
  margin: 0;
  color: var(--ccb-color-heading);
  font-family: var(--ccb-font-heading);
  font-size: 1.1rem;
  line-height: 1.3;
}
.ccb-card__text { margin: 0; color: var(--ccb-color-text); font-size: 0.95em; line-height: 1.5; }
.ccb-card__link { color: var(--ccb-color-accent); font-weight: 600; text-decoration: none; }
.ccb-card__link:hover { text-decoration: underline; }
.ccb-stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 20px; }
.ccb-stat {
  padding: 18px;
  border: 1px solid var(--ccb-color-border);
  border-radius: var(--ccb-radius);
  background: #f8fafc;
  text-align: center;
}
.ccb-stat__value {
  color: var(--ccb-color-heading);
  font-family: var(--ccb-font-heading);
  font-size: clamp(1.6rem, 4vw, 2.4rem);
  font-weight: 700;
  line-height: 1.1;
}
.ccb-stat__label { margin-top: 6px; color: var(--ccb-color-muted); font-size: 0.9em; }
.ccb-accordion {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border: 1px solid var(--ccb-color-border);
  border-radius: var(--ccb-radius);
  background: #fff;
}
.ccb-accordion__item + .ccb-accordion__item { border-top: 1px solid var(--ccb-color-border); }
.ccb-accordion__summary {
  padding: 14px 16px;
  color: var(--ccb-color-heading);
  font-weight: 600;
  cursor: pointer;
}
.ccb-accordion__content { padding: 0 16px 16px; color: var(--ccb-color-text); }
.ccb-accordion__content p { margin: 0 0 0.75em; }
.ccb-accordion__content p:last-child { margin-bottom: 0; }
.ccb-tabs { position: relative; }
.ccb-tabs__input { position: absolute; width: 1px; height: 1px; opacity: 0; pointer-events: none; }
.ccb-tabs__labels { display: flex; flex-wrap: wrap; gap: 4px; border-bottom: 1px solid var(--ccb-color-border); }
.ccb-tabs__label {
  margin-bottom: -1px;
  padding: 10px 14px;
  border-bottom: 2px solid transparent;
  color: var(--ccb-color-muted);
  font-weight: 600;
  cursor: pointer;
}
.ccb-tabs__panel { display: none; padding: 16px 4px 0; color: var(--ccb-color-text); }
.ccb-tabs__panel p { margin: 0 0 0.75em; }
.ccb-tabs__panel p:last-child { margin-bottom: 0; }
`;

const TABS_CSS = Array.from({ length: 8 }, (_, index) => {
  const n = index + 1;
  return `.ccb-tabs__input--${n}:checked ~ .ccb-tabs__labels .ccb-tabs__label--${n} { color: var(--ccb-color-accent); border-bottom-color: var(--ccb-color-accent); }\n.ccb-tabs__input--${n}:checked ~ .ccb-tabs__panel--${n} { display: block; }`;
}).join('\n');

export const BASE_CSS = `${BASE_BASE}\n${NEW_BLOCK_CSS}\n${TABS_CSS}\n`;
