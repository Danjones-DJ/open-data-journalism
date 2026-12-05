// d3/std-polling.js
// r2d3 globals: data, svg, width, height, options

svg.selectAll("*").remove();

const margin = {top: 100, right: 60, bottom: 44, left: 150};
const w = width - margin.left - margin.right;
const h = height - margin.top - margin.bottom;

const names = {
  "Lab": "Labour", "Con": "Conservative", "Reform UK": "Reform UK",
  "Lib Dem": "Liberal Democrats", "Green": "Green", "SNP": "SNP",
  "Plaid Cymru": "Plaid Cymru", "Other": "Other"
};

const colours = {
  "Lab": "#E4003B", "Con": "#0087DC", "Reform UK": "#12B6CF",
  "Lib Dem": "#FAA61A", "Green": "#02A95B", "SNP": "#E8C547",
  "Plaid Cymru": "#005B54", "Other": "#9A9A9A"
};

// Top rule
svg.append("rect")
  .attr("x", 16).attr("y", 0)
  .attr("width", 48).attr("height", 5)
  .attr("fill", "#111");

// Title + subtitle
svg.append("text")
  .attr("x", 16).attr("y", 32)
  .style("font", "700 22px sans-serif")
  .text(options.title);

svg.append("text")
  .attr("x", 16).attr("y", 56)
  .style("font", "14px sans-serif").style("fill", "#555")
  .text(options.subtitle);

const g = svg.append("g")
  .attr("transform", `translate(${margin.left},${margin.top})`);

const y = d3.scaleBand()
  .domain(data.map(d => d.party))
  .range([0, h])
  .padding(0.25);

const x = d3.scaleLinear()
  .domain([0, d3.max(data, d => d.share)]).nice()
  .range([0, w]);

// Gridlines + % labels along the top
const ticks = x.ticks(5);

g.selectAll(".grid")
  .data(ticks)
  .join("line")
  .attr("x1", d => x(d)).attr("x2", d => x(d))
  .attr("y1", -6).attr("y2", h)
  .attr("stroke", d => d === 0 ? "#111" : "#ddd")
  .attr("stroke-width", d => d === 0 ? 1.5 : 1);

g.selectAll(".tick-label")
  .data(ticks)
  .join("text")
  .attr("x", d => x(d))
  .attr("y", -12)
  .attr("text-anchor", "middle")
  .style("font", "12px sans-serif").style("fill", "#777")
  .text(d => d + "%");

// Party labels
g.selectAll(".name")
  .data(data)
  .join("text")
  .attr("x", -10)
  .attr("y", d => y(d.party) + y.bandwidth() / 2)
  .attr("dy", "0.35em")
  .attr("text-anchor", "end")
  .style("font", "14px sans-serif")
  .text(d => names[d.party] || d.party);

// Bars
g.selectAll(".bar")
  .data(data)
  .join("rect")
  .attr("y", d => y(d.party))
  .attr("height", y.bandwidth())
  .attr("width", d => x(d.share))
  .attr("fill", d => colours[d.party] || "#9A9A9A");

// Values
g.selectAll(".value")
  .data(data)
  .join("text")
  .attr("x", d => x(d.share) + 6)
  .attr("y", d => y(d.party) + y.bandwidth() / 2)
  .attr("dy", "0.35em")
  .style("font", "600 14px sans-serif")
  .text(d => d.share.toFixed(0) + "%");

// Source, with a rule above it
svg.append("line")
  .attr("x1", 16).attr("x2", width - 16)
  .attr("y1", height - 32).attr("y2", height - 32)
  .attr("stroke", "#ccc");

svg.append("text")
  .attr("x", 16).attr("y", height - 14)
  .style("font", "12px sans-serif").style("fill", "#777")
  .text(options.source);