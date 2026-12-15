"use client";

import clsx from "clsx";
import { useToast } from "@/lib/toast-context";

export function ToastContainer() {
  const { toasts, dismiss } = useToast();

  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm"
      role="status"
      aria-live="polite"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className={clsx(
            "flex items-start gap-3 px-4 py-3 rounded border text-sm shadow-lg",
            t.type === "success" &&
              "bg-surface-raised border-accent/40 text-ink",
            t.type === "error" &&
              "bg-surface-raised border-danger/40 text-ink",
            t.type === "info" &&
              "bg-surface-raised border-border text-ink"
          )}
        >
          <span className="flex-1">{t.text}</span>
          <button
            onClick={() => dismiss(t.id)}
            className="text-ink-faint hover:text-ink shrink-0"
            aria-label="Dismiss"
          >
            ×
          </button>
        </div>
      ))}
    </div>
  );
}
