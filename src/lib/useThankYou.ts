"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

export function useThankYou() {
  const router = useRouter();
  const [redirecting, startTransition] = useTransition();

  function thankYou(reference: string) {
    startTransition(() => {
      router.push("/thank-you?ref=" + encodeURIComponent(reference));
    });
  }

  return { redirecting, thankYou };
}
