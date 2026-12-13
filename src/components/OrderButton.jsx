import React from "react";
import { AccentRays, CartIcon, ChevronRightIcon } from "./Icons";

export default function OrderButton({ selectedItem, onOrder }) {
  if (!selectedItem) return null;

  return (
    <div className="order-cta-wrap">
      <AccentRays side="left" />
      <button
        type="button"
        className="order-cta-btn"
        onClick={() => onOrder(selectedItem)}
        aria-label={`Add ${selectedItem.name} to tray`}
      >
        <span className="order-cta-icon">
          <CartIcon size={19} />
        </span>
        <span className="order-cta-text">
          <span className="order-cta-prefix">Add to Tray —&nbsp;</span>
          <span className="order-cta-dish">{selectedItem.name}</span>
        </span>
        <span className="order-cta-arrow">
          <ChevronRightIcon size={17} />
        </span>
      </button>
      <AccentRays side="right" />
    </div>
  );
}
