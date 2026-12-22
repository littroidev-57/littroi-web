import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  motion,
  useInView,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  Check,
  Heart,
  MessageCircle,
  MousePointer2,
  Repeat2,
  Sparkles,
  TrendingUp,
  Zap,
} from "lucide-react";
import { SITE_CONFIG } from "../../utils/constants";
import thumbnailVariantA from "../../assets/thumbnail-variant-a.webp";
import thumbnailVariantB from "../../assets/thumbnail-variant-b.webp";

/* ---------------------------------------------------------------------------
   Animated scenes. Each one is drawn on a fixed 460×360 canvas that
   <ScaledStage> scales to the card, so positions stay exact at every size.
   Keyframes live in index.css under "Services section".
   --------------------------------------------------------------------------- */

const STAGE_W = 460;
const STAGE_H = 360;

function ScaledStage({ children }) {
  const ref = useRef(null);
  const [scale, setScale] = useState(1);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(([entry]) =>
      setScale(entry.contentRect.width / STAGE_W),
    );
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className="relative w-full"
      style={{ aspectRatio: `${STAGE_W} / ${STAGE_H}` }}
    >
      <div
        className="absolute left-0 top-0 origin-top-left"
        style={{
          width: STAGE_W,
          height: STAGE_H,
          transform: `scale(${scale})`,
        }}
      >
        {children}
      </div>
    </div>
  );
}

const tiny = "font-poppins text-[9px] font-medium uppercase tracking-[0.2em]";

const YT_ORIGIN = "https://www.youtube.com";
const YT_PLAYING = 1;
// YouTube always shows its title, channel avatar, pause icon and logo for ~3s after
// every start or seek (Google removed the flag to disable it). Keep each player muted
// behind the thumbnail until playback has been running cleanly for this long, and
// pre-warm the section early so videos are already clean & moving when you arrive.
const OVERLAY_HIDE_MS = 3500;
const CLIP_LEAD = 4;

/**
 * Muted YouTube preview with no visible YouTube UI (title, logo, avatar, pause icon).
 * Pre-warms behind the thumbnail and reveals only clean footage once playback is active.
 */
function YoutubeLoopClip({
  videoId,
  active,
  paused = false,
  title = "Long-form preview",
  scaleClass = "scale-[1.16]",
  clip,
}) {
  const iframeRef = useRef(null);
  const [loaded, setLoaded] = useState(false);
  const [cleanVisible, setCleanVisible] = useState(false);
  const playSinceRef = useRef(0);
  const revealTimerRef = useRef(null);
  const clipStart = clip?.start;
  const clipEnd = clip ? clip.start + clip.length : undefined;
  const [thumbSrc, setThumbSrc] = useState(
    `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`,
  );
  const reduced = useReducedMotion();

  const mounted = active && !reduced;
  const shouldPlay = mounted && !paused;

  const post = (message) => {
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    try {
      win.postMessage(JSON.stringify(message), "*");
    } catch {
      // Cross-origin safety
    }
  };
  const sendCommand = (func, args = []) =>
    post({ event: "command", func, args });

  const clearRevealTimer = () => {
    if (revealTimerRef.current) {
      window.clearTimeout(revealTimerRef.current);
      revealTimerRef.current = null;
    }
  };

  useEffect(() => {
    if (!loaded) return;
    if (shouldPlay) {
      sendCommand("mute");
      sendCommand("playVideo");
    } else {
      // Pause immediately when overlapped or inactive (`visible` derives from `shouldPlay`)
      playSinceRef.current = 0;
      clearRevealTimer();
      sendCommand("pauseVideo");
    }
    return () => {
      if (!shouldPlay) setCleanVisible(false);
    };
  }, [shouldPlay, loaded]);

  // Listen for YouTube player state & time:
  // - Never show the iframe while buffering, paused, overlapped, or during YouTube's ~3.5s overlay.
  // - For clip previews, fade back to the thumbnail before seeking so the seek overlay stays hidden.
  useEffect(() => {
    if (!loaded) return undefined;

    let state = -1;
    let rewinding = false;

    const scheduleReveal = () => {
      if (revealTimerRef.current || rewinding || !shouldPlay) return;
      const elapsed = Date.now() - playSinceRef.current;
      const remaining = Math.max(0, OVERLAY_HIDE_MS - elapsed);
      revealTimerRef.current = window.setTimeout(() => {
        revealTimerRef.current = null;
        if (state === YT_PLAYING && !rewinding && shouldPlay) {
          setCleanVisible(true);
        }
      }, remaining);
    };

    const onMessage = (e) => {
      if (e.origin !== YT_ORIGIN) return;
      if (e.source !== iframeRef.current?.contentWindow) return;
      let info;
      try {
        info = JSON.parse(e.data).info;
      } catch {
        return;
      }
      if (!info) return;

      if (info.playerState !== undefined) {
        state = info.playerState;
        if (state === YT_PLAYING && shouldPlay) {
          if (!playSinceRef.current) playSinceRef.current = Date.now();
          // Muted players switch automatic subtitles on; they would cover the edit
          sendCommand("unloadModule", ["captions"]);
          scheduleReveal();
        } else {
          // Hide immediately on pause/buffering/ended/overlap so the || icon & title never flash
          playSinceRef.current = 0;
          clearRevealTimer();
          setCleanVisible(false);
        }
      }

      if (shouldPlay && clipStart !== undefined && typeof info.currentTime === "number") {
        const t = info.currentTime;
        if (rewinding) {
          if (t < clipStart) {
            rewinding = false;
            playSinceRef.current = Date.now();
            if (state === YT_PLAYING) scheduleReveal();
          }
        } else if (t >= clipEnd) {
          // Fade back to the clean thumbnail, rewind early, and wait for the overlay to clear
          rewinding = true;
          playSinceRef.current = 0;
          clearRevealTimer();
          setCleanVisible(false);
          sendCommand("seekTo", [Math.max(0, clipStart - CLIP_LEAD), true]);
        } else if (state === YT_PLAYING && t >= clipStart && playSinceRef.current) {
          if (Date.now() - playSinceRef.current >= OVERLAY_HIDE_MS) {
            setCleanVisible(true);
          }
        }
      }
    };

    window.addEventListener("message", onMessage);
    post({ event: "listening", id: videoId });
    return () => {
      clearRevealTimer();
      window.removeEventListener("message", onMessage);
    };
  }, [loaded, shouldPlay, clipStart, clipEnd, videoId]);

  const visible = cleanVisible && shouldPlay;
  const startParam =
    clip !== undefined ? `&start=${Math.max(0, clip.start - CLIP_LEAD)}` : "";
  const loopParams = clip ? startParam : `&loop=1&playlist=${videoId}`;

  const originParam =
    typeof window !== "undefined" && window.location.origin
      ? `&origin=${encodeURIComponent(window.location.origin)}`
      : "";
  const mqThumb = `https://img.youtube.com/vi/${videoId}/mqdefault.jpg`;

  return (
    <>
      <img
        src={thumbSrc}
        alt={title}
        loading="lazy"
        decoding="async"
        onError={() => setThumbSrc(mqThumb)}
        onLoad={(e) => {
          if (e.currentTarget.naturalWidth <= 120) setThumbSrc(mqThumb);
        }}
        className="absolute inset-0 h-full w-full object-cover"
      />
      {mounted && (
        <div
          className={`pointer-events-none absolute inset-0 ${scaleClass} transition-opacity duration-500 ${visible ? "opacity-100" : "opacity-0"
            }`}
        >
          <iframe
            ref={iframeRef}
            title={title}
            src={`https://www.youtube.com/embed/${videoId}?autoplay=1&mute=1${loopParams}&controls=0&disablekb=1&fs=0&modestbranding=1&playsinline=1&rel=0&iv_load_policy=3&cc_load_policy=0&enablejsapi=1${originParam}`}
            allow="autoplay; encrypted-media; picture-in-picture"
            tabIndex={-1}
            onLoad={() => {
              setLoaded(true);
              sendCommand("mute");
              sendCommand("playVideo");
            }}
            className="pointer-events-none absolute border-0"
            // Double-size viewport scaled to 0.5x makes YouTube serve a sharper stream
            style={{
              inset: "-50%",
              width: "200%",
              height: "200%",
              transform: "scale(0.5)",
            }}
          />
        </div>
      )}
    </>
  );
}

