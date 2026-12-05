// !preview r2d3 data = dplyr::select(dplyr::ungroup(EnGen_GB), date, value = Renewables)

// Atlas Editorial: single-series line, responsive 16:9
const C = {
  cobalt: "#254FDB", ink: "#17213A", slate: "#939BA8",
  grid: "#E7E9ED", axis: "#646C7B"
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
const parse = d3.timeParse("%Y-%m-%d");
const rows = data
  .map(d => ({date: parse(d.date), value: +d.value}))
  .sort((a, b) => a.date - b.date);
const last = rows[rows.length - 1];
const fmt = v => d3.format(".1f")(v) + "%";
const yr = d3.timeFormat("%Y");
const bisect = d3.bisector(d => d.date).left;

function draw(W) {
  const H = Math.round(W * 9 / 16);
  const m = {top: 12, right: 46, bottom: 24, left: 34};
  const iw = W - m.left - m.right, ih = H - m.top - m.bottom;

  svg.selectAll("*").remove();
  svg.attr("width", W).attr("height", H)
     .style("background", "#fff")
     .style("font-family", FONT);

  // ---- Scales ----
  const x = d3.scaleTime().domain(d3.extent(rows, d => d.date)).range([0, iw]);
  const y = d3.scaleLinear().domain([0, d3.max(rows, d => d.value)]).nice(3).range([ih, 0]);

  const g = svg.append("g").attr("transform", `translate(${m.left},${m.top})`);

  // ---- Y: horizontal grid only, 3–4 labelled levels ----
  const yAxis = g.append("g")
    .attr("font-family", FONT).attr("font-size", 12)
    .call(d3.axisLeft(y).ticks(3).tickSize(-iw).tickPadding(6).tickFormat(d => d + "%"));
  yAxis.select(".domain").remove();
  yAxis.selectAll(".tick line").attr("stroke", d => d === 0 ? C.slate : C.grid);
  yAxis.selectAll(".tick text").attr("fill", C.axis);

  // ---- X: decades + latest year, no axis line ----
  const decades = d3.timeYear.every(10).range(x.domain()[0], x.domain()[1]);
  const xTicks = decades
    .filter(t => last.date - t > 3 * 365 * 864e5)
    .concat(last.date);
  const xAxis = g.append("g")
    .attr("transform", `translate(0,${ih})`)
    .attr("font-family", FONT).attr("font-size", 12)
    .call(d3.axisBottom(x).tickValues(xTicks).tickSize(0).tickPadding(8).tickFormat(yr));
  xAxis.select(".domain").remove();
  xAxis.selectAll(".tick text").attr("fill", C.axis);

  // ---- Faint area under the line ----
  g.append("path")
    .datum(rows)
    .attr("fill", C.cobalt)
    .attr("fill-opacity", 0.08)
    .attr("d", d3.area()
      .x(d => x(d.date))
      .y0(y(0))
      .y1(d => y(d.value)));

  // ---- Line ----
  g.append("path")
    .datum(rows)
    .attr("fill", "none")
    .attr("stroke", C.cobalt)
    .attr("stroke-width", 2.25)
    .attr("stroke-linejoin", "round")
    .attr("stroke-linecap", "round")
    .attr("d", d3.line().x(d => x(d.date)).y(d => y(d.value)));

  // ---- Latest observation ----
  g.append("circle")
    .attr("cx", x(last.date)).attr("cy", y(last.value))
    .attr("r", 3.5).attr("fill", C.cobalt);
  g.append("text")
    .attr("x", x(last.date) + 7).attr("y", y(last.value)).attr("dy", "0.35em")
    .attr("fill", C.ink).attr("font-size", 12).attr("font-weight", 700)
    .text(fmt(last.value));

  // ---- Hover: thin guide + small white tooltip ----
  const focus = g.append("g").style("display", "none").style("pointer-events", "none");
  const guide = focus.append("line").attr("y1", 0).attr("y2", ih)
    .attr("stroke", C.slate).attr("stroke-width", 1);
  const dot = focus.append("circle").attr("r", 3.5)
    .attr("fill", C.cobalt).attr("stroke", "#fff").attr("stroke-width", 1.5);
  const tip = focus.append("g");
  const tipBox = tip.append("rect").attr("rx", 2)
    .attr("fill", "#fff").attr("stroke", C.grid);
  const tipDate = tip.append("text").attr("x", 8).attr("y", 15)
    .attr("font-size", 11).attr("fill", C.axis);
  const tipVal = tip.append("text").attr("x", 8).attr("y", 30)
    .attr("font-size", 12).attr("font-weight", 700).attr("fill", C.ink);

  g.append("rect")
    .attr("width", iw).attr("height", ih).attr("fill", "transparent")
    .on("mouseenter", () => focus.style("display", null))
    .on("mouseleave", () => focus.style("display", "none"))
    .on("mousemove", function (event) {
      const mx = d3.pointer ? d3.pointer(event, this)[0] : d3.mouse(this)[0];
      const x0 = x.invert(mx);
      const i = Math.min(rows.length - 1, Math.max(1, bisect(rows, x0)));
      const a = rows[i - 1], b = rows[i];
      const d = (x0 - a.date > b.date - x0) ? b : a;
      const px = x(d.date), py = y(d.value);

      guide.attr("x1", px).attr("x2", px);
      dot.attr("cx", px).attr("cy", py);
      tipDate.text(yr(d.date));
      tipVal.text(fmt(d.value));

      const bw = Math.max(tipDate.node().getComputedTextLength(),
                          tipVal.node().getComputedTextLength()) + 16;
      tipBox.attr("width", bw).attr("height", 38);
      const tx = (px + 10 + bw > iw) ? px - 10 - bw : px + 10;
      const ty = Math.max(0, Math.min(py - 19, ih - 38));
      tip.attr("transform", `translate(${tx},${ty})`);
    });
}

draw(width);
r2d3.onResize(w => draw(w));