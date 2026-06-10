const STORAGE_KEY = "pulsedeck-player-state";

const tracks = [
  {
    id: "aurora",
    title: "Aurora Drift",
    artist: "Nova Lane",
    genre: "Downtempo",
    src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3",
    cover:
      "https://images.unsplash.com/photo-1493246507139-91e8fad9978e?auto=format&fit=crop&w=900&q=80",
  },
  {
    id: "signal",
    title: "Signal Bloom",
    artist: "Mira Sol",
    genre: "Indie Electronic",
    src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3",
    cover:
      "https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=900&q=80",
  },
  {
    id: "midnight",
    title: "Midnight Arcade",
    artist: "Kaito Reef",
    genre: "Synthwave",
    src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3",
    cover:
      "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=900&q=80",
  },
  {
    id: "coastline",
    title: "Coastline Pulse",
    artist: "Eden North",
    genre: "House",
    src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3",
    cover:
      "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=900&q=80",
  },
  {
    id: "paper",
    title: "Paper Satellites",
    artist: "The Quiet Frame",
    genre: "Ambient Pop",
    src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3",
    cover:
      "https://images.unsplash.com/photo-1500534314209-a25ddb2bd429?auto=format&fit=crop&w=900&q=80",
  },
  {
    id: "velvet",
    title: "Velvet Circuit",
    artist: "Luma Vale",
    genre: "Electronica",
    src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-6.mp3",
    cover:
      "https://images.unsplash.com/photo-1516280440614-37939bbacd81?auto=format&fit=crop&w=900&q=80",
  },
];

const els = {
  audio: document.getElementById("audio"),
  playerPanel: document.querySelector(".player-panel"),
  coverArt: document.getElementById("coverArt"),
  trackGenre: document.getElementById("trackGenre"),
  trackTitle: document.getElementById("trackTitle"),
  trackArtist: document.getElementById("trackArtist"),
  playbackStatus: document.getElementById("playbackStatus"),
  currentTime: document.getElementById("currentTime"),
  duration: document.getElementById("duration"),
  progress: document.getElementById("progress"),
  volume: document.getElementById("volume"),
  volumeValue: document.getElementById("volumeValue"),
  playBtn: document.getElementById("playBtn"),
  prevBtn: document.getElementById("prevBtn"),
  nextBtn: document.getElementById("nextBtn"),
  restartBtn: document.getElementById("restartBtn"),
  shuffleBtn: document.getElementById("shuffleBtn"),
  repeatBtn: document.getElementById("repeatBtn"),
  muteBtn: document.getElementById("muteBtn"),
  favoriteBtn: document.getElementById("favoriteBtn"),
  themeBtn: document.getElementById("themeBtn"),
  playlist: document.getElementById("playlist"),
  trackCount: document.getElementById("trackCount"),
  searchInput: document.getElementById("searchInput"),
  filterButtons: document.querySelectorAll("[data-filter]"),
  visualizerBars: document.querySelectorAll(".visualizer span"),
};

const state = {
  queue: [...tracks],
  currentIndex: 0,
  isPlaying: false,
  isSeeking: false,
  shuffle: false,
  repeat: "off",
  filter: "all",
  search: "",
  favorites: new Set(),
  recent: [],
  lastVolume: 0.8,
  draggedId: null,
};

function getSavedState() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
  } catch {
    return {};
  }
}

function saveState() {
  const currentTrack = getCurrentTrack();
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({
      currentId: currentTrack.id,
      volume: els.audio.volume,
      muted: els.audio.muted,
      theme: document.body.classList.contains("dark") ? "dark" : "light",
      shuffle: state.shuffle,
      repeat: state.repeat,
      favorites: [...state.favorites],
      recent: state.recent,
      queue: state.queue.map((track) => track.id),
    })
  );
}

