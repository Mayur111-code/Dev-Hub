import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { ArrowRight, Eye, EyeOff, Lock, Mail } from "lucide-react";
import { toast } from "sonner";
import { auth } from "../api/services";
import { setUser } from "../redux/userSlice";
import { getErrorMessage } from "../utils/apiError";
import AuthShell from "../components/layout/AuthShell";
import { Button } from "../components/ui/Button";
import { Field, Input } from "../components/ui/Field";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default function Login() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const savedEmail = localStorage.getItem("devhub:saved-email");
    if (savedEmail) {
      setEmail(savedEmail);
      setRememberMe(true);
    }
  }, []);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!emailPattern.test(email.trim())) return toast.error("Enter a valid email address");
    if (!password) return toast.error("Enter your password");

    setLoading(true);
    try {
      const result = await auth.login({ email: email.trim(), password });
      if (!result.token) throw new Error("Missing session token");

      dispatch(setUser({ user: result.user, token: result.token }));
      if (rememberMe) localStorage.setItem("devhub:saved-email", email.trim());
      else localStorage.removeItem("devhub:saved-email");

      toast.success(`Welcome back, ${result.user.name?.split(" ")[0] || "developer"}`);
      navigate(location.state?.from || "/", { replace: true });
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not sign in"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell>
      <p className="eyebrow">Welcome back</p>
      <h1 className="mt-2 text-2xl font-bold tracking-[-0.03em] text-ink">Sign in to DevHub</h1>
      <p className="mt-2 text-sm text-muted">Continue the conversations and projects you care about.</p>

      <form onSubmit={handleSubmit} className="mt-8 space-y-4">
        <Field label="Email address" htmlFor="login-email">
          <div className="relative">
            <Mail size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
            <Input
              id="login-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
              className="pl-9"
              data-autofocus
              required
            />
          </div>
        </Field>

        <Field label="Password" htmlFor="login-password">
          <div className="relative">
            <Lock size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
            <Input
              id="login-password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Your password"
              className="pl-9 pr-10"
              required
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

        <label className="flex w-fit cursor-pointer items-center gap-2 text-sm text-muted">
          <input
            type="checkbox"
            checked={rememberMe}
            onChange={(event) => setRememberMe(event.target.checked)}
            className="h-4 w-4 rounded border-line accent-[var(--brand)]"
          />
          Remember my email
        </label>

        <Button type="submit" variant="primary" size="lg" loading={loading} className="btn-block mt-2">
          {!loading && <ArrowRight size={16} />} Sign in
        </Button>
      </form>

      <p className="mt-7 border-t border-line pt-5 text-center text-sm text-muted">
        New to DevHub? <Link to="/register" className="link">Create an account</Link>
      </p>
    </AuthShell>
  );
}