/* 01 — Podcast: multi-cam switching, live waveform, clips being cut */
const PODCAST_CAMS = [
  {
    label: "A",
    videoId: "yAf1ZXF98uM",
    title: "Four Fs Podcast preview",
    clip: { start: 24, length: 15 },
    delay: "0s",
  },
  {
    label: "B",
    videoId: "39gWdflyadk",
    title: "Robotics.Scaled. podcast preview",
    clip: { start: 17, length: 15 },
    delay: "-2.5s",
  },
];
const WAVE = [
  22, 40, 64, 38, 82, 55, 30, 70, 96, 48, 74, 36, 88, 52, 28, 62, 92, 44, 68,
  34, 58, 80, 42, 26, 50, 76, 98, 54, 32, 66, 86, 40, 24, 60, 78, 46, 30, 72,
  90, 38, 56, 28,
];
const CLIPS = [
  { t: "0:42", h: "Hot take" },
  { t: "0:58", h: "Story" },
  { t: "0:31", h: "Advice" },
];

function PodcastScene({ live, paused }) {
  return (
    <>
      <div
        className={`absolute left-5 right-5 top-4 flex items-center justify-between text-white/60 ${tiny}`}
      >
        <span className="flex items-center gap-2">
          <span className="svc-blink h-2 w-2 rounded-full bg-[#FF5A5A]" />
          REC · EP. 42
        </span>
        <span className="tabular-nums tracking-[0.14em]">00:48:12</span>
      </div>

      {PODCAST_CAMS.map((cam, i) => (
        <div
          key={cam.label}
          className="svc-cam absolute top-[46px] h-[113px] w-[200px] overflow-hidden rounded-[14px] border border-white/15 bg-[#021412]"
          style={{ left: 20 + i * 220, animationDelay: cam.delay }}
        >
          <YoutubeLoopClip
            videoId={cam.videoId}
            clip={cam.clip}
            active={live}
            paused={paused}
            title={cam.title}
            scaleClass="scale-[1.02]"
          />
          <span className="absolute inset-0 bg-gradient-to-t from-[#000A0A]/80 via-[#000A0A]/15 to-[#000A0A]/30" />
          <span
            className={`absolute bottom-2.5 left-3 text-white/80 drop-shadow ${tiny}`}
          >
            Cam {cam.label}
          </span>
          <span
            className="svc-live absolute right-2.5 top-2.5 rounded-full bg-white px-2 py-[3px] font-poppins text-[8px] font-semibold tracking-[0.16em] text-[#000A0A]"
            style={{ animationDelay: cam.delay }}
          >
            LIVE
          </span>
        </div>
      ))}

      <div className="absolute left-5 right-5 top-[178px] flex h-[74px] items-center justify-between">
        {WAVE.map((h, i) => (
          <span
            key={i}
            className="svc-wave w-[4px] rounded-full bg-white/80"
            style={{ height: `${h}%`, animationDelay: `${-i * 0.11}s` }}
          />
        ))}
      </div>

      {CLIPS.map((c, i) => (
        <div
          key={c.t}
          className="svc-chip absolute top-[272px] flex h-[66px] w-[132px] items-center gap-2.5 rounded-xl border border-white/15 bg-white/[0.07] p-2 backdrop-blur-sm"
          style={{ left: 20 + i * 144, animationDelay: `${i * 0.35}s` }}
        >
          <span className="h-[50px] w-[28px] shrink-0 rounded-md bg-gradient-to-b from-white/60 to-white/10" />
          <span className="flex flex-col gap-1">
            <span className="font-poppins text-[10px] font-semibold tracking-[0.14em] text-white">
              CLIP 0{i + 1}
            </span>
            <span className="font-poppins text-[9px] text-white/55">
              {c.h} · {c.t}
            </span>
          </span>
        </div>
      ))}
    </>
  );
}