function hydrateState() {
  const saved = getSavedState();
  const savedQueue = Array.isArray(saved.queue)
    ? saved.queue.map((id) => tracks.find((track) => track.id === id)).filter(Boolean)
    : [];

  if (savedQueue.length === tracks.length) {
    state.queue = savedQueue;
  }

  state.currentIndex = Math.max(
    0,
    state.queue.findIndex((track) => track.id === saved.currentId)
  );
  state.shuffle = Boolean(saved.shuffle);
  state.repeat = ["off", "one", "all"].includes(saved.repeat) ? saved.repeat : "off";
  state.favorites = new Set(Array.isArray(saved.favorites) ? saved.favorites : []);
  state.recent = Array.isArray(saved.recent) ? saved.recent.filter((id) => tracks.some((track) => track.id === id)) : [];
  state.lastVolume = Number.isFinite(saved.volume) ? saved.volume : 0.8;
  els.audio.volume = state.lastVolume;
  els.audio.muted = Boolean(saved.muted);
  document.body.classList.toggle("dark", saved.theme === "dark");
}

function getCurrentTrack() {
  return state.queue[state.currentIndex] || state.queue[0];
}

function formatTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) {
    return "0:00";
  }

  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = Math.floor(seconds % 60).toString().padStart(2, "0");
  return `${minutes}:${remainingSeconds}`;
}

function setIcon(button, iconName) {
  button.innerHTML = `<i data-lucide="${iconName}"></i>`;
  if (window.lucide) {
    window.lucide.createIcons();
  }
}

function setRangeFill(input) {
  const min = Number(input.min) || 0;
  const max = Number(input.max) || 100;
  const value = Number(input.value) || 0;
  const percent = ((value - min) / (max - min)) * 100;
  input.style.setProperty("--value", `${Math.min(100, Math.max(0, percent))}%`);
}

function setStatus(message) {
  els.playbackStatus.textContent = message;
}

function renderCurrentTrack(shouldPlay = false) {
  const track = getCurrentTrack();
  setStatus("Loading");
  els.audio.src = track.src;
  els.coverArt.src = track.cover;
  els.coverArt.alt = `${track.title} album artwork`;
  els.trackGenre.textContent = track.genre;
  els.trackTitle.textContent = track.title;
  els.trackArtist.textContent = track.artist;
  els.progress.value = 0;
  els.currentTime.textContent = "0:00";
  els.duration.textContent = "0:00";
  setRangeFill(els.progress);
  updateFavoriteButton();
  renderPlaylist();
  saveState();

  if (shouldPlay) {
    playTrack();
  }
}

async function playTrack() {
  try {
    setStatus("Loading");
    await els.audio.play();
    state.isPlaying = true;
    setStatus("Playing");
    updatePlaybackUi();
  } catch (error) {
    state.isPlaying = false;
    setStatus("Playback unavailable");
    updatePlaybackUi();
  }
}

function pauseTrack() {
  els.audio.pause();
  state.isPlaying = false;
  setStatus("Paused");
  updatePlaybackUi();
}

function togglePlayback() {
  if (els.audio.paused) {
    playTrack();
  } else {
    pauseTrack();
  }
}

function updatePlaybackUi() {
  els.playerPanel.classList.toggle("playing", state.isPlaying);
  els.playBtn.setAttribute("aria-label", state.isPlaying ? "Pause" : "Play");
  els.playBtn.title = state.isPlaying ? "Pause" : "Play";
  setIcon(els.playBtn, state.isPlaying ? "pause" : "play");
}

function restartTrack() {
  els.audio.currentTime = 0;
  updateProgress();
  if (els.audio.paused) {
    playTrack();
  }
}

function nextTrack(autoplay = state.isPlaying) {
  if (state.shuffle && state.queue.length > 1) {
    let nextIndex = state.currentIndex;
    while (nextIndex === state.currentIndex) {
      nextIndex = Math.floor(Math.random() * state.queue.length);
    }
    state.currentIndex = nextIndex;
  } else if (state.currentIndex < state.queue.length - 1) {
    state.currentIndex += 1;
  } else if (state.repeat === "all") {
    state.currentIndex = 0;
  } else {
    pauseTrack();
    els.audio.currentTime = 0;
    updateProgress();
    return;
  }

  rememberRecent(getCurrentTrack().id);
  renderCurrentTrack(autoplay);
}

