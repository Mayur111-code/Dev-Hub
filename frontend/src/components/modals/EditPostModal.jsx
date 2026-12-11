import { useEffect, useRef, useState } from "react";
import { ImagePlus, Link2, X } from "lucide-react";
import { toast } from "sonner";
import { posts as postsService, upload } from "../../api/services";
import { invalidateQueries } from "../../api/queryCache";
import { getErrorMessage } from "../../utils/apiError";
import { normalizeList, safeExternalUrl } from "../../utils/format";
import { Button } from "../ui/Button";
import { Field, Input, Select, Textarea } from "../ui/Field";
import Modal from "../ui/Modal";
import Tabs from "../ui/Tabs";
import MarkdownContent from "../feed/MarkdownContent";

export default function EditPostModal({ post, close, onSaved }) {
  const [title, setTitle] = useState(post.title || "");
  const [content, setContent] = useState(post.content || "");
  const [tags, setTags] = useState((post.tags || []).join(", "));
  const [kind, setKind] = useState(post.kind === "resource" ? "resource" : "post");
  const [link, setLink] = useState(post.link || "");
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(post.image || post.video || "");
  const [removeMedia, setRemoveMedia] = useState(false);
  const [mode, setMode] = useState("write");
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    return () => {
      if (preview?.startsWith("blob:")) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  const handleFile = (event) => {
    const selected = event.target.files?.[0];
    if (!selected) return;
    if (selected.size > 10 * 1024 * 1024) {
      toast.error("Files must be 10 MB or smaller");
      return;
    }
    setFile(selected);
    setRemoveMedia(false);
    setPreview(URL.createObjectURL(selected));
  };

  const handleSave = async () => {
    if (!content.trim() && !file && !preview) {
      toast.error("Add some content or an attachment");
      return;
    }
    if (kind === "resource" && !safeExternalUrl(link.trim())) {
      toast.error("Add a valid http or https resource URL");
      return;
    }

    setSaving(true);
    try {
      let image = post.image || "";
      let video = post.video || "";

      if (file) {
        const result = await upload.file(file);
        if (file.type.startsWith("video/")) {
          video = result.url;
          image = "";
        } else {
          image = result.url;
          video = "";
        }
      }
      if (removeMedia) {
        image = "";
        video = "";
      }

      const result = await postsService.update(post._id, {
        title: title.trim(),
        content: content.trim(),
        tags: normalizeList(tags),
        kind,
        link: kind === "resource" ? link.trim() : "",
        image,
        video,
      });

      invalidateQueries("posts:feed");
      invalidateQueries("posts:saved");
      invalidateQueries("meta:");
      onSaved?.(result.post);
      toast.success("Post updated");
      close();
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not update post"));
    } finally {
      setSaving(false);
    }
  };

  const footer = (
    <>
      <Button variant="ghost" onClick={close}>Cancel</Button>
      <Button variant="primary" loading={saving} onClick={handleSave}>Save changes</Button>
    </>
  );

  return (
    <Modal open onClose={close} title="Edit post" description="Update content, tags, and attachments" size="lg" footer={footer}>
      <div className="space-y-4">
        <Field label="Title" hint="Optional — useful for tutorials, resources, and longer posts.">
          <Input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={160} placeholder="A concise title" />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Type">
            <Select value={kind} onChange={(event) => setKind(event.target.value)}>
              <option value="post">Discussion post</option>
              <option value="resource">Coding resource</option>
            </Select>
          </Field>
          <Field label="Tags" hint="Comma separated">
            <Input value={tags} onChange={(event) => setTags(event.target.value)} placeholder="react, typescript, testing" />
          </Field>
        </div>

        {kind === "resource" && (
          <Field label="Resource URL">
            <div className="relative">
              <Link2 size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
              <Input
                value={link}
                onChange={(event) => setLink(event.target.value)}
                className="pl-9"
                placeholder="https://docs.example.com/guide"
              />
            </div>
          </Field>
        )}

        <div className="flex items-center justify-between gap-3">
          <Tabs
            items={[{ id: "write", label: "Write" }, { id: "preview", label: "Preview" }]}
            value={mode}
            onChange={setMode}
          />
          <Button variant="secondary" size="sm" onClick={() => fileInputRef.current?.click()}>
            <ImagePlus size={15} /> Replace media
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,video/mp4,video/webm"
            className="hidden"
            onChange={handleFile}
          />
        </div>

        {mode === "write" ? (
          <Textarea
            value={content}
            onChange={(event) => setContent(event.target.value)}
            className="min-h-[220px] font-mono text-[0.85rem]"
            placeholder="Write Markdown. Use ```js for syntax-highlighted code."
            maxLength={12000}
          />
        ) : (
          <div className="min-h-[220px] rounded-xl border border-line bg-surface2 p-4">
            {content.trim() ? <MarkdownContent content={content} /> : <p className="text-sm text-muted">Nothing to preview yet.</p>}
          </div>
        )}

        {preview && !removeMedia && (
          <div className="relative overflow-hidden rounded-xl border border-line bg-surface2">
            {file?.type.startsWith("video/") || /\.mp4($|\?)/i.test(preview) ? (
              <video src={preview} controls className="max-h-72 w-full object-contain" />
            ) : (
              <img src={preview} alt="Post attachment preview" className="max-h-72 w-full object-cover" />
            )}
            <button
              type="button"
              onClick={() => {
                setFile(null);
                setPreview("");
                setRemoveMedia(true);
              }}
              className="absolute right-2 top-2 rounded-lg bg-surface p-1.5 text-danger shadow-sm"
              aria-label="Remove attachment"
            >
              <X size={15} />
            </button>
          </div>
        )}
      </div>
    </Modal>
  );
}
