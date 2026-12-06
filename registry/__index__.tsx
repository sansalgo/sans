/* eslint-disable @typescript-eslint/ban-ts-comment */
/* eslint-disable @typescript-eslint/no-explicit-any */
// @ts-nocheck
// Hand-maintained equivalent of what chanhdai.com's `scripts/build-registry.mts`
// would generate. That script scans registry.json + registry/examples for
// dozens of items; with a single registered component it isn't worth porting
// the generator itself — this file mirrors its exact output shape by hand.
// Add an entry here whenever a new component (and its demo) is registered.

import * as React from "react"

export const Index: Record<string, any> = {
  "scratch-reveal": {
    name: "scratch-reveal",
    description:
      "Redacted text you scratch away with your cursor or finger to reveal what's underneath.",
    type: "registry:ui",
    files: [
      {
        path: "registry/components/scratch-reveal/scratch-reveal.tsx",
        type: "registry:ui",
        target: "",
      },
    ],
    component: React.lazy(async () => {
      const mod =
        await import("@/registry/components/scratch-reveal/scratch-reveal.tsx")
      const exportName =
        Object.keys(mod).find(
          (key) =>
            typeof mod[key] === "function" || typeof mod[key] === "object"
        ) || "scratch-reveal"
      return { default: mod.default || mod[exportName] }
    }),
    categories: ["text"],
    meta: undefined,
  },
  "scratch-reveal-demo": {
    name: "scratch-reveal-demo",
    description: "",
    type: "registry:example",
    files: [
      {
        path: "registry/examples/scratch-reveal-demo.tsx",
        type: "registry:example",
        target: "",
      },
    ],
    component: React.lazy(async () => {
      const mod = await import("@/registry/examples/scratch-reveal-demo.tsx")
      const exportName =
        Object.keys(mod).find(
          (key) =>
            typeof mod[key] === "function" || typeof mod[key] === "object"
        ) || "scratch-reveal-demo"
      return { default: mod.default || mod[exportName] }
    }),
    categories: undefined,
    meta: undefined,
  },
  "theme-switch": {
    name: "theme-switch",
    description:
      "A square light/dark toggle whose filled half slides across when the theme changes.",
    type: "registry:ui",
    files: [
      {
        path: "registry/components/theme-switch/theme-switch.tsx",
        type: "registry:ui",
        target: "",
      },
    ],
    component: React.lazy(async () => {
      const mod =
        await import("@/registry/components/theme-switch/theme-switch.tsx")
      const exportName =
        Object.keys(mod).find(
          (key) =>
            typeof mod[key] === "function" || typeof mod[key] === "object"
        ) || "theme-switch"
      return { default: mod.default || mod[exportName] }
    }),
    categories: ["theme"],
    meta: undefined,
  },
  "theme-switch-demo": {
    name: "theme-switch-demo",
    description: "",
    type: "registry:example",
    files: [
      {
        path: "registry/examples/theme-switch-demo.tsx",
        type: "registry:example",
        target: "",
      },
    ],
    component: React.lazy(async () => {
      const mod = await import("@/registry/examples/theme-switch-demo.tsx")
      const exportName =
        Object.keys(mod).find(
          (key) =>
            typeof mod[key] === "function" || typeof mod[key] === "object"
        ) || "theme-switch-demo"
      return { default: mod.default || mod[exportName] }
    }),
    categories: undefined,
    meta: undefined,
  },
}
