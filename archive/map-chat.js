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

// ---------- 9. CURVED PROJECTION ----------
// Equal Earth retains the entire world and preserves relative areas.
// Change geoEqualEarth() to geoNaturalEarth1() to compare projections.

const mapExtent = [
  [20, titleSpace],
  [width - 20, height - legendH - legendMargin * 2]
];

const curvedProjection = d3.geoEqualEarth()
  .fitExtent(mapExtent, {type: "Sphere"});

const baseScale = curvedProjection.scale();
const baseTranslate = curvedProjection.translate();

curvedProjection.clipExtent(mapExtent);
path.projection(curvedProjection);

// Redraw only geographical paths, not the title or legend.
const graticule = svg.select("path");

function redrawMap() {
  graticule.attr("d", path);
  countries.selectAll("path").attr("d", path);
}

redrawMap();

// ---------- 10. ZOOM + ROTATION ----------
// The title and legend stay fixed; gestures work over the map area.

function overMap(event) {
  const [x, y] = d3.pointer(event, svg.node());
  return x >= mapExtent[0][0] && x <= mapExtent[1][0] &&
         y >= mapExtent[0][1] && y <= mapExtent[1][1];
}

// Scroll to zoom; Shift + drag to pan at the current zoom level.
const mapZoom = d3.zoom()
  .extent(mapExtent)
  .translateExtent(mapExtent)
  .scaleExtent([1, 8])
  .filter(event => overMap(event) &&
    (event.type === "wheel" ||
     (event.type === "mousedown" && event.shiftKey && event.button === 0)))
  .on("zoom", event => {
    const t = event.transform;
    curvedProjection.scale(baseScale * t.k)
      .translate(t.apply(baseTranslate));
    redrawMap();
  });

svg.call(mapZoom);

// Ordinary left-button drag changes geographic longitude and latitude.
const mapDrag = d3.drag()
  .filter(event => overMap(event) && !event.shiftKey && event.button === 0)
  .on("start", () => svg.style("cursor", "grabbing"))
  .on("drag", event => {
    const [lon, lat, roll] = curvedProjection.rotate();
    const sensitivity = 180 / (Math.PI * curvedProjection.scale());

    curvedProjection.rotate([
      lon + event.dx * sensitivity,
      Math.max(-80, Math.min(80, lat - event.dy * sensitivity)),
      roll
    ]);

    redrawMap();
  })
  .on("end", () => svg.style("cursor", null));

svg.call(mapDrag);

// Double-click the map to restore the initial view.
svg.on("dblclick.resetMap", event => {
  if (!overMap(event)) return;

  curvedProjection.rotate([0, 0, 0]);
  svg.call(mapZoom.transform, d3.zoomIdentity);
});

// ---------- 11. WIDER LEGEND ----------
// Use the available width, leaving a margin on either side.

const widePanelW = Math.max(1, width - 40);
const wideLw = (widePanelW - gap - 2 * pad) / items.length;
const wideX = (d, i) => pad + i * wideLw + (d === NO_DATA ? gap : 0);

legend.attr("transform", `translate(${(width - widePanelW) / 2}, ${height - legendH - legendMargin})`);

legend.select("rect")
  .attr("width", widePanelW);

legend.selectAll("rect.swatch")
  .attr("x", wideX)
  .attr("width", wideLw);

legend.selectAll("text.label")
  .attr("x", (d, i) => wideX(d, i) + wideLw / 2);
  
// ---------- 12. PERFORMANCE + IMPROVED TOOLTIPS ----------

// Collect geographical layers into a single movable group
const viewport = svg.insert("g", "g.countries");

viewport.node().appendChild(graticule.node());
viewport.node().appendChild(countries.node());

// Clip the viewport so the map cannot overlap the title or legend
const clipID = "map-viewport-clip";

