import selectedStyles from '@/components/selected-typeahead.module.css'
import { CategoryCreateDialog } from '@/components/category-create-dialog'
import { PlusIcon } from 'lucide-react'
import composerStyles from '@/components/transaction-composer/composer.module.css'
import { ScrollingName } from '@/components/scrolling-name'
import { useLingui } from '@lingui/react/macro'
import { Trans } from '@lingui/react/macro'
import { useMemo, useState } from 'react'
import { Typeahead, type SearchSource } from '@astryxdesign/core/Typeahead'
import { useHousehold } from '@/hooks/use-household'
import { commitMutationResult } from '@/lib/relay'
import type { transactionCategoryPickerCreateMutation } from './__generated__/transactionCategoryPickerCreateMutation.graphql'
import { TextInput } from '@astryxdesign/core/TextInput'
import { useComposer } from '@/components/transaction-composer/context'
import { Grid } from '@astryxdesign/core/Grid'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { Button } from '@astryxdesign/core/Button'
import { CategoryIcon } from '@/components/category-icon'
import { graphql, useMutation } from 'react-relay'
import { readInlineData } from 'relay-runtime'
import type { transactionCategoryPickerFragment$key } from './__generated__/transactionCategoryPickerFragment.graphql'

const categoryFragment = graphql`
  fragment transactionCategoryPickerFragment on TransactionCategory @inline {
    name
    icon
  }
`

const createMutation = graphql`
  mutation transactionCategoryPickerCreateMutation(
    $input: CreateTransactionCategoryInput!
  ) {
    createTransactionCategory(input: $input) {
      node {
        id
        name
        type
        icon
        ...transactionCategoryPickerFragment
      }
    }
  }
`

type CategoryItem = {
  id: string
  label: string
  type: string
  icon: string | null
  create?: boolean
}

type TransactionCategoryPickerProps = {
  categoryType?: string
  categories: ReadonlyArray<
    transactionCategoryPickerFragment$key & {
      id: string
      type: string
    }
  >
  name: string
  value: string
  onValueChange: (value: string) => void
  onBlur: () => void
  invalid: boolean
}

