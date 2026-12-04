import { motion } from "framer-motion";
import { PenSquare } from "lucide-react";
import { useNavigate } from "react-router-dom";
import Button from "../common/Button";

const CAMPUS_IMAGE = "/images/lpu-campus.jpg";

export default function HomeHero() {
  const navigate = useNavigate();

  return (
    <section className="relative overflow-hidden rounded-xl border border-line-800 mb-5 min-h-[260px] sm:min-h-[280px] flex items-center">
      {/* Photographic base — same campus shot + gradient language as the Login page,
          so Home reads as the same product, not a different re-skin. */}
      <motion.div
        initial={{ scale: 1.08, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
        className="absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: `url('${CAMPUS_IMAGE}')` }}
        aria-hidden="true"
      />
      <div
        className="absolute inset-0 bg-gradient-to-r from-bg-950 via-bg-950/90 to-bg-950/85 sm:to-bg-950/30"
        aria-hidden="true"
      />
      <div
        className="absolute inset-0 bg-gradient-to-t from-bg-950 via-transparent to-transparent"
        aria-hidden="true"
      />
      {/* Thin orange edge — the same accent language as the Login split, scaled down */}
      <div
        className="absolute top-0 right-0 h-full w-1.5 bg-gradient-to-b from-brand-400 via-brand-500 to-brand-600 hidden sm:block"
        aria-hidden="true"
      />

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, delay: 0.15, ease: "easeOut" }}
        className="relative px-5 py-7 sm:px-8 sm:py-10 flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6"
      >
        <div className="max-w-xl">
          <p className="text-brand-400 text-xs font-bold uppercase tracking-wider mb-2.5">
            Your Campus. Your Connection.
          </p>
          <h1 className="text-2xl sm:text-3xl lg:text-[2.15rem] font-extrabold text-white leading-[1.15] mb-3">
            Real interview experiences,
            <br className="hidden sm:block" /> from students who've been there.
          </h1>
          <p className="text-ink-100/80 text-sm sm:text-[15px] leading-relaxed max-w-md">
            Share experiences. Discover opportunities. Learn from your campus
            community — before your next OA or interview.
          </p>
        </div>

        <Button
          size="lg"
          icon={PenSquare}
          onClick={() => navigate("/add-post")}
          className="shrink-0 w-full lg:w-auto"
        >
          Share Your Experience
        </Button>
      </motion.div>
    </section>
  );
}
