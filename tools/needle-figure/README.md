# מה קורה מתחת למחט – needle cross-section figure

Published: https://claude.ai/artifact/RJ1VwbjNsAMMZcbbdTV5d7

An interactive isometric cross-section of the face at three cheek-acupuncture points (CA-4, CA-14, CA-1) on a lab stand, with a needle on a carriage, in 8 animated steps
(layers, skin, superficial layer, deep layer / de-qi, local nerve response, mediators, blood flow, removal and healing).

- Layer order per point from the book (CA-4 p. 41, CA-14 pp. 45–46, CA-1 pp. 39–40), needling from pp. 154–155; thicknesses are approximate.
- Checked with the skill's line-end check (`scripts/lines.mjs`): 0 floating line ends.
- Steps marked "מחקר" (Langevin 2001 – connective tissue; Goldman 2010 – adenosine, in mice; axon reflex, CGRP/substance P)
  and "השערה" are not from the book, and the page says so.
- Built with the isometric kit from the "anatomy" figure skill (MIT, copied to `kit/`).

Build: `node tools/needle-figure/build.mjs <out.html>` → republish `<out.html>` to the URL above.
