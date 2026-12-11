import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useSelector } from "react-redux";
import { toast } from "sonner";
import {
  ArrowBigUp,
  ArrowLeft,
  Check,
  CheckCircle2,
  Eye,
  MessageSquare,
  Pencil,
  Send,
  Trash2,
} from "lucide-react";
import { questions as questionsService } from "../api/services";
import { invalidateQueries } from "../api/queryCache";
import { useCachedQuery } from "../hooks/useCachedQuery";
import { getErrorMessage } from "../utils/apiError";
import { cx } from "../utils/cx";
import { formatCount } from "../utils/format";
import { getId } from "../utils/postHelpers";
import timeAgo from "../utils/timeAgo";
import Avatar from "../components/ui/Avatar";
import { Badge } from "../components/ui/Badge";
import { Button, IconButton } from "../components/ui/Button";
import { Field, Input, Textarea } from "../components/ui/Field";
import { EmptyState, ErrorState, LoadingState } from "../components/ui/States";
import TagList from "../components/feed/TagList";
import MarkdownContent from "../components/feed/MarkdownContent";

const byScore = (a, b) => {
  const scoreA = (a.upvotes?.length || a.votes?.length || 0) - (a.downvotes?.length || 0);
  const scoreB = (b.upvotes?.length || b.votes?.length || 0) - (b.downvotes?.length || 0);
  return scoreB - scoreA;
};

