import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Github, ImagePlus, Link2, X } from "lucide-react";
import { toast } from "sonner";
import { projects as projectsService, upload } from "../../api/services";
import { invalidateQueries } from "../../api/queryCache";
import { getErrorMessage } from "../../utils/apiError";
import { normalizeList, safeExternalUrl } from "../../utils/format";
import { Button } from "../ui/Button";
import { Field, Input, Select, Textarea } from "../ui/Field";
import Modal from "../ui/Modal";

export default function CreateProjectModal({ open, close }) {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [techStack, setTechStack] = useState("");
  const [githubUrl, setGithubUrl] = useState("");
  const [liveUrl, setLiveUrl] = useState("");
  const [status, setStatus] = useState("open");
  const [lookingFor, setLookingFor] = useState("");
  const [teamSize, setTeamSize] = useState(3);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [creating, setCreating] = useState(false);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    return () => {
      if (preview?.startsWith("blob:")) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  const handleFile = (event) => {
    const selected = event.target.files?.[0];
    if (!selected) return;
    if (!selected.type.startsWith("image/")) return toast.error("Choose an image file");
    if (selected.size > 10 * 1024 * 1024) return toast.error("Cover images must be 10 MB or smaller");
    setFile(selected);
    setPreview(URL.createObjectURL(selected));
  };

  const validate = () => {
    const next = {};
    if (title.trim().length < 4) next.title = "Use at least 4 characters";
    if (description.trim().length < 20) next.description = "Add at least 20 characters about the project";
    if (!normalizeList(techStack).length) next.techStack = "Add at least one technology";
    if (githubUrl.trim() && !safeExternalUrl(githubUrl.trim())) next.githubUrl = "Use a valid http or https URL";
    if (liveUrl.trim() && !safeExternalUrl(liveUrl.trim())) next.liveUrl = "Use a valid http or https URL";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setCreating(true);
    try {
      let coverUrl = "";
      if (file) {
        const result = await upload.file(file);
        coverUrl = result.url;
      }

      const result = await projectsService.create({
        title: title.trim(),
        description: description.trim(),
        techStack: normalizeList(techStack),
        tags: normalizeList(techStack),
        githubUrl: githubUrl.trim(),
        liveUrl: liveUrl.trim(),
        status,
        rolesRequired: normalizeList(lookingFor),
        teamSize: Number(teamSize),
        image: coverUrl,
      });

      invalidateQueries("projects:");
      invalidateQueries("meta:");
      toast.success("Project published");
      close();
      if (result.project?._id) navigate(`/projects/${result.project._id}`);
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not create project"));
    } finally {
      setCreating(false);
    }
  };

  const footer = (
    <>
      <Button variant="ghost" onClick={close}>Cancel</Button>
      <Button variant="primary" loading={creating} onClick={handleSubmit}>Publish project</Button>
    </>
  );

  return (
    <Modal open={open} onClose={close} title="Showcase a project" description="Add the context and links developers need to explore your work" size="lg" footer={footer}>
      <div className="space-y-4">
        <Field label="Project title" error={errors.title} htmlFor="project-title">
          <Input id="project-title" data-autofocus value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Open source analytics dashboard" maxLength={120} />
        </Field>

        <Field label="Description" hint="Explain the problem, approach, and current state" error={errors.description} htmlFor="project-description">
          <Textarea id="project-description" value={description} onChange={(event) => setDescription(event.target.value)} placeholder="What does this project do, and which technical decisions matter?" maxLength={2000} />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Technologies" hint="Comma separated" error={errors.techStack}>
            <Input value={techStack} onChange={(event) => setTechStack(event.target.value)} placeholder="React, Node.js, MongoDB" />
          </Field>
          <Field label="Status">
            <Select value={status} onChange={(event) => setStatus(event.target.value)}>
              <option value="open">Open to collaborators</option>
              <option value="in-progress">In progress</option>
              <option value="completed">Completed</option>
            </Select>
          </Field>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="GitHub repository" error={errors.githubUrl}>
            <div className="relative">
              <Github size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
              <Input value={githubUrl} onChange={(event) => setGithubUrl(event.target.value)} className="pl-9" placeholder="https://github.com/…" />
            </div>
          </Field>
          <Field label="Live demo" error={errors.liveUrl}>
            <div className="relative">
              <Link2 size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
              <Input value={liveUrl} onChange={(event) => setLiveUrl(event.target.value)} className="pl-9" placeholder="https://example.com" />
            </div>
          </Field>
        </div>

        <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_150px]">
          <Field label="Looking for collaborators" hint="Optional — comma separated roles or skills">
            <Input value={lookingFor} onChange={(event) => setLookingFor(event.target.value)} placeholder="Frontend developer, accessibility reviewer" />
          </Field>
          <Field label="Maximum team size">
            <Input type="number" min="1" max="100" value={teamSize} onChange={(event) => setTeamSize(event.target.value)} />
          </Field>
        </div>

        <Field label="Cover image" hint="Optional · JPG, PNG, WebP, GIF or AVIF up to 10 MB">
          <Button variant="secondary" onClick={() => fileInputRef.current?.click()}><ImagePlus size={15} /> Choose cover</Button>
          <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleFile} />
        </Field>

        {preview && (
          <div className="relative overflow-hidden rounded-xl border border-line bg-surface2">
            <img src={preview} alt="Project cover preview" className="h-44 w-full object-cover" />
            <button type="button" onClick={() => { setFile(null); setPreview(""); }} className="absolute right-2 top-2 rounded-lg bg-surface p-1.5 text-danger shadow-sm" aria-label="Remove cover image">
              <X size={15} />
            </button>
          </div>
        )}
      </div>
    </Modal>
  );
}
