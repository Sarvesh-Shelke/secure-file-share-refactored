"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Header } from "@/components/Header";
import { FileUpload } from "@/components/FileUpload";
import { FileList } from "@/components/FileList";
import { useSession } from "@/lib/session-context";
import { listMyFiles, listSharedWithMe } from "@/lib/files";
import type { FileListItem } from "@/lib/types";

export default function DashboardPage() {
  const { session, loading } = useSession();
  const router = useRouter();
  const [mine, setMine] = useState<FileListItem[]>([]);
  const [shared, setShared] = useState<FileListItem[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const refresh = useCallback(async () => {
    if (!session) return;
    setRefreshing(true);
    try {
      const [m, s] = await Promise.all([
        listMyFiles(session),
        listSharedWithMe(session),
      ]);
      setMine(m);
      setShared(s);
    } finally {
      setRefreshing(false);
    }
  }, [session]);

  useEffect(() => {
    if (!loading && !session) {
      router.replace("/login/");
    }
  }, [session, loading, router]);

  useEffect(() => {
    if (session) refresh();
  }, [session, refresh]);

  if (loading || !session) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <p className="text-sm text-ink-faint">Loading…</p>
      </div>
    );
  }

  return (
    <>
      <Header />
      <div className="flex flex-col gap-8">
        <FileUpload onUploaded={refresh} />
        {refreshing && (
          <p className="text-xs text-ink-faint">Refreshing…</p>
        )}
        <FileList
          files={mine}
          title="My files"
          emptyMessage="No files yet. Upload one above."
          onChanged={refresh}
        />
        <FileList
          files={shared}
          title="Shared with me"
          emptyMessage="Nothing has been shared with you."
          onChanged={refresh}
        />
      </div>
    </>
  );
}
