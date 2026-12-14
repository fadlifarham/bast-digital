export function Badge({ children, variant = "default", className = "" }: { children: React.ReactNode; variant?: "default" | "outline" | "secondary" | "destructive" | "teal" | "muted"; className?: string }) {
  const styles: Record<string, string> = {
    default: "bg-slate-900 text-white",
    teal: "bg-teal-600 text-white shadow-sm shadow-teal-600/20",
    outline: "border border-slate-200 bg-white text-slate-700",
    secondary: "bg-slate-100 text-slate-700",
    muted: "bg-slate-100 text-slate-600 border border-slate-200",
    destructive: "bg-red-50 text-red-700 border border-red-200",
  };
  return <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold tracking-wide ${styles[variant]} ${className}`}>{children}</span>;
}
