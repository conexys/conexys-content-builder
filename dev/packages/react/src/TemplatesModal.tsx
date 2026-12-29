import { useMemo, useState } from 'react';
import type { Block, BlockRegistry } from '@conexys/content-builder-schema';
import { renderDocumentToHtml } from '@conexys/content-builder-core';
import { Modal } from './Modal';
import { BUILTIN_TEMPLATES } from './templates';
import type { TemplateDefinition } from './templates';
import type { SnippetDefinition } from './snippets';
import { useT } from './i18n';

export interface TemplatesModalProps {
  templates: readonly TemplateDefinition[];
  snippets: readonly SnippetDefinition[];
  loading: boolean;
  error: string | null;
  selectedBlock?: Block;
  registry: BlockRegistry;
  sanitizeHtml: (html: string) => string;
  canSaveTemplate: boolean;
  canSaveSnippet: boolean;
  onClose: () => void;
  onApplyTemplate: (template: TemplateDefinition) => void;
  onDeleteTemplate: (template: TemplateDefinition) => void;
  onSaveTemplate: (name: string) => void;
  onInsertSnippet: (snippet: SnippetDefinition) => void;
  onDeleteSnippet: (snippet: SnippetDefinition) => void;
  onSaveSnippet: (name: string) => void;
}

type OrganizerTab = 'templates' | 'snippets';

