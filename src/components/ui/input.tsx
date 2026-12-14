import * as React from "react";
export function Input({ className = "", ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input className={`flex h-9 w-full rounded-full border border-slate-200 bg-white px-4 text-sm ring-offset-white placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600/20 focus-visible:border-teal-600 transition-colors ${className}`} {...props} />;
}
export function Label({ className = "", ...props }: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return <label className={`text-[11px] font-semibold tracking-widest uppercase text-slate-500 ${className}`} {...props} />;
}
export function Textarea({ className = "", ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={`flex min-h-[70px] w-full rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm ${className}`} {...props} />;
}
