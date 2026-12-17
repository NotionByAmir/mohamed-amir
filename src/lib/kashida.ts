export interface ZwjKashidaParts {
  rightSegment: string;
  leftSegment: string;
  year: string;
}

export interface KashidaMetrics {
  baselineY: number;
  strokeWidth: number;
}

/**
 * Pure ZWJ (U+200D) contextual Arabic joiner split with strictly 0 tatweel (U+0640).
 */
export function buildZwjKashidaParts(): ZwjKashidaParts {
  return {
    rightSegment: "ص\u200D",
    leftSegment: "\u200Dنع",
    year: "2027",
  };
}

export function measureArabicBaselineMetrics(fontSpec = '600 34px "IBM Plex Sans Arabic"'): KashidaMetrics {
  if (typeof document === "undefined") {
    return { baselineY: 22.8, strokeWidth: 2.5 };
  }
  try {
    const canvas = document.createElement("canvas");
    canvas.width = 160;
    canvas.height = 64;
    const ctx = canvas.getContext("2d");
    if (!ctx) return { baselineY: 22.8, strokeWidth: 2.5 };
    ctx.font = fontSpec;
    const metrics = ctx.measureText("صنع");
    const ascent = metrics.actualBoundingBoxAscent || 23;
    // Align with the Arabic horizontal connecting stem rather than the descender bowl
    const baselineY = Math.max(19, Math.min(25, Number((ascent * 0.92).toFixed(1))));
    return { baselineY, strokeWidth: 2.5 };
  } catch {
    return { baselineY: 22.8, strokeWidth: 2.5 };
  }
}
