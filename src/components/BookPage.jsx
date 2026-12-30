import React from "react";
import { BookmarkIcon } from "./Icons";
import FoodVideo from "./FoodVideo";
import FoodVariantGrid from "./FoodVariantGrid";
import NutritionPanel from "./NutritionPanel";

export default function BookPage({
  category,
  selectedItemId,
  onSelectItem,
  chefSpecialId,
  isBookmarked,
  onToggleBookmark,
  showNutrition = true,
  isActive,
}) {
  const selectedItem = selectedItemId
    ? category.items.find((item) => item.id === selectedItemId) || null
    : null;

  return (
    <article className="book-page-content" aria-label={`${category.name} page`}>
      <div className="page-header-row">
        <div className="page-title-block">
          <h1 className="page-category-title">{category.name}</h1>
          {category.italicSubtitle && (
            <p className="page-category-subtitle">{category.italicSubtitle}</p>
          )}
        </div>

        <button
          type="button"
          className={`bookmark-btn ${isBookmarked ? "is-bookmarked" : ""}`}
          onClick={() => onToggleBookmark(category.id)}
          aria-pressed={isBookmarked}
          aria-label={
            isBookmarked
              ? `Remove ${category.name} bookmark`
              : `Bookmark ${category.name} chapter`
          }
          title={isBookmarked ? "Bookmarked" : "Bookmark this chapter"}
        >
          <BookmarkIcon filled={isBookmarked} size={18} />
        </button>
      </div>

      <p className="page-editorial-desc">{category.description}</p>

      <FoodVideo
        categoryId={category.id}
        categoryName={category.name}
        videoUrl={category.videoUrl}
        poster={category.poster}
        durationLabel={category.videoDurationLabel}
        isActive={isActive}
      />

      <FoodVariantGrid
        sectionLabel={category.sectionLabel}
        items={category.items}
        categoryPoster={category.poster}
        selectedItemId={selectedItem?.id}
        chefSpecialId={chefSpecialId}
        onSelectItem={(itemId) => onSelectItem(category.id, itemId)}
      />

      {showNutrition && <NutritionPanel item={selectedItem} />}
    </article>
  );
}
