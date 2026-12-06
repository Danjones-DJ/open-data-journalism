// !preview r2d3 data = data.frame(label = paste("MP", 1:300), value = rlnorm(300, 8.5, 0.6), party = rep(c("Labour", "Conservative", "Liberal Democrat"), 100), colour = rep(c("#d50000", "#0063ba", "#faa61a"), 100)), options = list(prefix = "£", label_top = 3, title = "Title", source = "Source: IPSA")

// Atlas Editorial: beeswarm, one dot per item on a single value axis, responsive 16:9
// Flat dots with a small gap between them, axis along the top, dashed gridlines, header and source note
// Click a legend item to hide that party's dots, click again to bring them back
// Data:    label, value, and optionally party + colour (one hex colour per row; dots are cobalt without it)
// Options (all optional, from R via r2d3(..., options = list(...))):
//   prefix    = "£"   -> before values and ticks (default "")
//   unit      = ""    -> after values and ticks (default "")
//   label_top = 3     -> name the top n dots directly (default 3)
//   median    = TRUE  -> dashed median line with label (default TRUE)
//   legend_n  = 8     -> cap on parties in the legend, biggest first (default: all of them)
//   title     = "..."         -> headline above the chart
//   subtitle  = "..."         -> one line under the headline
//   source    = "Source: ..." -> small note, bottom right

const C = {
  cobalt: "#254FDB", ink: "#17213A", slate: "#939BA8", slateLight: "#CBD1DC",
  grid: "#D5D9E0", axis: "#646C7B",
  cobaltLight: "#94A9F0"
};
const FONT = "Arimo, Arial, sans-serif";
const DASH = "5,4";   // one dash style for gridlines and the median

// Load Arimo once (Arial is its metric-compatible fallback)
if (!document.getElementById("arimo-font")) {
  const l = document.createElement("link");
  l.id = "arimo-font"; l.rel = "stylesheet";
  l.href = "https://fonts.googleapis.com/css2?family=Arimo:wght@400;700&display=swap";
  document.head.appendChild(l);
}

// ---- Data ----
const opt = options || {};
const prefix = opt.prefix ?? "";
const unit = opt.unit ?? "";
const labelTop = opt.label_top ?? 3;
const showMedian = opt.median ?? true;
const legendN = opt.legend_n ?? Infinity;
const title = opt.title ?? null;
const subtitle = opt.subtitle ?? null;
const source = opt.source ?? null;

const rows = data.map(d => ({
    label: String(d.label), value: +d.value,
    party: d.party ?? null, colour: d.colour ?? C.cobaltLight
  }))
  .sort((a, b) => b.value - a.value);
const top = new Set(rows.slice(0, labelTop).map(d => d.label));
const med = d3.median(rows, d => d.value);

// Legend: every party, biggest first
const hasParty = rows.some(d => d.party);
const legend = hasParty
  ? d3.rollups(rows, v => ({n: v.length, colour: v[0].colour}), d => d.party)
      .sort((a, b) => (a[0] === "Other") - (b[0] === "Other") || b[1].n - a[1].n).slice(0, legendN)   // "Other" always last
      .map(([party, v]) => ({party, colour: v.colour}))
  : [];

const off = new Set();   // parties hidden via the legend (kept across resizes)

const fmt = v => prefix + d3.format(",.0f")(v) + unit;
const tickFmt = v => prefix + d3.format("~s")(v).replace("G", "bn") + unit;