export function TransactionCategoryPicker({
  categories,
  categoryType,
  name: _name,
  value,
  onValueChange,
  onBlur,
  invalid,
}: TransactionCategoryPickerProps) {
  const { t } = useLingui()
  const composer = useComposer()
  const [query, setQuery] = useState('')
  const [created, setCreated] = useState<
    TransactionCategoryPickerProps['categories']
  >([])
  const [error, setError] = useState<string>()
  const [creationName, setCreationName] = useState<string>()
  const [commit, pending] =
    useMutation<transactionCategoryPickerCreateMutation>(createMutation)
  const { household } = useHousehold()
  const allCategories = useMemo(
    () => [
      ...categories,
      ...created.filter(
        (item) => !categories.some((existing) => existing.id === item.id),
      ),
    ],
    [categories, created],
  )
  const type =
    categoryType ??
    (categories.every((item) => item.type === categories[0]?.type)
      ? categories[0]?.type
      : undefined)
  const canCreate = type === 'income' || type === 'expense'
  const items = useMemo<CategoryItem[]>(
    () =>
      allCategories.map((category) => ({
        id: category.id,
        label: categoryData(category).name,
        type: category.type,
        icon: categoryData(category).icon,
      })),
    [allCategories],
  )
  const normalizedName = (input: string) => input.trim().replace(/\s+/gu, ' ')
  const openCreation = (name: string) => {
    setError(undefined)
    setCreationName(normalizedName(name))
  }
  const choose = (item: CategoryItem) => {
    onValueChange(item.id)
    onBlur()
    composer?.chooseCategory(item.label, item.type, item.icon)
  }
  const create = async (label: string, icon: string) => {
    if (!canCreate || pending) return
    setError(undefined)
    const result =
      await commitMutationResult<transactionCategoryPickerCreateMutation>(
        commit,
        {
          variables: { input: { name: label, type, icon } },
          updater: (store) => store.get(household.id)?.invalidateRecord(),
        },
      )
    if (result.status === 'error') {
      setError(result.error.toString())
      return
    }
    const category = result.data.createTransactionCategory.node
    if (!category) return
    setCreationName(undefined)
    setQuery('')
    setCreated((previous) => [...previous, category])
    choose({
      id: category.id,
      label: category.name,
      type: category.type,
      icon: category.icon,
    })
  }
  const source = useMemo<SearchSource<CategoryItem>>(() => {
    const search = (input: string) => {
      const label = normalizedName(input)
      const normalized = label.toLocaleLowerCase()
      const results = items.filter((item) =>
        item.label.toLocaleLowerCase().includes(normalized),
      )
      if (
        canCreate &&
        !items.some((item) => item.label.toLocaleLowerCase() === normalized)
      ) {
        results.push({
          id: `new:${label}`,
          label: label ? t`Add “${label}”` : t`Add category`,
          type: type!,
          icon: '',
          create: true,
        })
      }
      return results
    }
    return { search, bootstrap: () => search('') }
  }, [items, canCreate, type, t])
  const matches = allCategories.filter((category) =>
    categoryData(category)
      .name.toLocaleLowerCase()
      .includes(query.trim().toLocaleLowerCase()),
  )
  const picker = composer ? (
    <Stack gap={3}>
      <Text type="label">
        {composer.compactCategories ? t`Transfer type` : t`Choose a category`}
      </Text>
      <TextInput
        label={t`Search categories`}
        placeholder={t`Search categories`}
        isLabelHidden
        value={query}
        onChange={setQuery}
      />
      <Stack className={composerStyles['composer-category-results']}>
        <Grid columns={3} gap={3}>
          {matches.map((category) => {
            const data = categoryData(category)
            const choose = () => {
              onValueChange(category.id)
              onBlur()
              composer.chooseCategory(data.name, category.type, data.icon)
            }
            return (
              <Button
                key={category.id}
                type="button"
                width="100%"
                size="lg"
                className={composerStyles['composer-category']}
                label={data.name}
                aria-pressed={value === category.id}
                variant={value === category.id ? 'primary' : 'secondary'}
                onClick={choose}
              >
                <Stack gap={2} hAlign="center" width="100%" className="min-w-0">
                  <CategoryIcon type={category.type} icon={data.icon} />
                  <ScrollingName centered>{data.name}</ScrollingName>
                </Stack>
              </Button>
            )
          })}
          {canCreate && (
            <Button
              label={t`Add category`}
              type="button"
              size="lg"
              width="100%"
              className={composerStyles['composer-category']}
              onClick={() => openCreation(query)}
            >
              <Stack gap={2} hAlign="center">
                <PlusIcon aria-hidden="true" />
                <Text>{t`Add category`}</Text>
              </Stack>
            </Button>
          )}
        </Grid>
        {matches.length === 0 && (
          <Text type="supporting">
            {categories.length
              ? t`No matching categories.`
              : t`No categories available.`}
          </Text>
        )}
      </Stack>
      {invalid && (
        <Text role="alert">
          <Trans>Choose a category.</Trans>
        </Text>
      )}
    </Stack>
  ) : (
    <Typeahead<CategoryItem>
      controlClassName={selectedStyles.control}
      label={t`Category`}
      startIcon={
        items.find((item) => item.id === value) ? (
          <CategoryIcon
            type={type ?? ''}
            icon={items.find((item) => item.id === value)?.icon}
          />
        ) : undefined
      }
      placeholder={
        canCreate ? t`Search or add a category` : t`Search categories`
      }
      searchSource={source}
      value={items.find((item) => item.id === value) ?? null}
      onChange={(item) => {
        if (item?.create) openCreation(item.id.slice(4))
        else if (item) choose(item)
        else {
          onValueChange('')
          onBlur()
        }
      }}
      onChangeQuery={setQuery}
      onOpenChange={(open) => {
        if (!open) onBlur()
      }}
      isDisabled={pending}
      hasEntriesOnFocus
      minQueryLength={0}
      debounceMs={0}
      maxMenuItems={Math.max(items.length + 1, 20)}
      width="100%"
      status={invalid ? { type: 'error' } : undefined}
      emptySearchText={t`No matching categories.`}
      renderItem={(item) => (
        <Stack direction="horizontal" gap={2} align="center">
          <CategoryIcon type={item.type} icon={item.icon} size="inline" />
          <Text maxLines={1}>{item.label}</Text>
        </Stack>
      )}
    />
  )
  return (
    <>
      {picker}
      {creationName !== undefined && (
        <CategoryCreateDialog
          initialName={creationName}
          pending={pending}
          error={error}
          onCancel={() => setCreationName(undefined)}
          onCreate={create}
        />
      )}
    </>
  )
}

function categoryData(
  category: TransactionCategoryPickerProps['categories'][number],
) {
  return readInlineData<transactionCategoryPickerFragment$key>(
    categoryFragment,
    category,
  )
}
