import { useSelector } from "react-redux";
import { Plus } from "lucide-react";
import { posts as postsService } from "../api/services";
import { useCachedQuery } from "../hooks/useCachedQuery";
import PostFeedList from "../components/feed/PostFeedList";
import PageHeader from "../components/ui/PageHeader";
import { ButtonLink } from "../components/ui/Button";

export default function MyPosts() {
  const user = useSelector((state) => state.user.user);
  const userId = user?._id;
  const { data, loading, error, refresh, setData } = useCachedQuery(
    `posts:user:${userId}`,
    () => postsService.byUser(userId),
    { enabled: Boolean(userId), ttl: 60_000, initialData: [] }
  );
  const posts = Array.isArray(data) ? data : [];

  return (
    <div className="page-container-narrow">
      <PageHeader
        eyebrow="Your contributions"
        title="My posts"
        subtitle="Review, edit, and manage everything you have published."
        actions={<ButtonLink to="/create" variant="primary"><Plus size={16} /> New post</ButtonLink>}
      />
      <PostFeedList
        posts={posts}
        loading={loading}
        error={error}
        onRetry={refresh}
        refresh={refresh}
        onPostUpdate={(updated) => setData((previous) => (previous || []).map((post) => post._id === updated._id ? { ...post, ...updated } : post))}
        onPostDelete={(id) => setData((previous) => (previous || []).filter((post) => post._id !== id))}
        emptyTitle="You haven't published yet"
        emptyDescription="Share a lesson learned, a useful resource, or a project update."
        emptyAction={<ButtonLink to="/create" variant="primary" className="mt-2">Create your first post</ButtonLink>}
      />
    </div>
  );
}
