import { NavLink } from "react-router-dom";
import { CircleHelp, Compass, FolderGit2, Home, Users } from "lucide-react";
import { cx } from "../../utils/cx";

const items = [
  { to: "/", label: "Home", icon: Home, end: true },
  { to: "/community", label: "Feed", icon: Users },
  { to: "/explore", label: "Explore", icon: Compass },
  { to: "/questions", label: "Q&A", icon: CircleHelp },
  { to: "/projects", label: "Projects", icon: FolderGit2 },
];

export default function MobileNav() {
  return (
    <nav className="mobile-bottom-nav md:hidden" aria-label="Mobile navigation">
      {items.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          className={({ isActive }) => cx("mobile-nav-link", isActive && "mobile-nav-link-active")}
        >
          <item.icon size={19} />
          <span>{item.label}</span>
        </NavLink>
      ))}
    </nav>
  );
}
