import {
  getDirtyTodos,
  saveManyTodos,
  getLastSyncedAt,
  setLastSyncedAt,
} from "./db";

const SYNC_INTERVAL = 30_000;
const RETRY_DELAYS = [1000, 3000, 10_000, 30_000];

let syncTimer = null;
let retryCount = 0;
let syncing = false;
let listeners = [];

export function onSyncStatusChange(fn) {
  listeners.push(fn);
  return () => {
    listeners = listeners.filter((l) => l !== fn);
  };
}

function notify(status) {
  listeners.forEach((fn) => fn(status));
}

export async function sync() {
  if (syncing) return;
  syncing = true;
  notify("syncing");

  try {
    const [dirtyTodos, lastSyncedAt] = await Promise.all([
      getDirtyTodos(),
      getLastSyncedAt(),
    ]);

    const cleanChanges = dirtyTodos.map(({ dirty, ...rest }) => rest);

    const res = await fetch("/api/sync", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lastSyncedAt, changes: cleanChanges }),
    });

    if (!res.ok) throw new Error(`Sync failed: ${res.status}`);

    const { serverChanges, syncedAt } = await res.json();

    const mergedChanges = serverChanges.map((t) => ({ ...t, dirty: false }));

    const confirmedIds = new Set(serverChanges.map((t) => t.id));
    const confirmedDirty = dirtyTodos
      .filter((t) => !confirmedIds.has(t.id))
      .map((t) => ({ ...t, dirty: false }));

    await saveManyTodos([...mergedChanges, ...confirmedDirty]);
    await setLastSyncedAt(syncedAt);

    retryCount = 0;
    notify("synced");
    return true;
  } catch {
    const delay = RETRY_DELAYS[Math.min(retryCount, RETRY_DELAYS.length - 1)];
    retryCount++;
    notify("error");
    setTimeout(() => {
      if (navigator.onLine) sync();
    }, delay);
    return false;
  } finally {
    syncing = false;
  }
}

export function startAutoSync() {
  stopAutoSync();
  sync();
  syncTimer = setInterval(() => {
    if (navigator.onLine) sync();
  }, SYNC_INTERVAL);

  window.addEventListener("online", handleOnline);
  window.addEventListener("offline", handleOffline);
}

export function stopAutoSync() {
  if (syncTimer) {
    clearInterval(syncTimer);
    syncTimer = null;
  }
  window.removeEventListener("online", handleOnline);
  window.removeEventListener("offline", handleOffline);
}

function handleOnline() {
  retryCount = 0;
  notify("online");
  sync();
}

function handleOffline() {
  notify("offline");
}
