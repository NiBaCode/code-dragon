# Code Dragon

**One dragon, ten worlds. Every frame is code.**

<p align="center"><img src="docs/fly/flight.webp" width="300" alt="The dragon keeps flying while the world around it changes ten times"></p>

<table>
  <tr>
    <td align="center"><img src="docs/fly/neon.jpg" width="160" alt="The dragon in the neon world"><br><b>Neon</b></td>
    <td align="center"><img src="docs/fly/paper.jpg" width="160" alt="The dragon in the paper world"><br><b>Paper</b></td>
    <td align="center"><img src="docs/fly/porcelain.jpg" width="160" alt="The dragon in the porcelain world"><br><b>Porcelain</b></td>
    <td align="center"><img src="docs/fly/balloons.jpg" width="160" alt="The dragon in the balloons world"><br><b>Balloons</b></td>
    <td align="center"><img src="docs/fly/lava.jpg" width="160" alt="The dragon in the lava world"><br><b>Lava</b></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/fly/ice.jpg" width="160" alt="The dragon in the ice world"><br><b>Ice</b></td>
    <td align="center"><img src="docs/fly/flowers.jpg" width="160" alt="The dragon in the flowers world"><br><b>Flowers</b></td>
    <td align="center"><img src="docs/fly/stardust.jpg" width="160" alt="The dragon in the stardust world"><br><b>Stardust</b></td>
    <td align="center"><img src="docs/fly/graffiti.jpg" width="160" alt="The dragon in the graffiti world"><br><b>Graffiti</b></td>
    <td align="center"><img src="docs/fly/tv.jpg" width="160" alt="The dragon in the tv wall world"><br><b>TV wall</b></td>
  </tr>
</table>

A free skill for [Claude Code](https://claude.com/claude-code) with the dragon from [my reels](https://www.instagram.com/thenotorious.rgb): render it, change it, and make your own. It is all three.js running in your own Chrome. No AI video, no Blender, no downloaded models.

## Install

```bash
git clone https://github.com/NiBaCode/code-dragon ~/.claude/skills/code-dragon
```

On Windows run it in Git Bash. No git? Click **Code → Download ZIP**, rename the folder to `code-dragon` and move it into `.claude/skills` in your user folder.

Then open a new Claude Code session in your project folder.

## Ask for it

> Use code-dragon. Render the endless flight in the lava world, 5 seconds.

> Use code-dragon. Fly through ice, lava and flowers, 2 seconds each, in one video.

> Use code-dragon. Render the graffiti film in slow motion.

> Use code-dragon. Make the paper dragon blue and gold, on a night sea.

> Use code-dragon. Make the neon dragon green, 5 seconds.

Claude shows you test frames first, fixes what looks weak, then renders the mp4 (1080 x 1920).

## You need

- [Node.js](https://nodejs.org) 20 or newer
- Google Chrome
- [ffmpeg](https://ffmpeg.org): Windows `winget install ffmpeg`, Mac `brew install ffmpeg`
- a graphics card. Laptop cards are fine

Tested on Windows 11 with an RTX 4050 laptop card: about 5 minutes for the 5 second neon dragon. Mac and Linux should work, but I have not tested them.

## What is inside

**The endless flight** (`fly-…`): ten worlds. The dragon flies at the same spot while the world scrolls behind it. All ten share the same motion, so you can cut from one world to another and the dragon never jumps. Any length works.

**The six films**: 5 seconds each, with a start, a roar and an end. `--slow` gives the slow-motion version.

<table>
  <tr>
    <td align="center"><img src="docs/neon.jpg" width="160" alt="The dragon in neon"><br><b>Neon</b></td>
    <td align="center"><img src="docs/paper.jpg" width="160" alt="The dragon in folded paper"><br><b>Paper</b></td>
    <td align="center"><img src="docs/flowers.jpg" width="160" alt="The dragon in flowers"><br><b>Flowers</b></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/porcelain.jpg" width="160" alt="The dragon in porcelain and gold"><br><b>Porcelain</b></td>
    <td align="center"><img src="docs/graffiti.jpg" width="160" alt="The dragon in graffiti"><br><b>Graffiti</b></td>
    <td align="center"><img src="docs/tv.jpg" width="160" alt="The dragon in a wall of TVs"><br><b>TVs</b></td>
  </tr>
</table>

## Make your own

Ask Claude to change the colours, the background, the camera or the speed. For something new, expect several rounds of test frames: the dragon took seven.

## Without Claude

```bash
npm install
node render.mjs fly-lava --sheet=0,2,4 --q=.2      # test frames
node render.mjs fly-lava --video --q=.5            # out/fly-lava.mp4, 5 seconds
node render.mjs fly-ice --video --dur=10 --q=.5    # any length
node render.mjs graffiti --video --slow --q=.75    # a film, in slow motion
```

Endless flight: `fly-neon`, `fly-paper`, `fly-porcelain`, `fly-balloons`, `fly-lava`, `fly-ice`, `fly-flowers`, `fly-stardust`, `fly-graffiti`, `fly-tv`.
Films: `neon`, `origami`, `porcelain`, `flowers`, `graffiti`, `tv`.
Everything is silent: add sound with `--audio=sound.wav`.

## Credits and license

MIT, see [LICENSE](LICENSE). Use the films you make for anything you like.

Built on [code-animation-skill](https://github.com/krisuuu2/code-animation-skill) by krisuuu2: the accumulation renderer, the render script and the light in the air come from there, and I extended the first two. The dragon, its flight and its worlds are mine.

Made something with it? Tag [@thenotorious.rgb](https://www.instagram.com/thenotorious.rgb), I want to see it.
