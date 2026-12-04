import { lazy, Suspense, useRef, useState } from 'react'
import { useLingui } from '@lingui/react/macro'
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog'
import { Layout, LayoutContent, LayoutFooter } from '@astryxdesign/core/Layout'
import { Stack } from '@astryxdesign/core/Stack'
import { TextInput } from '@astryxdesign/core/TextInput'
import { Text } from '@astryxdesign/core/Text'
import { Button } from '@astryxdesign/core/Button'
import { IconButton } from '@astryxdesign/core/IconButton'
import { Popover } from '@astryxdesign/core/Popover'
import { SmilePlusIcon } from 'lucide-react'
import { CategoryIcon } from './category-icon'

const CategoryIconGrid = lazy(() =>
  import('./category-icon-grid').then((module) => ({
    default: module.CategoryIconGrid,
  })),
)

export function CategoryCreateDialog({
  initialName,
  pending,
  error,
  onCancel,
  onCreate,
}: {
  initialName: string
  pending: boolean
  error?: string
  onCancel: () => void
  onCreate: (name: string, icon: string) => Promise<void>
}) {
  const { t } = useLingui()
  const [name, setName] = useState(initialName)
  const [icon, setIcon] = useState('')
  const [pickerOpen, setPickerOpen] = useState(false)
  const iconButton = useRef<HTMLButtonElement>(null!)
  const normalized = name.trim().replace(/\s+/gu, ' ')
  const valid = normalized.length > 0 && normalized.length <= 32
  const close = () => {
    if (!pending) onCancel()
  }
  return (
    <Dialog
      isOpen
      onOpenChange={close}
      padding={0}
      purpose={pending ? 'required' : 'form'}
    >
      <Layout
        height="auto"
        padding={4}
        defaultHasDividers={false}
        header={
          <DialogHeader
            title={t`Add category`}
            onOpenChange={pending ? undefined : close}
          />
        }
        footer={
          <LayoutFooter>
            <Stack direction="horizontal" gap={2} justify="end">
              <Button
                type="button"
                label={t`Cancel`}
                variant="secondary"
                isDisabled={pending}
                onClick={close}
              />
              <Button
                type="button"
                onClick={() => {
                  if (valid && !pending) void onCreate(normalized, icon ?? '')
                }}
                label={pending ? t`Creating...` : t`Create`}
                variant="primary"
                isDisabled={!valid || pending}
              />
            </Stack>
          </LayoutFooter>
        }
      >
        <LayoutContent>
          <Stack gap={4} paddingBlock={4}>
            <TextInput
              size="lg"
              isLabelHidden
              startIcon={
                <IconButton
                  ref={iconButton}
                  label={t`Choose category icon`}
                  tooltip={t`Choose category icon`}
                  variant="ghost"
                  size="sm"
                  isDisabled={pending}
                  icon={
                    icon ? (
                      <CategoryIcon type="expense" icon={icon} />
                    ) : (
                      <SmilePlusIcon />
                    )
                  }
                />
              }
              label={t`Name`}
              placeholder={t`Category name`}
              value={name}
              onChange={setName}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
                  event.preventDefault()
                  event.stopPropagation()
                  if (valid && !pending) void onCreate(normalized, icon ?? '')
                }
              }}
              isDisabled={pending}
              hasAutoFocus
              autoComplete="off"
              status={
                normalized.length > 32
                  ? {
                      type: 'error',
                      message: t`Category name must be at most 32 characters.`,
                    }
                  : undefined
              }
              width="100%"
            />
            <Popover
              anchorRef={iconButton}
              label={t`Choose category icon`}
              width={320}
              placement="below"
              alignment="start"
              isOpen={pickerOpen}
              onOpenChange={setPickerOpen}
              isEnabled={!pending}
              content={
                pickerOpen ? (
                  <Suspense
                    fallback={<Text role="status">{t`Loading icons...`}</Text>}
                  >
                    <CategoryIconGrid
                      value={icon}
                      onChange={(value) => {
                        setIcon(value)
                        setPickerOpen(false)
                      }}
                    />
                  </Suspense>
                ) : null
              }
            />
            {error && <Text role="alert">{error}</Text>}
          </Stack>
        </LayoutContent>
      </Layout>
    </Dialog>
  )
}
