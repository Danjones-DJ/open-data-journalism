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

  polys.forEach(rings =>
    rings.forEach((ring, i) => rewind(ring, i === 0))
  );
});


// ---------- 3. SETTINGS ----------

// Theme colours
const BG = "#0e1621";
const PANEL = "#1b2635";
const PANEL_EDGE = "#33445a";
const TEXT = "#e8eaed";
const SUBTLE = "#9aa4b2";
const GRID = "#18232f";
const BORDER = BG;
const HIGHLIGHT = "#ffffff";
const NO_DATA_COLOUR = "#3b4252";

const NO_DATA = "Insufficient data";

// Continuous variable
const valueFor = d => d.properties.decade_pp_change;

const hasData = d => Number.isFinite(valueFor(d));

// Calculate the mean change across valid observations
const meanChange = d3.mean(
  geo.features.filter(hasData),
  valueFor
);

// Colour scale limits
const domainMin = Math.min(
  0,
  d3.min(geo.features.filter(hasData), valueFor)
);

const domainMax = Math.max(
  100,
  d3.max(geo.features.filter(hasData), valueFor)
);

// Benchmark-centred colour scale
// Minimum = yellow
// Mean = orange
// Maximum = dark brown

const colourDomain = d3.scaleLinear()
  .domain([domainMin, meanChange, domainMax])
  .range([0, 0.5, 1])
  .clamp(true);

// Official continuous Yellow–Orange–Brown palette
const palette = value =>
  d3.interpolateYlOrBr(colourDomain(value));

const colourFor = d => hasData(d)
  ? palette(valueFor(d))
  : NO_DATA_COLOUR;

// Format values
const formatChange = d3.format("+.2f");
const formatShare = d3.format(".2f");

// Layout
const titleSpace = 80;
const legendH = 62;
const legendMargin = 12;

svg.style(
  "font-family",
  "system-ui, -apple-system, sans-serif"
);


// ---------- 4. PROJECTION + PATH ----------

const mapExtent = [
  [20, titleSpace],
  [width - 20, height - legendH - legendMargin * 2]
];

const projection = d3.geoEqualEarth()
  .fitExtent(mapExtent, {type: "Sphere"});

const path = d3.geoPath(projection);


// ---------- 5. BACKGROUND + GRATICULE ----------

// Background
svg.append("rect")
  .attr("width", width)
  .attr("height", height)
  .attr("fill", BG);

// Clip the map so it cannot overlap the title or legend
const clipID = "map-viewport-clip";

svg.append("defs")
  .append("clipPath")
  .attr("id", clipID)
  .append("rect")
  .attr("x", mapExtent[0][0])
  .attr("y", mapExtent[0][1])
  .attr("width", mapExtent[1][0] - mapExtent[0][0])
  .attr("height", mapExtent[1][1] - mapExtent[0][1]);

// Map viewport
const viewport = svg.append("g")
  .attr("clip-path", `url(#${clipID})`);

// All geographical elements move together
const mapLayer = viewport.append("g");

// Graticule
const graticule = mapLayer.append("path")
  .datum(d3.geoGraticule10())
  .attr("d", path)
  .attr("fill", "none")
  .attr("stroke", GRID)
  .attr("stroke-width", 0.8)
  .attr("vector-effect", "non-scaling-stroke");


// ---------- 6. DRAW COUNTRIES ----------

const countries = mapLayer.append("g")
  .attr("class", "countries");

countries.selectAll("path")
  .data(geo.features)
  .join("path")
  .attr("d", path)
  .attr("fill", colourFor)
  .attr("stroke", BORDER)
  .attr("stroke-width", 0.5)
  .attr("vector-effect", "non-scaling-stroke");


// ---------- 7. TITLE BOX ----------

const title = svg.append("g")
  .attr("transform", "translate(20, 15)");

title.append("rect")
  .attr("width", 290)
  .attr("height", 54)
  .attr("rx", 8)
  .attr("fill", PANEL)
  .attr("stroke", PANEL_EDGE);

title.append("text")
  .attr("x", 14)
  .attr("y", 24)
  .attr("fill", TEXT)
  .attr("font-size", 16)
  .attr("font-weight", "bold")
  .text("A decade of solar growth");

title.append("text")
  .attr("x", 14)
  .attr("y", 42)
  .attr("fill", SUBTLE)
  .attr("font-size", 11)
  .text("Percentage point change, 2014–2024");


// ---------- 8. CONTINUOUS LEGEND ----------

const pad = 14;
const panelW = width - 40;
const gap = 20;
const noDataW = 100;

