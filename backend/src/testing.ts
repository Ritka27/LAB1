import type { SupabaseClient } from '@supabase/supabase-js'

type Result = { data: unknown; error: { code?: string; message?: string } | null }

// Заглушка клиента Supabase для тестов: записывает вызовы и отдаёт заранее заданные строки.
export function createFakeClient(options: {
  rows?: Record<string, unknown>[]
  insertError?: { code: string; message: string }
  token?: string
  log?: { token: string; inserted: unknown[]; ranges: [number, number][] }
}) {
  const log = options.log ?? { token: '', inserted: [], ranges: [] }
  log.token = options.token ?? ''
  const rows = options.rows ?? []

  const builder = {
    insert(row: unknown) {
      log.inserted.push(row)
      return builder
    },
    select: () => builder,
    gte: () => builder,
    lte: () => builder,
    order: () => builder,
    single: async (): Promise<Result> =>
      options.insertError
        ? { data: null, error: options.insertError }
        : { data: { id: 'new-id', ...(log.inserted.at(-1) as object) }, error: null },
    range: async (from: number, to: number): Promise<Result> => {
      log.ranges.push([from, to])
      return { data: rows.slice(from, to + 1), error: null }
    },
  }
  return { client: { from: () => builder } as unknown as SupabaseClient, log }
}
