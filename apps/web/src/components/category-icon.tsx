import { Stack } from '@astryxdesign/core/Stack'
import { CategoryGlyph } from '@/components/category-glyph'
import { Icon as AstryxIcon } from '@astryxdesign/core/Icon'
import {
  ArrowLeftRightIcon,
  BanknoteArrowDownIcon,
  BanknoteArrowUpIcon,
  TrendingUpIcon,
  WrenchIcon,
} from 'lucide-react'
import { type IconName } from 'lucide-react/dynamic'

export function CategoryIcon({
  type,
  icon,
  size = 'default',
}: {
  type: string
  icon?: string | null
  size?: 'inline' | 'sm' | 'default'
}) {
  const TypeIcon =
    type === 'income'
      ? BanknoteArrowUpIcon
      : type === 'expense'
        ? BanknoteArrowDownIcon
        : type === 'investment'
          ? TrendingUpIcon
          : type === 'setup'
            ? WrenchIcon
            : ArrowLeftRightIcon
  const fallback = (
    <AstryxIcon icon={TypeIcon} size={size === 'sm' ? 'sm' : undefined} />
  )

  return (
    <Stack as="span" aria-hidden="true" align="center" justify="center">
      {icon ? (
        <CategoryGlyph
          name={icon as IconName}
          fallback={fallback}
          size={size === 'sm' ? 'sm' : undefined}
        />
      ) : (
        fallback
      )}
    </Stack>
  )
}
