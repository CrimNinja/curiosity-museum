# Adding a room

A room is one folder in `rooms/`. There is no build step and nothing to install.

1. **Copy the nearest room.** `rooms/strings/` is a good start for anything drawn on a canvas, `rooms/kolam/` for anything drawn in SVG.
2. **Put the ideas in their own file.** Each room keeps its maths or physics in a plain module (`kolam.js`, `dice.js`, `string.js`) that never touches the page, so it can be tested. `room.js` does the drawing and listening.
3. **Hang it in `js/rooms.js`.** One entry gives you the lobby doorway, the link in the sign, the "next room" link and a row of stamps. `door()` returns a small SVG picture on a 200 x 280 canvas.
4. **Write the quests** in `room.js` and call `win('quest-id')` when the visitor does the thing. List the same ids, in the same order, in `js/rooms.js`.
5. **Run `npm test`.** It checks that the folder, registry and stamps agree.

## What makes it a room and not a lesson

- **Play first.** The visitor can touch something within a second of arriving. The introduction is two or three sentences and says what to do.
- **The explanation is a reward.** A quest's `why` appears only once it has been found. If someone is stuck, `hint` nudges without telling.
- **Let the surprise do the teaching.** Each room rests on one thing that shouldn't be true: the best die that doesn't exist, the note that isn't there.
- **Be honest.** If the page simplifies something, say how. Compute answers; don't fake them.
- **End away from the screen.** Every room closes with something to try with real objects and a question to ask aloud.

## Checks before opening the doors

- It works at 360px wide, by touch and by keyboard.
- Movement stops when the device asks for reduced motion.
- Colour is never the only way to tell two things apart when it matters.
