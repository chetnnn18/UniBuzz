import { MapPin } from "lucide-react";
import Button from "../common/Button";

export default function ProductCard({ product, isMine = false, onView, onContact }) {
  return (
    <div className="bg-card-900 border border-line-800 rounded-xl overflow-hidden hover:border-line-700 transition-colors flex flex-col">
      <div className="aspect-[4/3] overflow-hidden bg-card-800">
        <img src={product.image || "/images/lpu-campus.jpg"} alt={product.title} className="w-full h-full object-cover" loading="lazy" onError={(event) => { event.currentTarget.src = "/images/lpu-campus.jpg"; }} />
      </div>
      <div className="p-3.5 flex flex-col flex-1">
        <h3 className="font-semibold text-sm text-ink-0 leading-snug">{product.title}</h3>
        <p className="text-brand-400 font-bold text-base mb-1.5">{new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(product.price)}</p>
        <div className="flex items-center gap-1 text-xs text-muted-400 mb-1"><MapPin size={12} />{product.campus}</div>
        <div className="flex items-center gap-2 text-xs text-muted-400 mb-3"><span>Sold by {product.seller?.name || "Student"}</span><span>·</span><span>{product.condition}</span></div>
        <div className="flex items-center gap-2 mt-auto">
          <Button size="sm" variant="secondary" full onClick={() => onView(product)}>View</Button>
          {!isMine && (
            <Button size="sm" full onClick={() => onContact(product)} disabled={!product.seller?._id}>Contact</Button>
          )}
        </div>
      </div>
    </div>
  );
}
