import { useCallback } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { posts as postsService } from "../api/services";
import { invalidateQueries } from "../api/queryCache";
import { useCachedQuery } from "../hooks/useCachedQuery";
import PostCard from "../components/cards/PostCard";
import RightRail from "../components/layout/RightRail";
import { EmptyState, ErrorState, LoadingState } from "../components/ui/States";

export default function PostDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data, loading, error, refresh, setData } = useCachedQuery(
    `post:${id}`,
    () => postsService.byId(id),
    { ttl: 60_000 }
  );

  const updatePost = useCallback((updated) => {
    setData((previous) => (previous ? { ...previous, ...updated } : updated));
  }, [setData]);

  const deletePost = useCallback(() => {
    invalidateQueries("posts:feed");
    invalidateQueries("meta:");
    navigate("/community");
  }, [navigate]);

  return (
    <div className="page-container">
      <Link to="/community" className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-muted hover:text-brand">
        <ArrowLeft size={15} /> Back to community
      </Link>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,760px)_320px]">
        <div className="min-w-0">
          {loading && <LoadingState label="Loading post…" />}
          {!loading && error && <ErrorState onRetry={refresh} description="This post could not be loaded." />}
          {!loading && !error && !data && (
            <EmptyState title="Post not found" description="It may have been removed or the link is no longer valid." />
          )}
          {!loading && !error && data && (
            <PostCard post={data} refresh={refresh} onPostUpdate={updatePost} onPostDelete={deletePost} />
          )}
        </div>
        <RightRail className="hidden xl:block" />
      </div>
    </div>
  );
}
