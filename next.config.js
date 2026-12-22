// Matches requests from AI agents asking for markdown instead of HTML
// (`Accept: text/markdown`). Next anchors `has` values as a full-string regex,
// hence the surrounding `.*`.
const MARKDOWN_ACCEPT = { type: 'header', key: 'accept', value: '.*text/markdown.*' };

// eslint-disable-next-line @typescript-eslint/no-require-imports -- next.config.js is CommonJS
const consciousnessRfp = require('./app/consciousness/data/rfp.config.json');

/**
 * The RFP post that the /consciousness landing page stands in for: the one in
 * `rfp.config.json` on production deploys, `CONSCIOUSNESS_RFP_POST_ID`
 * anywhere else (post ids differ between environments). Must match
 * `rfpPostId` in `app/consciousness/data/rfp.ts`.
 */
const CONSCIOUSNESS_RFP_POST_ID =
  process.env.CONSCIOUSNESS_RFP_POST_ID ||
  (process.env.VERCEL_ENV === 'production' ? String(consciousnessRfp.productionPostId) : null);

// eslint-disable-next-line @typescript-eslint/no-require-imports -- next.config.js is CommonJS
const auditRfp = require('./app/audit/data/rfp.config.json');

/**
 * The RFP post that the /audit landing page stands in for, picked the same
 * way: `rfp.config.json` on production deploys, `AUDIT_RFP_POST_ID` anywhere
 * else. Must match `rfpPostId` in `app/audit/data/rfp.ts`.
 */
const AUDIT_RFP_POST_ID =
  process.env.AUDIT_RFP_POST_ID ||
  (process.env.VERCEL_ENV === 'production' && auditRfp.productionPostId != null
    ? String(auditRfp.productionPostId)
    : null);

// eslint-disable-next-line @typescript-eslint/no-require-imports -- next.config.js is CommonJS
const rfpLandings = require('./components/RfpLanding/landings.json');

/**
 * Landing pages registered in `components/RfpLanding/landings.json` (/knots
 * and any built since): each RFP's own page sends visitors to its landing
 * page, as above. The post is picked the same way, and by the same file, as
 * `landingRfpPostId` in `components/RfpLanding/liveRfp.ts`. A page with tabs
 * names its discussion tab's segment (`discussion`), so links to the RFP's
 * comments open that tab.
 */
