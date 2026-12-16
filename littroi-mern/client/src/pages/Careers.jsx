import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence, MotionConfig } from "framer-motion";
import { Briefcase, MapPin, Clock, CheckCircle2, ChevronDown, X, Send, AlertCircle, ArrowUpRight } from "lucide-react";
import { SEO } from "../utils/seo";
import { jobsAPI, jobApplicationsAPI } from "../services/api";
import { jobs as fallbackJobs } from "../data/jobs";
import { PondRipple } from "../components/animations/PondRipple";

const EASE = [0.16, 1, 0.3, 1];
const HEADING_FONT = "'Syne', 'Benzin', sans-serif";
const CONTAINER =
  "max-w-[1400px] 3xl:max-w-[1720px] 4xl:max-w-[2160px] w-full mx-auto px-5 sm:px-10 lg:px-16 4xl:px-20";

const EMPTY_FORM = {
  name: "",
  email: "",
  phone: "",
  portfolioUrl: "",
  resumeUrl: "",
  experience: "1-2 Years",
  coverLetter: "",
};

const getJobId = (job, idx) => job.id || job._id || `job-${idx}`;

const formatSalaryInRupees = (salary) => {
  if (!salary) return "Competitive";
  const str = String(salary).trim();
  if (str.toLowerCase() === "competitive") return "Competitive";
  if (str.includes("₹") || str.includes("INR") || str.includes("Rs")) return str;
  if (str.includes("$")) {
    return str.replace(/\$/g, "₹");
  }
  return str;
};

// Robust list parser for bulleted/multiline responsibilities & requirements
const parseListItems = (data) => {
  if (!data) return [];
  if (Array.isArray(data)) {
    return data
      .flatMap((item) => (typeof item === "string" ? item.split("\n") : []))
      .map((item) => (typeof item === "string" ? item.replace(/^[\s•\-\*\d\.\)\:]+/, "").trim() : ""))
      .filter(Boolean);
  }
  if (typeof data === "string") {
    return data
      .split("\n")
      .map((line) => line.replace(/^[\s•\-\*\d\.\)\:]+/, "").trim())
      .filter(Boolean);
  }
  return [];
};

/**
 * One heading line that slides up from behind a mask. The parent heading drives it with
 * initial="hidden" and animate/whileInView="show": the masked line itself is clipped,
 * so it can never be the element that watches for scrolling into view.
 * The right padding keeps italic overhang from being clipped.
 */
function RevealLine({ children, delay = 0 }) {
  return (
    <span className="block overflow-hidden pb-[0.06em] pr-[0.12em]">
      <motion.span
        className="block"
        variants={{
          hidden: { y: "105%" },
          show: { y: "0%", transition: { duration: 1.05, delay, ease: EASE } },
        }}
      >
        {children}
      </motion.span>
    </span>
  );
}

function Eyebrow({ children, delay = 0 }) {
  return (
    <motion.div
      className="flex items-center gap-3.5 font-poppins text-[11px] font-medium uppercase tracking-[0.3em] text-white/70"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.8, delay }}
    >
      <motion.span
        className="block w-8 h-px bg-white/50 origin-left"
        initial={{ scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ duration: 0.9, delay: delay + 0.05, ease: EASE }}
      />
      {children}
    </motion.div>
  );
}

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
          background: "radial-gradient(520px circle at var(--mx, 50%) var(--my, 50%), rgba(255,255,255,0.06), transparent 60%)",
        }}
      />
      <div className="relative z-10">{children}</div>
    </motion.div>
  );
}

function JobCardSkeleton() {
  return (
    <div className="rounded-3xl bg-[#000A0A]/45 border border-white/10 p-6 sm:p-8 animate-pulse select-none">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div className="space-y-3 flex-1">
          <div className="flex items-center gap-2.5">
            <div className="h-5 w-28 bg-white/15 rounded-full" />
            <div className="h-5 w-24 bg-white/10 rounded-full" />
          </div>
          <div className="h-7 w-64 max-w-full bg-white/15 rounded-md" />
          <div className="flex items-center gap-4">
            <div className="h-3.5 w-32 bg-white/10 rounded" />
            <div className="h-3.5 w-20 bg-white/10 rounded" />
            <div className="h-3.5 w-24 bg-white/10 rounded" />
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="h-10 w-28 bg-white/15 rounded-full" />
          <div className="w-10 h-10 rounded-full bg-white/5" />
        </div>
      </div>
    </div>
  );
}

