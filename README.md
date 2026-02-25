# 🎬 Movies Library

A modern Netflix-style Movies & TV Library web app built with:

- Node.js (Express)
- LowDB (JSON database)
- TMDB API
- Vanilla JavaScript frontend
- Infinite scroll
- Hover expansion
- Toast notifications
- Multi-collection system (Abdel / Mona / Nora)

---

## 🚀 Features

### 🔎 Smart Search

- Search movies
- Search TV shows
- Search actors (returns their movies & series)
- Infinite scroll pagination

### 👥 Multi-User Collections

Each movie can be saved into:

- Person 1
- Person 2
- Person 3

Each collection is stored separately.

### 🎨 Netflix-style UI

- Hover expand effect
- Smooth fade-in animation
- Overlay "+" add button
- Green pulse animation when added
- Toast notifications
- Responsive grid layout

### 🧠 Smart Duplicate Prevention

Movies already added:

- Cannot be added twice
- Instantly update UI
- Visual feedback on add

---

## 🏗 Architecture

/movies-library
│
├── /client
│ ├── index.html
│ ├── style.css
│ └── app.js
│
├── /server
│ ├── server.js
│ ├── db.json (ignored)
│ └── .env (ignored)
│
├── package.json
└── README.md

---

## 🔐 Environment Variables

Create a `.env` file inside `/server`:

You can get your API key from:

https://www.themoviedb.org/

---

## 📦 Installation

### 1️⃣ Install dependencies

Inside `/server`:

```bash
npm install

start the Server
node server.js

http://localhost:5000

```
