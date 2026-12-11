import { useState } from "react";
import { DEMO, SALON_EMAIL, SALON_NAME, SALON_WHATSAPP } from "../config.js";
import { specText } from "../lib/lashStyles.js";

// "Send my look": the client leaves a name and contact, and the chosen look plus lash map goes
// to the salon on WhatsApp or by email, written in the client's own app. No server, no account,
// no API key: the salon gets the request the same way it gets any other message.
//
// Shown when the salon set a WhatsApp number (wa) or email (email). In demo links without
// either, it shows what the salon would receive, as part of the pitch.

export function lookMessage({ style, finish, client }) {
  const lines = [
    `Hi ${SALON_NAME}, I'd like to book this lash look:`,
    "",
    `Style: ${style.name}`,
    `Lash map: ${specText(style)}`,
    finish ? `Finish: ${finish}` : null,
    "",
    `Name: ${client.name}`,
    `Contact: ${client.contact}`,
    client.when ? `Preferred time: ${client.when}` : null,
    client.note ? `Note: ${client.note}` : null,
    "",
    "(Sent from the virtual lash try-on)",
  ];
  return lines.filter((l) => l !== null).join("\n");
}

export default function SendLook({ style, finish, hasPhoto, onSaveImage }) {
  const [client, setClient] = useState({ name: "", contact: "", when: "", note: "" });
  const [tried, setTried] = useState(false);
  const [sent, setSent] = useState("");
  const [preview, setPreview] = useState("");

  const canSend = !!(SALON_WHATSAPP || SALON_EMAIL);
  if (!canSend && !DEMO) return null;

  const set = (key) => (e) => {
    setClient((c) => ({ ...c, [key]: e.target.value }));
    setSent("");
  };
  const valid = client.name.trim().length > 0 && client.contact.trim().length >= 5;
  const message = () =>
    lookMessage({
      style,
      finish,
      client: {
        name: client.name.trim().slice(0, 60),
        contact: client.contact.trim().slice(0, 80),
        when: client.when.trim().slice(0, 80),
        note: client.note.trim().slice(0, 300),
      },
    });

  function guard(e) {
    setTried(true);
    if (!valid) {
      e.preventDefault();
      return false;
    }
    return true;
  }

  const waHref = SALON_WHATSAPP ? `https://wa.me/${SALON_WHATSAPP}?text=${encodeURIComponent(message())}` : null;
  const mailHref = SALON_EMAIL
    ? `mailto:${SALON_EMAIL}?subject=${encodeURIComponent(`Lash booking request: ${style.name}`)}&body=${encodeURIComponent(
        message()
      )}`
    : null;

  return (
    <section id="send-look" className="panel-section send-look" aria-labelledby="send-look-title">
      <h2 id="send-look-title">
        <span className="step-no">4</span> Send this look to {SALON_NAME}
      </h2>
      <p className="section-note">
        {SALON_NAME} gets your style and lash map with your contact, so they can confirm your appointment.
      </p>

      <div className="form-grid">
        <label className="field">
          <span className="field-label">Your name</span>
          <input className="text-input" value={client.name} onChange={set("name")} autoComplete="name" maxLength={60} />
        </label>
        <label className="field">
          <span className="field-label">Phone or email</span>
          <input
            className="text-input"
            value={client.contact}
            onChange={set("contact")}
            autoComplete="tel"
            inputMode="email"
            maxLength={80}
          />
        </label>
        <label className="field">
          <span className="field-label">
            Preferred day or time <span className="optional">(optional)</span>
          </span>
          <input className="text-input" value={client.when} onChange={set("when")} maxLength={80} />
        </label>
        <label className="field">
          <span className="field-label">
            Anything else <span className="optional">(optional)</span>
          </span>
          <textarea className="text-input" rows={2} value={client.note} onChange={set("note")} maxLength={300} />
        </label>
      </div>

      {tried && !valid && (
        <p className="notice notice-warn" role="alert">
          Add your name and a phone number or email so {SALON_NAME} can reply.
        </p>
      )}

      <div className="send-actions">
        {waHref && (
          <a
            className="primary-btn send-btn"
            href={valid ? waHref : undefined}
            target="_blank"
            rel="noreferrer"
            role="button"
            tabIndex={0}
            onClick={(e) => guard(e) && setSent("WhatsApp")}
          >
            Send on WhatsApp
          </a>
        )}
        {mailHref && (
          <a
            className={`${waHref ? "secondary-btn" : "primary-btn"} send-btn`}
            href={valid ? mailHref : undefined}
            role="button"
            tabIndex={0}
            onClick={(e) => guard(e) && setSent("your email app")}
          >
            Send by email
          </a>
        )}
        {!canSend && (
          <button
            type="button"
            className="primary-btn"
            onClick={(e) => guard(e) && setPreview(message())}
          >
            See what the salon gets
          </button>
        )}
      </div>

      {sent && (
        <p className="notice notice-ok" role="status">
          Your request opened in {sent}. Press Send there to finish.
          {hasPhoto ? " You can attach the saved image too." : ""}
        </p>
      )}
      {hasPhoto && !sent && (
        <p className="section-note">
          Tip:{" "}
          <button type="button" className="inline-link" onClick={onSaveImage}>
            save your try-on image
          </button>{" "}
          and attach it, so {SALON_NAME} sees the look on you.
        </p>
      )}
      {preview && (
        <div className="demo-preview">
          <div className="field-label">This message goes to the salon's WhatsApp or email:</div>
          <pre>{preview}</pre>
          <p className="section-note">Demo only: nothing was sent.</p>
        </div>
      )}
    </section>
  );
}
