import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

async function readJsonDocument(page: Page): Promise<{
  sections: Array<{ rows: Array<{ columns: Array<{ span: number }> }> }>;
}> {
  const text = await page.locator('#json').textContent();
  return JSON.parse(text ?? '{}') as {
    sections: Array<{ rows: Array<{ columns: Array<{ span: number }> }> }>;
  };
}

test.describe('Demo F7-C — editor React', () => {
  test('carga, edita texto, añade bloque y deshace/rehace', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.demo-brand')).toContainText('demo F7-C');
    await expect(page.locator('.ccb-document')).toBeVisible();

    const textBlock = page.locator('[data-ccb-id="hero-text"]');
    await expect(textBlock).toBeVisible();
    await textBlock.fill('Texto editado E2E');
    await page.locator('.demo-brand').click();
    await expect(page.locator('#json')).toContainText('Texto editado E2E');
    await expect(page.locator('#status')).toContainText('rev 1');

    const blocksBefore = await page.locator('.ccb-block').count();
    await page.getByRole('button', { name: 'Añadir bloque' }).click();
    await expect(page.locator('.ccb-library-panel')).toBeVisible();
    await page.locator('.ccb-library-item', { hasText: 'Título' }).first().click();
    await expect(page.locator('.ccb-library-panel')).toHaveCount(0);
    await expect(page.locator('.ccb-block')).toHaveCount(blocksBefore + 1);
    await expect(page.locator('[role="toolbar"]')).toBeVisible();

    await page.locator('#btn-undo').click();
    await expect(page.locator('.ccb-block')).toHaveCount(blocksBefore);
    await page.locator('#btn-redo').click();
    await expect(page.locator('.ccb-block')).toHaveCount(blocksBefore + 1);
    await page.locator('#btn-undo').click();
    await expect(page.locator('.ccb-block')).toHaveCount(blocksBefore);
  });

  test('toolbar, ajustes, preview y exportación HTML', async ({ page }) => {
    await page.goto('/');

    await page.locator('[data-ccb-id="hero-title"]').click();
    await expect(page.locator('[role="toolbar"]')).toBeVisible();
    await page.locator('[aria-label="Duplicar"]').click();
    await expect(page.locator('[data-ccb-id="hero-copy"] .ccb-block--heading')).toHaveCount(2);
    await page.locator('[aria-label="Eliminar"]').click();
    await expect(page.locator('[data-ccb-id="hero-copy"] .ccb-block--heading')).toHaveCount(1);

    await page.locator('[data-ccb-id="hero-title"]').click();
    await page.locator('[aria-label="Ajustes del bloque"]').click();
    const panel = page.locator('.ccb-settings-panel');
    await expect(panel).toBeVisible();
    await panel.locator('label', { hasText: 'Texto' }).locator('input').fill('Título E2E');
    await expect(page.locator('[data-ccb-id="hero-title"] h1')).toHaveText('Título E2E');
    await page.locator('[aria-label="Cerrar ajustes"]').click();
    await expect(panel).toHaveCount(0);

    await page.getByRole('button', { name: 'Móvil' }).click();
    await expect(page.locator('.ccb-react-viewport--mobile')).toBeVisible();
    const mobileDirection = await page
      .locator('.ccb-row--stack')
      .first()
      .evaluate((element) => getComputedStyle(element).flexDirection);
    expect(mobileDirection).toBe('column');
    await page.getByRole('button', { name: 'Escritorio' }).click();

    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.locator('#btn-export').click(),
    ]);
    expect(download.suggestedFilename()).toBe('demo-content-builder.html');
    const path = await download.path();
    if (!path) throw new Error('La descarga no tiene ruta local');
    const html = await readFile(path, 'utf8');
    expect(html).toContain('<!doctype html>');
    expect(html).toContain('ccb-document');
    expect(html).toContain('Título E2E');
  });

  test('drag & drop de bloque entre columnas y resizer', async ({ page }) => {
    await page.goto('/');
    await page.locator('[data-ccb-id="hero-button"]').click();
    const dragHandle = page.locator('.ccb-editor-toolbar [aria-label^="Arrastrar"]');
    await expect(dragHandle).toBeVisible();
    const handleBox = await dragHandle.boundingBox();
    const targetBox = await page.locator('[data-ccb-id="hero-media"]').boundingBox();
    if (!handleBox || !targetBox) throw new Error('No hay cajas para el arrastre');

    await page.mouse.move(handleBox.x + handleBox.width / 2, handleBox.y + handleBox.height / 2);
    await page.mouse.down();
    await page.mouse.move(handleBox.x + 24, handleBox.y + 12, { steps: 5 });
    await page.mouse.move(
      targetBox.x + targetBox.width / 2,
      targetBox.y + targetBox.height - 16,
      { steps: 15 },
    );
    await page.mouse.up();
    await expect(
      page.locator('[data-ccb-id="hero-media"] [data-ccb-id="hero-button"]'),
    ).toBeVisible();

    const resizer = page.locator('.ccb-column-resizer').first();
    await expect(resizer).toBeVisible();
    const resizerBox = await resizer.boundingBox();
    if (!resizerBox) throw new Error('No hay caja para el resizer');
    const before = await page.locator('#json').textContent();

    await page.mouse.move(resizerBox.x + resizerBox.width / 2, resizerBox.y + 40);
    await page.mouse.down();
    await page.mouse.move(resizerBox.x + resizerBox.width / 2 + 90, resizerBox.y + 40, {
      steps: 10,
    });
    await page.mouse.up();

    await expect
      .poll(async () => (await page.locator('#json').textContent()) !== before)
      .toBe(true);
    const document = await readJsonDocument(page);
    const columns = document.sections[0]?.rows[0]?.columns ?? [];
    expect(columns.reduce((sum, column) => sum + column.span, 0)).toBe(12);
    expect(columns[0]?.span).not.toBe(7);
  });
});

