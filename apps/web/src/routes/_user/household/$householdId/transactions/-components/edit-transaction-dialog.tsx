import {
  MerchantPicker,
  type MerchantSelection,
} from '@/components/merchant-picker'
import { Card } from '@astryxdesign/core/Card'
import { useLingui } from '@lingui/react/macro'
import { Trans } from '@lingui/react/macro'
import { useLazyLoadQuery } from 'react-relay'
import { useIsMobile } from '@/hooks/use-mobile'
import { MobileEditTransaction } from './mobile-edit-transaction'
import { Layout, LayoutContent, LayoutFooter } from '@astryxdesign/core/Layout'
import { FinanceDateInput } from '@/components/finance-date-input'
import { FormError } from '@/components/form-error'
import { Button } from '@astryxdesign/core/Button'
import {
  TransactionOption,
  TransactionOptions,
} from '@/components/transaction-options'
import { DialogHeader } from '@astryxdesign/core/Dialog'
import { Divider } from '@astryxdesign/core/Divider'
import { FormLayout } from '@astryxdesign/core/FormLayout'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { TextInput } from '@astryxdesign/core/TextInput'
import { useToast } from '@astryxdesign/core/Toast'
import { useForm } from '@tanstack/react-form'
import { Fragment, useMemo, useState } from 'react'
import type { PreloadedQuery } from 'react-relay'
import {
  graphql,
  useFragment,
  useMutation,
  usePreloadedQuery,
} from 'react-relay'
import invariant from 'tiny-invariant'
import { match } from 'ts-pattern'
import * as z from 'zod'

import type { editTransactionDialogCategoriesFragment$key } from './__generated__/editTransactionDialogCategoriesFragment.graphql'
import type { editTransactionDialogDeleteMutation } from './__generated__/editTransactionDialogDeleteMutation.graphql'
import type { editTransactionDialogHouseholdFragment$key } from './__generated__/editTransactionDialogHouseholdFragment.graphql'
import type { editTransactionDialogTransactionFragment$key } from './__generated__/editTransactionDialogTransactionFragment.graphql'
import type { editTransactionDialogUpdateMutation } from './__generated__/editTransactionDialogUpdateMutation.graphql'

import { commitMutationResult } from '@/lib/relay'
import { useNavigate } from '@tanstack/react-router'
import currency from 'currency.js'
import { editTransactionDialogQuery } from './__generated__/editTransactionDialogQuery.graphql'
import { EditInvestmentLotDialog } from './edit-investment-lot-dialog'
import { EditTransactionEntryDialog } from './edit-transaction-entry-dialog'
import { InvestmentLotCard } from './investment-lot-card'
import { TransactionEntryCard } from './transaction-entry-card'

import { NodeType, useDeleteNode } from '@/lib/relay'
import { TransactionCategoryPicker } from './transaction-category-picker'

const editTransactionDialogUpdateMutation = graphql`
  mutation editTransactionDialogUpdateMutation(
    $id: ID!
    $input: UpdateTransactionInput!
    $merchantName: String
  ) {
    updateTransaction(id: $id, input: $input, merchantName: $merchantName) {
      node {
        id
        description
        datetime
        categoryID
        category {
          id
          name
          type
          icon
        }
        ...transactionCardFragment
      }
    }
  }
`

const editTransactionDialogDeleteMutation = graphql`
  mutation editTransactionDialogDeleteMutation($id: ID!, $connections: [ID!]!) {
    deleteTransaction(id: $id) {
      deletedTransactionId @deleteEdge(connections: $connections)
    }
  }
`

const editTransactionDialogTransactionFragment = graphql`
  fragment editTransactionDialogTransactionFragment on Transaction {
    ...mobileEditTransactionFragment
    merchant {
      id
      name
      icon
    }
    id
    description
    datetime
    categoryID
    excludeFromReports
    pending
    category {
      id
      name
      type
    }
    investmentLots {
      ...investmentLotCardFragment
      id
      amount
      price
      investment {
        id
        account {
          id
        }
      }
    }
    transactionEntries {
      ...transactionEntryCardFragment
      id
      amount
      account {
        id
      }
    }
  }
`

