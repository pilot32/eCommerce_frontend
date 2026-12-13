---

name: ui-ux-audit
description: Perform deep UI/UX audits of rendered web applications. Use when reviewing, diagnosing, redesigning, or evaluating Wornora's frontend, especially layout, visual hierarchy, responsive behavior, accessibility, ecommerce UX, navigation, hero sections, product feeds, typography, icons, and visual design.
--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------

# UI/UX Audit Skill

## Purpose

Perform a rigorous UI/UX audit of the actual rendered application.

The goal is not simply to identify whether the code is valid.

The goal is to determine whether the interface is:

* visually coherent
* usable
* accessible
* responsive
* commercially effective
* aesthetically appropriate for the brand
* technically implemented correctly

The rendered browser experience is the primary source of truth.

---

# 1. Audit Before Implementation

When this skill is invoked for an audit:

DO NOT modify application code unless the user explicitly requests
implementation.

First:

1. Inspect the repository.
2. Understand the frontend architecture.
3. Start the application.
4. Open the application in a browser.
5. Inspect the rendered UI.
6. Capture screenshots.
7. Inspect DOM/layout information when useful.
8. Test important interactions.
9. Produce findings.
10. Recommend changes.

---

# 2. Viewport Testing

Inspect the application at:

* 360px
* 390px
* 768px
* 1024px
* 1280px
* 1440px

For each breakpoint look for:

* overflow
* clipping
* incorrect wrapping
* navigation collisions
* excessive whitespace
* insufficient whitespace
* incorrect image crops
* typography problems
* broken grids
* inaccessible controls
* oversized controls
* undersized controls
* inconsistent spacing
* layout shifts

Do not assume the desktop layout is appropriate for mobile.

---

# 3. Browser Inspection

Use browser/Playwright capabilities when available.

Inspect:

* rendered screenshots
* DOM structure
* element dimensions
* bounding boxes
* computed spacing
* typography
* image dimensions
* object-fit
* overflow
* z-index
* positioning
* sticky/fixed elements
* interactive states

When useful, inspect:

* console errors
* failed network requests
* broken images
* accessibility attributes

Do not rely exclusively on source code.

---

# 4. Visual Hierarchy

Evaluate:

### Primary hierarchy

What does the user notice first?

### Secondary hierarchy

What does the user notice next?

### Tertiary hierarchy

What information is visually subordinate?

Check whether hierarchy is created through:

* scale
* typography
* whitespace
* contrast
* position
* imagery
* repetition

Identify competing visual focal points.

---

# 5. Layout & Composition

Evaluate:

* container width
* page margins
* grid alignment
* section spacing
* vertical rhythm
* horizontal rhythm
* image proportions
* alignment
* whitespace
* visual balance
* symmetry/asymmetry

Look for arbitrary spacing values.

Determine whether the interface follows a coherent spacing system.

---

# 6. Header Audit

Inspect:

* logo
* logo scale
* navigation
* search
* account
* wishlist
* cart
* menu
* header height
* spacing
* sticky behavior
* mobile behavior

Determine whether the logo should be:

* left aligned
* centered
* integrated into navigation
* treated as a wordmark
* treated as a monogram

Do not recommend repositioning without explaining the hierarchy reason.

---

# 7. Hero Audit

Evaluate:

* hero height
* image ratio
* image cropping
* text position
* text readability
* CTA
* carousel controls
* indicators
* transition
* slide count
* information density
* mobile behavior

Determine whether the hero should be:

* static
* carousel
* editorial
* split
* full bleed
* asymmetric

Avoid carousels when they provide little value.

If a carousel exists, evaluate whether users can:

* understand the current slide
* navigate manually
* pause movement when necessary
* access content on mobile

---

# 8. Product Discovery

Evaluate:

* category navigation
* product grid
* masonry potential
* editorial sections
* product card density
* product image ratio
* product name
* price
* wishlist
* quick actions
* hover states
* badges
* filters
* sorting

Determine whether the product feed should feel:

* transactional
* editorial
* lookbook-like
* Pinterest-inspired

The final recommendation should balance visual identity with ecommerce usability.

---

# 9. Product Cards

Inspect:

* image size
* image consistency
* image cropping
* product name hierarchy
* price hierarchy
* wishlist placement
* hover behavior
* CTA placement
* spacing
* card boundaries

Do not assume every product needs a visible card container.

Consider whether whitespace alone can define product boundaries.

---

# 10. Icon Audit

Inspect:

* icon style
* stroke width
* size
* alignment
* spacing
* semantic clarity
* accessibility
* interaction states

Pay special attention to:

* search
* cart
* wishlist
* account
* menu
* arrows
* filters
* sorting
* close buttons
* carousel controls

Avoid mixing icon families.

---

# 11. Typography

Evaluate:

* display typography
* headings
* body text
* navigation
* product names
* prices
* metadata
* CTA text
* line height
* letter spacing
* weight
* capitalization

Check whether typography supports the brand.

For Wornora, consider editorial/fashion-oriented typography while
maintaining readability.

Do not select fonts solely because they are fashionable.

---

# 12. Color

Evaluate:

* background
* surface
* primary text
* secondary text
* accent
* borders
* CTA
* hover states

