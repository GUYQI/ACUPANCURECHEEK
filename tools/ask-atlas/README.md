# שאל את האטלס (Ask the atlas)

A Claude-powered Q&A page for the atlas, published as a claude.ai artifact:
https://claude.ai/artifact/4CqVXSMg554mNuS3ERfoNH

- `index.html` – the page. It asks Claude through the artifact `sample` capability, on the viewer's own
  claude.ai account (no API key, no server). Claude searches the atlas with page functions
  (`search_atlas`, `get_point`, `get_case`, `get_section`, `list_cases_for_point`) and answers with page references.
  The "חפש" button runs the same search locally, without Claude, and works anywhere.
- `atlas-data.json` – what the page searches, built from `js/atlas-data.js`, `data/book-content.js` and `data/book-cases.js`.
- `build-data.js` – rebuilds the JSON: `node tools/ask-atlas/build-data.js`.

After changing the atlas data: rebuild the JSON, then republish the artifact (same URL) with the page and the JSON.
