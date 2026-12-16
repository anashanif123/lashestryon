import { useMemo } from "react";
import { footerHTML } from "../siteFooter.js";
import { getLenis } from "../lib/smoothScroll.js";
import "../site-footer.css";

// The same footer as the guides, blog, salons and About pages (one HTML source, one stylesheet).
// "Contact" links open the message form here instead of reloading the page.
export default function SiteFooter({ name, onContact }) {
  const html = useMemo(() => footerHTML({ name }), [name]);
  const onClick = (e) => {
    const a = e.target.closest?.("a");
    if (!a) return;
    if (a.hasAttribute("data-contact")) {
      e.preventDefault();
      onContact();
    } else if (a.hasAttribute("data-top")) {
      e.preventDefault();
      const lenis = getLenis();
      if (lenis) lenis.scrollTo(0);
      else window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };
  // The markup is our own fixed text (the salon name is escaped in footerHTML).
  return <footer className="lt-foot" onClick={onClick} dangerouslySetInnerHTML={{ __html: html }} />;
}
