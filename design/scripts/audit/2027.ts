import { TOL, type YearRule } from "./common.ts";

const checkHeadingLength: YearRule["check"] = (label, vc) => {
  const issues: string[] = [];

  const isH2 = vc.name.endsWith("/ H2");
  const isH3 = vc.name.endsWith("/ H3");
  if (!isH2 && !isH3) {
    return issues;
  }

  for (const main of vc.children) {
    const text = main.children.find((c) => c.name === "text");
    if (!text) {
      continue;
    }

    const length = main.variantProps?.Length;
    if (isH2) {
      const expected = text.w <= 168 + TOL ? "Short" : text.w >= 372 - TOL ? "Long" : "Medium";
      if (length !== expected) {
        issues.push(
          `${label}: H2 Length=${length} for text width ${text.w} (expected ${expected})`,
        );
      }
    } else {
      const expected = text.w < 544 - TOL ? "Short" : "Long";
      if (length !== expected) {
        issues.push(
          `${label}: H3 Length=${length} for text width ${text.w} (expected ${expected})`,
        );
      }
    }
  }

  return issues;
};

const checkHeadingGeometry: YearRule["check"] = (label, vc) => {
  const issues: string[] = [];

  const isH2 = vc.name.endsWith("/ H2");
  const isH3 = vc.name.endsWith("/ H3");
  if (!isH2 && !isH3) {
    return issues;
  }

  const lineHeight = isH2 ? 42 : 35;
  const bandHeight = isH2 ? 65 : 18;
  const bandName = isH2 ? "h2" : "h3";
  const kind = isH2 ? "H2" : "H3";

  for (const main of vc.children) {
    const text = main.children.find((c) => c.name === "text");
    const band = main.children.find((c) => c.name === bandName);
    if (!text || !band) {
      issues.push(`${label}: ${kind} main ${main.name} is missing text or band`);
      continue;
    }

    const lines = main.variantProps?.Lines;
    const expectedLines = String(Math.round(text.h / lineHeight));
    if (lines !== expectedLines) {
      issues.push(
        `${label}: ${kind} Lines=${lines} for text height ${text.h} (expected ${expectedLines})`,
      );
    }

    const expectedBandWidth = isH2
      ? Math.min(Math.max(text.w, 168), 372)
      : main.variantProps?.Length === "Long"
        ? 544
        : text.w;
    if (Math.abs(band.w - expectedBandWidth) > 2) {
      issues.push(
        `${label}: ${kind} band width ${band.w} for text width ${text.w} (expected ${expectedBandWidth})`,
      );
    }
    if (Math.abs(band.h - bandHeight) > 2) {
      issues.push(`${label}: ${kind} band height ${band.h} (expected ${bandHeight})`);
    }

    const bottomGap = band.y + band.h - (text.y + text.h);
    if (Math.abs(bottomGap - 16) > 2) {
      issues.push(`${label}: ${kind} band bottom gap ${bottomGap} (expected 16)`);
    }

    if (isH2 && main.variantProps?.Align === "Center" && main.variantProps?.Length !== "Short") {
      issues.push(`${label}: H2 Align=Center requires Length=Short`);
    }
    if (isH3 && Math.abs(main.w - text.w) > 2) {
      issues.push(`${label}: H3 board width ${main.w} differs from text width ${text.w}`);
    }
  }

  return issues;
};

export const year2027ExtraRules: YearRule[] = [
  {
    name: "heading-length",
    appliesTo: () => true,
    check: checkHeadingLength,
  },
  {
    name: "heading-geometry",
    appliesTo: () => true,
    check: checkHeadingGeometry,
  },
];
