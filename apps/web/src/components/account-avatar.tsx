import { UsersRoundIcon } from 'lucide-react'
import { useLingui } from '@lingui/react/macro'
import { Avatar } from '@astryxdesign/core/Avatar'
import { HStack } from '@astryxdesign/core/Layout'
import { getLogoDomainURL } from '@/lib/logo'

type Props = {
  account: {
    name: string
    icon?: string | null
    user: { name: string; isSynthetic?: boolean }
  }
  size?: 'small' | 'large'
  tooltip?: boolean
}

export function AccountAvatar({
  account,
  size = 'large',
  tooltip = true,
}: Props) {
  const { t } = useLingui()
  const small = size === 'small'
  return (
    <HStack
      gap={0}
      vAlign="center"
      className={small ? 'relative shrink-0' : 'relative shrink-0 pr-2 pb-2'}
    >
      <Avatar
        tooltip={tooltip}
        name={account.name}
        src={account.icon ? getLogoDomainURL(account.icon) : undefined}
        size={small ? 'xsm' : 'md'}
      />
      <HStack
        className={
          small
            ? 'relative z-10 -ml-1 rounded-full bg-(--color-background-card) ring-2 ring-(--color-background-card)'
            : 'absolute right-1 bottom-1 z-10 rounded-full bg-(--color-background-card) ring-2 ring-(--color-background-card)'
        }
      >
        {account.user.isSynthetic ? (
          <HStack
            role="img"
            aria-label={t`Joint`}
            hAlign="center"
            vAlign="center"
            className={
              small
                ? 'size-4 rounded-full bg-(--color-background-card)'
                : 'size-5 rounded-full bg-(--color-background-card)'
            }
          >
            <UsersRoundIcon
              aria-hidden="true"
              className={small ? 'size-3' : 'size-4'}
            />
          </HStack>
        ) : (
          <Avatar
            tooltip={tooltip}
            name={account.user?.name ?? '?'}
            size={small ? 16 : 'xsm'}
          />
        )}
      </HStack>
    </HStack>
  )
}
