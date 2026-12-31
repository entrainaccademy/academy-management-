"use client";

import * as React from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

const Dialog = DialogPrimitive.Root;
const DialogTrigger = DialogPrimitive.Trigger;
const DialogClose = DialogPrimitive.Close;

function DialogOverlay({ className, ...props }) {
  return <DialogPrimitive.Overlay data-slot="dialog-overlay" className={cn("fixed inset-0 z-50 bg-stone-900/50 backdrop-blur-[1px]", className)} {...props} />;
}

function DialogContent({ className, children, showClose = true, ...props }) {
  return (
    <DialogPrimitive.Portal>
      <DialogOverlay />
      <DialogPrimitive.Content data-slot="dialog-content" className={cn("fixed left-1/2 top-1/2 z-50 flex max-h-[92vh] w-[calc(100%-2rem)] max-w-2xl -translate-x-1/2 -translate-y-1/2 flex-col rounded-2xl bg-white shadow-xl outline-none", className)} {...props}>
        {children}
        {showClose && <DialogPrimitive.Close aria-label="Close" className="absolute right-5 top-5 rounded-md p-1 text-stone-500 hover:bg-stone-100 hover:text-stone-900 focus-visible:outline-2 focus-visible:outline-primary"><X size={20} /></DialogPrimitive.Close>}
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}

function DialogHeader({ className, ...props }) { return <div data-slot="dialog-header" className={cn("border-b border-stone-200 px-6 py-5 pr-14", className)} {...props} />; }
function DialogBody({ className, ...props }) { return <div data-slot="dialog-body" className={cn("min-w-0 overflow-y-auto overflow-x-hidden px-6 py-6", className)} {...props} />; }
function DialogFooter({ className, ...props }) { return <div data-slot="dialog-footer" className={cn("flex items-center justify-end gap-3 border-t border-stone-200 px-6 py-4", className)} {...props} />; }
function DialogTitle({ className, ...props }) { return <DialogPrimitive.Title data-slot="dialog-title" className={cn("text-lg font-semibold text-stone-900", className)} {...props} />; }
function DialogDescription({ className, ...props }) { return <DialogPrimitive.Description data-slot="dialog-description" className={cn("mt-1 text-sm text-stone-500", className)} {...props} />; }

export { Dialog, DialogTrigger, DialogClose, DialogContent, DialogHeader, DialogBody, DialogFooter, DialogTitle, DialogDescription };
