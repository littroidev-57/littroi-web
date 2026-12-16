/**
 * Loading skeletons shaped like each page, shown while a page's code downloads (see MainLayout)
 * and while the article / case-study pages wait for their data.
 *
 * Bones use the `.skel` class from index.css: a faint white block with a slow light sweep
 * (the sweep stops under reduced motion). Hero titles are sized in `em` from the real heading
 * text, so each skeleton lines up with the page that replaces it at every width.
 */

const CONTAINER =
  "max-w-[1400px] 3xl:max-w-[1720px] 4xl:max-w-[2160px] w-full mx-auto px-5 sm:px-10 lg:px-16 4xl:px-20";
const TITLE_SIZE = "clamp(44px, 6.4vw, 100px)";

const cx = (...c) => c.filter(Boolean).join(" ");

/** One skeleton block */
function Bone({ className = "", style }) {
  return <div className={cx("skel", className)} style={style} />;
}

/** A bordered panel, like the site's cards */
function Panel({ className = "", children, style }) {
  return (
    <div className={cx("rounded-3xl border border-white/10 bg-white/[0.035]", className)} style={style}>
      {children}
    </div>
  );
}

function Frame({ children, className = "" }) {
  return (
    <div aria-busy="true" aria-live="polite" className={cx("relative w-full min-h-[100svh] select-none pointer-events-none", className)}>
      <span className="sr-only">Loading…</span>
      {children}
    </div>
  );
}

function Eyebrow({ center = false, width = "w-24" }) {
  return (
    <div className={cx("flex items-center gap-3", center && "justify-center")}>
      <span className="h-px w-8 bg-white/25" />
      <Bone className={cx("h-2.5 rounded-full", width)} />
    </div>
  );
}

/** Title bars: one per line of the real heading, each as wide as its text would be */
function TitleBars({ lines, size = TITLE_SIZE, center = false }) {
  return (
    <div className={cx("flex flex-col", center && "items-center")} style={{ fontSize: size, gap: "0.2em" }}>
      {lines.map((text, i) => (
        <Bone key={i} className="rounded-[0.14em]" style={{ height: "0.74em", width: `min(100%, ${text.length * 0.66}em)` }} />
      ))}
    </div>
  );
}

/** Paragraph bars */
function TextLines({ widths = [100, 94, 62], className = "", lineClass = "h-3" }) {
  return (
    <div className={cx("flex flex-col gap-2.5", className)}>
      {widths.map((w, i) =>
        w ? <Bone key={i} className={cx("rounded-full", lineClass)} style={{ width: `${w}%` }} /> : <div key={i} className="h-3" />
      )}
    </div>
  );
}

function Pill({ className = "w-24", solid = false }) {
  return solid ? (
    <Bone className={cx("h-10 rounded-full", className)} />
  ) : (
    <div className={cx("h-10 rounded-full border border-white/12", className)} />
  );
}

/** Eyebrow, title on the left, intro text (and optional buttons) on the right: the hero most pages share */
function SplitHero({ eyebrow, title, textWidths, actions, divider = false, top = "pt-36 sm:pt-44", bottom = "pb-12 sm:pb-16" }) {
  return (
    <section className={cx(CONTAINER, top, bottom)}>
      <div className="mb-7 sm:mb-9">
        <Eyebrow width={eyebrow} />
      </div>
      <div className={cx("flex flex-col md:flex-row md:items-end justify-between gap-8 sm:gap-12", divider && "pb-10 sm:pb-12 border-b border-white/10")}>
        <div className="md:shrink-0 md:w-[55%]">
          <TitleBars lines={title} />
        </div>
        <div className="w-full md:max-w-[400px] flex flex-col gap-6">
          <TextLines widths={textWidths} />
          {actions}
        </div>
      </div>
    </section>
  );
}

const FILTERS = ["w-14", "w-24", "w-20", "w-24", "w-20", "w-28", "w-28"];

function FilterPills({ count = 7, className = "" }) {
  return (
    <div className={cx("flex gap-2.5 overflow-hidden", className)}>
      {FILTERS.slice(0, count).map((w, i) => (
        <Pill key={i} solid={i === 0} className={cx("h-8 shrink-0", w)} />
      ))}
    </div>
  );
}

/* ----------------------------------------------------------------- pages */

export function AboutSkeleton() {
  return (
    <Frame>
      <SplitHero eyebrow="w-20" title={["About us"]} textWidths={[100, 96, 70]} />
      <section className={cx(CONTAINER, "mb-16")}>
        <Bone className="w-full aspect-[4/2.6] sm:aspect-[16/8] rounded-3xl" />
      </section>
    </Frame>
  );
}

const ARC = [-3, -2, -1, 0, 1, 2, 3];

