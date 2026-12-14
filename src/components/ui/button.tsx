import * as React from "react";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "default" | "outline" | "ghost" | "destructive" | "teal";
  size?: "sm" | "default" | "lg" | "icon";
}

export function Button({ className = "", variant = "default", size = "default", ...props }: ButtonProps) {
  const base = "inline-flex items-center justify-center rounded-full text-sm font-medium transition-all focus-visible:outline-none disabled:opacity-50 disabled:pointer-events-none active:scale-[0.98]";
  const variants: Record<string, string> = {
    default: "bg-slate-900 text-white hover:bg-slate-800 shadow-sm",
    teal: "bg-teal-600 text-white hover:bg-teal-700 shadow-md shadow-teal-600/20",
    outline: "border border-slate-200 bg-white hover:bg-slate-50 text-slate-700",
    ghost: "hover:bg-slate-100 text-slate-600",
    destructive: "bg-red-600 text-white hover:bg-red-700 shadow-sm",
  };
  const sizes: Record<string, string> = {
    sm: "h-8 px-3.5 text-xs",
    default: "h-9 px-4",
    lg: "h-11 px-6",
    icon: "h-9 w-9 p-0",
  };
  return <button className={`${base} ${variants[variant]} ${sizes[size]} ${className}`} {...props} />;
}
