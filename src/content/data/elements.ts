import { category, fmtYear, g } from '../facts';

/** Year a chemical element was discovered or first isolated. Ranges where credit is split. */
export default category({
  id: 'elements',
  family: 'year',
  rule: 'First discovered at the bottom',
  short: 'first discovered',
  question: 'Which element was discovered first?',
  pick: 'low',
  scale: 'linear',
  tol: 0,
  fmt: fmtYear,
  items: [
    ...g({ src: 'https://en.wikipedia.org/wiki/Discovery_of_chemical_elements', sub: 'element', tag: 'science' }, [
      ['Phosphorus', 1669], ['Cobalt', 1735, 1732, 1735], ['Platinum', 1748, 1735, 1748], ['Nickel', 1751],
      ['Magnesium', 1755, 1755, 1808], ['Hydrogen', 1766], ['Oxygen', 1773, 1771, 1774], ['Nitrogen', 1772],
      ['Chlorine', 1774], ['Manganese', 1774], ['Molybdenum', 1778, 1778, 1781], ['Tungsten', 1783, 1781, 1783],
      ['Tellurium', 1782], ['Uranium', 1789], ['Zirconium', 1789], ['Strontium', 1790, 1787, 1808],
      ['Titanium', 1791, 1791, 1795], ['Yttrium', 1794], ['Chromium', 1797], ['Beryllium', 1798, 1797, 1798],
      ['Vanadium', 1801, 1801, 1830], ['Niobium', 1801], ['Tantalum', 1802], ['Palladium', 1803], ['Cerium', 1803],
      ['Osmium', 1803], ['Iridium', 1803], ['Rhodium', 1804], ['Sodium', 1807], ['Potassium', 1807],
      ['Calcium', 1808], ['Boron', 1808], ['Barium', 1808, 1772, 1808], ['Iodine', 1811], ['Lithium', 1817],
      ['Cadmium', 1817], ['Selenium', 1817], ['Silicon', 1824, 1823, 1824], ['Aluminium', 1825, 1825, 1827],
      ['Bromine', 1826, 1825, 1826], ['Thorium', 1829, 1828, 1829], ['Lanthanum', 1839], ['Ruthenium', 1844],
      ['Caesium', 1860], ['Rubidium', 1861], ['Thallium', 1861], ['Indium', 1863], ['Helium', 1868, 1868, 1895],
      ['Gallium', 1875], ['Scandium', 1879], ['Fluorine', 1886, { sub: 'first isolated' }],
      ['Germanium', 1886], ['Argon', 1894], ['Neon', 1898], ['Krypton', 1898], ['Xenon', 1898],
      ['Polonium', 1898], ['Radium', 1898], ['Radon', 1899, 1899, 1900], ['Europium', 1901, 1896, 1901],
      ['Lutetium', 1907], ['Hafnium', 1923, 1922, 1923], ['Rhenium', 1925], ['Technetium', 1937],
      ['Francium', 1939], ['Plutonium', 1940, 1940, 1941], ['Neptunium', 1940], ['Promethium', 1945, 1942, 1945],
      ['Americium', 1944], ['Curium', 1944], ['Einsteinium', 1952], ['Mendelevium', 1955], ['Nobelium', 1966, 1958, 1966],
      ['Seaborgium', 1974], ['Bohrium', 1981], ['Meitnerium', 1982], ['Darmstadtium', 1994], ['Copernicium', 1996],
      ['Flerovium', 1999, 1998, 1999], ['Livermorium', 2000], ['Oganesson', 2002, 2002, 2006], ['Tennessine', 2010],
    ]),
  ],
});
