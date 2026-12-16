import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

// Fades and lifts a section's direct children in as it scrolls into view, one after another,
// so each section arrives in reading order. Static for reduced motion.
export default function Reveal({ as: Tag = "div", children, className = "", stagger = 0.08, y = 28, ...rest }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return undefined;
    const ctx = gsap.context(() => {
      gsap.from(el.children, {
        opacity: 0,
        y,
        filter: "blur(6px)",
        duration: 0.9,
        ease: "power3.out",
        stagger,
        clearProps: "filter,transform,opacity",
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
