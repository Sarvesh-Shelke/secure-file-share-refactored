"use client";

import { useState } from "react";
import { Button } from "./ui/Button";
import { Input } from "./ui/Input";
import { useSession } from "@/lib/session-context";
import { useToast } from "@/lib/toast-context";
import {
  downloadFile,
  shareFile,
  revokeShare,
  removeFile,
  formatSize,
} from "@/lib/files";
import type { FileListItem } from "@/lib/types";

interface FileListProps {
  files: FileListItem[];
  title: string;
  emptyMessage: string;
  onChanged: () => void;
}

export function FileList({
  files,
  title,
  emptyMessage,
  onChanged,
}: FileListProps) {
  const { session } = useSession();
  const { toast } = useToast();
  const [shareTarget, setShareTarget] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);

  async function handleDownload(id: string) {
    if (!session) return;
    setBusy(id);
    try {
      const { blob, name } = await downloadFile(session, id);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = name;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      toast("error", err instanceof Error ? err.message : "Download failed.");
    } finally {
      setBusy(null);
    }
  }

  async function handleShare(id: string) {
    if (!session) return;
    const username = shareTarget[id]?.trim();
    if (!username) {
      toast("error", "Enter a username.");
      return;
    }
    setBusy(id);
    try {
      await shareFile(session, id, username);
      toast("success", "File shared.");
      setShareTarget((prev) => ({ ...prev, [id]: "" }));
      onChanged();
    } catch (err) {
      toast("error", err instanceof Error ? err.message : "Share failed.");
    } finally {
      setBusy(null);
    }
  }

  async function handleRevoke(fileId: string, userId: string) {
    if (!session) return;
    setBusy(fileId);
    try {
      await revokeShare(session, fileId, userId);
      toast("success", "Access removed.");
      onChanged();
    } catch (err) {
      toast("error", err instanceof Error ? err.message : "Revoke failed.");
    } finally {
      setBusy(null);
    }
  }

  async function handleDelete(id: string) {
    if (!session) return;
    setBusy(id);
    try {
      await removeFile(session, id);
      toast("success", "File deleted.");
      onChanged();
    } catch (err) {
      toast("error", err instanceof Error ? err.message : "Delete failed.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <section>
      <h2 className="text-sm font-medium text-ink-muted uppercase tracking-wider mb-3">
        {title}
      </h2>
      {files.length === 0 ? (
        <p className="text-sm text-ink-faint py-4">{emptyMessage}</p>
      ) : (
        <ul className="divide-y divide-border-subtle">
          {files.map((f) => (
            <li key={f.id} className="py-4 flex flex-col gap-2">
              <div className="flex items-center justify-between gap-3">
                <button
                  onClick={() => handleDownload(f.id)}
                  disabled={busy === f.id}
                  className="text-sm text-ink hover:text-accent truncate text-left"
                >
                  {f.name}
                </button>
                <span className="text-xs text-ink-faint shrink-0">
                  {formatSize(f.size)}
                  {f.ownerUsername && (
                    <span className="ml-2">from {f.ownerUsername}</span>
                  )}
                </span>
              </div>

              {f.isOwner && (
                <div className="flex flex-col gap-2">
                  <div className="flex items-center gap-2">
                    <Input
                      placeholder="Share with username"
                      value={shareTarget[f.id] ?? ""}
                      onChange={(e) =>
                        setShareTarget((prev) => ({
                          ...prev,
                          [f.id]: e.target.value,
                        }))
                      }
                      className="max-w-[12rem]"
                    />
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => handleShare(f.id)}
                      loading={busy === f.id}
                    >
                      Share
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() => handleDelete(f.id)}
                      loading={busy === f.id}
                    >
                      Delete
                    </Button>
                  </div>
                  {f.sharedWith.length > 0 && (
                    <ul className="flex flex-wrap gap-2">
                      {f.sharedWith.map((u) => (
                        <li
                          key={u.userId}
                          className="flex items-center gap-1.5 text-xs text-ink-muted bg-surface-overlay rounded px-2 py-1"
                        >
                          {u.username}
                          <button
                            onClick={() => handleRevoke(f.id, u.userId)}
                            className="text-ink-faint hover:text-danger"
                            aria-label={`Remove access for ${u.username}`}
                          >
                            ×
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
