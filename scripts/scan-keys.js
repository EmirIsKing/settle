import fs from "fs";
import path from "path";

const privateKeyRegex = /ed25519:[1-9A-HJ-NP-Za-km-z]{40,}/i;
const ignoredDirs = new Set(["node_modules", ".next", "target", ".git"]);
const ignoredFiles = new Set([".env", ".env.local"]);

let scannedCount = 0;
const findings = [];

function scan(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.isDirectory()) {
      if (!ignoredDirs.has(entry.name)) {
        scan(path.join(dir, entry.name));
      }
    } else if (entry.isFile()) {
      if (!ignoredFiles.has(entry.name)) {
        scannedCount++;
        const filePath = path.join(dir, entry.name);
        try {
          const content = fs.readFileSync(filePath, "utf-8");
          const matches = content.match(privateKeyRegex);
          if (matches && !filePath.includes(".env.example")) {
            findings.push({ file: filePath, match: matches[0] });
          }
        } catch (err) {
          // ignore binary read errors
        }
      }
    }
  }
}

scan(".");
console.log(`Scan completed: ${scannedCount} files scanned.`);
console.log(`Private keys found outside .env: ${findings.length}`);
if (findings.length > 0) {
  console.log("Findings:", findings);
}

