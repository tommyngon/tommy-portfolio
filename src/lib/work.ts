// Projects shown on the studio pages (/work, /work/[slug], /about). Facts supplied by Tommy;
// images live in /public/work/ (prepared by the asset step).

export type WorkImage = { src: string; alt: string };
export type LiveKind = "orb" | "keys" | "dial" | "husk" | "kylian" | "cd";
// a spinning CD render: files in /public/work/cds/ (cd-<name>.webm, -hevc.mov, -poster.webp)
export type CD = { name: string; title: string };

export type Project = {
  slug: string;
  title: string;
  summary: string;
  specs: { label: string; value: string }[];
  outcome: string; // bottom-left line (the reference's price line)
  link?: { label: string; href: string };
  images?: WorkImage[]; // omitted until the project has pictures
  // the one sheet this project gets in the scrolling column; `live` swaps the still for an
  // animated source (the still stays as the fallback without WebGL or with reduced motion).
  // `mark` is a transparent sheet-sized layer drawn on top of the live source, in its own colour.
  // `trip` is the picture alone (no mark), which the column slowly warps and tints while the
  // mark stays put on top; the still is that picture with the mark already laid on.
  // `cd` names the CD render a `live: "cd"` sheet spins (see `cds`).
  cover?: WorkImage & { live?: LiveKind; mark?: string; trip?: string; cd?: string };
  // spinning CDs shown on the project page in place of the cover sheet, first one first
  cds?: CD[];
};

