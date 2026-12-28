import { category, fmtKm, g } from '../facts';

/** River length (km). River lengths depend on where you say the source is, so the tolerance is wide. */
export default category({
  id: 'rivers',
  family: 'length',
  rule: 'Longest river at the bottom',
  short: 'longest',
  question: 'Which river is longer?',
  pick: 'high',
  scale: 'ratio',
  tol: 0.06,
  fmt: fmtKm,
  items: [
    ...g({ src: 'https://en.wikipedia.org/wiki/List_of_river_systems_by_length', sub: 'river', tag: 'nature' }, [
      ['Nile', 6650, 6650, 7088], ['Amazon', 6400, 6400, 6992], ['Yangtze', 6300], ['Mississippi–Missouri', 6275, { sub: 'river system' }],
      ['Yenisei', 5539], ['Yellow River', 5464], ['Ob–Irtysh', 5410, { sub: 'river system' }], ['Paraná', 4880, { wiki: 'Paraná River' }],
      ['Congo', 4700, { wiki: 'Congo River' }], ['Amur', 4444, { wiki: 'Amur River' }], ['Lena', 4400, { wiki: 'Lena River' }],
      ['Mekong', 4350], ['Mackenzie', 4241, { wiki: 'Mackenzie River' }], ['Niger', 4200, { wiki: 'Niger River' }],
      ['Murray–Darling', 3672, { sub: 'river system', wiki: 'Murray–Darling basin' }], ['Volga', 3531], ['Indus', 3180],
      ['Yukon', 3185, { wiki: 'Yukon River' }], ['São Francisco', 2830, { wiki: 'São Francisco River' }],
      ['Rio Grande', 3051], ['Danube', 2850], ['Euphrates', 2800], ['Ganges', 2525],
      ['Zambezi', 2574], ['Brahmaputra', 2900, 2880, 3969], ['Orinoco', 2140], ['Columbia', 2000, { wiki: 'Columbia River' }],
      ['Colorado', 2330, { wiki: 'Colorado River' }], ['Dnieper', 2201], ['Don', 1870, { wiki: 'Don (river)' }],
      ['Orange', 2200, { wiki: 'Orange River' }], ['Tigris', 1850], ['Ural', 2428, { wiki: 'Ural (river)' }],
      ['Rhine', 1233], ['Elbe', 1094], ['Vistula', 1047], ['Loire', 1006], ['Tagus', 1007],
      ['Rhône', 813], ['Seine', 777], ['Po', 652, { wiki: 'Po (river)' }], ['Ebro', 930],
      ['Thames', 346, { wiki: 'River Thames' }], ['Tiber', 406], ['Severn', 354, { wiki: 'River Severn' }],
      ['Shannon', 360, { wiki: 'River Shannon' }], ['Hudson', 507, { wiki: 'Hudson River' }],
      ['Potomac', 652, { wiki: 'Potomac River' }], ['Jordan', 251, { wiki: 'Jordan River' }],
    ]),
  ],
});
