import { category, g, WIKI, fmtLife } from '../facts';

export default category({
  id: "lifespan",
  family: "life",
  rule: "Longest-living at the bottom",
  short: "longest-living",
  question: "Which lives longer?",
  pick: "high",
  scale: "ratio",
  tol: 0.15,
  fmt: fmtLife,
  items: [
  ...g({ src: WIKI }, [
    ["Greenland shark", 390, 250, 500, { show: "250–500 yrs (estimated)" }],
    ["Bowhead whale", 200, 150, 210, { show: "150–200+ yrs" }],
    ["Aldabra giant tortoise", 120, 80, 150, { show: "80–150 yrs" }],
    ["Blue whale", 85, 70, 90],
    ["African elephant", 65, 60, 70],
    ["Blue-and-yellow macaw", 45, 30, 60],
    ["Chimpanzee", 40, 33, 50],
  ]),
  ...g({ src: WIKI, sub: "a rodent" }, [
    ["Naked mole-rat", 30, 25, 37],
  ]),
  ...g({ src: WIKI }, [
    ["Komodo dragon", 30, 25, 30],
    ["Horse", 28, 25, 30],
  ]),
  ...g({ src: WIKI, sub: "wild" }, [
    ["Bald eagle", 25, 20, 30],
  ]),
  ...g({ src: WIKI }, [
    ["Cow", 18, 15, 20],
    ["House cat", 15, 12, 18],
  ]),
  ...g({ src: WIKI, sub: "average" }, [
    ["Dog", 12, 10, 13],
  ]),
  ...g({ src: WIKI, sub: "wild" }, [
    ["Lion", 12, 10, 14],
  ]),
  ...g({ src: WIKI, sub: "pet" }, [
    ["Rabbit", 10, 8, 12],
  ]),
  ...g({ src: WIKI }, [
    ["Chicken", 7, 5, 10],
  ]),
  ...g({ src: WIKI, sub: "pet" }, [
    ["Rat", 2.5, 2, 3],
  ]),
  ...g({ src: WIKI, sub: "Syrian" }, [
    ["Hamster", 2.5, 2, 3],
  ]),
  ...g({ src: WIKI }, [
    ["House mouse", 1.5, 1, 2],
    ["Common octopus", 1.5, 1, 2],
  ]),
  ...g({ src: WIKI, sub: "summer generation" }, [
    ["Monarch butterfly", 0.08, 0.04, 0.12, { show: "2–6 weeks" }],
  ]),
  ...g({ src: WIKI, sub: "in summer" }, [
    ["Worker honeybee", 0.11, 0.08, 0.13, { show: "5–7 weeks" }],
  ]),
  ...g({ src: WIKI, sub: "as an adult" }, [
    ["Mayfly", 0.003, 0.0001, 0.006, { show: "about a day or less" }],
  ]),
  ...g({ src: WIKI }, [
    ['Ocean quahog clam', 400, 300, 507, { sub: 'oldest known: 507', wiki: 'Ocean quahog' }], ['Lake sturgeon', 150, 100, 152],
    ['Human', 73, { sub: 'global life expectancy', wiki: 'Life expectancy' }], ['Saltwater crocodile', 70],
    ['Laysan albatross', 50, 40, 68], ['Hippo', 45, 40, 50], ['Orangutan', 45, 35, 50], ['Bottlenose dolphin', 45, 40, 60],
    ['Dromedary camel', 40, 40, 50], ['Box turtle', 40, 30, 50, { wiki: 'Eastern box turtle' }], ['Gorilla', 37, 35, 40],
    ['Donkey', 30, 25, 40], ['Ball python', 25, 20, 30], ['Giraffe', 25, 20, 25], ['Zebra', 25, 20, 25],
    ['Grizzly bear', 25, 20, 25], ['Polar bear', 25, 15, 30], ['Llama', 20, 15, 25], ['Emperor penguin', 20, 15, 20],
    ['Pig', 17, 15, 20, { wiki: 'Domestic pig' }], ['Goat', 16, 15, 18], ['Chinchilla', 15, 10, 20], ['Leopard gecko', 15, 10, 20],
    ['Tiger', 13, 10, 15, { sub: 'in the wild' }], ['Sheep', 11, 10, 12], ['Ferret', 7, 6, 10], ['Budgerigar', 7, 5, 10],
    ['Guinea pig', 6, 4, 8], ['Hedgehog', 4, 2, 5, { wiki: 'Domesticated hedgehog' }], ['Queen honeybee', 3, 2, 5, { wiki: 'Queen bee' }],
    ['Mosquito', 0.1, 0.04, 0.16, { sub: 'female' }], ['Housefly', 0.06, 0.04, 0.08],
  ]),
  ],
});
