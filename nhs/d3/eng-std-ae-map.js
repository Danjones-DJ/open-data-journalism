// r2d3: svg, data, width, height, options are provided
// data.areas / data.trusts = GeoJSON text from R

svg.selectAll("*").remove();
d3.selectAll(".ae-tip").remove();

const margin = 20;

const areas  = JSON.parse(data.areas);
const trusts = JSON.parse(data.trusts);

// R writes standard (RFC 7946) ring order; D3 wants the reverse, so flip every ring
areas.features.forEach(f => {
  const g = f.geometry;
  if (g.type === "Polygon") g.coordinates.forEach(r => r.reverse());
  if (g.type === "MultiPolygon") g.coordinates.forEach(p => p.forEach(r => r.reverse()));
});

// Fit England into the space below the title
const projection = d3.geoMercator()
  .fitExtent([[margin, margin + 50], [width - margin, height - margin]], areas);

const path = d3.geoPath(projection);

// Colour: reds below the 76% target, blues above
const colour = d3.scaleThreshold()
  .domain([0.6, 0.7, options.target, 0.85])
  .range(["#b2182b", "#ef8a62", "#fddbc7", "#67a9cf", "#2166ac"]);

const pct = d3.format(".1%");


// ---- Tooltip ----
const tip = d3.select("body").append("div")
  .attr("class", "ae-tip")
  .style("position", "absolute")
  .style("pointer-events", "none")
  .style("background", "white")
  .style("border", "1px solid #ccc")
  .style("padding", "6px 8px")
  .style("font", "12px sans-serif")
  .style("white-space", "nowrap")
  .style("z-index", 10)
  .style("opacity", 0);

const showTip = lines => tip.style("opacity", 1)
  .html(lines.filter(l => l && !l.includes("null") && !l.includes("undefined")).join("<br>"));
// Flip the tooltip to the left / up when it would run off the edge of the page
const moveTip = event => {
  const box = tip.node().getBoundingClientRect();
  const x = event.clientX + 12 + box.width  > window.innerWidth  ? event.pageX - box.width - 12  : event.pageX + 12;
  const y = event.clientY + 12 + box.height > window.innerHeight ? event.pageY - box.height - 12 : event.pageY + 12;
  tip.style("left", x + "px").style("top", y + "px");
};
const hideTip = () => tip.style("opacity", 0);


// ---- Map layers (inside one group so they zoom together) ----
const map = svg.append("g");

// Choropleth: each area coloured by its nearest trust
map.append("g")
  .selectAll("path")
  .data(areas.features)
  .join("path")
  .attr("d", path)
  .attr("fill", d => d.properties.pct_mean == null ? "#ddd" : colour(d.properties.pct_mean))
  .attr("stroke", "#222")
  .attr("stroke-width", 0.4)
  .on("mouseover", (event, d) => {
    const p = d.properties;
    showTip(p.pct_mean != null
      ? [`<b>${p.area}</b>`,
         p.n_trusts > 1 ? `Mean ${pct(p.pct_mean)} across ${p.n_trusts} trusts` : `${pct(p.pct_mean)} within 4 hours`,
         `<span style="color:#555">${p.trust_list}</span>`]
      : [`<b>${p.area}</b>`,
         `No trust based here. Nearby:`,
         `<span style="color:#555">${p.nearby}</span>`]);
  })
  .on("mousemove", moveTip)
  .on("mouseout", hideTip);

// Trust dots on top
const dots = map.append("g")
  .selectAll("circle")
  .data(trusts.features)
  .join("circle")
  .attr("cx", d => projection(d.geometry.coordinates)[0])
  .attr("cy", d => projection(d.geometry.coordinates)[1])
  .attr("r", 2.5)
  .attr("fill", "white")
  .attr("stroke", "#222")
  .attr("stroke-width", 1)
  .style("cursor", "pointer")
  .on("mouseover", function (event, d) {
    d3.select(this).attr("fill", "#222");
    showTip([
      d.properties.name && `<b>${d.properties.name}</b>`,
      d.properties.pct_all != null && `${pct(d.properties.pct_all)} within 4 hours`
    ]);
  })
  .on("mousemove", moveTip)
  .on("mouseout", function () {
    d3.select(this).attr("fill", "white");
    hideTip();
  });


// ---- Zoom (scroll / pinch / drag) ----
svg.call(d3.zoom()
  .scaleExtent([1, 12])
  .translateExtent([[0, 0], [width, height]])
  .on("zoom", event => {
    const k = event.transform.k;
    map.attr("transform", event.transform);
    map.selectAll("path").attr("stroke-width", 0.4 / k);   // keep lines thin when zoomed
    dots.attr("r", 2.5 / Math.sqrt(k)).attr("stroke-width", 1 / k);
  }));


// ---- Title (drawn after the map so it stays on top) ----
svg.append("text")
  .attr("x", margin).attr("y", margin + 10)
  .style("font", "bold 16px sans-serif")
  .text(options.title);

svg.append("text")
  .attr("x", margin).attr("y", margin + 30)
  .style("font", "12px sans-serif")
  .style("fill", "#555")
  .text("Areas coloured by the mean of trusts based there · grey = none · ○ = trust HQ · scroll to zoom");


// ---- Legend ----
const labels = ["< 60%", "60–70%", "70–76%", "76–85%", "85%+", "No trust based here"];

const legend = svg.append("g")
  .attr("transform", `translate(${margin}, ${height - margin - labels.length * 18})`);

legend.selectAll("rect")
  .data(colour.range().concat("#ddd"))
  .join("rect")
  .attr("y", (d, i) => i * 18)
  .attr("width", 12).attr("height", 12)
  .attr("fill", d => d);

legend.selectAll("text")
  .data(labels)
  .join("text")
  .attr("x", 18)
  .attr("y", (d, i) => i * 18 + 10)
  .style("font", "11px sans-serif")
  .text(d => d);