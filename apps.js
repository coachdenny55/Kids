// The one list of apps. The hub (index.html) draws its tiles from it, and the
// service worker (sw.js) caches every file in it for offline use.
// To add an app: put its HTML file in this folder, add one entry below, and
// bump CACHE_VERSION. Inside the app, add <script src="hub.js"></script> and a
// button with data-hub-exit in its grown-up menu.

// WORKING TITLE: the real name is not decided. Also change it in index.html
// (<title> and apple-mobile-web-app-title) and manifest.webmanifest.
self.HUB_NAME = "Window Seat";

// Bump this whenever any file changes, so iPads pick up the new version.
self.CACHE_VERSION = 12;

self.SHELVES = [
  { id: "watch", name: "Watch" },
  { id: "play",  name: "Play" },
  { id: "games", name: "Games" },
  { id: "learn", name: "Learn" },
  { id: "read",  name: "Read" }
];

// file: the HTML file to cache. href (optional): where the tile goes, when it
// opens part of a file. Little Letters is one file split across three shelves.
self.APPS = [
  { name: "Road Trip",      file: "RoadTrip.html",      shelf: "watch", emoji: "\u{1F697}", color: "#BFD8C9" },
  { name: "Snow Day",       file: "SnowDay.html",       shelf: "watch", emoji: "\u26C4",    color: "#D3E0EE" },
  { name: "Thinking Games", file: "LittleLetters.html", href: "LittleLetters.html?set=play",  shelf: "play",  emoji: "\u{1F9E9}", color: "#C9D3E6" },
  { name: "Little Letters", file: "LittleLetters.html", href: "LittleLetters.html?set=learn", shelf: "learn", emoji: "\u{1F524}", color: "#E8C4B8" },
  { name: "Ball Drop",      file: "BallDrop.html",      shelf: "games", emoji: "\u{1F9FA}", color: "#E6D3B8" },
  { name: "Nursery Rhymes", file: "LittleLetters.html", href: "LittleLetters.html?set=read",  shelf: "read",  emoji: "\u{1F4D6}", color: "#E9DDB5" }
];

// Files every page needs, besides the apps themselves.
self.SHARED_FILES = ["./", "./index.html", "./apps.js", "./hub.js", "./manifest.webmanifest", "./icon.png"];
