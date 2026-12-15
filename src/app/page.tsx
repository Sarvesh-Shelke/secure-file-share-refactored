"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "@/lib/session-context";

export default function HomePage() {
  const { session, loading } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    router.replace(session ? "/dashboard/" : "/login/");
  }, [session, loading, router]);

  return (
    <div className="flex items-center justify-center min-h-[50vh]">
      <p className="text-sm text-ink-faint">Loading…</p>
    </div>
  );
}
