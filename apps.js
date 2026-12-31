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
self.CACHE_VERSION = 53;

self.SHELVES = [
  { id: "watch", name: "Watch" },
  { id: "games", name: "Games" },
  { id: "learn", name: "Learn" },
  { id: "read",  name: "Read" }
];

// file: the HTML file to cache. href (optional): where the tile goes, when it
// opens part of a file. LittleLetters.html is one file split across the shelves:
// ?game=<id> opens one activity directly. Every activity gets its own tile on the
// hub, never a list inside a tile (Denny, Dec 17 and Dec 23 2026).
// group (optional): a small heading inside a shelf; keep a group's entries together.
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
  { name: "Under the Hood",  file: "UnderTheHood.html",  shelf: "games", emoji: "\u{1F527}", color: "#CBD8DE", tag: "Learn" },
  { name: "Truck Outside",   file: "UnderTheHood.html",  href: "UnderTheHood.html?go=outside", shelf: "games", art: "truck", color: "#D6E3CC", tag: "Learn" },
  { name: "Truck Inside",    file: "UnderTheHood.html",  href: "UnderTheHood.html?go=inside", shelf: "games", art: "steering", color: "#E3D6C8", tag: "Learn" },
  { name: "Change a Tire",   file: "UnderTheHood.html",  href: "UnderTheHood.html?go=tire", shelf: "games", art: "tire", color: "#E9DDB5", tag: "Learn" },
  { name: "Fill Up",         file: "UnderTheHood.html",  href: "UnderTheHood.html?go=gas", shelf: "games", emoji: "\u26FD", color: "#D9D3E8", tag: "Learn" },
  { name: "Wash the Truck",  file: "UnderTheHood.html",  href: "UnderTheHood.html?go=wash", shelf: "games", emoji: "\u{1F9FD}", color: "#BFDDE3", tag: "Learn" },
  { name: "Tic-Tac-Toe",     file: "TicTacToe.html",     shelf: "games", emoji: "\u2B55",    color: "#EBD9C6" },
  { name: "Four in a Row",   file: "FourInARow.html",    shelf: "games", emoji: "\u{1F7E1}", color: "#C8D7E8" },
  { name: "Ball Drop",       file: "BallDrop.html",      shelf: "games", emoji: "\u{1F9FA}", color: "#CDDCC6", art: "ballDrop" },
  { name: "How Many?",       file: "HowMany.html",       shelf: "games", emoji: "\u{1F34E}", color: "#E8D2C4", tag: "Learn" },
  { name: "Follow the Path",  file: "LittleLetters.html", href: "LittleLetters.html?game=path", shelf: "games", emoji: "\u3030\uFE0F", color: "#C9D3E6", tag: "Learn" },
  { name: "Dot to Dot",       file: "LittleLetters.html", href: "LittleLetters.html?game=dots", shelf: "games", emoji: "\u270F\uFE0F", color: "#D6E3CC", tag: "Learn" },
  { name: "Big and Small",    file: "LittleLetters.html", href: "LittleLetters.html?game=bigsmall", shelf: "games", emoji: "\u{1F418}", color: "#D9D3E8", tag: "Learn" },
  { name: "Odd One Out",      file: "LittleLetters.html", href: "LittleLetters.html?game=odd", shelf: "games", emoji: "\u{1F50D}", color: "#E6DCC4", tag: "Learn" },
  { name: "What Comes Next",  file: "LittleLetters.html", href: "LittleLetters.html?game=next", shelf: "games", emoji: "\u27A1\uFE0F", color: "#CFE0E6", tag: "Learn" },
  { name: "Memory Cards",     file: "LittleLetters.html", href: "LittleLetters.html?game=memory", shelf: "games", emoji: "\u{1F0CF}", color: "#E8D2C4", tag: "Learn" },
  { name: "Copy the Pattern", file: "LittleLetters.html", href: "LittleLetters.html?game=pattern", shelf: "games", emoji: "\u{1F535}", color: "#D3E0EE", tag: "Learn" },
  { name: "Learn Letters",     file: "LittleLetters.html", href: "LittleLetters.html?game=learn", shelf: "learn", group: "Letters", art: "learn", color: "#E8CFC6" },
  { name: "Match Letters",     file: "LittleLetters.html", href: "LittleLetters.html?game=letters", shelf: "learn", group: "Letters", art: "letters", color: "#E8CFC6" },
  { name: "Hear Letters",      file: "LittleLetters.html", href: "LittleLetters.html?game=listen-letters", shelf: "learn", group: "Letters", art: "listen-letters", color: "#E8CFC6" },
  { name: "Trace Letters",     file: "LittleLetters.html", href: "LittleLetters.html?game=trace-letters", shelf: "learn", group: "Letters", art: "trace-letters", color: "#E8CFC6" },
  { name: "First Sounds",      file: "LittleLetters.html", href: "LittleLetters.html?game=firstsounds", shelf: "learn", group: "Letters", art: "firstsounds", color: "#E8CFC6" },
  { name: "Learn Numbers",     file: "LittleLetters.html", href: "LittleLetters.html?game=learn-numbers", shelf: "learn", group: "Numbers", art: "learn-numbers", color: "#CBDDE6" },
  { name: "Match Numbers",     file: "LittleLetters.html", href: "LittleLetters.html?game=numbers", shelf: "learn", group: "Numbers", art: "numbers", color: "#CBDDE6" },
  { name: "Hear Numbers",      file: "LittleLetters.html", href: "LittleLetters.html?game=listen-numbers", shelf: "learn", group: "Numbers", art: "listen-numbers", color: "#CBDDE6" },
  { name: "Trace Numbers",     file: "LittleLetters.html", href: "LittleLetters.html?game=trace-numbers", shelf: "learn", group: "Numbers", art: "trace-numbers", color: "#CBDDE6" },
  { name: "Counting",          file: "LittleLetters.html", href: "LittleLetters.html?game=counting", shelf: "learn", group: "Numbers", art: "counting", color: "#CBDDE6" },
  { name: "Match Colors",      file: "LittleLetters.html", href: "LittleLetters.html?game=colors", shelf: "learn", group: "Colors and Shapes", art: "colors", color: "#D9D3E8" },
  { name: "Hear Colors",       file: "LittleLetters.html", href: "LittleLetters.html?game=listen-colors", shelf: "learn", group: "Colors and Shapes", art: "listen-colors", color: "#D9D3E8" },
  { name: "Match Shapes",      file: "LittleLetters.html", href: "LittleLetters.html?game=shapes", shelf: "learn", group: "Colors and Shapes", art: "shapes", color: "#D9D3E8" },
  { name: "Hear Shapes",       file: "LittleLetters.html", href: "LittleLetters.html?game=listen-shapes", shelf: "learn", group: "Colors and Shapes", art: "listen-shapes", color: "#D9D3E8" },
  { name: "Trace Shapes",      file: "LittleLetters.html", href: "LittleLetters.html?game=trace-shapes", shelf: "learn", group: "Colors and Shapes", art: "trace-shapes", color: "#D9D3E8" },
  { name: "Match Animals",     file: "LittleLetters.html", href: "LittleLetters.html?game=animals", shelf: "learn", group: "Animals, Pictures and Words", art: "animals", color: "#D6E3CC" },
  { name: "Hear Animals",      file: "LittleLetters.html", href: "LittleLetters.html?game=listen-animals", shelf: "learn", group: "Animals, Pictures and Words", art: "listen-animals", color: "#D6E3CC" },
  { name: "Match Pictures",    file: "LittleLetters.html", href: "LittleLetters.html?game=pictures", shelf: "learn", group: "Animals, Pictures and Words", art: "pictures", color: "#D6E3CC" },
  { name: "Hear Pictures",     file: "LittleLetters.html", href: "LittleLetters.html?game=listen-pictures", shelf: "learn", group: "Animals, Pictures and Words", art: "listen-pictures", color: "#D6E3CC" },
  { name: "Match Words",       file: "LittleLetters.html", href: "LittleLetters.html?game=words", shelf: "learn", group: "Animals, Pictures and Words", art: "words", color: "#D6E3CC" },
  { name: "Hear Words",        file: "LittleLetters.html", href: "LittleLetters.html?game=listen-words", shelf: "learn", group: "Animals, Pictures and Words", art: "listen-words", color: "#D6E3CC" },
  { name: "Match Patterns",    file: "LittleLetters.html", href: "LittleLetters.html?game=abstract", shelf: "learn", group: "Animals, Pictures and Words", art: "abstract", color: "#D6E3CC" },
  { name: "Opposites",         file: "LittleLetters.html", href: "LittleLetters.html?game=opposites", shelf: "learn", group: "Animals, Pictures and Words", art: "opposites", color: "#D6E3CC" },
  { name: "Rhymes",            file: "LittleLetters.html", href: "LittleLetters.html?game=rhymes", shelf: "learn", group: "Animals, Pictures and Words", art: "rhymes", color: "#D6E3CC" },
  { name: "Sort It",           file: "LittleLetters.html", href: "LittleLetters.html?game=sort", shelf: "learn", group: "Animals, Pictures and Words", art: "sort", color: "#D6E3CC" },
  { name: "Nursery Rhymes",  file: "LittleLetters.html", href: "LittleLetters.html?game=nursery", shelf: "read",  emoji: "\u{1F4D6}", color: "#E9DDB5" }
];

