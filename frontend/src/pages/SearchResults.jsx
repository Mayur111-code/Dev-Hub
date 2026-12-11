import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  CircleHelp,
  FileText,
  FolderGit2,
  LayoutGrid,
  Search,
  Users,
} from "lucide-react";
import { search as searchService } from "../api/services";
import { useCachedQuery } from "../hooks/useCachedQuery";
import { useDebouncedValue } from "../hooks/useDebouncedValue";
import { formatCount, getUsername, truncate } from "../utils/format";
import Avatar from "../components/ui/Avatar";
import { Button, ButtonLink } from "../components/ui/Button";
import { Field, Input } from "../components/ui/Field";
import PageHeader from "../components/ui/PageHeader";
import Tabs from "../components/ui/Tabs";
import { EmptyState, ErrorState, LoadingState } from "../components/ui/States";
import TagList from "../components/feed/TagList";
import FollowButton from "../components/layout/FollowButton";

const groupConfig = [
  { key: "users", label: "Developers", icon: Users },
  { key: "posts", label: "Posts", icon: FileText },
  { key: "projects", label: "Projects", icon: FolderGit2 },
  { key: "questions", label: "Questions", icon: CircleHelp },
];

function DeveloperResult({ user }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-line bg-surface p-3">
      <Link to={`/profile/${user._id}`}><Avatar src={user.avatar} name={user.name} size={42} square /></Link>
      <div className="min-w-0 flex-1">
        <Link to={`/profile/${user._id}`} className="block truncate text-sm font-bold text-ink hover:text-brand">{user.name}</Link>
        <p className="truncate text-xs text-muted">{user.headline || getUsername(user) || "Developer"}</p>
        <div className="mt-1 flex flex-wrap gap-1">
          {(user.skills || []).slice(0, 3).map((skill) => <span key={skill} className="tag">{skill}</span>)}
        </div>
      </div>
      <FollowButton targetId={user._id} />
    </div>
  );
}

function PostResult({ post }) {
  return (
    <Link to={`/post/${post._id}`} className="block rounded-xl border border-line bg-surface p-4 transition-colors hover:border-brandborder">
      <p className="text-sm font-bold text-ink">{post.title || truncate(post.content, 90)}</p>
      <p className="mt-1 text-sm leading-6 text-muted">{truncate(post.content, 160)}</p>
      <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted">
        <span>{post.author?.name || "Community member"}</span>
        <span>·</span>
        <span>{formatCount(post.likes?.length)} likes</span>
        <TagList tags={post.tags || []} limit={3} basePath="/community" className="ml-auto" />
      </div>
    </Link>
  );
}

function ProjectResult({ project }) {
  return (
    <Link to={`/projects/${project._id}`} className="block rounded-xl border border-line bg-surface p-4 transition-colors hover:border-brandborder">
      <p className="text-sm font-bold text-ink">{project.title}</p>
      <p className="mt-1 text-sm leading-6 text-muted">{truncate(project.description, 150)}</p>
      <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted">
        <span>by {project.owner?.name || "a developer"}</span>
        <TagList tags={project.techStack?.length ? project.techStack : project.tags || []} limit={3} basePath="/projects" className="ml-auto" />
      </div>
    </Link>
  );
}

function QuestionResult({ question }) {
  return (
    <Link to={`/questions/${question._id}`} className="block rounded-xl border border-line bg-surface p-4 transition-colors hover:border-brandborder">
      <p className="text-sm font-bold text-ink">{question.title}</p>
      <p className="mt-1 text-sm leading-6 text-muted">{truncate(question.body, 150)}</p>
      <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted">
        <span>{question.answers?.length || 0} answers</span>
        <span>·</span>
        <span>{question.votes?.length || 0} votes</span>
        <TagList tags={question.tags || []} limit={3} basePath="/questions" className="ml-auto" />
      </div>
    </Link>
  );
}

const renderers = {
  users: DeveloperResult,
  posts: PostResult,
  projects: ProjectResult,
  questions: QuestionResult,
};

export default function SearchResults() {
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get("q") || "";
  const [term, setTerm] = useState(query);
  const [tab, setTab] = useState("all");
  const debouncedQuery = useDebouncedValue(query.trim(), 250);
  const enabled = debouncedQuery.length >= 2;

  useEffect(() => setTerm(query), [query]);
  useEffect(() => setTab("all"), [query]);

  const { data, loading, error, refresh } = useCachedQuery(
    `search:page:${debouncedQuery.toLowerCase()}`,
    () => searchService.global(debouncedQuery, 20),
    { enabled, ttl: 30_000 }
  );

  const groups = useMemo(
    () => groupConfig.map((group) => ({ ...group, items: data?.[group.key] || [] })),
    [data]
  );
  const total = groups.reduce((sum, group) => sum + group.items.length, 0);
  const visibleGroups = tab === "all" ? groups : groups.filter((group) => group.key === tab);

  const tabs = [
    { id: "all", label: `All (${total})`, icon: LayoutGrid },
    ...groups.map((group) => ({ id: group.key, label: `${group.label} (${group.items.length})`, icon: group.icon })),
  ];

  const submit = (event) => {
    event.preventDefault();
    if (term.trim().length >= 2) setSearchParams({ q: term.trim() });
  };

  return (
    <div className="page-container-narrow">
      <PageHeader eyebrow="Discovery" title="Search results" subtitle={query ? `Results for “${query}”` : "Find developers, posts, projects, and questions."} />

      <form onSubmit={submit} className="panel mb-5 flex flex-col gap-3 p-4 sm:flex-row sm:items-end">
        <Field label="Search DevHub" className="flex-1">
          <div className="relative">
            <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
            <Input
              value={term}
              onChange={(event) => setTerm(event.target.value)}
              placeholder="Try react, mongodb, accessibility…"
              className="pl-9"
              aria-label="Search query"
            />
          </div>
        </Field>
        <Button type="submit" variant="primary" disabled={term.trim().length < 2}>Search</Button>
      </form>

      {!enabled ? (
        <EmptyState
          icon={Search}
          title="Start with a keyword"
          description="Enter at least two characters to search across the DevHub community."
        />
      ) : loading ? (
        <LoadingState label="Searching DevHub…" />
      ) : error ? (
        <ErrorState onRetry={refresh} description="Search is temporarily unavailable." />
      ) : total === 0 ? (
        <EmptyState
          icon={Search}
          title="No results found"
          description="Try a different keyword, technology, or developer name."
          action={<ButtonLink to="/explore" variant="secondary" className="mt-2">Explore community</ButtonLink>}
        />
      ) : (
        <>
          <Tabs items={tabs} value={tab} onChange={setTab} className="mb-5" />
          <div className="space-y-6">
            {visibleGroups.filter((group) => group.items.length > 0).map((group) => {
              const Renderer = renderers[group.key];
              return (
                <section key={group.key}>
                  <div className="mb-3 flex items-center gap-2">
                    <group.icon size={16} className="text-brand" />
                    <h2 className="section-heading">{group.label}</h2>
                    <span className="text-xs text-muted">({group.items.length})</span>
                  </div>
                  <div className="grid gap-3">
                    {group.items.map((item) => <Renderer key={item._id} {...{ [group.key === "users" ? "user" : group.key === "posts" ? "post" : group.key === "projects" ? "project" : "question"]: item }} />)}
                  </div>
                </section>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
