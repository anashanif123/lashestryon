import Lenis from "lenis";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

let lenis = null;

// Smooth wheel scrolling on computers (Lenis driven by GSAP's ticker, so ScrollTrigger stays in
// step). Phones and tablets keep the browser's own touch scrolling, which is already smooth and
// runs off the main thread. Off for people who ask for reduced motion.
export function startSmoothScroll() {
  if (lenis || typeof window === "undefined") return lenis;
  const mq = (q) => window.matchMedia?.(q).matches;
  if (mq("(prefers-reduced-motion: reduce)") || !mq("(hover: hover) and (pointer: fine)")) return null;
  lenis = new Lenis({ lerp: 0.12, wheelMultiplier: 1, smoothWheel: true, anchors: true });
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
  document.documentElement.classList.add("has-smooth-scroll");
  return lenis;
}

export const getLenis = () => lenis;

// Pause page scrolling while a dialog or the try-on studio is open.
export function pauseSmoothScroll(paused) {
  if (!lenis) return;
  if (paused) lenis.stop();
  else lenis.start();
}
