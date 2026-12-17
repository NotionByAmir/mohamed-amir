export interface KashidaWordParts {
  word: string;
  rightSegment: string;
  leftSegment: string;
}

export interface ArabicStemMetrics {
  fontSpec: string;
  rightInkWidth: number;
  rightInkMinOffset: number;
  leftInkWidth: number;
  leftInkMinOffset: number;
  stemYOffset: number;
  stemThickness: number;
  measured: boolean;
}

export interface RenderKashidaOptions {
  stretchPx: number;
  inkColor: string;
  accentColor: string;
  showHandles: boolean;
  metrics: ArabicStemMetrics;
  fontSpec?: string;
}

const DEFAULT_FONT = '600 42px "IBM Plex Sans Arabic", "Plus Jakarta Sans", sans-serif';

const FALLBACK_STEM_METRICS: ArabicStemMetrics = {
  fontSpec: DEFAULT_FONT,
  rightInkWidth: 21,
  rightInkMinOffset: -10.5,
  leftInkWidth: 52,
  leftInkMinOffset: -26,
  stemYOffset: -4.2,
  stemThickness: 3.4,
  measured: false,
};

/**
 * Contextual Arabic joiner segments for "بيان" (Clarity) with strictly 0 tatweel (U+0640).
 */
export function buildKashidaWordParts(): KashidaWordParts {
  return {
    word: "بيان",
    rightSegment: "ب\u200D",
    leftSegment: "\u200Dيان",
  };
}

function scanSegmentInk(
  ctx: CanvasRenderingContext2D,
  text: string,
  fontSpec: string,
  cx: number,
  baselineY: number,
  edgeSide: "left" | "right",
) {
  const width = 240;
  const height = 120;
  ctx.clearRect(0, 0, width, height);
  ctx.font = fontSpec;
  ctx.textBaseline = "alphabetic";
  ctx.direction = "rtl";
  ctx.textAlign = "center";
  ctx.fillStyle = "#000000";
  ctx.fillText(text, cx, baselineY);

  const img = ctx.getImageData(0, 0, width, height).data;
  let minX = width;
  let maxX = -1;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const a = img[(y * width + x) * 4 + 3] ?? 0;
      if (a >= 32) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
      }
    }
  }

  if (maxX < minX) {
    return null;
  }

  // Scan the horizontal baseline stem band only, ignoring dots below baselineY + 4
  const bandTop = Math.max(0, Math.round(baselineY - 14));
  const bandBottom = Math.min(height - 1, Math.round(baselineY + 4));
  const colStart =
    edgeSide === "left"
      ? Math.min(maxX, minX + 1)
      : Math.max(minX, maxX - 5);
  const colEnd =
    edgeSide === "left"
      ? Math.min(maxX, minX + 5)
      : Math.max(minX, maxX - 1);

  let stemTopSum = 0;
  let stemBottomSum = 0;
  let stemCols = 0;

  for (let x = colStart; x <= colEnd; x++) {
    let colTop = -1;
    let colBottom = -1;
    for (let y = bandTop; y <= bandBottom; y++) {
      const a = img[(y * width + x) * 4 + 3] ?? 0;
      if (a >= 96) {
        if (colTop === -1) colTop = y;
        colBottom = y;
      }
    }
    if (colTop !== -1 && colBottom >= colTop && colBottom - colTop <= 10) {
      stemTopSum += colTop;
      stemBottomSum += colBottom;
      stemCols += 1;
    }
  }

  const avgTop = stemCols > 0 ? stemTopSum / stemCols : baselineY - 6;
  const avgBottom = stemCols > 0 ? stemBottomSum / stemCols : baselineY - 2.4;

  return {
    minX,
    maxX,
    inkWidth: maxX - minX + 1,
    minOffset: minX - cx,
    stemCenterY: (avgTop + avgBottom) / 2,
    stemThickness: Math.max(2.6, avgBottom - avgTop + 1),
  };
}

/**
 * Measures the exact horizontal stem baseline Y and stroke thickness of "بيان"
 * from an offscreen canvas so the stretched connector welds flush into both glyphs.
 */
