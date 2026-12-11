import { Link } from "react-router-dom";
import Logo from "../ui/Logo";

const links = [
  { to: "/community", label: "Community" },
  { to: "/explore", label: "Explore" },
  { to: "/questions", label: "Questions" },
  { to: "/projects", label: "Projects" },
  { to: "/help", label: "Help" },
];

export default function Footer() {
  return (
    <footer className="app-footer mt-8">
      <div className="mx-auto flex max-w-1440 flex-col gap-4 px-6 py-8 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Logo compact />
          <p className="text-xs text-muted">Build in public, learn in the open, and ship together.</p>
        </div>
        <nav className="flex flex-wrap gap-x-5 gap-y-2 text-xs font-semibold text-muted" aria-label="Footer">
          {links.map((link) => (
            <Link key={link.to} to={link.to} className="hover:text-brand">{link.label}</Link>
          ))}
          <span>© {new Date().getFullYear()} DevHub</span>
        </nav>
      </div>
    </footer>
  );
}
