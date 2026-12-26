export type FeatureMockId = 'overview' | 'board' | 'team' | 'drawer';

export interface ProofItem {
  readonly value: string;
  readonly label: string;
}

export interface DemoChapter {
  readonly name: string;
  readonly caption: string;
}

export interface FeatureItem {
  readonly id: string;
  readonly mock: FeatureMockId;
  readonly eyebrow: string;
  readonly title: string;
  readonly summary: string;
  readonly highlights: readonly string[];
  readonly dialogTitle: string;
  readonly dialogIntro: string;
  readonly dialogSpecs: readonly { readonly term: string; readonly detail: string }[];
  readonly mockAriaLabel: string;
}

export interface WorkflowStep {
  readonly number: string;
  readonly title: string;
  readonly body: string;
  readonly outputLabel: string;
  readonly outputValue: string;
}

export interface RoleCard {
  readonly badge: string;
  readonly title: string;
  readonly summary: string;
  readonly permissions: readonly string[];
}

export interface SecurityFact {
  readonly label: string;
  readonly value: string;
  readonly detail: string;
}

export interface FaqItem {
  readonly question: string;
  readonly answer: string;
}

export interface LandingContent {
  readonly hero: {
    readonly eyebrow: string;
    readonly titleLineOne: string;
    readonly titleAccent: string;
    readonly lede: string;
    readonly proof: readonly ProofItem[];
    readonly demoHint: string;
    readonly sceneLabel: string;
    readonly demo: {
      readonly playLabel: string;
      readonly pauseLabel: string;
      readonly chaptersLabel: string;
      readonly chapters: readonly DemoChapter[];
    };
  };
  readonly features: {
    readonly eyebrow: string;
    readonly titleLead: string;
    readonly titleAccent: string;
    readonly lede: string;
    readonly inspectLabel: string;
    readonly closeLabel: string;
    readonly items: readonly FeatureItem[];
  };
  readonly workflow: {
    readonly eyebrow: string;
    readonly titleLead: string;
    readonly titleAccent: string;
    readonly lede: string;
    readonly steps: readonly WorkflowStep[];
  };
  readonly roles: {
    readonly eyebrow: string;
    readonly titleLead: string;
    readonly titleAccent: string;
    readonly lede: string;
    readonly cards: readonly RoleCard[];
    readonly securityTitle: string;
    readonly securityFacts: readonly SecurityFact[];
  };
  readonly faq: {
    readonly eyebrow: string;
    readonly titleLead: string;
    readonly titleAccent: string;
    readonly lede: string;
    readonly items: readonly FaqItem[];
  };
  readonly closing: {
    readonly eyebrow: string;
    readonly titleLead: string;
    readonly titleAccent: string;
    readonly lede: string;
    readonly note: string;
  };
  readonly notFound: {
    readonly eyebrow: string;
    readonly title: string;
    readonly body: string;
    readonly backLabel: string;
  };
}

