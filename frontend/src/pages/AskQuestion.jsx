import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, CircleHelp, Info, Send } from "lucide-react";
import { toast } from "sonner";
import { questions as questionsService } from "../api/services";
import { invalidateQueries } from "../api/queryCache";
import { getErrorMessage } from "../utils/apiError";
import { normalizeList } from "../utils/format";
import { Button } from "../components/ui/Button";
import { Field, Input, Textarea } from "../components/ui/Field";
import PageHeader from "../components/ui/PageHeader";
import SectionCard from "../components/ui/SectionCard";
import Tabs from "../components/ui/Tabs";
import MarkdownContent from "../components/feed/MarkdownContent";
import TagList from "../components/feed/TagList";

export default function AskQuestion() {
  const navigate = useNavigate();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [tags, setTags] = useState("");
  const [mode, setMode] = useState("write");
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const tagList = normalizeList(tags);

  const validate = () => {
    const next = {};
    if (title.trim().length < 12) next.title = "Use at least 12 characters and describe the specific problem";
    if (body.trim().length < 30) next.body = "Add at least 30 characters of context, expected behavior, and what you tried";
    if (!tagList.length) next.tags = "Add at least one technology tag";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const submit = async (event) => {
    event.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    try {
      const result = await questionsService.create({ title: title.trim(), body: body.trim(), tags: tagList });
      invalidateQueries("questions:");
      invalidateQueries("meta:");
      toast.success("Question published");
      navigate(result.question?._id ? `/questions/${result.question._id}` : "/questions");
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not publish question"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page-container-narrow">
      <Link to="/questions" className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-muted hover:text-brand">
        <ArrowLeft size={15} /> Back to questions
      </Link>
      <PageHeader eyebrow="Q&A" title="Ask a question" subtitle="The more specific your question, the faster another developer can help." />

      <form onSubmit={submit} className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_280px]">
        <div className="space-y-4">
          <section className="panel space-y-4 p-5">
            <Field label="Question title" hint="A concise, specific summary of the problem" error={errors.title} htmlFor="question-title">
              <Input
                id="question-title"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="Why does my React effect run twice in development?"
                maxLength={180}
                data-autofocus
              />
            </Field>

            <Field label="Details" hint="Include expected behavior, what happened, error messages, and relevant code" error={errors.body}>
              <div className="mb-2 flex items-center justify-between gap-3">
                <Tabs items={[{ id: "write", label: "Write" }, { id: "preview", label: "Preview" }]} value={mode} onChange={setMode} />
                <span className="text-xs text-muted">Markdown supported</span>
              </div>
              {mode === "write" ? (
                <Textarea
                  value={body}
                  onChange={(event) => setBody(event.target.value)}
                  className="min-h-[300px] font-mono text-[0.85rem]"
                  placeholder={"Describe the problem…\n\nWhat I expected:\nWhat happened instead:\n\n```js\n// Relevant code\n```"}
                  maxLength={12000}
                />
              ) : (
                <div className="min-h-[300px] rounded-xl border border-line bg-surface2 p-4">
                  {body.trim() ? <MarkdownContent content={body} /> : <p className="text-sm text-muted">Nothing to preview yet.</p>}
                </div>
              )}
            </Field>

            <Field label="Tags" hint="Comma separated, up to 5 technology tags" error={errors.tags}>
              <Input value={tags} onChange={(event) => setTags(event.target.value)} placeholder="react, hooks, typescript" />
            </Field>
            {tagList.length > 0 && <TagList tags={tagList} />}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
              <span className="text-xs text-muted">{body.length.toLocaleString()} / 12,000 characters</span>
              <div className="flex gap-2">
                <Button type="button" variant="secondary" onClick={() => navigate(-1)}>Cancel</Button>
                <Button type="submit" variant="primary" loading={submitting} disabled={submitting}>
                  {!submitting && <Send size={15} />} Publish question
                </Button>
              </div>
            </div>
          </section>
        </div>

        <aside className="space-y-4">
          <SectionCard title="Write a good question">
            <ul className="space-y-3 text-sm text-muted">
              <li className="flex gap-2"><Info size={15} className="mt-0.5 shrink-0 text-brand" /> Put the exact error or unexpected behavior in the details.</li>
              <li className="flex gap-2"><Info size={15} className="mt-0.5 shrink-0 text-brand" /> Include the smallest code sample that reproduces the issue.</li>
              <li className="flex gap-2"><Info size={15} className="mt-0.5 shrink-0 text-brand" /> Mention versions and the environment where it occurs.</li>
              <li className="flex gap-2"><Info size={15} className="mt-0.5 shrink-0 text-brand" /> Return later to accept the answer that solved it.</li>
            </ul>
          </SectionCard>

          <SectionCard title="After publishing">
            <div className="flex gap-3">
              <CircleHelp size={18} className="mt-0.5 shrink-0 text-brand" />
              <p className="text-sm leading-6 text-muted">Other developers can answer and vote. As the author, you can accept one answer as the verified solution.</p>
            </div>
          </SectionCard>
        </aside>
      </form>
    </div>
  );
}
