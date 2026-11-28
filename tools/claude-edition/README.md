# The Claude edition of the atlas

https://claude.ai/artifact/4CqVXSMg554mNuS3ERfoNH – the full atlas published as a claude.ai artifact, with the
"שאל את האטלס" chat (`js/ask.js`) talking to Claude.

- `js/ask.js` is part of the site. Inside claude.ai it asks Claude through the artifact `sample` capability, on the
  viewer's own account (no API key, no server). Claude searches the atlas with page functions (`search_atlas`,
  `get_point`, `get_case`, `get_section`, `list_cases_for_point`) and can show a point (`show_point`) or a bone
  (`show_bone`) on the map. On GitHub Pages the same drawer offers the search locally and links to the Claude edition.
- `build.js` turns the site into the artifact's page format (no `<html>/<head>/<body>`; YouTube thumbnails removed,
  since claude.ai blocks them): `node tools/claude-edition/build.js <outDir>`.

To update the Claude edition after changing the site: run the build, then republish `<outDir>/index.html` with the
other files of `<outDir>` to the same URL (capabilities `{sample: {}}`).

## Cache busting on GitHub Pages

`index.html` loads its CSS and scripts with `?v=<date>` so phones don't mix a new page with old cached files.
When a CSS or JS file changes, bump that value on all of its links (one `sed` over `index.html`). The build drops it.
