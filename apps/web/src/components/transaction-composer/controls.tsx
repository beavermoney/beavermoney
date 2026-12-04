import composerStyles from '@/components/transaction-composer/composer.module.css'
import { ScrollingName } from '@/components/scrolling-name'
import { useLingui } from '@lingui/react/macro'
import { Trans } from '@lingui/react/macro'
import type { PendingCalculation } from './amount-entry'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Item } from '@astryxdesign/core/Item'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { TextInput } from '@astryxdesign/core/TextInput'
import { createPortal } from 'react-dom'
import { useState, type ReactNode } from 'react'
import { useComposer } from './context'
import { ComposerKeypad } from './keypad'

export function ComposerEditor({
  name,
  children,
}: {
  name: string
  children: ReactNode
}) {
  const composer = useComposer()
  return composer?.target && composer.editor === name
    ? createPortal(children, composer.target)
    : null
}

export function ComposerChoice<T>({
  name,
  label,
  value,
  items,
  getLabel,
  getSearchText,
  getKey,
  renderOption,
  renderChoices,
  onChange,
  disabled,
  invalid,
  searchable = true,
  closeOnSelect = true,
  hideChipLabel = false,
  renderChipIcon,
  getChipDescription,
  chipDescriptionLayout = 'stacked',
}: {
  name: string
  label: string
  value?: T | null
  items: readonly T[]
  getLabel: (item: T) => string
  getKey: (item: T) => string
  getSearchText?: (item: T) => string
  renderOption?: (item: T) => ReactNode
  renderChoices?: (onChange: (item: T) => void) => ReactNode
  onChange: (item: T) => void
  disabled?: boolean
  invalid?: boolean
  searchable?: boolean
  closeOnSelect?: boolean
  hideChipLabel?: boolean
  renderChipIcon?: (item: T) => ReactNode
  getChipDescription?: (item: T) => string | undefined
  chipDescriptionLayout?: 'stacked' | 'inline'
}) {
  const { t } = useLingui()
  const composer = useComposer()
  const [query, setQuery] = useState('')
  if (!composer) return null
  const matches = items.filter((item) =>
    `${getLabel(item)} ${getSearchText?.(item) ?? ''}`
      .toLocaleLowerCase()
      .includes(query.trim().toLocaleLowerCase()),
  )
  return (
    <>
      <Button
        type="button"
        className={composerStyles['composer-choice-trigger']}
        label={`${label}: ${value == null ? t`Choose` : getLabel(value)}`}
        isDisabled={disabled}
        aria-invalid={invalid}
        aria-description={
          value == null ? undefined : getChipDescription?.(value)
        }
        aria-expanded={composer.editor === name}
        onClick={() => {
          setQuery('')
          composer.setEditor(name)
        }}
        variant={invalid ? 'primary' : 'secondary'}
      >
        <Stack
          direction="horizontal"
          gap={2}
          vAlign="center"
          className="min-w-0"
        >
          {value != null && renderChipIcon?.(value)}
          {value != null &&
          getChipDescription?.(value) &&
          chipDescriptionLayout === 'inline' ? (
            <Stack
              direction="horizontal"
              gap={1}
              align="center"
              className="min-w-0"
            >
              <Text maxLines={1}>{getLabel(value)}</Text>
              <Text
                type="supporting"
                color="secondary"
                className="shrink-0 whitespace-nowrap"
              >
                ({getChipDescription(value)})
              </Text>
            </Stack>
          ) : value != null && getChipDescription?.(value) ? (
            <Stack gap={0.5} hAlign="start" className="min-w-0 flex-1">
              <ScrollingName>{getLabel(value)}</ScrollingName>
              <Text type="supporting" color="secondary" maxLines={1}>
                {getChipDescription(value)}
              </Text>
            </Stack>
          ) : composer.compactAmounts && renderChipIcon && value != null ? (
            <ScrollingName>{getLabel(value)}</ScrollingName>
          ) : hideChipLabel && value != null ? (
            <ScrollingName>{getLabel(value)}</ScrollingName>
          ) : (
            `${label}: ${value == null ? t`Choose` : getLabel(value)}`
          )}
        </Stack>
      </Button>
      <ComposerEditor name={name}>
        <Stack gap={3} className={composerStyles['composer-choice']}>
          <Text type="label">{label}</Text>
          {renderChoices ? (
            renderChoices((item) => {
              onChange(item)
              if (closeOnSelect) composer.setEditor(null)
            })
          ) : (
            <>
              {searchable && (
                <TextInput
                  label={t`Search ${label.toLowerCase()}`}
                  placeholder={t`Search ${label.toLowerCase()}`}
                  isLabelHidden
                  value={query}
                  onChange={setQuery}
                />
              )}
              <Stack className={composerStyles['composer-choice-results']}>
                <Stack gap={2}>
                  {matches.map((item) => (
                    <Card key={getKey(item)} padding={0}>
                      <Item
                        density="spacious"
                        label={renderOption?.(item) ?? getLabel(item)}
                        isSelected={
                          value != null && getKey(item) === getKey(value)
                        }
                        onClick={() => {
                          onChange(item)
                          if (closeOnSelect) composer.setEditor(null)
                        }}
                      />
                    </Card>
                  ))}
                  {matches.length === 0 && (
                    <Text type="supporting">
                      <Trans>No matching options.</Trans>
                    </Text>
                  )}
                </Stack>
              </Stack>
            </>
          )}
        </Stack>
      </ComposerEditor>
    </>
  )
}

export function ComposerAmount({
  name,
  label,
  raw,
  prefix,
  currencyCode,
  suffix,
  decimal,
  scale,
  onChange,
  invalid,
  disabled,
}: {
  name: string
  label: string
  raw: string
  prefix: string
  currencyCode?: string
  suffix: string
  decimal: string
  scale: number
  onChange: (next: string) => void
  invalid?: boolean
  disabled?: boolean
}) {
  const { t } = useLingui()

  const [pending, setPending] = useState<PendingCalculation | null>(null)
  const composer = useComposer()
  if (!composer) return null
  const active = composer.activeAmount === name
  if (pending && (raw === '' || !active)) setPending(null)
  return (
    <>
      <Button
        type="button"
        label={t`Edit ${label}: ${prefix}${raw || '0'}${suffix}`}
        width="100%"
        className={composerStyles['composer-amount']}
        isDisabled={disabled}
        aria-pressed={active}
        aria-invalid={invalid}
        variant={active ? 'primary' : 'secondary'}
        onClick={() => {
          composer.setActiveAmount(name)
          composer.setEditor(null)
        }}
      >
        <Stack gap={1}>
          <Text type="supporting" color="inherit">
            {pending
              ? `${pending.left} ${pending.operator === '-' ? '−' : '+'} ${pending.right || '…'}`
              : `${label}${currencyCode ? ` · ${currencyCode}` : ''}`}
          </Text>
          <Text
            type="large"
            size={composer.compactAmounts ? 'xl' : active ? '3xl' : 'lg'}
            color="inherit"
            hasTabularNumbers
          >
            {prefix}
            {raw || '0'}
            {suffix}
          </Text>
        </Stack>
      </Button>
      {active &&
        composer.keypadTarget &&
        createPortal(
          <ComposerKeypad
            value={raw}
            decimal={decimal}
            scale={scale}
            onChange={onChange}
            date={composer.dateField}
            pending={pending}
            setPending={setPending}
          />,
          composer.keypadTarget,
        )}
    </>
  )
}
