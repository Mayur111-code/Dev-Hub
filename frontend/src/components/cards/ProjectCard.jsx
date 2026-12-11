import { memo } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, ExternalLink, Github, Heart, MessageCircle, Users } from "lucide-react";
import { cx } from "../../utils/cx";
import { formatCount, safeExternalUrl, truncate } from "../../utils/format";
import Avatar from "../ui/Avatar";
import { Badge } from "../ui/Badge";
import TagList from "../feed/TagList";

function ProjectCard({ project, className = "" }) {
  const cover = safeExternalUrl(project.image);
  const github = safeExternalUrl(project.githubUrl || project.githubLink);
  const live = safeExternalUrl(project.liveUrl || project.liveLink || project.demoLink);
  const owner = project.owner || project.author || {};
  const technologies = project.techStack?.length ? project.techStack : project.technologies?.length ? project.technologies : project.tags || [];

  return (
    <article className={cx("panel panel-hover project-card flex flex-col overflow-hidden", className)}>
      <Link to={`/projects/${project._id}`} className="project-cover block">
        {cover ? (
          <img src={cover} alt={`${project.title} cover`} loading="lazy" decoding="async" />
        ) : (
          <div className="cover-pattern flex h-full w-full items-center justify-center">
            <span className="rounded-xl border border-line bg-surface px-3 py-1.5 text-xs font-bold text-brand">
              {String(project.title || "Project").slice(0, 1).toUpperCase()}
            </span>
          </div>
        )}
        {project.status && (
          <span className="absolute left-3 top-3">
            <Badge tone={project.status === "completed" ? "success" : project.status === "in-progress" ? "brand" : "neutral"}>
              {project.status.replace("-", " ")}
            </Badge>
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-2">
          <Link to={`/projects/${project._id}`} className="line-clamp-2 text-base font-bold tracking-[-0.01em] text-ink hover:text-brand">
            {project.title}
          </Link>
          <ArrowUpRight size={16} className="mt-1 shrink-0 text-faint" />
        </div>

        <p className="mt-1.5 line-clamp-2 text-sm leading-6 text-muted">{truncate(project.description, 145)}</p>

        {technologies.length > 0 && <TagList tags={technologies} limit={4} basePath="/projects" className="mt-3" />}

        <div className="mt-4 flex items-center justify-between gap-2 border-t border-line pt-3">
          {owner._id ? (
            <Link to={`/profile/${owner._id}`} className="flex min-w-0 items-center gap-2">
              <Avatar src={owner.avatar} name={owner.name} size={26} />
              <span className="truncate text-xs font-semibold text-ink">{owner.name}</span>
            </Link>
          ) : (
            <span className="text-xs text-muted">Community project</span>
          )}
          <div className="flex shrink-0 items-center gap-2.5 text-xs text-muted">
            <span className="inline-flex items-center gap-1"><Heart size={13} /> {formatCount(project.likes?.length)}</span>
            <span className="inline-flex items-center gap-1"><MessageCircle size={13} /> {formatCount(project.comments?.length)}</span>
          </div>
        </div>

        {(github || live) && (
          <div className="mt-3 flex gap-2 border-t border-line pt-3">
            {github && (
              <a href={github} target="_blank" rel="noopener noreferrer" className="chip" onClick={(event) => event.stopPropagation()}>
                <Github size={13} /> Code
              </a>
            )}
            {live && (
              <a href={live} target="_blank" rel="noopener noreferrer" className="chip" onClick={(event) => event.stopPropagation()}>
                <ExternalLink size={13} /> Live demo
              </a>
            )}
            {(project.members?.length || 0) > 0 && (
              <span className="chip ml-auto"><Users size={13} /> {project.members.length}</span>
            )}
          </div>
        )}
      </div>
    </article>
  );
}

export default memo(ProjectCard);
