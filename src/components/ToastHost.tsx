"use client";

import {
  dismissPersistentToast,
  dismissToast,
  useToasts,
  type Toast,
} from "@/lib/toasts";

function ToastItem({ toast }: { toast: Toast }) {
  const onDismiss = () => {
    if (toast.persistent && toast.key) dismissPersistentToast(toast.key);
    else dismissToast(toast.id);
  };

  return (
    <div
      className={`h-toast h-toast-${toast.kind}${toast.persistent ? " is-persistent" : ""}`}
      role={toast.kind === "danger" || toast.kind === "warn" ? "alert" : "status"}
      aria-live={toast.persistent ? "polite" : "polite"}
    >
      <p className="h-toast-message">{toast.message}</p>
      <button type="button" className="h-toast-dismiss" aria-label="Dismiss" onClick={onDismiss}>
        ×
      </button>
    </div>
  );
}

/** Global toast stack — mount once in the root layout. */
export default function ToastHost() {
  const toasts = useToasts();
  if (toasts.length === 0) return null;

  return (
    <div className="h-toast-host" aria-label="Notifications">
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} />
      ))}
    </div>
  );
}
