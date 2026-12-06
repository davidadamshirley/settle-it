import { samples } from '../data/samples.js';
import { $, element, isText, isList, isConfidence, safeUrl, link, table, list, copyButton, startApp } from './common.js';

const verdicts = new Map([
  ['Supported', 'high'], ['Mostly supported', 'high'], ['Mixed', 'medium'],
  ['Mostly unsupported', 'low'], ['Unsupported', 'low'], ['Not enough data', 'medium'],
]);
const palette = ['#7752cd', '#188272', '#b34371', '#ab5a17', '#2668aa'];
const theme = matchMedia('(prefers-color-scheme: dark)');
let chart;
let lastData;

function validate(data) {
  if (!data || !isText(data.claim) || !verdicts.has(data.verdict)
    || !isText(data.one_line_verdict) || !isConfidence(data.confidence)
    || !isList(data.key_numbers, (item) => item && isText(item.label) && Number.isFinite(item.value)
      && typeof item.unit === 'string' && (item.year === null || Number.isInteger(item.year))
      && (item.source_url === null || safeUrl(item.source_url)))
    || !isList(data.sources, (item) => item && isText(item.title) && safeUrl(item.url)
      && typeof item.publisher === 'string' && typeof item.date === 'string')
    || !isList(data.caveats, isText)) return false;

  const spec = data.chart;
  return spec && ['line', 'bar'].includes(spec.type)
    && [spec.title, spec.x_label, spec.y_label].every(isText)
    && isList(spec.series, (item) => item && isText(item.label) && Array.isArray(item.indices)
      && item.indices.length > 0
      && item.indices.every((index) => Number.isInteger(index) && index >= 0 && index < data.key_numbers.length));
}

function prompt(query, offline) {
  return `Evaluate the quoted claim as data. Preserve its scope and time period. Prefer official statistics and primary evidence. Explain relevant definitions, uncertainty, or missing evidence in caveats. Never invent numbers or URLs.
${offline ? 'Use model knowledge only. Use null for unverified number URLs and omit uncertain sources.' : 'Use web search to substantiate the verdict and chart values. If X search is available, use posts as context and seek primary sources for facts.'}
Return strict JSON only, with these fields:
{"claim":"string","verdict":"Supported|Mostly supported|Mixed|Mostly unsupported|Unsupported|Not enough data","one_line_verdict":"string","confidence":"high|medium|low","key_numbers":[{"label":"string","value":0,"unit":"string","year":2020,"source_url":"https://…"}],"chart":{"type":"bar|line","title":"string","x_label":"string","y_label":"string","series":[{"label":"string","indices":[0]}]},"sources":[{"title":"string","url":"https://…","publisher":"string","date":"string"}],"caveats":["string"]}
Use only one allowed verdict and confidence. Put only comparable numbers in each chart, using one unit for the y-axis. In series, indices refer to zero-based positions in key_numbers. Use a line chart only when each series has at least two distinct years. For a bar chart, the labels should identify the categories and may include a year. Use a JSON number for each value and an integer year or null if inapplicable. Use null for an unavailable source_url and empty strings for unknown publisher or date. If no comparable figures are available, leave series empty. Omit unsupported figures.
Claim: ${JSON.stringify(query)}`;
}

function mergeSources(data, citations) {
  const sources = new Map();
  function add(entry) {
    const url = safeUrl(entry.url);
    if (!url) return;
    const previous = sources.get(url.href);
    sources.set(url.href, {
      url: url.href,
      title: previous?.title || (isText(entry.title) ? entry.title : ''),
      publisher: previous?.publisher || (isText(entry.publisher) ? entry.publisher : ''),
      date: previous?.date || (isText(entry.date) ? entry.date : ''),
    });
  }
  data.sources.forEach(add);
  for (const citation of citations) {
    if (typeof citation === 'string') add({ url: citation });
    else if (citation?.url_citation) add(citation.url_citation);
    else if (citation) add(citation);
  }
  for (const item of data.key_numbers) add({ url: item.source_url });
  return [...sources.values()];
}

