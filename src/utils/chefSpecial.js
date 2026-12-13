import { useCallback, useEffect, useMemo, useState } from "react";

/**
 * Configurable Chef's Special rotation interval (default: 30 minutes).
 * Adjust this constant or pass a custom interval into `useChefSpecial`
 * (or replace the selector with a backend-provided dish ID later).
 */
export const CHEF_SPECIAL_ROTATION_MS = 30 * 60 * 1000;

export function getAllMenuItems(categories = []) {
  return categories.flatMap((category) => category.items || []);
}

export function selectRandomChefSpecial(items = [], excludeId = null) {
  if (!Array.isArray(items) || items.length === 0) {
    return null;
  }

  const candidates =
    items.length > 1 && excludeId
      ? items.filter((item) => item.id !== excludeId)
      : items;

  const pool = candidates.length > 0 ? candidates : items;
  const randomIndex = Math.floor(Math.random() * pool.length);
  return pool[randomIndex]?.id ?? null;
}

export function isChefSpecial(foodItemOrId, currentChefSpecialId) {
  if (!currentChefSpecialId || !foodItemOrId) return false;
  const id =
    typeof foodItemOrId === "string" ? foodItemOrId : foodItemOrId.id;
  return id === currentChefSpecialId;
}

export function useChefSpecial(
  categories,
  rotationIntervalMs = CHEF_SPECIAL_ROTATION_MS
) {
  const allItems = useMemo(() => getAllMenuItems(categories), [categories]);

  const [currentChefSpecialId, setCurrentChefSpecialId] = useState(() =>
    selectRandomChefSpecial(allItems)
  );

  const rotateChefSpecial = useCallback(() => {
    setCurrentChefSpecialId((prevId) =>
      selectRandomChefSpecial(allItems, prevId)
    );
  }, [allItems]);

  useEffect(() => {
    if (!Number.isFinite(rotationIntervalMs) || rotationIntervalMs <= 0) {
      return undefined;
    }
    const timerId = window.setInterval(rotateChefSpecial, rotationIntervalMs);
    return () => window.clearInterval(timerId);
  }, [rotateChefSpecial, rotationIntervalMs]);

  const checkIsChefSpecial = useCallback(
    (foodItemOrId) => isChefSpecial(foodItemOrId, currentChefSpecialId),
    [currentChefSpecialId]
  );

  return {
    currentChefSpecialId,
    rotateChefSpecial,
    isChefSpecial: checkIsChefSpecial,
  };
}
