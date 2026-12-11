import { useEffect, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { CircleHelp, Compass, FolderGit2, Home, Plus, Search, Users } from "lucide-react";
import { cx } from "../../utils/cx";
import { ButtonLink, IconButton } from "../ui/Button";
import Logo from "../ui/Logo";
import GlobalSearch from "./GlobalSearch";
import NotificationBell from "./NotificationBell";
import ProfileMenu from "./ProfileMenu";
import ThemeToggle from "./ThemeToggle";

export const mainNavItems = [
  { to: "/", label: "Home", icon: Home, end: true },
  { to: "/community", label: "Community", icon: Users },
  { to: "/explore", label: "Explore", icon: Compass },
  { to: "/questions", label: "Questions", icon: CircleHelp },
  { to: "/projects", label: "Projects", icon: FolderGit2 },
];

export default function Navbar() {
  const location = useLocation();
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  useEffect(() => setMobileSearchOpen(false), [location.pathname, location.search]);

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <div className="flex min-w-0 items-center gap-3">
          <Logo compact className="lg:hidden" />
          <Logo className="hidden lg:inline-flex" />
          <nav className="hidden items-center gap-0.5 xl:flex" aria-label="Main navigation">
            {mainNavItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) => cx("nav-link", isActive && "nav-link-active")}
              >
                <item.icon size={15} />
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="hidden min-w-0 sm:block">
          <GlobalSearch />
        </div>
        <div className="min-w-0 sm:hidden" />

        <div className="flex items-center justify-end gap-1 sm:gap-2">
          <IconButton
            label="Open search"
            className="sm:hidden"
            onClick={() => setMobileSearchOpen((value) => !value)}
            aria-expanded={mobileSearchOpen}
          >
            <Search size={18} />
          </IconButton>
          <NotificationBell />
          <ThemeToggle className="hidden md:inline-flex" />
          <ButtonLink to="/create" variant="primary" size="sm" className="px-2.5 sm:px-3" title="Create post">
            <Plus size={16} />
            <span className="hidden sm:inline">Create Post</span>
          </ButtonLink>
          <ProfileMenu />
        </div>
      </div>

      {mobileSearchOpen && (
        <div className="absolute left-0 right-0 top-full border-b border-line bg-surface p-3 shadow-card sm:hidden">
          <GlobalSearch autoFocus />
        </div>
      )}
    </header>
  );
}
