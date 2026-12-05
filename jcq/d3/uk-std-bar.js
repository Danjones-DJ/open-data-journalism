// !preview r2d3 data = data.frame(region = c("London", "South East", "North East", "South West", "Yorkshire and The Humber"), value = c(0.249, -0.079, -0.160, -0.423, 0.523)), options = list(unit = " pp", decimals = 2)

// Atlas Editorial: horizontal bar chart, responsive 16:9
// Handles all-positive data (bars from zero) and mixed +/- data (bars either side of zero).
// Data:    region, value
// Options (all optional, from R via r2d3(..., options = list(...))):
//   unit      = "%"        -> suffix for values and ticks (default "%"; e.g. " pp" for changes)
//   decimals  = 1          -> decimals on bar-end values (default 1)
//   signed    = TRUE       -> show "+" on positive values (default: on automatically if any value < 0)
//   negative  = "#E4632D"  -> colour for negative bars (default orange; pass "#254FDB" for all cobalt)
//   highlight = "London"   -> that bar cobalt, the rest light slate (default: all cobalt)
//   sort      = FALSE      -> keep the data's order instead of largest → smallest

const C = {
  cobalt: "#254FDB", ink: "#17213A", slate: "#939BA8", slateLight: "#CBD1DC",
  grid: "#E7E9ED", axis: "#646C7B",
  contrast: "#E4632D"   // warm orange for negative bars: contrasts with cobalt, colour-blind safe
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
let rows = data.map(d => ({label: String(d.region), value: +d.value}));
if (opt.sort !== false) rows.sort((a, b) => b.value - a.value);

const hasNeg = rows.some(d => d.value < 0);
const hasPos = rows.some(d => d.value > 0);

// ---- Formatting ----
const unit = opt.unit ?? "%";
const decimals = opt.decimals ?? 1;
const signed = opt.signed ?? hasNeg;
const highlight = opt.highlight ?? null;

const fmt = v => d3.format(`${signed ? "+" : ""}.${decimals}f`)(v).replace("−", "-") + unit;
const tickFmt = v => (v === 0 ? "0" : d3.format(`${signed ? "+" : ""}~f`)(v).replace("−", "-")) + unit;
const negColour = opt.negative ?? C.contrast;
const isFocus = d => !highlight || d.label === highlight;
const barColour = d => !isFocus(d) ? C.slateLight : (d.value < 0 ? negColour : C.cobalt);

function draw(W) {
  const H = Math.round(W * 9 / 16);

  svg.selectAll("*").remove();
  svg.attr("width", W).attr("height", H)
     .style("background", "#fff")
     .style("font-family", FONT);

  // Measure labels so margins fit them exactly
  const probe = svg.append("text").attr("font-size", 12).attr("font-family", FONT);
  const labelW = d3.max(rows, d => probe.text(d.label).node().getComputedTextLength());
  probe.attr("font-weight", 700);
  const valueW = d3.max(rows, d => probe.text(fmt(d.value)).node().getComputedTextLength());
  probe.remove();

  const pad = Math.ceil(valueW) + 8;               // room for a value label beyond a bar end
  const m = {top: 6, right: hasPos ? pad : 10, bottom: 22, left: Math.ceil(labelW) + 10};
  const iw = W - m.left - m.right, ih = H - m.top - m.bottom;

  // ---- Scales: always include zero; leave room left of the plot for negative value labels ----
  const lo = Math.min(0, d3.min(rows, d => d.value));
  const hi = Math.max(0, d3.max(rows, d => d.value));
  const x = d3.scaleLinear()
    .domain([lo, hi]).nice(4)
    .range([hasNeg ? pad : 0, iw]);
  const y = d3.scaleBand()
    .domain(rows.map(d => d.label))
    .range([0, ih])
    .paddingInner(0.3)
    .paddingOuter(0.1);

  const g = svg.append("g").attr("transform", `translate(${m.left},${m.top})`);

  // ---- Value axis: light vertical gridlines, 3–4 ticks, no axis line ----
  const xAxis = g.append("g")
    .attr("transform", `translate(0,${ih})`)
    .attr("font-family", FONT).attr("font-size", 12)
    .call(d3.axisBottom(x).ticks(hasNeg && hasPos ? 4 : 3).tickSize(-ih).tickPadding(8).tickFormat(tickFmt));
  xAxis.select(".domain").remove();
  xAxis.selectAll(".tick line").attr("stroke", C.grid);
  xAxis.selectAll(".tick text").attr("fill", C.axis);

  // ---- Bars: flat, square ends, drawn from zero in either direction ----
  const x0 = x(0);
  const bar = g.append("g").selectAll("g")
    .data(rows)
    .join("g")
    .attr("transform", d => `translate(0,${y(d.label)})`);

  bar.append("rect")
    .attr("x", d => Math.min(x0, x(d.value)))
    .attr("width", d => Math.abs(x(d.value) - x0))
    .attr("height", y.bandwidth())
    .attr("fill", barColour);

  // Zero line on top of the bar starts
  g.append("line")
    .attr("x1", x0).attr("x2", x0).attr("y1", 0).attr("y2", ih)
    .attr("stroke", C.slate).attr("stroke-width", 1);

  // ---- Category labels: fixed in the left margin, always ink ----
  bar.append("text")
    .attr("x", -8)
    .attr("y", y.bandwidth() / 2)
    .attr("dy", "0.35em")
    .attr("text-anchor", "end")
    .attr("font-size", 12)
    .attr("fill", C.ink)
    .text(d => d.label);

  // ---- Values just beyond each bar end (right for +, left for -) ----
  bar.append("text")
    .attr("x", d => d.value < 0 ? x(d.value) - 5 : x(d.value) + 5)
    .attr("text-anchor", d => d.value < 0 ? "end" : "start")
    .attr("y", y.bandwidth() / 2)
    .attr("dy", "0.35em")
    .attr("font-size", 12)
    .attr("font-weight", d => isFocus(d) ? 700 : 400)
    .attr("fill", d => isFocus(d) ? C.ink : C.axis)
    .text(d => fmt(d.value));
}

draw(width);
r2d3.onResize(w => draw(w));