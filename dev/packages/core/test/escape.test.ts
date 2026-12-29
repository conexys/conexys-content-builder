import { describe, expect, it } from 'vitest';
import { escapeAttribute, escapeHtml, sanitizeUrl, styleString } from '../src/index.js';

describe('escapeHtml / escapeAttribute', () => {
  it('escapa los caracteres peligrosos', () => {
    expect(escapeHtml(`<script>"a" & 'b'</script>`)).toBe(
      '&lt;script&gt;&quot;a&quot; &amp; &#39;b&#39;&lt;/script&gt;',
    );
    expect(escapeAttribute('a"b')).toBe('a&quot;b');
    expect(escapeHtml('')).toBe('');
  });
});

describe('sanitizeUrl', () => {
  it('acepta URLs http(s), relativas, mailto y tel', () => {
    expect(sanitizeUrl('https://example.com/a?b=1&c=2')).toBe('https://example.com/a?b=1&c=2');
    expect(sanitizeUrl('  http://example.com  ')).toBe('http://example.com');
    expect(sanitizeUrl('HTTPS://EXAMPLE.COM')).toBe('HTTPS://EXAMPLE.COM');
    expect(sanitizeUrl('/ruta/relativa')).toBe('/ruta/relativa');
    expect(sanitizeUrl('./img.png')).toBe('./img.png');
    expect(sanitizeUrl('../img.png')).toBe('../img.png');
    expect(sanitizeUrl('#ancla')).toBe('#ancla');
    expect(sanitizeUrl('//cdn.example.com/a.png')).toBe('//cdn.example.com/a.png');
    expect(sanitizeUrl('mailto:hola@example.com')).toBe('mailto:hola@example.com');
    expect(sanitizeUrl('tel:+34600111222')).toBe('tel:+34600111222');
  });

  it('rechaza URLs vacías y esquemas peligrosos', () => {
    expect(sanitizeUrl('')).toBeUndefined();
    expect(sanitizeUrl('   ')).toBeUndefined();
    expect(sanitizeUrl('javascript:alert(1)')).toBeUndefined();
    expect(sanitizeUrl(' JaVaScRiPt:alert(1)')).toBeUndefined();
    expect(sanitizeUrl('java\tscript:alert(1)')).toBeUndefined();
    expect(sanitizeUrl('java\nscript:alert(1)')).toBeUndefined();
    expect(sanitizeUrl('&#106;avascript:alert(1)')).toBeUndefined();
    expect(sanitizeUrl('&#x6a;avascript:alert(1)')).toBeUndefined();
    expect(sanitizeUrl('javascript&colon;alert(1)')).toBeUndefined();
    expect(sanitizeUrl('vbscript:msgbox(1)')).toBeUndefined();
    expect(sanitizeUrl('file:///etc/passwd')).toBeUndefined();
    expect(sanitizeUrl('data:text/html,<script>alert(1)</script>')).toBeUndefined();
  });

  it('solo admite data:image segura y con allowDataImage', () => {
    const png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUg==';
    expect(sanitizeUrl(png)).toBeUndefined();
    expect(sanitizeUrl(png, { allowDataImage: true })).toBe(png);
    expect(sanitizeUrl('data:image/jpeg;base64,/9j/4AAQ', { allowDataImage: true })).toBe(
      'data:image/jpeg;base64,/9j/4AAQ',
    );
    expect(
      sanitizeUrl('data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=', { allowDataImage: true }),
    ).toBeUndefined();
    expect(sanitizeUrl('data:image/png;base64,<script>', { allowDataImage: true })).toBeUndefined();
  });
});

describe('styleString', () => {
  it('omite valores vacíos y une con punto y coma', () => {
    expect(styleString([['color', 'red'], ['display', undefined], ['margin', 0]])).toBe(
      'color:red;margin:0',
    );
    expect(styleString([['a', ''], ['b', null]])).toBeUndefined();
    expect(styleString([])).toBeUndefined();
  });
});
