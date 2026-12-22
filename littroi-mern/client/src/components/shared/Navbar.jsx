import React, { useState, useEffect } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { SITE_CONFIG } from "../../utils/constants";
import { isTealRoute } from "../../utils/theme";
import { prefetchHandlers } from "../../routes/pageImports";
import logoImg from "../../assets/littroi-wordmark-sm.png";

// Teal pages (home, our work) are white only with Poppins; other pages keep the gold editorial theme
const THEMES = {
  home: {
    bar: "bg-[#000A0A]/85 backdrop-blur-md border-b border-white/10",
    font: "font-poppins",
    active: "text-white",
    idle: "text-white/65 hover:text-white",
    cta: "border border-white/40 text-white hover:bg-white hover:text-[#000A0A] hover:border-white",
    toggle: "text-white",
    close: "text-white",
    drawer: "bg-[#000A0A]/95 border-white/10",
    drawerCta: "bg-white text-[#000A0A] hover:bg-white/85",
  },
  default: {
    bar: "bg-[#080808]/92 backdrop-blur-md border-b border-[#B6A58C]/15",
    font: "font-dm",
    active: "text-[#C7A878]",
    idle: "text-[#F5F1E8]/85 hover:text-[#C7A878]",
    cta: "border border-[#C7A878]/70 text-[#C7A878] hover:bg-[#C7A878] hover:text-[#080808] hover:border-[#C7A878]",
    toggle: "text-[#F5F1E8]",
    close: "text-[#C7A878]",
    drawer: "bg-[#080808]/98 border-[#B6A58C]/15",
    drawerCta: "bg-[#C7A878] text-[#080808] hover:bg-[#D4B88B]",
  },
};

export function Navbar() {
  const { pathname } = useLocation();
  const t = isTealRoute(pathname) ? THEMES.home : THEMES.default;
  const [scrolled, setScrolled] = useState(false);
  const [visible, setVisible] = useState(() =>
    typeof window !== "undefined" ? window.scrollY <= 40 : true
  );
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const currentScrollY = Math.max(0, window.scrollY);
      setScrolled(currentScrollY > 20);

      if (mobileOpen) {
        setVisible(true);
        return;
      }

      // Show navbar at the top of the page and hide it when scrolling
      setVisible(currentScrollY <= 40);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, [mobileOpen]);

  const navLinks = [
    { name: "Home", path: "/" },
    { name: "About Us", path: "/about-us" },
    { name: "Our Work", path: "/our-work" },
    { name: "Case Studies", path: "/case-studies" },
    { name: "Testimonials", path: "/testimonials" },
    { name: "Careers", path: "/careers" },
    { name: "Blog", path: "/blog" },
    { name: "Contact Us", path: "/contact-us" },
  ];

  return (
    <header
      className={`fixed top-0 inset-x-0 z-[9999] ${
        visible ? "pointer-events-auto" : "pointer-events-none"
      } ${
        scrolled || mobileOpen
          ? `${t.bar} ${visible ? "shadow-2xl" : ""}`
          : "bg-transparent border-b border-transparent"
      }`}
      style={{
        transform: visible ? "translateY(0)" : "translateY(-100%)",
        transition: "transform 0.35s cubic-bezier(0.16, 1, 0.3, 1), background-color 0.3s ease",
      }}
    >
      <div className="w-full max-w-[1440px] 3xl:max-w-[1720px] 4xl:max-w-[2160px] mx-auto px-6 sm:px-10 lg:px-14 4xl:px-16">
        <div className="flex items-center justify-between h-[74px] sm:h-[84px]">
          {/* LEFT: Logo */}
          <Link
            to="/"
            aria-label="Littroi home"
            onClick={() => {
              setMobileOpen(false);
              window.scrollTo({ top: 0, left: 0, behavior: "smooth" });
            }}
            className="shrink-0 select-none transition-opacity duration-300 hover:opacity-75"
          >
            <img
              src={logoImg}
              alt="Littroi"
              width={640}
              height={108}
              draggable={false}
              className="block h-5.5 sm:h-6.5 w-auto"
            />
          </Link>

          {/* CENTER: Main Desktop Navigation */}
          <nav
            id="primary-site-navigation-desktop"
            aria-label="Primary Site Navigation"
            className="hidden xl:flex items-center gap-6 2xl:gap-8"
          >
            {navLinks.map((link) => (
              <NavLink
                key={link.path}
                to={link.path}
                end={link.path === "/"}
                {...prefetchHandlers(link.path)}
                className={({ isActive }) =>
                  `${t.font} text-[11.5px] font-medium tracking-[0.16em] uppercase transition-colors duration-200 whitespace-nowrap ${
                    isActive ? t.active : t.idle
                  }`
                }
              >
                {link.name}
              </NavLink>
            ))}
          </nav>

          {/* RIGHT: Book a Call Pill */}
          <div className="hidden xl:flex items-center flex-shrink-0">
            <a
              href={SITE_CONFIG.calendlyUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={`px-6 py-2.5 rounded-full ${t.cta} ${t.font} text-[11.5px] font-medium tracking-[0.16em] uppercase transition-all duration-300 whitespace-nowrap`}
            >
              Book a Call
            </a>
          </div>

          {/* Mobile / Tablet Toggle */}
          <button
            type="button"
            className={`xl:hidden ${t.toggle} p-2 rounded-lg hover:bg-white/5 transition-colors cursor-pointer`}
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X size={24} className={t.close} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      {/* Mobile & Tablet Drawer */}
      {mobileOpen && (
        <div className={`xl:hidden ${t.drawer} backdrop-blur-xl border-t px-6 sm:px-10 pb-10 pt-6`}>
          <nav className="flex flex-col gap-4 max-w-md mx-auto sm:mx-0">
            {[...navLinks, { name: "Legal & Policies", path: "/legal-policies" }].map((link) => (
              <NavLink
                key={link.path}
                to={link.path}
                end={link.path === "/"}
                {...prefetchHandlers(link.path)}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `${t.font} text-sm tracking-[0.16em] uppercase font-medium transition-colors py-1 ${
                    isActive ? t.active : t.idle
                  }`
                }
              >
                {link.name}
              </NavLink>
            ))}
            <a
              href={SITE_CONFIG.calendlyUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={`mt-3 inline-block px-7 py-3.5 rounded-full ${t.drawerCta} ${t.font} text-xs font-medium tracking-[0.18em] uppercase text-center transition-colors`}
            >
              Book a Call →
            </a>
          </nav>
        </div>
      )}
    </header>
  );
}
