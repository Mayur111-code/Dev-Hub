import { Code2, FolderGit2, MessagesSquare, ShieldCheck } from "lucide-react";
import Logo from "../ui/Logo";
import ThemeToggle from "./ThemeToggle";

const highlights = [
  { icon: MessagesSquare, title: "Technical conversations", text: "Share posts, ask focused questions, and discuss real implementation details." },
  { icon: FolderGit2, title: "Work that speaks for you", text: "Publish projects, link repositories, and build a portfolio around what you ship." },
  { icon: Code2, title: "A developer-first feed", text: "Markdown, syntax-highlighted code, technology tags, and resources in one place." },
];

export default function AuthShell({ children }) {
  return (
    <div className="auth-shell">
      <aside className="auth-aside">
        <div className="relative z-10">
          <Logo />
          <div className="mt-16 max-w-lg">
            <p className="eyebrow">Developer community</p>
            <h1 className="mt-4 max-w-md text-3xl font-bold tracking-[-0.035em] text-ink sm:text-4xl">
              A better place to build your developer identity.
            </h1>
            <p className="mt-4 max-w-md text-sm leading-7 text-muted">
              DevHub brings posts, questions, projects, and people into one focused professional workspace.
            </p>
          </div>
          <div className="relative z-10 mt-12 grid max-w-lg gap-4">
            {highlights.map((item) => (
              <div key={item.title} className="flex gap-3 rounded-card border border-line bg-surface p-4 shadow-sm">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brandsoft text-brand">
                  <item.icon size={18} />
                </span>
                <div>
                  <h2 className="text-sm font-bold text-ink">{item.title}</h2>
                  <p className="mt-0.5 text-xs leading-5 text-muted">{item.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
        <p className="relative z-10 flex items-center gap-2 text-xs text-muted">
          <ShieldCheck size={15} /> JWT-secured sessions. Your credentials are never stored in plain text.
        </p>
      </aside>

      <main className="auth-card relative">
        <div className="absolute right-5 top-5 sm:right-8 sm:top-8">
          <ThemeToggle />
        </div>
        <div className="auth-card-inner">
          <div className="mb-8 lg:hidden"><Logo /></div>
          {children}
        </div>
      </main>
    </div>
  );
}
