# Little Brick Club

An offline 3D brick-building game. Pick a model, place its pieces, and view it from every angle.

## Play

Play online, including on your phone: https://mdreano.github.io/little-brick-club/

Or open `index.html` in a modern browser. No install, build step or network connection is needed. Progress is saved in the browser's local storage.

## What's inside

- **Building table:** Garden turtle, Coastal lighthouse, Storybook castle and Garden gateway
- **Piece showroom:** the reusable piece library, including the construction mode parts
- **Build showroom:** the finished models side by side
- **Construction mode:** large models built section by section with step-by-step instructions, then assembled. Most have a part that lifts off:
  - an underground silo cut open (852 pieces)
  - a mounted knight (746)
  - a timber-framed cottage with a furnished interior (923)
  - a T. rex (1,525)
  - a sixties roadster with an engine under the bonnet (649)
  - the sunken temple of Atlantis (539)
  - a pirate galleon that rocks on its sea (430)
  - a Space Shuttle orbiter with opening cargo bay doors (562)

  Turn on **Build it yourself** to place each step's pieces: pick a piece from the rack under the 3D view, then tap its orange outline on the model.

## Development

- `index.html`: the game. The embedded [three.js](https://threejs.org) 0.160.1 library (MIT, notice included in the file) comes first; the game code is the last `<script>` block.
- `bricks.js`, `palette.js`: the brick shapes and colours shared by the construction models.
- `sculpt.js`: turns simple 3D shapes into interlocking bricks, plates, tiles and slopes.
- `silo.js`, `knight.js`, `house.js`, `dinosaur.js`, `car.js`, `atlantis.js`, `galleon.js`, `shuttle.js`: one file per model (parts, sections and assembly order). The shuttle is proportioned from the public Historic American Engineering Record drawings (HAER TX-116-A) of orbiter Discovery.
- `construction.js`: Construction mode.
- `check.js`: run `node check.js` after changing a model. It rejects overlapping parts and parts that nothing holds.
- `preview.js`: `node preview.js car.js car.png` renders a model to an image.

The `catalog` object is the source of truth for Building table models, which may only use shapes, sizes and colours defined there. Construction models define their own parts.

## Known limitation

Arch openings look open but collide as a solid piece.

---

A personal prototype. Not affiliated with or endorsed by the LEGO Group.
