-- ЛР 5. Справочные данные: курсы из frontend/public/demo/courses.json (ЛР 4).
-- Только данные справочника; таблицы и политики находятся в миграции.
-- Выполняется ПОСЛЕ миграции. UPSERT: повторный запуск не создаёт новых id,
-- а только возвращает названия к значениям из этого файла.
insert into public.courses (id, name)
values
  ('algorithms', 'Алгоритмы и структуры данных'),
  ('web', 'Веб-разработка'),
  ('data-analysis', 'Анализ данных'),
  ('databases', 'Базы данных'),
  ('os', 'Операционные системы')
on conflict (id) do update
set name = excluded.name;
