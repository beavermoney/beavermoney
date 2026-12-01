import { useLingui } from '@lingui/react/macro'
import { Trans } from '@lingui/react/macro'
import { FormError } from '@/components/form-error'
import { SearchSelect } from '@/components/search-select'
import { useState } from 'react'
import { Icon } from '@astryxdesign/core/Icon'
import { LandmarkIcon } from 'lucide-react'
import { Button } from '@astryxdesign/core/Button'
import { Section } from '@astryxdesign/core/Section'
import { Text } from '@astryxdesign/core/Text'
import { Grid } from '@astryxdesign/core/Grid'
import { FormLayout } from '@astryxdesign/core/FormLayout'
import { Heading } from '@astryxdesign/core/Heading'
import { Stack } from '@astryxdesign/core/Stack'
import { TextInput } from '@astryxdesign/core/TextInput'
import { useToast } from '@astryxdesign/core/Toast'
import { useForm, useStore } from '@tanstack/react-form'
import { useNavigate } from '@tanstack/react-router'
import currency from 'currency.js'
import { useMutation } from 'react-relay'
import { graphql } from 'relay-runtime'
import invariant from 'tiny-invariant'
import { match } from 'ts-pattern'
import * as z from 'zod'
import type {
  AccountCategory,
  newAccountMutation,
} from './__generated__/newAccountMutation.graphql'

import { CurrencyInput } from '@/components/currency-input'
import {
  ACCOUNT_CATEGORY_APPLICABLE_TYPES,
  ACCOUNT_CATEGORY_OPTIONS,
} from '@/constant'
import { useDefaultOwnerUserID } from '@/hooks/use-default-owner-user-id'
import { useHousehold } from '@/hooks/use-household'
import { useHouseholdMembers } from '@/hooks/use-household-members'
import { useUser } from '@/hooks/use-user'
import { commitMutationResult } from '@/lib/relay'
import { OwnerSelect } from '../../-components/owner-select'

import { useDisplayCurrency } from '@/hooks/use-display-currency'
import { SUPPORTED_CURRENCIES } from '@/lib/currencies'
import { getLogoDomainURL, normalizeLogoDomain } from '@/lib/logo'
import { AccountTypePicker } from './account-type-picker'

const newAccountMutation = graphql`
  mutation newAccountMutation($input: CreateAccountInput!) {
    createAccount(input: $input) {
      node {
        id
        type
        name
        ...accountCardFragment
      }
    }
  }
`

