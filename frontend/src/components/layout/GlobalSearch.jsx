import { useCallback, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { CircleHelp, FileText, FolderGit2, Search, UserRound } from "lucide-react";
import { search as searchService } from "../../api/services";
import { useCachedQuery } from "../../hooks/useCachedQuery";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";
import { useOutsideClick } from "../../hooks/useOutsideClick";
import { cx } from "../../utils/cx";
import { truncate } from "../../utils/format";
import Avatar from "../ui/Avatar";
import Spinner from "../ui/Spinner";

const groupConfig = [
  { key: "users", label: "Developers", icon: UserRound },
  { key: "posts", label: "Posts", icon: FileText },
  { key: "projects", label: "Projects", icon: FolderGit2 },
  { key: "questions", label: "Questions", icon: CircleHelp },
];

export default function GlobalSearch({ className = "" }) {
  const navigate = useNavigate();
  const containerRef = useRef(null);
  const [term, setTerm] = useState("");
  const [open, setOpen] = useState(false);
  const debounced = useDebouncedValue(term.trim(), 300);
  const enabled = debounced.length >= 2;

  const close = useCallback(() => setOpen(false), []);
  useOutsideClick(containerRef, close, open);

  const { data, loading } = useCachedQuery(
    `search:global:${debounced.toLowerCase()}`,
    () => searchService.global(debounced, 5),
    { enabled, ttl: 30_000 }
  );

  const groups = groupConfig
    .map((group) => ({ ...group, items: data?.[group.key] || [] }))
    .filter((group) => group.items.length > 0);
  const hasResults = groups.length > 0;

  const resultHref = (groupKey, item) => {
    if (groupKey === "users") return `/profile/${item._id}`;
    if (groupKey === "posts") return `/post/${item._id}`;
    if (groupKey === "projects") return `/projects/${item._id}`;
    return `/questions/${item._id}`;
  };

  const resultTitle = (groupKey, item) => {
    if (groupKey === "users") return item.name;
    if (groupKey === "posts") return item.title || truncate(item.content, 60);
    return item.title;
  };

  const resultMeta = (groupKey, item) => {
    if (groupKey === "users") return item.headline || (item.skills || []).slice(0, 2).join(" · ");
    if (groupKey === "posts") return truncate(item.content, 70);
    if (groupKey === "projects") return truncate(item.description, 70);
    return `${item.answerCount ?? item.answers?.length ?? 0} answers`;
  };

  const submit = (event) => {
    event.preventDefault();
    if (term.trim().length < 2) return;
    setOpen(false);
    navigate(`/search?q=${encodeURIComponent(term.trim())}`);
  };

  return (
    <div ref={containerRef} className={cx("relative w-full", className)}>
      <form onSubmit={submit} role="search">
        <Search size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-faint" />
        <input
          type="search"
          value={term}
          onChange={(event) => {
            setTerm(event.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(event) => event.key === "Escape" && close()}
          placeholder="Search developers, posts, projects…"
          aria-label="Search DevHub"
          className="input h-10 rounded-xl bg-surface2 pl-10 pr-12"
        />
        <kbd className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 sm:inline-flex">/</kbd>
      </form>

      {open && term.trim().length >= 2 && (
        <div className="search-panel scrollbar-thin" role="listbox" aria-label="Search results">
          {loading && !hasResults && (
            <div className="flex items-center gap-2 px-4 py-5 text-sm text-muted">
              <Spinner size={16} /> Searching DevHub…
            </div>
          )}

          {!loading && !hasResults && (
            <div className="px-4 py-7 text-center">
              <p className="text-sm font-semibold text-ink">No matches yet</p>
              <p className="mt-1 text-xs text-muted">Try a technology, developer name, or keyword.</p>
            </div>
          )}

          {groups.map((group) => (
            <div key={group.key}>
              <p className="search-group-title flex items-center gap-2">
                <group.icon size={12} /> {group.label}
              </p>
              {group.items.map((item) => (
                <Link
                  key={item._id}
                  to={resultHref(group.key, item)}
                  onClick={close}
                  className="search-result"
                  role="option"
                  aria-selected="false"
                >
                  {group.key === "users" ? (
                    <Avatar src={item.avatar} name={item.name} size={30} />
                  ) : (
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surface2 text-muted">
                      <group.icon size={15} />
                    </span>
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold text-ink">{resultTitle(group.key, item)}</span>
                    <span className="block truncate text-xs text-muted">{resultMeta(group.key, item)}</span>
                  </span>
                </Link>
              ))}
            </div>
          ))}

          <div className="border-t border-line p-2">
            <Link
              to={`/search?q=${encodeURIComponent(term.trim())}`}
              onClick={close}
              className="dropdown-item justify-center text-brand"
            >
              View all results
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
