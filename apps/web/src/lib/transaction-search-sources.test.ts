import { expect, it, vi } from 'vitest'
import {
  Environment,
  Network,
  RecordSource,
  Store,
  type FetchFunction,
} from 'relay-runtime'
import { createTransactionSearchSources } from './transaction-search-sources'

function setup() {
  const network = vi.fn<FetchFunction>(async (request) => ({
    data: {
      household:
        request.name === 'transactionSearchSourcesAccountsQuery'
          ? {
              accounts: {
                edges: [
                  {
                    node: {
                      id: '123',
                      name: 'Checking',
                      icon: 'wealthsimple.com',
                      type: 'liquidity',
                      balance: '1250.25',
                      user: { name: 'Joey' },
                      householdCurrency: { code: 'CAD' },
                    },
                  },
                ],
              },
            }
          : request.name === 'transactionSearchSourcesCategoriesQuery'
            ? {
                transactionCategories: {
                  edges: [
                    {
                      node: {
                        id: '456',
                        name: 'Dining',
                        type: 'expense',
                        icon: 'utensils',
                      },
                    },
                  ],
                },
              }
            : {
                merchantSearch: [{ id: '789', name: 'Kazu', icon: 'kazu.com' }],
              },
    },
  }))
  const environment = new Environment({
    network: Network.create(network),
    store: new Store(new RecordSource()),
  })
  return {
    network,
    sources: createTransactionSearchSources(environment, ['42'], (type) =>
      type === 'expense' ? 'Expense' : type,
    ),
  }
}

it('queries account suggestions within the selected member scope and retains identity', async () => {
  const { network, sources } = setup()
  expect(await sources.account.search(' Check ')).toEqual([
    {
      id: '123',
      label: 'Checking · CAD · Joey',
      auxiliaryData: {
        kind: 'account',
        id: '123',
        name: 'Checking',
        icon: 'wealthsimple.com',
        type: 'liquidity',
        balance: '1250.25',
        user: { name: 'Joey' },
        householdCurrency: { code: 'CAD' },
      },
    },
  ])
  expect(network.mock.calls[0]?.[1]).toEqual({
    where: { nameContainsFold: 'Check', userIDIn: ['42'] },
  })
})

it('loads category and merchant suggestions from the API, including initial suggestions', async () => {
  const { sources } = setup()
  expect(await sources.category.search('din')).toEqual([
    {
      id: '456',
      label: 'Dining · Expense',
      auxiliaryData: {
        kind: 'category',
        id: '456',
        name: 'Dining',
        type: 'expense',
        icon: 'utensils',
      },
    },
  ])
  expect(await sources.merchant.bootstrap?.()).toEqual([
    {
      id: '789',
      label: 'Kazu',
      auxiliaryData: {
        kind: 'merchant',
        id: '789',
        name: 'Kazu',
        icon: 'kazu.com',
      },
    },
  ])
})
