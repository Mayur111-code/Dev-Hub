import { Bookmark } from "lucide-react";
import { users } from "../api/services";
import { useCachedQuery } from "../hooks/useCachedQuery";
import PostFeedList from "../components/feed/PostFeedList";
import PageHeader from "../components/ui/PageHeader";
import { ButtonLink } from "../components/ui/Button";

export default function SavedPosts() {
  const { data, loading, error, refresh, setData } = useCachedQuery(
    "posts:saved",
    () => users.bookmarks(),
    { ttl: 60_000, initialData: [] }
  );
  const posts = Array.isArray(data) ? data : [];

  return (
    <div className="page-container-narrow">
      <PageHeader
        eyebrow="Your library"
        title="Saved posts"
        subtitle="Posts you bookmarked for later reference."
        actions={<ButtonLink to="/community" variant="secondary">Browse community</ButtonLink>}
      />
      <PostFeedList
        posts={posts}
        loading={loading}
        error={error}
        onRetry={refresh}
        refresh={refresh}
        onPostUpdate={(updated) => setData((previous) => (previous || []).map((post) => post._id === updated._id ? { ...post, ...updated } : post))}
        onPostDelete={(id) => setData((previous) => (previous || []).filter((post) => post._id !== id))}
        emptyTitle="Nothing saved yet"
        emptyDescription="Use the bookmark icon on any post to keep it here."
        emptyAction={<ButtonLink to="/community" variant="primary" className="mt-2"><Bookmark size={15} /> Find posts</ButtonLink>}
      />
    </div>
  );
}
