"use client";

import { MotionConfig } from "framer-motion";
import type { ReactNode } from "react";

/** Visitors who ask the system for reduced motion get every animation finished instantly. */
export function MotionRoot({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
