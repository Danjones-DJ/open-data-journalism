// !preview r2d3 data = data.frame(region = c("London", "East Midlands", "North East", "Yorkshire and The Humber"), first = c(0.382, -0.481, 0.084, 0.211), second = c(0.601, -0.776, 0.209, 0.389)), options = list(labels = c("A*", "A* to A"), unit = " pp", decimals = 2)

// Atlas Editorial: connected dot plot, two measures per category, responsive 16:9
// Data:    region, first, second
// Options (all optional, from R via r2d3(..., options = list(...))):
//   labels   = c("A*", "A")        -> direct-label names for first and second (default "First", "Second")
//   unit     = " pp"               -> suffix for ticks and tooltip (default " pp")
//   decimals = 2                   -> decimals in the tooltip (default 2)
//   sort     = FALSE               -> keep the data's order instead of sorting by `first`, largest first

const C = {
  cobalt: "#254FDB", ink: "#17213A", slate: "#939BA8", slateLight: "#CBD1DC",
  grid: "#E7E9ED", axis: "#646C7B",
  cobaltLight: "#94A9F0"   // lighter cobalt for the second series
};
const FONT = "Arimo, Arial, sans-serif";

// Load Arimo once (Arial is its metric-compatible fallback)
if (!document.getElementById("arimo-font")) {
  const l = document.createElement("link");
  l.id = "arimo-font"; l.rel = "stylesheet";
  l.href = "https://fonts.googleapis.com/css2?family=Arimo:wght@400;700&display=swap";
  document.head.appendChild(l);
}

// ---- Data ----
const opt = options || {};
const labels = opt.labels ?? ["First", "Second"];
const unit = opt.unit ?? " pp";
const decimals = opt.decimals ?? 2;

let rows = data.map(d => ({label: String(d.region), a: +d.first, b: +d.second}));
if (opt.sort !== false) rows.sort((p, q) => q.a - p.a);

const hasNeg = rows.some(d => Math.min(d.a, d.b) < 0);
const signFmt = (spec, v) => d3.format((hasNeg ? "+" : "") + spec)(v).replace("−", "-");
const fmt = v => signFmt(`.${decimals}f`, v) + unit;
const tickFmt = v => (v === 0 ? "0" : signFmt("~f", v)) + unit;
const SERIES = [
  {key: "a", name: labels[0], colour: C.cobalt},
  {key: "b", name: labels[1], colour: C.cobaltLight}
];

