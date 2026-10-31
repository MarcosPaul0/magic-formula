/** STM-06 (03 §2): as únicas contas guardadas. Códigos da CVM existem só nesta ACL. */
const RETAINED_ACCOUNT_CODES: ReadonlySet<string> = new Set([
  '3.05',
  '3.11',
  '3.11.01',
  '1',
  '1.01',
  '1.01.01',
  '1.01.02',
  '1.02.03',
  '1.02.04',
  '2.01',
  '2.01.04',
  '2.02.01',
  '2.03',
  '2.03.09',
]);

const LEASE_PARENT_ACCOUNT_PREFIXES: readonly string[] = ['2.01.05.', '2.02.02.'];
const LEASE_DESCRIPTION = 'arrendamento';

export function isLeaseAccount(accountCode: string, description: string): boolean {
  return (
    LEASE_PARENT_ACCOUNT_PREFIXES.some((prefix) => accountCode.startsWith(prefix)) &&
    description.toLowerCase().includes(LEASE_DESCRIPTION)
  );
}

export function isRetainedAccount(accountCode: string, description: string): boolean {
  return RETAINED_ACCOUNT_CODES.has(accountCode) || isLeaseAccount(accountCode, description);
}
