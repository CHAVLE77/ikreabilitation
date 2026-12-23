import React, { Suspense, lazy, useEffect } from "react";
import { Routes, Route, useLocation } from "react-router-dom";

import Navbar from "./components/navbar";
import Hero from "./components/hero";
import About from "./components/about";
import Services from "./components/services";
import Team from "./components/team";
import Contact from "./components/contact";
import Banner from "./components/banner";
import PageLoader from "./components/pageLoader";
import ChatLauncher from "./components/chat/ChatLauncher";
import { SITE_URL, pageFor } from "./seo";
import { BOOKING_HASH } from "./booking";
// lazy-loaded routes — არ ჩაიტვირთება საწყის ბანდლში
const ServicesPage = lazy(() => import("./pages/servicesPage"));
const AboutPage = lazy(() => import("./pages/aboutPage"));
const TeamPage = lazy(() => import("./pages/teamPage"));
const GalleryPage = lazy(() => import("./pages/galleryPage"));
const AdminRoot = lazy(() => import("./admin/AdminRoot"));
const FizioPage = lazy(() => import("./pages/fizioPage"));
const FizikuriPage = lazy(() => import("./pages/fizikuriPage"));
const NotFoundPage = lazy(() => import("./pages/notFoundPage"));

function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    if ("scrollRestoration" in window.history) {
      window.history.scrollRestoration = "manual";
    }

    // გვერდის ჩატვირთვისას/დარეფრეშებისას თავში დაბრუნება
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });

    // თუ ბრაუზერმა რენდერის შემდეგ სცადა წინა პოზიციაზე გადახტომა
    const timer = setTimeout(() => {
      if (window.location.hash === BOOKING_HASH) return; // ფორმასთან მოვიდა
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    }, 50);

    const onBeforeUnload = () => {
      window.scrollTo(0, 0);
    };
    window.addEventListener("beforeunload", onBeforeUnload);

    return () => {
      clearTimeout(timer);
      window.removeEventListener("beforeunload", onBeforeUnload);
    };
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [pathname]);

  return null;
}

/* ───────────────────────────── */
/* Home Page */
/* ───────────────────────────── */

function HomePage() {
  return (
    <>
      <Hero />

      <div style={{ marginTop: "120px" }}>
        <About />
      </div>

      <div style={{ marginTop: "120px" }}>
        <Services />
      </div>

      <div style={{ marginTop: "120px" }}>
        <Team />
      </div>

      <div style={{ marginTop: "120px" }}>
        <Banner />
      </div>

      <div style={{ marginTop: "120px" }}>
        <Contact />
      </div>
    </>
  );
}

/* ───────────────────────────── */
/* App */
/* ───────────────────────────── */

function App() {
  const { pathname } = useLocation();
  const isAdmin = pathname.startsWith("/admin");

  useEffect(() => {
    // იგივე მონაცემები build-ზე HTML-შიც იწერება (vite.config.js);
    // აქ მხოლოდ საიტის შიგნით გადასვლისას ახლდება.
    const page = pageFor(pathname);
    const path = pathname.replace(/\/+$/, "") || "/";
    document.title = page.title;
    document.querySelector('meta[name="description"]')?.setAttribute("content", page.description);
    document.querySelector('meta[name="robots"]')
      ?.setAttribute("content", page.noindex ? "noindex" : "index, follow");

    let canonical = document.querySelector('link[rel="canonical"]');
    if (page.noindex) {
      canonical?.remove();
    } else {
      if (!canonical) {
        canonical = document.createElement("link");
        canonical.rel = "canonical";
        document.head.appendChild(canonical);
      }
      canonical.href = SITE_URL + path;
    }
  }, [pathname]);

  return (
    <>
      <ScrollToTop />
      <PageLoader />

      {!isAdmin && <Navbar />}

      <Suspense fallback={<div style={{ minHeight: "60vh" }} />}>
        <Routes>
          {/* Public routes */}
          <Route path="/" element={<HomePage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/services" element={<ServicesPage />} />
          <Route path="/team" element={<TeamPage />} />
          <Route path="/gallery" element={<GalleryPage />} />
          <Route path="/contact" element={<Contact asPage />} />
          <Route path="/fizio" element={<FizioPage />} />
          <Route path="/fizikuri" element={<FizikuriPage />} />

          {/* ADMIN */}
          <Route path="/admin" element={<AdminRoot />} />

          {/* fallback */}
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>

      {!isAdmin && <ChatLauncher />}
    </>
  );
}
export default App;