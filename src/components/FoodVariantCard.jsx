import React, { useState } from "react";
import { FALLBACK_FOOD_IMAGE, formatINR } from "../data/menuData";
import { CheckIcon, SparkStarIcon } from "./Icons";

export default function FoodVariantCard({
  item,
  fallbackImage,
  isSelected,
  isChefSpecial = false,
  onSelect,
}) {
  const [imgSrc, setImgSrc] = useState(
    item.image || fallbackImage || FALLBACK_FOOD_IMAGE
  );

  return (
    <button
      type="button"
      className={`variant-card ${isSelected ? "is-selected" : ""} ${
        isChefSpecial ? "is-chef-special" : ""
      }`}
      onClick={() => onSelect(item.id)}
      aria-pressed={isSelected}
    >
      {isChefSpecial && (
        <div className="chef-special-badge-row">
          <span className="chef-special-badge">
            <SparkStarIcon size={10} className="chef-special-star" />
            <span>CHEF&apos;S SPECIAL</span>
          </span>
        </div>
      )}

      <div className="variant-card-top">
        <div className="variant-thumb-wrap">
          <img
            src={imgSrc}
            alt={item.name}
            className="variant-thumb"
            onError={() => {
              if (imgSrc !== FALLBACK_FOOD_IMAGE) {
                setImgSrc(FALLBACK_FOOD_IMAGE);
              }
            }}
          />
        </div>

        <div className="variant-price-row">
          <span className="variant-price">{formatINR(item.price)}</span>
          <span
            className={`variant-check ${isSelected ? "is-selected" : ""}`}
            aria-hidden="true"
          >
            {isSelected ? <CheckIcon size={11} /> : null}
          </span>
        </div>
      </div>

      <h3 className="variant-name">{item.name}</h3>
      <p className="variant-desc">{item.description}</p>
    </button>
  );
}
