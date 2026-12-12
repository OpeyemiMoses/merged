"use client";

import React from "react";
import { useTheme } from "@/components/providers/AppProviders";

export function BrandLogo({ compact = false }: { compact?: boolean }) {
  const { theme } = useTheme();

  if (compact) {
    return (
      <img
        src={theme === "light" ? "/brand/logo-mark-light.svg" : "/brand/logo-mark-dark.svg"}
        alt="Merged"
        width={30}
        height={30}
        className="h-[30px] w-[30px] shrink-0"
      />
    );
  }

  return (
    <img
      src={theme === "light" ? "/brand/logo-lockup-light.svg" : "/brand/logo-lockup-dark.svg"}
      alt="Merged"
      width={148}
      height={26}
      className="h-[26px] w-auto shrink-0"
    />
  );
}
