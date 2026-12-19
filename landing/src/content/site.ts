export interface NavItem {
  readonly label: string;
  readonly href: string;
}

export interface FooterCopy {
  readonly tagline: string;
  readonly statusLabel: string;
  readonly stack: readonly string[];
  readonly productHeading: string;
  readonly workspaceHeading: string;
  readonly legalHeading: string;
  readonly copyright: string;
  readonly backToTopLabel: string;
}

export interface SiteConfig {
  readonly name: string;
  readonly url: string;
  readonly appLoginPath: string;
  readonly appRegisterPath: string;
  readonly githubUrl: string;
  readonly defaultTitle: string;
  readonly defaultDescription: string;
  readonly nav: readonly NavItem[];
  readonly legalLinks: readonly NavItem[];
  readonly primaryCtaLabel: string;
  readonly secondaryCtaLabel: string;
  readonly signInLabel: string;
  readonly footer: FooterCopy;
  readonly lastModifiedIso: string;
}

const rawSiteUrl =
  (typeof process !== 'undefined' ? process.env['SITE_URL'] : undefined) ?? 'https://teamloop.dberchiyan.com';

export const SITE: SiteConfig = {
  name: 'Teamloop',
  url: rawSiteUrl.replace(/\/+$/, ''),
  appLoginPath: '/login',
  appRegisterPath: '/register',
  githubUrl: 'https://github.com/dberchiyan/teamloop',
  defaultTitle: 'Teamloop | Teams, products, and Kanban boards',
  defaultDescription:
    'Organize delivery teams, link products, and move tasks from backlog to done with PostgreSQL row-level isolation.',
  nav: [
    { label: 'Features', href: '#features' },
    { label: 'Workflow', href: '#workflow' },
    { label: 'Roles', href: '#roles' },
    { label: 'FAQ', href: '#faq' },
  ],
  legalLinks: [
    { label: 'Privacy', href: '/privacy' },
    { label: 'Terms', href: '/terms' },
  ],
  primaryCtaLabel: 'Open workspace',
  secondaryCtaLabel: 'Try live demo',
  signInLabel: 'Sign in',
  footer: {
    tagline: 'Teams, products, and 5-stage Kanban boards backed by PostgreSQL 18 row-level isolation.',
    statusLabel: 'Multi-tenant RLS · Zero trackers',
    stack: ['Hono', 'React', 'PostgreSQL 18', 'OpenAPI 3.1'],
    productHeading: 'Product',
    workspaceHeading: 'Workspace',
    legalHeading: 'Legal',
    copyright: 'Teamloop · Open-source delivery workspace.',
    backToTopLabel: 'Back to top',
  },
  lastModifiedIso: '2026-12-10',
};
