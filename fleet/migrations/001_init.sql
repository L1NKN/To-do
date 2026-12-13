create table if not exists projects (
  id uuid primary key,
  owner_key text not null,
  name text not null,
  color text not null default '#0f766e',
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists projects_owner_idx on projects (owner_key, sort_order);

create table if not exists tasks (
  id uuid primary key,
  owner_key text not null,
  project_id uuid references projects (id) on delete set null,
  title text not null,
  notes text not null default '',
  priority smallint not null default 4 check (priority between 1 and 4),
  due_date date,
  completed_at timestamptz,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists tasks_owner_active_idx
  on tasks (owner_key, completed_at, due_date, priority, sort_order);

create index if not exists tasks_owner_project_idx
  on tasks (owner_key, project_id, completed_at, sort_order);
