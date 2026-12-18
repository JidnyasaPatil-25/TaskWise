
import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createApp } from "../app.js";

const temporaryDirectories = [];

async function setup() {
  const directory = fs.mkdtempSync(
    path.join(os.tmpdir(), "taskflow-test-")
  );

  temporaryDirectories.push(directory);

  const tasksFile = path.join(directory, "tasks.json");
  fs.writeFileSync(tasksFile, "[]");

  const app = createApp({ tasksFile });

  const server = await new Promise((resolve) => {
    const instance = app.listen(0, "127.0.0.1", () => {
      resolve(instance);
    });
  });

  const address = server.address();
  const baseUrl = `http://127.0.0.1:${address.port}`;

  return { server, baseUrl };
}

async function closeServer(server) {
  await new Promise((resolve, reject) => {
    server.close((error) => {
      if (error) reject(error);
      else resolve();
    });
  });
}

afterEach(() => {
  for (const directory of temporaryDirectories.splice(0)) {
    fs.rmSync(directory, { recursive: true, force: true });
  }
});

test("GET /api/health returns API status", async () => {
  const { server, baseUrl } = await setup();

  try {
    const response = await fetch(`${baseUrl}/api/health`);
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.success, true);
  } finally {
    await closeServer(server);
  }
});

test("POST /api/tasks creates a task", async () => {
  const { server, baseUrl } = await setup();

  try {
    const response = await fetch(`${baseUrl}/api/tasks`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: "Complete TaskFlow",
        priority: "high",
      }),
    });

    const body = await response.json();

    assert.equal(response.status, 201);
    assert.equal(body.data.title, "Complete TaskFlow");
    assert.equal(body.data.priority, "high");
    assert.equal(body.data.completed, false);
  } finally {
    await closeServer(server);
  }
});

test("POST /api/tasks rejects an empty title", async () => {
  const { server, baseUrl } = await setup();

  try {
    const response = await fetch(`${baseUrl}/api/tasks`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: " " }),
    });

    assert.equal(response.status, 400);
  } finally {
    await closeServer(server);
  }
});

test("GET /api/tasks returns saved tasks", async () => {
  const { server, baseUrl } = await setup();

  try {
    await fetch(`${baseUrl}/api/tasks`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Test task" }),
    });

    const response = await fetch(`${baseUrl}/api/tasks`);
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.data.length, 1);
    assert.equal(body.data[0].title, "Test task");
  } finally {
    await closeServer(server);
  }
});

test("PUT /api/tasks/:id updates a task", async () => {
  const { server, baseUrl } = await setup();

  try {
    const created = await fetch(`${baseUrl}/api/tasks`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Original task" }),
    });

    const createdBody = await created.json();

    const response = await fetch(
      `${baseUrl}/api/tasks/${createdBody.data.id}`,
      {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: "Updated task",
          priority: "high",
        }),
      }
    );

    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.data.title, "Updated task");
    assert.equal(body.data.priority, "high");
  } finally {
    await closeServer(server);
  }
});

test("PATCH /api/tasks/:id/toggle changes completion status", async () => {
  const { server, baseUrl } = await setup();

  try {
    const created = await fetch(`${baseUrl}/api/tasks`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Complete me" }),
    });

    const createdBody = await created.json();

    const response = await fetch(
      `${baseUrl}/api/tasks/${createdBody.data.id}/toggle`,
      { method: "PATCH" }
    );

    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.data.completed, true);
  } finally {
    await closeServer(server);
  }
});

test("DELETE /api/tasks/:id deletes a task", async () => {
  const { server, baseUrl } = await setup();

  try {
    const created = await fetch(`${baseUrl}/api/tasks`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Delete me" }),
    });

    const createdBody = await created.json();

    const response = await fetch(
      `${baseUrl}/api/tasks/${createdBody.data.id}`,
      { method: "DELETE" }
    );

    const listResponse = await fetch(`${baseUrl}/api/tasks`);
    const listBody = await listResponse.json();

    assert.equal(response.status, 200);
    assert.equal(listBody.data.length, 0);
  } finally {
    await closeServer(server);
  }
});