test('biblioteca: búsqueda, categoría, favoritos y bloque nuevo', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Añadir bloque' }).click();
  const panel = page.locator('.ccb-library-panel');
  await expect(panel).toBeVisible();

  await page.getByLabel('Buscar bloques').fill('acordeón');
  await expect(panel.locator('.ccb-library-item')).toHaveCount(1);
  await expect(panel.locator('.ccb-library-item')).toContainText('Acordeón');
  await panel.locator('.ccb-library-item').click();
  await expect(panel).toHaveCount(0);
  await expect(page.locator('.ccb-block--accordion')).toBeVisible();

  await page.getByRole('button', { name: 'Añadir bloque' }).click();
  await page.getByLabel('Buscar bloques').fill('');
  await page.getByLabel('Categoría de bloques').selectOption('advanced');
  // 5 bloques incorporados avanzados (incluido Embed) + el bloque custom `notice` de la demo
  await expect(panel.locator('.ccb-library-item')).toHaveCount(6);

  await page.getByLabel('Añadir Acordeón a favoritos').click();
  await page.locator('.ccb-library-fav-filter input').check();
  await expect(panel.locator('.ccb-library-item')).toHaveCount(1);
  await expect(panel.locator('.ccb-library-item')).toContainText('Acordeón');
});

test('texto rico y gestor de recursos F6', async ({ page }) => {
  await page.goto('/');

  const textBlock = page.locator('[data-ccb-id="hero-text"]');
  await textBlock.click();
  await expect(page.locator('[aria-label="Formato de texto"]')).toBeVisible();
  await textBlock.evaluate((element) => {
    const range = document.createRange();
    range.selectNodeContents(element);
    const selection = window.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);
  });
  await page.getByRole('button', { name: 'Negrita' }).click();
  await expect(textBlock).toContainText('Haz clic sobre este texto y escribe.');
  const formatted = await textBlock.innerHTML();
  expect(formatted).toMatch(/<b>|<strong>|font-weight: bold/);

  await page.getByRole('button', { name: 'Alinear centro' }).click();
  await expect(page.locator('#json')).toContainText('"align": "center"');

  await page.locator('[data-ccb-id="hero-image"]').click();
  await page.getByRole('button', { name: 'Ajustes del bloque' }).click();
  await page.getByRole('button', { name: 'Abrir biblioteca para URL de imagen' }).click();
  const modal = page.getByRole('dialog', { name: 'Biblioteca de medios' });
  await expect(modal).toBeVisible();
  await page.getByRole('button', { name: 'Elegir Ilustración alternativa' }).click();
  await expect(modal).toHaveCount(0);
  await expect(page.locator('[data-ccb-id="hero-image"] img')).toHaveAttribute(
    'src',
    '/hero.svg?variant=2',
  );

  await page
    .getByLabel('Archivo para URL de imagen')
    .setInputFiles({ name: 'nueva.png', mimeType: 'image/png', buffer: Buffer.from('x') });
  await expect(page.locator('[data-ccb-id="hero-image"] img')).toHaveAttribute('src', '/hero.svg');
});

