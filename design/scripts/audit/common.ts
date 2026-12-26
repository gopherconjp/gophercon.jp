import type { ShapeInfo } from "../lib/penpot.ts";

export const TOL = 0.01;
export const SHARED_PAGE = "Common Components";

interface BoardSpec {
  suffix: string;
  x: number;
  y: number;
  w: number;
  language: string;
  viewport: string;
}

const DESKTOP_BOARD: BoardSpec = {
  suffix: "· Desktop",
  x: 0,
  y: 0,
  w: 1440,
  language: "EN",
  viewport: "Desktop",
};

const MOBILE_BOARD: BoardSpec = {
  suffix: "· Mobile",
  x: 1600,
  y: 0,
  w: 390,
  language: "JA",
  viewport: "Mobile",
};

const hasStroke = (strokes: ShapeInfo["strokes"], color: string): boolean =>
  strokes.some(
    (s) =>
      s.color.toLowerCase() === color.toLowerCase() &&
      Math.abs(s.width - 2) <= TOL &&
      s.style === "solid" &&
      s.alignment === "inner",
  );

const overlaps = (a: ShapeInfo, b: ShapeInfo): boolean => {
  const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
  const oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
  return ox > TOL && oy > TOL;
};

interface Bounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

const boundsOf = (shapes: ShapeInfo[]): Bounds => ({
  minX: Math.min(...shapes.map((s) => s.x)),
  minY: Math.min(...shapes.map((s) => s.y)),
  maxX: Math.max(...shapes.map((s) => s.x + s.w)),
  maxY: Math.max(...shapes.map((s) => s.y + s.h)),
});

export const collectShapes = (shape: ShapeInfo, acc: ShapeInfo[] = []): ShapeInfo[] => {
  acc.push(shape);
  for (const c of shape.children) {
    collectShapes(c, acc);
  }
  return acc;
};

// Descendant overflow counts toward padding and gaps, so the drawn extent is used.
const effOf = (shape: ShapeInfo): ShapeInfo => {
  const b = boundsOf(collectShapes(shape));
  return { ...shape, x: b.minX, y: b.minY, w: b.maxX - b.minX, h: b.maxY - b.minY };
};

const checkStroke = (label: string, shape: ShapeInfo, color: string, kind: string): string[] => {
  const issues: string[] = [];
  if (!hasStroke(shape.strokes, color)) {
    issues.push(`${label}: ${kind} missing ${color} inner solid stroke (width 2)`);
  }
  if (shape.fills.length > 0) {
    issues.push(`${label}: ${kind} must have no fill`);
  }
  return issues;
};

const checkContainment = (label: string, parent: ShapeInfo, child: ShapeInfo): string[] => {
  if (
    child.x < parent.x - TOL ||
    child.y < parent.y - TOL ||
    child.x + child.w > parent.x + parent.w + TOL ||
    child.y + child.h > parent.y + parent.h + TOL
  ) {
    return [
      `${label}: child at ${child.x},${child.y} ${child.w}x${child.h} overflows parent board ${parent.w}x${parent.h}`,
    ];
  }
  return [];
};

const checkPadding = (
  label: string,
  parent: ShapeInfo,
  children: ShapeInfo[],
  padding: number,
  kind: string,
): string[] => {
  if (children.length === 0) {
    return [`${label}: ${kind} has no children`];
  }

  const b = boundsOf(children);
  if (
    Math.abs(b.minX - (parent.x + padding)) > TOL ||
    Math.abs(b.minY - (parent.y + padding)) > TOL ||
    Math.abs(parent.x + parent.w - padding - b.maxX) > TOL ||
    Math.abs(parent.y + parent.h - padding - b.maxY) > TOL
  ) {
    return [
      `${label}: ${kind} padding is not exactly ${padding} (children ${b.minX},${b.minY}..${b.maxX},${b.maxY} in ${parent.w}x${parent.h})`,
    ];
  }

  return [];
};

const checkOverlaps = (label: string, shapes: ShapeInfo[]): string[] => {
  const issues: string[] = [];
  for (let i = 0; i < shapes.length; i++) {
    for (let j = i + 1; j < shapes.length; j++) {
      const a = shapes[i];
      const b = shapes[j];
      if (overlaps(a, b)) {
        issues.push(
          `${label}: shapes overlap (${a.name}@${a.x},${a.y} vs ${b.name}@${b.x},${b.y})`,
        );
      }
    }
  }
  return issues;
};

