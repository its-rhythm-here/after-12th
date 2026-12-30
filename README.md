# After 12th

What can you do after JEE Main? Follow the arrows to compare college routes, see where they lead to a B.Tech degree, then trace the options for work or further study.

After 12th maps **10 pathways** through Indian entrance exams, degrees and careers. The current dataset contains 269 nodes and 225 connections.

![Engineering flowchart showing the branches from JEE Mains to different college routes and a B.Tech degree](docs/engineering.png)

## Try a pathway

From the repository root, start a local server with Python 3. No build step is required.

```sh
python3 -m http.server 8080 --bind 127.0.0.1
```

1. Open [Engineering (JEE)](http://127.0.0.1:8080/?path=JEE) or [browse all pathways](http://127.0.0.1:8080/).
2. Press `Ctrl+K` or `Cmd+K`, search for `JEE Mains` and select the exam. The detail panel lists requirements, duration and reference links where available.
3. Press `Esc` to return to the map. Drag to pan, use the zoom controls and hover over a destination to highlight the steps leading to it.
4. Choose a different pathway in the sidebar or switch between light and dark themes.

> [!NOTE]
> Salary ranges, difficulty and career security scores are estimates. Check the relevant exam authority’s current notice before making an application decision.

## How the map works

The app runs in the browser using HTML, CSS, vanilla JavaScript and SVG. It reads a bundled dataset and calculates the layout locally.

```mermaid
flowchart TD
    A["examData.js · Pathways"] --> B["app.js · Search and selection"]
    B --> C["layout.js · Node positions"]
    B --> D["graph.js · SVG map"]
    C --> D
    D --> E["app.js · Details on click"]
```

<details>
<summary>Project files</summary>

- `index.html`, `style.css` and `logo.png` provide the interface, themes and branding.
- `examData.js` decodes the embedded JSON into `EXAM_DATA`.
- `app.js` handles navigation, search results, theme preferences and detail panels.
- `layout.js` groups nodes into layers and assigns coordinates.
- `graph.js` draws the map, handles zoom and pan, and highlights earlier steps.

</details>

## Status

In progress. The pathway data is a snapshot. On some desktop layouts, cards can cover the home-page search results. Open a pathway first to use the header search.
