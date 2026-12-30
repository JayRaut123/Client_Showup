import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { menuData as fallbackMenuData } from "./data/menuData";
import { useChefSpecial } from "./utils/chefSpecial";
import { navigateToPath, parseAppRoute } from "./utils/routing";
import { initClientMonitoring } from "./utils/monitoring";
import {
  createOrUpdateSession,
  fetchCafeMenu,
  submitReservation,
  trackAnalyticsEvent,
} from "./services/api";
import Header from "./components/Header";
import DigitalBook from "./components/DigitalBook";
import OrderButton from "./components/OrderButton";
import BottomNavigation from "./components/BottomNavigation";
import Toast from "./components/Toast";
import ModalSheet from "./components/ModalSheet";
import OrderSheetModal from "./components/OrderSheetModal";
import ReviewModal from "./components/ReviewModal";
import AdminDashboard from "./components/AdminDashboard";

const SOUND_STORAGE_KEY = "one4all_page_sound";
const REVIEW_REMINDER_DELAY_MS = 15 * 60 * 1000;
const REVIEW_REMINDER_MAX_AGE_MS = 3 * 60 * 60 * 1000;
const VISIT_TRACK_TTL_MS = 30 * 60 * 1000;

function trackCustomerVisitOnce(cafeSlug, tableLabel) {
  if (typeof window === "undefined") return;
  const key = `one4all_visit_${cafeSlug}_${tableLabel || "direct"}`;
  try {
    const raw = window.sessionStorage.getItem(key);
    const lastTrackedAt = raw ? Number(raw) : 0;
    if (lastTrackedAt && Date.now() - lastTrackedAt < VISIT_TRACK_TTL_MS) {
      return;
    }
    window.sessionStorage.setItem(key, String(Date.now()));
  } catch {
    // Proceed cleanly even if sessionStorage is restricted
  }

  trackAnalyticsEvent({
    cafeSlug,
    eventType: "menu_view",
    tableLabel,
  });

  if (tableLabel) {
    trackAnalyticsEvent({
      cafeSlug,
      eventType: "menu_scan",
      tableLabel,
    });
  }
}

function getSessionStorageKey(slug) {
  return `one4all_session_${slug}`;
}

function readStoredSession(slug) {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(getSessionStorageKey(slug));
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveStoredSession(slug, session) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      getSessionStorageKey(slug),
      JSON.stringify(session)
    );
  } catch {
    // Ignore storage quota errors
  }
}

function readInitialSoundPreference() {
  if (typeof window === "undefined") return true;
  try {
    const saved = window.localStorage.getItem(SOUND_STORAGE_KEY);
    return saved === null ? true : saved === "true";
  } catch {
    return true;
  }
}

function mergeSelections(categories, prevSelections = {}) {
  return categories.reduce((acc, category) => {
    const prevId = prevSelections[category.id];
    const stillExists =
      prevId && category.items.some((item) => item.id === prevId);
    acc[category.id] = stillExists
      ? prevId
      : category.defaultItemId || category.items[0]?.id;
    return acc;
  }, {});
}

