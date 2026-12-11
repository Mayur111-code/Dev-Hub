import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useSelector } from "react-redux";
import { toast } from "sonner";
import {
  ArrowLeft,
  CalendarDays,
  Check,
  CheckCircle2,
  ExternalLink,
  Github,
  Heart,
  MessageCircle,
  Pencil,
  Send,
  Trash2,
  UserMinus,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { projects as projectsService } from "../api/services";
import { invalidateQueries } from "../api/queryCache";
import { useCachedQuery } from "../hooks/useCachedQuery";
import { getErrorMessage } from "../utils/apiError";
import { cx } from "../utils/cx";
import { formatCount, formatDate, safeExternalUrl, truncate } from "../utils/format";
import { getId } from "../utils/postHelpers";
import timeAgo from "../utils/timeAgo";
import Avatar from "../components/ui/Avatar";
import { Badge } from "../components/ui/Badge";
import { Button, ButtonLink, IconButton } from "../components/ui/Button";
import { Input } from "../components/ui/Field";
import { EmptyState, ErrorState, LoadingState } from "../components/ui/States";
import SectionCard from "../components/ui/SectionCard";
import TagList from "../components/feed/TagList";
import ApplyModal from "../components/modals/ApplyModal";

const statusTone = {
  open: "brand",
  "in-progress": "warning",
  completed: "success",
};

export default function ProjectDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const authUser = useSelector((state) => state.user.user);
  const { data, loading, error, refresh, setData } = useCachedQuery(
    `project:${id}`,
    () => projectsService.byId(id),
    { ttl: 60_000 }
  );

  const [liked, setLiked] = useState(false);
  const [likes, setLikes] = useState([]);
  const [liking, setLiking] = useState(false);
  const [comment, setComment] = useState("");
  const [commenting, setCommenting] = useState(false);
  const [applyOpen, setApplyOpen] = useState(false);
  const [processing, setProcessing] = useState(false);

  const project = data;
  const owner = project?.owner || {};
  const ownerId = getId(owner);
  const isOwner = Boolean(authUser?._id && ownerId === String(authUser._id));
  const team = project?.team || [];
  const requests = project?.requests || [];
  const comments = project?.comments || [];
  const isMember = team.some((member) => getId(member) === String(authUser?._id));
  const hasApplied = Boolean(project?.viewerHasApplied);
  const github = safeExternalUrl(project?.githubUrl);
  const live = safeExternalUrl(project?.liveUrl);
  const image = safeExternalUrl(project?.image);
  const technologies = project?.techStack?.length ? project.techStack : project?.tags || [];
  const pendingRequests = requests.filter((request) => request.status === "pending");
  const maxTeamSize = project?.teamSize || 1;
  const capacity = Math.min(100, (team.length / Math.max(1, maxTeamSize)) * 100);

  useEffect(() => {
    setLikes(project?.likes || []);
    setLiked(Boolean(project?.viewerHasLiked));
  }, [project?._id, project?.likes, project?.viewerHasLiked]);

  const applyProject = useCallback((updated) => {
    setData((previous) => previous ? { ...previous, ...updated } : updated);
  }, [setData]);

  const toggleLike = async () => {
    if (liking || !project) return;
    const previous = { liked, likes };
    const nextLiked = !liked;
    const optimistic = nextLiked
      ? [...likes, authUser]
      : likes.filter((like) => getId(like) !== String(authUser?._id));

    setLiking(true);
    setLiked(nextLiked);
    setLikes(optimistic);
    try {
      const result = await projectsService.like(id);
      setLikes(result.likes || optimistic);
      setLiked(Boolean(result.liked ?? nextLiked));
      applyProject({ likes: result.likes || optimistic, viewerHasLiked: result.liked ?? nextLiked });
      invalidateQueries("projects:list");
      invalidateQueries("meta:");
    } catch (errorResponse) {
      setLiked(previous.liked);
      setLikes(previous.likes);
      toast.error(getErrorMessage(errorResponse, "Could not update like"));
    } finally {
      setLiking(false);
    }
  };

  const addComment = async (event) => {
    event.preventDefault();
    const value = comment.trim();
    if (!value || commenting) return;
    setCommenting(true);
    try {
      const result = await projectsService.addComment(id, { text: value });
      applyProject(result.project);
      invalidateQueries("projects:list");
      setComment("");
      toast.success("Comment added");
    } catch (errorResponse) {
      toast.error(getErrorMessage(errorResponse, "Could not add comment"));
    } finally {
      setCommenting(false);
    }
  };

  const deleteComment = async (commentId) => {
    if (!window.confirm("Delete this comment?")) return;
    try {
      const result = await projectsService.deleteComment(id, commentId);
      applyProject(result.project);
      invalidateQueries("projects:list");
      toast.info("Comment removed");
    } catch (errorResponse) {
      toast.error(getErrorMessage(errorResponse, "Could not delete comment"));
    }
  };

  const acceptRequest = async (requestId) => {
    setProcessing(true);
    try {
      const result = await projectsService.accept(id, requestId);
      applyProject(result.project);
      invalidateQueries("projects:list");
      toast.success("Developer added to the team");
    } catch (errorResponse) {
      toast.error(getErrorMessage(errorResponse, "Could not accept request"));
    } finally {
      setProcessing(false);
    }
  };

  const rejectRequest = async (requestId) => {
    setProcessing(true);
    try {
      const result = await projectsService.reject(id, requestId);
      applyProject(result.project);
      toast.info("Application declined");
    } catch (errorResponse) {
      toast.error(getErrorMessage(errorResponse, "Could not reject request"));
    } finally {
      setProcessing(false);
    }
  };

  const removeMember = async (userId) => {
    if (!window.confirm("Remove this developer from the project team?")) return;
    try {
      const result = await projectsService.removeMember(id, userId);
      applyProject(result.project);
      toast.info("Team member removed");
    } catch (errorResponse) {
      toast.error(getErrorMessage(errorResponse, "Could not remove team member"));
    }
  };

  const deleteProject = async () => {
    if (!window.confirm("Delete this project permanently?")) return;
    try {
      await projectsService.remove(id);
      invalidateQueries("projects:");
      invalidateQueries("meta:");
      toast.success("Project removed");
      navigate("/projects");
    } catch (errorResponse) {
      toast.error(getErrorMessage(errorResponse, "Could not delete project"));
    }
  };

  if (loading) {
    return <div className="page-container"><LoadingState label="Loading project…" /></div>;
  }
  if (error) {
    return <div className="page-container"><ErrorState onRetry={refresh} description="This project could not be loaded." /></div>;
  }
  if (!project) {
    return <div className="page-container"><EmptyState title="Project not found" description="It may have been removed or the link is no longer valid." /></div>;
  }

  return (
    <div className="page-container">
      <Link to="/projects" className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-muted hover:text-brand">
        <ArrowLeft size={15} /> Back to projects
      </Link>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-5">
          {image && (
            <div className="panel overflow-hidden">
              <img src={image} alt={`${project.title} cover`} className="h-52 w-full object-cover sm:h-72" />
            </div>
          )}

          <article className="panel p-5 sm:p-6">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <Badge tone={statusTone[project.status] || "neutral"}>{(project.status || "open").replace("-", " ")}</Badge>
              <span className="text-xs text-muted">Published {formatDate(project.createdAt)}</span>
            </div>
            <h1 className="page-title">{project.title}</h1>
            <p className="mt-4 whitespace-pre-wrap text-sm leading-7 text-inksoft">{project.description}</p>

            {technologies.length > 0 && (
              <div className="mt-5">
                <p className="mb-2 text-xs font-bold uppercase tracking-wider text-muted">Built with</p>
                <TagList tags={technologies} basePath="/projects" limit={10} />
              </div>
            )}

            {(github || live) && (
              <div className="mt-5 flex flex-wrap gap-2 border-t border-line pt-4">
                {github && <a href={github} target="_blank" rel="noopener noreferrer" className="btn btn-secondary"><Github size={16} /> Repository</a>}
                {live && <a href={live} target="_blank" rel="noopener noreferrer" className="btn btn-primary"><ExternalLink size={16} /> Live demo</a>}
              </div>
            )}

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
              <button type="button" onClick={toggleLike} disabled={liking} aria-pressed={liked} className={cx("post-action border border-line", liked && "post-action-active")}>
                <Heart size={17} fill={liked ? "currentColor" : "none"} /> {formatCount(likes.length)} {likes.length === 1 ? "like" : "likes"}
              </button>
              <div className="flex items-center gap-2 text-xs text-muted">
                <MessageCircle size={14} /> {formatCount(comments.length)} comments
                <CalendarDays size={14} className="ml-2" /> {timeAgo(project.createdAt)}
              </div>
            </div>
          </article>

          {isOwner && pendingRequests.length > 0 && (
            <SectionCard title="Pending applications" action={<Badge tone="warning">{pendingRequests.length} new</Badge>}>
              <div className="grid gap-3 md:grid-cols-2">
                {pendingRequests.map((request) => (
                  <div key={request._id} className="rounded-xl border border-line bg-surface2 p-4">
                    <div className="flex items-center gap-2.5">
                      <Avatar src={request.user?.avatar} name={request.user?.name} size={36} square />
                      <div className="min-w-0">
                        {request.user?._id ? (
                          <Link to={`/profile/${request.user._id}`} className="block truncate text-sm font-bold text-ink hover:text-brand">{request.user.name}</Link>
                        ) : (
                          <p className="text-sm font-bold text-ink">Developer</p>
                        )}
                        <p className="text-xs text-muted">{request.user?.headline || "Applicant"}</p>
                      </div>
                    </div>
                    <p className="mt-3 line-clamp-4 text-sm leading-6 text-inksoft">“{request.message || "No message provided."}”</p>
                    <div className="mt-4 flex gap-2">
                      <Button variant="primary" size="sm" onClick={() => acceptRequest(request._id)} disabled={processing} className="flex-1"><Check size={14} /> Accept</Button>
                      <Button variant="secondary" size="sm" onClick={() => rejectRequest(request._id)} disabled={processing} className="flex-1"><X size={14} /> Decline</Button>
                    </div>
                  </div>
                ))}
              </div>
            </SectionCard>
          )}

          <section className="panel p-5">
            <h2 className="section-heading">Project discussion</h2>
            <form onSubmit={addComment} className="mt-4 flex flex-col gap-2 sm:flex-row">
              <Avatar src={authUser?.avatar} name={authUser?.name} size={34} className="hidden sm:inline-flex" />
              <Input value={comment} onChange={(event) => setComment(event.target.value)} placeholder="Ask a question or leave feedback…" maxLength={1200} aria-label="Project comment" />
              <Button type="submit" variant="primary" loading={commenting} disabled={!comment.trim() || commenting} className="px-3">
                {!commenting && <Send size={15} />}<span className="sr-only">Post comment</span>
              </Button>
            </form>

            <div className="mt-4 divide-y divide-line border-t border-line">
              {comments.length ? comments.slice().reverse().map((item) => {
                const author = item.user || {};
                const canDelete = getId(author) === String(authUser?._id) || isOwner;
                return (
                  <div key={item._id} className="flex gap-3 py-4">
                    {author._id ? <Link to={`/profile/${author._id}`}><Avatar src={author.avatar} name={author.name} size={34} /></Link> : <Avatar name="Developer" size={34} />}
                    <div className="min-w-0 flex-1">
                      <div className="rounded-xl border border-line bg-surface2 px-3 py-2.5">
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-xs font-bold text-ink">{author.name || "Developer"}</span>
                          <span className="text-[10px] text-faint">{timeAgo(item.createdAt)}</span>
                        </div>
                        <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-inksoft">{item.text}</p>
                      </div>
                    </div>
                    {canDelete && <IconButton label="Delete comment" onClick={() => deleteComment(item._id)} className="h-8 w-8 hover:text-danger"><Trash2 size={14} /></IconButton>}
                  </div>
                );
              }) : (
                <p className="py-6 text-center text-sm text-muted">No comments yet. Start the discussion.</p>
              )}
            </div>
          </section>
        </div>

        <aside className="space-y-4">
          <section className="panel p-4">
            <p className="eyebrow">Project console</p>
            <div className="mt-4">
              <div className="mb-2 flex items-center justify-between text-xs">
                <span className="text-muted">Team capacity</span>
                <span className="font-bold text-ink">{team.length} / {maxTeamSize}</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-surface3">
                <div className={cx("h-full rounded-full", capacity >= 100 ? "bg-danger" : "bg-brand")} style={{ width: `${capacity}%` }} />
              </div>
            </div>

            <div className="mt-5 space-y-2">
              {isOwner ? (
                <>
                  <ButtonLink to={`/projects/${id}/edit`} variant="primary" className="btn-block"><Pencil size={15} /> Edit project</ButtonLink>
                  <Button variant="danger" className="btn-block" onClick={deleteProject}><Trash2 size={15} /> Delete project</Button>
                </>
              ) : isMember ? (
                <div className="flex items-center justify-center gap-2 rounded-xl border border-success bg-successsoft py-3 text-sm font-bold text-success">
                  <CheckCircle2 size={16} /> Team member
                </div>
              ) : hasApplied ? (
                <div className="rounded-xl border border-line bg-warningsoft py-3 text-center text-sm font-bold text-warning">Application pending</div>
              ) : (
                <Button variant="primary" className="btn-block" onClick={() => setApplyOpen(true)}><UserPlus size={15} /> Apply to join</Button>
              )}
            </div>

            <div className="mt-5 grid grid-cols-2 gap-2">
              <div className="rounded-xl border border-line bg-surface2 p-3 text-center">
                <p className="text-lg font-bold text-ink">{formatCount(team.length)}</p>
                <p className="text-[0.7rem] text-muted">Members</p>
              </div>
              <div className="rounded-xl border border-line bg-surface2 p-3 text-center">
                <p className="text-lg font-bold text-ink">{formatCount(likes.length)}</p>
                <p className="text-[0.7rem] text-muted">Likes</p>
              </div>
            </div>
          </section>

          <SectionCard title="Project owner">
            {ownerId ? (
              <Link to={`/profile/${ownerId}`} className="flex items-center gap-3">
                <Avatar src={owner.avatar} name={owner.name} size={42} square />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-bold text-ink">{owner.name}</span>
                  <span className="block truncate text-xs text-muted">{owner.headline || "Developer"}</span>
                </span>
              </Link>
            ) : (
              <p className="text-sm text-muted">Owner information unavailable.</p>
            )}
          </SectionCard>

          <SectionCard title="Team">
            {team.length ? (
              <div className="space-y-3">
                {team.map((member) => {
                  const memberId = getId(member);
                  const isProjectOwner = memberId === ownerId;
                  return (
                    <div key={memberId} className="rail-row">
                      {memberId ? <Link to={`/profile/${memberId}`}><Avatar src={member.avatar} name={member.name} size={32} /></Link> : <Avatar size={32} />}
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-ink">{member.name || "Developer"}</p>
                        {isProjectOwner && <p className="text-[0.68rem] font-bold uppercase tracking-wider text-brand">Owner</p>}
                      </div>
                      {isOwner && !isProjectOwner && (
                        <IconButton label="Remove team member" onClick={() => removeMember(memberId)} className="h-8 w-8 hover:text-danger"><UserMinus size={14} /></IconButton>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : <p className="text-sm text-muted">No team members yet.</p>}
          </SectionCard>

          {project.rolesRequired?.length > 0 && (
            <SectionCard title="Looking for">
              <div className="space-y-2">
                {project.rolesRequired.map((role) => (
                  <div key={role} className="flex items-center gap-2 rounded-lg border border-line bg-surface2 px-3 py-2 text-sm text-inksoft">
                    <Users size={14} className="text-brand" /> {role}
                  </div>
                ))}
              </div>
            </SectionCard>
          )}

          <SectionCard title="At a glance">
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between gap-3"><dt className="text-muted">Status</dt><dd className="font-semibold capitalize text-ink">{(project.status || "open").replace("-", " ")}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-muted">Created</dt><dd className="font-semibold text-ink">{formatDate(project.createdAt)}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-muted">Discussion</dt><dd className="font-semibold text-ink">{comments.length} comments</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-muted">Applications</dt><dd className="font-semibold text-ink">{isOwner ? requests.length : "Private"}</dd></div>
            </dl>
            <div className="mt-4 rounded-lg border border-line bg-surface2 p-3 text-xs leading-5 text-muted">
              {truncate(project.description, 110)}
            </div>
          </SectionCard>
        </aside>
      </div>

      {applyOpen && (
        <ApplyModal
          projectId={id}
          close={() => setApplyOpen(false)}
          onApplied={(updated) => {
            applyProject(updated);
            refresh();
          }}
        />
      )}
    </div>
  );
}
