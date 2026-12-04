const variants = {
  primary:
    "bg-brand-500 hover:bg-brand-600 text-white shadow-[0_8px_20px_-8px_rgba(255,122,0,0.6)]",
  secondary:
    "bg-card-800 hover:bg-card-750 text-ink-0 border border-line-700",
  ghost: "bg-transparent hover:bg-card-800 text-muted-300",
  outline:
    "bg-transparent border border-brand-500/50 text-brand-400 hover:bg-brand-500/10",
  danger: "bg-red-500/10 text-red-400 hover:bg-red-500/20 border border-red-500/30",
};

const sizes = {
  sm: "px-3 py-1.5 text-sm",
  md: "px-4 py-2.5 text-sm",
  lg: "px-6 py-3 text-base",
};

export default function Button({
  children,
  variant = "primary",
  size = "md",
  icon: Icon,
  iconPosition = "left",
  className = "",
  full = false,
  ...props
}) {
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition-all duration-200 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed ${variants[variant]} ${sizes[size]} ${full ? "w-full" : ""} ${className}`}
      {...props}
    >
      {Icon && iconPosition === "left" && <Icon size={16} strokeWidth={2.2} />}
      {children}
      {Icon && iconPosition === "right" && <Icon size={16} strokeWidth={2.2} />}
    </button>
  );
}
