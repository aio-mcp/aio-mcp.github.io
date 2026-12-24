/**
 * Local development server: watches `src/` with esbuild into `.dev-dist/`
 * (never overwriting the committed minified `dist/`) and serves the root site
 * with SPA fallback to `index.html`.
 */

import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { context } from "esbuild";
import { createEsbuildOptions } from "./build-site";
import { getProjectPaths } from "./catalogue/config";

const MIME_TYPES: Readonly<Record<string, string>> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".md": "text/markdown; charset=utf-8",
};

async function readRegularFile(filePath: string): Promise<Buffer | null> {
  try {
    const info = await stat(filePath);
    if (!info.isFile()) return null;
    return await readFile(filePath);
  } catch {
    return null;
  }
}

async function serveFile(
  projectRoot: string,
  requestPath: string,
): Promise<{ readonly body: Buffer; readonly contentType: string }> {
  const root = path.resolve(projectRoot);
  const rootPrefix = `${root}${path.sep}`;

  let filePath: string;
  if (requestPath.startsWith("/dist/")) {
    // Dev bundle lives in .dev-dist but root index.html requests /dist/...
    filePath = path.resolve(root, ".dev-dist", requestPath.slice("/dist/".length));
  } else {
    const relative = requestPath === "/" ? "index.html" : requestPath.replace(/^\/+/, "");
    filePath = path.resolve(root, relative);
  }

  if (!filePath.startsWith(rootPrefix)) throw new Error("Forbidden path");

  let body = await readRegularFile(filePath);
  if (body === null) {
    // SPA routes (for example /plugins/foo and /docs/guide) fall back to index.html.
    if (path.extname(requestPath).length === 0) {
      filePath = path.join(root, "index.html");
      body = await readRegularFile(filePath);
    }
  }
  if (body === null) throw new Error("Not found");

  const contentType =
    MIME_TYPES[path.extname(filePath).toLowerCase()] ?? "application/octet-stream";
  return { body, contentType };
}

async function main(): Promise<void> {
  const { projectRoot } = getProjectPaths();
  const port = Number.parseInt(process.env.PORT ?? "5173", 10);
  const devOutdir = path.join(projectRoot, ".dev-dist");

  const buildContext = await context(
    createEsbuildOptions(projectRoot, {
      minify: false,
      logLevel: "info",
      outdir: devOutdir,
    }),
  );
  await buildContext.rebuild();
  await buildContext.watch();

  const server = createServer((request, response) => {
    void (async () => {
      try {
        const url = new URL(request.url ?? "/", "http://localhost");
        const { body, contentType } = await serveFile(projectRoot, url.pathname);
        response.writeHead(200, { "Content-Type": contentType, "Cache-Control": "no-store" });
        response.end(request.method === "HEAD" ? undefined : body);
      } catch {
        response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
        response.end("Not found");
      }
    })();
  });

  server.listen(port, "127.0.0.1", () => {
    console.log(`AIO MCP dev server: http://127.0.0.1:${port}/ (esbuild watching src/)`);
  });
}

void main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
