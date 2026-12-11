import { memo } from "react";
import PostCard from "../cards/PostCard";
import { EmptyState, ErrorState, SkeletonList } from "../ui/States";
import LoadMore from "../ui/LoadMore";

function PostFeedList({
  posts = [],
  loading = false,
  loadingMore = false,
  error,
  onRetry,
  onPostUpdate,
  onPostDelete,
  refresh,
  hasMore = false,
  loadMore,
  emptyTitle = "No posts yet",
  emptyDescription = "Start the conversation or adjust your filters.",
  emptyAction,
  skeletonCount = 3,
  className = "",
}) {
  if (loading) return <SkeletonList count={skeletonCount} />;

  if (error) {
    return <ErrorState onRetry={onRetry || refresh} description="The community feed could not be loaded." />;
  }

  if (!posts.length) {
    return (
      <EmptyState
        title={emptyTitle}
        description={emptyDescription}
        action={emptyAction}
        className={className}
      />
    );
  }

  return (
    <div className={className}>
      <div className="space-y-4">
        {posts.map((post) => (
          <PostCard
            key={post._id}
            post={post}
            refresh={refresh}
            onPostUpdate={onPostUpdate}
            onPostDelete={onPostDelete}
          />
        ))}
      </div>
      {hasMore && loadMore && <LoadMore onClick={loadMore} loading={loadingMore} />}
    </div>
  );
}

export default memo(PostFeedList);
