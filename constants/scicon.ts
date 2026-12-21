/**
 * SciCon, ResearchHub's conference on the scientific enterprise: who spoke, and
 * their talks on our YouTube channel. Portraits are in public/scicon/speakers/,
 * each talk's title card in public/scicon/cards/, and the homepage's small round
 * faces in public/scicon/avatars/.
 */

export const SCICON = {
  name: 'SciCon 2026',
  theme: 'Advancing the Scientific Enterprise',
  /** The day it ran, as an ISO date. */
  date: '2026-12-10',
  city: 'San Francisco',
  host: 'ResearchHub',
  playlistUrl: 'https://www.youtube.com/playlist?list=PLDfwj1D6cJow',
} as const;

/** Set once someone closes the homepage's SciCon strip, so it stays closed. */
export const SCICON_STRIP_CLOSED_COOKIE = 'rh_scicon_strip_closed';

export interface SciconTalk {
  /** What the talk is about, in a line; on YouTube it's titled by speaker only. */
  title: string;
  youtubeId: string;
  seconds: number;
}

export interface SciconSpeaker {
  /** In the page's address (`/scicon?talk=`), so a talk can be shared. */
  slug: string;
  name: string;
  /** As their name card at the event gave it. */
  role: string;
  /** A square portrait, for their talk's card. */
  face: string;
  talk: SciconTalk;
}

/**
 * The talks on YouTube by speaker, most widely known first. Jay Bhattacharya
 * spoke too; his talk isn't up yet.
 */
export const SCICON_TALKS: ReadonlyArray<SciconSpeaker> = [
  {
    slug: 'brian-armstrong',
    name: 'Brian Armstrong',
    role: 'Co-Founder and CEO, Coinbase and ResearchHub',
    face: '/scicon/speakers/brian-armstrong.jpg',
    talk: {
      title: 'Fireside chat: AI, wet labs and overlooked science',
      youtubeId: 'UUqJL35utoY',
      seconds: 2055,
    },
  },
  {
    slug: 'jason-kelly',
    name: 'Jason Kelly, PhD',
    role: 'CEO, Ginkgo Bioworks',
    face: '/scicon/speakers/jason-kelly.jpg',
    talk: { title: 'The “Waymo of wet labs”', youtubeId: 'RhfVkKVfqyE', seconds: 1349 },
  },
  {
    slug: 'renee-wegrzyn',
    name: 'Renee Wegrzyn, PhD',
    role: 'Co-Founder, Transfyr',
    face: '/scicon/speakers/renee-wegrzyn.jpg',
    talk: {
      title: 'The unwritten know-how that makes experiments work',
      youtubeId: 'MhzOHTvLk5c',
      seconds: 1179,
    },
  },
  {
    slug: 'prachee-avasthi',
    name: 'Prachee Avasthi, PhD',
    role: 'Co-Founder and CSO, Arcadia Science; Head of Open Science, Astera Institute',
    face: '/scicon/speakers/prachee-avasthi.jpg',
    talk: { title: 'Publishing without journals', youtubeId: 'Jm7N0suJPOc', seconds: 1461 },
  },
  {
    slug: 'stuart-buck',
    name: 'Stuart Buck, PhD',
    role: 'Executive Director, Good Science Project',
    face: '/scicon/speakers/stuart-buck.jpg',
    talk: {
      title: 'Running experiments on how science is funded',
      youtubeId: 'V_kjfcw_ax8',
      seconds: 840,
    },
  },
  {
    slug: 'cyrus-wadia',
    name: 'Cyrus Wadia, PhD',
    role: 'CEO, Activate',
    face: '/scicon/speakers/cyrus-wadia.jpg',
    talk: { title: 'Backing scientists, not projects', youtubeId: 'DZDmvwkAOWY', seconds: 992 },
  },
  {
    slug: 'martin-borch-jensen',
    name: 'Martin Borch Jensen, PhD',
    role: 'President, Norn Group; Co-Founder and CSO, Gordian Biotechnology',
    face: '/scicon/speakers/martin-borch-jensen.jpg',
    talk: {
      title: 'Fast grants for aging research, with 1% overhead',
      youtubeId: 'tlw-SorF520',
      seconds: 1507,
    },
  },
  {
    slug: 'sreeram-kannan',
    name: 'Sreeram Kannan, PhD',
    role: 'Founder and CEO, Eigen Labs',
    face: '/scicon/speakers/sreeram-kannan.jpg',
    talk: {
      title: 'Frontier science as an open multiplayer game',
      youtubeId: '8JkG__zKR-I',
      seconds: 1471,
    },
  },
  {
    slug: 'paul-kohlhaas',
    name: 'Paul Kohlhaas',
    role: 'Co-Founder and CEO, Molecule',
    face: '/scicon/speakers/paul-kohlhaas.jpg',
    talk: {
      title: 'Funding early biotech, milestone by milestone',
      youtubeId: 'gGjNAc4GI2I',
      seconds: 974,
    },
  },
  {
    slug: 'patrick-joyce',
    name: 'Patrick Joyce',
    role: 'Co-Founder and COO, ResearchHub',
    face: '/scicon/speakers/patrick-joyce.jpg',
    talk: {
      title: 'From a prompt to funded research in 31 days',
      youtubeId: 'Fx8XFzFTCwk',
      seconds: 661,
    },
  },
];
