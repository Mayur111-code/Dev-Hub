import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { ArrowRight, Camera, Eye, EyeOff, Mail, User, X } from "lucide-react";
import { toast } from "sonner";
import { auth } from "../api/services";
import { clearQueryCache } from "../api/queryCache";
import { setUser } from "../redux/userSlice";
import { getErrorMessage } from "../utils/apiError";
import AuthShell from "../components/layout/AuthShell";
import Avatar from "../components/ui/Avatar";
import { Button } from "../components/ui/Button";
import { Field, Input } from "../components/ui/Field";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default function Register() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    return () => {
      if (preview?.startsWith("blob:")) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  const validate = () => {
    const nextErrors = {};
    if (name.trim().length < 2) nextErrors.name = "Enter your full name";
    if (!emailPattern.test(email.trim())) nextErrors.email = "Enter a valid email address";
    if (password.length < 8) nextErrors.password = "Use at least 8 characters";
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleFile = (event) => {
    const selected = event.target.files?.[0];
    if (!selected) return;
    if (!selected.type.startsWith("image/")) return toast.error("Choose an image file");
    if (selected.size > 5 * 1024 * 1024) return toast.error("Profile photos must be 5 MB or smaller");
    setFile(selected);
    setPreview(URL.createObjectURL(selected));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!validate()) return;

    setLoading(true);
    try {
      const payload = new FormData();
      payload.append("name", name.trim());
      payload.append("email", email.trim().toLowerCase());
      payload.append("password", password);
      if (file) payload.append("file", file);

      const result = await auth.register(payload);
      if (!result.token) throw new Error("Missing session token");

      clearQueryCache();
      dispatch(setUser({ user: result.user, token: result.token }));
      toast.success(`Welcome to DevHub, ${result.user.name?.split(" ")[0] || "developer"}`);
      navigate("/", { replace: true });
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not create account"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell>
      <p className="eyebrow">Join the community</p>
      <h1 className="mt-2 text-2xl font-bold tracking-[-0.03em] text-ink">Create your developer profile</h1>
      <p className="mt-2 text-sm text-muted">Share what you build, ask better questions, and meet people who ship.</p>

      <form onSubmit={handleSubmit} className="mt-7 space-y-4">
        <div className="flex items-center gap-3">
          <div className="relative">
            {preview ? (
              <img src={preview} alt="Profile preview" className="h-16 w-16 rounded-2xl border border-line object-cover" />
            ) : (
              <Avatar name={name || "New Developer"} size={64} square className="rounded-2xl" />
            )}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="absolute -bottom-1 -right-1 rounded-lg border border-line bg-surface p-1.5 text-brand shadow-sm"
              aria-label="Add profile photo"
            >
              <Camera size={14} />
            </button>
            {preview && (
              <button
                type="button"
                onClick={() => {
                  setFile(null);
                  setPreview("");
                }}
                className="absolute -left-1 -top-1 rounded-lg border border-line bg-surface p-1 text-danger shadow-sm"
                aria-label="Remove profile photo"
              >
                <X size={12} />
              </button>
            )}
            <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleFile} />
          </div>
          <div>
            <p className="text-sm font-semibold text-ink">Profile photo</p>
            <p className="text-xs text-muted">Optional · JPG, PNG, WebP or GIF up to 5 MB</p>
          </div>
        </div>

        <Field label="Full name" htmlFor="register-name" error={errors.name}>
          <div className="relative">
            <User size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
            <Input
              id="register-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Ada Lovelace"
              autoComplete="name"
              className="pl-9"
              data-autofocus
            />
          </div>
        </Field>

        <Field label="Email address" htmlFor="register-email" error={errors.email}>
          <div className="relative">
            <Mail size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
            <Input
              id="register-email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              className="pl-9"
            />
          </div>
        </Field>

        <Field label="Password" htmlFor="register-password" hint="At least 8 characters" error={errors.password}>
          <div className="relative">
            <Input
              id="register-password"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Create a strong password"
              autoComplete="new-password"
              className="pr-10"
            />
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-faint hover:text-ink"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </Field>

        <Button type="submit" variant="primary" size="lg" loading={loading} className="btn-block">
          {!loading && <ArrowRight size={16} />} Create account
        </Button>
      </form>

      <p className="mt-6 border-t border-line pt-5 text-center text-sm text-muted">
        Already a member? <Link to="/login" className="link">Sign in</Link>
      </p>
    </AuthShell>
  );
}
