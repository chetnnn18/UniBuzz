import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import PageHeader from "../components/common/PageHeader";
import PostCard from "../components/feed/PostCard";
import { api } from "../lib/api";

const toPostCard = (data) => ({
  ...data,
  authorId: data.author?.id || null,
  author: data.author?.name || "Unknown student",
  username: data.author?.username || "",
  avatar: data.author?.avatar || "",
  time: new Date(data.createdAt).toLocaleDateString(),
  comments: data.commentCount || 0,
});

export default function PostDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    setLoading(true);
    setError("");
    api(`/posts/${id}`)
      .then(({ data }) => setPost(toPostCard(data)))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  return (
    <div>
      <PageHeader title="Post" subtitle="Placement experiences shared by students." />
      {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
      {loading ? (
        <p className="py-10 text-center text-muted-400">Loading post...</p>
      ) : (
        post && (
          <PostCard
            post={post}
            onUpdated={(updated) => setPost(toPostCard(updated))}
            onDeleted={() => navigate("/home", { replace: true })}
          />
        )
      )}
    </div>
  );
}
