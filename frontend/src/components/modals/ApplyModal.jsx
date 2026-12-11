import { useState } from "react";
import { Send, ShieldCheck, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { projects as projectsService } from "../../api/services";
import { invalidateQueries } from "../../api/queryCache";
import { getErrorMessage } from "../../utils/apiError";
import { Button } from "../ui/Button";
import { Field, Textarea } from "../ui/Field";
import Modal from "../ui/Modal";

export default function ApplyModal({ projectId, close, onApplied }) {
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    const value = message.trim();
    if (value.length < 20) {
      toast.error("Write at least 20 characters introducing yourself");
      return;
    }

    setLoading(true);
    try {
      const result = await projectsService.apply(projectId, { message: value });
      invalidateQueries("projects:");
      onApplied?.(result.project);
      toast.success("Application sent to the project owner");
      close();
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not send application"));
    } finally {
      setLoading(false);
    }
  };

  const footer = (
    <>
      <Button variant="secondary" onClick={close}>Cancel</Button>
      <Button variant="primary" onClick={submit} loading={loading} disabled={loading || message.trim().length < 20}>
        {!loading && <Send size={15} />} Send application
      </Button>
    </>
  );

  return (
    <Modal
      open
      onClose={close}
      title="Join the project team"
      description="Introduce yourself and explain how you can help"
      size="md"
      footer={footer}
    >
      <div className="space-y-4">
        <div className="flex gap-3 rounded-xl border border-line bg-surface2 p-4">
          <ShieldCheck size={19} className="mt-0.5 shrink-0 text-brand" />
          <p className="text-sm leading-6 text-muted">
            Mention relevant skills, past work, and the part of the project you'd like to own. The project owner sees your application and developer profile.
          </p>
        </div>

        <Field label="Your pitch" hint={`${message.length} / 500 characters · minimum 20`}>
          <Textarea
            data-autofocus
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            maxLength={500}
            className="min-h-[170px]"
            placeholder="Hi! I'm a frontend developer with experience in…"
          />
        </Field>

        <div className="flex items-center gap-2 rounded-lg bg-brandsoft px-3 py-2 text-xs text-brand">
          <Sparkles size={14} /> A focused, specific pitch stands out.
        </div>
      </div>
    </Modal>
  );
}