/* 02 — Short form: phone feed with kinetic captions and reactions */
function Phone({ className = "", style, children }) {
  return (
    <div
      className={`absolute rounded-[24px] border border-white/45 bg-[#000A0A] p-[5px] shadow-[0_24px_50px_-20px_rgba(0,0,0,0.9)] ${className}`}
      style={style}
    >
      <div className="relative h-full w-full overflow-hidden rounded-[19px]">
        {children}
      </div>
    </div>
  );
}

const SHORT_FORM_VIDEOS = {
  left: "vIVtrsp54Kc",
  middle: "nlc7CCuR1ew",
  right: "yD7pK3WVp4M",
};

function ShortFormScene({ live, paused }) {
  return (
    <>
      {[
        {
          left: 40,
          rotate: -9,
          videoId: SHORT_FORM_VIDEOS.left,
          title: "Short-form left preview",
        },
        {
          left: 308,
          rotate: 9,
          videoId: SHORT_FORM_VIDEOS.right,
          title: "Short-form right preview",
        },
      ].map((p) => (
        <Phone
          key={p.left}
          className="top-[80px] h-[210px] w-[112px] opacity-75"
          style={{ left: p.left, transform: `rotate(${p.rotate}deg)` }}
        >
          <YoutubeLoopClip
            videoId={p.videoId}
            active={live}
            paused={paused}
            title={p.title}
            scaleClass="scale-[1.22]"
          />
          <span className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#000A0A]/30 via-transparent to-[#000A0A]/75" />
          <span className="absolute left-1/2 top-1.5 h-[4px] w-8 -translate-x-1/2 rounded-full bg-[#000A0A]" />
          <span className="absolute bottom-4 left-3 h-[4px] w-16 rounded-full bg-white/60" />
          <span className="absolute bottom-2 left-3 h-[4px] w-10 rounded-full bg-white/30" />
        </Phone>
      ))}

      <Phone className="left-[160px] top-[26px] z-10 h-[300px] w-[140px]">
        <YoutubeLoopClip
          videoId={SHORT_FORM_VIDEOS.middle}
          active={live}
          paused={paused}
          title="Short-form center preview"
          scaleClass="scale-[1.32]"
        />
        <span className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#000A0A]/35 via-transparent to-[#000A0A]/75" />
        <span className="absolute left-1/2 top-2 h-[5px] w-10 -translate-x-1/2 rounded-full bg-[#000A0A]" />
        <div className="absolute inset-x-0 top-[92px] flex flex-col items-center gap-0.5">
          {["STOP", "THE", "SCROLL"].map((w, i) => (
            <span
              key={w}
              className="svc-word font-syne text-[19px] font-extrabold leading-[1] tracking-[-0.02em] text-white [text-shadow:0_4px_14px_rgba(0,0,0,0.55)]"
              style={{ animationDelay: `${i * 0.22}s` }}
            >
              {w}
            </span>
          ))}
        </div>
        <div className="absolute bottom-16 right-2 flex flex-col items-center gap-2.5 text-white">
          <Heart size={14} fill="currentColor" />
          <MessageCircle size={14} />
          <Repeat2 size={14} />
        </div>
        <div className="absolute bottom-4 left-3 right-10 flex flex-col gap-1.5">
          <span className="font-poppins text-[9px] font-semibold text-white">
            @yourbrand
          </span>
          <span className="h-[4px] w-full rounded-full bg-white/60" />
          <span className="h-[4px] w-2/3 rounded-full bg-white/35" />
        </div>
      </Phone>

      {[
        { left: 312, bottom: 120, size: 16, delay: "0s" },
        { left: 330, bottom: 96, size: 11, delay: "-0.8s" },
        { left: 296, bottom: 90, size: 13, delay: "-1.5s" },
      ].map((h) => (
        <Heart
          key={h.left}
          size={h.size}
          fill="currentColor"
          className="svc-float absolute text-white"
          style={{
            left: h.left,
            bottom: h.bottom,
            animationDelay: h.delay,
            "--rise": "90px",
          }}
        />
      ))}

      <span className="svc-bob absolute right-5 top-5 inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 font-poppins text-[10px] font-semibold tracking-[0.06em] text-[#000A0A] shadow-[0_10px_24px_-8px_rgba(0,0,0,0.6)]">
        <TrendingUp size={12} strokeWidth={2.4} /> 1.2M views
      </span>
      <span
        className="svc-bob absolute left-5 top-5 inline-flex items-center gap-1.5 rounded-full border border-white/30 bg-[#000A0A]/60 px-3 py-1.5 font-poppins text-[10px] font-medium tracking-[0.06em] text-white backdrop-blur-sm"
        style={{ animationDelay: "-2s" }}
      >
        <Zap size={11} fill="currentColor" /> 3-sec hook
      </span>
    </>
  );
}

/* 03 — Long form: cinematic player, callouts and a retention curve that holds */
const LONG_FORM_CLIP = { start: 11, length: 15 };

