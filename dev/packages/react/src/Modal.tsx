import { useEffect, useRef } from 'react';
import type { KeyboardEvent as ReactKeyboardEvent, ReactNode } from 'react';
import { useT } from './i18n';

const modalStack: symbol[] = [];

/** Indica si hay algún modal abierto (útil para coordinar Escape global). */
export function hasOpenModal(): boolean {
  return modalStack.length > 0;
}

export interface ModalProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
  /** `panel` = panel lateral; `dialog` = ventana centrada. */
  variant?: 'panel' | 'dialog';
  className?: string;
  ariaLabel?: string;
  closeLabel?: string;
}

/**
 * Diálogo reutilizable del editor. Gestiona `Escape`, clic en el fondo y el
 * atributo `role="dialog"`; el contenido y los estilos los decide quien lo usa.
 */
export function Modal({
  title,
  onClose,
  children,
  variant = 'dialog',
  className,
  ariaLabel,
  closeLabel,
}: ModalProps) {
  const t = useT();
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const modalIdRef = useRef<symbol>(Symbol('ccb-modal'));

  useEffect(() => {
    const previous = document.activeElement;
    previousFocusRef.current = previous instanceof HTMLElement ? previous : null;
    const dialog = dialogRef.current;
    const first =
      dialog?.querySelector<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      ) ?? dialog;
    first?.focus();
    return () => {
      const previousElement = previousFocusRef.current;
      if (previousElement?.isConnected) previousElement.focus();
    };
  }, []);

  function handleDialogKeyDown(event: ReactKeyboardEvent<HTMLDivElement>): void {
    if (event.key !== 'Tab') return;
    const dialog = dialogRef.current;
    if (!dialog) return;
    const items = Array.from(
      dialog.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      ),
    );
    if (items.length === 0) {
      event.preventDefault();
      dialog.focus();
      return;
    }
    const first = items[0];
    const last = items[items.length - 1];
    if (!first || !last) return;
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  useEffect(() => {
    const id = modalIdRef.current;
    modalStack.push(id);
    const handler = (event: KeyboardEvent): void => {
      if (event.key !== 'Escape') return;
      if (modalStack[modalStack.length - 1] !== id) return;
      event.preventDefault();
      onClose();
    };
    window.addEventListener('keydown', handler);
    return () => {
      window.removeEventListener('keydown', handler);
      const index = modalStack.indexOf(id);
      if (index !== -1) modalStack.splice(index, 1);
    };
  }, [onClose]);

  const dialogClassName = className ? `ccb-modal ${className}` : 'ccb-modal';
  return (
    <div
      className={`ccb-modal-backdrop ccb-modal-backdrop--${variant}`}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        className={dialogClassName}
        role="dialog"
        aria-modal="true"
        aria-label={ariaLabel ?? title}
        tabIndex={-1}
        onKeyDown={handleDialogKeyDown}
      >
        <div className="ccb-panel-head">
          <h3 className="ccb-panel-title">{title}</h3>
          <button
            type="button"
            className="ccb-panel-close"
            aria-label={closeLabel ?? t('common.close')}
            onClick={onClose}
          >
            ×
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
