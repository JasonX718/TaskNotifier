import { useState, useEffect, useCallback } from "react";
import { fetchTodos, createTodo, updateTodo, deleteTodo } from "./api/todos";
import { startAutoSync, stopAutoSync, onSyncStatusChange } from "./syncEngine";
import { getAllTodos } from "./db";
import TodoForm from "./components/TodoForm";
import TodoList from "./components/TodoList";
import SyncStatus from "./components/SyncStatus";
import "./App.css";

function App() {
  const [todos, setTodos] = useState([]);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshFromDB = useCallback(async () => {
    const data = await getAllTodos();
    setTodos(data);
  }, []);

  const loadTodos = useCallback(async () => {
    try {
      setError(null);
      const data = await fetchTodos();
      setTodos(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTodos();
    startAutoSync();

    const unsub = onSyncStatusChange((status) => {
      if (status === "synced") refreshFromDB();
    });

    return () => {
      stopAutoSync();
      unsub();
    };
  }, [loadTodos, refreshFromDB]);

  const handleAdd = async (title) => {
    const newTodo = await createTodo(title);
    setTodos((prev) => [...prev, newTodo]);
  };

  const handleToggle = async (id, completed) => {
    const updated = await updateTodo(id, { completed });
    setTodos((prev) => prev.map((t) => (t.id === id ? updated : t)));
  };

  const handleUpdate = async (id, updates) => {
    const updated = await updateTodo(id, updates);
    setTodos((prev) => prev.map((t) => (t.id === id ? updated : t)));
  };

  const handleDelete = async (id) => {
    await deleteTodo(id);
    setTodos((prev) => prev.filter((t) => t.id !== id));
  };

  const completedCount = todos.filter((t) => t.completed).length;

  if (loading) return <div className="app"><p>Loading...</p></div>;

  return (
    <div className="app">
      <header className="app-header">
        <h1>Todo App</h1>
        <SyncStatus />
      </header>

      {error && <p className="error">{error}</p>}

      <TodoForm onAdd={handleAdd} />

      <div className="stats">
        {todos.length > 0 && (
          <span>
            {completedCount}/{todos.length} completed
          </span>
        )}
      </div>

      <TodoList
        todos={todos}
        onToggle={handleToggle}
        onUpdate={handleUpdate}
        onDelete={handleDelete}
      />
    </div>
  );
}

export default App;