const gradientW = Math.max(
  1,
  panelW - 2 * pad - gap - noDataW
);

// Position scale for numerical legend labels
const legendScale = d3.scaleLinear()
  .domain([domainMin, domainMax])
  .range([0, gradientW]);

// Create continuous colour gradient
const gradient = svg.append("defs")
  .append("linearGradient")
  .attr("id", "solar-gradient")
  .attr("x1", "0%")
  .attr("x2", "100%")
  .attr("y1", "0%")
  .attr("y2", "0%");

// Sample the actual colour scale
// Include the mean explicitly as a gradient stop

const gradientStops = Array.from(new Set([
  ...d3.range(101).map(
    i => domainMin + (domainMax - domainMin) * i / 100
  ),
  meanChange
])).sort(d3.ascending);

gradient.selectAll("stop")
  .data(gradientStops)
  .join("stop")
  .attr("offset", d =>
    `${100 * (d - domainMin) / (domainMax - domainMin)}%`
  )
  .attr("stop-color", d => palette(d));

// Legend panel
const legend = svg.append("g")
  .attr("class", "legend")
  .attr(
    "transform",
    `translate(20, ${height - legendH - legendMargin})`
  );

legend.append("rect")
  .attr("width", panelW)
  .attr("height", legendH)
  .attr("rx", 8)
  .attr("fill", PANEL)
  .attr("stroke", PANEL_EDGE);

// Legend title
legend.append("text")
  .attr("x", pad)
  .attr("y", 20)
  .attr("fill", TEXT)
  .attr("font-size", 11)
  .attr("font-weight", "bold")
  .text("Change in solar generation share (pp)");

// Continuous colour bar
legend.append("rect")
  .attr("x", pad)
  .attr("y", 30)
  .attr("width", gradientW)
  .attr("height", 10)
  .attr("rx", 2)
  .attr("fill", "url(#solar-gradient)");

// Numerical labels
const meanX = pad + legendScale(meanChange);

const legendTicks = legendScale.ticks(
  Math.max(2, Math.floor(gradientW / 60))
);

// Avoid overlapping the mean label
const visibleTicks = legendTicks.filter(d =>
  Math.abs(pad + legendScale(d) - meanX) > 30
);

legend.selectAll("text.tick")
  .data(visibleTicks)
  .join("text")
  .attr("class", "tick")
  .attr("x", d => pad + legendScale(d))
  .attr("y", 54)
  .attr("text-anchor", "middle")
  .attr("fill", SUBTLE)
  .attr("font-size", 9)
  .text(d => d);

// Mean benchmark marker
legend.append("line")
  .attr("x1", meanX)
  .attr("x2", meanX)
  .attr("y1", 26)
  .attr("y2", 44)
  .attr("stroke", TEXT)
  .attr("stroke-width", 2);

// Mean benchmark label
legend.append("text")
  .attr("x", meanX)
  .attr("y", 54)
  .attr("text-anchor", "middle")
  .attr("fill", TEXT)
  .attr("font-size", 9)
  .attr("font-weight", "bold")
  .text(`Mean: ${meanChange.toFixed(2)}`);

// Missing data swatch
legend.append("rect")
  .attr("x", pad + gradientW + gap)
  .attr("y", 30)
  .attr("width", noDataW)
  .attr("height", 10)
  .attr("rx", 2)
  .attr("fill", NO_DATA_COLOUR);

// Missing data label
legend.append("text")
  .attr("x", pad + gradientW + gap + noDataW / 2)
  .attr("y", 54)
  .attr("text-anchor", "middle")
  .attr("fill", SUBTLE)
  .attr("font-size", 9)
  .text(NO_DATA);


// ---------- 9. CUSTOM TOOLTIPS ----------

let interacting = false;
let highlightedCountry = null;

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
  .style(
    "font-family",
    "system-ui, -apple-system, sans-serif"
  )
  .style(
    "box-shadow",
    "0 8px 24px rgba(0,0,0,0.35)"
  );

// Small heading
tooltip.append("div")
  .style("font-size", "10px")
  .style("letter-spacing", "1px")
  .style("color", SUBTLE)
  .text("SOLAR ELECTRICITY · 2014–2024");

// Country name
const tipName = tooltip.append("div")
  .style("font-size", "16px")
  .style("font-weight", "600")
  .style("margin-top", "8px");

// Main percentage point change
const tipValue = tooltip.append("div")
  .style("font-size", "32px")
  .style("font-weight", "700")
  .style("margin-top", "4px");

// Description
const tipDescription = tooltip.append("div")
  .style("font-size", "11px")
  .style("color", SUBTLE)
  .text("Percentage point change");

