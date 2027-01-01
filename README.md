# My Health Dashboard website

The public website for My Health Dashboard (web, iPhone, iPad and Mac): https://datawhisperers2.github.io/MyHealthDashboard-site/

Plain HTML, CSS and JavaScript with nothing to build, published with GitHub Pages from `main`. `npm test` runs the tests, after `npm install`; `npm run coverage` also fails unless they run every line and branch of both scripts. Every name, reading and result is made up. Never add real health data here.

- `site.js`: the file viewer and the graph on the front page. The viewer shows `img/<device>-<screen>-<light or dark>.webp`
- `guide.js`: lays out the guide. The text is one `<pre>` in `guide.html`, the same as `health-guide.txt` and as `server/health-guide.txt` in the web app; change them together. `health.schema.json` is the same file as in the web app. If the layout would lose any of it, the plain text is shown instead
- `fonts/`: Bricolage Grotesque and Atkinson Hyperlegible, the web app's fonts, under the SIL Open Font License
