import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { FolderGit2, LayoutGrid, Plus, Search, SlidersHorizontal, X } from "lucide-react";
import { posts as postsService, projects as projectsService } from "../api/services";
import { usePaginatedQuery } from "../hooks/usePaginatedQuery";
import { useDebouncedValue } from "../hooks/useDebouncedValue";
import { useCachedQuery } from "../hooks/useCachedQuery";
import { Button } from "../components/ui/Button";
import { Field, Input, Select } from "../components/ui/Field";
import PageHeader from "../components/ui/PageHeader";
import Tabs from "../components/ui/Tabs";
import { EmptyState, ErrorState, LoadingState } from "../components/ui/States";
import LoadMore from "../components/ui/LoadMore";
import TagList from "../components/feed/TagList";
import ProjectCard from "../components/cards/ProjectCard";
import CreateProjectModal from "../components/modals/CreateProjectModal";

const tabs = [
  { id: "latest", label: "Latest" },
  { id: "popular", label: "Popular" },
  { id: "collaboration", label: "Open to collaboration", icon: LayoutGrid },
];

export default function Projects() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [term, setTerm] = useState(searchParams.get("q") || "");
  const [createOpen, setCreateOpen] = useState(false);
  const debouncedTerm = useDebouncedValue(term.trim(), 300);
  const tag = searchParams.get("tag") || "";
  const tab = ["latest", "popular", "collaboration"].includes(searchParams.get("tab")) ? searchParams.get("tab") : "latest";
  const status = ["open", "in-progress", "completed"].includes(searchParams.get("status")) ? searchParams.get("status") : "";
  const queryParam = searchParams.get("q") || "";

  useEffect(() => setTerm(queryParam), [queryParam]);

  const params = useMemo(() => {
    const next = { sort: tab === "popular" ? "popular" : "latest", limit: 9 };
    if (tab === "collaboration") next.lookingFor = "true";
    if (status) next.status = status;
    if (tag) next.tag = tag;
    if (debouncedTerm) next.q = debouncedTerm;
    return next;
  }, [debouncedTerm, status, tab, tag]);

  const serialized = JSON.stringify(params);
  const stableParams = useMemo(() => JSON.parse(serialized), [serialized]);

  const query = usePaginatedQuery({
    key: `projects:list:${serialized}`,
    loader: (page) => projectsService.all({ ...stableParams, page }),
    ttl: 60_000,
  });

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

  return (
    <div className="page-container">
      <PageHeader
        eyebrow="Showcase"
        title="Developer projects"
        subtitle="Discover side projects, open source tools, portfolio builds, and teams looking for collaborators."
        actions={<Button variant="primary" onClick={() => setCreateOpen(true)}><Plus size={16} /> Add project</Button>}
      />

      <section className="panel mb-5 p-4">
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_180px_180px_auto]">
          <Field label="Search projects">
            <div className="relative">
              <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
              <Input value={term} onChange={(event) => setTerm(event.target.value)} placeholder="Search by title, description, or technology…" className="pl-9" />
            </div>
          </Field>
          <Field label="Status">
            <Select value={status} onChange={(event) => setParam("status", event.target.value)}>
              <option value="">All statuses</option>
              <option value="open">Open to collaborators</option>
              <option value="in-progress">In progress</option>
              <option value="completed">Completed</option>
            </Select>
          </Field>
          <Field label="Technology">
            <Input value={tag} onChange={(event) => setParam("tag", event.target.value)} placeholder="e.g. React" />
          </Field>
          <div className="flex items-end">
            <Button variant="ghost" onClick={clearFilters} disabled={!term && !tag && !status && tab === "latest"}><X size={15} /> Clear</Button>
          </div>
        </div>
        <Tabs items={tabs} value={tab} onChange={(value) => setParam("tab", value === "latest" ? "" : value)} className="mt-4" />
        {tags.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-1.5 border-t border-line pt-3">
            <span className="mr-1 inline-flex items-center gap-1 text-xs font-semibold text-muted"><SlidersHorizontal size={13} /> Technologies:</span>
            <TagList tags={tags} limit={8} onSelect={(value) => setParam("tag", value === tag ? "" : value)} activeTag={tag} />
          </div>
        )}
      </section>

      {query.loading ? (
        <LoadingState label="Loading projects…" />
      ) : query.error ? (
        <ErrorState onRetry={query.refresh} description="Projects could not be loaded." />
      ) : query.items.length ? (
        <>
          <p className="mb-3 text-xs text-muted">{query.total} {query.total === 1 ? "project" : "projects"} found</p>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {query.items.map((project) => <ProjectCard key={project._id} project={project} />)}
          </div>
          {query.hasMore && <LoadMore onClick={query.loadMore} loading={query.loadingMore} label="Load more projects" />}
        </>
      ) : (
        <EmptyState
          icon={FolderGit2}
          title="No projects match these filters"
          description="Try another technology or publish a project you're proud of."
          action={<Button variant="primary" className="mt-2" onClick={() => setCreateOpen(true)}>Add your project</Button>}
        />
      )}

      <CreateProjectModal open={createOpen} close={() => setCreateOpen(false)} />
    </div>
  );
}
