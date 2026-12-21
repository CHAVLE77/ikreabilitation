import { useEffect, useRef, useState } from "react";
import { Heart, Award, ArrowRight, ChevronDown, Sparkles, Quote } from "lucide-react";
// ფაილები: node build-hero-images.cjs (src/assets/hero-masters → public)
// w — ორიგინალის სიგანე, p — ვერტიკალური (ტელეფონის) ვერსიების სიგანეები
const SLIDES = [
  { base: "bg1", w: 1920, h: 1281, p: [640, 960] },
  { base: "bg2", w: 1440, h: 961, p: [640, 721] },
  { base: "bg3", w: 1920, h: 1336, p: [640, 960] },
];

// სურათი ეკრანს ავსებს (object-fit: cover), ამიტომ საჭირო სიგანე
// ეკრანის სიგანესა და სიმაღლეზეა დამოკიდებული
const PORTRAIT_MEDIA = "(max-aspect-ratio: 4/5)";
const LANDSCAPE_SIZES = "max(100vw, 150vh)";
const PORTRAIT_SIZES = "max(100vw, 75vh)";

function landscapeSrcSet({ base, w }) {
  const widths = [960, 1440].filter((x) => x < w);
  return [...widths.map((x) => `/${base}-${x}.webp ${x}w`), `/${base}.webp ${w}w`].join(", ");
}
function portraitSrcSet({ base, p }) {
  return p.map((x) => `/${base}-p${x}.webp ${x}w`).join(", ");
}

const INTERVAL = 6000;

const HEADING_LINE1 = "ირმა ხვიჩიას";
const HEADING_LINE2 = "რეაბილიტაციის ცენტრი";

const QUOTE_TOKENS = [
  { text: "ადგილი, სადაც სირთულეები ", highlight: false },
  { text: "ახალ შესაძლებლობებად", highlight: true },
  { text: " იქცევა", highlight: false },
];
const QUOTE_TOTAL_LEN = QUOTE_TOKENS.reduce((n, t) => n + t.text.length, 0);

function splitWords(text) {
  const words = text.split(" ");
  return words.map((word, i) => (
    <span key={i} className="word-wrap">
      <span className="word" style={{ animationDelay: `${0.35 + i * 0.09}s` }}>
        {word}
      </span>
      {i < words.length - 1 ? "\u00A0" : ""}
    </span>
  ));
} 