export function OurWorkSkeleton() {
  return (
    <Frame className="overflow-hidden">
      <section className="mx-auto flex max-w-[1180px] flex-col items-center px-6 pt-[13vh] text-center sm:pt-[14vh]">
        <Eyebrow center width="w-20" />
        <div className="mt-7 w-full">
          <TitleBars center lines={["Work built to hold", "attention"]} size="clamp(34px, 5.2vw, 80px)" />
        </div>
        <TextLines widths={[100, 70]} className="mt-7 w-full max-w-[420px] items-center" />
        <Pill className="mt-7 w-44 h-9" />
      </section>
      {/* the curved wall of clips */}
      <div className="mt-14 sm:mt-16 flex justify-center gap-3 sm:gap-5 pb-24" style={{ perspective: "1200px" }}>
        {ARC.map((p) => (
          <Bone
            key={p}
            className="shrink-0 rounded-2xl aspect-[9/16] w-[26vw] sm:w-[13vw] max-w-[180px]"
            style={{
              transform: `translateY(${Math.abs(p) * -14}px) rotateY(${p * -12}deg)`,
              opacity: 1 - Math.abs(p) * 0.22,
            }}
          />
        ))}
      </div>
    </Frame>
  );
}

function CaseCardSkeleton() {
  return (
    <Panel className="overflow-hidden">
      <Bone className="aspect-[16/10] rounded-none" />
      <div className="flex items-end justify-between gap-4 p-5 sm:p-6">
        <div className="flex-1 flex flex-col gap-3">
          <Bone className="h-2.5 w-28 rounded-full" />
          <Bone className="h-5 w-3/5 rounded-lg" />
        </div>
        <div className="h-10 w-10 rounded-full border border-white/12" />
      </div>
    </Panel>
  );
}

export function CaseStudiesSkeleton() {
  return (
    <Frame>
      <SplitHero eyebrow="w-24" title={["Work that", "speaks."]} textWidths={[100, 60]} bottom="pb-8 sm:pb-10" />
      <section className={cx(CONTAINER, "pb-20")}>
        <FilterPills />
        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-8">
          {[0, 1, 2, 3].map((i) => (
            <CaseCardSkeleton key={i} />
          ))}
        </div>
      </section>
    </Frame>
  );
}

export function TestimonialsSkeleton() {
  return (
    <Frame>
      <SplitHero eyebrow="w-24" title={["Client", "stories"]} textWidths={[100, 96, 90, 55]} divider bottom="pb-10 sm:pb-14" />
      <section className={cx(CONTAINER, "pb-10")}>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
          {[0, 1, 2, 3].map((i) => (
            <Panel key={i} className="rounded-2xl p-4 sm:p-5 flex flex-col gap-6">
              <div className="flex justify-between">
                <Bone className="h-2.5 w-20 rounded-full" />
                <Bone className="h-4 w-4 rounded" />
              </div>
              <Bone className="h-7 w-24 rounded-lg" />
            </Panel>
          ))}
        </div>
      </section>
      <div className="flex gap-10 overflow-hidden border-y border-white/10 py-6 pl-5">
        {[48, 64, 56, 72, 52, 60].map((w, i) => (
          <Bone key={i} className="h-6 shrink-0 rounded-lg" style={{ width: `${w * 4}px`, opacity: i % 2 ? 0.55 : 1 }} />
        ))}
      </div>
    </Frame>
  );
}

function JobCardSkeleton() {
  return (
    <Panel className="p-6 sm:p-8">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-6">
        <div className="flex-1 flex flex-col gap-4">
          <div className="flex gap-2">
            <Bone className="h-7 w-32 rounded-full" />
            <Pill className="h-7 w-24" />
          </div>
          <Bone className="h-7 w-1/2 max-w-[280px] rounded-lg" />
          <div className="flex flex-wrap gap-4">
            <Bone className="h-3 w-36 rounded-full" />
            <Bone className="h-3 w-20 rounded-full" />
            <Bone className="h-3 w-20 rounded-full" />
          </div>
        </div>
        <div className="flex gap-2">
          <Bone className="h-10 w-28 rounded-full" />
          <div className="h-10 w-10 rounded-full border border-white/12" />
        </div>
      </div>
    </Panel>
  );
}

export function CareersSkeleton() {
  return (
    <Frame>
      <SplitHero eyebrow="w-20" title={["Join the team", "behind the cut."]} textWidths={[100, 95, 97, 90, 40]} />
      <section className={cx(CONTAINER, "pb-24")}>
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8">
          <TitleBars lines={["Current openings"]} size="clamp(26px, 2.8vw, 40px)" />
          <Bone className="h-3 w-64 max-w-full rounded-full" />
        </div>
        <div className="flex flex-col gap-4">
          {[0, 1, 2].map((i) => (
            <JobCardSkeleton key={i} />
          ))}
        </div>
      </section>
    </Frame>
  );
}

