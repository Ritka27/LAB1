-- ЛР 6. Открываем личную таблицу заданий только её владельцам.
-- Миграция ЛР 5 (202611062351_initial_schema.sql) не изменяется: это новый файл.
-- Выполняется в SQL Editor целиком, один раз, ПОСЛЕ миграции ЛР 5 и seed.sql.

-- owner_id по умолчанию — id вошедшего пользователя из токена сессии.
-- Поэтому frontend не передаёт owner_id при создании задания.
alter table public.assignments
  alter column owner_id set default auth.uid();

-- Права: гость (anon) не получает ничего, вошедший (authenticated) — четыре операции.
-- Какие именно строки доступны, решают политики ниже.
revoke all on table public.assignments from anon, authenticated;
grant select, insert, update, delete
  on table public.assignments to authenticated;

-- Чтение: видны только свои строки (USING фильтрует существующие строки).
create policy "assignments select own"
on public.assignments for select to authenticated
using ((select auth.uid()) is not null
  and (select auth.uid()) = owner_id);

-- Создание: новая строка должна принадлежать текущему пользователю
-- (WITH CHECK проверяет НОВУЮ строку; чужой owner_id будет отклонён).
create policy "assignments insert own"
on public.assignments for insert to authenticated
with check ((select auth.uid()) is not null
  and (select auth.uid()) = owner_id);

-- Изменение: USING — менять можно только свою строку,
-- WITH CHECK — после изменения строка всё ещё своя (нельзя передать другому).
create policy "assignments update own"
on public.assignments for update to authenticated
using ((select auth.uid()) is not null
  and (select auth.uid()) = owner_id)
with check ((select auth.uid()) is not null
  and (select auth.uid()) = owner_id);

-- Удаление: только своя строка.
create policy "assignments delete own"
on public.assignments for delete to authenticated
using ((select auth.uid()) is not null
  and (select auth.uid()) = owner_id);

-- Справочник public.courses не меняется: публичный SELECT из ЛР 5 остаётся.
