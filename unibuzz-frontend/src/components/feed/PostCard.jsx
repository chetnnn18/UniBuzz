import { useState } from "react";
import { ArrowUp, ArrowDown, MessageSquare, Share2, Bookmark, MoreHorizontal } from "lucide-react";
import Avatar from "../common/Avatar";

export default function PostCard({ post }) {
  const [vote, setVote] = useState(0); // -1, 0, 1
  const [saved, setSaved] = useState(post.saved);
  const [menuOpen, setMenuOpen] = useState(false);

  const upvotes = post.upvotes + vote;

  const handleUpvote = () => setVote((v) => (v === 1 ? 0 : 1));
  const handleDownvote = () => setVote((v) => (v === -1 ? 0 : -1));

  return (
    <article className="bg-card-900 border border-line-800 rounded-xl p-4 mb-4 hover:border-line-700 transition-colors">
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2.5">
          <Avatar src={post.avatar} size={38} />
          <div>
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="font-semibold text-sm text-ink-0">{post.author}</span>
              <span className="text-muted-400 text-xs">@{post.username}</span>
              <span className="text-muted-400 text-xs">· {post.time}</span>
            </div>
            <span className="inline-flex items-center gap-1 text-xs text-muted-400 mt-0.5">
              <span className="w-3.5 h-3.5 rounded-full bg-brand-500/20 text-brand-400 flex items-center justify-center text-[8px] font-bold">
                {post.company.slice(0, 1)}
              </span>
              {post.company}
            </span>
          </div>
        </div>
        <div className="relative">
          <button
            onClick={() => setMenuOpen((v) => !v)}
            className="p-1.5 rounded-lg text-muted-400 hover:text-ink-0 hover:bg-card-800"
            aria-label="More options"
            aria-expanded={menuOpen}
          >
            <MoreHorizontal size={18} />
          </button>
          {menuOpen && (
            <div className="absolute right-0 mt-1 w-40 bg-card-800 border border-line-700 rounded-lg shadow-soft py-1 z-20 text-sm">
              <button className="w-full text-left px-3 py-1.5 text-muted-300 hover:text-ink-0 hover:bg-card-750">
                Report
              </button>
              <button className="w-full text-left px-3 py-1.5 text-muted-300 hover:text-ink-0 hover:bg-card-750">
                Hide
              </button>
              <button className="w-full text-left px-3 py-1.5 text-muted-300 hover:text-ink-0 hover:bg-card-750">
                Copy link
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 flex-wrap mb-1.5">
        <h3 className="font-bold text-ink-0 text-[15px] leading-snug">{post.title}</h3>
        {post.badge && (
          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 shrink-0">
            {post.badge}
          </span>
        )}
      </div>

      <p className="text-sm text-muted-300 leading-relaxed mb-3">{post.content}</p>

      <div className="flex items-center gap-2 flex-wrap mb-3.5">
        {post.tags.map((tag) => (
          <span key={tag} className="text-xs font-medium text-brand-400/90 bg-brand-500/5 px-2 py-0.5 rounded-md">
            {tag}
          </span>
        ))}
      </div>

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1">
          <div className="flex items-center bg-card-800 rounded-full border border-line-700">
            <button
              onClick={handleUpvote}
              className={`p-1.5 rounded-full transition-colors ${
                vote === 1 ? "text-brand-500" : "text-muted-400 hover:text-ink-0"
              }`}
              aria-label="Upvote"
            >
              <ArrowUp size={16} strokeWidth={2.4} />
            </button>
            <span className="text-sm font-semibold text-ink-100 min-w-[24px] text-center">
              {upvotes}
            </span>
            <button
              onClick={handleDownvote}
              className={`p-1.5 rounded-full transition-colors ${
                vote === -1 ? "text-blue-400" : "text-muted-400 hover:text-ink-0"
              }`}
              aria-label="Downvote"
            >
              <ArrowDown size={16} strokeWidth={2.4} />
            </button>
          </div>

          <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-muted-400 hover:text-ink-0 hover:bg-card-800 text-sm font-medium transition-colors">
            <MessageSquare size={16} />
            {post.comments}
          </button>

          <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-muted-400 hover:text-ink-0 hover:bg-card-800 text-sm font-medium transition-colors">
            <Share2 size={16} />
            <span className="hidden sm:inline">Share</span>
          </button>
        </div>

        <button
          onClick={() => setSaved((v) => !v)}
          className={`p-1.5 rounded-full transition-colors ${
            saved ? "text-brand-500" : "text-muted-400 hover:text-ink-0"
          }`}
          aria-label="Save"
        >
          <Bookmark size={17} fill={saved ? "currentColor" : "none"} />
        </button>
      </div>
    </article>
  );
}