export default function Hero() {
  const timerRef = useRef(null);
  const [mounted, setMounted] = useState(false);
  const [current, setCurrent] = useState(0);
  const [prev, setPrev] = useState(null);

  const [typedCount, setTypedCount] = useState(0);
  const [typingDone, setTypingDone] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setMounted(true), 80);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (!mounted) return;
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      setTypedCount(QUOTE_TOTAL_LEN);
      setTypingDone(true);
      return;
    }
    let iv;
    const startDelay = setTimeout(() => {
      let i = 0;
      iv = setInterval(() => {
        i += 1;
        setTypedCount(i);
        if (i >= QUOTE_TOTAL_LEN) {
          clearInterval(iv);
          setTypingDone(true);
        }
      }, 34);
    }, 900);
    return () => {
      clearTimeout(startDelay);
      clearInterval(iv);
    };
  }, [mounted]);

  useEffect(() => { 
    timerRef.current = setInterval(() => {
      setCurrent((c) => {
        setPrev(c);
        return (c + 1) % SLIDES.length;
      });
    }, INTERVAL);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current); 
    };
  }, []);

  const smoothScroll = (id) => {
    const el = document.querySelector(id);
    if (!el) return;
    window.scrollTo({
      top: el.getBoundingClientRect().top + window.pageYOffset - 80,
      behavior: "smooth",
    });
  };
 
  const renderTypedQuote = () => {
    let remaining = typedCount;
    return QUOTE_TOKENS.map((tok, idx) => {
      if (remaining <= 0) return null;
      const slice = tok.text.slice(0, Math.max(0, remaining));
      remaining -= tok.text.length;
      return tok.highlight ? (
        <span key={idx} className="quote-highlight">
          {slice}
        </span>
      ) : (
        <span key={idx}>{slice}</span>
      );
    });
  };

  return (
    <section className="hero-root" ref={undefined}>
      
      {/* ─── SLIDESHOW ─── */}
      <div className="slides-bg">
        {SLIDES.map((s, i) => (
          <div
            key={s.base}
            className={
              "slide" +
              (i === current ? " slide--active" : "") +
              (i === prev ? " slide--prev" : "")
            }
            aria-hidden={i !== current}
          >
            <picture>
              <source
                media={PORTRAIT_MEDIA}
                type="image/webp"
                srcSet={portraitSrcSet(s)}
                sizes={PORTRAIT_SIZES}
              />
              <img
                src={`/${s.base}.webp`}
                srcSet={landscapeSrcSet(s)}
                sizes={LANDSCAPE_SIZES}
                alt=""
                className="slide-img"
                loading={i === 0 ? "eager" : "lazy"}
                fetchPriority={i === 0 ? "high" : "auto"}
                decoding={i === 0 ? "sync" : "async"}
                width={s.w}
                height={s.h}
              />
            </picture>
          </div>
        ))}
        <div className="slide-overlay" />
        <div className="slide-vignette" />
        <div className="slide-grain" />
      </div>

      {/* ─── CONTENT ─── */}
      <div className="hero-inner">
        <div className={"hero-content" + (mounted ? " is-mounted" : "")}>
          <span className="badge anim-item anim-1">
            <Sparkles className="badge-icon" />
            <span className="badge-dot" />
            განვითარებისა და თერაპიის ცენტრი
          </span>

          <h1 className={"hero-heading" + (mounted ? " chars-visible" : "")}>
            <span className="heading-line">{splitWords(HEADING_LINE1)}</span>
            <span className="heading-break"> </span>
            <span className="heading-accent">
              <span className="accent-word">{splitWords(HEADING_LINE2)}</span>
              <span className="heading-shine" aria-hidden />
              <span className="heading-underline" aria-hidden />
            </span>
          </h1>

          <div className="hero-quote anim-item anim-3">
            <Quote className="quote-mark" />
            <p className="quote-text">
              {renderTypedQuote()}
              <span
                className={"typing-cursor" + (typingDone ? " typing-cursor--done" : "")}
              />
            </p>
            <div className="quote-author">
              <span className="quote-author-line" />
              ჩვენი გუნდი
            </div>
          </div>

          <div className="btn-row anim-item anim-4">
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => smoothScroll("#contact")}
            >
              <Heart size={16} />
              <span>ჩაეწერე კონსულტაციაზე</span>
              <ArrowRight className="btn-arrow" />
              <span className="btn-shine" aria-hidden />
            </button>
            <button
              type="button"
              className="btn btn-glass"
              onClick={() => smoothScroll("#services")}
            >
              ჩვენი სერვისები
            </button>
          </div>

          <div className="trust-chips anim-item anim-7">
            {["გამოცდილი გუნდი", "ინდივიდუალური მიდგომა", "ხარისხიანი სერვისი"].map(
              (c) => (
                <span key={c} className="chip">
                  <span className="chip-tick">✓</span>
                  {c}
                </span>
              ),
            )}
          </div>
 
 
          <div className="stat-card anim-item anim-8">
            <div className="stat-block">
              <div className="stat-icon amber-icon">
                <Heart />
              </div>
              <div>
                <div className="stat-title">500+ კმაყოფილი</div>
                <div className="stat-sub">მომხმარებელი</div>
              </div>
            </div>
            <div className="stat-divider" />
            <div className="stat-block">
              <div className="stat-icon blue-icon">
                <Award />
              </div>
              <div>
                <div className="stat-title">სერტიფიცირებული</div>
                <div className="stat-sub">სპეციალისტები</div>
              </div>
            </div>
          </div>
        </div>
      </div>

     

      {/* ─── COUNTER ─── */}
      <div className="slide-counter">
        <span className="counter-cur">{String(current + 1).padStart(2, "0")}</span>
        <span className="counter-sep"> / </span>
        <span className="counter-total">{String(SLIDES.length).padStart(2, "0")}</span>
      </div>

      {/* ─── SCROLL HINT ─── */}
      <button
        type="button"
        className="scroll-hint"
        onClick={() => smoothScroll("#about")}
        aria-label="დამატებითი ინფორმაცია"
      >
        <span className="scroll-label">დამატებით</span>
        <span className="scroll-pill">
          <ChevronDown className="scroll-chevron" />
        </span>
      </button>

      <style>{`
        .hero-root {
          position: relative;
          min-height: 100dvh;
          display: flex;
          flex-direction: column;
          overflow: hidden;
          color: #fff;
          font-family: 'FiraGO Geo', 'Noto Sans Georgian', system-ui, sans-serif;
          isolation: isolate;
          background: #050b1e;
        }

        /* ─── SLIDESHOW ─── */
        .slides-bg { position: absolute; inset: 0; z-index: 0; }
        .slide {
          position: absolute; inset: 0; opacity: 0;
          will-change: opacity, transform;
          transition: opacity 1.4s cubic-bezier(0.4, 0, 0.2, 1);
        }
        .slide--active { opacity: 1; z-index: 2; }
        .slide--prev { opacity: 0; z-index: 1; }
        .slide picture { display: block; width: 100%; height: 100%; }
        .slide-img {
          width: 100%; height: 100%;
          object-fit: cover; object-position: center 30%;
          display: block;
          animation: kenBurns 8s ease-out forwards;
        }
        .slide--prev .slide-img { animation: none; }
        @keyframes kenBurns {
          from { transform: scale(1.08); }
          to { transform: scale(1); }
        }
        .slide-overlay {
          position: absolute; inset: 0; z-index: 10;
          background:
            linear-gradient(100deg,
              rgba(3, 10, 30, 0.88) 0%,
              rgba(6, 20, 50, 0.68) 32%,
              rgba(4, 18, 44, 0.42) 62%,
              rgba(2, 14, 38, 0.35) 100%);
        }
        .slide-vignette {
          position: absolute; inset: 0; z-index: 11;
          background:
            radial-gradient(ellipse at 22% 45%, transparent 20%, rgba(0, 5, 20, 0.55) 85%),
            linear-gradient(180deg, transparent 55%, rgba(0, 5, 18, 0.75) 100%);
        }
        .slide-grain {
          display: none;
        }

        /* ─── LAYOUT ─── */
        .hero-inner {
          position: relative; z-index: 20;
          flex: 1; display: flex;
          align-items: center;
          justify-content: flex-start;
          max-width: min(1520px, 100%);
          margin: 0 auto; width: 100%;
          padding: clamp(60px, 10vh, 100px) clamp(28px, 6vw, 100px) clamp(50px, 8vh, 80px);
        }
        .hero-content {
          display: flex; flex-direction: column;
          gap: clamp(16px, 2vh, 24px);
          width: 100%;
          max-width: clamp(560px, 46vw, 760px);
        }

        /* ─── ANIMATIONS ─── */
        .anim-item {
  opacity: 0;
  transform: translateY(8px);
  transition: opacity 0.9s cubic-bezier(.22,1,.36,1),
              transform 0.9s cubic-bezier(.22,1,.36,1);
}
.is-mounted .anim-item { opacity: 1; transform: none; }
.anim-1 { transform: translateX(-8px); }
.anim-3 { transform: translateY(8px); transition-delay: .55s; }
.anim-4 { transform: translateY(8px); transition-delay: .7s; }
.anim-7 { transform: translateY(8px); transition-delay: .85s; }
.anim-8 { transform: translateY(8px); transition-delay: 1s; }

        /* ─── BADGE ─── */
        .badge {
          display: inline-flex; align-items: center;
          gap: clamp(6px, 0.6vw, 10px);
          padding: clamp(6px, 0.5vw, 10px) clamp(14px, 1vw, 20px);
          border-radius: 999px;
          background: linear-gradient(120deg, rgba(15, 35, 80, 0.55), rgba(30, 55, 120, 0.35));
          backdrop-filter: blur(14px) saturate(160%);
          -webkit-backdrop-filter: blur(14px) saturate(160%);
          border: 1px solid rgba(251, 191, 36, 0.42);
          box-shadow:
            0 8px 24px rgba(0, 0, 0, 0.28),
            inset 0 1px 0 rgba(255,255,255,0.08);
          font-size: clamp(0.6rem, 0.7vw, 0.78rem);
          font-weight: 600; color: #fff;
          width: fit-content; max-width: 100%;
          letter-spacing: 0.08em; line-height: 1.4;
          text-transform: uppercase;
        }
        .badge-icon { color: #FBBF24; flex-shrink: 0; width: 1em; height: 1em; }
        .badge-dot {
          width: 0.45em; height: 0.45em; border-radius: 50%;
          background: #FBBF24;
          box-shadow: 0 0 0 0 rgba(251,191,36,0.6);
          animation: dotPulse 2.2s ease-in-out infinite;
          flex-shrink: 0;
        }
        @keyframes dotPulse {
          0%, 100% { transform: scale(1); box-shadow: 0 0 0 0 rgba(251,191,36,0.55); }
          50% { transform: scale(1.4); box-shadow: 0 0 0 8px rgba(251,191,36,0); }
        }

        /* ─── HEADING ─── */
        .hero-heading {
          font-family: 'FiraGO Geo', 'Noto Sans Georgian', system-ui, sans-serif;
          font-size: clamp(2rem, 4.2vw, 4.4rem);
          font-weight: 700;
          color: #fff;
          line-height: 1.1;
          letter-spacing: -0.01em;
          margin: 0;
          word-break: keep-all;
          overflow-wrap: break-word;
          max-width: 100%;
          text-wrap: balance;
        }
        .heading-line {
          display: inline-block;
          text-shadow: 0 6px 40px rgba(0, 0, 0, 0.55);
        }
        .heading-accent {
          position: relative; display: inline-block;
        }
        .heading-underline {
          position: absolute;
          left: 0; right: 0; bottom: 0.05em;
          height: 0.11em;
          background: linear-gradient(90deg, transparent, #FBBF24 20%, #F59E0B 80%, transparent);
          border-radius: 2px;
          transform-origin: left;
          transform: scaleX(0);
          animation: underlineIn 1.2s cubic-bezier(.22,1,.36,1) 1.6s forwards;
          opacity: 0.85;
        }
        @keyframes underlineIn { to { transform: scaleX(1); } }
        .word-wrap { display: inline-block; overflow: hidden; vertical-align: top; padding-bottom: 0.15em; }
        .word {
          display: inline-block; opacity: 0;
          transform: translateY(115%);
          will-change: transform, opacity;
        }
        .chars-visible .word { animation: wordUp 0.95s cubic-bezier(0.22, 1, 0.36, 1) forwards; }
        .accent-word {
          background: linear-gradient(120deg, #FDE68A 0%, #FBBF24 40%, #F59E0B 70%, #FCD34D 100%);
          -webkit-background-clip: text;
          background-clip: text;
          color: transparent !important;
          filter: drop-shadow(0 4px 20px rgba(251, 191, 36, 0.25));
        }
        .accent-word .word {
          background: linear-gradient(120deg, #FDE68A 0%, #FBBF24 40%, #F59E0B 70%, #FCD34D 100%);
          -webkit-background-clip: text;
          background-clip: text;
          color: transparent !important;
        }
        /* ლურჯი კონტური (საიტის ფერი). paint-order — კონტური ასოს გარეთ იხატება,
           ასო არ თხელდება */
        .hero-heading .word {
          -webkit-text-stroke: 0.09em #1D4ED8;
          paint-order: stroke fill;
        }
        /* ოქროსფერ გრადიენტზე stroke ასოს ათხელებს, ამიტომ კონტური drop-shadow-ით */
        .accent-word .word {
          -webkit-text-stroke: 0;
          filter:
            drop-shadow(0.045em 0 0 #1D4ED8) drop-shadow(-0.045em 0 0 #1D4ED8)
            drop-shadow(0 0.045em 0 #1D4ED8) drop-shadow(0 -0.045em 0 #1D4ED8);
        }
        @keyframes wordUp {
          0% { opacity: 0; transform: translateY(115%); }
          100% { opacity: 1; transform: translateY(0); }
        }
        .heading-shine {
          position: absolute; top: -20%; left: -150%;
          width: 60%; height: 140%;
          background: linear-gradient(90deg, transparent, rgba(255,255,255,0.35), transparent);
          transform: skewX(-20deg);
          animation: shineSlide 6s ease-in-out 2.5s infinite;
          pointer-events: none;
          mix-blend-mode: overlay;
        }
        @keyframes shineSlide {
          0% { left: -150%; }
          40%, 100% { left: 200%; }
        }

        /* ─── QUOTE ─── */
        .hero-quote {
          position: relative;
          max-width: min(580px, 100%);
          width: 100%;
          padding: clamp(14px, 1.5vw, 22px) clamp(16px, 1.8vw, 28px) clamp(14px, 1.5vw, 22px) clamp(20px, 2vw, 32px);
          border-left: 3px solid #FBBF24;
          background: linear-gradient(105deg, rgba(251, 191, 36, 0.10), rgba(10, 28, 60, 0.32));
          border-radius: 4px 14px 14px 4px;
          backdrop-filter: blur(14px);
          -webkit-backdrop-filter: blur(14px);
          box-shadow: 0 10px 30px rgba(0, 0, 0, 0.22), inset 0 1px 0 rgba(255,255,255,0.05);
        }
        .quote-mark {
          position: absolute; top: -0.35em; left: -0.1em;
          color: rgba(251, 191, 36, 0.45);
          width: 1.5em; height: 1.5em;
        }
        .quote-text {
          font-family: 'FiraGO Geo', 'Noto Sans Georgian', system-ui, sans-serif;
          font-size: clamp(0.85rem, 1.2vw, 1.3rem);
          font-weight: 500; font-style: italic;
          color: rgba(255, 255, 255, 0.96);
          line-height: 1.6; margin: 0;
          text-shadow: 0 2px 10px rgba(0, 0, 0, 0.3);
          min-height: 1.6em; word-break: break-word; 
        }
        .quote-highlight { color: #FBBF24; font-weight: 700; font-style: normal; }
        .typing-cursor {
          display: inline-block; width: 2px; height: 1em;
          margin-left: 3px; background: #FBBF24;
          vertical-align: text-bottom;
          animation: cursorBlink 0.9s step-start infinite;
        }
        .typing-cursor--done {
          animation: cursorBlink 0.9s step-start infinite, cursorFade 0.5s ease 2s forwards;
        }
        @keyframes cursorBlink { 50% { opacity: 0; } }
        @keyframes cursorFade { to { opacity: 0; } }
        .quote-author {
          display: flex; align-items: center;
          gap: clamp(6px, 0.6vw, 12px);
          margin-top: clamp(8px, 0.8vw, 14px);
          font-size: clamp(0.55rem, 0.6vw, 0.7rem);
          font-weight: 700; letter-spacing: 0.18em;
          color: rgba(255, 255, 255, 0.7);
          text-transform: uppercase;
        }
        .quote-author-line {
          width: clamp(18px, 1.5vw, 28px);
          height: 2px; background: #FBBF24;
          display: inline-block;
        }

        /* ─── BUTTONS ─── */
        .btn-row {
          display: flex; flex-wrap: wrap;
          gap: clamp(8px, 0.8vw, 14px);
          width: 100%;
        }
        .btn {
          position: relative;
          display: inline-flex; align-items: center; justify-content: center;
          gap: clamp(6px, 0.5vw, 10px);
          padding: 0 clamp(16px, 1.8vw, 28px);
          height: clamp(44px, 5vh, 52px);
          border-radius: 999px;
          font-size: clamp(0.65rem, 0.78vw, 0.85rem);
          font-weight: 700;
          font-family: inherit;
          cursor: pointer; border: none; overflow: hidden;
          transition: transform 0.35s cubic-bezier(.22,1,.36,1),
                      box-shadow 0.35s ease, background 0.3s ease, border-color 0.3s ease;
          white-space: nowrap; letter-spacing: 0.02em;
        }
        .btn:hover { transform: translateY(-2px); }
        .btn:active { transform: translateY(0); }
        .btn-primary {
          background:
            linear-gradient(135deg, #2E86F5 0%, #0B5CC6 52%, #083E8C 100%);
          color: #fff;
          box-shadow: 0 10px 32px rgba(59, 130, 246, 0.35),
                      inset 0 1px 0 rgba(255,255,255,0.2);
        }
        .btn-primary:hover {
          box-shadow: 0 14px 44px rgba(59, 130, 246, 0.55),
                      inset 0 1px 0 rgba(255,255,255,0.25);
        }
        .btn-shine {
          position: absolute; inset: 0;
          background: linear-gradient(120deg, transparent 30%, rgba(255,255,255,0.35) 50%, transparent 70%);
          transform: translateX(-100%);
          transition: transform 0.9s ease;
          pointer-events: none;
        }
        .btn-primary:hover .btn-shine { transform: translateX(100%); }
        .btn-arrow { transition: transform .3s ease; flex-shrink: 0; width: 1em; height: 1em; }
        .btn-primary:hover .btn-arrow { transform: translateX(5px); }
        .btn-glass {
          background: rgba(255, 255, 255, 0.08);
          color: #fff;
          border: 1px solid rgba(255, 255, 255, 0.25);
          backdrop-filter: blur(14px);
          -webkit-backdrop-filter: blur(14px);
        }
        .btn-glass:hover {
          background: rgba(255, 255, 255, 0.15);
          border-color: rgba(255, 255, 255, 0.4);
          box-shadow: 0 10px 30px rgba(255, 255, 255, 0.1);
        }

        /* ─── CHIPS ─── */
        .trust-chips {
          display: flex; flex-wrap: wrap;
          gap: clamp(6px, 0.5vw, 10px);
        }
        .chip {
          display: inline-flex; align-items: center; gap: 6px;
          padding: clamp(5px, 0.4vw, 8px) clamp(12px, 0.9vw, 18px);
          border-radius: 999px;
          background: rgba(16, 100, 60, 0.35);
          border: 1px solid rgba(52, 211, 153, 0.5);
          box-shadow: 0 4px 14px rgba(16, 185, 129, 0.15),
                      inset 0 1px 0 rgba(110, 231, 183, 0.15);
          color: #D1FAE5;
          font-size: clamp(0.6rem, 0.68vw, 0.75rem);
          font-weight: 600; letter-spacing: 0.3px;
          backdrop-filter: blur(10px);
          -webkit-backdrop-filter: blur(10px);
          white-space: nowrap; line-height: 1.4;
        }
        .chip-tick {
          display: inline-flex; align-items: center; justify-content: center;
          width: 1.1em; height: 1.1em; border-radius: 50%;
          background: rgba(52, 211, 153, 0.35);
          color: #6EE7B7; font-size: 0.65em; font-weight: 800;
        }

        /* ─── STAT CARD ─── */
        .stat-card {
  display: inline-flex;
  align-items: center;
  gap: clamp(14px, 1.5vw, 24px);
  margin-top: clamp(4px, 0.4vh, 8px);
  padding: clamp(10px, 0.8vw, 16px) clamp(16px, 1.5vw, 28px);
  border-radius: clamp(14px, 1.2vw, 20px);
  position: relative;
  background:
            radial-gradient(120% 140% at 20% 0%, rgba(46, 134, 245, 0.18) 0%, transparent 55%),
            linear-gradient(160deg, #0C2250 0%, #081A3E 55%, #050F26 100%);
          backdrop-filter: blur(20px) saturate(150%);
          -webkit-backdrop-filter: blur(20px) saturate(150%);
          box-shadow:
            0 12px 32px rgba(0, 6, 24, 0.5),
            0 0 28px rgba(11, 92, 198, 0.22),
            inset 0 1px 0 rgba(255, 255, 255, 0.07);
  width: fit-content;
  max-width: 100%;
  isolation: isolate;
}

.stat-card::before {
          content: "";
          position: absolute;
          inset: -2px;
          border-radius: inherit;
          padding: 2px;
          background: conic-gradient(
            from var(--angle),
            #0B5CC6 0%,
            #2E86F5 22%,
            #FFC629 42%,
            #FFE08A 50%,
            #FFC629 58%,
            #2E86F5 78%,
            #0B5CC6 100%
          );
          -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
          -webkit-mask-composite: xor;
          mask-composite: exclude;
          pointer-events: none;
          z-index: -1;
          animation: rotate-border 4s linear infinite;
        }

@property --angle {
  syntax: '<angle>';
  initial-value: 0deg;
  inherits: false;
}

@keyframes rotate-border {
  to { --angle: 360deg; }
}
        .stat-block {
          display: flex; align-items: center;
          gap: clamp(8px, 0.7vw, 12px);
        }
        .stat-divider {
          width: 1px; height: clamp(26px, 3vh, 38px);
          background: linear-gradient(180deg, transparent, rgba(255,255,255,0.22), transparent);
        }
        .stat-icon {
          width: clamp(34px, 2.8vw, 42px);
          height: clamp(34px, 2.8vw, 42px);
          border-radius: clamp(10px, 0.9vw, 13px);
          display: flex; align-items: center; justify-content: center;
          flex-shrink: 0;
        }
        .stat-icon svg { width: 55%; height: 55%; color: #fff; }
        .amber-icon {
          background: linear-gradient(145deg, #FBBF24, #D97706);
          box-shadow: 0 6px 14px rgba(251, 191, 36, 0.4),
                      inset 0 1px 0 rgba(255,255,255,0.3);
        }
        .blue-icon {
          background: linear-gradient(145deg, #60A5FA, #1E3A8A);
          box-shadow: 0 6px 14px rgba(59, 130, 246, 0.35),
                      inset 0 1px 0 rgba(255,255,255,0.25);
        }
        .stat-title {
          font-size: clamp(0.7rem, 0.82vw, 0.92rem);
          font-weight: 800; color: #fff; line-height: 1.2;
          white-space: nowrap;
        }
        .stat-sub {
          font-size: clamp(0.55rem, 0.6vw, 0.7rem);
          color: #FCD34D; line-height: 1.25;
          white-space: nowrap; letter-spacing: 0.02em;
        }

        /* ─── CAPTION ─── */
        .slide-caption {
          position: absolute; z-index: 25;
          left: clamp(24px, 3vw, 50px);
          bottom: clamp(18px, 2.5vh, 30px);
          display: flex; align-items: center; gap: 10px;
          font-size: clamp(0.6rem, 0.65vw, 0.75rem);
          font-style: italic;
          color: rgba(255, 255, 255, 0.72);
          letter-spacing: 0.04em;
          animation: fadeUp 0.7s ease both;
        }
        @keyframes fadeUp { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }
        .caption-dash {
          width: clamp(16px, 1.2vw, 22px);
          height: 1.5px; background: #FBBF24;
          display: inline-block; flex-shrink: 0;
        }

        /* ─── COUNTER ─── */
        .slide-counter {
          position: absolute;
          bottom: clamp(24px, 4vh, 50px);
          right: clamp(16px, 2.5vw, 50px);
          z-index: 30;
          display: flex; align-items: baseline; gap: 4px;
          background: rgba(0, 0, 0, 0.32);
          backdrop-filter: blur(12px);
          -webkit-backdrop-filter: blur(12px);
          border: 1px solid rgba(255,255,255,0.08);
          padding: clamp(5px, 0.4vw, 8px) clamp(12px, 0.9vw, 18px);
          border-radius: 60px;
          font-weight: 600;
        }
        .counter-cur {
          font-size: clamp(0.85rem, 1.2vw, 1.4rem);
          color: #FBBF24; font-weight: 800;
          font-variant-numeric: tabular-nums;
        }
        .counter-sep { font-size: clamp(0.65rem, 0.7vw, 0.85rem); color: rgba(255,255,255,0.5); }
        .counter-total {
          font-size: clamp(0.65rem, 0.7vw, 0.85rem);
          color: rgba(255,255,255,0.7); font-variant-numeric: tabular-nums;
        }

        /* ─── SCROLL HINT ─── */
        .scroll-hint {
          position: absolute;
          bottom: clamp(16px, 2.5vh, 32px);
          left: 50%; transform: translateX(-50%);
          z-index: 30;
          display: flex; flex-direction: column;
          align-items: center; gap: 6px;
          background: none; border: none; cursor: pointer;
          color: rgba(255, 255, 235, 0.7);
          transition: color 0.25s ease, transform 0.25s ease;
          padding: 6px;
        }
        .scroll-hint:hover { color: #FBBF24; transform: translateX(-50%) translateY(-2px); }
        .scroll-label {
          font-size: clamp(0.45rem, 0.5vw, 0.6rem);
          font-weight: 700; letter-spacing: 0.28em;
          text-transform: uppercase;
        }
        .scroll-pill {
          width: clamp(18px, 1.3vw, 22px);
          height: clamp(26px, 2.2vw, 34px);
          border-radius: 100px;
          border: 1.5px solid currentColor;
          display: flex; align-items: flex-start; justify-content: center;
          padding-top: clamp(4px, 0.4vw, 6px);
        }
        .scroll-chevron {
          width: clamp(9px, 0.7vw, 12px);
          height: clamp(9px, 0.7vw, 12px);
          animation: bounce 1.6s ease-in-out infinite;
        }
        @keyframes bounce {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(6px); }
        }

        /* ═══════════════════════════════════════════════════════════
           RESPONSIVE: 1024px-დან ქვემოთ — ყველაფერი ცენტრში
           ═══════════════════════════════════════════════════════════ */

        @media (max-width: 1024px) {
          .hero-inner { 
            justify-content: center; 
            padding: clamp(60px, 10vh, 90px) clamp(24px, 4vw, 50px) clamp(70px, 9vh, 100px); 
          }
          .hero-content { 
            align-items: center; 
            text-align: center; 
            max-width: min(620px, 100%); 
          }
          .badge { align-self: center; }
          .hero-heading { text-align: center; }
          .hero-quote { 
            text-align: left; 
            margin: 0 auto; 
            max-width: min(560px, 100%);
          }
          .btn-row { justify-content: center; }
          .trust-chips { justify-content: center; }
          .stat-card { margin-left: auto; margin-right: auto; }
        }

        /* ─── ≤768px ─── */
        @media (max-width: 768px) {
          .hero-inner { padding: clamp(50px, 8vh, 80px) 20px clamp(80px, 10vh, 110px); min-height: 100dvh; }
          .hero-content { gap: clamp(16px, 2vh, 22px); max-width: 100%; }
          .badge { font-size: 0.6rem; padding: 6px 12px; letter-spacing: 0.08em; }
          .hero-heading { font-size: clamp(1.8rem, 7vw, 2.4rem); line-height: 1.14; }
          .hero-heading .heading-break { display: none; }
          .hero-heading .heading-line, .hero-heading .heading-accent { display: block; }
          .hero-heading .heading-accent { margin-top: 0.15em; }
          .hero-quote { padding: 14px 16px 14px 20px; }
          .quote-text { font-size: 0.85rem; line-height: 1.6; }
          .quote-author { font-size: 0.55rem; justify-content: center; }
          .btn-row { flex-direction: column; align-items: stretch; gap: 8px; max-width: 320px; margin: 0 auto; }
          .btn { width: 100%; height: 46px; font-size: 0.75rem; }
          .btn-primary { order: -1; }
          .stat-card { padding: 10px 16px; gap: 12px; }
          .stat-title { font-size: 0.75rem; }
          .stat-sub { font-size: 0.6rem; }
          .slide-caption { display: none; }
          .slide-counter { right: 14px; bottom: 68px; padding: 4px 10px; }
          .counter-cur { font-size: 0.8rem; }
          .counter-sep, .counter-total { font-size: 0.6rem; }
        }

        @media (max-width: 500px) {
          .stat-card { display: none; }
          .hero-heading { font-size: clamp(1.5rem, 7vw, 1.9rem); }
          .slide-counter { display: none; }

          /* Quote-ის ტექსტის გატეხვა */
          .quote-text {
            font-size: 0.75rem;
            word-break: break-word;
            hyphens: auto;
            line-height: 1.5;
          }

          /* ჩიფსები იგივე რჩება */
          .trust-chips {
            gap: 6px;
            justify-content: center;
          }
          .chip {
            font-size: 0.5rem;
            padding: 3px 8px;
            white-space: nowrap;
          }
        }

        /* ═══════════════════════════════════════════════════════════
           RESPONSIVE: 469px-ზე ქვემოთ — ოპტიმიზაცია მობილურისთვის
           ═══════════════════════════════════════════════════════════ */
        @media (max-width: 469px) {
          .hero-quote {
            display: none !important;
          }

          .hero-content {
            gap: clamp(10px, 1.2vh, 14px);
          }

          .hero-heading {
            font-size: clamp(1.2rem, 6vw, 1.5rem);
            line-height: 1.1;
          }

          .badge {
            font-size: 0.5rem;
            padding: 3px 8px;
          }

          .btn-row {
            max-width: 280px;
            gap: 8px;
          }
          .btn {
            height: 38px;
            font-size: 0.65rem;
            padding: 0 10px;
          }

          .trust-chips {
            gap: 4px;
          }
          .chip {
            font-size: 0.45rem;
            padding: 2px 6px;
            gap: 4px;
          }
          .chip-tick {
            width: 0.8em;
            height: 0.8em;
            font-size: 0.5em;
          }
        }

        /* ─── REDUCED MOTION ─── */
        @media (prefers-reduced-motion: reduce) {
          .slide-img, .scroll-chevron, .badge-dot, .heading-shine, .heading-underline { animation: none !important; }
          .slide { transition: opacity 0.2s ease; }
          .anim-item { opacity: 1 !important; transform: none !important; transition: none !important; filter: none !important; }
          .chip { animation: none !important; opacity: 1 !important; transform: none !important; }
          .hero-heading .word { opacity: 1 !important; transform: none !important; animation: none !important; }
          .typing-cursor { display: none !important; }
        }
      `}</style>
    </section>
  );
}