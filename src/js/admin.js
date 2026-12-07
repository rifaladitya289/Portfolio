import { supabase } from "./supabase-client.js";

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const loginView = $("#loginView");
const adminApp = $("#adminApp");
const loginForm = $("#adminLoginForm");
const loginFeedback = $("#loginFeedback");
const appFeedback = $("#appFeedback");
const itemForm = $("#itemForm");
let editingId = null;
let items = [];

function escapeHTML(value = "") {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}
function showFeedback(target, message, kind = "") {
  target.textContent = message;
  target.className = "feedback" + (kind ? " " + kind : "");
}
function showLogin(message = "") {
  adminApp.hidden = true;
  loginView.hidden = false;
  if (message) showFeedback(loginFeedback, message, "error");
}
function showDashboard(user) {
  loginView.hidden = true;
  adminApp.hidden = false;
  $("#adminIdentity").textContent = user.email || "Admin";
}
async function requireAdmin(session) {
  if (!session?.user) return false;
  const { data, error } = await supabase.auth.getUser();
  if (error || !data?.user || data.user.app_metadata?.role !== "admin") return false;
  showDashboard(data.user);
  await refreshDashboard();
  return true;
}

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const email = $("#adminEmail").value.trim();
  const password = $("#adminPassword").value;
  const button = $('button[type="submit"]', loginForm);
  button.disabled = true;
  showFeedback(loginFeedback, "Checking your admin access...");
  try {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    const allowed = await requireAdmin(data.session);
    if (!allowed) {
      await supabase.auth.signOut();
      showLogin("This account does not have administrator access.");
    }
  } catch (error) {
    showFeedback(loginFeedback, error.message || "Sign-in failed. Please try again.", "error");
  } finally {
    button.disabled = false;
  }
});

$("#signOutButton").addEventListener("click", async () => {
  await supabase.auth.signOut();
  showLogin("You have signed out.");
});
supabase.auth.onAuthStateChange(async (event, session) => {
  if (event === "SIGNED_OUT") showLogin();
});

$$(".admin-tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    $$(".admin-tab").forEach((button) => button.setAttribute("aria-selected", String(button === tab)));
    $$(".admin-panel").forEach((panel) => panel.classList.toggle("active", panel.id === tab.dataset.panel));
  });
});

function resetItemForm() {
  editingId = null;
  itemForm.reset();
  $("#itemFormTitle").textContent = "Add portfolio item";
  $("#itemSaveButton").textContent = "Save item";
  $("#itemPublished").checked = false;
}
$("#itemCancelButton").addEventListener("click", resetItemForm);
$("#newItemButton").addEventListener("click", () => {
  resetItemForm();
  $("#itemEditor").scrollIntoView({ behavior: "smooth", block: "start" });
});

