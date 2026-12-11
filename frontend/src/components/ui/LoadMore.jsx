import Button from "./Button";
import Spinner from "./Spinner";

export default function LoadMore({ onClick, loading = false, label = "Load more" }) {
  return (
    <div className="flex justify-center py-6">
      <Button variant="secondary" onClick={onClick} disabled={loading}>
        {loading && <Spinner size={14} label="Loading more" />}
        {loading ? "Loading…" : label}
      </Button>
    </div>
  );
}
