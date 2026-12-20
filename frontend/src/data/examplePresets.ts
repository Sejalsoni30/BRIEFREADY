import type { ProjectBrief } from '@briefready/shared';

export interface ExampleRequestPreset {
  id: string;
  label: string;
  tag: string;
  text: string;
}

export const EXAMPLE_PRESETS: ExampleRequestPreset[] = [
  {
    id: 'vague-ecommerce',
    label: 'Vague E-Commerce Store',
    tag: 'Ambiguous + Contradiction',
    text: `Hi team, we need a modern e-commerce website built quickly. It should look super professional, be responsive, and be very user-friendly. Shoppers should be able to browse our catalog publicly without creating an account, and we also want every page to require user login for security. Please include Stripe checkout, a product admin panel, and all the standard features an online store needs. Let us know when you can start!`,
  },
  {
    id: 'vague-website',
    label: 'Very Vague Website',
    tag: 'High Ambiguity',
    text: `Build a modern website quickly for my consulting business. Make it look professional, fast, and user-friendly on mobile and desktop with all necessary features.`,
  },
  {
    id: 'analytics-dashboard',
    label: 'SaaS Analytics Dashboard',
    tag: 'Missing Decisions',
    text: `I need a professional B2B analytics dashboard with all important features, real-time charts, role-based access for admins and viewers, and CSV export. It needs to be scalable and secure.`,
  },
  {
    id: 'mobile-booking',
    label: 'Mobile Booking App',
    tag: 'Dependencies',
    text: `Create a mobile app for booking fitness classes. Users should register, pay online, receive push notifications, and view instructor schedules. Trainers need a separate view to mark attendance.`,
  },
];

