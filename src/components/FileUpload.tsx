"use client";

import { useRef, useState, type ChangeEvent } from "react";
import { Button } from "./ui/Button";
import { useSession } from "@/lib/session-context";
import { useToast } from "@/lib/toast-context";
import { uploadFile } from "@/lib/files";
import { MAX_FILE_SIZE } from "@/lib/constants";
import { formatSize } from "@/lib/files";

interface FileUploadProps {
  onUploaded: () => void;
}

export function FileUpload({ onUploaded }: FileUploadProps) {
  const { session } = useSession();
  const { toast } = useToast();
  const inputRef = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState<File | null>(null);

  function handleChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] ?? null;
    setSelected(file);
  }

  async function handleUpload() {
    if (!session || !selected) return;
    if (selected.size > MAX_FILE_SIZE) {
      toast("error", "File is larger than 25 MB.");
      return;
    }
    setLoading(true);
    try {
      await uploadFile(session, selected);
      toast("success", "File encrypted and uploaded.");
      setSelected(null);
      if (inputRef.current) inputRef.current.value = "";
      onUploaded();
    } catch (err) {
      toast("error", err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 p-4 rounded border border-border bg-surface-raised">
      <input
        ref={inputRef}
        type="file"
        onChange={handleChange}
        className="text-sm text-ink-muted file:mr-3 file:py-1.5 file:px-3 file:rounded file:border-0 file:text-sm file:font-medium file:bg-surface-overlay file:text-ink hover:file:bg-border-subtle file:cursor-pointer cursor-pointer"
      />
      <div className="flex items-center gap-2">
        {selected && (
          <span className="text-xs text-ink-faint whitespace-nowrap">
            {formatSize(selected.size)}
          </span>
        )}
        <Button
          onClick={handleUpload}
          loading={loading}
          disabled={!selected}
          size="sm"
        >
          Encrypt and upload
        </Button>
      </div>
    </div>
  );
}
