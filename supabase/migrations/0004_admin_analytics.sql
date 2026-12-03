-- HORDENOVA — Painel de Admin: os dados do jogo, as vendas e a divulgação.
-- Rode depois do 0001, 0002 e 0003, no SQL Editor do Supabase.
--
-- O que tem aqui:
--   telemetry_events  eventos anônimos que o jogo envia (src/telemetry/gameTelemetry.ts)
--   purchases         cada compra com dinheiro (gravada só pelo servidor de pagamento)
--   marketing_spend   quanto você gastou em divulgação, por mês e canal (você lança no painel)
--   admin_dashboard() tudo o que o painel mostra, calculado aqui, só para os admins
--
-- Quem é admin: os e-mails da tabela support_admins (veja o 0002).
-- Datas e "hoje" seguem o horário de Brasília.

-- ── eventos do jogo ───────────────────────────────────────────────────────────
create table if not exists public.telemetry_events (
  id text primary key check (length(id) between 8 and 200),
  anon_id text not null check (length(anon_id) between 4 and 80),
  user_id uuid references auth.users (id) on delete set null,
  kind text not null check (kind in ('SESSION_START', 'PLAY_TIME', 'VIEW', 'WAVE_BEST', 'ECONOMY', 'CREATOR_CODE', 'GAMEPAD', 'BALANCE')),
  props jsonb not null default '{}'::jsonb check (pg_column_size(props) < 4096),
  occurred_at timestamptz not null,
  received_at timestamptz not null default now()
);
create index if not exists telemetry_kind_time_idx on public.telemetry_events (kind, occurred_at);
create index if not exists telemetry_anon_time_idx on public.telemetry_events (anon_id, occurred_at);
alter table public.telemetry_events enable row level security;
-- qualquer visitante pode ENVIAR eventos (o jogo envia sozinho); ninguém lê pelo site
drop policy if exists telemetry_insert on public.telemetry_events;
create policy telemetry_insert on public.telemetry_events for insert to anon, authenticated
  with check (
    (user_id is null or user_id = auth.uid())
    and occurred_at > now() - interval '60 days'
    and occurred_at < now() + interval '1 day'
  );

-- ── compras com dinheiro ──────────────────────────────────────────────────────
create table if not exists public.purchases (
  id bigserial primary key,
  created_at timestamptz not null default now(),
  provider text not null,
  -- o id da transação no provedor (nunca grava a mesma duas vezes)
  provider_ref text not null unique,
  user_id uuid references auth.users (id) on delete set null,
  anon_id text,
  pack_id text not null,
  price_cents integer not null check (price_cents > 0),
  -- o que o provedor cobrou de taxa, quando informar
  fee_cents integer not null default 0 check (fee_cents >= 0),
  gems integer not null default 0,
  bonus_gems integer not null default 0,
  creator_code text,
  status text not null default 'PAID' check (status in ('PAID', 'REFUNDED', 'CHARGEBACK')),
  refunded_at timestamptz
);
create index if not exists purchases_time_idx on public.purchases (created_at);
alter table public.purchases enable row level security;
-- sem política de escrita: só o servidor de pagamento (service role) grava

-- ── gasto com divulgação (você lança no painel) ───────────────────────────────
create table if not exists public.marketing_spend (
  id bigserial primary key,
  month date not null,
  channel text not null check (length(channel) between 2 and 40),
  amount_cents integer not null check (amount_cents > 0),
  note text check (note is null or length(note) <= 200),
  created_at timestamptz not null default now()
);
alter table public.marketing_spend enable row level security;
drop policy if exists marketing_admin_all on public.marketing_spend;
create policy marketing_admin_all on public.marketing_spend for all using (public.is_support_admin()) with check (public.is_support_admin());

-- ── o painel ──────────────────────────────────────────────────────────────────
-- Uma chamada só devolve tudo (o painel atualiza sozinho a cada minuto).
-- `days` = o período dos gráficos e tabelas (7, 30 ou 90).
create or replace function public.admin_dashboard(days integer default 30)
returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  tz constant text := 'America/Sao_Paulo';
  d integer := greatest(1, least(coalesce(days, 30), 365));
  today date := (now() at time zone tz)::date;
  since date := today - (d - 1);
  month_start date := date_trunc('month', today)::date;
  result jsonb;