function DetailList({ title, items, check = false, delay = 0 }) {
  if (items.length === 0) return null;
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay, ease: EASE }}
      className="flex flex-col gap-4"
    >
      <h4 className="m-0 flex items-center gap-3 font-poppins text-[11px] font-semibold uppercase tracking-[0.22em] text-white/80">
        <span className="block w-6 h-px bg-white/50" />
        {title}
      </h4>
      <ul className="m-0 p-0 list-none grid grid-cols-1 gap-3">
        {items.map((text, i) => (
          <li key={i} className="flex items-start gap-3 font-poppins font-light text-[13px] sm:text-[15px] text-white/75 leading-relaxed">
            {check ? (
              <CheckCircle2 size={16} className="text-white/60 shrink-0 mt-[3px]" />
            ) : (
              <span className="w-1.5 h-1.5 rounded-full bg-white/60 shrink-0 mt-[9px]" />
            )}
            <span>{text}</span>
          </li>
        ))}
      </ul>
    </motion.div>
  );
}

function JobCard({ job, jobId, index, isExpanded, onToggle, onApply }) {
  const responsibilities = parseListItems(job.responsibilities);
  const requirements = parseListItems(job.requirements);
  const overview = job.overview || job.description;
  const panelId = `job-panel-${jobId}`;

  const handleKeyDown = (e) => {
    if (e.target !== e.currentTarget) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onToggle();
    }
  };

  return (
    <SpotlightCard
      className={`cr-job ${isExpanded ? "border-white/25" : ""}`}
      initial={{ opacity: 0, y: 36 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.8, delay: Math.min(index, 4) * 0.08, ease: EASE }}
    >
      {/* Summary row: click anywhere to open or close the details */}
      <div
        role="button"
        tabIndex={0}
        aria-expanded={isExpanded}
        aria-controls={panelId}
        onClick={onToggle}
        onKeyDown={handleKeyDown}
        className="p-6 sm:p-8 cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-6 select-none outline-none focus-visible:bg-white/[0.04]"
      >
        <div className="flex items-start gap-5 sm:gap-7 min-w-0">
          <span
            aria-hidden="true"
            className="hidden md:block shrink-0 w-[1.5em] text-white/25 leading-none pt-1 transition-colors duration-500 group-hover/spot:text-white/60"
            style={{ fontFamily: HEADING_FONT, fontWeight: 500, fontSize: "clamp(28px, 2.6vw, 40px)" }}
          >
            {String(index + 1).padStart(2, "0")}
          </span>

          <div className="flex flex-col gap-3 min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="px-3 py-1 rounded-full border border-white/25 bg-white/[0.06] font-poppins text-[10px] font-semibold uppercase tracking-[0.18em] text-white">
                {job.department || "Post-Production"}
              </span>
              <span className="px-3 py-1 rounded-full border border-white/10 font-poppins text-[11px] font-medium text-white/65">
                {formatSalaryInRupees(job.salary)}
              </span>
            </div>

            <h3
              className="m-0 text-white uppercase"
              style={{ fontFamily: HEADING_FONT, fontWeight: 500, fontSize: "clamp(22px, 2.4vw, 34px)", lineHeight: 1.08, letterSpacing: "-0.02em" }}
            >
              {job.title}
            </h3>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 font-poppins text-[12px] text-white/55">
              <span className="flex items-center gap-1.5">
                <MapPin size={13} className="text-white/70" /> {job.location || "Bareilly (Studio / Remote)"}
              </span>
              <span className="hidden sm:inline text-white/25">·</span>
              <span className="flex items-center gap-1.5">
                <Clock size={13} className="text-white/70" /> {job.type || job.employmentType || "Full-time"}
              </span>
              <span className="hidden sm:inline text-white/25">·</span>
              <span className="flex items-center gap-1.5">
                <Briefcase size={13} className="text-white/70" /> {job.experience || "2+ Years"}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onApply();
            }}
            className="group/apply inline-flex items-center gap-2 px-5 sm:px-6 py-2.5 sm:py-3 rounded-full bg-white text-[#000A0A] font-poppins font-semibold text-[11px] uppercase tracking-[0.16em] shadow-[0_12px_30px_-10px_rgba(0,0,0,0.5)] transition-all duration-300 hover:bg-white/85 hover:scale-105 active:scale-95 cursor-pointer"
          >
            Apply now
            <ArrowUpRight
              size={14}
              className="transition-transform duration-300 group-hover/apply:-translate-y-0.5 group-hover/apply:translate-x-0.5"
            />
          </button>
          <motion.span
            aria-hidden="true"
            animate={{ rotate: isExpanded ? 180 : 0 }}
            transition={{ duration: 0.5, ease: EASE }}
            className={`w-10 h-10 sm:w-11 sm:h-11 rounded-full border flex items-center justify-center transition-colors duration-300 ${
              isExpanded ? "bg-white/10 border-white/40 text-white" : "border-white/15 text-white/60 group-hover/spot:text-white"
            }`}
          >
            <ChevronDown size={18} />
          </motion.span>
        </div>
      </div>

      {/* Details */}
      <AnimatePresence initial={false}>
        {isExpanded && (
          <motion.div
            key="details"
            id={panelId}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ height: { duration: 0.55, ease: EASE }, opacity: { duration: 0.35 } }}
            className="overflow-hidden"
          >
            <div className="px-6 sm:px-8 md:pl-[calc(3.75rem+1.5*clamp(28px,2.6vw,40px))] pb-8 sm:pb-10">
              <div className="pt-6 sm:pt-7 border-t border-white/10 flex flex-col gap-8">
                {overview && (
                  <motion.p
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6, delay: 0.1, ease: EASE }}
                    className="m-0 max-w-3xl font-poppins font-light text-[14px] sm:text-[16px] text-white/80 leading-[1.75] whitespace-pre-line text-pretty"
                  >
                    {overview}
                  </motion.p>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12">
                  <DetailList title="Key responsibilities" items={responsibilities} check delay={0.18} />
                  <DetailList title="Requirements & skills" items={requirements} delay={0.26} />
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </SpotlightCard>
  );
}