export function NewAccount() {
  const { t } = useLingui()
  const formSchema = z.object({
    name: z
      .string()
      .min(1, t`Account name must be at least 1 character.`)
      .max(32, t`Account name must be at most 32 characters.`),
    icon: z.string(),
    currencyCode: z
      .string()
      .refine(
        (code) => SUPPORTED_CURRENCIES.some((c) => c.code === code),
        t`Select a valid currency`,
      ),
    type: z.literal([
      'liquidity',
      'investment',
      'property',
      'receivable',
      'liability',
    ]),
    category: z.string(),
    balance: z.number(),
    ownerUserID: z.string().min(1, t`Please select an owner`),
  })

  const showToast = useToast()

  const navigate = useNavigate()

  const [commitMutation, isMutationInFlight] =
    useMutation<newAccountMutation>(newAccountMutation)

  const { displayCurrencyCode } = useDisplayCurrency()

  const { household } = useHousehold()
  const { user } = useUser()

  const ownerOptions = useHouseholdMembers()
  const defaultOwnerUserID = useDefaultOwnerUserID(user.id)

  const form = useForm({
    defaultValues: {
      name: '',
      icon: '',
      type: '',
      category: '',
      currencyCode: displayCurrencyCode,
      balance: undefined as unknown as number,
      ownerUserID: defaultOwnerUserID,
    },
    validators: {
      onSubmit: formSchema,
    },
    onSubmit: async ({ value }) => {
      const formData = formSchema.parse(value)

      const currencyID = household.householdCurrencies?.find(
        (hc) => hc.code === formData.currencyCode,
      )?.id
      invariant(currencyID, t`Currency not found`)

      const balance =
        formData.type === 'liability'
          ? currency(formData.balance).multiply(-1)
          : currency(formData.balance)

      const result = await commitMutationResult<newAccountMutation>(
        commitMutation,
        {
          variables: {
            input: {
              name: formData.name,
              type: formData.type,
              category: (formData.category || null) as AccountCategory | null,
              householdCurrencyID: currencyID,
              balance: balance.toString(),
              icon: normalizeLogoDomain(formData.icon) || null,
              userID: formData.ownerUserID,
            },
          },
          updater: (store) => {
            store.get(household.id)?.invalidateRecord()
          },
        },
      )

      // 2. Pattern match the result
      match(result)
        .with({ status: 'success' }, ({ data: resultData }) => {
          invariant(
            resultData.createAccount.node,
            'No data returned from mutation',
          )

          form.reset()
          navigate({
            from: '/household/$householdId/accounts/new',
            to: '/household/$householdId/accounts/$accountId',
            search: (prev) => ({ ...prev }),
            params: {
              accountId: resultData.createAccount.node.id,
            },
          })
          showToast({
            type: 'info',
            body: t`${resultData.createAccount.node.name} is ready to go!`,
          })
        })
        .with({ status: 'error' }, ({ error }) => {
          showToast({ type: 'error', body: error.toString() })
        })
        .exhaustive()
    },
  })

  const currencyCode = useStore(form.store, (state) => {
    return state.values.currencyCode || displayCurrencyCode
  })

  const accountType = useStore(form.store, (state) => state.values.type)
  const showCategory = ACCOUNT_CATEGORY_APPLICABLE_TYPES.has(accountType)

  return (
    <Stack direction="vertical" gap={6}>
      <Stack direction="vertical" gap={2} as="header">
        <Heading level={1}>
          <Trans>New account</Trans>
        </Heading>
        <Text color="secondary">
          <Trans>
            Bring an account into your household. Start with its details and
            current balance.
          </Trans>
        </Text>
      </Stack>
      <Stack
        as="form"
        direction="vertical"
        gap={0}
        id="new-account-form"
        onSubmit={(event) => {
          event.preventDefault()
          form.handleSubmit()
        }}
      >
        <Section padding={6} paddingInline={4}>
          <Stack gap={5}>
            <Stack gap={1}>
              <Heading level={2}>
                <Trans>Account details</Trans>
              </Heading>
              <Text type="supporting">
                <Trans>
                  A recognizable name and logo make your account easy to find.
                </Trans>
              </Text>
            </Stack>
            <FormLayout>
              <form.Field
                name="name"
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
                        placeholder="Wealthsimple Chequing"
                        autoComplete="off"
                        label={t`Account name`}
                        width="100%"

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
                name="icon"
                children={(field) => {
                  const isInvalid =
                    field.state.meta.isTouched && !field.state.meta.isValid
                  return (
                    <Stack
                      direction="vertical"
                      gap={2}
                      data-invalid={isInvalid}
                    >
                      <Stack direction="horizontal" gap={3} vAlign="end">
                        <TextInput
                          data-1p-ignore
                          id={field.name}
                          onBlur={field.handleBlur}
                          aria-invalid={isInvalid}
                          placeholder={t`e.g., chase.com`}
                          autoComplete="off"
                          label={t`Institution website`}
                          isOptional
                          width="100%"
                          description={t`Enter a domain or website URL to preview its logo.`}

                          value={String(field.state.value ?? '')}
                          onChange={(_value, event) =>
                            ((e) => {
                              field.handleChange(e.target.value)
                            })(event)
                          }
                          htmlName={field.name}
                        />
                        <AccountLogoPreview
                          key={normalizeLogoDomain(field.state.value)}
                          domain={normalizeLogoDomain(field.state.value)}
                        />
                      </Stack>
                      {isInvalid && (
                        <FormError errors={field.state.meta.errors} />
                      )}
                    </Stack>
                  )
                }}
              />
              {ownerOptions.length > 1 && (
                <form.Field
                  name="ownerUserID"
                  children={(field) => {
                    const isInvalid =
                      field.state.meta.isTouched && !field.state.meta.isValid
                    return (
                      <Stack
                        direction="vertical"
                        gap={2}
                        data-invalid={isInvalid}
                      >
                        <OwnerSelect
                          id={field.name}
                          name={field.name}
                          options={ownerOptions}
                          value={field.state.value}
                          onValueChange={(value) => field.handleChange(value)}
                          onBlur={field.handleBlur}
                          ariaInvalid={isInvalid}
                        />
                        {isInvalid && (
                          <FormError errors={field.state.meta.errors} />
                        )}
                      </Stack>
                    )
                  }}
                />
              )}
            </FormLayout>
          </Stack>
        </Section>
        <Section padding={6} paddingInline={4} dividers={['top']}>
          <Stack gap={5}>
            <Stack gap={1}>
              <Heading level={2}>
                <Trans>Account type</Trans>
              </Heading>
              <Text type="supporting">
                <Trans>
                  Choose how this account contributes to your finances.
                </Trans>
              </Text>
            </Stack>
            <form.Field
              name="type"
              children={(field) => {
                const isInvalid =
                  field.state.meta.isTouched && !field.state.meta.isValid
                const labelId = `${field.name}-label`
                const errorId = `${field.name}-error`
                return (
                  <fieldset data-invalid={isInvalid}>
                    <legend id={labelId} className="sr-only">
                      <Trans>Choose a type</Trans>
                    </legend>
                    <AccountTypePicker
                      value={field.state.value}
                      onValueChange={field.handleChange}
                      onBlur={field.handleBlur}
                      labelledBy={labelId}
                      describedBy={isInvalid ? errorId : undefined}
                      invalid={isInvalid}
                    />
                    {isInvalid && (
                      <FormError
                        id={errorId}
                        errors={field.state.meta.errors}
                      />
                    )}
                  </fieldset>
                )
              }}
            />
            {showCategory && (
              <form.Field
                name="category"
                children={(field) => {
                  const isInvalid =
                    field.state.meta.isTouched && !field.state.meta.isValid
                  const selectedItem =
                    ACCOUNT_CATEGORY_OPTIONS.find(
                      (o) => o.value === field.state.value,
                    ) ?? null
                  return (
                    <Stack
                      direction="vertical"
                      gap={2}
                      data-invalid={isInvalid}
                    >
                      <SearchSelect
                        items={ACCOUNT_CATEGORY_OPTIONS}
                        value={selectedItem}
                        onChange={(item) =>
                          field.handleChange(item?.value ?? '')
                        }
                        id={field.name}
                        placeholder={t`None (Taxable)`}
                        onBlur={field.handleBlur}
                        label={t`Category (optional)`}
                        renderOption={(item: {
                          value: string
                          label: string
                        }) => <Text>{item.label}</Text>}
                        emptyText={
                          <>
                            <Trans>No items found.</Trans>
                          </>
                        }
                      />
                      {isInvalid && (
                        <FormError errors={field.state.meta.errors} />
                      )}
                    </Stack>
                  )
                }}
              />
            )}
          </Stack>
        </Section>
        <Section padding={6} paddingInline={4} dividers={['top']}>
          <Stack gap={5}>
            <Stack gap={1}>
              <Heading level={2}>
                <Trans>Opening balance</Trans>
              </Heading>
              <Text type="supporting">
                {accountType === 'liability'
                  ? t`Enter the amount you owe. It will be recorded as a liability.`
                  : t`Enter the balance today. Your transactions will build from here.`}
              </Text>
            </Stack>
            <Grid columns={{ minWidth: 240, max: 2 }} gap={4}>
              <form.Field
                name="currencyCode"
                children={(field) => {
                  const isInvalid =
                    field.state.meta.isTouched && !field.state.meta.isValid
                  return (
                    <Stack
                      direction="vertical"
                      gap={2}
                      data-invalid={isInvalid}
                    >
                      <SearchSelect
                        hasClear={false}
                        items={SUPPORTED_CURRENCIES.map((c) => c.code)}
                        value={field.state.value}
                        onChange={(value) => {
                          if (value) field.handleChange(value)
                        }}
                        id={field.name}
                        placeholder={t`Select a currency`}
                        onBlur={field.handleBlur}
                        label={t`Currency`}
                        renderOption={(item: string) => <Text>{item}</Text>}
                        emptyText={
                          <>
                            <Trans>No items found.</Trans>
                          </>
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
                name="balance"
                children={(field) => {
                  const isInvalid =
                    field.state.meta.isTouched && !field.state.meta.isValid
                  return (
                    <Stack
                      direction="vertical"
                      gap={2}
                      data-invalid={isInvalid}
                    >
                      <CurrencyInput
                        aria-label={t`Opening balance`}
                        id={field.name}
                        name={field.name}
                        placeholder="0.00"
                        onValueChange={(e) => {
                          field.handleChange(e.floatValue!)
                        }}
                        value={field.state.value}
                        locale={household.locale}
                        currency={currencyCode}
                        onBlur={field.handleBlur}
                        aria-invalid={isInvalid}
                        allowNegative={true}
                        decimalScale={2}
                      />
                      {isInvalid && (
                        <FormError errors={field.state.meta.errors} />
                      )}
                    </Stack>
                  )
                }}
              />
            </Grid>
          </Stack>
        </Section>
        <Section padding={6} paddingInline={4} dividers={['top']}>
          <Stack direction="horizontal" gap={3} justify="end" wrap="wrap">
            <Button
              type="button"
              label={t`Reset`}
              variant="secondary"
              isDisabled={isMutationInFlight}
              onClick={() => form.reset()}
            />
            <Button
              type="submit"
              label={isMutationInFlight ? t`Creating...` : t`Create account`}
              variant="primary"
              isDisabled={isMutationInFlight}
            />
          </Stack>
        </Section>
      </Stack>
    </Stack>
  )
}

function AccountLogoPreview({ domain }: { domain: string }) {
  const { t } = useLingui()
  const [failed, setFailed] = useState(false)
  return (
    <Stack
      className="size-8 shrink-0 overflow-hidden rounded-md"
      align="center"
      justify="center"
    >
      {domain && !failed ? (
        <img
          src={getLogoDomainURL(domain)}
          alt={t`Institution logo preview`}
          className="size-full object-contain"
          onError={() => setFailed(true)}
        />
      ) : (
        <Icon icon={LandmarkIcon} size="md" color="secondary" />
      )}
    </Stack>
  )
}
