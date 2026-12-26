// localStorage that never breaks the app: unreadable or full storage falls back to the default

export function readStored(key, fallback, isValid = () => true) {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return value && typeof value === 'object' && isValid(value) ? value : fallback;
  } catch {
    return fallback;
  }
}

export function writeStored(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage is full or blocked; the app still works for this visit
  }
}