/** Modal de plantillas de página y snippets reutilizables (F7-B). */
export function TemplatesModal({
  templates,
  snippets,
  loading,
  error,
  selectedBlock,
  registry,
  sanitizeHtml,
  canSaveTemplate,
  canSaveSnippet,
  onClose,
  onApplyTemplate,
  onDeleteTemplate,
  onSaveTemplate,
  onInsertSnippet,
  onDeleteSnippet,
  onSaveSnippet,
}: TemplatesModalProps) {
  const t = useT();
  const [tab, setTab] = useState<OrganizerTab>('templates');
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(null);
  const [templateName, setTemplateName] = useState('');
  const [snippetName, setSnippetName] = useState('');

  const selectedTemplate =
    templates.find((template) => template.id === selectedTemplateId) ?? templates[0];
  const previewHtml = useMemo(() => {
    if (!selectedTemplate) return '';
    try {
      return renderDocumentToHtml(selectedTemplate.document, { registry, sanitizeHtml });
    } catch {
      return '';
    }
  }, [registry, sanitizeHtml, selectedTemplate]);

  return (
    <Modal
      title={t('organizer.title')}
      onClose={onClose}
      variant="dialog"
      className="ccb-templates-modal"
      closeLabel={t('organizer.close')}
    >
      <div className="ccb-organizer-tabs" role="tablist" aria-label={t('organizer.title')}>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'templates'}
          className={tab === 'templates' ? 'ccb-organizer-tab ccb-organizer-tab--active' : 'ccb-organizer-tab'}
          onClick={() => setTab('templates')}
        >
          {t('organizer.tabTemplates')}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'snippets'}
          className={tab === 'snippets' ? 'ccb-organizer-tab ccb-organizer-tab--active' : 'ccb-organizer-tab'}
          onClick={() => setTab('snippets')}
        >
          {t('organizer.tabSnippets')}
        </button>
      </div>

      {loading ? <p className="ccb-settings-note">{t('organizer.loading')}</p> : null}
      {error ? (
        <p className="ccb-settings-warning" role="alert">
          {error}
        </p>
      ) : null}

      {tab === 'templates' ? (
        <div className="ccb-organizer-panel" role="tabpanel">
          {templates.length === 0 && !loading ? (
            <p className="ccb-settings-note">{t('organizer.templatesEmpty')}</p>
          ) : (
            <div className="ccb-organizer-columns">
              <ul className="ccb-template-list">
                {templates.map((template) => {
                  const builtin = BUILTIN_TEMPLATES.some((item) => item.id === template.id);
                  return (
                    <li key={template.id}>
                      <button
                        type="button"
                        className={
                          selectedTemplate?.id === template.id
                            ? 'ccb-template-item ccb-template-item--active'
                            : 'ccb-template-item'
                        }
                        aria-pressed={selectedTemplate?.id === template.id}
                        onClick={() => setSelectedTemplateId(template.id)}
                      >
                        <strong>{template.name}</strong>
                        <small>
                          {builtin ? t('organizer.builtin') : t('organizer.user')}
                          {template.description ? ` · ${template.description}` : ''}
                        </small>
                      </button>
                    </li>
                  );
                })}
              </ul>
              <div className="ccb-template-detail">
                {selectedTemplate ? (
                  <>
                    <div className="ccb-template-detail-head">
                      <strong>{t('organizer.preview')}</strong>
                      <span>{selectedTemplate.name}</span>
                    </div>
                    <div
                      className="ccb-template-preview"
                      // El HTML viene de renderDocumentToHtml con el saneador configurado.
                      dangerouslySetInnerHTML={{ __html: previewHtml }}
                    />
                    <p className="ccb-settings-note">{t('organizer.applyHint')}</p>
                    <div className="ccb-template-actions">
                      <button
                        type="button"
                        className="ccb-settings-apply ccb-settings-apply--primary"
                        onClick={() => onApplyTemplate(selectedTemplate)}
                      >
                        {t('organizer.applyTemplate')}
                      </button>
                      {!BUILTIN_TEMPLATES.some((item) => item.id === selectedTemplate.id) ? (
                        <button
                          type="button"
                          className="ccb-settings-apply ccb-settings-remove"
                          onClick={() => onDeleteTemplate(selectedTemplate)}
                        >
                          {t('organizer.deleteTemplate')}
                        </button>
                      ) : null}
                    </div>
                  </>
                ) : (
                  <p className="ccb-settings-note">{t('organizer.noPreview')}</p>
                )}
              </div>
            </div>
          )}
          {canSaveTemplate ? (
            <div className="ccb-organizer-save">
              <label>
                {t('organizer.templateName')}
                <input
                  type="text"
                  aria-label={t('organizer.templateName')}
                  placeholder={t('organizer.templateNamePlaceholder')}
                  value={templateName}
                  onChange={(event) => setTemplateName(event.target.value)}
                />
              </label>
              <button
                type="button"
                className="ccb-settings-apply"
                disabled={templateName.trim().length === 0}
                onClick={() => {
                  if (templateName.trim().length === 0) return;
                  onSaveTemplate(templateName.trim());
                  setTemplateName('');
                }}
              >
                {t('organizer.saveTemplate')}
              </button>
            </div>
          ) : null}
        </div>
      ) : (
        <div className="ccb-organizer-panel" role="tabpanel">
          {snippets.length === 0 && !loading ? (
            <p className="ccb-settings-note">{t('organizer.snippetsEmpty')}</p>
          ) : (
            <ul className="ccb-snippet-list">
              {snippets.map((snippet) => (
                <li key={snippet.id} className="ccb-snippet-item">
                  <span className="ccb-snippet-name">
                    <strong>{snippet.name}</strong>
                    <small>{snippet.block.type}</small>
                  </span>
                  <button
                    type="button"
                    className="ccb-settings-apply ccb-settings-apply--primary"
                    aria-label={t('organizer.insertSnippetNamed', { name: snippet.name })}
                    onClick={() => onInsertSnippet(snippet)}
                  >
                    {t('organizer.insertSnippetNamed', { name: snippet.name })}
                  </button>
                  <button
                    type="button"
                    className="ccb-settings-apply ccb-settings-remove"
                    aria-label={t('organizer.deleteSnippetNamed', { name: snippet.name })}
                    onClick={() => onDeleteSnippet(snippet)}
                  >
                    {t('organizer.deleteSnippetNamed', { name: snippet.name })}
                  </button>
                </li>
              ))}
            </ul>
          )}
          {!selectedBlock ? (
            <p className="ccb-settings-note">{t('organizer.selectBlockFirst')}</p>
          ) : null}
          {canSaveSnippet ? (
            <div className="ccb-organizer-save">
              <label>
                {t('organizer.snippetName')}
                <input
                  type="text"
                  aria-label={t('organizer.snippetName')}
                  placeholder={t('organizer.snippetNamePlaceholder')}
                  value={snippetName}
                  onChange={(event) => setSnippetName(event.target.value)}
                />
              </label>
              <button
                type="button"
                className="ccb-settings-apply"
                disabled={!selectedBlock || snippetName.trim().length === 0}
                onClick={() => {
                  if (!selectedBlock || snippetName.trim().length === 0) return;
                  onSaveSnippet(snippetName.trim());
                  setSnippetName('');
                }}
              >
                {t('organizer.saveSnippet')}
              </button>
            </div>
          ) : null}
        </div>
      )}
    </Modal>
  );
}
