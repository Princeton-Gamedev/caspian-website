import type { Project } from './types';

/**
 * PROJECTS
 * ────────
 * Add a new object to the array to add a project. Order matters: projects
 * appear in this order, and `featured: true` ones appear on the home page.
 *
 * status: 'released' | 'in-development' | 'game-jam'
 *
 * Covers: 16:10 images (e.g. 1600×1000, .webp) in /public/projects/,
 * referenced as "projects/<file>". Without a cover, a generated placeholder
 * artwork is shown.
 *
 * Entries marked `placeholder: true` are sample content — replace them.
 */
export const projects: Project[] = [
  {
    id: 'snack-prowl',
    title: 'Snack Prowl',
    status: 'released',
    summary: 'A pixel-art Princeton trivia game: feed a hungry tiger by naming the most obscure answers you can.',
    description:
      'Seven timed prompts about Princeton and New Jersey. Common answers earn a snack; niche answers earn rare treats and send the tiger prowling deeper from campus into the jungle. Built as a single HTML file with hand-coded canvas pixel art.',
    tools: ['HTML5 Canvas', 'JavaScript'],
    team: [],
    links: { play: 'games/snack-prowl.html' },
    featured: true,
  },
  {
    id: 'unity-jam-entry',
    title: '[Game jam entry title]',
    status: 'game-jam',
    period: '[Jam date]',
    summary: 'Our Unity game jam submission, which placed in the top 8% of all entries.',
    description:
      'Describe the jam theme, the core mechanic, and what the team learned building a complete game against the clock. Mention the number of entries in the jam if you have it.',
    tools: ['Unity'],
    team: ['[Team member]', '[Team member]', '[Team member]'],
    links: { play: undefined, itch: undefined, github: undefined },
    award: { label: 'Top 8%', event: '[Name of the Unity game jam]' },
    featured: true,
    placeholder: true,
  },
  {
    id: 'flagship-project',
    title: '[Semester project title]',
    status: 'in-development',
    period: '[Semester]',
    summary: 'One sentence that sells the game: genre, hook and mood.',
    description:
      'Longer description: what the player does, what makes it different, where development stands, and what the team is looking for help with.',
    tools: ['[Engine]', '[Language]', '[Art tool]'],
    team: ['[Team member]', '[Team member]'],
    featured: true,
    placeholder: true,
  },
  {
    id: 'completed-project',
    title: '[Completed game title]',
    status: 'released',
    period: '[Year]',
    summary: 'One sentence that sells the game: genre, hook and mood.',
    description:
      'Longer description: what the player does, what makes it different, and where it can be played.',
    tools: ['[Engine]', '[Language]'],
    team: ['[Team member]', '[Team member]', '[Team member]', '[Team member]'],
    featured: true,
    placeholder: true,
  },
  {
    id: 'prototype',
    title: '[Prototype title]',
    status: 'in-development',
    period: '[Semester]',
    summary: 'One sentence describing the prototype and the question it is testing.',
    description: 'Longer description of the prototype.',
    tools: ['[Engine]'],
    team: ['[Team member]'],
    placeholder: true,
  },
];

export const statusLabels: Record<Project['status'], string> = {
  released: 'Released',
  'in-development': 'In development',
  'game-jam': 'Game jam',
};
