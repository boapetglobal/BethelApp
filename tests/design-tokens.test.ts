import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

/**
 * Guards the design system at the token layer.
 *
 * The reference app shipped 2.8:1 grey-on-white body text; this test makes that
 * class of regression fail CI instead of shipping. Values are measured, not
 * assumed: see docs/DESIGN_SYSTEM.md §1.
 */

const css = readFileSync(
  fileURLToPath(new URL("../app/globals.css", import.meta.url)),
  "utf8",
);

type Tokens = Record<string, string>;

function parseBlock(selector: string): Tokens {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = css.match(new RegExp(`${escaped}\\s*\\{([\\s\\S]*?)\\n\\}`));
  if (!match?.[1]) throw new Error(`Token block not found: ${selector}`);

  const tokens: Tokens = {};
  for (const line of match[1].split("\n")) {
    const declaration = line.match(/--([\w-]+):\s*(#[0-9a-fA-F]{6})\s*;/);
    if (declaration?.[1] && declaration[2]) {
      tokens[declaration[1]] = declaration[2].toLowerCase();
    }
  }
  return tokens;
}

function luminance(hex: string): number {
  const clean = hex.replace("#", "");
  const channels = [0, 2, 4].map((offset) => {
    const value = Number.parseInt(clean.slice(offset, offset + 2), 16) / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  const [r = 0, g = 0, b = 0] = channels;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(foreground: string, background: string): number {
  const a = luminance(foreground);
  const b = luminance(background);
  const light = Math.max(a, b);
  const dark = Math.min(a, b);
  return (light + 0.05) / (dark + 0.05);
}

const light = parseBlock(":root");
const dark = parseBlock('[data-resolved="dark"]');

const AA_NORMAL = 4.5;

describe("design tokens", () => {
  it("defines the full palette in both themes", () => {
    // Every hex-valued token must exist in both themes; a missing dark token
    // silently inherits a light value and breaks contrast on dark surfaces.
    const lightNames = Object.keys(light).sort();
    const darkNames = Object.keys(dark).sort();

    expect(darkNames).toEqual(lightNames);
  });

  it("keeps core text pairs readable in light mode", () => {
    const pairs: Array<[string, string]> = [
      ["text", "surface"],
      ["text", "bg"],
      ["text-2", "surface"],
      ["text-2", "bg"],
      ["royal", "bg"],
      ["gold-ink", "surface"],
      ["danger", "surface"],
    ];

    for (const [fg, bg] of pairs) {
      const foreground = light[fg];
      const background = light[bg];
      expect(foreground, `${fg} missing`).toBeTruthy();
      expect(background, `${bg} missing`).toBeTruthy();
      expect(
        contrast(foreground!, background!),
        `${fg} on ${bg} in light mode`,
      ).toBeGreaterThanOrEqual(AA_NORMAL);
    }
  });

  it("keeps core text pairs readable in dark mode", () => {
    const pairs: Array<[string, string]> = [
      ["text", "surface"],
      ["text", "bg"],
      ["text-2", "surface"],
      ["text-2", "bg"],
      ["royal", "bg"],
      ["danger", "surface"],
    ];

    for (const [fg, bg] of pairs) {
      expect(
        contrast(dark[fg]!, dark[bg]!),
        `${fg} on ${bg} in dark mode`,
      ).toBeGreaterThanOrEqual(AA_NORMAL);
    }
  });

  it("documents that gold is never body text on light surfaces", () => {
    // This is a deliberate constraint, not an oversight: gold on white is 2.1:1.
    expect(contrast(light["gold"]!, light["surface"]!)).toBeLessThan(AA_NORMAL);
    // …but it is perfectly legible on navy, where it is used.
    expect(contrast(light["gold"]!, light["navy"]!)).toBeGreaterThanOrEqual(AA_NORMAL);
  });

  it("keeps the shell inset tokens defined in one place", () => {
    expect(css).toContain("--shell-bottom:");
    expect(css).toContain("--shell-nav-h:");
    // The bottom nav must account for iOS home-indicator inset.
    expect(css).toContain("env(safe-area-inset-bottom)");
  });
});
