import { ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";
import PageHeader from "../components/ui/PageHeader";
import PostEditor from "../components/feed/PostEditor";

export default function CreatePost() {
  return (
    <div className="page-container-narrow">
      <Link to="/community" className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-muted hover:text-brand">
        <ArrowLeft size={15} /> Back to feed
      </Link>
      <PageHeader
        eyebrow="Composer"
        title="Create a post"
        subtitle="Write clearly, show your code, and tag the technologies involved."
      />
      <PostEditor />
    </div>
  );
}
