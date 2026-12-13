/**
 * Configurable Page-Turn Sound Controller
 * -------------------------------------
 * To replace the page-turn audio, swap `public/assets/sounds/page-turn.mp3`
 * or update `PAGE_TURN_SOUND` below to your new audio file path/URL.
 */

const ASSET_BASE =
  (typeof import.meta !== "undefined" && import.meta.env?.BASE_URL) || "/";

export const PAGE_TURN_SOUND = `${ASSET_BASE}assets/sounds/page-turn.mp3`;

const SOUND_VOLUME = 0.28;
const MIN_RETRIGGER_MS = 260;

let sharedAudio = null;
let audioUnavailable = false;
let lastPlayedTimestamp = 0;

function getAudioInstance() {
  if (typeof window === "undefined" || typeof Audio === "undefined") {
    return null;
  }
  if (audioUnavailable) {
    return null;
  }
  if (!sharedAudio) {
    try {
      const audio = new Audio(PAGE_TURN_SOUND);
      audio.preload = "auto";
      audio.volume = SOUND_VOLUME;
      audio.addEventListener("error", () => {
        audioUnavailable = true;
      });
      sharedAudio = audio;
    } catch {
      audioUnavailable = true;
      return null;
    }
  }
  return sharedAudio;
}

export function preloadPageTurnSound() {
  const audio = getAudioInstance();
  if (audio && typeof audio.load === "function") {
    try {
      audio.load();
    } catch {
      // Ignore preload errors silently
    }
  }
}

export function playPageTurnSound(enabled = true) {
  if (!enabled || audioUnavailable) return;

  const now = typeof performance !== "undefined" ? performance.now() : Date.now();
  if (now - lastPlayedTimestamp < MIN_RETRIGGER_MS) {
    return;
  }

  const audio = getAudioInstance();
  if (!audio) return;

  lastPlayedTimestamp = now;

  try {
    if (!audio.paused) {
      audio.pause();
    }
    audio.currentTime = 0;
    audio.volume = SOUND_VOLUME;
    const playResult = audio.play();
    if (playResult && typeof playResult.catch === "function") {
      playResult.catch(() => {
        // Gracefully ignore browser autoplay or missing-file rejections
      });
    }
  } catch {
    // Never surface sound playback exceptions to console
  }
}