function LongFormScene({ live, paused }) {
  return (
    <>
      <div className="absolute left-5 top-5 h-[206px] w-[420px] overflow-hidden rounded-2xl border border-white/20 bg-[#021412]">
        <YoutubeLoopClip
          videoId="yoPBjWw3f5I"
          clip={LONG_FORM_CLIP}
          active={live}
          paused={paused}
          title="Long-form editing preview"
        />
        <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#000A0A]/85 via-transparent to-[#000A0A]/45" />
        <span className="absolute left-4 top-4 h-[5px] w-24 rounded-full bg-white/60" />
        <span className="absolute left-4 top-[15px] h-[4px] w-14 rounded-full bg-white/30" />

        <div
          className="svc-chip absolute right-4 top-4 flex items-center gap-2 rounded-lg bg-white px-2.5 py-1.5 text-[#000A0A]"
          style={{ animationDuration: "5s" }}
        >
          <Sparkles size={11} />
          <span className="font-poppins text-[9px] font-semibold tracking-[0.14em]">
            KEY INSIGHT
          </span>
        </div>

        <span className={`absolute bottom-7 left-4 text-white/70 ${tiny}`}>
          Ch. 03 · The turn
        </span>
        <span className="absolute bottom-7 right-4 font-poppins text-[9px] tabular-nums tracking-[0.1em] text-white/70">
          12:48 / 38:20
        </span>
        <div className="absolute inset-x-4 bottom-4">
          <div className="relative h-[4px] w-full overflow-hidden rounded-full bg-white/20">
            <span className="svc-progress absolute inset-0 origin-left rounded-full bg-white" />
          </div>
          {[22, 48, 74].map((left) => (
            <span
              key={left}
              className="absolute -top-[2px] h-[8px] w-[3px] bg-[#04201D]"
              style={{ left: `${left}%` }}
            />
          ))}
        </div>
      </div>

      <div className="absolute left-5 top-[240px] h-[100px] w-[420px] rounded-2xl border border-white/15 bg-white/[0.05] px-4 pt-3">
        <div className="flex items-center justify-between">
          <span className={`text-white/55 ${tiny}`}>Audience retention</span>
          <span className="flex items-center gap-3">
            <span className="flex items-center gap-1.5 font-poppins text-[8px] text-white/45">
              <span className="h-px w-3 border-t border-dashed border-white/50" />{" "}
              Typical
            </span>
            <span className="font-poppins tabular-nums text-[15px] font-semibold text-white">
              68% avg
            </span>
          </span>
        </div>
        <svg
          viewBox="0 0 388 54"
          className="mt-2 h-[54px] w-[388px] overflow-visible"
          fill="none"
        >
          <defs>
            <linearGradient id="svc-ret-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fff" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#fff" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path
            d="M0 4 C 50 34, 120 44, 388 50"
            stroke="rgba(255,255,255,0.35)"
            strokeWidth="1.5"
            strokeDasharray="4 4"
          />
          <path
            d="M0 4 C 40 12, 90 15, 160 16 S 300 19, 388 21 V54 H0 Z"
            fill="url(#svc-ret-fill)"
          />
          <path
            className="svc-draw"
            pathLength="1"
            d="M0 4 C 40 12, 90 15, 160 16 S 300 19, 388 21"
            stroke="#fff"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <circle cx="388" cy="21" r="4" fill="#fff" className="svc-blink" />
        </svg>
      </div>
    </>
  );
}

/* 04 — SaaS: product dashboard, cursor click, export toast */
function SaasScene({ live, paused }) {
  return (
    <>
      <div className="absolute left-5 top-5 h-[320px] w-[420px] overflow-hidden rounded-2xl border border-white/25 bg-[#031A18]/90 shadow-[0_30px_60px_-30px_rgba(0,0,0,0.9)]">
        <div className="relative z-10 flex h-8 items-center gap-1.5 border-b border-white/10 bg-[#031A18] px-3.5">
          <span className="h-2 w-2 rounded-full bg-white/40" />
          <span className="h-2 w-2 rounded-full bg-white/25" />
          <span className="h-2 w-2 rounded-full bg-white/15" />
          <span className="mx-auto rounded-full bg-white/[0.08] px-6 py-[3px] font-poppins text-[8px] tracking-[0.06em] text-white/45">
            app.yourproduct.io/dashboard
          </span>
        </div>

        <div className="absolute inset-x-0 bottom-0 top-8 overflow-hidden bg-[#021412]">
          <YoutubeLoopClip
            videoId="raYg40LSSok"
            active={live}
            paused={paused}
            title="SaaS video preview"
            scaleClass="scale-[1.25]"
          />
          <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#000A0A]/80 via-transparent to-[#000A0A]/25" />
        </div>

        <span className="svc-press absolute bottom-4 right-4 z-10 flex h-8 w-[112px] items-center justify-center rounded-full border border-white/60 bg-[#000A0A]/55 font-poppins text-[9px] font-semibold tracking-[0.16em] backdrop-blur-sm">
          LAUNCH DEMO
        </span>

        <div className="svc-toast absolute right-3.5 top-11 z-10 flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-[#000A0A] shadow-[0_14px_30px_-10px_rgba(0,0,0,0.7)]">
          <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#000A0A] text-white">
            <Check size={10} strokeWidth={3} />
          </span>
          <span className="font-poppins text-[9.5px] font-semibold">
            Demo video exported
          </span>
        </div>
      </div>

      <MousePointer2
        size={20}
        fill="currentColor"
        className="svc-saas-cursor absolute left-0 top-0 z-20 text-white drop-shadow-[0_4px_8px_rgba(0,0,0,0.6)]"
      />
    </>
  );
}