const checkLanguageValues = (label: string, mains: ShapeInfo[]): string[] => {
  const issues: string[] = [];
  for (const m of mains) {
    const lang = m.variantProps?.Language;
    if (lang !== undefined && lang !== "EN" && lang !== "JA") {
      issues.push(`${label}: Language=${lang} (expected EN/JA)`);
    }
  }
  return issues;
};

const checkGaps = (label: string, shapes: ShapeInfo[]): string[] => {
  const issues: string[] = [];

  const groupBy = (key: (shape: ShapeInfo) => number): ShapeInfo[][] => {
    const groups: ShapeInfo[][] = [];
    for (const shape of shapes) {
      const group = groups.find((g) => Math.abs(key(g[0]) - key(shape)) <= TOL);
      if (group) {
        group.push(shape);
      } else {
        groups.push([shape]);
      }
    }
    return groups;
  };

  for (const column of groupBy((s) => s.x)) {
    const stacked = [...column].toSorted((a, b) => a.y - b.y);
    for (let i = 1; i < stacked.length; i++) {
      const prev = stacked[i - 1];
      const cur = stacked[i];
      const gap = cur.y - (prev.y + prev.h);
      const between = shapes.some(
        (s) =>
          s !== prev &&
          s !== cur &&
          s.y + s.h > prev.y + prev.h + TOL &&
          s.y + s.h < cur.y - TOL &&
          s.x < cur.x + cur.w &&
          s.x + s.w > prev.x,
      );
      if (!between && Math.abs(gap - 60) > TOL) {
        issues.push(`${label}: vertical gap ${prev.name} -> ${cur.name} is ${gap} (expected 60)`);
      }
    }
  }

  // Right-aligned variants share a right edge but differ in effective width.
  // Measuring the gap on the widest row keeps the column spacing at 60px.
  const rightEdgeGroups = groupBy((s) => s.x + s.w);
  const widestRowByRightEdge = new Map<number, ShapeInfo[]>();
  for (const group of rightEdgeGroups) {
    const widest = group.reduce((a, b) => (b.w > a.w ? b : a));
    widestRowByRightEdge.set(
      widest.x + widest.w,
      group.filter((s) => Math.abs(s.y - widest.y) <= TOL),
    );
  }

  for (const row of groupBy((s) => s.y)) {
    const rowed = [...row].toSorted((a, b) => a.x - b.x);
    for (let i = 1; i < rowed.length; i++) {
      const prev = rowed[i - 1];
      const cur = rowed[i];
      const gap = cur.x - (prev.x + prev.w);
      const between = shapes.some(
        (s) =>
          s !== prev &&
          s !== cur &&
          s.x + s.w > prev.x + prev.w + TOL &&
          s.x + s.w < cur.x - TOL &&
          s.y < cur.y + cur.h &&
          s.y + s.h > prev.y,
      );
      const isWidestRow =
        widestRowByRightEdge.get(prev.x + prev.w)?.some((s) => s === prev) &&
        widestRowByRightEdge.get(cur.x + cur.w)?.some((s) => s === cur);
      if (!between && isWidestRow && Math.abs(gap - 60) > TOL) {
        issues.push(`${label}: horizontal gap ${prev.name} -> ${cur.name} is ${gap} (expected 60)`);
      }
    }
  }

  return issues;
};

type PageKind = "common" | "page";

type VariantContainerCheck = (label: string, vc: ShapeInfo) => string[];

export interface YearRule {
  name: string;
  appliesTo: (kind: PageKind) => boolean;
  check: VariantContainerCheck;
}

