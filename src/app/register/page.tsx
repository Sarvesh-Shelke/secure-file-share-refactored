"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { AuthForm } from "@/components/AuthForm";
import { Header } from "@/components/Header";
import { useSession } from "@/lib/session-context";

export default function RegisterPage() {
  const { session, loading } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (!loading && session) router.replace("/dashboard/");
  }, [session, loading, router]);

  if (loading || session) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <p className="text-sm text-ink-faint">Loading…</p>
      </div>
    );
  }

  return (
    <>
      <Header />
      <div className="flex flex-col items-center gap-6 mt-12">
        <h2 className="text-xl font-medium text-ink">Create account</h2>
        <AuthForm mode="register" />
        <p className="text-sm text-ink-muted">
          Already have an account?{" "}
          <Link href="/login/" className="text-accent hover:underline">
            Log in
          </Link>
        </p>
      </div>
    </>
  );
}
