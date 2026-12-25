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
      s.style === "solid",
  );

const overlaps = (a: ShapeInfo, b: ShapeInfo): boolean => {
  const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
  const oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
  return ox > TOL && oy > TOL;
};

export const auditPage = (pageName: string, tops: ShapeInfo[], issues: string[]): void => {
  const comps = tops.find((t) => t.name.startsWith("Components"));
  if (!comps) {
    return;
  }
  if (Math.abs(comps.x - 2260) > TOL) {
    issues.push(`${pageName}: Components board at x=${comps.x} (expected 2260)`);
  }
  if (!hasStroke(comps.strokes, "#8715E2")) {
    issues.push(`${pageName}: Components board missing #8715E2 solid stroke (width 2)`);
  }
  if (comps.fills.length > 0) {
    issues.push(`${pageName}: Components board must have no fill`);
  }

  const containers = comps.children;
  containers.forEach((vc) => {
    const label = `${pageName} / ${vc.name}`;
    if (!vc.isVariantContainer) {
      issues.push(`${label}: not a variant container`);
    }
    if (!hasStroke(vc.strokes, "#BB97D8")) {
      issues.push(`${label}: missing #BB97D8 stroke`);
    }
    if (Math.abs(vc.x - comps.x - 60) > TOL && Math.abs(vc.y - comps.y - 60) > TOL) {
      issues.push(
        `${label}: container at ${vc.x},${vc.y} (expected x=${comps.x + 60} or y=${comps.y + 60})`,
      );
    }

    const mains = vc.children;
    for (const m of mains) {
      if (
        m.x < vc.x + 30 - TOL ||
        m.y < vc.y + 30 - TOL ||
        m.x + m.w > vc.x + vc.w - 30 + TOL ||
        m.y + m.h > vc.y + vc.h - 30 + TOL
      ) {
        issues.push(
          `${label}: main ${m.name} at ${m.x},${m.y} ${m.w}x${m.h} overflows container ${vc.w}x${vc.h}`,
        );
      }

      const lang = m.variantProps?.Language;
      if (lang === "English" || lang === "Japanese") {
        issues.push(`${label}: Language=${lang} (expected EN/JA)`);
      }
    }

    for (let i = 0; i < mains.length; i++) {
      for (let j = i + 1; j < mains.length; j++) {
        if (overlaps(mains[i], mains[j])) {
          issues.push(
            `${label}: mains overlap (${mains[i].name}@${mains[i].x},${mains[i].y} vs ${mains[j].name}@${mains[j].x},${mains[j].y})`,
          );
        }
      }
    }
  });
};

export const auditFile = async (penpot: Penpot, file: string): Promise<string[]> => {
  const design = await penpot.findDesign(cfg.project, file);
  if (!design?.file) {
    throw new Error(`No design file "${file}" yet. Run: bun run penpot`);
  }

  const pages = await penpot.getPages(design.file.id);
  const issues: string[] = [];
  for (const page of pages) {
    auditPage(`${file} / ${page.name}`, page.tops, issues);
  }

  return issues;
};

const main = async (): Promise<void> => {
  const penpot = new Penpot(cfg.url);
  await penpot.login(cfg.email, cfg.password);

  const issues: string[] = [];
  for (const file of cfg.files) {
    const fileIssues = await auditFile(penpot, file);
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
