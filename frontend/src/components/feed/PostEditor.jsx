import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useSelector } from "react-redux";
import { toast } from "sonner";
import {
  Code2,
  Eye,
  ImagePlus,
  Info,
  Link2,
  PenLine,
  Save,
  Send,
  Trash2,
  X,
} from "lucide-react";
import { posts as postsService, upload } from "../../api/services";
import { invalidateQueries } from "../../api/queryCache";
import { getErrorMessage } from "../../utils/apiError";
import { formatDate, normalizeList, safeExternalUrl } from "../../utils/format";
import Avatar from "../ui/Avatar";
import { Button } from "../ui/Button";
import { Field, Input, Select, Textarea } from "../ui/Field";
import SectionCard from "../ui/SectionCard";
import Tabs from "../ui/Tabs";
import MarkdownContent from "./MarkdownContent";
import TagList from "./TagList";

const DRAFT_KEY = "devhub:post-draft";

const readDraft = () => {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export default function PostEditor() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const user = useSelector((state) => state.user.user);
  const initialDraft = useRef(readDraft());
  const kindParam = searchParams.get("kind");

  const [title, setTitle] = useState(initialDraft.current?.title || "");
  const [content, setContent] = useState(initialDraft.current?.content || "");
  const [tags, setTags] = useState(initialDraft.current?.tags || "");
  const [kind, setKind] = useState(kindParam === "resource" ? "resource" : initialDraft.current?.kind || "post");
  const [link, setLink] = useState(initialDraft.current?.link || "");
  const [imageUrl, setImageUrl] = useState(initialDraft.current?.image || "");
  const [videoUrl, setVideoUrl] = useState(initialDraft.current?.video || "");
  const [preview, setPreview] = useState(initialDraft.current?.image || initialDraft.current?.video || "");
  const [file, setFile] = useState(null);
  const [removeMedia, setRemoveMedia] = useState(false);
  const [mode, setMode] = useState("write");
  const [codeLanguage, setCodeLanguage] = useState("js");
  const [publishing, setPublishing] = useState(false);
  const [draftSavedAt, setDraftSavedAt] = useState(initialDraft.current?.savedAt || null);
  const textareaRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (kindParam === "resource") setKind("resource");
  }, [kindParam]);

  useEffect(() => {
    return () => {
      if (preview?.startsWith("blob:")) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  const draft = useMemo(
    () => ({ title, content, tags, kind, link, image: imageUrl, video: videoUrl }),
    [title, content, tags, kind, link, imageUrl, videoUrl]
  );

  const debouncedDraft = useDebouncedDraft(draft);

  useEffect(() => {
    const hasDraft = [debouncedDraft.title, debouncedDraft.content, debouncedDraft.tags, debouncedDraft.link]
      .some((value) => String(value || "").trim()) || Boolean(debouncedDraft.image || debouncedDraft.video);

    if (!hasDraft) {
      localStorage.removeItem(DRAFT_KEY);
      setDraftSavedAt(null);
      return;
    }

    const payload = { ...debouncedDraft, savedAt: Date.now() };
    localStorage.setItem(DRAFT_KEY, JSON.stringify(payload));
    setDraftSavedAt(payload.savedAt);
  }, [debouncedDraft]);

  const tagList = useMemo(() => normalizeList(tags), [tags]);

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

  const clearMedia = () => {
    setFile(null);
    setImageUrl("");
    setVideoUrl("");
    setPreview("");
    setRemoveMedia(true);
  };

  const insertCodeBlock = () => {
    const textarea = textareaRef.current;
    const start = textarea?.selectionStart ?? content.length;
    const end = textarea?.selectionEnd ?? content.length;
    const snippet = `\n\`\`\`${codeLanguage}\n// Write or paste code here\n\`\`\`\n`;
    const next = `${content.slice(0, start)}${snippet}${content.slice(end)}`;
    setContent(next);
    setMode("write");
    window.requestAnimationFrame(() => {
      textarea?.focus();
      const cursor = start + codeLanguage.length + 8;
      textarea?.setSelectionRange(cursor, cursor + 25);
    });
  };

  const saveDraftNow = () => {
    const payload = { ...draft, savedAt: Date.now() };
    localStorage.setItem(DRAFT_KEY, JSON.stringify(payload));
    setDraftSavedAt(payload.savedAt);
    toast.success("Draft saved on this device");
  };

  const clearDraft = () => {
    localStorage.removeItem(DRAFT_KEY);
    setTitle("");
    setContent("");
    setTags("");
    setLink("");
    setImageUrl("");
    setVideoUrl("");
    setPreview("");
    setFile(null);
    setRemoveMedia(false);
    setDraftSavedAt(null);
    toast.info("Draft cleared");
  };

  const publish = async () => {
    if (!content.trim() && !file && !imageUrl && !videoUrl && !link.trim()) {
      toast.error("Add content, a resource link, or an attachment first");
      return;
    }
    if (kind === "resource" && !safeExternalUrl(link.trim())) {
      toast.error("Add a valid http or https resource URL");
      return;
    }

    setPublishing(true);
    try {
      let image = removeMedia ? "" : imageUrl;
      let video = removeMedia ? "" : videoUrl;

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

      const result = await postsService.create({
        title: title.trim(),
        content: content.trim(),
        tags: tagList,
        kind,
        link: kind === "resource" ? link.trim() : "",
        image,
        video,
      });

      localStorage.removeItem(DRAFT_KEY);
      invalidateQueries("posts:feed");
      invalidateQueries("meta:");
      toast.success("Post published");
      navigate(result.post?._id ? `/post/${result.post._id}` : "/community");
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not publish post"));
    } finally {
      setPublishing(false);
    }
  };

  const footer = (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="sm" onClick={saveDraftNow}><Save size={15} /> Save draft</Button>
        <Button variant="ghost" size="sm" onClick={clearDraft}><Trash2 size={15} /> Clear</Button>
      </div>
      <div className="flex items-center gap-2">
        <Button variant="secondary" onClick={() => navigate(-1)}>Cancel</Button>
        <Button variant="primary" onClick={publish} loading={publishing} disabled={publishing}>
          {!publishing && <Send size={16} />} Publish
        </Button>
      </div>
    </div>
  );

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
      <div className="space-y-4">
        <section className="panel p-4 sm:p-5">
          <div className="mb-5 flex items-center gap-3">
            <Avatar src={user?.avatar} name={user?.name} size={40} />
            <div>
              <p className="text-sm font-bold text-ink">{user?.name || "Developer"}</p>
              <p className="text-xs text-muted">Publishing to the DevHub community</p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Title" hint="Optional, recommended for longer posts">
              <Input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={160} placeholder="What did you build or learn?" data-autofocus />
            </Field>
            <Field label="Content type">
              <Select value={kind} onChange={(event) => setKind(event.target.value)}>
                <option value="post">Discussion post</option>
                <option value="resource">Coding resource</option>
              </Select>
            </Field>
          </div>

          {kind === "resource" && (
            <Field label="Resource URL" className="mt-4" hint="Documentation, repository, article, or tool">
              <div className="relative">
                <Link2 size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
                <Input value={link} onChange={(event) => setLink(event.target.value)} className="pl-9" placeholder="https://example.com/guide" />
              </div>
            </Field>
          )}

          <Field label="Tags" className="mt-4" hint="Comma separated, up to 8 tags">
            <Input value={tags} onChange={(event) => setTags(event.target.value)} placeholder="react, performance, webassembly" />
          </Field>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <Tabs items={[{ id: "write", label: "Write", icon: PenLine }, { id: "preview", label: "Preview", icon: Eye }]} value={mode} onChange={setMode} />
            <div className="flex flex-wrap items-center gap-2">
              <Select value={codeLanguage} onChange={(event) => setCodeLanguage(event.target.value)} className="h-9 w-auto min-w-[110px] py-1.5 text-xs">
                <option value="js">JavaScript</option>
                <option value="ts">TypeScript</option>
                <option value="python">Python</option>
                <option value="bash">Bash</option>
                <option value="css">CSS</option>
                <option value="html">HTML</option>
                <option value="json">JSON</option>
              </Select>
              <Button variant="secondary" size="sm" onClick={insertCodeBlock}><Code2 size={15} /> Code block</Button>
              <Button variant="secondary" size="sm" onClick={() => fileInputRef.current?.click()}><ImagePlus size={15} /> Attach</Button>
              <input ref={fileInputRef} type="file" accept="image/*,video/mp4,video/webm" className="hidden" onChange={handleFile} />
            </div>
          </div>

          {mode === "write" ? (
            <Textarea
              ref={textareaRef}
              value={content}
              onChange={(event) => setContent(event.target.value)}
              className="mt-4 min-h-[320px] font-mono text-[0.88rem]"
              placeholder={"Share an idea, a technical write-up, or a snippet…\n\nMarkdown is supported:\n```js\nconst devhub = 'build together';\n```"}
              maxLength={12000}
            />
          ) : (
            <div className="mt-4 min-h-[320px] rounded-xl border border-line bg-surface2 p-5">
              {title && <h2 className="mb-3 text-lg font-bold text-ink">{title}</h2>}
              {content.trim() ? <MarkdownContent content={content} /> : <p className="text-sm text-muted">Nothing to preview yet.</p>}
              {tagList.length > 0 && <TagList tags={tagList} className="mt-4" />}
            </div>
          )}

          {preview && !removeMedia && (
            <div className="relative mt-4 overflow-hidden rounded-xl border border-line bg-surface2">
              {file?.type.startsWith("video/") || /\.mp4($|\?)/i.test(preview) ? (
                <video src={preview} controls className="max-h-80 w-full object-contain" />
              ) : (
                <img src={preview} alt="Attachment preview" className="max-h-80 w-full object-cover" />
              )}
              <button type="button" onClick={clearMedia} className="absolute right-2 top-2 rounded-lg bg-surface p-1.5 text-danger shadow-sm" aria-label="Remove attachment">
                <X size={15} />
              </button>
            </div>
          )}

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
            <span>{content.length.toLocaleString()} / 12,000 characters</span>
            <span>{draftSavedAt ? `Draft saved ${formatDate(draftSavedAt, { hour: "numeric", minute: "2-digit" })}` : "Draft autosaves locally"}</span>
          </div>
        </section>

        <div className="lg:hidden">{footer}</div>
      </div>

      <aside className="space-y-4">
        <SectionCard title="Writing tips">
          <ul className="space-y-3 text-sm text-muted">
            <li className="flex gap-2"><Info size={15} className="mt-0.5 shrink-0 text-brand" /> Lead with the problem, then show your approach.</li>
            <li className="flex gap-2"><Code2 size={15} className="mt-0.5 shrink-0 text-brand" /> Use fenced code blocks with a language for highlighting.</li>
            <li className="flex gap-2"><Link2 size={15} className="mt-0.5 shrink-0 text-brand" /> Add a resource URL when sharing documentation or tools.</li>
          </ul>
        </SectionCard>

        <SectionCard title="Markdown quick reference">
          <div className="space-y-2 text-xs text-muted">
            <p><span className="kbd">#</span> Heading · <span className="kbd">**</span> Bold · <span className="kbd">`</span> Inline code</p>
            <p><span className="kbd">- </span> List · <span className="kbd">&gt;</span> Quote · <span className="kbd">[ ]</span> Task</p>
            <pre className="overflow-x-auto rounded-lg border border-line bg-codebg p-2 font-mono text-[0.72rem] text-codeink">```js
{"console.log('hello');"}
```</pre>
          </div>
        </SectionCard>

        <SectionCard title="Draft">
          <p className="text-sm text-muted">
            Your draft is stored in this browser only. Attachments need to be selected again after a reload.
          </p>
          <p className="mt-3 text-xs text-faint">
            {draftSavedAt ? `Last saved ${formatDate(draftSavedAt, { hour: "numeric", minute: "2-digit" })}` : "No draft saved yet"}
          </p>
        </SectionCard>

        <div className="hidden lg:block panel p-4">{footer}</div>
      </aside>
    </div>
  );
}

function useDebouncedDraft(value, delay = 600) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delay);
    return () => window.clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}
