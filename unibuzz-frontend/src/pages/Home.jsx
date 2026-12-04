import { useEffect, useState } from "react";
import CompanyFilter from "../components/feed/CompanyFilter";
import FeedTabs from "../components/feed/FeedTabs";
import PostComposer from "../components/feed/PostComposer";
import PostCard from "../components/feed/PostCard";
import HomeHero from "../components/feed/HomeHero";
import Button from "../components/common/Button";
import { api } from "../lib/api";
import { useAuth } from "../auth/useAuth";

const toPostCard = (post) => ({
  ...post,
  authorId: post.author?.id || null,
  author: post.author?.name || "Unknown student",
  username: post.author?.username || "",
  avatar: post.author?.avatar || "",
  time: new Date(post.createdAt).toLocaleDateString(),
  comments: post.commentCount || 0,
});

export default function Home() {
  const [company, setCompany] = useState("all");
  const [tab, setTab] = useState("For you");
  const [sort, setSort] = useState("New");
  const [posts, setPosts] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");
  const { user } = useAuth();

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams();
    if (company !== "all") params.set("company", company);
    if (tab === "Saved") params.set("tab", "saved");
    if (tab === "Campus") params.set("tab", "campus");
    params.set("sort", sort.toLowerCase());
    params.set("page", "1");
    setLoading(true);
    setError("");
    setPage(1);
    api(`/posts?${params}`)
      .then((result) => {
        if (!active) return;
        setPosts(result.data.map(toPostCard));
        setHasMore((result.pagination?.page || 1) < (result.pagination?.pages || 1));
      })
      .catch((err) => { if (active) setError(err.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [company, tab, sort, user?._id]);

  const loadMore = async () => {
    if (loadingMore || !hasMore) return;
    const nextPage = page + 1;
    setLoadingMore(true);
    const params = new URLSearchParams();
    if (company !== "all") params.set("company", company);
    if (tab === "Saved") params.set("tab", "saved");
    if (tab === "Campus") params.set("tab", "campus");
    params.set("sort", sort.toLowerCase());
    params.set("page", String(nextPage));
    try {
      const result = await api(`/posts?${params}`);
      setPosts((current) => {
        const existingIds = new Set(current.map((item) => item.id));
        const nextItems = result.data.map(toPostCard).filter((item) => !existingIds.has(item.id));
        return [...current, ...nextItems];
      });
      setPage(nextPage);
      setHasMore((result.pagination?.page || nextPage) < (result.pagination?.pages || 1));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingMore(false);
    }
  };

  return (
    <div>
      <HomeHero />
      <CompanyFilter active={company} onChange={setCompany} />
      <FeedTabs active={tab} onChange={setTab} sort={sort} onSort={setSort} />
      <PostComposer />

      {loading ? <p className="py-12 text-center text-muted-400">Loading posts...</p> : error ? (
        <p role="alert" className="py-8 text-center text-red-400">{error}</p>
      ) : posts.length > 0 ? (
        <>
          {posts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              onUpdated={(updated) => setPosts((items) => items.map((item) => (item.id === updated.id ? toPostCard(updated) : item)))}
              onDeleted={(deletedId) => setPosts((items) => items.filter((item) => item.id !== deletedId))}
            />
          ))}
          {hasMore && (
            <div className="flex justify-center pt-2 pb-4">
              <Button variant="secondary" onClick={loadMore} disabled={loadingMore}>
                {loadingMore ? "Loading..." : "Load more posts"}
              </Button>
            </div>
          )}
        </>
      ) : (
        <div className="text-center py-16 text-muted-400">
          <p className="font-semibold text-ink-100 mb-1">Nothing here yet</p>
          <p className="text-sm">Try a different filter or check back later.</p>
        </div>
      )}
    </div>
  );
}
