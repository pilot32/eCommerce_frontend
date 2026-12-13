# Wornora — Codex Project Instructions

## 1. Project Context

Wornora is an ecommerce platform focused on women's clothing and
handcrafted jewelry.

The frontend is built with:

* React
* TypeScript
* Vite
* Tailwind CSS
* Ant Design

The application is deployed on Vercel.

The backend and frontend may evolve independently. UI work must not
unintentionally alter backend behavior or API contracts.

---

# 2. Product & Brand Direction

Wornora should feel like an independent fashion and handcrafted-jewelry
brand rather than a generic ecommerce template.

The intended visual direction is:

* Pinterest-inspired
* Editorial
* Feminine
* Boutique
* Handcrafted
* Warm
* Artistic
* Personal
* Premium but approachable
* Fashion/lookbook oriented

The interface should feel as if it was carefully designed by the owner
of an independent fashion and jewelry label.

## Visual priorities

Prioritize visual importance in this order:

1. Product photography
2. Typography
3. Whitespace
4. Composition
5. Product information
6. Navigation and controls
7. Decorative elements

The interface should be designed around the products rather than around
UI components.

---

# 3. Avoid Generic Ecommerce Design

Do not introduce design patterns simply because they are common in
generic ecommerce templates.

Avoid excessive use of:

* rounded cards
* large drop shadows
* gradients
* glassmorphism
* excessive badges
* oversized buttons
* unnecessary borders
* excessive iconography
* excessive animations
* SaaS-style layouts
* dashboard-like UI
* dense interfaces
* generic Tailwind component patterns

Do not automatically use pink or stereotypically "girly" colors.

The color system should be derived from the brand, photography and
products.

Prefer restraint and editorial composition.

---

# 4. UI/UX Principles

Every significant UI decision should have a reason.

Prioritize:

* clear visual hierarchy
* strong typography
* intentional whitespace
* predictable navigation
* strong product imagery
* discoverability
* accessibility
* responsive behavior
* fast interaction
* subtle motion
* consistent spacing
* consistent iconography

Do not add visual decoration merely to make the interface look busy.

---

# 5. Existing Functionality

When performing frontend/UI work:

DO NOT break:

* authentication
* API integrations
* product fetching
* category functionality
* search
* filtering
* sorting
* cart
* wishlist
* checkout
* user state
* routing
* backend contracts
* existing business logic

Before modifying a component, understand how it interacts with the rest
of the application.

Do not rewrite working functionality unnecessarily.

---

# 6. Dependency Policy

Prefer existing dependencies.

Before adding a dependency:

1. Check package.json.
2. Determine whether an existing dependency already solves the problem.
3. Prefer native React/CSS/browser functionality when appropriate.
4. Only introduce a new dependency when there is a clear technical
   benefit.

Do not add large UI libraries merely to solve small styling problems.

---

# 7. Component Architecture

Prefer reusable components.

Avoid:

* duplicated markup
* duplicated styling
* unnecessarily large components
* deeply coupled components
* hardcoded content when existing data models should be used

When modifying an existing component, preserve its public behavior unless
the task explicitly requires changing it.

Use semantic HTML where appropriate.

---

# 8. Responsive Design

Wornora must be treated as a responsive ecommerce application.

Always consider:

* 360px
* 390px
* 768px
* 1024px
* 1280px
* 1440px

Do not simply shrink the desktop layout.

Mobile may require a different composition.

Pay particular attention to:

* header navigation
* hero images
* carousel controls
* product grids
* product cards
* filters
* search
* cart
* typography
* CTA sizes
* image cropping
* horizontal overflow

---

# 9. Browser-Based Verification

For significant frontend changes:

1. Start the application.
2. Open the actual rendered application in the browser.
3. Inspect the UI visually.
4. Check the DOM where necessary.
5. Test important interactions.
6. Check responsive breakpoints.
7. Look for visual regressions.
8. Check console errors.
9. Fix issues discovered during verification.

The rendered application is the source of truth.

Do not assume the UI is correct merely because the React/CSS code
appears correct.

