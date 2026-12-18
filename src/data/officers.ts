import type { OfficerTeam } from './types';

/**
 * OFFICERS
 * ─────────
 * `currentTeam` is shown on the Officers page. To start a new term:
 *   1. Move the current object into `pastTeams` (optional — keeps an archive).
 *   2. Replace `currentTeam` with the new term and officers.
 *
 * Headshots: put square images (600×600 or larger, .webp or .jpg) in
 * /public/officers/ and reference them as "officers/<file>".
 *
 * Optional extras:
 *   funFact    – one sentence
 *   avatarSeed – any text; change it until you like the generated pixel portrait
 *
 * Every entry below is a PLACEHOLDER (`placeholder: true`). Replace the names,
 * roles and bios with real information and delete the `placeholder` line.
 */
export const currentTeam: OfficerTeam = {
  term: '[Academic year]',
  officers: [
    {
      id: 'officer-1',
      name: '[Officer name]',
      role: '[Position — e.g. President]',
      bio: 'Short biography: class year, concentration, what they work on in the club, and a game that shaped them.',
      funFact: '[Optional fun fact]',
      placeholder: true,
    },
    {
      id: 'officer-2',
      name: '[Officer name]',
      role: '[Position — e.g. Vice President]',
      bio: 'Short biography: class year, concentration, what they work on in the club, and a game that shaped them.',
      funFact: '[Optional fun fact]',
      placeholder: true,
    },
    {
      id: 'officer-3',
      name: '[Officer name]',
      role: '[Position — e.g. Technical Lead]',
      bio: 'Short biography: class year, concentration, what they work on in the club, and a game that shaped them.',
      funFact: '[Optional fun fact]',
      placeholder: true,
    },
    {
      id: 'officer-4',
      name: '[Officer name]',
      role: '[Position — e.g. Art Director]',
      bio: 'Short biography: class year, concentration, what they work on in the club, and a game that shaped them.',
      funFact: '[Optional fun fact]',
      placeholder: true,
    },
    {
      id: 'officer-5',
      name: '[Officer name]',
      role: '[Position — e.g. Treasurer]',
      bio: 'Short biography: class year, concentration, what they work on in the club, and a game that shaped them.',
      funFact: '[Optional fun fact]',
      placeholder: true,
    },
    {
      id: 'officer-6',
      name: '[Officer name]',
      role: '[Position — e.g. Events Coordinator]',
      bio: 'Short biography: class year, concentration, what they work on in the club, and a game that shaped them.',
      funFact: '[Optional fun fact]',
      placeholder: true,
    },
  ],
};

/** Archive of previous leadership teams, newest first. Shown below the current team when non-empty. */
export const pastTeams: OfficerTeam[] = [];
