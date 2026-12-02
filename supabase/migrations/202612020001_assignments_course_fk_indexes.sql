-- ЛР 7. Связь заданий со справочником курсов и индексы под фильтры.
-- Миграции ЛР 5 и ЛР 6 не изменяются: это новый файл.
-- Выполняется в SQL Editor целиком, ПОСЛЕ миграций ЛР 5 и ЛР 6. Можно повторять:
-- drop constraint if exists и create index if not exists идемпотентны.
--
-- Шаг 3 методички (политики дочерней таблицы) здесь не нужен: в моей теме нет
-- дочерней личной таблицы. Справочник public.courses публичный, не принадлежит
-- пользователю и не меняется из браузера, поэтому новых политик RLS нет.
-- Политики assignments из ЛР 6 остаются как есть.

-- Имя внешнего ключа взято из ЛР 5: ограничение объявлено в create table
-- без имени, PostgreSQL назвал его assignments_course_id_fkey.
alter table public.assignments
  drop constraint if exists assignments_course_id_fkey;

-- RESTRICT: курс, на который ссылается хотя бы одно задание, удалить нельзя.
-- Ошибка приходит с кодом 23503. on update cascade: смена id курса
-- обновит course_id в заданиях.
alter table public.assignments
  add constraint assignments_course_id_fkey
  foreign key (course_id) references public.courses(id)
  on update cascade on delete restrict;

-- Поддерживает запрос списка: отбор своих строк (owner_id) с фильтром по статусу.
create index if not exists assignments_owner_status_idx
  on public.assignments(owner_id, status);

-- Поддерживает фильтр по курсу (eq course_id) и проверку внешнего ключа
-- при удалении или смене id курса.
create index if not exists assignments_course_id_idx
  on public.assignments(course_id);
