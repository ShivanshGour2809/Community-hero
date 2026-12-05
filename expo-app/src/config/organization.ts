/**
 * Centralized Organization & Governance Configuration
 *
 * Replace all bracketed placeholders ([...]) before public launch.
 * Never invent unverified office addresses, phone numbers, emails,
 * founder biographies, or legal claims outside this file.
 */

export interface FounderProfile {
  id: string;
  isPlaceholder: boolean;
  name: string;
  designation: string;
  initials: string;
  bio: string;
  location: string;
  linkedinUrl: string;
  githubOrWebsiteUrl: string;
  photoNote: string;
}

export interface SocialChannel {
  key: 'linkedin' | 'github' | 'x';
  label: string;
  handle: string;
  url: string;
  isPlaceholder: boolean;
}

export const ORGANIZATION_CONFIG = {
  brandName: 'Community Hero',
  founderName: 'Shivansh Gour',
  legalEntityName: '[Registered Organization / Entity Name]',
  registrationDetails: '[Registration Number & Jurisdiction — Pending Completion]',
  officeAddress: 'Pardesipura, Indore',
  supportAddress: 'Pardesipura, Indore',
  supportEmail: 'shivanshgour1999@gmail.com',
  grievanceEmail: 'shivanshgour1999@gmail.com',
  contactNumber: '9098495584',
  supportHours: '[Official Support Hours, e.g., Mon–Fri 09:30–18:00 IST]',
  jurisdictionNote: '[Governing Law & Jurisdiction — Pending Legal Review]',
  legalReviewBannerKey: 'legal.reviewBanner',
  foundersNoteKey: 'founders.placeholderBanner',
  socialLinks: [
    {
      key: 'linkedin',
      label: 'LinkedIn',
      handle: '[Official LinkedIn Handle]',
      url: '',
      isPlaceholder: true,
    },
    {
      key: 'github',
      label: 'GitHub',
      handle: 'ShivanshGour2809/Community-hero',
      url: 'https://github.com/ShivanshGour2809/Community-hero',
      isPlaceholder: false,
    },
    {
      key: 'x',
      label: 'X / Updates',
      handle: '[Official X / Updates Handle]',
      url: '',
      isPlaceholder: true,
    },
  ] as SocialChannel[],
  founders: [
    {
      id: 'founder-1',
      isPlaceholder: false,
      name: 'Shivansh Gour',
      designation: 'Founder — Community Hero',
      initials: 'SG',
      bio: 'Creator of Community Hero, leading citizen-first civic accountability, multilingual access, and accountable municipal repair workflows.',
      location: 'Pardesipura, Indore',
      linkedinUrl: '[LinkedIn Profile URL — Optional]',
      githubOrWebsiteUrl: 'mailto:shivanshgour1999@gmail.com',
      photoNote: '[Upload verified founder portrait before production release]',
    },
  ] as FounderProfile[],
} as const;
