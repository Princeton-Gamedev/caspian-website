/**
 * Shared content types. You normally never need to edit this file —
 * edit officers.ts, projects.ts, events.ts and site.ts instead.
 */

/** A URL, or `null` when the link does not exist yet. Null links render as "pending". */
export type MaybeUrl = string | null;

export interface Officer {
  /** Unique, URL-safe id, e.g. "jane-doe". */
  id: string;
  name: string;
  /** Leadership position, e.g. "President". */
  role: string;
  /** 1–3 sentences. */
  bio: string;
  /** Path to a square headshot in /public/officers/, e.g. "officers/jane-doe.webp". Omit to show a placeholder. */
  headshot?: string;
  classYear?: string;
  pronouns?: string;
  /** Optional one-line fun fact. */
  funFact?: string;
  /** Any text. Change it to re-roll the officer's pixel portrait (hair, colours, accessories). Defaults to the id. */
  avatarSeed?: string;
  links?: {
    github?: string;
    linkedin?: string;
    portfolio?: string;
  };
  /** Marks this entry as sample content so the site flags it visually. Delete when real. */
  placeholder?: boolean;
}

export interface OfficerTeam {
  /** e.g. "2026–2027" */
  term: string;
  officers: Officer[];
}

export type ProjectStatus = 'released' | 'in-development' | 'game-jam';

export interface Project {
  id: string;
  title: string;
  status: ProjectStatus;
  /** Year or semester string, e.g. "Spring 2026". */
  period?: string;
  /** One sentence used on cards. */
  summary: string;
  /** Longer description shown in the project detail view. */
  description: string;
  /** Path to a 16:10 cover image in /public/projects/. Omit to show a generated placeholder. */
  cover?: string;
  coverAlt?: string;
  /** Engines, languages and tools, e.g. ["Unity", "C#", "Blender"]. */
  tools: string[];
  /** Names as they should appear publicly. */
  team: string[];
  links?: {
    play?: string;
    trailer?: string;
    github?: string;
    itch?: string;
  };
  /** Game jam result, shown as a badge. */
  award?: {
    label: string;
    event: string;
  };
  /** Featured projects appear on the home page (in array order). */
  featured?: boolean;
  placeholder?: boolean;
}

export type EventKind = 'meeting' | 'workshop' | 'game-jam' | 'dev-session' | 'social' | 'other';

export interface ClubEvent {
  id: string;
  title: string;
  kind: EventKind;
  /** ISO date "YYYY-MM-DD", or null if not yet scheduled ("Date TBA"). */
  date: string | null;
  /** Optional end date for multi-day events like game jams. */
  endDate?: string;
  /** Free text, e.g. "7:00–8:30 PM". */
  time?: string;
  location?: string;
  description: string;
  /** RSVP / details link. */
  link?: string;
  /** For past events: a short recap shown under "Highlights". */
  recap?: string;
  /** For past events: a photo in /public/events/. */
  image?: string;
  imageAlt?: string;
  placeholder?: boolean;
}
