import { memo } from "react";
import { Link } from "react-router-dom";
import { ArrowBigUp, CheckCircle2, Eye, MessageSquare } from "lucide-react";
import { cx } from "../../utils/cx";
import { formatCount, truncate } from "../../utils/format";
import timeAgo from "../../utils/timeAgo";
import Avatar from "../ui/Avatar";
import { Badge } from "../ui/Badge";
import TagList from "../feed/TagList";

function QuestionCard({ question, className = "" }) {
  const author = question.author || {};
  const answerCount = question.answerCount ?? question.answers?.length ?? 0;
  const voteCount = question.voteCount ?? question.votes?.length ?? 0;
  const solved = Boolean(question.acceptedAnswer);

  return (
    <article className={cx("question-card p-4 transition-colors hover:border-brandborder", className)}>
      <div className="flex flex-col gap-4 sm:flex-row">
        <div className="flex shrink-0 gap-2 sm:flex-col sm:items-center sm:gap-1 sm:pr-2 sm:text-center">
          <div className="rounded-lg border border-line bg-surface2 px-2.5 py-1.5 text-center">
            <p className="text-sm font-bold text-ink">{formatCount(voteCount)}</p>
            <p className="text-[10px] text-muted">votes</p>
          </div>
          <div className={cx("rounded-lg border px-2.5 py-1.5 text-center", solved ? "border-success bg-successsoft" : "border-line bg-surface2")}>
            <p className={cx("text-sm font-bold", solved ? "text-success" : "text-ink")}>{formatCount(answerCount)}</p>
            <p className="text-[10px] text-muted">answers</p>
          </div>
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            {solved && <Badge tone="success"><CheckCircle2 size={12} /> Solved</Badge>}
            <Link to={`/questions/${question._id}`} className="text-base font-bold tracking-[-0.01em] text-ink hover:text-brand">
              {question.title}
            </Link>
          </div>
          <p className="mt-1 line-clamp-2 text-sm leading-6 text-muted">{truncate(question.body, 190)}</p>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <TagList tags={question.tags || []} limit={4} basePath="/questions" />
            <div className="ml-auto flex flex-wrap items-center gap-3 text-xs text-muted">
              <span className="inline-flex items-center gap-1"><ArrowBigUp size={13} /> {formatCount(voteCount)}</span>
              <span className="inline-flex items-center gap-1"><MessageSquare size={13} /> {formatCount(answerCount)}</span>
              <span className="inline-flex items-center gap-1"><Eye size={13} /> {formatCount(question.views)}</span>
            </div>
          </div>

          <div className="mt-3 flex items-center gap-2 border-t border-line pt-3">
            {author._id ? (
              <Link to={`/profile/${author._id}`}><Avatar src={author.avatar} name={author.name} size={26} /></Link>
            ) : (
              <Avatar name={author.name} size={26} />
            )}
            <span className="truncate text-xs font-semibold text-ink">{author.name || "Developer"}</span>
            <span className="text-xs text-faint">· asked {timeAgo(question.createdAt)}</span>
          </div>
        </div>
      </div>
    </article>
  );
}

export default memo(QuestionCard);