export const PROJECTS: Project[] = [
  {
    slug: "qbikk",
    title: "QBIKK",
    summary: "A pocket-sized AI secretary — your perfect memory.",
    specs: [
      { label: "Role", value: "Head of product" },
      { label: "Started", value: "2026" },
      { label: "Status", value: "In development" },
      { label: "Type", value: "Startup" },
    ],
    outcome: "qbikk.com",
    link: { label: "qbikk.com", href: "https://qbikk.com" },
    cover: { src: "/work/qbikk-sheet.webp", alt: "QBIKK: the wordmark over the AI orb", live: "orb", mark: "/work/qbikk-mark.webp" },
    images: [
      { src: "/work/qbikk-1.webp", alt: "QBIKK: the glass cube and voice preview" },
      { src: "/work/qbikk-2.webp", alt: "QBIKK: the cube reacting to a voice note" },
      { src: "/work/qbikk-3.webp", alt: "QBIKK: remembered items after a voice note" },
    ],
  },
  {
    slug: "tomatosharp-academy",
    title: "Tomatosharp Academy",
    summary: "An onboarding site for the staff of a knife store: a daily knife, three learning paths, a progress board.",
    specs: [
      { label: "Role", value: "Employee" },
      { label: "Started", value: "2026" },
      { label: "Built with", value: "AI, in HTML, CSS and JavaScript — no framework" },
      { label: "Type", value: "Onboarding site" },
    ],
    outcome: "tomatosharp-academy.vercel.app",
    link: { label: "Visit the site", href: "https://tomatosharp-academy.vercel.app/" },
    cover: { src: "/work/tomatosharp-sheet.webp", alt: "Tomatosharp Academy: logo over a Japanese knife on black leather" },
    images: [
      { src: "/work/tomatosharp-1.webp", alt: "Tomatosharp Academy: front page with the knife of the day" },
      { src: "/work/tomatosharp-2.webp", alt: "Tomatosharp Academy: practice topics" },
      { src: "/work/tomatosharp-3.webp", alt: "Tomatosharp Academy: a photo quiz question" },
    ],
  },
  {
    slug: "stackwise",
    title: "Stackwise",
    summary: "A browser Tetris skill trainer: pick a skill, see the target placement and exact keys, practice it, and get an explanation of why.",
    specs: [
      { label: "Type", value: "Tetris skill trainer" },
      { label: "Lessons", value: "20 lessons in 4 tiers, 208 validated scenarios" },
      { label: "Modes", value: "Watch, Guided, Practice, Challenge and Free Play with an engine coach" },
      { label: "Built with", value: "Vanilla JavaScript on a canvas — no framework, with its own SRS engine" },
    ],
    outcome: "stackwise-tetris.vercel.app",
    link: { label: "Visit the site", href: "https://stackwise-tetris.vercel.app" },
    cover: { src: "/work/stackwise-sheet.webp", alt: "Stackwise: isometric keyboard keycaps", live: "keys" },
    images: [
      { src: "/work/stackwise-1.webp", alt: "Stackwise: front page with the wordmark and keycaps" },
      { src: "/work/stackwise-2.webp", alt: "Stackwise: a guided lesson showing the target placement and the keys to press" },
      { src: "/work/stackwise-3.webp", alt: "Stackwise: Free Play with the engine coach suggesting the best placement" },
    ],
  },
  {
    slug: "staerk",
    title: "Staerk",
    summary: "A strength-training logger: pick a body part, roll the dials, log the set, and follow your progress over time.",
    specs: [
      { label: "Started", value: "2026" },
      { label: "Status", value: "On the App Store" },
      { label: "Built with", value: "React, TypeScript, Capacitor (iOS), Supabase and Postgres" },
      { label: "Type", value: "Training logger" },
    ],
    outcome: "On the App Store",
    link: { label: "View on the App Store", href: "https://apps.apple.com/no/app/staerk-strength-tracker/id6844620021" },
    cover: { src: "/work/staerk-dial-sheet.webp", alt: "Staerk: the wordmark in white inside the app's tick dial, on black", live: "dial", mark: "/work/staerk-mark.webp" },
    images: [
      { src: "/work/staerk-1.webp", alt: "Staerk: opening screen with the wordmark on silver foil" },
      { src: "/work/staerk-2.webp", alt: "Staerk: logging a set with the reps and weight dials" },
      { src: "/work/staerk-3.webp", alt: "Staerk: progress chart ending at a new best" },
    ],
  },
  {
    slug: "kylian-football",
    title: "kylian.football",
    summary: "A daily football trivia game where the obvious answer is a backpass: give the answer few others give, and your player runs further up the pitch.",
    specs: [
      { label: "Started", value: "2026" },
      { label: "Modes", value: "A daily Deep Drive, Extra Time, themed Packs and Keepy-Uppy Party for 2-10 players" },
      { label: "Built with", value: "Next.js and TypeScript, pixel art drawn in code on a canvas" },
      { label: "Type", value: "Browser game" },
    ],
    outcome: "kylian-football.vercel.app",
    link: { label: "Play the game", href: "https://kylian-football.vercel.app/" },
    cover: {
      src: "/work/kylian-sheet.webp",
      alt: "kylian.football: the pixel wordmark on a mown pitch under a golden-hour stadium, a footballer doing keepy-uppies on the centre circle",
      live: "kylian",
      mark: "/work/kylian-mark.webp",
    },
    images: [
      { src: "/work/kylian-1.webp", alt: "kylian.football: front page with the stadium at sunset and today's Deep Drive" },
      { src: "/work/kylian-2.webp", alt: "kylian.football: a Deep Drive prompt, the player waiting on the centre circle" },
      { src: "/work/kylian-3.webp", alt: "kylian.football: the Player Creator, picking a haircut for your footballer" },
    ],
  },
  {
    slug: "artefakt-archive",
    title: "artefakt archive",
    summary: "Clothing drafted, cut and sewn by hand.",
    specs: [
      { label: "Role", value: "Designer and maker" },
      { label: "Started", value: "2024" },
      { label: "Status", value: "Ongoing" },
      { label: "Type", value: "Clothing and products" },
    ],
    outcome: "Made by hand, in very small numbers",
    cover: {
      src: "/work/artefakt-weave-sheet.webp",
      alt: "artefakt archive: the logo in white over a hand-drawn woven pattern in red, blue and teal",
      trip: "/work/artefakt-weave.webp",
      mark: "/work/artefakt-mark.webp",
    },
    images: [
      { src: "/work/som-1.webp", alt: "artefakt archive: placeholder print, front" },
      { src: "/work/som-2.webp", alt: "artefakt archive: placeholder print, profile" },
      { src: "/work/som-3.webp", alt: "artefakt archive: placeholder print, back" },
    ],
  },
  {
    slug: "huskelappen",
    title: "Huskelappen",
    summary: "Gift cards, coupons and receipts in one place, with AI that reads the receipts and reminders before anything runs out.",
    specs: [
      { label: "Started", value: "2025" },
      { label: "Status", value: "On the App Store" },
      { label: "Built with", value: "React, TypeScript, Capacitor (iOS), Supabase, Postgres and Edge Functions" },
      { label: "Type", value: "iPhone app" },
    ],
    outcome: "On the App Store",
    link: { label: "View on the App Store", href: "https://apps.apple.com/no/app/huskelappen/id6844199183" },
    cover: {
      src: "/work/huskelappen-sheet.webp",
      alt: "Huskelappen: the app icon, four translucent glass diamonds on a white tile, above the name, on warm paper",
      live: "husk",
      mark: "/work/huskelappen-mark.webp",
    },
    images: [
      { src: "/work/huskelappen-1.webp", alt: "Huskelappen: the gift card wallet, and a receipt read by AI" },
      { src: "/work/huskelappen-2.webp", alt: "Huskelappen: reminders before a deadline, and the value still to use" },
      { src: "/work/huskelappen-3.webp", alt: "Huskelappen: search, and return and exchange deadlines" },
    ],
  },
  {
    slug: "bonvivant",
    title: "bonvivant",
    // only the name is given ("DJ name: bonvivant"); summary, specs and outcome stay minimal
    summary: "DJ bonvivant.",
    specs: [{ label: "Type", value: "DJ" }],
    outcome: "DJ bonvivant",
    cover: { src: "/work/bonvivant-sheet.webp", alt: "bonvivant: the Barbershop CD on paper", live: "cd", cd: "06-barbershop" },
    // Barbershop leads (it is also the cover); the rest in their own order
    cds: [
      { name: "06-barbershop", title: "Barbershop" },
      { name: "01-rpm-stereo", title: "RPM Stereo" },
      { name: "02-calendar", title: "Calendar" },
      { name: "03-red-lotus", title: "Red Lotus" },
      { name: "04-hand-bonvivant", title: "Hand (Bonvivant)" },
      { name: "05-lounge", title: "Lounge" },
      { name: "07-lantern-festival", title: "Lantern Festival" },
      { name: "08-wrestlers", title: "Wrestlers" },
    ],
  },
];

export const getProject = (slug: string) => PROJECTS.find((p) => p.slug === slug);

// the scrolling column: one sheet per project, in project order
export const COLUMN = PROJECTS.flatMap((p) =>
  p.cover ? [{ ...p.cover, href: `/work/${p.slug}`, caption: p.title }] : [],
);
