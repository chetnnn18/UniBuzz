import { useState, useMemo } from "react";
import CompanyFilter from "../components/feed/CompanyFilter";
import FeedTabs from "../components/feed/FeedTabs";
import PostComposer from "../components/feed/PostComposer";
import PostCard from "../components/feed/PostCard";
import HomeHero from "../components/feed/HomeHero";
import { posts } from "../data/mockData";

export default function Home() {
  const [company, setCompany] = useState("all");
  const [tab, setTab] = useState("For you");

  const filtered = useMemo(() => {
    let list = posts;
    if (company !== "all") {
      list = list.filter((p) => p.company.toLowerCase() === company);
    }
    if (tab === "Saved") {
      list = list.filter((p) => p.saved);
    }
    return list;
  }, [company, tab]);

  return (
    <div>
      <HomeHero />
      <CompanyFilter active={company} onChange={setCompany} />
      <FeedTabs active={tab} onChange={setTab} />
      <PostComposer />

      {filtered.length > 0 ? (
        filtered.map((post) => <PostCard key={post.id} post={post} />)
      ) : (
        <div className="text-center py-16 text-muted-400">
          <p className="font-semibold text-ink-100 mb-1">Nothing here yet</p>
          <p className="text-sm">Try a different filter or check back later.</p>
        </div>
      )}
    </div>
  );
}
