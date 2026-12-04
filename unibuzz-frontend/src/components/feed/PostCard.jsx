import { useEffect, useRef, useState } from "react";
import { ArrowUp, ArrowDown, MessageSquare, Share2, Bookmark, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import Avatar from "../common/Avatar";
import Button from "../common/Button";
import { api } from "../../lib/api";
import { useAuth } from "../../auth/useAuth";

const postTypes = [
  "General",
  "Interview Experience",
  "OA Experience",
  "Company Review",
  "Placement Update",
  "Campus Update",
];

export default function PostCard({ post, onUpdated, onDeleted }) {
  const { user } = useAuth();
  const [vote, setVote] = useState(post.myVote || 0);
  const [saved, setSaved] = useState(post.saved);
  const [menuOpen, setMenuOpen] = useState(false);
  const [score, setScore] = useState(post.upvotes || 0);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [commentCount, setCommentCount] = useState(post.comments || 0);
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState({
    title: post.title || "",
    content: post.content || "",
    role: post.role || "",
    postType: post.postType || "General",
    tags: Array.isArray(post.tags) ? post.tags.join(", ") : "",
  });
  const menuRef = useRef(null);

  useEffect(() => {
    setVote(post.myVote || 0);
    setSaved(post.saved);
    setScore(post.upvotes || 0);
    setCommentCount(post.comments ?? post.commentCount ?? 0);
  }, [post.id, post.myVote, post.saved, post.upvotes, post.comments, post.commentCount]);

  useEffect(() => {
    const handler = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) setMenuOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const isOwner = Boolean(
    post.isOwner || (user?._id && post.authorId && String(post.authorId) === String(user._id))
  );
  const canDelete = isOwner || ["moderator", "admin"].includes(user?.role);

  const upvotes = score;

  const handleVote = async (value) => {
    try {
      const { data } = await api(`/posts/${post.id}/vote`, { method: "POST", body: { value } });
      setVote(data.myVote);
      setScore(data.upvotes);
      setNotice("");
    } catch (err) { setNotice(err.message); }
  };

  const toggleComments = async () => {
    const next = !commentsOpen;
    setCommentsOpen(next);
    if (next && comments.length === 0) {
      try {
        const { data } = await api(`/posts/${post.id}/comments`);
        setComments(data);
      } catch (err) { setNotice(err.message); }
    }
  };

  const addComment = async (event) => {
    event.preventDefault();
    if (!commentText.trim() || busy) return;
    setBusy(true);
    try {
      const { data } = await api(`/posts/${post.id}/comments`, { method: "POST", body: { content: commentText } });
      setComments((items) => [...items, data]);
      setCommentCount((count) => count + 1);
      setCommentText("");
      setNotice("");
    } catch (err) { setNotice(err.message); }
    finally { setBusy(false); }
  };

  const deleteComment = async (commentId) => {
    if (busy) return;
    setBusy(true);
    try {
      await api(`/comments/${commentId}`, { method: "DELETE" });
      setComments((items) => items.filter((item) => item._id !== commentId));
      setCommentCount((count) => Math.max(0, count - 1));
      setNotice("");
    } catch (err) { setNotice(err.message); }
    finally { setBusy(false); }
  };

  const toggleSaved = async () => {
    try {
      const result = await api(`/posts/${post.id}/save`, { method: "POST" });
      setSaved(result.saved);
      setNotice("");
    } catch (err) { setNotice(err.message); }
  };

  const copyPostLink = async () => {
    setMenuOpen(false);
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/posts/${post.id}`);
      setNotice("Post link copied.");
    } catch { setNotice("Clipboard access is unavailable in this browser."); }
  };

  const startEditing = () => {
    setMenuOpen(false);
    setEditForm({
      title: post.title || "",
      content: post.content || "",
      role: post.role || "",
      postType: post.postType || "General",
      tags: Array.isArray(post.tags) ? post.tags.join(", ") : "",
    });
    setEditing(true);
    setNotice("");
  };

  const saveEdit = async (event) => {
    event.preventDefault();
    if (busy) return;
    if (!editForm.title.trim() || !editForm.content.trim()) {
      setNotice("Title and content cannot be empty.");
      return;
    }
    setBusy(true);
    try {
      const { data } = await api(`/posts/${post.id}`, {
        method: "PATCH",
        body: {
          title: editForm.title.trim(),
          content: editForm.content.trim(),
          role: editForm.role.trim(),
          postType: editForm.postType,
          tags: editForm.tags.split(/[\s,]+/).map((tag) => tag.replace(/^#/, "")).filter(Boolean),
        },
      });
      setEditing(false);
      setNotice("");
      onUpdated?.(data);
    } catch (err) { setNotice(err.message); }
    finally { setBusy(false); }
  };

  const deletePost = async () => {
    setMenuOpen(false);
    if (!window.confirm("Delete this post? This cannot be undone.")) return;
    setBusy(true);
    try {
      await api(`/posts/${post.id}`, { method: "DELETE" });
      onDeleted?.(post.id);
    } catch (err) { setNotice(err.message); }
    finally { setBusy(false); }
  };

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
        <div className="relative" ref={menuRef}>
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
              <button onClick={copyPostLink} className="w-full text-left px-3 py-1.5 text-muted-300 hover:text-ink-0 hover:bg-card-750">
                Copy link
              </button>
              {isOwner && (
                <button onClick={startEditing} className="w-full flex items-center gap-2 text-left px-3 py-1.5 text-muted-300 hover:text-ink-0 hover:bg-card-750">
                  <Pencil size={13} /> Edit post
                </button>
              )}
              {canDelete && (
                <button onClick={deletePost} disabled={busy} className="w-full flex items-center gap-2 text-left px-3 py-1.5 text-red-400 hover:bg-red-500/10">
                  <Trash2 size={13} /> Delete post
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {editing ? (
        <form onSubmit={saveEdit} className="space-y-3 mb-4 border border-line-700 rounded-lg p-3 bg-card-800">
          <input
            required
            maxLength={160}
            value={editForm.title}
            onChange={(event) => setEditForm({ ...editForm, title: event.target.value })}
            placeholder="Title"
            className="w-full bg-card-900 border border-line-700 rounded-lg px-3 py-2 text-sm text-ink-0"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              value={editForm.role}
              onChange={(event) => setEditForm({ ...editForm, role: event.target.value })}
              placeholder="Role (optional)"
              className="bg-card-900 border border-line-700 rounded-lg px-3 py-2 text-sm text-ink-0"
            />
            <select
              value={editForm.postType}
              onChange={(event) => setEditForm({ ...editForm, postType: event.target.value })}
              className="bg-card-900 border border-line-700 rounded-lg px-3 py-2 text-sm text-ink-0"
            >
              {postTypes.map((type) => <option key={type} value={type}>{type}</option>)}
            </select>
          </div>
          <textarea
            required
            rows={4}
            maxLength={5000}
            value={editForm.content}
            onChange={(event) => setEditForm({ ...editForm, content: event.target.value })}
            placeholder="Content"
            className="w-full bg-card-900 border border-line-700 rounded-lg px-3 py-2 text-sm text-ink-0 resize-none"
          />
          <input
            value={editForm.tags}
            onChange={(event) => setEditForm({ ...editForm, tags: event.target.value })}
            placeholder="Tags (comma or space separated)"
            className="w-full bg-card-900 border border-line-700 rounded-lg px-3 py-2 text-sm text-ink-0"
          />
          <div className="flex items-center gap-2">
            <Button type="submit" size="sm" disabled={busy}>{busy ? "Saving..." : "Save changes"}</Button>
            <Button type="button" size="sm" variant="secondary" onClick={() => setEditing(false)}>Cancel</Button>
          </div>
        </form>
      ) : (
        <>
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
        </>
      )}

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1">
          <div className="flex items-center bg-card-800 rounded-full border border-line-700">
            <button
              onClick={() => handleVote(1)}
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
              onClick={() => handleVote(-1)}
              className={`p-1.5 rounded-full transition-colors ${
                vote === -1 ? "text-blue-400" : "text-muted-400 hover:text-ink-0"
              }`}
              aria-label="Downvote"
            >
              <ArrowDown size={16} strokeWidth={2.4} />
            </button>
          </div>

          <button onClick={toggleComments} className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-muted-400 hover:text-ink-0 hover:bg-card-800 text-sm font-medium transition-colors">
            <MessageSquare size={16} />
            {commentCount}
          </button>

          <button onClick={copyPostLink} className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-muted-400 hover:text-ink-0 hover:bg-card-800 text-sm font-medium transition-colors">
            <Share2 size={16} />
            <span className="hidden sm:inline">Share</span>
          </button>
        </div>

        <button
          onClick={toggleSaved}
          className={`p-1.5 rounded-full transition-colors ${
            saved ? "text-brand-500" : "text-muted-400 hover:text-ink-0"
          }`}
          aria-label="Save"
        >
          <Bookmark size={17} fill={saved ? "currentColor" : "none"} />
        </button>
      </div>
      {notice && <p role="status" className={`mt-2 text-xs ${notice === "Post link copied." ? "text-emerald-400" : "text-red-400"}`}>{notice}</p>}
      {commentsOpen && <div className="mt-4 border-t border-line-800 pt-4 space-y-3">
        {comments.map((comment) => {
          const canDeleteComment = Boolean(
            user?._id && (String(comment.author?._id) === String(user._id) || ["moderator", "admin"].includes(user.role))
          );
          return (
            <div key={comment._id} className="flex items-start justify-between gap-2 text-sm">
              <div>
                <span className="font-semibold text-ink-100">{comment.author?.name || "Student"}</span>
                <p className="text-muted-300 mt-0.5">{comment.content}</p>
              </div>
              {canDeleteComment && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => deleteComment(comment._id)}
                  className="text-xs text-muted-400 hover:text-red-400 shrink-0"
                  aria-label="Delete comment"
                >
                  Delete
                </button>
              )}
            </div>
          );
        })}
        <form onSubmit={addComment} className="flex gap-2">
          <input value={commentText} onChange={(event) => setCommentText(event.target.value)} placeholder="Write a comment..." className="min-w-0 flex-1 bg-card-800 border border-line-700 rounded-lg px-3 py-2 text-sm text-ink-0 focus:outline-none focus:border-brand-500/60" />
          <button disabled={busy || !commentText.trim()} className="px-3 rounded-lg bg-brand-500 text-sm font-semibold text-white disabled:opacity-50">Reply</button>
        </form>
      </div>}
    </article>
  );
}
