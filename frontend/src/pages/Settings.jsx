import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { LogOut, Monitor, Moon, ShieldCheck, Sun, UserRound } from "lucide-react";
import { toast } from "sonner";
import { clearQueryCache } from "../api/queryCache";
import { useTheme } from "../context/ThemeContext";
import { logout } from "../redux/userSlice";
import { cx } from "../utils/cx";
import { formatDate, getUsername } from "../utils/format";
import Avatar from "../components/ui/Avatar";
import { Button, ButtonLink } from "../components/ui/Button";
import PageHeader from "../components/ui/PageHeader";
import SectionCard from "../components/ui/SectionCard";

const themeOptions = [
  { id: "light", label: "Light", description: "Clean, high-contrast workspace", icon: Sun },
  { id: "dark", label: "Dark", description: "Comfortable for long coding sessions", icon: Moon },
  { id: "system", label: "System", description: "Match your device preference", icon: Monitor },
];

export default function Settings() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const user = useSelector((state) => state.user.user);
  const { preference, setPreference } = useTheme();

  const handleLogout = () => {
    clearQueryCache();
    dispatch(logout());
    toast.success("Signed out");
    navigate("/login");
  };

  return (
    <div className="page-container-narrow">
      <PageHeader eyebrow="Preferences" title="Settings" subtitle="Control your workspace appearance and session." />

      <div className="space-y-5">
        <SectionCard title="Appearance">
          <p className="mb-4 text-sm text-muted">Your theme preference is saved in this browser.</p>
          <div className="grid gap-3 sm:grid-cols-3">
            {themeOptions.map((option) => (
              <button
                key={option.id}
                type="button"
                onClick={() => setPreference(option.id)}
                aria-pressed={preference === option.id}
                className={cx(
                  "rounded-card border p-4 text-left transition-colors",
                  preference === option.id
                    ? "border-brandborder bg-brandsoft"
                    : "border-line bg-surface2 hover:border-linestrong"
                )}
              >
                <option.icon size={18} className={preference === option.id ? "text-brand" : "text-muted"} />
                <p className="mt-3 text-sm font-bold text-ink">{option.label}</p>
                <p className="mt-0.5 text-xs leading-5 text-muted">{option.description}</p>
              </button>
            ))}
          </div>
        </SectionCard>

        <SectionCard title="Account">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <Avatar src={user?.avatar} name={user?.name} size={52} square className="rounded-2xl" />
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-ink">{user?.name || "Developer"}</p>
                <p className="truncate text-xs text-muted">{getUsername(user)} · {user?.email}</p>
                {user?.createdAt && <p className="mt-0.5 text-xs text-faint">Member since {formatDate(user.createdAt)}</p>}
              </div>
            </div>
            {user?._id && (
              <ButtonLink to={`/profile/${user._id}`} variant="secondary"><UserRound size={15} /> View profile</ButtonLink>
            )}
          </div>
        </SectionCard>

        <SectionCard title="Security & session">
          <div className="flex items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-successsoft text-success"><ShieldCheck size={18} /></span>
            <div className="text-sm text-muted">
              <p className="font-semibold text-ink">JWT-secured session</p>
              <p className="mt-1 leading-6">Passwords are hashed on the server. Sign out to clear the local session and cached community data.</p>
            </div>
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            {user?._id && <ButtonLink to={`/profile/${user._id}?edit=1`} variant="secondary">Edit profile details</ButtonLink>}
            <Button variant="danger" onClick={handleLogout}><LogOut size={15} /> Sign out</Button>
          </div>
        </SectionCard>
      </div>
    </div>
  );
}
