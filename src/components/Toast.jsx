import React from "react";
import { formatINR } from "../data/menuData";
import { CheckIcon, CloseIcon } from "./Icons";

export default function Toast({ toast, onDismiss, onViewTray }) {
  if (!toast) return null;

  return (
    <div className="toast-host" role="status" aria-live="polite">
      <div className="toast-card">
        <span className="toast-badge" aria-hidden="true">
          <CheckIcon size={14} />
        </span>

        <div className="toast-body">
          <p className="toast-title">{toast.title}</p>
          <p className="toast-meta">
            {toast.itemName} · {formatINR(toast.price)}
            {toast.quantity > 1 ? ` × ${toast.quantity}` : ""}
          </p>
        </div>

        {onViewTray && toast.showTrayAction && (
          <button type="button" className="toast-action-btn" onClick={onViewTray}>
            Tray
          </button>
        )}

        <button
          type="button"
          className="toast-close-btn"
          onClick={onDismiss}
          aria-label="Dismiss notification"
        >
          <CloseIcon size={15} />
        </button>
      </div>
    </div>
  );
}