// Drawn tile pictures, for an app no single emoji explains. An app with
// art: "<key>" shows TILE_ART[key] (an SVG, viewBox 0 0 100 100) instead of
// its emoji. Flat shapes only, colors taken from the app itself.
// ballDrop: a drawn pencil line, the ball rolling on it, dots into the basket.
self.TILE_ART = {
  truck:
    '<svg viewBox="0 0 100 100"><path d="M3 46L6 42L31 39L42 23Q43 21 46 21H63Q66 21 66 24V41H97V65H3Z" fill="#5f97ad"/>' +
    '<path d="M37 39L45 26H60V39Z" fill="#cfe3ec"/><rect x="3" y="45" width="8" height="8" rx="2.5" fill="#ffe9a8"/><rect x="93" y="45" width="4" height="10" rx="1.5" fill="#b9574c"/><rect x="0" y="58" width="13" height="7" rx="3" fill="#aeb8c2"/>' +
    '<g fill="#343d46"><circle cx="22" cy="68" r="13"/><circle cx="79" cy="68" r="13"/></g><g fill="#c3ccd4"><circle cx="22" cy="68" r="7"/><circle cx="79" cy="68" r="7"/></g></svg>',
  steering:
    '<svg viewBox="0 0 100 100"><path d="M12 50H88M50 50V88" stroke="#4c5761" stroke-width="12"/><circle cx="50" cy="50" r="40" fill="none" stroke="#39434d" stroke-width="11"/><rect x="33" y="38" width="34" height="27" rx="10" fill="#5b6670"/><circle cx="50" cy="51" r="6" fill="#c3ccd4"/></svg>',
  tire:
    '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="#343d46"/><circle cx="50" cy="50" r="28" fill="#c3ccd4"/><circle cx="50" cy="50" r="7" fill="#8794a1"/><g fill="#5d6875"><circle cx="50" cy="33" r="4.4"/><circle cx="66.2" cy="44.7" r="4.4"/><circle cx="60" cy="63.8" r="4.4"/><circle cx="40" cy="63.8" r="4.4"/><circle cx="33.8" cy="44.7" r="4.4"/></g></svg>',
  ballDrop:
    '<svg viewBox="0 0 100 100">' +
    '<path d="M6 34 Q30 37 52 54" fill="none" stroke="#46536b" stroke-width="10" stroke-linecap="round"/>' +
    '<g fill="#46536b" opacity=".45"><circle cx="61" cy="59" r="2.6"/><circle cx="68" cy="63.5" r="2.6"/><circle cx="73.5" cy="69" r="2.6"/></g>' +
    '<g transform="translate(33 18.5)"><circle r="16.5" fill="#e8875d"/><clipPath id="bd"><circle r="16.5"/></clipPath><rect x="-18" y="-3.8" width="36" height="7.6" fill="#d27149" transform="rotate(-40)" clip-path="url(#bd)"/><circle cx="-6" cy="-6.5" r="4.6" fill="#fff" opacity=".4"/></g>' +
    '<rect x="54" y="72" width="42" height="27" rx="5" fill="#8f6136"/>' +
    '<rect x="54" y="81" width="42" height="18" rx="5" fill="#c58b52"/>' +
    '<path d="M58 87H92M58 93H92" stroke="#a7713f" stroke-width="2.2"/>' +
    '<rect x="50" y="69" width="9" height="30" rx="4.5" fill="#a7713f"/>' +
    '<rect x="91" y="69" width="9" height="30" rx="4.5" fill="#a7713f"/>' +
    '</svg>'
};

