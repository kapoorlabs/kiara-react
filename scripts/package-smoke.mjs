// Packs the package, installs the tarball (plus the react peer dependency)
// into a scratch consumer project, and verifies the ESM entry point resolves
// and exposes the hooks against the published artifact. Run after `npm run build`.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const root = process.cwd();
const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf-8"));

function run(command, args, options = {}) {
  const result = spawnSync(command, args, {
    stdio: ["ignore", "pipe", "inherit"],
    encoding: "utf-8",
    ...options,
  });
  if (result.status !== 0) {
    throw new Error(
      `${command} ${args.join(" ")} failed with exit code ${result.status}`,
    );
  }
  return result;
}

const workspace = mkdtempSync(join(tmpdir(), "kiara-react-package-smoke-"));

try {
  const pack = run("npm", ["pack", "--json", "--pack-destination", workspace], {
    cwd: root,
  });
  const packedJson = JSON.parse(pack.stdout);
  // npm < 11 returns an array; npm >= 11 returns an object keyed by package name.
  const packed = Array.isArray(packedJson) ? packedJson : Object.values(packedJson);
  const tarball = join(workspace, packed[0].filename);

  const consumer = join(workspace, "consumer");
  mkdirSync(consumer, { recursive: true });
  writeFileSync(
    join(consumer, "package.json"),
    `${JSON.stringify(
      { name: "kiara-react-package-smoke", private: true, version: "0.0.0" },
      null,
      2,
    )}\n`,
  );

  // react is a peer dependency: install it explicitly so the hooks' own
  // `import { useMemo } from "react"` resolves in the consumer.
  run(
    "npm",
    ["install", tarball, "react", "--no-audit", "--no-fund", "--loglevel", "error"],
    { cwd: consumer },
  );

  const installedDist = join(consumer, "node_modules", ...pkg.name.split("/"), "dist");
  if (!existsSync(join(installedDist, "index.js"))) {
    throw new Error("Packed package is missing the ESM entry point");
  }
  if (!existsSync(join(installedDist, "index.d.ts"))) {
    throw new Error("Packed package is missing type declarations");
  }

  const smoke = join(consumer, "smoke.mjs");
  writeFileSync(
    smoke,
    `import * as kiaraReact from ${JSON.stringify(pkg.name)};
import { createCondition, Operator } from ${JSON.stringify(pkg.name)};

const hooks = ["useKiaraStore", "useKiaraSearch", "useKeywordSearch"];
for (const name of hooks) {
  if (typeof kiaraReact[name] !== "function") {
    throw new Error(\`Expected \${name} to be an exported function\`);
  }
}
for (const name of ["createCondition", "Operator", "KeywordSearch"]) {
  if (kiaraReact[name] === undefined) {
    throw new Error(\`Expected \${name} to be re-exported\`);
  }
}
if (typeof createCondition !== "function" || typeof Operator !== "object") {
  throw new Error("Named re-exports from the barrel did not resolve");
}
console.log("kiara-react package smoke: OK");
`,
  );

  run("node", [smoke], { cwd: consumer });
  console.log(`Package smoke passed for ${pkg.name}@${pkg.version}`);
} finally {
  rmSync(workspace, { recursive: true, force: true });
}