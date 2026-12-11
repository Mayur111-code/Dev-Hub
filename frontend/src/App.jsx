import { lazy, Suspense, useEffect } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { Toaster } from "sonner";
import ProtectedRoute from "./utils/ProtectedRoute";
import AppLayout from "./components/layout/AppLayout";
import ErrorBoundary from "./components/ErrorBoundary";
import Spinner from "./components/ui/Spinner";
import { useTheme } from "./context/ThemeContext";
import { clearQueryCache } from "./api/queryCache";
import { logout } from "./redux/userSlice";

const Login = lazy(() => import("./pages/Login"));
const Register = lazy(() => import("./pages/Register"));
const Home = lazy(() => import("./pages/Home"));
const Community = lazy(() => import("./pages/Community"));
const Explore = lazy(() => import("./pages/Explore"));
const Questions = lazy(() => import("./pages/Questions"));
const QuestionDetails = lazy(() => import("./pages/QuestionDetails"));
const AskQuestion = lazy(() => import("./pages/AskQuestion"));
const Projects = lazy(() => import("./pages/Projects"));
const ProjectDetails = lazy(() => import("./pages/ProjectDetails"));
const EditProject = lazy(() => import("./pages/EditProject"));
const Profile = lazy(() => import("./pages/Profile"));
const Notifications = lazy(() => import("./pages/Notifications"));
const CreatePost = lazy(() => import("./pages/CreatePost"));
const PostDetail = lazy(() => import("./pages/PostDetail"));
const SavedPosts = lazy(() => import("./pages/SavedPosts"));
const MyPosts = lazy(() => import("./pages/MyPosts"));
const Settings = lazy(() => import("./pages/Settings"));
const SearchResults = lazy(() => import("./pages/SearchResults"));
const Help = lazy(() => import("./pages/Help"));
const NotFound = lazy(() => import("./pages/NotFound"));

function PageLoader() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-canvas text-muted" role="status">
      <Spinner />
      <p className="text-sm font-semibold">Loading DevHub…</p>
    </div>
  );
}

function SessionWatcher() {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  useEffect(() => {
    const handleUnauthorized = () => {
      clearQueryCache();
      dispatch(logout());
      navigate("/login", { replace: true });
    };
    window.addEventListener("devhub:unauthorized", handleUnauthorized);
    return () => window.removeEventListener("devhub:unauthorized", handleUnauthorized);
  }, [dispatch, navigate]);

  return null;
}

function AppRoutes() {
  const { theme } = useTheme();
  const location = useLocation();
  const routeKey = `${location.pathname}${location.search}`;

  return (
    <>
      <SessionWatcher />
      <Toaster richColors closeButton position="top-right" theme={theme} duration={2800} />
      <ErrorBoundary resetKey={routeKey}>
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />

            <Route element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
              <Route path="/" element={<Home />} />
              <Route path="/feed" element={<Navigate to="/community" replace />} />
              <Route path="/community" element={<Community />} />
              <Route path="/explore" element={<Explore />} />
              <Route path="/questions" element={<Questions />} />
              <Route path="/questions/ask" element={<AskQuestion />} />
              <Route path="/questions/:id" element={<QuestionDetails />} />
              <Route path="/projects" element={<Projects />} />
              <Route path="/projects/:id/edit" element={<EditProject />} />
              <Route path="/projects/:id" element={<ProjectDetails />} />
              <Route path="/profile/:id" element={<Profile />} />
              <Route path="/notifications" element={<Notifications />} />
              <Route path="/create" element={<CreatePost />} />
              <Route path="/post/:id" element={<PostDetail />} />
              <Route path="/saved" element={<SavedPosts />} />
              <Route path="/my-posts" element={<MyPosts />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="/search" element={<SearchResults />} />
              <Route path="/help" element={<Help />} />
              <Route path="*" element={<NotFound />} />
            </Route>
          </Routes>
        </Suspense>
      </ErrorBoundary>
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </ErrorBoundary>
  );
}
