import React, { useState, useRef } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence, MotionConfig } from "framer-motion";
import { ShieldCheck, Lock, RefreshCcw, MailCheck, Plus, ArrowUpRight, FileText, Mail } from "lucide-react";
import { SEO } from "../utils/seo";
import { RevealLine, Eyebrow } from "../components/animations/EditorialText";
import { PondRipple } from "../components/animations/PondRipple";

const EASE = [0.16, 1, 0.3, 1];
const HEADING_FONT = "'Syne', 'Benzin', sans-serif";
const CONTAINER =
  "max-w-[1400px] 3xl:max-w-[1720px] 4xl:max-w-[2160px] w-full mx-auto px-5 sm:px-10 lg:px-16 4xl:px-20";

// Policy text styling: Poppins light on the teal theme, white emphasis only
const BODY =
  "font-poppins font-light text-white/75 text-[14px] sm:text-[16px] leading-[1.8] [&_strong]:font-medium [&_li]:marker:text-white/40";

const TABS = [
  { id: "terms", num: "01", label: "Terms & Conditions", icon: FileText, badge: "Operational Document", title: ["Terms &", "Conditions"] },
  { id: "privacy", num: "02", label: "Privacy Policy", icon: Lock, badge: "Data Security Protocol", title: ["Privacy", "Policy"] },
  { id: "refund", num: "03", label: "Retainer Refund", icon: RefreshCcw, badge: "Financial Agreement", title: ["Retainer", "Refund"] },
  { id: "antispam", num: "04", label: "Anti-Spam Policy", icon: MailCheck, badge: "Communications Protocol", title: ["Anti-Spam", "Policy"] },
];

const FAQS = [
  {
    question: "How do I request a retainer refund for unused services?",
    answer:
      "Retainers paid to Littroi Media are eligible for a refund on unused portions if requested in writing within 14 days of payment. You can submit your request directly to info@littroi.com. Once approved, refunds are processed and issued back to the original payment method within 7 business days.",
  },
  {
    question: "Who retains copyright over final video deliverables and creative assets?",
    answer:
      "All creative assets, raw footage, and final video masters become the full property of the client upon receipt of final invoice settlement. Littroi Media retains the non-exclusive right to showcase published project work in our portfolio, case studies, and showreels unless an explicit NDA or confidentiality waiver is executed.",
  },
  {
    question: "How does Littroi Media protect client proprietary data and video footage?",
    answer:
      "We enforce enterprise-grade storage encryption, restricted role-based editor access, and strict internal confidentiality agreements. We never sell, lease, or monetize client footage, contact details, or brand analytics with any third-party data broker.",
  },
  {
    question: "How do you enforce zero-tolerance anti-spam compliance across all domains?",
    answer:
      "Every domain in the Littroi ecosystem (littroi.media, littroi.com, littroi.us, littroi.uk, littroi.eu, littroi.online, littroi.org, littroi.co, littroi.solutions) is protected by strict SPF records, 2048-bit DKIM cryptographic signatures, and DMARC enforcement policies. We prohibit third-party list scraping and process all opt-out requests instantly within 24 hours.",
  },
];

const PILLARS = [
  {
    icon: ShieldCheck,
    title: "Zero Data Resale",
    desc: "Complete privacy and confidentiality for all client media assets, raw footage, and account analytics.",
  },
  {
    icon: RefreshCcw,
    title: "14-Day Refund Terms",
    desc: "Fair, transparent refunds for unused project retainers with prompt 7-day reimbursement processing.",
  },
  {
    icon: MailCheck,
    title: "Anti-Spam Security",
    desc: "Strict cryptographic SPF, DKIM, and DMARC enforcement with immediate one-click unsubscribe links.",
  },
  {
    icon: Lock,
    title: "Global Regulatory Scope",
    desc: "Full compliance with CAN-SPAM, GDPR (EU/UK), PECR, CASL (Canada), and Australian Spam Act 2003.",
  },
];

