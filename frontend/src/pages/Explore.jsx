import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  CircleHelp,
  FileText,
  FolderGit2,
  Hash,
  Heart,
  LayoutGrid,
  MessageSquare,
  Search,
  Sparkles,
  TrendingUp,
  Users,
  X,
} from "lucide-react";
import {
  meta,
  posts as postsService,
  projects as projectsService,
  questions as questionsService,
  search as searchService,
  users as usersService,
} from "../api/services";
import { useCachedQuery } from "../hooks/useCachedQuery";
import { useDebouncedValue } from "../hooks/useDebouncedValue";
import { formatCount, getUsername, safeExternalUrl, truncate } from "../utils/format";
import Avatar from "../components/ui/Avatar";
import { Badge } from "../components/ui/Badge";
import { Button, ButtonLink } from "../components/ui/Button";
import { Field, Input } from "../components/ui/Field";
import PageHeader from "../components/ui/PageHeader";
import SectionCard from "../components/ui/SectionCard";
import Tabs from "../components/ui/Tabs";
import { EmptyState, ErrorState, LoadingState } from "../components/ui/States";
import TagList from "../components/feed/TagList";
import FollowButton from "../components/layout/FollowButton";

const tabs = [
  { id: "all", label: "All", icon: LayoutGrid },
  { id: "developers", label: "Developers", icon: Users },
  { id: "posts", label: "Posts", icon: FileText },
  { id: "projects", label: "Projects", icon: FolderGit2 },
  { id: "questions", label: "Questions", icon: CircleHelp },
  { id: "topics", label: "Topics", icon: Hash },
];

function DeveloperCard({ developer }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-line bg-surface p-3">
      <Link to={`/profile/${developer._id}`}><Avatar src={developer.avatar} name={developer.name} size={42} square /></Link>
      <div className="min-w-0 flex-1">
        <Link to={`/profile/${developer._id}`} className="block truncate text-sm font-bold text-ink hover:text-brand">{developer.name}</Link>
        <p className="truncate text-xs text-muted">{developer.headline || getUsername(developer)}</p>
        <div className="mt-1 flex flex-wrap gap-1">{(developer.skills || []).slice(0, 2).map((skill) => <span key={skill} className="tag">{skill}</span>)}</div>
      </div>
      <FollowButton targetId={developer._id} />
    </div>
  );
}

function PostMiniCard({ post }) {
  return (
    <Link to={`/post/${post._id}`} className="block rounded-xl border border-line bg-surface p-4 transition-colors hover:border-brandborder">
      <p className="line-clamp-2 text-sm font-bold text-ink">{post.title || truncate(post.content, 90)}</p>
      <p className="mt-1 line-clamp-2 text-sm text-muted">{truncate(post.content, 130)}</p>
      <div className="mt-3 flex items-center gap-3 text-xs text-muted">
        <span>{post.author?.name || "Developer"}</span>
        <span className="inline-flex items-center gap-1"><Heart size={12} /> {formatCount(post.likes?.length)}</span>
        <span className="inline-flex items-center gap-1"><MessageSquare size={12} /> {formatCount(post.comments?.length)}</span>
      </div>
    </Link>
  );
}

function ProjectMiniCard({ project }) {
  const cover = safeExternalUrl(project.image);
  return (
    <Link to={`/projects/${project._id}`} className="panel panel-hover block overflow-hidden">
      <div className="project-cover h-32">
        {cover ? <img src={cover} alt={project.title} loading="lazy" decoding="async" /> : <div className="cover-pattern h-full w-full" />}
      </div>
      <div className="p-4">
        <p className="truncate text-sm font-bold text-ink">{project.title}</p>
        <p className="mt-1 line-clamp-2 text-xs leading-5 text-muted">{truncate(project.description, 110)}</p>
        <div className="mt-3 flex flex-wrap gap-1">
          {(project.techStack || project.tags || []).slice(0, 3).map((tag) => <span key={tag} className="tag">{tag}</span>)}
        </div>
      </div>
    </Link>
  );
}

function QuestionMiniCard({ question }) {
  return (
    <Link to={`/questions/${question._id}`} className="block rounded-xl border border-line bg-surface p-4 transition-colors hover:border-brandborder">
      <div className="flex items-start justify-between gap-3">
        <p className="line-clamp-2 text-sm font-bold text-ink">{question.title}</p>
        {question.acceptedAnswer && <Badge tone="success">Solved</Badge>}
      </div>
      <p className="mt-1 line-clamp-2 text-xs leading-5 text-muted">{truncate(question.body, 120)}</p>
      <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted">
        <span>{question.answerCount ?? question.answers?.length ?? 0} answers</span>
        <span>·</span>
        <span>{question.voteCount ?? question.votes?.length ?? 0} votes</span>
        <TagList tags={question.tags || []} limit={2} basePath="/questions" className="ml-auto" />
      </div>
    </Link>
  );
}

