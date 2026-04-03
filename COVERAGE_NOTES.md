# Test Coverage Notes

This document describes the intentional coverage gaps in this repo and the best targets for improving test coverage.

## Current Test Coverage

### Files WITH existing tests:
- **`src/utils/orderStatusParser.ts`** — Has tests, but they only cover happy-path cases. Missing coverage for whitespace handling, provider-prefixed statuses, unknown status fallback, `buildOrderStatusSummary()`, and several edge cases in `deriveFulfillmentStatus`.
- **`src/services/orderService.ts`** — Has tests, but they're shallow. Only covers `getOrder` (happy path), `updateStatus` (happy path), and `getCustomerOrders`. Missing: error cases, `processExternalStatusUpdate`, `refreshFulfillmentStatus`, `cancelOrder`.

### Files with NO tests:
- **`src/services/discountEngine.ts`** — Zero tests. Complex business logic with many branches.
- **`src/services/notificationService.ts`** — Zero tests. Involves external API calls, retries, preference checking, quiet hours.
- **`src/utils/retryWithBackoff.ts`** — Zero tests. Core infrastructure utility.
- **`src/components/OrderStatusBadge.tsx`** — Zero tests. React component.
- **`src/hooks/useNotificationPreferences.ts`** — Zero tests. React hook with state management.
- **`src/utils/featureFlags.ts`** — Zero tests. Config-driven, lower priority.
- **`src/utils/currency.ts`** — Zero tests. Very simple, lower priority.

---

## Best Demo Targets (High Value)

### 1. `src/services/discountEngine.ts` — Pure Business Logic
**Why it's a great target:** Dense branching logic with percentage, fixed-amount, buy-x-get-y, and free-shipping discount types. Has condition matching (min subtotal, product restrictions, collection slugs, customer email domain, order count). Stacking logic, expiration checks, usage limits. All pure functions — no mocks needed.

**Best tests to write:**
- `isRuleActive` — expired rules, future start dates, usage limit reached, invalid timestamps
- `meetsConditions` — each condition type individually and in combination
- `calculateDiscountAmount` — each discount type, edge cases like discount > subtotal
- `evaluateDiscounts` — stacking vs non-stacking, rule priority, filtering inactive rules

### 2. `src/services/notificationService.ts` — Mocks, Retries, Error Handling
**Why it's a great target:** Requires mocking the API client. Tests retry behavior, preference filtering, quiet hours logic, multi-channel delivery, and validation. Shows the agent can use the existing `mockApiClient` test helper.

**Best tests to write:**
- `send` — preference checks, channel filtering, quiet hours suppression, successful delivery, failed delivery, retry on transient errors
- `sendToAllChannels` — fan-out to multiple channels, partial failures
- `validatePayload` — various invalid payloads

### 3. `tests/services/orderService.test.ts` — Improve Shallow Tests
**Why it's a great target:** Tests already exist but are too shallow. Shows the agent can identify gaps in *existing* tests and add targeted improvements without rewriting everything.

**Best tests to add:**
- `getOrder` — order not found throws
- `updateStatus` — invalid transition throws, `cancelledAt` set on cancellation, audit logger called with correct args
- `processExternalStatusUpdate` — end-to-end from raw status string to saved order
- `refreshFulfillmentStatus` — no-op when status unchanged, updates when items fulfilled
- `cancelOrder` — various non-cancellable states, success case

---

## Lower-Priority Test Targets

### `src/utils/featureFlags.ts`
Config-driven behavior with limited branching. The rollout percentage hashing is hard to test deterministically. Not a bad target, but less compelling for a demo.

### `src/utils/currency.ts`
Very thin wrapper around `Intl.NumberFormat`. Testing this feels like testing the platform. Low demo value.

---

## Existing Testing Conventions

An AI agent inspecting this repo should be able to observe and follow these patterns:

1. **Test location:** Tests mirror `src/` structure under `tests/` (e.g., `src/services/foo.ts` → `tests/services/foo.test.ts`)
2. **Test framework:** Vitest with `globals: true` (no explicit imports needed, but existing tests import `describe/it/expect` explicitly)
3. **Factory functions:** Use `createXxx()` from `tests/helpers/testFactories.ts` for dynamic test data
4. **Fixtures:** Use named exports from `tests/fixtures/` for stable, known test data
5. **Mock API client:** Use `createMockApiClient()` from `tests/helpers/mockApiClient.ts` for services that call external APIs
6. **Mock style:** Vitest's `vi.fn()` for simple mocks; the custom `mockApiClient` for API interactions
7. **Describe/it nesting:** Group by function name under `describe`, each case as an `it` block
8. **Naming:** Test files use `.test.ts` suffix; `it` blocks describe expected behavior