// Historical comparison
const tipCategory = tooltip.append("div")
  .style("display", "flex")
  .style("align-items", "center")
  .style("gap", "8px")
  .style("border-top", `1px solid ${PANEL_EDGE}`)
  .style("padding-top", "10px")
  .style("margin-top", "12px");

// Colour swatch
const tipSwatch = tipCategory.append("div")
  .style("width", "10px")
  .style("height", "10px")
  .style("border-radius", "2px");

// Historical values
const tipComparison = tipCategory.append("span")
  .style("font-size", "12px");

// Comparison with the mean benchmark
const tipBenchmark = tooltip.append("div")
  .style("font-size", "12px")
  .style("color", TEXT)
  .style("margin-top", "10px");

// Mean benchmark value
const tipMean = tooltip.append("div")
  .style("font-size", "10px")
  .style("color", SUBTLE)
  .style("margin-top", "4px")
  .text(`Mean change: ${meanChange.toFixed(2)} pp`);


// ---------- 10. TOOLTIP BEHAVIOUR ----------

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

// Hide tooltip and reset the highlighted country
function hideTooltip() {

  tooltip.style("display", "none");

  if (highlightedCountry !== null) {

    d3.select(highlightedCountry)
      .attr("stroke", BORDER)
      .attr("stroke-width", 0.5);

    highlightedCountry = null;
  }
}

// Country hover behaviour
countries.selectAll("path")
  .on("mouseenter.tooltip", function(event, d) {

    if (interacting) return;

    hideTooltip();

    const p = d.properties;
    const valid = hasData(d);

    highlightedCountry = this;

    // Highlight selected country
    d3.select(this)
      .attr("stroke", HIGHLIGHT)
      .attr("stroke-width", 1.5)
      .raise();

    // Country name
    tipName.text(
      p.shapeName || p.shapeID
    );

    // Percentage point change
    tipValue
      .text(
        valid
          ? `${formatChange(valueFor(d))} pp`
          : "No data"
      )
      .style("color", valid ? TEXT : SUBTLE);

    // Colour swatch
    tipSwatch.style("background", colourFor(d));

    // Compare 2014 with 2024
    const validHistory =
      Number.isFinite(p["2014"]) &&
      Number.isFinite(p["2024"]);

    tipComparison.text(
      validHistory
        ? `${formatShare(p["2014"])}% → ${formatShare(p["2024"])}%`
        : NO_DATA
    );

    // Compare country change with the mean
    if (valid) {

      const difference = valueFor(d) - meanChange;

      tipBenchmark.text(
        Math.abs(difference) < 0.005
          ? "Equal to the mean"
          : `${Math.abs(difference).toFixed(2)} pp ${
              difference > 0 ? "above" : "below"
            } the mean`
      );

      tipMean.style("display", "block");

    } else {

      tipBenchmark.text(NO_DATA);
      tipMean.style("display", "none");

    }

    tooltip.style("display", "block");

    moveTooltip(event);
  })
  .on("mousemove.tooltip", function(event) {

    if (!interacting) moveTooltip(event);

  })
  .on("mouseleave.tooltip", function() {

    hideTooltip();

  });

svg.on("mouseleave.tooltip", hideTooltip);


// ---------- 11. ZOOM + PANNING ----------

// Check whether the pointer is inside the map area
function overMap(event) {

  const [x, y] = d3.pointer(event, svg.node());

  return (
    x >= mapExtent[0][0] &&
    x <= mapExtent[1][0] &&
    y >= mapExtent[0][1] &&
    y <= mapExtent[1][1]
  );
}

// Zoom and pan by transforming existing SVG elements

const fastZoom = d3.zoom()

  .extent(mapExtent)

  .translateExtent(mapExtent)

  .scaleExtent([1, 8])

  .filter(event =>
    overMap(event) &&
    (
      event.type === "wheel" ||
      (event.type === "mousedown" && event.button === 0)
    )
  )

  .on("start", () => {

    interacting = true;

    hideTooltip();

    svg.style("cursor", "grabbing");

  })

  .on("zoom", event => {

    mapLayer.attr("transform", event.transform);

  })

  .on("end", () => {

    interacting = false;

    svg.style("cursor", "grab");

  });

svg.call(fastZoom);

svg.style("cursor", "grab");


// ---------- 12. RESET MAP ----------

// Double-click to restore the original map position and zoom

svg.on("dblclick.resetMap", event => {

  if (!overMap(event)) return;

  hideTooltip();

  svg.transition()
    .duration(350)
    .call(fastZoom.transform, d3.zoomIdentity);

});