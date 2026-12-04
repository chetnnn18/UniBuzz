import { Users, CalendarDays, Briefcase, MessageCircle } from "lucide-react";
import Logo from "../components/common/Logo";
import LoginForm from "../components/auth/LoginForm";

const features = [
  {
    icon: Users,
    title: "Communities",
    desc: "Join groups and connect with like-minded students.",
  },
  {
    icon: CalendarDays,
    title: "Events",
    desc: "Discover exciting events happening on campus.",
  },
  {
    icon: Briefcase,
    title: "Opportunities",
    desc: "Find internships, jobs and volunteer opportunities.",
  },
  {
    icon: MessageCircle,
    title: "Connect",
    desc: "Chat, collaborate and build meaningful connections.",
  },
];

const CAMPUS_IMAGE = "/images/lpu-campus.jpg";

export default function Login() {
  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-bg-950">
      {/* Mobile top banner (campus photo stays visible, no broken background) */}
      <div
        className="lg:hidden relative flex flex-col justify-end px-5 pt-8 pb-6 min-h-[38vh] bg-cover bg-center"
        style={{
          backgroundImage:
            `linear-gradient(180deg, rgba(7,11,16,0.45) 0%, rgba(7,11,16,0.55) 55%, rgba(7,11,16,0.95) 100%), url('${CAMPUS_IMAGE}')`,
        }}
      >
        <Logo size="text-2xl" className="mb-1" />
        <p className="text-ink-100/90 text-xs font-medium mb-4">
          Your Campus. Your Connection.
        </p>
        <h1 className="text-2xl font-extrabold leading-tight text-white">
          Learn. Connect.
          <br />
          <span className="text-brand-500">Grow</span> Together.
        </h1>
      </div>

      {/* Left panel (desktop) */}
      <div
        className="hidden lg:flex relative flex-1 flex-col justify-between p-10 xl:p-14 bg-cover bg-center"
        style={{
          backgroundImage:
            `linear-gradient(180deg, rgba(7,11,16,0.55) 0%, rgba(7,11,16,0.35) 40%, rgba(7,11,16,0.85) 100%), url('${CAMPUS_IMAGE}')`,
        }}
      >
        <div>
          <Logo size="text-3xl" className="mb-1" />
          <p className="text-ink-100/90 text-sm font-medium mb-10">
            Your Campus. Your Connection.
          </p>

          <h1 className="text-4xl xl:text-5xl font-extrabold leading-[1.1] text-white mb-5">
            Learn.
            <br />
            Connect.
            <br />
            <span className="text-brand-500">Grow</span> Together.
          </h1>
          <p className="text-ink-100/85 text-[15px] leading-relaxed max-w-sm">
            UniBuzz is your campus community platform to share ideas, join
            communities, discover opportunities, and grow together.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 bg-black/40 backdrop-blur-md border border-white/10 rounded-2xl p-5">
          {features.map((f) => (
            <div key={f.title} className="flex flex-col items-start gap-2">
              <span className="w-9 h-9 rounded-full border border-brand-500/60 flex items-center justify-center text-brand-400">
                <f.icon size={17} strokeWidth={2} />
              </span>
              <p className="text-sm font-bold text-white">{f.title}</p>
              <p className="text-xs text-ink-100/70 leading-snug">{f.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Right panel */}
      <div className="relative flex-1 flex items-center justify-center p-5 xs:p-6 sm:p-10 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-brand-600 via-brand-500 to-brand-400 opacity-95 [clip-path:polygon(0_0,100%_0,100%_100%,20%_100%)] hidden lg:block" />
        <div className="absolute inset-0 bg-bg-950 lg:hidden" />

        <div className="relative bg-white rounded-2xl shadow-2xl p-6 xs:p-7 sm:p-10 w-full max-w-md my-6 lg:my-0">
          <LoginForm />
        </div>
      </div>
    </div>
  );
}
