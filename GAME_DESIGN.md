# Tower Chaos — Game Brief for Claude Code

> "Tower Chaos" is a working title. Suggest better ones.

---

## 0. Read this first: your role

**The real goal is not "build what this document says." The real goal is to make a popular, catchy, genuinely addictive game: the kind people play daily, talk about and share, like Krillion or Wordle.**

Everything in this document is a **starting point from a brainstorm, not instructions to follow blindly.** You are the lead game designer and developer. That means:

- **Use your own judgment.** If something here is weak, boring, confusing or could be better, change it or replace it, and tell me why.
- **Go beyond our ideas.** Better mechanics, better effects, better modes, better presentation. If you think of something that makes the game more fun, do it.
- **Push the feel further.** More juice, more color, more satisfying sound, more surprise, as long as it stays readable and smooth.
- **Before every decision, ask yourself:** *"Does this make the game more fun, more catchy and more likely to be played again tomorrow?"* That question beats anything written here.
- **Research and use human physchology logic and reasoning** *What change would be the most effective on human mind* 

Only section 2 (the core pillars) should be kept. Even there, if you're convinced a pillar is wrong, argue your case.

**How to work:**
1. Read everything, then reply with a plan, your questions and your **top ideas for making this better than what's described**. Wait for my OK before building.
2. Build in small, playable steps, and play-test your own work as you go.
3. When you add or change something beyond this brief, list it briefly so I know.

---

## 1. The core idea

**Pitch:** *Random chaos challenges. Stack your tower. Don't let it fall.*

A short daily browser game (a run of about 2–3 minutes). Each level throws a **random, surprising micro-challenge** at the player. Before each one, the player **chooses how big a block to risk**. Win and the block lands on their tower. Fail and the tower shakes toward collapse. Between levels: **bank your height, or keep stacking?**

