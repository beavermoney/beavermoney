import { useState } from 'react'
import { useLingui } from '@lingui/react/macro'
import { Stack } from '@astryxdesign/core/Stack'
import { Grid } from '@astryxdesign/core/Grid'
import { TextInput } from '@astryxdesign/core/TextInput'
import { Text } from '@astryxdesign/core/Text'
import { IconButton } from '@astryxdesign/core/IconButton'
import { Button } from '@astryxdesign/core/Button'
import { CategoryIcon } from './category-icon'
import { iconsData } from './icons-data'
const suggested = [
  'coffee',
  'utensils',
  'shopping-basket',
  'shopping-bag',
  'house',
  'car',
  'bus',
  'train-front',
  'plane',
  'bike',
  'fuel',
  'parking-circle',
  'wallet',
  'banknote',
  'landmark',
  'credit-card',
  'piggy-bank',
  'chart-no-axes-combined',
  'gift',
  'heart',
  'hand-heart',
  'graduation-cap',
  'book-open',
  'briefcase-business',
  'smartphone',
  'wifi',
  'tv',
  'music',
  'gamepad-2',
  'camera',
  'shirt',
  'scissors',
  'dumbbell',
  'stethoscope',
  'pill',
  'paw-print',
]

export function CategoryIconGrid({
  value,
  onChange,
}: {
  value: string
  onChange: (value: string) => void
}) {
  const { t } = useLingui()
  const [query, setQuery] = useState('')
  const needle = query.trim().toLocaleLowerCase()
  const matches = needle
    ? iconsData
        .filter((icon) =>
          `${icon.name} ${icon.tags.join(' ')} ${icon.categories.join(' ')}`.includes(
            needle,
          ),
        )
        .slice(0, 96)
        .map((icon) => icon.name)
    : suggested
  return (
    <Stack gap={3}>
      <TextInput
        label={t`Search icons`}
        isLabelHidden
        placeholder={t`Search icons`}
        value={query}
        onChange={setQuery}
        hasClear
        hasAutoFocus
        width="100%"
      />
      <Stack gap={2} className="max-h-64 overflow-y-auto">
        <Text type="supporting">
          {needle ? t`Search results` : t`Suggested icons`}
        </Text>
        <Grid columns={6} gap={1}>
          {matches.map((name) => (
            <IconButton
              key={name}
              label={name.replaceAll('-', ' ')}
              tooltip={name.replaceAll('-', ' ')}
              icon={<CategoryIcon type="expense" icon={name} />}
              size="lg"
              variant={value === name ? 'secondary' : 'ghost'}
              aria-pressed={value === name}
              onClick={() => onChange(name)}
            />
          ))}
        </Grid>
        {!matches.length && (
          <Text role="status" type="supporting">{t`No matching icons.`}</Text>
        )}
      </Stack>
      <Button label={t`No icon`} variant="ghost" onClick={() => onChange('')} />
    </Stack>
  )
}
