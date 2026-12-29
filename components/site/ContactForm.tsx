"use client";

import { useActionState, useEffect, useRef } from "react";
import { sendMessage, type ContactState } from "@/app/(site)/actions";

const initial: ContactState = { status: "idle", message: "" };

export default function ContactForm({ fallbackEmail }: { fallbackEmail: string | null }) {
  const [state, action, pending] = useActionState(sendMessage, initial);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.status === "success") formRef.current?.reset();
    if (state.status !== "idle") window.dispatchEvent(new CustomEvent("pixelfx:contact", { detail: state.status }));
  }, [state]);

  return (
    <form className="contact-form" ref={formRef} action={action}>
      <div className="hp-field" aria-hidden="true">
        <label>
          Website <input type="text" name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <div className="form__group">
        <input type="text" className="form__field" id="name" name="name" placeholder="Name" required maxLength={200} />
        <label className="form__label" htmlFor="name">Your Name</label>
      </div>
      <div className="form__group">
        <input type="email" className="form__field" id="email" name="email" placeholder="Email" required maxLength={320} />
        <label className="form__label" htmlFor="email">Your Email</label>
      </div>
      <div className="form__group">
        <input type="text" className="form__field" id="subject" name="subject" placeholder="Subject" maxLength={300} />
        <label className="form__label" htmlFor="subject">Subject</label>
      </div>
      <div className="form__group">
        <textarea
          className="form__field form__textarea"
          id="message"
          name="message"
          rows={5}
          placeholder="Message"
          required
          maxLength={5000}
        ></textarea>
        <label className="form__label" htmlFor="message">Your Message</label>
      </div>
      <button type="submit" className="uiverse-btn" disabled={pending}>
        <span>
          {pending ? (
            <>
              Sending... <i className="fas fa-spinner fa-spin"></i>
            </>
          ) : (
            "Send Message"
          )}
        </span>
        <div className="hoverEffect">
          <div></div>
        </div>
      </button>
      {state.status !== "idle" && (
        <div className={`form-message form-message--${state.status}`} role="status">
          {state.message}
          {state.status === "error" && fallbackEmail && (
            <>
              {" "}
              <a href={`mailto:${fallbackEmail}`}>{fallbackEmail}</a>
            </>
          )}
        </div>
      )}
    </form>
  );
}
