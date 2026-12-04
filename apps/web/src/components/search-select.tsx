import { useLingui } from '@lingui/react/macro'
import { useComposer } from './transaction-composer/context'
import { ComposerChoice } from './transaction-composer/controls'
import { GroupedSearchChoices } from './grouped-search-choices'
import { GroupedSearchTypeahead } from './grouped-search-typeahead'
import { Selector } from '@astryxdesign/core/Selector'
import { useState, type ReactNode } from 'react'
import { Stack } from '@astryxdesign/core/Stack'
import { Card } from '@astryxdesign/core/Card'
import { Item } from '@astryxdesign/core/Item'
import { Text } from '@astryxdesign/core/Text'
import { TextInput } from '@astryxdesign/core/TextInput'

type SearchSelectProps<T> = {
  hasClear?: boolean
  inline?: boolean
  items: readonly T[]
  value?: T | null
  onChange?: (value: T | null) => void
  getLabel?: (item: T) => string
  getGroupLabel?: (item: T) => string
  getSearchText?: (item: T) => string
  renderOption?: (item: T) => ReactNode
  label: string
  id?: string
  name?: string
  placeholder?: string
  onBlur?: () => void
  emptyText?: ReactNode
  isDisabled?: boolean
  disabledMessage?: string
  invalid?: boolean
  isLabelHidden?: boolean
  searchable?: boolean
  confirmSelection?: boolean
  hideChipLabel?: boolean
  renderChipIcon?: (item: T) => ReactNode
  getChipDescription?: (item: T) => string | undefined
  chipDescriptionLayout?: 'stacked' | 'inline'
}