// Pictures for the learning tiles: flat letters, shapes and emoji in one ink color.
// An ear beside a picture means "hear it, then find it"; a dashed one means "trace it".
(function (art) {
  var INK = "#4a4550", FONT = 'font-family="ui-rounded, \'SF Pro Rounded\', -apple-system, system-ui, sans-serif" font-weight="700"';
  var EMOJI = 'font-family="\'Apple Color Emoji\', \'Segoe UI Emoji\', \'Noto Color Emoji\', sans-serif"';
  function svg(inner) { return '<svg viewBox="0 0 100 100">' + inner + '</svg>'; }
  function txt(t, x, y, size) { return '<text x="' + x + '" y="' + y + '" font-size="' + size + '" text-anchor="middle" fill="' + INK + '" ' + FONT + '>' + t + '</text>'; }
  function emo(e, x, y, size) { return '<text x="' + x + '" y="' + y + '" font-size="' + size + '" text-anchor="middle" ' + EMOJI + '>' + e + '</text>'; }
  function traced(inner) { return svg('<g fill="none" stroke="' + INK + '" stroke-width="3.5" stroke-dasharray="6 6" stroke-linecap="round">' + inner + '</g>'); }
  function tracedText(t) { return traced('<text x="50" y="86" font-size="100" text-anchor="middle" ' + FONT + '>' + t + '</text>'); }
  function pair(a, b) { return svg(emo(a, 25, 66, 44) + emo(b, 75, 66, 44)); }
  function hear(inner) { return svg(emo("\u{1F442}", 24, 66, 42) + inner); }
  function dots(cx, r, d) {
    return [["#d9716b", -1, -1], ["#e6c65c", 1, -1], ["#6fae78", -1, 1], ["#6b97cf", 1, 1]].map(function (c) {
      return '<circle cx="' + (cx + c[1] * d) + '" cy="' + (50 + c[2] * d) + '" r="' + r + '" fill="' + c[0] + '"/>'; }).join("");
  }
  art["learn"] = svg(txt("Aa", 50, 74, 70));
  art["letters"] = svg(txt("A", 50, 84, 96));
  art["listen-letters"] = hear(txt("A", 74, 69, 56));
  art["trace-letters"] = tracedText("A");
  art["firstsounds"] = svg(txt("A", 25, 69, 56) + emo("\u{1F34E}", 75, 66, 44));
  art["learn-numbers"] = svg(txt("12", 50, 74, 70));
  art["numbers"] = svg(txt("5", 50, 84, 96));
  art["listen-numbers"] = hear(txt("5", 74, 69, 56));
  art["trace-numbers"] = tracedText("2");
  art["counting"] = pair("\u{1F34E}", "\u{1F34E}");
  art["colors"] = svg(dots(50, 20, 23));
  art["listen-colors"] = hear(dots(75, 10.5, 12));
  art["shapes"] = svg('<rect x="6" y="46" width="42" height="42" rx="4" fill="#6b97cf"/><circle cx="74" cy="67" r="22" fill="#d9716b"/><path d="M50 6L73 42H27Z" fill="#6fae78"/>');
  art["listen-shapes"] = hear('<path d="M75 28L98 69H52Z" fill="#6fae78"/>');
  art["trace-shapes"] = traced('<circle cx="50" cy="50" r="42"/><path d="M50 24L73 63H27Z"/>');
  art["animals"] = svg(emo("\u{1F436}", 50, 80, 84));
  art["listen-animals"] = hear(emo("\u{1F436}", 75, 66, 44));
  art["pictures"] = svg(emo("\u{1F388}", 50, 80, 84));
  art["listen-pictures"] = hear(emo("\u{1F388}", 75, 66, 44));
  art["words"] = svg(txt("cat", 50, 68, 58));
  art["listen-words"] = hear(txt("cat", 73, 63, 34));
  art["abstract"] = svg('<circle cx="50" cy="50" r="42" fill="#6b97cf"/><circle cx="50" cy="50" r="30" fill="#e6c65c"/><circle cx="50" cy="50" r="18" fill="#d9716b"/><circle cx="50" cy="50" r="7" fill="#f6f3ee"/>');
  art["opposites"] = pair("\u{1F525}", "\u{1F9CA}");
  art["rhymes"] = pair("\u{1F431}", "\u{1F3A9}");
  art["sort"] = pair("\u{1F436}", "\u{1F34E}");
})(self.TILE_ART);