export default function App() {
  const [route, setRoute] = useState(parseAppRoute);
  const [cafeMeta, setCafeMeta] = useState({
    slug: route.cafeSlug,
    name: "One4All",
    tagline: "Stop paying the wait tax.",
    googlePlaceId: "",
    whatsappNumber: "",
    bookingEnabled: false,
    nutritionEnabled: true,
    chefSpecialId: null,
  });
  const [categories, setCategories] = useState(fallbackMenuData);
  const [activeCategoryIndex, setActiveCategoryIndex] = useState(0);
  const [selectedItemsByCategory, setSelectedItemsByCategory] = useState(() =>
    mergeSelections(fallbackMenuData)
  );
  const [bookmarkedCategories, setBookmarkedCategories] = useState({});
  const [cartItems, setCartItems] = useState([]);
  const [activeSession, setActiveSession] = useState(() =>
    readStoredSession(route.cafeSlug)
  );
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [activeModal, setActiveModal] = useState(null);
  const [isOrderSheetOpen, setIsOrderSheetOpen] = useState(false);
  const [isReviewOpen, setIsReviewOpen] = useState(false);
  const [reservation, setReservation] = useState(null);
  const [toast, setToast] = useState(null);
  const [soundEnabled, setSoundEnabled] = useState(readInitialSoundPreference);

  const { currentChefSpecialId: randomChefSpecialId } = useChefSpecial(categories);
  const activeChefSpecialId = cafeMeta.chefSpecialId || randomChefSpecialId;

  const toastTimerRef = useRef(null);

  useEffect(() => {
    initClientMonitoring(() => route.cafeSlug);
  }, [route.cafeSlug]);

  useEffect(() => {
    const onPopState = () => setRoute(parseAppRoute());
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const syncCafeMenu = useCallback(
    async (slug) => {
      try {
        const res = await fetchCafeMenu(slug);
        if (res?.cafe) {
          setCafeMeta((prev) => ({ ...prev, ...res.cafe }));
        }
        if (Array.isArray(res?.categories) && res.categories.length > 0) {
          setCategories(res.categories);
          setActiveCategoryIndex((prev) =>
            Math.min(prev, res.categories.length - 1)
          );
          setSelectedItemsByCategory((prev) =>
            mergeSelections(res.categories, prev)
          );
        }
      } catch {
        // Static/offline fallback keeps local menuData active seamlessly
      }
    },
    []
  );

  useEffect(() => {
    if (route.view !== "menu") return;
    setActiveSession(readStoredSession(route.cafeSlug));
    syncCafeMenu(route.cafeSlug);

    if (!route.isPreview) {
      trackCustomerVisitOnce(route.cafeSlug, route.tableLabel);
    }

    const handleSyncOnReturn = () => {
      if (document.visibilityState === "visible") {
        syncCafeMenu(route.cafeSlug);
      }
    };
    window.addEventListener("focus", handleSyncOnReturn);
    document.addEventListener("visibilitychange", handleSyncOnReturn);
    return () => {
      window.removeEventListener("focus", handleSyncOnReturn);
      document.removeEventListener("visibilitychange", handleSyncOnReturn);
    };
  }, [route.view, route.cafeSlug, route.tableLabel, route.isPreview, syncCafeMenu]);

  // Wake-up reminder only when returning to an already-open tab after eating
  // (15 min – 3 hr window, once per unrated Order Sheet session — never on fresh open)
  useEffect(() => {
    if (route.view !== "menu" || typeof document === "undefined") return undefined;

    const checkWakeupReview = (event) => {
      if (event?.type === "pageshow" && !event.persisted) return;
      if (document.visibilityState !== "visible") return;
      const stored = readStoredSession(route.cafeSlug);
      if (
        !stored ||
        stored.rated ||
        stored.remindedAt ||
        !Array.isArray(stored.items) ||
        stored.items.length === 0 ||
        !stored.orderedAt
      ) {
        return;
      }

      const elapsed = Date.now() - stored.orderedAt;
      if (
        elapsed >= REVIEW_REMINDER_DELAY_MS &&
        elapsed <= REVIEW_REMINDER_MAX_AGE_MS
      ) {
        const nextSession = { ...stored, remindedAt: Date.now() };
        saveStoredSession(route.cafeSlug, nextSession);
        setActiveSession(nextSession);
        setIsOrderSheetOpen(false);
        setActiveModal(null);
        setIsReviewOpen(true);
      }
    };

    document.addEventListener("visibilitychange", checkWakeupReview);
    window.addEventListener("pageshow", checkWakeupReview);
    return () => {
      document.removeEventListener("visibilitychange", checkWakeupReview);
      window.removeEventListener("pageshow", checkWakeupReview);
    };
  }, [route.view, route.cafeSlug]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const showToast = useCallback((payload) => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    setToast(payload);
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, 3600);
  }, []);

  const activeCategory = categories[activeCategoryIndex] || categories[0];
  const activeSelectedItem = useMemo(() => {
    if (!activeCategory) return null;
    const selectedId = selectedItemsByCategory[activeCategory.id];
    return (
      activeCategory.items.find((item) => item.id === selectedId) ||
      activeCategory.items[0]
    );
  }, [activeCategory, selectedItemsByCategory]);

  const handleSelectItem = useCallback((categoryId, itemId) => {
    setSelectedItemsByCategory((prev) => ({
      ...prev,
      [categoryId]: itemId,
    }));
  }, []);

  const handleToggleBookmark = useCallback((categoryId) => {
    setBookmarkedCategories((prev) => ({
      ...prev,
      [categoryId]: !prev[categoryId],
    }));
  }, []);

  const handleToggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(SOUND_STORAGE_KEY, String(next));
      } catch {
        // Ignore storage restrictions
      }
      return next;
    });
  }, []);

  const handleOrderSelected = useCallback(
    (item) => {
      let nextQty = 1;
      setCartItems((prev) => {
        const existing = prev.find((entry) => entry.id === item.id);
        if (existing) {
          nextQty = existing.quantity + 1;
          return prev.map((entry) =>
            entry.id === item.id
              ? { ...entry, quantity: entry.quantity + 1 }
              : entry
          );
        }
        return [
          ...prev,
          {
            id: item.id,
            name: item.name,
            price: item.price,
            categoryId: activeCategory.id,
            quantity: 1,
          },
        ];
      });

      showToast({
        title: `${item.name} added to your tray!`,
        itemName: activeCategory.name,
        price: item.price,
        quantity: nextQty,
        showTrayAction: true,
      });
    },
    [activeCategory?.id, activeCategory?.name, showToast]
  );

  const handleUpdateQuantity = useCallback((itemId, delta) => {
    setCartItems((prev) =>
      prev
        .map((entry) =>
          entry.id === itemId
            ? { ...entry, quantity: entry.quantity + delta }
            : entry
        )
        .filter((entry) => entry.quantity > 0)
    );
  }, []);

  const handleShowOrderSheet = useCallback(async () => {
    if (cartItems.length === 0) return;
    const payloadItems = cartItems.map((entry) => ({
      id: entry.id,
      name: entry.name,
      quantity: entry.quantity,
    }));

    let sessionData;
    try {
      const res = await createOrUpdateSession({
        cafeSlug: cafeMeta.slug,
        sessionId: activeSession?.sessionId,
        tableLabel: route.tableLabel,
        items: payloadItems,
      });
      sessionData = {
        sessionId: res.sessionId,
        shortCode: res.shortCode,
        tableLabel: route.tableLabel,
        items: payloadItems,
        orderedAt: Date.now(),
        rated: false,
      };
    } catch {
      sessionData = {
        sessionId:
          activeSession?.sessionId ||
          `local-${Math.random().toString(36).slice(2, 10)}`,
        shortCode:
          activeSession?.shortCode ||
          String(Math.floor(1000 + Math.random() * 9000)),
        tableLabel: route.tableLabel,
        items: payloadItems,
        orderedAt: Date.now(),
        rated: false,
      };
    }

    setActiveSession(sessionData);
    saveStoredSession(cafeMeta.slug, sessionData);
    setActiveModal(null);
    setIsOrderSheetOpen(true);
  }, [activeSession, cafeMeta.slug, cartItems, route.tableLabel]);

  const handleMarkedRated = useCallback(
    (ratings) => {
      if (!activeSession) return;
      const updated = { ...activeSession, rated: true, ratings };
      setActiveSession(updated);
      saveStoredSession(cafeMeta.slug, updated);
    },
    [activeSession, cafeMeta.slug]
  );

  const handleNavigate = useCallback(
    (destination) => {
      if (destination === "admin") {
        setActiveModal(null);
        setIsDrawerOpen(false);
        navigateToPath(`/admin/${cafeMeta.slug}`);
        return;
      }
      if (destination === "home") {
        setActiveModal(null);
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
      setActiveModal(destination);
    },
    [cafeMeta.slug]
  );

  const handleJumpToDish = useCallback(
    (categoryIdx, itemId) => {
      const targetCategory = categories[categoryIdx];
      if (!targetCategory) return;
      setActiveCategoryIndex(categoryIdx);
      if (itemId) {
        setSelectedItemsByCategory((prev) => ({
          ...prev,
          [targetCategory.id]: itemId,
        }));
      }
    },
    [categories]
  );

  const handleSubmitReservation = useCallback(
    async (booking) => {
      setReservation(booking);
      if (cafeMeta.bookingEnabled) {
        await submitReservation({
          cafeSlug: cafeMeta.slug,
          guestName: booking.name,
          partySize: booking.guests,
          date: booking.date,
          timeSlot: booking.time,
          seating: booking.seating,
        }).catch(() => {});
      }
      showToast({
        title: "Table preview confirmed",
        itemName: `${booking.guests} guests · ${booking.time}`,
        price: 0,
        quantity: 1,
        showTrayAction: false,
      });
    },
    [cafeMeta.bookingEnabled, cafeMeta.slug, showToast]
  );

  if (route.view === "admin") {
    return <AdminDashboard cafeSlug={route.cafeSlug} />;
  }

  const totalCartCount = cartItems.reduce(
    (sum, item) => sum + item.quantity,
    0
  );

  const activeBottomTab = activeModal
    ? ["menu", "book", "account"].includes(activeModal)
      ? activeModal
      : "home"
    : "home";

  return (
    <div className="app-shell">
      <div className="ambient-backdrop" aria-hidden="true" />

      <div className="app-frame">
        <Header
          isDrawerOpen={isDrawerOpen}
          onToggleDrawer={() => setIsDrawerOpen((open) => !open)}
          onCloseDrawer={() => setIsDrawerOpen(false)}
          onNavigate={handleNavigate}
          cartCount={totalCartCount}
          onOpenCart={() => setActiveModal("account")}
          soundEnabled={soundEnabled}
          onToggleSound={handleToggleSound}
          bookingEnabled={cafeMeta.bookingEnabled}
          tagline={cafeMeta.tagline}
        />

        <main className="main-stage">
          <DigitalBook
            categories={categories}
            activeIndex={activeCategoryIndex}
            onChangeCategory={setActiveCategoryIndex}
            selectedItemsByCategory={selectedItemsByCategory}
            onSelectItem={handleSelectItem}
            chefSpecialId={activeChefSpecialId}
            bookmarkedCategories={bookmarkedCategories}
            onToggleBookmark={handleToggleBookmark}
            showNutrition={cafeMeta.nutritionEnabled}
            soundEnabled={soundEnabled}
          />

          <OrderButton
            selectedItem={activeSelectedItem}
            onOrder={handleOrderSelected}
          />
        </main>
      </div>

      <Toast
        toast={toast}
        onDismiss={() => setToast(null)}
        onViewTray={() => {
          setToast(null);
          setActiveModal("account");
        }}
      />

      <BottomNavigation
        activeTab={activeBottomTab}
        onSelectTab={handleNavigate}
        bookingEnabled={cafeMeta.bookingEnabled}
      />

      <ModalSheet
        activeModal={activeModal}
        onClose={() => setActiveModal(null)}
        categories={categories}
        activeCategoryIndex={activeCategoryIndex}
        onJumpToDish={handleJumpToDish}
        cartItems={cartItems}
        onUpdateQuantity={handleUpdateQuantity}
        onClearCart={() => setCartItems([])}
        onShowOrderSheet={handleShowOrderSheet}
        activeSession={activeSession}
        onOpenReview={() => setIsReviewOpen(true)}
        bookmarkedCategories={bookmarkedCategories}
        reservation={reservation}
        onSubmitReservation={handleSubmitReservation}
        bookingEnabled={cafeMeta.bookingEnabled}
        soundEnabled={soundEnabled}
        onToggleSound={handleToggleSound}
      />

      <OrderSheetModal
        isOpen={isOrderSheetOpen}
        onClose={() => setIsOrderSheetOpen(false)}
        cafeName={cafeMeta.name}
        tableLabel={activeSession?.tableLabel || route.tableLabel}
        shortCode={activeSession?.shortCode}
        items={activeSession?.items || cartItems}
        onOpenReview={() => setIsReviewOpen(true)}
      />

      <ReviewModal
        isOpen={isReviewOpen}
        onClose={() => setIsReviewOpen(false)}
        cafe={cafeMeta}
        session={activeSession}
        onMarkedRated={handleMarkedRated}
      />
    </div>
  );
}
