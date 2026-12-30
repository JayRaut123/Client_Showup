import React, { useEffect, useState } from "react";
import { CloseIcon, CheckIcon } from "./Icons";
import TurnstileWidget from "./TurnstileWidget";
import {
  submitItemRatings,
  submitPrivateFeedback,
  trackAnalyticsEvent,
} from "../services/api";

const TURNSTILE_SITE_KEY = (
  import.meta.env.VITE_TURNSTILE_SITE_KEY || ""
).trim();

export default function ReviewModal({
  isOpen,
  onClose,
  cafe,
  session,
  onMarkedRated,
}) {
  const [starsByItem, setStarsByItem] = useState({});
  const [submittingRatings, setSubmittingRatings] = useState(false);
  const [ratingsSaved, setRatingsSaved] = useState(Boolean(session?.rated));
  const [ratingError, setRatingError] = useState("");

  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [feedbackText, setFeedbackText] = useState("");
  const [guestName, setGuestName] = useState("");
  const [submittingFeedback, setSubmittingFeedback] = useState(false);
  const [feedbackResult, setFeedbackResult] = useState(null);
  const [feedbackError, setFeedbackError] = useState("");
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileFailed, setTurnstileFailed] = useState(false);
  const [turnstileResetCount, setTurnstileResetCount] = useState(0);

  useEffect(() => {
    if (!isOpen) return;
    setRatingsSaved(Boolean(session?.rated));
    setRatingError("");
    setFeedbackError("");
    setTurnstileFailed(false);
    setTurnstileResetCount((c) => c + 1);
  }, [isOpen, session]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  if (!isOpen || !session) return null;

  const items = session.items || [];
  const selectedEntries = Object.entries(starsByItem)
    .filter(([, stars]) => stars >= 1 && stars <= 5)
    .map(([itemId, stars]) => ({ itemId, stars }));

  const handleSaveRatings = async () => {
    if (selectedEntries.length === 0) {
      setRatingError("Tap stars on at least one dish to submit.");
      return;
    }
    if (TURNSTILE_SITE_KEY && !turnstileToken && !turnstileFailed) {
      setRatingError("Please complete the human verification check below.");
      return;
    }
    setSubmittingRatings(true);
    setRatingError("");

    try {
      await submitItemRatings({
        cafeSlug: cafe.slug,
        sessionId: session.sessionId,
        ratings: selectedEntries,
        turnstileToken: turnstileToken || undefined,
      });
    } catch (err) {
      // Allow local confirmation when running static demo without backend,
      // but surface real conflict/validation errors from backend
      if (err.status && err.status !== 404 && err.status !== 500) {
        setRatingError(err.message);
        setSubmittingRatings(false);
        setTurnstileResetCount((c) => c + 1);
        return;
      }
    }

    setRatingsSaved(true);
    setSubmittingRatings(false);
    setTurnstileResetCount((c) => c + 1);
    onMarkedRated?.(selectedEntries);
  };

  const handleFeedbackSubmit = async (event) => {
    event.preventDefault();
    if (feedbackText.trim().length < 3) {
      setFeedbackError("Please write a short note before sending.");
      return;
    }
    if (TURNSTILE_SITE_KEY && !turnstileToken && !turnstileFailed) {
      setFeedbackError("Please complete the human verification check below.");
      return;
    }
    setSubmittingFeedback(true);
    setFeedbackError("");

    try {
      const res = await submitPrivateFeedback({
        cafeSlug: cafe.slug,
        sessionId: session.sessionId,
        guestName: guestName.trim() || undefined,
        message: feedbackText.trim(),
        turnstileToken: turnstileToken || undefined,
      });
      setFeedbackResult(res);
      setTurnstileResetCount((c) => c + 1);
    } catch (err) {
      if (err.status && err.status !== 404 && err.status !== 500) {
        setFeedbackError(err.message || "Submission rejected");
        setSubmittingFeedback(false);
        setTurnstileResetCount((c) => c + 1);
        return;
      }
      const cleanWa = (cafe.whatsappNumber || "").replace(/\D/g, "");
      setFeedbackResult({
        ok: true,
        whatsappUrl: cleanWa
          ? `https://wa.me/${cleanWa}?text=${encodeURIComponent(
              `Hi ${cafe.name} team — feedback from my visit:\n${feedbackText.trim()}`
            )}`
          : null,
      });
    } finally {
      setSubmittingFeedback(false);
    }
  };

  const googleReviewUrl = cafe.googlePlaceId
    ? `https://search.google.com/local/writereview?placeid=${encodeURIComponent(
        cafe.googlePlaceId
      )}`
    : null;

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div
        className="sheet-panel"
        role="dialog"
        aria-modal="true"
        aria-label="Rate your meal"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sheet-handle" aria-hidden="true" />

        <div className="sheet-header">
          <div>
            <p className="sheet-eyebrow">{cafe.name?.toUpperCase()}</p>
            <h2 className="sheet-title">How was your meal?</h2>
          </div>
          <button
            type="button"
            className="sheet-close-btn"
            onClick={onClose}
            aria-label="Close review modal"
          >
            <CloseIcon size={18} />
          </button>
        </div>

        <div className="sheet-content">
          {items.length > 0 && (
            <div className="review-items-box">
              {ratingsSaved ? (
                <div className="booking-confirmed-banner">
                  <span className="booking-check">
                    <CheckIcon size={14} />
                  </span>
                  <div>
                    <strong>Thank you for rating your dishes!</strong>
                    <p>Your dish-level feedback helps the kitchen directly.</p>
                  </div>
                </div>
              ) : (
                <>
                  <div className="review-items-list">
                    {items.map((item) => {
                      const currentStars = starsByItem[item.id] || 0;
                      return (
                        <div key={item.id} className="review-item-row">
                          <span className="review-item-name">{item.name}</span>
                          <div
                            className="review-stars"
                            role="group"
                            aria-label={`Rate ${item.name}`}
                          >
                            {[1, 2, 3, 4, 5].map((star) => (
                              <button
                                key={star}
                                type="button"
                                className={`review-star-btn ${
                                  star <= currentStars ? "is-lit" : ""
                                }`}
                                onClick={() =>
                                  setStarsByItem((prev) => ({
                                    ...prev,
                                    [item.id]: star,
                                  }))
                                }
                                aria-label={`${star} star${star > 1 ? "s" : ""}`}
                              >
                                ★
                              </button>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  {ratingError && (
                    <p className="form-error-text">{ratingError}</p>
                  )}
                  <button
                    type="button"
                    className="sheet-primary-btn"
                    disabled={submittingRatings}
                    onClick={handleSaveRatings}
                  >
                    {submittingRatings ? "Saving..." : "Submit Dish Ratings"}
                  </button>
                </>
              )}
            </div>
          )}

          <div className="review-funnel-section">
            <p className="review-funnel-note">
              Share your experience directly with the cafe or publicly on Google:
            </p>

            <div className="review-funnel-grid">
              <button
                type="button"
                className="review-route-btn"
                onClick={() => setFeedbackOpen((v) => !v)}
              >
                Share Private Feedback
              </button>

              {googleReviewUrl ? (
                <a
                  href={googleReviewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="review-route-btn review-route-btn--google"
                  onClick={() =>
                    trackAnalyticsEvent({
                      cafeSlug: cafe.slug,
                      eventType: "google_review_click",
                    })
                  }
                >
                  Leave a Google Review
                </a>
              ) : (
                <button
                  type="button"
                  className="review-route-btn review-route-btn--muted"
                  onClick={() =>
                    setFeedbackError(
                      "Google Place ID not configured in Cafe Admin yet."
                    )
                  }
                >
                  Leave a Google Review
                </button>
              )}
            </div>

            {!feedbackOpen && feedbackError && (
              <p className="form-error-text">{feedbackError}</p>
            )}

            {feedbackOpen && (
              <form className="booking-form" onSubmit={handleFeedbackSubmit}>
                {feedbackResult ? (
                  <div className="booking-confirmed-banner">
                    <span className="booking-check">
                      <CheckIcon size={14} />
                    </span>
                    <div>
                      <strong>Private feedback sent</strong>
                      {feedbackResult.whatsappUrl ? (
                        <p>
                          <a
                            href={feedbackResult.whatsappUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-link-btn"
                          >
                            Also send directly on WhatsApp →
                          </a>
                        </p>
                      ) : (
                        <p>Received by {cafe.name}.</p>
                      )}
                    </div>
                  </div>
                ) : (
                  <>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="Your name (optional)"
                      value={guestName}
                      onChange={(e) => setGuestName(e.target.value)}
                    />
                    <textarea
                      rows={3}
                      className="form-textarea"
                      placeholder="Tell the cafe team what stood out or could improve..."
                      value={feedbackText}
                      onChange={(e) => setFeedbackText(e.target.value)}
                    />
                    {feedbackError && (
                      <p className="form-error-text">{feedbackError}</p>
                    )}
                    <button
                      type="submit"
                      className="sheet-primary-btn"
                      disabled={submittingFeedback}
                    >
                      {submittingFeedback ? "Sending..." : "Send Private Note"}
                    </button>
                  </>
                )}
              </form>
            )}

            <TurnstileWidget
              siteKey={TURNSTILE_SITE_KEY}
              onTokenChange={setTurnstileToken}
              onLoadError={setTurnstileFailed}
              resetSignal={turnstileResetCount}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
