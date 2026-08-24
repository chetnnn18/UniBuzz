export default function Avatar({ src, alt = "", size = 40, online, className = "" }) {
  return (
    <div className={`relative shrink-0 ${className}`} style={{ width: size, height: size }}>
      <img
        src={src}
        alt={alt}
        width={size}
        height={size}
        className="w-full h-full rounded-full object-cover border border-line-700"
        loading="lazy"
      />
      {online !== undefined && (
        <span
          className={`absolute bottom-0 right-0 rounded-full border-2 border-card-900 ${
            online ? "bg-emerald-500" : "bg-muted-400"
          }`}
          style={{ width: size * 0.28, height: size * 0.28 }}
        />
      )}
    </div>
  );
}
