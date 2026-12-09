/* =====================================================================
   CONTROL ROOM · TEMPLATE  —  everything you may want to change is here.
   You never need to touch index.html, style.css or app.js.
   Search for "CHANGE" to find the lines you must edit.
   ===================================================================== */
window.SITE = {
  name: "YOUR NAME",              // CHANGE · real name (lower-third + About scene)
  alias: "YOURALIAS",             // CHANGE · the big name in the Lobby (short = looks best, 3 to 8 letters)
  title: "YOURALIAS · Streamer & Creator",   // CHANGE · browser tab title
  description: "YOUR NAME (YOURALIAS): short description for Google and link previews.",  // CHANGE
  logo: "logo.jpg",               // CHANGE · replace logo.jpg with your own square picture (or change the path)
  favicon: "favicon.png",         // CHANGE · replace favicon.png (square png)
  timezone: "Asia/Riyadh",        // CHANGE · your time zone shown in About. "" to hide. List: en.wikipedia.org/wiki/List_of_tz_database_time_zones
  city: "Your City",              // CHANGE

  live: false,                    // true = the top bar says LIVE (red) instead of ON AIR / OFFLINE
  roles: ["Streamer", "Creator", "Gamer"],   // CHANGE · rotating words in the Lobby
  tagline: "Your one-line slogan goes here.",  // CHANGE
  bio: "Write two or three sentences about yourself. This text appears in the About scene next to the camera frame.",  // CHANGE

  /* what the About terminal prints */
  profile: {
    status: "online",
    focus: ["Your focus 1", "Your focus 2"],   // CHANGE
    stack: ["Skill 1", "Skill 2", "Skill 3"],  // CHANGE (tools, games, skills...)
    languages: ["Arabic", "English"]           // CHANGE
  },

  /* ---------- sound ---------- */
  audio: {
    volume: 0.3,                  // starting master volume (0 to 1). The visitor's choice is remembered.
    lobby: { src: "music/aurora-2.mp3", title: "Calm Night", gain: 1 }   // music in the Lobby. Replace the file or the path
  },

  /* ---------- worlds: what the room looks like when a channel is soloed ----------
     video  = looping background (media/*.mp4, keep each under ~4 MB)
     poster = still image shown while the video loads
     accent = highlight colour in that world
     tracks = music for that world (gain 0 to 1 balances loudness between songs)
     Add your own world by copying one block and giving it a new key. */
  worlds: {
    space:  { name: "Event Horizon", video: "media/blackhole.mp4", poster: "media/blackhole-poster.jpg", accent: "#a9b8ff",
              tracks: [{ src: "music/space-4.mp3", title: "Event Horizon", gain: 1 }] },
    aurora: { name: "Northern Lights", video: "media/aurora-3.mp4", poster: "media/aurora-1.jpg", accent: "#8ff0d4",
              tracks: [{ src: "music/aurora-1.mp3", title: "Northern Lights", gain: 0.76 }] },
    peaks:  { name: "Above the Clouds", video: "media/peaks.mp4", poster: "media/peaks-poster.jpg", accent: "#bcd7ff",
              tracks: [{ src: "music/peaks.mp3", title: "Above the Clouds", gain: 0.42 }] },
    nebula: { name: "Nebula", video: "media/nebula.mp4", poster: "media/nebula-poster.jpg", accent: "#c3a6ff",
              tracks: [{ src: "music/nebula.mp3", title: "Nebula", gain: 1 }] },
    ocean:  { name: "Open Sea", video: "media/ocean.mp4", poster: "media/ocean-poster.jpg", accent: "#7fe3d5",
              tracks: [{ src: "music/ocean.mp3", title: "Open Sea", gain: 1 }] },
    forest: { name: "Misty Forest", video: "media/forest.mp4", poster: "media/forest-poster.jpg", accent: "#b6e6bf",
              tracks: [{ src: "music/forest.mp3", title: "Misty Forest", gain: 1 }] }
  },

  /* ---------- channels (your accounts). Each one is a channel strip with its own world. ----------
     label  = name on the strip          handle = your username shown on it
     url    = link to your profile       icon   = file in icons/ (kick, x, instagram, discord, tiktok included)
     world  = one of the worlds above    note   = small description
     embed  = (optional) live player inside the strip, e.g. Kick:  https://player.kick.com/USERNAME?muted=true&autoplay=false
     Delete a line to remove a channel. Copy a line to add one. */
  channels: [
    { label: "KICK",      handle: "yourname",   url: "https://kick.com/yourname",          icon: "icons/kick.png",      world: "space",  embed: "https://player.kick.com/yourname?muted=true&autoplay=false", note: "Live streams" },
    { label: "TWITTER/X", handle: "@yourname",  url: "https://x.com/yourname",             icon: "icons/x.png",         world: "aurora", note: "Updates and thoughts" },
    { label: "INSTAGRAM", handle: "@yourname",  url: "https://instagram.com/yourname",     icon: "icons/instagram.png", world: "peaks",  note: "Photos and stories" },
    { label: "DISCORD",   handle: "yourname",   url: "https://discord.gg/yourinvite",      icon: "icons/discord.png",   world: "nebula", note: "Talk to me directly" },
    { label: "SERVER",    handle: "yourinvite", url: "https://discord.gg/yourinvite",      icon: "icons/discord.png",   world: "ocean",  note: "The community server" },
    { label: "TIKTOK",    handle: "yourname",   url: "https://www.tiktok.com/@yourname",   icon: "icons/tiktok.png",    world: "forest", note: "Short clips" }
  ],

  /* ---------- reel: photos / screenshots (put files in photos/). The scene hides itself while empty. ---------- */
  reel: [
    // { src: "photos/1.jpg", caption: "First stream" },
  ],

  email: ""   // optional contact address shown in the About scene
};
