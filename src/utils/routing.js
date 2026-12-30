const DEFAULT_CAFE_SLUG =
  import.meta.env.VITE_DEFAULT_CAFE_SLUG || "the-third-spot";

function stripBasePrefix(pathname) {
  const base = import.meta.env.BASE_URL || "/";
  if (base !== "/" && pathname.startsWith(base.replace(/\/$/, ""))) {
    const stripped = pathname.slice(base.replace(/\/$/, "").length);
    return stripped || "/";
  }
  return pathname || "/";
}

export function parseAppRoute() {
  if (typeof window === "undefined") {
    return {
      view: "menu",
      cafeSlug: DEFAULT_CAFE_SLUG,
      tableLabel: null,
      isPreview: false,
    };
  }

  const cleanPath = stripBasePrefix(window.location.pathname);
  const params = new URLSearchParams(window.location.search);
  const rawTable = params.get("table");
  const tableLabel = rawTable ? rawTable.trim().slice(0, 24) : null;
  const isPreview = params.get("preview") === "admin";

  const adminMatch = cleanPath.match(/^\/admin\/([a-zA-Z0-9_-]+)\/?$/);
  if (adminMatch) {
    return { view: "admin", cafeSlug: adminMatch[1], tableLabel, isPreview };
  }

  if (cleanPath === "/admin" || cleanPath === "/admin/") {
    return { view: "admin", cafeSlug: DEFAULT_CAFE_SLUG, tableLabel, isPreview };
  }

  const menuMatch = cleanPath.match(/^\/menu\/([a-zA-Z0-9_-]+)\/?$/);
  if (menuMatch) {
    return { view: "menu", cafeSlug: menuMatch[1], tableLabel, isPreview };
  }

  return { view: "menu", cafeSlug: DEFAULT_CAFE_SLUG, tableLabel, isPreview };
}

export function navigateToPath(relativePath) {
  if (typeof window === "undefined") return;
  const base = (import.meta.env.BASE_URL || "/").replace(/\/$/, "");
  const normalized = relativePath.startsWith("/")
    ? relativePath
    : `/${relativePath}`;
  const fullPath = `${base}${normalized}`;
  window.history.pushState({}, "", fullPath);
  window.dispatchEvent(new PopStateEvent("popstate"));
}
