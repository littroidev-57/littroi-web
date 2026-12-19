import React from "react";
import { Link, useLocation } from "react-router-dom";
import { SITE_CONFIG } from "../../utils/constants";
import { isTealRoute } from "../../utils/theme";
import wordmarkImg from "../../assets/littroi-wordmark.png";

// Official brand glyphs, drawn in the current text colour
const SOCIAL_LINKS = [
  {
    label: "Instagram",
    href: SITE_CONFIG.socials.instagram,
    viewBox: "0 0 448 512",
    path: "M224.1 141c-63.6 0-114.9 51.3-114.9 114.9s51.3 114.9 114.9 114.9S339 319.5 339 255.9 287.7 141 224.1 141zm0 189.6c-41.1 0-74.7-33.5-74.7-74.7s33.5-74.7 74.7-74.7 74.7 33.5 74.7 74.7-33.6 74.7-74.7 74.7zm146.4-194.3c0 14.9-12 26.8-26.8 26.8-14.9 0-26.8-12-26.8-26.8s12-26.8 26.8-26.8 26.8 12 26.8 26.8zm76.1 27.2c-1.7-35.9-9.9-67.7-36.2-93.9-26.2-26.2-58-34.4-93.9-36.2-37-2.1-147.9-2.1-184.9 0-35.8 1.7-67.6 9.9-93.9 36.1s-34.4 58-36.2 93.9c-2.1 37-2.1 147.9 0 184.9 1.7 35.9 9.9 67.7 36.2 93.9s58 34.4 93.9 36.2c37 2.1 147.9 2.1 184.9 0 35.9-1.7 67.7-9.9 93.9-36.2 26.2-26.2 34.4-58 36.2-93.9 2.1-37 2.1-147.8 0-184.8zM398.8 388c-7.8 19.6-22.9 34.7-42.6 42.6-29.5 11.7-99.5 9-132.1 9s-102.7 2.6-132.1-9c-19.6-7.8-34.7-22.9-42.6-42.6-11.7-29.5-9-99.5-9-132.1s-2.6-102.7 9-132.1c7.8-19.6 22.9-34.7 42.6-42.6 29.5-11.7 99.5-9 132.1-9s102.7-2.6 132.1 9c19.6 7.8 34.7 22.9 42.6 42.6 11.7 29.5 9 99.5 9 132.1s2.7 102.7-9 132.1z",
  },
  {
    label: "YouTube",
    href: SITE_CONFIG.socials.youtube,
    viewBox: "0 0 576 512",
    path: "M549.655 124.083c-6.281-23.65-24.787-42.276-48.284-48.597C458.781 64 288 64 288 64S117.22 64 74.629 75.486c-23.497 6.322-42.003 24.947-48.284 48.597-11.412 42.867-11.412 132.305-11.412 132.305s0 89.438 11.412 132.305c6.281 23.65 24.787 41.5 48.284 47.821C117.22 448 288 448 288 448s170.78 0 213.371-11.486c23.497-6.321 42.003-24.171 48.284-47.821 11.412-42.867 11.412-132.305 11.412-132.305s0-89.438-11.412-132.305zm-317.51 213.508V175.185l142.739 81.205-142.739 81.201z",
  },
  {
    label: "LinkedIn",
    href: SITE_CONFIG.socials.linkedin,
    viewBox: "0 0 448 512",
    path: "M416 32H31.9C14.3 32 0 46.5 0 64.3v383.4C0 465.5 14.3 480 31.9 480H416c17.6 0 32-14.5 32-32.3V64.3c0-17.8-14.4-32.3-32-32.3zM135.4 416H69V202.2h66.5V416zm-33.2-243c-21.3 0-38.5-17.3-38.5-38.5S80.9 96 102.2 96c21.2 0 38.5 17.3 38.5 38.5 0 21.3-17.2 38.5-38.5 38.5zm282.1 243h-66.4V312c0-24.8-.5-56.7-34.5-56.7-34.6 0-39.9 27-39.9 54.9V416h-66.4V202.2h63.7v29.2h.9c8.9-16.8 30.6-34.5 62.9-34.5 67.2 0 79.7 44.3 79.7 101.9V416z",
  },
];

