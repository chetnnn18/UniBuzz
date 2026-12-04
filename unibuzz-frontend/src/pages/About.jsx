import { Sparkles, Target, ShieldCheck, Mail } from "lucide-react";
import Logo from "../components/common/Logo";

export default function About() {
  return (
    <div className="max-w-2xl">
      <div className="text-center py-6 mb-6">
        <div className="flex justify-center mb-3">
          <Logo size="text-3xl" />
        </div>
        <p className="text-brand-400 font-semibold text-sm mb-4">
          Your Campus. Your Connection.
        </p>
        <p className="text-muted-300 leading-relaxed max-w-lg mx-auto">
          UniBuzz connects students through experiences, opportunities,
          communities and conversations.
        </p>
      </div>

      <div className="space-y-4">
        <section className="bg-card-900 border border-line-800 rounded-xl p-5">
          <div className="flex items-center gap-2.5 mb-2.5">
            <span className="w-8 h-8 rounded-lg bg-brand-500/10 flex items-center justify-center text-brand-500">
              <Sparkles size={16} />
            </span>
            <h2 className="font-bold text-ink-0">What is UniBuzz?</h2>
          </div>
          <p className="text-sm text-muted-300 leading-relaxed">
            UniBuzz is a campus community platform where students share
            interview experiences, OA questions, placement updates and
            company discussions — alongside communities, chat and a small
            campus marketplace. It's built to make the things seniors used to
            only tell their juniors in person, available to everyone.
          </p>
        </section>

        <section className="bg-card-900 border border-line-800 rounded-xl p-5">
          <div className="flex items-center gap-2.5 mb-2.5">
            <span className="w-8 h-8 rounded-lg bg-brand-500/10 flex items-center justify-center text-brand-500">
              <Target size={16} />
            </span>
            <h2 className="font-bold text-ink-0">Why UniBuzz?</h2>
          </div>
          <p className="text-sm text-muted-300 leading-relaxed">
            Placement prep is scattered across group chats, forwarded PDFs and
            word of mouth. UniBuzz brings it into one place — searchable,
            organized by company and role, and contributed by students who've
            actually been through it.
          </p>
        </section>

        <section className="bg-card-900 border border-line-800 rounded-xl p-5">
          <div className="flex items-center gap-2.5 mb-2.5">
            <span className="w-8 h-8 rounded-lg bg-brand-500/10 flex items-center justify-center text-brand-500">
              <ShieldCheck size={16} />
            </span>
            <h2 className="font-bold text-ink-0">Community Guidelines</h2>
          </div>
          <ul className="text-sm text-muted-300 leading-relaxed list-disc pl-5 space-y-1.5">
            <li>Share genuine experiences — no fabricated interview details.</li>
            <li>Be respectful in comments and discussions.</li>
            <li>No spam, promotions, or unrelated marketplace listings in the feed.</li>
            <li>Protect your and others' privacy — avoid sharing personal contact details publicly.</li>
          </ul>
        </section>

        <section className="bg-card-900 border border-line-800 rounded-xl p-5">
          <div className="flex items-center gap-2.5 mb-2.5">
            <span className="w-8 h-8 rounded-lg bg-brand-500/10 flex items-center justify-center text-brand-500">
              <Mail size={16} />
            </span>
            <h2 className="font-bold text-ink-0">Contact</h2>
          </div>
          <p className="text-sm text-muted-300 leading-relaxed">
            Have feedback or found an issue? Reach the UniBuzz team at{" "}
            <span className="text-brand-400">support@unibuzz.app</span>
          </p>
        </section>
      </div>
    </div>
  );
}
