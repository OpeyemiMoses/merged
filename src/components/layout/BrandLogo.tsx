"use client";

import React from "react";
import { useTheme } from "@/components/providers/AppProviders";

export function BrandLogo({
  compact = false,
  forceVariant,
}: {
  compact?: boolean;
  forceVariant?: "dark" | "light";
}) {
  const { theme } = useTheme();
  const mode = forceVariant ?? theme;

  if (compact) {
    return (
      <img
        src={mode === "dark" ? "/brand/logo-mark-dark.svg" : "/brand/logo-mark-light.svg"}
        alt="Merged"
        width={30}
        height={30}
        className="h-[30px] w-[30px] shrink-0"
      />
    );
  }

  return (
    <img
      src={mode === "dark" ? "/brand/logo-lockup-dark.svg" : "/brand/logo-lockup-light.svg"}
      alt="Merged"
      width={142}
      height={25}
      className="h-[25px] w-auto shrink-0"
    />
  );
}
