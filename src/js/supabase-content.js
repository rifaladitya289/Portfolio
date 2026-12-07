import { supabase } from "./supabase-client.js";

async function loadPublishedPortfolioItems() {
  const { data, error } = await supabase
    .from("portfolio_items")
    .select("category, title, summary, detail_url, metadata, sort_order, created_at")
    .eq("is_published", true)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  if (error) {
    console.error("Could not load published portfolio items:", error);
    return;
  }

  const grouped = {
    projects: [],
    designs: [],
    showcase: []
  };

  for (const item of data || []) {
    if (!grouped[item.category]) continue;
    grouped[item.category].push({
      title: item.title,
      meta: item.metadata?.meta || "SELECTED WORK",
      desc: item.summary || "",
      href: item.detail_url || "",
      kind: "available"
    });
  }

  window.portfolioItemsByCategory = grouped;
  window.portfolioItemsLoaded = true;
  document.dispatchEvent(new Event("portfolio:items-loaded"));
}

loadPublishedPortfolioItems();
