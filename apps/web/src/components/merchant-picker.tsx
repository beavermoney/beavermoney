import selectedStyles from '@/components/selected-typeahead.module.css'
import composerStyles from '@/components/transaction-composer/composer.module.css'
import { useCallback, useMemo, useRef, useState } from 'react'
import { useLingui } from '@lingui/react/macro'
import { Typeahead, type SearchSource } from '@astryxdesign/core/Typeahead'
import { useIsMobile } from '@/hooks/use-mobile'
import { Card } from '@astryxdesign/core/Card'
import { Item } from '@astryxdesign/core/Item'
import { TextInput } from '@astryxdesign/core/TextInput'
import { Button } from '@astryxdesign/core/Button'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { fetchQuery, graphql, useRelayEnvironment } from 'react-relay'
import { MerchantAvatar } from './merchant-avatar'
import { ScrollingName } from './scrolling-name'
import { useComposer } from './transaction-composer/context'
import { ComposerEditor } from './transaction-composer/controls'
import type { merchantPickerQuery } from './__generated__/merchantPickerQuery.graphql'

const query = graphql`
  query merchantPickerQuery($query: String!) {
    household {
      merchantSearch(query: $query, first: 20) {
        id
        name
        icon
      }
    }
  }
`

export type MerchantSelection = {
  id?: string
  name: string
  icon?: string | null
}

type MerchantItem = {
  id: string
  label: string
  merchant: MerchantSelection
}

type MerchantPickerProps = {
  value: MerchantSelection | null
  onChange: (value: MerchantSelection | null) => void
  allowCreate?: boolean
  excludedIds?: readonly string[]
  disabled?: boolean
  label?: string
}

export function MerchantPicker(props: MerchantPickerProps) {
  const { t } = useLingui()
  const composer = useComposer()
  const isMobile = useIsMobile()
  if (!composer) return <MerchantSearch {...props} />
  return (
    <>
      <Button
        label={
          props.value ? t`Merchant: ${props.value.name}` : t`Choose merchant`
        }
        variant="secondary"
        width="100%"
        className={composerStyles['composer-merchant']}
        isDisabled={props.disabled}
        aria-expanded={composer.editor === 'merchant'}
        onClick={() => composer.setEditor('merchant')}
      >
        <Stack gap={1} align="center" className="w-full min-w-0">
          <Text type="supporting" color="inherit">{t`Merchant`}</Text>
          <Stack
            direction="horizontal"
            gap={2}
            align="center"
            className="max-w-full min-w-0"
          >
            {props.value && <MerchantAvatar merchant={props.value} />}
            <ScrollingName type="large" size="xl">
              {props.value?.name ?? t`Choose`}
            </ScrollingName>
          </Stack>
        </Stack>
      </Button>
      <ComposerEditor name="merchant">
        <MerchantSearch
          {...props}
          inline={isMobile}
          autoFocus
          onChange={(value) => {
            props.onChange(value)
            composer.setEditor(null)
          }}
        />
      </ComposerEditor>
    </>
  )
}

