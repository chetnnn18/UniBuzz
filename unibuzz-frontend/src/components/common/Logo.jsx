import { Send } from "lucide-react";

export default function Logo({ size = "text-2xl", className = "" }) {
  return (
    <div className={`inline-flex items-center gap-1.5 ${className}`}>
      <span className={`font-extrabold ${size} tracking-tight text-ink-0`}>
        Uni<span className="text-brand-500">Buzz</span>
      </span>
      <Send size={18} className="text-brand-500 -rotate-12 mb-2" strokeWidth={2.4} fill="currentColor" fillOpacity={0.15} />
    </div>
  );
}
