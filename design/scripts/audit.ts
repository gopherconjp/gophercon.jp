import { runMain } from "../../scripts/lib/cli.ts";
import { year2027ExtraRules } from "./audit/2027.ts";
import {
  SHARED_PAGE,
  auditCommonPage,
  auditPage,
  collectShapes,
  type YearRule,
} from "./audit/common.ts";
import { cfg } from "./lib/config.ts";
import { Penpot, type ShapeInfo } from "./lib/penpot.ts";

// oxlint-disable no-await-in-loop -- pages audit sequentially on purpose

const EXPORT_EXCLUDED_PAGES = new Set(["Brand"]);

const EXTRA_RULES_BY_FILE = new Map<string, YearRule[]>([["gopherconjp-2027", year2027ExtraRules]]);

const collectMains = (pages: Array<{ id: string; tops: ShapeInfo[] }>): Map<string, ShapeInfo> => {
  const mains = new Map<string, ShapeInfo>();
  for (const page of pages) {
    for (const top of page.tops) {
      for (const shape of collectShapes(top)) {
        mains.set(shape.id, shape);
      }
    }
  }
  return mains;
};

export const auditPageEntry = (
  file: string,
  pageName: string,
  tops: ShapeInfo[],
  mains: Map<string, ShapeInfo> = new Map(),
  pageId: string | null = null,
  sharedPageId: string | null = null,
): string[] => {
  const extraRules = EXTRA_RULES_BY_FILE.get(file) ?? [];

  const pageLabel = pageName.split(" / ").pop() ?? pageName;
  if (pageLabel === SHARED_PAGE) {
    return auditCommonPage(pageName, tops, extraRules);
  }
  return auditPage(pageName, tops, extraRules, mains, pageId, sharedPageId);
};

export const auditFile = async (
  penpot: Penpot,
  file: string,
  options?: { forExport?: boolean },
): Promise<{ fileId: string; issues: string[] }> => {
  const design = await penpot.findDesign(cfg.project, file);
  if (!design?.file) {
    throw new Error(`No design file "${file}" yet. Run: bun run penpot`);
  }

  const pages = await penpot.getPages(design.file.id);
  const mains = collectMains(pages);
  const sharedPageId = pages.find((page) => page.name === SHARED_PAGE)?.id ?? null;

  const issues = pages.flatMap((page) => {
    if (options?.forExport && EXPORT_EXCLUDED_PAGES.has(page.name)) {
      return [];
    }
    return auditPageEntry(file, `${file} / ${page.name}`, page.tops, mains, page.id, sharedPageId);
  });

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
