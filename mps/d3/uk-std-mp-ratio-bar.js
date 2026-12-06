// !preview r2d3 data = data.frame(party = c("Labour", "Conservative", "Reform UK", "Other"), colour = c("#d50000", "#0063ba", "#12b6cf", "#CBD1DC"), ratio = c(0.95, 1.2, 1.36, 0.9), mps_pct = c(55.52, 18.4, 1.23, 6), spend_pct = c(52.91, 22.1, 1.67, 5.4)), options = list(decimals = 2, title = "Title", source = "Source: IPSA")

// Atlas Editorial: ratio bar chart, spending share ÷ MP share per party, responsive 16:9
// Thick outlined bars, names on the axis, dashed gridlines, row separators.
// Bars start at zero; dashed ink line marks 1× (spends exactly its share of MPs)
// Data:    party, colour, ratio, mps_pct, spend_pct
// Options (all optional, from R via r2d3(..., options = list(...))):
//   decimals = 2             -> decimals on ratios and % in the hover (default 2)
//   title    = "..."         -> headline above the chart
//   subtitle = "..."         -> one line under the headline
//   source   = "Source: ..." -> small note, bottom right

const C = {
  cobalt: "#254FDB", ink: "#17213A", slate: "#939BA8", slateLight: "#CBD1DC",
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
const decimals = opt.decimals ?? 2;
const title = opt.title ?? null;
const subtitle = opt.subtitle ?? null;
const source = opt.source ?? null;

const rows = data.map(d => ({
    label: String(d.party), colour: d.colour ?? C.cobalt, value: +d.ratio,
    mps: +d.mps_pct, spend: +d.spend_pct
  }))
  .sort((a, b) => (a.label === "Other") - (b.label === "Other") || b.value - a.value);   // "Other" always last

const fmt = v => d3.format(`.${decimals}f`)(v) + "×";
const pct = v => d3.format(`.${decimals}f`)(v) + "%";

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

  const m = {top: headH + 26, right: Math.ceil(valueW) + 12, bottom: 26 + footH, left: Math.ceil(labelW) + 12};
  const iw = W - m.left - m.right, ih = H - m.top - m.bottom;

  const x = d3.scaleLinear().domain([0, Math.max(1, d3.max(rows, d => d.value))]).nice(4).range([0, iw]);
  const y = d3.scaleBand().domain(rows.map(d => d.label)).range([0, ih])
    .paddingInner(0.2).paddingOuter(0.1);

  const g = svg.append("g").attr("transform", `translate(${m.left},${m.top})`);

  // ---- Value axis: dashed vertical gridlines, ticks below ----
  const xAxis = g.append("g")
    .attr("transform", `translate(0,${ih})`)
    .attr("font-family", FONT).attr("font-size", 13)
    .call(d3.axisBottom(x).ticks(4).tickSize(-ih).tickSizeOuter(0).tickPadding(10).tickFormat(v => v + "×"));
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

  // ---- 1× reference: ink, dashed, labelled ----
  g.append("line")
    .attr("x1", x(1)).attr("x2", x(1)).attr("y1", -8).attr("y2", ih)
    .attr("stroke", C.ink).attr("stroke-width", 1.5).attr("stroke-dasharray", "5,4");
  g.append("text")
    .attr("x", x(1) + 6).attr("y", -10)
    .attr("font-size", 12).attr("fill", C.ink)
    .text("1× = spends its share of MPs");

  // ---- Zero axis: solid ink line ----
  g.append("line")
    .attr("x1", 0).attr("x2", 0).attr("y1", -4).attr("y2", ih)
    .attr("stroke", C.ink).attr("stroke-width", 2);

  // ---- Party names on the axis, values beyond each bar end ----
  bar.append("text")
    .attr("x", -10).attr("y", y.bandwidth() / 2).attr("dy", "0.35em")
    .attr("text-anchor", "end").attr("font-size", 13).attr("fill", C.ink)
    .text(d => d.label);

  // Values drawn in their own layer so they sit on top of the 1× line
  g.append("g").selectAll("text")
    .data(rows)
    .join("text")
    .attr("x", d => x(d.value) + 6).attr("y", d => y(d.label) + y.bandwidth() / 2).attr("dy", "0.35em")
    .attr("font-size", 13).attr("font-weight", 700).attr("fill", C.ink)
    .style("paint-order", "stroke").attr("stroke", "#fff").attr("stroke-width", 6)   // stays legible over the 1× line
    .text(d => fmt(d.value));

  // ---- Hover: % of MPs vs % of spending ----
  const tip = g.append("g").style("display", "none").style("pointer-events", "none");
  const tipBox = tip.append("rect").attr("rx", 2).attr("fill", "#fff").attr("stroke", C.grid);
  const tipTitle = tip.append("text").attr("x", 8).attr("y", 15).attr("font-size", 11).attr("fill", C.axis);
  const tipLines = [0, 1].map(i => tip.append("text")
    .attr("x", 8).attr("y", 30 + i * 15).attr("font-size", 12).attr("fill", C.ink));

  bar.append("rect")
    .attr("x", -m.left).attr("width", iw + m.left).attr("height", y.bandwidth())
    .attr("fill", "transparent")
    .on("mouseenter", function () {
      const d = d3.select(this).datum();
      tipTitle.text(d.label);
      tipLines[0].text(`% of MPs: ${pct(d.mps)}`);
      tipLines[1].text(`% of spending: ${pct(d.spend)}`);
      const bw = Math.max(tipTitle.node().getComputedTextLength(),
                          ...tipLines.map(t => t.node().getComputedTextLength())) + 16;
      tipBox.attr("width", bw).attr("height", 53);
      const right = x(d.value) + 10;
      const tx = right + bw > iw ? x(d.value) - 10 - bw : right;
      const ty = Math.max(0, Math.min(y(d.label) + y.bandwidth() / 2 - 26, ih - 53));
      tip.attr("transform", `translate(${tx},${ty})`).style("display", null);
    })
    .on("mouseleave", () => tip.style("display", "none"));
}

draw(width);
r2d3.onResize(w => draw(w));