function renderItems() {
  const list = $("#itemList");
  if (!items.length) {
    list.innerHTML = '<div class="empty">No portfolio items found.</div>';
    return;
  }
  list.innerHTML = items.map((item) => `
    <article class="item-row">
      <div>
        <strong>${escapeHTML(item.title)}</strong>
        <small>${escapeHTML(item.category)} · /${escapeHTML(item.slug)}</small>
        <span class="pill ${item.is_published ? "live" : ""}">${item.is_published ? "Published" : "Draft"}</span>
      </div>
      <div class="row-actions">
        <button class="mini-button" type="button" data-edit-item="${item.id}">Edit</button>
        <button class="mini-button" type="button" data-toggle-publish="${item.id}">${item.is_published ? "Unpublish" : "Publish"}</button>
        <button class="mini-button danger" type="button" data-delete-item="${item.id}">Delete</button>
      </div>
    </article>`).join("");
}
async function loadItems() {
  const { data, error } = await supabase.from("portfolio_items")
    .select("id,category,title,slug,summary,description,thumbnail_url,detail_url,sort_order,is_published,metadata")
    .order("sort_order", { ascending: true });
  if (error) throw error;
  items = data || [];
  renderItems();
  $("#statItems").textContent = String(items.length);
}
itemForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = $("#itemSaveButton");
  button.disabled = true;
  const payload = {
    category: $("#itemCategory").value,
    title: $("#itemTitle").value.trim(),
    slug: $("#itemSlug").value.trim().toLowerCase(),
    summary: $("#itemSummary").value.trim(),
    description: $("#itemDescription").value.trim(),
    thumbnail_url: $("#itemThumbnail").value.trim() || null,
    detail_url: $("#itemDetail").value.trim() || null,
    sort_order: Number($("#itemOrder").value || 0),
    is_published: $("#itemPublished").checked,
    metadata: { meta: $("#itemMeta").value.trim() }
  };
  try {
    const query = editingId
      ? supabase.from("portfolio_items").update(payload).eq("id", editingId)
      : supabase.from("portfolio_items").insert(payload);
    const { error } = await query;
    if (error) throw error;
    resetItemForm();
    await loadItems();
    showFeedback(appFeedback, "Portfolio item saved.", "success");
  } catch (error) {
    showFeedback(appFeedback, error.message || "Could not save item.", "error");
  } finally {
    button.disabled = false;
  }
});
$("#itemList").addEventListener("click", async (event) => {
  const editButton = event.target.closest("[data-edit-item]");
  const publishButton = event.target.closest("[data-toggle-publish]");
  const deleteButton = event.target.closest("[data-delete-item]");
  if (publishButton) {
    const item = items.find((entry) => entry.id === publishButton.dataset.togglePublish);
    if (!item) return;
    publishButton.disabled = true;
    try {
      const { error } = await supabase.from("portfolio_items")
        .update({ is_published: !item.is_published }).eq("id", item.id);
      if (error) throw error;
      await loadItems();
      showFeedback(appFeedback, item.is_published ? "Item unpublished." : "Item published.", "success");
    } catch (error) {
      showFeedback(appFeedback, error.message || "Could not change publish status.", "error");
      publishButton.disabled = false;
    }
  }
  if (editButton) {
    const item = items.find((entry) => entry.id === editButton.dataset.editItem);
    if (!item) return;
    editingId = item.id;
    $("#itemCategory").value = item.category;
    $("#itemTitle").value = item.title;
    $("#itemSlug").value = item.slug;
    $("#itemSummary").value = item.summary || "";
    $("#itemDescription").value = item.description || "";
    $("#itemThumbnail").value = item.thumbnail_url || "";
    $("#itemDetail").value = item.detail_url || "";
    $("#itemOrder").value = item.sort_order ?? 0;
    $("#itemMeta").value = item.metadata?.meta || "";
    $("#itemPublished").checked = item.is_published;
    $("#itemFormTitle").textContent = "Edit portfolio item";
    $("#itemSaveButton").textContent = "Update item";
    itemForm.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  if (deleteButton) {
    const item = items.find((entry) => entry.id === deleteButton.dataset.deleteItem);
    if (!item || !window.confirm(`Delete "${item.title}"? This cannot be undone.`)) return;
    deleteButton.disabled = true;
    try {
      const { error } = await supabase.from("portfolio_items").delete().eq("id", item.id);
      if (error) throw error;
      await loadItems();
      showFeedback(appFeedback, "Item deleted.", "success");
    } catch (error) {
      showFeedback(appFeedback, error.message || "Could not delete item.", "error");
      deleteButton.disabled = false;
    }
  }
});

let messages = [];
function renderMessages() {
  const list = $("#messageList");
  if (!messages.length) {
    list.innerHTML = '<div class="empty">No contact messages yet.</div>';
    return;
  }
  list.innerHTML = messages.map((message) => `
    <article class="message-row">
      <div style="width:100%">
        <strong>${escapeHTML(message.name)} <span class="pill">${escapeHTML(message.status)}</span></strong>
        <small>${escapeHTML(message.email)} · ${new Date(message.created_at).toLocaleString()}</small>
        ${message.subject ? `<p class="message-body"><strong>Subject:</strong> ${escapeHTML(message.subject)}</p>` : ""}
        <p class="message-body">${escapeHTML(message.message)}</p>
        <div class="row-actions" style="margin-top:12px">
          <a class="mini-button" href="mailto:${encodeURIComponent(message.email)}?subject=${encodeURIComponent("Portfolio contact reply")}">Reply by email</a>
          ${["new","read","replied","archived"].map(status => `<button class="mini-button" type="button" data-message-status="${status}" data-message-id="${message.id}">${status}</button>`).join("")}
        </div>
      </div>
    </article>`).join("");
}
async function loadMessages() {
  const { data, error } = await supabase.from("contact_messages")
    .select("id,name,email,subject,message,status,created_at")
    .order("created_at", { ascending: false });
  if (error) throw error;
  messages = data || [];
  renderMessages();
  $("#statMessages").textContent = String(messages.length);
  $("#statNew").textContent = String(messages.filter((message) => message.status === "new").length);
}
$("#messageList").addEventListener("click", async (event) => {
  const button = event.target.closest("[data-message-status]");
  if (!button) return;
  button.disabled = true;
  try {
    const { error } = await supabase.from("contact_messages")
      .update({ status: button.dataset.messageStatus })
      .eq("id", button.dataset.messageId);
    if (error) throw error;
    await loadMessages();
    showFeedback(appFeedback, "Message status updated.", "success");
  } catch (error) {
    showFeedback(appFeedback, error.message || "Could not update message status.", "error");
    button.disabled = false;
  }
});
const settingDescriptions = {
  site_title: "Public website title",
  site_tagline: "Short website tagline",
  site_description: "Public website description",
  contact_email: "Public contact email",
  instagram_url: "Instagram profile URL",
  tiktok_url: "TikTok profile URL",
  footer_text: "Public footer note"
};

async function loadSettings() {
  const { data, error } = await supabase.from("site_settings")
    .select("key,value,description").order("key", { ascending: true });
  if (error) throw error;
  const saved = new Map((data || []).map((entry) => [entry.key, entry.value]));
  $("[data-setting-key]").forEach((field) => {
    const value = saved.get(field.dataset.settingKey);
    field.value = value == null ? "" : (typeof value === "string" ? value : JSON.stringify(value));
  });
}
$("#settingsForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = $("#saveSettingsButton");
  const feedback = $("#settingsFeedback");
  button.disabled = true;
  showFeedback(feedback, "Saving website settings...");
  try {
    for (const field of $("[data-setting-key]", $("#settingsForm"))) {
      const key = field.dataset.settingKey;
      const { error } = await supabase.from("site_settings").upsert({
        key,
        value: field.value.trim(),
        description: settingDescriptions[key] || "Public website setting",
        updated_at: new Date().toISOString()
      }, { onConflict: "key" });
      if (error) throw error;
    }
    showFeedback(feedback, "Website settings saved to Supabase.", "success");
  } catch (error) {
    showFeedback(feedback, error.message || "Could not save website settings.", "error");
  } finally {
    button.disabled = false;
  }
});

async function refreshDashboard() {
  try {
    await Promise.all([loadItems(), loadMessages(), loadSettings()]);
    showFeedback(appFeedback, "Dashboard connected to Supabase.", "success");
  } catch (error) {
    showFeedback(appFeedback, error.message || "Could not load dashboard data.", "error");
  }
}

const { data: sessionData } = await supabase.auth.getSession();
if (sessionData.session) {
  const allowed = await requireAdmin(sessionData.session);
  if (!allowed) {
    await supabase.auth.signOut();
    showLogin("This account does not have administrator access.");
  }
}
