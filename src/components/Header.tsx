"use client";

import { useRouter } from "next/navigation";
import { Button } from "./ui/Button";
import { useSession } from "@/lib/session-context";
import { APP_NAME } from "@/lib/constants";

export function Header() {
  const { session, logout } = useSession();
  const router = useRouter();

  function handleLogout() {
    logout();
    router.push("/login/");
  }

  return (
    <header className="flex items-center justify-between border-b-2 border-accent pb-3 mb-8">
      <h1 className="text-lg font-semibold tracking-tight text-ink">
        {APP_NAME}
      </h1>
      {session && (
        <div className="flex items-center gap-3">
          <span className="text-sm text-ink-muted">{session.username}</span>
          <Button variant="ghost" size="sm" onClick={handleLogout}>
            Log out
          </Button>
        </div>
      )}
    </header>
  );
}
