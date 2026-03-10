const express = require("express");
const { v4: uuidv4 } = require("uuid");
const { readTodos, writeTodos } = require("../store");

const router = express.Router();

router.get("/", (_req, res) => {
  const todos = readTodos().filter((t) => !t.deleted);
  res.json(todos);
});

router.get("/:id", (req, res) => {
  const todo = readTodos().find((t) => t.id === req.params.id && !t.deleted);
  if (!todo) return res.status(404).json({ error: "Todo not found" });
  res.json(todo);
});

router.post("/", (req, res) => {
  const { title, id } = req.body;
  if (!title || !title.trim()) {
    return res.status(400).json({ error: "Title is required" });
  }

  const now = new Date().toISOString();
  const todos = readTodos();
  const newTodo = {
    id: id || uuidv4(),
    title: title.trim(),
    completed: false,
    deleted: false,
    createdAt: now,
    updatedAt: now,
  };
  todos.push(newTodo);
  writeTodos(todos);
  res.status(201).json(newTodo);
});

router.put("/:id", (req, res) => {
  const todos = readTodos();
  const index = todos.findIndex((t) => t.id === req.params.id);
  if (index === -1) return res.status(404).json({ error: "Todo not found" });

  const { title, completed } = req.body;
  if (title !== undefined) todos[index].title = title.trim();
  if (completed !== undefined) todos[index].completed = Boolean(completed);
  todos[index].updatedAt = new Date().toISOString();

  writeTodos(todos);
  res.json(todos[index]);
});

router.delete("/:id", (req, res) => {
  const todos = readTodos();
  const index = todos.findIndex((t) => t.id === req.params.id);
  if (index === -1) return res.status(404).json({ error: "Todo not found" });

  todos[index].deleted = true;
  todos[index].updatedAt = new Date().toISOString();
  writeTodos(todos);
  res.json(todos[index]);
});

module.exports = router;
