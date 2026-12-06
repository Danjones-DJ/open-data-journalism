// !preview r2d3 data = data.frame(party = c("Labour", "Conservative", "Liberal Democrat", "Reform UK"), colour = c("#d50000", "#0063ba", "#faa61a", "#12b6cf"), mps = c(400, 120, 72, 5), spend = c(2100000, 900000, 400000, 96000)), options = list(left_title = "MPs", right_title = "Spending")

// Atlas Editorial: two-column Sankey, share of MPs (left) flowing to share of spending (right), responsive 16:9
// Data:    party, colour, mps, spend
// Options (all optional, from R via r2d3(..., options = list(...))):
//   left_title  = "MPs"       -> header over the left column (default "MPs")
//   right_title = "Spending"  -> header over the right column (default "Spending")
//   prefix      = "£"         -> before money values in the hover (default "£")
//   decimals    = 2           -> decimals on the % labels (default 2)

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
const opt = options || {};
const leftTitle = opt.left_title ?? "% of MPs";
const rightTitle = opt.right_title ?? "% of spending";
const prefix = opt.prefix ?? "£";
const decimals = opt.decimals ?? 2;

const rows = data.map(d => ({party: String(d.party), colour: d.colour ?? C.cobalt, mps: +d.mps, spend: +d.spend}))
  .sort((a, b) => b.mps - a.mps);

const totalMps = d3.sum(rows, d => d.mps);
const totalSpend = d3.sum(rows, d => d.spend);

const money = v => v >= 1e6 ? `${prefix}${d3.format(".1f")(v / 1e6)}m` : `${prefix}${d3.format(".0f")(v / 1e3)}k`;
const pct = v => d3.format(`.${decimals}%`)(v);
const leftText = d => `${d.party}  ${pct(d.mps / totalMps)}`;
const rightText = d => `${pct(d.spend / totalSpend)}  ${d.party}`;

function draw(W) {
  const H = Math.round(W * 9 / 16);

  svg.selectAll("*").remove();
  svg.attr("width", W).attr("height", H)
     .style("background", "#fff")
     .style("font-family", FONT);

  // Measure labels so margins fit them exactly
  const probe = svg.append("text").attr("font-size", 12).attr("font-family", FONT);
  const leftW = d3.max(rows, d => probe.text(leftText(d)).node().getComputedTextLength());
  const rightW = d3.max(rows, d => probe.text(rightText(d)).node().getComputedTextLength());
  probe.remove();

  const m = {top: 30, right: Math.ceil(rightW) + 10, bottom: 6, left: Math.ceil(leftW) + 10};
  const iw = W - m.left - m.right, ih = H - m.top - m.bottom;
  const nodeW = 14, gap = 3;

  // ---- Stack each column: share of the height, small gap between parties ----
  const usable = ih - gap * (rows.length - 1);
  let yl = 0, yr = 0;
  const nodes = rows.map(d => {
    const hl = usable * d.mps / totalMps;
    const hr = usable * d.spend / totalSpend;
    const n = {...d, l0: yl, l1: yl + hl, r0: yr, r1: yr + hr};
    yl += hl + gap; yr += hr + gap;
    return n;
  });

  const g = svg.append("g").attr("transform", `translate(${m.left},${m.top})`);

  // Column headers
  g.append("text").attr("x", 0).attr("y", -12)
    .attr("font-size", 12).attr("font-weight", 700).attr("fill", C.ink).text(leftTitle);
  g.append("text").attr("x", iw).attr("y", -12).attr("text-anchor", "end")
    .attr("font-size", 12).attr("font-weight", 700).attr("fill", C.ink).text(rightTitle);

  // ---- Ribbons: curve from each party's left block to its right block ----
  const x0 = nodeW, x1 = iw - nodeW, xm = (x0 + x1) / 2;
  const ribbon = d => `M${x0},${d.l0} C${xm},${d.l0} ${xm},${d.r0} ${x1},${d.r0}
                      L${x1},${d.r1} C${xm},${d.r1} ${xm},${d.l1} ${x0},${d.l1} Z`;

  const ribbons = g.append("g").selectAll("path")
    .data(nodes)
    .join("path")
    .attr("d", ribbon)
    .attr("fill", d => d.colour).attr("fill-opacity", 0.45);

  // ---- Blocks ----
  g.append("g").selectAll("rect").data(nodes).join("rect")
    .attr("x", 0).attr("y", d => d.l0).attr("width", nodeW).attr("height", d => d.l1 - d.l0)
    .attr("fill", d => d.colour);
  g.append("g").selectAll("rect").data(nodes).join("rect")
    .attr("x", iw - nodeW).attr("y", d => d.r0).attr("width", nodeW).attr("height", d => d.r1 - d.r0)
    .attr("fill", d => d.colour);

  // ---- Labels: only where the block is tall enough to hold one (the rest are on hover) ----
  const fits = h => h >= 11;
  g.append("g").selectAll("text").data(nodes.filter(d => fits(d.l1 - d.l0))).join("text")
    .attr("x", -8).attr("y", d => (d.l0 + d.l1) / 2).attr("dy", "0.35em")
    .attr("text-anchor", "end").attr("font-size", 12).attr("fill", C.ink)
    .text(leftText);
  g.append("g").selectAll("text").data(nodes.filter(d => fits(d.r1 - d.r0))).join("text")
    .attr("x", iw + 8).attr("y", d => (d.r0 + d.r1) / 2).attr("dy", "0.35em")
    .attr("font-size", 12).attr("fill", C.ink)
    .text(rightText);

  // ---- Hover: highlight one party's ribbon, tooltip with both shares ----
  const tip = g.append("g").style("display", "none").style("pointer-events", "none");
  const tipBox = tip.append("rect").attr("rx", 2).attr("fill", "#fff").attr("stroke", C.grid);
  const tipTitle = tip.append("text").attr("x", 8).attr("y", 15).attr("font-size", 11).attr("fill", C.axis);
  const tipLines = [0, 1].map(i => tip.append("text")
    .attr("x", 8).attr("y", 30 + i * 15).attr("font-size", 12).attr("fill", C.ink));

  ribbons
    .on("mouseenter", function () {
      const d = d3.select(this).datum();
      ribbons.attr("fill-opacity", r => r.party === d.party ? 0.7 : 0.12);
      tipTitle.text(d.party);
      tipLines[0].text(`${d.mps} MPs (${pct(d.mps / totalMps)})`);
      tipLines[1].text(`${money(d.spend)} spent (${pct(d.spend / totalSpend)})`);
      const bw = Math.max(tipTitle.node().getComputedTextLength(),
                          ...tipLines.map(t => t.node().getComputedTextLength())) + 16;
      tipBox.attr("width", bw).attr("height", 53);
      const cy = (d.l0 + d.l1 + d.r0 + d.r1) / 4;
      tip.attr("transform", `translate(${xm - bw / 2},${Math.max(0, Math.min(cy - 26, ih - 53))})`)
         .style("display", null);
    })
    .on("mouseleave", () => {
      ribbons.attr("fill-opacity", 0.45);
      tip.style("display", "none");
    });
}

draw(width);
r2d3.onResize(w => draw(w));