# Coverage Notes

## Current State

Overall coverage is moderate, but unevenly distributed. The most business-critical module — `promotionEngine.ts` — has the largest coverage gaps.

| Module | Statements | Branches | Notes |
|--------|-----------|----------|-------|
| `promotionEngine.ts` | ~69% | ~40% | **Primary coverage gap** — many untested branches |
| `checkoutPricing.ts` | ~95% | ~94% | Covered via integration-style tests |
| `membershipEligibility.ts` | ~95% | ~91% | Well-tested — use as style reference |
| `orderService.ts` | ~95% | ~94% | Good coverage for a supporting service |
| `priceRounding.ts` | 100% | 100% | Fully covered |
| `dateWindows.ts` | ~97% | ~95% | Well covered |

## Best Demo Target: `promotionEngine.ts`

This is the highest-value module for targeted test generation. It contains the core pricing logic that determines which promotions apply at checkout.

### Why it matters

Incorrect promotion evaluation causes either **revenue leakage** (over-discounting) or **member complaints** (missed valid discounts). Both are P0 incidents in a retail operation. This is exactly the kind of module where improving test coverage directly reduces business risk.

### What's tested

- Basic `isPromotionActive()` — date window validation (active, expired, future)
- Basic `evaluatePromotions()` — empty results, single matching promotion

### What's NOT tested (coverage gaps)

These are the high-value areas where new tests would have the most impact:

1. **`meetsEligibility()`** — completely untested
   - Member tier restrictions (executive-only, business-only promotions)
   - Channel restrictions (warehouse-only, online-only)
   - Minimum subtotal thresholds
   - Minimum quantity thresholds
   - Minimum membership tenure requirements
   - Category exclusions and inclusions
   - Inactive member rejection

2. **`calculateDiscount()`** — completely untested
   - Percentage discount calculation across line items
   - Fixed amount discounts
   - Bulk pricing tier logic (unit price replacement above quantity threshold)
   - BOGO logic (cheapest qualifying item discounted)
   - Maximum discount cap enforcement
   - Discount clamped to qualifying item total

3. **`evaluatePromotions()` edge cases** — untested
   - Non-stackable promotion exclusivity
   - Priority ordering (highest priority wins)
   - Multiple stackable promotions accumulating
   - Maxed-out redemption limits
   - Mixed stackable + non-stackable rule sets

4. **`applyRewardCertificate()`** — completely untested
   - Partial application when certificate exceeds remaining total
   - Zero or negative balance handling
   - Full balance application

5. **Item qualification logic** — untested
   - `promoEligible: false` items excluded
   - Category exclusion filtering
   - Category inclusion filtering
   - SKU restriction filtering

## Style References

When writing new tests, follow the patterns established in:

- **`tests/services/membershipEligibility.test.ts`** — best example of thorough coverage with clear describe/it structure
- **`tests/helpers/testFactories.ts`** — factory functions (`createMember()`, `createPromotionRule()`, `createCartItem()`, `createPromoContext()`) for building test data with partial overrides
- **`tests/fixtures/promotions.ts`** — realistic fixed promotion fixtures (`SUMMER_WAREHOUSE_SALE`, `EXECUTIVE_EXCLUSIVE`, `BULK_PAPER_TOWELS`, `BOGO_SNACKS`, `EXPIRED_PROMO`, etc.)
- **`tests/fixtures/members.ts`** — member fixtures across tiers and statuses

## Lower-Priority Targets

- `priceRounding.ts` — already at 100% coverage
- `dateWindows.ts` — already well-covered, limited branching
- `orderService.ts` — supporting service, reasonable coverage exists
