import { Compass } from "lucide-react";
import { ButtonLink } from "../components/ui/Button";
import { EmptyState } from "../components/ui/States";

export default function NotFound() {
  return (
    <div className="page-container-narrow">
      <EmptyState
        icon={Compass}
        title="This route doesn't exist"
        description="The page may have moved, or the link may be incomplete."
        action={<ButtonLink to="/" variant="primary" className="mt-2">Return home</ButtonLink>}
        className="min-h-[360px]"
      />
    </div>
  );
}
