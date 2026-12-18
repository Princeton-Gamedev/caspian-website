# Caspian Games — Website

The website for **Caspian Games**, a student-led video game development club at Princeton University.

The home page is an illustrated pixel-art seaside town. Each place in it leads to a section of the site: the
clubhouse (About Us), the lighthouse (Officers), the pier arcade (Projects), the bandstand (Events), the jetty
(Join Us) and the post office (Contact). It rains by default, windows glow, and a few things respond when you
poke them. Everything is also reachable through a plain menu, so nobody has to explore to find information.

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
| The ginger cat stretches, wanders to another spot, sits, and curls back up | On the bench beside the clubhouse (also visible in the About Us header) |
| Water ripples where you tap | The sea, the pond and the street puddles |
| House windows switch their lights on and off | Any house that isn't a section |
| The frog hops between the bank and a lily pad | The pond by the bandstand |
| A seal surfaces in the sea now and then; tap it and it dives | The sea |
| A seal pup occasionally peeks over the top of a content panel | Any page |
| An arcade machine with a small fishing game | Projects |

**Ambient details:** rain (default), drifting clouds, swaying trees, chimney smoke, waves on the shore, warmly
lit windows in rain and at night, the lighthouse beam, string lights on the bandstand, a gull on the
lighthouse rail, the occasional flock of birds, and fireflies at night.

**Settings** (top bar or menu): weather (rain / clear / night), sound (off by default; all sounds are
synthesized, no audio files), and motion. Motion follows the visitor's system "reduce motion" setting by
default; when reduced, everything is drawn as a still picture and the peeking seal stays away.

### Where the art lives

There are no image files for the pixel art. Everything is drawn in code:

- `src/pixel/town.ts`: the town map, its places, and all its living details and interactions
- `src/pixel/characters.ts`: portraits, the seal, critters, fish, trees, clouds
- `src/pixel/icons.ts`: 12×12 icons as letter grids (`k` = ink, `l` = lavender, …; see `palette.ts`)
- `src/pixel/scenes.ts`: the generated "screens" shown on project cards and the arcade machine

To move a section to a different building, edit its `rect`, `focus` and `label` in `PLACES` in `town.ts`.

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
