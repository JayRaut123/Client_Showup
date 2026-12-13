import React, { useEffect } from "react";
import {
  SparkStarIcon,
  HamburgerIcon,
  CloseIcon,
  VolumeOnIcon,
  VolumeOffIcon,
} from "./Icons";

const DRAWER_LINKS = [
  { id: "home", label: "Home", subtitle: "Open the digital cookbook" },
  { id: "menu", label: "Explore Menu", subtitle: "Browse all 5 culinary chapters" },
  { id: "book", label: "Book a Table", subtitle: "Reserve your table without wait tax" },
  { id: "about", label: "About One4All", subtitle: "Our craft & zero-wait philosophy" },
  { id: "contact", label: "Contact", subtitle: "Kitchen hours, location & support" },
];

export default function Header({
  isDrawerOpen,
  onToggleDrawer,
  onCloseDrawer,
  onNavigate,
  cartCount,
  onOpenCart,
  soundEnabled,
  onToggleSound,
}) {
  useEffect(() => {
    if (!isDrawerOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        onCloseDrawer();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isDrawerOpen, onCloseDrawer]);

  return (
    <>
      <header className="brand-header">
        <button
          type="button"
          className="brand-identity"
          onClick={() => onNavigate("home")}
          aria-label="One4All Home"
        >
          <span className="brand-badge">
            <SparkStarIcon size={22} />
          </span>
          <span className="brand-copy">
            <span className="brand-name">One4All</span>
            <span className="brand-tagline">Stop paying the wait tax.</span>
          </span>
        </button>

        <div className="header-actions">
          {cartCount > 0 && (
            <button
              type="button"
              className="header-tray-pill"
              onClick={onOpenCart}
              aria-label={`View dining tray with ${cartCount} items`}
            >
              <span>Tray</span>
              <span className="header-tray-count">{cartCount}</span>
            </button>
          )}

          <button
            type="button"
            className="hamburger-btn"
            onClick={onToggleDrawer}
            aria-label={isDrawerOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={isDrawerOpen}
            aria-controls="one4all-nav-drawer"
          >
            {isDrawerOpen ? <CloseIcon size={20} /> : <HamburgerIcon size={20} />}
          </button>
        </div>
      </header>

      <div
        className={`drawer-backdrop ${isDrawerOpen ? "is-open" : ""}`}
        onClick={onCloseDrawer}
        aria-hidden={!isDrawerOpen}
      />

      <aside
        id="one4all-nav-drawer"
        className={`nav-drawer ${isDrawerOpen ? "is-open" : ""}`}
        aria-hidden={!isDrawerOpen}
        aria-label="Main navigation"
      >
        <div className="nav-drawer-header">
          <div className="nav-drawer-brand">
            <span className="brand-badge brand-badge--sm">
              <SparkStarIcon size={16} />
            </span>
            <div>
              <p className="nav-drawer-title">One4All</p>
              <p className="nav-drawer-subtitle">Stop paying the wait tax.</p>
            </div>
          </div>
          <button
            type="button"
            className="drawer-close-btn"
            onClick={onCloseDrawer}
            aria-label="Close navigation menu"
          >
            <CloseIcon size={18} />
          </button>
        </div>

        <nav className="nav-drawer-list">
          {DRAWER_LINKS.map((link, idx) => (
            <button
              key={link.id}
              type="button"
              className="nav-drawer-item"
              onClick={() => {
                onNavigate(link.id);
                onCloseDrawer();
              }}
            >
              <span className="nav-drawer-index">
                {String(idx + 1).padStart(2, "0")}
              </span>
              <span className="nav-drawer-text">
                <span className="nav-drawer-label">{link.label}</span>
                <span className="nav-drawer-desc">{link.subtitle}</span>
              </span>
            </button>
          ))}
        </nav>

        <div className="nav-drawer-footer">
          <div className="drawer-sound-row">
            <div className="drawer-sound-copy">
              <span className="drawer-sound-icon" aria-hidden="true">
                {soundEnabled ? (
                  <VolumeOnIcon size={16} />
                ) : (
                  <VolumeOffIcon size={16} />
                )}
              </span>
              <div>
                <p className="drawer-sound-title">Page-Turn Sound</p>
                <p className="drawer-sound-desc">
                  {soundEnabled ? "Subtle paper flip on" : "Muted"}
                </p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={soundEnabled}
              aria-label="Toggle page-turn sound effect"
              className={`sound-switch ${soundEnabled ? "is-on" : ""}`}
              onClick={onToggleSound}
            >
              <span className="sound-switch-thumb" />
            </button>
          </div>

          <p className="nav-drawer-hours">Open Daily · 11:30 AM – 11:30 PM</p>
          <p className="nav-drawer-note">
            Freshly cooked to order. Zero table-side waiting fee.
          </p>
        </div>
      </aside>
    </>
  );
}
