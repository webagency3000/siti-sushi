"use client";

import { motion, useReducedMotion } from "framer-motion";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/** Geometric page transition: a red slab sweeps across on every navigation. */
export default function Template({ children }: { children: ReactNode }) {
  const reduce = useReducedMotion();
  const admin = usePathname().startsWith("/admin");
  return (
    <>
      {!reduce && !admin && (
        <motion.div
          aria-hidden
          className="pointer-events-none fixed inset-0 z-[60] origin-top bg-blood"
          initial={{ scaleY: 1 }}
          animate={{ scaleY: 0 }}
          transition={{ duration: 0.6, ease: [0.76, 0, 0.24, 1] }}
        />
      )}
      {children}
    </>
  );
}
