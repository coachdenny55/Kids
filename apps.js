// The one list of apps. The hub (index.html) draws its tiles from it, and the
// service worker (sw.js) caches every file in it for offline use.
// To add an app: put its HTML file in this folder, add one entry below, and
// bump CACHE_VERSION. Inside the app's <head>, add <script src="hub.js?v=N"></script>
// (N = CACHE_VERSION) and a button with data-hub-exit in its grown-up menu.
// When hub.js changes, bump CACHE_VERSION and every ?v=N, so a new app page
// never runs with an old hub.js left in the browser's cache.

// WORKING TITLE: the real name is not decided. Also change it in index.html
// (<title> and apple-mobile-web-app-title) and manifest.webmanifest.
self.HUB_NAME = "Window Seat";

// Bump this whenever any file changes, so iPads pick up the new version.
self.CACHE_VERSION = 25;
self.CACHE_VERSION = 26;
self.CACHE_VERSION = 27;
self.CACHE_VERSION = 28;
self.CACHE_VERSION = 29;
self.CACHE_VERSION = 30;

self.SHELVES = [
  { id: "watch", name: "Watch" },
  { id: "games", name: "Games" },
  { id: "learn", name: "Learn" },
  { id: "read",  name: "Read" }
];

// file: the HTML file to cache. href (optional): where the tile goes, when it
// opens part of a file. LittleLetters.html is one file split across three shelves.
// tag (optional): a small word on the tile's corner, such as "Learn" for a game
// that also teaches. Every game or toy goes on the Games shelf (Play was folded
// into it Dec 2026), so a new one is one line here with shelf: "games".
self.APPS = [
  { name: "Road Trip",       file: "RoadTrip.html",      shelf: "watch", emoji: "\u{1F697}", color: "#BFD8C9" },
  { name: "Snow Day",        file: "SnowDay.html",       shelf: "watch", emoji: "\u26C4",    color: "#D3E0EE" },
  { name: "Aquarium",        file: "Aquarium.html",      shelf: "watch", emoji: "\u{1F420}", color: "#BFDDE3" },
  { name: "Plane Window",    file: "PlaneWindow.html",   shelf: "watch", emoji: "\u2708\uFE0F", color: "#CFE0EF" },
  { name: "Car Window",      file: "CarWindow.html",     shelf: "watch", emoji: "\u{1FA9F}", color: "#CFE0D8" },
  { name: "Bubbles",         file: "Bubbles.html",       shelf: "games", emoji: "\u{1FAE7}", color: "#CFE3EF" },
  { name: "Mini Mixer",      file: "MiniMixer.html",     shelf: "games", emoji: "\u{1F3B9}", color: "#E6D3B8" },
  { name: "Song Tiles",      file: "SongTiles.html",     shelf: "games", emoji: "\u{1F3B5}", color: "#D9CFE6" },
  { name: "Train Set",       file: "TrainSet.html",      shelf: "games", emoji: "\u{1F682}", color: "#E3CFAE" },
  { name: "Tic-Tac-Toe",     file: "TicTacToe.html",     shelf: "games", emoji: "\u2B55",    color: "#EBD9C6" },
  { name: "Four in a Row",   file: "FourInARow.html",    shelf: "games", emoji: "\u{1F7E1}", color: "#C8D7E8" },
  { name: "Ball Drop",       file: "BallDrop.html",      shelf: "games", emoji: "\u{1F9FA}", color: "#E6D3B8" },
  { name: "How Many?",       file: "HowMany.html",       shelf: "games", emoji: "\u{1F34E}", color: "#E8D2C4", tag: "Learn" },
  { name: "Thinking Games",  file: "LittleLetters.html", href: "LittleLetters.html?set=play",  shelf: "games", emoji: "\u{1F9E9}", color: "#C9D3E6", tag: "Learn" },
  { name: "Little Learners", file: "LittleLetters.html", href: "LittleLetters.html?set=learn", shelf: "learn", emoji: "\u{1F524}", color: "#E8C4B8" },
  { name: "Nursery Rhymes",  file: "LittleLetters.html", href: "LittleLetters.html?set=read",  shelf: "read",  emoji: "\u{1F4D6}", color: "#E9DDB5" }
];

// Recorded sound files (in sounds/), cached for offline use like the apps.
// Every file here must be CC0 / public domain and listed in sounds/CREDITS.md.
self.SOUND_FILES = [
  "sounds/animal-cow.mp3", "sounds/animal-horse.mp3", "sounds/animal-sheep.mp3", "sounds/animal-goat.mp3",
  "sounds/animal-pig.mp3", "sounds/animal-chicken.mp3", "sounds/animal-gull.mp3", "sounds/animal-dog.mp3"
];

// Files every page needs, besides the apps themselves.
self.SHARED_FILES = ["./", "./index.html", "./apps.js", "./hub.js", "./manifest.webmanifest", "./icon.png"];