begin
  if not public.is_support_admin() then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  with
  ev as (
    select e.*, (e.occurred_at at time zone tz)::date as day from public.telemetry_events e
  ),
  first_seen as (
    select anon_id, min(day) as first_day from ev where kind = 'SESSION_START' group by anon_id
  ),
  first_session as (
    select distinct on (anon_id) anon_id, props from ev where kind = 'SESSION_START' order by anon_id, occurred_at
  ),
  paid as (
    select p.*, (p.created_at at time zone tz)::date as day from public.purchases p where p.status = 'PAID'
  ),
  refunded as (
    select p.*, (coalesce(p.refunded_at, p.created_at) at time zone tz)::date as day from public.purchases p where p.status <> 'PAID'
  ),
  creator_month as (
    select creator_code, sum(price_cents) as cents from paid where creator_code is not null and day >= month_start group by creator_code
  )
  select jsonb_build_object(
    'generatedAt', now(),
    'days', d,

    -- jogadores
    'players', jsonb_build_object(
      'total', (select count(*) from first_seen),
      'accounts', (select count(*) from auth.users),
      'newToday', (select count(*) from first_seen where first_day = today),
      'newPeriod', (select count(*) from first_seen where first_day >= since),
      'activeToday', (select count(distinct anon_id) from ev where day = today),
      'active7', (select count(distinct anon_id) from ev where day > today - 7),
      'active30', (select count(distinct anon_id) from ev where day > today - 30),
      'minutesToday', (select coalesce(sum((props->>'minutes')::int), 0) from ev where kind = 'PLAY_TIME' and day = today),
      'minutesPeriod', (select coalesce(sum((props->>'minutes')::int), 0) from ev where kind = 'PLAY_TIME' and day >= since),
      'onlineNow', (select count(distinct anon_id) from ev where occurred_at > now() - interval '5 minutes')
    ),

    -- dinheiro
    'revenue', jsonb_build_object(
      'todayCents', (select coalesce(sum(price_cents), 0) from paid where day = today),
      'periodCents', (select coalesce(sum(price_cents), 0) from paid where day >= since),
      'monthCents', (select coalesce(sum(price_cents), 0) from paid where day >= month_start),
      'allTimeCents', (select coalesce(sum(price_cents), 0) from paid),
      'feesMonthCents', (select coalesce(sum(fee_cents), 0) from paid where day >= month_start),
      'purchasesPeriod', (select count(*) from paid where day >= since),
      'payersPeriod', (select count(distinct coalesce(user_id::text, anon_id)) from paid where day >= since),
      'refundsPeriodCents', (select coalesce(sum(price_cents), 0) from refunded where day >= since),
      'refundsPeriod', (select count(*) from refunded where day >= since),
      'creatorShareMonthCents', (select coalesce(sum(round(cents * (case when cents >= 500000 then 15 when cents >= 100000 then 10 else 5 end) / 100.0)), 0) from creator_month),
      'marketingMonthCents', (select coalesce(sum(amount_cents), 0) from public.marketing_spend where month = month_start),
      'byPack', (select coalesce(jsonb_agg(x order by x->>'cents' desc), '[]'::jsonb) from (
        select jsonb_build_object('pack', pack_id, 'purchases', count(*), 'cents', sum(price_cents)) as x from paid where day >= since group by pack_id
      ) t)
    ),

    -- dia a dia (gráficos)
    'daily', (select coalesce(jsonb_agg(jsonb_build_object(
        'day', g.day,
        'active', (select count(distinct anon_id) from ev where ev.day = g.day),
        'new', (select count(*) from first_seen where first_day = g.day),
        'minutes', (select coalesce(sum((props->>'minutes')::int), 0) from ev where kind = 'PLAY_TIME' and ev.day = g.day),
        'cents', (select coalesce(sum(price_cents), 0) from paid where paid.day = g.day),
        'purchases', (select count(*) from paid where paid.day = g.day)
      ) order by g.day), '[]'::jsonb)
      from (select generate_series(since, today, interval '1 day')::date as day) g),

    -- quantos voltam (de quem chegou no período, quantos jogaram 1, 7 e 30 dias depois)
    'retention', (select jsonb_build_object(
        'cohort', count(*),
        'd1', count(*) filter (where exists (select 1 from ev where ev.anon_id = f.anon_id and ev.day = f.first_day + 1)),
        'd7', count(*) filter (where exists (select 1 from ev where ev.anon_id = f.anon_id and ev.day between f.first_day + 7 and f.first_day + 13)),
        'd30', count(*) filter (where exists (select 1 from ev where ev.anon_id = f.anon_id and ev.day between f.first_day + 30 and f.first_day + 36)),
        'eligibleD1', count(*) filter (where f.first_day <= today - 1),
        'eligibleD7', count(*) filter (where f.first_day <= today - 7),
        'eligibleD30', count(*) filter (where f.first_day <= today - 30)
      ) from first_seen f where f.first_day >= since),

    -- de onde vêm (primeira visita de cada jogador novo no período)
    'sources', (select coalesce(jsonb_agg(x order by (x->>'players')::int desc), '[]'::jsonb) from (
        select jsonb_build_object('source', src, 'campaign', camp, 'players', count(*), 'payers', count(*) filter (where pay_cents > 0), 'cents', coalesce(sum(pay_cents), 0)) as x
        from (
          select coalesce(fs.props->>'source', 'direct') as src, fs.props->>'campaign' as camp,
                 (select sum(price_cents) from paid where paid.anon_id = fs.anon_id) as pay_cents
          from first_session fs join first_seen f using (anon_id)
          where f.first_day >= since
        ) s
        group by src, camp
      ) t),

    -- aparelhos e jeito de jogar (sessões no período)
    'devices', (select coalesce(jsonb_object_agg(k, n), '{}'::jsonb) from (
        select coalesce(props->>'device', '?') as k, count(distinct anon_id) as n from ev where kind = 'SESSION_START' and day >= since group by 1) t),
    'inputs', (select jsonb_build_object(
        'touch', count(distinct anon_id) filter (where props->>'input' = 'TOUCH'),
        'mouse', count(distinct anon_id) filter (where props->>'input' = 'MOUSE'),
        'gamepad', (select count(distinct anon_id) from ev where kind = 'GAMEPAD' and day >= since)
      ) from ev where kind = 'SESSION_START' and day >= since),
    'languages', (select coalesce(jsonb_object_agg(k, n), '{}'::jsonb) from (
        select left(coalesce(props->>'lang', '?'), 2) as k, count(distinct anon_id) as n from ev where kind = 'SESSION_START' and day >= since group by 1) t),

    -- criadores: quem trouxe mais jogadores e quanto vendeu
    'creators', (select coalesce(jsonb_agg(x order by (x->>'players')::int desc, (x->>'monthCents')::int desc), '[]'::jsonb) from (
        select jsonb_build_object(
          'code', c.code,
          'name', c.name,
          'status', c.status,
          'players', (select count(*) from first_session fs where upper(fs.props->>'creator') = c.code),
          'supporters', (select count(distinct anon_id) from ev where kind = 'CREATOR_CODE' and props->>'code' = c.code),
          'monthCents', coalesce((select cents from creator_month cm where cm.creator_code = c.code), 0),
          'allTimeCents', (select coalesce(sum(price_cents), 0) from paid where paid.creator_code = c.code),
          'pct', (select case when coalesce(cm.cents, 0) >= 500000 then 15 when coalesce(cm.cents, 0) >= 100000 then 10 else 5 end from (select 1) one left join creator_month cm on cm.creator_code = c.code)
        ) as x from public.creators c
      ) t),

    -- até onde chegam
    'waves', jsonb_build_object(
      'bestWaveBuckets', (select coalesce(jsonb_object_agg(bucket, n), '{}'::jsonb) from (
          select (case when w < 10 then '1-9' when w < 25 then '10-24' when w < 50 then '25-49' when w < 100 then '50-99' else '100+' end) as bucket, count(*) as n
          from (select anon_id, max((props->>'wave')::int) as w from ev where kind = 'WAVE_BEST' group by anon_id) b group by 1) t),
      'castleFalls', (select coalesce(jsonb_agg(x order by (x->>'falls')::int desc), '[]'::jsonb) from (
          select jsonb_build_object('wave', (props->>'wave')::int, 'falls', count(*), 'players', count(distinct anon_id)) as x
          from ev where kind = 'BALANCE' and props->>'type' = 'castle_fell' and day >= since group by (props->>'wave')::int
          order by count(*) desc limit 12) t),
      'bossTries', (select coalesce(jsonb_agg(x order by (x->>'wave')::int), '[]'::jsonb) from (
          select jsonb_build_object('wave', (props->>'wave')::int, 'wins', count(*), 'avgFalls', round(avg((props->>'fallsBeforeWin')::numeric), 2)) as x
          from ev where kind = 'BALANCE' and props->>'type' = 'boss_defeated' and day >= since group by (props->>'wave')::int) t)
    ),

    -- economia das gemas (no período)
    'economy', (select jsonb_build_object(
        'freeEarned', coalesce(sum((props->>'amount')::numeric) filter (where props->>'type' = 'GEMS_EARNED' and props->>'currency' = 'FREE'), 0),
        'freeSpent', coalesce(sum((props->>'amount')::numeric) filter (where props->>'type' = 'GEMS_SPENT' and props->>'currency' = 'FREE'), 0),
        'purchasedSpent', coalesce(sum((props->>'amount')::numeric) filter (where props->>'type' = 'GEMS_SPENT' and props->>'currency' = 'PURCHASED'), 0),
        'cosmetics', count(*) filter (where props->>'type' = 'COSMETIC_PURCHASED'),
        'auctionsSold', count(*) filter (where props->>'type' = 'AUCTION_SETTLED_SOLD'),
        'topItems', (select coalesce(jsonb_agg(x order by (x->>'n')::int desc), '[]'::jsonb) from (
            select jsonb_build_object('item', coalesce(props->>'item', props->>'source'), 'n', count(*), 'gems', coalesce(sum((props->>'amount')::numeric), 0)) as x
            from ev where kind = 'ECONOMY' and props->>'type' in ('GEMS_SPENT', 'COSMETIC_PURCHASED') and day >= since
            group by coalesce(props->>'item', props->>'source') order by count(*) desc limit 10) t)
      ) from ev where kind = 'ECONOMY' and day >= since),

    -- páginas mais abertas
    'views', (select coalesce(jsonb_object_agg(k, n), '{}'::jsonb) from (
        select props->>'view' as k, count(*) as n from ev where kind = 'VIEW' and day >= since group by 1 order by 2 desc limit 15) t),

    -- melhores jogadores (contas com save na nuvem)
    'topPlayers', (select coalesce(jsonb_agg(x), '[]'::jsonb) from (
        select jsonb_build_object('id', left(s.user_id::text, 8), 'bestWave', coalesce((s.save->>'bestWave')::int, 0), 'seasonBestWave', coalesce((s.save->>'seasonBestWave')::int, 0), 'updatedAt', s.updated_at) as x
        from public.saves s order by coalesce((s.save->>'bestWave')::int, 0) desc limit 10) t),

    -- suporte e live
    'support', jsonb_build_object(
      'open', (select count(*) from public.support_tickets where status in ('OPEN', 'IN_REVIEW')),
      'newPeriod', (select count(*) from public.support_tickets where (created_at at time zone tz)::date >= since)
    ),
    'live', jsonb_build_object(
      'pointsPeriod', (select coalesce(sum(delta), 0) from public.live_points where delta > 0 and (created_at at time zone tz)::date >= since),
      'redemptionsPeriod', (select count(*) from public.live_redemptions where (created_at at time zone tz)::date >= since)
    ),

    'marketing', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'month', month, 'channel', channel, 'cents', amount_cents, 'note', note) order by month desc, id desc), '[]'::jsonb)
      from public.marketing_spend where month >= (month_start - interval '11 months'))
  ) into result;

  return result;
end $$;
revoke all on function public.admin_dashboard(integer) from public;
grant execute on function public.admin_dashboard(integer) to authenticated;

-- Limpeza: eventos com mais de 13 meses saem (agende no Supabase: Database → Cron, 1x por semana)
create or replace function public.prune_telemetry() returns void
language sql security definer set search_path = public as $$
  delete from public.telemetry_events where occurred_at < now() - interval '13 months';
$$;
revoke all on function public.prune_telemetry() from public, anon, authenticated;
