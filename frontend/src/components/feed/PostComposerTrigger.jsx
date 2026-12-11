import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import { CircleHelp, Code2, Link2, PenLine } from "lucide-react";
import Avatar from "../ui/Avatar";

const actions = [
  { to: "/create", label: "Post", icon: PenLine },
  { to: "/create?kind=resource", label: "Resource", icon: Link2 },
  { to: "/questions/ask", label: "Question", icon: CircleHelp },
];

export default function PostComposerTrigger() {
  const user = useSelector((state) => state.user.user);

  return (
    <section className="panel p-4 sm:p-5" aria-label="Create content">
      <div className="flex items-center gap-3">
        <Avatar src={user?.avatar} name={user?.name} size={42} />
        <Link
          to="/create"
          className="flex min-h-11 flex-1 items-center rounded-xl border border-line bg-surface2 px-4 text-sm text-muted transition-colors hover:border-brandborder hover:bg-surface"
        >
          Share an idea, snippet, or project update…
        </Link>
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
        <p className="inline-flex items-center gap-1.5 text-xs text-muted">
          <Code2 size={14} /> Markdown and syntax-highlighted code supported
        </p>
        <div className="flex flex-wrap gap-1.5">
          {actions.map((action) => (
            <Link key={action.to} to={action.to} className="chip">
              <action.icon size={13} /> {action.label}
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
