"use client";

import {
  ChefHat,
  Code2,
  Compass,
  HeartPulse,
  Sparkles,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import type { ModeIconName } from "@/lib/constants";
import { cn } from "@/lib/utils";

export const MODE_ICONS: Record<ModeIconName, LucideIcon> = {
  sparkles: Sparkles,
  code: Code2,
  build: Compass,
  chef: ChefHat,
  earn: Wallet,
  life: HeartPulse,
  move: HeartPulse,
  wallet: Wallet,
  compass: Compass,
  heart: HeartPulse,
};

export function ModeIcon({
  name,
  className,
}: {
  name: ModeIconName;
  className?: string;
}) {
  const Icon = MODE_ICONS[name] ?? Sparkles;
  return <Icon className={cn("size-4", className)} aria-hidden="true" />;
}
