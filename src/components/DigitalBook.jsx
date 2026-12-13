import React, { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeftIcon, ChevronRightIcon } from "./Icons";
import BookPage from "./BookPage";
import { playPageTurnSound, preloadPageTurnSound } from "../utils/pageTurnSound";

const TURN_DURATION_MS = 480;

export default function DigitalBook({
  categories,
  activeIndex,
  onChangeCategory,
  selectedItemsByCategory,
  onSelectItem,
  chefSpecialId,
  bookmarkedCategories,
  onToggleBookmark,
  soundEnabled = true,
}) {
  const [turnState, setTurnState] = useState({
    isTurning: false,
    direction: null,
    outgoingCategory: null,
    key: 0,
  });
  const [dragOffset, setDragOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const isTurningRef = useRef(false);
  const turnTimeoutRef = useRef(null);
  const gestureRef = useRef({
    active: false,
    mode: null, // null | 'horizontal' | 'vertical'
    startX: 0,
    startY: 0,
    startTime: 0,
    dx: 0,
  });
  const suppressClickRef = useRef(false);

  const totalPages = categories.length;
  const activeCategory = categories[activeIndex];
  const isFirst = activeIndex === 0;
  const isLast = activeIndex === totalPages - 1;

  useEffect(() => {
    preloadPageTurnSound();
    return () => {
      if (turnTimeoutRef.current) {
        clearTimeout(turnTimeoutRef.current);
      }
    };
  }, []);

  const triggerTurn = useCallback(
    (targetIndex) => {
      if (
        targetIndex < 0 ||
        targetIndex >= totalPages ||
        targetIndex === activeIndex ||
        isTurningRef.current
      ) {
        return;
      }

      isTurningRef.current = true;
      const direction = targetIndex > activeIndex ? "next" : "prev";
      const outgoing = categories[activeIndex];

      if (turnTimeoutRef.current) {
        clearTimeout(turnTimeoutRef.current);
      }

      playPageTurnSound(soundEnabled);

      setTurnState((prev) => ({
        isTurning: true,
        direction,
        outgoingCategory: outgoing,
        key: prev.key + 1,
      }));

      onChangeCategory(targetIndex);

      turnTimeoutRef.current = setTimeout(() => {
        isTurningRef.current = false;
        setTurnState((prev) => ({
          ...prev,
          isTurning: false,
          direction: null,
          outgoingCategory: null,
        }));
      }, TURN_DURATION_MS);
    },
    [activeIndex, categories, onChangeCategory, soundEnabled, totalPages]
  );

  const handlePrev = useCallback(() => {
    if (!isFirst) {
      triggerTurn(activeIndex - 1);
    }
  }, [activeIndex, isFirst, triggerTurn]);

  const handleNext = useCallback(() => {
    if (!isLast) {
      triggerTurn(activeIndex + 1);
    }
  }, [activeIndex, isLast, triggerTurn]);

  useEffect(() => {
    const handleKeyDown = (event) => {
      const tag = event.target?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select") return;
      if (event.key === "ArrowRight") {
        handleNext();
      } else if (event.key === "ArrowLeft") {
        handlePrev();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleNext, handlePrev]);

  const handlePointerDown = (event) => {
    if (event.button !== undefined && event.button !== 0) return;
    if (event.target.closest(".book-nav-arrow")) return;
    if (isTurningRef.current) return;

    gestureRef.current = {
      active: true,
      mode: null,
      startX: event.clientX,
      startY: event.clientY,
      startTime: performance.now(),
      dx: 0,
    };
    suppressClickRef.current = false;
  };

  const handlePointerMove = (event) => {
    const g = gestureRef.current;
    if (!g.active) return;

    const dx = event.clientX - g.startX;
    const dy = event.clientY - g.startY;
    const absX = Math.abs(dx);
    const absY = Math.abs(dy);

    if (!g.mode) {
      if (absX < 10 && absY < 10) return;
      if (absX > absY * 1.35) {
        g.mode = "horizontal";
        setIsDragging(true);
      } else {
        g.mode = "vertical";
        g.active = false;
        return;
      }
    }

    if (g.mode === "horizontal") {
      g.dx = dx;
      const atBoundary = (isFirst && dx > 0) || (isLast && dx < 0);
      const clamped = atBoundary
        ? dx * 0.2
        : Math.max(-104, Math.min(104, dx * 0.58));
      setDragOffset(clamped);
    }
  };

  const finishGesture = () => {
    const g = gestureRef.current;
    if (!g.active && g.mode !== "horizontal") return;

    const dx = g.dx;
    const elapsed = Math.max(1, performance.now() - g.startTime);
    const velocity = Math.abs(dx) / elapsed;

    if (g.mode === "horizontal") {
      if (Math.abs(dx) > 12) {
        suppressClickRef.current = true;
      }
      const passedThreshold =
        Math.abs(dx) >= 48 || (Math.abs(dx) >= 28 && velocity >= 0.35);

      if (passedThreshold) {
        if (dx < 0 && !isLast) {
          triggerTurn(activeIndex + 1);
        } else if (dx > 0 && !isFirst) {
          triggerTurn(activeIndex - 1);
        }
      }
    }

    gestureRef.current.active = false;
    gestureRef.current.mode = null;
    gestureRef.current.dx = 0;
    setIsDragging(false);
    setDragOffset(0);
  };

  const handleClickCapture = (event) => {
    if (suppressClickRef.current) {
      event.preventDefault();
      event.stopPropagation();
      suppressClickRef.current = false;
    }
  };

  const pageNumber = String(activeIndex + 1).padStart(2, "0");
  const pageCount = String(totalPages).padStart(2, "0");

  const dragStyle = isDragging
    ? {
        transform: `perspective(1500px) rotateY(${
          dragOffset * 0.09
        }deg) translateX(${dragOffset * 0.22}px)`,
        transition: "none",
      }
    : undefined;

  const leafCategory =
    turnState.direction === "next"
      ? turnState.outgoingCategory
      : activeCategory;

  return (
    <section className="cookbook-stage" aria-label="One4All Interactive Cookbook">
      <div className="page-counter-row">
        <span className="counter-rule" aria-hidden="true" />
        <span className="page-counter-pill" aria-live="polite">
          {pageNumber} / {pageCount}
        </span>
        <span className="counter-rule" aria-hidden="true" />
      </div>

      <div className="book-wrapper">
        <button
          type="button"
          className={`book-nav-arrow book-nav-arrow--prev ${
            isFirst ? "is-disabled" : ""
          }`}
          onClick={handlePrev}
          disabled={isFirst}
          aria-label="Previous category page"
        >
          <ChevronLeftIcon size={18} />
        </button>

        <div
          className={`book-shell ${
            turnState.isTurning ? `is-turning-${turnState.direction}` : ""
          }`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishGesture}
          onPointerCancel={finishGesture}
          onClickCapture={handleClickCapture}
        >
          {/* Left curved spine & previous page edge */}
          <div className="book-spine-left" aria-hidden="true" />

          {/* Main open cream page */}
          <div
            className={`book-main-page ${
              turnState.isTurning ? "is-settling" : ""
            }`}
            style={dragStyle}
          >
            <div className="book-spine-shadow" aria-hidden="true" />

            <BookPage
              category={activeCategory}
              selectedItemId={selectedItemsByCategory[activeCategory.id]}
              onSelectItem={onSelectItem}
              chefSpecialId={chefSpecialId}
              isBookmarked={Boolean(bookmarkedCategories[activeCategory.id])}
              onToggleBookmark={onToggleBookmark}
              isActive={!turnState.isTurning}
            />

            {/* Realistic lifting & bending page-turn leaf overlay */}
            {turnState.isTurning && leafCategory && (
              <>
                <div
                  key={`shadow-${turnState.key}`}
                  className={`book-underpage-shadow book-underpage-shadow--${turnState.direction}`}
                  aria-hidden="true"
                />
                <div
                  key={turnState.key}
                  className={`book-turning-leaf book-turning-leaf--${turnState.direction}`}
                  aria-hidden="true"
                >
                  <div className="book-turning-leaf-inner">
                    <div className="leaf-preview-header">
                      <span className="leaf-chapter-title">
                        {leafCategory.name}
                      </span>
                      {leafCategory.italicSubtitle && (
                        <span className="leaf-chapter-sub">
                          {leafCategory.italicSubtitle}
                        </span>
                      )}
                    </div>
                    <div className="leaf-preview-media">
                      <img
                        src={leafCategory.poster}
                        alt=""
                        className="leaf-preview-img"
                      />
                    </div>
                    <div className="leaf-preview-lines">
                      <span />
                      <span />
                      <span />
                    </div>
                    <div className="book-leaf-curl-sheen" />
                    <div className="book-leaf-edge-shade" />
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Right stacked paper & thin burgundy cover edge */}
          <div className="book-edge-right" aria-hidden="true" />
        </div>

        <button
          type="button"
          className={`book-nav-arrow book-nav-arrow--next ${
            isLast ? "is-disabled" : ""
          }`}
          onClick={handleNext}
          disabled={isLast}
          aria-label="Next category page"
        >
          <ChevronRightIcon size={18} />
        </button>
      </div>
    </section>
  );
}
