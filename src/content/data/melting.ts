import { category, g, num } from '../facts';

/**
 * Melting point. Stored in kelvin so "how far apart" is a fair ratio (absolute temperature);
 * shown in °C. Values at normal pressure.
 */
const K = 273.15;
const c = (deg: number) => deg + K;
export default category({
  id: 'melting',
  family: 'heat',
  rule: 'Highest melting point at the bottom',
  short: 'hardest to melt',
  question: 'Which melts at a higher temperature?',
  pick: 'high',
  scale: 'ratio',
  tol: 0.01,
  fmt: (v) => `${num(Math.round(v - K))} °C`,
  items: [
    ...g({ src: 'https://en.wikipedia.org/wiki/Melting_points_of_the_elements_(data_page)', sub: 'element', tag: 'science' }, [
      ['Tungsten', c(3422)], ['Rhenium', c(3186)], ['Osmium', c(3033)], ['Tantalum', c(3017)], ['Molybdenum', c(2623)], ['Iridium', c(2446)],
      ['Platinum', c(1768)], ['Titanium', c(1668)], ['Iron', c(1538)], ['Nickel', c(1455)], ['Silicon', c(1414)],
      ['Copper', c(1085)], ['Gold', c(1064)], ['Silver', c(962)], ['Aluminium', c(660)], ['Magnesium', c(650)],
      ['Zinc', c(420)], ['Lead', c(327)], ['Tin', c(232)], ['Lithium', c(181)], ['Sulfur', c(115)],
      ['Sodium', c(98)], ['Potassium', c(63)], ['Gallium', c(30), { sub: 'melts in your hand' }],
      ['Caesium', c(28)], ['Mercury', c(-39)], ['Bromine', c(-7)], ['Chlorine', c(-102)], ['Oxygen', c(-218)],
      ['Nitrogen', c(-210)], ['Hydrogen', c(-259)], ['Neon', c(-249)], ['Uranium', c(1132)], ['Chromium', c(1907)],
    ]),
    ...g({ src: 'https://en.wikipedia.org/wiki/Melting_point', sub: 'material', tag: 'everyday' }, [
      ['Ice', c(0)], ['Butter', c(34), c(32), c(35)], ['Chocolate', c(34), c(30), c(36), { sub: 'cocoa butter' }],
      ['Candle wax', c(60), c(46), c(68), { sub: 'paraffin', wiki: 'Paraffin wax' }], ['Table salt', c(801), { wiki: 'Sodium chloride' }],
      ['Steel', c(1450), c(1370), c(1510)], ['Bronze', c(950), c(913), c(1050)], ['Solder', c(183), { sub: 'tin-lead', wiki: 'Solder' }],
      ['Quartz', c(1670), c(1650), c(1713), { wiki: 'Silicon dioxide' }],
      ['Polyethylene', c(130), c(115), c(137), { sub: 'plastic bag plastic' }], ['Basalt', c(1150), c(1000), c(1250), { sub: 'volcanic rock' }],
      ['Seawater', c(-2), { sub: 'freezes at' }],
      ['Ethanol', c(-114), { sub: 'drinking alcohol' }], ['Dry ice', c(-78.5), { sub: 'sublimes at', wiki: 'Dry ice' }],
    ]),
  ],
});
