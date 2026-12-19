export interface LegalSection {
  readonly heading: string;
  readonly paragraphs: readonly string[];
}

export interface LegalPageContent {
  readonly title: string;
  readonly description: string;
  readonly eyebrow: string;
  readonly updatedOn: string;
  readonly intro: string;
  readonly sections: readonly LegalSection[];
}

export const PRIVACY_CONTENT: LegalPageContent = {
  title: 'Privacy Policy | Teamloop',
  description: 'How Teamloop handles account data, session cookies, and workspace records with zero ad tracking.',
  eyebrow: 'Legal',
  updatedOn: 'December 10, 2026',
  intro:
    'Teamloop collects only the data required to authenticate you and store your workspace teams, products, and tasks. This landing site sets no tracking cookies and loads no third-party analytics.',
  sections: [
    {
      heading: 'What this landing site collects',
      paragraphs: [
        'Nothing beyond standard web server access logs needed for security and uptime. We do not embed third-party analytics scripts, advertising pixels, or social trackers.',
      ],
    },
    {
      heading: 'Workspace account and session data',
      paragraphs: [
        'When you register or sign in to the Teamloop application, we store your name, work email address, role, and an Argon2id password hash. Active sessions store a SHA-256 session token hash, CSRF token hash, IP address, and user agent so you can revoke access and prevent abuse.',
        'Expired sessions and rate-limit counters are purged automatically on a scheduled retention job.',
      ],
    },
    {
      heading: 'Tenant isolation and security',
      paragraphs: [
        'Workspace data is isolated per tenant using PostgreSQL Row-Level Security policies and scoped queries. Password hashes and session tokens are never logged or returned in API responses.',
      ],
    },
    {
      heading: 'Demo environment notice',
      paragraphs: [
        'The public demo workspace uses fictional US studio data only. Do not enter confidential personal or production company data into shared demo accounts.',
      ],
    },
  ],
};

export const TERMS_CONTENT: LegalPageContent = {
  title: 'Terms of Use | Teamloop',
  description: 'Terms governing use of the Teamloop workspace application and public demo environment.',
  eyebrow: 'Legal',
  updatedOn: 'December 10, 2026',
  intro: 'By accessing this site or using the Teamloop workspace application, you agree to these concise terms.',
  sections: [
    {
      heading: 'Acceptable use',
      paragraphs: [
        'Use Teamloop for legitimate team, product, and task management. Do not attempt to bypass authentication, probe other tenants, overload rate limits, or upload unlawful content.',
      ],
    },
    {
      heading: 'Public demo accounts',
      paragraphs: [
        'Seeded demo accounts are provided for product evaluation and may be reset at any time without notice. Avoid storing real customer secrets or sensitive personal records in the demo environment.',
      ],
    },
    {
      heading: 'Availability and warranty',
      paragraphs: [
        'Teamloop is provided as-is without warranties of uninterrupted availability. For self-hosted deployments, you control your own database backups, TLS certificates, and access policies.',
      ],
    },
  ],
};