function MerchantSearch({
  value,
  onChange,
  allowCreate = true,
  excludedIds,
  disabled,
  label,
  autoFocus = false,
  inline = false,
}: MerchantPickerProps & { autoFocus?: boolean; inline?: boolean }) {
  const { t } = useLingui()
  const environment = useRelayEnvironment()
  const [error, setError] = useState(false)
  const request = useRef(0)
  const excludedKey = (excludedIds ?? []).join(',')
  const source = useMemo<SearchSource<MerchantItem>>(() => {
    const excluded = new Set(excludedKey.split(','))
    const search = async (input: string): Promise<MerchantItem[]> => {
      const current = ++request.current
      const name = input.trim().replace(/\s+/gu, ' ')
      try {
        const data = await fetchQuery<merchantPickerQuery>(
          environment,
          query,
          { query: name },
          { fetchPolicy: 'network-only' },
        ).toPromise()
        if (current !== request.current) return []
        setError(false)
        const matches = data?.household.merchantSearch ?? []
        const rows: MerchantItem[] = matches
          .filter((merchant) => !excluded.has(merchant.id))
          .map((merchant) => ({
            id: merchant.id,
            label: merchant.name,
            merchant: {
              id: merchant.id,
              name: merchant.name,
              icon: merchant.icon,
            },
          }))
        const normalized = name.normalize('NFKC').toLocaleLowerCase()
        if (
          allowCreate &&
          name &&
          Array.from(name.normalize('NFKC')).length <= 120 &&
          !matches.some(
            (merchant) =>
              merchant.name.normalize('NFKC').toLocaleLowerCase() ===
              normalized,
          )
        ) {
          rows.push({
            id: `new:${name}`,
            label: t`Add “${name}”`,
            merchant: { name },
          })
        }
        return rows
      } catch {
        if (current === request.current) setError(true)
        return []
      }
    }
    return {
      search,
      bootstrap: () => search(''),
      cancel: () => {
        request.current++
      },
    }
  }, [environment, excludedKey, allowCreate, t])
  const selected: MerchantItem | null = value
    ? {
        id: value.id ?? `new:${value.name}`,
        label: value.name,
        merchant: value,
      }
    : null
  if (inline)
    return (
      <MerchantSearchList
        source={source}
        value={value}
        onChange={onChange}
        allowCreate={allowCreate}
        disabled={disabled}
        label={label}
        error={error}
      />
    )
  return (
    <Stack gap={3} className="min-w-0">
      <Typeahead<MerchantItem>
        controlClassName={selectedStyles.control}
        label={label ?? t`Merchant`}
        isOptional
        placeholder={
          allowCreate ? t`Search or add a merchant` : t`Search merchants`
        }
        searchSource={source}
        value={selected}
        startIcon={value ? <MerchantAvatar merchant={value} /> : undefined}
        onChange={(item) => onChange(item?.merchant ?? null)}
        isDisabled={disabled}
        hasEntriesOnFocus
        hasAutoFocus={autoFocus}
        minQueryLength={0}
        maxMenuItems={21}
        width="100%"
        emptySearchText={
          error
            ? t`Could not load merchants. Type to retry.`
            : t`No matching merchants.`
        }
        renderItem={(item) => (
          <Stack direction="horizontal" gap={2} align="center">
            <MerchantAvatar merchant={item.merchant} />
            <Text maxLines={2}>{item.label}</Text>
          </Stack>
        )}
      />
      {value && !value.id && (
        <Text
          type="supporting"
          color="secondary"
        >{t`This merchant will be created when you save the expense.`}</Text>
      )}
      {autoFocus && (
        <Button
          label={t`No merchant`}
          variant="ghost"
          onClick={() => onChange(null)}
        />
      )}
    </Stack>
  )
}

// The composer already owns the mobile editor surface. Keep results in its
// scroll region, like account choices, instead of opening a nested popover.
function MerchantSearchList({
  source,
  value,
  onChange,
  allowCreate,
  disabled,
  label,
  error,
}: MerchantPickerProps & {
  source: SearchSource<MerchantItem>
  error: boolean
}) {
  const { t } = useLingui()
  const [query, setQuery] = useState('')
  const [items, setItems] = useState<MerchantItem[]>([])
  const [loading, setLoading] = useState(true)
  const generation = useRef(0)
  const search = useCallback(
    async (input: string) => {
      const current = ++generation.current
      setLoading(true)
      const results = await source.search(input)
      if (current !== generation.current) return
      setItems(results)
      setLoading(false)
    },
    [source],
  )
  const mount = useCallback(() => {
    void search('')
    return () => {
      generation.current++
      source.cancel?.()
    }
  }, [source, search])

  return (
    <Stack ref={mount} gap={3} className={composerStyles['composer-choice']}>
      <Text type="label">{label ?? t`Merchant`}</Text>
      <TextInput
        label={t`Search merchants`}
        isLabelHidden
        type="search"
        placeholder={
          allowCreate ? t`Search or add a merchant` : t`Search merchants`
        }
        value={query}
        isDisabled={disabled}
        isLoading={loading}
        hasClear
        onChange={(input) => {
          setQuery(input)
          void search(input)
        }}
      />
      <Stack
        className={composerStyles['composer-choice-results']}
        aria-busy={loading}
      >
        <Stack gap={2}>
          <Card padding={0}>
            <Item
              label={t`No merchant`}
              density="spacious"
              isSelected={!value}
              isDisabled={disabled}
              onClick={() => onChange(null)}
            />
          </Card>
          {items.map((item) => (
            <Card key={item.id} padding={0}>
              <Item
                density="spacious"
                label={item.label}
                labelLines={2}
                startContent={<MerchantAvatar merchant={item.merchant} />}
                isSelected={item.id === (value?.id ?? `new:${value?.name}`)}
                isDisabled={disabled || loading}
                onClick={() => onChange(item.merchant)}
              />
            </Card>
          ))}
          {!loading && (error || items.length === 0) && (
            <Text type="supporting" role="status">
              {error
                ? t`Could not load merchants. Type to retry.`
                : t`No matching merchants.`}
            </Text>
          )}
          {error && !loading && (
            <Button
              label={t`Retry`}
              variant="secondary"
              onClick={() => void search(query)}
            />
          )}
        </Stack>
      </Stack>
    </Stack>
  )
}
