import * as Dialog from "@radix-ui/react-dialog";
import type { ComponentProps } from "react";
import { cx } from "./utils";

export const Sheet = Dialog.Root;
export const SheetTrigger = Dialog.Trigger;
export const SheetClose = Dialog.Close;
export const SheetTitle = Dialog.Title;

// Radix Dialog provides focus management and dismissal for mobile navigation.
export function SheetContent({
  className,
  children,
  ...props
}: ComponentProps<typeof Dialog.Content>) {
  return (
    <Dialog.Portal>
      <Dialog.Overlay className="brio-dialog-overlay fixed inset-0 z-40 bg-brio-ink/40 backdrop-blur-[2px]" />
      <Dialog.Content
        className={cx(
          "brio-sheet-content fixed inset-y-0 left-0 z-50 flex w-64 max-w-[calc(100%-2rem)] flex-col border-r border-brio-subtle bg-brio-surface shadow-brio-dialog outline-none",
          className,
        )}
        {...props}
      >
        {children}
      </Dialog.Content>
    </Dialog.Portal>
  );
}
