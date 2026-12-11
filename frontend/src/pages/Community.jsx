import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Flame, Plus, Rss, Search, Sparkles, TrendingUp, Users, X } from "lucide-react";
import { posts as postsService } from "../api/services";
import { useCachedQuery } from "../hooks/useCachedQuery";
import { useDebouncedValue } from "../hooks/useDebouncedValue";
import { useFeed } from "../hooks/useFeed";
import LeftSidebar from "../components/layout/LeftSidebar";
import RightRail from "../components/layout/RightRail";
import PostComposerTrigger from "../components/feed/PostComposerTrigger";
import PostFeedList from "../components/feed/PostFeedList";
import TagList from "../components/feed/TagList";
import { Button, ButtonLink } from "../components/ui/Button";
import { Field, Input } from "../components/ui/Field";
import PageHeader from "../components/ui/PageHeader";
import Tabs from "../components/ui/Tabs";

const tabs = [
  { id: "latest", label: "Latest", icon: Rss },
  { id: "trending", label: "Trending", icon: Flame },
  { id: "popular", label: "Popular", icon: TrendingUp },
  { id: "following", label: "Following", icon: Users },
];

export default function Community() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [term, setTerm] = useState(searchParams.get("q") || "");
  const debouncedTerm = useDebouncedValue(term.trim(), 300);
  const sortParam = searchParams.get("sort");
  const activeTab = tabs.some((tab) => tab.id === sortParam) ? sortParam : "latest";
  const activeTag = searchParams.get("tag") || "";
  const queryParam = searchParams.get("q") || "";

  useEffect(() => setTerm(queryParam), [queryParam]);

  const feedParams = useMemo(() => {
    const params = { sort: activeTab === "following" ? "latest" : activeTab };
    if (activeTab === "following") params.following = "true";
    if (activeTag) params.tag = activeTag;
    if (debouncedTerm) params.q = debouncedTerm;
    return params;
  }, [activeTab, activeTag, debouncedTerm]);

  const feed = useFeed(feedParams, { limit: 8 });
  const tagsQuery = useCachedQuery("posts:tags", () => postsService.trendingTags(), { ttl: 5 * 60_000, initialData: [] });
  const tags = (Array.isArray(tagsQuery.data) ? tagsQuery.data : []).map((item) => item.tag || item);

  const setParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    setSearchParams(next, { replace: true });
  };

  const clearFilters = () => {
    setTerm("");
    setSearchParams({}, { replace: true });
  };

  const hasFilters = Boolean(debouncedTerm || activeTag || activeTab !== "latest");

  return (
    <div className="page-container">
      <div className="grid gap-5 lg:grid-cols-[220px_minmax(0,1fr)] xl:grid-cols-[220px_minmax(0,1fr)_320px]">
        <LeftSidebar className="hidden lg:block" />

        <div className="min-w-0">
          <PageHeader
            eyebrow="Community"
            title="Community feed"
            subtitle="Posts, resources, and technical discussions from developers across DevHub."
            actions={<ButtonLink to="/create" variant="primary"><Plus size={16} /> Create post</ButtonLink>}
          />

          <div className="space-y-4">
            <PostComposerTrigger />

            <section className="panel p-4">
              <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
                <Field label="Search posts">
                  <div className="relative">
                    <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
                    <Input
                      value={term}
                      onChange={(event) => setTerm(event.target.value)}
                      placeholder="Search by keyword, author, or technology…"
                      className="pl-9"
                      aria-label="Search posts"
                    />
                  </div>
                </Field>
                <div className="flex items-end">
                  <Button variant="ghost" onClick={clearFilters} disabled={!hasFilters}><X size={15} /> Clear filters</Button>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <Tabs items={tabs} value={activeTab} onChange={(value) => setParam("sort", value === "latest" ? "" : value)} />
                {activeTag && <button type="button" onClick={() => setParam("tag", "")} className="chip chip-active">#{activeTag} ×</button>}
              </div>

              {tags.length > 0 && (
                <div className="mt-4 flex flex-wrap items-center gap-1.5 border-t border-line pt-3">
                  <span className="mr-1 inline-flex items-center gap-1 text-xs font-semibold text-muted"><Sparkles size={13} /> Topics:</span>
                  <TagList tags={tags} limit={8} onSelect={(tag) => setParam("tag", tag === activeTag ? "" : tag)} activeTag={activeTag} />
                </div>
              )}
            </section>

            <PostFeedList
              posts={feed.items}
              loading={feed.loading}
              loadingMore={feed.loadingMore}
              error={feed.error}
              onRetry={feed.refresh}
              refresh={feed.refresh}
              onPostUpdate={feed.updatePost}
              onPostDelete={feed.removePost}
              hasMore={feed.hasMore}
              loadMore={feed.loadMore}
              emptyTitle="No posts match these filters"
              emptyDescription="Try a different keyword, topic, or feed filter."
              emptyAction={<ButtonLink to="/create" variant="primary" className="mt-2">Start a post</ButtonLink>}
            />
          </div>
        </div>

        <RightRail className="hidden xl:block" />
      </div>
    </div>
  );
}
