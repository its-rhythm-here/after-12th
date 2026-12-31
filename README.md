# After 12th

An interactive guide to exams, degrees and careers after Class 12 in India and abroad. Compare several routes on a map, then follow one step by step.

**[Open After 12th](https://its-rhythm-here.github.io/after-12th/)** · [Engineering](https://its-rhythm-here.github.io/after-12th/?path=JEE) · [Medicine](https://its-rhythm-here.github.io/after-12th/?path=NEET) · [Study abroad](https://its-rhythm-here.github.io/after-12th/?path=ABROAD)

![The desktop and mobile homepages put search above eight exam shortcuts, alongside a lime paper plane and a cut-paper mountain landscape.](docs/home.png)

## What’s new in V3.0

- **Browse 10 illustrated pathways.** Switch between the gallery and a compact list to explore options from engineering and medicine to entrepreneurship and government jobs.
- **Jump straight to an exam.** Eight shortcuts open exam details from the homepage. Try [JEE Mains](https://its-rhythm-here.github.io/after-12th/?path=JEE&node=jee_mains), [NEET-UG](https://its-rhythm-here.github.io/after-12th/?path=NEET&node=neet_ug) or [CA Foundation](https://its-rhythm-here.github.io/after-12th/?path=AFTER_12TH&node=ca_foundation).
- **Keep your place.** Exam details open beside the map on desktop and slide up from the bottom on phones. Close the panel to return to the selected step.
- **Explore at your own pace.** The dark interface uses locally hosted fonts and illustrations. Hover and scroll effects respect your device’s reduced-motion setting.

<details>
<summary>See the pathway directory and exam details on desktop and mobile</summary>

![Ten illustrated pathways in the desktop directory and a two-column layout on mobile.](docs/directory.png)

![The JEE Mains panel shows requirements, duration and reference links beside the desktop map and over the mobile timeline.](docs/exam.png)

</details>

## Compare two routes to B.Tech

1. Open [the engineering map](https://its-rhythm-here.github.io/after-12th/?path=JEE&view=map) and find **JEE Mains**. Follow the branches to see where the IIT and NIT routes diverge.
2. Choose **Steps** and switch routes using the menu. On phones, a pathway opens in Steps by default.
3. Select an exam to read its requirements. Choose **Share this step** to copy a link that reopens the same exam and route.
4. Choose **After B.Tech** to explore jobs and further study.

![The engineering map branches toward IITs, other institutes and private colleges. The mobile view follows the five steps through JEE Advanced.](docs/engineering.png)

Press `Ctrl+K` or `Cmd+K` to search across pathways. Use the arrow keys and `Enter` to select a result. On the map, drag to pan, scroll or pinch to zoom, and hover over or focus on a stop to trace the steps leading to it.

> [!NOTE]
> V3.0 keeps the original dataset of 269 stops and 225 connections. Salary figures and ratings are estimates. Check current eligibility, deadlines and fees with the relevant exam authority before applying.

## Run locally

The app runs in the browser with HTML, CSS, vanilla JavaScript and SVG. There is no build step or package installation.

From the repository root, start a local server with Python 3.

```sh
python3 -m http.server 8080 --bind 127.0.0.1
```

Open [localhost:8080](http://127.0.0.1:8080/). Use the [live site](https://its-rhythm-here.github.io/after-12th/) when sharing routes with others.

<details>
<summary>How the map and timeline use the same data</summary>

```mermaid
flowchart TD
    Data["examData.js · Stops and connections"] --> Routes["layout.js · Filters and routes"]
    Routes --> Map["graph.js · Interactive map"]
    Routes --> Steps["app.js · Step-by-step view"]
    Map --> Details["app.js · Details and sharing"]
    Steps --> Details
```

- [`index.html`](index.html) and [`style.css`](style.css) define the layout, typography and motion.
- [`app.js`](app.js) handles search, navigation, steps, details and shareable links.
- [`examData.js`](examData.js) stores the pathway records and connections.
- [`layout.js`](layout.js) groups stops, finds routes and calculates map positions.
- [`graph.js`](graph.js) draws the map and handles keyboard, mouse and touch input.
- [`icons.js`](icons.js), `mark.png`, `flight.webp` and `pathways.webp` provide the interface icons, logo and illustrations.

The bundled fonts are [Anton](OFL-Anton.txt) and [Figtree](OFL-Figtree.txt). Each font includes its own SIL Open Font License.

</details>
