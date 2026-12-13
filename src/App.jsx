import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { menuData } from "./data/menuData";
import { useChefSpecial } from "./utils/chefSpecial";
import Header from "./components/Header";
import DigitalBook from "./components/DigitalBook";
import OrderButton from "./components/OrderButton";
import BottomNavigation from "./components/BottomNavigation";
import Toast from "./components/Toast";
import ModalSheet from "./components/ModalSheet";

const SOUND_STORAGE_KEY = "one4all_page_sound";

function readInitialSoundPreference() {
  if (typeof window === "undefined") return true;
  try {
    const saved = window.localStorage.getItem(SOUND_STORAGE_KEY);
    return saved === null ? true : saved === "true";
  } catch {
    return true;
  }
}

function buildInitialSelections() {
  return menuData.reduce((acc, category) => {
    acc[category.id] = category.defaultItemId || category.items[0]?.id;
    return acc;
  }, {});
}

export default function App() {
  const [activeCategoryIndex, setActiveCategoryIndex] = useState(0);
  const [selectedItemsByCategory, setSelectedItemsByCategory] = useState(
    buildInitialSelections
  );
  const [bookmarkedCategories, setBookmarkedCategories] = useState({});
  const [cartItems, setCartItems] = useState([]);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [activeModal, setActiveModal] = useState(null);
  const [reservation, setReservation] = useState(null);
  const [toast, setToast] = useState(null);
  const [soundEnabled, setSoundEnabled] = useState(readInitialSoundPreference);
  const { currentChefSpecialId } = useChefSpecial(menuData);

  const toastTimerRef = useRef(null);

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

  const activeCategory = menuData[activeCategoryIndex];
  const activeSelectedItem = useMemo(() => {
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
    [activeCategory.id, showToast]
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

  const handleNavigate = useCallback((destination) => {
    if (destination === "home") {
      setActiveModal(null);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    setActiveModal(destination);
  }, []);

  const handleJumpToDish = useCallback((categoryIdx, itemId) => {
    const targetCategory = menuData[categoryIdx];
    if (!targetCategory) return;
    setActiveCategoryIndex(categoryIdx);
    if (itemId) {
      setSelectedItemsByCategory((prev) => ({
        ...prev,
        [targetCategory.id]: itemId,
      }));
    }
  }, []);

  const handleSubmitReservation = useCallback(
    (booking) => {
      setReservation(booking);
      showToast({
        title: "Table preview confirmed",
        itemName: `${booking.guests} guests · ${booking.time}`,
        price: 0,
        quantity: 1,
        showTrayAction: false,
      });
    },
    [showToast]
  );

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
        />

        <main className="main-stage">
          <DigitalBook
            categories={menuData}
            activeIndex={activeCategoryIndex}
            onChangeCategory={setActiveCategoryIndex}
            selectedItemsByCategory={selectedItemsByCategory}
            onSelectItem={handleSelectItem}
            chefSpecialId={currentChefSpecialId}
            bookmarkedCategories={bookmarkedCategories}
            onToggleBookmark={handleToggleBookmark}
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
      />

      <ModalSheet
        activeModal={activeModal}
        onClose={() => setActiveModal(null)}
        categories={menuData}
        activeCategoryIndex={activeCategoryIndex}
        onJumpToDish={handleJumpToDish}
        cartItems={cartItems}
        onUpdateQuantity={handleUpdateQuantity}
        onClearCart={() => setCartItems([])}
        bookmarkedCategories={bookmarkedCategories}
        reservation={reservation}
        onSubmitReservation={handleSubmitReservation}
        soundEnabled={soundEnabled}
        onToggleSound={handleToggleSound}
      />
    </div>
  );
}
