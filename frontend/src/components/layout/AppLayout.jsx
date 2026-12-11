import { useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { auth } from "../../api/services";
import { useCachedQuery } from "../../hooks/useCachedQuery";
import { setUser } from "../../redux/userSlice";
import { BookmarksProvider } from "../../context/BookmarksContext";
import Navbar from "./Navbar";
import MobileNav from "./MobileNav";
import Footer from "./Footer";

function ScrollToTop() {
  const { pathname, search } = useLocation();
  useEffect(() => {
    // Some browsers return a Promise from scrollTo. An effect must return
    // undefined or a cleanup function, never that Promise.
    window.scrollTo(0, 0);
  }, [pathname, search]);
  return null;
}

function RefreshCurrentUser() {
  const dispatch = useDispatch();
  const token = useSelector((state) => state.user.token);
  const { data } = useCachedQuery("auth:me", () => auth.me(), {
    enabled: Boolean(token),
    ttl: 5 * 60_000,
  });

  useEffect(() => {
    if (data?._id && token) dispatch(setUser({ user: data, token }));
  }, [data, dispatch, token]);

  return null;
}

export default function AppLayout() {
  return (
    <BookmarksProvider>
      <RefreshCurrentUser />
      <ScrollToTop />
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[300] focus:rounded-lg focus:bg-brand focus:px-4 focus:py-2 focus:text-brandink"
      >
        Skip to content
      </a>
      <Navbar />
      <main id="main-content" className="app-main">
        <Outlet />
      </main>
      <Footer />
      <MobileNav />
    </BookmarksProvider>
  );
}