// Teal pages: transparent over the page's teal gradient, white only, Syne + Benzine headlines, Poppins body.
// Other pages keep the gold editorial theme.
const THEMES = {
  home: {
    footer: "bg-transparent text-white border-white/10",
    font: "font-poppins",
    serif: "'Syne', 'Benzin', sans-serif",
    rule: "bg-white/40",
    eyebrow: "text-white/60",
    heading: "text-white",
    body: "text-white/70",
    primary: "bg-white text-[#000A0A] hover:bg-white/85",
    secondary:
      "border-white/30 text-white hover:border-white hover:bg-white/10",
    linkActive: "text-white",
    link: "text-white/65 hover:text-white",
    social: "hover:text-white",
    divider: "border-white/10",
  },
  default: {
    footer: "bg-[#080808] text-[#F5F1E8] border-[#B6A58C]/15",
    font: "font-dm",
    serif: "'Cormorant Garamond', Georgia, serif",
    rule: "bg-[#C7A878]",
    eyebrow: "text-[#C7A878]",
    heading: "text-[#F5F1E8]",
    body: "text-[#A5A5A5]",
    primary: "bg-[#C7A878] text-[#080808] hover:bg-[#D4B88B]",
    secondary:
      "border-[#B6A58C]/35 text-[#F5F1E8] hover:border-[#C7A878] hover:text-[#C7A878]",
    linkActive: "text-[#C7A878]",
    link: "text-[#A5A5A5] hover:text-[#F5F1E8]",
    social: "hover:text-[#C7A878]",
    divider: "border-[#B6A58C]/15",
  },
};

