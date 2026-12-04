"use client";

import * as React from "react";

import { useRouter } from "next/navigation";

export function AuthGuard() {
  const router = useRouter();

  React.useEffect(() => {
    if (typeof window === "undefined") return;
    const token = localStorage.getItem("onixe_auth_token");
    if (!token) {
      router.replace("/auth/login");
    }
  }, [router]);

  return null;
}
