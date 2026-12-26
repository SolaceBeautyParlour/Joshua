JOSHUA — JERICHO CORE BUILD

Deploy all files and folders in this ZIP at the root of a GitHub Pages site.
Open index.html through the hosted site (not file://). Internet is required for
Three.js from jsDelivr. Use landscape and tap the fullscreen button or double-tap
an empty part of the world. Browser fullscreen may be restricted in embeds.

Start with Training grounds to test controls, then New game for the story.
Settings: low/medium/high, battery saver, dynamic resolution, touch size,
opacity, camera sensitivity and aim assist. Saves are local to the browser and
site, at each march day, city battle and captain; not a mid-fight save.

IMPORTANT LIMITATIONS
The supplied GLBs are static, not motion-capture rigs. They are approximately
skinned to the existing procedural skeleton. Motion is currently procedural,
not genuine mocap. The optional motion/manifest.json and motion.js provide a
runtime hook for future properly retargeted, licensed motion clips. The library
is empty. This is a core prototype, not a finished AAA game. Browser visual and
performance testing on your device is still needed.

Motion format: manifest {"clips":{"walk":"walk.json"}}. Each clip is
{"duration":1,"loop":true,"frames":[{"t":0,"bones":{"hips":[0,0,0,1]}},
{"t":1,"bones":{"hips":[0,0,0,1]}}]}. Quaternions are local rest-relative
xyzw for the game rig; see humans.js for bone names. This is not an automatic
FBX/Mixamo importer. Retargeting and validation are required before use.