export const LANDING: LandingContent = {
  hero: {
    eyebrow: 'Delivery workspace',
    titleLineOne: 'Ship every product',
    titleAccent: 'on one calm board.',
    lede: 'Pair dedicated teams with the products they own. Move tasks across 5 clear stages with role policies and PostgreSQL row-level isolation built in.',
    proof: [
      { value: '5', label: 'Board stages' },
      { value: '3', label: 'Delivery roles' },
      { value: 'RLS', label: 'Tenant isolation' },
      { value: '0', label: 'Third-party trackers' },
    ],
    demoHint: 'Sign in with a seeded studio account on /login or register your own workspace.',
    sceneLabel: 'Animated walkthrough of one task moving from To Do to Done on the Teamloop board',
    demo: {
      playLabel: 'Play demo',
      pauseLabel: 'Pause demo',
      chaptersLabel: 'Demo chapters',
      chapters: [
        { name: 'Create', caption: 'A task lands in its story in one line.' },
        { name: 'Assign', caption: 'One owner, picked from the pod that ships the product.' },
        { name: 'Move', caption: 'Drag it across 5 clear stages. The board keeps count.' },
        { name: 'Review', caption: 'Checklist, status, and QA sign-off live in one drawer.' },
        { name: 'Ship', caption: 'Done closes the story. The whole studio sees it ship.' },
      ],
    },
  },
  features: {
    eyebrow: 'Product tour',
    titleLead: 'Every delivery view',
    titleAccent: 'built to stay legible.',
    lede: 'Switch between portfolio health, 5-stage Kanban boards, team pods, and a detached task drawer without losing context.',
    inspectLabel: 'Inspect details',
    closeLabel: 'Close',
    items: [
      {
        id: 'portfolio',
        mock: 'overview',
        eyebrow: '01 / Portfolio',
        title: 'See every product and pod at a glance.',
        summary:
          'Track active products, delivery velocity, and open work from one studio overview. Each product keeps its own key prefix and owning team.',
        highlights: [
          'Unique key prefix per product (WRK, WKL, CRN, KHV)',
          'Live progress breakdown across all 5 board stages',
          'One team can own multiple products without mixing boards',
        ],
        dialogTitle: 'Portfolio and delivery overview',
        dialogIntro:
          'Your overview pulls live counts from every product board in your workspace so leads spot bottlenecks before standup.',
        dialogSpecs: [
          { term: 'Product lifecycle', detail: 'Active, paused, and archived states with filterable cards.' },
          { term: 'Atomic task keys', detail: 'Sequential per-product task numbers generated inside a transaction.' },
          {
            term: 'Tenant isolation',
            detail: 'Every product query runs inside a tenant-scoped PostgreSQL transaction.',
          },
        ],
        mockAriaLabel: 'Drawn studio overview showing delivery velocity, active products, and open counts',
      },
      {
        id: 'boards',
        mock: 'board',
        eyebrow: '02 / Boards',
        title: 'Move tasks across 5 stages by pointer or keyboard.',
        summary:
          'Every product gets a dedicated board with Backlog, To Do, In Progress, In Review, and Done. Drag cards smoothly or switch to List view.',
        highlights: [
          'Spring-assisted drag-and-drop plus accessible List view',
          'Filter instantly by text, priority, or assignee',
          'Optimistic concurrency prevents silent overwrites',
        ],
        dialogTitle: '5-stage Kanban board and List view',
        dialogIntro:
          'Boards stay responsive up to 500 tasks per product with deterministic column ordering and version checks on every edit.',
        dialogSpecs: [
          { term: 'Stages', detail: 'Backlog, To Do, In Progress, In Review, and Done.' },
          { term: 'Concurrency', detail: 'Every task carries a version counter; stale writes return 409.' },
          { term: 'Permissions', detail: 'Any member of the owning team can create, edit, and move tasks.' },
        ],
        mockAriaLabel: 'Drawn 5-stage Kanban board showing Backlog, To Do, In Progress, In Review, and Done columns',
      },
      {
        id: 'teams',
        mock: 'team',
        eyebrow: '03 / Teams',
        title: 'Match real studio pods to clear role rules.',
        summary:
          'Group Project Managers, Full-Stack Developers, and QA engineers into dedicated pods. Server policies enforce every boundary automatically.',
        highlights: [
          'Explicit PM, Developer, and QA roles enforced in the API',
          'Assign members across teams without duplicating accounts',
          'Workspace scoping blocks cross-team task mutations',
        ],
        dialogTitle: 'Delivery pods and role enforcement',
        dialogIntro:
          'Role checks live on the backend route policies, never only in the interface, so direct API calls follow the same rules.',
        dialogSpecs: [
          { term: 'Project Manager', detail: 'Creates and edits teams, members, products, and any task.' },
          { term: 'Developer and QA', detail: 'Creates, edits, and moves tasks on their own teams boards.' },
          { term: 'Task deletion', detail: 'Creators can delete their own tasks; PMs can moderate any task.' },
        ],
        mockAriaLabel:
          'Drawn team pods screen showing Cobalt, Vega, and Meridian pods with PM, Developer, and QA roles',
      },
      {
        id: 'drawer',
        mock: 'drawer',
        eyebrow: '04 / Focus',
        title: 'Inspect any task without leaving the board.',
        summary:
          'Click a card to slide in the detached task drawer, or press Command K to jump straight to a product, view, or task from anywhere.',
        highlights: [
          'Detached slide-over drawer keeps surrounding columns visible',
          'Command palette jumps across products and pages in 2 keystrokes',
          'System light and dark themes built on OKLCH surface tokens',
        ],
        dialogTitle: 'Detached task inspector and command finder',
        dialogIntro:
          'Keep your spatial memory of the board intact while editing status, priority, assignee, due date, and notes.',
        dialogSpecs: [
          { term: 'Keyboard first', detail: 'Full keyboard navigation, Escape to close, focus restored on exit.' },
          { term: 'Mobile layout', detail: 'Floating bottom tab bar and touch-friendly drawers on phones.' },
          { term: 'Typography', detail: 'Self-hosted variable Urbanist font with tabular figures for counts.' },
        ],
        mockAriaLabel: 'Drawn detached task inspector drawer alongside a Command K quick finder dialog',
      },
    ],
  },
  workflow: {
    eyebrow: 'How it works',
    titleLead: 'From fresh workspace',
    titleAccent: 'to shipped sprint in 3 steps.',
    lede: 'No sprawling configuration screens. Set up your studio structure in minutes and hand each pod a board that stays fast.',
    steps: [
      {
        number: '01',
        title: 'Create your workspace and pods',
        body: 'Register an isolated tenant workspace, invite developers and QA engineers, and group them into delivery pods.',
        outputLabel: 'Workspace pods',
        outputValue: 'Cobalt · Vega · Meridian',
      },
      {
        number: '02',
        title: 'Link each product to its team',
        body: 'Give every product a short task prefix like WRK or WKL, pick its status, and assign the owning pod.',
        outputLabel: 'Product prefixes',
        outputValue: 'WRK · WKL · CRN · KHV',
      },
      {
        number: '03',
        title: 'Run delivery from Backlog to Done',
        body: 'Anyone on the pod creates tasks, drags cards through review, and tracks live completion velocity on the overview.',
        outputLabel: 'Board pipeline',
        outputValue: 'Backlog -> In Review -> Done',
      },
    ],
  },
  roles: {
    eyebrow: 'Roles and security',
    titleLead: 'Clear permissions',
    titleAccent: 'backed by PostgreSQL 18.',
    lede: 'Every workspace runs with strict tenant boundaries, revocable server sessions, and typed contracts from database to browser.',
    cards: [
      {
        badge: 'PM',
        title: 'Project Manager',
        summary: 'Owns studio structure, pod membership, product setup, and full board moderation.',
        permissions: [
          'Create and update teams, members, and roles',
          'Create, pause, or archive products and assign pods',
          'Create, move, edit, and remove any board task',
        ],
      },
      {
        badge: 'DEV',
        title: 'Full-Stack Developer',
        summary: 'Builds and ships tasks across assigned product boards with zero administrative clutter.',
        permissions: [
          'View assigned teams, products, and full studio overview',
          'Create, edit, prioritize, and move tasks across all 5 stages',
          'Remove tasks they created while respecting pod boundaries',
        ],
      },
      {
        badge: 'QA',
        title: 'QA Engineer',
        summary: 'Verifies work in review, logs regression tasks, and closes verified tickets cleanly.',
        permissions: [
          'Log bugs directly into Backlog or To Do with priorities',
          'Move cards between In Review, In Progress, and Done',
          'Filter boards by assignee, priority, or keyword in List view',
        ],
      },
    ],
    securityTitle: 'Built for multi-tenant isolation from day 1',
    securityFacts: [
      {
        label: 'Database',
        value: 'PostgreSQL 18 RLS',
        detail: 'Composite tenant keys and row-level security bound per transaction.',
      },
      {
        label: 'Sessions',
        value: 'Revocable + CSRF',
        detail: 'HttpOnly SameSite cookies, max 10 active sessions, double-submit CSRF.',
      },
      {
        label: 'Passwords',
        value: 'Argon2id',
        detail: 'Memory-hard password hashing with database-backed rate limiting.',
      },
      {
        label: 'Contracts',
        value: 'Zod + OpenAPI 3.1',
        detail: 'Shared schemas validated at runtime and synced to the frontend client.',
      },
    ],
  },
  faq: {
    eyebrow: 'Questions',
    titleLead: 'Straight answers',
    titleAccent: 'before you sign in.',
    lede: 'Everything you need to know about trying the live demo, workspace isolation, and permissions.',
    items: [
      {
        question: 'Can I explore Teamloop without creating my own data first?',
        answer:
          'Yes. The live app includes a seeded studio workspace (OSDB) with 3 teams, 4 products, and 34 realistic tasks across all 5 board stages. Demo sign-in details are listed in the repository README, or you can register a clean workspace on /register.',
      },
      {
        question: 'Can one team own more than one product?',
        answer:
          'Yes. Each product links to a single owning team, and one team can own multiple products. Each product keeps its own key prefix and separate Kanban board.',
      },
      {
        question: 'Who can create and move tasks on a product board?',
        answer:
          'Every active member of the owning team (Project Manager, Developer, or QA) can create tasks, update details, assign owners, and move cards across all 5 columns. Members outside the owning team are blocked by API policies.',
      },
      {
        question: 'How is workspace data isolated between companies?',
        answer:
          'Every tenant-owned table carries a tenant_id column, composite foreign keys, and PostgreSQL Row-Level Security policies enforced inside each request transaction.',
      },
      {
        question: 'Does the board work on phones and with a keyboard?',
        answer:
          'Yes. Phones switch to a floating bottom tab bar and touch-friendly task drawers. Desktop users can switch to accessible List view, move stages inside the task drawer, and open the quick finder with Command K.',
      },
    ],
  },
  closing: {
    eyebrow: 'Start now',
    titleLead: 'Ready to run calmer',
    titleAccent: 'product delivery?',
    lede: 'Create an isolated workspace in seconds or sign in to the live OSDB studio demo to test boards, pods, and role boundaries.',
    note: 'No credit card, no trackers, and full source available on GitHub.',
  },
  notFound: {
    eyebrow: 'Error 404',
    title: 'This page is not on the board.',
    body: 'The link may have moved or never existed. Head back to the overview or sign in directly to your workspace.',
    backLabel: 'Back to home',
  },
};
