import Lenis from "lenis";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

let lenis = null;

// Smooth, eased page scrolling for the whole site (Lenis driven by GSAP's ticker, so
// ScrollTrigger animations stay in step). Off for people who ask for reduced motion.
export function startSmoothScroll() {
  if (lenis || typeof window === "undefined") return lenis;
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return null;
  lenis = new Lenis({ duration: 1.15, easing: (t) => 1 - Math.pow(1 - t, 4), smoothWheel: true, anchors: true });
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
