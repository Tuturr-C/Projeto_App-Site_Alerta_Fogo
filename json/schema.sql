-- Cole este arquivo inteiro no SQL Editor do Supabase e clique em Run.

create table if not exists focos (
  id             bigint generated always as identity primary key,
  latitude       double precision not null,
  longitude      double precision not null,
  local_nome     text,
  criado_em      timestamptz not null default now(),
  atualizado_em  timestamptz not null default now()
);

create table if not exists relatos (
  id            bigint generated always as identity primary key,
  foco_id       bigint not null references focos(id) on delete cascade,
  tipo          text not null,
  descricao     text not null,
  local_nome    text,
  origem_local  text not null default 'mapa',
  latitude      double precision not null,
  longitude     double precision not null,
  foto_arquivo  text,
  foto_mime     text,
  criado_em     timestamptz not null default now()
);

create index if not exists relatos_foco_id_idx on relatos (foco_id);
create index if not exists focos_lat_lng_idx on focos (latitude, longitude);

-- O servidor usa a chave service_role (que ignora o RLS).
-- Com o RLS ligado e sem políticas, ninguém mais consegue acessar as tabelas direto.
alter table focos enable row level security;
alter table relatos enable row level security;

-- Bucket público para as fotos (pode pular se você já criou o bucket "fotos" pelo painel).
insert into storage.buckets (id, name, public)
values ('fotos', 'fotos', true)
on conflict (id) do nothing;