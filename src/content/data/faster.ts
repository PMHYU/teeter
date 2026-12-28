import { category, g, fmtKmh } from '../facts';

export default category({
  id: "faster",
  family: "speed",
  rule: "Fastest at the bottom",
  short: "fastest",
  question: "Which is faster?",
  pick: "high",
  scale: "ratio",
  tol: 0.08,
  fmt: fmtKmh,
  items: [
  ...g({ src: 'https://en.wikipedia.org/wiki/Fastest_animals', sub: "diving" }, [
    ["Peregrine falcon", 350, 320, 390],
  ]),
  ...g({ src: 'https://en.wikipedia.org/wiki/Fastest_animals' }, [
    ["Cheetah", 110, 100, 120],
    ["Pronghorn", 90, 86, 98],
    ["Lion", 80, 74, 81],
  ]),
  ...g({ src: 'https://en.wikipedia.org/wiki/Fastest_animals', sub: "thoroughbred" }, [
    ["Racehorse", 70, 64, 88],
  ]),
  ...g({ src: 'https://en.wikipedia.org/wiki/Fastest_animals' }, [
    ["Hare", 70, 60, 77],
    ["Greyhound", 68, 64, 72],
    ["Ostrich", 70, 65, 72],
    ["Zebra", 60, 56, 65],
    ["Giraffe", 56, 50, 60],
    ["Grizzly bear", 55, 48, 56],
    ["House cat", 48, 40, 48],
  ]),
  ...g({ src: 'https://en.wikipedia.org/wiki/Fastest_animals', sub: "fastest human ever" }, [
    ["Usain Bolt", 44.7, 37, 45],
  ]),
  ...g({ src: 'https://en.wikipedia.org/wiki/Fastest_animals' }, [
    ["Polar bear", 35, 30, 40],
    ["African elephant", 40, 25, 40],
    ["Squirrel", 30, 25, 32],
    ["Komodo dragon", 20, 18, 20],
    ["Pig", 17, 15, 18],
    ["Chicken", 14, 13, 15],
    ["Giant tortoise", 0.3, 0.2, 0.5],
    ["Three-toed sloth", 0.25, 0.15, 0.27],
    ["Garden snail", 0.05, 0.03, 0.05],
  ]),
  ...g({ src: 'https://en.wikipedia.org/wiki/Fastest_animals' }, [
    ['Golden eagle', 240, 200, 320, { sub: 'diving' }], ['Racing pigeon', 90, 75, 110], ['Springbok', 88, 80, 90],
    ['Thomson\'s gazelle', 80, 70, 90], ['Blackbuck', 80], ['Wildebeest', 80, 65, 80], ['Jaguar', 80, 64, 80],
    ['Red kangaroo', 60, 56, 71], ['African wild dog', 66, 56, 71], ['Shortfin mako shark', 60, 50, 74],
    ['Coyote', 65], ['Tiger', 60, 49, 65], ['Elk', 65, 55, 72], ['Gray wolf', 60, 55, 65], ['Spotted hyena', 60],
    ['Leopard', 58, 56, 60], ['Cape buffalo', 57], ['Moose', 56], ['American bison', 56, 55, 65], ['Orca', 52, 48, 56],
    ['Great white shark', 50, 40, 56], ['Black rhino', 55], ['Camel', 60, 40, 65, { sub: 'sprint' }], ['Red fox', 50, 48, 50],
    ['Emu', 50, 48, 50], ['Wild boar', 45, 40, 48], ['Wild turkey', 40], ['Gentoo penguin', 36, { sub: 'swimming' }],
    ['Bottlenose dolphin', 33, 30, 35], ['Roadrunner', 31, 30, 32], ['Gorilla', 32], ['Hippo', 30, 30, 40],
    ['Honey bee', 25, 20, 30, { sub: 'flying' }], ['Marathon record pace', 21, { sub: 'human, 42 km', wiki: 'Marathon world record progression' }],
    ['House mouse', 13], ['Housefly', 7, 6.4, 8], ['American cockroach', 5.4], ['Saharan silver ant', 3.1],
  ]),
  ],
});
