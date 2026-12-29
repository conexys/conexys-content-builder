import { describe, expect, it } from 'vitest';
import {
  builtinHtmlRenderers,
  createBlock,
  createColumn,
  createDocument,
  createRow,
  createSection,
  renderDocumentToHtml,
} from '../src/index.js';

function renderWith(block: ReturnType<typeof createBlock>, options: Parameters<typeof renderDocumentToHtml>[1] = {}) {
  const doc = createDocument({
    id: 'doc',
    sections: [
      createSection({
        id: 's1',
        rows: [
          createRow({
            id: 'r1',
            columns: [createColumn({ id: 'c1', span: 12, blocks: [block] })],
          }),
        ],
      }),
    ],
  });
  return renderDocumentToHtml(doc, options);
}

describe('bloques F5: texto y estructura', () => {
  it('lista ordenada y con viñetas, y lista vacía omitida', () => {
    const unordered = renderWith(
      createBlock('list', { id: 'b1', props: { items: ['Uno', 'Dos'], align: 'center' } }),
    );
    expect(unordered).toContain('class="ccb-block ccb-block--list"');
    expect(unordered).toContain('style="text-align:center"');
    expect(unordered).toContain('<ul class="ccb-list"><li>Uno</li><li>Dos</li></ul>');

    const ordered = renderWith(
      createBlock('list', { id: 'b1', props: { items: ['A'], ordered: true } }),
    );
    expect(ordered).toContain('<ol class="ccb-list"><li>A</li></ol>');

    const empty = renderWith(createBlock('list', { id: 'b1', props: { items: [] } }));
    expect(empty).not.toContain('ccb-block--list');
  });

  it('cita con autor y párrafos', () => {
    const html = renderWith(
      createBlock('quote', {
        id: 'b1',
        props: { text: 'Primera línea\n\nSegunda línea', cite: 'Autora', align: 'right' },
      }),
    );
    expect(html).toContain('class="ccb-quote"');
    expect(html).toContain('<p>Primera línea</p><p>Segunda línea</p>');
    expect(html).toContain('<footer class="ccb-quote__cite">— Autora</footer>');
    expect(html).toContain('text-align:right');

    const empty = renderWith(createBlock('quote', { id: 'b1', props: { text: '' } }));
    expect(empty).not.toContain('ccb-block--quote');
  });

  it('título con subtítulo', () => {
    const html = renderWith(
      createBlock('subtitle', {
        id: 'b1',
        props: { title: 'Titular', subtitle: 'Entradilla', align: 'center' },
      }),
    );
    expect(html).toContain('<h2 class="ccb-subtitle__title">Titular</h2>');
    expect(html).toContain('<p class="ccb-subtitle__subtitle">Entradilla</p>');
    expect(html).toContain('text-align:center');

    const onlySubtitle = renderWith(
      createBlock('subtitle', { id: 'b1', props: { title: '', subtitle: 'Solo entradilla' } }),
    );
    expect(onlySubtitle).not.toContain('ccb-subtitle__title');
    expect(onlySubtitle).toContain('ccb-subtitle__subtitle');

    const empty = renderWith(
      createBlock('subtitle', { id: 'b1', props: { title: '', subtitle: '' } }),
    );
    expect(empty).not.toContain('ccb-block--subtitle');
  });
});

