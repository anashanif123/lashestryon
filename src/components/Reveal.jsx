import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

// Fades and lifts a section's direct children in as it scrolls into view, one after another,
// so each section arrives in reading order. Only opacity and transform move (no blur), so it
// stays smooth on phones. Static for reduced motion.
export default function Reveal({ as: Tag = "div", children, className = "", stagger = 0.08, y = 22, ...rest }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return undefined;
    const ctx = gsap.context(() => {
      gsap.from(el.children, {
        opacity: 0,
        y,
        duration: 0.7,
        ease: "power2.out",
        stagger,
        force3D: true,
        clearProps: "transform,opacity",
        scrollTrigger: { trigger: el, start: "top 85%", once: true },
      });
    }, el);
    return () => ctx.revert();
  }, [stagger, y]);
  return (
    <Tag ref={ref} className={className} {...rest}>
      {children}
    </Tag>
  );
}
