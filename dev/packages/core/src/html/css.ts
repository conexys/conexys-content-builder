/**
 * CSS base del documento exportado. Clases con prefijo `ccb-` y estilos
 * propios del proyecto.
 */
export const BASE_CSS = `:where(.ccb-document) {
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
.ccb-text ul, .ccb-text ol { margin: 0 0 1em; padding-left: 1.4em; }
.ccb-text blockquote {
  margin: 1em 0;
  padding-left: 1em;
  border-left: 3px solid var(--ccb-color-border);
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
.ccb-image--center img { margin-left: auto; margin-right: auto; }
.ccb-image--right img { margin-left: auto; }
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
