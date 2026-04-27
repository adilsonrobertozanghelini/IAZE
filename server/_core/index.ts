import "dotenv/config";
import express from "express";
import { createServer } from "http";
import net from "net";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { registerOAuthRoutes } from "./oauth";
import { appRouter } from "../routers";
import { createContext } from "./context";
import { serveStatic, setupVite } from "./vite";
import { getDb } from "../db";

// ── Global error handlers ────────────────────────────────────────────────────
// Catch any exception that escapes all try/catch blocks so the process never
// exits silently.
process.on("uncaughtException", (err: Error) => {
  console.error("[Fatal] Uncaught exception:", err);
});

process.on("unhandledRejection", (reason: unknown) => {
  console.error("[Fatal] Unhandled promise rejection:", reason);
});
// ────────────────────────────────────────────────────────────────────────────

function isPortAvailable(port: number): Promise<boolean> {
  return new Promise(resolve => {
    const server = net.createServer();
    server.listen(port, () => {
      server.close(() => resolve(true));
    });
    server.on("error", () => resolve(false));
  });
}

async function findAvailablePort(startPort: number = 3000): Promise<number> {
  for (let port = startPort; port < startPort + 20; port++) {
    if (await isPortAvailable(port)) {
      return port;
    }
  }
  throw new Error(`No available port found starting from ${startPort}`);
}

async function startServer() {
  console.log("[Server] Starting up…");
  console.log(`[Server] NODE_ENV=${process.env.NODE_ENV ?? "(unset)"}`);
  console.log(`[Server] PORT env=${process.env.PORT ?? "(unset)"}`);

  const app = express();
  const server = createServer(app);

  // Configure body parser with larger size limit for file uploads
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));

  // ── Health check ───────────────────────────────────────────────────────────
  // Responds before any auth / DB work so Railway's health probe always passes.
  app.get("/health", (_req, res) => {
    res.status(200).json({ status: "ok", uptime: process.uptime() });
  });

  // ── Database probe ─────────────────────────────────────────────────────────
  console.log("[Server] Probing database connection…");
  try {
    const db = await getDb();
    if (db) {
      console.log("[Server] Database connection established.");
    } else {
      console.warn("[Server] Database unavailable — DATABASE_URL may not be set.");
    }
  } catch (err) {
    console.error("[Server] Database connection failed:", err);
    // Non-fatal: the server continues so requests can still be served and the
    // root cause can be diagnosed via logs.
  }

  // OAuth callback under /api/oauth/callback
  registerOAuthRoutes(app);

  // tRPC API
  app.use(
    "/api/trpc",
    createExpressMiddleware({
      router: appRouter,
      createContext,
    })
  );

  // development mode uses Vite, production mode uses static files
  if (process.env.NODE_ENV !== "production") {
    console.log("[Server] Setting up Vite dev middleware…");
    await setupVite(app, server);
    console.log("[Server] Vite dev middleware ready.");
  } else {
    console.log("[Server] Serving pre-built static assets.");
    serveStatic(app);
  }

  const preferredPort = parseInt(process.env.PORT || "3000");
  const port = await findAvailablePort(preferredPort);

  if (port !== preferredPort) {
    console.log(`[Server] Port ${preferredPort} is busy, using port ${port} instead`);
  }

  await new Promise<void>((resolve, reject) => {
    server.listen(port, () => {
      console.log(`[Server] Server running on http://localhost:${port}/`);
      resolve();
    });

    server.on("error", (err: NodeJS.ErrnoException) => {
      console.error(`[Server] Failed to bind to port ${port}:`, err);
      reject(err);
    });
  });
}

startServer().catch((err: unknown) => {
  console.error("[Server] Fatal startup error:", err);
  process.exit(1);
});
