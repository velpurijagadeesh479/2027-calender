const http = require("http");
const fs = require("fs");
const path = require("path");
const { spawn } = require("child_process");

const rootDir = path.resolve(__dirname, "..");
const frontendDir = path.join(rootDir, "frontend");
const backendDir = path.join(rootDir, "backend");

const frontendPort = Number(process.env.FRONTEND_PORT || 5500);
const backendPort = Number(process.env.PORT || 8080);

const args = new Set(process.argv.slice(2));
const runFrontend = !args.has("--backend-only");
const runBackend = !args.has("--frontend-only");

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2"
};

let server = null;
let backendProc = null;
let shuttingDown = false;

function startFrontend() {
  server = http.createServer((req, res) => {
    const reqUrl = (req.url || "/").split("?")[0];
    const safePath = path.normalize(decodeURIComponent(reqUrl)).replace(/^(\.\.[\/\\])+/, "");
    let filePath = path.join(frontendDir, safePath === "/" || safePath === "\\" ? "index.html" : safePath);

    if (!filePath.startsWith(frontendDir)) {
      res.writeHead(403, { "Content-Type": "text/plain" });
      res.end("Forbidden");
      return;
    }

    if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
      filePath = path.join(filePath, "index.html");
    }

    fs.readFile(filePath, (err, content) => {
      if (err) {
        res.writeHead(404, { "Content-Type": "text/plain" });
        res.end("Not found");
        return;
      }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { "Content-Type": MIME_TYPES[ext] || "application/octet-stream" });
      res.end(content);
    });
  });

  server.on("error", (err) => {
    console.error(`[frontend] Error: ${err.message}`);
    shutdown(1);
  });

  server.listen(frontendPort, () => {
    console.log(`[frontend] http://localhost:${frontendPort}`);
  });
}

function prefixStream(stream, label, target) {
  let buffer = "";
  stream.on("data", (chunk) => {
    buffer += chunk.toString();
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() || "";
    for (const line of lines) {
      if (line.length > 0) target.write(`[${label}] ${line}\n`);
    }
  });
  stream.on("end", () => {
    if (buffer.length > 0) target.write(`[${label}] ${buffer}\n`);
  });
}

function startBackend() {
  console.log(`[backend] Starting Spring Boot API (H2) on http://localhost:${backendPort} ...`);
  console.log(`[backend] H2 Console: http://localhost:${backendPort}/h2-console`);

  const mvnCmd = process.platform === "win32" ? "mvn.cmd" : "mvn";
  backendProc = spawn(mvnCmd, ["spring-boot:run"], {
    cwd: backendDir,
    shell: process.platform === "win32",
    stdio: ["ignore", "pipe", "pipe"]
  });

  prefixStream(backendProc.stdout, "backend", process.stdout);
  prefixStream(backendProc.stderr, "backend", process.stderr);

  backendProc.on("error", (err) => {
    console.error(`[backend] Failed to start Maven: ${err.message}`);
    shutdown(1);
  });

  backendProc.on("exit", (code) => {
    if (!shuttingDown) {
      console.log(`[backend] Exited with code ${code ?? 0}`);
      shutdown(code || 0);
    }
  });
}

function shutdown(exitCode = 0) {
  if (shuttingDown) return;
  shuttingDown = true;

  if (server) {
    server.close();
  }

  if (backendProc && !backendProc.killed && backendProc.pid) {
    if (process.platform === "win32") {
      spawn("taskkill", ["/PID", String(backendProc.pid), "/T", "/F"], { stdio: "ignore" })
        .on("exit", () => process.exit(exitCode));
      return;
    }
    backendProc.kill("SIGTERM");
  }

  process.exit(exitCode);
}

process.on("SIGINT", () => {
  console.log("\nStopping dev servers...");
  shutdown(0);
});
process.on("SIGTERM", () => shutdown(0));

console.log("=== 2027 Andhra Pradesh Calendar ===");
if (runFrontend) startFrontend();
if (runBackend) startBackend();
