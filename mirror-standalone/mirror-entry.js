// Preserve Codex's original card-based walkthrough as a low-performance fallback.
const mode = new URLSearchParams(location.search);
if(mode.get('teacher')==='1')import('./mirror-classroom.js');
else if(mode.get('lab')==='1')import('./mirror-lab.js?v=6');
else if(mode.get('classic')==='1')import('./mirror.js');
else import('./mirror-adventure.js?v=11');
