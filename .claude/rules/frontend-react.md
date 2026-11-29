---
paths:
  - "apps/web/**"
---

# Front-end — Vite + React + shadcn/ui (`apps/web`)

Before any visual change, load the **design-system** skill (`.claude/skills/design-system/DESIGN-coinbase.md`).

## shadcn/ui
- Add components **only** through the CLI: `pnpm --filter web dlx shadcn@latest add <component>`. They go to `src/components/ui/`.
- Do not change the logic of files in `components/ui`. Visual customization is done through the **theme** (CSS variables) or new `variants` with `cva`.
- Composite, reusable components live in `components/common/`, and screen-specific ones in `features/<f>/components/`.
- Use `cn()` from `lib/utils.ts` to combine classes.

## Theme: design system → shadcn variables (`src/styles/globals.css`)

| shadcn variable | Design system token | Value |
|---|---|---|
| `--background` | `canvas` | `#ffffff` |
| `--foreground` | `ink` | `#0a0b0d` |
| `--card` / `--popover` | `surface-card` | `#ffffff` |
| `--primary` | `primary` | `#0052ff` |
| `--primary-foreground` | `on-primary` | `#ffffff` |
| `--secondary` / `--muted` | `surface-strong` | `#eef0f3` |
| `--muted-foreground` | `muted` | `#7c828a` |
| `--accent` | `surface-soft` | `#f7f7f7` |
| `--destructive` | `semantic-down` | `#cf202f` |
| `--border` / `--input` | `hairline` | `#dee1e6` |
| `--ring` | `primary` | `#0052ff` |
| `--success` (custom) | `semantic-up` | `#05b169` |
| `--warning` (custom) | `accent-yellow` | `#f4b000` |
| `--radius` | `rounded.md` | `12px` |

- Define typography and spacing with Tailwind v4 `@theme` from the `typography` and `spacing` tokens. Use **Inter** instead of the (proprietary) Coinbase fonts.
- Use green and red (`semantic-up`/`semantic-down`) **only** for price or return changes, never for decoration.
- Numbers (price, %, ROC, EY) use `font-variant-numeric: tabular-nums` and are right-aligned in tables.

## Data and API
- Use **only** `lib/api-client.ts` (typed fetch). It validates the response with the Zod schema from `@mf/contracts` in development.
- Each feature has `api/queries.ts` and `api/mutations.ts` with TanStack Query hooks, and keys in `api/query-keys.ts` (`rankingKeys.byAsOf(asOf)`).
- API errors (Problem Details) are shown in a `toast` (sonner) with the `detail` in pt-BR. Form errors are shown on the fields.
- Decimals arrive as `string`. Convert them for display only in `lib/format.ts` (`formatMoney`, `formatPercent`, `formatDate`). Do not do business calculations in the front-end.

## Components
- Functional components with typed props (`type Props = {...}`), no `React.FC`, named exports.
- `pages/` are *containers* (fetch data and handle loading/error/empty), and `components/` are presentational.
- Every screen handles the **4 states**: loading (`Skeleton`), error, empty and success.
- Forms use shadcn `Form` with React Hook Form and `zodResolver(schema from @mf/contracts)`.
- Tables use the shadcn *data-table* pattern (TanStack Table). Above 100 rows, use virtualization.
- Charts use shadcn `ChartContainer` (Recharts).
- The `BookReference` component (`<BookReference page={104} />`) displays "Livro, p. 104" with a tooltip. Use it in educational text (RF-EDU-01).
- `DisclaimerBanner` is part of the layout of the ranking and recommendation screens (RNF-LEG-01).

## Product UX
- The home screen shows the **next action** and the countdown. The portfolio's daily change is **not** highlighted (RF-REV-05).
- The main flow (next action → recommendation → confirmation) must fit in at most 3 screens (RNF-USA-05).
- All UI text is in pt-BR, with numbers as `1.234,56`, dates as `DD/MM/AAAA` and currency `R$`.

## Accessibility (WCAG 2.1 AA)
- Radix primitives already handle focus and ARIA. Do not replace them with clickable `div`s.
- Icons without text need an `aria-label`. Tables use `<th scope>`, and the minimum contrast is 4.5:1.
- Full keyboard navigation is verified in the E2E tests of the main screens.

## Routes
URL paths are in pt-BR: `/` (home) · `/dados` · `/ranking` · `/ranking/comparacao` · `/ranking/:ticker` · `/universo` · `/carteira` · `/carteira/novo-plano` · `/carteira/lotes/:n` · `/calendario` · `/desempenho` · `/backtest` · `/configuracoes`
