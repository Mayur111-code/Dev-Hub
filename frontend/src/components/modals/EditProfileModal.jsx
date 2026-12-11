import { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Camera, ImagePlus, Link2, MapPin, UserRound, X } from "lucide-react";
import { toast } from "sonner";
import { upload, users } from "../../api/services";
import { invalidateQueries } from "../../api/queryCache";
import { setUser } from "../../redux/userSlice";
import { getErrorMessage } from "../../utils/apiError";
import { normalizeList, safeExternalUrl } from "../../utils/format";
import Avatar from "../ui/Avatar";
import { Button } from "../ui/Button";
import { Field, Input, Textarea } from "../ui/Field";
import Modal from "../ui/Modal";

const initialState = (user) => ({
  name: user?.name || "",
  username: user?.username || "",
  headline: user?.headline || "",
  bio: user?.bio || "",
  location: user?.location || "",
  website: user?.website || "",
  github: user?.github || "",
  linkedin: user?.linkedin || "",
  skills: (user?.skills || []).join(", "),
  experience: user?.experience || "",
  avatar: user?.avatar || "",
  coverImage: user?.coverImage || "",
});

export default function EditProfileModal({ open, user, close, onSaved }) {
  const dispatch = useDispatch();
  const token = useSelector((state) => state.user.token);
  const currentUser = useSelector((state) => state.user.user);
  const [form, setForm] = useState(() => initialState(user));
  const [avatarFile, setAvatarFile] = useState(null);
  const [coverFile, setCoverFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState(user?.avatar || "");
  const [coverPreview, setCoverPreview] = useState(user?.coverImage || "");
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});
  const avatarInputRef = useRef(null);
  const coverInputRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    setForm(initialState(user));
    setAvatarPreview(user?.avatar || "");
    setCoverPreview(user?.coverImage || "");
    setAvatarFile(null);
    setCoverFile(null);
    setErrors({});
  }, [open, user]);

  useEffect(() => {
    return () => {
      if (avatarPreview?.startsWith("blob:")) URL.revokeObjectURL(avatarPreview);
      if (coverPreview?.startsWith("blob:")) URL.revokeObjectURL(coverPreview);
    };
  }, [avatarPreview, coverPreview]);

  const setField = (key, value) => setForm((previous) => ({ ...previous, [key]: value }));

  const chooseImage = (event, kind) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) return toast.error("Choose an image file");
    if (file.size > 10 * 1024 * 1024) return toast.error("Images must be 10 MB or smaller");
    const preview = URL.createObjectURL(file);
    if (kind === "avatar") {
      setAvatarFile(file);
      setAvatarPreview(preview);
    } else {
      setCoverFile(file);
      setCoverPreview(preview);
    }
  };

  const validate = () => {
    const next = {};
    if (form.name.trim().length < 2) next.name = "Name is required";
    if (form.username.trim() && !/^[a-z0-9._-]{3,30}$/.test(form.username.trim().toLowerCase())) {
      next.username = "Use 3–30 lowercase letters, numbers, dots, dashes, or underscores";
    }
    ["website", "github", "linkedin"].forEach((field) => {
      const value = form[field].trim();
      if (value && !safeExternalUrl(value)) next[field] = "Enter a valid http or https URL";
    });
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const save = async () => {
    if (!validate()) return;
    setSaving(true);
    try {
      let avatar = form.avatar;
      let coverImage = form.coverImage;
      if (avatarFile) avatar = (await upload.file(avatarFile)).url;
      if (coverFile) coverImage = (await upload.file(coverFile)).url;

      const result = await users.updateProfile({
        name: form.name.trim(),
        username: form.username.trim().toLowerCase(),
        headline: form.headline.trim(),
        bio: form.bio.trim(),
        location: form.location.trim(),
        website: form.website.trim(),
        github: form.github.trim(),
        linkedin: form.linkedin.trim(),
        skills: normalizeList(form.skills),
        experience: form.experience.trim(),
        avatar,
        coverImage,
      });

      if (result.user?._id === currentUser?._id && token) {
        dispatch(setUser({ user: result.user, token }));
      }
      invalidateQueries("profile:");
      invalidateQueries("posts:");
      invalidateQueries("meta:");
      invalidateQueries("auth:me");
      onSaved?.(result.user);
      toast.success("Profile updated");
      close();
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not update profile"));
    } finally {
      setSaving(false);
    }
  };

  const footer = (
    <>
      <Button variant="ghost" onClick={close}>Cancel</Button>
      <Button variant="primary" onClick={save} loading={saving}>Save profile</Button>
    </>
  );

  return (
    <Modal open={open} onClose={close} title="Edit developer profile" description="Build a clear identity around what you do and ship" size="lg" footer={footer}>
      <div className="space-y-5">
        <div className="relative overflow-hidden rounded-xl border border-line bg-surface2">
          <div className="h-28 sm:h-36">
            {coverPreview ? (
              <img src={coverPreview} alt="Profile cover preview" className="h-full w-full object-cover" />
            ) : (
              <div className="cover-pattern h-full w-full" />
            )}
          </div>
          <button
            type="button"
            onClick={() => coverInputRef.current?.click()}
            className="absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-lg bg-surface px-2.5 py-1.5 text-xs font-bold text-ink shadow-sm"
          >
            <ImagePlus size={14} /> Change cover
          </button>
          <input ref={coverInputRef} type="file" accept="image/*" className="hidden" onChange={(event) => chooseImage(event, "cover")} />
          {coverPreview && (
            <button type="button" onClick={() => { setCoverFile(null); setCoverPreview(""); setField("coverImage", ""); }} className="absolute right-3 top-12 rounded-lg bg-surface p-1.5 text-danger shadow-sm" aria-label="Remove cover">
              <X size={14} />
            </button>
          )}

          <div className="relative -mt-10 flex items-end gap-3 px-4 pb-4">
            <div className="relative">
              {avatarPreview ? (
                <img src={avatarPreview} alt="Avatar preview" className="h-20 w-20 rounded-2xl border-4 border-surface object-cover" />
              ) : (
                <Avatar name={form.name || "Developer"} size={80} square className="rounded-2xl border-4 border-surface" />
              )}
              <button type="button" onClick={() => avatarInputRef.current?.click()} className="absolute -bottom-1 -right-1 rounded-lg border border-line bg-surface p-1.5 text-brand shadow-sm" aria-label="Change avatar">
                <Camera size={14} />
              </button>
              <input ref={avatarInputRef} type="file" accept="image/*" className="hidden" onChange={(event) => chooseImage(event, "avatar")} />
            </div>
            <div className="pb-1">
              <p className="text-sm font-bold text-ink">{form.name || "Developer"}</p>
              <p className="text-xs text-muted">{form.headline || "Add a professional headline"}</p>
            </div>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Full name" error={errors.name} htmlFor="profile-name">
            <div className="relative">
              <UserRound size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
              <Input id="profile-name" data-autofocus value={form.name} onChange={(event) => setField("name", event.target.value)} className="pl-9" maxLength={80} />
            </div>
          </Field>
          <Field label="Username" hint="Letters, numbers, dots, dashes, underscores" error={errors.username}>
            <Input value={form.username} onChange={(event) => setField("username", event.target.value)} placeholder="ada.lovelace" maxLength={30} />
          </Field>
        </div>

        <Field label="Professional headline" hint="E.g. Full-stack engineer · Rust & distributed systems">
          <Input value={form.headline} onChange={(event) => setField("headline", event.target.value)} maxLength={120} />
        </Field>

        <Field label="Bio" hint={`${form.bio.length} / 500 characters`}>
          <Textarea value={form.bio} onChange={(event) => setField("bio", event.target.value)} maxLength={500} placeholder="What do you build, and what are you learning?" />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Location">
            <div className="relative">
              <MapPin size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
              <Input value={form.location} onChange={(event) => setField("location", event.target.value)} className="pl-9" maxLength={100} placeholder="Nashik, India" />
            </div>
          </Field>
          <Field label="Skills" hint="Comma separated, up to 20">
            <Input value={form.skills} onChange={(event) => setField("skills", event.target.value)} placeholder="React, Node.js, PostgreSQL" />
          </Field>
        </div>

        <Field label="Experience" hint="Roles, notable work, open source, and technical focus">
          <Textarea value={form.experience} onChange={(event) => setField("experience", event.target.value)} maxLength={1200} className="min-h-[110px]" placeholder="Senior frontend engineer with six years building design systems…" />
        </Field>

        <div className="grid gap-4 sm:grid-cols-3">
          {[
            ["website", "Website"],
            ["github", "GitHub"],
            ["linkedin", "LinkedIn"],
          ].map(([key, label]) => (
            <Field key={key} label={label} error={errors[key]}>
              <div className="relative">
                <Link2 size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
                <Input value={form[key]} onChange={(event) => setField(key, event.target.value)} className="pl-9" placeholder="https://…" />
              </div>
            </Field>
          ))}
        </div>
      </div>
    </Modal>
  );
}
