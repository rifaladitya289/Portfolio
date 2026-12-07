import { supabase } from "./supabase-client.js";

const textValue = (value) => value == null ? "" : (typeof value === "string" ? value : String(value));
const setMeta = (selector, value) => {
  const element = document.querySelector(selector);
  if (element && value) element.setAttribute("content", value);
};

async function applySiteSettings() {
  try {
    const { data, error } = await supabase.from("site_settings").select("key,value");
    if (error) throw error;
    const settings = Object.fromEntries((data || []).map((row) => [row.key, textValue(row.value)]));

    if (settings.site_title) {
      document.title = settings.site_title;
      setMeta('meta[property="og:title"]', settings.site_title);
      setMeta('meta[name="twitter:title"]', settings.site_title);
    }
    if (settings.site_description) {
      setMeta('meta[name="description"]', settings.site_description);
      setMeta('meta[property="og:description"]', settings.site_description);
      setMeta('meta[name="twitter:description"]', settings.site_description);
    }
    if (settings.site_tagline) {
      const tagline = document.querySelector(".gs-intro-tagline");
      if (tagline) tagline.textContent = settings.site_tagline;
    }
    if (settings.instagram_url) {
      const link = document.querySelector('.contact-socials a[href*="instagram.com"]');
      if (link) link.href = settings.instagram_url;
    }
    if (settings.tiktok_url) {
      const link = document.querySelector('.contact-socials a[href*="tiktok.com"]');
      if (link) link.href = settings.tiktok_url;
    }
    if (settings.contact_email) {
      const socials = document.querySelector(".contact-socials");
      if (socials && !socials.querySelector("[data-site-email]")) {
        const link = document.createElement("a");
        link.dataset.siteEmail = "true";
        link.href = "mailto:" + settings.contact_email;
        const number = document.createElement("span");
        number.textContent = "03";
        const label = document.createElement("b");
        label.textContent = "Email";
        const arrow = document.createElement("i");
        arrow.textContent = "↗";
        link.append(number, label, arrow);
        socials.append(link);
      }
    }
    if (settings.footer_text) {
      const footer = document.querySelector("footer");
      if (footer) footer.textContent = settings.footer_text;
    }
  } catch (error) {
    console.warn("Portfolio settings could not be loaded.", error);
  }
}

applySiteSettings();
