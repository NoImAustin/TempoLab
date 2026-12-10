"use client";

import * as React from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;
export const DialogClose = DialogPrimitive.Close;

export function DialogContent({
  children,
  className,
  title,
  description,
  showClose = true,
}: {
  children: React.ReactNode;
  className?: string;
  title: string;
  description?: string;
  showClose?: boolean;
}) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/70 backdrop-blur-[2px] data-[state=closed]:animate-[fade-in_0.15s_ease_reverse] data-[state=open]:animate-fade-in" />
      <DialogPrimitive.Content
        className={cn(
          "fixed left-1/2 top-[46%] z-50 w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 rounded-xl border border-line bg-surface p-1 shadow-soft outline-none data-[state=open]:animate-fade-up",
          className,
        )}
      >
        <div className="max-h-[82vh] overflow-y-auto rounded-[10px] p-5">
          <div className="mb-4 pr-8">
            <DialogPrimitive.Title className="text-[17px] font-semibold tracking-tight text-cream">
              {title}
            </DialogPrimitive.Title>
            {description && (
              <DialogPrimitive.Description className="mt-1 text-[13px] leading-relaxed text-muted">
                {description}
              </DialogPrimitive.Description>
            )}
          </div>
          {children}
        </div>
        {showClose && (
          <DialogPrimitive.Close
            type="button"
            className="absolute right-4 top-4 rounded-md p-1.5 text-muted transition hover:bg-white/5 hover:text-cream focus:outline-none focus:ring-2 focus:ring-gold/40"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </DialogPrimitive.Close>
        )}
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}
