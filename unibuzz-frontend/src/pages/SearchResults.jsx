import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import PageHeader from "../components/common/PageHeader";
import Button from "../components/common/Button";
import { api } from "../lib/api";

export default function SearchResults() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const query = params.get("q") || "";
  const [results, setResults] = useState({ posts: [], communities: [], users: [] });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!query.trim()) {
      setResults({ posts: [], communities: [], users: [] });
      setLoading(false);
      setError("");
      return undefined;
    }
    let active = true;
    setLoading(true); setError("");
    api(`/search?q=${encodeURIComponent(query)}`)
      .then((result) => { if (active) setResults(result.data); })
      .catch((err) => { if (active) setError(err.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [query]);

  const messageUser = async (user) => {
    try {
      const result = await api("/chat/conversations/dm", { method: "POST", body: { userId: user._id } });
      navigate(`/dm?conversationId=${result.data._id}`);
    } catch (err) { setError(err.message); }
  };

  return <div>
    <PageHeader title="Search" subtitle={query ? `Results for “${query}”` : "Enter a search term in the bar above."} />
    {error && <p role="alert" className="mb-4 text-sm text-red-400">{error}</p>}
    {loading ? <p className="py-10 text-center text-muted-400">Searching...</p> : query && <div className="space-y-6">
      <section><h2 className="font-bold text-ink-0 mb-3">Posts</h2><div className="space-y-2">{results.posts.map((post) => <button key={post._id} onClick={() => navigate(`/posts/${post._id}`)} className="block w-full text-left bg-card-900 border border-line-800 rounded-xl p-4 hover:border-line-700"><span className="text-xs text-brand-400">{post.company} · {post.postType}</span><p className="font-semibold text-ink-0 mt-1">{post.title}</p></button>)}{results.posts.length === 0 && <p className="text-sm text-muted-400">No matching posts.</p>}</div></section>
      <section><h2 className="font-bold text-ink-0 mb-3">Communities</h2><div className="space-y-2">{results.communities.map((community) => <button key={community._id} onClick={() => navigate(`/communities?search=${encodeURIComponent(community.name)}`)} className="block w-full text-left bg-card-900 border border-line-800 rounded-xl p-4 hover:border-line-700"><p className="font-semibold text-ink-0">{community.name}</p><p className="text-sm text-muted-300 mt-1">{community.description}</p></button>)}{results.communities.length === 0 && <p className="text-sm text-muted-400">No matching communities.</p>}</div></section>
      <section><h2 className="font-bold text-ink-0 mb-3">Students</h2><div className="space-y-2">{results.users.map((user) => <div key={user._id} className="flex items-center justify-between gap-3 bg-card-900 border border-line-800 rounded-xl p-4"><div><p className="font-semibold text-ink-0">{user.name}</p><p className="text-sm text-muted-400">@{user.username}</p></div><Button size="sm" onClick={() => messageUser(user)}>Message</Button></div>)}{results.users.length === 0 && <p className="text-sm text-muted-400">No matching students.</p>}</div></section>
    </div>}
  </div>;
}
