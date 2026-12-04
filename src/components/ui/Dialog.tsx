import * as D from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import type { ReactNode } from 'react';
import './overlay.css';

/** Centered modal dialog (confirmation, conflicts). */
export function Modal({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  width = 560,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  title: string;
  description?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  width?: number;
}) {
  return (
    <D.Root open={open} onOpenChange={onOpenChange}>
      <D.Portal>
        <D.Overlay className="scrim" />
        <D.Content className="modal" style={{ maxWidth: width }}>
          <header className="modal__head">
            <D.Title className="modal__title t-display">{title}</D.Title>
            <D.Close className="icon-close" aria-label="Close">
              <X size={18} aria-hidden="true" />
            </D.Close>
          </header>
          {description ? <D.Description className="modal__desc">{description}</D.Description> : <D.Description className="sr-only">{title}</D.Description>}
          {children && <div className="modal__body">{children}</div>}
          {footer && <footer className="modal__foot">{footer}</footer>}
        </D.Content>
      </D.Portal>
    </D.Root>
  );
}

/** Right-hand sheet for record detail and editing. Becomes a bottom sheet on small screens. */
export function Sheet({
  open,
  onOpenChange,
  title,
  kicker,
  children,
  footer,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  title: string;
  kicker?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <D.Root open={open} onOpenChange={onOpenChange}>
      <D.Portal>
        <D.Overlay className="scrim" />
        <D.Content className="sheet" aria-describedby={undefined}>
          <header className="sheet__head">
            <div>
              {kicker && <div className="t-kicker">{kicker}</div>}
              <D.Title className="sheet__title t-display">{title}</D.Title>
            </div>
            <D.Close className="icon-close" aria-label="Close panel">
              <X size={18} aria-hidden="true" />
            </D.Close>
          </header>
          <div className="sheet__body">{children}</div>
          {footer && <footer className="sheet__foot">{footer}</footer>}
        </D.Content>
      </D.Portal>
    </D.Root>
  );
}
