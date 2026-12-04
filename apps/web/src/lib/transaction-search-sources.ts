import type { SearchSource } from '@astryxdesign/core/Typeahead'
import { fetchQuery, graphql, type IEnvironment } from 'relay-runtime'
import type { transactionSearchSourcesAccountsQuery } from './__generated__/transactionSearchSourcesAccountsQuery.graphql'
import type { transactionSearchSourcesCategoriesQuery } from './__generated__/transactionSearchSourcesCategoriesQuery.graphql'
import type { transactionSearchSourcesMerchantsQuery } from './__generated__/transactionSearchSourcesMerchantsQuery.graphql'

export type TransactionSearchDetails =
  | {
      kind: 'account'
      name: string
      icon?: string | null
      type: string
      balance: string
      user: { name: string; isSynthetic?: boolean }
      householdCurrency: { code: string }
    }
  | { kind: 'category'; name: string; icon?: string | null; type: string }
  | { kind: 'merchant'; name: string; icon?: string | null }

const accountsQuery = graphql`
  query transactionSearchSourcesAccountsQuery($where: AccountWhereInput) {
    household {
      accounts(first: 20, where: $where) {
        edges {
          node {
            id
            name
            icon
            type
            balance
            user {
              name
              isSynthetic
            }
            householdCurrency {
              code
            }
          }
        }
      }
    }
  }
`
const categoriesQuery = graphql`
  query transactionSearchSourcesCategoriesQuery($query: String!) {
    household {
      transactionCategories(first: 20, where: { nameContainsFold: $query }) {
        edges {
          node {
            id
            name
            type
            icon
          }
        }
      }
    }
  }
`
const merchantsQuery = graphql`
  query transactionSearchSourcesMerchantsQuery($query: String!) {
    household {
      merchantSearch(query: $query, first: 20) {
        id
        name
        icon
      }
    }
  }
`

export function createTransactionSearchSources(
  environment: IEnvironment,
  viewUserIds: ReadonlyArray<string> | null,
  categoryTypeLabel: (type: string) => string,
): Record<'account' | 'merchant' | 'category', SearchSource> {
  const accountSearch = async (query: string) => {
    const data = await fetchQuery<transactionSearchSourcesAccountsQuery>(
      environment,
      accountsQuery,
      {
        where: {
          nameContainsFold: query.trim(),
          ...(viewUserIds !== null && { userIDIn: viewUserIds }),
        },
      },
      { fetchPolicy: 'network-only' },
    ).toPromise()
    // Include archived accounts: their historical transactions are still searchable.
    return (
      data?.household.accounts.edges?.flatMap((edge) =>
        edge?.node
          ? [
              {
                id: edge.node.id,
                label: `${edge.node.name} · ${edge.node.householdCurrency.code} · ${edge.node.user.name}`,
                auxiliaryData: {
                  kind: 'account',
                  id: edge.node.id,
                  name: edge.node.name,
                  icon: edge.node.icon,
                  type: edge.node.type,
                  balance: edge.node.balance,
                  user: {
                    name: edge.node.user.name,
                    isSynthetic: edge.node.user.isSynthetic,
                  },
                  householdCurrency: edge.node.householdCurrency,
                } satisfies TransactionSearchDetails & { id: string },
              },
            ]
          : [],
      ) ?? []
    )
  }
  const categorySearch = async (query: string) => {
    const data = await fetchQuery<transactionSearchSourcesCategoriesQuery>(
      environment,
      categoriesQuery,
      { query: query.trim() },
      { fetchPolicy: 'network-only' },
    ).toPromise()
    return (
      data?.household.transactionCategories.edges?.flatMap((edge) =>
        edge?.node
          ? [
              {
                id: edge.node.id,
                label: `${edge.node.name} · ${categoryTypeLabel(edge.node.type)}`,
                auxiliaryData: {
                  kind: 'category',
                  id: edge.node.id,
                  name: edge.node.name,
                  icon: edge.node.icon,
                  type: edge.node.type,
                } satisfies TransactionSearchDetails & { id: string },
              },
            ]
          : [],
      ) ?? []
    )
  }
  const merchantSearch = async (query: string) => {
    const data = await fetchQuery<transactionSearchSourcesMerchantsQuery>(
      environment,
      merchantsQuery,
      { query: query.trim() },
      { fetchPolicy: 'network-only' },
    ).toPromise()
    return (
      data?.household.merchantSearch.map((merchant) => ({
        id: merchant.id,
        label: merchant.name,
        auxiliaryData: {
          kind: 'merchant',
          id: merchant.id,
          name: merchant.name,
          icon: merchant.icon,
        } satisfies TransactionSearchDetails & { id: string },
      })) ?? []
    )
  }
  return {
    account: { bootstrap: () => accountSearch(''), search: accountSearch },
    category: { bootstrap: () => categorySearch(''), search: categorySearch },
    merchant: { bootstrap: () => merchantSearch(''), search: merchantSearch },
  }
}
