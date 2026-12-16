/* Motion for the static pages (guides, blog, salons, About): Lenis smooth scrolling driven by
   GSAP's ticker, reveal-on-scroll for page sections and cards (opacity and transform only), and a gliding hover pill in the
   header nav. Everything is skipped for people who ask for reduced motion. */
(function () {
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var root = document.documentElement;
  if (reduce || !window.gsap) { root.classList.remove("motion-ready"); return; }
  var gsap = window.gsap;
  if (window.ScrollTrigger) gsap.registerPlugin(window.ScrollTrigger);

  // Smooth wheel scrolling on computers only: phones keep their own touch scrolling.
  var finePointer = window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  if (window.Lenis && finePointer) {
    var lenis = new window.Lenis({ lerp: 0.12, smoothWheel: true, anchors: true });
    if (window.ScrollTrigger) lenis.on("scroll", window.ScrollTrigger.update);
    gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
    gsap.ticker.lagSmoothing(0);
    root.classList.add("has-smooth-scroll");
  }

  // Reveal: each block of the page fades and lifts into view as it is reached.
  var targets = gsap.utils.toArray(
    "main > *:not(script):not(.map-grid), .panel > *, .map-card, .posts li, .related a, .features li, .facts div, .cta"
  ).filter(function (el, i, all) {
    for (var p = el.parentElement; p; p = p.parentElement) if (all.indexOf(p) !== -1 && p.matches(".panel, .cta")) return false;
    return true;
  });
  gsap.set(targets, { opacity: 0, y: 22, force3D: true });
  root.classList.remove("motion-ready");
  if (window.ScrollTrigger) {
    window.ScrollTrigger.batch(targets, {
      start: "top 90%",
      once: true,
      onEnter: function (batch) {
        gsap.to(batch, { opacity: 1, y: 0, duration: 0.7, ease: "power2.out", stagger: 0.06, clearProps: "transform" });
      },
    });
  } else {
    gsap.to(targets, { opacity: 1, y: 0, duration: 0.6, stagger: 0.03, clearProps: "transform" });
  }

  // Header nav: a soft pill glides to the link under the pointer.
  var nav = document.querySelector(".site-nav");
  if (nav) {
    var glide = document.createElement("span");
    glide.className = "nav-glide";
    glide.setAttribute("aria-hidden", "true");
    nav.appendChild(glide);
    nav.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("pointerenter", function () {
        glide.style.width = a.offsetWidth + "px";
        glide.style.transform = "translateX(" + a.offsetLeft + "px)";
        glide.style.opacity = a.hasAttribute("aria-current") ? "0" : "1";
      });
    });
    nav.addEventListener("pointerleave", function () { glide.style.opacity = "0"; });
  }
})();