function previousTrack() {
  if (els.audio.currentTime > 4) {
    restartTrack();
    return;
  }

  if (state.currentIndex > 0) {
    state.currentIndex -= 1;
  } else if (state.repeat === "all") {
    state.currentIndex = state.queue.length - 1;
  } else {
    state.currentIndex = 0;
  }

  rememberRecent(getCurrentTrack().id);
  renderCurrentTrack(state.isPlaying);
}

function updateProgress() {
  const duration = els.audio.duration || 0;
  const current = els.audio.currentTime || 0;

  if (!state.isSeeking) {
    els.progress.value = duration ? (current / duration) * 100 : 0;
    setRangeFill(els.progress);
  }

  els.currentTime.textContent = formatTime(current);
  els.duration.textContent = formatTime(duration);
}

function seekToProgress(value) {
  const duration = els.audio.duration || 0;
  if (!duration) {
    return;
  }

  els.audio.currentTime = (Number(value) / 100) * duration;
  updateProgress();
}

function cycleRepeat() {
  state.repeat = state.repeat === "off" ? "all" : state.repeat === "all" ? "one" : "off";
  updateRepeatButton();
  saveState();
}

function updateRepeatButton() {
  els.repeatBtn.classList.toggle("active", state.repeat !== "off");
  els.repeatBtn.setAttribute(
    "aria-label",
    state.repeat === "one" ? "Repeat one" : state.repeat === "all" ? "Repeat all" : "Repeat off"
  );
  setIcon(els.repeatBtn, state.repeat === "one" ? "repeat-1" : "repeat");
}

function toggleShuffle() {
  state.shuffle = !state.shuffle;
  els.shuffleBtn.classList.toggle("active", state.shuffle);
  els.shuffleBtn.setAttribute("aria-pressed", String(state.shuffle));
  saveState();
}

function updateVolume() {
  const volume = Number(els.volume.value);
  els.audio.volume = volume;
  els.audio.muted = volume === 0;
  if (volume > 0) {
    state.lastVolume = volume;
  }
  els.volumeValue.textContent = `${Math.round(volume * 100)}%`;
  setRangeFill(els.volume);
  updateMuteButton();
  saveState();
}

function syncVolumeUi() {
  els.volume.value = els.audio.muted ? 0 : els.audio.volume;
  els.volumeValue.textContent = els.audio.muted ? "0%" : `${Math.round(els.audio.volume * 100)}%`;
  setRangeFill(els.volume);
  updateMuteButton();
}

function toggleMute() {
  if (els.audio.muted || els.audio.volume === 0) {
    els.audio.muted = false;
    els.audio.volume = state.lastVolume || 0.8;
    els.volume.value = els.audio.volume;
  } else {
    state.lastVolume = els.audio.volume || state.lastVolume;
    els.audio.muted = true;
    els.volume.value = 0;
  }

  updateMuteButton();
  setRangeFill(els.volume);
  els.volumeValue.textContent = els.audio.muted ? "0%" : `${Math.round(els.audio.volume * 100)}%`;
  saveState();
}

function updateMuteButton() {
  const muted = els.audio.muted || els.audio.volume === 0;
  els.muteBtn.classList.toggle("active", muted);
  els.muteBtn.setAttribute("aria-label", muted ? "Unmute" : "Mute");
  els.muteBtn.title = muted ? "Unmute" : "Mute";
  setIcon(els.muteBtn, muted ? "volume-x" : els.audio.volume < 0.45 ? "volume-1" : "volume-2");
}

function toggleFavorite() {
  const id = getCurrentTrack().id;
  if (state.favorites.has(id)) {
    state.favorites.delete(id);
  } else {
    state.favorites.add(id);
  }
  updateFavoriteButton();
  renderPlaylist();
  saveState();
}

function updateFavoriteButton() {
  const isFavorite = state.favorites.has(getCurrentTrack().id);
  els.favoriteBtn.classList.toggle("active", isFavorite);
  els.favoriteBtn.setAttribute("aria-pressed", String(isFavorite));
  els.favoriteBtn.setAttribute("aria-label", isFavorite ? "Remove favorite" : "Favorite track");
}

function toggleTheme() {
  document.body.classList.toggle("dark");
  setIcon(els.themeBtn, document.body.classList.contains("dark") ? "moon" : "sun");
  saveState();
}

