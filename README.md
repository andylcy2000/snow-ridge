<div align="center">

# Snow Ridge 雪稜

### Ski the real mountains of the world, right in your browser.

**45 resorts · 4,128 runs · real terrain · skis and snowboard · no install · free**

[**▶ Play now**](https://snow-ridge.pages.dev) &nbsp;·&nbsp; [Features](#what-you-can-do) &nbsp;·&nbsp; [Technical highlights](#technical-highlights) &nbsp;·&nbsp; [Controls](#controls) &nbsp;·&nbsp; [Run it locally](#run-it-on-your-computer) &nbsp;·&nbsp; [中文說明](docs/manual.zh-TW.md)

<img src="docs/media/trailer.webp" width="854" alt="Trailer: two skiers race down a mountain, with shots of Zermatt, Mount Etna, Narvik and Big Sky, and stop in a wall of snow">

<sub>Filmed in the game: a two-player race at Avoriaz, with glimpses of Zermatt, Mount Etna, Narvik and Big Sky. Extra snow was added for the final stop.</sub>

</div>

---

Drop into Niseko's birch glades, face the moguls of the Swiss Wall, or ski off a smoking volcano with the sea on the horizon. Every mountain here is built from real elevation data, and the runs and lifts come from the real map.

There is no game engine underneath and no build step: just JavaScript, [Three.js](https://threejs.org) and a lot of hand-written GLSL.

<table>
<tr>
<td width="50%"><img src="docs/media/matterhorn.jpg" alt="Skiing below the Matterhorn"><br><b>Zermatt.</b> Run 69, with the Matterhorn ahead.</td>
<td width="50%"><img src="docs/media/aurora.jpg" alt="Northern lights over the fjord"><br><b>Narvik.</b> Northern lights over the fjord on clear nights.</td>
</tr>
<tr>
<td><img src="docs/media/etna.jpg" alt="Mount Etna with a plume of steam"><br><b>Mount Etna.</b> Ski a live volcano, steam and all.</td>
<td><img src="docs/media/contours.jpg" alt="Contour lines drawn on the Swiss Wall"><br><b>The Swiss Wall.</b> Hold <kbd>X</kbd> to draw contour lines on the snow.</td>
</tr>
<tr>
<td><img src="docs/media/hehuan.jpg" alt="Skiing on Hehuanshan"><br><b>Hehuanshan, Taiwan.</b> A lost ski area at 3,400 m, brought back to life.</td>
<td><img src="docs/media/groomer.jpg" alt="Driving a snow groomer in Niseko"><br><b>Niseko.</b> Take the snow groomer out and lay your own corduroy.</td>
</tr>
</table>

## Technical highlights

Over 100,000 trees in view at Niseko, live shadows and snow that keeps your tracks, tuned for 60 frames a second in a browser tab, integrated graphics included (120 is an option). This is how the work is kept small:

- **The snow is painted once, not every frame.** Drifts, bumps and chopped-up powder live in seven nested maps around the skier. When you move, only the thin strips that come into view are painted.
- **Shadows are remembered.** Shadows of trees, rocks and buildings are kept from frame to frame in a map that wraps round like a scroll. Only what moves is drawn again.
- **The processor spares the graphics chip.** It traces the ridgelines around the skier and leaves out trees that stand behind them: 36–98% of the loaded forest in tests at eight resorts, with no visible difference. Each frame does a small share of that work, about 0.1 ms.
- **Detail goes where you look.** The ground is a quadtree that blends smoothly between levels of detail (CDLOD). Trees close by are full models, and distant ones are pictures of the same models.
- **Resolution follows the measured load.** Timer queries report how long the graphics chip really worked. If a frame takes too long, fewer pixels are drawn and an upscaler based on AMD FSR 1 enlarges them. When there is room again, the resolution climbs back.
- **No pause for shaders on the way down.** They are compiled side by side while the resort loads. At Niseko this removed a stop of about 1.6 seconds the first time a player came close to another person.
- **Distant peaks are carved at load time.** The graphics chip adds gullies, ribs and rock bands to the survey data once, so the view costs less to draw than it did without them.
- **Ice reflects without a second render.** The processor works out the mirrored skyline a few directions at a time, so a frozen lake reflects the mountains without drawing the scene twice.

Figures were measured in the game itself, on a dedicated graphics card and on integrated graphics.

## What you can do

- **Ride with weight.** Edges bite, skis skid, speed builds with the slope. Carve, brake, jump, spin and flip on skis or a snowboard.
- **Explore 45 resorts.** From Happo-One to Whistler, Chamonix, Gulmarg and Treble Cone. Start with three and unlock the rest by skiing.
- **Live a story.** A child born in Taiwan in 1990, a grandfather's old newspaper, and a ski area that no longer exists. Race, teach, rescue, and grow old with the snow.
- **Survive the mountain.** Outrun an avalanche, find your way home through a blizzard, ski by headlamp in a blackout, jump crevasses. Fourteen of these moments are woven into the story, from its first years to its last.
- **Meet the real future.** Stand under the total solar eclipse of 22 July 2028 and watch the asteroid Apophis pass on 13 April 2029, both on their computed dates. A green winter and a shrinking glacier follow research estimates.
- **Expect the unexpected.** In Explore mode a stranger may challenge you halfway down, a squall may hide the slope, or a board may shoot past without its rider.
- **Send a challenge.** One link holds your whole run. A friend opens it and races your ghost, with no account and nothing stored on a server.
- **Race a friend.** Two players, one mountain, from A to B by any way you like. Meet at random or with an invite code, collect points and level up.
- **Compete.** Gate racing against an opponent, ski jumping, moguls, big air and a terrain park.
- **Drive.** A snow groomer and a rescue snowmobile, both with full cockpits.
- **Chase yourself.** Best times, split times, and a ghost of your fastest run. A new run is picked every day.
- **Pick your weather.** Sunrise to night skiing, fresh powder to ice, clear skies to a proper blizzard.
- **Set the difficulty.** In Explore mode and the run of the day, turn the balance challenge down, or switch it off and let gravity decide. Pick Expert to set 21 values yourself: gravity, friction, edge grip, ice, moguls, braking, jumps and more. Expert times are kept apart.
- **Take the photo.** Freeze the scene, fly the camera, and save it at 3840 pixels wide.

Playable in **English, 中文 and 日本語**.

## Controls

| Key | What it does |
|---|---|
| <kbd>A</kbd> <kbd>D</kbd> | Turn, or spin in the air |
| <kbd>W</kbd> | Tuck and push. Hold it in a turn to carve |
| <kbd>S</kbd> | Brake |
| <kbd>Space</kbd> | Hold to load, release to jump |
| <kbd>Q</kbd> <kbd>E</kbd> <kbd>F</kbd> | Backflip, front flip, grab |
| <kbd>F</kbd> | Board a lift at its station |
| <kbd>X</kbd> | Hold for contour lines |
| <kbd>C</kbd> / drag | Change the camera / look around |
| <kbd>V</kbd> / <kbd>B</kbd> | Snow groomer / rescue snowmobile |
| <kbd>Z</kbd> | Hold to look behind you |
| <kbd>M</kbd> / <kbd>O</kbd> | Map / photo mode |
| <kbd>Esc</kbd> | Pause, all controls, settings |

You need a computer with a keyboard and a recent version of Chrome or Edge. Other browsers with WebGL 2 may work but are not tested. A dedicated graphics card looks best, and integrated graphics work too: the game adjusts its resolution to hold a steady frame rate.

## Run it on your computer

You need [Python 3](https://www.python.org) and about 600 MB for the mountains.

```bash
git clone --depth 1 https://github.com/andylcy2000/snow-ridge.git
cd snow-ridge
python serve.py
```

Then open <http://localhost:8765>. On Windows you can double-click `start.bat` instead. Two-player races need the online version.

## How it works

- **Terrain** comes from national elevation surveys, down to 1 m resolution where it is published, and is blended into the distant view.
- **Runs, lifts, buildings and summits** come from OpenStreetMap.
- **Snow** remembers you: tracks, spray, grooming and moguls are drawn into the surface as you ski.
- **Forests** differ from place to place: larch and stone pine at Zermatt, black pine on Etna, mountain birch at Narvik, and cherry blossom near the base stations in Japan.
- **Light** follows the real position of the sun for the place, the season and the hour.
- **Two players** share a small room service on Cloudflare ([`server`](server)). Each side sends its position at most twice a second and both predict the rest with the same rule, so a message is only needed when the prediction drifts.
- **The code** is plain ES modules in [`web/js`](web/js). The scripts that turn survey data into resorts are in [`tools`](tools).

Runs with names in brackets have no official name, and some long descents follow the terrain rather than an official piste. The game is not a guide for real skiing.

## Like it?

Give this repository a ⭐ so that more people find it. Snow Ridge is free. If you would like to give something back, please donate to any charity you believe in.

## Licence

© 2026 The author of Snow Ridge. **All rights reserved.** You are welcome to play it, share the link and post pictures and videos. The source is here to read, not to copy, modify, re-host or sell. The full terms are in [`web/LICENSE.txt`](web/LICENSE.txt).

Third-party data and software keep their own licences, among them © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors (ODbL), Three.js (MIT) and AMD FSR 1.0 (MIT). Recorded sounds by Joseph Sardin, [BigSoundBank](https://bigsoundbank.com/) (CC0). Every source is credited in [`web/data/LICENSE.txt`](web/data/LICENSE.txt).

This is an unofficial fan project, not endorsed by any resort or organisation named in it.
