import { Slot } from "@radix-ui/react-slot";
import { cva } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva("inline-flex items-center justify-center rounded-lg px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50", { variants: { variant: { default: "bg-primary text-white hover:bg-primary-hover focus-visible:outline-primary", outline: "border border-stone-300 bg-white text-stone-900 hover:bg-stone-50" } }, defaultVariants: { variant: "default" } });
export function Button({ asChild = false, className, variant, ...props }) {
  const Component = asChild ? Slot : "button";
  return <Component className={cn(buttonVariants({ variant }), className)} {...props} />;
}
