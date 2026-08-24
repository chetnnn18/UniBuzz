import { useState } from "react";
import { Search, Send, Hash } from "lucide-react";
import { chatConversations, sampleMessages } from "../data/mockData";

export default function Chat() {
  const [active, setActive] = useState(chatConversations[0]);
  const [messages, setMessages] = useState(sampleMessages);
  const [input, setInput] = useState("");

  const handleSend = (e) => {
    e.preventDefault();
    if (!input.trim()) return;
    setMessages((m) => [
      ...m,
      { id: Date.now(), from: "me", text: input, time: "now" },
    ]);
    setInput("");
  };

  return (
    <div className="bg-card-900 border border-line-800 rounded-xl overflow-hidden flex h-[calc(100vh-9rem)] lg:h-[calc(100vh-7rem)]">
      {/* Conversation list */}
      <div
        className={`w-full sm:w-72 border-r border-line-800 flex-col ${
          active ? "hidden sm:flex" : "flex"
        }`}
      >
        <div className="p-3.5 border-b border-line-800">
          <div className="relative">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-400" />
            <input
              placeholder="Search conversations..."
              className="w-full bg-card-800 border border-line-700 rounded-lg pl-9 pr-3 py-2 text-sm text-ink-0 placeholder:text-muted-400 focus:border-brand-500/60 focus:outline-none"
            />
          </div>
        </div>
        <div className="flex-1 overflow-y-auto scrollbar-thin">
          {chatConversations.map((c) => (
            <button
              key={c.id}
              onClick={() => setActive(c)}
              className={`w-full flex items-center gap-3 px-3.5 py-3 text-left transition-colors ${
                active?.id === c.id ? "bg-card-800" : "hover:bg-card-800/60"
              }`}
            >
              <span className="w-11 h-11 rounded-full bg-card-800 border border-line-700 flex items-center justify-center text-lg shrink-0">
                {c.avatar}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-ink-0 truncate">{c.name}</p>
                  <span className="text-[11px] text-muted-400 shrink-0">{c.time}</span>
                </div>
                <p className="text-xs text-muted-400 truncate">{c.lastMessage}</p>
              </div>
              {c.unread > 0 && (
                <span className="bg-brand-500 text-white text-[10px] font-bold rounded-full w-5 h-5 flex items-center justify-center shrink-0">
                  {c.unread}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Messages */}
      <div className={`flex-1 flex-col ${active ? "flex" : "hidden sm:flex"}`}>
        {active ? (
          <>
            <div className="flex items-center gap-3 px-4 py-3.5 border-b border-line-800">
              <button
                onClick={() => setActive(null)}
                className="sm:hidden text-muted-400 mr-1"
                aria-label="Back to conversation list"
              >
                ←
              </button>
              <span className="w-9 h-9 rounded-full bg-card-800 border border-line-700 flex items-center justify-center text-base shrink-0">
                {active.avatar}
              </span>
              <div className="flex items-center gap-1.5">
                <Hash size={14} className="text-muted-400" />
                <p className="text-sm font-bold text-ink-0">{active.name}</p>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto scrollbar-thin p-4 space-y-3">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex ${m.from === "me" ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[75%] rounded-2xl px-4 py-2.5 text-sm ${
                      m.from === "me"
                        ? "bg-brand-500 text-white rounded-br-sm"
                        : "bg-card-800 text-ink-100 rounded-bl-sm"
                    }`}
                  >
                    <p>{m.text}</p>
                    <p
                      className={`text-[10px] mt-1 ${
                        m.from === "me" ? "text-white/70" : "text-muted-400"
                      }`}
                    >
                      {m.time}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <form onSubmit={handleSend} className="flex items-center gap-2 p-3.5 border-t border-line-800">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Type a message..."
                className="flex-1 bg-card-800 border border-line-700 rounded-full px-4 py-2.5 text-sm text-ink-0 placeholder:text-muted-400 focus:border-brand-500/60 focus:outline-none"
              />
              <button
                type="submit"
                className="w-10 h-10 rounded-full bg-brand-500 hover:bg-brand-600 flex items-center justify-center text-white transition-colors shrink-0"
                aria-label="Send message"
              >
                <Send size={16} />
              </button>
            </form>
          </>
        ) : null}
      </div>
    </div>
  );
}