svg.append("defs")
  .append("clipPath")
  .attr("id", clipID)
  .append("rect")
  .attr("x", mapExtent[0][0])
  .attr("y", mapExtent[0][1])
  .attr("width", mapExtent[1][0] - mapExtent[0][0])
  .attr("height", mapExtent[1][1] - mapExtent[0][1]);

viewport.attr("clip-path", `url(#${clipID})`);

const mapLayer = viewport.append("g");

mapLayer.node().appendChild(graticule.node());
mapLayer.node().appendChild(countries.node());

// Keep borders consistent when zooming
mapLayer.selectAll("path")
  .attr("vector-effect", "non-scaling-stroke");

// ---------- 12A. FASTER ZOOM ----------

// Remove previous interaction handlers
svg.on(".zoom", null)
   .on(".drag", null)
   .on("dblclick.resetMap", null);

// Restore the base projection
curvedProjection
  .scale(baseScale)
  .translate(baseTranslate)
  .clipExtent(null);

redrawMap();

// Zoom by transforming existing SVG paths,
// rather than recalculating every country's geometry.
const fastZoom = d3.zoom()
  .extent(mapExtent)
  .translateExtent(mapExtent)
  .scaleExtent([1, 8])
  .filter(event => overMap(event) &&
    (event.type === "wheel" ||
     (event.type === "mousedown" &&
      event.shiftKey &&
      event.button === 0)))
  .on("zoom", event => {
    mapLayer.attr("transform", event.transform);
  });

svg.call(fastZoom);
svg.call(fastZoom.transform, d3.zoomIdentity);

// ---------- 12B. SMOOTHER ROTATION ----------

let pendingFrame = null;
let rotating = false;

const normalPrecision = curvedProjection.precision();

function scheduleRedraw() {
  if (pendingFrame !== null) return;

  pendingFrame = requestAnimationFrame(() => {
    redrawMap();
    pendingFrame = null;
  });
}

const fastDrag = d3.drag()
  .filter(event =>
    overMap(event) &&
    !event.shiftKey &&
    event.button === 0
  )
  .on("start", () => {
    rotating = true;

    hideTooltip();

    svg.style("cursor", "grabbing");

    // Temporarily reduce adaptive resampling detail
    curvedProjection.precision(2);
  })
  .on("drag", event => {
    const [lon, lat, roll] = curvedProjection.rotate();

    const zoomLevel = d3.zoomTransform(svg.node()).k;

    const sensitivity =
      180 / (Math.PI * baseScale * zoomLevel);

    curvedProjection.rotate([
      lon + event.dx * sensitivity,
      Math.max(-80, Math.min(80,
        lat - event.dy * sensitivity)),
      roll
    ]);

    scheduleRedraw();
  })
  .on("end", () => {
    rotating = false;

    svg.style("cursor", null);

    // Restore full projection precision
    curvedProjection.precision(normalPrecision);

    if (pendingFrame !== null) {
      cancelAnimationFrame(pendingFrame);
      pendingFrame = null;
    }

    redrawMap();
  });

svg.call(fastDrag);

// Double-click to reset
svg.on("dblclick.resetMap", event => {
  if (!overMap(event)) return;

  curvedProjection.rotate([0, 0, 0]);

  svg.call(fastZoom.transform, d3.zoomIdentity);

  redrawMap();
});

// ---------- 12C. CUSTOM TOOLTIPS ----------

// Remove native browser tooltips
countries.selectAll("title").remove();

// Remove previous hover handlers
countries.selectAll("path")
  .on("mouseover", null)
  .on("mouseout", null);

// Create a tooltip above the SVG
const tooltip = d3.select("body")
  .append("div")
  .style("position", "fixed")
  .style("display", "none")
  .style("pointer-events", "none")
  .style("z-index", "9999")
  .style("background", PANEL)
  .style("border", `1px solid ${PANEL_EDGE}`)
  .style("border-radius", "8px")
  .style("padding", "14px 18px")
  .style("min-width", "190px")
  .style("color", TEXT)
  .style("font-family",
    "system-ui, -apple-system, sans-serif")
  .style("box-shadow",
    "0 8px 24px rgba(0,0,0,0.35)");