function draw(W) {
  const H = Math.round(W * 9 / 16);

  svg.selectAll("*").remove();
  svg.attr("width", W).attr("height", H)
     .style("background", "#fff")
     .style("font-family", FONT);

  // Measure category labels so the left margin fits them exactly
  const probe = svg.append("text").attr("font-size", 12).attr("font-family", FONT);
  const labelW = d3.max(rows, d => probe.text(d.label).node().getComputedTextLength());
  probe.remove();

  const m = {top: 18, right: 14, bottom: 22, left: Math.ceil(labelW) + 10};
  const iw = W - m.left - m.right, ih = H - m.top - m.bottom;

  // ---- Scales: always include zero ----
  const lo = Math.min(0, d3.min(rows, d => Math.min(d.a, d.b)));
  const hi = Math.max(0, d3.max(rows, d => Math.max(d.a, d.b)));
  const x = d3.scaleLinear().domain([lo, hi]).nice(4).range([0, iw]);
  const y = d3.scaleBand().domain(rows.map(d => d.label)).range([0, ih]).padding(0.2);
  const cy = y.bandwidth() / 2;

  const g = svg.append("g").attr("transform", `translate(${m.left},${m.top})`);

  // ---- Value axis: light vertical gridlines, no axis line ----
  const xAxis = g.append("g")
    .attr("transform", `translate(0,${ih})`)
    .attr("font-family", FONT).attr("font-size", 12)
    .call(d3.axisBottom(x).ticks(4).tickSize(-ih).tickPadding(8).tickFormat(tickFmt));
  xAxis.select(".domain").remove();
  xAxis.selectAll(".tick line").attr("stroke", C.grid);
  xAxis.selectAll(".tick text").attr("fill", C.axis);

  // Zero line: ink, dashed
  g.append("line")
    .attr("x1", x(0)).attr("x2", x(0)).attr("y1", 0).attr("y2", ih)
    .attr("stroke", C.ink).attr("stroke-width", 1)
    .attr("stroke-dasharray", "3,3");

  // ---- Rows ----
  const row = g.append("g").selectAll("g")
    .data(rows)
    .join("g")
    .attr("transform", d => `translate(0,${y(d.label)})`);

  // Category labels (ink)
  row.append("text")
    .attr("x", -8).attr("y", cy).attr("dy", "0.35em")
    .attr("text-anchor", "end").attr("font-size", 12).attr("fill", C.ink)
    .text(d => d.label);

  // Connector
  row.append("line")
    .attr("x1", d => x(d.a)).attr("x2", d => x(d.b))
    .attr("y1", cy).attr("y2", cy)
    .attr("stroke", C.slateLight).attr("stroke-width", 2);

  // Dots: second (light cobalt) first, so cobalt sits on top where they overlap
  [...SERIES].reverse().forEach(s => {
    row.append("circle")
      .attr("cx", d => x(d[s.key])).attr("cy", cy)
      .attr("r", 4.5).attr("fill", s.colour)
      .attr("stroke", "#fff").attr("stroke-width", 1);
  });

  // ---- Direct labels on the first row, pointing away from each other ----
  const top = rows[0];
  const leftKey = x(top.a) <= x(top.b) ? "a" : "b";
  SERIES.forEach(s => {
    const isLeft = s.key === leftKey;
    g.append("text")
      .attr("x", x(top[s.key]) + (isLeft ? -6 : 6))
      .attr("y", y(top.label) + cy - 8)
      .attr("text-anchor", isLeft ? "end" : "start")
      .attr("font-size", 12).attr("font-weight", 700)
      .attr("fill", C.ink)
      .text(s.name);
  });

  // ---- Hover: row tooltip with both values ----
  const tip = g.append("g").style("display", "none").style("pointer-events", "none");
  const tipBox = tip.append("rect").attr("rx", 2).attr("fill", "#fff").attr("stroke", C.grid);
  const tipTitle = tip.append("text").attr("x", 8).attr("y", 15)
    .attr("font-size", 11).attr("fill", C.axis);
  const tipLines = SERIES.map((s, i) => tip.append("text")
    .attr("x", 8).attr("y", 30 + i * 15)
    .attr("font-size", 12).attr("fill", C.ink));

  row.append("rect")
    .attr("x", -m.left).attr("width", iw + m.left).attr("height", y.bandwidth())
    .attr("fill", "transparent")
    .on("mouseenter", function () {
      const datum = d3.select(this).datum();          // works in D3 v5 and v6+
      tipTitle.text(datum.label);
      SERIES.forEach((s, i) => tipLines[i].text(`${s.name}: ${fmt(datum[s.key])}`));
      const bw = Math.max(tipTitle.node().getComputedTextLength(),
                          ...tipLines.map(t => t.node().getComputedTextLength())) + 16;
      const bh = 30 + (SERIES.length - 1) * 15 + 8;
      tipBox.attr("width", bw).attr("height", bh);
      const right = Math.max(x(datum.a), x(datum.b)) + 10;
      const tx = right + bw > iw ? Math.min(x(datum.a), x(datum.b)) - 10 - bw : right;
      const ty = Math.max(0, Math.min(y(datum.label) + cy - bh / 2, ih - bh));
      tip.attr("transform", `translate(${tx},${ty})`).style("display", null);
    })
    .on("mouseleave", () => tip.style("display", "none"));
}

draw(width);
r2d3.onResize(w => draw(w));