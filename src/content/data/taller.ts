import { category, g, WIKI, fmtM } from '../facts';

export default category({
  id: "taller",
  family: "height",
  rule: "Tallest at the bottom",
  short: "tallest",
  question: "Which is taller?",
  pick: "high",
  scale: "ratio",
  tol: 0.01,
  fmt: fmtM,
  items: [
  ...g({ src: WIKI, sub: "Dubai", tag: "building" }, [
    ["Burj Khalifa", 828],
  ]),
  ...g({ src: WIKI, sub: "Kuala Lumpur", tag: "building" }, [
    ["Merdeka 118", 679],
  ]),
  ...g({ src: WIKI, sub: "Shanghai", tag: "building" }, [
    ["Shanghai Tower", 632],
  ]),
  ...g({ src: WIKI, sub: "Tokyo", tag: "building" }, [
    ["Tokyo Skytree", 634],
  ]),
  ...g({ src: WIKI, sub: "Toronto", tag: "building" }, [
    ["CN Tower", 553],
  ]),
  ...g({ src: WIKI, sub: "New York", tag: "building" }, [
    ["One World Trade Center", 541],
  ]),
  ...g({ src: WIKI, sub: "Taipei", tag: "building" }, [
    ["Taipei 101", 508],
  ]),
  ...g({ src: WIKI, sub: "Kuala Lumpur", tag: "building" }, [
    ["Petronas Towers", 452],
  ]),
  ...g({ src: WIKI, sub: "New York", tag: "building" }, [
    ["Empire State Building", 443, 381, 443, { show: "381 m (443 m with antenna)" }],
  ]),
  ...g({ src: WIKI, sub: "Paris", tag: "building" }, [
    ["Eiffel Tower", 330, 300, 330, { show: "330 m (with antennas)" }],
  ]),
  ...g({ src: WIKI, sub: "London", tag: "building" }, [
    ["The Shard", 310],
  ]),
  ...g({ src: WIKI, sub: "towers", tag: "building" }, [
    ["Golden Gate Bridge", 227],
  ]),
  ...g({ src: WIKI, sub: "India, tallest statue", tag: "building" }, [
    ["Statue of Unity", 182, 182, 240],
  ]),
  ...g({ src: WIKI, sub: "St. Louis", tag: "building" }, [
    ["Gateway Arch", 192],
  ]),
  ...g({ src: WIKI, sub: "Seattle", tag: "building" }, [
    ["Space Needle", 184],
  ]),
  ...g({ src: WIKI, sub: "Washington, D.C.", tag: "building" }, [
    ["Washington Monument", 169],
  ]),
  ...g({ src: WIKI, sub: "Egypt", tag: "building" }, [
    ["Great Pyramid of Giza", 139, 138, 147, { show: "139 m (147 m when built)" }],
  ]),
  ...g({ src: WIKI, sub: "London", tag: "building" }, [
    ["London Eye", 135],
  ]),
  ...g({ src: WIKI, sub: "Brussels", tag: "building" }, [
    ["Atomium", 102],
  ]),
  ...g({ src: WIKI, sub: "the tower", tag: "building" }, [
    ["Big Ben", 96],
  ]),
  ...g({ src: WIKI, sub: "with pedestal", tag: "building" }, [
    ["Statue of Liberty", 93, 46, 93, { show: "93 m (statue alone 46 m)" }],
  ]),
  ...g({ src: WIKI, sub: "India", tag: "building" }, [
    ["Taj Mahal", 73],
  ]),
  ...g({ src: WIKI, sub: "Sydney", tag: "building" }, [
    ["Sydney Opera House", 65],
  ]),
  ...g({ src: WIKI, sub: "Italy", tag: "building" }, [
    ["Leaning Tower of Pisa", 56, 55, 58],
  ]),
  ...g({ src: WIKI, sub: "Horseshoe Falls drop", tag: "nature" }, [
    ["Niagara Falls", 51, 50, 57],
  ]),
  ...g({ src: WIKI, sub: "Paris", tag: "building" }, [
    ["Arc de Triomphe", 50],
  ]),
  ...g({ src: WIKI, sub: "Rome", tag: "building" }, [
    ["Colosseum", 48],
  ]),
  ...g({ src: WIKI, sub: "with pedestal", tag: "building" }, [
    ["Christ the Redeemer", 38, 30, 38],
  ]),
  ...g({ src: WIKI, sub: "the letters", tag: "building" }, [
    ["Hollywood Sign", 13.7, 13.7, 14],
  ]),
  ...g({ src: WIKI, sub: "tallest stone", tag: "building" }, [
    ["Stonehenge", 7.3, 6.5, 7.5],
  ]),
  ...g({ src: WIKI, sub: "tallest waterfall", tag: "nature" }, [
    ["Angel Falls", 979],
  ]),
  ...g({ src: WIKI, sub: "Cape Town", tag: "nature" }, [
    ["Table Mountain", 1085],
  ]),
  ...g({ src: WIKI, sub: "UK’s highest mountain", tag: "nature" }, [
    ["Ben Nevis", 1345],
  ]),
  ...g({ src: WIKI, sub: "Japan", tag: "nature" }, [
    ["Mount Fuji", 3776],
  ]),
  ...g({ src: WIKI, sub: "Alps", tag: "nature" }, [
    ["Matterhorn", 4478],
    ["Mont Blanc", 4806, 4792, 4810],
  ]),
  ...g({ src: WIKI, sub: "Tanzania", tag: "nature" }, [
    ["Kilimanjaro", 5895],
  ]),
  ...g({ src: WIKI, sub: "Alaska", tag: "nature" }, [
    ["Denali", 6190],
  ]),
  ...g({ src: WIKI, sub: "Himalaya / Karakoram", tag: "nature" }, [
    ["K2", 8611],
  ]),
  ...g({ src: WIKI, sub: "Himalaya", tag: "nature" }, [
    ["Mount Everest", 8849],
  ]),
  ],
});