describe('bloques F5: media', () => {
  it('vídeo de YouTube, youtu.be, Vimeo y URL directa', () => {
    const youtube = renderWith(
      createBlock('video', {
        id: 'b1',
        props: {
          src: 'https://www.youtube.com/watch?v=abc123',
          title: 'Demo',
          caption: 'Pie',
          aspectRatio: '4:3',
        },
      }),
    );
    expect(youtube).toContain(
      'src="https://www.youtube-nocookie.com/embed/abc123"',
    );
    expect(youtube).toContain('title="Demo"');
    expect(youtube).toContain('aspect-ratio:4 / 3');
    expect(youtube).toContain('<figcaption>Pie</figcaption>');

    const shortYoutube = renderWith(
      createBlock('video', { id: 'b1', props: { src: 'https://youtu.be/xyz789' } }),
    );
    expect(shortYoutube).toContain('https://www.youtube-nocookie.com/embed/xyz789');
    expect(shortYoutube).toContain('title="Vídeo"');
    expect(shortYoutube).toContain('aspect-ratio:16 / 9');

    const vimeo = renderWith(
      createBlock('video', { id: 'b1', props: { src: 'https://vimeo.com/123456' } }),
    );
    expect(vimeo).toContain('https://player.vimeo.com/video/123456');

    const direct = renderWith(
      createBlock('video', {
        id: 'b1',
        props: { src: 'https://cdn.example.com/v.mp4', aspectRatio: '1:1' },
      }),
    );
    expect(direct).toContain(
      '<video src="https://cdn.example.com/v.mp4" controls preload="metadata" style="aspect-ratio:1 / 1"></video>',
    );
  });

  it('vídeo con URL peligrosa o vacía se omite', () => {
    const dangerous = renderWith(
      createBlock('video', { id: 'b1', props: { src: 'javascript:alert(1)' } }),
    );
    expect(dangerous).not.toContain('ccb-block--video');
    const empty = renderWith(createBlock('video', { id: 'b1', props: { src: '' } }));
    expect(empty).not.toContain('ccb-block--video');
  });

  it('audio válido y omitido si la URL no es segura', () => {
    const audio = renderWith(
      createBlock('audio', {
        id: 'b1',
        props: { src: '/audio.mp3', title: 'Entrevista', caption: 'Episodio 1' },
      }),
    );
    expect(audio).toContain('<div class="ccb-audio__title">Entrevista</div>');
    expect(audio).toContain('<audio controls preload="metadata" src="/audio.mp3"></audio>');
    expect(audio).toContain('<figcaption>Episodio 1</figcaption>');

    const invalid = renderWith(
      createBlock('audio', { id: 'b1', props: { src: 'javascript:alert(1)' } }),
    );
    expect(invalid).not.toContain('ccb-block--audio');
  });

  it('icono SVG con tamaño, color y alineación', () => {
    const icon = renderWith(
      createBlock('icon', {
        id: 'b1',
        props: { name: 'check', size: 32, color: '#0f766e', align: 'center' },
      }),
    );
    expect(icon).toContain('class="ccb-icon"');
    expect(icon).toContain('width="32" height="32"');
    expect(icon).toContain('style="text-align:center;color:#0f766e;"');
    expect(icon).toContain('M5 12.5 10 17.5 19 7.5');

    const defaultIcon = renderWith(createBlock('icon', { id: 'b1' }));
    expect(defaultIcon).toContain('width="48" height="48"');
    expect(defaultIcon).toContain('text-align:left');
  });
});

describe('bloques F5: datos e interactivos', () => {
  it('formulario con campos, action segura y sin action si es peligrosa', () => {
    const html = renderWith(
      createBlock('form', {
        id: 'form1',
        props: {
          title: 'Contacto',
          action: '/enviar',
          submitLabel: 'Mandar',
          fields: [
            { label: 'Nombre', type: 'text', required: true },
            { label: 'Email', type: 'email' },
            { label: 'Mensaje', type: 'textarea' },
          ],
        },
      }),
    );
    expect(html).toContain('<h3 class="ccb-form__title">Contacto</h3>');
    expect(html).toContain('<form class="ccb-form" method="post" action="/enviar">');
    expect(html).toContain('id="form1-field-1" name="field-1" type="text" required');
    expect(html).toContain('id="form1-field-2" name="field-2" type="email"');
    expect(html).toContain('<textarea id="form1-field-3" name="field-3" rows="4"></textarea>');
    expect(html).toContain('>Mandar</button>');

    const unsafe = renderWith(
      createBlock('form', { id: 'form1', props: { action: 'javascript:alert(1)' } }),
    );
    expect(unsafe).toContain('<form class="ccb-form" method="post">');
    expect(unsafe).not.toContain('javascript:');
  });

  it('tabla con cabecera, filas y caption escapados', () => {
    const html = renderWith(
      createBlock('table', {
        id: 'b1',
        props: {
          caption: 'Ventas <2026>',
          headers: ['Año', 'Total'],
          rows: [
            ['2025', '10'],
            ['2026', '20'],
          ],
        },
      }),
    );
    expect(html).toContain('<caption>Ventas &lt;2026&gt;</caption>');
    expect(html).toContain('<thead><tr><th scope="col">Año</th><th scope="col">Total</th></tr></thead>');
    expect(html).toContain('<tbody><tr><td>2025</td><td>10</td></tr><tr><td>2026</td><td>20</td></tr></tbody>');
  });

  it('tarjetas con columnas, imagen/enlace válidos y descarte de URLs peligrosas', () => {
    const html = renderWith(
      createBlock('cards', {
        id: 'b1',
        props: {
          columns: 2,
          items: [
            { title: 'Tarjeta <1>', text: 'Texto', image: '/a.png', href: 'https://example.com' },
            { title: 'Mala', text: 'Texto', image: 'javascript:alert(1)', href: 'javascript:alert(1)' },
          ],
        },
      }),
    );
    expect(html).toContain('--ccb-cards-columns:2');
    expect(html).toContain(
      '<img class="ccb-card__image" src="/a.png" alt="Tarjeta &lt;1&gt;" loading="lazy" decoding="async">',
    );
    expect(html).toContain('href="https://example.com"');
    expect(html).toContain('Tarjeta &lt;1&gt;');
    expect(html).not.toContain('javascript:');
  });

  it('cifras, acordeón y pestañas', () => {
    const stats = renderWith(
      createBlock('stats', {
        id: 'b1',
        props: { items: [{ value: '12', label: 'Secciones' }, { value: '99%', label: 'Uptime' }] },
      }),
    );
    expect(stats).toContain('<div class="ccb-stat__value">12</div>');
    expect(stats).toContain('<div class="ccb-stat__label">Uptime</div>');

    const accordion = renderWith(
      createBlock('accordion', {
        id: 'b1',
        props: { items: [{ title: 'P1', content: 'Línea 1\nLínea 2' }] },
      }),
    );
    expect(accordion).toContain('<details class="ccb-accordion__item">');
    expect(accordion).toContain('<summary class="ccb-accordion__summary">P1</summary>');
    expect(accordion).toContain('<div class="ccb-accordion__content"><p>Línea 1</p><p>Línea 2</p></div>');

    const tabs = renderWith(
      createBlock('tabs', {
        id: 'tabs1',
        props: {
          tabs: [
            { title: 'Uno', content: 'Contenido uno' },
            { title: 'Dos', content: 'Contenido dos' },
          ],
        },
      }),
    );
    expect(tabs).toContain('name="ccb-tabs-tabs1"');
    expect(tabs).toContain('id="ccb-tabs-tabs1-1" checked');
    expect(tabs).toContain('class="ccb-tabs__label ccb-tabs__label--2" for="ccb-tabs-tabs1-2">Dos</label>');
    expect(tabs).toContain('<div class="ccb-tabs__panel ccb-tabs__panel--1"><p>Contenido uno</p></div>');
  });
});

