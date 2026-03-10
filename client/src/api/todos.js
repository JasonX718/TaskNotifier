import { getAllTodos, saveTodo, getTodo } from "../db";
import { sync } from "../syncEngine";

function generateId() {
  return crypto.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
}

export async function fetchTodos() {
  return getAllTodos();
}

export async function createTodo(title) {
  const now = new Date().toISOString();
  const todo = {
    id: generateId(),
    title: title.trim(),
    completed: false,
    deleted: false,
    createdAt: now,
    updatedAt: now,
    dirty: true,
  };
  await saveTodo(todo);
  sync();
  return todo;
}

export async function updateTodo(id, updates) {
  const existing = await getTodo(id);
  if (!existing) throw new Error("Todo not found");

  const updated = {
    ...existing,
    ...updates,
    updatedAt: new Date().toISOString(),
    dirty: true,
  };
  await saveTodo(updated);
  sync();
  return updated;
}

export async function deleteTodo(id) {
  const existing = await getTodo(id);
  if (!existing) throw new Error("Todo not found");

  const deleted = {
    ...existing,
    deleted: true,
    updatedAt: new Date().toISOString(),
    dirty: true,
  };
  await saveTodo(deleted);
  sync();
  return deleted;
}
