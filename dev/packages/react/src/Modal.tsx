import { useEffect } from 'react';
import type { ReactNode } from 'react';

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
  closeLabel = 'Cerrar',
}: ModalProps) {
  useEffect(() => {
    const handler = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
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
        className={dialogClassName}
        role="dialog"
        aria-modal="true"
        aria-label={ariaLabel ?? title}
      >
        <div className="ccb-panel-head">
          <h3 className="ccb-panel-title">{title}</h3>
          <button
            type="button"
            className="ccb-panel-close"
            aria-label={closeLabel}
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
