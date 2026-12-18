import type { ClubEvent } from './types';

/**
 * EVENTS
 * ──────
 * Add events in any order — the site sorts them and splits them into
 * "Upcoming" and "Past" automatically, based on today's date.
 *
 * date: "YYYY-MM-DD", or null for "Date TBA" (always listed as upcoming).
 * kind: 'meeting' | 'workshop' | 'game-jam' | 'dev-session' | 'social' | 'other'
 *
 * Past events with a `recap` (and optional `image` in /public/events/)
 * appear under "Highlights".
 *
 * Entries marked `placeholder: true` are sample content — replace them.
 */
export const events: ClubEvent[] = [
  {
    id: 'general-meeting',
    title: 'General meeting',
    kind: 'meeting',
    date: null,
    time: '[Time]',
    location: '[Room, building]',
    description: 'Project updates, team check-ins and a short demo from one of the project teams. Newcomers welcome.',
    placeholder: true,
  },
  {
    id: 'intro-workshop',
    title: '[Workshop title — e.g. Intro to a game engine]',
    kind: 'workshop',
    date: null,
    time: '[Time]',
    location: '[Room, building]',
    description: 'A hands-on session for beginners. Bring a laptop; no experience needed.',
    placeholder: true,
  },
  {
    id: 'dev-session',
    title: 'Open development session',
    kind: 'dev-session',
    date: null,
    time: '[Time]',
    location: '[Room, building]',
    description: 'Drop-in co-working for project teams: build, playtest and get unstuck together.',
    placeholder: true,
  },
  {
    id: 'club-game-jam',
    title: '[Game jam name]',
    kind: 'game-jam',
    date: null,
    location: '[Location]',
    description: 'A weekend-long jam: form teams, get a theme, ship a game by Sunday night.',
    placeholder: true,
  },
  // Example of a PAST event with a highlight (uncomment and edit):
  // {
  //   id: 'fall-showcase',
  //   title: 'Fall showcase',
  //   kind: 'social',
  //   date: '2026-12-05',
  //   location: 'Friend Center',
  //   description: 'End-of-semester demo night.',
  //   recap: 'Five teams demoed their builds to an audience of 80.',
  //   image: 'events/fall-showcase.webp',
  //   imageAlt: 'Students playtesting games on laptops',
  // },
];

export const eventKindLabels: Record<ClubEvent['kind'], string> = {
  meeting: 'Meeting',
  workshop: 'Workshop',
  'game-jam': 'Game jam',
  'dev-session': 'Dev session',
  social: 'Social',
  other: 'Event',
};