export function BlogSkeleton() {
  return (
    <Frame>
      <SplitHero eyebrow="w-28" title={["Ideas that", "move markets."]} textWidths={[100, 96, 92, 50]} />
      <div className="flex items-center gap-8 overflow-hidden border-y border-white/10 py-5 pl-5">
        {[40, 52, 44, 56, 40, 48].map((w, i) => (
          <Bone key={i} className="h-4 shrink-0 rounded-full" style={{ width: `${w * 4}px`, opacity: i % 2 ? 1 : 0.5 }} />
        ))}
      </div>
      <section className={cx(CONTAINER, "pt-10 pb-20")}>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <FilterPills count={6} />
          <div className="flex gap-3">
            <Pill className="h-11 flex-1 lg:w-72 lg:flex-none" />
            <Pill className="h-11 w-36 hidden sm:block" />
          </div>
        </div>
        <Panel className="mt-8 rounded-[32px] p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <Bone className="lg:col-span-7 aspect-video rounded-3xl" />
          <div className="lg:col-span-5 flex flex-col gap-5">
            <div className="flex gap-2">
              <Bone className="h-6 w-24 rounded-full" />
              <Bone className="h-6 w-20 rounded-full" />
            </div>
            <Bone className="h-8 w-full rounded-lg" />
            <Bone className="h-8 w-2/3 rounded-lg" />
            <TextLines widths={[100, 92, 60]} />
          </div>
        </Panel>
      </section>
    </Frame>
  );
}

export function ContactSkeleton() {
  return (
    <Frame>
      <SplitHero
        eyebrow="w-20"
        title={["Let's work", "together"]}
        textWidths={[100, 70]}
        actions={
          <div className="flex gap-3">
            <Pill solid className="w-36" />
            <Pill className="w-32" />
          </div>
        }
      />
      <section className={cx(CONTAINER, "pb-20")}>
        <div className="border-t border-white/10 pt-10 sm:pt-14">
          <Panel className="p-4 sm:p-6">
            <div className="flex items-center justify-between gap-4">
              <Bone className="h-3 w-48 rounded-full" />
              <Bone className="h-3 w-28 rounded-full hidden sm:block" />
            </div>
            <div className="mt-6 mx-auto max-w-[560px] rounded-2xl border border-white/10 grid grid-cols-1 sm:grid-cols-[1fr_1.3fr] min-h-[420px] overflow-hidden">
              <div className="p-6 flex flex-col items-center sm:items-start gap-4 border-b sm:border-b-0 sm:border-r border-white/10">
                <Bone className="h-10 w-10 rounded-full" />
                <Bone className="h-3 w-24 rounded-full" />
                <Bone className="h-5 w-36 rounded-lg" />
                <Bone className="h-3 w-16 rounded-full" />
              </div>
              <div className="p-6 hidden sm:flex flex-col gap-5">
                <Bone className="h-4 w-36 rounded-full" />
                <div className="grid grid-cols-7 gap-2.5">
                  {Array.from({ length: 28 }, (_, i) => (
                    <Bone key={i} className="aspect-square rounded-full" style={{ opacity: i % 3 ? 0.5 : 1 }} />
                  ))}
                </div>
              </div>
            </div>
          </Panel>
        </div>
      </section>
    </Frame>
  );
}

export function LegalSkeleton() {
  return (
    <Frame>
      <SplitHero eyebrow="w-28" title={["Legal &", "policies"]} textWidths={[100, 96, 70]} />
      <section className={cx(CONTAINER, "pb-24")}>
        <div className="border-t border-white/10 pt-10 grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-6 lg:gap-10">
          <div className="flex lg:flex-col gap-2.5 overflow-hidden">
            <Bone className="h-2.5 w-28 rounded-full hidden lg:block mb-2" />
            <Bone className="h-10 w-48 lg:w-full shrink-0 rounded-xl" />
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-10 w-40 lg:w-full shrink-0 rounded-xl border border-white/10" />
            ))}
          </div>
          <Panel className="p-6 sm:p-10">
            <Bone className="h-6 w-44 rounded-full" />
            <div className="mt-8">
              <TitleBars lines={["Terms &", "conditions"]} size="clamp(30px, 3.4vw, 48px)" />
            </div>
            <TextLines className="mt-8" widths={[100, 97, 99, 94, 60, 0, 100, 96, 88]} lineClass="h-3.5" />
          </Panel>
        </div>
      </section>
    </Frame>
  );
}