/** Card with a soft white light that follows the cursor. Accepts motion props. */
function SpotlightCard({ children, className = "", ...motionProps }) {
  const ref = useRef(null);

  const handleMouseMove = (e) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty("--mx", `${e.clientX - rect.left}px`);
    el.style.setProperty("--my", `${e.clientY - rect.top}px`);
  };

  return (
    <motion.div
      ref={ref}
      onMouseMove={handleMouseMove}
      className={`group/spot relative rounded-3xl overflow-hidden bg-[#000A0A]/55 border border-white/10 backdrop-blur-sm transition-colors duration-500 hover:border-white/25 ${className}`}
      {...motionProps}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover/spot:opacity-100"
        style={{
          background: "radial-gradient(420px circle at var(--mx, 50%) var(--my, 50%), rgba(255,255,255,0.07), transparent 60%)",
        }}
      />
      <div className="relative z-10 h-full">{children}</div>
    </motion.div>
  );
}

/** Section heading: eyebrow, a heading that reveals on scroll, and an optional intro line */
function SectionHeading({ eyebrow, children, intro, className = "" }) {
  return (
    <div className={`flex flex-col gap-5 ${className}`}>
      <Eyebrow inView>{eyebrow}</Eyebrow>
      <motion.h2
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, margin: "-60px" }}
        className="m-0 text-white uppercase"
        style={{ fontFamily: HEADING_FONT, fontWeight: 500, fontSize: "clamp(30px, 4vw, 60px)", lineHeight: 1, letterSpacing: "-0.03em" }}
      >
        {children}
      </motion.h2>
      {intro && (
        <motion.p
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8, delay: 0.2, ease: EASE }}
          className="m-0 max-w-xl font-poppins font-light text-white/65 text-[15px] sm:text-base leading-relaxed text-pretty"
        >
          {intro}
        </motion.p>
      )}
    </div>
  );
}

