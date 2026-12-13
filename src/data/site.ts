// All page copy lives here so components stay presentational.
// Text is copied verbatim from the reference; replace with portfolio content later.

export const brand = { name: 'IAN ASSER', fullName: 'Ian Asser C.', year: new Date().getFullYear() }; // year = build year

export const nav = {
  // Shop isn't built yet: clicking it shows this notice instead of navigating
  primary: { label: 'Shop', notice: 'Welding under way, Stay Tuned!!!' },
  links: [
    { label: 'About', href: '#about' }, // hero (was "About" → #)
    { label: 'Experience', href: '#experience' }, // was "Collections"
    { label: 'Education', href: '#education' }, // was "Mission"
    { label: 'Credentials', href: '#personal-info' }, // hero right panel (was "Journal" → #)
  ],
  // black block at the header's right end (was "Cart (02)"); opens the Build with me form
  hire: { label: 'Hire me', href: '#build-with-me' },
};

export const hero = {
  // two-line label above the headline (was "Spring / Summer 2024 / Collection 003")
  tagline: ['Don’t let me hold your tools', 'or your vehicles will get wings'],
  railCode: `Portfolio / ${new Date().getFullYear()}`, // vertical left-rail label (was "003 / SS24")
  // each array item = one line; dark = ink, accent = orange
  headline: { dark: ['Ian Asser C.'], accent: ['Heavy', 'Equipment', 'Technician'] }, // was "Mechanical Engineer"; 3 lines — "Heavy Equipment" on one line is too wide for the column
  blurb: ['Engines, machines and', 'everything that moves.', 'Diagnosed. Repaired.', 'Built to keep running.'],
  cta: { label: 'Build with me', href: '#build-with-me' }, // opens the contact dialog
  scroll: 'Scroll to discover',
  lookbook: 'Ready to work', // vertical label on the photo (was "Lookbook 003")
  photo: {
    // previous photos: originals kept in assets/originals/ (hero-lookbook, hero-portrait-shelves) — re-grade to restore
    src: '/images/hero-portrait-barstool.jpg',
    alt: 'Ian Asser in a cream short-sleeve shirt, grey trousers and amber-tinted glasses sitting on a woven bar stool under pendant lamps',
    width: 715,
    height: 894,
    position: '56% 50%', // keeps the subject centred when the column crops the sides
  },
};

// "Build with me" contact form (front end only for now — not sent anywhere yet)
export const contact = {
  id: 'build-with-me', // also works as a link: /#build-with-me opens the form
  title: 'Build with me',
  intro: 'Tell me about the job or the project. I’ll get back to you by email.',
  fields: {
    firstName: { label: 'First name', autocomplete: 'given-name' },
    lastName: { label: 'Last name', autocomplete: 'family-name' },
    email: { label: 'Email', autocomplete: 'email', placeholder: 'you@example.com' },
    company: { label: 'Company / Business / Trade name', autocomplete: 'organization', optional: 'Optional' },
    message: { label: 'Message', placeholder: 'What are we building?' },
  },
  errors: {
    firstName: 'Enter your first name',
    lastName: 'Enter your last name',
    email: 'Enter a valid email address',
    message: 'Add a short message (at least 10 characters)',
  },
  submit: 'Send message',
  sending: 'Sending…',
  success: {
    title: 'Message sent',
    text: 'Thanks, {name}. I’ll reply to {email} soon.',
    close: 'Close',
  },
};

export type InfoItem = { id: string; label: string; value: string | null; href?: string; external?: boolean };

export const featuredProduct = {
  index: 'ID', // small orange tag above "Personal Information" + in the credential preview header (was "003")
  name: 'Personal Information', // was "Eco-Tec Shell Jacket" + "$299.00 USD"
  price: '', // empty = line hidden
  description: 'My credentials in one place: full name, contact number, email and resume (CV).',
  // "Color" picker → personal info picker. The chosen item's value is shown in the line above it.
  // href = clickable (tel:/mailto:/url); external = opens in a new tab. value null = not provided yet.
  info: [
    { id: 'full-name', label: 'Full name', value: 'Ian Asser Mudlong Casipit' },
    { id: 'contact', label: 'Contact number', value: '09555888187', href: 'tel:09555888187' },
    { id: 'email', label: 'Email', value: 'casipitianasser29@gmail.com', href: 'mailto:casipitianasser29@gmail.com' },
    { id: 'facebook', label: 'Facebook', value: 'facebook.com/ianasser.casipit', href: 'https://www.facebook.com/ianasser.casipit', external: true },
    { id: 'instagram', label: 'Instagram', value: null }, // TODO: user will provide
  ] as InfoItem[],
  infoPending: 'Coming soon',
  // "Size" picker → credentials picker (documents not attached yet)
  credentials: {
    label: 'Credentials',
    placeholder: 'Select credential',
    options: ['CV', 'Government ID', 'Biography'],
  },
  // "Add to cart" → Download. Put each file in public/files/ and set its path here, e.g. CV: '/files/ian-asser-cv.pdf'.
  download: {
    label: 'Download',
    files: { CV: null, 'Government ID': null, Biography: null } as Record<string, string | null>,
    needChoice: 'Select a credential first',
    notReady: '{name} isn’t available yet',
    hint: 'Click Download to download the selected credential', // replaces "Size guide"
  },
  // Portrait preview that opens when a credential is picked (empty for now)
  preview: {
    label: 'Credential preview',
    empty: 'Preview coming soon',
    close: 'Close preview',
  },
};

