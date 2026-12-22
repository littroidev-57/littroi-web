import React, { useRef } from "react";
import { SEO } from "../utils/seo";
import { ImmersiveExperience } from "../sections/home/ImmersiveExperience";
import { ClientsSection } from "../sections/home/ClientsSection";
import { TabbedShowcaseSection } from "../sections/home/TabbedShowcaseSection";
import { ServicesSection } from "../sections/home/ServicesSection";
import { TestimonialsSection } from "../sections/home/TestimonialsSection";
import { CtaMarqueeSection } from "../sections/home/CtaMarqueeSection";
import { PondRipple } from "../components/animations/PondRipple";

export function Home() {
  // Marks the end of the pinned immersive intro; the ripple switches on from here
  const rippleStartRef = useRef(null);

  return (
    <main className="home-editorial text-white">
      <SEO title="Home" canonical="/" />

      {/* Pond ripple on the teal background (starts after the immersive intro; every teal page has one) */}
      <PondRipple startRef={rippleStartRef} />

      {/* 0. Entrance — Snappy 3D Scroll Experience & Podcast Agency Hero */}
      <ImmersiveExperience />
      <div ref={rippleStartRef} aria-hidden="true" />

      {/* 1. Our Clients & Proof Metrics */}
      <ClientsSection />

      {/* 2. Showreel — Scroll-pinned full-screen video shrinking to bottom left with side text */}
      {/* <VideoPinSection /> */}

      {/* 3. Tabbed Video Showcase — Podcast Clips, Our Projects, Short Form, SaaS Video */}
      <TabbedShowcaseSection />

      {/* 4. Our Services — scroll-stacking service cards with animated scenes */}
      <ServicesSection />

      {/* 5. Client Testimonials */}
      <TestimonialsSection />

      {/* 6. Closing CTA Marquee */}
      <CtaMarqueeSection />
    </main>
  );
}