const checkSectionContent = (label: string, vc: ShapeInfo): string[] => {
  const issues: string[] = [];
  if (!/Section\d/.test(vc.name)) {
    return issues;
  }

  for (const main of vc.children) {
    const content = main.children.find((c) => c.name === "content");
    if (!content) {
      continue;
    }

    const left = content.x - main.x;
    const right = main.x + main.w - (content.x + content.w);
    if (Math.abs(left - right) > TOL) {
      issues.push(`${label}: section content is not centered (left ${left}, right ${right})`);
    }

    const kids = [...content.children].toSorted((a, b) => a.y - b.y);
    if (kids.length === 0) {
      continue;
    }

    const topPadding = kids[0].y - content.y;
    if (Math.abs(topPadding - 64) > TOL) {
      issues.push(`${label}: section content top padding ${topPadding} (expected 64)`);
    }

    for (let i = 1; i < kids.length; i++) {
      const gap = kids[i].y - (kids[i - 1].y + kids[i - 1].h);
      if (![32, 40, 48].some((allowed) => Math.abs(gap - allowed) <= TOL)) {
        issues.push(
          `${label}: section content gap ${kids[i - 1].name} -> ${kids[i].name} is ${gap} (expected 32/40/48)`,
        );
      }
    }
  }

  return issues;
};

// The grid is checked on normal pages only because Common components such as the footer use a single column.
const checkGrid = (label: string, vc: ShapeInfo): string[] => {
  const mains = vc.children;
  if (mains.length !== 4) {
    return [];
  }

  const byKey = new Map<string, ShapeInfo>();
  for (const main of mains) {
    const language = main.variantProps?.Language;
    const viewport = main.variantProps?.Viewport;
    if (language === undefined || viewport === undefined) {
      return [];
    }

    byKey.set(`${language}/${viewport}`, main);
  }

  const enDesktop = byKey.get("EN/Desktop");
  const jaDesktop = byKey.get("JA/Desktop");
  const enMobile = byKey.get("EN/Mobile");
  const jaMobile = byKey.get("JA/Mobile");
  if (!enDesktop || !jaDesktop || !enMobile || !jaMobile) {
    return [];
  }

  const issues: string[] = [];
  if (!(enDesktop.x < jaDesktop.x && enMobile.x < jaMobile.x)) {
    issues.push(`${label}: EN mains must be left of JA mains`);
  }
  if (!(enDesktop.y < enMobile.y && jaDesktop.y < jaMobile.y)) {
    issues.push(`${label}: Desktop mains must be above Mobile mains`);
  }

  return issues;
};

const checkStaleHeights = (label: string, mains: ShapeInfo[]): string[] =>
  mains.flatMap((main) =>
    collectShapes(main)
      .filter(
        (shape) => shape.isFlex && shape.verticalSizing === "fix" && shape.children.length > 0,
      )
      .flatMap((shape) => {
        const bottomPad = shape.y + shape.h - boundsOf(shape.children).maxY;
        return bottomPad > 8
          ? [
              `${label}: stale fixed height ${shape.name} bottom padding ${bottomPad.toFixed(2)} (expected auto)`,
            ]
          : [];
      }),
  );

const checkVariantContainer = (
  label: string,
  vc: ShapeInfo,
  kind: PageKind,
  extraRules: YearRule[] = [],
): string[] => {
  const mains = vc.children.map(effOf);
  return [
    ...checkStroke(label, vc, "#BB97D8", "variant container"),
    ...checkPadding(label, vc, mains, 30, "container"),
    ...checkLanguageValues(label, vc.children),
    ...(kind === "page" ? checkGrid(label, vc) : []),
    ...checkSectionContent(label, vc),
    ...extraRules
      .filter((extraRule) => extraRule.appliesTo(kind))
      .flatMap((extraRule) => extraRule.check(label, vc)),
    ...checkOverlaps(label, mains),
    ...checkGaps(label, mains),
    ...checkStaleHeights(label, vc.children),
  ];
};

const checkBoard = (pageName: string, tops: ShapeInfo[], spec: BoardSpec): string[] => {
  const board = tops.find((t) => t.name.endsWith(spec.suffix));
  if (!board) {
    return [`${pageName}: missing ${spec.suffix} board`];
  }

  const issues: string[] = [];
  if (
    Math.abs(board.x - spec.x) > TOL ||
    Math.abs(board.y - spec.y) > TOL ||
    Math.abs(board.w - spec.w) > TOL
  ) {
    issues.push(
      `${pageName}: ${spec.suffix} board at ${board.x},${board.y} ${board.w}x${board.h} (expected ${spec.x},${spec.y} ${spec.w} wide)`,
    );
  }

  return issues;
};