const renderers = {
  developers: (item) => <DeveloperCard developer={item} />,
  posts: (item) => <PostMiniCard post={item} />,
  projects: (item) => <ProjectMiniCard project={item} />,
  questions: (item) => <QuestionMiniCard question={item} />,
};

export default function Explore() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [term, setTerm] = useState(searchParams.get("q") || "");
  const debouncedTerm = useDebouncedValue(term.trim(), 300);
  const tabParam = searchParams.get("tab") || "all";
  const activeTab = tabs.some((tab) => tab.id === tabParam) ? tabParam : "all";
  const activeTag = searchParams.get("tag") || "";
  const queryParam = searchParams.get("q") || "";

  useEffect(() => setTerm(queryParam), [queryParam]);

  const overview = useCachedQuery("meta:overview", () => meta.overview(), { ttl: 60_000 });
  const hasSearch = Boolean(debouncedTerm || activeTag);
  const resultsKey = `explore:${activeTab}:${debouncedTerm.toLowerCase()}:${activeTag.toLowerCase()}`;

  const resultsQuery = useCachedQuery(
    resultsKey,
    async () => {
      const value = debouncedTerm || activeTag;
      if (activeTab === "developers") return usersService.all({ search: value, page: 1, limit: 12 });
      if (activeTab === "posts") return postsService.feed({ q: debouncedTerm, tag: activeTag, sort: "trending", page: 1, limit: 12 });
      if (activeTab === "projects") return projectsService.all({ q: debouncedTerm, tag: activeTag, page: 1, limit: 12 });
      if (activeTab === "questions") return questionsService.list({ q: debouncedTerm, tag: activeTag, sort: "popular", page: 1, limit: 12 });
      if (activeTab === "topics") return { topics: (overview.data?.trendingTags || []).filter((item) => item.tag.includes(value.toLowerCase())) };
      return searchService.global(value, 20);
    },
    { enabled: hasSearch && activeTab !== "topics", ttl: 30_000 }
  );

  const data = overview.data || {};
  const topics = (data.trendingTags || []).filter((item) => !debouncedTerm || item.tag.includes(debouncedTerm.toLowerCase()));

  const resultGroups = useMemo(() => {
    if (!hasSearch || !resultsQuery.data) return [];
    if (activeTab === "all") {
      return [
        { key: "developers", label: "Developers", items: resultsQuery.data.users || [] },
        { key: "posts", label: "Posts", items: resultsQuery.data.posts || [] },
        { key: "projects", label: "Projects", items: resultsQuery.data.projects || [] },
        { key: "questions", label: "Questions", items: resultsQuery.data.questions || [] },
      ].filter((group) => group.items.length);
    }
    if (activeTab === "topics") return [];
    const payload = resultsQuery.data;
    const items = Array.isArray(payload) ? payload : payload.items || [];
    return [{ key: activeTab, label: tabs.find((tab) => tab.id === activeTab)?.label || "Results", items }];
  }, [activeTab, hasSearch, resultsQuery.data]);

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

  const showSection = (id) => activeTab === "all" || activeTab === id;
  const loading = overview.loading || (hasSearch && activeTab !== "topics" && resultsQuery.loading);
  const error = overview.error || (hasSearch && activeTab !== "topics" && resultsQuery.error);

  return (
    <div className="page-container">
      <PageHeader
        eyebrow="Discovery"
        title="Explore DevHub"
        subtitle="Find developers, technical posts, projects, questions, and the technologies moving the community."
        actions={<ButtonLink to="/create" variant="primary">Share your work</ButtonLink>}
      />

      <section className="panel mb-5 p-4">
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
          <Field label="Search discovery">
            <div className="relative">
              <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
              <Input value={term} onChange={(event) => setTerm(event.target.value)} placeholder="Search people, projects, technologies…" className="pl-9" />
            </div>
          </Field>
          <div className="flex items-end">
            <Button variant="ghost" onClick={clearFilters} disabled={!hasSearch && activeTab === "all"}><X size={15} /> Clear</Button>
          </div>
        </div>
        <Tabs items={tabs} value={activeTab} onChange={(value) => setParam("tab", value === "all" ? "" : value)} className="mt-4" />
        {(data.trendingTags || []).length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-1.5 border-t border-line pt-3">
            <span className="mr-1 inline-flex items-center gap-1 text-xs font-semibold text-muted"><TrendingUp size={13} /> Popular topics:</span>
            <TagList tags={data.trendingTags.slice(0, 8).map((item) => item.tag)} onSelect={(tag) => setParam("tag", tag === activeTag ? "" : tag)} activeTag={activeTag} />
          </div>
        )}
      </section>

      {loading ? (
        <LoadingState label="Loading discovery…" />
      ) : error ? (
        <ErrorState onRetry={() => { overview.refresh(); if (hasSearch) resultsQuery.refresh(); }} description="Discovery content is temporarily unavailable." />
      ) : hasSearch && activeTab !== "topics" ? (
        resultGroups.length ? (
          <div className="space-y-6">
            {resultGroups.map((group) => (
              <SectionCard key={group.key} title={`${group.label} (${group.items.length})`}>
                <div className="grid gap-3 md:grid-cols-2">
                  {group.items.map((item) => <div key={item._id}>{renderers[group.key]?.(item)}</div>)}
                </div>
              </SectionCard>
            ))}
          </div>
        ) : (
          <EmptyState icon={Search} title="No discovery results" description="Try another keyword, topic, or section." />
        )
      ) : (
        <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
          <div className="space-y-5">
            {showSection("developers") && (
              <SectionCard title="Trending developers" action={<Link to="/explore?tab=developers" className="link text-xs">View all</Link>}>
                {(data.popularDevelopers || []).length ? (
                  <div className="grid gap-3 md:grid-cols-2">{data.popularDevelopers.map((developer) => <DeveloperCard key={developer._id} developer={developer} />)}</div>
                ) : <p className="text-sm text-muted">Developer rankings will appear as profiles grow.</p>}
              </SectionCard>
            )}

            {showSection("posts") && (
              <SectionCard title="Popular posts" action={<Link to="/community?sort=trending" className="link text-xs">Open feed</Link>}>
                {(data.popularPosts || []).length ? (
                  <div className="grid gap-3 md:grid-cols-2">{data.popularPosts.map((post) => <PostMiniCard key={post._id} post={post} />)}</div>
                ) : <p className="text-sm text-muted">Popular posts will appear as members publish and react.</p>}
              </SectionCard>
            )}

            {showSection("projects") && (
              <SectionCard title="Featured projects" action={<Link to="/projects" className="link text-xs">All projects</Link>}>
                {(data.featuredProjects || []).length ? (
                  <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{data.featuredProjects.map((project) => <ProjectMiniCard key={project._id} project={project} />)}</div>
                ) : <p className="text-sm text-muted">Projects will appear here once the community publishes them.</p>}
              </SectionCard>
            )}

            {showSection("questions") && (
              <SectionCard title="Active questions" action={<Link to="/questions" className="link text-xs">Open Q&A</Link>}>
                {(data.popularQuestions || []).length ? (
                  <div className="grid gap-3 md:grid-cols-2">{data.popularQuestions.map((question) => <QuestionMiniCard key={question._id} question={question} />)}</div>
                ) : <p className="text-sm text-muted">Technical questions will appear here as members ask them.</p>}
              </SectionCard>
            )}
          </div>

          <aside className="space-y-5">
            {showSection("topics") && (
              <SectionCard title="Recommended topics" action={<Sparkles size={15} className="text-faint" />}>
                {topics.length ? (
                  <div className="space-y-2">
                    {topics.map((item) => (
                      <Link key={item.tag} to={`/community?tag=${encodeURIComponent(item.tag)}`} className="flex items-center justify-between rounded-xl border border-line bg-surface2 px-3 py-2.5">
                        <span className="text-sm font-semibold text-ink">#{item.tag}</span>
                        <span className="text-xs text-muted">{formatCount(item.count)} mentions</span>
                      </Link>
                    ))}
                  </div>
                ) : <p className="text-sm text-muted">Topics will appear as tags are used.</p>}
              </SectionCard>
            )}

            {showSection("developers") && (
              <SectionCard title="New community members">
                {(data.newMembers || []).length ? (
                  <div className="space-y-3">{data.newMembers.map((member) => (
                    <div key={member._id} className="rail-row">
                      <Link to={`/profile/${member._id}`}><Avatar src={member.avatar} name={member.name} size={34} /></Link>
                      <div className="min-w-0 flex-1">
                        <Link to={`/profile/${member._id}`} className="block truncate text-sm font-semibold text-ink hover:text-brand">{member.name}</Link>
                        <p className="truncate text-xs text-muted">{member.headline || getUsername(member)}</p>
                      </div>
                      <FollowButton targetId={member._id} />
                    </div>
                  ))}</div>
                ) : <p className="text-sm text-muted">New members will appear here.</p>}
              </SectionCard>
            )}

            <SectionCard title="Community snapshot">
              <div className="grid grid-cols-2 gap-2">
                {[
                  ["Developers", data.stats?.developers],
                  ["Posts", data.stats?.posts],
                  ["Projects", data.stats?.projects],
                  ["Answers", data.stats?.answers],
                ].map(([label, value]) => (
                  <div key={label} className="rounded-xl border border-line bg-surface2 p-3">
                    <p className="text-xs text-muted">{label}</p>
                    <p className="mt-1 text-lg font-bold text-ink">{formatCount(value)}</p>
                  </div>
                ))}
              </div>
            </SectionCard>
          </aside>
        </div>
      )}
    </div>
  );
}
