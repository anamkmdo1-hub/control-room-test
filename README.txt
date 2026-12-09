CONTROL ROOM · TEMPLATE
=======================
A streamer / creator landing page: starting-soon screen, lobby, About, channel strips
with their own video + music worlds, optional photo reel.

QUICK START (5 minutes)
1. Open config.js and edit every line marked "CHANGE" (name, alias, bio, links).
2. Replace logo.jpg (square, 900x900) and favicon.png (square, 256x256) with yours.
3. Test it:  python -m http.server   then open http://localhost:8000
   (double-clicking index.html also works; only the live music meter is simulated)
4. Upload the whole folder to any static host (GitHub Pages, Netlify, Cloudflare Pages, Vercel).

ADD YOUR PHOTOS
Put 1.jpg, 2.jpg ... in photos/ and list them in config.js under "reel".
The Reel scene appears automatically once there is at least one photo.

CHANGE VIDEOS / MUSIC
Put .mp4 files in media/ and .mp3 files in music/, then point to them in "worlds".
Tip: keep videos under ~4 MB and loop-friendly; add a .jpg poster for each.
Delete the media you do not use to make the site load faster.

SOCIAL ICONS
See icons/README.txt. Extra optional fields per channel: avatar, posts (Instagram), userId (Discord).

KEYS
1 2 3 = scenes · M = mute · F = fullscreen · Ctrl/Cmd+K or / = command palette · Esc = leave a channel world

FILES
config.js  <- the only file you need to edit
index.html, style.css, app.js  <- layout, design, logic (leave alone unless you know HTML/CSS/JS)

---------------------------------------------------------------
ملخص بالعربي
1. افتح config.js وعدّل كل سطر مكتوب جنبه CHANGE (الاسم، اللقب، النبذة، الروابط).
2. بدّل logo.jpg و favicon.png بصورتك (مربعة).
3. جرّبه بـ python -m http.server أو ارفع المجلد كامل على أي استضافة ثابتة.
4. الصور: حطها في photos/ وأضفها في reel داخل config.js.
5. الفيديوهات والأغاني: في media/ و music/ ثم غيّر المسارات في worlds.
لا تحتاج تعدّل index.html أو style.css أو app.js.
