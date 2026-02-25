const API_BASE = "http://localhost:5000";

const searchInput = document.getElementById("searchInput");
const grid = document.getElementById("moviesGrid");
const collectionSelect = document.getElementById("collectionSelect");
const clearButton = document.getElementById("clearSearch");

const modal = document.getElementById("modal");
const modalBody = document.getElementById("modalBody");
const closeModal = document.getElementById("closeModal");

let currentCollection = collectionSelect.value;
let savedMovies = [];
let searchResults = [];
let allCollections = {};

const USERS = [
  { name: "Abdel", avatar: "🧔" },
  { name: "Mona", avatar: "👩" },
  { name: "Nora", avatar: "🧒" }
];

/* ===============================
   INIT
================================ */

async function init() {
  await fetchAllCollections();
  await fetchSavedMovies();
  renderSavedMovies();
}

init();

/* ===============================
   FETCH
================================ */

async function fetchAllCollections() {
  for (const user of USERS) {
    const res = await fetch(`${API_BASE}/movies/${user.name}`);
    allCollections[user.name] = await res.json();
  }
}

async function fetchSavedMovies() {
  const res = await fetch(`${API_BASE}/movies/${currentCollection}`);
  savedMovies = await res.json();
}

/* ===============================
   RENDER SAVED
================================ */

function renderSavedMovies() {
  grid.innerHTML = "";

  if (!savedMovies.length) {
    grid.innerHTML = "<p>No movies in this collection.</p>";
    return;
  }

  savedMovies.forEach(movie => createCard(movie, true));
}

/* ===============================
   SEARCH
================================ */

async function searchMovies(query) {
  const res = await fetch(
    `${API_BASE}/search?q=${encodeURIComponent(query)}`
  );

  const results = await res.json();
  searchResults = results;

  grid.innerHTML = "";

  if (!results.length) {
    grid.innerHTML = "<p>No results found.</p>";
    return;
  }

  results.forEach(item => createCard(item, false));
}

/* ===============================
   CREATE CARD
================================ */

function createCard(item, isSaved) {
  const tmdbId = isSaved ? item.tmdb_id : item.id;

  const poster = isSaved
    ? item.poster
    : item.poster_path
      ? `https://image.tmdb.org/t/p/w300${item.poster_path}`
      : "https://via.placeholder.com/300x450?text=No+Image";

  const title = isSaved ? item.title : item.title || item.name;
  const rating = isSaved ? item.rating : item.vote_average;

  const card = document.createElement("div");
  card.classList.add("movie-card");

  /* Check if exists in any collection */
  let addedCount = 0;

  USERS.forEach(user => {
    const exists = allCollections[user.name]?.find(
      m => m.tmdb_id === tmdbId
    );
    if (exists) addedCount++;
  });

  if (addedCount > 0) {
    card.classList.add("card-added");
  }

  card.innerHTML = `
    <div class="poster-wrapper">
      <img src="${poster}" />
      ${rating ? `<div class="rating">⭐ ${rating}</div>` : ""}
      ${!isSaved ? `<div class="hover-add">+</div>` : ""}
    </div>
    <div class="card-body">
      <h3>${title}</h3>
      <div class="collections-row"></div>
    </div>
  `;

  /* Overlay add */
  if (!isSaved) {
    const overlay = card.querySelector(".hover-add");
    overlay.onclick = (e) => {
      e.stopPropagation();
      askCollection(item);
    };
  }

  /* Collection badges */
  const collectionsRow = card.querySelector(".collections-row");

  USERS.forEach(user => {
    const exists = allCollections[user.name]?.find(
      m => m.tmdb_id === tmdbId
    );

    const badge = document.createElement("div");
    badge.classList.add("collection-badge");
    badge.innerHTML = user.avatar;
    badge.setAttribute("data-tooltip", user.name);

    if (exists) {
      badge.classList.add("active");
    } else if (!isSaved) {
      badge.onclick = (e) => {
        e.stopPropagation();
        addMovie(item, user.name);
      };
    }

    collectionsRow.appendChild(badge);
  });

  /* Delete in saved mode */
  if (isSaved) {
    card.onclick = () => confirmDelete(item.id);
  } else {
    card.onclick = () => showDetails(item);
  }

  grid.appendChild(card);
}


function askCollection(item) {
  modalBody.innerHTML = `
    <h2>Add to which collection?</h2>
    <div style="display:flex; gap:15px; margin-top:20px;">
      <button onclick="addMovieDirect('${item.id}','Abdel')">Abdel</button>
      <button onclick="addMovieDirect('${item.id}','Mona')">Mona</button>
      <button onclick="addMovieDirect('${item.id}','Nora')">Nora</button>
    </div>
  `;
  modal.classList.add("active");
}


/* Make "+" open proper collection selector modal */
async function addMovieDirect(tmdbId, collection) {
  const item = searchResults.find(m => m.id == tmdbId);

  await fetch(`${API_BASE}/movies`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ item, collection })
  });

  modal.classList.remove("active");

  await fetchAllCollections();

  if (searchInput.value.trim().length > 2) {
    searchMovies(searchInput.value.trim());
  } else {
    fetchSavedMovies().then(renderSavedMovies);
  }
}

/* ===============================
   ADD MOVIE
================================ */

async function addMovie(item, collection) {
  await fetch(`${API_BASE}/movies`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ item, collection })
  });

  await fetchAllCollections();

  if (searchInput.value.trim().length > 2) {
    searchMovies(searchInput.value.trim());
  } else {
    fetchSavedMovies().then(renderSavedMovies);
  }
}

/* ===============================
   DELETE
================================ */

function confirmDelete(id) {
  modalBody.innerHTML = `
    <h2>Delete this movie?</h2>
    <div style="display:flex; gap:15px; margin-top:20px;">
      <button onclick="deleteMovie(${id})">Yes</button>
      <button onclick="closeModalFunc()">Cancel</button>
    </div>
  `;
  modal.classList.add("active");
}

async function deleteMovie(id) {
  await fetch(`${API_BASE}/movies/${currentCollection}/${id}`, {
    method: "DELETE"
  });

  modal.classList.remove("active");
  await fetchAllCollections();
  await fetchSavedMovies();
  renderSavedMovies();
}

/* ===============================
   DETAILS
================================ */

function showDetails(item) {
  modalBody.innerHTML = `
    <h2>${item.title || item.name}</h2>
    <p><strong>Rating:</strong> ${item.vote_average || item.rating}</p>
    <p><strong>Release:</strong> ${item.release_date || item.first_air_date}</p>
    <p>${item.overview}</p>
  `;
  modal.classList.add("active");
}

function closeModalFunc() {
  modal.classList.remove("active");
}

closeModal.onclick = () => modal.classList.remove("active");

/* ===============================
   EVENTS
================================ */

collectionSelect.addEventListener("change", async (e) => {
  currentCollection = e.target.value;
  searchInput.value = "";
  await fetchSavedMovies();
  renderSavedMovies();
});

searchInput.addEventListener("input", async (e) => {
  const value = e.target.value.trim();

  if (value.length > 2) {
    await searchMovies(value);
  } else {
    await fetchSavedMovies();
    renderSavedMovies();
  }
});

clearButton.onclick = async () => {
  searchInput.value = "";
  await fetchSavedMovies();
  renderSavedMovies();
};