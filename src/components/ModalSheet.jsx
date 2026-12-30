import React, { useEffect, useState } from "react";
import { formatINR } from "../data/menuData";
import { CheckIcon, CloseIcon, VolumeOffIcon, VolumeOnIcon } from "./Icons";

export default function ModalSheet({
  activeModal,
  onClose,
  categories,
  activeCategoryIndex,
  onJumpToDish,
  cartItems,
  onUpdateQuantity,
  onClearCart,
  onShowOrderSheet,
  activeSession,
  onOpenReview,
  bookmarkedCategories,
  reservation,
  onSubmitReservation,
  bookingEnabled = true,
  soundEnabled,
  onToggleSound,
}) {
  const [guestCount, setGuestCount] = useState(reservation?.guests || 2);
  const [date, setDate] = useState(reservation?.date || "2026-12-10");
  const [timeSlot, setTimeSlot] = useState(reservation?.time || "7:30 PM");
  const [guestName, setGuestName] = useState(reservation?.name || "");
  const [seating, setSeating] = useState(reservation?.seating || "Chef's Counter");

  useEffect(() => {
    if (!activeModal) return undefined;
    const handleKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [activeModal, onClose]);

  if (!activeModal) return null;

  const subtotal = cartItems.reduce(
    (sum, entry) => sum + entry.price * entry.quantity,
    0
  );

  const bookmarkedList = categories.filter(
    (cat) => bookmarkedCategories[cat.id]
  );

  const handleBookingSubmit = (event) => {
    event.preventDefault();
    onSubmitReservation({
      guests: guestCount,
      date,
      time: timeSlot,
      name: guestName.trim() || "Guest",
      seating,
    });
  };

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div
        className="sheet-panel"
        role="dialog"
        aria-modal="true"
        aria-label={activeModal}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sheet-handle" aria-hidden="true" />

        <div className="sheet-header">
          <div>
            <p className="sheet-eyebrow">ONE4ALL EXPERIENCE</p>
            <h2 className="sheet-title">
              {activeModal === "menu" && "Full Cookbook Index"}
              {activeModal === "book" && "Book a Table"}
              {activeModal === "account" && "Your Table & Tray"}
              {activeModal === "about" && "Stop Paying the Wait Tax"}
              {activeModal === "contact" && "Visit & Kitchen Hours"}
            </h2>
          </div>

          <button
            type="button"
            className="sheet-close-btn"
            onClick={onClose}
            aria-label="Close panel"
          >
            <CloseIcon size={18} />
          </button>
        </div>

        <div className="sheet-content">
          {activeModal === "menu" && (
            <div className="menu-index-list">
              {categories.map((cat, idx) => (
                <div
                  key={cat.id}
                  className={`menu-index-group ${
                    idx === activeCategoryIndex ? "is-current" : ""
                  }`}
                >
                  <div className="menu-index-head">
                    <span className="menu-index-num">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <h3 className="menu-index-cat">{cat.name}</h3>
                    <button
                      type="button"
                      className="menu-index-open"
                      onClick={() => {
                        onJumpToDish(idx);
                        onClose();
                      }}
                    >
                      Open Page
                    </button>
                  </div>
                  <div className="menu-index-items">
                    {cat.items.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        className="menu-index-row"
                        onClick={() => {
                          onJumpToDish(idx, item.id);
                          onClose();
                        }}
                      >
                        <span className="menu-index-name">{item.name}</span>
                        <span className="menu-index-price">
                          {formatINR(item.price)}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeModal === "book" && (
            <form className="booking-form" onSubmit={handleBookingSubmit}>
              {reservation && (
                <div className="booking-confirmed-banner">
                  <span className="booking-check">
                    <CheckIcon size={14} />
                  </span>
                  <div>
                    <strong>Table Reserved (Preview)</strong>
                    <p>
                      {reservation.guests} guests · {reservation.date} at{" "}
                      {reservation.time} ({reservation.seating})
                    </p>
                  </div>
                </div>
              )}

              <div className="form-field">
                <label className="form-label" htmlFor="guest-name">
                  Name for reservation
                </label>
                <input
                  id="guest-name"
                  type="text"
                  className="form-input"
                  placeholder="Enter your name"
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                />
              </div>

              <div className="form-row-2">
                <div className="form-field">
                  <label className="form-label" htmlFor="guest-date">
                    Date
                  </label>
                  <input
                    id="guest-date"
                    type="date"
                    className="form-input"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                  />
                </div>
                <div className="form-field">
                  <label className="form-label">Guests</label>
                  <div className="pill-choice-row">
                    {[2, 4, 6].map((n) => (
                      <button
                        key={n}
                        type="button"
                        className={`pill-choice ${
                          guestCount === n ? "is-active" : ""
                        }`}
                        onClick={() => setGuestCount(n)}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="form-field">
                <label className="form-label">Preferred Time</label>
                <div className="pill-choice-row">
                  {["6:30 PM", "7:30 PM", "8:45 PM", "9:30 PM"].map((slot) => (
                    <button
                      key={slot}
                      type="button"
                      className={`pill-choice ${
                        timeSlot === slot ? "is-active" : ""
                      }`}
                      onClick={() => setTimeSlot(slot)}
                    >
                      {slot}
                    </button>
                  ))}
                </div>
              </div>

              <div className="form-field">
                <label className="form-label">Seating</label>
                <div className="pill-choice-row">
                  {["Chef's Counter", "Courtyard", "Main Dining"].map((zone) => (
                    <button
                      key={zone}
                      type="button"
                      className={`pill-choice ${
                        seating === zone ? "is-active" : ""
                      }`}
                      onClick={() => setSeating(zone)}
                    >
                      {zone}
                    </button>
                  ))}
                </div>
              </div>

              <button type="submit" className="sheet-primary-btn">
                Confirm Table Preview
              </button>
              <p className="sheet-footnote">
                {bookingEnabled
                  ? "Saves table reservation to the cafe database."
                  : "Table booking backend coming soon — walk right in and scan at your table."}
              </p>
            </form>
          )}

          {activeModal === "account" && (
            <div className="account-panel">
              <div className="account-section">
                <div className="account-section-head">
                  <h3>Selected Dining Tray</h3>
                  {cartItems.length > 0 && (
                    <button
                      type="button"
                      className="text-link-btn"
                      onClick={onClearCart}
                    >
                      Clear
                    </button>
                  )}
                </div>

                {cartItems.length === 0 ? (
                  <p className="empty-state-copy">
                    Your tray is empty. Select a dish inside the cookbook and tap
                    Add to Tray to build your Table Order Sheet.
                  </p>
                ) : (
                  <div className="tray-list">
                    {cartItems.map((entry) => (
                      <div key={entry.id} className="tray-row">
                        <div>
                          <p className="tray-name">{entry.name}</p>
                          <p className="tray-unit">{formatINR(entry.price)} each</p>
                        </div>
                        <div className="tray-qty">
                          <button
                            type="button"
                            onClick={() => onUpdateQuantity(entry.id, -1)}
                            aria-label={`Decrease ${entry.name} quantity`}
                          >
                            −
                          </button>
                          <span>{entry.quantity}</span>
                          <button
                            type="button"
                            onClick={() => onUpdateQuantity(entry.id, 1)}
                            aria-label={`Increase ${entry.name} quantity`}
                          >
                            +
                          </button>
                        </div>
                      </div>
                    ))}
                    <div className="tray-subtotal">
                      <span>Estimated Total</span>
                      <strong>{formatINR(subtotal)}</strong>
                    </div>
                    <button
                      type="button"
                      className="sheet-primary-btn"
                      onClick={onShowOrderSheet}
                    >
                      Show to Staff (Order Sheet)
                    </button>
                    <p className="sheet-footnote">
                      Show your order sheet at the counter and pay as usual.
                    </p>
                  </div>
                )}

                {activeSession && !activeSession.rated && (
                  <div className="tray-rate-box">
                    <button
                      type="button"
                      className="review-route-btn review-route-btn--google"
                      onClick={() => {
                        onClose();
                        onOpenReview();
                      }}
                    >
                      Rate the items (#{activeSession.shortCode})
                    </button>
                  </div>
                )}
              </div>

              <div className="account-section">
                <h3>Bookmarked Chapters</h3>
                {bookmarkedList.length === 0 ? (
                  <p className="empty-state-copy">
                    Tap the bookmark ribbon on any cookbook page to save your favourite chapters.
                  </p>
                ) : (
                  <div className="bookmark-chips">
                    {bookmarkedList.map((cat) => {
                      const idx = categories.findIndex((c) => c.id === cat.id);
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          className="pill-choice is-active"
                          onClick={() => {
                            onJumpToDish(idx);
                            onClose();
                          }}
                        >
                          {cat.name}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="account-section">
                <h3>Cookbook Preferences</h3>
                <div className="drawer-sound-row drawer-sound-row--sheet">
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
                        {soundEnabled
                          ? "Subtle paper flip plays on page turns"
                          : "Page-turn sound is muted"}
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
              </div>
            </div>
          )}

          {activeModal === "about" && (
            <div className="editorial-sheet-copy">
              <p>
                One4All was created to eliminate the hidden wait tax in modern dining.
                Browse every dish like turning the pages of our kitchen&apos;s personal
                cookbook, pick your exact plate, and send it straight to the pass.
              </p>
              <p>
                Five curated chapters — Noodles, Stone-Baked Pizza, Hand-Rolled Pasta,
                Brioche Burgers, and Warm Desserts — crafted fresh to order.
              </p>
            </div>
          )}

          {activeModal === "contact" && (
            <div className="editorial-sheet-copy">
              <p>
                <strong>Kitchen Hours:</strong> Daily, 11:30 AM – 11:30 PM
              </p>
              <p>
                <strong>Address:</strong> 14 Culinary Lane, Indiranagar, Bengaluru
              </p>
              <p>
                <strong>Concierge:</strong> hello@one4all.dining · +91 80 4123 0014
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