describe('bloques F6: estilos de texto enriquecido', () => {
  it('renderiza alineación, tamaño, interlineado y espaciado con valores válidos', () => {
    const html = renderWith(
      createBlock('text', {
        id: 't1',
        props: {
          html: '<p>Hola</p>',
          align: 'center',
          fontSize: 20,
          lineHeight: 1.5,
          letterSpacing: 1,
        },
      }),
      { sanitizeHtml: (html) => html },
    );
    expect(html).toContain(
      'style="text-align:center;font-size:20px;line-height:1.5;letter-spacing:1px"',
    );
    expect(html).toContain('<p>Hola</p>');
    expect(html).toContain('ccb-block--text');
  });

  it('ignora estilos con valores inválidos', () => {
    const base = createBlock('text', { id: 't1', props: { html: 'x' } });
    const renderer = builtinHtmlRenderers['text'];
    if (!renderer) throw new Error('Falta renderer de texto');
    const html = renderer(
      { ...base, props: { html: 'x', fontSize: 200, lineHeight: 'raro', letterSpacing: Number.NaN } },
      { sanitizeRichText: (value) => value, allowRawHtml: false },
    );
    expect(html).not.toContain('style=');
  });
});


describe('bloques F7-C: embed e icono SVG', () => {
  it('renderiza embed con iframe, título, proporción y omite URLs inseguras', () => {
    const html = renderWith(
      createBlock('embed', {
        id: 'e1',
        props: { src: 'https://example.com/embed?id=1', title: 'Demo', aspectRatio: '4:3' },
      }),
    );
    expect(html).toContain('ccb-block--embed');
    expect(html).toContain('aspect-ratio:4 / 3');
    expect(html).toContain('<iframe src="https://example.com/embed?id=1" title="Demo"');
    expect(html).toContain('allowfullscreen');
    const unsafe = renderWith(createBlock('embed', { id: 'e2', props: { src: 'javascript:alert(1)' } }));
    expect(unsafe).not.toContain('iframe');
    const empty = renderWith(createBlock('embed', { id: 'e3', props: { src: '' } }));
    expect(empty).not.toContain('ccb-block--embed');
  });

  it('renderiza icono SVG subido y cae al icono integrado si la URL es insegura', () => {
    const custom = renderWith(
      createBlock('icon', { id: 'i1', props: { name: 'star', size: 32, src: '/icono.svg' } }),
    );
    expect(custom).toContain('ccb-icon--custom');
    expect(custom).toContain('src="/icono.svg"');
    expect(custom).toContain('width="32"');
    const unsafe = renderWith(
      createBlock('icon', { id: 'i2', props: { name: 'star', size: 32, src: 'javascript:alert(1)' } }),
    );
    expect(unsafe).not.toContain('ccb-icon--custom');
    expect(unsafe).toContain('<svg class="ccb-icon"');
  });
});