export const DEMO_EXAMPLE_BRIEF: ProjectBrief = {
  id: 'example-brief-001',
  createdAt: '2026-12-17T06:00:00.000Z',
  originalRequest: EXAMPLE_PRESETS[0].text,
  understanding: {
    projectCategory: 'Web Application (E-Commerce)',
    businessDomain: 'Online Retail',
    primaryObjective:
      'Launch an online store with product browsing, Stripe checkout, and an admin panel.',
    intendedUsers: ['Public Shoppers', 'Authenticated Customers', 'Store Administrators'],
    mentionedFeatures: [
      'Public product catalog',
      'User login',
      'Stripe checkout',
      'Product admin panel',
    ],
    constraints: ['Responsive layout', 'Fast delivery requested ("quickly")'],
    technicalTerminology: ['Stripe', 'Responsive', 'Admin panel'],
  },
  overview: {
    title: 'E-Commerce Storefront & Admin Portal (Example Analysis)',
    summary:
      'The client wants an online retail storefront with Stripe checkout and product administration. While core commerce features are named, key decisions around timeline, budget, catalog size, and conflicting public vs. login-required access rules must be resolved before implementation.',
    objectives: [
      'Enable shoppers to browse products and complete purchases via Stripe.',
      'Provide an administrative interface for managing products.',
      'Ensure responsive behavior across devices.',
    ],
  },
  requirements: [
    {
      id: 'REQ-1',
      description: 'The website must be responsive across screen sizes.',
      supportingQuote: 'be responsive',
      category: 'non_functional',
      evidenceStatus: 'confirmed',
      quoteVerified: true,
      confidenceScore: 0.98,
    },
    {
      id: 'REQ-2',
      description: 'Shoppers must be able to browse the product catalog without an account.',
      supportingQuote:
        'Shoppers should be able to browse our catalog publicly without creating an account',
      category: 'functional',
      evidenceStatus: 'confirmed',
      quoteVerified: true,
      confidenceScore: 0.96,
    },
    {
      id: 'REQ-3',
      description: 'The checkout flow must integrate Stripe for payments.',
      supportingQuote: 'include Stripe checkout',
      category: 'technical',
      evidenceStatus: 'confirmed',
      quoteVerified: true,
      confidenceScore: 0.97,
    },
    {
      id: 'REQ-4',
      description: 'The system must include a product administration panel.',
      supportingQuote: 'a product admin panel',
      category: 'functional',
      evidenceStatus: 'confirmed',
      quoteVerified: true,
      confidenceScore: 0.95,
    },
    {
      id: 'REQ-5',
      description: 'User login is required for access control.',
      supportingQuote: 'every page to require user login for security',
      category: 'functional',
      evidenceStatus: 'confirmed',
      quoteVerified: true,
      confidenceScore: 0.93,
    },
  ],
  ambiguities: [
    {
      id: 'AMB-1',
      originalPhrase: 'modern ... super professional',
      context: 'we need a modern e-commerce website ... look super professional',
      whyAmbiguous:
        'Visual style expectations vary widely by brand and industry; no design system or reference sites were provided.',
      possibleInterpretations: [
        'Minimalist editorial storefront (e.g., high whitespace, neutral palette)',
        'High-density marketplace layout with promo banners and category grids',
        'Custom brand-led UI requiring bespoke illustrations or photography',
      ],
      informationNeeded: '2–3 reference websites and existing brand guidelines (colors, fonts, logo).',
      priority: 'high',
      resolved: false,
    },
    {
      id: 'AMB-2',
      originalPhrase: 'built quickly',
      context: 'we need a modern e-commerce website built quickly',
      whyAmbiguous:
        '"Quickly" has no target launch date or milestone definition (e.g., 2 weeks MVP vs. 2 months full launch).',
      possibleInterpretations: [
        'Rapid MVP launch within 2–4 weeks with core catalog + Stripe only',
        'Phased rollout over 6–8 weeks',
      ],
      informationNeeded: 'Exact target launch date or hard business deadline.',
      priority: 'critical',
      resolved: false,
    },
    {
      id: 'AMB-3',
      originalPhrase: 'all the standard features an online store needs',
      context: 'and all the standard features an online store needs',
      whyAmbiguous:
        'Open-ended phrase that can expand scope into wishlists, reviews, coupons, tax calculation, shipping APIs, and refunds.',
      possibleInterpretations: [
        'Basic cart, checkout, and order confirmation emails only',
        'Full suite including promo codes, inventory alerts, reviews, and shipping carrier integration',
      ],
      informationNeeded: 'Explicitly prioritized list of must-have vs. nice-to-have store features.',
      priority: 'critical',
      resolved: false,
    },
  ],
  missingDecisions: [
    {
      id: 'MIS-1',
      dimension: 'budget',
      missingDecision: 'Project budget or cost range',
      whyItMatters: 'Determines whether to use a custom build, headless commerce, or turnkey SaaS.',
      impactIfUnresolved: 'Risk of proposing an architecture outside the client’s financial scope.',
      recommendedQuestion: 'What is your target budget range for this initial launch?',
      priority: 'critical',
      isApplicableToProject: true,
    },
    {
      id: 'MIS-2',
      dimension: 'timeline',
      missingDecision: 'Target launch date and milestones',
      whyItMatters: 'Directly governs feature prioritization and team allocation.',
      impactIfUnresolved: 'Misaligned expectations around what "built quickly" means.',
      recommendedQuestion: 'Do you have a specific launch date or event you are aiming for?',
      priority: 'critical',
      isApplicableToProject: true,
    },
    {
      id: 'MIS-3',
      dimension: 'content_ownership',
      missingDecision: 'Product catalog data, images, and copy ownership',
      whyItMatters: 'Populating product descriptions and photography often delays launches.',
      impactIfUnresolved: 'Development may finish while the store lacks real product data.',
      recommendedQuestion:
        'Will you provide all product descriptions, pricing, and images in a spreadsheet before launch?',
      priority: 'high',
      isApplicableToProject: true,
    },
    {
      id: 'MIS-4',
      dimension: 'third_party_services',
      missingDecision: 'Shipping, tax, and transactional email providers',
      whyItMatters: 'Stripe handles payments, but taxes, shipping rates, and order emails require decisions.',
      impactIfUnresolved: 'Unexpected third-party costs or last-minute integration delays.',
      recommendedQuestion:
        'How should shipping rates and sales tax be calculated (flat rate, Stripe Tax, or carrier API)?',
      priority: 'high',
      isApplicableToProject: true,
    },
  ],
  contradictions: [
    {
      id: 'CON-1',
      conflictingStatements: [
        'Shoppers can browse the catalog publicly without an account',
        'Every page must require user login',
      ],
      sourceQuotes: [
        'Shoppers should be able to browse our catalog publicly without creating an account',
        'we also want every page to require user login for security',
      ],
      whyConflict:
        'A public catalog cannot simultaneously require login on every page without blocking unauthenticated shoppers.',
      clarificationNeeded:
        'Should browsing and cart be public while checkout/account/admin pages require login?',
      severity: 'direct_conflict',
    },
  ],
  dependencies: [
    {
      id: 'DEP-1',
      sourceRequirement: 'Stripe checkout (REQ-3)',
      dependentComponent: 'Stripe Merchant Account, Webhook Handler & Order Status Persistence',
      dependencyType: 'explicit',
      rationale: 'Reliable Stripe checkout requires webhook verification to confirm payment completion.',
    },
    {
      id: 'DEP-2',
      sourceRequirement: 'Product admin panel (REQ-4)',
      dependentComponent: 'Admin Authentication & Role-Based Authorization',
      dependencyType: 'potential',
      rationale: 'An admin panel requires separate admin credentials so regular shoppers cannot edit products.',
      unresolvedScopeDecision: 'How many admin users are needed and what permissions do they share?',
    },
    {
      id: 'DEP-3',
      sourceRequirement: 'User login (REQ-5)',
      dependentComponent: 'Password Reset & Email Verification Flow',
      dependencyType: 'optional_recommendation',
      rationale: 'Standard account systems benefit from self-service password recovery to reduce support load.',
    },
  ],
  unresolvedScopeDecisions: [
    'Public catalog vs. login-gated pages rule',
    'Exact scope of "standard online store features" (coupons, reviews, shipping)',
    'Target launch date and budget range',
  ],
  deliverables: [
    {
      id: 'DEL-1',
      title: 'Responsive Storefront & Product Catalog',
      description: 'Publicly browsable product listing and detail pages.',
      classification: 'confirmed',
      approvalState: 'pending',
      completed: false,
      supportingQuote: 'browse our catalog publicly without creating an account',
      acceptanceCriteria: [
        {
          id: 'AC-1',
          criterion: 'Catalog pages render cleanly on mobile (375px) and desktop (1280px+).',
          isProposed: true,
          approved: false,
        },
      ],
    },
    {
      id: 'DEL-2',
      title: 'Stripe Checkout Integration',
      description: 'End-to-end payment flow using Stripe.',
      classification: 'confirmed',
      approvalState: 'pending',
      completed: false,
      supportingQuote: 'include Stripe checkout',
      acceptanceCriteria: [
        {
          id: 'AC-2',
          criterion: 'Successful test payment redirects to order confirmation and records transaction.',
          isProposed: true,
          approved: false,
        },
      ],
    },
    {
      id: 'DEL-3',
      title: 'Product Admin Panel',
      description: 'Protected interface to create, edit, and archive products.',
      classification: 'confirmed',
      approvalState: 'pending',
      completed: false,
      supportingQuote: 'a product admin panel',
      acceptanceCriteria: [
        {
          id: 'AC-3',
          criterion: 'Only authenticated admin users can access product CRUD operations.',
          isProposed: true,
          approved: false,
        },
      ],
    },
    {
      id: 'DEL-4',
      title: 'Discount Codes & Customer Reviews Module',
      description: 'Proposed add-on depending on what "standard features" includes.',
      classification: 'proposed',
      approvalState: 'pending',
      completed: false,
      acceptanceCriteria: [
        {
          id: 'AC-4',
          criterion: 'Client confirms whether promo codes and reviews are in Phase 1 scope.',
          isProposed: true,
          approved: false,
        },
      ],
    },
    {
      id: 'DEL-5',
      title: 'Page-Level Access Control Policy',
      description: 'Unresolved until public vs. login-required contradiction is clarified.',
      classification: 'unresolved',
      approvalState: 'pending',
      completed: false,
      acceptanceCriteria: [],
    },
  ],
  clientQuestions: [
    {
      id: 'Q-1',
      question:
        'You mentioned shoppers should browse publicly without an account, and also that every page should require login. Should the catalog be public while only checkout and admin pages require login?',
      priority: 'critical_blocker',
      rationale: 'Resolves a direct contradiction before routing and auth architecture are designed.',
      relatedTopic: 'Authentication & Access',
      answered: false,
    },
    {
      id: 'Q-2',
      question:
        'Which features are must-haves for launch vs. later phases (e.g., guest checkout, promo codes, product reviews, shipping rate calculation)?',
      priority: 'important_scope',
      rationale: 'Clarifies "all the standard features" to prevent scope creep.',
      relatedTopic: 'Feature Scope',
      answered: false,
    },
    {
      id: 'Q-3',
      question: 'What is your target launch date and approximate budget range for this project?',
      priority: 'timeline_budget',
      rationale: 'Defines what "built quickly" means and guides technical choices.',
      relatedTopic: 'Timeline & Budget',
      answered: false,
    },
  ],
  scopeRisks: [
    {
      id: 'RISK-1',
      title: 'Conflicting Authentication Expectation',
      riskLevel: 'critical',
      category: 'Contradiction',
      whyItMatters:
        'Building login walls on every page will block public catalog browsing and hurt conversion.',
      mitigationQuestion: 'Which specific routes should remain public vs. require authentication?',
    },
    {
      id: 'RISK-2',
      title: 'Open-Ended "Standard Features" Scope',
      riskLevel: 'high',
      category: 'Scope Creep',
      whyItMatters:
        'Unbounded feature expectations can double development effort during QA and launch.',
      mitigationQuestion: 'Can we lock a Phase 1 MVP feature checklist before starting?',
    },
    {
      id: 'RISK-3',
      title: 'Undefined Deadline & Budget',
      riskLevel: 'high',
      category: 'Planning',
      whyItMatters: '"Quickly" without a date or budget creates mismatched delivery expectations.',
      mitigationQuestion: 'What is the target launch window and budget ceiling?',
    },
  ],
  clarityOverview: {
    totalConfirmedRequirements: 5,
    totalInferredOrUnverified: 0,
    ambiguitiesDetected: 3,
    missingDecisionsCount: 4,
    contradictionsFound: 1,
    questionsRequiringAnswers: 3,
    clarityScore: 33,
    scoreMethodology:
      'Ratio formula: round(100 × confirmed requirements ÷ (confirmed + 3 × contradictions + unresolved ambiguities + applicable missing decisions + inferred/unverified requirements)). Returns 0 when no confirmed requirements exist. Never a validated probability of project success or AI accuracy score.',
  },
  validationReport: {
    passed: true,
    needsReview: true,
    issues: [
      {
        stage: 'Stage 5: Contradiction Detection',
        issueType: 'cross_section_contradiction',
        itemId: 'CON-1',
        message: 'Direct conflict detected between public catalog browsing and login-on-every-page.',
        autoCorrected: false,
      },
    ],
    checkedAt: '2026-12-17T06:00:00.000Z',
  },
};