export function NotFoundSkeleton() {
  return (
    <Frame>
      <section className="mx-auto flex min-h-[100svh] w-full max-w-[1400px] flex-col items-center justify-center px-5 pt-32 pb-20 sm:px-10">
        <Eyebrow center width="w-20" />
        <Bone className="mt-8 rounded-[0.12em]" style={{ fontSize: "clamp(110px, 18vw, 240px)", height: "0.78em", width: "1.9em" }} />
        <div className="mt-8 sm:mt-10 w-full">
          <TitleBars center lines={["Frame not found"]} size="clamp(26px, 3vw, 44px)" />
        </div>
        <TextLines className="mt-6 w-full max-w-[380px] items-center" widths={[100, 60]} />
        <Pill solid className="mt-8 w-40 h-11" />
        <div className="mt-10 flex flex-wrap justify-center gap-6">
          {["w-20", "w-24", "w-12", "w-16"].map((w, i) => (
            <Bone key={i} className={cx("h-2.5 rounded-full", w)} />
          ))}
        </div>
      </section>
    </Frame>
  );
}

/** The article page: back link, tags, title, author, cover, body text */
export function ArticleSkeleton() {
  return (
    <Frame>
      <div className="max-w-6xl 3xl:max-w-7xl mx-auto px-5 sm:px-10 lg:px-12 pt-32 sm:pt-40 pb-24">
        <div className="max-w-4xl flex flex-col gap-6">
          <Bone className="h-3 w-36 rounded-full" />
          <div className="flex gap-2">
            <Bone className="h-6 w-24 rounded-full" />
            <Pill className="h-6 w-20" />
          </div>
          <Bone className="h-10 sm:h-12 w-full rounded-2xl" />
          <Bone className="h-10 sm:h-12 w-3/4 rounded-2xl" />
          <div className="flex items-center gap-3 pt-2">
            <Bone className="w-11 h-11 rounded-full" />
            <div className="flex flex-col gap-2">
              <Bone className="h-3 w-32 rounded-full" />
              <Bone className="h-2.5 w-24 rounded-full" />
            </div>
          </div>
        </div>
        <Bone className="mt-12 rounded-[28px] aspect-video" />
        <div className="max-w-3xl mx-auto mt-14 flex flex-col gap-4">
          {[100, 96, 92, 85, 0, 100, 90, 94, 70].map((w, i) =>
            w ? (
              <Bone key={i} className="h-3.5 rounded-full" style={{ width: `${w}%` }} />
            ) : (
              <Bone key={i} className="h-7 w-1/3 rounded-lg mt-4" />
            )
          )}
        </div>
      </div>
    </Frame>
  );
}

/** One case study: back link, category, title, client and tags, cover, results */
export function CaseStudyDetailSkeleton() {
  return (
    <Frame>
      <section className={cx(CONTAINER, "pt-32 sm:pt-40 pb-10")}>
        <Bone className="h-3 w-32 rounded-full" />
        <div className="mt-10">
          <Eyebrow width="w-28" />
        </div>
        <div className="mt-7 max-w-5xl">
          <TitleBars lines={["Turning a quiet", "channel around"]} size="clamp(36px, 5.4vw, 84px)" />
        </div>
        <div className="mt-10 flex flex-wrap items-center gap-x-10 gap-y-4">
          <div className="flex flex-col gap-2">
            <Bone className="h-2.5 w-14 rounded-full" />
            <Bone className="h-4 w-32 rounded-full" />
          </div>
          <div className="flex gap-2">
            <Pill className="h-8 w-24" />
            <Pill className="h-8 w-20" />
          </div>
        </div>
        <div className="mt-10 h-px w-full bg-white/10" />
      </section>
      <section className={cx(CONTAINER, "pb-16")}>
        <Bone className="aspect-video w-full rounded-3xl" />
        <div className="mt-12 grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[0, 1, 2].map((i) => (
            <Panel key={i} className="p-6 flex flex-col gap-5">
              <Bone className="h-2.5 w-24 rounded-full" />
              <Bone className="h-10 w-32 rounded-lg" />
            </Panel>
          ))}
        </div>
      </section>
    </Frame>
  );
}

/** Picks the skeleton for a path; anything unknown gets the 404 shape */
export function RouteSkeleton({ pathname }) {
  const path = pathname.replace(/\/+$/, "") || "/";
  if (path === "/about-us") return <AboutSkeleton />;
  if (path === "/our-work") return <OurWorkSkeleton />;
  if (path === "/case-studies") return <CaseStudiesSkeleton />;
  if (path.startsWith("/case-studies/")) return <CaseStudyDetailSkeleton />;
  if (path === "/testimonials") return <TestimonialsSkeleton />;
  if (path === "/careers") return <CareersSkeleton />;
  if (path === "/blog") return <BlogSkeleton />;
  if (path.startsWith("/blog/")) return <ArticleSkeleton />;
  if (path === "/contact-us") return <ContactSkeleton />;
  if (path === "/legal-policies") return <LegalSkeleton />;
  return <NotFoundSkeleton />;
}