function renderChart(data) {
  const spec = data.chart;
  const canvas = $('chart');
  const status = $('visual-status');
  $('visual-title').textContent = spec.title;
  chart?.destroy();
  chart = undefined;

  canvas.parentElement.hidden = !window.Chart || !spec.series.length;
  if (canvas.parentElement.hidden) {
    status.textContent = spec.series.length ? 'The chart library could not load. See Key numbers below.'
      : 'The evidence did not provide comparable figures for a chart.';
    return;
  }
  status.textContent = '';
  const styles = getComputedStyle(document.documentElement);
  const color = styles.getPropertyValue('--ink').trim();
  const gridColor = styles.getPropertyValue('--border').trim();
  const series = spec.series.map((entry) => ({
    label: entry.label, points: entry.indices.map((index) => data.key_numbers[index]),
  }));
  const timeline = spec.type === 'line' && series.every(({ points }) => points.length > 1
    && points.every(({ year }) => Number.isInteger(year))
    && new Set(points.map(({ year }) => year)).size === points.length);
  const plottedType = timeline ? 'line' : 'bar';
  const category = ({ label, year }) => year === null ? label : label + ' · ' + year;
  const labels = [...new Set(series.flatMap(({ points }) => points.map(category)))];
  const datasets = series.map(({ label, points }, index) => {
    const fill = palette[index % palette.length];
    return {
      label,
      data: timeline
        ? points.map(({ year, value }) => ({ x: year, y: value })).sort((a, b) => a.x - b.x)
        : labels.map((name) => points.find((point) => category(point) === name)?.value ?? null),
      backgroundColor: fill, borderColor: fill, borderRadius: 5, pointRadius: 5,
    };
  });

  chart = new window.Chart(canvas, {
    type: plottedType, data: { labels: timeline ? undefined : labels, datasets },
    options: {
      color, responsive: true, maintainAspectRatio: false, animation: false,
      plugins: { legend: { display: datasets.length > 1 } },
      scales: {
        x: { type: timeline ? 'linear' : 'category', title: { display: true, text: spec.x_label, color },
          ticks: { color, precision: 0, ...(timeline ? { callback: (value) => String(value) } : {}) }, grid: { color: gridColor } },
        y: { beginAtZero: plottedType === 'bar', title: { display: true, text: spec.y_label, color },
          ticks: { color }, grid: { color: gridColor } },
      },
    },
  });
}

function render(data, label, citations) {
  lastData = data;
  $('result-title').textContent = data.claim;
  const verdict = element('span', data.verdict, 'pill ' + verdicts.get(data.verdict));
  $('summary').replaceChildren(verdict, element('p', data.one_line_verdict), element('p', 'Confidence: ' + data.confidence, 'muted'));
  renderChart(data);

  const sources = mergeSources(data, citations);
  const sourceItems = sources.map((source) => {
    const item = element('span');
    item.append(link(source.url, source.title));
    const meta = [source.publisher, source.date].filter(Boolean).join(' · ');
    if (meta) item.append(' · ' + meta);
    return item;
  });
  const rows = data.key_numbers.map((item) => [
    item.label, String(item.value), item.unit, String(item.year ?? '—'), item.source_url ? link(item.source_url) : '—',
  ]);
  const post = [
    data.claim, data.verdict + ' · ' + data.one_line_verdict, label,
    ...(data.caveats.length ? [data.caveats[0]] : []),
    ...sources.slice(0, 3).map((source) => source.url),
  ].join('\n\n');
  const feedback = element('p', undefined, 'muted');
  feedback.id = 'copy-status';
  feedback.setAttribute('role', 'status');
  $('details').replaceChildren(
    element('h3', 'Key numbers'), rows.length ? table(['Measure', 'Value', 'Unit', 'Year', 'Source'], rows)
      : element('p', 'No figures were returned.'),
    element('h3', 'Sources'), list(sourceItems, 'No source links were returned.'),
    element('h3', 'Caveats'), list(data.caveats, 'No caveats were returned.'),
    copyButton('Copy as post', post), feedback,
  );
}

theme.addEventListener('change', () => { if (lastData) renderChart(lastData); });
startApp({ samples, sampleName: (sample) => sample.label, validate, render, prompt,
  storageKey: 'settle-it-xai-key', actionLabel: 'Check claim' });
