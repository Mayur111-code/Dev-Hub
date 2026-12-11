import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { CircleHelp, Plus, Search, SlidersHorizontal, X } from "lucide-react";
import { posts as postsService, questions as questionsService } from "../api/services";
import { usePaginatedQuery } from "../hooks/usePaginatedQuery";
import { useDebouncedValue } from "../hooks/useDebouncedValue";
import { useCachedQuery } from "../hooks/useCachedQuery";
import { Button, ButtonLink } from "../components/ui/Button";
import { Field, Input, Select } from "../components/ui/Field";
import PageHeader from "../components/ui/PageHeader";
import TagList from "../components/feed/TagList";
import Tabs from "../components/ui/Tabs";
import { EmptyState, ErrorState, LoadingState } from "../components/ui/States";
import LoadMore from "../components/ui/LoadMore";
import QuestionCard from "../components/cards/QuestionCard";

const statusTabs = [
  { id: "all", label: "All questions" },
  { id: "unanswered", label: "Unanswered", icon: CircleHelp },
  { id: "solved", label: "Solved" },
];

export default function Questions() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [term, setTerm] = useState(searchParams.get("q") || "");
  const debouncedTerm = useDebouncedValue(term.trim(), 300);
  const tag = searchParams.get("tag") || "";
  const status = ["unanswered", "solved"].includes(searchParams.get("status")) ? searchParams.get("status") : "all";
  const sort = ["latest", "popular", "most_answered", "unanswered"].includes(searchParams.get("sort")) ? searchParams.get("sort") : "latest";
  const queryParam = searchParams.get("q") || "";

  useEffect(() => setTerm(queryParam), [queryParam]);

  const params = useMemo(() => {
    const next = { sort, page: 1, limit: 10 };
    if (status !== "all") next.status = status;
    if (tag) next.tag = tag;
    if (debouncedTerm) next.q = debouncedTerm;
    return next;
  }, [debouncedTerm, sort, status, tag]);

  const serialized = JSON.stringify(params);
  const stableParams = useMemo(() => JSON.parse(serialized), [serialized]);

  const query = usePaginatedQuery({
    key: `questions:list:${serialized}`,
    loader: (page) => questionsService.list({ ...stableParams, page }),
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
        eyebrow="Questions & Answers"
        title="Developer questions"
        subtitle="Ask focused technical questions, share precise answers, and accept the solution that worked."
        actions={<ButtonLink to="/questions/ask" variant="primary"><Plus size={16} /> Ask a question</ButtonLink>}
      />

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0">
          <section className="panel mb-5 p-4">
            <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_180px_auto]">
              <Field label="Search questions">
                <div className="relative">
                  <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
                  <Input value={term} onChange={(event) => setTerm(event.target.value)} placeholder="Search by title, problem, or tag…" className="pl-9" />
                </div>
              </Field>
              <Field label="Sort by">
                <Select value={sort} onChange={(event) => setParam("sort", event.target.value)}>
                  <option value="latest">Latest</option>
                  <option value="popular">Most popular</option>
                  <option value="most_answered">Most answered</option>
                  <option value="unanswered">Unanswered first</option>
                </Select>
              </Field>
              <div className="flex items-end">
                <Button variant="ghost" onClick={clearFilters} disabled={!term && !tag && status === "all" && sort === "latest"}>
                  <X size={15} /> Clear
                </Button>
              </div>
            </div>
            <Tabs items={statusTabs} value={status} onChange={(value) => setParam("status", value === "all" ? "" : value)} className="mt-4" />
            {tag && <div className="mt-3 flex items-center gap-2"><span className="text-xs text-muted">Tag:</span><button type="button" onClick={() => setParam("tag", "")} className="chip chip-active">#{tag} ×</button></div>}
          </section>

          {query.loading ? (
            <LoadingState label="Loading questions…" />
          ) : query.error ? (
            <ErrorState onRetry={query.refresh} description="Questions could not be loaded." />
          ) : query.items.length ? (
            <>
              <p className="mb-3 text-xs text-muted">{query.total} {query.total === 1 ? "question" : "questions"} found</p>
              <div className="space-y-3">
                {query.items.map((question) => <QuestionCard key={question._id} question={question} />)}
              </div>
              {query.hasMore && <LoadMore onClick={query.loadMore} loading={query.loadingMore} label="Load more questions" />}
            </>
          ) : (
            <EmptyState
              icon={CircleHelp}
              title="No questions found"
              description="Adjust the filters or ask the community about the problem you're working through."
              action={<ButtonLink to="/questions/ask" variant="primary" className="mt-2">Ask a question</ButtonLink>}
            />
          )}
        </div>

        <aside className="space-y-4">
          <section className="panel p-4">
            <h2 className="section-heading flex items-center gap-2"><SlidersHorizontal size={15} /> Browse topics</h2>
            <div className="mt-3"><TagList tags={tags} limit={12} onSelect={(value) => setParam("tag", value === tag ? "" : value)} activeTag={tag} /></div>
            {!tags.length && <p className="mt-3 text-sm text-muted">Question tags will appear as members ask questions.</p>}
          </section>

          <section className="panel p-4">
            <h2 className="section-heading">How Q&A works</h2>
            <ol className="mt-3 space-y-3 text-sm text-muted">
              {[
                "Describe the problem, what you expected, and what you tried.",
                "Add specific technology tags so the right developers see it.",
                "Upvote useful questions and answers.",
                "Accept the answer that solved your issue.",
              ].map((tip, index) => (
                <li key={tip} className="flex gap-2.5">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-brandsoft text-[0.68rem] font-bold text-brand">{index + 1}</span>
                  {tip}
                </li>
              ))}
            </ol>
            <ButtonLink to="/questions/ask" variant="primary" className="btn-block mt-4">Ask the community</ButtonLink>
          </section>
        </aside>
      </div>
    </div>
  );
}
