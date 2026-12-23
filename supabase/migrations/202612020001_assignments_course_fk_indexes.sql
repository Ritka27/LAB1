alter table public.assignments -- убираем старый ключ, чтобы файл можно было запускать повторно
  drop constraint if exists assignments_course_id_fkey;
-- СВЯЗЬ задания с курсом (внешний ключ)
alter table public.assignments
  add constraint assignments_course_id_fkey
  foreign key (course_id) references public.courses(id) -- курс обязан быть в таблице courses
  on update cascade on delete restrict; -- курс с заданиями удалить нельзя
-- ИНДЕКС: мои задания + фильтр по статусу
create index if not exists assignments_owner_status_idx
  on public.assignments(owner_id, status);
-- ИНДЕКС: фильтр по курсу
create index if not exists assignments_course_id_idx
  on public.assignments(course_id);
