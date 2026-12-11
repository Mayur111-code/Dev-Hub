import { useCallback, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { Bookmark, ChevronDown, FileText, LogOut, Settings, UserRound } from "lucide-react";
import { toast } from "sonner";
import { clearQueryCache } from "../../api/queryCache";
import { logout as logoutAction } from "../../redux/userSlice";
import { useOutsideClick } from "../../hooks/useOutsideClick";
import { getUsername } from "../../utils/format";
import Avatar from "../ui/Avatar";
import ThemeToggle from "./ThemeToggle";

export default function ProfileMenu() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const user = useSelector((state) => state.user.user);
  const containerRef = useRef(null);
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  useOutsideClick(containerRef, close, open);

  const profilePath = user?._id ? `/profile/${user._id}` : "/settings";

  const handleLogout = () => {
    clearQueryCache();
    dispatch(logoutAction());
    setOpen(false);
    toast.success("Signed out");
    navigate("/login");
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="flex items-center gap-1 rounded-full border border-line p-0.5 transition-colors hover:border-linestrong"
      >
        <Avatar src={user?.avatar} name={user?.name} size={32} />
        <ChevronDown size={14} className="mr-1 hidden text-muted lg:block" />
      </button>

      {open && (
        <div className="dropdown right-0 top-[calc(100%+10px)] w-64" role="menu">
          <div className="flex items-center gap-3 px-3 py-3">
            <Avatar src={user?.avatar} name={user?.name} size={38} />
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-ink">{user?.name || "Developer"}</p>
              <p className="truncate text-xs text-muted">{getUsername(user)}</p>
            </div>
          </div>
          <div className="divider mx-2" />

          <Link to={profilePath} onClick={close} className="dropdown-item" role="menuitem">
            <UserRound size={16} /> My Profile
          </Link>
          <Link to="/my-posts" onClick={close} className="dropdown-item" role="menuitem">
            <FileText size={16} /> My Posts
          </Link>
          <Link to="/saved" onClick={close} className="dropdown-item" role="menuitem">
            <Bookmark size={16} /> Saved Posts
          </Link>
          <Link to="/settings" onClick={close} className="dropdown-item" role="menuitem">
            <Settings size={16} /> Settings
          </Link>

          <div className="mx-2 my-1 flex items-center justify-between rounded-lg bg-surface2 px-2.5 py-1.5">
            <span className="text-xs font-semibold text-muted">Appearance</span>
            <ThemeToggle />
          </div>

          <div className="divider mx-2" />
          <button type="button" onClick={handleLogout} className="dropdown-item dropdown-item-danger" role="menuitem">
            <LogOut size={16} /> Logout
          </button>
        </div>
      )}
    </div>
  );
}