/* 05 — Thumbnails: A/B test where the bold variant wins */
function ThumbnailScene() {
  return (
    <>
      <span className={`absolute left-5 top-4 text-white/50 ${tiny}`}>
        Variant A
      </span>
      <span className={`absolute left-[240px] top-4 text-white/80 ${tiny}`}>
        Variant B
      </span>

      <div className="absolute left-5 top-[34px] h-[113px] w-[200px] overflow-hidden rounded-xl border border-white/20 bg-[#0B2523]">
        <img
          src={thumbnailVariantA}
          alt="Original unedited podcast frame"
          loading="lazy"
          decoding="async"
          draggable={false}
          className="h-full w-full object-cover opacity-85"
        />
      </div>

      <div className="absolute left-[240px] top-[34px] h-[113px] w-[200px] overflow-hidden rounded-xl border-2 border-white bg-[#03302A] shadow-[0_18px_40px_-14px_rgba(0,0,0,0.8)]">
        <img
          src={thumbnailVariantB}
          alt="Redesigned high-CTR thumbnail"
          loading="lazy"
          decoding="async"
          draggable={false}
          className="h-full w-full object-cover"
        />
        <span className="svc-ripple absolute left-[150px] top-[56px] h-10 w-10 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white" />
      </div>
      <span className="svc-pop absolute left-[392px] top-[22px] inline-flex items-center gap-1 rounded-full bg-white px-2 py-1 font-poppins text-[8px] font-bold tracking-[0.14em] text-[#000A0A] shadow-lg">
        <Check size={9} strokeWidth={3.5} /> WIN
      </span>

      {[
        { k: "A", to: 0.32, v: "3.1%" },
        { k: "B", to: 0.94, v: "9.8%" },
      ].map((r, i) => (
        <div
          key={r.k}
          className="absolute left-5 flex w-[420px] items-center gap-3"
          style={{ top: 172 + i * 30 }}
        >
          <span className="w-3 font-poppins text-[10px] font-semibold text-white/70">
            {r.k}
          </span>
          <span className="relative h-[8px] flex-1 overflow-hidden rounded-full bg-white/10">
            <span
              className={`svc-ctr absolute inset-0 origin-left rounded-full ${i ? "bg-white" : "bg-white/40"}`}
              style={{ "--to": r.to }}
            />
          </span>
          <span className="w-16 text-right font-poppins text-[10px] tabular-nums text-white/70">
            {r.v} CTR
          </span>
        </div>
      ))}

      <div className="absolute left-5 top-[252px] flex h-[88px] w-[420px] items-center gap-5 rounded-2xl border border-white/15 bg-white/[0.05] px-5">
        <span className="font-poppins tabular-nums text-[42px] font-bold leading-none tracking-[-0.03em] text-white">
          +216%
        </span>
        <span className="max-w-[170px] font-poppins text-[11px] leading-[1.5] text-white/60">
          more clicks than the original thumbnail
        </span>
      </div>
    </>
  );
}

/* 06 — Carousels: a deck that swipes itself, with engagement climbing */
const SLIDES = [
  {
    bg: "from-[#16B39A] to-[#04302A]",
    body: (
      <>
        <span className="font-syne text-[22px] font-extrabold leading-[0.95] text-white">
          5 TOOLS
        </span>
        <span className="mt-1 block font-poppins text-[9px] leading-[1.35] text-white/80">
          for podcast post-production
        </span>
      </>
    ),
  },
  {
    bg: "from-[#0F4F5C] to-[#03181C]",
    body: (
      <>
        <span className="font-poppins tabular-nums text-[38px] font-extrabold leading-none text-transparent [-webkit-text-stroke:1.5px_#fff]">
          01
        </span>
        <span className="mt-1 block font-syne text-[12px] font-bold leading-[1.15] text-white">
          Clean audio in one click
        </span>
      </>
    ),
  },
  {
    bg: "from-[#2A8F72] to-[#042820]",
    body: (
      <>
        <span className="font-syne text-[14px] font-extrabold leading-[1.1] text-white">
          FOLLOW FOR MORE
        </span>
        <span className="mt-2 flex h-6 w-6 items-center justify-center rounded-full bg-white text-[#042820]">
          <ArrowRight size={12} />
        </span>
      </>
    ),
  },
];

function CarouselScene() {
  return (
    <>
      <div className="absolute left-[36px] top-[44px] h-[195px] w-[230px]">
        {SLIDES.map((s, i) => (
          <div
            key={i}
            className={`svc-stack absolute left-0 top-0 flex h-[195px] w-[156px] flex-col overflow-hidden justify-between rounded-xl border border-white/40 bg-gradient-to-br p-3.5 shadow-[0_20px_40px_-16px_rgba(0,0,0,0.85)] ${s.bg}`}
            style={{ animationDelay: `${(-i * 4.8) / 3}s` }}
          >
            <span className="font-poppins text-[8px] font-medium tracking-[0.18em] text-white/70">
              0{i + 1} / 05
            </span>
            <div className="flex flex-col">{s.body}</div>
            <span className="font-poppins text-[7.5px] tracking-[0.2em] text-white/60">
              SWIPE →
            </span>
          </div>
        ))}
      </div>

      <div className="absolute left-[36px] top-[262px] flex items-center gap-1.5">
        {[0, 1, 2, 3, 4].map((d) => (
          <span key={d} className="h-1.5 w-1.5 rounded-full bg-white/25" />
        ))}
        <span className="svc-dots absolute left-0 top-0 h-1.5 w-4 rounded-full bg-white" />
      </div>

      <div className="absolute left-[290px] top-[44px] w-[150px]">
        <div className="mb-4 flex items-center gap-2">
          <span className="h-7 w-7 rounded-full bg-gradient-to-br from-white to-[#7FE8D3]" />
          <span className="flex flex-col gap-1">
            <span className="h-[4px] w-16 rounded-full bg-white/70" />
            <span className="h-[4px] w-10 rounded-full bg-white/30" />
          </span>
        </div>
        {[
          { Icon: Heart, v: "2.4K", to: 0.9 },
          { Icon: Repeat2, v: "318", to: 0.45 },
          { Icon: Bookmark, v: "1.2K", to: 0.7 },
        ].map(({ Icon, v, to }) => (
          <div key={v} className="mb-3">
            <div className="mb-1.5 flex items-center justify-between text-white/80">
              <Icon size={12} />
              <span className="font-poppins text-[10px] font-semibold tabular-nums">
                {v}
              </span>
            </div>
            <span className="relative block h-[5px] overflow-hidden rounded-full bg-white/10">
              <span
                className="svc-ctr absolute inset-0 origin-left rounded-full bg-white/80"
                style={{ "--to": to }}
              />
            </span>
          </div>
        ))}
      </div>

      <div className="absolute left-[290px] top-[236px] w-[150px] rounded-xl border border-white/15 bg-white/[0.05] p-3">
        <span className="block font-poppins tabular-nums text-[26px] font-bold leading-none text-white">
          4.2×
        </span>
        <span className="mt-1 block font-poppins text-[9px] leading-[1.4] text-white/55">
          engagement vs. text posts
        </span>
      </div>
    </>
  );
}

