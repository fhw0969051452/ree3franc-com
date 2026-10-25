import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "btn-interactive inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full border text-sm font-medium ring-offset-background transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "border-white/80 bg-white/85 text-slate-900 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_10px_22px_rgba(15,23,42,0.12)] hover:bg-white hover:border-white hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_14px_28px_rgba(15,23,42,0.16)]",
        destructive: "border-red-200 bg-red-50 text-red-700 hover:bg-red-100",
        outline: "border-white/75 bg-white/20 text-slate-900 shadow-[inset_0_1px_0_rgba(255,255,255,0.7)] hover:bg-white/30 hover:border-white/90",
        secondary: "border-white/75 bg-slate-900/5 text-slate-900 shadow-[inset_0_1px_0_rgba(255,255,255,0.7)] hover:bg-slate-900/10",
        ghost: "border-transparent bg-transparent text-slate-900 hover:bg-white/10 hover:border-white/50",
        link: "border-transparent bg-transparent text-slate-900 underline-offset-4 hover:underline",
        neon: "border-white/80 bg-white/85 text-slate-900 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_10px_22px_rgba(15,23,42,0.12)] hover:bg-white hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_14px_28px_rgba(15,23,42,0.16)]",
        glass: "border-white/70 bg-white/15 text-slate-900 backdrop-blur-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.7),0_12px_24px_rgba(15,23,42,0.12)] hover:bg-white/25 hover:border-white/90",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-9 rounded-full px-3",
        lg: "h-12 rounded-full px-8 text-base",
        xl: "h-14 rounded-full px-10 text-lg",
        icon: "h-10 w-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    const usePearlDefault = variant === undefined || variant === "default" || variant === "secondary" || variant === "neon";
    return (
      <Comp
        className={cn(
          usePearlDefault && "site-rgb-control",
          buttonVariants({ variant, size, className })
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
