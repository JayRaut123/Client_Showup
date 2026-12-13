import React, { useEffect, useRef, useState } from "react";
import { FALLBACK_FOOD_IMAGE, isPlayableVideoUrl } from "../data/menuData";
import { ExpandIcon, PlayIcon, VolumeOffIcon } from "./Icons";

export default function FoodVideo({
  categoryId,
  categoryName,
  videoUrl,
  poster,
  durationLabel = "0:12",
  isActive,
}) {
  const videoRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [previewNotice, setPreviewNotice] = useState(false);
  const [posterSrc, setPosterSrc] = useState(poster || FALLBACK_FOOD_IMAGE);

  const hasValidVideo = isPlayableVideoUrl(videoUrl) && !hasError;

  useEffect(() => {
    setPosterSrc(poster || FALLBACK_FOOD_IMAGE);
    setHasError(false);
    setIsPlaying(false);
    setPreviewNotice(false);
  }, [categoryId, poster, videoUrl]);

  useEffect(() => {
    if (!isActive && videoRef.current) {
      videoRef.current.pause();
      setIsPlaying(false);
    }
    if (!isActive) {
      setPreviewNotice(false);
    }
  }, [isActive]);

  const handlePlayClick = () => {
    if (!hasValidVideo) {
      setPreviewNotice((prev) => !prev);
      return;
    }

    const el = videoRef.current;
    if (!el) return;
    el.muted = true;
    const playPromise = el.play();
    if (playPromise && typeof playPromise.then === "function") {
      playPromise
        .then(() => {
          setIsPlaying(true);
        })
        .catch(() => {
          setHasError(true);
          setIsPlaying(false);
        });
    } else {
      setIsPlaying(true);
    }
  };

  const handleFullscreen = (event) => {
    event.stopPropagation();
    const el = videoRef.current;
    if (hasValidVideo && el && el.requestFullscreen) {
      el.requestFullscreen().catch(() => {});
    } else if (!hasValidVideo) {
      setPreviewNotice(true);
    }
  };

  return (
    <div className="food-video-shell">
      <div className="food-video-frame">
        {hasValidVideo ? (
          <video
            ref={videoRef}
            className="food-video-element"
            src={videoUrl.trim()}
            poster={posterSrc}
            muted
            playsInline
            preload="metadata"
            controls={isPlaying}
            onPlay={() => setIsPlaying(true)}
            onPause={() => setIsPlaying(false)}
            onEnded={() => setIsPlaying(false)}
            onError={() => {
              setHasError(true);
              setIsPlaying(false);
            }}
            aria-label={`${categoryName} kitchen preparation video`}
          />
        ) : (
          <img
            className="food-video-poster"
            src={posterSrc}
            alt={`${categoryName} editorial dish preview`}
            loading={isActive ? "eager" : "lazy"}
            onError={() => {
              if (posterSrc !== FALLBACK_FOOD_IMAGE) {
                setPosterSrc(FALLBACK_FOOD_IMAGE);
              }
            }}
          />
        )}

        {(!isPlaying || !hasValidVideo) && (
          <>
            <div className="food-video-scrim" aria-hidden="true" />
            <button
              type="button"
              className="food-video-play-btn"
              onClick={handlePlayClick}
              aria-label={
                hasValidVideo
                  ? `Play ${categoryName} video`
                  : `${categoryName} dish preview`
              }
            >
              <PlayIcon size={24} />
            </button>

            <div className="food-video-hud">
              <span className="food-video-time">
                {hasError ? "Preview unavailable" : `0:00 / ${durationLabel}`}
              </span>
              <div className="food-video-hud-icons">
                <span className="food-video-hud-icon" title="Muted by default">
                  <VolumeOffIcon size={15} />
                </span>
                <button
                  type="button"
                  className="food-video-hud-btn"
                  onClick={handleFullscreen}
                  aria-label="Expand preview"
                >
                  <ExpandIcon size={14} />
                </button>
              </div>
            </div>
          </>
        )}

        {previewNotice && !hasValidVideo && (
          <div
            className="food-video-notice"
            role="status"
            onClick={() => setPreviewNotice(false)}
          >
            <span>
              Chef&apos;s reel ready — paste your MP4 URL in{" "}
              <code>src/data/menuData.js</code> for{" "}
              <strong>{categoryName}</strong>.
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
