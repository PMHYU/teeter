import { category, fmtKm2, g } from '../facts';

/** Island and lake area (km²). Lakes shrink and grow, so the tolerance is generous. */
export default category({
  id: 'islands',
  family: 'size',
  rule: 'Biggest at the bottom',
  short: 'biggest',
  question: 'Which is bigger?',
  pick: 'high',
  scale: 'ratio',
  tol: 0.04,
  fmt: fmtKm2,
  items: [
    ...g({ src: 'https://en.wikipedia.org/wiki/List_of_islands_by_area', sub: 'island', tag: 'nature' }, [
      ['Greenland', 2130800], ['New Guinea', 785753], ['Borneo', 748168], ['Madagascar', 587041, { sub: 'island' }],
      ['Baffin Island', 507451], ['Sumatra', 473481], ['Honshu', 227960], ['Great Britain', 209331],
      ['Victoria Island', 217291, { wiki: 'Victoria Island (Canada)' }], ['Ellesmere Island', 196236],
      ['Sulawesi', 180681], ['South Island', 145836, { sub: 'New Zealand' }], ['Java', 138794],
      ['North Island', 111583, { sub: 'New Zealand' }], ['Luzon', 109965], ['Newfoundland', 108860, { wiki: 'Newfoundland (island)' }],
      ['Cuba', 104556, { sub: 'main island', wiki: 'Cuba (island)' }], ['Iceland', 101826], ['Mindanao', 97530],
      ['Ireland', 84421, { wiki: 'Ireland (island)' }], ['Hokkaido', 77981], ['Hispaniola', 76192],
      ['Sakhalin', 72493], ['Sri Lanka', 65268], ['Tasmania', 64519], ['Tierra del Fuego', 47992, { sub: 'main island', wiki: 'Isla Grande de Tierra del Fuego' }],
      ['Sicily', 25711], ['Sardinia', 24090], ['Vancouver Island', 31285], ['Kyushu', 36782], ['Taiwan', 35808, { sub: 'main island' }],
      ['Hainan', 33210], ['Jamaica', 10991], ['Hawaii', 10432, { sub: 'the Big Island', wiki: 'Hawaii (island)' }],
      ['Cyprus', 9251], ['Puerto Rico', 8868, { sub: 'main island' }], ['Corsica', 8680], ['Crete', 8336],
      ['Bali', 5780], ['Long Island', 3629], ['Trinidad', 4768], ['Mallorca', 3640], ['Tenerife', 2034],
      ['Mauritius', 1865, { sub: 'main island', wiki: 'Mauritius (island)' }], ['Maui', 1883], ['Oahu', 1545],
      ['Isle of Man', 572], ['Singapore', 710, { sub: 'main island', wiki: 'Singapore Island' }], ['Malta', 246, { sub: 'main island', wiki: 'Malta (island)' }],
      ['Manhattan', 59, { sub: 'island' }], ['Capri', 10.4], ['Alcatraz Island', 0.09],
    ]),
    ...g({ src: 'https://en.wikipedia.org/wiki/List_of_lakes_by_area', sub: 'lake', tag: 'nature' }, [
      ['Caspian Sea', 371000, 360000, 390000, { sub: 'largest lake' }], ['Lake Superior', 82100], ['Lake Victoria', 59947, 59947, 68800],
      ['Lake Huron', 59600], ['Lake Michigan', 58000], ['Lake Tanganyika', 32600], ['Lake Baikal', 31500],
      ['Great Bear Lake', 31000], ['Lake Malawi', 29600], ['Great Slave Lake', 27000], ['Lake Erie', 25700],
      ['Lake Winnipeg', 24514], ['Lake Ontario', 18960], ['Lake Ladoga', 17700], ['Lake Titicaca', 8372],
      ['Lake Vänern', 5650], ['Great Salt Lake', 4400, 2500, 8500, { sub: 'size swings a lot' }], ['Lake Tahoe', 490],
      ['Lake Geneva', 580], ['Lake Constance', 536], ['Loch Ness', 56], ['Lake Garda', 370], ['Lake Como', 146],
    ]),
  ],
});
