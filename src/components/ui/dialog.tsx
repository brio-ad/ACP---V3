import * as Dialog from "@radix-ui/react-dialog";
import { useId, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { IconButton } from "./button";
import { cx } from "./utils";

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  width = "max-w-lg",
  bodyScroll = true,
  fillHeight = false,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  width?: string;
  bodyScroll?: boolean;
  fillHeight?: boolean;
}) {
  const returnFocus = useRef<HTMLElement | null>(null);
  const content = useRef<HTMLDivElement>(null);
  const descriptionId = useId();
  return (
    <Dialog.Root
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="brio-dialog-overlay fixed inset-0 z-50 bg-brio-ink/40 backdrop-blur-[2px]" />
        <Dialog.Content
          ref={content}
          aria-describedby={description ? descriptionId : undefined}
          onOpenAutoFocus={(event) => {
            const active = document.activeElement;
            returnFocus.current = active instanceof HTMLElement ? active : null;
            const initialField =
              content.current?.querySelector<HTMLElement>("[data-dialog-autofocus]");
            if (initialField) {
              event.preventDefault();
              initialField.focus();
            }
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            if (returnFocus.current?.isConnected) returnFocus.current.focus();
          }}
          className={cx(
            "brio-dialog-content fixed top-1/2 left-1/2 z-50 flex max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] flex-col overflow-hidden rounded-brio-dialog border border-brio-border/70 bg-brio-surface shadow-brio-dialog outline-none",
            width,
            fillHeight &&
              "h-[calc(100dvh-2rem)] [&_.brio-dialog-body]:flex [&_.brio-dialog-body]:flex-1 [&_.brio-dialog-body]:flex-col",
          )}
        >
          <div className="relative shrink-0 px-5 pt-5 pr-14 sm:px-6 sm:pt-6 sm:pr-16">
            <Dialog.Title className="min-w-0 text-lg leading-7 font-semibold tracking-tight text-brio-ink [overflow-wrap:anywhere]">
              {title}
            </Dialog.Title>
            {description && (
              <Dialog.Description
                id={descriptionId}
                className="mt-1 text-sm leading-5 text-brio-muted"
              >
                {description}
              </Dialog.Description>
            )}
            <Dialog.Close asChild>
              <IconButton
                label="Close"
                className="absolute top-4 right-4 size-8 sm:top-5 sm:right-5"
              >
                <X className="size-4" />
              </IconButton>
            </Dialog.Close>
          </div>
          <div
            data-compact={!bodyScroll || undefined}
            className="brio-dialog-body min-h-0 overscroll-contain px-5 pt-4 pb-5 text-sm leading-6 sm:px-6 sm:pt-5 sm:pb-6"
          >
            {children}
          </div>
          {footer && (
            <div className="flex shrink-0 flex-wrap justify-end gap-2 border-t border-brio-subtle/70 bg-brio-surface px-5 py-4 sm:px-6 sm:py-5">
              {footer}
            </div>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
