import PostCard from "../cards/PostCard";
import Modal from "../ui/Modal";

export default function PostModal({ post, close, refresh, onPostUpdate, onPostDelete }) {
  return (
    <Modal open onClose={close} title="Post" size="lg" bodyClassName="p-0">
      <PostCard
        post={post}
        refresh={refresh}
        onPostUpdate={onPostUpdate}
        onPostDelete={(id) => {
          onPostDelete?.(id);
          close();
        }}
      />
    </Modal>
  );
}