function FormField({ id, label, hint, optional, error, children, className = "" }) {
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <div className="flex items-center justify-between gap-3">
        <label htmlFor={id} className="font-poppins text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.16em] text-white/75">
          {label}{" "}
          {optional ? (
            <span className="normal-case tracking-normal font-normal text-white/40">(Optional)</span>
          ) : (
            <span className="text-white/45" aria-hidden="true">
              *
            </span>
          )}
        </label>
        {hint && <span className="font-poppins text-[10px] text-white/40 text-right">{hint}</span>}
      </div>
      {children}
      <AnimatePresence initial={false}>
        {error && (
          <motion.p
            key="err"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25 }}
            className="m-0 overflow-hidden font-poppins text-[11px] text-red-300 flex items-center gap-1"
          >
            <AlertCircle size={11} className="shrink-0" />
            <span>{error}</span>
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}

const inputClass = (hasError) =>
  `w-full px-4 py-3 rounded-xl bg-white/[0.04] text-white font-poppins text-sm placeholder:text-white/30 outline-none transition-all duration-300 ${
    hasError
      ? "border border-red-400/70 ring-1 ring-red-400/25 bg-red-400/[0.04]"
      : "border border-white/12 hover:border-white/25 focus:border-white/60 focus:bg-white/[0.07]"
  }`;

