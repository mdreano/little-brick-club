# Little Brick Club

An offline 3D brick-building game. Pick a model, place its pieces, and view it from every angle.

## Play

Open `index.html` in a modern browser. No install, build step or network connection is needed. Progress is saved in the browser's local storage.

## What's inside

- **Building table:** Garden turtle, Coastal lighthouse, Storybook castle and Garden gateway
- **Piece showroom:** the reusable piece library that every model is built from
- **Build showroom:** the finished models side by side

## Development

The whole game lives in `index.html`. The embedded [three.js](https://threejs.org) 0.160.1 library (MIT, notice included in the file) comes first; the game code is the last `<script>` block.

The `catalog` object is the source of truth for pieces: models may only use shapes, sizes and colours defined there.

## Known limitation

Arch openings look open but collide as a solid piece.

---

A personal prototype. Not affiliated with or endorsed by the LEGO Group.
