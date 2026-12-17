"use client";

import { useLayoutEffect } from "react";
import { readStoredTheme, applyTheme, type ThemePreference } from "@/lib/theme";

export function ThemeInit() {
  useLayoutEffect(() => {
    const stored = readStoredTheme() ?? "system";
    applyTheme(stored as ThemePreference);
  }, []);

  return null;
}