// Recorded sound files (in sounds/), cached for offline use like the apps.
// Every file here must be CC0 / public domain and listed in sounds/CREDITS.md.
self.SOUND_FILES = [
  // Denny's picks, shared by every app (HubSounds.PICKS in hub.js lists the same files)
  "sounds/car-horn-hilux.mp3", "sounds/truck-air-horn.mp3", "sounds/tractor-horn-1.mp3", "sounds/train-horn-freight.mp3",
  "sounds/siren-wail.mp3", "sounds/siren-yelp.mp3", "sounds/siren-fire-la.mp3",
  "sounds/animal-cow.mp3", "sounds/animal-cow-5.mp3", "sounds/animal-cow-4.mp3", "sounds/animal-horse.mp3", "sounds/animal-horse-5.mp3",
  "sounds/animal-pig-snorts.mp3", "sounds/animal-chicken-4.mp3", "sounds/animal-rooster.mp3", "sounds/animal-chicken-3.mp3",
  "sounds/animal-sheep-2.mp3", "sounds/animal-sheep-3.mp3", "sounds/animal-goat-4.mp3", "sounds/animal-goat-5.mp3",
  "sounds/animal-ducks-3.mp3", "sounds/animal-owl-3.mp3", "sounds/animal-dog-2.mp3", "sounds/animal-gull-2.mp3",
  "sounds/animal-pigeon-dove.mp3"
];

// Pictures used inside the apps (in art/), cached for offline use like the apps.
self.ART_FILES = ["art/road-trip-trees.webp", "art/road-trip-animals.webp", "art/road-trip-desert-rocks.webp"];

// Files every page needs, besides the apps themselves (and Train Set's 3D drawing).
self.SHARED_FILES = ["./", "./index.html", "./apps.js", "./hub.js", "./train3d.js", "./manifest.webmanifest", "./icon.png"];
