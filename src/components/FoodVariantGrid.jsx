import React from "react";
import FoodVariantCard from "./FoodVariantCard";

export default function FoodVariantGrid({
  sectionLabel,
  items,
  categoryPoster,
  selectedItemId,
  chefSpecialId,
  onSelectItem,
}) {
  return (
    <section className="variants-section" aria-label={sectionLabel}>
      <p className="section-eyebrow">{sectionLabel}</p>
      <div className="variants-grid">
        {items.map((item) => (
          <FoodVariantCard
            key={item.id}
            item={item}
            fallbackImage={categoryPoster}
            isSelected={item.id === selectedItemId}
            isChefSpecial={item.id === chefSpecialId}
            onSelect={onSelectItem}
          />
        ))}
      </div>
    </section>
  );
}
