import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

import { cruise, type ICruiseOptions, type IForbiddenRuleType } from 'dependency-cruiser';
import { describe, expect, it } from 'vitest';

interface DependencyCruiserConfig {
  readonly forbidden: IForbiddenRuleType[];
  readonly options: ICruiseOptions;
}

const REPO_ROOT = fileURLToPath(new URL('../../../..', import.meta.url));
const FIXTURES = 'apps/api/test/fixtures/architecture';
const config = createRequire(import.meta.url)(
  '../../../../.dependency-cruiser.cjs',
) as DependencyCruiserConfig;

interface CruiseOutcome {
  /** Violações de severidade `error`: o CLI `depcruise` sai com código ≠ 0 quando há alguma. */
  readonly errorCount: number;
  readonly violatedRules: readonly string[];
}

/** Roda a config real sobre uma fixture; o `exclude` da config só vale para a árvore real. */
async function cruiseFixture(fixture: string): Promise<CruiseOutcome> {
  const options: ICruiseOptions = { ...config.options };
  delete options.exclude;
  const result = await cruise([`${FIXTURES}/${fixture}`], {
    ...options,
    baseDir: REPO_ROOT,
    ruleSet: { forbidden: config.forbidden },
    validate: true,
  });
  if (typeof result.output === 'string') throw new Error('Saída inesperada do dependency-cruiser.');
  const names = result.output.summary.violations.map((violation) => violation.rule.name);
  return { errorCount: result.output.summary.error, violatedRules: [...new Set(names)].sort() };
}

interface ViolationCase {
  readonly fixture: string;
  readonly rules: readonly string[];
}

const expectViolations = async ({ fixture, rules }: ViolationCase) => {
  const outcome = await cruiseFixture(fixture);

  expect(outcome.violatedRules).toEqual([...rules].sort());
  expect(outcome.errorCount).toBeGreaterThan(0);
};

describe('ARCH-01 allowed dependencies', () => {
  it('reports no violation for a tree that follows every rule', async () => {
    const outcome = await cruiseFixture('clean');

    expect(outcome.violatedRules).toEqual([]);
    expect(outcome.errorCount).toBe(0);
  });
});

describe('ARCH-02 domain importing @nestjs', () => {
  it.each<ViolationCase>([
    {
      fixture: 'domain-to-nestjs',
      rules: ['core-layers-not-to-nestjs', 'domain-only-own-domain-and-kernel'],
    },
    {
      fixture: 'application-to-nestjs',
      rules: ['core-layers-not-to-nestjs', 'application-only-domain-and-kernel'],
    },
  ])('rejects $fixture', expectViolations);
});

describe('ARCH-03 domain and application importing frameworks or I/O', () => {
  it.each<ViolationCase>([
    {
      fixture: 'domain-to-prisma',
      rules: [
        'core-layers-not-to-prisma',
        'domain-only-own-domain-and-kernel',
        'prisma-client-only-in-persistence',
      ],
    },
    {
      fixture: 'application-to-generated-prisma',
      rules: [
        'core-layers-not-to-prisma',
        'application-only-domain-and-kernel',
        'application-not-to-outer-layers',
        'prisma-client-only-in-persistence',
      ],
    },
    {
      fixture: 'domain-to-zod',
      rules: ['core-layers-not-to-zod', 'domain-only-own-domain-and-kernel'],
    },
    {
      fixture: 'application-to-contracts',
      rules: ['core-layers-not-to-contracts', 'application-only-domain-and-kernel'],
    },
    {
      fixture: 'domain-to-node-builtin',
      rules: ['core-layers-not-to-node-builtins', 'domain-only-own-domain-and-kernel'],
    },
    {
      fixture: 'application-to-node-builtin',
      rules: ['core-layers-not-to-node-builtins', 'application-only-domain-and-kernel'],
    },
    { fixture: 'domain-to-other-library', rules: ['domain-only-own-domain-and-kernel'] },
    { fixture: 'application-to-other-library', rules: ['application-only-domain-and-kernel'] },
  ])('rejects $fixture', expectViolations);
});

describe('ARCH-04 layer direction', () => {
  it.each<ViolationCase>([
    {
      fixture: 'domain-to-application',
      rules: ['domain-not-to-outer-layers', 'domain-only-own-domain-and-kernel'],
    },
    {
      fixture: 'application-to-infrastructure',
      rules: ['application-not-to-outer-layers', 'application-only-domain-and-kernel'],
    },
    {
      fixture: 'application-to-presentation',
      rules: ['application-not-to-outer-layers', 'application-only-domain-and-kernel'],
    },
    { fixture: 'infrastructure-to-presentation', rules: ['infrastructure-not-to-presentation'] },
    { fixture: 'presentation-to-infrastructure', rules: ['presentation-not-to-infrastructure'] },
    { fixture: 'presentation-to-domain', rules: ['presentation-not-to-domain'] },
  ])('rejects $fixture', expectViolations);
});

describe('ARCH-05 cross-context imports', () => {
  it('ARCH-08 allows <context>.module.ts to import the index.ts of another context', async () => {
    const outcome = await cruiseFixture('cross-context-index-from-module');

    expect(outcome.violatedRules).toEqual([]);
    expect(outcome.errorCount).toBe(0);
  });

  it.each<ViolationCase>([
    { fixture: 'cross-context-internal', rules: ['cross-context-only-via-index'] },
    { fixture: 'cross-context-internal-from-module', rules: ['cross-context-only-via-index'] },
    {
      fixture: 'cross-context-index-outside-adapters',
      rules: ['cross-context-only-from-adapters', 'application-only-domain-and-kernel'],
    },
    {
      fixture: 'cross-context-index-from-presentation',
      rules: ['cross-context-only-from-adapters'],
    },
    {
      fixture: 'cross-context-index-from-domain',
      rules: ['cross-context-only-from-adapters', 'domain-only-own-domain-and-kernel'],
    },
    {
      fixture: 'cross-context-index-from-persistence',
      rules: ['cross-context-only-from-adapters'],
    },
  ])('rejects $fixture', expectViolations);
});

describe('ARCH-06 web and api boundaries', () => {
  it.each<ViolationCase>([
    { fixture: 'web-to-api', rules: ['web-not-to-api'] },
    { fixture: 'api-to-web', rules: ['api-not-to-web'] },
    { fixture: 'feature-to-other-feature', rules: ['web-feature-not-to-other-feature'] },
    { fixture: 'ui-to-features', rules: ['web-ui-not-to-features'] },
  ])('rejects $fixture', expectViolations);
});

describe('ARCH-07 package dependencies', () => {
  it.each<ViolationCase>([
    { fixture: 'shared-kernel-to-other-package', rules: ['shared-kernel-not-to-other-packages'] },
    { fixture: 'contracts-to-shared-kernel', rules: ['contracts-only-zod'] },
    { fixture: 'contracts-to-other-library', rules: ['contracts-only-zod'] },
  ])('rejects $fixture', expectViolations);
});

describe('DB-04 Prisma client confined to persistence', () => {
  it.each<ViolationCase>([
    { fixture: 'prisma-outside-persistence', rules: ['prisma-client-only-in-persistence'] },
    {
      fixture: 'generated-prisma-in-shared-presentation',
      rules: ['prisma-client-only-in-persistence', 'presentation-not-to-infrastructure'],
    },
  ])('rejects $fixture', expectViolations);
});
