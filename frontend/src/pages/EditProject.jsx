import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useSelector } from "react-redux";
import { ArrowLeft, Github, ImagePlus, Link2, Save, X } from "lucide-react";
import { toast } from "sonner";
import { projects as projectsService, upload } from "../api/services";
import { invalidateQueries } from "../api/queryCache";
import { useCachedQuery } from "../hooks/useCachedQuery";
import { getErrorMessage } from "../utils/apiError";
import { getId } from "../utils/postHelpers";
import { normalizeList, safeExternalUrl } from "../utils/format";
import { Button } from "../components/ui/Button";
import { Field, Input, Select, Textarea } from "../components/ui/Field";
import PageHeader from "../components/ui/PageHeader";
import SectionCard from "../components/ui/SectionCard";
import { EmptyState, ErrorState, LoadingState } from "../components/ui/States";

export default function EditProject() {
  const { id } = useParams();
  const navigate = useNavigate();
  const authUser = useSelector((state) => state.user.user);
  const { data, loading, error, refresh } = useCachedQuery(`project:${id}`, () => projectsService.byId(id), { ttl: 60_000 });

  const [form, setForm] = useState({
    title: "",
    description: "",
    techStack: "",
    rolesRequired: "",
    githubUrl: "",
    liveUrl: "",
    status: "open",
    teamSize: 1,
    image: "",
  });
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (!data) return;
    setForm({
      title: data.title || "",
      description: data.description || "",
      techStack: (data.techStack || data.tags || []).join(", "),
      rolesRequired: (data.rolesRequired || []).join(", "),
      githubUrl: data.githubUrl || "",
      liveUrl: data.liveUrl || "",
      status: ["open", "in-progress", "completed"].includes(data.status) ? data.status : "open",
      teamSize: data.teamSize || 1,
      image: data.image || "",
    });
    setPreview(data.image || "");
  }, [data]);

  useEffect(() => {
    return () => {
      if (preview?.startsWith("blob:")) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  const isOwner = Boolean(data && getId(data.owner) === String(authUser?._id));
  const currentTeamSize = data?.team?.length || 1;
  const setField = (key, value) => setForm((previous) => ({ ...previous, [key]: value }));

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
    if (form.title.trim().length < 3) next.title = "Use at least 3 characters";
    if (form.description.trim().length < 10) next.description = "Add at least 10 characters";
    if (!normalizeList(form.techStack).length) next.techStack = "Add at least one technology";
    if (form.githubUrl.trim() && !safeExternalUrl(form.githubUrl.trim())) next.githubUrl = "Use a valid http or https URL";
    if (form.liveUrl.trim() && !safeExternalUrl(form.liveUrl.trim())) next.liveUrl = "Use a valid http or https URL";
    if (Number(form.teamSize) < currentTeamSize) next.teamSize = `Cannot be smaller than the current team (${currentTeamSize})`;
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const save = async () => {
    if (!validate()) return;
    setSaving(true);
    try {
      let image = form.image;
      if (file) image = (await upload.file(file)).url;

      await projectsService.update(id, {
        title: form.title.trim(),
        description: form.description.trim(),
        techStack: normalizeList(form.techStack),
        tags: normalizeList(form.techStack),
        rolesRequired: normalizeList(form.rolesRequired),
        githubUrl: form.githubUrl.trim(),
        liveUrl: form.liveUrl.trim(),
        status: form.status,
        teamSize: Number(form.teamSize),
        image,
      });

      invalidateQueries("projects:");
      invalidateQueries("meta:");
      toast.success("Project updated");
      navigate(`/projects/${id}`);
    } catch (errorResponse) {
      toast.error(getErrorMessage(errorResponse, "Could not update project"));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="page-container-narrow"><LoadingState label="Loading project editor…" /></div>;
  }
  if (error) {
    return <div className="page-container-narrow"><ErrorState onRetry={refresh} description="The project editor could not be loaded." /></div>;
  }
  if (!data) {
    return <div className="page-container-narrow"><EmptyState title="Project not found" description="It may have been removed or the link is no longer valid." /></div>;
  }
  if (!isOwner) {
    return <div className="page-container-narrow"><EmptyState title="Editing unavailable" description="Only the project owner can change these details." /></div>;
  }

  const footer = (
    <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line pt-4">
      <Button variant="secondary" onClick={() => navigate(-1)}>Cancel</Button>
      <Button variant="primary" onClick={save} loading={saving}>{!saving && <Save size={15} />} Save changes</Button>
    </div>
  );

  return (
    <div className="page-container-narrow">
      <Link to={`/projects/${id}`} className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-muted hover:text-brand">
        <ArrowLeft size={15} /> Back to project
      </Link>
      <PageHeader eyebrow="Project editor" title="Edit project" subtitle="Keep your showcase accurate as the work evolves." />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_280px]">
        <div className="space-y-4">
          <section className="panel p-5">
            <div className="relative overflow-hidden rounded-xl border border-line bg-surface2">
              <div className="h-48 sm:h-64">
                {preview ? <img src={preview} alt="Project cover preview" className="h-full w-full object-cover" /> : <div className="cover-pattern h-full w-full" />}
              </div>
              <Button variant="secondary" size="sm" onClick={() => fileInputRef.current?.click()} className="absolute bottom-3 right-3">
                <ImagePlus size={15} /> Replace cover
              </Button>
              <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleFile} />
              {preview && (
                <button type="button" onClick={() => { setFile(null); setPreview(""); setField("image", ""); }} className="absolute right-3 top-3 rounded-lg bg-surface p-1.5 text-danger shadow-sm" aria-label="Remove cover">
                  <X size={15} />
                </button>
              )}
            </div>

            <div className="mt-5 space-y-4">
              <Field label="Project title" error={errors.title} htmlFor="edit-project-title">
                <Input id="edit-project-title" data-autofocus value={form.title} onChange={(event) => setField("title", event.target.value)} maxLength={140} />
              </Field>
              <Field label="Description" error={errors.description} hint="Explain the problem, approach, and current state">
                <Textarea value={form.description} onChange={(event) => setField("description", event.target.value)} maxLength={5000} className="min-h-[180px]" />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Technologies" hint="Comma separated" error={errors.techStack}>
                  <Input value={form.techStack} onChange={(event) => setField("techStack", event.target.value)} placeholder="React, Node.js, MongoDB" />
                </Field>
                <Field label="Roles needed" hint="Optional collaborator roles">
                  <Input value={form.rolesRequired} onChange={(event) => setField("rolesRequired", event.target.value)} placeholder="Frontend, UX, DevOps" />
                </Field>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="GitHub repository" error={errors.githubUrl}>
                  <div className="relative">
                    <Github size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
                    <Input value={form.githubUrl} onChange={(event) => setField("githubUrl", event.target.value)} className="pl-9" placeholder="https://github.com/…" />
                  </div>
                </Field>
                <Field label="Live demo" error={errors.liveUrl}>
                  <div className="relative">
                    <Link2 size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
                    <Input value={form.liveUrl} onChange={(event) => setField("liveUrl", event.target.value)} className="pl-9" placeholder="https://example.com" />
                  </div>
                </Field>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Status">
                  <Select value={form.status} onChange={(event) => setField("status", event.target.value)}>
                    <option value="open">Open to collaborators</option>
                    <option value="in-progress">In progress</option>
                    <option value="completed">Completed</option>
                  </Select>
                </Field>
                <Field label="Maximum team size" hint={`Current team: ${currentTeamSize}`} error={errors.teamSize}>
                  <Input type="number" min={currentTeamSize} max={100} value={form.teamSize} onChange={(event) => setField("teamSize", event.target.value)} />
                </Field>
              </div>
            </div>
          </section>

          <div className="lg:hidden panel p-4">{footer}</div>
        </div>

        <aside className="space-y-4">
          <SectionCard title="Showcase checklist">
            <ul className="space-y-3 text-sm text-muted">
              <li>Use a descriptive title and a concise problem statement.</li>
              <li>List the technologies a developer would actually encounter.</li>
              <li>Add both source code and a live demo when available.</li>
              <li>Set a realistic team size and the roles you need.</li>
            </ul>
          </SectionCard>
          <SectionCard title="Visibility">
            <p className="text-sm leading-6 text-muted">Updates appear immediately on the project page, discovery grid, and your profile portfolio.</p>
          </SectionCard>
          <div className="hidden lg:block panel p-4">{footer}</div>
        </aside>
      </div>
    </div>
  );
}
