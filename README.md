# Caspian Games — Website

The website for **Caspian Games**, a student-led video game development club at Princeton University.

The home page is an illustrated pixel-art map of a rainy afternoon at Princeton. Each landmark leads to a
section of the site: FitzRandolph Gate (Join Us), Nassau Hall (About Us), Blair Arch (Officers), Cannon Green
(Events), a posting kiosk (Contact) and the Engineering Quad (Projects). The University Chapel, Firestone
Library, Whig and Clio Halls, the boathouse and Lake Carnegie fill out the scene. Every building was drawn from
reference photographs and Street View panoramas (see [Reference sources](#reference-sources-for-the-map)).
Everything is also reachable through a plain menu, so nobody has to explore to find information.

Built with React, TypeScript and Vite. Deployed as a static site on GitHub Pages.

> *Where creativity meets code.*

---

## Quick start

You need **Node.js 18+** (20 LTS recommended).

```bash
npm install     # first time only
npm run dev     # http://localhost:5173
```

| Command             | What it does                                    |
| ------------------- | ----------------------------------------------- |
| `npm run build`     | Type-checks, then builds the site into `dist/`  |
| `npm run preview`   | Serves the built `dist/` locally                |
| `npm run typecheck` | TypeScript check only                           |

---

## Updating content

All club information lives in **`src/data/`**. You never need to touch the map or animation code to update it.

| File          | What's in it                                                                 | Shown on        |
| ------------- | ---------------------------------------------------------------------------- | --------------- |
| `site.ts`     | Email, founding year, interest form, Discord, Instagram, GitHub, itch.io…     | Everywhere      |
| `officers.ts` | Officer profiles                                                             | Officers        |
| `projects.ts` | Games and projects                                                           | Projects, home  |
| `events.ts`   | Meetings, workshops, jams, dev sessions                                      | Events          |

Entries with `placeholder: true` show an orange **"!"** tag so nobody mistakes them for real information.
**Delete the `placeholder: true` line once an entry is real.** Links set to `null` show "Link pending" instead
of a dead link.

### Officers

```ts
{
  id: 'jane-doe',
  name: 'Jane Doe',
  role: 'President',
  bio: 'Junior in COS. Leads the gameplay team.',
  classYear: "'27",                        // optional
  pronouns: 'she/her',                     // optional
  funFact: 'Has beaten Celeste on every difficulty.',  // optional
  headshot: 'officers/jane-doe.webp',      // optional photo in public/officers/
  avatarSeed: 'jane',                      // optional: re-rolls the pixel portrait
  links: { github: '…', linkedin: '…', portfolio: '…' },
},
```

Without a `headshot`, each officer gets a generated pixel portrait. Change `avatarSeed` to any other text to
re-roll it. For a new term, move `currentTeam` into `pastTeams` and write the new team.

### Projects

```ts
{
  id: 'tidebound',
  title: 'Tidebound',
  status: 'released',          // 'released' | 'in-development' | 'game-jam'
  period: 'Spring 2026',
  summary: 'One line for the card.',
  description: 'A paragraph for the detail view.',
  tools: ['Unity', 'C#'],
  team: ['Jane Doe', 'Sam Lee'],
  links: { play: '…', trailer: '…', github: '…', itch: '…' },
  award: { label: 'Top 8%', event: 'Unity Game Jam 2025' },
  featured: true,              // first three featured appear on the home page
  cover: 'projects/tidebound.webp',   // optional; otherwise a pixel screen is generated
},
```

To host a playable web build on the site itself, put it in `public/games/` and use a relative link such as
`play: 'games/my-game/index.html'`. **Snack Prowl** is set up this way. Its online score comparison only works
inside Claude; on GitHub Pages it says so politely, and the game itself plays normally.

### Events

```ts
{
  id: 'spring-jam',
  title: 'Spring Game Jam',
  kind: 'game-jam',     // 'meeting' | 'workshop' | 'game-jam' | 'dev-session' | 'social' | 'other'
  date: '2027-02-20',   // or null → "Date to be announced"
  endDate: '2027-02-22',
  time: '6:00 PM',
  location: 'Friend Center 008',
  description: 'Short description.',
  link: 'https://…',    // optional RSVP
  recap: 'Twelve teams shipped twelve games.',  // past events with a recap appear under "Past highlights"
  image: 'events/spring-jam.webp',
},
```

Events sort themselves into upcoming and past by today's date.

### Contact form

In `site.ts`, set `email` (the form opens the visitor's email app with the message filled in) **or**
`contactFormEndpoint` (for example a [Formspree](https://formspree.io) URL; the form posts JSON there).

---

## Content checklist

- [ ] `site.ts`: club email, founding year, interest form, Discord, Instagram, GitHub, itch.io (+ LinkedIn/YouTube if used)
- [ ] `officers.ts`: names, roles, bios, links, term
- [ ] `projects.ts`: the Unity game jam entry (title, jam name, team, links); the top 8% result is already in
- [ ] `projects.ts`: Snack Prowl team names; other projects
- [ ] `events.ts`: real dates, times and rooms
- [ ] About Us: founding story; review the draft mission, vision and process

Search for `placeholder: true` and `[` to find everything.

---

## The map and its details

**Navigation.** Places on the map are ordinary links layered over the illustration. Clicking one zooms the
view into it, then opens that section, whose header is a live close-up of the same spot. "Back to the map"
zooms back out. The top bar (or the Menu button on small screens) lists every section, and the home page
repeats them as a plain list under the map.

**Small things that respond to a click or tap:**

| Detail | Where |
| --- | --- |
| A small tiger wanders around Cannon Green; pet it and it sits, purrs and wags its tail | Cannon Green (Events) |
| Students walking under umbrellas give theirs a twirl | The walks around campus and along the lake. They follow the drawn paths, climb Blair's steps into the arch, slip out through FitzRandolph Gate, go in at the E-Quad doors, and walk off the edges of the map |
| A squirrel occasionally dashes between trees; tap it and it stops, holding an acorn | The lawns |
| Windows switch their lights on and off | The Chapel nave and Firestone Library's tower |
| Water ripples where you tap | Lake Carnegie and the puddles on the walks |
| A seal pup occasionally peeks over the top of a content panel | Any page |
| An arcade machine with a small fishing game | Projects |

Animals and students can be tapped even when they wander through a place's link area; the tap goes to them
instead of the link.

**Ambient details:** rain (default), ivy on the stone walls, orange-and-black banners, parked bicycles, fallen
leaves, lamp reflections in puddles, chimney smoke from Nassau Hall and Blair Hall, the Chapel's stained glass
glowing in the rain, warmly lit Gothic windows, string lights on Cannon Green, ducks and an occasional rowing crew on Lake
Carnegie, and fireflies at night.

**Settings** (top bar or menu): weather (rain / clear / night), sound (off by default; all sounds are
synthesized, no audio files), and motion. Motion follows the visitor's system "reduce motion" setting by
default; when reduced, everything is drawn as a still picture and the peeking seal stays away.

### Where the art lives

There are no image files for the pixel art. Everything is drawn in code:

- `src/pixel/campus.ts`: the buildings. Each landmark is a `Building` with an origin, a depth baseline, ground
  footprints, and wall `faces`. Windows are placed on a face in that face's own coordinates, and one function
  (`winPixel`) produces each window's frame, glass, night darkness and lighting, so they can never drift apart.
- `src/pixel/walkways.ts`: every path, defined once. The same definition paints the path, marks it walkable,
  and anchors the network of nodes that pedestrians follow (including the Blair Arch steps and passage).
- `src/pixel/town.ts`: the living map: walkers, the tiger, squirrels, water, weather, and the per-frame drawing.
- `src/pixel/campusBase.ts`: palette, terrain and drawing helpers shared by the above.
- `src/pixel/characters.ts`, `icons.ts`, `scenes.ts`: portraits, critters, icons, and the arcade screens.

To move a section to a different landmark, edit its `rect`, `focus`, `label` and `landmark` in `PLACES` in `town.ts`.

**How the map stays consistent**

- Each building is painted into its own layer. The map is drawn back to front by where things meet the ground
  (a building's baseline, a person's feet), so people pass behind buildings as well as in front of them. Blair
  Arch is split into a passage, wings, tower and terrace, with the arch opening cut out of the tower, so people
  can climb the steps and walk into the arch, closing their umbrellas on the top step.
- After the buildings are composed, each window records which of its glass pixels are actually visible, and
  lighting only touches those pixels.
- Weather tint is applied per layer, so window light is drawn right after its own building and is still
  covered by anyone standing in front of it.

**Adding to the map**

- *A window:* call `win(g, face, x, y, w, h)` inside the building's draw function, with coordinates on that
  face. Use `keep(face, …)` to mark doors, panels and other features that windows must avoid.
- *A path:* add a rectangle to `WALKWAYS`, then add nodes and links to the network in the same file.
- *A tree, lamp or prop:* add it to `TREES`, `LAMPS` or `groundProp(...)` in `campus.ts`. Its footing becomes an
  obstacle automatically.

### Map debug view (developers only)

A debug overlay shows building footprints and baselines, walkable areas (green) and obstacles (red), the path
network (cyan, with exits in magenta and pause points in yellow), each walker's current route, window boxes
coloured by building (red if any glass is hidden), and each sprite's anchor point and draw order.

It is compiled in only for local development or for a build made with `VITE_MAP_DEBUG=1`. The published site
does not contain it. To use it:

```bash
npm run dev
# then open http://localhost:5173/?debug=map#/
# show only some layers: ?debug=map&layers=walk,routes   (footprints, walk, routes, windows, anchors)
```

When the debug view opens, it also checks the map and logs the result to the console. The check covers:

- every window sits entirely on its wall, clear of doors, panels and other windows, with all its glass visible;
- every path segment stays on drawn path and out of every footprint, sampled every half pixel (not just at the
  waypoints), with the feet as wide as the sprite;
- the tiger's loop and the squirrels' dashes stay clear of benches, the tent, trunks and buildings.

### Reference sources for the map

The buildings are original pixel art drawn from reference imagery; no photographs are traced, overlaid or
shipped. The map looks north, so you mostly see each building's south side, and buildings keep their real
west/east order (Blair on the west, the Chapel and Firestone on the east).

**What was examined**

| Landmark | References used | What they settled |
| --- | --- | --- |
| Blair Arch and Blair Hall | Google Street View panorama on the Blair steps (Sep 2017), looking up at the tower and back down the steps; Street View from the courtyard side (Jun 2011); Wikimedia Commons photos from the front, from an angle, and a c. 1907 view; Google Maps visitor photos of the vaulted passage and of the steps at night | Two tall octagonal corner turrets rising well above the crenellated parapet; light limestone quoins on mottled grey walling; clock high in the centre between small windows; a large mullioned window bay on a corbelled base; carved panels over a wide Tudor (four-centred) arch; a rib-vaulted passage with hanging lanterns and the courtyard visible through it; a broad flight of steps with railings on the outer side only (the courtyard side is level); Blair Hall wings with steep slate roofs, gabled dormers, tall brick chimneys, an oriel and a street-facing gable, on a raised terrace wall |
| Nassau Hall | Commons photos of the south front from Cannon Green; Google Maps visitor photos of the cupola and the front walk | Brown sandstone, hipped slate roof, ivy; central pavilion with pediment, oculus and a tall round-arched window; cupola with clock, arched openings, dark ogee dome, lantern and vane |
| FitzRandolph Gate | Commons photos from Nassau Street | Four limestone piers: eagles on the taller centre pair, urns on the outer pair; wrought-iron double gate with an arched overthrow and lantern; side gates |
| University Chapel | Commons photos of the west front, the south side and an aerial view; Google Maps visitor photo of the west front | No tower; cruciform plan; west front with octagonal pinnacled turrets, the Great West Window and a deep carved portal; buttressed nave and a south transept gable; pale stone with a grey slate roof |
| Firestone Library | Google Maps photo | Grey Collegiate Gothic block with a tall square tower (shown rising behind the Chapel) |
| Cannon Green, Whig and Clio Halls | Commons photos of Cannon Green (including c. 1909) and of Whig and Clio; Princeton Alumni Weekly and University Archives articles | The Big Cannon is buried muzzle-down (since 1840), only the breech showing; Whig and Clio are white marble Greek Revival temples with six-column Ionic porticoes on the green's south side |
| Engineering Quadrangle | Google Street View at 50 Olden St (Jun 2026); Princetoniana Museum building record | 1962 modernist block: flat roof, red brick with punched windows on a limestone base, limestone entrance block with a thin canopy over a glass lobby |
| Boathouse | Commons photos of the Shea Rowing Center from the lake and the land side | Cream stucco, low hipped roofs, square crenellated tower with a flagpole right of centre, a row of pointed boat bays, a red-painted upper loggia |

**Tried but not accessible:** full-resolution Wikimedia Commons originals (the image server answered "too many
requests", so search thumbnails, Street View and Google Maps visitor photos were used instead); the Wikipedia
article on Blair Hall (not found at the expected address); Commons searches for Firestone Library and the
Engineering Quadrangle (no usable results; Google Maps was used instead).

**Not consulted:** Princeton's official virtual tour; Street View for Nassau Hall, the Chapel, Firestone, Whig and
Clio, and the boathouse (several still photos were used for each instead); 360° imagery inside the Blair passage
or the Chapel. No reference was looked for a posting kiosk, so it is generic.

**Deliberate liberties**

- The campus is compressed to fit one screen; distances are not to scale.
- Blair Arch is shown from its staircase side, which really faces southwest, toward the old railway station.
- Nassau Hall's bronze tigers guard its north steps; they have been brought round to the visible side.
- Whig and Clio face each other across a lawn; both are drawn facing the viewer so their porticoes read.
- The striped tent on Cannon Green, the posting kiosk, and the arcade glimpsed in the E-Quad lobby are inventions
  for the site.

The official logo (`public/brand/`) is used exactly as supplied, only cropped and resized. Its circuit lines are
black, so it always sits on a cream surface.

---

## Mobile, accessibility and performance

- **Crisp at any size:** canvases are drawn at low resolution and displayed at a whole number of device
  pixels per art pixel, so pixels stay square on every screen density. The rain backdrop measures its own box
  (not the window), so mobile browser toolbars don't stretch it.
- **Touch:** on narrow screens the map is shown larger and pans sideways with a swipe. Nothing depends on hover;
  every place has a visible label, and labels are tappable.
- **Nothing in the way:** no fixed overlays sit on top of the content; decorative layers never catch taps or
  scrolls.
- **Keyboard and screen readers:** every place is a real link; there's a skip link; focus moves to the page
  heading on navigation; decorative canvases are hidden from screen readers and the map has a text description.
- **Budget:** animation runs at 30 fps (20 fps on phones and low-core devices, with fewer raindrops), pauses
  in background tabs and when the map is scrolled out of view. JavaScript is about 85 KB gzipped.

---

## Project structure

```
src/
├── data/         ← club content (edit these)
├── pages/        Home (map), About, Officers, Projects, Events, Join, Contact
├── components/   TownMap, PlaceHeader, TopBar, Sky, Peeker, FishingGame, ProjectDialog, …
├── pixel/        Palette, drawing helpers, sprites, the town
├── game/         Settings, sound, fishing species
├── lib/          Date helpers, seeded random
└── styles/       base.css, world.css, pages.css
public/
├── brand/        Official logo files
├── games/        Playable web builds (Snack Prowl)
└── officers/  projects/  events/   ← optional photos
```

---

## Deploying to GitHub Pages

The build uses relative paths and hash URLs (`/#/projects`), so it works at any GitHub Pages address with no
configuration. Page addresses are unchanged from earlier versions.

**Automatic (recommended):** push to a GitHub repository on `main`, then go to **Settings → Pages → Source:
GitHub Actions**. The included `.github/workflows/deploy.yml` rebuilds and deploys on every push.

**Manual:** run `npm run build` and publish the contents of `dist/`.

**Custom domain:** add `public/CNAME` containing the domain and configure DNS per GitHub's docs.
