# WGP Live

**Live:** <[https://weathered-shadow-874d.dmj-primary.workers.dev/](https://open-data-journalism.dmj-primary.workers.dev/?view=standard)/>

------------------------------------------------------------------------

## How it works

```         
R (data wrangling)  →  r2d3 + D3 script  →  self-contained HTML chart  →  iframe in the Atlas page
```

1.  R pulls and cleans the data (e.g. Ember electricity generation for Great Britain).
2.  Each series goes to one shared D3 script (`ember/d3/gb-std-line.js`) through `r2d3`.
3.  `save_d3_html()` exports each chart as a standalone HTML file into `dash-output/standard/`.
4.  `dash-output/plots.js` lists which chart files appear under which topic.
5.  `dash-output/atlas.js` builds the page: topic buttons, chart cards (title, unit, headline value, change, source) and the iframe for each chart.

## Views and topics

| View | Topics | Status |
|------------------------|------------------------|------------------------|
| **Standard** (`?view=standard`) | Education, Energy, Economy, Government | Energy live (4 charts) |
| **Spatial** (`?view=spatial`) | Education, Energy, Economy, Government | Not yet populated |

Each topic shows up to 12 charts, and **Show more** reveals the rest. Empty slots appear as outlined 16:9 placeholders. They will soon be populated!
