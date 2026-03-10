# Todo App

A full-stack, offline-first todo application with automatic cloud sync. Built with Express and React, designed to run as a PWA on iPhone.

## Architecture

```
iPhone / Browser (PWA)                    Cloud Server (Linux)
┌────────────────────────────┐      ┌────────────────────────────┐
│  React UI                  │      │  Nginx (HTTPS :443)        │
│    ↕                       │      │    ↓                       │
│  IndexedDB (local storage) │──sync──→ Express API (:3001)      │
│    ↕                       │ 30s  │    ↓                       │
│  Sync Engine               │      │  server/data/todos.json    │
└────────────────────────────┘      └────────────────────────────┘
```

All operations write to IndexedDB first, so the app works fully offline. When online, the sync engine pushes local changes and pulls remote changes every 30 seconds — or immediately when network connectivity is restored.

## Project Structure

```
├── client/                        Frontend (React + Vite)
│   ├── public/
│   │   ├── manifest.json          PWA manifest
│   │   ├── sw.js                  Service Worker (offline caching)
│   │   └── icons/                 App icons
│   └── src/
│       ├── api/todos.js           Local-first CRUD (IndexedDB → sync)
│       ├── db.js                  IndexedDB storage layer (via idb)
│       ├── syncEngine.js          Sync engine (queue, retry, conflict resolution)
│       ├── components/
│       │   ├── TodoForm.jsx       Add todo input
│       │   ├── TodoItem.jsx       Single todo (toggle, edit, delete)
│       │   ├── TodoList.jsx       List container
│       │   └── SyncStatus.jsx     Online/offline/sync status indicator
│       ├── App.jsx                Root component
│       └── App.css                Styles (mobile-optimized)
├── server/                        Backend (Express)
│   ├── index.js                   Entry point (serves API + static files)
│   ├── store.js                   JSON file read/write
│   ├── routes/
│   │   ├── todos.js               REST CRUD endpoints
│   │   └── sync.js                POST /api/sync (bidirectional sync)
│   └── data/todos.json            Persistent storage
├── deploy/                        Deployment configs
│   ├── deploy.sh                  One-command deploy script
│   ├── nginx.conf                 Nginx reverse proxy + HTTPS
│   └── todo-app.service           systemd unit file
└── package.json                   Root scripts
```

## Quick Start

```bash
# Install all dependencies
npm run install:all

# Development (hot-reload on both ends)
npm run dev
# → Frontend: http://localhost:5173
# → Backend:  http://localhost:3001

# Production (build + serve from single port)
npm start
# → http://localhost:3001
```

## API

| Method   | Endpoint          | Description          |
|----------|-------------------|----------------------|
| `GET`    | `/api/todos`      | List all todos       |
| `GET`    | `/api/todos/:id`  | Get single todo      |
| `POST`   | `/api/todos`      | Create todo          |
| `PUT`    | `/api/todos/:id`  | Update todo          |
| `DELETE` | `/api/todos/:id`  | Soft-delete todo     |
| `POST`   | `/api/sync`       | Bidirectional sync   |

### Sync Protocol

`POST /api/sync` accepts:

```json
{
  "lastSyncedAt": "2025-01-01T00:00:00.000Z",
  "changes": [ { "id": "...", "title": "...", "updatedAt": "..." } ]
}
```

Returns:

```json
{
  "serverChanges": [ ... ],
  "syncedAt": "2025-01-01T00:00:01.000Z"
}
```

Conflict resolution uses last-write-wins based on `updatedAt` timestamps.

## Deploy to Cloud Server

### Prerequisites

- A Linux server (Ubuntu/Debian) with SSH access
- A domain name pointed to your server (for HTTPS)
- Node.js 20+, Nginx, and Certbot installed on the server:

```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo bash -
sudo apt install -y nodejs nginx certbot python3-certbot-nginx
```

### Deploy

```bash
# From your local machine
./deploy/deploy.sh user@your-server-ip
```

This builds the frontend, rsyncs files to the server, installs dependencies, and starts the app via systemd.

### Set Up HTTPS

Service Workers require HTTPS. On the server:

```bash
sudo cp /opt/todo-app/deploy/nginx.conf /etc/nginx/sites-available/todo-app

# Edit the file — replace YOUR_DOMAIN_OR_IP and YOUR_DOMAIN
sudo nano /etc/nginx/sites-available/todo-app

sudo ln -s /etc/nginx/sites-available/todo-app /etc/nginx/sites-enabled/
sudo certbot --nginx -d your-domain.com
sudo nginx -t && sudo systemctl reload nginx
```

## Install on iPhone

1. Open `https://your-domain.com` in Safari
2. Tap the **Share** button (↑)
3. Tap **Add to Home Screen**
4. The app now launches in standalone mode — no browser chrome, feels like a native app
5. Works offline; syncs automatically when back online

## Sync Behavior

| Scenario | What happens |
|----------|-------------|
| Normal use (online) | Changes save locally, sync to server within 30 seconds |
| Go offline | Changes save to IndexedDB, app works normally |
| Come back online | Immediate sync push + pull |
| Sync fails | Retries with backoff: 1s → 3s → 10s → 30s |
| Conflict (two devices edit same todo) | Last write wins, based on `updatedAt` |
| Deleted todo | Soft-deleted (`deleted: true`), synced to all devices |
