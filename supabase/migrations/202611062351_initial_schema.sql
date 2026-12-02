-- ЛР 5. Начальная схема «Учебного менеджера».
-- Справочник курсов (public.courses) публичный и только для чтения.
-- Личная таблица заданий (public.assignments) создаётся сейчас, но закрыта
-- от браузера до ЛР 6: RLS включён, прав и политик для клиентов нет.
-- Выполняется в SQL Editor целиком, один раз, ДО seed.sql.

-- ===== Справочник курсов =====
-- id стабильный (те же значения, что были в JSON ЛР 4), name — то, что видит пользователь.
create table public.courses (
  id text primary key,
  name text not null unique,
  -- id не пустой и без пробелов по краям
  constraint courses_id_not_blank
    check (id = btrim(id) and id <> ''),
  -- name не пустое и без пробелов по краям
  constraint courses_name_not_blank
    check (name = btrim(name) and name <> '')
);

-- ===== Личные задания =====
-- owner_id ссылается на реального пользователя Supabase Auth (появится в ЛР 6).
-- course_id ссылается на справочник: нельзя сохранить несуществующий курс.
create table public.assignments (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  course_id text not null references public.courses(id)
    on update cascade on delete restrict,
  title text not null,
  description text not null default '',
  deadline date not null,
  status text not null,
  difficulty text not null,
  created_at timestamptz not null default now(),
  -- название 3–100 символов без учёта пробелов по краям (как в форме)
  constraint assignments_title_length
    check (char_length(btrim(title)) between 3 and 100),
  -- описание не короче 10 символов (предметное правило формы ЛР 3)
  constraint assignments_description_length
    check (char_length(btrim(description)) >= 10),
  -- допустимые статусы — те же, что в типе AssignmentStatus
  constraint assignments_status_allowed
    check (status in ('todo', 'in_progress', 'done')),
  -- допустимые сложности — те же, что в типе AssignmentDifficulty
  constraint assignments_difficulty_allowed
    check (difficulty in ('easy', 'medium', 'hard'))
);

-- ===== RLS и минимальные права =====
-- Включаем RLS на обеих таблицах: без политики строки не видны никому из клиентов.
alter table public.courses enable row level security;
alter table public.assignments enable row level security;

-- Убираем все возможные права клиентских ролей (anon — гость, authenticated — вошедший).
revoke all on table public.courses from anon, authenticated;
revoke all on table public.assignments from anon, authenticated;

-- Возвращаем только чтение справочника. insert/update/delete не выдаём.
grant select on table public.courses to anon, authenticated;

-- Политика чтения справочника: курсы разрешено видеть всем.
-- using (true) допустимо ТОЛЬКО для публичного справочника, не для assignments.
create policy "courses are publicly readable"
on public.courses
for select
to anon, authenticated
using (true);

-- Для public.assignments в ЛР 5 нет ни grant, ни политик: таблица закрыта.
