import type { MessageDescriptor } from '@lingui/core'
import { msg } from '@lingui/core/macro'
import { LinkOptions } from '@tanstack/react-router'
import type { HotkeySequence } from '@tanstack/react-hotkeys'
import {
  AppWindowMacIcon,
  BookOpenIcon,
  CreditCardIcon,
  LucideIcon,
  ReceiptIcon,
  HouseIcon,
  SettingsIcon,
  StoreIcon,
  TagIcon,
  TrendingUpIcon,
} from 'lucide-react'

export const LOCAL_STORAGE_HOUSEHOLD_ID_KEY = 'householdId'
export const LOCAL_STORAGE_TOKEN_KEY = 'token'
export const LOCAL_STORAGE_PRIVACY_MODE_KEY = 'privacyMode'
export const LOCAL_STORAGE_THEME_KEY = 'theme'
export const LOCAL_STORAGE_RND_POSITION_KEY = 'rndPosition'
export const LOCAL_STORAGE_DISPLAY_CURRENCY_ID_KEY = 'displayCurrencyId'
export const LOCAL_STORAGE_VIEW_USER_IDS_KEY = 'viewUserIds'

export const ACCOUNT_TYPE_LIST = [
  'liquidity',
  'investment',
  // 'property',
  'receivable',
  'liability',
] as const

export const INVESTMENT_TYPE_LIST = ['stock', 'crypto'] as const

export const CATEGORY_TYPE_LIST = [
  'expense',
  'income',
  'transfer',
  'investment',
  'setup',
] as const

export const ACCOUNT_TYPE_DESCRIPTION: Record<string, MessageDescriptor> = {
  liquidity: msg`Cash or cash-equivalent accounts, such as checking or savings`,
  investment: msg`Accounts that hold investments, such as brokerage accounts`,
  property: msg`Real estate or other valuable property`,
  receivable: msg`Money owed to you, such as pending reimbursements or money lent`,
  liability: msg`Debts or obligations you owe to others, such as credit cards or loans`,
}

export const ACCOUNT_CATEGORY_LIST = [
  'tfsa',
  'rrsp',
  'rrif',
  'resp',
  'fhsa',
  'lira',
  'rdsp',
  'ira_traditional',
  'ira_roth',
  'plan_401k',
  'roth_401k',
  'plan_403b',
  'plan_457b',
  'sep_ira',
  'simple_ira',
  'hsa',
  'plan_529',
] as const

export const ACCOUNT_CATEGORY_LABEL: Record<string, string> = {
  tfsa: 'TFSA',
  rrsp: 'RRSP',
  rrif: 'RRIF',
  resp: 'RESP',
  fhsa: 'FHSA',
  lira: 'LIRA',
  rdsp: 'RDSP',
  ira_traditional: 'Traditional IRA',
  ira_roth: 'Roth IRA',
  plan_401k: '401(k)',
  roth_401k: 'Roth 401(k)',
  plan_403b: '403(b)',
  plan_457b: '457(b)',
  sep_ira: 'SEP IRA',
  simple_ira: 'SIMPLE IRA',
  hsa: 'HSA',
  plan_529: '529 Plan',
}

export const ACCOUNT_CATEGORY_OPTIONS = ACCOUNT_CATEGORY_LIST.map((value) => ({
  value,
  label: ACCOUNT_CATEGORY_LABEL[value] ?? value,
}))

export const ACCOUNT_CATEGORY_APPLICABLE_TYPES = new Set([
  'liquidity',
  'investment',
])

export const NAV: Array<{
  name: MessageDescriptor
  link: LinkOptions
  icon: LucideIcon
  shortcut: HotkeySequence
}> = [
  {
    name: msg`Home`,
    link: {
      to: '/household/$householdId/home',
      activeOptions: { exact: false, includeSearch: false },
      search: (prev) => ({ ...prev, filters: undefined }),
    },
    icon: HouseIcon,
    shortcut: ['G', 'H'],
  },
  {
    name: msg`Transactions`,
    link: {
      to: '/household/$householdId/transactions',
      activeOptions: {
        exact: false,
        includeSearch: false,
      },
      search: (prev) => ({
        ...prev,
        start: undefined,
        end: undefined,
        filters: undefined,
      }),
    },
    icon: ReceiptIcon,
    shortcut: ['G', 'T'],
  },
  {
    name: msg`Accounts`,
    link: {
      to: '/household/$householdId/accounts',
      activeOptions: {
        exact: false,
        includeSearch: false,
      },
      search: (prev) => ({
        ...prev,
      }),
    },
    icon: CreditCardIcon,
    shortcut: ['G', 'A'],
  },
  {
    name: msg`Investments`,
    link: {
      to: '/household/$householdId/investments',
      activeOptions: {
        exact: false,
        includeSearch: false,
      },
      search: (prev) => ({
        ...prev,
      }),
    },
    icon: TrendingUpIcon,
    shortcut: ['G', 'I'],
  },
  {
    name: msg`Categories`,
    link: {
      to: '/household/$householdId/categories',
      activeOptions: {
        exact: false,
        includeSearch: false,
      },
      search: (prev) => ({
        ...prev,
      }),
    },
    icon: TagIcon,
    shortcut: ['G', 'C'],
  },
  {
    name: msg`Merchants`,
    link: {
      to: '/household/$householdId/merchants',
      activeOptions: { exact: false, includeSearch: false },
      search: (prev) => ({ ...prev }),
    },
    icon: StoreIcon,
    shortcut: ['G', 'M'],
  },
  {
    name: msg`Subscriptions`,
    link: {
      to: '/household/$householdId/subscriptions',
      activeOptions: {
        exact: false,
        includeSearch: false,
      },
      search: (prev) => ({
        ...prev,
      }),
    },
    icon: AppWindowMacIcon,
    shortcut: ['G', 'S'],
  },
  {
    name: msg`Journal`,
    link: {
      to: '/household/$householdId/journal',
      activeOptions: { exact: false, includeSearch: false },
      search: (prev) => ({ ...prev }),
    },
    icon: BookOpenIcon,
    shortcut: ['G', 'J'],
  },
  {
    name: msg`Settings`,
    link: {
      to: '/household/$householdId/settings',
      activeOptions: {
        exact: false,
        includeSearch: false,
      },
      search: (prev) => ({
        ...prev,
      }),
    },
    icon: SettingsIcon,
    shortcut: ['G', ','],
  },
]
