// !preview r2d3 data = data.frame(label = c("MP A", "MP B", "MP C"), value = c(36101, 27935, 21366), colour = c("#d50000", "#0063ba", "#d50000")), options = list(prefix = "£", title = "Title", source = "Source: IPSA")

// Atlas Editorial: MP horizontal bar chart, bars in party colours, responsive 16:9
// Thick outlined bars, names on the axis, dashed gridlines, row separators.
// Data:    label, value, colour (hex per MP)
// Options (all optional, from R via r2d3(..., options = list(...))):
//   prefix   = "£"           -> before values and ticks (default "£")
//   title    = "..."         -> headline above the chart
//   subtitle = "..."         -> one line under the headline
//   source   = "Source: ..." -> small note, bottom right

const C = {
  cobalt: "#254FDB", ink: "#17213A", slate: "#939BA8",
  grid: "#D5D9E0", axis: "#646C7B"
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
const prefix = opt.prefix ?? "£";
const title = opt.title ?? null;
const subtitle = opt.subtitle ?? null;
const source = opt.source ?? null;

const rows = data.map(d => ({label: String(d.label), value: +d.value, colour: d.colour ?? C.cobalt}))
  .sort((a, b) => b.value - a.value);

const fmt = v => prefix + d3.format(",.0f")(v);
const tickFmt = v => prefix + d3.format("~s")(v);

function draw(W) {
  const H = Math.round(W * 9 / 16);

  svg.selectAll("*").remove();
  svg.attr("width", W).attr("height", H)
     .style("background", "#fff")
     .style("font-family", FONT);

  // ---- Header and footer ----
  let headH = 0;
  if (title) {
    svg.append("text").attr("x", 0).attr("y", 20)
      .attr("font-size", 18).attr("fill", C.ink).text(title);
    headH = 30;
  }
  if (subtitle) {
    svg.append("text").attr("x", 0).attr("y", headH + 14)
      .attr("font-size", 13).attr("fill", C.axis).text(subtitle);
    headH += 24;
  }
  const footH = source ? 22 : 0;
  if (source) {
    svg.append("text").attr("x", W - 4).attr("y", H - 6).attr("text-anchor", "end")
      .attr("font-size", 12).attr("fill", C.axis).text(source);
  }

  // Measure labels so margins fit them exactly
  const probe = svg.append("text").attr("font-size", 13).attr("font-family", FONT);
  const labelW = d3.max(rows, d => probe.text(d.label).node().getComputedTextLength());
  probe.attr("font-weight", 700);
  const valueW = d3.max(rows, d => probe.text(fmt(d.value)).node().getComputedTextLength());
  probe.remove();

  const m = {top: headH + 10, right: Math.ceil(valueW) + 12, bottom: 26 + footH, left: Math.ceil(labelW) + 12};
  const iw = W - m.left - m.right, ih = H - m.top - m.bottom;

  const x = d3.scaleLinear().domain([0, d3.max(rows, d => d.value)]).nice(3).range([0, iw]);
  const y = d3.scaleBand().domain(rows.map(d => d.label)).range([0, ih])
    .paddingInner(0.2).paddingOuter(0.1);

  const g = svg.append("g").attr("transform", `translate(${m.left},${m.top})`);

  // ---- Value axis: dashed vertical gridlines, ticks below ----
  const xAxis = g.append("g")
    .attr("transform", `translate(0,${ih})`)
    .attr("font-family", FONT).attr("font-size", 13)
    .call(d3.axisBottom(x).ticks(3).tickSize(-ih).tickSizeOuter(0).tickPadding(10).tickFormat(tickFmt));
  xAxis.select(".domain").attr("stroke", C.slate);   // baseline along the bottom
  xAxis.selectAll(".tick line").attr("stroke", C.grid).attr("stroke-dasharray", "4,4");
  xAxis.selectAll(".tick text").attr("fill", C.ink);

  // ---- Row separators: light line under each bar ----
  g.append("g").selectAll("line")
    .data(rows)
    .join("line")
    .attr("x1", 0).attr("x2", iw)
    .attr("y1", d => y(d.label) + y.bandwidth() + y.step() * 0.1)
    .attr("y2", d => y(d.label) + y.bandwidth() + y.step() * 0.1)
    .attr("stroke", C.grid);

  // ---- Bars: party colour with a thin ink outline ----
  const bar = g.append("g").selectAll("g")
    .data(rows)
    .join("g")
    .attr("transform", d => `translate(0,${y(d.label)})`);

  bar.append("rect")
    .attr("width", d => x(d.value))
    .attr("height", y.bandwidth())
    .attr("fill", d => d.colour)
    .attr("stroke", C.ink).attr("stroke-width", 1);

  // ---- Zero axis: solid ink line ----
  g.append("line")
    .attr("x1", 0).attr("x2", 0).attr("y1", 0).attr("y2", ih)
    .attr("stroke", C.ink).attr("stroke-width", 2);

  // ---- MP names on the axis, values beyond each bar end ----
  bar.append("text")
    .attr("x", -10).attr("y", y.bandwidth() / 2).attr("dy", "0.35em")
    .attr("text-anchor", "end").attr("font-size", 13).attr("fill", C.ink)
    .text(d => d.label);

  bar.append("text")
    .attr("x", d => x(d.value) + 6).attr("y", y.bandwidth() / 2).attr("dy", "0.35em")
    .attr("font-size", 13).attr("font-weight", 700).attr("fill", C.ink)
    .text(d => fmt(d.value));
}

draw(width);
r2d3.onResize(w => draw(w));