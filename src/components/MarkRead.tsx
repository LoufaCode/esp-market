"use client";

import { useEffect } from "react";
import { markNotificationsRead } from "@/app/actions/social";

/** Ouvrir « Mes suivis » marque les notifications comme lues. */
export function MarkRead() {
  useEffect(() => {
    markNotificationsRead().catch(() => {});
  }, []);
  return null;
}
