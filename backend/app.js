
import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import createTasksRouter from "./routes/tasks.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function createApp(options = {}) {
  const tasksFile =
    options.tasksFile || path.join(__dirname, "data", "tasks.json");

  const app = express();

  // Parse incoming JSON requests
  app.use(express.json({ limit: "100kb" }));

  // API health check
  app.get("/api/health", (req, res) => {
    res.status(200).json({
      success: true,
      message: "TaskFlow API is running.",
    });
  });

  // Task management routes
  app.use("/api/tasks", createTasksRouter(tasksFile));

  // Handle unknown API endpoints
  app.use("/api", (req, res) => {
    res.status(404).json({
      success: false,
      message: "API endpoint not found.",
    });
  });

  // Centralized error handling
  app.use((error, req, res, next) => {
    if (res.headersSent) {
      return next(error);
    }

    if (error instanceof SyntaxError && error.status === 400) {
      return res.status(400).json({
        success: false,
        message: "Invalid JSON request body.",
      });
    }

    console.error("TaskFlow API Error:", error);

    res.status(500).json({
      success: false,
      message: "Internal server error.",
    });
  });

  return app;
}
