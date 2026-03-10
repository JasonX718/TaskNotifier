const fs = require("fs");
const path = require("path");

const DATA_FILE = path.join(__dirname, "data", "todos.json");

function readTodos() {
  try {
    const raw = fs.readFileSync(DATA_FILE, "utf-8");
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

function writeTodos(todos) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(todos, null, 2), "utf-8");
}

module.exports = { readTodos, writeTodos };
