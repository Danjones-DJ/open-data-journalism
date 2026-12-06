// !preview r2d3 data = data.frame(label = paste("MP", 1:300), x = rlnorm(300, 8, 0.6), y = rlnorm(300, 7.5, 0.8)), options = list(x_label = "Office costs", y_label = "Travel", prefix = "£", label_top = 3)

// Atlas Editorial: scatter, one dot per item, two measures, responsive 16:9
// Data:    label, x, y
// Options (all optional, from R via r2d3(..., options = list(...))):
//   x_label   = "Office costs"  -> axis title under the x axis (default "x")
//   y_label   = "Travel"        -> axis title above the y axis (default "y")
//   prefix    = "£"             -> before values and ticks (default "")
//   unit      = ""              -> after values and ticks (default "")
//   label_top = 3               -> name the top n by x + y (default 3)

const C = {
  cobalt: "#254FDB", ink: "#17213A", slate: "#939BA8", slateLight: "#CBD1DC",
  grid: "#E7E9ED", axis: "#646C7B",
  cobaltLight: "#94A9F0"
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
const xLabel = opt.x_label ?? "x";
const yLabel = opt.y_label ?? "y";
const prefix = opt.prefix ?? "";
const unit = opt.unit ?? "";
const labelTop = opt.label_top ?? 3;

const rows = data.map(d => ({label: String(d.label), x: +d.x, y: +d.y}))
  .sort((a, b) => (b.x + b.y) - (a.x + a.y));
const top = new Set(rows.slice(0, labelTop).map(d => d.label));

const fmt = v => prefix + d3.format(",.0f")(v) + unit;
const tickFmt = v => prefix + d3.format("~s")(v) + unit;

function draw(W) {
  const H = Math.round(W * 9 / 16);

  svg.selectAll("*").remove();
  svg.attr("width", W).attr("height", H)
     .style("background", "#fff")
     .style("font-family", FONT);

  const m = {top: 28, right: 20, bottom: 40, left: 48};
  const iw = W - m.left - m.right, ih = H - m.top - m.bottom;
  const r = Math.max(2.5, W / 260);

  const x = d3.scaleLinear().domain([0, d3.max(rows, d => d.x)]).nice(4).range([0, iw]);
  const y = d3.scaleLinear().domain([0, d3.max(rows, d => d.y)]).nice(4).range([ih, 0]);

  const g = svg.append("g").attr("transform", `translate(${m.left},${m.top})`);

  // ---- Axes: light gridlines both ways, no axis lines ----
  const xAxis = g.append("g")
    .attr("transform", `translate(0,${ih})`)
    .attr("font-family", FONT).attr("font-size", 12)
    .call(d3.axisBottom(x).ticks(4).tickSize(-ih).tickPadding(8).tickFormat(tickFmt));
  const yAxis = g.append("g")
    .attr("font-family", FONT).attr("font-size", 12)
    .call(d3.axisLeft(y).ticks(4).tickSize(-iw).tickPadding(8).tickFormat(tickFmt));
  [xAxis, yAxis].forEach(a => {
    a.select(".domain").remove();
    a.selectAll(".tick line").attr("stroke", C.grid);
    a.selectAll(".tick text").attr("fill", C.axis);
  });

  // Axis titles: x under the axis on the right, y above the axis on the left
  g.append("text")
    .attr("x", iw).attr("y", ih + 34).attr("text-anchor", "end")
    .attr("font-size", 12).attr("fill", C.axis).text(`${xLabel} →`);
  g.append("text")
    .attr("x", -m.left + 4).attr("y", -14)
    .attr("font-size", 12).attr("fill", C.axis).text(`↑ ${yLabel}`);

  // ---- Dots: top n cobalt on top, the rest light cobalt ----
  const ordered = [...rows].reverse();   // top n drawn last
  const dots = g.append("g").selectAll("circle")
    .data(ordered)
    .join("circle")
    .attr("cx", d => x(d.x)).attr("cy", d => y(d.y)).attr("r", r)
    .attr("fill", d => top.has(d.label) ? C.cobalt : C.cobaltLight)
    .attr("fill-opacity", d => top.has(d.label) ? 1 : 0.7)
    .attr("stroke", "#fff").attr("stroke-width", 0.5);

  // ---- Direct labels on the top n ----
  g.append("g").selectAll("text")
    .data(rows.filter(d => top.has(d.label)))
    .join("text")
    .attr("x", d => x(d.x) > iw * 0.8 ? x(d.x) - r - 4 : x(d.x) + r + 4)
    .attr("y", d => y(d.y)).attr("dy", "0.35em")
    .attr("text-anchor", d => x(d.x) > iw * 0.8 ? "end" : "start")
    .attr("font-size", 12).attr("font-weight", 700).attr("fill", C.ink)
    .style("paint-order", "stroke").attr("stroke", "#fff").attr("stroke-width", 3)
    .text(d => d.label);

  // ---- Hover: name and both values ----
  const tip = g.append("g").style("display", "none").style("pointer-events", "none");
  const tipBox = tip.append("rect").attr("rx", 2).attr("fill", "#fff").attr("stroke", C.grid);
  const tipTitle = tip.append("text").attr("x", 8).attr("y", 15).attr("font-size", 11).attr("fill", C.axis);
  const tipLines = [0, 1].map(i => tip.append("text")
    .attr("x", 8).attr("y", 30 + i * 15).attr("font-size", 12).attr("fill", C.ink));

  dots.on("mouseenter", function () {
      const d = d3.select(this).datum();
      d3.select(this).attr("fill", C.cobalt).attr("fill-opacity", 1).attr("r", r * 1.6);
      tipTitle.text(d.label);
      tipLines[0].text(`${xLabel}: ${fmt(d.x)}`);
      tipLines[1].text(`${yLabel}: ${fmt(d.y)}`);
      const bw = Math.max(tipTitle.node().getComputedTextLength(),
                          ...tipLines.map(t => t.node().getComputedTextLength())) + 16;
      tipBox.attr("width", bw).attr("height", 53);
      const cx = x(d.x), cy = y(d.y);
      const tx = cx + 10 + bw > iw ? cx - 10 - bw : cx + 10;
      const ty = Math.max(0, Math.min(cy - 26, ih - 53));
      tip.attr("transform", `translate(${tx},${ty})`).style("display", null);
    })
    .on("mouseleave", function () {
      const d = d3.select(this).datum();
      d3.select(this)
        .attr("fill", top.has(d.label) ? C.cobalt : C.cobaltLight)
        .attr("fill-opacity", top.has(d.label) ? 1 : 0.7)
        .attr("r", r);
      tip.style("display", "none");
    });
}

draw(width);
r2d3.onResize(w => draw(w));