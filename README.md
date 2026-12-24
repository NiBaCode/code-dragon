# Code Dragon

**One dragon, six materials. Every frame is code.**

<table>
  <tr>
    <td align="center"><img src="docs/neon.jpg" width="260" alt="The dragon in neon"><br><b>Neon</b></td>
    <td align="center"><img src="docs/paper.jpg" width="260" alt="The dragon in folded paper"><br><b>Paper</b></td>
    <td align="center"><img src="docs/flowers.jpg" width="260" alt="The dragon in flowers"><br><b>Flowers</b></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/porcelain.jpg" width="260" alt="The dragon in porcelain and gold"><br><b>Porcelain</b></td>
    <td align="center"><img src="docs/graffiti.jpg" width="260" alt="The dragon in graffiti"><br><b>Graffiti</b></td>
    <td align="center"><img src="docs/tv.jpg" width="260" alt="The dragon in a wall of TVs"><br><b>TVs</b></td>
  </tr>
</table>

A free skill for [Claude Code](https://claude.com/claude-code) with the dragon from [my reel](https://www.instagram.com/thenotorious.rgb): render it, change it, and make your own. It is all three.js running in your own Chrome. No AI video, no Blender, no downloaded models.

## Install

```bash
git clone https://github.com/NiBaCode/code-dragon ~/.claude/skills/code-dragon
```

On Windows run it in Git Bash. No git? Click **Code → Download ZIP**, rename the folder to `code-dragon` and move it into `.claude/skills` in your user folder.

Then open a new Claude Code session in your project folder.

## Ask for it

> Use code-dragon. Render the graffiti dragon in slow motion.

> Use code-dragon. Make the paper dragon blue and gold, on a night sea.

> Use code-dragon. Make the neon dragon green, 5 seconds.

Claude shows you test frames first, fixes what looks weak, then renders the mp4 (1080 x 1920).

## You need

- [Node.js](https://nodejs.org) 20 or newer
- Google Chrome
- [ffmpeg](https://ffmpeg.org): Windows `winget install ffmpeg`, Mac `brew install ffmpeg`
- a graphics card. Laptop cards are fine

Tested on Windows 11 with an RTX 4050 laptop card: about 5 minutes for the 5 second neon dragon. Mac and Linux should work, but I have not tested them.

## Make your own

The dragon is ready to render in all six materials. Ask Claude to change its colours, the background, the camera or the speed. For something new, expect several rounds of test frames: the dragon took seven.

## Without Claude

```bash
npm install
node render.mjs graffiti --sheet=0,2,4 --q=.2      # test frames
node render.mjs graffiti --video --q=.75           # out/graffiti.mp4
node render.mjs neon --video --slow --q=.75        # the dragon in slow motion
```

Dragon scenes: `neon`, `origami`, `porcelain`, `flowers`, `graffiti`, `tv`. Films are silent: add sound with `--audio=sound.wav`.

## Credits and license

MIT, see [LICENSE](LICENSE). Use the films you make for anything you like.

Built on [code-animation-skill](https://github.com/krisuuu2/code-animation-skill) by krisuuu2: the accumulation renderer, the render script and the light in the air come from there, and I extended the first two. The dragon and its six materials are mine.

Made something with it? Tag [@thenotorious.rgb](https://www.instagram.com/thenotorious.rgb), I want to see it.