export default function QuestionDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const authUser = useSelector((state) => state.user.user);
  const { data, loading, error, refresh, setData } = useCachedQuery(
    `question:${id}`,
    () => questionsService.byId(id),
    { ttl: 60_000 }
  );

  const [answer, setAnswer] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState(false);
  const [questionTitle, setQuestionTitle] = useState("");
  const [questionBody, setQuestionBody] = useState("");
  const [questionTags, setQuestionTags] = useState("");
  const [savingQuestion, setSavingQuestion] = useState(false);

  useEffect(() => {
    if (!data) return;
    setQuestionTitle(data.title || "");
    setQuestionBody(data.body || "");
    setQuestionTags((data.tags || []).join(", "));
  }, [data]);

  const question = data;
  const author = question?.author || {};
  const isAuthor = Boolean(question && getId(author) && getId(author) === String(authUser?._id));
  const answers = useMemo(() => [...(question?.answers || [])].sort(byScore), [question?.answers]);
  const acceptedAnswerId = question?.acceptedAnswer ? String(getId(question.acceptedAnswer) || question.acceptedAnswer) : null;
  const votedQuestion = question?.viewerHasVoted ?? (question?.votes || []).some((vote) => getId(vote) === String(authUser?._id));

  const applyQuestion = useCallback((next) => {
    setData((previous) => previous ? { ...previous, ...next } : next);
  }, [setData]);

  const handleVoteQuestion = async () => {
    try {
      const result = await questionsService.vote(id);
      applyQuestion({
        votes: result.votes || (votedQuestion
          ? (question.votes || []).filter((vote) => getId(vote) !== String(authUser?._id))
          : [...(question.votes || []), authUser?._id]),
        voteCount: result.voteCount,
        viewerHasVoted: Boolean(result.voted ?? !votedQuestion),
      });
    } catch (errorResponse) {
      toast.error(getErrorMessage(errorResponse, "Could not update vote"));
    }
  };

  const handleVoteAnswer = async (answerId) => {
    try {
      const result = await questionsService.voteAnswer(id, answerId);
      const updated = result.question || result.answer;
      if (updated?.answers) applyQuestion(updated);
      else refresh();
    } catch (errorResponse) {
      toast.error(getErrorMessage(errorResponse, "Could not update vote"));
    }
  };

  const handleAccept = async (answerId) => {
    try {
      const result = await questionsService.acceptAnswer(id, answerId);
      applyQuestion(result.question || { acceptedAnswer: answerId });
      invalidateQueries("questions:list");
      toast.success("Answer marked as accepted");
    } catch (errorResponse) {
      toast.error(getErrorMessage(errorResponse, "Could not accept answer"));
    }
  };

  const submitAnswer = async (event) => {
    event.preventDefault();
    if (answer.trim().length < 15) {
      toast.error("Add at least 15 characters in your answer");
      return;
    }
    setSubmitting(true);
    try {
      const result = await questionsService.addAnswer(id, { body: answer.trim() });
      applyQuestion(result.question || { answers: [...answers, result.answer] });
      invalidateQueries("questions:list");
      setAnswer("");
      toast.success("Answer published");
    } catch (errorResponse) {
      toast.error(getErrorMessage(errorResponse, "Could not publish answer"));
    } finally {
      setSubmitting(false);
    }
  };

  const deleteQuestion = async () => {
    if (!window.confirm("Remove this question and all its answers?")) return;
    try {
      await questionsService.remove(id);
      invalidateQueries("questions:");
      invalidateQueries("meta:");
      toast.success("Question removed");
      navigate("/questions");
    } catch (errorResponse) {
      toast.error(getErrorMessage(errorResponse, "Could not delete question"));
    }
  };

  const saveQuestion = async () => {
    setSavingQuestion(true);
    try {
      const result = await questionsService.update(id, {
        title: questionTitle.trim(),
        body: questionBody.trim(),
        tags: questionTags.split(",").map((tag) => tag.trim().replace(/^#/, "")).filter(Boolean),
      });
      applyQuestion(result.question);
      invalidateQueries("questions:list");
      setEditingQuestion(false);
      toast.success("Question updated");
    } catch (errorResponse) {
      toast.error(getErrorMessage(errorResponse, "Could not update question"));
    } finally {
      setSavingQuestion(false);
    }
  };

  const deleteAnswer = async (answerId) => {
    if (!window.confirm("Delete this answer?")) return;
    try {
      const result = await questionsService.deleteAnswer(id, answerId);
      applyQuestion(result.question || { answers: answers.filter((item) => String(item._id) !== String(answerId)) });
      invalidateQueries("questions:list");
      toast.info("Answer removed");
    } catch (errorResponse) {
      toast.error(getErrorMessage(errorResponse, "Could not delete answer"));
    }
  };

  if (loading) {
    return <div className="page-container"><LoadingState label="Loading question…" /></div>;
  }
  if (error) {
    return <div className="page-container"><ErrorState onRetry={refresh} description="This question could not be loaded." /></div>;
  }
  if (!question) {
    return <div className="page-container"><EmptyState title="Question not found" description="It may have been removed or the link is no longer valid." /></div>;
  }

  return (
    <div className="page-container">
      <Link to="/questions" className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-muted hover:text-brand">
        <ArrowLeft size={15} /> Back to questions
      </Link>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0 space-y-5">
          <article className="question-card p-5">
            {editingQuestion ? (
              <div className="space-y-4">
                <Field label="Title"><Input value={questionTitle} onChange={(event) => setQuestionTitle(event.target.value)} /></Field>
                <Field label="Details"><Textarea value={questionBody} onChange={(event) => setQuestionBody(event.target.value)} className="min-h-[220px]" /></Field>
                <Field label="Tags"><Input value={questionTags} onChange={(event) => setQuestionTags(event.target.value)} /></Field>
                <div className="flex justify-end gap-2">
                  <Button variant="ghost" onClick={() => setEditingQuestion(false)}>Cancel</Button>
                  <Button variant="primary" loading={savingQuestion} onClick={saveQuestion}>Save changes</Button>
                </div>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  {acceptedAnswerId && <Badge tone="success"><CheckCircle2 size={12} /> Solved</Badge>}
                  <h1 className="page-title">{question.title}</h1>
                </div>
                <p className="mt-3 flex flex-wrap items-center gap-3 text-xs text-muted">
                  <span>Asked {timeAgo(question.createdAt)}</span>
                  <span className="inline-flex items-center gap-1"><Eye size={13} /> {formatCount(question.views)} views</span>
                  <span className="inline-flex items-center gap-1"><MessageSquare size={13} /> {formatCount(answers.length)} answers</span>
                </p>
                <div className="mt-5"><MarkdownContent content={question.body} /></div>
                <TagList tags={question.tags || []} basePath="/questions" className="mt-5" />
              </>
            )}

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleVoteQuestion}
                  aria-pressed={votedQuestion}
                  className={cx("post-action border border-line", votedQuestion && "post-action-active")}
                >
                  <ArrowBigUp size={18} fill={votedQuestion ? "currentColor" : "none"} /> {formatCount(question.votes?.length || question.voteCount)} upvotes
                </button>
              </div>

              <div className="flex items-center gap-2">
                {author._id && (
                  <Link to={`/profile/${author._id}`} className="flex items-center gap-2">
                    <Avatar src={author.avatar} name={author.name} size={30} />
                    <span className="text-xs font-semibold text-ink">{author.name}</span>
                  </Link>
                )}
                {isAuthor && (
                  <>
                    <IconButton label="Edit question" onClick={() => setEditingQuestion(true)} className="h-8 w-8"><Pencil size={14} /></IconButton>
                    <IconButton label="Delete question" onClick={deleteQuestion} className="h-8 w-8 hover:text-danger"><Trash2 size={14} /></IconButton>
                  </>
                )}
              </div>
            </div>
          </article>

          <section>
            <h2 className="mb-3 text-base font-bold text-ink">{answers.length} {answers.length === 1 ? "Answer" : "Answers"}</h2>
            {answers.length ? (
              <div className="space-y-3">
                {answers.map((item) => {
                  const answerId = String(item._id);
                  const accepted = acceptedAnswerId === answerId;
                  const answerAuthor = item.author || {};
                  const answerVotes = item.upvotes || item.votes || [];
                  const answerVoted = item.viewerHasVoted ?? answerVotes.some((vote) => getId(vote) === String(authUser?._id));
                  const canDelete = getId(answerAuthor) === String(authUser?._id) || isAuthor;

                  return (
                    <article key={answerId} className={cx("answer-card p-4 sm:p-5", accepted && "answer-accepted")}>
                      <div className="flex gap-3">
                        <div className="flex shrink-0 flex-col items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleVoteAnswer(answerId)}
                            aria-pressed={answerVoted}
                            aria-label="Upvote answer"
                            className={cx("icon-button h-9 w-9 border border-line", answerVoted && "bg-brandsoft text-brand")}
                          >
                            <ArrowBigUp size={19} fill={answerVoted ? "currentColor" : "none"} />
                          </button>
                          <span className="text-sm font-bold text-ink">{formatCount(answerVotes.length)}</span>
                          {accepted && <CheckCircle2 size={18} className="mt-1 text-success" />}
                        </div>

                        <div className="min-w-0 flex-1">
                          {accepted && <Badge tone="success" className="mb-3"><Check size={12} /> Accepted answer</Badge>}
                          <MarkdownContent content={item.body || item.text} />
                          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
                            <div className="flex items-center gap-2">
                              {answerAuthor._id && <Link to={`/profile/${answerAuthor._id}`}><Avatar src={answerAuthor.avatar} name={answerAuthor.name} size={28} /></Link>}
                              <span className="text-xs font-semibold text-ink">{answerAuthor.name || "Developer"}</span>
                              <span className="text-xs text-faint">· {timeAgo(item.createdAt)}</span>
                            </div>
                            <div className="flex items-center gap-1">
                              {isAuthor && !accepted && (
                                <Button variant="secondary" size="sm" onClick={() => handleAccept(answerId)}>
                                  <Check size={14} /> Accept
                                </Button>
                              )}
                              {canDelete && (
                                <IconButton label="Delete answer" onClick={() => deleteAnswer(answerId)} className="h-8 w-8 hover:text-danger">
                                  <Trash2 size={14} />
                                </IconButton>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <EmptyState
                icon={MessageSquare}
                title="No answers yet"
                description="Be the first developer to help solve this question."
                className="min-h-[180px]"
              />
            )}
          </section>

          <section className="panel p-5">
            <h2 className="text-base font-bold text-ink">Your answer</h2>
            <p className="mt-1 text-sm text-muted">Explain the solution clearly. Markdown and fenced code blocks are supported.</p>
            <form onSubmit={submitAnswer} className="mt-4 space-y-3">
              <Textarea
                value={answer}
                onChange={(event) => setAnswer(event.target.value)}
                className="min-h-[180px] font-mono text-[0.85rem]"
                placeholder={"Describe the solution…\n\n```js\n// Example code\n```"}
                maxLength={12000}
              />
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-muted">{answer.length.toLocaleString()} / 12,000 characters</span>
                <Button type="submit" variant="primary" loading={submitting} disabled={submitting}>
                  {!submitting && <Send size={15} />} Post answer
                </Button>
              </div>
            </form>
          </section>
        </div>

        <aside className="space-y-4">
          <section className="panel p-4">
            <h2 className="section-heading">Question details</h2>
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between gap-3"><dt className="text-muted">Status</dt><dd className="font-semibold text-ink">{acceptedAnswerId ? "Solved" : "Open"}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-muted">Answers</dt><dd className="font-semibold text-ink">{answers.length}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-muted">Upvotes</dt><dd className="font-semibold text-ink">{formatCount(question.votes?.length || question.voteCount)}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-muted">Views</dt><dd className="font-semibold text-ink">{formatCount(question.views)}</dd></div>
            </dl>
            <div className="divider my-4" />
            <p className="section-heading">Technologies</p>
            <TagList tags={question.tags || []} basePath="/questions" className="mt-2" />
          </section>

          <section className="panel p-4">
            <h2 className="section-heading">Related actions</h2>
            <div className="mt-3 space-y-1">
              <Link to="/questions/ask" className="sidebar-link"><Pencil size={16} /> Ask your own question</Link>
              <Link to="/questions" className="sidebar-link"><MessageSquare size={16} /> Browse all questions</Link>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
