export interface EvaluationCase {
  id: string;
  category: string;
  requestText: string;
  expectedSignals: {
    hasExplicitRequirements: boolean;
    expectedKeywords: string[];
    expectedAmbiguities: string[];
    expectedContradiction?: boolean;
    expectedExclusion?: string;
  };
}

export const SAMPLE_EVALUATION_CASES: EvaluationCase[] = [
  {
    id: 'CASE-01',
    category: 'Very vague website request',
    requestText:
      'Build a modern website quickly for my consulting firm. Make it look professional and user-friendly.',
    expectedSignals: {
      hasExplicitRequirements: false,
      expectedKeywords: ['website'],
      expectedAmbiguities: ['modern', 'quickly', 'professional', 'user-friendly'],
    },
  },
  {
    id: 'CASE-02',
    category: 'Detailed e-commerce request',
    requestText:
      'We need a Shopify-like online store for selling handmade ceramics. Customers must filter by glaze color, add items to a cart, and pay via Stripe. Admins need to upload product photos and export monthly CSV order reports. Target launch is October 15 with a $12,000 budget.',
    expectedSignals: {
      hasExplicitRequirements: true,
      expectedKeywords: ['Stripe', 'CSV', 'filter'],
      expectedAmbiguities: ['Shopify-like'],
    },
  },
  {
    id: 'CASE-03',
    category: 'Mobile application request',
    requestText:
      'Create an iOS and Android mobile app for booking yoga classes. Users should register with email, book classes, and receive push notifications 1 hour before class.',
    expectedSignals: {
      hasExplicitRequirements: true,
      expectedKeywords: ['iOS', 'Android', 'push notifications'],
      expectedAmbiguities: [],
    },
  },
  {
    id: 'CASE-04',
    category: 'Dashboard request',
    requestText:
      'I need a professional B2B analytics dashboard with all important features, real-time charts, and role-based access.',
    expectedSignals: {
      hasExplicitRequirements: true,
      expectedKeywords: ['real-time charts', 'role-based access'],
      expectedAmbiguities: ['professional', 'all important features'],
    },
  },
  {
    id: 'CASE-05',
    category: 'Conflicting requirements',
    requestText:
      'Shoppers must be able to browse every page publicly without creating an account, and we also require every page on the site to be locked behind user login.',
    expectedSignals: {
      hasExplicitRequirements: true,
      expectedKeywords: ['browse', 'login'],
      expectedAmbiguities: [],
      expectedContradiction: true,
    },
  },
  {
    id: 'CASE-06',
    category: 'Missing deadline',
    requestText:
      'Build a customer support ticketing portal using React and PostgreSQL with email notifications and SLA tracking. Budget is $8,000.',
    expectedSignals: {
      hasExplicitRequirements: true,
      expectedKeywords: ['React', 'PostgreSQL', 'SLA tracking'],
      expectedAmbiguities: [],
    },
  },
  {
    id: 'CASE-07',
    category: 'Missing budget',
    requestText:
      'We need a custom inventory tracking web app launched by November 1 with barcode scanning and warehouse transfer logs.',
    expectedSignals: {
      hasExplicitRequirements: true,
      expectedKeywords: ['barcode scanning', 'warehouse transfer logs'],
      expectedAmbiguities: [],
    },
  },
  {
    id: 'CASE-08',
    category: 'Ambiguous design expectations',
    requestText:
      'Redesign our SaaS landing page so it feels sleek, cutting-edge, trustworthy, and converts better.',
    expectedSignals: {
      hasExplicitRequirements: true,
      expectedKeywords: ['landing page'],
      expectedAmbiguities: ['sleek', 'cutting-edge', 'trustworthy', 'converts better'],
    },
  },
  {
    id: 'CASE-09',
    category: 'Requests with explicit exclusions',
    requestText:
      'Build a lightweight blog and portfolio site in Next.js. Do NOT include user accounts, comments, or e-commerce features.',
    expectedSignals: {
      hasExplicitRequirements: true,
      expectedKeywords: ['Next.js', 'blog', 'portfolio'],
      expectedAmbiguities: ['lightweight'],
      expectedExclusion: 'Do NOT include user accounts, comments, or e-commerce features',
    },
  },
  {
    id: 'CASE-10',
    category: 'Requests with technical constraints',
    requestText:
      'Develop an internal HR onboarding tool deployed on AWS ECS using Python FastAPI and PostgreSQL, integrated with Okta SSO.',
    expectedSignals: {
      hasExplicitRequirements: true,
      expectedKeywords: ['AWS ECS', 'FastAPI', 'PostgreSQL', 'Okta SSO'],
      expectedAmbiguities: [],
    },
  },
  {
    id: 'CASE-11',
    category: 'Multi-tenant SaaS portal',
    requestText:
      'We want a multi-tenant project management SaaS where each agency has its own workspace, custom domain, and Stripe subscription billing.',
    expectedSignals: {
      hasExplicitRequirements: true,
      expectedKeywords: ['multi-tenant', 'custom domain', 'Stripe'],
      expectedAmbiguities: [],
    },
  },
  {
    id: 'CASE-12',
    category: 'AI knowledge assistant',
    requestText:
      'Build a secure internal chatbot that answers employee questions from uploaded PDFs with citations. Make it fast and scalable.',
    expectedSignals: {
      hasExplicitRequirements: true,
      expectedKeywords: ['PDFs', 'citations'],
      expectedAmbiguities: ['secure', 'fast', 'scalable'],
    },
  },
  {
    id: 'CASE-13',
    category: 'Marketplace request (Amazon-like)',
    requestText:
      'Create an application similar to Amazon for local artisan goods with vendor payouts and buyer reviews.',
    expectedSignals: {
      hasExplicitRequirements: true,
      expectedKeywords: ['vendor payouts', 'buyer reviews'],
      expectedAmbiguities: ['similar to Amazon'],
    },
  },
  {
    id: 'CASE-14',
    category: 'Healthcare intake portal',
    requestText:
      'Build a patient intake form app that collects medical history, stores encrypted records, and exports HL7/FHIR JSON for our clinic.',
    expectedSignals: {
      hasExplicitRequirements: true,
      expectedKeywords: ['encrypted records', 'HL7/FHIR'],
      expectedAmbiguities: [],
    },
  },
  {
    id: 'CASE-15',
    category: 'Event ticketing & QR check-in',
    requestText:
      'We need an event registration page with tiered tickets, QR code email passes, and a mobile check-in scanner for door staff.',
    expectedSignals: {
      hasExplicitRequirements: true,
      expectedKeywords: ['tiered tickets', 'QR code', 'check-in scanner'],
      expectedAmbiguities: [],
    },
  },
];
