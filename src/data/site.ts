import type { MaybeUrl } from './types';

/**
 * Global club information: contact details and community links.
 *
 * ⚠️  Every value set to `null` is MISSING REAL CLUB INFORMATION.
 * The site shows these as "Link pending" until you fill them in.
 */
export const site = {
  name: 'Caspian Games',
  tagline: 'Where creativity meets code.',
  university: 'Princeton University',

  /** Founding year, e.g. "2024". Shown on the About page. */
  founded: null as string | null,

  /** Club email address. Used by the Contact page and the footer. */
  email: null as string | null,

  /**
   * Optional form backend (e.g. a Formspree endpoint like
   * "https://formspree.io/f/xxxxxxx"). When null, the contact form opens
   * the visitor's email app with the message pre-filled instead.
   */
  contactFormEndpoint: null as MaybeUrl,

  links: {
    interestForm: null as MaybeUrl,
    discord: null as MaybeUrl,
    instagram: null as MaybeUrl,
    github: null as MaybeUrl,
    itch: null as MaybeUrl,
    linkedin: null as MaybeUrl,
    youtube: null as MaybeUrl,
  },
};

export type SiteLinkKey = keyof typeof site.links;

export const linkLabels: Record<SiteLinkKey, string> = {
  interestForm: 'Interest form',
  discord: 'Discord',
  instagram: 'Instagram',
  github: 'GitHub',
  itch: 'itch.io',
  linkedin: 'LinkedIn',
  youtube: 'YouTube',
};
