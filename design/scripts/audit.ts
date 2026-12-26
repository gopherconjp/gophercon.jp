import { runMain } from "../../scripts/lib/cli.ts";
import { cfg } from "./lib/config.ts";
import { Penpot, type ShapeInfo } from "./lib/penpot.ts";

// oxlint-disable no-await-in-loop -- pages audit sequentially on purpose

const TOL = 0.01;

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

const checkBoard = (
  pageName: string,
  tops: ShapeInfo[],
  suffix: string,
  x: number,
  y: number,
  w: number,
  issues: string[],
): ShapeInfo | undefined => {
  const board = tops.find((t) => t.name.endsWith(suffix));
  if (!board) {
    issues.push(`${pageName}: missing ${suffix} board`);
    return undefined;
  }

  if (Math.abs(board.x - x) > TOL || Math.abs(board.y - y) > TOL || Math.abs(board.w - w) > TOL) {
    issues.push(
      `${pageName}: ${suffix} board at ${board.x},${board.y} ${board.w}x${board.h} (expected ${x},${y} ${w} wide)`,
    );
  }

  return board;
};

const checkComposition = (
  pageName: string,
  board: ShapeInfo | undefined,
  suffix: string,
  expectedLanguage: string,
  issues: string[],
): void => {
  if (!board) {
    return;
  }
  const label = `${pageName}: ${suffix} board`;

  for (const child of board.children) {
    const lang = child.variantProps?.Language;
    if (lang !== undefined && lang !== expectedLanguage) {
      issues.push(
        `${label}: instance ${child.name} has Language=${lang} (expected ${expectedLanguage})`,
      );
    }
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
};

const SHARED_PAGE = "Common Components";

export const auditPage = (pageName: string, tops: ShapeInfo[], issues: string[]): void => {
  const pageLabel = pageName.split(" / ").pop() ?? pageName;
  if (pageLabel === SHARED_PAGE) {
    return;
  }

  const desktop = checkBoard(pageName, tops, "· Desktop", 0, 0, 1440, issues);
  const mobile = checkBoard(pageName, tops, "· Mobile", 1600, 0, 390, issues);
  checkComposition(pageName, desktop, "Desktop", "EN", issues);
  checkComposition(pageName, mobile, "Mobile", "JA", issues);

  const comps = tops.find((t) => t.name.startsWith("Components"));
  if (!comps) {
    issues.push(`${pageName}: missing Components board`);
    return;
  }
  if (Math.abs(comps.x - 2260) > TOL || Math.abs(comps.y) > TOL) {
    issues.push(`${pageName}: Components board at ${comps.x},${comps.y} (expected 2260,0)`);
  }
  if (!hasStroke(comps.strokes, "#8715E2")) {
    issues.push(`${pageName}: Components board missing #8715E2 inner solid stroke (width 2)`);
  }
  if (comps.fills.length > 0) {
    issues.push(`${pageName}: Components board must have no fill`);
  }

  const containers = comps.children;
  const allMains: Array<{ label: string; main: ShapeInfo }> = [];
  const stackedSorted = containers
    .filter((vc) => Math.abs(vc.x - comps.x - 60) <= TOL)
    .toSorted((a, b) => a.y - b.y);
  const rowSorted = containers
    .filter((vc) => Math.abs(vc.y - comps.y - 60) <= TOL)
    .toSorted((a, b) => a.x - b.x);
  const firstContainer = stackedSorted[0];
  containers.forEach((vc) => {
    const label = `${pageName} / ${vc.name}`;

    if (!vc.isVariantContainer) {
      issues.push(`${label}: not a variant container`);
    }
    if (!hasStroke(vc.strokes, "#BB97D8")) {
      issues.push(`${label}: missing #BB97D8 inner solid stroke (width 2)`);
    }

    const isStacked = Math.abs(vc.x - comps.x - 60) <= TOL;
    const isRow = Math.abs(vc.y - comps.y - 60) <= TOL;
    if (vc === firstContainer) {
      if (!isRow) {
        issues.push(
          `${label}: first container at ${vc.x},${vc.y} (expected ${comps.x + 60},${comps.y + 60})`,
        );
      }
    } else if (!isStacked && !isRow) {
      issues.push(
        `${label}: container at ${vc.x},${vc.y} (expected x=${comps.x + 60} or y=${comps.y + 60})`,
      );
    }

    if (
      vc.x < comps.x - TOL ||
      vc.y < comps.y - TOL ||
      vc.x + vc.w > comps.x + comps.w + TOL ||
      vc.y + vc.h > comps.y + comps.h + TOL
    ) {
      issues.push(
        `${label}: container at ${vc.x},${vc.y} ${vc.w}x${vc.h} overflows Components board ${comps.w}x${comps.h}`,
      );
    }

    const mains = vc.children;
    if (mains.length === 0) {
      issues.push(`${label}: variant container has no mains`);
    } else {
      const minX = Math.min(...mains.map((m) => m.x));
      const minY = Math.min(...mains.map((m) => m.y));
      const maxX = Math.max(...mains.map((m) => m.x + m.w));
      const maxY = Math.max(...mains.map((m) => m.y + m.h));
      if (
        Math.abs(minX - (vc.x + 30)) > TOL ||
        Math.abs(minY - (vc.y + 30)) > TOL ||
        Math.abs(vc.x + vc.w - 30 - maxX) > TOL ||
        Math.abs(vc.y + vc.h - 30 - maxY) > TOL
      ) {
        issues.push(
          `${label}: container padding is not exactly 30 (mains ${minX},${minY}..${maxX},${maxY} in ${vc.w}x${vc.h})`,
        );
      }
    }

    for (const m of mains) {
      const lang = m.variantProps?.Language;
      if (lang !== undefined && lang !== "EN" && lang !== "JA") {
        issues.push(`${label}: Language=${lang} (expected EN/JA)`);
      }

      allMains.push({ label, main: m });
    }
  });

  for (let i = 1; i < stackedSorted.length; i++) {
    const prev = stackedSorted[i - 1];
    const cur = stackedSorted[i];
    const gap = cur.y - (prev.y + prev.h);
    if (Math.abs(gap - 60) > TOL) {
      issues.push(
        `${pageName}: stacked containers ${prev.name} -> ${cur.name} gap ${gap} (expected 60)`,
      );
    }
  }
  for (let i = 1; i < rowSorted.length; i++) {
    const prev = rowSorted[i - 1];
    const cur = rowSorted[i];
    const gap = cur.x - (prev.x + prev.w);
    if (Math.abs(gap - 60) > TOL) {
      issues.push(
        `${pageName}: row containers ${prev.name} -> ${cur.name} gap ${gap} (expected 60)`,
      );
    }
  }

  if (containers.length > 0) {
    const minX = Math.min(...containers.map((vc) => vc.x));
    const minY = Math.min(...containers.map((vc) => vc.y));
    const maxX = Math.max(...containers.map((vc) => vc.x + vc.w));
    const maxY = Math.max(...containers.map((vc) => vc.y + vc.h));
    if (
      Math.abs(minX - (comps.x + 60)) > TOL ||
      Math.abs(minY - (comps.y + 60)) > TOL ||
      Math.abs(comps.x + comps.w - 60 - maxX) > TOL ||
      Math.abs(comps.y + comps.h - 60 - maxY) > TOL
    ) {
      issues.push(
        `${pageName}: Components board padding is not exactly 60 (containers ${minX},${minY}..${maxX},${maxY} in ${comps.w}x${comps.h})`,
      );
    }
  }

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
};

export const auditFile = async (
  penpot: Penpot,
  file: string,
): Promise<{ fileId: string; issues: string[] }> => {
  const design = await penpot.findDesign(cfg.project, file);
  if (!design?.file) {
    throw new Error(`No design file "${file}" yet. Run: bun run penpot`);
  }

  const pages = await penpot.getPages(design.file.id);
  const issues: string[] = [];
  for (const page of pages) {
    auditPage(`${file} / ${page.name}`, page.tops, issues);
  }

  return { fileId: design.file.id, issues };
};

const main = async (): Promise<void> => {
  const penpot = new Penpot(cfg.url);
  await penpot.login(cfg.email, cfg.password);

  const issues: string[] = [];
  for (const file of cfg.files) {
    const { issues: fileIssues } = await auditFile(penpot, file);
    console.log(`Audited "${file}": ${fileIssues.length} issue(s)`);
    issues.push(...fileIssues);
  }

  if (issues.length > 0) {
    console.error(`\n${issues.length} issue(s):`);
    for (const issue of issues) {
      console.error(`- ${issue}`);
    }
    process.exit(1);
  }

  console.log("\nNo issues found.");
};

if (import.meta.main) {
  runMain(main, "penpot");
}
