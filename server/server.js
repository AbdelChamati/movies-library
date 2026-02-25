import express from "express";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";
import { Low } from "lowdb";
import { JSONFile } from "lowdb/node";
import dotenv from "dotenv";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(cors());
app.use(express.json());

app.use(express.static(path.join(__dirname, "../client")));

const adapter = new JSONFile("db.json");
const db = new Low(adapter, {
  collections: {
    Abdel: [],
    Mona: [],
    Nora: []
  }
});

await db.read();
await db.write();

const TMDB_API_KEY = process.env.TMDB_API_KEY;

/* ================================
   SEARCH (multi = movies + tv + actor)
================================ */

app.get("/search", async (req, res) => {
  const query = req.query.q;
  const page = req.query.page || 1;

  if (!query) return res.json([]);

  try {
    const response = await fetch(
      `https://api.themoviedb.org/3/search/multi?api_key=${process.env.TMDB_API_KEY}&query=${encodeURIComponent(query)}&page=${page}`
    );

    const data = await response.json();

    if (!data.results) return res.json([]);

    let finalResults = [];

    for (const item of data.results) {
      // If it's a movie or tv → push directly
      if (item.media_type === "movie" || item.media_type === "tv") {
        finalResults.push(item);
      }

      // If it's a person → fetch their known movies
      if (item.media_type === "person") {
        const creditsRes = await fetch(
          `https://api.themoviedb.org/3/person/${item.id}/combined_credits?api_key=${process.env.TMDB_API_KEY}`
        );

        const credits = await creditsRes.json();

        if (credits.cast) {
          finalResults.push(
            ...credits.cast.filter(
              c => c.media_type === "movie" || c.media_type === "tv"
            )
          );
        }
      }
    }

    res.json(finalResults);

  } catch (err) {
    console.log(err);
    res.status(500).json({ error: "Search failed" });
  }
});

/* ================================
   GET COLLECTION
================================ */

app.get("/movies/:collection", async (req, res) => {
  await db.read();

  const { collection } = req.params;

  if (!db.data.collections[collection]) {
    return res.status(400).json({ error: "Invalid collection" });
  }

  res.json(db.data.collections[collection]);
});



// Add movie to collection
app.post("/movies", async (req, res) => {
  await db.read();

  const { item, collection } = req.body;

  if (!item || !collection) {
    return res.status(400).json({ error: "Missing data" });
  }

  if (!db.data.collections[collection]) {
    return res.status(400).json({ error: "Invalid collection" });
  }

  const exists = db.data.collections[collection].find(
    m => m.tmdb_id === item.id
  );

  if (exists) {
    return res.status(400).json({ error: "Already exists" });
  }

  const newItem = {
    id: Date.now(),           // internal id
    tmdb_id: item.id,         // original TMDB id
    media_type: item.media_type,
    title: item.title || item.name,
    poster: item.poster_path
      ? `https://image.tmdb.org/t/p/w300${item.poster_path}`
      : null,
    overview: item.overview,
    rating: item.vote_average,
    release_date: item.release_date || item.first_air_date,
    raw: item,                // store FULL object
    created_at: new Date().toISOString()
  };

  db.data.collections[collection].push(newItem);
  await db.write();

  res.json(newItem);
});

/* ================================
   DELETE MOVIE
================================ */

app.delete("/movies/:collection/:id", async (req, res) => {
  await db.read();

  const { collection, id } = req.params;

  if (!db.data.collections[collection]) {
    return res.status(400).json({ error: "Invalid collection" });
  }

  db.data.collections[collection] =
    db.data.collections[collection].filter(
      (item) => item.id !== Number(id)
    );

  await db.write();

  res.json({ success: true });
});

/* ================================
   DETAILS
================================ */

app.get("/details/:type/:id", async (req, res) => {
  const { type, id } = req.params;

  try {
    const response = await fetch(
      `https://api.themoviedb.org/3/${type}/${id}?api_key=${TMDB_API_KEY}`
    );

    const data = await response.json();
    res.json(data);

  } catch (err) {
    res.status(500).json({ error: "Details failed" });
  }
});

const PORT = 5000;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});