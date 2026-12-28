import { category, g, WIKI, fmtYear } from '../facts';

export default category({
  id: "released",
  family: "year",
  rule: "Oldest at the bottom",
  short: "oldest",
  question: "Which came out first?",
  pick: "low",
  scale: "linear",
  tol: 0,
  fmt: fmtYear,
  items: [
  ...g({ src: WIKI, sub: "game", tag: "game" }, [
    ["Pong", 1972],
    ["Space Invaders", 1978],
    ["Pac-Man", 1980],
    ["Tetris", 1984],
    ["Super Mario Bros.", 1985],
  ]),
  ...g({ src: WIKI, sub: "first game", tag: "game" }, [
    ["The Legend of Zelda", 1986],
    ["Sonic the Hedgehog", 1991],
  ]),
  ...g({ src: WIKI, sub: "game", tag: "game" }, [
    ["Street Fighter II", 1991],
  ]),
  ...g({ src: WIKI, sub: "original", tag: "game" }, [
    ["Doom", 1993],
  ]),
  ...g({ src: WIKI, sub: "first Pokémon games", tag: "game" }, [
    ["Pokémon Red & Green", 1996],
  ]),
  ...g({ src: WIKI, sub: "the first one", tag: "game" }, [
    ["Grand Theft Auto", 1997],
  ]),
  ...g({ src: WIKI, sub: "game", tag: "game" }, [
    ["Half-Life", 1998],
  ]),
  ...g({ src: WIKI, sub: "original", tag: "game" }, [
    ["Counter-Strike", 1999, 1999, 2000],
  ]),
  ...g({ src: WIKI, sub: "first game", tag: "game" }, [
    ["The Sims", 2000],
  ]),
  ...g({ src: WIKI, sub: "game", tag: "game" }, [
    ["Halo: Combat Evolved", 2001],
  ]),
  ...g({ src: WIKI, sub: "the first one", tag: "game" }, [
    ["Call of Duty", 2003],
  ]),
  ...g({ src: WIKI, sub: "game", tag: "game" }, [
    ["World of Warcraft", 2004],
  ]),
  ...g({ src: WIKI, sub: "platform", tag: "game" }, [
    ["Roblox", 2006, 2004, 2006, { show: "2006 (beta 2004)" }],
  ]),
  ...g({ src: WIKI, sub: "game", tag: "game" }, [
    ["Wii Sports", 2006],
    ["Portal", 2007],
    ["Minecraft", 2009, 2009, 2011, { show: "2009 (full 2011)" }],
    ["League of Legends", 2009],
    ["Angry Birds", 2009],
    ["Terraria", 2011],
    ["Candy Crush Saga", 2012],
    ["Subway Surfers", 2012],
    ["Clash of Clans", 2012],
    ["GTA V", 2013],
    ["Flappy Bird", 2013],
    ["Geometry Dash", 2013],
    ["Rocket League", 2015],
    ["Undertale", 2015],
  ]),
  ...g({ src: WIKI, sub: "the first one", tag: "game" }, [
    ["Overwatch", 2016],
  ]),
  ...g({ src: WIKI, sub: "game", tag: "game" }, [
    ["Pokémon GO", 2016],
    ["Stardew Valley", 2016],
    ["Fortnite", 2017],
    ["Hollow Knight", 2017],
    ["Among Us", 2018],
    ["Apex Legends", 2019],
    ["Fall Guys", 2020],
    ["Valorant", 2020],
    ["Genshin Impact", 2020],
    ["Elden Ring", 2022],
    ["Palworld", 2024],
  ]),
  ...g({ src: WIKI, sub: "console", tag: "console" }, [
    ["NES / Famicom", 1983, 1983, 1985, { show: "1983 (Japan)" }],
    ["Game Boy", 1989],
  ]),
  ...g({ src: WIKI, sub: "the first one", tag: "console" }, [
    ["PlayStation", 1994, 1994, 1995, { show: "1994 (Japan)" }],
  ]),
  ...g({ src: WIKI, sub: "console", tag: "console" }, [
    ["Nintendo 64", 1996],
    ["PlayStation 2", 2000],
  ]),
  ...g({ src: WIKI, sub: "the first one", tag: "console" }, [
    ["Xbox", 2001],
  ]),
  ...g({ src: WIKI, sub: "console", tag: "console" }, [
    ["Nintendo DS", 2004],
    ["Xbox 360", 2005],
    ["Wii", 2006],
    ["PlayStation 3", 2006],
  ]),
  ...g({ src: WIKI, sub: "the first one", tag: "device" }, [
    ["iPhone", 2007],
    ["iPad", 2010],
  ]),
  ...g({ src: WIKI, sub: "console", tag: "console" }, [
    ["PlayStation 4", 2013],
  ]),
  ...g({ src: WIKI, sub: "the first one", tag: "device" }, [
    ["Apple Watch", 2015],
  ]),
  ...g({ src: WIKI, sub: "the first ones", tag: "device" }, [
    ["AirPods", 2016],
  ]),
  ...g({ src: WIKI, sub: "console", tag: "console" }, [
    ["Nintendo Switch", 2017],
    ["PlayStation 5", 2020],
  ]),
  ...g({ src: WIKI, sub: "handheld", tag: "console" }, [
    ["Steam Deck", 2022],
  ]),
  ...g({ src: WIKI, sub: "website", tag: "app" }, [
    ["Amazon", 1995, 1994, 1995],
    ["eBay", 1995],
  ]),
  ...g({ src: WIKI, sub: "search engine", tag: "app" }, [
    ["Google", 1998],
  ]),
  ...g({ src: WIKI, sub: "website", tag: "app" }, [
    ["Wikipedia", 2001],
  ]),
  ...g({ src: WIKI, sub: "app", tag: "app" }, [
    ["Skype", 2003],
  ]),
  ...g({ src: WIKI, sub: "game store", tag: "app" }, [
    ["Steam", 2003],
  ]),
  ...g({ src: WIKI, sub: "website", tag: "app" }, [
    ["Facebook", 2004],
  ]),
  ...g({ src: WIKI, sub: "email", tag: "app" }, [
    ["Gmail", 2004],
  ]),
  ...g({ src: WIKI, sub: "website", tag: "app" }, [
    ["YouTube", 2005],
    ["Reddit", 2005],
  ]),
  ...g({ src: WIKI, sub: "now X", tag: "app" }, [
    ["Twitter", 2006],
  ]),
  ...g({ src: WIKI, sub: "app", tag: "app" }, [
    ["Spotify", 2008],
  ]),
  ...g({ src: WIKI, sub: "browser", tag: "app" }, [
    ["Google Chrome", 2008],
  ]),
  ...g({ src: WIKI, sub: "app", tag: "app" }, [
    ["WhatsApp", 2009],
    ["Instagram", 2010],
    ["Snapchat", 2011],
  ]),
  ...g({ src: WIKI, sub: "website", tag: "app" }, [
    ["Twitch", 2011],
  ]),
  ...g({ src: WIKI, sub: "app", tag: "app" }, [
    ["Discord", 2015],
    ["TikTok", 2016, 2016, 2017, { show: "2016 (as Douyin)" }],
    ["BeReal", 2020],
  ]),
  ...g({ src: WIKI, sub: "chatbot", tag: "app" }, [
    ["ChatGPT", 2022],
  ]),
  ...g({ src: WIKI, sub: "app", tag: "app" }, [
    ["Threads", 2023],
  ]),
  ...g({ src: WIKI, sub: "music sharing", tag: "app" }, [
    ["Napster", 1999],
  ]),
  ...g({ src: WIKI, sub: "app", tag: "app" }, [
    ["iTunes", 2001],
  ]),
  ...g({ src: WIKI, sub: "website", tag: "app" }, [
    ["MySpace", 2003],
    ["LinkedIn", 2003],
  ]),
  ...g({ src: WIKI, sub: "browser", tag: "app" }, [
    ["Firefox", 2004],
  ]),
  ...g({ src: WIKI, sub: "app", tag: "app" }, [
    ["Google Maps", 2005],
  ]),
  ...g({ src: WIKI, sub: "website", tag: "app" }, [
    ["Tumblr", 2007],
  ]),
  ...g({ src: WIKI, sub: "not the DVD service", tag: "app" }, [
    ["Netflix streaming", 2007],
  ]),
  ...g({ src: WIKI, sub: "Apple", tag: "app" }, [
    ["App Store", 2008],
  ]),
  ...g({ src: WIKI, sub: "website", tag: "app" }, [
    ["Airbnb", 2008],
    ["Pinterest", 2010],
  ]),
  ...g({ src: WIKI, sub: "app", tag: "app" }, [
    ["Telegram", 2013],
  ]),
  ...g({ src: WIKI, sub: "6-second videos", tag: "app" }, [
    ["Vine", 2013],
  ]),
  ...g({ src: WIKI, sub: "video calls", tag: "app" }, [
    ["Zoom", 2013],
  ]),
  ...g({ src: WIKI, sub: "app", tag: "app" }, [
    ["Musical.ly", 2014],
  ]),
  ...g({ src: WIKI, sub: "web game", tag: "app" }, [
    ["Wordle", 2021],
  ]),
  ...g({ src: WIKI, sub: 'game', tag: 'game' }, [
    ['Asteroids', 1979, { wiki: 'Asteroids (video game)' }], ['Donkey Kong', 1981, { wiki: 'Donkey Kong (1981 video game)' }],
    ['Frogger', 1981], ['Super Mario Kart', 1992], ['Mortal Kombat', 1992, { wiki: 'Mortal Kombat (1992 video game)' }],
    ['Myst', 1993], ['FIFA International Soccer', 1993, { sub: 'first FIFA game' }], ['Need for Speed', 1994, { sub: 'first game', wiki: 'The Need for Speed' }],
    ['Crash Bandicoot', 1996, { wiki: 'Crash Bandicoot (video game)' }], ['Super Mario 64', 1996],
    ['GoldenEye 007', 1997, { wiki: 'GoldenEye 007 (1997 video game)' }], ['Final Fantasy VII', 1997],
    ['Metal Gear Solid', 1998, { wiki: 'Metal Gear Solid (1998 video game)' }], ['Ocarina of Time', 1998, { wiki: 'The Legend of Zelda: Ocarina of Time' }],
    ['StarCraft', 1998, { wiki: 'StarCraft (video game)' }], ['Spyro the Dragon', 1998, { wiki: 'Spyro the Dragon (video game)' }],
    ['RuneScape', 2001], ['Animal Crossing', 2001, { sub: 'first game', wiki: 'Animal Crossing (video game)' }],
    ['Guitar Hero', 2005, { wiki: 'Guitar Hero (video game)' }], ['Gears of War', 2006, { wiki: 'Gears of War (video game)' }],
    ['BioShock', 2007], ['Mass Effect', 2007, { wiki: 'Mass Effect (video game)' }], ['Assassin\'s Creed', 2007, { wiki: 'Assassin\'s Creed (video game)' }],
    ['Left 4 Dead', 2008], ['Spore', 2008, { wiki: 'Spore (2008 video game)' }], ['Plants vs. Zombies', 2009, { wiki: 'Plants vs. Zombies (video game)' }],
    ['Doodle Jump', 2009], ['Fruit Ninja', 2010], ['Cut the Rope', 2010, { wiki: 'Cut the Rope (video game)' }], ['Temple Run', 2011],
    ['Skyrim', 2011, { wiki: 'The Elder Scrolls V: Skyrim' }], ['Dark Souls', 2011, { wiki: 'Dark Souls (video game)' }],
    ['Journey', 2012, { wiki: 'Journey (2012 video game)' }], ['Dota 2', 2013], ['The Last of Us', 2013],
    ['Hearthstone', 2014, { wiki: 'Hearthstone (video game)' }], ['Crossy Road', 2014], ['Destiny', 2014, { wiki: 'Destiny (video game)' }],
    ['Splatoon', 2015, { wiki: 'Splatoon (video game)' }], ['The Witcher 3', 2015, { wiki: 'The Witcher 3: Wild Hunt' }],
    ['Agar.io', 2015], ['Rainbow Six Siege', 2015, { wiki: 'Tom Clancy\'s Rainbow Six Siege' }], ['Clash Royale', 2016],
    ['Slither.io', 2016], ['Breath of the Wild', 2017, { wiki: 'The Legend of Zelda: Breath of the Wild' }], ['Cuphead', 2017],
    ['PUBG', 2017, { wiki: 'PUBG: Battlegrounds' }], ['Celeste', 2018, { wiki: 'Celeste (video game)' }], ['Brawl Stars', 2018],
    ['Red Dead Redemption 2', 2018], ['Animal Crossing: New Horizons', 2020], ['Hades', 2020, { wiki: 'Hades (video game)' }],
    ['Cyberpunk 2077', 2020], ['It Takes Two', 2021, { wiki: 'It Takes Two (video game)' }], ['Hogwarts Legacy', 2023],
    ['Baldur\'s Gate 3', 2023], ['Tears of the Kingdom', 2023, { wiki: 'The Legend of Zelda: Tears of the Kingdom' }],
    ['Lethal Company', 2023], ['Helldivers 2', 2024], ['Balatro', 2024], ['Black Myth: Wukong', 2024],
  ]),
  ...g({ src: WIKI, sub: 'console', tag: 'console' }, [
    ['Atari 2600', 1977], ['Sega Mega Drive', 1988, 1988, 1989, { sub: 'Genesis' }], ['Virtual Boy', 1995],
    ['Game Boy Color', 1998], ['Dreamcast', 1998], ['Game Boy Advance', 2001], ['GameCube', 2001],
    ['PSP', 2004, { wiki: 'PlayStation Portable' }], ['Nintendo 3DS', 2011], ['PS Vita', 2011, { wiki: 'PlayStation Vita' }],
    ['Wii U', 2012], ['Xbox One', 2013], ['Oculus Rift', 2016, { sub: 'VR headset' }], ['Xbox Series X', 2020, { wiki: 'Xbox Series X and Series S' }],
    ['Meta Quest 2', 2020, { sub: 'VR headset', wiki: 'Quest 2' }], ['Nintendo Switch 2', 2025],
  ]),
  ],
});
