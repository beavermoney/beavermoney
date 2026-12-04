import { parseDateRangeFromURL } from '@/lib/date-range'
import type { IEnvironment } from 'relay-runtime'
import { withPreparedQuery } from '@/lib/relay/with-prepared-query'
import type { homeQuery } from '../__generated__/homeQuery.graphql'
import homeQueryNode from '../__generated__/homeQuery.graphql'

export function homeRangeVariables(
  start: string,
  end: string,
  viewUserIds: ReadonlyArray<string> | null,
): homeQuery['variables'] {
  const period = parseDateRangeFromURL(start, end)
  return {
    ...period,
    viewUserIds,
    where: {
      ...(viewUserIds !== null && {
        hasTransactionEntriesWith: [
          { hasAccountWith: [{ userIDIn: viewUserIds }] },
        ],
      }),
      datetimeGTE: period.startDate,
      datetimeLT: period.endDate,
    },
  }
}

export async function withPreparedHomeRange(
  environment: IEnvironment,
  variables: homeQuery['variables'],
  navigate: () => Promise<void>,
) {
  return withPreparedQuery<homeQuery>(
    environment,
    homeQueryNode,
    variables,
    navigate,
  )
}