const checkOverrides = (
  label: string,
  main: ShapeInfo,
  instance: ShapeInfo,
  path: string,
  issues: string[],
  mainParent: ShapeInfo | null = null,
  instanceParent: ShapeInfo | null = null,
): void => {
  if (instance.name !== main.name) {
    issues.push(`${label}: override ${path} name differs`);
  }
  if (Math.abs(instance.w - main.w) > 2 || Math.abs(instance.h - main.h) > 2) {
    issues.push(
      `${label}: override ${path} size ${main.w}x${main.h} -> ${instance.w}x${instance.h}`,
    );
  }
  if (mainParent && instanceParent) {
    const mainRelX = main.x - mainParent.x;
    const mainRelY = main.y - mainParent.y;
    const instanceRelX = instance.x - instanceParent.x;
    const instanceRelY = instance.y - instanceParent.y;
    if (Math.abs(instanceRelX - mainRelX) > 2 || Math.abs(instanceRelY - mainRelY) > 2) {
      issues.push(
        `${label}: override ${path} position ${mainRelX},${mainRelY} -> ${instanceRelX},${instanceRelY}`,
      );
    }
  }
  if (JSON.stringify(instance.fills) !== JSON.stringify(main.fills)) {
    issues.push(`${label}: override ${path} fills differ`);
  }
  if (JSON.stringify(instance.strokes) !== JSON.stringify(main.strokes)) {
    issues.push(`${label}: override ${path} strokes differ`);
  }
  if (instance.children.length !== main.children.length) {
    issues.push(
      `${label}: override ${path} children ${main.children.length} -> ${instance.children.length}`,
    );
  }

  for (let i = 0; i < Math.min(main.children.length, instance.children.length); i++) {
    checkOverrides(
      label,
      main.children[i],
      instance.children[i],
      `${path}/${main.children[i].name}`,
      issues,
      main,
      instance,
    );
  }
};

const checkComposition = (
  pageName: string,
  board: ShapeInfo | undefined,
  spec: BoardSpec,
  mains: Map<string, ShapeInfo> = new Map(),
  pageId: string | null = null,
  sharedPageId: string | null = null,
): string[] => {
  if (!board) {
    return [];
  }

  const label = `${pageName}: ${spec.suffix} board`;
  const issues: string[] = [];

  for (const child of board.children) {
    const lang = child.variantProps?.Language;
    if (lang !== undefined && lang !== spec.language) {
      issues.push(
        `${label}: instance ${child.name} has Language=${lang} (expected ${spec.language})`,
      );
    }

    const viewport = child.variantProps?.Viewport;
    if (viewport !== undefined && viewport !== spec.viewport) {
      issues.push(
        `${label}: instance ${child.name} has Viewport=${viewport} (expected ${spec.viewport})`,
      );
    }

    if (!child.componentId) {
      issues.push(`${label}: child ${child.name} is not a component instance`);
      continue;
    }

    const main = child.mainId ? mains.get(child.mainId) : undefined;
    if (!main) {
      issues.push(`${label}: instance ${child.name} main is not found`);
      continue;
    }

    if (pageId !== null && child.mainPageId !== pageId && child.mainPageId !== sharedPageId) {
      issues.push(`${label}: instance ${child.name} main is on another page`);
    }

    checkOverrides(label, main, child, child.name, issues);
  }

  const sorted = [...board.children].toSorted((a, b) => a.y - b.y);
  const headerIndex = sorted.findIndex((c) => c.name.includes("header"));
  const footerIndex = sorted.findIndex((c) => c.name.includes("footer"));
  if (headerIndex > 0) {
    issues.push(`${label}: header instance is not first`);
  }
  if (footerIndex !== -1 && footerIndex !== sorted.length - 1) {
    issues.push(`${label}: footer instance is not last`);
  }

  return issues;
};

const checkComponentsBoard = (pageName: string, comps: ShapeInfo): string[] => {
  const issues: string[] = [];
  if (Math.abs(comps.x - 2260) > TOL || Math.abs(comps.y) > TOL) {
    issues.push(`${pageName}: Components board at ${comps.x},${comps.y} (expected 2260,0)`);
  }
  issues.push(...checkStroke(pageName, comps, "#8715E2", "Components board"));
  return issues;
};

