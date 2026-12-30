import React, { useCallback, useEffect, useState } from "react";
import {
  adminLogin,
  adminLogout,
  createAdminItem,
  deleteAdminItem,
  deleteAdminMedia,
  fetchAdminDashboard,
  updateAdminCategoryMedia,
  updateAdminItem,
  updateAdminSettings,
  uploadAdminMedia,
} from "../services/api";
import { formatINR, resolveMediaUrl } from "../data/menuData";
import { navigateToPath } from "../utils/routing";

const TAG_OPTIONS = [
  "veg",
  "non-veg",
  "dairy",
  "nuts",
  "gluten",
  "jain",
  "vegan",
  "eggless",
];

function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 KB";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function FileUploadButton({
  label,
  accept,
  disabled,
  className = "pill-choice",
  onFileSelected,
}) {
  return (
    <label
      className={`${className} admin-upload-label ${
        disabled ? "is-disabled" : ""
      }`}
    >
      <span>{label}</span>
      <input
        type="file"
        accept={accept}
        disabled={disabled}
        className="sr-only"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) onFileSelected(file);
        }}
      />
    </label>
  );
}

export default function AdminDashboard({ cafeSlug }) {
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [loading, setLoading] = useState(true);
  const [uploadingKey, setUploadingKey] = useState("");
  const [data, setData] = useState(null);
  const [activeTab, setActiveTab] = useState("overview");
  const [statusMessage, setStatusMessage] = useState("");

  const [newItem, setNewItem] = useState({
    categoryId: "",
    name: "",
    description: "",
    price: "",
    imageUrl: "",
    isBestseller: false,
    tags: ["veg"],
  });
  const [newItemFile, setNewItemFile] = useState(null);

  const [editingItemId, setEditingItemId] = useState("");
  const [editItemDraft, setEditItemDraft] = useState({
    name: "",
    price: "",
    description: "",
  });

  const [settingsForm, setSettingsForm] = useState({
    name: "",
    tagline: "",
    googlePlaceId: "",
    whatsappNumber: "",
    nutritionEnabled: true,
    bookingEnabled: false,
  });

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchAdminDashboard(cafeSlug);
      setData(res);
      setSettingsForm({
        name: res.cafe.name || "",
        tagline: res.cafe.tagline || "",
        googlePlaceId: res.cafe.googlePlaceId || "",
        whatsappNumber: res.cafe.whatsappNumber || "",
        nutritionEnabled: Boolean(res.cafe.nutritionEnabled),
        bookingEnabled: Boolean(res.cafe.bookingEnabled),
      });
      if (res.categories?.[0]?.id) {
        setNewItem((prev) =>
          prev.categoryId ? prev : { ...prev, categoryId: res.categories[0].id }
        );
      }
      setAuthError("");
    } catch (err) {
      if (err.status !== 401) {
        setAuthError(
          "Backend API unreachable. Run `npm run dev:api` locally or deploy to Cloudflare Pages with D1 & Upstash Blob."
        );
      }
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [cafeSlug]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setAuthError("");
    try {
      await adminLogin(cafeSlug, password);
      setPassword("");
      await loadDashboard();
    } catch (err) {
      setAuthError(err.message || "Login failed");
    }
  };

  const handleLogout = async () => {
    await adminLogout(cafeSlug).catch(() => {});
    setData(null);
  };

  const flashStatus = (msg) => {
    setStatusMessage(msg);
    setTimeout(() => setStatusMessage(""), 3500);
  };

  const runAdminAction = async (task, successMsg) => {
    try {
      await task();
      if (successMsg) flashStatus(successMsg);
      await loadDashboard();
    } catch (err) {
      flashStatus(err?.message || "Action failed");
      if (err?.status === 401) {
        setData(null);
      }
    }
  };

  const handleToggleField = async (item, field) => {
    await runAdminAction(
      () => updateAdminItem(cafeSlug, item.id, { [field]: !item[field] }),
      `Updated ${item.name}`
    );
  };

  const handleQuickEditItem = async (item, patch) => {
    await runAdminAction(
      () => updateAdminItem(cafeSlug, item.id, patch),
      `Saved ${item.name}`
    );
  };

  const handleMediaUpload = async ({ file, kind, targetId = "", busyId, label }) => {
    setUploadingKey(busyId);
    try {
      const res = await uploadAdminMedia(cafeSlug, { file, kind, targetId });
      flashStatus(`Uploaded ${label} to Upstash Blob`);
      await loadDashboard();
      return res;
    } catch (err) {
      flashStatus(err.message || "Upload failed");
      return null;
    } finally {
      setUploadingKey("");
    }
  };

  const handleReplaceLibraryAsset = async (asset, file) => {
    setUploadingKey(`asset:${asset.id}`);
    try {
      const uploadRes = await uploadAdminMedia(cafeSlug, {
        file,
        kind: asset.mediaKind || "general",
        targetId: asset.targetId || "",
      });
      if (uploadRes?.ok && !asset.targetId) {
        await deleteAdminMedia(cafeSlug, asset.id).catch(() => {});
      }
      flashStatus(`Replaced ${asset.originalFilename || "media file"} in Blob`);
      await loadDashboard();
    } catch (err) {
      flashStatus(err.message || "Replace failed");
    } finally {
      setUploadingKey("");
    }
  };

  const handleCreateItem = async (e) => {
    e.preventDefault();
    const numericPrice = Number(newItem.price);
    if (!newItem.name.trim() || !Number.isFinite(numericPrice) || numericPrice <= 0) {
      flashStatus("Enter valid dish name and INR price");
      return;
    }

    setUploadingKey("new-item");
    try {
      const created = await createAdminItem(cafeSlug, {
        ...newItem,
        price: Math.round(numericPrice),
      });
      if (newItemFile && created?.id) {
        await uploadAdminMedia(cafeSlug, {
          file: newItemFile,
          kind: "dish_photo",
          targetId: created.id,
        });
      }
      setNewItem((prev) => ({
        ...prev,
        name: "",
        description: "",
        price: "",
        imageUrl: "",
        isBestseller: false,
      }));
      setNewItemFile(null);
      flashStatus("Added new dish");
      await loadDashboard();
    } catch (err) {
      flashStatus(err.message || "Failed to add dish");
    } finally {
      setUploadingKey("");
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    await runAdminAction(
      () => updateAdminSettings(cafeSlug, settingsForm),
      "Cafe settings saved"
    );
  };

  const handleToggleSetting = async (field) => {
    const nextVal = !settingsForm[field];
    setSettingsForm((prev) => ({ ...prev, [field]: nextVal }));
    const label =
      field === "nutritionEnabled"
        ? `Nutrition panel ${nextVal ? "shown" : "hidden"} on public menu`
        : `Table booking ${nextVal ? "enabled" : "disabled"} on public menu`;
    await runAdminAction(
      () => updateAdminSettings(cafeSlug, { [field]: nextVal }),
      label
    );
  };

  const startEditingItem = (item) => {
    if (editingItemId === item.id) {
      setEditingItemId("");
      return;
    }
    setEditingItemId(item.id);
    setEditItemDraft({
      name: item.name || "",
      price: String(item.price || ""),
      description: item.description || "",
    });
  };

  const handleSaveEditedItem = async (e, item) => {
    e.preventDefault();
    const numericPrice = Number(editItemDraft.price);
    if (!editItemDraft.name.trim() || !Number.isFinite(numericPrice) || numericPrice <= 0) {
      flashStatus("Enter valid dish name and INR price");
      return;
    }
    await runAdminAction(async () => {
      await updateAdminItem(cafeSlug, item.id, {
        name: editItemDraft.name.trim(),
        price: Math.round(numericPrice),
        description: editItemDraft.description.trim(),
      });
      setEditingItemId("");
    }, `Saved ${editItemDraft.name.trim()}`);
  };

  const mediaAssets = data?.mediaAssets || [];
  const storageUsage = data?.storageUsage || null;
  const storageReady = Boolean(data?.storageConfigured);
  const quotaBlocked = Boolean(storageUsage?.isLimitReached);

  const usedMbLabel = storageUsage
    ? (storageUsage.usedBytes / (1024 * 1024)).toFixed(1)
    : "0.0";

  return (
    <div className="admin-shell">
      <div className="ambient-backdrop" aria-hidden="true" />
      <div className="admin-container">
        <header className="admin-topbar">
          <div>
            <p className="sheet-eyebrow">ONE4ALL CAFE ADMIN</p>
            <h1 className="admin-heading">{data?.cafe?.name || cafeSlug}</h1>
          </div>
          <div className="admin-topbar-actions">
            {data && (
              <span
                className={`admin-storage-pill ${
                  storageReady ? "is-ready" : "is-missing"
                }`}
              >
                {storageReady ? "Upstash Blob Ready" : "Blob Token Needed"}
              </span>
            )}
            <button
              type="button"
              className="menu-index-open"
              onClick={() => navigateToPath(`/menu/${cafeSlug}?preview=admin`)}
            >
              View Public Menu
            </button>
            {data && (
              <button
                type="button"
                className="menu-index-open"
                onClick={handleLogout}
              >
                Sign Out
              </button>
            )}
          </div>
        </header>

        {statusMessage && <div className="admin-flash">{statusMessage}</div>}

        {loading ? (
          <div className="admin-card">Loading dashboard...</div>
        ) : !data ? (
          <form className="admin-card admin-login-card" onSubmit={handleLogin}>
            <h2>Cafe Owner Login</h2>
            <p className="empty-state-copy">
              Sign in with the cafe password to edit dishes, upload photos & videos to Upstash Blob, and view item ratings.
            </p>
            <input
              type="password"
              className="form-input"
              placeholder="Enter cafe admin password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            {authError && <p className="form-error-text">{authError}</p>}
            <button type="submit" className="sheet-primary-btn">
              Sign In
            </button>
          </form>
        ) : (
          <>
            <div className="admin-tabs">
              {["overview", "menu", "media", "settings"].map((tab) => (
                <button
                  key={tab}
                  type="button"
                  className={`pill-choice ${activeTab === tab ? "is-active" : ""}`}
                  onClick={() => setActiveTab(tab)}
                >
                  {tab === "overview" && "Ratings & Analytics"}
                  {tab === "menu" && "Menu & Photos"}
                  {tab === "media" && `Media Library (${mediaAssets.length})`}
                  {tab === "settings" && "Cafe Settings"}
                </button>
              ))}
            </div>

            {activeTab === "overview" && (
              <div className="admin-grid">
                <div className="admin-card">
                  <h3>Pilot Metrics</h3>
                  <div className="admin-kpis">
                    <div>
                      <strong>{data.analytics.menu_scan || 0}</strong>
                      <span>QR Scans</span>
                    </div>
                    <div>
                      <strong>{data.analytics.menu_view || 0}</strong>
                      <span>Menu Views</span>
                    </div>
                    <div>
                      <strong>{data.analytics.order_sheet_open || 0}</strong>
                      <span>Order Sheets</span>
                    </div>
                    <div>
                      <strong>{data.analytics.google_review_click || 0}</strong>
                      <span>Google Clicks</span>
                    </div>
                  </div>
                </div>

                <div className="admin-card">
                  <h3>Item-Level Ratings</h3>
                  {data.itemRatings.length === 0 ? (
                    <p className="empty-state-copy">No dish ratings submitted yet.</p>
                  ) : (
                    <div className="admin-list">
                      {data.itemRatings.map((r) => (
                        <div key={r.itemId} className="admin-row">
                          <span>{r.name}</span>
                          <strong>
                            {r.avgStars}★ ({r.ratingCount})
                          </strong>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="admin-card">
                  <h3>Private Guest Feedback</h3>
                  {data.feedback.length === 0 ? (
                    <p className="empty-state-copy">No private feedback yet.</p>
                  ) : (
                    <div className="admin-list">
                      {data.feedback.map((fb) => (
                        <div key={fb.id} className="admin-feedback-item">
                          <p>{fb.message}</p>
                          <small>
                            {fb.guest_name || "Guest"} · {fb.created_at}
                          </small>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="admin-card">
                  <h3>Client Error Log</h3>
                  {data.errors.length === 0 ? (
                    <p className="empty-state-copy">No browser runtime errors logged.</p>
                  ) : (
                    <div className="admin-list">
                      {data.errors.map((er) => (
                        <div key={er.id} className="admin-feedback-item">
                          <p>{er.message}</p>
                          <small>{er.created_at}</small>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeTab === "menu" && (
              <div className="admin-grid">
                <form className="admin-card booking-form" onSubmit={handleCreateItem}>
                  <h3>Add New Dish (Upstash Blob or URL)</h3>
                  <select
                    className="form-input"
                    value={newItem.categoryId}
                    onChange={(e) =>
                      setNewItem((p) => ({ ...p, categoryId: e.target.value }))
                    }
                  >
                    {data.categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="Dish name"
                    value={newItem.name}
                    onChange={(e) =>
                      setNewItem((p) => ({ ...p, name: e.target.value }))
                    }
                  />
                  <input
                    type="number"
                    className="form-input"
                    placeholder="Price in INR (e.g. 220)"
                    value={newItem.price}
                    onChange={(e) =>
                      setNewItem((p) => ({ ...p, price: e.target.value }))
                    }
                  />
                  <input
                    type="text"
                    className="form-input"
                    placeholder="Short 1-line description"
                    value={newItem.description}
                    onChange={(e) =>
                      setNewItem((p) => ({ ...p, description: e.target.value }))
                    }
                  />
                  <div className="admin-file-row">
                    <FileUploadButton
                      label={
                        newItemFile
                          ? `Selected: ${newItemFile.name}`
                          : "Choose Photo File (Blob)"
                      }
                      accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
                      disabled={uploadingKey === "new-item" || quotaBlocked}
                      className="pill-choice is-active"
                      onFileSelected={(file) => setNewItemFile(file)}
                    />
                    {newItemFile && (
                      <button
                        type="button"
                        className="text-link-btn"
                        onClick={() => setNewItemFile(null)}
                      >
                        Clear File
                      </button>
                    )}
                  </div>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="Or paste external photo URL (Drive / CDN)"
                    value={newItem.imageUrl}
                    onChange={(e) =>
                      setNewItem((p) => ({ ...p, imageUrl: e.target.value }))
                    }
                  />
                  <div className="pill-choice-row">
                    {TAG_OPTIONS.map((tag) => {
                      const active = newItem.tags.includes(tag);
                      return (
                        <button
                          key={tag}
                          type="button"
                          className={`pill-choice ${active ? "is-active" : ""}`}
                          onClick={() =>
                            setNewItem((p) => ({
                              ...p,
                              tags: active
                                ? p.tags.filter((t) => t !== tag)
                                : [...p.tags, tag],
                            }))
                          }
                        >
                          {tag}
                        </button>
                      );
                    })}
                  </div>
                  <button
                    type="submit"
                    className="sheet-primary-btn"
                    disabled={uploadingKey === "new-item"}
                  >
                    {uploadingKey === "new-item"
                      ? "Uploading & Saving..."
                      : "Add Dish to Menu"}
                  </button>
                </form>

                <div className="admin-card">
                  <h3>Category Reels & Posters (Blob)</h3>
                  <div className="admin-dish-list">
                    {data.categories.map((cat) => {
                      const posterBusy = uploadingKey === `cat-poster:${cat.id}`;
                      const videoBusy = uploadingKey === `cat-video:${cat.id}`;
                      return (
                        <div key={cat.id} className="admin-dish-item">
                          <div className="admin-dish-media-row">
                            <img
                              src={resolveMediaUrl(cat.posterUrl)}
                              alt={cat.name}
                              className="admin-media-thumb"
                            />
                            <div className="admin-dish-meta">
                              <strong>{cat.name}</strong>
                              <small className="admin-media-status">
                                {cat.videoUrl ? "Video reel linked" : "Poster preview only"}
                              </small>
                            </div>
                          </div>
                          <div className="admin-dish-controls">
                            <FileUploadButton
                              label={
                                videoBusy
                                  ? "Uploading..."
                                  : cat.videoUrl
                                  ? "Replace Video"
                                  : "Upload Video"
                              }
                              accept="video/mp4,video/webm,video/quicktime"
                              disabled={videoBusy}
                              onFileSelected={(file) =>
                                handleMediaUpload({
                                  file,
                                  kind: "category_video",
                                  targetId: cat.id,
                                  busyId: `cat-video:${cat.id}`,
                                  label: `${cat.name} video`,
                                })
                              }
                            />
                            {cat.videoUrl && (
                              <button
                                type="button"
                                className="pill-choice"
                                onClick={() =>
                                  runAdminAction(
                                    () =>
                                      updateAdminCategoryMedia(cafeSlug, cat.id, {
                                        videoUrl: "",
                                      }),
                                    `Removed ${cat.name} video`
                                  )
                                }
                              >
                                Remove Video
                              </button>
                            )}
                            <FileUploadButton
                              label={
                                posterBusy
                                  ? "Uploading..."
                                  : cat.posterUrl
                                  ? "Replace Poster"
                                  : "Upload Poster"
                              }
                              accept="image/jpeg,image/png,image/webp,image/avif"
                              disabled={posterBusy}
                              onFileSelected={(file) =>
                                handleMediaUpload({
                                  file,
                                  kind: "category_poster",
                                  targetId: cat.id,
                                  busyId: `cat-poster:${cat.id}`,
                                  label: `${cat.name} poster`,
                                })
                              }
                            />
                            {cat.posterUrl && (
                              <button
                                type="button"
                                className="pill-choice"
                                onClick={() =>
                                  runAdminAction(
                                    () =>
                                      updateAdminCategoryMedia(cafeSlug, cat.id, {
                                        posterUrl: "",
                                      }),
                                    `Cleared ${cat.name} poster`
                                  )
                                }
                              >
                                Clear Poster
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="admin-card admin-card--wide">
                  <h3>Existing Dishes ({data.items.length})</h3>
                  <div className="admin-dish-list">
                    {data.items.map((item) => {
                      const isBusy = uploadingKey === `item:${item.id}`;
                      return (
                        <div key={item.id} className="admin-dish-item">
                          <div className="admin-dish-head">
                            <div className="admin-dish-media-row">
                              <img
                                src={resolveMediaUrl(item.imageUrl)}
                                alt={item.name}
                                className="admin-media-thumb"
                              />
                              <div>
                                <strong>{item.name}</strong> ·{" "}
                                <span>{formatINR(item.price)}</span>
                              </div>
                            </div>
                            <button
                              type="button"
                              className="text-link-btn"
                              onClick={() =>
                                runAdminAction(
                                  () => deleteAdminItem(cafeSlug, item.id),
                                  `Removed ${item.name}`
                                )
                              }
                            >
                              Delete
                            </button>
                          </div>
                          <div className="admin-dish-controls">
                            <button
                              type="button"
                              className={`pill-choice ${
                                item.isAvailable ? "is-active" : ""
                              }`}
                              onClick={() => handleToggleField(item, "isAvailable")}
                            >
                              {item.isAvailable ? "In Stock" : "Sold Out"}
                            </button>
                            <button
                              type="button"
                              className={`pill-choice ${
                                item.isBestseller ? "is-active" : ""
                              }`}
                              onClick={() => handleToggleField(item, "isBestseller")}
                            >
                              Bestseller
                            </button>
                            <button
                              type="button"
                              className={`pill-choice ${
                                item.isChefSpecial ? "is-active" : ""
                              }`}
                              onClick={() => handleToggleField(item, "isChefSpecial")}
                            >
                              Chef&apos;s Special
                            </button>
                            <FileUploadButton
                              label={
                                isBusy
                                  ? "Uploading..."
                                  : item.imageUrl
                                  ? "Replace Photo"
                                  : "Upload Photo"
                              }
                              accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
                              disabled={isBusy || (!item.imageUrl && quotaBlocked)}
                              onFileSelected={(file) =>
                                handleMediaUpload({
                                  file,
                                  kind: "dish_photo",
                                  targetId: item.id,
                                  busyId: `item:${item.id}`,
                                  label: `${item.name} photo`,
                                })
                              }
                            />
                            {item.imageUrl && (
                              <button
                                type="button"
                                className="pill-choice"
                                onClick={() =>
                                  handleQuickEditItem(item, { imageUrl: "" })
                                }
                              >
                                Remove Photo
                              </button>
                            )}
                            <button
                              type="button"
                              className={`pill-choice ${
                                editingItemId === item.id ? "is-active" : ""
                              }`}
                              onClick={() => startEditingItem(item)}
                            >
                              {editingItemId === item.id ? "Cancel Edit" : "Edit Details"}
                            </button>
                            <button
                              type="button"
                              className="pill-choice"
                              onClick={() => {
                                const nextUrl = window.prompt(
                                  `Paste photo URL for ${item.name} (Blob / Drive / CDN):`,
                                  item.imageUrl || ""
                                );
                                if (nextUrl !== null) {
                                  handleQuickEditItem(item, {
                                    imageUrl: nextUrl.trim(),
                                  });
                                }
                              }}
                            >
                              Edit Photo URL
                            </button>
                          </div>
                          {editingItemId === item.id && (
                            <form
                              className="admin-inline-edit-form"
                              onSubmit={(e) => handleSaveEditedItem(e, item)}
                            >
                              <input
                                type="text"
                                className="form-input"
                                placeholder="Dish name"
                                value={editItemDraft.name}
                                onChange={(e) =>
                                  setEditItemDraft((p) => ({ ...p, name: e.target.value }))
                                }
                              />
                              <input
                                type="number"
                                className="form-input"
                                placeholder="Price (INR)"
                                value={editItemDraft.price}
                                onChange={(e) =>
                                  setEditItemDraft((p) => ({ ...p, price: e.target.value }))
                                }
                              />
                              <input
                                type="text"
                                className="form-input"
                                placeholder="Short description"
                                value={editItemDraft.description}
                                onChange={(e) =>
                                  setEditItemDraft((p) => ({
                                    ...p,
                                    description: e.target.value,
                                  }))
                                }
                              />
                              <button type="submit" className="pill-choice is-active">
                                Save Dish Changes
                              </button>
                            </form>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {activeTab === "media" && (
              <div className="admin-grid">
                <div className="admin-card">
                  <h3>Upload to Upstash Blob (Free Tier)</h3>
                  <p className="empty-state-copy">
                    Upload dish photos (up to 8 MB) or category reels (MP4/WebM up to 45 MB). Upstash pauses at free limits with zero card or overage fees.
                  </p>

                  {storageUsage && (
                    <div className="admin-quota-box">
                      <div className="admin-quota-row">
                        <span>
                          Storage: <strong>{usedMbLabel} MB</strong> / {storageUsage.limitMb} MB ({storageUsage.usedPct}%)
                        </span>
                        <span>
                          Writes: <strong>{storageUsage.monthlyOps}</strong> / {storageUsage.monthlyOpsLimit}
                        </span>
                      </div>
                      <div className="admin-quota-track" aria-hidden="true">
                        <div
                          className={`admin-quota-fill ${
                            storageUsage.isLimitReached
                              ? "is-full"
                              : storageUsage.isNearLimit
                              ? "is-warn"
                              : ""
                          }`}
                          style={{
                            width: `${Math.max(storageUsage.usedPct, storageUsage.opsPct)}%`,
                          }}
                        />
                      </div>
                      {storageUsage.isLimitReached ? (
                        <p className="form-error-text">
                          Free-tier safety cap reached. Delete unused files on the right before uploading new media.
                        </p>
                      ) : storageUsage.isNearLimit ? (
                        <p className="admin-media-status">
                          Warning: Approaching free-tier limit ({storageUsage.warnThresholdPct}%+). Unused media can be removed cleanly anytime.
                        </p>
                      ) : null}
                    </div>
                  )}

                  <FileUploadButton
                    label={
                      quotaBlocked
                        ? "Free Quota Reached — Delete Unused Media"
                        : uploadingKey === "general-upload"
                        ? "Uploading to Upstash Blob..."
                        : "Upload Photo or Video"
                    }
                    accept="image/jpeg,image/png,image/webp,image/avif,image/gif,video/mp4,video/webm,video/quicktime"
                    disabled={uploadingKey === "general-upload" || quotaBlocked || !storageReady}
                    className="sheet-primary-btn"
                    onFileSelected={(file) =>
                      handleMediaUpload({
                        file,
                        kind: "general",
                        busyId: "general-upload",
                        label: file.name,
                      })
                    }
                  />
                </div>

                <div className="admin-card">
                  <h3>Blob Media Library ({mediaAssets.length})</h3>
                  {mediaAssets.length === 0 ? (
                    <p className="empty-state-copy">
                      No files uploaded yet. Upload a dish photo, category video, or general asset to manage it here.
                    </p>
                  ) : (
                    <div className="admin-dish-list">
                      {mediaAssets.map((asset) => {
                        const isVideo = asset.contentType?.startsWith("video/");
                        const assetBusy = uploadingKey === `asset:${asset.id}`;
                        return (
                          <div key={asset.id} className="admin-dish-item">
                            <div className="admin-dish-head">
                              <div className="admin-dish-media-row">
                                {isVideo ? (
                                  <video
                                    src={resolveMediaUrl(asset.publicUrl, "")}
                                    className="admin-media-thumb"
                                    muted
                                    playsInline
                                  />
                                ) : (
                                  <img
                                    src={resolveMediaUrl(asset.publicUrl)}
                                    alt={asset.originalFilename}
                                    className="admin-media-thumb"
                                  />
                                )}
                                <div className="admin-dish-meta">
                                  <strong>{asset.originalFilename || asset.mediaKind}</strong>
                                  <small className="admin-media-status">
                                    {asset.mediaKind} · {formatBytes(asset.sizeBytes)}
                                  </small>
                                </div>
                              </div>
                            </div>
                            <div className="admin-dish-controls">
                              <button
                                type="button"
                                className="pill-choice"
                                onClick={async () => {
                                  try {
                                    await navigator.clipboard.writeText(asset.publicUrl);
                                    flashStatus("Copied media URL");
                                  } catch {
                                    window.prompt("Media URL:", asset.publicUrl);
                                  }
                                }}
                              >
                                Copy URL
                              </button>
                              <FileUploadButton
                                label={assetBusy ? "Replacing..." : "Replace"}
                                accept={
                                  isVideo
                                    ? "video/mp4,video/webm,video/quicktime"
                                    : "image/jpeg,image/png,image/webp,image/avif,image/gif"
                                }
                                disabled={assetBusy || !storageReady}
                                onFileSelected={(file) =>
                                  handleReplaceLibraryAsset(asset, file)
                                }
                              />
                              <button
                                type="button"
                                className="pill-choice"
                                onClick={() =>
                                  runAdminAction(
                                    () => deleteAdminMedia(cafeSlug, asset.id),
                                    "Deleted media from Upstash Blob & D1"
                                  )
                                }
                              >
                                Delete
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeTab === "settings" && (
              <form className="admin-card booking-form" onSubmit={handleSaveSettings}>
                <h3>Cafe Configuration</h3>
                <div className="form-field">
                  <label className="form-label">Cafe Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={settingsForm.name}
                    onChange={(e) =>
                      setSettingsForm((p) => ({ ...p, name: e.target.value }))
                    }
                  />
                </div>
                <div className="form-field">
                  <label className="form-label">Tagline</label>
                  <input
                    type="text"
                    className="form-input"
                    value={settingsForm.tagline}
                    onChange={(e) =>
                      setSettingsForm((p) => ({ ...p, tagline: e.target.value }))
                    }
                  />
                </div>
                <div className="form-field">
                  <label className="form-label">
                    Google Business Place ID (for 1-tap Google Review)
                  </label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="e.g. ChIJ..."
                    value={settingsForm.googlePlaceId}
                    onChange={(e) =>
                      setSettingsForm((p) => ({
                        ...p,
                        googlePlaceId: e.target.value,
                      }))
                    }
                  />
                </div>
                <div className="form-field">
                  <label className="form-label">
                    WhatsApp Number with Country Code (for private feedback)
                  </label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="e.g. 919820012345"
                    value={settingsForm.whatsappNumber}
                    onChange={(e) =>
                      setSettingsForm((p) => ({
                        ...p,
                        whatsappNumber: e.target.value,
                      }))
                    }
                  />
                </div>
                <div className="pill-choice-row">
                  <button
                    type="button"
                    className={`pill-choice ${
                      settingsForm.nutritionEnabled ? "is-active" : ""
                    }`}
                    onClick={() => handleToggleSetting("nutritionEnabled")}
                  >
                    Nutrition Panel:{" "}
                    {settingsForm.nutritionEnabled ? "Shown" : "Hidden (Pilot)"}
                  </button>
                  <button
                    type="button"
                    className={`pill-choice ${
                      settingsForm.bookingEnabled ? "is-active" : ""
                    }`}
                    onClick={() => handleToggleSetting("bookingEnabled")}
                  >
                    Table Booking:{" "}
                    {settingsForm.bookingEnabled ? "Enabled" : "Disabled"}
                  </button>
                </div>
                <p className="admin-media-status">
                  Toggles apply to the public menu immediately. Use the button below after editing text fields.
                </p>
                <button type="submit" className="sheet-primary-btn">
                  Save Cafe Settings
                </button>
              </form>
            )}
          </>
        )}
      </div>
    </div>
  );
}