const rise = (delay = 0) => ({
  initial: { opacity: 0, y: 32 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-40px" },
  transition: { duration: 0.8, delay, ease: EASE },
});

/** The text of each policy, unchanged from the original page */
function PolicyBody({ id }) {
  if (id === "terms") {
    return (
      <div className={`${BODY} space-y-5`}>
        <p>
          By engaging Littroi Media, the Client agrees to our provision of services including, but not limited to, video editing, content strategy, paid advertising, and graphic design. All work remains the property of the Agency until full payment is received. The Client is responsible for providing timely feedback, approvals, and any necessary materials.
        </p>
        <p>
          We offer unlimited revisions within the agreed project scope to ensure client satisfaction. The Agency reserves the right to adjust timelines in response to delayed client communication or payment.
        </p>
        <p className="border-l-2 border-white/60 pl-5 mt-6 text-white font-normal bg-[#000A0A]/40 p-5 rounded-r-2xl">
          All final delivered video files and creative assets transfer to 100% Client ownership upon complete invoice clearance.
        </p>
      </div>
    );
  }
  if (id === "privacy") {
    return (
      <div className={`${BODY} space-y-5`}>
        <p>
          At Littroi Media, we are committed to protecting the privacy of our clients. Any personal or business information shared with us—such as contact details, brand assets, or account credentials—will be used solely for the purpose of delivering our services, including video editing, content strategy, paid advertising, and graphic design.
        </p>
        <p>
          We do not sell, share, or distribute client information to third parties without consent, except as required by law. All data is handled securely and confidentially to maintain client trust and project integrity.
        </p>
      </div>
    );
  }
  if (id === "refund") {
    return (
      <div className={`${BODY} space-y-5`}>
        <p>
          Retainers paid to Littroi Media are generally refundable for unused services, provided the Client submits a written refund request within 14 days of payment. Refund eligibility is assessed based on the time, resources, and effort already allocated or delivered up to the date of the request.
        </p>
        <p>
          If work has already commenced, a partial refund may be issued at the Agency's discretion, reflecting only the unused portion of the retainer. This policy ensures fairness to all parties while recognizing the value of time and planning dedicated to the Client's project.
        </p>
        <p
          className="text-white border-l-2 border-white/60 pl-5 mt-6 bg-[#000A0A]/40 p-5 rounded-r-2xl"
        >
          Once a valid refund request is received and approved, refunds will be processed and issued within 7 business days.
        </p>
      </div>
    );
  }
  return (
    <div className={`${BODY} space-y-8`}>
      <p>
        <strong className="text-white">Effective Date:</strong> July 25, 2026<br />
        <strong className="text-white">Entity Name:</strong> Littroi Media<br />
        <strong className="text-white">Official Web Properties &amp; Domain Ecosystem:</strong> littroi.media | littroi.com | littroi.us | littroi.uk | littroi.eu | littroi.online | littroi.org | littroi.co | littroi.solutions
      </p>

      <div>
        <h3
          className="m-0 mb-3 text-white uppercase"
          style={{ fontFamily: HEADING_FONT, fontWeight: 500, fontSize: "clamp(17px, 1.5vw, 21px)", lineHeight: 1.25, letterSpacing: "-0.01em" }}
        >
          1. Zero-Tolerance Anti-Spam Policy Statement
        </h3>
        <p>
          Littroi Media maintains a strict zero-tolerance policy regarding the generation, transmission, or facilitation of unsolicited commercial email (UCE), unsolicited bulk email (UBE), or any form of spam.
        </p>
        <p className="mt-3">
          We do not send, authorize, sell, rent, or permit the sending of spam or unsolicited electronic messages promoting our brand, services, products, or digital media properties. Any transmission of email originating from or referencing our domain ecosystem (littroi.media, littroi.com, littroi.us, littroi.uk, littroi.eu, littroi.online, littroi.org, littroi.co, littroi.solutions) must strictly comply with permission-based standards and international anti-spam laws.
        </p>
      </div>

      <div>
        <h3
          className="m-0 mb-3 text-white uppercase"
          style={{ fontFamily: HEADING_FONT, fontWeight: 500, fontSize: "clamp(17px, 1.5vw, 21px)", lineHeight: 1.25, letterSpacing: "-0.01em" }}
        >
          2. Comprehensive Definition of Prohibited Unsolicited Email
        </h3>
        <p>
          For the purposes of this policy, Littroi Media defines "Spam" or "Unsolicited Email" as any electronic mail message sent to a recipient who has not provided explicit, verifiable prior consent to receive communications from Littroi Media.
        </p>
        <p className="mt-3">This prohibition explicitly includes, but is not limited to:</p>
        <ul className="list-disc pl-5 mt-2 space-y-2">
          <li><strong className="text-white">Unsolicited Commercial Outreach:</strong> Messages sent to individuals or corporate entities without prior explicit opt-in consent or a legitimate, pre-existing business relationship.</li>
          <li><strong className="text-white">Prohibited Lead Sources:</strong> Emails generated from purchased, rented, scraped, harvested, appended, or third-party co-registration contact lists.</li>
          <li><strong className="text-white">Deceptive Practices:</strong> Messages featuring false, altered, or misleading email headers, From: display names, subject lines, or IP routing data.</li>
          <li><strong className="text-white">Unauthorized Third-Party Marketing:</strong> Any promotion of Littroi Media websites or services conducted by third-party contractors, affiliates, or marketers using spam techniques.</li>
          <li><strong className="text-white">Missing Opt-Out Mechanisms:</strong> Commercial messages lacking a clear, functional unsubscribe method or a valid physical postal address.</li>
        </ul>
      </div>

      <div>
        <h3
          className="m-0 mb-3 text-white uppercase"
          style={{ fontFamily: HEADING_FONT, fontWeight: 500, fontSize: "clamp(17px, 1.5vw, 21px)", lineHeight: 1.25, letterSpacing: "-0.01em" }}
        >
          3. Strict Permission &amp; Consent Requirements
        </h3>
        <p>Every electronic communication dispatched by or on behalf of Littroi Media must meet strict permission-based criteria:</p>
        <ul className="list-disc pl-5 mt-2 space-y-2">
          <li><strong className="text-white">Explicit Opt-In Required:</strong> Recipients must affirmatively grant permission to receive communications via a clear opt-in mechanism (e.g., direct web form submission or explicit written agreement).</li>
          <li><strong className="text-white">Ban on Inferred / Harvested Contacts:</strong> Web scraping, automated email address harvesting, and directory mining are strictly forbidden across all Littroi Media operations.</li>
          <li><strong className="text-white">Sender Transparency:</strong> All emails must unambiguously identify Littroi Media as the sender in both the header fields and message body.</li>
        </ul>
      </div>

      <div>
        <h3
          className="m-0 mb-3 text-white uppercase"
          style={{ fontFamily: HEADING_FONT, fontWeight: 500, fontSize: "clamp(17px, 1.5vw, 21px)", lineHeight: 1.25, letterSpacing: "-0.01em" }}
        >
          4. Technical Authentication &amp; Infrastructure Standards
        </h3>
        <p>To prevent domain spoofing, domain abuse, and unauthorized email transmission, Littroi Media mandates strict cryptographic authentication across all sending domains:</p>
        <ul className="list-disc pl-5 mt-2 space-y-2">
          <li><strong className="text-white">SPF (Sender Policy Framework):</strong> Published SPF records explicitly designate all authorized outbound mail servers for littroi.media, littroi.com, littroi.us, littroi.uk, littroi.eu, littroi.online, littroi.org, littroi.co, and littroi.solutions.</li>
          <li><strong className="text-white">DKIM (DomainKeys Identified Mail):</strong> Outbound messages carry valid cryptographic DKIM signatures matching the sending domain.</li>
          <li><strong className="text-white">DMARC (Domain-based Message Authentication, Reporting, and Conformance):</strong> Strict DMARC policies (p=reject or p=quarantine) are enforced to prevent fraudulent domain spoofing.</li>
          <li><strong className="text-white">Reverse DNS (PTR):</strong> All sending mail transfer agents (MTAs) maintain valid, matching reverse DNS records.</li>
        </ul>
      </div>

      <div>
        <h3
          className="m-0 mb-3 text-white uppercase"
          style={{ fontFamily: HEADING_FONT, fontWeight: 500, fontSize: "clamp(17px, 1.5vw, 21px)", lineHeight: 1.25, letterSpacing: "-0.01em" }}
        >
          5. Mandatory Opt-Out &amp; Suppression Handling
        </h3>
        <p>All commercial emails dispatched by Littroi Media include the following mandatory compliance standards:</p>
        <ul className="list-disc pl-5 mt-2 space-y-2">
          <li><strong className="text-white">One-Click Unsubscribe:</strong> A clear, conspicuous, and fully functional single-click opt-out link in the footer of every commercial message.</li>
          <li><strong className="text-white">Immediate Suppression Processing:</strong> Unsubscribe requests are processed automatically and immediately upon submission, with permanent address suppression completed within 24 hours (well within legal limits).</li>
          <li><strong className="text-white">No Fees or Barriers:</strong> Recipients are never charged a fee, required to log into an account, or forced to provide additional personal information to unsubscribe.</li>
          <li><strong className="text-white">Physical Sender Identification:</strong> Every message contains a valid physical postal mailing address and active administrative contact details for Littroi Media.</li>
        </ul>
      </div>

      <div>
        <h3
          className="m-0 mb-3 text-white uppercase"
          style={{ fontFamily: HEADING_FONT, fontWeight: 500, fontSize: "clamp(17px, 1.5vw, 21px)", lineHeight: 1.25, letterSpacing: "-0.01em" }}
        >
          6. International Legal Compliance Framework
        </h3>
        <p>Littroi Media conducts all email activities in strict compliance with applicable global anti-spam, privacy, and data protection laws:</p>
        <ul className="list-disc pl-5 mt-2 space-y-2">
          <li><strong className="text-white">United States:</strong> Controlling the Assault of Non-Solicited Pornography and Marketing Act of 2003 (CAN-SPAM Act) and state privacy regulations (CCPA / CPRA).</li>
          <li><strong className="text-white">United Kingdom:</strong> Privacy and Electronic Communications Regulations (PECR) and the UK General Data Protection Regulation (UK GDPR).</li>
          <li><strong className="text-white">European Union:</strong> Directive 2002/58/EC (ePrivacy Directive) and Regulation (EU) 2016/679 (EU GDPR).</li>
          <li><strong className="text-white">Canada:</strong> Canada's Anti-Spam Legislation (CASL).</li>
          <li><strong className="text-white">Australia:</strong> Spam Act 2003.</li>
        </ul>
      </div>

      <div>
        <h3
          className="m-0 mb-3 text-white uppercase"
          style={{ fontFamily: HEADING_FONT, fontWeight: 500, fontSize: "clamp(17px, 1.5vw, 21px)", lineHeight: 1.25, letterSpacing: "-0.01em" }}
        >
          7. Partner, Contractor &amp; Affiliate Accountability
        </h3>
        <p>Any employee, independent contractor, agency partner, or affiliate marketing entity acting on behalf of Littroi Media must adhere strictly to this policy.</p>
        <p className="mt-3">Any party found generating unsolicited emails or misrepresenting Littroi Media domains will face:</p>
        <ul className="list-disc pl-5 mt-2 space-y-2">
          <li>Immediate termination of contract and access credentials.</li>
          <li>Total revocation of affiliate or business partnerships.</li>
          <li>Referral to relevant legal authorities and anti-spam organizations for domain abuse investigation.</li>
        </ul>
      </div>

      <div>
        <h3
          className="m-0 mb-3 text-white uppercase"
          style={{ fontFamily: HEADING_FONT, fontWeight: 500, fontSize: "clamp(17px, 1.5vw, 21px)", lineHeight: 1.25, letterSpacing: "-0.01em" }}
        >
          8. Abuse Reporting &amp; Compliance Contact Information
        </h3>
        <p>
          Littroi Media promptly investigates all reports of potential email abuse or unauthorized domain usage. If you believe you have received an unwanted or suspicious email referencing Littroi Media or any of our domains, please forward the full message along with its complete raw headers to:
        </p>
        <div
          className="text-white border-l-2 border-white/60 pl-5 mt-6 space-y-2 bg-[#000A0A]/40 p-5 rounded-r-2xl"
        >
          <p><strong className="text-white">Dedicated Abuse Contact Email:</strong> <a href="mailto:info@littroi.com" className="text-white underline decoration-white/40 underline-offset-4 hover:decoration-white">info@littroi.com</a></p>
          <p><strong className="text-white">Official Website:</strong> <a href="https://littroi.media" target="_blank" rel="noopener noreferrer" className="text-white underline decoration-white/40 underline-offset-4 hover:decoration-white">https://littroi.media</a></p>
          <p className="pt-2"><strong className="text-white">Mailing Address:</strong><br />Littroi Media — Legal &amp; Compliance Department<br />2nd Floor, Luthra Tower, C-56, opp. LIC Building, below Diago Cafe, Ekta Nagar, Bareilly, Uttar Pradesh 243122</p>
        </div>
      </div>
    </div>
  );
}

export function LegalPolicies() {
  const [activeTab, setActiveTab] = useState("terms");
  const [openFaq, setOpenFaq] = useState(null);
  const panelRef = useRef(null);
  const active = TABS.find((t) => t.id === activeTab) || TABS[0];

  const selectTab = (id) => {
    setActiveTab(id);
    // If the reader is deep inside a long policy, bring the start of the new one into view
    const panel = panelRef.current;
    if (panel && panel.getBoundingClientRect().top < 0) {
      panel.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const toggleFaq = (index) => {
    setOpenFaq((prev) => (prev === index ? null : index));
  };

  return (
    <MotionConfig reducedMotion="user">
      <SEO
        title="Legal Policies — Littroi Media"
        description="Official terms of service, privacy protections, retainer refund policy, and zero-tolerance anti-spam standards of Littroi Media."
        canonical="/legal-policies"
      />

      <PondRipple />

      <div className="home-editorial relative text-white min-h-screen overflow-x-clip">
        {/* ============================== HERO ============================== */}
        <section className={`${CONTAINER} pt-36 sm:pt-44 pb-12 sm:pb-16 select-none`}>
          <div className="mb-7 sm:mb-9">
            <Eyebrow delay={0.05}>Legal &amp; privacy</Eyebrow>
          </div>

          <div className="relative flex flex-col lg:flex-row lg:items-end justify-between gap-8 sm:gap-12 pb-10 sm:pb-12">
            <motion.h1
              initial="hidden"
              animate="show"
              className="m-0 text-white uppercase lg:shrink-0"
              style={{ fontFamily: HEADING_FONT, fontSize: "clamp(44px, 6.4vw, 100px)", fontWeight: 500, lineHeight: 0.95, letterSpacing: "-0.03em" }}
            >
              <RevealLine delay={0.15}>Legal &amp;</RevealLine>
              <RevealLine delay={0.27}>
                <span className="accent-italic">policies</span>
              </RevealLine>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, delay: 0.4, ease: EASE }}
              className="m-0 max-w-[460px] font-poppins font-light text-white/70 text-[15px] sm:text-[17px] leading-[1.7] text-pretty"
            >
              Official terms of service, privacy protections, retainer refund policy, and zero-tolerance anti-spam standards of
              Littroi Media.
            </motion.p>

            <motion.span
              aria-hidden="true"
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 1.4, delay: 0.5, ease: EASE }}
              className="absolute bottom-0 inset-x-0 h-px bg-white/15 origin-left"
            />
          </div>
        </section>

        {/* ============================== POLICIES ============================== */}
        <section ref={panelRef} className={`${CONTAINER} scroll-mt-24 pb-20 sm:pb-28`}>
          <div className="grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-6 lg:gap-10 items-start">
            {/* Policy picker: a sticky list on wide screens, a swipeable row on phones */}
            <motion.nav
              aria-label="Policies"
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.5, ease: EASE }}
              className="lg:sticky lg:top-28 select-none"
            >
              <p className="hidden lg:block m-0 mb-5 font-poppins text-[10px] font-semibold uppercase tracking-[0.25em] text-white/45">
                Littroi Media · Policies
              </p>
              <div
                role="tablist"
                aria-orientation="vertical"
                className="flex lg:flex-col gap-2 overflow-x-auto lg:overflow-visible -mx-5 px-5 sm:mx-0 sm:px-0 pb-1 lg:pb-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              >
                {TABS.map((tab) => {
                  const isActive = activeTab === tab.id;
                  const Icon = tab.icon;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      id={`tab-${tab.id}`}
                      aria-selected={isActive}
                      aria-controls="policy-panel"
                      onClick={() => selectTab(tab.id)}
                      className={`group relative shrink-0 flex items-center gap-3 lg:gap-4 px-4 lg:px-5 py-3 lg:py-4 rounded-full lg:rounded-2xl border text-left transition-colors duration-300 cursor-pointer ${
                        isActive ? "border-white text-[#000A0A]" : "border-white/12 bg-[#000A0A]/35 text-white/70 hover:text-white hover:border-white/35"
                      }`}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="legal-tab-pill"
                          className="absolute -inset-px rounded-full lg:rounded-2xl bg-white"
                          transition={{ type: "spring", stiffness: 420, damping: 36 }}
                        />
                      )}
                      <span className={`relative hidden lg:block font-poppins text-[11px] font-semibold ${isActive ? "text-[#000A0A]/50" : "text-white/35"}`}>
                        {tab.num}
                      </span>
                      <Icon size={16} className="relative shrink-0" />
                      <span className="relative whitespace-nowrap font-poppins text-[11px] lg:text-[12px] font-semibold uppercase tracking-[0.14em]">
                        {tab.label}
                      </span>
                      <ArrowUpRight
                        size={14}
                        className={`relative hidden lg:block ml-auto transition-all duration-300 ${isActive ? "opacity-100 rotate-45" : "opacity-0 -translate-x-1 group-hover:opacity-60 group-hover:translate-x-0"}`}
                      />
                    </button>
                  );
                })}
              </div>
            </motion.nav>

            {/* Selected policy */}
            <motion.div
              initial={{ opacity: 0, y: 32 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, delay: 0.6, ease: EASE }}
              id="policy-panel"
              role="tabpanel"
              aria-labelledby={`tab-${active.id}`}
              className="relative rounded-3xl border border-white/12 bg-[#000A0A]/55 backdrop-blur-sm p-6 sm:p-10 lg:p-14 min-h-[520px] overflow-hidden shadow-[0_40px_90px_-30px_rgba(0,0,0,0.9)]"
            >
              <div aria-hidden="true" className="absolute top-0 left-[10%] w-[30%] h-px bg-linear-to-r from-transparent via-white/60 to-transparent" />
              <AnimatePresence mode="wait" initial={false}>
                <motion.article
                  key={active.id}
                  initial={{ opacity: 0, y: 18, filter: "blur(6px)" }}
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  exit={{ opacity: 0, y: -10, filter: "blur(4px)" }}
                  transition={{ duration: 0.45, ease: EASE }}
                  className="select-text"
                >
                  <div className="inline-flex items-center gap-2 px-3.5 py-1 mb-6 rounded-full border border-white/25 bg-white/6 font-poppins text-[10px] font-semibold uppercase tracking-[0.18em] text-white">
                    <span className="w-1.5 h-1.5 rounded-full bg-white" />
                    {active.badge}
                  </div>

                  <motion.h2
                    initial="hidden"
                    animate="show"
                    className="m-0 mb-8 sm:mb-10 text-white uppercase"
                    style={{ fontFamily: HEADING_FONT, fontWeight: 500, fontSize: "clamp(32px, 4.2vw, 64px)", lineHeight: 1, letterSpacing: "-0.03em" }}
                  >
                    <RevealLine delay={0.05}>{active.title[0]}</RevealLine>
                    <RevealLine delay={0.14}>
                      <span className="accent-italic">{active.title[1]}</span>
                    </RevealLine>
                  </motion.h2>

                  <PolicyBody id={active.id} />
                </motion.article>
              </AnimatePresence>
            </motion.div>
          </div>
        </section>

        {/* ============================== GUARANTEES ============================== */}
        <section className={`${CONTAINER} pb-20 sm:pb-28 select-none`}>
          <SectionHeading eyebrow="Trust & security" className="mb-10 sm:mb-14">
            <RevealLine>Our core compliance</RevealLine>
            <RevealLine delay={0.1}>
              <span className="accent-italic">guarantees</span>
            </RevealLine>
          </SectionHeading>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
            {PILLARS.map((item, index) => {
              const Icon = item.icon;
              return (
                <SpotlightCard key={item.title} className="p-6 sm:p-8" {...rise(index * 0.08)}>
                  <span className="w-12 h-12 mb-8 sm:mb-10 rounded-full border border-white/20 bg-white/6 flex items-center justify-center text-white transition-all duration-500 group-hover/spot:bg-white group-hover/spot:text-[#000A0A] group-hover/spot:rotate-12">
                    <Icon size={20} />
                  </span>
                  <h3
                    className="m-0 mb-3 text-white uppercase"
                    style={{ fontFamily: HEADING_FONT, fontWeight: 500, fontSize: "clamp(18px, 1.5vw, 22px)", lineHeight: 1.15, letterSpacing: "-0.01em" }}
                  >
                    {item.title}
                  </h3>
                  <p className="m-0 font-poppins font-light text-[13px] sm:text-sm text-white/65 leading-relaxed">{item.desc}</p>
                </SpotlightCard>
              );
            })}
          </div>
        </section>

        {/* ============================== FAQ ============================== */}
        <section className={`${CONTAINER} pb-20 sm:pb-28`}>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
            <SectionHeading
              eyebrow="Common questions"
              intro="Everything you need to know about our service agreements, data protection protocols, and retainer policies."
              className="lg:col-span-5 lg:sticky lg:top-32 select-none"
            >
              <RevealLine>Frequently</RevealLine>
              <RevealLine delay={0.1}>
                asked <span className="accent-italic">questions</span>
              </RevealLine>
            </SectionHeading>

            <div className="lg:col-span-7 flex flex-col gap-3 sm:gap-4">
              {FAQS.map((faq, index) => {
                const isOpen = openFaq === index;
                const panelId = `legal-faq-${index}`;
                return (
                  <motion.div
                    key={faq.question}
                    {...rise(index * 0.06)}
                    className={`rounded-2xl border backdrop-blur-sm overflow-hidden transition-colors duration-500 ${
                      isOpen ? "border-white/30 bg-[#000A0A]/65" : "border-white/10 bg-[#000A0A]/45 hover:border-white/20"
                    }`}
                  >
                    <button
                      onClick={() => toggleFaq(index)}
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      className="w-full p-5 sm:p-7 text-left flex items-center justify-between gap-5 cursor-pointer"
                    >
                      <span
                        className="text-white"
                        style={{ fontFamily: HEADING_FONT, fontWeight: 500, fontSize: "clamp(16px, 1.3vw, 19px)", lineHeight: 1.35, letterSpacing: "-0.01em" }}
                      >
                        {faq.question}
                      </span>
                      <motion.span
                        animate={{ rotate: isOpen ? 45 : 0 }}
                        transition={{ duration: 0.4, ease: EASE }}
                        className={`w-9 h-9 rounded-full border flex items-center justify-center shrink-0 transition-colors duration-300 ${
                          isOpen ? "bg-white text-[#000A0A] border-white" : "border-white/20 text-white/70"
                        }`}
                      >
                        <Plus size={16} />
                      </motion.span>
                    </button>

                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          id={panelId}
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: "auto" }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ height: { duration: 0.45, ease: EASE }, opacity: { duration: 0.3 } }}
                          className="overflow-hidden"
                        >
                          <p className="m-0 px-5 sm:px-7 pb-6 sm:pb-7 font-poppins font-light text-[14px] sm:text-[15px] text-white/70 leading-[1.75]">
                            {faq.answer}
                          </p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ============================== CTA ============================== */}
        <section className={`${CONTAINER} pb-28 sm:pb-40 select-none`}>
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.9, ease: EASE }}
            className="relative overflow-hidden rounded-3xl border border-white/12 px-6 py-14 sm:p-16 text-center shadow-[0_40px_80px_-30px_rgba(0,0,0,0.8)]"
            style={{ background: "linear-gradient(210deg, #00554B 0%, #00302B 45%, #000A0A 100%)" }}
          >
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-white/[0.04] rounded-full blur-3xl pointer-events-none" />
            <div className="relative flex justify-center mb-6">
              <Eyebrow inView>Need custom terms or direct assistance?</Eyebrow>
            </div>
            <motion.h2
              initial="hidden"
              whileInView="show"
              viewport={{ once: true, margin: "-60px" }}
              className="relative m-0 mx-auto max-w-3xl text-white uppercase text-balance"
              style={{ fontFamily: HEADING_FONT, fontWeight: 500, fontSize: "clamp(28px, 4vw, 56px)", lineHeight: 1.02, letterSpacing: "-0.03em" }}
            >
              <RevealLine delay={0.1}>Speak with our legal</RevealLine>
              <RevealLine delay={0.22}>
                &amp; <span className="accent-italic">compliance team</span>
              </RevealLine>
            </motion.h2>
            <motion.p
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.8, delay: 0.35, ease: EASE }}
              className="relative m-0 mx-auto mt-6 max-w-xl font-poppins font-light text-white/70 text-sm sm:text-base leading-relaxed text-pretty"
            >
              Whether you require custom enterprise agreements, master service contracts, or compliance documentation, we’re here to
              help.
            </motion.p>
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.8, delay: 0.45, ease: EASE }}
              className="relative flex flex-wrap justify-center gap-3 mt-9"
            >
              <Link
                to="/contact-us"
                className="group inline-flex items-center gap-2.5 px-8 py-4 rounded-full bg-white text-[#000A0A] font-poppins font-semibold text-[11px] sm:text-[12px] uppercase tracking-[0.16em] shadow-[0_12px_30px_-8px_rgba(0,0,0,0.45)] transition-all duration-300 hover:bg-white/85 hover:scale-105"
              >
                Contact us
                <ArrowUpRight size={14} className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </Link>
              <a
                href="mailto:info@littroi.com"
                className="inline-flex items-center gap-2.5 px-8 py-4 rounded-full border border-white/30 text-white font-poppins font-semibold text-[11px] sm:text-[12px] uppercase tracking-[0.16em] transition-colors duration-300 hover:border-white hover:bg-white/5"
              >
                <Mail size={14} />
                Email legal
              </a>
            </motion.div>
          </motion.div>
        </section>
      </div>
    </MotionConfig>
  );
}
