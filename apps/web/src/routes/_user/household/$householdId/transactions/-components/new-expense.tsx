import composerStyles from '@/components/transaction-composer/composer.module.css'
import {
  MerchantPicker,
  type MerchantSelection,
} from '@/components/merchant-picker'
import { TransactionFormActions } from '@/components/transaction-form-actions'
import { useLingui } from '@lingui/react/macro'
import { Trans } from '@lingui/react/macro'
import { useCallback, useRef, useState } from 'react'
import { registerTransactionDefaults } from '@/hooks/log-transaction-store'
import { defaultAccountId } from './transaction-account-options'
import { MobileTransactionComposer } from '@/components/transaction-composer/composer'
import { useIsMobile } from '@/hooks/use-mobile'
import { Grid } from '@astryxdesign/core/Grid'
import { FinanceDateInput } from '@/components/finance-date-input'
import { FormError } from '@/components/form-error'
import { useLogTransaction } from '@/hooks/use-log-transaction'
import { Button } from '@astryxdesign/core/Button'
import { TransactionOption } from '@/components/transaction-options'
import { TransactionFormFields } from '@/components/transaction-form-fields'
import { Stack } from '@astryxdesign/core/Stack'
import { TextInput } from '@astryxdesign/core/TextInput'
import { useToast } from '@astryxdesign/core/Toast'
import { useForm, useStore } from '@tanstack/react-form'
import currency from 'currency.js'
import { useFragment, useMutation } from 'react-relay'
import { graphql } from 'relay-runtime'
import invariant from 'tiny-invariant'
import { match } from 'ts-pattern'
import * as z from 'zod'
import type { newExpenseFragment$key } from './__generated__/newExpenseFragment.graphql'
import type { newExpenseMutation } from './__generated__/newExpenseMutation.graphql'
import { TransactionAccountPicker } from './transaction-account-picker'
import { TransactionCategoryPicker } from './transaction-category-picker'

import { CurrencyInput } from '@/components/currency-input'
import { useDefaultOwnerUserID } from '@/hooks/use-default-owner-user-id'
import { useHousehold } from '@/hooks/use-household'
import { useHouseholdMembers } from '@/hooks/use-household-members'
import { useUser } from '@/hooks/use-user'
import { commitMutationResult } from '@/lib/relay'
import { OwnerSelect } from '../../-components/owner-select'

import { useDisplayCurrency } from '@/hooks/use-display-currency'

const newExpenseFragment = graphql`
  fragment newExpenseFragment on Household
  @argumentDefinitions(viewUserIds: { type: "[ID!]" }) {
    accounts(where: { archived: false, userIDIn: $viewUserIds }) {
      edges {
        node {
          id
          type
          ...transactionAccountPickerFragment
          householdCurrency {
            code
          }
        }
      }
    }
    transactionCategories {
      edges {
        node {
          id
          type
          ...transactionCategoryPickerFragment
        }
      }
    }
  }
`

const newExpenseMutation = graphql`
  mutation newExpenseMutation($input: CreateExpenseInputCustom!) {
    createExpense(input: $input) {
      node {
        ...transactionCardFragment
        id
        description
        datetime
        category {
          name
        }
      }
    }
  }
`

type NewExpenseProps = {
  fragmentRef: newExpenseFragment$key
}

