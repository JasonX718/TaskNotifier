import { openDB } from "idb";

const DB_NAME = "todo-app";
const DB_VERSION = 1;
const STORE_TODOS = "todos";
const STORE_META = "meta";

function getDB() {
  return openDB(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains(STORE_TODOS)) {
        const store = db.createObjectStore(STORE_TODOS, { keyPath: "id" });
        store.createIndex("updatedAt", "updatedAt");
        store.createIndex("dirty", "dirty");
      }
      if (!db.objectStoreNames.contains(STORE_META)) {
        db.createObjectStore(STORE_META);
      }
    },
  });
}

export async function getAllTodos() {
  const db = await getDB();
  const all = await db.getAll(STORE_TODOS);
  return all.filter((t) => !t.deleted);
}

export async function getTodo(id) {
  const db = await getDB();
  return db.get(STORE_TODOS, id);
}

export async function saveTodo(todo) {
  const db = await getDB();
  await db.put(STORE_TODOS, todo);
}

export async function saveManyTodos(todos) {
  const db = await getDB();
  const tx = db.transaction(STORE_TODOS, "readwrite");
  for (const todo of todos) {
    await tx.store.put(todo);
  }
  await tx.done;
}

export async function getDirtyTodos() {
  const db = await getDB();
  const all = await db.getAll(STORE_TODOS);
  return all.filter((t) => t.dirty);
}

export async function getLastSyncedAt() {
  const db = await getDB();
  return db.get(STORE_META, "lastSyncedAt");
}

export async function setLastSyncedAt(timestamp) {
  const db = await getDB();
  await db.put(STORE_META, timestamp, "lastSyncedAt");
}
