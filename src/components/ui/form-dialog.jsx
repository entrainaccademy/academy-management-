"use client";

import { Button } from "@/components/ui/button";
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

/**
 * Standard "Add / Edit" popup: title, a two-column body for fields, Cancel + Save footer.
 * Pass `formKey` to reset uncontrolled inputs when the record being edited changes.
 */
export function FormDialog({ open, onOpenChange, title, description, onSubmit, busy, submitLabel = "Save", busyLabel = "Saving…", formKey, size = "max-w-2xl", bodyClassName, children }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={size}>
        <DialogHeader><DialogTitle>{title}</DialogTitle>{description && <DialogDescription>{description}</DialogDescription>}</DialogHeader>
        <form key={formKey} onSubmit={onSubmit} className="flex min-h-0 flex-1 flex-col">
          <DialogBody className={cn("grid gap-x-4 gap-y-5 sm:grid-cols-2", bodyClassName)}>{children}</DialogBody>
          <DialogFooter>
            <Button type="button" variant="outline" className="h-11 px-5" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={busy} className="h-11 px-6">{busy ? busyLabel : submitLabel}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
