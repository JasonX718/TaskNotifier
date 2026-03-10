const express = require("express");
const { readTodos, writeTodos } = require("../store");

const router = express.Router();

router.post("/", (req, res) => {
  const { lastSyncedAt, changes = [] } = req.body;
  const serverTodos = readTodos();
  const serverMap = new Map(serverTodos.map((t) => [t.id, t]));

  for (const clientTodo of changes) {
    const serverTodo = serverMap.get(clientTodo.id);

    if (!serverTodo) {
      serverMap.set(clientTodo.id, { ...clientTodo });
      continue;
    }

    const clientTime = new Date(clientTodo.updatedAt).getTime();
    const serverTime = new Date(serverTodo.updatedAt).getTime();

    if (clientTime > serverTime) {
      serverMap.set(clientTodo.id, { ...clientTodo });
    }
  }

  const syncedAt = new Date().toISOString();
  const merged = Array.from(serverMap.values());
  writeTodos(merged);

  const sinceTime = lastSyncedAt
    ? new Date(lastSyncedAt).getTime()
    : 0;

  const serverChanges = merged.filter(
    (t) => new Date(t.updatedAt).getTime() > sinceTime
  );

  res.json({ serverChanges, syncedAt });
});

module.exports = router;