Check:

* contrast
* consistency
* emotional tone
* relationship to product photography

Do not automatically recommend pink for a feminine brand.

---

# 13. Responsive Design

Check every important component at all required breakpoints.

Pay particular attention to:

* header
* navigation
* hero
* product grids
* product cards
* filters
* search
* cart
* buttons
* typography
* image cropping

Mobile layouts may use a different composition from desktop.

---

# 14. Accessibility

Check:

* semantic HTML
* heading hierarchy
* alt text
* accessible names
* keyboard navigation
* focus states
* touch target sizes
* color contrast
* form labels
* carousel accessibility
* icon-button accessibility

Report objective problems rather than vague accessibility claims.

---

# 15. Ecommerce UX

Evaluate:

Homepage
→ Discovery
→ Category
→ Product
→ Cart
→ Checkout

Check for:

* friction
* unclear navigation
* weak CTAs
* missing feedback
* unclear product information
* weak trust signals
* poor error handling
* empty states
* loading states
* confusing interactions

A visually beautiful interface that is difficult to shop is still a UX failure.

---

# 16. Interaction Design

Inspect:

* hover
* active
* focus
* selected
* disabled
* loading
* success
* error
* empty
* modal/drawer
* dropdown
* carousel

Animations should be:

* subtle
* intentional
* performant

Avoid excessive motion.

---

# 17. Brand-Specific Direction

For Wornora, evaluate the interface against this intended identity:

Pinterest editorial
+
feminine independent boutique
+
handcrafted jewelry atelier
+
Indian fashion

Desired qualities:

* warm
* artistic
* curated
* personal
* elegant
* handcrafted
* editorial
* premium but approachable

Avoid:

* generic Shopify appearance
* generic ecommerce cards
* SaaS design language
* excessive rounded components
* excessive shadows
* excessive gradients
* unnecessary decoration

The design should feel product-first.

---

# 18. Findings Format

Every finding should contain:

## [Priority] Finding title

**Location**

Component or section.

**Observed**

What actually happens in the rendered UI.

**Problem**

Why it creates a UX or visual issue.

**Evidence**

Relevant screenshot, DOM/layout observation, or measurable behavior.

**Recommendation**

Specific design change.

**Impact**

Desktop / Mobile / Both.

**Complexity**

Low / Medium / High.

---

# 19. Priority Levels

Use:

### P0 — Critical

Blocks usage, causes serious breakage, or prevents important ecommerce
flows.

### P1 — High

Significantly harms usability, hierarchy, responsive behavior, or
conversion.

### P2 — Medium

Meaningful visual or UX improvement.

### P3 — Polish

Minor consistency or aesthetic refinement.

Do not inflate priorities.

---

# 20. Final Audit Structure

Return:

# Wornora UI/UX Audit

## 1. Executive Summary

## 2. Current Strengths

## 3. Critical Problems

## 4. Header

## 5. Hero

## 6. Navigation

## 7. Product Discovery

## 8. Product Cards

## 9. Icons

## 10. Typography

## 11. Color

## 12. Spacing & Grid

## 13. Responsive Design

## 14. Accessibility

## 15. Ecommerce UX

## 16. Interaction Design

## 17. Recommended Design System

## 18. Recommended Homepage Architecture

## 19. Prioritized Implementation Plan

## 20. Files/Components Likely Requiring Changes

---

# 21. Design System Recommendation

When recommending a redesign, define:

### Colors

* background
* surface
* primary text
* secondary text
* accent
* border
* CTA

### Typography

* display
* heading
* body
* navigation
* product
* metadata

### Layout

* max width
* gutters
* section spacing
* grid gap
* card gap

### Components

* buttons
* cards
* navigation
* icons
* inputs
* filters
* badges

### Images

* aspect ratios
* cropping
* object positioning
* consistency

---

# 22. Do Not Redesign Randomly

Do not recommend isolated changes such as:

"Move this button."

Instead explain the larger design principle.

Example:

Weak recommendation:

"Move the cart icon."

Better recommendation:

"The utility actions compete visually with the primary navigation.
Reduce their visual weight, group them as secondary utilities, and give
the logo/navigation the dominant horizontal hierarchy."

Recommendations should solve underlying design problems.

---

# 23. Audit Before Code Changes

If the user asks for a redesign:

FIRST:

Audit.

SECOND:

Present findings.

THIRD:

Establish design direction.

FOURTH:

Get approval.

FIFTH:

Implement.

SIXTH:

Run browser-based visual QA.

Do not skip directly from "make it prettier" to modifying the entire
frontend.

---

# 24. Post-Implementation Verification

After implementing approved changes:

1. Run the application.
2. Inspect desktop.
3. Inspect tablet.
4. Inspect mobile.
5. Capture screenshots.
6. Compare against the audit.
7. Check console errors.
8. Check important user flows.
9. Check accessibility.
10. Check for horizontal overflow.
11. Check for visual regressions.
12. Correct discovered problems.

Never consider a frontend redesign complete after only inspecting the
source code.

---

# 25. Final Principle

The objective is not:

"Make the website look prettier."

The objective is:

"Make every visual and interaction decision reinforce Wornora's brand,
product discovery, usability, and ecommerce goals."
