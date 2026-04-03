# Commerce Admin Internal

Internal tools for ShopDirect merchant operations — order management, discount evaluation, notification delivery, and admin dashboard components.

## Tech Stack

- **Language:** TypeScript (strict mode)
- **Backend:** Node.js service layer
- **Frontend:** React (minimal — admin dashboard components)
- **Testing:** Vitest + @testing-library/react
- **Coverage:** v8 via `@vitest/coverage-v8`

## Getting Started

```bash
npm install
```

## Running Tests

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage report
npm run test:coverage
```

## Type Checking

```bash
npm run build
```

## Project Structure

```
src/
├── types/              # Shared TypeScript interfaces and types
├── utils/              # Pure utility functions
│   ├── orderStatusParser.ts    # Parses external fulfillment statuses
│   ├── retryWithBackoff.ts     # Generic retry with exponential backoff
│   ├── featureFlags.ts         # Feature flag evaluation
│   └── currency.ts             # Currency formatting helpers
├── services/           # Business logic and service layer
│   ├── discountEngine.ts       # Discount rule evaluation engine
│   ├── notificationService.ts  # Multi-channel notification delivery
│   └── orderService.ts         # Order lifecycle management
├── components/         # React UI components
│   └── OrderStatusBadge.tsx    # Status badge for admin dashboard
└── hooks/              # React hooks
    └── useNotificationPreferences.ts  # Notification settings management

tests/
├── helpers/            # Shared test utilities
│   ├── mockApiClient.ts        # Mock API client for service tests
│   └── testFactories.ts        # Factory functions for test data
├── fixtures/           # Static test data
│   ├── orders.ts               # Sample order objects
│   └── discounts.ts            # Sample discount rules
├── utils/              # Utility tests
│   └── orderStatusParser.test.ts
├── services/           # Service tests
│   └── orderService.test.ts
└── components/         # Component tests (none yet)
```

## Architecture Notes

- All monetary amounts are stored as dollars (not cents) in this codebase for simplicity. Production systems would typically use cents or a Decimal type.
- The `ApiClient` interface in `notificationService.ts` is designed for dependency injection — pass a real HTTP client in production, or the `mockApiClient` in tests.
- Feature flags use a static config loaded at boot. In production this would be backed by LaunchDarkly or similar.
- The discount engine evaluates rules in a specific order: non-stackable rules first (highest value wins), then stackable rules. This matters for correct total calculation.
