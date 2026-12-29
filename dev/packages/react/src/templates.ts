import {
  createBlock,
  createColumn,
  createDocument,
  createRow,
  createSection,
} from '@conexys/content-builder-core';
import { validateDocument } from '@conexys/content-builder-schema';
import type { Document } from '@conexys/content-builder-schema';

export interface TemplateDefinition {
  id: string;
  name: string;
  description?: string;
  document: Document;
}

export interface TemplateAdapter {
  list(): Promise<TemplateDefinition[]> | TemplateDefinition[];
  save?(template: TemplateDefinition): Promise<void> | void;
  remove?(id: string): Promise<void> | void;
}

export function cloneDocument(document: Document): Document {
  return JSON.parse(JSON.stringify(document)) as Document;
}

function buildLandingTemplate(): Document {
  return createDocument({
    id: 'tpl-landing',
    meta: { title: 'Landing básica', language: 'es' },
    sections: [
      createSection({
        id: 'tpl-landing-hero',
        settings: {
          padding: { top: 56, right: 24, bottom: 44, left: 24 },
          background: '#f8fafc',
        },
        rows: [
          createRow({
            id: 'tpl-landing-hero-row',
            columns: [
              createColumn({
                id: 'tpl-landing-hero-col',
                span: 12,
                blocks: [
                  createBlock('heading', {
                    id: 'tpl-landing-title',
                    props: { text: 'Tu próxima gran idea, lista para publicar', level: 1 },
                  }),
                  createBlock('text', {
                    id: 'tpl-landing-copy',
                    props: {
                      html: '<p>Presenta tu propuesta en una frase clara y invita a seguir leyendo.</p>',
                    },
                  }),
                  createBlock('button', {
                    id: 'tpl-landing-cta',
                    props: { label: 'Empezar', href: '#contacto', variant: 'primary' },
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
      createSection({
        id: 'tpl-landing-features',
        settings: { padding: { top: 32, right: 24, bottom: 48, left: 24 } },
        rows: [
          createRow({
            id: 'tpl-landing-features-row',
            settings: { gap: 24 },
            columns: [
              createColumn({
                id: 'tpl-landing-f1',
                span: 4,
                blocks: [
                  createBlock('heading', {
                    id: 'tpl-landing-f1-title',
                    props: { text: 'Rápido', level: 3 },
                  }),
                  createBlock('text', {
                    id: 'tpl-landing-f1-text',
                    props: { html: '<p>Explica el primer beneficio con una frase breve.</p>' },
                  }),
                ],
              }),
              createColumn({
                id: 'tpl-landing-f2',
                span: 4,
                blocks: [
                  createBlock('heading', {
                    id: 'tpl-landing-f2-title',
                    props: { text: 'Flexible', level: 3 },
                  }),
                  createBlock('text', {
                    id: 'tpl-landing-f2-text',
                    props: { html: '<p>Describe cómo se adapta a cada necesidad.</p>' },
                  }),
                ],
              }),
              createColumn({
                id: 'tpl-landing-f3',
                span: 4,
                blocks: [
                  createBlock('heading', {
                    id: 'tpl-landing-f3-title',
                    props: { text: 'Fiable', level: 3 },
                  }),
                  createBlock('text', {
                    id: 'tpl-landing-f3-text',
                    props: { html: '<p>Cierra con una garantía o prueba social.</p>' },
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
    ],
  });
}

function buildContactTemplate(): Document {
  return createDocument({
    id: 'tpl-contact',
    meta: { title: 'Página de contacto', language: 'es' },
    sections: [
      createSection({
        id: 'tpl-contact-section',
        settings: { padding: { top: 40, right: 24, bottom: 48, left: 24 } },
        rows: [
          createRow({
            id: 'tpl-contact-row',
            settings: { gap: 32 },
            columns: [
              createColumn({
                id: 'tpl-contact-copy',
                span: 6,
                blocks: [
                  createBlock('heading', {
                    id: 'tpl-contact-title',
                    props: { text: 'Hablemos', level: 2 },
                  }),
                  createBlock('text', {
                    id: 'tpl-contact-text',
                    props: {
                      html: '<p>Cuéntanos qué necesitas y te responderemos lo antes posible.</p>',
                    },
                  }),
                ],
              }),
              createColumn({
                id: 'tpl-contact-form-col',
                span: 6,
                blocks: [
                  createBlock('form', {
                    id: 'tpl-contact-form',
                    props: {
                      title: 'Escríbenos',
                      fields: [
                        { label: 'Nombre', type: 'text', required: true },
                        { label: 'Email', type: 'email', required: true },
                        { label: 'Mensaje', type: 'textarea', required: true },
                      ],
                      submitLabel: 'Enviar mensaje',
                    },
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
    ],
  });
}

/** Plantillas de página incluidas de serie. */
export const BUILTIN_TEMPLATES: readonly TemplateDefinition[] = [
  {
    id: 'builtin-landing',
    name: 'Landing básica',
    description: 'Hero con llamada a la acción y tres bloques de beneficios.',
    document: buildLandingTemplate(),
  },
  {
    id: 'builtin-contact',
    name: 'Página de contacto',
    description: 'Texto de presentación junto a un formulario de contacto.',
    document: buildContactTemplate(),
  },
];

function isTemplate(value: unknown): value is TemplateDefinition {
  if (typeof value !== 'object' || value === null) return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record['id'] === 'string' &&
    typeof record['name'] === 'string' &&
    typeof record['document'] === 'object' &&
    record['document'] !== null &&
    validateDocument(record['document']).success
  );
}

/**
 * Adaptador local de plantillas de usuario basado en `localStorage`.
 * Si el almacenamiento no está disponible, mantiene las plantillas en memoria.
 */
export function createLocalTemplateAdapter(
  storageKey = 'ccb-user-templates-v1',
): TemplateAdapter {
  let memory: TemplateDefinition[] = [];
  const read = (): TemplateDefinition[] => {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const raw = window.localStorage.getItem(storageKey);
        if (raw) {
          const parsed: unknown = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            memory = parsed.filter(isTemplate);
            return memory;
          }
        }
      }
    } catch {
      // almacenamiento no disponible: usar memoria
    }
    return memory;
  };
  const write = (items: TemplateDefinition[]): void => {
    memory = items;
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(storageKey, JSON.stringify(items));
      }
    } catch {
      // se queda en memoria
    }
  };
  return {
    list: () => read(),
    save(template) {
      const items = read();
      const index = items.findIndex((item) => item.id === template.id);
      if (index === -1) items.push(template);
      else items[index] = template;
      write(items);
    },
    remove(id) {
      write(read().filter((item) => item.id !== id));
    },
  };
}
