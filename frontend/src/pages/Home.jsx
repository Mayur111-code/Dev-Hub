import { useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useSelector } from "react-redux";
import { ArrowRight, CircleHelp, Compass, FolderGit2, Heart, MessageSquare, Sparkles, TrendingUp } from "lucide-react";
import { meta } from "../api/services";
import { useCachedQuery } from "../hooks/useCachedQuery";
import { useFeed } from "../hooks/useFeed";
import { formatCount, truncate } from "../utils/format";
import LeftSidebar from "../components/layout/LeftSidebar";
import RightRail from "../components/layout/RightRail";
import PostComposerTrigger from "../components/feed/PostComposerTrigger";
import PostFeedList from "../components/feed/PostFeedList";
import TagList from "../components/feed/TagList";
import { ButtonLink } from "../components/ui/Button";
import SectionCard from "../components/ui/SectionCard";
import Tabs from "../components/ui/Tabs";

const feedTabs = [
  { id: "all", label: "For you" },
  { id: "trending", label: "Trending", icon: TrendingUp },
  { id: "following", label: "Following" },
];

export default function Home() {
  const user = useSelector((state) => state.user.user);
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTag = searchParams.get("tag") || "";
  const tabParam = searchParams.get("tab");
  const activeTab = feedTabs.some((tab) => tab.id === tabParam) ? tabParam : "all";

  const feedParams = useMemo(() => {
    const params = { sort: activeTab === "trending" ? "trending" : "latest" };
    if (activeTab === "following") params.following = "true";
    if (activeTag) params.tag = activeTag;
    return params;
  }, [activeTab, activeTag]);

  const feed = useFeed(feedParams, { limit: 6 });
  const overview = useCachedQuery("meta:overview", () => meta.overview(), { ttl: 60_000 });

  const setParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    setSearchParams(next, { replace: true });
  };

  const trendingTags = overview.data?.trendingTags || [];
  const discussions = overview.data?.popularDiscussions || [];
  const today = new Intl.DateTimeFormat("en", { weekday: "long", month: "long", day: "numeric" }).format(new Date());

  return (
    <div className="page-container">
      <div className="grid gap-5 lg:grid-cols-[220px_minmax(0,1fr)] xl:grid-cols-[220px_minmax(0,1fr)_320px]">
        <LeftSidebar className="hidden lg:block" />

        <div className="min-w-0 space-y-5">
          <section className="panel p-5 sm:p-6">
            <p className="eyebrow">{today}</p>
            <h1 className="mt-2 text-2xl font-bold tracking-[-0.03em] text-ink sm:text-3xl">
              Good to see you, {user?.name?.split(" ")[0] || "developer"}.
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
              Catch up on technical discussions, discover what other developers are shipping, and add something useful to the community.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <ButtonLink to="/questions/ask" variant="secondary" size="sm"><CircleHelp size={15} /> Ask a question</ButtonLink>
              <ButtonLink to="/projects" variant="secondary" size="sm"><FolderGit2 size={15} /> Browse projects</ButtonLink>
              <ButtonLink to="/explore?tab=developers" variant="secondary" size="sm"><Compass size={15} /> Find developers</ButtonLink>
            </div>
          </section>

          <PostComposerTrigger />

          <section>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="section-heading">Community feed</h2>
                <p className="text-xs text-muted">Latest developer posts and resources</p>
              </div>
              <Link to="/community" className="link inline-flex items-center gap-1 text-xs">View full feed <ArrowRight size={13} /></Link>
            </div>

            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <Tabs items={feedTabs} value={activeTab} onChange={(value) => setParam("tab", value === "all" ? "" : value)} />
              {activeTag && (
                <button type="button" onClick={() => setParam("tag", "")} className="chip chip-active">#{activeTag} ×</button>
              )}
            </div>

            {trendingTags.length > 0 && (
              <div className="mb-4 flex flex-wrap items-center gap-1.5">
                <span className="mr-1 text-xs font-semibold text-muted">Filter:</span>
                <TagList tags={trendingTags.slice(0, 6).map((item) => item.tag)} onSelect={(tag) => setParam("tag", tag === activeTag ? "" : tag)} activeTag={activeTag} />
              </div>
            )}

            <PostFeedList
              posts={feed.items}
              loading={feed.loading}
              error={feed.error}
              onRetry={feed.refresh}
              refresh={feed.refresh}
              onPostUpdate={feed.updatePost}
              onPostDelete={feed.removePost}
              emptyTitle={activeTag ? `No posts tagged #${activeTag}` : "The feed is quiet"}
              emptyDescription={activeTag ? "Try another technology or clear the tag filter." : "Publish the first post or switch to another feed filter."}
              emptyAction={<ButtonLink to="/create" variant="primary" className="mt-2">Create a post</ButtonLink>}
            />
          </section>

          <SectionCard
            title="Trending discussions"
            action={<Link to="/community?tab=trending" className="link text-xs">See all</Link>}
          >
            {overview.loading ? (
              <div className="space-y-3">
                {[0, 1, 2].map((item) => <div key={item} className="skeleton h-14 w-full" />)}
              </div>
            ) : discussions.length ? (
              <div className="space-y-2">
                {discussions.slice(0, 4).map((post) => (
                  <Link key={post._id} to={`/post/${post._id}`} className="group flex items-start gap-3 rounded-xl border border-line bg-surface2 p-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surface text-brand"><MessageSquare size={15} /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-ink group-hover:text-brand">{post.title || truncate(post.content, 80)}</span>
                      <span className="mt-1 flex items-center gap-3 text-xs text-muted">
                        <span className="inline-flex items-center gap-1"><MessageSquare size={12} /> {formatCount(post.comments?.length)}</span>
                        <span className="inline-flex items-center gap-1"><Heart size={12} /> {formatCount(post.likes?.length)}</span>
                      </span>
                    </span>
                    <ArrowRight size={14} className="mt-1 shrink-0 text-faint" />
                  </Link>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted">Discussions with the most replies will appear here.</p>
            )}
          </SectionCard>

          <section className="panel flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brandsoft text-brand"><Sparkles size={18} /></span>
              <div>
                <p className="text-sm font-bold text-ink">Keep building in public</p>
                <p className="text-xs text-muted">Share a small win, a lesson learned, or a useful resource.</p>
              </div>
            </div>
            <ButtonLink to="/create" variant="primary">Create a post</ButtonLink>
          </section>
        </div>

        <RightRail className="hidden xl:block" />
      </div>
    </div>
  );
}
