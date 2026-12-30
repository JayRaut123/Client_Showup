import React, { useEffect, useRef, useState } from "react";
import { AccentRays, CartIcon, ChevronRightIcon } from "./Icons";

export default function OrderButton({ selectedItem, onOrder }) {
  const [isUpdating, setIsUpdating] = useState(false);
  const prevIdRef = useRef(selectedItem?.id);

  useEffect(() => {
    if (!selectedItem?.id || prevIdRef.current === selectedItem.id) {
      prevIdRef.current = selectedItem?.id;
      return undefined;
    }
    prevIdRef.current = selectedItem.id;
    setIsUpdating(true);
    const t = setTimeout(() => setIsUpdating(false), 220);
    return () => clearTimeout(t);
  }, [selectedItem?.id]);

  if (!selectedItem) return null;

  return (
    <div className="order-cta-wrap">
      <AccentRays side="left" />
      <button
        type="button"
        className={`order-cta-btn ${isUpdating ? "is-updating" : ""}`}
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
