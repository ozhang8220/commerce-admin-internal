# commerce-admin-internal

Internal pricing and promotion engine for a membership-based warehouse retail operation. This repo owns the checkout pricing pipeline: membership eligibility, promotion evaluation, reward certificate application, and order lifecycle management.

## Quick Start

```bash
npm install
npm test              # run all tests
npm run test:coverage # run tests with coverage report
npm run build         # typecheck (tsc --noEmit)
```

## Architecture

```
src/
├── services/
│   ├── promotionEngine.ts       # Promotion rule evaluation (date windows, tier eligibility, stacking, caps)
│   ├── membershipEligibility.ts # Member purchase eligibility and reward earning logic
│   ├── checkoutPricing.ts       # Checkout orchestrator (coordinates promotions, rewards, tax)
│   └── orderService.ts          # Order lifecycle and status transitions
├── utils/
│   ├── priceRounding.ts         # Monetary rounding, tax calc, discount clamping
│   └── dateWindows.ts           # Date window checks for promotions and membership expiry
├── types/
│   ├── member.ts                # Member, MemberTier, RewardCertificate
│   ├── promotion.ts             # PromotionRule, PromotionEvaluationContext, CartLineItem
│   ├── order.ts                 # Order, OrderStatus, FulfillmentMethod
│   └── index.ts                 # Barrel exports
└── index.ts                     # Public API
```

## Domain Concepts

- **Member Tiers**: `gold_star`, `executive`, `business` — each with different benefits
- **Promotion Types**: percentage off, fixed amount, bulk pricing, BOGO
- **Promotion Conditions**: member tier restrictions, channel restrictions (warehouse vs online), category exclusions/inclusions, subtotal/quantity thresholds, membership tenure requirements
- **Stacking Rules**: non-stackable promotions are exclusive; stackable promotions accumulate
- **Reward Certificates**: Executive members earn 2% back on purchases, redeemable as store credit
- **Fulfillment**: warehouse pickup, home delivery, business delivery
- **Order Lifecycle**: pending → confirmed → processing → ready_for_pickup/shipped → delivered

## Testing

Tests use **Vitest** with the following conventions:

- Test files: `tests/**/*.test.ts`
- Factories: `tests/helpers/testFactories.ts` — `createMember()`, `createCartItem()`, `createPromotionRule()`, etc.
- Fixtures: `tests/fixtures/members.ts`, `tests/fixtures/promotions.ts` — deterministic test data
- Pattern: nested `describe`/`it` blocks, one assertion concept per `it`

See [COVERAGE_NOTES.md](./COVERAGE_NOTES.md) for current coverage analysis and improvement targets.
