import { pauseSmoothScroll } from "../lib/smoothScroll.js";
import { useEffect, useRef, useState } from "react";
import { track, trackConversion } from "../lib/analytics.js";

// Messages go through EmailJS (https://www.emailjs.com) using its REST API, so no extra package is needed.
// Set these three in Vercel > Project > Settings > Environment Variables, then redeploy.
// EmailJS public IDs (safe to ship in the browser). Vercel env vars override them.
const SERVICE_ID = import.meta.env.VITE_EMAILJS_SERVICE_ID || "service_yz3226x";
const TEMPLATE_ID = import.meta.env.VITE_EMAILJS_TEMPLATE_ID || "template_bugqhmc";
const PUBLIC_KEY = import.meta.env.VITE_EMAILJS_PUBLIC_KEY || "_l1e785XeQUJdbpfB";
export const CONTACT_EMAIL = "anashanifdev@gmail.com";
const READY = Boolean(SERVICE_ID && TEMPLATE_ID && PUBLIC_KEY);

const EMPTY = { name: "", email: "", salon: "", message: "", company: "" };
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default function ContactForm({ open, onClose }) {
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState("idle"); // idle | sending | sent | failed
  const firstRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    setStatus("idle");
    setErrors({});
    const t = setTimeout(() => firstRef.current?.focus(), 60);
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    pauseSmoothScroll(true);
    return () => {
      clearTimeout(t);
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
      pauseSmoothScroll(false);
    };
  }, [open, onClose]);

  if (!open) return null;

  const set = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    if (errors[key]) setErrors((er) => ({ ...er, [key]: undefined }));
  };

  const validate = () => {
    const er = {};
    if (!form.name.trim()) er.name = "Please add your name.";
    if (!EMAIL_RE.test(form.email.trim())) er.email = "Please add an email we can reply to.";
    if (form.message.trim().length < 5) er.message = "Please write a short message.";
    setErrors(er);
    return Object.keys(er).length === 0;
  };

  const mailtoFallback = () => {
    const body = `${form.message.trim()}\n\n${form.name.trim()}${form.salon.trim() ? `, ${form.salon.trim()}` : ""}\n${form.email.trim()}`;
    window.location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent("Lash Try-On enquiry")}&body=${encodeURIComponent(body)}`;
  };

  const submit = async (e) => {
    e.preventDefault();
    if (status === "sending") return;
    if (form.company) {
      setStatus("sent"); // hidden field filled in: almost certainly a bot
      return;
    }
    if (!validate()) return;
    if (!READY) {
      mailtoFallback();
      setStatus("sent");
      return;
    }
    setStatus("sending");
    try {
      const res = await fetch("https://api.emailjs.com/api/v1.0/email/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          service_id: SERVICE_ID,
          template_id: TEMPLATE_ID,
          user_id: PUBLIC_KEY,
          template_params: {
            // Names used by the "Contact Us" EmailJS template.
            name: form.name.trim(),
            email: form.email.trim(),
            title: `Lash Try-On enquiry${form.salon.trim() ? ` from ${form.salon.trim()}` : ""}`,
            time: new Date().toLocaleString(),
            message: `${form.message.trim()}\n\nSalon: ${form.salon.trim() || "Not given"}\nEmail: ${form.email.trim()}`,
            // Kept for templates that use these names.
            from_name: form.name.trim(),
            reply_to: form.email.trim(),
            salon: form.salon.trim() || "Not given",
            page: window.location.href,
          },
        }),
      });
      if (!res.ok) throw new Error(`EmailJS ${res.status}`);
      track("generate_lead", { method: "contact_form" });
      trackConversion("contact");
      setStatus("sent");
      setForm(EMPTY);
    } catch {
      setStatus("failed");
    }
  };

  return (
    <div className="modal" role="presentation" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div data-lenis-prevent className="modal-sheet contact-sheet" role="dialog" aria-modal="true" aria-labelledby="contact-title">
        <button type="button" className="icon-btn soft modal-close" onClick={onClose} aria-label="Close">
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        </button>

        {status === "sent" ? (
          <div className="contact-done" role="status">
            <span className="contact-check" aria-hidden="true" />
            <h2 id="contact-title">Thanks, your message is on its way</h2>
            <p>{READY ? "We'll reply to the email you gave." : "Your email app should open with the message ready. Press send there."}</p>
            <button type="button" className="primary-btn" onClick={onClose}>
              Done
            </button>
          </div>
        ) : (
          <form className="contact-form" onSubmit={submit} noValidate>
            <div className="contact-head">
              <span className="sheet-kicker">Get in touch</span>
              <h2 id="contact-title">Want this for your salon?</h2>
              <p>Send a quick message and we'll get back to you.</p>
            </div>

            <label className="field">
              <span className="field-label">Your name</span>
              <input ref={firstRef} className="text-input" value={form.name} onChange={set("name")} autoComplete="name" maxLength={80} aria-invalid={Boolean(errors.name)} />
              {errors.name && <span className="field-error">{errors.name}</span>}
            </label>
            <label className="field">
              <span className="field-label">Email</span>
              <input className="text-input" type="email" inputMode="email" value={form.email} onChange={set("email")} autoComplete="email" maxLength={120} aria-invalid={Boolean(errors.email)} />
              {errors.email && <span className="field-error">{errors.email}</span>}
            </label>
            <label className="field">
              <span className="field-label">
                Salon name <span className="optional">(optional)</span>
              </span>
              <input className="text-input" value={form.salon} onChange={set("salon")} autoComplete="organization" maxLength={100} />
            </label>
            <label className="field">
              <span className="field-label">Message</span>
              <textarea className="text-input" rows={4} value={form.message} onChange={set("message")} maxLength={1500} aria-invalid={Boolean(errors.message)} />
              {errors.message && <span className="field-error">{errors.message}</span>}
            </label>
            <label className="contact-trap" aria-hidden="true">
              Company
              <input tabIndex={-1} autoComplete="off" value={form.company} onChange={set("company")} />
            </label>

            {status === "failed" && (
              <p className="field-error" role="alert">
                The message didn't send. Please try again, or email{" "}
                <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
              </p>
            )}

            <button type="submit" className="primary-btn btn-lg contact-submit" disabled={status === "sending"}>
              {status === "sending" ? "Sending…" : "Send message"}
            </button>
            <p className="contact-alt">
              Or email <a href={`mailto:${CONTACT_EMAIL}?subject=Lash%20Try-On`}>{CONTACT_EMAIL}</a>
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