const RFP_LANDING_REDIRECTS = rfpLandings.flatMap(
  ({ slug, envVar, productionPostId, discussion }) => {
    const postId =
      process.env[envVar] ||
      (process.env.VERCEL_ENV === 'production' && productionPostId != null
        ? String(productionPostId)
        : null);
    if (!postId) return [];
    return [
      ...(discussion
        ? [
            {
              source: `/rfp/${postId}/:slug/conversation`,
              destination: `/${slug}/${discussion}`,
              permanent: false,
            },
          ]
        : []),
      {
        source: `/rfp/${postId}/:path*`,
        missing: [{ type: 'query', key: 'view' }],
        destination: `/${slug}`,
        permanent: false,
      },
    ];
  }
);

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: false,
  redirects: async () => [
    // /give covers giving on ResearchHub, DAFs included.
    { source: '/giving', destination: '/give', permanent: false },
    { source: '/daf', destination: '/give#daf', permanent: false },
    // The consciousness RFP's own page sends visitors to its landing page.
    // `?view=rfp` still opens the RFP page, for its author and moderators.
    // Its comments are the theories, so links to them open that tab.
    ...(CONSCIOUSNESS_RFP_POST_ID
      ? [
          {
            source: `/rfp/${CONSCIOUSNESS_RFP_POST_ID}/:slug/conversation`,
            destination: '/consciousness/theories',
            permanent: false,
          },
          {
            source: `/rfp/${CONSCIOUSNESS_RFP_POST_ID}/:path*`,
            missing: [{ type: 'query', key: 'view' }],
            destination: '/consciousness',
            permanent: false,
          },
        ]
      : []),
    // The audit RFP's own page sends visitors to its landing page, the same
    // way, and its comments to the Discussion tab.
    ...(AUDIT_RFP_POST_ID
      ? [
          {
            source: `/rfp/${AUDIT_RFP_POST_ID}/:slug/conversation`,
            destination: '/audit/discussion',
            permanent: false,
          },
          {
            source: `/rfp/${AUDIT_RFP_POST_ID}/:path*`,
            missing: [{ type: 'query', key: 'view' }],
            destination: '/audit',
            permanent: false,
          },
        ]
      : []),
    // Every registered RFP landing page, the same way.
    ...RFP_LANDING_REDIRECTS,
    // The page's first address, from its preview (PR #1298).
    {
      source: '/orch-or/:path*',
      destination: '/consciousness',
      permanent: true,
    },
    {
      source: '/funding',
      destination: '/fund',
      permanent: false,
    },
    {
      source: '/funding/:path*',
      destination: '/fund/:path*',
      permanent: false,
    },
    {
      source: '/researchhub-journal',
      destination: '/journal',
      permanent: true,
    },
    {
      source: '/journal/:slug',
      destination: '/',
      permanent: true,
    },
    // Topic (hub) pages and the topic browser are retired.
    ...['/topic/:path*', '/hubs/:path*', '/browse'].map((source) => ({
      source,
      destination: '/',
      permanent: true,
    })),
    {
      source: '/trending',
      destination: '/',
      permanent: true,
    },
    // The leaderboard pages were removed; old links and search results land on home.
    {
      source: '/leaderboard/:path*',
      destination: '/',
      permanent: false,
    },
    // Lists were removed: anyone with a saved list, or a link to one, lands on home.
    ...['/lists', '/list/:path*'].map((source) => ({
      source,
      destination: '/',
      permanent: false,
    })),
    // Refer-a-friend is off the menus for now. Only its own page goes home:
    // invite links already shared (/referral/join) still work.
    {
      source: '/referral',
      destination: '/',
      permanent: false,
    },
    // Proposals have their own list now; /fund is the RFPs.
    {
      source: '/fund/proposals',
      destination: '/proposals',
      permanent: false,
    },
    // Addresses people still type, or follow from old links and emails.
    ...[
      ['/fund/grants', '/fund'],
      ['/bounties', '/peer-review'],
      ['/login', '/auth/signin'],
      ['/signup', '/auth/signin'],
      ['/terms', '/tos'],
      ['/contact', '/about'],
      ['/search', '/'],
    ].map(([source, destination]) => ({ source, destination, permanent: false })),
    {
      source: '/popular',
      destination: '/',
      permanent: true,
    },
    {
      source: '/latest',
      destination: '/',
      permanent: true,
    },
    {
      source: '/for-you',
      destination: '/',
      permanent: true,
    },
    {
      source: '/following',
      destination: '/',
      permanent: true,
    },
    // Retired experiment route: /feed-v2 became the homepage, and its children
    // map 1:1 onto the top-level equivalents (/feed-v2/fund -> /fund).
    {
      source: '/feed-v2',
      destination: '/',
      permanent: false,
    },
    {
      source: '/feed-v2/:path*',
      destination: '/:path*',
      permanent: false,
    },
    {
      source: '/fund/dashboard',
      destination: '/my-funding',
      permanent: true,
    },
    {
      source: '/grant/:id(\\d+)/:slug/applications',
      destination: '/rfp/:id/:slug',
      permanent: true,
    },
    {
      source: '/grant/:id(\\d+)/:slug/conversation',
      destination: '/rfp/:id/:slug',
      permanent: true,
    },
    // RFP pages moved from /grant to /rfp. Covers /grant/:id, /grant/:id/:slug
    // and anything deeper; Next carries the query string over on its own.
    {
      source: '/grant/:path*',
      destination: '/rfp/:path*',
      permanent: true,
    },
    {
      source: '/earn',
      destination: '/peer-review',
      permanent: true,
    },
    {
      source: '/earn/:path*',
      destination: '/peer-review',
      permanent: true,
    },
    {
      source: '/fund/:id(\\d+)',
      destination: '/proposal/:id',
      permanent: true,
    },
    {
      source: '/fund/:id(\\d+)/:path*',
      destination: '/proposal/:id/:path*',
      permanent: true,
    },
    // Old notebook links, as in emails: a note opens as a workspace document,
    // "new RFP" and "new proposal" open the matching draft screen, and
    // anything else lands on the start screen.
    {
      source: String.raw`/notebook/:orgSlug/:noteId(\d+)`,
      destination: '/workspace?note=:noteId',
      permanent: true,
    },
    {
      source: '/notebook/:path*',
      has: [{ type: 'query', key: 'newGrant', value: 'true' }],
      destination: '/workspace?new=rfp',
      permanent: true,
    },
    {
      source: '/notebook/:path*',
      has: [{ type: 'query', key: 'newFunding', value: 'true' }],
      destination: '/workspace?new=proposal',
      permanent: true,
    },
    {
      source: '/notebook/:path*',
      destination: '/workspace',
      permanent: true,
    },
    {
      source: '/about/tos',
      destination: '/tos',
      permanent: true,
    },
    {
      source: '/about/privacy',
      destination: '/privacy',
      permanent: true,
    },
    // Migrated ResearchHub Journal registered reports (paper → report)
    {
      source:
        '/paper/11152100/effects-of-psilocybin-and-related-compounds-on-cerebroprotection-during-ischemic-stroke-stage-1-registered-report',
      destination:
        '/report/32656/effects-of-psilocybin-and-related-compounds-on-cerebroprotection-during-ischemic-stroke-stage-1-registered-report',
      permanent: true,
    },
    {
      source:
        '/paper/11187443/enhancing-engineered-cell-therapies-for-cns-conditions-final-stage-1-registered-report',
      destination:
        '/report/32654/enhancing-engineered-cell-therapies-for-cns-conditions-stage-1-registered-report',
      permanent: true,
    },
    {
      source:
        '/paper/11191504/sleep-fragmentation-in-neuronal-a42-expressing-drosophila-replication-study-stage-1-registered-report',
      destination:
        '/report/32653/sleep-fragmentation-in-neuronal-a42-expressing-drosophila-replication-study-stage-1-registered-report',
      permanent: true,
    },
    {
      source:
        '/paper/11181913/sirt6-deficiency-in-microvascular-mural-cells-as-a-driver-of-paracrine-senescence-and-impaired-regeneration-in-ischemic-limbs-stage-1-registered-report',
      destination:
        '/report/32651/sirt6-deficiency-in-microvascular-mural-cells-as-a-driver-of-paracrine-senescence-and-impaired-regeneration-in-ischemic-limbs-stage-1-registered-report',
      permanent: true,
    },
    {
      source:
        '/paper/11152101/de-novo-protein-binder-design-for-advanced-glycation-end-products-a-computational-approach-to-targeting-age-related-glycative-damage-stage-1-registered-report',
      destination:
        '/report/32652/de-novo-protein-binder-design-for-advanced-glycation-end-products-a-computational-approach-to-targeting-age-related-glycative-damage-stage-1-registered-report',
      permanent: true,
    },
    {
      source:
        '/paper/11186571/neurosc-leveraging-pretrained-single-cell-models-for-brain-cell-classification-stage-1-registered-report',
      destination:
        '/report/32655/neurosc-leveraging-pretrained-single-cell-models-for-brain-cell-classification-stage-1-registered-report',
      permanent: true,
    },
    {
      source:
        '/paper/11257106/identifying-the-point-of-no-return-integrating-single-cell-transcriptomics-and-proteomics-to-map-irreversible-fibroblast-commitment-in-idiopathic-pulmonary-fibrosis-stage-1-registered-report',
      destination:
        '/report/32650/identifying-the-point-of-no-return-integrating-single-cell-transcriptomics-and-proteomics-to-map-irreversible-fibroblast-commitment-in-idiopathic-pulmonary-fibrosis-stage-1-registered-report',
      permanent: true,
    },
  ],
  rewrites: async () => ({
    // Markdown content negotiation: agents asking for markdown get llms.txt (a
    // markdown summary of the site) instead of the homepage HTML. Browsers never
    // send this Accept value, so they are unaffected. This has to run before
    // files because `/` is itself a page, and afterFiles rewrites only apply to
    // paths no page or file matches.
    beforeFiles: [
      {
        source: '/',
        has: [MARKDOWN_ACCEPT],
        destination: '/llms.txt',
      },
      // The page and a markdown response cannot share a segment, so the same
      // Accept header used for the homepage is rewritten to a route handler.
      {
        source: '/rfp/:id/:slug',
        has: [MARKDOWN_ACCEPT],
        destination: '/md/rfp/:id',
      },
      {
        source: '/rfp/:id(\\d+)',
        has: [MARKDOWN_ACCEPT],
        destination: '/md/rfp/:id',
      },
      {
        source: '/proposal/:id/:slug',
        has: [MARKDOWN_ACCEPT],
        destination: '/md/proposal/:id',
      },
      {
        source: '/proposal/:id(\\d+)',
        has: [MARKDOWN_ACCEPT],
        destination: '/md/proposal/:id',
      },
    ],
    // app/sitemap.ts uses generateSitemaps, which serves only /sitemap/<id>.xml,
    // and Next still reserves app/sitemap.xml for it, so the index lives at
    // another path and is rewritten to the URL crawlers expect.
    afterFiles: [
      {
        source: '/sitemap.xml',
        destination: '/sitemap-index.xml',
      },
      // The token's landing page answers at both addresses; the address bar
      // keeps the one the visitor typed.
      {
        source: '/researchcoin',
        destination: '/token',
      },
    ],
  }),
  headers: async () => [
    // Link header (RFC 8288) pointing agents at the API catalog, so they can
    // find it from the homepage response alone without parsing HTML.
    {
      source: '/',
      headers: [{ key: 'Link', value: '</.well-known/api-catalog>; rel="api-catalog"' }],
    },
    // The markdown rewrite above serves llms.txt, which is labelled text/plain
    // by default; agents need text/markdown to know they got markdown. Headers
    // match the original request path, so this targets `/`, not `/llms.txt`.
    {
      source: '/',
      has: [MARKDOWN_ACCEPT],
      headers: [{ key: 'Content-Type', value: 'text/markdown; charset=utf-8' }],
    },
    {
      source: '/rfp/:id/:slug',
      has: [MARKDOWN_ACCEPT],
      headers: [{ key: 'Content-Type', value: 'text/markdown; charset=utf-8' }],
    },
    {
      source: '/rfp/:id(\\d+)',
      has: [MARKDOWN_ACCEPT],
      headers: [{ key: 'Content-Type', value: 'text/markdown; charset=utf-8' }],
    },
    {
      source: '/proposal/:id/:slug',
      has: [MARKDOWN_ACCEPT],
      headers: [{ key: 'Content-Type', value: 'text/markdown; charset=utf-8' }],
    },
    {
      source: '/proposal/:id(\\d+)',
      has: [MARKDOWN_ACCEPT],
      headers: [{ key: 'Content-Type', value: 'text/markdown; charset=utf-8' }],
    },
    // ARD (agenticresourcediscovery.org) requires the capability manifest to be
    // readable cross-origin.
    {
      source: '/.well-known/ai-catalog.json',
      headers: [{ key: 'Access-Control-Allow-Origin', value: '*' }],
    },
    {
      source: '/:path*',
      headers: [
        {
          key: 'Permissions-Policy',
          value:
            'camera=(self "https://*.withpersona.com/"), geolocation=(), gyroscope=(), microphone=(self "https://*.withpersona.com/")',
        },
        {
          key: 'Referrer-Policy',
          value: 'strict-origin-when-cross-origin',
        },
        {
          key: 'X-Content-Type-Options',
          value: 'nosniff',
        },
        {
          key: 'X-Frame-Options',
          value: 'SAMEORIGIN',
        },
        {
          key: 'X-Robots-Tag',
          value: 'index, follow',
        },
      ],
    },
    {
      source: '/md/:path*',
      headers: [{ key: 'X-Robots-Tag', value: 'noindex' }],
    },
    {
      // The OAuth consent page must never be framed or indexed
      source: '/oauth/authorize',
      headers: [
        { key: 'Content-Security-Policy', value: "frame-ancestors 'none'" },
        { key: 'X-Frame-Options', value: 'DENY' },
        { key: 'X-Robots-Tag', value: 'noindex' },
      ],
    },
  ],
  images: {
    unoptimized: false,
    minimumCacheTTL: 60 * 60 * 24 * 30, // 30 days
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
      {
        protocol: 'https',
        hostname: 'storage.prod.researchhub.com',
      },
      {
        protocol: 'https',
        hostname: 'pbs.twimg.com',
      },
      {
        protocol: 'https',
        hostname: 'lh3.googleusercontent.com',
      },
      {
        protocol: 'https',
        hostname: 'storage.staging.researchhub.com',
      },
      {
        protocol: 'https',
        hostname: 'storage.dev.researchhub.com',
      },
      {
        protocol: 'https',
        hostname: 'iiif.elifesciences.org',
      },
      {
        protocol: 'https',
        hostname: 'researchhub-dev-storage.s3.amazonaws.com',
      },
    ],
    formats: ['image/webp', 'image/avif'],
    qualities: [75, 95],
  },
  productionBrowserSourceMaps: process.env.VERCEL_ENV === 'preview',
  modularizeImports: {
    'lodash-es': {
      transform: 'lodash-es/{{member}}',
    },
  },
  compress: true,
  turbopack: {
    resolveAlias: {
      '@': __dirname,
    },
  },
  experimental: {
    scrollRestoration: true,
  },
};

module.exports = nextConfig;
