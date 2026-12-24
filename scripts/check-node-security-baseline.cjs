#!/usr/bin/env node

/* eslint-disable @typescript-eslint/no-require-imports */

"use strict";

const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const expectedEngine = ">=22.24.0 <23 || >=24.24.0 <25";
const expectedImages = [
  "node:24.24.0-trixie-slim@sha256:fc3d17e5f2086c620cceb5410af6a7b1e44e6e3079865fbd991101784c896fe6",
  "gcr.io/distroless/nodejs24-debian13:nonroot@sha256:5fdb66b60fd1637afb585b529db7d4a3c58df77d6deecae93e6fb918844497fe",
];
const minimumVersions = new Map([
  [22, [22, 24, 0]],
  [24, [24, 24, 0]],
]);
const errors = [];

function read(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), "utf8");
}

function compareVersions(left, right) {
  for (let i = 0; i < 3; i += 1) {
    if (left[i] !== right[i]) return left[i] - right[i];
  }
  return 0;
}

const packageJson = JSON.parse(read("package.json"));
if (packageJson.engines?.node !== expectedEngine) {
  errors.push(`package.json engines.node must be "${expectedEngine}"`);
}

const lockfile = JSON.parse(read("package-lock.json"));
if (lockfile.packages?.[""]?.engines?.node !== expectedEngine) {
  errors.push(`package-lock.json root engines.node must be "${expectedEngine}"`);
}

const dockerfile = read("Dockerfile");
const nodeImages = dockerfile
  .split(/\r?\n/u)
  .map((line) => line.match(/^FROM\s+(\S+)/iu)?.[1])
  .filter(Boolean);

if (nodeImages.length !== expectedImages.length) {
  errors.push(
    `Dockerfile must contain exactly two Node.js base stages; found ${nodeImages.length}`,
  );
}
for (const [index, image] of expectedImages.entries()) {
  if (nodeImages[index] !== image) {
    errors.push(`Dockerfile stage ${index + 1} must be pinned to ${image}`);
  }
}

const ciWorkflow = read(".github/workflows/ci.yml");
for (const version of ["22.24.0", "24.24.0"]) {
  if (!ciWorkflow.includes(`"${version}"`)) {
    errors.push(`CI matrix must test Node.js ${version}`);
  }
}
if (
  /node-version:\s*\[[^\]]*20/u.test(ciWorkflow) ||
  /node-version:\s*["']?20(?:\.|["'])/u.test(ciWorkflow)
) {
  errors.push("CI must not run on end-of-life Node.js 20");
}

const releaseWorkflow = read(".github/workflows/release-publish.yml");
if (!releaseWorkflow.includes('node-version: "24.24.0"')) {
  errors.push("npm release workflow must use Node.js 24.24.0");
}

if (process.argv.includes("--runtime")) {
  const current = process.versions.node.split(".").map(Number);
  const minimum = minimumVersions.get(current[0]);
  if (!minimum || compareVersions(current, minimum) < 0) {
    errors.push(
      `runtime Node.js ${process.versions.node} is below the secure supported baseline (${expectedEngine})`,
    );
  }
}

if (errors.length > 0) {
  for (const error of errors) console.error(`ERROR: ${error}`);
  process.exit(1);
}

console.log(
  process.argv.includes("--runtime")
    ? `Secure Node.js runtime verified: ${process.versions.node}`
    : "Secure Node.js manifest, lockfile, Docker, and CI baselines verified",
);
