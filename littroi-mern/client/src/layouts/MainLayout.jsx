import React, { Suspense, useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { Navbar } from "../components/shared/Navbar";
import { Footer } from "../components/shared/Footer";
import { SmoothScrollProvider } from "../components/animations/SmoothScroll";
import { PageTransition } from "../components/animations/PageTransition";
import { RouteSkeleton } from "../components/skeletons/PageSkeletons";

export function MainLayout() {
  const { pathname } = useLocation();
  const isAdmin = pathname.startsWith("/studio-hq");

  // Track SPA navigation in GA (scrolling to the top is handled by PageTransition)
  useEffect(() => {
    if (typeof window.gtag === "function") {
      window.gtag("config", "G-RM8VNFK9CK", {
        page_path: pathname + window.location.search,
      });
    }
  }, [pathname]);

  if (isAdmin) {
    return <Outlet />;
  }

  return (
    <SmoothScrollProvider>
      {/* The teal gradient every page shares. Pages paint their own copy too; this one stays put
          between pages, so a loading page or the curtain never shows a bare background. */}
      <div aria-hidden="true" className="home-teal-bg" />

      <div className="flex flex-col min-h-screen text-brand-text selection:bg-white selection:text-[#000A0A]">
        <Navbar />
        <main className="flex-grow">
          {/* While a page's code downloads, show a skeleton in that page's shape */}
          <Suspense fallback={<RouteSkeleton pathname={pathname} />}>
            <Outlet />
          </Suspense>
        </main>
        <Footer />
      </div>

      <PageTransition />
    </SmoothScrollProvider>
  );
}
