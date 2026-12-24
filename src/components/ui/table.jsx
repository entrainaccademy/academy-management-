import * as React from "react";
import { cn } from "@/lib/utils";

function Table({ className, containerClassName, showScrollbar = false, ...props }) {
  return <div data-slot="table-container" className={cn("relative min-h-0 w-full flex-1 overflow-auto", !showScrollbar && "no-scrollbar", containerClassName)}><table data-slot="table" className={cn("w-full caption-bottom text-sm", className)} {...props} /></div>;
}
function TableHeader({ className, ...props }) { return <thead data-slot="table-header" className={cn("bg-stone-100 [&_tr]:border-b", className)} {...props} />; }
function TableBody({ className, ...props }) { return <tbody data-slot="table-body" className={cn("[&_tr:last-child]:border-0", className)} {...props} />; }
function TableRow({ className, ...props }) { return <tr data-slot="table-row" className={cn("border-b border-stone-100 transition-colors hover:bg-stone-50/70", className)} {...props} />; }
function TableHead({ className, ...props }) { return <th data-slot="table-head" className={cn("sticky top-0 z-10 h-12 whitespace-nowrap border-b border-stone-200 bg-stone-100 px-4 text-left align-middle text-[13px] font-bold text-stone-900", className)} {...props} />; }
function TableCell({ className, ...props }) { return <td data-slot="table-cell" className={cn("px-4 py-3.5 align-middle", className)} {...props} />; }
function TableCaption({ className, ...props }) { return <caption data-slot="table-caption" className={cn("mt-4 text-sm text-stone-500", className)} {...props} />; }

export { Table, TableHeader, TableBody, TableRow, TableHead, TableCell, TableCaption };
