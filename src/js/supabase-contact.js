import { supabase } from "./supabase-client.js";

const form = document.querySelector("#msgForm");

if (form) {
  const feedback = document.querySelector("#msgFeedback");
  const submitButton = form.querySelector('button[type="submit"]');
  const submitLabel = submitButton?.querySelector("span");
  const originalLabel = submitLabel?.textContent || "Send message";

  document.addEventListener("submit", async (event) => {
    if (event.target !== form) return;

    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();

    if (!form.reportValidity()) return;

    const name = form.elements.n.value.trim();
    const email = form.elements.e.value.trim();
    const message = form.elements.m.value.trim();

    if (!name || !email || !message) {
      if (feedback) feedback.textContent = "Please complete every field before sending.";
      return;
    }

    if (submitButton) submitButton.disabled = true;
    if (submitLabel) submitLabel.textContent = "Sending...";
    if (feedback) feedback.textContent = "Sending your message securely...";

    try {
      const { error } = await supabase
        .from("contact_messages")
        .insert([{ name, email, message, status: "new" }]);

      if (error) throw error;

      form.reset();
      form.querySelectorAll("input, textarea").forEach((field) => {
        field.dispatchEvent(new Event("input", { bubbles: true }));
      });
      if (feedback) feedback.textContent = "Your message has been sent. Thank you for reaching out.";
      if (submitLabel) submitLabel.textContent = "Message sent";
      document.dispatchEvent(new Event("gs:success"));

      window.setTimeout(() => {
        if (submitLabel) submitLabel.textContent = originalLabel;
      }, 2600);
    } catch (error) {
      console.error("Portfolio contact submission failed:", error);
      if (feedback) {
        feedback.textContent = "Your message could not be sent right now. Please try again in a moment.";
      }
      if (submitLabel) submitLabel.textContent = originalLabel;
    } finally {
      if (submitButton) submitButton.disabled = false;
    }
  }, true);
}