test('nueva sección con número de columnas', async ({ page }) => {
  await page.goto('/');
  const sectionsBefore = await page.locator('.ccb-section').count();

  await page.getByRole('button', { name: 'Añadir sección' }).click();
  const dialog = page.getByRole('dialog', { name: 'Nueva sección' });
  await expect(dialog).toBeVisible();
  await page.getByLabel('Número de columnas').selectOption('3');
  await dialog.getByRole('button', { name: 'Crear sección' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.locator('.ccb-section')).toHaveCount(sectionsBefore + 1);

  const created = page.locator('.ccb-section').last();
  await expect(created.locator('.ccb-column')).toHaveCount(3);
  const spans = await created
    .locator('.ccb-column')
    .evaluateAll((columns) => columns.map((column) => column.getAttribute('data-ccb-span')));
  expect(spans).toEqual(['4', '4', '4']);
  await expect(created).toHaveClass(/ccb-selected/);
});


test('F7-A: idioma inglés, RTL y autosave', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Idioma').selectOption('en');
  await expect(page.getByRole('button', { name: 'Add block' })).toBeVisible();
  await expect(page.locator('[data-ccb-id="hero-text"]')).toHaveAttribute(
    'data-placeholder',
    'Write some text…',
  );

  await page.getByLabel('RTL').check();
  await expect(page.locator('.ccb-document')).toHaveAttribute('dir', 'rtl');

  await page.getByRole('button', { name: 'Add block' }).click();
  await page.locator('.ccb-library-item').first().click();
  await expect(page.locator('#autosave-status')).toContainText('saved');
});

test('F7-B: plantillas, snippets y acción de plugin', async ({ page }) => {
  await page.goto('/');

  await page.locator('[data-ccb-id="hero-text"]').click();
  await page.getByRole('button', { name: 'Insertar aviso plugin' }).click();
  await expect(page.locator('#json')).toContainText('Acción de plugin');

  await page.getByRole('button', { name: 'Plantillas' }).click();
  const modal = page.getByRole('dialog', { name: 'Plantillas y snippets' });
  await expect(modal).toBeVisible();
  await modal.getByRole('button', { name: /Página de contacto/ }).click();
  await expect(modal.locator('.ccb-template-preview')).toContainText('Hablemos');
  await modal.getByRole('button', { name: 'Aplicar plantilla' }).click();
  await expect(modal).toHaveCount(0);
  await expect(page.locator('#json')).toContainText('Página de contacto');

  await page.locator('#btn-undo').click();
  await expect(page.locator('#json')).toContainText('demo-document');

  await page.locator('[data-ccb-id="hero-text"]').click();
  await page.getByRole('button', { name: 'Plantillas' }).click();
  await modal.getByRole('tab', { name: 'Snippets' }).click();
  await modal.getByLabel('Nombre del snippet').fill('Aviso e2e');
  await modal.getByRole('button', { name: 'Guardar bloque seleccionado' }).click();
  await expect(modal.getByRole('button', { name: 'Insertar Aviso e2e' })).toBeVisible();
  await modal.getByRole('button', { name: 'Insertar Aviso e2e' }).click();
  await expect(modal).toHaveCount(0);
});


test('F7-C: navegación por teclado, buscar/reemplazar y auditoría axe', async ({ page }) => {
  await page.goto('/');

  const viewport = page.locator('.ccb-react-viewport');
  await viewport.focus();
  await page.keyboard.press('ArrowDown');
  await expect(page.locator('.ccb-editor-toolbar')).toContainText('sección');
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('.ccb-editor-toolbar')).toContainText('fila');
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('.ccb-editor-toolbar')).toContainText('columna');
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('.ccb-editor-toolbar')).toContainText('bloque');
  await page.keyboard.press('ArrowDown');
  await expect(page.locator('.ccb-editor-toolbar')).toContainText('bloque');
  await expect(page.locator('.ccb-sr-only')).toContainText('Seleccionado');

  await page.getByRole('button', { name: 'Buscar' }).click();
  const search = page.getByRole('dialog', { name: 'Buscar y reemplazar' });
  await search.getByLabel('Buscar', { exact: true }).fill('Haz clic');
  await expect(search).toContainText('coincidencias');
  await search.getByLabel('Reemplazar por').fill('Pulsa');
  await search.getByRole('button', { name: 'Reemplazar todo' }).click();
  await expect(search).toContainText('reemplazos realizados');
  await page.keyboard.press('Escape');
  await expect(search).toHaveCount(0);
  await expect(page.locator('#json')).toContainText('Pulsa sobre este texto');
  await page.locator('#btn-undo').click();
  await expect(page.locator('#json')).toContainText('Haz clic sobre este texto');

  const axeSource = await readFile(
    new URL('../node_modules/axe-core/axe.min.js', import.meta.url),
    'utf8',
  );
  await page.addScriptTag({ content: axeSource });
  const results = await page.evaluate(async () => {
    const axe = (window as unknown as {
      axe: { run: (context: Document, options: Record<string, unknown>) => Promise<{
        violations: Array<{ id: string; impact: string | null; help: string; nodes: unknown[] }>;
      }> };
    }).axe;
    return axe.run(document, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa'] },
    });
  });
  const serious = results.violations.filter(
    (violation) => violation.impact === 'critical' || violation.impact === 'serious',
  );
  expect(serious).toEqual([]);
});
