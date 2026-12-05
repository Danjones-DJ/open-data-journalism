const view = new URLSearchParams(location.search).get('view') === 'spatial' ? 'spatial' : 'standard';
const topics = ['Education', 'Energy', 'Economy', 'Government'];
const plots = document.querySelector('#plots');
const status = document.querySelector('#status');
const more = document.querySelector('#more');
const buttons = document.querySelector('#topics');
let topic = view === 'standard' ? 'Energy' : 'Education';
let limit = 12;
document.body.classList.add(view);
document.querySelector('nav [aria-current]').removeAttribute('aria-current');
document.querySelector(`nav a[href="?view=${view}"]`).setAttribute('aria-current', 'page');

// [title, latest value, change vs previous year, y step, series svg, series top, endpoint y]
// Also used to label the live iframe charts (matched on title).
const charts = [
  ['Renewables', '51.83%', '+1.13', 20, 'b938d', 36.11, 33.11],
  ['Fossil fuels', '35.78%', '+0.74', 30, '04733', 30.74, 105.38],
  ['Nuclear', '12.39%', '−1.88', 10, '18252', 49.05, 102.99],
  ['Net imports', '6.10%', '−1.73', 3, '509a2', 35.15, 61.94],
];
const resize = new ResizeObserver(entries => {
  entries.forEach(({target, contentRect}) => {
    const scale = Math.min(contentRect.width / 352, 1);
    target.style.height = `${198 * scale}px`;
    target.firstElementChild.style.transform = `scale(${scale})`;
  });
});
function chart([title, value, change, step, series, top, dot]) {
  const card = document.createElement('article');
  card.className = 'chart';
  const image = (file, x, y, data = false) => `<img alt="" ${data ? 'data-series' : ''} src="./assets/${file}.svg" style="left:${x}px;top:${y}px">`;
  const ticks = [0, 1, 2, 3].map(i => {
    const y = 170 - i * 155 / 3;
    return image(i ? '28b83' : '5db34', 32, y - (i ? .8 : 1)) +
      `<span class="axis axis-y" style="top:${y-7}px">${i * step}%</span>`;
  }).join('');
  const years = [2000, 2010, 2020, 2025].map(year =>
    `<span class="axis axis-x" style="left:${32+(year-2000)*274/25}px;top:180px">${year}</span>`).join('');
  card.innerHTML = `<h3>${title}</h3><p>Share of UK generation (%)</p>
    <div class="metric"><strong>${value}</strong><p>${change} pp vs 2024</p></div>
    <div class="plot-window"><div class="plot" role="img" aria-label="${title} annual trend, 2000 to 2025, ending at ${value}">
      ${ticks}${years}${image(series, 30.85, top-1.15, true)}${image('f4abe',303,dot)}
      <span class="endpoint" style="left:310px;top:${dot-4}px">${value}</span>
    </div></div><p>Source: Ember</p>`;
  const viewport = card.querySelector('.plot-window');
  card.querySelectorAll('img').forEach(img => img.addEventListener('error', () => {
    resize.unobserve(viewport);
    viewport.replaceChildren(document.createTextNode('Chart image unavailable.'));
    viewport.style.height = 'auto';
  }));
  resize.observe(viewport);
  return card;
}

// Live chart card: same wrapper as the design reference, with the r2d3 export in a 16:9 iframe.
// The D3 script sizes itself to the iframe's width, so no scaling is applied (text stays at true 12px).
function widgetCard(widget) {
  const card = document.createElement('article');
  card.className = 'chart';
  const details = charts.find(c => c[0] === widget.title);

  const heading = document.createElement('h3');
  heading.textContent = widget.title;
  card.append(heading);

  if (details) {
    const [, value, change] = details;
    const units = document.createElement('p');
    units.textContent = 'Share of UK generation (%)';
    const metric = document.createElement('div');
    metric.className = 'metric';
    const strong = document.createElement('strong');
    strong.textContent = value;
    const delta = document.createElement('p');
    delta.textContent = `${change} pp vs 2024`;
    metric.append(strong, delta);
    card.append(units, metric);
  }

  const frame = document.createElement('iframe');
  frame.title = widget.title;
  frame.src = widget.src;
  frame.loading = 'lazy';
  frame.setAttribute('scrolling', 'no');
  Object.assign(frame.style, {display: 'block', width: '100%', aspectRatio: '16 / 9', border: '0'});
  card.append(frame);

  if (details) {
    const source = document.createElement('p');
    source.textContent = 'Source: Ember';
    card.append(source);
  }
  return card;
}

function render() {
  plots.querySelectorAll('.plot-window').forEach(el => resize.unobserve(el));
  plots.replaceChildren();
  [...buttons.children].forEach(button => button.setAttribute('aria-pressed', String(button.textContent === topic)));
  const widgets = window.atlasPlots?.[view]?.[topic] ?? [];
  const samples = !widgets.length && view === 'standard' && topic === 'Energy' ? charts : [];
  samples.forEach(sample => plots.append(chart(sample)));
  for (let index = samples.length; index < Math.min(limit, Math.max(12, widgets.length)); index++) {
    const widget = widgets[index];
    if (widget) {
      plots.append(widgetCard(widget));
    } else {
      const slot = document.createElement('div');
      slot.className = 'slot';
      slot.setAttribute('aria-hidden', 'true');
      plots.append(slot);
    }
  }
  more.setAttribute('aria-expanded', String(limit > 12));
  more.textContent = limit > 12 ? 'Show less' : 'Show more';
  more.setAttribute('aria-disabled', String(widgets.length <= 12));
  status.textContent = widgets.length ? `${topic}: ${Math.min(limit, widgets.length)} of ${widgets.length} charts` :
    samples.length ? 'Energy: four charts from the design reference.' : `${topic}: no charts configured.`;
}
topics.forEach(name => {
  const button = document.createElement('button');
  button.textContent = name;
  button.onclick = () => { topic = name; limit = 12; render(); };
  buttons.append(button);
});
more.onclick = () => {
  if (more.getAttribute('aria-disabled') === 'true') {
    status.textContent = 'No additional charts are configured for this topic.';
    return;
  }
  limit = limit > 12 ? 12 : window.atlasPlots[view][topic].length;
  render();
};
render();