---

# 10. UI/UX Audit Workflow

When the user asks for a UI/UX review:

1. Do not modify code immediately.
2. Inspect the existing implementation.
3. Run the application.
4. Inspect the rendered interface.
5. Capture screenshots at relevant breakpoints.
6. Inspect DOM/layout information where useful.
7. Analyze visual hierarchy.
8. Analyze responsive behavior.
9. Analyze accessibility.
10. Analyze ecommerce UX.
11. Produce prioritized findings.
12. Propose a coherent design direction.
13. Wait for approval before implementing major redesigns.

Use the `ui-ux-audit` skill when performing this workflow.

---

# 10A. E-commerce Advisor Skill

Use the `wornora-ecommerce-advisor` skill when discussing or changing:

* pricing
* GST/tax
* discounts
* coupons
* payment-method discounts
* COD charges
* shipping charges
* returns/refunds
* order pricing
* inventory
* product variants
* cart pricing
* promotions
* payment failures
* partial refunds
* order cancellation
* admin controls
* customer-facing pricing
* accounting-related data requirements
* scalability and extensibility

Before implementation, reason through business rules, industry patterns,
edge cases, database impact, API/backend impact, frontend impact, and
migration/backward-compatibility concerns.

For frontend work, do not flatten pricing into a single display value when
the user experience, order history, refunds, tax display, or admin workflows
need the underlying pricing components.

---

# 11. Design Change Workflow

For major redesigns:

### Phase 1 — Audit

Understand the current implementation and identify problems.

### Phase 2 — Design Direction

Establish:

* typography
* colors
* spacing
* grid
* component style
* image treatment
* interaction style

### Phase 3 — Implementation

Implement the approved direction while preserving functionality.

### Phase 4 — Visual QA

Run the application again and inspect:

* desktop
* tablet
* mobile
* hover states
* focus states
* interactive components
* loading states
* empty states
* error states

### Phase 5 — Regression Check

Verify that UI changes did not break:

* routing
* API requests
* authentication
* products
* cart
* wishlist
* checkout
* filtering
* search

---

# 12. Do Not Over-Engineer

Prefer the smallest change that produces the desired result.

Do not:

* rewrite the application unnecessarily
* replace working libraries without reason
* refactor unrelated code
* change backend architecture during frontend work
* introduce unnecessary abstractions
* modify business logic during visual redesigns

---

# 13. Code Quality

Follow the existing project's conventions.

Use:

* clear component names
* descriptive variable names
* reusable styles
* semantic HTML
* accessible controls
* maintainable TypeScript

Avoid:

* unnecessary `any`
* duplicated logic
* magic numbers when reusable tokens are appropriate
* dead code
* unused imports
* unused CSS
* console debugging left in production code

---

# 14. Accessibility

UI work should consider:

* keyboard navigation
* focus states
* semantic HTML
* alt text
* button labels
* accessible icon buttons
* color contrast
* sufficient touch targets
* form labels
* carousel accessibility

Do not sacrifice usability for visual aesthetics.

---

# 15. Performance

For ecommerce UI work, pay attention to:

* image loading
* image dimensions
* unnecessary rerenders
* excessive animations
* large dependencies
* layout shifts
* unnecessary network requests

Do not introduce animations or visual effects that noticeably hurt
performance.

---

# 16. Communication

Before major implementation work:

* explain the intended approach briefly
* identify potentially risky changes
* preserve existing functionality

After implementation:

Report:

* files changed
* major UI changes
* responsive changes
* accessibility improvements
* functionality preserved
* tests/checks performed
* remaining issues

Do not claim something was tested if it was not actually tested.

---

# 17. Important Rule

When the user asks for an aesthetic redesign:

Do not blindly redesign everything.

First understand:

* the existing product
* existing photography
* existing brand
* existing layout
* existing functionality
* existing technical architecture

Then make the design more coherent.

The goal is not to make Wornora look like another website.

The goal is to make Wornora look like a distinctive, intentional,
high-quality independent fashion and handcrafted-jewelry brand.
