// Ошибки API и перевод ошибок Supabase в безопасные HTTP-ответы.

export type FieldErrors = Record<string, string>

// Ошибка с HTTP-статусом и кодом, текст которой можно показать клиенту.
export class HttpError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public fields?: FieldErrors,
  ) {
    super(message)
  }
}

// Создаёт ошибку 400 с описанием неверных полей.
export function validationError(message: string, fields?: FieldErrors): HttpError {
  return new HttpError(400, 'VALIDATION_ERROR', message, fields)
}

type SupabaseErrorLike = { code?: string; message?: string }

// Переводит ошибку Supabase в HttpError. Непредвиденные ошибки остаются 500.
export function mapSupabaseError(error: SupabaseErrorLike): HttpError {
  switch (error.code) {
    case '23503': // нарушен внешний ключ: курса нет в справочнике
      return new HttpError(400, 'COURSE_NOT_FOUND', 'Курс не найден в справочнике', {
        course: 'Выберите курс из справочника',
      })
    case '23514': // нарушен CHECK
    case '23502': // пустое обязательное значение
    case '22P02': // неверный формат значения
    case '22007': // неверный формат даты
    case '22008': // дата вне диапазона
      return validationError('Значения не прошли проверку базы данных')
    case 'PGRST301': // JWT не принят PostgREST
    case 'PGRST303':
      return new HttpError(401, 'UNAUTHORIZED', 'Сессия недействительна')
    case 'PGRST116': // ожидалась одна строка, а её нет или она недоступна
      return new HttpError(404, 'NOT_FOUND', 'Объект не найден')
    default:
      // в журнал только код и текст ошибки, без токенов и тела запроса
      console.error('Supabase error:', error.code ?? '-', error.message ?? '-')
      return new HttpError(500, 'INTERNAL_ERROR', 'Ошибка сервера')
  }
}
