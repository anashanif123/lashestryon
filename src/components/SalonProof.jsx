import { DEMO, GALLERY, REVIEWS, SALON_NAME } from "../config.js";

// Real results from the salon: before/after photos and client reviews, from the salon file
// (public/salons/<id>.json). Nothing shows when the salon has none, except on demo links,
// where an empty frame shows the salon where their own photos and reviews would go.

export default function SalonProof() {
  if (!GALLERY.length && !REVIEWS.length) {
    if (!DEMO) return null;
    return (
      <section className="proof proof-placeholder" aria-label="Your results">
        <h2>Real results from {SALON_NAME}</h2>
        <p>
          Your own before and after photos and client reviews go here, so new clients see your work next to the
          try-on.
        </p>
      </section>
    );
  }

  return (
    <section className="proof" aria-labelledby="proof-title">
      <h2 id="proof-title">Real results from {SALON_NAME}</h2>
      {GALLERY.length > 0 && (
        <ul className="proof-gallery">
          {GALLERY.map((g, i) => (
            <li key={i} className="proof-item">
              <div className={`proof-pair${g.before ? "" : " is-single"}`}>
                {g.before && (
                  <figure>
                    <img src={g.before} alt={`Before${g.caption ? `: ${g.caption}` : ""}`} loading="lazy" />
                    <figcaption>Before</figcaption>
                  </figure>
                )}
                <figure>
                  <img src={g.after} alt={`After${g.caption ? `: ${g.caption}` : ""}`} loading="lazy" />
                  <figcaption>After</figcaption>
                </figure>
              </div>
              {g.caption && <p className="proof-caption">{g.caption}</p>}
            </li>
          ))}
        </ul>
      )}
      {REVIEWS.length > 0 && (
        <ul className="proof-reviews">
          {REVIEWS.map((r, i) => (
            <li key={i}>
              <blockquote>
                <p>{r.text}</p>
                {r.name && <footer>{r.name}</footer>}
              </blockquote>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
