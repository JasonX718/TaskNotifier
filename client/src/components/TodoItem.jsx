import { useState } from "react";

export default function TodoItem({ todo, onToggle, onUpdate, onDelete }) {
  const [editing, setEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(todo.title);

  const handleSave = async () => {
    if (!editTitle.trim()) return;
    await onUpdate(todo.id, { title: editTitle.trim() });
    setEditing(false);
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter") handleSave();
    if (e.key === "Escape") {
      setEditTitle(todo.title);
      setEditing(false);
    }
  };

  return (
    <li className={`todo-item ${todo.completed ? "completed" : ""}`}>
      <input
        type="checkbox"
        checked={todo.completed}
        onChange={() => onToggle(todo.id, !todo.completed)}
        className="todo-checkbox"
      />

      {editing ? (
        <input
          type="text"
          value={editTitle}
          onChange={(e) => setEditTitle(e.target.value)}
          onBlur={handleSave}
          onKeyDown={handleKeyDown}
          className="todo-edit-input"
          autoFocus
        />
      ) : (
        <span className="todo-title" onDoubleClick={() => setEditing(true)}>
          {todo.title}
        </span>
      )}

      <div className="todo-actions">
        {!editing && (
          <button
            className="btn-edit"
            onClick={() => setEditing(true)}
            title="Edit"
          >
            &#9998;
          </button>
        )}
        <button
          className="btn-delete"
          onClick={() => onDelete(todo.id)}
          title="Delete"
        >
          &times;
        </button>
      </div>
    </li>
  );
}
