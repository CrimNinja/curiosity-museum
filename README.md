# Curiosity museum

A website of interactive exhibits where you learn by playing. Each room gives you something to touch first and explains it only after you've found something out.

![The lobby: three carved doorways above a kolam](docs/lobby.png)

## Rooms

| Room | You play with | You find out |
| --- | --- | --- |
| **The kolam floor** | One looping line around a grid of dots | Greatest common divisors, and which kolams are truly knots |
| **The cursed dice** | Four dice with no best die, a die that lies, and a forge | Non-transitive odds, the law of large numbers, Bayes' rule |
| **The long string** | A guitar string you can pull, heard at full speed and seen a hundred times slower | Harmonics, fractions as intervals, the missing fundamental |

Each room has five things to find. Finding one stamps your ticket, which is kept only in your own browser.

![A trefoil knot made on the kolam floor](docs/kolam.png)

## Visit

You need [Node](https://nodejs.org) 20 or later. There is nothing to install.

```
npm start      # then open http://localhost:4321
npm test
```

On Windows you can double-click `start.bat`. The site is plain HTML, CSS and JavaScript, so any static host will serve it as it is.

## Build another room

See [docs/adding-a-room.md](docs/adding-a-room.md). A room is one folder and one entry in `js/rooms.js`; the lobby grows a door by itself.

## Notes on the maths

- Kolam lines are traced exactly. For knot names, the line is woven alternately over and under. The number of unavoidable crossings then follows from a theorem proved in 1987, and prime knots up to seven crossings are told apart by crossing number and determinant.
- The dice are Bradley Efron's. Each beats the next with probability 2/3.
- The string is an ideal one, built from 24 harmonics, with higher ones fading faster. A real guitar adds stiffness and a wooden body.

## Licence

MIT. The typeface, Anek Latin, is under the SIL Open Font License (`fonts/OFL.txt`).