// Small heading
tooltip.append("div")
  .style("font-size", "10px")
  .style("letter-spacing", "1px")
  .style("color", SUBTLE)
  .text("SOLAR ELECTRICITY · 2024");

// Country name
const tipName = tooltip.append("div")
  .style("font-size", "16px")
  .style("font-weight", "600")
  .style("margin-top", "8px");

// Main percentage
const tipValue = tooltip.append("div")
  .style("font-size", "32px")
  .style("font-weight", "700")
  .style("margin-top", "4px");

// Description
const tipDescription = tooltip.append("div")
  .style("font-size", "11px")
  .style("color", SUBTLE)
  .text("Share of electricity generation");

// Category row
const tipCategory = tooltip.append("div")
  .style("display", "flex")
  .style("align-items", "center")
  .style("gap", "8px")
  .style("border-top", `1px solid ${PANEL_EDGE}`)
  .style("padding-top", "10px")
  .style("margin-top", "12px");

const tipSwatch = tipCategory.append("div")
  .style("width", "10px")
  .style("height", "10px")
  .style("border-radius", "2px");

const tipBin = tipCategory.append("span")
  .style("font-size", "12px");

// Position tooltip without overflowing the window
function moveTooltip(event) {
  const node = tooltip.node();

  const x = Math.max(8, Math.min(
    event.clientX + 18,
    window.innerWidth - node.offsetWidth - 12
  ));

  const y = Math.max(8, Math.min(
    event.clientY + 18,
    window.innerHeight - node.offsetHeight - 12
  ));

  tooltip
    .style("left", `${x}px`)
    .style("top", `${y}px`);
}

function hideTooltip() {
  tooltip.style("display", "none");

  countries.selectAll("path")
    .attr("stroke", BORDER)
    .attr("stroke-width", 0.5);
}

// Apply custom hover behaviour
countries.selectAll("path")
  .on("mouseenter.tooltip", function(event, d) {
    if (rotating) return;

    const p = d.properties;
    const valid = hasData(d);

    d3.select(this)
      .attr("stroke", HIGHLIGHT)
      .attr("stroke-width", 1.5)
      .raise();

    tipName.text(p.shapeName || p.shapeID);

    tipValue
      .text(valid
        ? `${Number(p.solar_pct_gen_2024).toFixed(2)}%`
        : "No data")
      .style("color", valid ? colourFor(d) : SUBTLE);

    tipSwatch.style("background", colourFor(d));

    tipBin.text(valid
      ? p.solar_pct_gen_2024_grp
      : NO_DATA);

    tooltip.style("display", "block");

    moveTooltip(event);
  })
  .on("mousemove.tooltip", function(event) {
    if (!rotating) moveTooltip(event);
  })
  .on("mouseleave.tooltip", function() {
    d3.select(this)
      .attr("stroke", BORDER)
      .attr("stroke-width", 0.5);

    tooltip.style("display", "none");
  });

svg.on("wheel.tooltip", hideTooltip);
svg.on("mouseleave.tooltip", hideTooltip);


// ---------- 13. PAN INSTEAD OF ROTATE ----------

// Disable geographical rotation
svg.on(".drag", null);

// Restore the original geographical orientation
curvedProjection.rotate([0, 0, 0]);
redrawMap();

// Allow normal click-and-drag panning
fastZoom.filter(event =>
  overMap(event) &&
  (event.type === "wheel" ||
   (event.type === "mousedown" && event.button === 0))
);

// Hide tooltips whilst moving
fastZoom
  .on("start.pan", () => {
    rotating = true;
    hideTooltip();
    svg.style("cursor", "grabbing");
  })
  .on("end.pan", () => {
    rotating = false;
    svg.style("cursor", "grab");
  });

svg.call(fastZoom);
svg.style("cursor", "grab");

