import { Link } from "react-router-dom";
import { BookOpen, CircleHelp, FolderGit2, Mail, MessageSquare, ShieldCheck } from "lucide-react";
import { ButtonLink } from "../components/ui/Button";
import PageHeader from "../components/ui/PageHeader";
import SectionCard from "../components/ui/SectionCard";

const faqs = [
  {
    question: "How do I share a technical post?",
    answer: "Open Create Post, write in Markdown, add technology tags, and publish. Use a fenced code block with a language such as js or python for syntax highlighting.",
  },
  {
    question: "What is the difference between a post and a question?",
    answer: "Posts are for ideas, write-ups, resources, and project updates. Questions are for focused programming problems with tags, answers, votes, and an accepted solution.",
  },
  {
    question: "Can I showcase a project?",
    answer: "Yes. Projects support a cover image, technologies, GitHub repository, live demo, team collaboration, likes, and comments.",
  },
  {
    question: "How do bookmarks work?",
    answer: "Use the bookmark action on any post. Saved posts appear under Saved Posts in your profile menu and stay linked to your account.",
  },
  {
    question: "How do I build my developer profile?",
    answer: "Open your profile and choose Edit profile. Add a headline, bio, location, skills, experience, and links to your website, GitHub, and LinkedIn.",
  },
];

const shortcuts = [
  { to: "/community", label: "Community feed", icon: MessageSquare },
  { to: "/questions", label: "Questions & Answers", icon: CircleHelp },
  { to: "/projects", label: "Project showcase", icon: FolderGit2 },
  { to: "/create", label: "Post editor", icon: BookOpen },
];

export default function Help() {
  return (
    <div className="page-container-narrow">
      <PageHeader
        eyebrow="Support"
        title="Help center"
        subtitle="Learn how DevHub works and find the right place for your next contribution."
      />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_280px]">
        <SectionCard title="Frequently asked questions">
          <div className="divide-y divide-line">
            {faqs.map((faq) => (
              <details key={faq.question} className="group py-3">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-semibold text-ink">
                  {faq.question}
                  <span className="text-brand transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="mt-2 text-sm leading-6 text-muted">{faq.answer}</p>
              </details>
            ))}
          </div>
        </SectionCard>

        <div className="space-y-4">
          <SectionCard title="Quick destinations">
            <div className="space-y-1">
              {shortcuts.map((item) => (
                <Link key={item.to} to={item.to} className="sidebar-link">
                  <item.icon size={16} /> {item.label}
                </Link>
              ))}
            </div>
          </SectionCard>

          <SectionCard title="Contact support">
            <p className="text-sm leading-6 text-muted">For account or platform issues, email the DevHub support team.</p>
            <a href="mailto:mayurborse7440@gmail.com" className="btn btn-secondary btn-block mt-4">
              <Mail size={15} /> Email support
            </a>
          </SectionCard>

          <SectionCard title="Community standards">
            <div className="flex gap-3">
              <ShieldCheck size={18} className="mt-0.5 shrink-0 text-success" />
              <p className="text-sm leading-6 text-muted">Be specific, share context, credit sources, and keep discussions useful for other developers.</p>
            </div>
            <ButtonLink to="/community" variant="primary" className="btn-block mt-4">Go to community</ButtonLink>
          </SectionCard>
        </div>
      </div>
    </div>
  );
}