export function NewExpense({ fragmentRef }: NewExpenseProps) {
  const { t } = useLingui()
  const formSchema = z.object({
    merchant: z
      .object({
        id: z.string().optional(),
        name: z.string(),
        icon: z.string().nullable().optional(),
      })
      .nullable(),
    pending: z.boolean(),
    description: z
      .string()
      .max(256, t`Description must be at most 256 characters.`),
    amount: z.number().positive(t`Amount must be positive`),
    datetime: z.date(),
    ownerUserID: z.string().min(1, t`Please select an owner`),
    accountId: z.string().min(1, t`Please select an account`),
    categoryId: z.string().min(1, t`Please select a category`),
    excludeFromReports: z.boolean(),
  })

  const showToast = useToast()
  const isMobile = useIsMobile()
  // Keep defaults stable when Relay refreshes after Save again.
  const [initialDatetime] = useState(() => new Date())
  const submissionIntent = useRef<'close' | 'again' | null>(null)
  const { close: closeComposer } = useLogTransaction()

  const data = useFragment(newExpenseFragment, fragmentRef)

  const [commitMutation, isMutationInFlight] =
    useMutation<newExpenseMutation>(newExpenseMutation)

  const { displayCurrencyCode } = useDisplayCurrency()

  const { household } = useHousehold()
  const { user } = useUser()

  const ownerOptions = useHouseholdMembers()
  const defaultOwnerUserID = useDefaultOwnerUserID(user.id)
  // Filter accounts - show all non-investment accounts
  const availableAccounts =
    data.accounts.edges?.map((account) => {
      invariant(account?.node, 'Account node is null')
      return account.node
    }) ?? []

  // Filter categories - only expense categories
  const expenseCategories =
    data.transactionCategories.edges
      ?.map((category) => {
        invariant(category?.node, 'Category node is null')
        return category.node
      })
      .filter((category) => category.type === 'expense') ?? []

  const { defaults, setDefaults } = useLogTransaction()
  const [initialAccountId] = useState(defaults?.accountId ?? '')

  const form = useForm({
    listeners: { onMount: () => setDefaults(undefined) },
    defaultValues: {
      merchant: null as MerchantSelection | null,
      description: '',
      pending: false,
      amount: undefined as unknown as number,
      datetime: initialDatetime,
      ownerUserID: defaultOwnerUserID,
      accountId: initialAccountId,
      categoryId: '',
      excludeFromReports: false,
    },
    validators: {
      onSubmit: formSchema,
    },
    onSubmit: async ({ value }) => {
      const formData = formSchema.parse(value)

      // Amount is negative for expenses
      const amount = currency(formData.amount).multiply(-1)

      const result = await commitMutationResult<newExpenseMutation>(
        commitMutation,
        {
          variables: {
            input: {
              merchantID: formData.merchant?.id,
              merchantName:
                formData.merchant && !formData.merchant.id
                  ? formData.merchant.name
                  : undefined,
              transaction: {
                description: formData.description,
                pending: formData.pending,
                datetime: formData.datetime.toISOString(),
                categoryID: formData.categoryId,
                excludeFromReports: formData.excludeFromReports,
                userID: formData.ownerUserID,
              },
              transactionEntry: {
                amount: amount.toString(),
                accountID: formData.accountId,
              },
              fees: [],
            },
          },
          updater: (store) => {
            store.get(household.id)?.invalidateRecord()
          },
        },
      )

      match(result)
        .with({ status: 'success' }, ({ data: resultData }) => {
          invariant(
            resultData.createExpense.node,
            'No data returned from mutation',
          )

          showToast({ type: 'info', body: t`Expense created successfully!` })
          if (submissionIntent.current === 'close') closeComposer()
          if (submissionIntent.current === 'again') {
            form.reset(
              {
                merchant: value.merchant,
                description: '',
                pending: false,
                amount: undefined as unknown as number,
                datetime: value.datetime,
                ownerUserID: value.ownerUserID,
                accountId: value.accountId,
                categoryId: value.categoryId,
                excludeFromReports: false,
              },
              { keepDefaultValues: true },
            )
          }
        })
        .with({ status: 'error' }, ({ error }) => {
          showToast({ type: 'error', body: error.toString() })
        })
        .exhaustive()
    },
  })

  async function submit(again: boolean) {
    if (submissionIntent.current !== null) return false
    submissionIntent.current = again ? 'again' : 'close'
    try {
      await form.handleSubmit()
      return form.state.isValid
    } finally {
      submissionIntent.current = null
    }
  }

  const attachDefaults = useCallback(
    (node: HTMLElement | null) => {
      if (!node) return
      return registerTransactionDefaults('expense', (next) => {
        if (next.accountId !== undefined)
          form.setFieldValue('accountId', next.accountId)
        setDefaults(undefined)
      })
    },
    [form, setDefaults],
  )

  const selectedAccountId = useStore(
    form.store,
    (state) => state.values.accountId,
  )

  const selectedAccount = availableAccounts.find(
    (acc) => acc.id === selectedAccountId,
  )

  const optionValues = useStore(form.store, (state) => state.values)
  const selectedOptions = [
    ...(optionValues.pending ? [t`Pending`] : []),
    ...(optionValues.excludeFromReports ? [t`Exclude from reports`] : []),
  ]

  const fields = {
    merchant: (
      <form.Field name="merchant">
        {(field) => (
          <MerchantPicker
            value={field.state.value}
            onChange={field.handleChange}
            disabled={isMutationInFlight}
          />
        )}
      </form.Field>
    ),
    pending: (
      <form.Field name="pending">
        {(field) => (
          <TransactionOption
            option="pending"
            value={field.state.value}
            onChange={field.handleChange}
            onBlur={field.handleBlur}
          />
        )}
      </form.Field>
    ),
    categoryId: (
      <form.Field
        name="categoryId"
        children={(field) => {
          const isInvalid =
            field.state.meta.isTouched && !field.state.meta.isValid
          return (
            <Stack
              direction="vertical"
              gap={2}
              data-invalid={isInvalid}
              data-transaction-initial-focus
            >
              <TransactionCategoryPicker
                categoryType="expense"
                categories={expenseCategories}
                name={field.name}
                value={field.state.value}
                onValueChange={field.handleChange}
                onBlur={field.handleBlur}
                invalid={isInvalid}
              />
              {isInvalid && <FormError errors={field.state.meta.errors} />}
            </Stack>
          )
        }}
      />
    ),
    accountId: (
      <form.Field
        name="accountId"
        key={JSON.stringify([
          availableAccounts.map((item) => item.id),
          isMobile,
          false,
        ])}
        listeners={{
          onMount: ({ fieldApi: field }) => {
            const options = availableAccounts
            const current = field.state.value
            if (options.some((item) => item.id === current)) return
            const next =
              isMobile && !false && !false
                ? defaultAccountId(availableAccounts, [
                    'liquidity',
                    'liability',
                  ])
                : ''
            if (next !== current) field.handleChange(next)
          },
        }}
        children={(field) => {
          const isInvalid =
            field.state.meta.isTouched && !field.state.meta.isValid
          return (
            <Stack direction="vertical" gap={2} data-invalid={isInvalid}>
              <TransactionAccountPicker
                preferredTypes={['liquidity', 'liability']}
                accounts={availableAccounts}
                name={field.name}
                label={t`Account`}
                value={field.state.value}
                onValueChange={field.handleChange}
                onBlur={field.handleBlur}
                invalid={isInvalid}
              />
              {isInvalid && <FormError errors={field.state.meta.errors} />}
            </Stack>
          )
        }}
      />
    ),
    amount: (
      <form.Field
        name="amount"
        children={(field) => {
          const isInvalid =
            field.state.meta.isTouched && !field.state.meta.isValid
          return (
            <Stack direction="vertical" gap={2} data-invalid={isInvalid}>
              <CurrencyInput
                aria-label={t`Amount`}
                id={field.name}
                name={field.name}
                placeholder={t`Please enter an amount`}
                onValueChange={(e) => {
                  field.handleChange(e.floatValue!)
                }}
                value={field.state.value}
                locale={household.locale}
                currency={
                  selectedAccount?.householdCurrency.code ?? displayCurrencyCode
                }
                onBlur={field.handleBlur}
                aria-invalid={isInvalid}
              />
              {isInvalid && <FormError errors={field.state.meta.errors} />}
            </Stack>
          )
        }}
      />
    ),
    description: (
      <form.Field
        name="description"
        children={(field) => {
          const isInvalid =
            field.state.meta.isTouched && !field.state.meta.isValid
          return (
            <Stack direction="vertical" gap={2} data-invalid={isInvalid}>
              <TextInput
                data-1p-ignore
                id={field.name}
                onBlur={field.handleBlur}
                aria-invalid={isInvalid}
                placeholder={t`Coffee at Starbucks`}
                autoComplete="off"
                label={t`Note`}

                value={String(field.state.value ?? '')}
                onChange={(_value, event) =>
                  ((e) => field.handleChange(e.target.value))(event)
                }
                htmlName={field.name}
              />
              {isInvalid && <FormError errors={field.state.meta.errors} />}
            </Stack>
          )
        }}
      />
    ),
    ownerUserID: (
      <form.Field
        name="ownerUserID"
        children={(field) => {
          const isInvalid =
            field.state.meta.isTouched && !field.state.meta.isValid
          return (
            <Stack direction="vertical" gap={2} data-invalid={isInvalid}>
              <OwnerSelect
                id={field.name}
                name={field.name}
                options={ownerOptions}
                value={field.state.value}
                onValueChange={(value) => field.handleChange(value)}
                onBlur={field.handleBlur}
                ariaInvalid={isInvalid}
              />
              {isInvalid && <FormError errors={field.state.meta.errors} />}
            </Stack>
          )
        }}
      />
    ),
    datetime: (
      <form.Field
        name="datetime"
        children={(field) => {
          const isInvalid =
            field.state.meta.isTouched && !field.state.meta.isValid
          return (
            <Stack
              direction="vertical"
              width={isMobile ? undefined : '100%'}
              gap={2}
              data-invalid={isInvalid}
            >
              <FinanceDateInput
                id={field.name}
                label={t`Date`}
                value={field.state.value}
                onChange={field.handleChange}
                onBlur={field.handleBlur}
                disabledDate={(date) =>
                  date > new Date() || date < new Date('1900-01-01')
                }
              />
              {isInvalid && <FormError errors={field.state.meta.errors} />}
            </Stack>
          )
        }}
      />
    ),
    excludeFromReports: (
      <form.Field
        name="excludeFromReports"
        children={(field) => {
          return (
            <TransactionOption
              id={field.name}
              value={field.state.value}
              onChange={field.handleChange}
              onBlur={field.handleBlur}
              option="exclude"
            />
          )
        }}
      />
    ),
  }

  if (isMobile)
    return (
      <section className="contents" ref={attachDefaults}>
        <MobileTransactionComposer
          kind="expense"
          category={fields.categoryId}
          firstAmount={'amount'}
          amounts={null}
          entryRows={
            <Grid
              columns={2}
              gap={2}
              className={composerStyles['composer-expense-row']}
            >
              {fields.amount}
              {fields.merchant}
            </Grid>
          }
          chips={
            <>
              {fields.accountId}
              {ownerOptions.length > 1 && fields.ownerUserID}
            </>
          }
          date={fields.datetime}
          note={fields.description}
          noteText={optionValues.description}
          selectedOptions={selectedOptions}
          options={
            <>
              {fields.pending}
              {fields.excludeFromReports}
            </>
          }
          pending={isMutationInFlight}
          onSave={submit}
          onReset={() => form.reset()}
        />
      </section>
    )

  return (
    <Stack ref={attachDefaults} direction="vertical" gap={6}>
      <Stack direction="vertical" gap={4}>
        <Stack
          as="form"
          direction="vertical"
          gap={6}
          id="new-expense-form"
          onSubmit={(e) => {
            e.preventDefault()
            void submit(false)
          }}
        >
          <TransactionFormFields
            note={fields.description}
            date={fields.datetime}
            owner={ownerOptions.length > 1 && fields.ownerUserID}
            options={
              <>
                {fields.pending}
                {fields.excludeFromReports}
              </>
            }
          >
            <Grid columns={{ minWidth: 240, max: 2 }} gap={4}>
              {fields.categoryId}
              {fields.accountId}
            </Grid>
            <Grid
              columns={{ minWidth: 240, max: 2 }}
              gap={4}
              align="start"
              justify="stretch"
            >
              {fields.amount}
              {fields.merchant}
            </Grid>
          </TransactionFormFields>
        </Stack>
      </Stack>
      <TransactionFormActions>
        <Stack
          direction="horizontal"
          gap={3}
          align="center"
          wrap="wrap"
          justify="between"
          className="w-full"
        >
          <Button
            type="button"
            onClick={() => form.reset()}
            isDisabled={isMutationInFlight}
            label={t`Reset`}
            variant="ghost"
          >
            <Trans>Reset</Trans>
          </Button>
          <Stack direction="horizontal" gap={2} wrap="wrap">
            <Button
              type="button"
              onClick={() => void submit(true)}
              label={t`Save again`}
              variant="secondary"
              isDisabled={isMutationInFlight}
            />
            <Button
              type="submit"
              form="new-expense-form"
              label={String(isMutationInFlight ? t`Saving…` : t`Save`)}
              variant={'primary'}

              isDisabled={isMutationInFlight}
            >
              {isMutationInFlight ? t`Saving…` : t`Save`}
            </Button>
          </Stack>
        </Stack>
      </TransactionFormActions>
    </Stack>
  )
}