// Keep domain objects intact while Astryx owns the searchable selector surface.
export function SearchSelect<T>({
  inline = false,
  hasClear = true,
  items,
  value,
  onChange,
  getLabel,
  getSearchText,
  getGroupLabel,
  renderOption,
  label,
  name,
  invalid,
  emptyText,
  searchable = true,
  confirmSelection = false,
  hideChipLabel,
  renderChipIcon,
  getChipDescription,
  chipDescriptionLayout = 'stacked',
  disabledMessage,
  ...props
}: SearchSelectProps<T>) {
  const { t } = useLingui()

  const composer = useComposer()
  const [query, setQuery] = useState('')
  const text = (item: T) =>
    getLabel
      ? getLabel(item)
      : typeof item === 'object' && item !== null && 'label' in item
        ? String(item.label)
        : String(item)
  const key = (item: T) =>
    typeof item === 'object' && item !== null
      ? 'id' in item
        ? String(item.id)
        : 'value' in item
          ? String(item.value)
          : String(items.indexOf(item))
      : String(item)
  const options = items.map((item) => ({
    id: key(item),
    label: text(item),
    item,
  }))
  const optionText = (id: string) => options.find((option) => option.id === id)
  const groupedChoices = (choose: (item: T) => void) =>
    getGroupLabel ? (
      <GroupedSearchChoices
        items={items}
        value={value}
        getKey={key}
        getLabel={text}
        getGroupLabel={getGroupLabel}
        getSearchText={getSearchText}
        renderOption={renderOption}
        onChange={choose}
        label={label}
        disabled={props.isDisabled}
        emptyText={emptyText}
      />
    ) : null
  if (getGroupLabel && (inline || !composer)) {
    const choose = (item: T) => {
      onChange?.(item)
      props.onBlur?.()
    }
    if (inline) return groupedChoices(choose)
    return (
      <GroupedSearchTypeahead
        items={items}
        value={value}
        getKey={key}
        getLabel={text}
        getGroupLabel={getGroupLabel}
        getSearchText={getSearchText}
        renderOption={renderOption}
        renderIcon={renderChipIcon}
        getDescription={getChipDescription}
        label={label}
        placeholder={props.placeholder}
        disabled={props.isDisabled}
        invalid={invalid}
        onChange={(item) => {
          onChange?.(item)
          props.onBlur?.()
        }}
        onBlur={props.onBlur}
        emptyText={emptyText}
      />
    )
  }
  if (inline) {
    const matches = options.filter(({ item, label }) =>
      `${label} ${getSearchText?.(item) ?? ''}`
        .toLocaleLowerCase()
        .includes(query.trim().toLocaleLowerCase()),
    )
    return (
      <Stack gap={3}>
        <TextInput
          label={t`Search ${label.toLowerCase()}`}
          isLabelHidden
          placeholder={t`Search ${label.toLowerCase()}`}
          value={query}
          onChange={setQuery}
        />
        {matches.map((option) => (
          <Card key={option.id} padding={0}>
            <Item
              density="spacious"
              label={renderOption?.(option.item) ?? option.label}
              isSelected={value != null && key(value) === option.id}
              onClick={() => {
                onChange?.(option.item)
                props.onBlur?.()
              }}
            />
          </Card>
        ))}
        {!matches.length && (
          <Text type="supporting">{emptyText ?? t`No matching options.`}</Text>
        )}
      </Stack>
    )
  }
  if (composer)
    return (
      <ComposerChoice
        name={name ?? props.id ?? label}
        label={label}
        value={value}
        items={items}
        getLabel={text}
        getKey={key}
        getSearchText={getSearchText}
        renderOption={renderOption}
        onChange={(next) => {
          onChange?.(next)
          props.onBlur?.()
        }}
        disabled={props.isDisabled}
        invalid={invalid}
        searchable={searchable}
        renderChoices={getGroupLabel ? groupedChoices : undefined}
        closeOnSelect={!confirmSelection}
        hideChipLabel={hideChipLabel}
        renderChipIcon={renderChipIcon}
        getChipDescription={getChipDescription}
        chipDescriptionLayout={chipDescriptionLayout}
      />
    )
  return (
    <Selector
      {...props}
      label={label}
      htmlName={name}
      hasSearch={searchable}
      presentation="adaptive"
      disabledMessage={disabledMessage}
      searchPlaceholder={t`Search ${label.toLowerCase()}`}
      emptyText={emptyText}
      emptySearchText={emptyText}
      status={invalid ? { type: 'error' } : undefined}
      options={options.map((option) => ({
        value: option.id,
        // Selector searches its option labels; render the concise display text below.
        label: `${option.label} ${getSearchText?.(option.item) ?? ''}`.trim(),
      }))}
      renderValue={(option) => {
        const entry = optionText(option.value)
        return entry && renderChipIcon ? (
          <Stack direction="horizontal" gap={2} vAlign="center">
            {renderChipIcon(entry.item)}
            <Stack
              direction={
                chipDescriptionLayout === 'inline' ? 'horizontal' : 'vertical'
              }
              gap={chipDescriptionLayout === 'inline' ? 1 : 0.5}
              align={chipDescriptionLayout === 'inline' ? 'center' : 'start'}
              className="min-w-0"
            >
              <Text maxLines={1}>{entry.label}</Text>
              {getChipDescription?.(entry.item) && (
                <Text
                  type="supporting"
                  color="secondary"
                  maxLines={1}
                  className="shrink-0"
                >
                  {chipDescriptionLayout === 'inline'
                    ? `(${getChipDescription(entry.item)})`
                    : getChipDescription(entry.item)}
                </Text>
              )}
            </Stack>
          </Stack>
        ) : (
          (entry?.label ?? option.label)
        )
      }}
      renderOption={(option) => {
        const entry = optionText(option.value)
        return entry
          ? (renderOption?.(entry.item) ?? entry.label)
          : option.label
      }}
      {...(hasClear
        ? {
            hasClear: true as const,
            value: value == null ? null : key(value),
            onChange: (next: string | null) =>
              onChange?.(optionText(next ?? '')?.item ?? null),
          }
        : {
            hasClear: false as const,
            value: value == null ? '' : key(value),
            onChange: (next: string) => {
              const item = optionText(next)?.item
              if (item != null) onChange?.(item)
            },
          })}
      width="100%"
    />
  )
}