/* 07 — Brand identity: a mini brand board that builds itself */
const PALETTE = ["#000A0A", "#00302B", "#00554B", "#7FE8D3", "#FFFFFF"];

function BrandScene() {
  return (
    <>
      <div className="absolute left-5 top-5 h-[180px] w-[200px] rounded-2xl border border-white/12 bg-white/[0.04]">
        <span className={`absolute left-3.5 top-3 text-white/45 ${tiny}`}>
          Logo mark
        </span>
        <svg
          viewBox="0 0 120 120"
          className="absolute left-1/2 top-[34px] h-[130px] w-[130px] -translate-x-1/2"
          fill="none"
        >
          <circle
            cx="60"
            cy="60"
            r="54"
            stroke="rgba(255,255,255,0.14)"
            strokeDasharray="3 4"
          />
          <line
            x1="60"
            y1="2"
            x2="60"
            y2="118"
            stroke="rgba(255,255,255,0.1)"
            strokeDasharray="3 4"
          />
          <line
            x1="2"
            y1="60"
            x2="118"
            y2="60"
            stroke="rgba(255,255,255,0.1)"
            strokeDasharray="3 4"
          />
          <circle
            className="svc-draw"
            pathLength="1"
            cx="60"
            cy="60"
            r="38"
            stroke="#fff"
            strokeWidth="3"
          />
          <path
            className="svc-draw"
            pathLength="1"
            d="M47 40 V80 H78"
            stroke="#fff"
            strokeWidth="7"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{ animationDelay: "0.4s" }}
          />
          <circle
            className="svc-pop"
            cx="77"
            cy="44"
            r="6"
            fill="#7FE8D3"
            style={{ transformOrigin: "77px 44px" }}
          />
        </svg>
      </div>

      <div className="absolute left-[240px] top-5 h-[180px] w-[200px] overflow-hidden rounded-2xl border border-white/12 bg-white/[0.04]">
        <span className={`absolute left-3.5 top-3 text-white/45 ${tiny}`}>
          Typeface
        </span>
        <span className="absolute inset-x-0 top-[58px] border-t border-dashed border-white/15" />
        <span className="absolute inset-x-0 top-[128px] border-t border-dashed border-white/15" />
        <span className="absolute left-4 top-[44px] font-syne text-[84px] font-bold leading-none tracking-[-0.04em] text-white">
          Aa
        </span>
        <span className="absolute bottom-3 left-4 font-poppins text-[9px] tracking-[0.1em] text-white/55">
          Syne · Bold
        </span>
        <span className="absolute bottom-3 right-4 font-poppins text-[9px] tracking-[0.1em] text-white/35">
          01
        </span>
      </div>

      <div className="absolute left-5 top-[216px] h-[124px] w-[420px] rounded-2xl border border-white/12 bg-white/[0.04] px-3.5">
        <span className={`absolute left-3.5 top-3 text-white/45 ${tiny}`}>
          Palette
        </span>
        <div className="absolute bottom-3 left-3.5 right-3.5 flex gap-2.5">
          {PALETTE.map((hex, i) => (
            <div key={hex} className="flex flex-1 flex-col gap-1.5">
              <span
                className="svc-rise block h-[64px] rounded-lg border border-white/20"
                style={{ background: hex, animationDelay: `${i * 0.12}s` }}
              />
              <span className="font-poppins text-[8px] tracking-[0.08em] text-white/55">
                {hex}
              </span>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

/* ---------------------------------------------------------------------------
   Content
   --------------------------------------------------------------------------- */

const SERVICES_ITEMS = [
  {
    num: "01",
    work: "long-form",
    Scene: PodcastScene,
    label: "Podcast Editing &",
    accent: "Packaging",
    title: "Raw episodes losing listeners early",
    desc: "Record your podcast. Start planning the next one. We handle everything inbetween: episode editing, trailers, short clips, thumbnails, optimization and distribution.",
    tags: ["Studio-grade mix", "Multi-cam edit", "10+ clips / week"],
    theme: { base: "#01403A", glow: "#13A08C" },
  },
  {
    num: "02",
    work: "short-form",
    Scene: ShortFormScene,
    label: "Short Form",
    accent: "Content",
    title: "Reels that blend into the feed",
    desc: "Let no great moment go unheard. We turn your strongest ideas and podcast insights into short-form clips made to reach the people who need your expertise.",
    tags: ["3-second hooks", "Kinetic captions", "Sound design"],
    theme: { base: "#023640", glow: "#1C93A3" },
  },
  {
    num: "03",
    work: "long-form",
    Scene: LongFormScene,
    label: "Long Form",
    accent: "Content",
    title: "Viewer drop-off after the intro",
    desc: "Your best advice deserves to be heard in full. We use narrative structure, purposeful pacing and contextual visuals to make long-form content easy to follow and worth finishing.",
    tags: ["Story structure", "Custom callouts", "Retention pacing"],
    theme: { base: "#013A30", glow: "#22A578" },
  },
  {
    num: "04",
    work: "saas",
    Scene: SaasScene,
    label: "SaaS & Motion Graphics",
    accent: "Video",
    title: "Complex software prospects don't grasp",
    desc: "Give your product a launch worth noticing. We create launch films and SaaS demos with custom motion graphics, animated interfaces and storytelling that makes what you built easy to understand.",
    tags: ["UI motion demos", "Launch films", "Explainers"],
    theme: { base: "#06343B", glow: "#2C8FA0" },
  },
  {
    num: "05",
    Scene: ThumbnailScene,
    label: "Thumbnail",
    accent: "Creation",
    title: "Strong episodes nobody clicks",
    desc: "Every episode has an idea worth clicking on. We find it and build the thumbnail around it, with clear visual messaging and variations to test what earns attention.",
    tags: ["CTR-first design", "A/B variants", "Vivid contrast"],
    theme: { base: "#033A3E", glow: "#1A8C96" },
  },
  {
    num: "06",
    Scene: CarouselScene,
    label: "Static Creatives &",
    accent: "Carousels",
    title: "Social feeds failing to convert",
    desc: "Not everyone has an hour to listen. We turn the most useful insights from your podcast into carousels and static creatives your audience can read, save and return to.",
    tags: ["LinkedIn decks", "Carousels", "Ad creatives"],
    theme: { base: "#00382F", glow: "#3AA57F" },
  },
  {
    num: "07",
    Scene: BrandScene,
    label: "Brand Identity",
    accent: "Development",
    title: "Inconsistent visuals diluting trust",
    desc: "Starting a podcast? Start with a brand kit. We define your color palette, typography, fonts, show artwork, thumbnail and social templates, with clear guidelines for a consistent identity from day one.",
    tags: ["Show art", "Type & colour", "Brand kits"],
    theme: { base: "#02352F", glow: "#5BC2AE" },
  },
];

const EASE = [0.22, 1, 0.36, 1];

function useMediaQuery(query) {
  const [matches, setMatches] = useState(
    () => typeof window !== "undefined" && window.matchMedia(query).matches,
  );
  useEffect(() => {
    const mq = window.matchMedia(query);
    const update = () => setMatches(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, [query]);
  return matches;
}

function ServiceCard({
  item,
  index,
  total,
  progress,
  stacked,
  sectionActive,
  covered,
  registerRef,
}) {
  const { Scene, theme } = item;
  const cardRef = useRef(null);
  const inView = useInView(cardRef, { margin: "300px 0px" });
  const live = sectionActive || inView;

  // As later cards slide over this one it shrinks a little and darkens, so the deck reads as layers
  const start = Math.min((index + 0.6) / total, 1);
  const behind = total - index - 1;
  const scale = useTransform(progress, [start, 1], [1, 1 - behind * 0.028]);
  const dim = useTransform(
    progress,
    [start, 1],
    [0, Math.min(behind * 0.09, 0.55)],
  );

  return (
    <div
      ref={(el) => registerRef?.(index, el)}
      className={stacked ? "sticky" : "relative"}
      style={
        stacked
          ? { top: `calc(clamp(64px, 8.5svh, 88px) + ${index * 8}px)` }
          : undefined
      }
    >
      <motion.article
        ref={cardRef}
        initial={stacked ? false : { opacity: 0, y: 40 }}
        whileInView={stacked ? undefined : { opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.7, ease: EASE }}
        style={stacked ? { scale, transformOrigin: "50% 0%" } : undefined}
        className={`relative overflow-hidden rounded-[28px] border border-white/[0.14] shadow-[0_-30px_70px_-30px_rgba(0,0,0,0.9)] ${live && !covered ? "" : "svc-paused"
          }`}
      >
        {/* Card surface: tinted gradient and top hairline */}
        <span
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            background: `radial-gradient(80% 110% at 100% 0%, ${theme.glow}55 0%, transparent 60%), radial-gradient(60% 80% at 0% 100%, ${theme.glow}26 0%, transparent 70%), linear-gradient(155deg, ${theme.base} 0%, #000F0E 100%)`,
          }}
        />
        <span
          aria-hidden="true"
          className="absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-white/50 to-transparent"
        />

        <div className="relative grid gap-6 p-5 sm:p-7 lg:grid-cols-[1.06fr_1fr] lg:gap-8 lg:p-8 xl:gap-12 xl:p-11">
          {/* Copy */}
          <div className="flex flex-col">
            <h3
              className="m-0 mt-5 uppercase text-white"
              style={{
                fontSize: "clamp(30px, 3.1vw, 46px)",
                fontWeight: 600,
                lineHeight: 1.02,
                letterSpacing: "-0.025em",
              }}
            >
              {item.label}{" "}
              <span className="font-syne font-medium text-white/90">
                {item.accent}
              </span>
            </h3>

            <div className="mt-6 border-t border-white/12 pt-6">
              <p className="m-0 max-w-[500px] text-[15px] font-light leading-[1.7] text-white/75 sm:text-[16px]">
                {item.desc}
              </p>
            </div>

            <div className="mt-auto flex flex-wrap items-center justify-between gap-4 pt-8">
              <Link
                to={item.work ? `/our-work?type=${item.work}` : "/our-work"}
                aria-label={`See our ${item.label} ${item.accent} work`}
                className="group/cta relative inline-flex min-w-[220px] items-center justify-between gap-5 overflow-hidden rounded-full bg-white py-3 pl-8 pr-3 font-poppins text-[12px] font-bold uppercase tracking-[0.18em] text-[#000A0A] transition-transform duration-300 hover:-translate-y-0.5 hover:bg-white/95 focus-visible:outline-none sm:min-w-[240px]"
              >
                <span
                  aria-hidden="true"
                  className="svc-cta-sheen pointer-events-none absolute inset-y-0 left-0 w-12"
                  style={{
                    background: `linear-gradient(90deg, transparent, ${theme.glow}45, transparent)`,
                  }}
                />
                <span className="relative z-10 font-poppins text-xl ">See work</span>
                <span
                  className="relative z-10 flex h-11 w-11 items-center justify-center rounded-full text-[#000A0A] transition-transform duration-300 group-hover/cta:rotate-45 group-hover/cta:scale-105"
                  style={{ backgroundColor: theme.glow }}
                >
                  <ArrowUpRight size={17} strokeWidth={2.4} />
                </span>
              </Link>
            </div>
          </div>

          {/* Animated scene */}
          <div
            aria-hidden="true"
            className="svc-visual relative order-first self-center overflow-hidden rounded-[22px] border border-white/12 bg-[#000A0A]/45 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] lg:order-none"
            style={{
              backgroundImage:
                "radial-gradient(rgba(255,255,255,0.07) 1px, transparent 1px)",
              backgroundSize: "16px 16px",
            }}
          >
            <ScaledStage>
              <Scene live={live} paused={covered} />
            </ScaledStage>
          </div>
        </div>

        {/* Darkens the card once others stack on top of it */}
        {stacked && (
          <motion.span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[#000A0A]"
            style={{ opacity: dim }}
          />
        )}
      </motion.article>
    </div>
  );
}

export function ServicesSection() {
  const sectionRef = useRef(null);
  const stackRef = useRef(null);
  const cardElsRef = useRef([]);
  const [activeStackedIndex, setActiveStackedIndex] = useState(0);
  const reduceMotion = useReducedMotion();
  const isDesktop = useMediaQuery("(min-width: 1024px)");
  const stacked = isDesktop && !reduceMotion;
  // Pre-warm all service videos well before the user reaches Services so YouTube's
  // initial ~3.5s title/logo overlay finishes hidden behind the thumbnail.
  const sectionActive = useInView(sectionRef, { once: true, margin: "1200px 0px" });

  const registerRef = (idx, el) => {
    cardElsRef.current[idx] = el;
  };

  // Pause & hide any service card's video as soon as a newer card slides over it
  useEffect(() => {
    if (!stacked) return undefined;
    let rafId = 0;

    const updateActiveCard = () => {
      rafId = 0;
      const cards = cardElsRef.current;
      let frontIdx = 0;
      const overlapLine = Math.min(window.innerHeight * 0.62, 460);
      for (let i = 1; i < SERVICES_ITEMS.length; i++) {
        const el = cards[i];
        if (!el) continue;
        if (el.getBoundingClientRect().top <= overlapLine) {
          frontIdx = i;
        }
      }
      setActiveStackedIndex((prev) => (prev === frontIdx ? prev : frontIdx));
    };

    const schedule = () => {
      if (!rafId) rafId = window.requestAnimationFrame(updateActiveCard);
    };

    updateActiveCard();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [stacked]);

  const { scrollYProgress } = useScroll({
    target: stackRef,
    offset: ["start start", "end end"],
  });

  const rise = {
    hidden: { opacity: 0, y: reduceMotion ? 0 : 36 },
    show: { opacity: 1, y: 0, transition: { duration: 0.8, ease: EASE } },
  };

  return (
    <section
      ref={sectionRef}
      id="services"
      className="relative border-t border-white/10 py-20 text-white sm:py-28"
    >
      <div className="relative mx-auto w-full max-w-[1320px] px-6 sm:px-10 lg:px-14">
        {/* Header */}
        <motion.div
          variants={rise}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.4 }}
          className="mb-12 grid items-end gap-8 sm:mb-16 lg:grid-cols-12"
        >
          <div className="lg:col-span-8">
            <h2
              className="m-0 uppercase text-white"
              style={{
                fontFamily: "'Syne', 'Benzin', sans-serif",
                fontSize: "clamp(36px, 5.4vw, 78px)",
                fontWeight: 500,
                lineHeight: 0.98,
                letterSpacing: "-0.03em",
              }}
            >
              YOUR EXPERTISE. LITTROI’S CRAFT.
            </h2>
          </div>
          <div className="lg:col-span-4 lg:pb-2">
            <p className="m-0 text-[15px] font-light leading-[1.7] text-white/65 sm:text-[16px]">
              From the first cut to the final upload, we handle the details that
              bring your content up to the standard of your business.
            </p>
          </div>
        </motion.div>

        {/* Stacking service cards */}
        <div ref={stackRef} className="relative flex flex-col gap-6 lg:gap-10">
          {SERVICES_ITEMS.map((item, index) => (
            <ServiceCard
              key={item.num}
              item={item}
              index={index}
              total={SERVICES_ITEMS.length}
              progress={scrollYProgress}
              stacked={stacked}
              sectionActive={sectionActive}
              covered={stacked && index < activeStackedIndex}
              registerRef={registerRef}
            />
          ))}
        </div>

        {/* Closing CTA */}
        <motion.div
          variants={rise}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.5 }}
          className="relative mt-10 flex flex-col items-start justify-between gap-6 overflow-hidden rounded-[28px] border border-white/[0.14] bg-white/[0.04] p-6 backdrop-blur-sm sm:mt-14 sm:p-10 md:flex-row md:items-center"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-[#13A08C]/25 blur-3xl"
          />
          <div className="relative">
            <h3 className="m-0 font-syne text-[24px] font-medium uppercase leading-[1.1] tracking-[-0.02em] text-white sm:text-[32px]">
              Not sure where <span className="font-syne">to start?</span>
            </h3>
            <p className="m-0 mt-3 max-w-[460px] text-[14px] font-light leading-[1.6] text-white/60 sm:text-[15px]">
              Tell us what you want to achieve with your podcast. We’ll
              recommend the right post-production and distribution plan on a
              free strategy call.
            </p>
          </div>
          <div className="relative flex shrink-0 flex-wrap items-center gap-3">
            <a
              href={SITE_CONFIG.calendlyUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3.5 font-poppins text-[11px] font-semibold uppercase tracking-[0.16em] text-[#000A0A] shadow-[0_12px_28px_-8px_rgba(0,0,0,0.45)] transition-all hover:bg-white/85"
            >
              BOOK A STRATEGY CALL <ArrowRight size={13} />
            </a>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
