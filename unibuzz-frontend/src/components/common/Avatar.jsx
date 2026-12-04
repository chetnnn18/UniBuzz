import { useState } from "react";
import { UserRound } from "lucide-react";

export default function Avatar({ src, alt = "", size = 40, online, className = "" }) {
  const [failedSrc, setFailedSrc] = useState(null);
  const imageSrc = typeof src === "string" && src.trim() && failedSrc !== src ? src : null;

  return (
    <div className={`relative shrink-0 ${className}`} style={{ width: size, height: size }}>
      {imageSrc ? (
        <img
          src={imageSrc}
          alt={alt}
          width={size}
          height={size}
          className="w-full h-full rounded-full object-cover border border-line-700"
          loading="lazy"
          onError={() => setFailedSrc(imageSrc)}
        />
      ) : (
        <span
          aria-hidden="true"
          className="w-full h-full rounded-full border border-line-700 bg-card-800 text-muted-400 grid place-items-center"
        >
          <UserRound size={size * 0.48} strokeWidth={1.7} />
        </span>
      )}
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
