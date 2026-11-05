import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

// Discover all test files matching tests/*.test.js by glob
const testDir = path.join(process.cwd(), "tests");
const testFiles = fs.readdirSync(testDir)
  .filter(f => f.endsWith(".test.js"))
  .sort()
  .map(f => path.join("tests", f));

const res = spawnSync(process.execPath, ["--test", ...testFiles], { stdio: "inherit" });
if (res.status === 0) {
  console.log("All relayer safety and reconciliation tests passed.");
}
process.exit(res.status ?? 0);