function ApplyModal({
  job,
  form,
  fieldErrors,
  submitError,
  isSubmitting,
  isSuccess,
  onFieldChange,
  onSubmit,
  onClose,
}) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
      className="home-editorial fixed inset-0 z-[99999] overflow-y-auto bg-[#000A0A]/85 backdrop-blur-xl text-white"
    >
      <div className="min-h-full flex items-center justify-center p-4 sm:p-6">
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="apply-title"
          initial={{ opacity: 0, y: 36, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 20, scale: 0.97 }}
          transition={{ duration: 0.5, ease: EASE }}
          className="relative w-full max-w-xl rounded-[28px] border border-white/15 p-6 sm:p-9 text-left overflow-hidden shadow-[0_40px_100px_-20px_rgba(0,0,0,0.9)]"
          style={{ background: "linear-gradient(210deg, #00554B 0%, #00302B 38%, #000A0A 100%)" }}
        >
          <div
            aria-hidden="true"
            className="absolute top-0 left-1/4 w-1/2 h-px bg-linear-to-r from-transparent via-white/60 to-transparent pointer-events-none"
          />

          <button
            type="button"
            onClick={onClose}
            aria-label="Close application form"
            className="absolute top-5 right-5 z-10 w-10 h-10 rounded-full bg-[#000A0A]/50 border border-white/20 text-white/80 flex items-center justify-center transition-all duration-300 hover:bg-white hover:text-[#000A0A] hover:rotate-90 cursor-pointer"
          >
            <X size={18} />
          </button>

          <AnimatePresence mode="wait" initial={false}>
            {isSuccess ? (
              <motion.div
                key="success"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.5, ease: EASE }}
                className="py-8 text-center flex flex-col items-center gap-6"
              >
                <motion.div
                  initial={{ scale: 0, rotate: -40 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: "spring", stiffness: 260, damping: 18, delay: 0.1 }}
                  className="w-16 h-16 rounded-full bg-white text-[#000A0A] flex items-center justify-center mx-auto shadow-[0_0_40px_rgba(255,255,255,0.25)]"
                >
                  <CheckCircle2 size={30} />
                </motion.div>
                <div className="flex flex-col gap-3">
                  <h3
                    id="apply-title"
                    className="m-0 text-white uppercase"
                    style={{ fontFamily: HEADING_FONT, fontWeight: 500, fontSize: "clamp(24px, 3vw, 32px)", letterSpacing: "-0.02em" }}
                  >
                    Application <span className="accent-italic">submitted</span>
                  </h3>
                  <p className="m-0 font-poppins font-light text-sm text-white/70 max-w-md mx-auto leading-relaxed">
                    Thank you, <strong className="font-semibold text-white">{form.name}</strong>. We have received your application
                    for <span className="font-medium text-white">{job?.title}</span>. Our production team will review your portfolio
                    and reach out.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-9 py-3.5 rounded-full bg-white text-[#000A0A] font-poppins font-semibold text-[11px] uppercase tracking-[0.18em] transition-all duration-300 hover:bg-white/85 hover:scale-105 cursor-pointer"
                >
                  Done
                </button>
              </motion.div>
            ) : (
              <motion.div
                key="form"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.3 }}
                className="flex flex-col gap-6"
              >
                <div className="pr-12">
                  <div className="flex flex-wrap items-center gap-2 mb-3">
                    <span className="px-3 py-0.5 rounded-full border border-white/25 bg-white/[0.06] font-poppins text-[10px] font-semibold uppercase tracking-[0.18em] text-white">
                      {job?.department || "Careers"}
                    </span>
                    <span className="font-poppins text-xs text-white/50">{job?.type || "Full-time"}</span>
                    {job?.salary && (
                      <>
                        <span className="text-white/25">·</span>
                        <span className="font-poppins text-xs text-white/80 font-medium">{formatSalaryInRupees(job.salary)}</span>
                      </>
                    )}
                  </div>
                  <h3
                    id="apply-title"
                    className="m-0 text-white uppercase"
                    style={{ fontFamily: HEADING_FONT, fontWeight: 500, fontSize: "clamp(24px, 3.2vw, 34px)", lineHeight: 1.05, letterSpacing: "-0.02em" }}
                  >
                    Apply for <span className="accent-italic">{job?.title || "Role"}</span>
                  </h3>
                  <p className="m-0 mt-2 font-poppins font-light text-xs sm:text-sm text-white/60 leading-relaxed">
                    Share your details and showreel. We value hands-on craft and attention to detail.
                  </p>
                </div>

                <AnimatePresence initial={false}>
                  {submitError && (
                    <motion.div
                      key="submit-error"
                      role="alert"
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      className="p-3.5 rounded-xl bg-red-400/10 border border-red-400/30 text-red-200 font-poppins text-xs flex items-center gap-2"
                    >
                      <AlertCircle size={15} className="shrink-0" />
                      <span>{submitError}</span>
                    </motion.div>
                  )}
                </AnimatePresence>

                <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <FormField id="apply-name" label="Full name" error={fieldErrors.name}>
                      <input
                        id="apply-name"
                        type="text"
                        autoComplete="name"
                        value={form.name}
                        onChange={(e) => onFieldChange("name", e.target.value)}
                        placeholder="e.g. Rahul Sharma"
                        className={inputClass(fieldErrors.name)}
                      />
                    </FormField>

                    <FormField id="apply-email" label="Email address" error={fieldErrors.email}>
                      <input
                        id="apply-email"
                        type="email"
                        autoComplete="email"
                        value={form.email}
                        onChange={(e) => onFieldChange("email", e.target.value)}
                        placeholder="rahul@example.com"
                        className={inputClass(fieldErrors.email)}
                      />
                    </FormField>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <FormField id="apply-phone" label="Phone number" error={fieldErrors.phone}>
                      <input
                        id="apply-phone"
                        type="tel"
                        autoComplete="tel"
                        value={form.phone}
                        onChange={(e) => onFieldChange("phone", e.target.value)}
                        placeholder="+91 98765 43210"
                        className={inputClass(fieldErrors.phone)}
                      />
                    </FormField>

                    <FormField id="apply-experience" label="Experience level" error={fieldErrors.experience}>
                      <div className="relative">
                        <select
                          id="apply-experience"
                          value={form.experience}
                          onChange={(e) => onFieldChange("experience", e.target.value)}
                          className={`${inputClass(fieldErrors.experience)} appearance-none pr-10 cursor-pointer`}
                        >
                          <option className="bg-[#00302B] text-white" value="Fresher / < 1 Year">
                            Fresher / &lt; 1 Year
                          </option>
                          <option className="bg-[#00302B] text-white" value="1-2 Years">
                            1 - 2 Years
                          </option>
                          <option className="bg-[#00302B] text-white" value="3-5 Years">
                            3 - 5 Years
                          </option>
                          <option className="bg-[#00302B] text-white" value="5+ Years">
                            5+ Years
                          </option>
                        </select>
                        <ChevronDown
                          size={16}
                          aria-hidden="true"
                          className="absolute right-3.5 top-1/2 -translate-y-1/2 text-white/60 pointer-events-none"
                        />
                      </div>
                    </FormField>
                  </div>

                  <FormField id="apply-resume" label="Resume / CV link" hint="Google Drive, Notion, LinkedIn" error={fieldErrors.resumeUrl}>
                    <input
                      id="apply-resume"
                      type="url"
                      value={form.resumeUrl}
                      onChange={(e) => onFieldChange("resumeUrl", e.target.value)}
                      placeholder="https://drive.google.com/... or https://linkedin.com/in/..."
                      className={inputClass(fieldErrors.resumeUrl)}
                    />
                  </FormField>

                  <FormField
                    id="apply-portfolio"
                    label="Portfolio / showreel URL"
                    hint="YouTube, Vimeo, Behance, Drive"
                    error={fieldErrors.portfolioUrl}
                  >
                    <input
                      id="apply-portfolio"
                      type="url"
                      value={form.portfolioUrl}
                      onChange={(e) => onFieldChange("portfolioUrl", e.target.value)}
                      placeholder="https://vimeo.com/... or https://behance.net/..."
                      className={inputClass(fieldErrors.portfolioUrl)}
                    />
                  </FormField>

                  <FormField id="apply-cover" label="Why Littroi? / Cover note" optional error={fieldErrors.coverLetter}>
                    <textarea
                      id="apply-cover"
                      rows={3}
                      value={form.coverLetter}
                      onChange={(e) => onFieldChange("coverLetter", e.target.value)}
                      placeholder="Tell us about the edits or projects you're most proud of, your favorite tools, or why you want to work with us..."
                      className={`${inputClass(fieldErrors.coverLetter)} resize-none`}
                    />
                  </FormField>

                  <div className="pt-3 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-3">
                    <button
                      type="button"
                      onClick={onClose}
                      className="px-6 py-3.5 rounded-full border border-white/20 text-white/75 font-poppins text-[11px] font-semibold uppercase tracking-[0.16em] transition-colors duration-300 hover:border-white/50 hover:text-white cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="group/send inline-flex items-center justify-center gap-2.5 px-8 py-3.5 rounded-full bg-white text-[#000A0A] font-poppins text-[11px] font-semibold uppercase tracking-[0.16em] shadow-[0_12px_30px_-8px_rgba(0,0,0,0.5)] transition-all duration-300 hover:bg-white/85 hover:scale-[1.03] cursor-pointer disabled:opacity-60 disabled:hover:scale-100 disabled:cursor-default"
                    >
                      {isSubmitting ? (
                        <>
                          <span className="w-3.5 h-3.5 border-2 border-[#000A0A] border-t-transparent rounded-full animate-spin" />
                          <span>Submitting…</span>
                        </>
                      ) : (
                        <>
                          <span>Submit application</span>
                          <Send size={13} className="transition-transform duration-300 group-hover/send:translate-x-0.5 group-hover/send:-translate-y-0.5" />
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </div>
    </motion.div>
  );
}

export function Careers() {
  const [jobList, setJobList] = useState(fallbackJobs);
  const [isLoading, setIsLoading] = useState(true);
  const [expandedJob, setExpandedJob] = useState(fallbackJobs[0]?.id || null);

  // Application Modal States
  const [isApplyModalOpen, setIsApplyModalOpen] = useState(false);
  const [selectedJobForApply, setSelectedJobForApply] = useState(null);
  const [applicantForm, setApplicantForm] = useState(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [isSubmittingApp, setIsSubmittingApp] = useState(false);
  const [submitAppSuccess, setSubmitAppSuccess] = useState(false);
  const [submitAppError, setSubmitAppError] = useState("");

  const handleOpenApplyModal = (job) => {
    setSelectedJobForApply(job);
    setSubmitAppSuccess(false);
    setSubmitAppError("");
    setFieldErrors({});
    setIsApplyModalOpen(true);
  };

  const handleCloseApplyModal = () => {
    setIsApplyModalOpen(false);
    setFieldErrors({});
    if (submitAppSuccess) {
      setApplicantForm(EMPTY_FORM);
      setSubmitAppSuccess(false);
    }
  };

  const handleFieldChange = (field, value) => {
    setApplicantForm((prev) => ({ ...prev, [field]: value }));
    if (fieldErrors[field]) setFieldErrors((prev) => ({ ...prev, [field]: "" }));
    if (submitAppError) setSubmitAppError("");
  };

  const validateForm = () => {
    const errors = {};
    const trimmedName = applicantForm.name.trim();
    const trimmedEmail = applicantForm.email.trim();
    const trimmedPhone = applicantForm.phone.trim();
    const trimmedPortfolio = applicantForm.portfolioUrl.trim();
    const trimmedResume = applicantForm.resumeUrl.trim();
    const trimmedCover = applicantForm.coverLetter.trim();
    const trimmedExperience = (applicantForm.experience || "").trim();

    // Name validation (Required)
    if (!trimmedName) {
      errors.name = "Full name is required";
    } else if (trimmedName.length < 2) {
      errors.name = "Name must be at least 2 characters";
    } else if (!/^[a-zA-Z\s.'-]+$/.test(trimmedName)) {
      errors.name = "Name should contain letters and standard characters only";
    }

    // Email validation (Required)
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    if (!trimmedEmail) {
      errors.email = "Email address is required";
    } else if (!emailRegex.test(trimmedEmail)) {
      errors.email = "Please enter a valid email address (e.g. name@domain.com)";
    }

    // Phone validation (Required)
    if (!trimmedPhone) {
      errors.phone = "Phone number is required";
    } else {
      const digits = trimmedPhone.replace(/\D/g, "");
      if (digits.length < 7 || digits.length > 15) {
        errors.phone = "Phone number must be between 7 and 15 digits";
      }
    }

    // Experience validation (Required)
    if (!trimmedExperience) {
      errors.experience = "Please select your experience level";
    }

    // Resume URL validation (Required)
    const urlRegex = /^(https?:\/\/)[^\s$.?#].[^\s]*$/i;
    if (!trimmedResume) {
      errors.resumeUrl = "Resume / CV link is required";
    } else if (!/^https?:\/\//i.test(trimmedResume)) {
      errors.resumeUrl = "URL must start with http:// or https://";
    } else if (!urlRegex.test(trimmedResume)) {
      errors.resumeUrl = "Please enter a valid web URL (e.g. https://drive.google.com/...)";
    }

    // Portfolio URL validation (Required)
    if (!trimmedPortfolio) {
      errors.portfolioUrl = "Portfolio / Showreel link is required";
    } else if (!/^https?:\/\//i.test(trimmedPortfolio)) {
      errors.portfolioUrl = "URL must start with http:// or https://";
    } else if (!urlRegex.test(trimmedPortfolio)) {
      errors.portfolioUrl = "Please enter a valid web URL (e.g. https://vimeo.com/...)";
    }

    // Cover Letter validation (Optional)
    if (trimmedCover && trimmedCover.length < 5) {
      errors.coverLetter = "Cover note should be at least 5 characters if provided";
    }

    return errors;
  };

  const handleApplySubmit = async (e) => {
    e.preventDefault();
    const errors = validateForm();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setSubmitAppError("Please fix the highlighted errors before submitting.");
      return;
    }
    setFieldErrors({});
    setIsSubmittingApp(true);
    setSubmitAppError("");
    try {
      await jobApplicationsAPI.submit({
        jobId: selectedJobForApply?.id || selectedJobForApply?._id || null,
        jobTitle: selectedJobForApply?.title || "Career Application",
        ...applicantForm,
      });
      setSubmitAppSuccess(true);
    } catch (err) {
      setSubmitAppError(err.message || "Failed to submit application. Please try again.");
    } finally {
      setIsSubmittingApp(false);
    }
  };

  useEffect(() => {
    let isMounted = true;
    const loadJobs = async () => {
      try {
        const data = await jobsAPI.getAll();
        if (isMounted && data && data.length) {
          setJobList(data);
          // Keep the open role if it still exists, otherwise open the first one
          const ids = data.map(getJobId);
          setExpandedJob((prev) => (prev && ids.includes(prev) ? prev : ids[0]));
        }
      } catch (err) {
        console.error("Failed to load careers:", err);
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };
    loadJobs();
    return () => {
      isMounted = false;
    };
  }, []);

  // Escape closes the form; page scroll is locked while it is open
  const closeModalRef = useRef(handleCloseApplyModal);
  useEffect(() => {
    closeModalRef.current = handleCloseApplyModal;
  });
  useEffect(() => {
    if (!isApplyModalOpen) return undefined;
    const onKey = (e) => e.key === "Escape" && closeModalRef.current();
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [isApplyModalOpen]);

  const toggleJob = (id) => {
    setExpandedJob((prev) => (prev === id ? null : id));
  };

  const roleCount = jobList.length;

  return (
    <MotionConfig reducedMotion="user">
      <SEO
        title="Careers — Join Littroi Media"
        description="Join the team behind the cut. We are hiring editors, designers, sales, and operations professionals who take their craft seriously."
        canonical="/careers"
      />

      <style>{`
        @keyframes cr-ping {
          0% { transform: scale(1); opacity: 0.75; }
          100% { transform: scale(2.6); opacity: 0; }
        }
        .cr-ping { animation: cr-ping 1.8s cubic-bezier(0.16, 1, 0.3, 1) infinite; }
        @media (prefers-reduced-motion: reduce) {
          .cr-ping { animation: none; }
        }
      `}</style>

      {/* While it animates out, the modal keeps the props it last had, so a reset form never flashes */}
      <AnimatePresence>
        {isApplyModalOpen && (
          <ApplyModal
            key="apply"
            job={selectedJobForApply}
            form={applicantForm}
            fieldErrors={fieldErrors}
            submitError={submitAppError}
            isSubmitting={isSubmittingApp}
            isSuccess={submitAppSuccess}
            onFieldChange={handleFieldChange}
            onSubmit={handleApplySubmit}
            onClose={handleCloseApplyModal}
          />
        )}
      </AnimatePresence>

      <div aria-hidden="true" className="home-teal-bg" />
      <PondRipple />

      <div className="home-editorial relative text-white min-h-screen select-none overflow-x-clip">
        {/* ============================== HERO ============================== */}
        <section className={`${CONTAINER} pt-36 sm:pt-44 pb-12 sm:pb-16`}>
          <div className="mb-7 sm:mb-9">
            <Eyebrow delay={0.05}>Careers</Eyebrow>
          </div>

          <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-8 sm:gap-12 pb-10 sm:pb-12 border-b border-white/10">
            <motion.h1
              initial="hidden"
              animate="show"
              className="m-0 text-white uppercase xl:shrink-0 xl:whitespace-nowrap"
              style={{
                fontFamily: HEADING_FONT,
                fontSize: "clamp(44px, 6.4vw, 100px)",
                fontWeight: 500,
                lineHeight: 0.95,
                letterSpacing: "-0.03em",
              }}
            >
              <RevealLine delay={0.15}>Join the team</RevealLine>
              <RevealLine delay={0.27}>
                <span className="accent-italic">behind the cut.</span>
              </RevealLine>
            </motion.h1>

            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, delay: 0.4, ease: EASE }}
              className="max-w-[560px] xl:max-w-[440px] flex flex-col items-start gap-6"
            >
              <p className="m-0 font-poppins font-light text-white/70 text-[15px] sm:text-[17px] leading-[1.7] text-pretty">
                From editing to sales to ops, we’re hiring people who take their craft seriously — no matter the role. Based in
                Bareilly, working with brands who refuse to be average. If you own your work, there’s a seat for you here.
              </p>
             
            </motion.div>
          </div>
        </section>

        {/* ============================== OPEN ROLES ============================== */}
        <section id="openings" className={`${CONTAINER} scroll-mt-28 pb-28 sm:pb-40`}>
          <div className="flex flex-wrap items-end justify-between gap-4 mb-8 sm:mb-12">
            <motion.h2
              initial="hidden"
              whileInView="show"
              viewport={{ once: true, margin: "-60px" }}
              className="m-0 text-white uppercase"
              style={{ fontFamily: HEADING_FONT, fontWeight: 500, fontSize: "clamp(30px, 4vw, 60px)", lineHeight: 1, letterSpacing: "-0.03em" }}
            >
              <RevealLine>
                Current <span className="accent-italic">openings</span>
              </RevealLine>
            </motion.h2>
            <motion.p
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.8, delay: 0.2, ease: EASE }}
              className="m-0 font-poppins font-light text-[13px] sm:text-sm text-white/55"
            >
              Roles updated weekly — apply directly with your reel or portfolio
            </motion.p>
          </div>

          <div className="flex flex-col gap-4 sm:gap-5">
            {isLoading
              ? [0, 1, 2, 3].map((idx) => <JobCardSkeleton key={idx} />)
              : jobList.map((job, idx) => {
                  const jobId = getJobId(job, idx);
                  return (
                    <JobCard
                      key={jobId}
                      job={job}
                      jobId={jobId}
                      index={idx}
                      isExpanded={expandedJob === jobId}
                      onToggle={() => toggleJob(jobId)}
                      onApply={() => handleOpenApplyModal(job)}
                    />
                  );
                })}
          </div>
        </section>
      </div>
    </MotionConfig>
  );
}
