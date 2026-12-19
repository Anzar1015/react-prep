import { X } from 'lucide-react';
import { useEffect, useRef, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { IconButton } from './IconButton';

interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  /** A centred modal, or a panel that slides from the left edge. */
  variant?: 'modal' | 'drawer';
  className?: string;
}

/**
 * Built on the native <dialog>, which traps focus, closes on Escape and
 * returns focus to the opener.
 */
export function Dialog({
  open,
  onClose,
  title,
  children,
  variant = 'modal',
  className,
}: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    // Clicks on the backdrop land on the dialog itself; keyboard users close it with Escape.
    // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions
    <dialog
      ref={ref}
      aria-label={title}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className={cn(
        'border border-line bg-surface p-0 text-ink backdrop:bg-black/50 backdrop:backdrop-blur-[2px]',
        variant === 'modal'
          ? 'm-auto w-[min(100%-2rem,48rem)] rounded-xl'
          : 'my-0 mr-auto ml-0 h-dvh max-h-dvh w-[min(100%-3rem,20rem)] border-y-0 border-l-0',
        className,
      )}
    >
      {open && (
        <div className="flex max-h-[inherit] flex-col">
          <div className="flex items-center justify-between gap-4 border-b border-line py-2 pr-2 pl-5">
            <h2 className="text-lg">{title}</h2>
            <IconButton label="Close" onClick={onClose}>
              <X className="size-5" aria-hidden />
            </IconButton>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
        </div>
      )}
    </dialog>
  );
}
