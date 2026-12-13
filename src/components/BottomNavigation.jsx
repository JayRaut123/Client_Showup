import React from "react";
import { CalendarIcon, HomeIcon, UserIcon, UtensilsIcon } from "./Icons";

const NAV_ITEMS = [
  { id: "home", label: "Home", Icon: HomeIcon },
  { id: "menu", label: "Menu", Icon: UtensilsIcon },
  { id: "book", label: "Book a Table", Icon: CalendarIcon },
  { id: "account", label: "Account", Icon: UserIcon },
];

export default function BottomNavigation({ activeTab, onSelectTab }) {
  return (
    <div className="bottom-nav-dock">
      <nav className="bottom-nav-pill" aria-label="Primary bottom navigation">
        {NAV_ITEMS.map(({ id, label, Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              className={`bottom-nav-item ${isActive ? "is-active" : ""}`}
              onClick={() => onSelectTab(id)}
              aria-current={isActive ? "page" : undefined}
            >
              <span className="bottom-nav-icon">
                <Icon filled={isActive && id === "home"} size={19} />
              </span>
              <span className="bottom-nav-label">{label}</span>
              <span className="bottom-nav-indicator" aria-hidden="true" />
            </button>
          );
        })}
      </nav>
    </div>
  );
}
