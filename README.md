# After 12th

Explore Indian entrance exams, degrees and careers after Class 12. Compare routes on a map or follow one route step by step, from the subjects you studied to the options that open up after graduation.

**[Open the live demo](https://its-rhythm-here.github.io/after-12th/)** · [Explore engineering](https://its-rhythm-here.github.io/after-12th/?path=JEE) · [Explore medicine](https://its-rhythm-here.github.io/after-12th/?path=NEET)

![Desktop and phone homepages with search and colour-coded pathways for engineering, medicine and other fields](docs/home.png)

## Try a route to B.Tech

1. Open [Engineering (JEE)](https://its-rhythm-here.github.io/after-12th/?path=JEE) and choose **To B.Tech**.
2. In **Map**, hover over or focus on **IIT (Top 23)** to trace the route back through JEE Advanced and JEE Mains. Select an exam to see its requirements, duration and references.
3. Switch to **Steps** and use the route menu to compare the IIT route with the NIT, IIIT and GFTI route. On phones, Steps opens first.
4. Choose **After B.Tech** to explore work and further study. Use **Share route** to send someone the same view.

![Engineering on desktop shows three routes to B.Tech. The phone shows the five steps through JEE Advanced and an IIT.](docs/engineering.png)

## What's new in V2.0

- **Search across 10 pathways.** Press `Ctrl+K` or `Cmd+K`, type an exam, degree or career, then use the arrow keys and `Enter` to open a result.
- **Narrow the map.** Explore one stage at a time, filter clerical and medical jobs by state, or open the full pathway. Drag to pan and pinch or scroll to zoom.
- **Share a specific step.** Open a stop and select **Share this step**. The link preserves the route, view and selected state where applicable.
- **Follow the colours.** Icons and labels distinguish exams, institutions, milestones and careers on a dark background. Hover highlights and scroll animations respect reduced-motion preferences.

> [!NOTE]
> V2.0 uses the original snapshot of 269 stops and 225 connections. Salary figures and ratings are estimates. Check the latest official notices for eligibility and application dates.

## Run locally

From the repository root, start a local server with Python 3. The app requires no build step or package installation.

```sh
python3 -m http.server 8080 --bind 127.0.0.1
```

Open [After 12th locally](http://127.0.0.1:8080/). Use the [live demo](https://its-rhythm-here.github.io/after-12th/) for links you want others to open.

<details>
<summary>How the app works</summary>

The browser builds both views from the same dataset using HTML, CSS, vanilla JavaScript and SVG.

```mermaid
flowchart TD
    A["examData.js · Pathway data"] --> B["layout.js · Filters and routes"]
    B --> C["graph.js · Interactive map"]
    B --> D["app.js · Steps"]
    C --> E["app.js · Stop details and sharing"]
    D --> E
```

- `index.html` and `style.css` define the layout, dark palette and motion.
- `app.js` handles search, navigation, the timeline, details and shared links.
- `examData.js` contains the pathway records and connections.
- `layout.js` groups related stops, finds routes and calculates map positions.
- `graph.js` draws the map and handles keyboard, mouse and touch input.
- `icons.js`, `campus.svg` and `logo.png` provide the visual assets.

</details>
