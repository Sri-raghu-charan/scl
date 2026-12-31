const HEX_COLOR_RE = /^#([0-9a-fA-F]{6})$/;

interface Rgb {
  r: number;
  g: number;
  b: number;
}

function parseHex(hex: string): Rgb {
  const match = HEX_COLOR_RE.exec(hex.trim());
  if (!match || !match[1]) {
    throw new Error(`Invalid 6-digit hex color: ${hex}`);
  }
  const int = Number.parseInt(match[1], 16);
  return {
    r: (int >> 16) & 255,
    g: (int >> 8) & 255,
    b: int & 255,
  };
}

function toHex({ r, g, b }: Rgb): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    "#" +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, "0"))
      .join("")
      .toUpperCase()
  );
}

function linearize(channel: number): number {
  const s = channel / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

export function relativeLuminance(hex: string): number {
  const { r, g, b } = parseHex(hex);
  return 0.2126 * linearize(r) + 0.7152 * linearize(g) + 0.0722 * linearize(b);
}

export function contrastRatio(
  foregroundHex: string,
  backgroundHex: string,
): number {
  const l1 = relativeLuminance(foregroundHex);
  const l2 = relativeLuminance(backgroundHex);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * Shifts a school's chosen accent color darker (on light backgrounds) or lighter
 * (on dark backgrounds) until it satisfies at least `minRatio` (default WCAG AA 4.5:1).
 */
export function adjustAccentForAa(
  accentHex: string,
  backgroundHex = "#FFFFFF",
  minRatio = 4.5,
): string {
  let rgb = parseHex(accentHex);
  if (contrastRatio(toHex(rgb), backgroundHex) >= minRatio) {
    return toHex(rgb);
  }

  const bgLum = relativeLuminance(backgroundHex);
  const target: Rgb =
    bgLum > 0.5 ? { r: 0, g: 0, b: 0 } : { r: 255, g: 255, b: 255 };

  for (let step = 1; step <= 40; step++) {
    const t = step / 40;
    const candidate: Rgb = {
      r: rgb.r + (target.r - rgb.r) * t,
      g: rgb.g + (target.g - rgb.g) * t,
      b: rgb.b + (target.b - rgb.b) * t,
    };
    const hex = toHex(candidate);
    if (contrastRatio(hex, backgroundHex) >= minRatio) {
      return hex;
    }
  }
  rgb = target;
  return toHex(rgb);
}