function rememberRecent(id) {
  state.recent = [id, ...state.recent.filter((recentId) => recentId !== id)].slice(0, 5);
  saveState();
}

function getVisibleTracks() {
  const query = state.search.trim().toLowerCase();

  return state.queue.filter((track) => {
    const matchesSearch = [track.title, track.artist, track.genre].some((value) =>
      value.toLowerCase().includes(query)
    );
    const matchesFilter =
      state.filter === "all" ||
      (state.filter === "favorites" && state.favorites.has(track.id)) ||
      (state.filter === "recent" && state.recent.includes(track.id));

    return matchesSearch && matchesFilter;
  });
}

function renderPlaylist() {
  const visibleTracks = getVisibleTracks();
  const currentTrack = getCurrentTrack();
  els.trackCount.textContent = `${state.queue.length} tracks`;
  els.playlist.innerHTML = "";

  if (!visibleTracks.length) {
    const empty = document.createElement("li");
    empty.className = "empty-state";
    empty.textContent = "No songs found";
    els.playlist.append(empty);
    return;
  }

  visibleTracks.forEach((track) => {
    const queueIndex = state.queue.findIndex((queuedTrack) => queuedTrack.id === track.id);
    const item = document.createElement("li");
    const isCurrent = track.id === currentTrack.id;
    item.className = `track-row${isCurrent ? " active" : ""}`;
    item.draggable = true;
    item.tabIndex = 0;
    item.dataset.id = track.id;
    item.setAttribute("role", "button");
    item.setAttribute("aria-current", String(isCurrent));
    item.setAttribute("aria-label", `Play ${track.title} by ${track.artist}`);
    item.innerHTML = `
      <span class="track-index">${String(queueIndex + 1).padStart(2, "0")}</span>
      <img class="track-thumb" src="${track.cover}" alt="" />
      <span class="track-copy">
        <strong>${track.title}</strong>
        <span class="track-meta-line">
          ${state.favorites.has(track.id) ? '<span class="favorite-dot" aria-hidden="true"></span>' : ""}
          <span>${track.artist} &middot; ${track.genre}</span>
        </span>
      </span>
      <span class="track-duration">${isCurrent ? formatTime(els.audio.duration) : "--:--"}</span>
    `;

    const selectTrack = () => {
      state.currentIndex = queueIndex;
      rememberRecent(track.id);
      renderCurrentTrack(true);
    };

    item.addEventListener("click", selectTrack);

    item.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        selectTrack();
      }
    });

    item.addEventListener("dragstart", (event) => {
      state.draggedId = track.id;
      event.dataTransfer.effectAllowed = "move";
    });

    item.addEventListener("dragover", (event) => {
      event.preventDefault();
      item.classList.add("drag-over");
    });

    item.addEventListener("dragleave", () => {
      item.classList.remove("drag-over");
    });

    item.addEventListener("drop", (event) => {
      event.preventDefault();
      item.classList.remove("drag-over");
      reorderTrack(state.draggedId, track.id);
    });

    item.addEventListener("dragend", () => {
      state.draggedId = null;
      document.querySelectorAll(".drag-over").forEach((row) => row.classList.remove("drag-over"));
    });

    els.playlist.append(item);
  });
}

function reorderTrack(sourceId, targetId) {
  if (!sourceId || sourceId === targetId) {
    return;
  }

  const currentId = getCurrentTrack().id;
  const fromIndex = state.queue.findIndex((track) => track.id === sourceId);
  const toIndex = state.queue.findIndex((track) => track.id === targetId);
  const [movedTrack] = state.queue.splice(fromIndex, 1);
  state.queue.splice(toIndex, 0, movedTrack);
  state.currentIndex = state.queue.findIndex((track) => track.id === currentId);
  renderPlaylist();
  saveState();
}

function updateVisualizer() {
  const playingBoost = state.isPlaying ? 45 : 12;
  const volumeBoost = els.audio.muted ? 0.2 : Math.max(0.25, els.audio.volume);

  els.visualizerBars.forEach((bar, index) => {
    const wave = Math.sin(Date.now() / 210 + index * 0.86) * 18;
    const randomLift = Math.random() * playingBoost;
    const height = Math.round((18 + wave + randomLift) * volumeBoost);
    bar.style.setProperty("--bar", String(Math.min(100, Math.max(12, height))));
  });

  requestAnimationFrame(updateVisualizer);
}

