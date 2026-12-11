import { Link } from "react-router-dom";
import { ArrowUpRight, Heart, MessageSquare, Sparkles, TrendingUp, Users } from "lucide-react";
import { meta } from "../../api/services";
import { useCachedQuery } from "../../hooks/useCachedQuery";
import { cx } from "../../utils/cx";
import { formatCount, getUsername, truncate } from "../../utils/format";
import Avatar from "../ui/Avatar";
import { Tag } from "../ui/Badge";
import { ErrorState, LoadingState } from "../ui/States";
import SectionCard from "../ui/SectionCard";
import FollowButton from "./FollowButton";

function DeveloperRow({ developer }) {
  return (
    <div className="rail-row">
      <Link to={`/profile/${developer._id}`} className="shrink-0">
        <Avatar src={developer.avatar} name={developer.name} size={34} square />
      </Link>
      <div className="min-w-0 flex-1">
        <Link to={`/profile/${developer._id}`} className="block truncate text-sm font-semibold text-ink hover:text-brand">
          {developer.name}
        </Link>
        <p className="truncate text-xs text-muted">
          {developer.headline || getUsername(developer) || "Developer"}
        </p>
      </div>
      <FollowButton targetId={developer._id} />
    </div>
  );
}

function Stat({ label, value, icon: Icon }) {
  return (
    <div className="rounded-xl border border-line bg-surface2 p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs text-muted">{label}</span>
        {Icon && <Icon size={14} className="text-faint" />}
      </div>
      <p className="mt-1 text-lg font-bold text-ink">{formatCount(value)}</p>
    </div>
  );
}

export default function RightRail({ className = "" }) {
  const { data, loading, error, refresh } = useCachedQuery("meta:overview", () => meta.overview(), {
    ttl: 60_000,
  });

  if (loading) {
    return (
      <aside className={cx("space-y-4", className)} aria-label="Community insights">
        <div className="panel"><LoadingState label="Loading insights…" /></div>
      </aside>
    );
  }

  if (error) {
    return (
      <aside className={cx("space-y-4", className)} aria-label="Community insights">
        <ErrorState onRetry={refresh} description="Community insights are temporarily unavailable." />
      </aside>
    );
  }

  const stats = data?.stats || {};
  const tags = data?.trendingTags || [];
  const popularDevelopers = data?.popularDevelopers || [];
  const suggestedDevelopers = data?.suggestedDevelopers || [];
  const discussions = data?.popularDiscussions || [];

  return (
    <aside className={cx("space-y-4", className)} aria-label="Community insights">
      <SectionCard title="Community statistics">
        <div className="grid grid-cols-2 gap-2.5">
          <Stat label="Developers" value={stats.developers} icon={Users} />
          <Stat label="Posts" value={stats.posts} icon={MessageSquare} />
          <Stat label="Projects" value={stats.projects} icon={Sparkles} />
          <Stat label="Answers" value={stats.answers} icon={TrendingUp} />
        </div>
      </SectionCard>

      <SectionCard title="Trending technologies" action={<TrendingUp size={16} className="text-faint" />}>
        {tags.length ? (
          <div className="flex flex-wrap gap-1.5">
            {tags.map((item) => (
              <Tag key={item.tag} tag={item.tag} to={`/community?tag=${encodeURIComponent(item.tag)}`} />
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted">Tags will appear as the community publishes work.</p>
        )}
      </SectionCard>

      <SectionCard title="Popular developers">
        {popularDevelopers.length ? (
          <div className="rail-list">
            {popularDevelopers.map((developer) => <DeveloperRow key={developer._id} developer={developer} />)}
          </div>
        ) : (
          <p className="text-sm text-muted">No developer rankings yet.</p>
        )}
      </SectionCard>

      <SectionCard title="Recommended to follow">
        {suggestedDevelopers.length ? (
          <div className="rail-list">
            {suggestedDevelopers.map((developer) => <DeveloperRow key={developer._id} developer={developer} />)}
          </div>
        ) : (
          <p className="text-sm text-muted">You're connected with everyone here for now.</p>
        )}
      </SectionCard>

      <SectionCard title="Popular discussions">
        {discussions.length ? (
          <div className="space-y-3">
            {discussions.map((post) => (
              <Link key={post._id} to={`/post/${post._id}`} className="group block rounded-xl border border-line bg-surface2 p-3">
                <div className="flex items-start justify-between gap-2">
                  <p className="line-clamp-2 text-sm font-semibold text-ink group-hover:text-brand">
                    {post.title || truncate(post.content, 72)}
                  </p>
                  <ArrowUpRight size={14} className="mt-0.5 shrink-0 text-faint" />
                </div>
                <div className="mt-2 flex items-center gap-3 text-xs text-muted">
                  <span className="inline-flex items-center gap-1"><Heart size={12} /> {post.likes?.length || 0}</span>
                  <span className="inline-flex items-center gap-1"><MessageSquare size={12} /> {post.comments?.length || 0}</span>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted">Discussions will show up once members start commenting.</p>
        )}
      </SectionCard>
    </aside>
  );
}
