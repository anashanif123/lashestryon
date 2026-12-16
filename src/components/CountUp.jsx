import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

// Counts up to a number once it scrolls into view (GSAP). Shows the final number straight away
// for reduced motion and before the script runs.
export default function CountUp({ to, duration = 1.6, className = "" }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches || to === 0) return undefined;
    const state = { v: 0 };
    el.textContent = "0";
    const tween = gsap.to(state, {
      v: to,
      duration,
      ease: "power3.out",
      onUpdate: () => {
        el.textContent = String(Math.round(state.v));
      },
      scrollTrigger: { trigger: el, start: "top 90%", once: true },
    });
    return () => tween.scrollTrigger?.kill() || tween.kill();
  }, [to, duration]);
  return (
    <span ref={ref} className={className}>
      {to}
    </span>
  );
}
