import * as DialogPrimitive from '@radix-ui/react-dialog';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils.ts';

export const Sheet = DialogPrimitive.Root;
export const SheetClose = DialogPrimitive.Close;
export const SheetTitle = DialogPrimitive.Title;
export const SheetDescription = DialogPrimitive.Description;

type SheetContentProps = ComponentProps<typeof DialogPrimitive.Content>;

export function SheetContent({ className, children, ...props }: SheetContentProps) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay
        className={cn(
          'fixed inset-0 z-50 bg-[#17211D]/45 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0 data-[state=open]:duration-300 data-[state=closed]:duration-200 motion-reduce:animate-none',
        )}
      />
      <DialogPrimitive.Content
        className={cn(
          'group pointer-events-none fixed inset-0 z-50 outline-none data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0 data-[state=open]:duration-300 data-[state=closed]:duration-200 motion-reduce:animate-none',
          className,
        )}
        style={{ pointerEvents: 'none' }}
        {...props}
      >
        {children}
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}

type SheetPanelProps = ComponentProps<'div'>;

export function SheetPanel({ className, ...props }: SheetPanelProps) {
  return (
    <div
      className={cn(
        'pointer-events-auto fixed inset-y-0 right-0 z-50 flex h-full w-full flex-col overflow-hidden border-l border-[#DDE3DD] bg-[#F7F8F5] shadow-2xl outline-none group-data-[state=open]:animate-in group-data-[state=closed]:animate-out group-data-[state=open]:slide-in-from-right group-data-[state=closed]:slide-out-to-right group-data-[state=open]:duration-300 group-data-[state=closed]:duration-200 motion-reduce:animate-none',
        className,
      )}
      {...props}
    />
  );
}
