export const TOUCH_CONFIG_STORAGE_KEY = 'michifight_touch_config_v1';

export const TOUCH_CONFIG_LIMITS = {
  minScale: 0.75,
  maxScale: 1.45,
  minOpacity: 0.2,
  maxOpacity: 0.95
};

export const DEFAULT_TOUCH_CONFIG = {
  scale: 1.0,
  opacity: 0.8,
  groups: {
    left: { x: 0.0, y: 1.0 },
    right: { x: 1.0, y: 1.0 }
  }
};

function clamp(value, min, max, fallback) {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

function cloneDefaultConfig() {
  return {
    scale: DEFAULT_TOUCH_CONFIG.scale,
    opacity: DEFAULT_TOUCH_CONFIG.opacity,
    groups: {
      left: { ...DEFAULT_TOUCH_CONFIG.groups.left },
      right: { ...DEFAULT_TOUCH_CONFIG.groups.right }
    }
  };
}

export function sanitizeTouchConfig(raw) {
  if (!raw || typeof raw !== 'object') {
    return cloneDefaultConfig();
  }
  const left = raw.groups?.left || {};
  const right = raw.groups?.right || {};
  return {
    scale: Number(clamp(raw.scale, TOUCH_CONFIG_LIMITS.minScale, TOUCH_CONFIG_LIMITS.maxScale, DEFAULT_TOUCH_CONFIG.scale).toFixed(2)),
    opacity: Number(clamp(raw.opacity, TOUCH_CONFIG_LIMITS.minOpacity, TOUCH_CONFIG_LIMITS.maxOpacity, DEFAULT_TOUCH_CONFIG.opacity).toFixed(2)),
    groups: {
      left: {
        x: Number(clamp(left.x, 0, 1, DEFAULT_TOUCH_CONFIG.groups.left.x).toFixed(4)),
        y: Number(clamp(left.y, 0, 1, DEFAULT_TOUCH_CONFIG.groups.left.y).toFixed(4))
      },
      right: {
        x: Number(clamp(right.x, 0, 1, DEFAULT_TOUCH_CONFIG.groups.right.x).toFixed(4)),
        y: Number(clamp(right.y, 0, 1, DEFAULT_TOUCH_CONFIG.groups.right.y).toFixed(4))
      }
    }
  };
}

function getStorage(storage) {
  if (storage) return storage;
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

export function loadTouchConfig(storage) {
  const store = getStorage(storage);
  if (!store) return cloneDefaultConfig();
  try {
    const raw = store.getItem(TOUCH_CONFIG_STORAGE_KEY);
    if (!raw) return cloneDefaultConfig();
    return sanitizeTouchConfig(JSON.parse(raw));
  } catch {
    return cloneDefaultConfig();
  }
}

export function saveTouchConfig(config, storage) {
  const clean = sanitizeTouchConfig(config);
  const store = getStorage(storage);
  if (store) {
    try {
      store.setItem(TOUCH_CONFIG_STORAGE_KEY, JSON.stringify(clean));
    } catch {
      // Ignore storage errors in private browsing mode
    }
  }
  return clean;
}

export function resetTouchConfig(storage) {
  const def = cloneDefaultConfig();
  return saveTouchConfig(def, storage);
}

/**
 * Computes clamped pixel { left, top } for a scaled control group inside safeBounds.
 * safeBounds = { minX, maxX, minY, maxY }
 */
export function computeGroupPosition(normPos, groupSize, safeBounds) {
  const availW = Math.max(0, (safeBounds.maxX - safeBounds.minX) - groupSize.width);
  const availH = Math.max(0, (safeBounds.maxY - safeBounds.minY) - groupSize.height);
  const nx = clamp(normPos?.x, 0, 1, 0);
  const ny = clamp(normPos?.y, 0, 1, 1);
  return {
    left: Math.round(safeBounds.minX + nx * availW),
    top: Math.round(safeBounds.minY + ny * availH)
  };
}

/**
 * Converts a clamped pixel { left, top } back into normalized [0..1] anchor coords.
 */
export function pixelToNorm(left, top, groupSize, safeBounds) {
  const availW = Math.max(0, (safeBounds.maxX - safeBounds.minX) - groupSize.width);
  const availH = Math.max(0, (safeBounds.maxY - safeBounds.minY) - groupSize.height);
  const clampedLeft = Math.min(safeBounds.minX + availW, Math.max(safeBounds.minX, left));
  const clampedTop = Math.min(safeBounds.minY + availH, Math.max(safeBounds.minY, top));
  return {
    x: availW > 0 ? Number(((clampedLeft - safeBounds.minX) / availW).toFixed(4)) : 0,
    y: availH > 0 ? Number(((clampedTop - safeBounds.minY) / availH).toFixed(4)) : 1
  };
}
