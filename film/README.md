# WrongBorn videos: "Where will you be born this time?"

One prompt from the app = one finished TikTok video (9:16, 95 to 115 seconds, English), sent in this chat together with its caption.
**Only the story file is new each time.** Voice, captions, cuts, globe, music and film come out of the tools by themselves. Aim: about ten minutes from the prompt to the video. Don't ask anything before it is done.

## Steps

1. **Set up** (once per machine; does nothing if all is there): `bash film/setup.sh`. Start it in the background straight away and write the story meanwhile.
2. **Choose** something real: see "The idea". Read `film/done.md` first. One or two web searches to check it: does it exist, is it called that, what is really done, and does the search term lead people to it?
3. **Write** `film/stories/<name>.js`. Copy the way `film/stories/toraja.js` is built; read that file once, it uses nearly everything there is.
4. `node film/make.js <name> script` counts words and seconds. Then start `node film/make.js <name> voice` in the background (about two minutes).
5. **Look** meanwhile: `node film/make.js <name> sheet` draws every shot into one picture (two seconds). Open it. Fix what is wrong: hands or props that float, faces covered by something or cut off, text that runs over, two shots in a row that look the same, anything important below y 1500 (TikTok's buttons and text are there) or under the caption (y 1130 to 1230). `look 12 13` shows single shots big, at their start, middle and end.
6. Voice done: lines with CHECK show words that were heard wrong. For the place in part 1 a similar spelling is fine (`achham > akam`), a missing one is not. Record these again with `voice 4 7` (their numbers); `hard to understand in the mix` names parts where music or beats cover the voice: take a beat away there. If a word stays wrong, choose another one, or spell a name the way it sounds with `say: { Toraja: 'Toe-rah-jah' }`.
7. `node film/make.js <name> film` makes the film (about a minute). Look at a few pictures from the finished file.
8. **Send** the mp4, then the caption in a code block, and one line with the source. Remind them of TikTok's "AI-generated" switch, because the voice is AI. Then add the story to `film/done.md` and push that and the story file to the main branch, so that no other chat makes it again.

## The idea

Bizarre social situations, cultural differences and phenomena from around the world: things a normal family does somewhere that feel like horror to everybody else, but have a reason. Rented fathers, huts for girls on their period, wooden dolls for dead twins, a dead grandfather in bed. Good ones have
- **one secret** a child could grow up with and not understand,
- something **you can see** (an object, a room, a person) and that comes back again and again in the pictures,
- a sad or loving reason at the bottom of it. It is never "these people are crazy": the people in it love each other,
- a search term of two to five words that shows it at once.

Only what is documented by serious sources. No invented customs, no whole country blamed for what one region or some families do ("some families", "in this part of ..."), nothing that still happens told as if it were everywhere. No sexual content, no gore, nobody's real name. Children may be sad or scared, never shown being hurt.

## The script (260 to 330 words, 50 to 60 shots)

"You", present tense, short plain sentences, spoken by a calm and serious man. The voice says "Where will you be born this time? <Country>, <place>." by itself.

| Part | Share | What happens |
|---|---|---|
| Start | first two shots | Who you are and the thing that is odd, in one sentence: "You're seven, and your grandpa is sick." No introduction. |
| Everyday | 25 % | Small, loving, concrete details. Three or four of them are slightly wrong. Nobody explains anything. |
| Years pass | 10 % | The child grows, the odd thing doesn't change. |
| The question | 20 % | You break a rule or ask. Then the strongest feeling: a scream, a silence. |
| The answer | 15 % | One quiet sentence, said by somebody who loves you. Leave a `pause` after it. |
| What it is | 15 % | How it works here and why, in plain facts, then one last tender or chilling moment. |
| Real | 10 % | "And the creepiest part is that this really exists." (green eyes in the dark), two or three facts. |
| End | last two shots | "See for yourself, just search '...'" It loops back to the globe by itself. |

Write numbers as words. Don't explain feelings, show them. No question to the viewer, no "follow for more". Every story needs its own details, so none of the sentences of an older story except the fixed ones above.

## The story file

```js
module.exports = { at: [lat, lon], country: 'Nepal', place: 'Achham',   // where the needle lands: a point inside the country
  names: ['Sulawesi'], say: {}, voice: 'Thaddeus', rate: 15.4,              // letters per second. names: words the check may hear in another spelling
  caption: 'What if you were born in ...? #geography #horror #storytime #...', search: '...', sources: ['https://...'],
  shots: [ ['Words spoken in this shot,', { cam: 'in', fx: ['knock', .3], pause: .4 }, (s) => { /* the picture */ }], ... ] };
```

- A new shot every 1.5 to 3 seconds: 3 to 9 words each. A sentence can run over several shots.
- `cam`: in, out, left, right, up, down, fast, still. `focus: [x, y]`, `shake: true`, `punch: .4` (jumps closer at that second), `flash: 1`.
- `act` and `beat`: the drama, see below.
- `fx`: `'hit'` or `['knock', seconds after the cut, loudness]` or a list of these. There are bell, clock, creak, crickets, drop, heart, hit, knock, paper, rain, ring (ringing ears), scrape, shutter, sting, thud, type, wail, whisper, whoosh, wind. Cuts without any sound get a whoosh by themselves.
- `pause`: seconds of silence after these words. Only for the two or three biggest moments (.4 to .8).

### The drama: too much is right

They want these videos **overdramatic**. Two things in the options do it, in picture and sound at once:

- `act: 'dread'` changes the mood from this shot on: its own music, light, fog and camera speed. **calm** (only the eerie music; the everyday part), **dread** (a heart and creeping strings; something is wrong), **panic** (racing strings and war drums; only for the three or four shots around the scream), **sorrow** (a broken music box and a choir; the loving answer, the goodbye), **truth** (giant steps and a choir; from "the creepiest part" to the end). Five to eight changes in a video.
- `beat: ['doom', 'sick']` hits **on a word** (or on seconds after the cut: `['shock', .1]`; several: `[['heart', 0], ['whisper', .2]]`). `s.beat` is its time in the drawing, for things that change with it: `s.after(s.beat)`.

| Beat | Picture | Sound | For |
|---|---|---|---|
| `doom` | black moment, flash, black bars, darkness closes in | music stops, deep brass and a boom | the terrible word: "sick", "died" |
| `shock` | white and red flash, zoom, shaking, torn colours, red caption | string stab and boom | something jumps at you |
| `panic` | the whole shot shakes in red, yellow caption | scraping, stab | the scream, once |
| `thunder` | lightning | thunder | outside, or the light goes out |
| `heart` | red pulse at the edges | heartbeat through the whole shot | coming closer, waiting |
| `whisper` | darkness creeps in | voices | touching what one must not touch |
| `sad` | slow, blue | wailing voice, the last word echoes | the loving, terrible sentence |
| `glitch` | the picture tears | electric noise | numbers and facts nobody believes |

About every second or third shot has a beat, 20 to 28 in a video: the first one in the second shot already. Never the same one twice in a row, and before the biggest `doom` two quiet shots, so that it can hit. Full-screen flashes never come more than three times a second (dangerous for people with epilepsy); keep it that way if you change `drama.js`.

### Drawing: `(s) => { ... }`, 1080 x 1920, called 15 times a second

Time: `s.t` seconds since the cut, `s.d` length, `s.p` 0 to 1. **Something has to move or change in every shot**, the way paper puppets do: they snap from pose to pose.
`s.key([[0, a], [.4, b]])` jumps from one value to the next · `s.to(a, b, from, till)` glides · `s.pop(t)` grows into view · `s.after(t)` · `s.swap(rate)` 0/1 in turn, for talking mouths and steps · `s.sway(size, speed)` · `s.shiver(size)` · `s.blink()`

People: `const mom = { id: 'mom', skin: 'grey', hair: 'pulled', bun: 1, woman: 1, top: 'shawl', topColor: '#6a6f5f' }`. Everybody has grey skin; **only the uncanny thing or person has colour**, and "you" a patterned shirt, so one always finds you.
- skin: grey, pale, tan, olive, brown, dark, wood, shadow · hair: short, parted, buzz, bangs, bob, long, pulled, spiky, curly, afro, receding, bald · hairColor: black, brown, dark, grey, white, red, blond · bun, braids, tail, clip, flowers · wear: veil, hijab, wrap, cap, straw, fur (wearColor, trim) · kid, woman, old · beard (1 or 'long'), stubble, moustache, glasses, bindi, nose, earrings, necklace, marks, freckles · top: tee, dress, robe, suit, shirt, uniform, coat, turtle, hoodie, shawl (topColor, sleeve, tie) · pattern: [rings, flowers, diamonds, stripes, checks or dots, colour, colour] · bottom: pants, skirt, long (legColor, skirt, shoe, belt)
- `s.bust(who, { x: 540, y: 700, s: 1, eyes, look: [x, y], brows, mouth, turn, tilt, lean, tears, sweat, lines, hands: [...] })`: head and shoulders. s 1 fills the width, .6 fits two or three people. `s.back(who, {...})` from behind.
- `s.body(who, { x, y, s, pose, L: [x, y], R: [x, y], step, flip, back, ...face })`: whole figure, x and y are the ground between the feet, s 1.2 to 1.5 for one person. Poses: stand, hips, up, hug, pray, face, reach, walk, sit, kneel, point, carry. L and R put the hands elsewhere.
- `s.arm(who, { from: [x, y], to: [x, y], pose: open|flat|fist|grip|point, s, r })`: an arm that reaches in from the edge. The best way to show somebody doing something.
- eyes: open, wide, half, tired, angry, narrow, sad, closed, crying, slit (green, only for "the creepiest part") · brows: calm, up, worried, angry, sad, one · mouth: calm, smile, kind, sad, tight, grin, creepy, grit, open, scream, o, talk, none

Places: `s.room({ wall, boards, floor, stone, shoji, window: {x,y,w,h,time}, door: {x,y,w,h,open} })`, `s.sky({ time: day|dusk|grey|night|snow, moon, sun, clouds, stars, birds })`, `s.ground(y, colour)`, `s.mountains(y, colour, { round, snow })`, `s.hills(y, colour, { terraces })`, `s.skyline(y, { time })`, `s.wires(y)`, `s.forest()`, `s.tree(x, y, s, { kind: round|palm|pine|bare })`, `s.house(x, y, { w, h, kind: gable|long|flat|hut, wall, base, roof, stone, lit, floors })`, `s.boatHouse(x, y, s)`, `s.table(y)`, `s.tabletop()` (seen from above), `s.plain(colour)`, `s.stones(x, y, w, h)`, `s.planks(...)`, `s.window(...)`, `s.door(...)`, `s.path(y)`, `s.lantern(x, y)`, `s.sign(x, y, w, h, colour, text)`, `s.rain()`, `s.snow()`, `s.dark(.4)`, `s.burst(x, y, r1, r2)` (shock lines). Rooms are dark green or brown and almost empty.

Things, all `(x, y, size, options)` around their middle: paper, calendar, photo, frame, phone, search, keyboard, bowl, plate, cup, bottle, cake, candle, clock, watch, money, box, suitcase, _key, book, doll, bed, chair, coffin, grave, car, boat, bell, shoes, shoePair, mask, tally, flower, pot, speech, arrow, cross, cow, cat, feet, fly, cigarette, smoke, pulse. Their options are in `props.js`; look there only for what you use.

Anything else: draw it with `s.I.shape(s.g, [[x, y], [x, y, 1], ...], { fill, w: 10, inside: (g) => ... })`, a curve through the points with an ink outline; `1` makes a corner, `soft: false` makes all of them corners. `s.I.oval`, `s.I.box`, `s.I.stroke`, `s.I.tone` (no outline), `s.text(words, x, y, size)`. Something useful for later stories belongs in `props.js` or `places.js`, with one word added to the lists here. Every story should bring one or two things of its own country: a house, a cloth, a dish.

## What makes it look right

One clear thing per shot, big. Change the size all the time: face, whole figure, hand, object. Ink outlines, flat colours, one shadow side. Grey-green and brown; red, yellow or white only where one should look. Faces mostly blank; the more terrible the sentence, the calmer the picture. Rough and simple beats detailed.
