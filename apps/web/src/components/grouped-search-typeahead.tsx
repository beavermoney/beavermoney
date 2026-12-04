import styles from './grouped-search-typeahead.module.css'
import { useRef, useState, type ReactNode } from 'react'
import { useLingui } from '@lingui/react/macro'
import { TextInput } from '@astryxdesign/core/TextInput'
import { usePopover } from '@astryxdesign/core/Popover'
import { Stack } from '@astryxdesign/core/Stack'
import { Collapsible } from '@astryxdesign/core/Collapsible'
import { List, ListItem } from '@astryxdesign/core/List'
import { Text } from '@astryxdesign/core/Text'

// Account groups need disclosure controls, so the combobox opens a dialog
// of grouped choices rather than placing buttons inside a listbox.
export function GroupedSearchTypeahead<T>({
  items,
  value,
  getKey,
  getLabel,
  getGroupLabel,
  getSearchText,
  renderOption,
  renderIcon,
  getDescription,
  label,
  placeholder,
  disabled,
  invalid,
  onChange,
  onBlur,
  emptyText,
}: {
  items: readonly T[]
  value?: T | null
  getKey: (item: T) => string
  getLabel: (item: T) => string
  getGroupLabel: (item: T) => string
  getSearchText?: (item: T) => string
  renderOption?: (item: T) => ReactNode
  renderIcon?: (item: T) => ReactNode
  getDescription?: (item: T) => string | undefined
  label: string
  placeholder?: string
  disabled?: boolean
  invalid?: boolean
  onChange: (item: T | null) => void
  onBlur?: () => void
  emptyText?: ReactNode
}) {
  const { t } = useLingui()
  const input = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState<string | null>(null)
  const {
    triggerRef,
    contentRef,
    show: showPopover,
    hide,
    isOpen,
    id,
    render,
  } = usePopover({
    hasLightDismiss: false,
    hasAutoFocus: false,
    hasCloseButton: false,
    isModal: false,
    dialogLabel: label,
    padding: 2,
    onHide: () => {
      setQuery(null)
      onBlur?.()
    },
  })
  const needle = (query ?? '').trim().toLocaleLowerCase()
  const groups = new Map<string, T[]>()
  for (const item of items) {
    const group = getGroupLabel(item)
    if (
      !`${getLabel(item)} ${group} ${getSearchText?.(item) ?? ''}`
        .toLocaleLowerCase()
        .includes(needle)
    )
      continue
    groups.set(group, [...(groups.get(group) ?? []), item])
  }
  const show = () => {
    if (!disabled) showPopover({ skipAutoFocus: true })
  }
  const selectedLabel =
    value == null
      ? ''
      : `${getLabel(value)}${getDescription?.(value) ? ` (${getDescription(value)})` : ''}`
  return (
    <>
      <Stack
        ref={(node) => {
          triggerRef(node)
          if (!node) return
          const dismiss = (event: PointerEvent) => {
            const target = event.target as Node | null
            if (
              target &&
              !node.contains(target) &&
              !contentRef.current?.contains(target)
            )
              hide()
          }
          node.ownerDocument.addEventListener('pointerdown', dismiss)
          return () =>
            node.ownerDocument.removeEventListener('pointerdown', dismiss)
        }}
      >
        <TextInput
          ref={input}
          label={label}
          role="combobox"
          aria-haspopup="dialog"
          aria-expanded={isOpen}
          aria-controls={isOpen ? id : undefined}
          placeholder={placeholder}
          value={query ?? selectedLabel}
          onFocus={show}
          onClick={show}
          onChange={(next) => {
            setQuery(next)
            if (!next) onChange(null)
            show()
          }}
          onKeyDown={(event) => {
            if (event.nativeEvent.isComposing) return
            if (event.key === 'ArrowDown') {
              event.preventDefault()
              show()
              requestAnimationFrame(() =>
                contentRef.current
                  ?.querySelector<HTMLButtonElement>('button')
                  ?.focus(),
              )
            } else if (event.key === 'Enter' && isOpen && groups.size > 0) {
              event.preventDefault()
              const first = groups.values().next().value?.[0]
              if (first != null) {
                onChange(first)
                hide()
              }
            } else if (event.key === 'Tab' && isOpen && event.shiftKey) {
              hide()
            } else if (event.key === 'Escape' && isOpen) {
              event.preventDefault()
              event.stopPropagation()
              hide()
            }
          }}
          startIcon={value != null ? renderIcon?.(value) : undefined}
          hasClear
          isDisabled={disabled}
          status={invalid ? { type: 'error' } : undefined}
          width="100%"
          autoComplete="off"
        />
      </Stack>
      {render(
        <Stack gap={1} className="max-h-80 overflow-y-auto">
          {[...groups].map(([group, entries]) => (
            <Collapsible
              chevronPosition="start"
              key={`${needle}:${group}`}
              trigger={
                <Stack paddingBlock={2}>
                  <Text type="label" color="secondary">
                    {group}
                  </Text>
                </Stack>
              }
              defaultIsOpen
            >
              <List density="compact">
                {entries.map((item) => (
                  <ListItem
                    key={getKey(item)}
                    label={renderOption?.(item) ?? getLabel(item)}
                    isSelected={value != null && getKey(value) === getKey(item)}
                    onClick={() => {
                      onChange(item)
                      input.current?.focus()
                      hide()
                    }}
                  />
                ))}
              </List>
            </Collapsible>
          ))}
          {!groups.size && (
            <Text role="status">{emptyText ?? t`No matching options.`}</Text>
          )}
        </Stack>,
        {
          placement: 'below',
          alignment: 'start',
          offset: 'var(--spacing-1)',
          className: styles.popup,
        },
      )}
    </>
  )
}
