const [major] = process.versions.node.split(".").map(Number);
if (major < 18) {
  console.error(`\x1b[31mError: Settle requires Node.js >= 18.0.0. Current version is ${process.version}.\x1b[0m`);
  process.exit(1);
}

/** @type {import('next').NextConfig} */
const nextConfig = {};

export default nextConfig;