export const mission = {
  title: 'Education', // was "Our mission"
  lines: ['From the classroom', 'to the workshop floor.', 'Always learning.'], // was "To reduce impact. / To rethink production. / To inspire change."
  cta: { label: 'View credentials', href: '#personal-info' }, // was "Learn more" → #
  badge: 'Syntax Technology Solutions •', // round badge text around the Syntax "S" logo (was "Conscious by design • Made to last •" + leaf)
  badgeCompany: 'Syntax Technology Solutions',
  stats: [
    // was Carbon offset / 12.4K / KG CO₂ saved
    {
      label: 'College',
      value: 'Monark Foundation Inc.',
      href: 'https://www.facebook.com/monarkfoundationsanpedro',
      badges: [
        { icon: 'graduate', label: 'Graduate' },
        { icon: 'verified', label: 'Verified' },
        { icon: 'shield-check', label: 'Legit' },
      ],
    },
    // was Water saved / 8.7M / Liters
    {
      label: 'Senior High School',
      value: 'Tabuk City National High School',
      badges: [
        { icon: 'graduate', label: 'Graduate' },
        { icon: 'verified', label: 'Verified' },
        { icon: 'shield-check', label: 'Legit' },
      ],
    },
    // was Recycled materials / 78% / Of all products
    {
      label: 'Elementary',
      value: 'Casigayan Elementary School',
      badges: [
        { icon: 'graduate', label: 'Graduate' },
        { icon: 'verified', label: 'Verified' },
        { icon: 'shield-check', label: 'Legit' },
      ],
    },
  ],
  // last cell (was "Certified B Corp" + B Corp logo): kept empty for the user's future company
  certification: 'This spot is reserved for my own company in the future.',
};

// Experience carousel cards — EMPTY for now (user removed all the old product contents:
// names, prices, scorecards, Quick view / Add to cart). Add fields here when real experience entries come.
// Placeholder state: left half = "No experience yet…" + an encouraging line, right half = dark image-frame skeleton.
export type Product = { index: string; phrase: string };

export const products: Product[] = [
  { index: '01', phrase: 'Be the first name on this card.' },
  { index: '02', phrase: 'Your machine could be my next chapter.' },
  { index: '03', phrase: 'Hire me and you’ll be part of my life.' }, // centre card (startIndex 2) — user's own line
  { index: '04', phrase: 'Every great story starts with a first job.' },
  { index: '05', phrase: 'This spot is waiting for your project.' },
];

export const experienceEmpty = {
  label: 'No experience yet…',
  cta: { label: 'Build with me', href: '#build-with-me' }, // opens the contact form
  imageAlt: 'Photo coming soon',
};

export const collection = {
  title: 'The experience', // was "The collection"
  blurb: 'Every job is diagnosed with purpose. Explore the machines I keep running.', // was "Each piece is engineered with purpose. Explore the future of fashion."
  startIndex: 2,
};

export const features = [
  // was Sustainable / Durable / Transparent / Circular (TERRAIN) — now how Ian works on machines
  { icon: 'target', title: 'Diagnose', text: ['Find the real fault.', 'Fix it once.'] },
  { icon: 'wrench', title: 'Repair', text: ['Back to work fast.', 'Built to keep running.'] },
  { icon: 'shield-check', title: 'Safety', text: ['Every bolt checked.', 'No shortcuts.'] },
  { icon: 'cycle', title: 'Maintain', text: ['Preventive care.', 'Less downtime.'] },
] as const;

// Footer (was TERRAIN Shop / Company / Support / "Stay in the loop" newsletter / IG TW FB YT).
// A link without href renders as plain text. `contact: true` = opens the "Build with me" form.
export type FooterLink = { label: string; href?: string; external?: boolean; contact?: boolean };
export const footer: {
  role: string;
  columns: { title: string; links: FooterLink[] }[];
  cta: { title: string; text: string[]; button: string };
  socials: FooterLink[];
} = {
  role: 'Heavy Equipment Technician',
  columns: [
    {
      title: 'Explore',
      links: [
        { label: 'Experience', href: '#experience' },
        { label: 'Education', href: '#education' },
        { label: 'Credentials', href: '#personal-info' },
        { label: 'Build with me', href: '#build-with-me', contact: true },
      ],
    },
    {
      // plain text (no links) — edit to the user's actual services
      title: 'Services',
      links: [
        { label: 'Engine diagnostics' },
        { label: 'Repair & overhaul' },
        { label: 'Preventive maintenance' },
        { label: 'Hydraulics & electrical' },
      ],
    },
    {
      title: 'Contact',
      links: [
        { label: '0955 588 8187', href: 'tel:09555888187' },
        { label: 'Facebook', href: 'https://www.facebook.com/ianasser.casipit', external: true },
        { label: 'Send a message', href: '#build-with-me', contact: true },
        // TODO(user): email + Instagram once provided
      ],
    },
  ],
  cta: {
    title: 'Got a machine down?',
    text: ['Tell me what’s wrong.', 'I’ll get it running again.'],
    button: 'Build with me',
  },
  socials: [{ label: 'FB', href: 'https://www.facebook.com/ianasser.casipit', external: true }],
};