const editTransactionDialogCategoriesFragment = graphql`
  fragment editTransactionDialogCategoriesFragment on Query {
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

const editTransactionDialogHouseholdFragment = graphql`
  fragment editTransactionDialogHouseholdFragment on Household
  @argumentDefinitions(viewUserIds: { type: "[ID!]" }) {
    ...mobileEditTransactionAccountsFragment
      @arguments(viewUserIds: $viewUserIds)
    accounts(where: { archived: false, userIDIn: $viewUserIds }) {
      edges {
        node {
          id
          name
          type
          icon
          value
          householdCurrency {
            code
          }
          user {
            name
            isSynthetic
          }
          investments {
            id
            name
            symbol
          }
        }
      }
    }
  }
`

export const EditTransactionDialogQuery = graphql`
  query editTransactionDialogQuery($transactionId: ID!, $viewUserIds: [ID!]) {
    node(id: $transactionId) {
      __typename
      ... on Transaction {
        ...editTransactionDialogTransactionFragment
      }
    }
    ...editTransactionDialogCategoriesFragment
    household {
      ...editTransactionDialogHouseholdFragment
        @arguments(viewUserIds: $viewUserIds)
    }
  }
`

type EditTransactionDialogProps = {
  queryRef: PreloadedQuery<editTransactionDialogQuery>
  onClose?: () => void
  onPendingChange?: (pending: boolean) => void
}

export function EditTransactionDialog({
  queryRef,
  onClose,
  onPendingChange,
}: EditTransactionDialogProps) {
  const queryData = usePreloadedQuery<editTransactionDialogQuery>(
    EditTransactionDialogQuery,
    queryRef,
  )
  return (
    <EditTransactionContent
      queryData={queryData}
      onClose={onClose}
      onPendingChange={onPendingChange}
    />
  )
}

export function LazyEditTransactionDialog({
  transactionId,
  viewUserIds,
  ...props
}: Omit<EditTransactionDialogProps, 'queryRef'> & {
  transactionId: string
  viewUserIds: readonly string[] | null
}) {
  const queryData = useLazyLoadQuery<editTransactionDialogQuery>(
    EditTransactionDialogQuery,
    { transactionId, viewUserIds },
    { fetchPolicy: 'store-or-network' },
  )
  return <EditTransactionContent queryData={queryData} {...props} />
}

function EditTransactionContent({
  queryData,
  onClose,
  onPendingChange,
}: Omit<EditTransactionDialogProps, 'queryRef'> & {
  queryData: editTransactionDialogQuery['response']
}) {
  const { t } = useLingui()
  const formSchema = z.object({
    merchant: z
      .object({
        id: z.string().optional(),
        name: z.string(),
        icon: z.string().nullable().optional(),
      })
      .nullable(),
    description: z
      .string()
      .max(256, t`Description must be at most 256 characters.`),
    datetime: z.date(),
    categoryId: z.string().min(1, t`Please select a category`),
    excludeFromReports: z.boolean(),
    pending: z.boolean(),
  })

  const isMobile = useIsMobile()
  const showToast = useToast()

  invariant(queryData.node?.__typename === 'Transaction')
  const transaction = useFragment<editTransactionDialogTransactionFragment$key>(
    editTransactionDialogTransactionFragment,
    queryData.node,
  )
  const categoriesData =
    useFragment<editTransactionDialogCategoriesFragment$key>(
      editTransactionDialogCategoriesFragment,
      queryData,
    )
  const householdData = useFragment<editTransactionDialogHouseholdFragment$key>(
    editTransactionDialogHouseholdFragment,
    queryData.household,
  )

  const navigate = useNavigate()

  const [deleteAlertOpen, setDeleteAlertOpen] = useState(false)

  type EditingEntry = {
    id: string
    amount: string
    accountId: string
  }
  type EditingLot = {
    id: string
    amount: string
    price: string
    investmentId: string
    accountId: string
  }
  const [editingEntry, setEditingEntry] = useState<EditingEntry | null>(null)
  const [editingLot, setEditingLot] = useState<EditingLot | null>(null)
  const [entryDialogOpen, setEntryDialogOpen] = useState(false)
  const [lotDialogOpen, setLotDialogOpen] = useState(false)

  const openEntryEdit = (entry: EditingEntry) => {
    setEditingEntry(entry)
    setEntryDialogOpen(true)
  }
  const openLotEdit = (lot: EditingLot) => {
    setEditingLot(lot)
    setLotDialogOpen(true)
  }

  const accountsList = useMemo(
    () =>
      householdData.accounts.edges?.flatMap((edge) =>
        edge?.node
          ? [
              {
                id: edge.node.id,
                name: edge.node.name,
                type: edge.node.type,
                icon: edge.node.icon ?? null,
                value: edge.node.value,
                householdCurrency: {
                  code: edge.node.householdCurrency.code,
                },
                user: {
                  name: edge.node.user.name,
                  isSynthetic: edge.node.user.isSynthetic,
                },
                investments: (edge.node.investments ?? []).map((inv) => ({
                  id: inv.id,
                  name: inv.name,
                  symbol: inv.symbol,
                })),
              },
            ]
          : [],
      ) ?? [],
    [householdData.accounts.edges],
  )

  const [commitUpdate, isUpdateInFlight] =
    useMutation<editTransactionDialogUpdateMutation>(
      editTransactionDialogUpdateMutation,
    )

  const [commitDelete, isDeleteInFlight] =
    useMutation<editTransactionDialogDeleteMutation>(
      editTransactionDialogDeleteMutation,
    )

  const deleteNode = useDeleteNode(NodeType.Transaction)

  // Get all categories
  const allCategories =
    categoriesData.transactionCategories.edges
      ?.map((category) => {
        invariant(category?.node, 'Category node is null')
        return category.node
      })
      .filter((cat) => {
        // Filter based on current transaction category type
        return cat.type === transaction.category.type
      }) ?? []

  const form = useForm({
    defaultValues: {
      merchant: (transaction.merchant ?? null) as MerchantSelection | null,
      description: transaction.description ?? '',
      datetime: new Date(transaction.datetime),
      categoryId: transaction.categoryID,
      excludeFromReports: transaction.excludeFromReports,
      pending: transaction.pending,
    },
    validators: {
      onSubmit: formSchema,
    },
    onSubmit: async ({ value }) => {
      const formData = formSchema.parse(value)

      const result =
        await commitMutationResult<editTransactionDialogUpdateMutation>(
          commitUpdate,
          {
            variables: {
              id: transaction.id,
              merchantName:
                transaction.category.type === 'expense' &&
                formData.merchant &&
                !formData.merchant.id
                  ? formData.merchant.name
                  : undefined,
              input: {
                ...(transaction.category.type === 'expense'
                  ? {
                      merchantID: formData.merchant?.id,
                      clearMerchant: !formData.merchant,
                    }
                  : {}),
                description: formData.description || null,
                datetime: formData.datetime.toISOString(),
                categoryID: formData.categoryId,
                excludeFromReports: formData.excludeFromReports,
                pending: formData.pending,
              },
            },
            updater: (store) => store.invalidateStore(),
          },
        )

      match(result)
        .with({ status: 'success' }, () => {
          showToast({
            type: 'info',
            body: t`Transaction updated successfully!`,
          })
        })
        .with({ status: 'error' }, ({ error }) => {
          showToast({ type: 'error', body: error.toString() })
        })
        .exhaustive()
    },
  })

  const handleDelete = async () => {
    onPendingChange?.(true)
    try {
      const result = await deleteNode((connections) =>
        commitMutationResult<editTransactionDialogDeleteMutation>(
          commitDelete,
          {
            variables: {
              id: transaction.id,
              connections,
            },
            // updater: (store) => {
            //   store.invalidateStore()
            // },
          },
        ),
      )

      match(result)
        .with({ status: 'success' }, () => {
          showToast({
            type: 'info',
            body: t`Transaction deleted successfully!`,
          })
          navigate({
            to: '.',
            search: (old) => ({ ...old, edit_transaction_id: null }),
            resetScroll: false,
          })
          setDeleteAlertOpen(false)
        })
        .with({ status: 'error' }, ({ error }) => {
          showToast({ type: 'error', body: error.toString() })
          setDeleteAlertOpen(false)
        })
        .exhaustive()
    } finally {
      onPendingChange?.(false)
    }
  }

  const sortedItems = useMemo(() => {
    invariant(
      transaction.transactionEntries,
      'Transaction entries should be defined',
    )
    const entries = transaction.transactionEntries.map((entry) => ({
      type: 'entry' as const,
      entry,
    }))
    invariant(transaction.investmentLots, 'Investment lots should be defined')
    const lots = transaction.investmentLots.map((lot) => ({
      type: 'lot' as const,
      lot,
    }))
    return match(transaction.category.name)
      .with('Buy', () => {
        const negativeEntries = entries.filter(
          (item) => currency(item.entry.amount, { precision: 8 }).value < 0,
        )
        const positiveLots = lots.filter(
          (item) => currency(item.lot.amount, { precision: 8 }).value > 0,
        )
        return [...positiveLots, ...negativeEntries]
      })
      .with('Sell', () => {
        const negativeLots = lots.filter(
          (item) => currency(item.lot.amount, { precision: 8 }).value < 0,
        )
        const positiveEntries = entries.filter(
          (item) => currency(item.entry.amount, { precision: 8 }).value > 0,
        )
        return [...negativeLots, ...positiveEntries]
      })
      .otherwise(() => {
        const debits = [...lots, ...entries].filter((item) => {
          const amount =
            item.type === 'lot' ? item.lot.amount : item.entry.amount
          return currency(amount, { precision: 8 }).value < 0
        })
        const credits = [...lots, ...entries].filter((item) => {
          const amount =
            item.type === 'lot' ? item.lot.amount : item.entry.amount
          return currency(amount, { precision: 8 }).value >= 0
        })
        return [...debits, ...credits]
      })
  }, [transaction])

  // Standard create flows have at most two entries and two lots. Preserve the
  // existing per-entry editor for imported/custom transactions with more splits.
  if (
    (transaction.transactionEntries?.length ?? 0) <= 2 &&
    (transaction.investmentLots?.length ?? 0) <= 2 &&
    (transaction.transactionEntries?.length ?? 0) +
      (transaction.investmentLots?.length ?? 0) >
      0
  ) {
    return (
      <MobileEditTransaction
        desktop={!isMobile}
        transactionRef={transaction}
        householdRef={householdData}
        categories={allCategories}
        onClose={onClose}
        onDelete={handleDelete}
        deleting={isDeleteInFlight}
        onPendingChange={onPendingChange}
      />
    )
  }

  if (deleteAlertOpen)
    return (
      <Layout
        key="delete-confirmation"
        padding={6}
        header={
          <DialogHeader
            title={
              <>
                <Trans>Delete Transaction</Trans>
              </>
            }
            onOpenChange={setDeleteAlertOpen}
          />
        }
      >
        <LayoutContent>
          <Stack direction="vertical" gap={6} paddingBlockStart={4}>
            <Text as="div" display="block" type="supporting">
              <Trans>
                This action cannot be undone. This will permanently delete the
                transaction and all associated entries and investment lots.
              </Trans>
            </Text>
            <Stack
              direction="horizontal"
              gap={3}
              align="center"
              wrap="wrap"
              justify="end"
            >
              <Button
                label={t`Cancel`}
                onClick={() => setDeleteAlertOpen(false)}
              />
              <Button
                variant="destructive"
                onClick={handleDelete}
                isDisabled={isDeleteInFlight}
                label={t`Delete`}
              >
                {isDeleteInFlight ? t`Deleting...` : t`Delete`}
              </Button>
            </Stack>
          </Stack>
        </LayoutContent>
      </Layout>
    )

  if (entryDialogOpen && editingEntry)
    return (
      <EditTransactionEntryDialog
        key={editingEntry.id}
        entryId={editingEntry.id}
        currentAmount={editingEntry.amount}
        currentAccountId={editingEntry.accountId}
        accounts={accountsList}
        onClose={() => setEntryDialogOpen(false)}
      />
    )

  if (lotDialogOpen && editingLot)
    return (
      <EditInvestmentLotDialog
        isTransfer={transaction.category.name === 'Move'}
        key={editingLot.id}
        lotId={editingLot.id}
        currentAmount={editingLot.amount}
        currentPrice={editingLot.price}
        currentInvestmentId={editingLot.investmentId}
        currentAccountId={editingLot.accountId}
        accounts={accountsList}
        onClose={() => setLotDialogOpen(false)}
      />
    )

  return (
    <Layout
      padding={4}
      header={
        <DialogHeader
          title={t`Edit Transaction`}
          onOpenChange={() => onClose?.()}
        />
      }
      footer={
        <LayoutFooter hasDivider padding={4}>
          <Stack
            direction="horizontal"
            hAlign="between"
            vAlign="center"
            gap={3}
            wrap="wrap"
          >
            <Button
              label={t`Delete`}
              variant="destructive"
              onClick={() => setDeleteAlertOpen(true)}
              isDisabled={isDeleteInFlight || isUpdateInFlight}
            />
            <Stack direction="horizontal" gap={2}>
              <Button
                label={t`Cancel`}
                onClick={() => onClose?.()}
                isDisabled={isUpdateInFlight || isDeleteInFlight}
              />
              <Button
                type="submit"
                form="edit-transaction-form"
                label={isUpdateInFlight ? t`Saving...` : t`Save Changes`}
                variant="primary"
                isDisabled={isUpdateInFlight || isDeleteInFlight}
              />
            </Stack>
          </Stack>
        </LayoutFooter>
      }
    >
      <LayoutContent>
        <Stack
          direction="vertical"
          gap={6}
          paddingBlockStart={4}
          paddingBlockEnd={4}
        >
          <Text as="div" display="block" type="supporting">
            <Trans>
              Update transaction details. Click on entries or lots below to edit
              them individually.
            </Trans>
          </Text>

          <Card padding={0}>
            <Stack direction="vertical" gap={2}>
              {sortedItems.map((item, index) =>
                item.type === 'lot' ? (
                  <Fragment key={item.lot.id}>
                    {index !== 0 && <Divider />}
                    <InvestmentLotCard
                      fragmentRef={item.lot}
                      isFirst={index === 0}
                      isLast={index === sortedItems.length - 1}
                      onClick={() =>
                        openLotEdit({
                          id: item.lot.id,
                          amount: item.lot.amount,
                          price: item.lot.price,
                          investmentId: item.lot.investment.id,
                          accountId: item.lot.investment.account.id,
                        })
                      }
                    />
                  </Fragment>
                ) : (
                  <Fragment key={item.entry.id}>
                    {index !== 0 && <Divider />}
                    <TransactionEntryCard
                      fragmentRef={item.entry}
                      isFirst={index === 0}
                      isLast={index === sortedItems.length - 1}
                      onClick={() =>
                        openEntryEdit({
                          id: item.entry.id,
                          amount: item.entry.amount,
                          accountId: item.entry.account.id,
                        })
                      }
                    />
                  </Fragment>
                ),
              )}
            </Stack>
          </Card>

          <Stack direction="vertical" gap={4}>
            {/* Edit form */}
            <Stack
              as="form"
              direction="vertical"
              gap={6}
              id="edit-transaction-form"
              onSubmit={(e) => {
                e.preventDefault()
                form.handleSubmit()
              }}
            >
              <FormLayout>
                {transaction.category.type === 'expense' && (
                  <form.Field name="merchant">
                    {(field) => (
                      <MerchantPicker
                        value={field.state.value}
                        onChange={field.handleChange}
                        disabled={isUpdateInFlight}
                      />
                    )}
                  </form.Field>
                )}
                <form.Field
                  name="description"
                  children={(field) => {
                    const isInvalid =
                      field.state.meta.isTouched && !field.state.meta.isValid
                    return (
                      <Stack
                        direction="vertical"
                        gap={2}
                        data-invalid={isInvalid}
                      >
                        <TextInput
                          data-1p-ignore
                          id={field.name}
                          onBlur={field.handleBlur}
                          aria-invalid={isInvalid}
                          placeholder={t`Transaction note`}
                          autoComplete="off"
                          label={t`Note`}

                          value={String(field.state.value ?? '')}
                          onChange={(_value, event) =>
                            ((e) => field.handleChange(e.target.value))(event)
                          }
                          htmlName={field.name}
                        />
                        {isInvalid && (
                          <FormError errors={field.state.meta.errors} />
                        )}
                      </Stack>
                    )
                  }}
                />
                <form.Field
                  name="datetime"
                  children={(field) => {
                    const isInvalid =
                      field.state.meta.isTouched && !field.state.meta.isValid
                    return (
                      <Stack
                        direction="vertical"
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
                        {isInvalid && (
                          <FormError errors={field.state.meta.errors} />
                        )}
                      </Stack>
                    )
                  }}
                />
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
                      >
                        <TransactionCategoryPicker
                          categoryType={transaction.category.type}
                          categories={allCategories}
                          name={field.name}
                          value={field.state.value}
                          onValueChange={field.handleChange}
                          onBlur={field.handleBlur}
                          invalid={isInvalid}
                        />
                        {isInvalid && (
                          <FormError errors={field.state.meta.errors} />
                        )}
                      </Stack>
                    )
                  }}
                />
                <TransactionOptions>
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
                </TransactionOptions>
              </FormLayout>
            </Stack>
          </Stack>
        </Stack>
      </LayoutContent>
    </Layout>
  )
}
