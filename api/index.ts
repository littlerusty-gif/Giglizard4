import { createRequire } from "module";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";

const require = createRequire(import.meta.url);

function loadBundledServerApp() {
  const currentDir = path.dirname(fileURLToPath(import.meta.url));
  const candidates = [
    path.join(process.cwd(), "dist", "server.cjs"),
    path.resolve(currentDir, "..", "dist", "server.cjs")
  ];

  const bundlePath = candidates.find((p) => fs.existsSync(p));
  if (!bundlePath) {
    throw new Error(`Bundled server not found. Checked: ${candidates.join(", ")}`);
  }

  const serverModule = require(bundlePath);
  const app = serverModule?.default || serverModule?.app || serverModule;
  if (typeof app !== "function") {
    throw new Error("Bundled server module did not export an Express application.");
  }
  return app;
}

const app = loadBundledServerApp();

export default app;
