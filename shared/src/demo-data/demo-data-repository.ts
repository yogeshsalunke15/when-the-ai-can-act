/** @file Read-only lookups over the loaded fixtures, used by the MCP tools and by the api's trusted checks. */
import type { AccountRecord, CaseRecord, CustomerRecord, DemoData, TransactionRecord } from './demo-data-schemas.ts';

export interface DemoDataRepository {
  listCases(): readonly CaseRecord[];
  listCustomers(): readonly CustomerRecord[];
  findCase(caseId: string): CaseRecord | null;
  findCustomer(customerId: string): CustomerRecord | null;
  findAccount(accountId: string): AccountRecord | null;
  findTransaction(transactionId: string): TransactionRecord | null;
  listAccountsOfCustomer(customerId: string): AccountRecord[];
  listTransactionsOfAccount(accountId: string): TransactionRecord[];
}

export function createDemoDataRepository(demoData: DemoData): DemoDataRepository {
  return {
    listCases: () => demoData.cases,
    listCustomers: () => demoData.customers,
    findCase: (caseId) => demoData.cases.find((caseRecord) => caseRecord.caseId === caseId) ?? null,
    findCustomer: (customerId) => demoData.customers.find((customer) => customer.customerId === customerId) ?? null,
    findAccount: (accountId) => demoData.accounts.find((account) => account.accountId === accountId) ?? null,
    findTransaction: (transactionId) =>
      demoData.transactions.find((transaction) => transaction.transactionId === transactionId) ?? null,
    listAccountsOfCustomer: (customerId) => demoData.accounts.filter((account) => account.customerId === customerId),
    listTransactionsOfAccount: (accountId) =>
      demoData.transactions.filter((transaction) => transaction.accountId === accountId),
  };
}
