import { category, fmtM, g, WIKI } from '../facts';

/** Summit elevation above sea level (m). Most are surveyed to the metre; the tolerance covers survey differences. */
export default category({
  id: 'peaks',
  family: 'height',
  rule: 'Highest peak at the bottom',
  short: 'highest',
  question: 'Which mountain is higher?',
  pick: 'high',
  scale: 'ratio',
  tol: 0.005,
  fmt: fmtM,
  items: [
    ...g({ src: WIKI, sub: 'mountain', tag: 'nature' }, [
      ['Lhotse', 8516], ['Makalu', 8485], ['Cho Oyu', 8188], ['Dhaulagiri', 8167, { wiki: 'Dhaulagiri I' }],
      ['Manaslu', 8163], ['Nanga Parbat', 8126], ['Annapurna', 8091, { wiki: 'Annapurna I' }],
      ['Aconcagua', 6961], ['Ojos del Salado', 6893], ['Chimborazo', 6263], ['Mount Logan', 5959],
      ['Pico de Orizaba', 5636], ['Mount Elbrus', 5642], ['Mount Kenya', 5199], ['Mount Ararat', 5137],
      ['Vinson Massif', 4892], ['Puncak Jaya', 4884], ['Mount Kazbek', 5054], ['Mount Damavand', 5609],
      ['Mount Rainier', 4392], ['Mount Whitney', 4421], ['Pikes Peak', 4302], ['Mauna Kea', 4207],
      ['Mauna Loa', 4169], ['Mount Kinabalu', 4095], ['Mount Cook', 3724, { sub: 'Aoraki', wiki: 'Aoraki / Mount Cook' }],
      ['Mount Etna', 3357, 3300, 3400, { sub: 'volcano (height changes)' }], ['Zugspitze', 2962],
      ['Mount Olympus', 2918], ['Grossglockner', 3798], ['Eiger', 3967], ['Jungfrau', 4158],
      ['Mount Teide', 3715], ['Popocatépetl', 5393, 5393, 5452], ['Mount St. Helens', 2549],
      ['Mount Vesuvius', 1281], ['Mount Kosciuszko', 2228], ['Snowdon', 1085, { sub: 'Yr Wyddfa' }],
      ['Mount Washington', 1917, { wiki: 'Mount Washington (New Hampshire)' }], ['Mount Sinai', 2285],
      ['Olympus Mons', 21900, 21000, 22000, { sub: 'volcano on Mars' }],
      ['Sugarloaf Mountain', 396], ['Mount Kailash', 6638], ['Huascarán', 6768], ['Illimani', 6438],
      ['Cotopaxi', 5897], ['Mount Erebus', 3794], ['Ama Dablam', 6812], ['Fitz Roy', 3405, { wiki: 'Monte Fitz Roy' }],
      ['Half Dome', 2695], ['El Capitan', 2308], ['Mount Hood', 3429], ['Mount Fuji', 3776, { sub: 'Japan\'s highest' }],
    ]),
  ],
});
