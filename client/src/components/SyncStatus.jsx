import { useState, useEffect } from "react";
import { onSyncStatusChange } from "../syncEngine";

const STATUS_CONFIG = {
  syncing:  { text: "Syncing...",  className: "status-syncing" },
  synced:   { text: "Synced",      className: "status-synced" },
  offline:  { text: "Offline",     className: "status-offline" },
  online:   { text: "Online",      className: "status-online" },
  error:    { text: "Sync failed", className: "status-error" },
  idle:     { text: "",            className: "" },
};

export default function SyncStatus() {
  const [status, setStatus] = useState(navigator.onLine ? "idle" : "offline");

  useEffect(() => {
    return onSyncStatusChange(setStatus);
  }, []);

  const config = STATUS_CONFIG[status] || STATUS_CONFIG.idle;
  if (!config.text) return null;

  return <span className={`sync-status ${config.className}`}>{config.text}</span>;
}