export function Footer() {
  const location = useLocation();
  const isTeal = isTealRoute(location.pathname);
  const t = isTeal ? THEMES.home : THEMES.default;

  const navLinks = [
    { name: "Home", path: "/" },
    { name: "About us", path: "/about-us" },
    { name: "Our work", path: "/our-work" },
    { name: "Case studies", path: "/case-studies" },
    { name: "Testimonials", path: "/testimonials" },
    { name: "Careers", path: "/careers" },
    { name: "Blog", path: "/blog" },
    { name: "Contact Us", path: "/contact-us" },
    { name: "Legal & Policies", path: "/legal-policies" },
  ];

  const scrollToTop = () => {
    window.scrollTo({ top: 0, left: 0, behavior: "smooth" });
  };

  return (
    <footer
      className={`${t.footer} relative border-t pt-12 sm:pt-24 pb-0 overflow-hidden select-none`}
    >
      <div className="max-w-[1440px] 3xl:max-w-[1720px] 4xl:max-w-[2160px] w-full mx-auto px-6 sm:px-10 lg:px-14 4xl:px-16 pb-10 sm:pb-20">
        <div className="grid grid-cols-2 md:grid-cols-12 gap-x-6 gap-y-10 lg:gap-16 items-start">
          {/* Column 1: Build Right With Littroi + Book a Call Pill */}
          <div className="col-span-2 md:col-span-6 flex flex-col items-start space-y-5 sm:space-y-6 max-w-[580px]">
            <h2
              className={`${t.heading} uppercase leading-[1.02]`}
              style={{
                fontFamily: t.serif,
                fontSize: isTeal
                  ? "clamp(30px, 3.6vw, 50px)"
                  : "clamp(34px, 4.2vw, 58px)",
                fontWeight: 500,
                letterSpacing: "-0.01em",
              }}
            >
              BUILD YOUR LEGACY WITH{" "}
              {isTeal ? (
                <span className="font-syne">Littroi</span>
              ) : (
                <span style={{ color: "#C7A878" }}>Littroi</span>
              )}
            </h2>

            <p
              className={`${t.font} font-light ${t.body} text-sm sm:text-[15px] leading-relaxed max-w-[440px]`}
            >
              Turn your podcast into an inbound growth engine. We take care of
              production, optimization and distribution to help the right people
              discover your business, trust your expertise and become potential
              clients.
            </p>

            <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5 sm:gap-3 pt-1 w-full">
              <a
                href={SITE_CONFIG.calendlyUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={`px-3 sm:px-8 py-3.5 rounded-full ${t.primary} ${t.font} text-[10.5px] sm:text-xs font-medium tracking-[0.12em] sm:tracking-[0.18em] uppercase inline-flex items-center justify-center gap-1.5 sm:gap-2 whitespace-nowrap transition-all duration-300`}
              >
                Book a Call <span aria-hidden="true">→</span>
              </a>
              <Link
                to="/contact-us"
                onClick={scrollToTop}
                className={`px-3 sm:px-7 py-3.5 rounded-full border ${t.secondary} ${t.font} text-[10.5px] sm:text-xs font-medium tracking-[0.12em] sm:tracking-[0.18em] uppercase inline-flex items-center justify-center whitespace-nowrap transition-colors`}
              >
                Contact Studio
              </Link>
            </div>
          </div>

          {/* Mobile divider separating CTA from directory columns */}
          <div
            aria-hidden="true"
            className={`col-span-2 md:hidden border-t ${t.divider}`}
          />

          {/* Column 2: Navigation */}
          <div className="col-span-1 md:col-span-3 flex flex-col items-start">
            <h3
              className={`${t.font} text-[11px] font-medium tracking-[0.22em] uppercase ${t.eyebrow} mb-4 m-0`}
            >
              NAVIGATION
            </h3>
            <nav aria-label="Footer Menu" className="w-full">
              <ul className="space-y-2.5">
                {navLinks.map((item) => {
                  const isActive = location.pathname === item.path;
                  return (
                    <li key={item.path}>
                      <Link
                        to={item.path}
                        onClick={scrollToTop}
                        className={`${t.font} text-sm transition-colors duration-200 block ${
                          isActive ? `${t.linkActive} font-medium` : t.link
                        }`}
                      >
                        {item.name}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>
          </div>

          {/* Column 3: Studio Info & Socials */}
          <div className="col-span-1 md:col-span-3 flex flex-col items-start space-y-6 min-w-0">
            <div className="w-full min-w-0">
              <h3
                className={`${t.font} text-[11px] font-medium tracking-[0.22em] uppercase ${t.eyebrow} mb-3 m-0`}
              >
                STUDIO
              </h3>
              <p className={`${t.font} text-sm ${t.body} m-0`}>
                Bareilly, India
              </p>
              <a
                href={`mailto:${SITE_CONFIG.email}`}
                className={`${t.font} text-sm ${t.link} transition-colors block mt-1.5 break-all`}
              >
                {SITE_CONFIG.email}
              </a>
              <a
                href={`https://wa.me/${SITE_CONFIG.phone.replace(/\D/g, "")}`}
                target="_blank"
                rel="noopener noreferrer"
                className={`${t.font} text-sm ${t.link} transition-colors block mt-1.5`}
              >
                Talk on WhatsApp
              </a>
            </div>

            <div>
              <h3
                className={`${t.font} text-[11px] font-medium tracking-[0.22em] uppercase ${t.eyebrow} mb-3 m-0`}
              >
                SOCIAL
              </h3>
              <div className="flex flex-wrap gap-2.5 sm:gap-3">
                {SOCIAL_LINKS.map((social) => (
                  <a
                    key={social.label}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Littroi on ${social.label}`}
                    title={social.label}
                    className={`group flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-full border border-white/25 ${t.body} transition-all duration-300 hover:-translate-y-0.5 hover:border-white hover:bg-white hover:text-[#000A0A]`}
                  >
                    <svg
                      viewBox={social.viewBox}
                      aria-hidden="true"
                      className="h-4 w-4 sm:h-[17px] sm:w-[17px] fill-current transition-transform duration-300 group-hover:scale-110"
                    >
                      <path d={social.path} />
                    </svg>
                  </a>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Monumental logo wordmark */}
      <div
        className={`border-t ${t.divider} max-w-[1440px] 3xl:max-w-[1720px] 4xl:max-w-[2160px] mx-auto px-6 sm:px-10 lg:px-14 pt-10 sm:pt-16 pb-8 text-center`}
      >
        <img
          src={wordmarkImg}
          alt="Littroi"
          width={2400}
          height={404}
          loading="lazy"
          decoding="async"
          draggable={false}
          className="block mx-auto w-full max-w-275 h-auto select-none opacity-90"
        />

        <div
          className={`mt-7 sm:mt-8 pt-6 border-t ${t.divider} flex flex-col sm:flex-row items-center justify-between gap-3.5 sm:gap-4 ${t.font} text-[10px] sm:text-[11px] tracking-[0.14em] sm:tracking-[0.2em] uppercase ${t.body}`}
        >
          <span className="text-center">
            © 2026 LITTROI. ALL RIGHTS RESERVED.
          </span>
          <div className="flex items-center justify-between w-full sm:w-auto sm:contents">
            <Link
              to="/legal-policies"
              onClick={scrollToTop}
              className={`${t.social} transition-colors`}
            >
              PRIVACY · TERMS
            </Link>
            <button
              type="button"
              onClick={scrollToTop}
              className={`${t.social} transition-colors cursor-pointer`}
            >
              BACK TO TOP ↑
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
