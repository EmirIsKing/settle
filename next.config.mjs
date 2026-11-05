const [major, minor] = process.versions.node.split(".").map(Number);
if (major < 22 || (major === 22 && minor < 13)) {
  console.error(`\x1b[31mError: Settle requires Node.js >= 22.13.0. Current version is ${process.version}.\x1b[0m`);
  process.exit(1);
}

/** @type {import('next').NextConfig} */
const nextConfig = {};

export default nextConfig;