export function measureArabicStemMetrics(fontSpec = DEFAULT_FONT): ArabicStemMetrics {
  if (typeof document === "undefined") {
    return { ...FALLBACK_STEM_METRICS, fontSpec };
  }
  try {
    const canvas = document.createElement("canvas");
    canvas.width = 240;
    canvas.height = 120;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return { ...FALLBACK_STEM_METRICS, fontSpec };

    const parts = buildKashidaWordParts();
    const cx = 120;
    const baselineY = 78;

    const rightScan = scanSegmentInk(ctx, parts.rightSegment, fontSpec, cx, baselineY, "left");
    const leftScan = scanSegmentInk(ctx, parts.leftSegment, fontSpec, cx, baselineY, "right");

    if (!rightScan || !leftScan) {
      return { ...FALLBACK_STEM_METRICS, fontSpec };
    }

    const stemCenterY = (rightScan.stemCenterY + leftScan.stemCenterY) / 2;
    const stemThickness = Math.max(
      2.6,
      Math.min(7.5, (rightScan.stemThickness + leftScan.stemThickness) / 2),
    );

    return {
      fontSpec,
      rightInkWidth: rightScan.inkWidth,
      rightInkMinOffset: rightScan.minOffset,
      leftInkWidth: leftScan.inkWidth,
      leftInkMinOffset: leftScan.minOffset,
      stemYOffset: Number((stemCenterY - baselineY).toFixed(2)),
      stemThickness: Number(stemThickness.toFixed(2)),
      measured: true,
    };
  } catch {
    return { ...FALLBACK_STEM_METRICS, fontSpec };
  }
}

/**
 * Renders the complete Arabic word on a single unified HiDPI canvas with a
 * pixel-matched calligraphic bridge overlapping both glyph edges by 2.5px.
 */
export function renderKashidaCanvas(
  canvas: HTMLCanvasElement,
  options: RenderKashidaOptions,
): void {
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return;

  const cssW = Math.max(160, canvas.clientWidth || 280);
  const cssH = Math.max(64, canvas.clientHeight || 76);
  const dpr = Math.min(3, Math.max(1, typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1));

  const targetW = Math.round(cssW * dpr);
  const targetH = Math.round(cssH * dpr);
  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
  }

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, cssW, cssH);

  const { metrics, inkColor, accentColor, showHandles } = options;
  const fontSpec = options.fontSpec ?? metrics.fontSpec;
  const parts = buildKashidaWordParts();

  const maxStretch = Math.max(
    14,
    cssW - 28 - metrics.leftInkWidth - metrics.rightInkWidth,
  );
  const stretchPx = Math.max(8, Math.min(maxStretch, options.stretchPx));

  const totalWidth = metrics.leftInkWidth + stretchPx + metrics.rightInkWidth;
  const startX = (cssW - totalWidth) / 2;
  const baselineY = Math.round(cssH * 0.6);

  const leftDrawCenterX = startX - metrics.leftInkMinOffset;
  const rightDrawCenterX = startX + metrics.leftInkWidth + stretchPx - metrics.rightInkMinOffset;

  ctx.font = fontSpec;
  ctx.textBaseline = "alphabetic";
  ctx.direction = "rtl";
  ctx.textAlign = "center";
  ctx.fillStyle = inkColor;

  ctx.fillText(parts.leftSegment, leftDrawCenterX, baselineY);
  ctx.fillText(parts.rightSegment, rightDrawCenterX, baselineY);

  const joinLeftX = startX + metrics.leftInkWidth - 1;
  const joinRightX = startX + metrics.leftInkWidth + stretchPx;
  const yStem = baselineY + metrics.stemYOffset;
  const x0 = joinLeftX - 2.5;
  const x1 = joinRightX + 2.5;
  const span = x1 - x0;
  const bow = Math.min(2.4, Math.max(0, (stretchPx - 8) * 0.025));

  ctx.save();
  ctx.strokeStyle = inkColor;
  ctx.lineWidth = metrics.stemThickness;
  ctx.lineCap = "butt";
  ctx.beginPath();
  ctx.moveTo(x0, yStem);
  ctx.bezierCurveTo(
    x0 + span * 0.34,
    yStem + bow,
    x0 + span * 0.66,
    yStem + bow,
    x1,
    yStem,
  );
  ctx.stroke();

  if (showHandles) {
    const handleY = Math.max(8, yStem - 19);
    ctx.globalAlpha = 0.58;
    ctx.strokeStyle = accentColor;
    ctx.fillStyle = accentColor;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(joinLeftX, yStem - metrics.stemThickness * 0.5 - 2);
    ctx.lineTo(x0 + span * 0.34, handleY);
    ctx.moveTo(joinRightX, yStem - metrics.stemThickness * 0.5 - 2);
    ctx.lineTo(x0 + span * 0.66, handleY);
    ctx.stroke();

    for (const [hx, hy] of [
      [x0 + span * 0.34, handleY],
      [x0 + span * 0.66, handleY],
    ] as const) {
      ctx.beginPath();
      ctx.arc(hx, hy, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  canvas.dataset["word"] = parts.word;
  canvas.dataset["stretchPx"] = stretchPx.toFixed(1);
  canvas.dataset["joinLeftPx"] = String(Math.round(joinLeftX * dpr));
  canvas.dataset["joinRightPx"] = String(Math.round(joinRightX * dpr));
  canvas.dataset["stemYPx"] = (yStem * dpr).toFixed(1);
  canvas.dataset["stemThicknessPx"] = (metrics.stemThickness * dpr).toFixed(1);
  canvas.dataset["dpr"] = String(dpr);
}
