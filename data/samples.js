function example(label, claim, verdict, one_line_verdict, { title, publisher, date, url }, caveats, chartTitle, unit, points, type) {
  const key_numbers = points.map(([year, value]) => ({ label: 'World', value, unit, year, source_url: url }));
  return {
    query: claim,
    label,
    item: {
      claim, verdict, one_line_verdict, confidence: 'high', key_numbers,
      chart: { type, title: chartTitle, x_label: 'Year', y_label: unit,
        series: [{ label: 'World', indices: key_numbers.map((_, index) => index) }] },
      sources: [{ title, url, publisher, date }], caveats,
    },
  };
}

export const samples = [
  example('Global electricity access', 'Most people worldwide had electricity access by 2022.', 'Supported',
    'About 91% of the world had access to electricity in 2022, up from 78% in 2000.', {
      title: 'Tracking SDG 7: The Energy Progress Report',
      publisher: 'World Bank and partner agencies', date: '2024',
      url: 'https://documents1.worldbank.org/curated/en/099031225175211404/pdf/P506480-b566c620-4bc2-4b71-866e-05d3db3de1ba.pdf#page=13',
    }, ['Figures are rounded.', 'The global average hides regional gaps. Access alone does not measure reliability.'],
    'Global access to electricity', '% of population', [[2000, 78], [2010, 84], [2022, 91]], 'bar'),
  example('Under-five mortality', 'The global under-five mortality rate barely changed from 1990 to 2022.', 'Unsupported',
    'The global rate fell by about 60%, from 93 to 37 deaths per 1,000 live births.', {
      title: 'Levels and Trends in Child Mortality 2023',
      publisher: 'UN Inter-agency Group for Child Mortality Estimation', date: '2024',
      url: 'https://data.unicef.org/wp-content/uploads/2024/03/UNICEF-2023-Child-Mortality-Report.pdf#page=17',
    }, ['These rounded figures come from one report edition. Estimates can be revised as new data becomes available.'],
    'Global under-five mortality', 'Deaths per 1,000 live births', [[1990, 93], [2000, 76], [2010, 51], [2015, 43], [2022, 37]], 'line'),
  example('Safe drinking water', 'Global access to safely managed drinking water improved between 2015 and 2022 and reached everyone.', 'Mixed',
    'Access improved from 69% to 73%, leaving about 27% without safely managed drinking water in 2022.', {
      title: 'WHO and UNICEF Joint Monitoring Programme report announcement',
      publisher: 'WHO and UNICEF', date: '2023-07-06',
      url: 'https://www.who.int/news/item/06-07-2023-women-and-girls-bear-brunt-of-water-and-sanitation-crisis---new-unicef-who-report',
    }, ['Figures are rounded. Safely managed water must come from an improved source on premises, be available when needed and be free from contamination.'],
    'Access to safely managed drinking water', '% of population', [[2015, 69], [2022, 73]], 'bar'),
];