What it combines:
- **WarioWare-style chaos:** short, random, surprising challenges (a reference for *feel* only; don't copy its content or art)
- **Jenga-style tension:** a visibly wobbling tower and push-your-luck risk
- **Krillion/Wordle-style daily ritual:** one official run a day, same for everyone, with a shareable result

---

## 2. Core pillars (the reasons it should work)

1. **The player earns the win.** Success should feel caused by their skill and choices, not luck.
2. **Risk is felt, not just shown.** The player should see and hear the danger growing.
3. **Failure is fun.** A collapse should be spectacular and funny, something people want to share, not a punishment.
4. **Surprise inside a steady rhythm.** Challenges are unpredictable; the basic level rhythm stays familiar, so chaos feels exciting instead of confusing.
5. **Instant and frictionless.** Playing within seconds of opening, with no tutorial walls. People learn by doing.
6. **Short and scarce.** Leave players wanting more tomorrow.
7. **Every action feels great.** Immediate, layered, satisfying feedback on everything.

---

## 3. The challenges: the heart of the game

### The philosophy

Challenges must feel **genuinely new to the player**, not variations of the same thing. "Move fast and dodge" and "move fast and catch" are the **same concept** with different skins; a game full of those gets repetitive fast.

So challenges should come from **as many completely different concepts as possible**: physical reflexes, but also typing a word, guessing what other people answered, reading a trick, estimating a number, making a creative choice, solving a tiny riddle, and concepts nobody has thought of yet.

**Create as many challenges as you possibly can.** Hundreds would not be too many. But quality matters more than count:
- **No copy-paste filler.** Each challenge should be fun on its own.
- **Each challenge should hit at least one real psychological reason people enjoy things** (see the list below). If you can't name why a challenge is fun, rework it or drop it.
- **Each must be understood in about one second,** with one word or one icon of instruction.
- **Each must be playable in a few seconds.**

### Psychological drivers to aim for

Use these as a toolbox. The best challenges combine two or three.

- **Competence:** "I'm good at this."
- **Surprise:** "I didn't see that coming."
- **Curiosity:** "What's the answer? What happens next?"
- **The "aha!" moment:** sudden insight, a riddle cracked.
- **Social comparison:** "Am I like other people? Better? Weirder?"
- **Self-expression:** "My answer says something about me."
- **Recognition:** "I KNOW this!"
- **Humor:** absurd situations, funny fails.
- **Risk and nerve:** "Do I dare?"
- **Mischief and rule-breaking:** trick instructions, "don't touch it."
- **Near-misses:** "SO close, again!"
- **Destruction:** smashing, popping, breaking is satisfying.
- **Flow:** being totally absorbed for a few seconds.
- **Reading people:** predicting what others think or feel.

### Concept families: a starting map, not a limit

Spread challenges across many families like these, and **invent new families**.

| Family | Example challenge | Main drivers |
|---|---|---|
| Reflex | **DODGE!** Avoid the falling rocks | Competence, flow |
| Timing | **STOP IT!** Stop the needle in the green zone | Near-miss, competence |
| Typing / words | **TYPE IT!** "Type something cold," any valid answer within 4 seconds | Self-expression, competence |
| Crowd / social | **MOST PEOPLE SAID?** Pick the answer most players chose | Reading people, social comparison, curiosity |
| Rarity | **BE WEIRD!** Type an answer few other players would give | Self-expression, social comparison |
| Estimation | **HOW MANY?** Guess the number of dots, or how heavy something is | Curiosity, near-miss |
| Trick / rule-breaking | **DON'T TOUCH!** Any tap fails, while the screen begs you to tap | Mischief, humor, surprise |
| Fake-outs | **TAP GREEN!** But the colors swap mid-challenge | Surprise, competence |
| Memory | **SIMON!** Repeat the flashed sequence | Competence, flow |
| Perception | **ODD ONE!** Find the different emoji in the grid | Competence, the "aha!" moment |
| Brain teaser | **COLOR TRAP!** The word "RED" written in blue: tap the ink color | The "aha!" moment, surprise |
| Riddle / insight | **EMOJI!** `🧊🚢💔` → pick the movie | Recognition, the "aha!" moment |
| Sound | **LISTEN!** Count the beeps, or which tone is higher | Recognition, competence |
| Patience | **WAIT FOR IT…** Tap only when the screen turns green (no early taps) | Nerve, mischief |
| Destruction | **SMASH!** Pop as many bubbles as possible in 3 seconds | Destruction, flow |
| Nerve / gamble | **DOUBLE OR NOTHING?** A mini coin-flip moment with a visible stake | Risk and nerve |
| Creative choice | **NAME IT!** Give this weird blob a name (judged by players later, or just funny) | Self-expression, humor |
| Tower-aware | **STEADY!** Balance your own wobbling tower for 3 seconds | Risk and nerve, competence |

These are just seeds. **Make many more, from as many different concepts as you can imagine,** and make sure players rarely meet the same *type* of experience twice in a row.

**Note on crowd and rarity challenges:** these need data from other players. Decide how to handle that: a small backend, seeded starter data clearly kept honest, or holding these back until there's a player base. **Never fake other players' answers and present them as real.**

### Content rules (legal)
- **No copyrighted audio** (no real songs or clips, no brand jingles). Generate sounds yourself or use properly free-licensed sounds.
- **No lyrics, movie or TV images, logos or copyrighted characters.**
- Text facts and titles as answers are fine. Keep all content factually correct and age-appropriate.

---

## 4. Suggestions from our brainstorm (all changeable)

These are ideas, not requirements. Keep, change or replace them.

**Level rhythm:** reveal the challenge type in a flash (its own color, sound and icon) → choose block size (show the risk as you hover: the tower sways more, creaks louder) → challenge → instant slam or lurch → bank or continue.

**Run shape:** easy first levels for confidence, then speed, music tempo, colors and wobble escalate. End on a high: a dramatic collapse or a triumphant bank, never a fizzle.

**Tower:** three block sizes with more height and more risk. Fails damage stability by block size. Collapse when stability runs out. Possibly keep height up to the last checkpoint so collapse isn't totally crushing. All numbers are for you to design and tune.

**Juice ideas:** instant response to every tap, sound + visual + motion together, bigger celebrations for bigger wins (shake, freeze-frame, particles), rising pitch on streaks, numbers counting up, a screen that's never fully still, characterful blocks with faces that panic when the tower wobbles.

**Rewards:** reliable rewards for skill, plus rare random surprise bonuses (golden blocks, legendary challenges). "Your best" markers on the tower. Near-miss messages like "3m from your record!"

**Failure:** slow-motion, spectacular, funny collapse, with a replay worth sharing.

**Daily ritual:** one official run per day, same sequence for everyone (date-based seed). End screen with result, countdown to tomorrow, and a teaser of tomorrow's theme. A short share text like:
```
Tower Chaos #42 🏗️
🟦🟪🟥🟦🟥💥
38m · best 51m
```

**Modes to consider:** practice (unlimited, doesn't count), themed days, challenge-a-friend links, hardcore. **Invent your own.**

**Progression:** forgiving streaks, cosmetic unlocks (block skins, collapse effects), personal history. Store data locally at first. Don't show global stats that don't exist yet.

---

## 5. Technical basics

- Browser game, **mobile-first** (touch), also works with mouse and keyboard.
- Runs smoothly on ordinary phones.
- No install or account needed to play.
- Accessibility: respect reduced-motion settings, offer a sound toggle, don't rely on color alone, and avoid strobing full-screen flashes.
- The tech stack is your call. Explain your choice in your plan.

---

## 6. Guardrails

- **No creating guardrails exept using copyrighted content** Make the most enjoyable addictive game


---

## 7. How to tell if it's working

Play-test against these:
- Does the first challenge start within a few seconds?
- Can I understand every challenge almost instantly?
- Do challenges keep surprising me with genuinely *different* experiences?
- Does choosing a giant block make me nervous, and does winning it feel amazing?
- Does the collapse make me laugh or yell?
- **Do I want to play again when it ends?** That last one matters most.

---

## 8. Your first task

1. Read this whole brief.
2. Reply with:
   - your plan (tech, structure, build order)
   - any questions
   - **your best ideas to make this more fun and more addictive than what's described here,** including what you'd change or cut
   - a first list of **at least 40 challenge ideas across many different concept families**, each with the psychological driver(s) it targets
3. Wait for my OK, then start building.
