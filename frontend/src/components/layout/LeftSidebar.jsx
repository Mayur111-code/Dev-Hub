import { Link, useLocation } from "react-router-dom";
import {
  Bookmark,
  CircleHelp,
  Compass,
  FolderGit2,
  Hash,
  Home,
  Rss,
  UserRound,
  Users,
} from "lucide-react";
import { cx } from "../../utils/cx";
import { LogoMark } from "../ui/Logo";

const links = [
  { to: "/", label: "Home", icon: Home },
  { to: "/community", label: "Feed", icon: Rss },
  { to: "/explore?tab=developers", label: "Explore Developers", icon: UserRound },
  { to: "/questions", label: "Questions & Answers", icon: CircleHelp },
  { to: "/projects", label: "Projects", icon: FolderGit2 },
  { to: "/saved", label: "Bookmarks", icon: Bookmark },
  { to: "/explore?tab=topics", label: "Topics / Tags", icon: Hash },
  { to: "/community?tab=following", label: "Following", icon: Users },
];

export default function LeftSidebar({ className = "" }) {
  const location = useLocation();
  const current = `${location.pathname}${location.search}`;

  const isActive = (to) => {
    if (to === "/") return location.pathname === "/" && !location.search;
    if (to.includes("?")) return current === to;
    return location.pathname === to || location.pathname.startsWith(`${to}/`);
  };

  return (
    <aside className={cx("space-y-4", className)} aria-label="Community navigation">
      <div className="panel p-4">
        <div className="mb-4 flex items-center gap-2.5 px-1">
          <LogoMark size={30} />
          <div>
            <p className="text-sm font-bold text-ink">Your workspace</p>
            <p className="text-xs text-muted">Navigate DevHub</p>
          </div>
        </div>
        <nav className="space-y-1">
          {links.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className={cx("sidebar-link", isActive(link.to) && "sidebar-link-active")}
            >
              <link.icon size={17} />
              <span className="truncate">{link.label}</span>
            </Link>
          ))}
        </nav>
      </div>

      <div className="panel p-4">
        <p className="section-heading">Community tip</p>
        <p className="mt-2 text-xs leading-5 text-muted">
          Add technology tags to posts and questions so the right developers can find your work.
        </p>
        <Link to="/create" className="link mt-3 inline-block text-xs">Create a tagged post →</Link>
      </div>

      <div className="flex items-center gap-2 px-2 text-xs text-muted">
        <Compass size={14} /> Discover more in <Link to="/explore" className="link">Explore</Link>
      </div>
    </aside>
  );
}