function bindEvents() {
  els.playBtn.addEventListener("click", togglePlayback);
  els.prevBtn.addEventListener("click", previousTrack);
  els.nextBtn.addEventListener("click", () => nextTrack(true));
  els.restartBtn.addEventListener("click", restartTrack);
  els.shuffleBtn.addEventListener("click", toggleShuffle);
  els.repeatBtn.addEventListener("click", cycleRepeat);
  els.favoriteBtn.addEventListener("click", toggleFavorite);
  els.themeBtn.addEventListener("click", toggleTheme);
  els.muteBtn.addEventListener("click", toggleMute);
  els.volume.addEventListener("input", updateVolume);

  els.progress.addEventListener("pointerdown", () => {
    state.isSeeking = true;
  });
  els.progress.addEventListener("input", () => {
    setRangeFill(els.progress);
    const duration = els.audio.duration || 0;
    els.currentTime.textContent = formatTime((Number(els.progress.value) / 100) * duration);
  });
  els.progress.addEventListener("change", () => {
    seekToProgress(els.progress.value);
    state.isSeeking = false;
  });
  els.progress.addEventListener("pointerup", () => {
    seekToProgress(els.progress.value);
    state.isSeeking = false;
  });

  els.audio.addEventListener("loadedmetadata", () => {
    updateProgress();
    renderPlaylist();
    if (!state.isPlaying) {
      setStatus("Ready");
    }
  });
  els.audio.addEventListener("timeupdate", updateProgress);
  els.audio.addEventListener("waiting", () => setStatus("Buffering"));
  els.audio.addEventListener("playing", () => setStatus("Playing"));
  els.audio.addEventListener("error", () => setStatus("Audio unavailable"));
  els.audio.addEventListener("play", () => {
    state.isPlaying = true;
    rememberRecent(getCurrentTrack().id);
    updatePlaybackUi();
    renderPlaylist();
  });
  els.audio.addEventListener("pause", () => {
    state.isPlaying = false;
    updatePlaybackUi();
  });
  els.audio.addEventListener("ended", () => {
    if (state.repeat === "one") {
      restartTrack();
    } else {
      nextTrack(true);
    }
  });

  els.searchInput.addEventListener("input", (event) => {
    state.search = event.target.value;
    renderPlaylist();
  });

  els.filterButtons.forEach((button) => {
    button.addEventListener("click", () => {
      state.filter = button.dataset.filter;
      els.filterButtons.forEach((filterButton) => filterButton.classList.remove("active"));
      button.classList.add("active");
      renderPlaylist();
    });
  });

  document.addEventListener("keydown", (event) => {
    const target = event.target;
    const isTyping = target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement;
    if (isTyping) {
      return;
    }

    if (event.code === "Space") {
      event.preventDefault();
      togglePlayback();
    } else if (event.code === "ArrowRight") {
      els.audio.currentTime = Math.min((els.audio.currentTime || 0) + 5, els.audio.duration || 0);
    } else if (event.code === "ArrowLeft") {
      els.audio.currentTime = Math.max((els.audio.currentTime || 0) - 5, 0);
    } else if (event.key.toLowerCase() === "m") {
      toggleMute();
    } else if (event.key.toLowerCase() === "s") {
      toggleShuffle();
    } else if (event.key.toLowerCase() === "r") {
      cycleRepeat();
    } else if (event.key.toLowerCase() === "f") {
      toggleFavorite();
    } else if (event.key === "/") {
      event.preventDefault();
      els.searchInput.focus();
    }
  });
}

function init() {
  hydrateState();
  bindEvents();
  renderCurrentTrack(false);
  syncVolumeUi();
  updateRepeatButton();
  els.shuffleBtn.classList.toggle("active", state.shuffle);
  setIcon(els.themeBtn, document.body.classList.contains("dark") ? "moon" : "sun");
  updatePlaybackUi();
  updateVisualizer();

  if (window.lucide) {
    window.lucide.createIcons();
  }
}

init();
