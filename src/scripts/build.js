import { build } from "vite";

const watch = process.argv.includes("--watch");

async function buildTarget(target) {
  process.env.EXTENSION_TARGET = target;
  await build({
    build: {
      watch: watch ? {} : null,
    },
  });
}

await buildTarget("content");
await buildTarget("popup");
