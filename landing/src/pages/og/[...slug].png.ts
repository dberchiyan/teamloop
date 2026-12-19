import type { APIRoute, GetStaticPaths } from 'astro';
import sharp from 'sharp';

interface OgCard {
  readonly slug: string;
  readonly eyebrow: string;
  readonly lineOne: string;
  readonly lineTwo: string;
  readonly summary: string;
}

const OG_CARDS: readonly OgCard[] = [
  {
    slug: 'home',
    eyebrow: 'DELIVERY WORKSPACE',
    lineOne: 'Ship every product',
    lineTwo: 'on one calm board.',
    summary: 'Teams, products, and 5-stage Kanban boards with PostgreSQL 18 RLS.',
  },
  {
    slug: 'privacy',
    eyebrow: 'TEAMLOOP LEGAL',
    lineOne: 'Privacy Policy',
    lineTwo: 'Zero tracking cookies.',
    summary: 'Session security, Argon2id hashing, and tenant row-level isolation.',
  },
  {
    slug: 'terms',
    eyebrow: 'TEAMLOOP LEGAL',
    lineOne: 'Terms of Use',
    lineTwo: 'Clear workspace rules.',
    summary: 'Acceptable use for Teamloop workspaces and public demo accounts.',
  },
];

const escapeXml = (value: string): string =>
  value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');

export const prerender = true;

export const getStaticPaths: GetStaticPaths = () =>
  OG_CARDS.map((card) => ({
    params: { slug: card.slug },
    props: { card },
  }));

export const GET: APIRoute = async ({ props }) => {
  const { card } = props as { card: OgCard };
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
    <defs>
      <radialGradient id="g" cx="85%" cy="15%" r="55%">
        <stop offset="0%" stop-color="#3b8f64" stop-opacity="0.28"/>
        <stop offset="100%" stop-color="#141414" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="1200" height="630" fill="#e5e5e2"/>
    <rect x="44" y="44" width="1112" height="542" rx="36" fill="#141414"/>
    <rect x="44" y="44" width="1112" height="542" rx="36" fill="url(#g)"/>
    <rect x="100" y="100" width="64" height="64" rx="19" fill="#1e2420" stroke="#ffffff" stroke-opacity="0.16" stroke-width="1.5"/>
    <path d="M119.5 138.8V127.6C119.5 122 124 117.6 129.5 117.6H144.5" fill="none" stroke="#f7f7f4" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M144.5 125.2V136.4C144.5 142 140 146.4 134.5 146.4H119.5" fill="none" stroke="#80d9a7" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
    <rect x="126.2" y="129.5" width="11.6" height="5" rx="2.5" fill="#f7f7f4"/>
    <text x="184" y="144" fill="#f5f5f3" font-family="system-ui, -apple-system, sans-serif" font-size="34" font-weight="700" letter-spacing="-1">Teamloop</text>
    <text x="100" y="230" fill="#a8a8a8" font-family="system-ui, -apple-system, sans-serif" font-size="18" font-weight="700" letter-spacing="3">${escapeXml(card.eyebrow)}</text>
    <text x="100" y="325" fill="#f5f5f3" font-family="system-ui, -apple-system, sans-serif" font-size="72" font-weight="700" letter-spacing="-2.5">${escapeXml(card.lineOne)}</text>
    <text x="100" y="410" fill="#9bd8b2" font-family="system-ui, -apple-system, sans-serif" font-size="72" font-weight="700" letter-spacing="-2.5">${escapeXml(card.lineTwo)}</text>
    <text x="100" y="486" fill="#bdbdbd" font-family="system-ui, -apple-system, sans-serif" font-size="26" font-weight="500">${escapeXml(card.summary)}</text>
    <text x="100" y="544" fill="#8b8b8b" font-family="system-ui, -apple-system, sans-serif" font-size="20" font-weight="700">teamloop.dberchiyan.com</text>
  </svg>`;

  const pngBuffer = await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toBuffer();

  return new Response(new Uint8Array(pngBuffer), {
    headers: {
      'content-type': 'image/png',
    },
  });
};
