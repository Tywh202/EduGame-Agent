// Campaigns and preferences from earlier builds used the same game-specific suffix.
export function readChronicleSetting(key) {
  try {
    const value = localStorage.getItem(key);
    if (value !== null) return value;
    const suffix = key.slice('edugame'.length);
    for (const previous of Object.keys(localStorage)) {
      if (previous.slice(previous.indexOf('.')) !== suffix) continue;
      const saved = localStorage.getItem(previous);
      if (saved === null) continue;
      try { localStorage.setItem(key, saved); } catch { /* Browsers can still read a full store. */ }
      return saved;
    }
  } catch { /* Storage is optional in private browsing. */ }
  return null;
}
