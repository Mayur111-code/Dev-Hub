import { useEffect, useMemo, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { useSelector } from "react-redux";
import { toast } from "sonner";
import {
  Activity,
  BriefcaseBusiness,
  CalendarDays,
  FileText,
  FolderGit2,
  Github,
  Globe2,
  Linkedin,
  MapPin,
  Pencil,
  Plus,
  Users,
} from "lucide-react";
import { posts as postsService, projects as projectsService, users as usersService } from "../api/services";
import { invalidateQueries } from "../api/queryCache";
import { useCachedQuery } from "../hooks/useCachedQuery";
import { cx } from "../utils/cx";
import { formatCount, formatDate, getUsername, pluralize, safeExternalUrl } from "../utils/format";
import { getErrorMessage } from "../utils/apiError";
import Avatar from "../components/ui/Avatar";
import { Button, ButtonLink, IconButton } from "../components/ui/Button";
import { Badge } from "../components/ui/Badge";
import Modal from "../components/ui/Modal";
import PageHeader from "../components/ui/PageHeader";
import SectionCard from "../components/ui/SectionCard";
import Tabs from "../components/ui/Tabs";
import { EmptyState, ErrorState, LoadingState } from "../components/ui/States";
import PostModal from "../components/modals/PostModal";
import EditProfileModal from "../components/modals/EditProfileModal";
import PostGridItem from "../components/cards/PostGridItem";
import ProjectCard from "../components/cards/ProjectCard";
import FollowButton from "../components/layout/FollowButton";

const tabs = [
  { id: "posts", label: "Posts", icon: FileText },
  { id: "projects", label: "Projects", icon: FolderGit2 },
  { id: "activity", label: "Activity", icon: Activity },
  { id: "about", label: "About", icon: BriefcaseBusiness },
];

const externalLinks = [
  { key: "website", label: "Website", icon: Globe2 },
  { key: "github", label: "GitHub", icon: Github },
  { key: "linkedin", label: "LinkedIn", icon: Linkedin },
];

function StatButton({ label, value, onClick }) {
  return (
    <button type="button" onClick={onClick} disabled={!onClick} className="group min-w-[76px] text-left disabled:cursor-default">
      <span className="block text-lg font-bold text-ink group-enabled:group-hover:text-brand">{formatCount(value)}</span>
      <span className="text-[0.7rem] font-semibold uppercase tracking-wider text-muted">{label}</span>
    </button>
  );
}

function PeopleList({ people = [], close }) {
  if (!people.length) return <EmptyState title="Nobody here yet" description="Connections will appear as this developer follows others." className="min-h-[160px] border-0 bg-transparent" />;
  return (
    <div className="divide-y divide-line">
      {people.map((person) => (
        <Link key={person._id} to={`/profile/${person._id}`} onClick={close} className="flex items-center gap-3 rounded-xl px-3 py-3 hover:bg-surface2">
          <Avatar src={person.avatar} name={person.name} size={38} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-ink">{person.name}</p>
            <p className="truncate text-xs text-muted">{person.headline || getUsername(person)}</p>
          </div>
          <FollowButton targetId={person._id} />
        </Link>
      ))}
    </div>
  );
}

export default function Profile() {
  const { id } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const authUser = useSelector((state) => state.user.user);
  const [tab, setTab] = useState("posts");
  const [editOpen, setEditOpen] = useState(searchParams.get("edit") === "1");
  const [selectedPost, setSelectedPost] = useState(null);
  const [peopleModal, setPeopleModal] = useState({ type: null, title: "", people: [] });
  const [followersCount, setFollowersCount] = useState(0);

  const profileQuery = useCachedQuery(`profile:${id}`, () => usersService.byId(id), { ttl: 60_000 });
  const postsQuery = useCachedQuery(`posts:user:${id}`, () => postsService.byUser(id), { ttl: 60_000, initialData: [] });
  const projectsQuery = useCachedQuery(
    `projects:user:${id}`,
    async () => {
      const result = await projectsService.all({ owner: id, page: 1, limit: 12 });
      return Array.isArray(result) ? result : result.items || [];
    },
    { ttl: 60_000, initialData: [] }
  );

  const user = profileQuery.data;
  const posts = useMemo(
    () => (Array.isArray(postsQuery.data) ? postsQuery.data : []),
    [postsQuery.data]
  );
  const projects = useMemo(
    () => (Array.isArray(projectsQuery.data) ? projectsQuery.data : []),
    [projectsQuery.data]
  );
  const isOwner = Boolean(authUser?._id && String(authUser._id) === String(id));
  const loading = profileQuery.loading || postsQuery.loading || projectsQuery.loading;
  const error = profileQuery.error;

  useEffect(() => {
    setFollowersCount(user?.followers?.length || 0);
  }, [user?.followers]);

  useEffect(() => {
    if (searchParams.get("edit") === "1") setEditOpen(true);
  }, [searchParams]);

  const closeEdit = () => {
    setEditOpen(false);
    if (searchParams.has("edit")) {
      const next = new URLSearchParams(searchParams);
      next.delete("edit");
      setSearchParams(next, { replace: true });
    }
  };

  const refreshAll = () => {
    profileQuery.refresh();
    postsQuery.refresh();
    projectsQuery.refresh();
  };

  const openPeople = async (type) => {
    try {
      const people = type === "followers" ? await usersService.followers(id) : await usersService.following(id);
      setPeopleModal({ type, title: type === "followers" ? "Followers" : "Following", people: people || [] });
    } catch (errorResponse) {
      toast.error(getErrorMessage(errorResponse, "Could not load connections"));
    }
  };

  const handlePostUpdate = (updated) => {
    postsQuery.setData((previous) => (previous || []).map((post) => post._id === updated._id ? { ...post, ...updated } : post));
    setSelectedPost((previous) => previous?._id === updated._id ? { ...previous, ...updated } : previous);
  };

  const handlePostDelete = (postId) => {
    postsQuery.setData((previous) => (previous || []).filter((post) => post._id !== postId));
    setSelectedPost((previous) => previous?._id === postId ? null : previous);
    invalidateQueries("posts:feed");
  };

  const activity = useMemo(() => [
    ...posts.slice(0, 5).map((post) => ({
      id: `post-${post._id}`,
      type: "Published a post",
      title: post.title || "Untitled post",
      date: post.createdAt,
      href: `/post/${post._id}`,
      icon: FileText,
    })),
    ...projects.slice(0, 5).map((project) => ({
      id: `project-${project._id}`,
      type: "Shared a project",
      title: project.title,
      date: project.createdAt,
      href: `/projects/${project._id}`,
      icon: FolderGit2,
    })),
  ].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 8), [posts, projects]);

  if (loading && !user) {
    return <div className="page-container"><LoadingState label="Loading developer profile…" /></div>;
  }
  if (error) {
    return <div className="page-container"><ErrorState onRetry={refreshAll} description="This profile could not be loaded." /></div>;
  }
  if (!user) {
    return <div className="page-container"><EmptyState title="Developer not found" description="The profile may have been removed or the link is no longer valid." /></div>;
  }

  const cover = safeExternalUrl(user.coverImage);
  const links = externalLinks.map((link) => ({ ...link, url: safeExternalUrl(user[link.key]) })).filter((link) => link.url);

  return (
    <div className="page-container">
      <PageHeader
        eyebrow="Developer profile"
        title={user.name}
        subtitle={user.headline || "Building and learning in the DevHub community"}
        actions={isOwner ? (
          <>
            <ButtonLink to="/my-posts" variant="secondary">My posts</ButtonLink>
            <Button variant="primary" onClick={() => setEditOpen(true)}><Pencil size={15} /> Edit profile</Button>
          </>
        ) : (
          <FollowButton targetId={id} size="md" onChange={(_, count) => setFollowersCount(count)} />
        )}
      />

      <section className="panel mb-5 overflow-hidden">
        <div className="h-32 sm:h-44">
          {cover ? (
            <img src={cover} alt={`${user.name}'s cover`} className="h-full w-full object-cover" />
          ) : (
            <div className="cover-pattern h-full w-full" />
          )}
        </div>

        <div className="relative px-4 pb-5 sm:px-6">
          <div className="-mt-12 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              {user.avatar ? (
                <img src={safeExternalUrl(user.avatar)} alt={user.name} className="h-24 w-24 rounded-2xl border-4 border-surface object-cover shadow-sm sm:h-28 sm:w-28" />
              ) : (
                <Avatar name={user.name} size={112} square className="rounded-2xl border-4 border-surface shadow-sm" />
              )}
              <div className="pb-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-xl font-bold tracking-[-0.02em] text-ink">{user.name}</h2>
                  {isOwner && <Badge tone="brand">You</Badge>}
                </div>
                <p className="text-sm text-muted">{getUsername(user)}</p>
                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
                  {user.location && <span className="inline-flex items-center gap-1"><MapPin size={13} /> {user.location}</span>}
                  {user.createdAt && <span className="inline-flex items-center gap-1"><CalendarDays size={13} /> Joined {formatDate(user.createdAt, { month: "long", year: "numeric" })}</span>}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 pb-1">
              {links.map((link) => (
                <a key={link.key} href={link.url} target="_blank" rel="noopener noreferrer" className="chip" title={link.label}>
                  <link.icon size={14} /> {link.label}
                </a>
              ))}
              {isOwner && <IconButton label="Edit profile" onClick={() => setEditOpen(true)}><Pencil size={16} /></IconButton>}
            </div>
          </div>

          {user.bio && <p className="mt-5 max-w-3xl text-sm leading-6 text-inksoft">{user.bio}</p>}

          {user.skills?.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-1.5">
              {user.skills.map((skill) => <span key={skill} className="tag">{skill}</span>)}
            </div>
          )}

          <div className="mt-5 flex flex-wrap gap-6 border-t border-line pt-4">
            <StatButton label="Followers" value={followersCount} onClick={() => openPeople("followers")} />
            <StatButton label="Following" value={user.following?.length} onClick={() => openPeople("following")} />
            <StatButton label="Posts" value={posts.length} onClick={() => setTab("posts")} />
            <StatButton label="Projects" value={projects.length} onClick={() => setTab("projects")} />
          </div>
        </div>
      </section>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0">
          <Tabs items={tabs} value={tab} onChange={setTab} className="mb-5" />

          {tab === "posts" && (
            posts.length ? (
              <div className="grid gap-4 sm:grid-cols-2">
                {posts.map((post) => (
                  <PostGridItem
                    key={post._id}
                    post={post}
                    isOwner={isOwner}
                    onOpen={() => setSelectedPost(post)}
                    refresh={refreshAll}
                    onPostDelete={handlePostDelete}
                  />
                ))}
              </div>
            ) : (
              <EmptyState
                icon={FileText}
                title={isOwner ? "You haven't published yet" : "No posts yet"}
                description={isOwner ? "Share a technical idea, resource, or project update." : "Posts from this developer will appear here."}
                action={isOwner && <ButtonLink to="/create" variant="primary" className="mt-2"><Plus size={15} /> Create a post</ButtonLink>}
              />
            )
          )}

          {tab === "projects" && (
            projects.length ? (
              <div className="grid gap-4 sm:grid-cols-2">
                {projects.map((project) => <ProjectCard key={project._id} project={project} />)}
              </div>
            ) : (
              <EmptyState
                icon={FolderGit2}
                title={isOwner ? "No projects showcased" : "No projects yet"}
                description={isOwner ? "Add a project with a repository, live demo, and technology stack." : "Projects from this developer will appear here."}
                action={isOwner && <ButtonLink to="/projects" variant="primary" className="mt-2">Browse projects</ButtonLink>}
              />
            )
          )}

          {tab === "activity" && (
            <SectionCard title="Recent developer activity">
              {activity.length ? (
                <div className="divide-y divide-line">
                  {activity.map((item) => (
                    <Link key={item.id} to={item.href} className="group flex items-center gap-3 py-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brandsoft text-brand"><item.icon size={16} /></span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-ink group-hover:text-brand">{item.title}</span>
                        <span className="block text-xs text-muted">{item.type} · {formatDate(item.date)}</span>
                      </span>
                      <span className="text-xs text-faint">View →</span>
                    </Link>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted">No public activity yet.</p>
              )}
            </SectionCard>
          )}

          {tab === "about" && (
            <div className="space-y-4">
              <SectionCard title="Experience">
                {user.experience ? (
                  <p className="whitespace-pre-wrap text-sm leading-7 text-inksoft">{user.experience}</p>
                ) : (
                  <p className="text-sm text-muted">{isOwner ? "Add your roles, technical focus, and notable work." : "No experience details added yet."}</p>
                )}
              </SectionCard>
              <SectionCard title="Portfolio links">
                {links.length ? (
                  <div className="flex flex-wrap gap-2">
                    {links.map((link) => (
                      <a key={link.key} href={link.url} target="_blank" rel="noopener noreferrer" className="chip"><link.icon size={14} /> {link.label}</a>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted">{isOwner ? "Add your website, GitHub, and LinkedIn links." : "No public links added yet."}</p>
                )}
              </SectionCard>
              <SectionCard title="Technologies & skills">
                {user.skills?.length ? (
                  <div className="flex flex-wrap gap-1.5">{user.skills.map((skill) => <span key={skill} className="tag">{skill}</span>)}</div>
                ) : (
                  <p className="text-sm text-muted">{isOwner ? "Add skills so other developers can discover your expertise." : "No skills listed yet."}</p>
                )}
              </SectionCard>
            </div>
          )}
        </div>

        <aside className="space-y-4">
          <SectionCard title="Developer identity">
            <dl className="space-y-2.5 text-sm">
              <div className="flex justify-between gap-3"><dt className="text-muted">Username</dt><dd className="truncate font-semibold text-ink">{getUsername(user)}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-muted">Location</dt><dd className="truncate font-semibold text-ink">{user.location || "Not set"}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-muted">Member since</dt><dd className="font-semibold text-ink">{formatDate(user.createdAt, { month: "short", year: "numeric" }) || "—"}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-muted">Contributions</dt><dd className="font-semibold text-ink">{posts.length + projects.length}</dd></div>
            </dl>
          </SectionCard>

          <SectionCard title="Connections">
            <div className="space-y-2">
              <button type="button" onClick={() => openPeople("followers")} className="sidebar-link"><Users size={16} /> View followers <span className="ml-auto text-xs">{formatCount(followersCount)}</span></button>
              <button type="button" onClick={() => openPeople("following")} className="sidebar-link"><Users size={16} /> View following <span className="ml-auto text-xs">{formatCount(user.following?.length)}</span></button>
            </div>
          </SectionCard>

          {isOwner && (
            <SectionCard title="Complete your profile">
              <div className="space-y-2.5 text-sm text-muted">
                {[
                  [Boolean(user.headline), "Add a professional headline"],
                  [Boolean(user.bio), "Write a short bio"],
                  [Boolean(user.skills?.length), "List your core technologies"],
                  [Boolean(user.github || user.website), "Link your portfolio or GitHub"],
                ].map(([done, label]) => (
                  <div key={label} className="flex items-center gap-2">
                    <span className={cx("h-2 w-2 rounded-full", done ? "bg-success" : "bg-warning")} /> {label}
                  </div>
                ))}
              </div>
              <Button variant="secondary" className="btn-block mt-4" onClick={() => setEditOpen(true)}>Edit profile</Button>
            </SectionCard>
          )}
        </aside>
      </div>

      <Modal
        open={Boolean(peopleModal.type)}
        onClose={() => setPeopleModal({ type: null, title: "", people: [] })}
        title={peopleModal.title}
        description={pluralize(peopleModal.people.length, "developer")}
        size="sm"
        bodyClassName="p-2"
      >
        <PeopleList people={peopleModal.people} close={() => setPeopleModal({ type: null, title: "", people: [] })} />
      </Modal>

      {selectedPost && (
        <PostModal
          post={selectedPost}
          close={() => setSelectedPost(null)}
          refresh={refreshAll}
          onPostUpdate={handlePostUpdate}
          onPostDelete={handlePostDelete}
        />
      )}

      {isOwner && (
        <EditProfileModal
          open={editOpen}
          user={user}
          close={closeEdit}
          onSaved={refreshAll}
        />
      )}
    </div>
  );
}
