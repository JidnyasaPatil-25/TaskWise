
import express from "express";
import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";

const priorities = ["low", "medium", "high"];

function readTasks(filePath) {
  const directory = path.dirname(filePath);

  if (!fs.existsSync(directory)) {
    fs.mkdirSync(directory, { recursive: true });
  }

  if (!fs.existsSync(filePath)) {
    fs.writeFileSync(filePath, "[]", "utf8");
  }

  const content = fs.readFileSync(filePath, "utf8");
  const tasks = JSON.parse(content);

  if (!Array.isArray(tasks)) {
    throw new Error("Task storage must contain a JSON array.");
  }

  return tasks;
}

function writeTasks(filePath, tasks) {
  fs.writeFileSync(filePath, JSON.stringify(tasks, null, 2), "utf8");
}

function validateTask(body, isUpdate = false) {
  const errors = [];

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return ["A valid JSON object is required."];
  }

  // Validate task title
  if (!isUpdate || body.title !== undefined) {
    if (
      typeof body.title !== "string" ||
      body.title.trim().length === 0
    ) {
      errors.push("Task title is required.");
    } else if (body.title.trim().length > 100) {
      errors.push("Task title cannot exceed 100 characters.");
    }
  }

  // Validate description
  if (
    body.description !== undefined &&
    typeof body.description !== "string"
  ) {
    errors.push("Description must be text.");
  }

  // Validate priority
  if (
    body.priority !== undefined &&
    !priorities.includes(body.priority)
  ) {
    errors.push("Priority must be low, medium, or high.");
  }

  // Validate due date
  if (
    body.dueDate !== undefined &&
    body.dueDate !== null &&
    body.dueDate !== ""
  ) {
    if (
      typeof body.dueDate !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(body.dueDate)
    ) {
      errors.push("Due date must be a valid YYYY-MM-DD date.");
    } else {
      // Parse the date in UTC to avoid timezone-related errors.
      const parsedDate = new Date(`${body.dueDate}T00:00:00Z`);

      if (
        Number.isNaN(parsedDate.getTime()) ||
        parsedDate.toISOString().slice(0, 10) !== body.dueDate
      ) {
        errors.push("Due date must be a valid YYYY-MM-DD date.");
      }
    }
  }

  // Validate completion status
  if (
    body.completed !== undefined &&
    typeof body.completed !== "boolean"
  ) {
    errors.push("Completed must be true or false.");
  }

  return errors;
}

export default function createTasksRouter(tasksFile) {
  const router = express.Router();

  // Get all tasks
  router.get("/", (req, res, next) => {
    try {
      res.json({
        success: true,
        data: readTasks(tasksFile),
      });
    } catch (error) {
      next(error);
    }
  });

  // Create a new task
  router.post("/", (req, res, next) => {
    try {
      const errors = validateTask(req.body);

      if (errors.length) {
        return res.status(400).json({
          success: false,
          errors,
        });
      }

      const tasks = readTasks(tasksFile);
      const now = new Date().toISOString();

      const task = {
        id: randomUUID(),
        title: req.body.title.trim(),
        description: (req.body.description || "").trim(),
        priority: req.body.priority || "medium",
        dueDate: req.body.dueDate || null,
        completed: false,
        createdAt: now,
        updatedAt: now,
      };

      tasks.push(task);
      writeTasks(tasksFile, tasks);

      res.status(201).json({
        success: true,
        data: task,
        message: "Task created successfully.",
      });
    } catch (error) {
      next(error);
    }
  });

  // Update an existing task
  router.put("/:id", (req, res, next) => {
    try {
      const errors = validateTask(req.body, true);

      if (errors.length) {
        return res.status(400).json({
          success: false,
          errors,
        });
      }

      const tasks = readTasks(tasksFile);
      const index = tasks.findIndex(
        (task) => task.id === req.params.id
      );

      if (index === -1) {
        return res.status(404).json({
          success: false,
          message: "Task not found.",
        });
      }

      const existing = tasks[index];

      const updatedTask = {
        ...existing,
        ...(req.body.title !== undefined && {
          title: req.body.title.trim(),
        }),
        ...(req.body.description !== undefined && {
          description: req.body.description.trim(),
        }),
        ...(req.body.priority !== undefined && {
          priority: req.body.priority,
        }),
        ...(req.body.dueDate !== undefined && {
          dueDate: req.body.dueDate || null,
        }),
        ...(req.body.completed !== undefined && {
          completed: req.body.completed,
        }),
        updatedAt: new Date().toISOString(),
      };

      tasks[index] = updatedTask;
      writeTasks(tasksFile, tasks);

      res.json({
        success: true,
        data: updatedTask,
        message: "Task updated successfully.",
      });
    } catch (error) {
      next(error);
    }
  });

  // Toggle task completion
  router.patch("/:id/toggle", (req, res, next) => {
    try {
      const tasks = readTasks(tasksFile);
      const task = tasks.find(
        (item) => item.id === req.params.id
      );

      if (!task) {
        return res.status(404).json({
          success: false,
          message: "Task not found.",
        });
      }

      task.completed = !task.completed;
      task.updatedAt = new Date().toISOString();

      writeTasks(tasksFile, tasks);

      res.json({
        success: true,
        data: task,
        message: "Task status updated successfully.",
      });
    } catch (error) {
      next(error);
    }
  });

  // Delete a task
  router.delete("/:id", (req, res, next) => {
    try {
      const tasks = readTasks(tasksFile);
      const filteredTasks = tasks.filter(
        (task) => task.id !== req.params.id
      );

      if (filteredTasks.length === tasks.length) {
        return res.status(404).json({
          success: false,
          message: "Task not found.",
        });
      }

      writeTasks(tasksFile, filteredTasks);

      res.json({
        success: true,
        message: "Task deleted successfully.",
      });
    } catch (error) {
      next(error);
    }
  });

  return router;
}
