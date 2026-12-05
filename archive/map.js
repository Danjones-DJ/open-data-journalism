// ---------- 1. LOAD ----------
// r2d3 gives us: svg, width, height, data
const geo = JSON.parse(data);

// ---------- 2. FIX RING DIRECTION ----------
// D3 wants exterior rings clockwise, holes counter-clockwise
function rewind(ring, clockwise) {
  let area = 0;
  for (let i = 0, n = ring.length, j = n - 1; i < n; j = i++) {
    area += (ring[i][0] - ring[j][0]) * (ring[i][1] + ring[j][1]);
  }
  if ((area > 0) !== clockwise) ring.reverse();
}

geo.features.forEach(f => {
  const g = f.geometry;
  if (!g) return;
  const polys = g.type === "Polygon" ? [g.coordinates]
              : g.type === "MultiPolygon" ? g.coordinates
              : [];
  polys.forEach(rings => rings.forEach((ring, i) => rewind(ring, i === 0)));
});

// ---------- 3. SETTINGS ----------
// Theme colours (all in one place)
const BG = "#0e1621";              // ocean / page background
const PANEL = "#1b2635";           // title + legend boxes
const PANEL_EDGE = "#33445a";
const TEXT = "#e8eaed";
const SUBTLE = "#9aa4b2";
const GRID = "#18232f";            // faint graticule lines
const BORDER = BG;                 // country borders = background, so they read as thin gaps
const HIGHLIGHT = "#ffffff";       // hover outline
const NO_DATA_COLOUR = "#3b4252";  // dark grey, visible against the ocean

// Data categories
const bins = ["<1%", "1 - 5%", "5 - 10%", "10 - 20%", "20 - 30%", "30 - 50%", "50 - 100%"];
const NO_DATA = "No 2024 data";

// Inferno, sampled from 0.3 upwards so the lowest bin isn't lost against the dark ocean
const palette = d3.scaleOrdinal()
  .domain(bins)
  .range(d3.quantize(t => d3.interpolateInferno(0.3 + 0.7 * t), 7));

// anything that isn't a known bin counts as "no data"
const hasData = d => bins.includes(d.properties.solar_pct_gen_2024_grp);
const colourFor = d => hasData(d) ? palette(d.properties.solar_pct_gen_2024_grp) : NO_DATA_COLOUR;

// Layout: the title sits at the top, the legend at the bottom, the map in between
const titleSpace = 80;
const legendH = 62;
const legendMargin = 12;

// Font for everything in the svg
svg.style("font-family", "system-ui, -apple-system, sans-serif");

// ---------- 4. PROJECTION + PATH ----------
// fitExtent([[left, top], [right, bottom]]) fits the map inside that box
const projection = d3.geoNaturalEarth1().fitExtent(
  [[20, titleSpace], [width - 20, height - legendH - legendMargin * 2]],
  geo
);
const path = d3.geoPath(projection);

// ---------- 5. BACKGROUND + GRATICULE ----------
// Drawn first, so they sit at the back
svg.append("rect")
  .attr("width", width)
  .attr("height", height)
  .attr("fill", BG);

svg.append("path")
  .datum(d3.geoGraticule10())
  .attr("d", path)
  .attr("fill", "none")
  .attr("stroke", GRID)
  .attr("stroke-width", 0.8);

// ---------- 6. DRAW COUNTRIES ----------
const countries = svg.append("g").attr("class", "countries");

countries.selectAll("path")
  .data(geo.features)
  .join("path")
  .attr("d", path)
  .attr("fill", colourFor)
  .attr("stroke", BORDER)
  .attr("stroke-width", 0.5)
  .on("mouseover", function () {
    d3.select(this).attr("stroke", HIGHLIGHT).attr("stroke-width", 1.5).raise();
  })
  .on("mouseout", function () {
    d3.select(this).attr("stroke", BORDER).attr("stroke-width", 0.5);
  })
  .append("title")
  .text(d => {
    const p = d.properties;
    const name = p.shapeName || p.shapeID;
    return hasData(d) ? `${name}: ${p.solar_pct_gen_2024}%` : `${name}: ${NO_DATA}`;
  });

// ---------- 7. TITLE BOX ----------
const title = svg.append("g").attr("transform", "translate(20, 15)");

title.append("rect")
  .attr("width", 290).attr("height", 54)
  .attr("rx", 8)
  .attr("fill", PANEL)
  .attr("stroke", PANEL_EDGE);

title.append("text")
  .attr("x", 14).attr("y", 24)
  .attr("fill", TEXT)
  .attr("font-size", 16).attr("font-weight", "bold")
  .text("Solar power around the world");

title.append("text")
  .attr("x", 14).attr("y", 42)
  .attr("fill", SUBTLE)
  .attr("font-size", 11)
  .text("Solar share of electricity generation, 2024");

// ---------- 8. LEGEND ----------
const items = [...bins, NO_DATA];
const lw = 40;                                    // swatch width
const gap = 16;                                   // space before the grey swatch
const pad = 14;                                   // padding inside the panel
const panelW = lw * items.length + gap + pad * 2;
const xPos = (d, i) => pad + i * lw + (d === NO_DATA ? gap : 0);

const legend = svg.append("g")
  .attr("class", "legend")
  .attr("transform", `translate(${(width - panelW) / 2}, ${height - legendH - legendMargin})`);

legend.append("rect")
  .attr("width", panelW).attr("height", legendH)
  .attr("rx", 8)
  .attr("fill", PANEL)
  .attr("stroke", PANEL_EDGE);

legend.append("text")
  .attr("x", pad).attr("y", 20)
  .attr("fill", TEXT)
  .attr("font-size", 11).attr("font-weight", "bold")
  .text("Share of generation from solar");

legend.selectAll("rect.swatch")
  .data(items)
  .join("rect")
  .attr("class", "swatch")
  .attr("x", xPos)
  .attr("y", 30)
  .attr("width", lw)
  .attr("height", 10)
  .attr("rx", 2)
  .attr("fill", d => d === NO_DATA ? NO_DATA_COLOUR : palette(d));

legend.selectAll("text.label")
  .data(items)
  .join("text")
  .attr("class", "label")
  .attr("x", (d, i) => xPos(d, i) + lw / 2)
  .attr("y", 54)
  .attr("text-anchor", "middle")
  .attr("fill", SUBTLE)
  .attr("font-size", 9)
  .text(d => d);