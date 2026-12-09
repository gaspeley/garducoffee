/**
 * GitHub Pages Static Showcase Builder (Used exclusively in CI via `.github/workflows/deploy-pages.yml`)
 * - Temporarily excludes server-only API routes, middleware, and `/dev` SSR gate during `output: 'export'`
 * - Statically pre-renders the Customer Storefront (`/`, `/menu`) + copies `docs/FnB_Guideline_Bible_Presentation.html` to `/guideline/`
 */

import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";

const root = process.cwd();
const stashDir = path.join(root, ".gh-pages-stash");

const pathsToStash = [
  "src/app/api",
  "src/app/dev",
  "src/app/manage",
  "src/middleware.ts",
];

const dynamicPagesToPatch = ["src/app/page.tsx", "src/app/menu/page.tsx"];

function moveIfExists(relPath, toStash) {
  const src = toStash ? path.join(root, relPath) : path.join(stashDir, relPath);
  const dest = toStash
    ? path.join(stashDir, relPath)
    : path.join(root, relPath);

  if (!fs.existsSync(src)) return;
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.renameSync(src, dest);
}

const originalContents = new Map();

try {
  fs.mkdirSync(stashDir, { recursive: true });

  for (const p of pathsToStash) {
    moveIfExists(p, true);
  }

  for (const p of dynamicPagesToPatch) {
    const abs = path.join(root, p);
    if (fs.existsSync(abs)) {
      const content = fs.readFileSync(abs, "utf8");
      originalContents.set(abs, content);
      fs.writeFileSync(
        abs,
        content.replace(
          /export const dynamic\s*=\s*["']force-dynamic["'];?/g,
          "",
        ),
        "utf8",
      );
    }
  }

  console.log("Building static GitHub Pages export...");
  execSync("npx next build", {
    stdio: "inherit",
    env: {
      ...process.env,
      GITHUB_PAGES: "true",
    },
  });

  // Publish Guideline Bible Presentation Deck at `/guideline/`
  const outDir = path.join(root, "out");
  fs.writeFileSync(path.join(outDir, ".nojekyll"), "", "utf8");

  const deckSrc = path.join(
    root,
    "docs",
    "FnB_Guideline_Bible_Presentation.html",
  );
  if (fs.existsSync(deckSrc)) {
    const guidelineDir = path.join(outDir, "guideline");
    fs.mkdirSync(guidelineDir, { recursive: true });
    fs.copyFileSync(deckSrc, path.join(guidelineDir, "index.html"));
    console.log("✓ Published Guideline Bible Deck to out/guideline/index.html");
  }
} finally {
  for (const [abs, content] of originalContents.entries()) {
    fs.writeFileSync(abs, content, "utf8");
  }
  for (const p of pathsToStash) {
    moveIfExists(p, false);
  }
  fs.rmSync(stashDir, { recursive: true, force: true });
}