function draw(W) {
  const H = Math.round(W * 9 / 16);
  const pad = 8;   // outer padding, matches the other Atlas charts

  svg.selectAll("*").remove();
  svg.attr("width", W).attr("height", H)
     .style("background", "#fff")
     .style("font-family", FONT);

  // ---- Header and footer ----
  let headH = 4;
  if (title) {
    svg.append("text").attr("x", pad).attr("y", headH + 16)
      .attr("font-size", 18).attr("fill", C.ink).text(title);
    headH += 30;
  }
  if (subtitle) {
    svg.append("text").attr("x", pad).attr("y", headH + 12)
      .attr("font-size", 13).attr("fill", C.axis).text(subtitle);
    headH += 24;
  }
  const footH = source ? 22 : 0;
  if (source) {
    svg.append("text").attr("x", W - pad).attr("y", H - 8).attr("text-anchor", "end")
      .attr("font-size", 12).attr("fill", C.axis).text(source);
  }

  // ---- Legend layout: wide swatches, wraps onto more rows if needed ----
  const swW = 26, swH = 12, rowH = 22;
  const probe = svg.append("text").attr("font-size", 13).attr("font-family", FONT);
  let lx = 0, lrow = 0;
  const legendPos = legend.map(l => {
    const w = swW + 6 + probe.text(l.party).node().getComputedTextLength() + 18;
    if (lx > 0 && lx + w > W - 2 * pad) { lx = 0; lrow++; }
    const pos = {...l, x: lx, row: lrow};
    lx += w;
    return pos;
  });
  probe.remove();
  const legendH = legend.length ? (lrow + 1) * rowH + 8 : 0;

  const m = {top: headH + legendH + 30, right: pad + 4, bottom: pad + footH, left: pad + 4};
  const iw = W - m.left - m.right, ih = H - m.top - m.bottom;
  const x = d3.scaleLinear()
    .domain([0, d3.max(rows, d => d.value)]).nice(4);

  // ---- Pack the dots: pull to their x value, push apart so none overlap ----
  function pack(r) {
    const nodes = rows.map(d => ({...d, x: x(d.value), y: ih / 2}));
    const sim = d3.forceSimulation(nodes)
      .force("x", d3.forceX(d => x(d.value)).strength(1))
      .force("y", d3.forceY(ih / 2).strength(0.05))
      .force("collide", d3.forceCollide(r * 1.2))   // gap between dots scales with dot size
      .stop();
    for (let i = 0; i < 200; i++) sim.tick();
    return nodes;
  }

  // ---- Fit: shrink dots until the swarm fits the height, and move £0 right
  //      until the leftmost dots clear the edge. Nothing is clamped, so no dots pile up. ----
  let r = Math.min(10, W / 120), inset = r, nodes;
  for (let tries = 0; tries < 15; tries++) {
    x.range([inset, iw]);
    nodes = pack(r);
    const spread = d3.max(nodes, d => Math.abs(d.y - ih / 2)) + r;
    const leftOver = r - d3.min(nodes, d => d.x);   // how far dots poke past the left edge
    if (spread > ih / 2 && r > 1.5) {
      r = Math.max(1.5, r * Math.min(0.92, (ih / 2) / spread));
    } else if (leftOver > 0) {
      inset += leftOver + 1;
    } else {
      break;
    }
  }

  // ---- Legend: click to hide or show a party ----
  const lg = svg.append("g").attr("transform", `translate(${pad},${headH + 4})`);
  const items = legendPos.map(l => {
    const item = lg.append("g")
      .attr("transform", `translate(${l.x},${l.row * rowH + swH / 2})`)
      .style("cursor", "pointer");
    item.append("rect").attr("y", -swH / 2).attr("width", swW).attr("height", swH)
      .attr("fill", l.colour).attr("stroke", C.ink).attr("stroke-width", 0.75);
    item.append("text").attr("x", swW + 6).attr("dy", "0.35em")
      .attr("font-size", 13).attr("fill", C.ink).text(l.party);
    item.on("click", () => {
      off.has(l.party) ? off.delete(l.party) : off.add(l.party);
      refresh();
    });
    return {item, party: l.party};
  });

  const g = svg.append("g").attr("transform", `translate(${m.left},${m.top})`);

  // ---- Value axis along the top: thin line, ticks above, gridlines running down ----
  const xAxis = g.append("g")
    .attr("font-family", FONT).attr("font-size", 13)
    .call(d3.axisTop(x).ticks(4).tickSize(-ih).tickSizeOuter(0).tickPadding(8).tickFormat(tickFmt));
  xAxis.select(".domain").attr("stroke", C.slate);
  xAxis.selectAll(".tick line")
    .attr("stroke", C.ink).attr("stroke-opacity", 0.5)   // same line as the median, just lighter
    .attr("stroke-width", 1.5).attr("stroke-dasharray", DASH);
  xAxis.selectAll(".tick text").attr("fill", C.ink);

  // ---- Median: same dash and weight as the gridlines, full strength ----
  if (showMedian) {
    g.append("line")
      .attr("x1", x(med)).attr("x2", x(med)).attr("y1", 0).attr("y2", ih)
      .attr("stroke", C.ink).attr("stroke-width", 1.5).attr("stroke-dasharray", DASH);
    var medLabel = () => g.append("text")
      .attr("x", x(med) + 6).attr("y", ih - 6)
      .attr("font-size", 13).attr("fill", C.ink)
      .style("paint-order", "stroke").attr("stroke", "#fff").attr("stroke-width", 4)
      .text(`Median ${fmt(med)}`);
  }

  // ---- Dots: flat party colour, thin white edge so neighbours separate ----
  const dots = g.append("g").selectAll("circle")
    .data(nodes)
    .join("circle")
    .attr("cx", d => d.x).attr("cy", d => d.y).attr("r", r)
    .attr("fill", d => d.colour)
    .attr("stroke", "#fff").attr("stroke-width", 0.75);

  // ---- Direct labels on the top n, alternating above and below so close dots don't clash ----
  const names = g.append("g").selectAll("text")
    .data(nodes.filter(d => top.has(d.label)))
    .join("text")
    .attr("x", d => d.x).attr("y", (d, i) => i % 2 === 0 ? d.y - r - 6 : d.y + r + 14)
    .attr("text-anchor", d => d.x > iw * 0.85 ? "end" : "middle")
    .attr("font-size", 13).attr("font-weight", 700).attr("fill", C.ink)
    .style("paint-order", "stroke").attr("stroke", "#fff").attr("stroke-width", 4)
    .text(d => d.label);

  if (showMedian) medLabel();   // drawn after the dots so it sits on top

  // Hide switched-off parties' dots and labels; fade their legend items
  function refresh() {
    const shown = d => !off.has(d.party);
    dots.style("display", d => shown(d) ? null : "none");
    names.style("display", d => shown(d) ? null : "none");
    items.forEach(({item, party}) => item.style("opacity", off.has(party) ? 0.35 : 1));
  }
  refresh();

  // ---- Hover: name, value and party ----
  const tip = g.append("g").style("display", "none").style("pointer-events", "none");
  const tipBox = tip.append("rect").attr("rx", 2).attr("fill", "#fff").attr("stroke", C.grid);
  const tipTitle = tip.append("text").attr("x", 8).attr("y", 15).attr("font-size", 11).attr("fill", C.axis);
  const tipLine = tip.append("text").attr("x", 8).attr("y", 30).attr("font-size", 12)
    .attr("font-weight", 700).attr("fill", C.ink);
  const tipParty = tip.append("text").attr("x", 8).attr("y", 45).attr("font-size", 11).attr("fill", C.axis);
  const tipH = hasParty ? 53 : 38;

  dots.on("mouseenter", function () {
      const d = d3.select(this).datum();
      d3.select(this).attr("r", r * 1.6).raise();
      tipTitle.text(d.label);
      tipLine.text(fmt(d.value));
      tipParty.text(d.party ?? "");
      const bw = Math.max(tipTitle.node().getComputedTextLength(),
                          tipLine.node().getComputedTextLength(),
                          tipParty.node().getComputedTextLength()) + 16;
      tipBox.attr("width", bw).attr("height", tipH);
      const tx = d.x + 10 + bw > iw ? d.x - 10 - bw : d.x + 10;
      const ty = Math.max(0, Math.min(d.y - tipH / 2, ih - tipH));
      tip.attr("transform", `translate(${tx},${ty})`).style("display", null);
    })
    .on("mouseleave", function () {
      d3.select(this).attr("r", r);
      tip.style("display", "none");
    });
}

draw(width);
r2d3.onResize(w => draw(w));