const checkContainer = (
  pageName: string,
  comps: ShapeInfo,
  vc: ShapeInfo,
  extraRules: YearRule[] = [],
): string[] => {
  const label = `${pageName} / ${vc.name}`;
  const issues: string[] = [];

  if (!vc.isVariantContainer) {
    issues.push(`${label}: not a variant container`);
  }
  if (Math.abs(vc.x - (comps.x + 60)) > TOL) {
    issues.push(`${label}: container at ${vc.x},${vc.y} (expected x=${comps.x + 60})`);
  }
  issues.push(...checkContainment(label, comps, vc));
  issues.push(...checkVariantContainer(label, vc, "page", extraRules));

  return issues;
};

const checkMainOverlaps = (pageName: string, comps: ShapeInfo): string[] => {
  const allMains = comps.children.flatMap((vc) =>
    vc.children.map((main) => ({ label: `${pageName} / ${vc.name}`, main: effOf(main) })),
  );

  const issues: string[] = [];
  for (let i = 0; i < allMains.length; i++) {
    for (let j = i + 1; j < allMains.length; j++) {
      const a = allMains[i];
      const b = allMains[j];
      if (overlaps(a.main, b.main)) {
        issues.push(
          `${a.label}: mains overlap (${a.main.name}@${a.main.x},${a.main.y} vs ${b.label}: ${b.main.name}@${b.main.x},${b.main.y})`,
        );
      }
    }
  }
  return issues;
};

export const auditPage = (
  pageName: string,
  tops: ShapeInfo[],
  extraRules: YearRule[] = [],
  mains: Map<string, ShapeInfo> = new Map(),
  pageId: string | null = null,
  sharedPageId: string | null = null,
): string[] => {
  const desktop = tops.find((t) => t.name.endsWith(DESKTOP_BOARD.suffix));
  const mobile = tops.find((t) => t.name.endsWith(MOBILE_BOARD.suffix));

  const comps = tops.find((t) => t.name.startsWith("Components"));
  if (!comps) {
    return [
      ...checkBoard(pageName, tops, DESKTOP_BOARD),
      ...checkBoard(pageName, tops, MOBILE_BOARD),
      ...checkComposition(pageName, desktop, DESKTOP_BOARD, mains, pageId, sharedPageId),
      ...checkComposition(pageName, mobile, MOBILE_BOARD, mains, pageId, sharedPageId),
      `${pageName}: missing Components board`,
    ];
  }

  return [
    ...checkBoard(pageName, tops, DESKTOP_BOARD),
    ...checkBoard(pageName, tops, MOBILE_BOARD),
    ...checkComposition(pageName, desktop, DESKTOP_BOARD, mains, pageId, sharedPageId),
    ...checkComposition(pageName, mobile, MOBILE_BOARD, mains, pageId, sharedPageId),
    ...checkComponentsBoard(pageName, comps),
    ...comps.children.flatMap((vc) => checkContainer(pageName, comps, vc, extraRules)),
    ...checkGaps(pageName, comps.children),
    ...checkPadding(pageName, comps, comps.children, 60, "Components board"),
    ...checkMainOverlaps(pageName, comps),
  ];
};

const checkCommonGroup = (
  pageName: string,
  group: ShapeInfo,
  extraRules: YearRule[] = [],
): string[] => {
  const label = `${pageName} / ${group.name}`;
  const issues: string[] = [...checkStroke(label, group, "#8715E2", "group board")];

  for (const child of group.children) {
    const childLabel = `${label} / ${child.name}`;
    issues.push(...checkContainment(childLabel, group, child));

    if (child.isVariantContainer) {
      issues.push(...checkVariantContainer(childLabel, child, "common", extraRules));
    }
  }

  issues.push(...checkPadding(label, group, group.children, 60, "group board"));
  issues.push(...checkOverlaps(label, group.children));
  issues.push(...checkGaps(label, group.children));

  return issues;
};

export const auditCommonPage = (
  pageName: string,
  tops: ShapeInfo[],
  extraRules: YearRule[] = [],
): string[] => {
  const issues: string[] = [];

  for (const top of tops) {
    if (top.isVariantContainer) {
      issues.push(...checkVariantContainer(`${pageName} / ${top.name}`, top, "common", extraRules));
    } else {
      issues.push(...checkCommonGroup(pageName, top, extraRules));
    }
  }

  issues.push(...checkOverlaps(pageName, tops));
  issues.push(...checkGaps(pageName, tops));

  return issues;
};
