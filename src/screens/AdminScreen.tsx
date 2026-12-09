import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { PAGE_CSS } from "@/ui/pageChrome";
import { CLOUD_ENABLED, getCloudClient, getCloudUser, subscribeCloud, getCloudState } from "@/net/cloud";
import { computeAlerts, devicePreview, moneySummary, toCsv, WAVE_BUCKETS, type DailyRow, type FullDashboard } from "@/admin/dashboardData";
import { flushTelemetry } from "@/telemetry/gameTelemetry";

/**
 * PAINEL DE ADMIN — only for the owner (opened at hordenova.vercel.app/?admin,
 * never linked from the site). Everything comes from admin_dashboard()
 * (supabase/migrations/0004_admin_analytics.sql) and refreshes by itself
 * every minute. With the server off it shows a preview from this device's
 * own data, clearly labelled. Owner-only tool, so it's written in Portuguese.
 */

interface AdminScreenProps {
  onExit: () => void;
  onOpenAccount: () => void;
}

type Status = "LOADING" | "PREVIEW" | "SIGNED_OUT" | "NOT_ADMIN" | "LIVE" | "ERROR";
const REFRESH_MS = 60_000;
const PERIODS = [7, 30, 90] as const;

const brl = (cents: number) => (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const num = (n: number) => Math.round(n).toLocaleString("pt-BR");
const pct = (a: number, b: number) => (b > 0 ? `${Math.round((a / b) * 100)}%` : "—");
const dayLabel = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}`;

const DEVICE_NAMES: Record<string, string> = { DESKTOP: "Computador", PHONE: "Celular", TABLET: "Tablet", "?": "Não informado" };
const SOURCE_NAMES: Record<string, string> = { direct: "Direto (digitou o site)", creator: "Link de criador" };
const TOWER_NAMES: Record<string, string> = { IRONWOOD: "Ironwood (flecha)", INFERNO: "Inferno (fogo)", FROSTBORN: "Frostborn (gelo)", STORMCALLER: "Stormcaller (energia)" };
const FEATURE_NAMES: Record<string, string> = {
  INVENTORY: "Inventário", MISSIONS: "Missões", CITY: "Cidade", RIFT: "Fenda (abrir)", RIFT_CLEARED: "Fenda vencida", TALENTS: "Talentos", BESTIARY: "Bestiário",
  GARRISON: "Guarnição", ETERNAL_MERCHANT: "Mercador do Eterno", EXPEDITIONS: "Expedições", FORGE: "Forja",
};
const LEAGUE_NAMES: Record<string, string> = { BRONZE: "Bronze", SILVER: "Prata", GOLD: "Ouro", PLATINUM: "Platina", DIAMOND: "Diamante", MASTER: "Mestre", LEGEND: "Lenda" };
const STORE_KIND_NAMES: Record<string, string> = { SKIN: "Skin de torre", DAILY: "Oferta do dia", VIP: "VIP", EVOLUTION: "Evolução de skin", CASTLE: "Skin de castelo", PACK: "Pacote (dinheiro)" };
const ERROR_TYPE_NAMES: Record<string, string> = { error: "Erro de script", promise: "Erro em segundo plano", webgl_lost: "3D perdido" };
function countryName(code: string): string {
  if (code === "?") return "Não informado";
  try {
    return new Intl.DisplayNames(["pt-BR"], { type: "region" }).of(code) ?? code;
  } catch {
    return code;
  }
}
const VIEW_NAMES: Record<string, string> = {
  HOME: "Home", SEASON: "Season", PASS: "Passe", RANKING: "Ranking", WIKI: "Wiki", NOVIDADES: "Novidades", MARKETPLACE: "Marketplace",
  STORE: "Loja", ACCOUNT: "Conta", SUPPORT: "Suporte", BOSSES: "Bosses", FAQ: "FAQ", TERMS: "Termos", CREATORS: "Criadores", GAME: "Partida", DUEL: "Duelo", COLOSSUS: "Chefe Global", ADMIN: "Painel",
};

export function AdminScreen({ onExit, onOpenAccount }: AdminScreenProps) {
  const [days, setDays] = useState<(typeof PERIODS)[number]>(30);
  const [data, setData] = useState<FullDashboard | null>(null);
  const [status, setStatus] = useState<Status>("LOADING");
  const [error, setError] = useState<string | null>(null);
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
  const [cloud, setCloud] = useState(getCloudState());
  useEffect(() => subscribeCloud(setCloud), []);

  const load = useCallback(async () => {
    if (!CLOUD_ENABLED) {
      setData(devicePreview(days));
      setStatus("PREVIEW");
      setUpdatedAt(new Date());
      return;
    }
    if (!getCloudUser()) {
      setStatus("SIGNED_OUT");
      return;
    }
    const sb = await getCloudClient();
    if (!sb) return;
    await flushTelemetry();
    const { data: d, error: e } = await sb.rpc("admin_dashboard", { days });
    if (e) {
      if (/not allowed|42501/.test(`${e.message} ${e.code}`)) setStatus("NOT_ADMIN");
      else {
        setStatus("ERROR");
        setError(e.message);
      }
      return;
    }
    setData(d as FullDashboard);
    setStatus("LIVE");
    setError(null);
    setUpdatedAt(new Date());
  }, [days]);

  useEffect(() => {
    void load();
    const id = window.setInterval(() => {
      if (!document.hidden) void load();
    }, REFRESH_MS);
    return () => window.clearInterval(id);
  }, [load, cloud.status]);

  return (
    <div className="pg-root adm-root">
      <style>{PAGE_CSS + ADMIN_CSS}</style>
      <div className="pg-scroll">
        <header className="adm-top">
          <div>
            <h1>Painel do HORDE NOVA</h1>
            <p className="adm-sub">
              <StatusPill status={status} />
              {updatedAt && <span>Atualizado às {updatedAt.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}, de novo a cada minuto</span>}
            </p>
          </div>
          <div className="adm-actions">
            <div className="adm-periods" role="group" aria-label="Período">
              {PERIODS.map((p) => (
                <button key={p} className={p === days ? "is-on" : ""} onClick={() => setDays(p)} aria-pressed={p === days}>
                  {p} dias
                </button>
              ))}
            </div>
            <button className="adm-btn" onClick={() => void load()}>
              Atualizar agora
            </button>
            <button className="adm-btn" onClick={onExit}>
              Voltar ao site
            </button>
          </div>
        </header>

        <main className="adm-wrap">
          {status === "PREVIEW" && (
            <div className="adm-note" data-testid="admin-preview-note">
              <strong>O servidor online ainda está desligado.</strong> Sem ele, cada jogador guarda os próprios dados no aparelho dele e nada chega até aqui. Por isso o painel mostra
              agora só os dados <em>deste aparelho</em>, para você ver tudo funcionando. No dia em que ligar o servidor, os números passam a ser de todos os jogadores, e os
              valores das vendas aparecem quando as compras com dinheiro abrirem.
            </div>
          )}
          {status === "SIGNED_OUT" && (
            <Gate>
              Entre com a sua conta de admin para ver o painel.{" "}
              <button className="adm-btn" onClick={onOpenAccount}>
                Entrar
              </button>
            </Gate>
          )}
          {status === "NOT_ADMIN" && <Gate>Esta conta não é de admin. Só os e-mails cadastrados em support_admins no Supabase abrem o painel.</Gate>}
          {status === "ERROR" && <Gate>Não deu para carregar o painel: {error}. Ele tenta de novo sozinho em 1 minuto.</Gate>}
          {status === "LOADING" && <Gate>Carregando…</Gate>}
          {data && (status === "LIVE" || status === "PREVIEW") && <DashboardView d={data} live={status === "LIVE"} onChanged={load} />}
        </main>
      </div>
    </div>
  );
}

function StatusPill({ status }: { status: Status }) {
  const map: Record<Status, [string, string]> = {
    LOADING: ["Carregando", "is-wait"],
    PREVIEW: ["Prévia: dados deste aparelho", "is-wait"],
    SIGNED_OUT: ["Entre para ver", "is-wait"],
    NOT_ADMIN: ["Sem acesso", "is-bad"],
    LIVE: ["Ao vivo: todos os jogadores", "is-ok"],
    ERROR: ["Erro ao carregar", "is-bad"],
  };
  const [label, cls] = map[status];
  return <span className={`adm-pill ${cls}`}>{label}</span>;
}

function Gate({ children }: { children: ReactNode }) {
  return <div className="adm-gate">{children}</div>;
}

function DashboardView({ d, live, onChanged }: { d: FullDashboard; live: boolean; onChanged: () => void }) {
  const m = useMemo(() => moneySummary(d), [d]);
  const alerts = useMemo(() => computeAlerts(d), [d]);
  const r = d.revenue;
  const p = d.players;
  const f = d.funnel;
  const funnelSteps: [string, number][] = [
    ["Chegaram ao site", f.arrived],
    ["Começaram a 1ª partida", f.firstRun],
    ["Terminaram o tutorial", f.tutorial],
    ["Chegaram à onda 10", f.wave10],
    ["Criaram conta", f.account],
    ["Fizeram a 1ª compra", f.purchase],
  ];
  return (
    <>
      <section className="adm-alerts" aria-label="Alertas" data-testid="admin-alerts">
        {alerts.length === 0 ? (
          <p className="adm-alert is-calm">Nenhum alerta: nada fora do normal{live ? "" : " (com poucos dados, os alertas quase nunca disparam)"}.</p>
        ) : (
          alerts.map((a, i) => (
            <p key={i} className={`adm-alert is-${a.level.toLowerCase()}`}>
              <strong>{a.level === "BAD" ? "Atenção" : a.level === "WARN" ? "De olho" : "Boa notícia"}:</strong> {a.text}
            </p>
          ))
        )}
      </section>
      <Section title="Dinheiro" lead={live ? "O que entrou com as compras, e o que sobra depois das taxas, da parte dos criadores e da divulgação." : "Fica zerado até as compras com dinheiro abrirem (elas dependem do servidor)."}>
        <Tiles>
          <Tile label="Entrou hoje" value={brl(r.todayCents)} big />
          <Tile label={`Entrou em ${d.days} dias`} value={brl(r.periodCents)} big />
          <Tile label="Entrou neste mês" value={brl(r.monthCents)} big />
          <Tile label="Total desde o início" value={brl(r.allTimeCents)} big />
        </Tiles>
        <Tiles>
          <Tile label="Compras no período" value={num(r.purchasesPeriod)} />
          <Tile label="Quem pagou" value={num(r.payersPeriod)} hint={`${pct(r.payersPeriod, p.active30)} dos ativos em 30 dias`} />
          <Tile label="Ticket médio" value={brl(m.ticketCents)} hint="por compra" />
          <Tile label="Gasto por pagante" value={brl(m.arppuCents)} hint="no período" />
          <Tile label="Reembolsos" value={brl(r.refundsPeriodCents)} hint={`${num(r.refundsPeriod)} no período`} />
        </Tiles>
        <div className="adm-money">
          <h3>Conta do mês</h3>
          <dl>
            <div><dt>Entrou</dt><dd>{brl(r.monthCents)}</dd></div>
            <div><dt>Taxas do pagamento</dt><dd>− {brl(r.feesMonthCents)}</dd></div>
            <div><dt>Parte dos criadores</dt><dd>− {brl(r.creatorShareMonthCents)}</dd></div>
            <div><dt>Divulgação</dt><dd>− {brl(r.marketingMonthCents)}</dd></div>
            <div className="is-total"><dt>Sobra no mês</dt><dd className={m.netMonthCents < 0 ? "is-neg" : ""}>{brl(m.netMonthCents)}</dd></div>
          </dl>
          <p className="adm-fine">Antes dos impostos. A parte dos criadores segue o nível do mês de cada um (5%, 10% ou 15%).</p>
        </div>
        <BarChart title="Entrou por dia" items={daily(d.daily, (x) => x.cents / 100)} format={(v) => brl(v * 100)} />
        <Table
          caption="Vendas por pacote"
          head={["Pacote", "Compras", "Valor"]}
          rows={r.byPack.map((x) => [x.pack, num(x.purchases), brl(x.cents)])}
          empty="Nenhuma venda no período."
        />
      </Section>

      <Section title="Jogadores" lead="Cada aparelho que abriu o jogo conta como um jogador (sem nome nem e-mail). Contas são quem criou login.">
        <Tiles>
          <Tile label="Jogando agora" value={num(p.onlineNow)} hint="últimos 5 minutos" big />
          <Tile label="Ativos hoje" value={num(p.activeToday)} big />
          <Tile label="Ativos em 7 dias" value={num(p.active7)} big />
          <Tile label="Ativos em 30 dias" value={num(p.active30)} big />
        </Tiles>
        <Tiles>
          <Tile label="Novos hoje" value={num(p.newToday)} />
          <Tile label={`Novos em ${d.days} dias`} value={num(p.newPeriod)} />
          <Tile label="Jogadores no total" value={num(p.total)} />
          <Tile label="Contas criadas" value={num(p.accounts)} />
          <Tile label="Horas jogadas" value={num(p.minutesPeriod / 60)} hint={`${num(p.active30 ? p.minutesPeriod / Math.max(1, p.active30) : 0)} min por jogador`} />
        </Tiles>
        <BarChart title="Jogadores ativos por dia" items={daily(d.daily, (x) => x.active)} format={num} />
        <BarChart title="Jogadores novos por dia" items={daily(d.daily, (x) => x.new)} format={num} />
        <div className="adm-ret">
          <h3>Quantos voltam</h3>
          <p className="adm-fine">De quem chegou nos últimos {d.days} dias ({num(d.retention.cohort)} jogadores).</p>
          <Tiles>
            <Tile label="Voltou no dia seguinte" value={pct(d.retention.d1, d.retention.eligibleD1)} hint={`${num(d.retention.d1)} de ${num(d.retention.eligibleD1)}`} />
            <Tile label="Voltou na 2ª semana" value={pct(d.retention.d7, d.retention.eligibleD7)} hint={`${num(d.retention.d7)} de ${num(d.retention.eligibleD7)}`} />
            <Tile label="Voltou depois de 1 mês" value={pct(d.retention.d30, d.retention.eligibleD30)} hint={`${num(d.retention.d30)} de ${num(d.retention.eligibleD30)}`} />
          </Tiles>
        </div>
      </Section>

      <Section title="De onde vêm" lead="A primeira visita de cada jogador novo: link de criador, campanha (links com utm_source) ou o site que mandou.">
        <Table
          caption="Origem dos jogadores novos"
          head={["Origem", "Campanha", "Jogadores", "Pagaram", "Valor"]}
          rows={d.sources.map((s) => [SOURCE_NAMES[s.source] ?? s.source, s.campaign ?? "—", num(s.players), num(s.payers), brl(s.cents)])}
          empty="Nenhum jogador novo no período."
        />
        <Table
          caption="Criadores: quem trouxe mais jogadores"
          head={["Criador", "Código", "Situação", "Trouxe", "Apoiadores", "Vendas no mês", "Nível", "A pagar no mês", "Vendas no total"]}
          rows={d.creators.map((c) => [
            c.name,
            c.code,
            c.status === "APPROVED" ? "Aprovado" : c.status === "PENDING" ? "Esperando" : "Cancelado",
            num(c.players),
            num(c.supporters),
            brl(c.monthCents),
            `${c.pct}%`,
            brl(Math.round((c.monthCents * c.pct) / 100)),
            brl(c.allTimeCents),
          ])}
          empty={live ? "Nenhum criador cadastrado ainda." : "Os criadores aparecem aqui quando o servidor ligar."}
        />
      </Section>

      <Section title="Como jogam" lead="Aparelho, jeito de jogar e idioma de quem jogou no período, e as páginas mais abertas.">
        <div className="adm-grid2">
          <Meters title="Aparelho" data={Object.entries(d.devices).map(([k, v]) => [DEVICE_NAMES[k] ?? k, v])} />
          <Meters title="Jeito de jogar" data={[["Toque", d.inputs.touch], ["Mouse", d.inputs.mouse], ["Controle", d.inputs.gamepad]]} />
          <Meters title="Idioma" data={Object.entries(d.languages).map(([k, v]) => [k === "pt" ? "Português" : k === "en" ? "Inglês" : k === "es" ? "Espanhol" : k, v])} />
          <Meters title="Páginas mais abertas" data={Object.entries(d.views).map(([k, v]) => [VIEW_NAMES[k] ?? k, v])} />
        </div>
      </Section>

      <Section title="Até onde chegam" lead="Onde os jogadores travam: a melhor onda de cada um, as ondas em que o castelo mais cai e quantas tentativas cada chefe leva.">
        <div className="adm-grid2">
          <Meters title="Melhor onda de cada jogador" data={WAVE_BUCKETS.map((b) => [`Ondas ${b}`, d.waves.bestWaveBuckets[b] ?? 0])} keepOrder />
          <Table caption="Onde o castelo mais cai" head={["Onda", "Quedas", "Jogadores"]} rows={d.waves.castleFalls.map((x) => [String(x.wave), num(x.falls), num(x.players)])} empty="Nenhuma queda no período." />
        </div>
        <Table caption="Chefes: tentativas até vencer" head={["Onda do chefe", "Vitórias", "Quedas antes de vencer (média)"]} rows={d.waves.bossTries.map((x) => [String(x.wave), num(x.wins), String(x.avgFalls).replace(".", ",")])} empty="Nenhum chefe vencido no período." />
      </Section>

      <Section title="Economia das gemas" lead="Movimento das gemas no período. Gemas Grátis vêm do jogo; Gemas Compradas vêm de dinheiro.">
        <Tiles>
          <Tile label="Gemas Grátis ganhas" value={num(d.economy.freeEarned)} />
          <Tile label="Gemas Grátis gastas" value={num(d.economy.freeSpent)} />
          <Tile label="Gemas Compradas gastas" value={num(d.economy.purchasedSpent)} />
          <Tile label="Visuais comprados" value={num(d.economy.cosmetics)} />
          <Tile label="Leilões vendidos" value={num(d.economy.auctionsSold)} />
        </Tiles>
        <Table caption="O que mais compram com gemas" head={["Item", "Vezes", "Gemas"]} rows={d.economy.topItems.map((x) => [x.item, num(x.n), num(x.gems)])} empty="Nenhuma compra com gemas no período." />
      </Section>

      <Section title="Suporte, Live e melhores jogadores">
        <Tiles>
          <Tile label="Chamados abertos" value={num(d.support.open)} />
          <Tile label={`Chamados em ${d.days} dias`} value={num(d.support.newPeriod)} />
          <Tile label="Pontos da Live dados" value={num(d.live.pointsPeriod)} />
          <Tile label="Resgates da Live" value={num(d.live.redemptionsPeriod)} />
        </Tiles>
        <Table
          caption="Melhores jogadores (contas)"
          head={["Conta", "Melhor onda", "Melhor da season", "Último save"]}
          rows={d.topPlayers.map((x) => [x.id, num(x.bestWave), num(x.seasonBestWave), new Date(x.updatedAt).toLocaleDateString("pt-BR")])}
          empty={live ? "Nenhuma conta com save ainda." : "Aparece quando o servidor ligar e os jogadores criarem conta."}
        />
      </Section>

      <Section title="Funil de entrada" lead={`De quem chegou nos últimos ${d.days} dias, quantos deram cada passo. A maior queda entre dois passos é onde você perde mais gente.`}>
        <ol className="adm-funnel" data-testid="admin-funnel">
          {funnelSteps.map(([label, n], i) => {
            const prevN = i === 0 ? n : funnelSteps[i - 1]![1];
            return (
              <li key={label}>
                <span className="adm-f-bar" style={{ width: `${f.arrived ? Math.max(2, (n / f.arrived) * 100) : 0}%` }} aria-hidden="true" />
                <span className="adm-f-label">{label}</span>
                <span className="adm-f-n">
                  {num(n)} <em>{pct(n, f.arrived)}</em>
                </span>
                {i > 0 && prevN > 0 && <span className="adm-f-drop">{n < prevN ? `− ${pct(prevN - n, prevN)} saíram aqui` : ""}</span>}
              </li>
            );
          })}
        </ol>
        <p className="adm-fine">A 1ª compra só é contada com as compras com dinheiro abertas.</p>
      </Section>

      <Section title="Visitas e horários" lead="Cada vez que alguém abre o site é uma visita. Os horários seguem Brasília.">
        <Tiles>
          <Tile label="Visitas no período" value={num(d.sessions.count)} />
          <Tile label="Duração média" value={`${String(d.sessions.avgMinutes).replace(".", ",")} min`} hint={`metade fica até ${String(d.sessions.medianMinutes).replace(".", ",")} min`} />
          <Tile label="Visitas por jogador por dia" value={String(d.sessions.perPlayerDay).replace(".", ",")} />
        </Tiles>
        <BarChart title="Horário em que as visitas começam" items={d.hours.map((v, h) => ({ key: `h${h}`, label: `${h}h`, value: v }))} format={num} labelEvery={2} />
        <Meters title="Dia da semana" data={["Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado", "Domingo"].map((w, i) => [w, d.weekdays[i] ?? 0])} keepOrder />
      </Section>

      <Section title="Torres, skins e Diretor da Horda" lead="Com que defesa as partidas começam, que skins aparecem em campo e em que nível de Investida os jogadores estão.">
        <div className="adm-grid2">
          <Meters title="Torres em campo" data={Object.entries(d.towers).map(([k, v]) => [TOWER_NAMES[k] ?? k, v])} />
          <Meters title="Nível da Investida (último de cada jogador)" data={[0, 1, 2, 3].map((l) => [l === 0 ? "Sem Investida" : `Nível ${l}`, d.director.levels[String(l)] ?? 0])} keepOrder />
        </div>
        <Tiles>
          <Tile label="Nível médio das torres" value={String(d.avgTowerLevel).replace(".", ",")} />
          <Tile label="Investida subiu" value={num(d.director.ups)} hint="vezes no período" />
          <Tile label="Investida desceu" value={num(d.director.downs)} hint="vezes no período" />
        </Tiles>
        <div className="adm-grid2">
          <Table caption="Skins de torre mais usadas" head={["Skin", "Jogadores"]} rows={d.skins.map((x) => [x.skin, num(x.n)])} empty="Nenhuma skin em campo no período." />
          <Meters title="Skins de castelo" data={Object.entries(d.castleSkins)} />
        </div>
      </Section>

      <Section title="Recursos e modos" lead="O que os jogadores abrem dentro da partida, e quanto cada modo é jogado.">
        <Table caption="Recursos da partida" head={["Recurso", "Vezes", "Jogadores"]} rows={d.features.map((x) => [FEATURE_NAMES[x.feature] ?? x.feature, num(x.times), num(x.players)])} empty="Nenhum recurso aberto no período." />
        <Tiles>
          <Tile label="Partidas de Duelo" value={num(d.duel.matches)} hint={`${pct(d.duel.wins, d.duel.matches)} vitórias · ${num(d.duel.players)} jogadores`} />
          <Tile label="Jogaram o Passe" value={num(d.pass.players)} />
          <Tile label="Tentativas no Chefe Global" value={num(d.colossus.attempts)} hint={`${num(d.colossus.players)} jogadores`} />
          <Tile label="VIPs iniciados" value={num(d.vip.starts)} hint={`${num(d.vip.players)} jogadores`} />
        </Tiles>
        <div className="adm-grid2">
          <Meters title="Liga no Duelo (última de cada jogador)" data={Object.entries(d.duel.leagues).map(([k, v]) => [LEAGUE_NAMES[k] ?? k, v])} />
          <Meters title="Nível no Passe" data={["1-9", "10-19", "20-29", "30-39", "40+"].map((b) => [`Níveis ${b}`, d.pass.levels[b] ?? 0])} keepOrder />
        </div>
      </Section>

      <Section title="Loja e Marketplace" lead="Na Loja, cada clique em comprar conta como tentativa. Muita tentativa sem gema suficiente mostra o que as pessoas querem e não conseguem pagar.">
        <Table
          caption="Loja: tentativas x compras"
          head={["Item", "Tipo", "Tentativas", "Compraram", "Conversão", "Faltou gema", "Jogadores"]}
          rows={d.store.map((x) => [x.item, STORE_KIND_NAMES[x.kind.split("_")[0]!] ?? x.kind, num(x.tries), num(x.bought), pct(x.bought, x.tries), num(x.noGems), num(x.players)])}
          empty="Ninguém tentou comprar na Loja no período."
        />
        <Tiles>
          <Tile label="Itens anunciados no Marketplace" value={num(d.market.listed)} />
          <Tile label="Itens vendidos" value={num(d.market.sold)} />
        </Tiles>
        <Table caption="Marketplace: preço por item" head={["Item", "Vendas", "Preço médio (gemas)", "Maior preço"]} rows={d.market.byItem.map((x) => [x.item, num(x.sold), num(x.avgPrice), num(x.maxPrice)])} empty="Nenhuma venda no Marketplace no período." />
      </Section>

      <Section title="Retorno por canal" lead="Quanto, em média, cada jogador de cada origem gastou nos primeiros 7, 30 e 90 dias, e quanto você lançou de divulgação para aquela origem. Se o gasto por jogador em 90 dias passa o custo por jogador, o canal se paga.">
        <Table
          caption="Retorno por origem (jogadores dos últimos 6 meses)"
          head={["Origem", "Jogadores", "Gasto por jogador em 7 dias", "em 30 dias", "em 90 dias", "Divulgação lançada", "Custo por jogador", "Se pagou?"]}
          rows={d.ltv.map((x) => {
            const per90 = x.players ? x.d90Cents / x.players : 0;
            const cost = x.players && x.spentCents ? x.spentCents / x.players : 0;
            return [
              SOURCE_NAMES[x.source] ?? x.source,
              num(x.players),
              brl(x.players ? x.d7Cents / x.players : 0),
              brl(x.players ? x.d30Cents / x.players : 0),
              brl(per90),
              brl(x.spentCents),
              cost ? brl(cost) : "—",
              cost ? (per90 >= cost ? "Sim" : "Ainda não") : "—",
            ];
          })}
          empty={live ? "Ainda não há jogadores com origem registrada." : "Aparece quando o servidor ligar e as compras abrirem."}
        />
      </Section>

      <Section title="Erros e desempenho" lead="Erros que aconteceram no navegador dos jogadores, o tempo para o site abrir e a fluidez da partida (quadros por segundo; abaixo de 30 já parece travado).">
        <Tiles>
          <Tile label="Erros no período" value={num(d.errors.total)} />
          <Tile label="Jogadores com erro" value={num(d.errors.players)} />
          <Tile label="Erros a cada 100 visitas" value={d.errors.perHundredVisits === null ? "—" : String(d.errors.perHundredVisits).replace(".", ",")} />
        </Tiles>
        <Table caption="Erros mais comuns" head={["Tipo", "Mensagem", "Vezes", "Jogadores", "Aparelhos"]} rows={d.errors.top.map((x) => [ERROR_TYPE_NAMES[x.type] ?? x.type, x.message, num(x.n), num(x.players), x.devices.split(",").map((k) => DEVICE_NAMES[k] ?? k).join(", ")])} empty="Nenhum erro no período." />
        <Table
          caption="Desempenho por aparelho"
          head={["Aparelho", "Tempo para abrir (mediana)", "Quadros por segundo (mediana)", "Medições abaixo de 30"]}
          rows={d.perf.map((x) => [DEVICE_NAMES[x.device] ?? x.device, x.loadMs === null ? "—" : `${(x.loadMs / 1000).toFixed(1).replace(".", ",")} s`, x.fps === null ? "—" : num(x.fps), x.lowFpsShare === null ? "—" : `${x.lowFpsShare}%`])}
          empty="Sem medições no período."
        />
      </Section>

      <Section title="Onde estão" lead="País e estado de quem jogou no período, pelo próprio servidor do site (sem guardar o endereço de ninguém).">
        <div className="adm-grid2">
          <Meters title="País" data={Object.entries(d.countries).map(([k, v]) => [countryName(k), v])} />
          <Meters title="Estado (Brasil)" data={Object.entries(d.regions).map(([k, v]) => [k === "?" ? "Não informado" : k, v])} />
        </div>
      </Section>

      <MarketingSection d={d} live={live} costPerPlayer={m.costPerPlayerCents} onChanged={onChanged} />
    </>
  );
}

function MarketingSection({ d, live, costPerPlayer, onChanged }: { d: FullDashboard; live: boolean; costPerPlayer: number | null; onChanged: () => void }) {
  const thisMonth = new Date().toISOString().slice(0, 7);
  const [month, setMonth] = useState(thisMonth);
  const [channel, setChannel] = useState("");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [source, setSource] = useState("");
  const [msg, setMsg] = useState<string | null>(null);

  const add = async (e: FormEvent) => {
    e.preventDefault();
    const cents = Math.round(Number(amount.replace(/\./g, "").replace(",", ".")) * 100);
    if (!channel.trim() || !(cents > 0)) {
      setMsg("Preencha o canal e um valor maior que zero.");
      return;
    }
    const sb = await getCloudClient();
    if (!sb) return;
    const { error } = await sb.from("marketing_spend").insert({ month: `${month}-01`, channel: channel.trim().slice(0, 40), amount_cents: cents, source: source.trim().toLowerCase().slice(0, 40) || null, note: note.trim() || null });
    if (error) setMsg(`Não deu para salvar: ${error.message}`);
    else {
      setMsg("Lançado.");
      setChannel("");
      setAmount("");
      setNote("");
      setSource("");
      onChanged();
    }
  };
  const remove = async (id: number) => {
    const sb = await getCloudClient();
    if (!sb) return;
    await sb.from("marketing_spend").delete().eq("id", id);
    onChanged();
  };

  return (
    <Section title="Divulgação" lead="Lance aqui quanto gastou em anúncios, lives pagas e outros canais. O painel desconta da conta do mês e mostra quanto custou cada jogador novo. Use nos links da campanha o mesmo utm_source que você lançar aqui (ex.: hordenova.vercel.app/?utm_source=instagram) para ver o retorno por canal.">
      <Tiles>
        <Tile label="Gasto neste mês" value={brl(d.revenue.marketingMonthCents)} />
        <Tile label="Custo por jogador novo" value={costPerPlayer === null ? "—" : brl(costPerPlayer)} hint="neste mês" />
      </Tiles>
      {live ? (
        <form className="adm-form" onSubmit={add}>
          <label>
            Mês
            <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} required />
          </label>
          <label>
            Canal
            <input value={channel} onChange={(e) => setChannel(e.target.value)} placeholder="Instagram Ads, live do Fulano…" maxLength={40} required />
          </label>
          <label>
            Valor (R$)
            <input value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" placeholder="300,00" required />
          </label>
          <label>
            Origem (utm_source)
            <input value={source} onChange={(e) => setSource(e.target.value)} maxLength={40} placeholder="instagram" />
          </label>
          <label className="is-wide">
            Observação
            <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} placeholder="opcional" />
          </label>
          <button className="adm-btn is-primary" type="submit">
            Lançar gasto
          </button>
          {msg && <p className="adm-fine" role="status">{msg}</p>}
        </form>
      ) : (
        <p className="adm-fine">Os lançamentos ficam guardados no servidor, então este formulário liga junto com ele.</p>
      )}
      <Table
        caption="Lançamentos dos últimos 12 meses"
        head={["Mês", "Canal", "Origem", "Valor", "Observação", ""]}
        rows={d.marketing.map((x) => [
          `${x.month.slice(5, 7)}/${x.month.slice(0, 4)}`,
          x.channel,
          x.source ?? "—",
          brl(x.cents),
          x.note ?? "",
          <button key={x.id} className="adm-link" onClick={() => void remove(x.id)}>
            Apagar
          </button>,
        ])}
        empty="Nenhum gasto lançado."
      />
    </Section>
  );
}

function Section({ title, lead, children }: { title: string; lead?: string; children: ReactNode }) {
  return (
    <section className="adm-section">
      <h2>{title}</h2>
      {lead && <p className="adm-lead">{lead}</p>}
      {children}
    </section>
  );
}

function Tiles({ children }: { children: ReactNode }) {
  return <div className="adm-tiles">{children}</div>;
}

function Tile({ label, value, hint, big }: { label: string; value: string; hint?: string; big?: boolean }) {
  return (
    <div className={`adm-tile${big ? " is-big" : ""}`}>
      <span className="adm-tile-label">{label}</span>
      <strong>{value}</strong>
      {hint && <span className="adm-tile-hint">{hint}</span>}
    </div>
  );
}

function Table({ caption, head, rows, empty }: { caption: string; head: string[]; rows: ReactNode[][]; empty: string }) {
  const csvRows = rows.map((r) => r.filter((c) => typeof c === "string" || typeof c === "number") as (string | number)[]);
  return (
    <div className="adm-table">
      <div className="adm-table-head">
        <h3>{caption}</h3>
        <CsvButton name={caption} head={head.filter(Boolean)} rows={csvRows} />
      </div>
      {rows.length === 0 ? (
        <p className="adm-empty">{empty}</p>
      ) : (
        <div className="adm-table-scroll">
          <table>
            <thead>
              <tr>{head.map((h, i) => <th key={i}>{h}</th>)}</tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

/** Horizontal meters — share of a whole (devices, inputs, waves). */
function Meters({ title, data, keepOrder }: { title: string; data: [string, number][]; keepOrder?: boolean }) {
  const rows = keepOrder ? data : [...data].sort((a, b) => b[1] - a[1]);
  const total = rows.reduce((a, [, v]) => a + v, 0);
  const max = Math.max(1, ...rows.map(([, v]) => v));
  return (
    <div className="adm-meters">
      <div className="adm-table-head">
        <h3>{title}</h3>
        <CsvButton name={title} head={["", title]} rows={rows.map(([k, v]) => [k, v])} />
      </div>
      {total === 0 ? (
        <p className="adm-empty">Sem dados no período.</p>
      ) : (
        <ul>
          {rows.map(([k, v]) => (
            <li key={k}>
              <span className="adm-m-label">{k}</span>
              <span className="adm-m-track" aria-hidden="true">
                <span style={{ width: `${(v / max) * 100}%` }} />
              </span>
              <span className="adm-m-val">
                {num(v)} <em>{pct(v, total)}</em>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

interface BarItem {
  key: string;
  label: string;
  value: number;
}

const daily = (rows: DailyRow[], f: (r: DailyRow) => number): BarItem[] => rows.map((r) => ({ key: r.day, label: dayLabel(r.day), value: f(r) }));

/** Bars, one measure per chart (never two scales), with a hover readout, a table view and a spreadsheet download. */
function BarChart({ title, items, format, labelEvery: every }: { title: string; items: BarItem[]; format: (v: number) => string; labelEvery?: number }) {
  const [hover, setHover] = useState<number | null>(null);
  const [asTable, setAsTable] = useState(false);
  const W = 960;
  const H = 200;
  const padL = 8;
  const padB = 22;
  const vals = items.map((x) => x.value);
  const max = Math.max(1, ...vals);
  const step = (W - padL * 2) / Math.max(1, items.length);
  const bw = Math.max(2, step - 2);
  const labelEvery = every ?? Math.ceil(items.length / 10);
  const total = vals.reduce((a, b) => a + b, 0);
  const h = hover !== null ? items[hover] : null;
  return (
    <figure className="adm-chart">
      <figcaption>
        <h3>{title}</h3>
        <span className="adm-chart-read" aria-live="polite">
          {h ? `${h.label}: ${format(h.value)}` : `Total: ${format(total)} · maior: ${format(Math.max(0, ...vals))}`}
        </span>
        <button className="adm-link" onClick={() => setAsTable((v) => !v)}>
          {asTable ? "Ver gráfico" : "Ver tabela"}
        </button>
        <CsvButton name={title} head={["", title]} rows={items.map((x) => [x.label, x.value])} />
      </figcaption>
      {asTable ? (
        <div className="adm-table-scroll">
          <table>
            <tbody>
              {items.map((x) => (
                <tr key={x.key}><td>{x.label}</td><td>{format(x.value)}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${title}: total ${format(total)}`} onMouseLeave={() => setHover(null)}>
          {[0.25, 0.5, 0.75, 1].map((f) => (
            <line key={f} x1={padL} x2={W - padL} y1={(H - padB) * (1 - f)} y2={(H - padB) * (1 - f)} className="adm-grid" />
          ))}
          <line x1={padL} x2={W - padL} y1={H - padB} y2={H - padB} className="adm-axis" />
          {items.map((it, i) => {
            const v = it.value;
            const bh = v > 0 ? Math.max(2, (v / max) * (H - padB - 8)) : 0;
            const x = padL + i * step + 1;
            return (
              <g key={it.key} onMouseEnter={() => setHover(i)}>
                <rect x={x - 1} y={0} width={step} height={H - padB} fill="transparent" />
                {bh > 0 && <path d={roundTop(x, H - padB - bh, bw, bh)} className={`adm-bar${hover === i ? " is-hover" : ""}`} />}
                {i % labelEvery === 0 && (
                  <text x={x + bw / 2} y={H - 6} textAnchor="middle" className="adm-tick">
                    {it.label}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      )}
    </figure>
  );
}

/** "Baixar planilha": the table as a CSV file that opens in Excel or Google Sheets. */
function CsvButton({ name, head, rows }: { name: string; head: string[]; rows: (string | number | null | undefined)[][] }) {
  const download = () => {
    const blob = new Blob([toCsv(head, rows)], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `hordenova-${name.toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return (
    <button className="adm-link" onClick={download} disabled={rows.length === 0}>
      Baixar planilha
    </button>
  );
}

/** A bar with 4px rounded top corners, square at the baseline. */
function roundTop(x: number, y: number, w: number, h: number): string {
  const r = Math.min(4, w / 2, h);
  return `M${x},${y + h} V${y + r} Q${x},${y} ${x + r},${y} H${x + w - r} Q${x + w},${y} ${x + w},${y + r} V${y + h} Z`;
}

const ADMIN_CSS = `
.adm-root { --adm-surface: #18120c; --adm-mark: #c98f2c; --adm-mark-hi: #e0a43a; }
.adm-top { display: flex; flex-wrap: wrap; gap: 16px 24px; align-items: flex-end; justify-content: space-between; max-width: 1240px; margin: 0 auto; padding: 28px 24px 18px; border-bottom: 1px solid var(--line); }
.adm-top h1 { margin: 0; font-family: var(--display); font-size: clamp(28px, 3vw, 40px); color: var(--bone); }
.adm-sub { margin: 8px 0 0; display: flex; flex-wrap: wrap; gap: 8px 14px; align-items: center; font-size: 13.5px; color: var(--ash); }
.adm-pill { display: inline-flex; align-items: center; gap: 6px; padding: 3px 10px; border-radius: 999px; font-size: 12.5px; font-weight: 600; border: 1px solid var(--line); }
.adm-pill::before { content: ""; width: 7px; height: 7px; border-radius: 50%; background: currentColor; }
.adm-pill.is-ok { color: #8fd18a; } .adm-pill.is-wait { color: var(--gold-hi); } .adm-pill.is-bad { color: #ff8f80; }
.adm-actions { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
.adm-periods { display: inline-flex; border: 1px solid var(--line); border-radius: 9px; overflow: hidden; }
.adm-periods button { padding: 7px 12px; background: transparent; border: 0; color: var(--ash); font: inherit; font-size: 13px; cursor: pointer; }
.adm-periods button.is-on { background: rgba(232,176,75,0.16); color: var(--gold-hi); font-weight: 600; }
.adm-btn { padding: 7px 14px; border-radius: 9px; border: 1px solid rgba(232,176,75,0.45); background: rgba(0,0,0,0.25); color: var(--bone); font: inherit; font-size: 13px; cursor: pointer; }
.adm-btn:hover { border-color: var(--gold); }
.adm-btn.is-primary { background: var(--gold); color: #1a1208; font-weight: 700; border-color: var(--gold); }
.adm-link { background: none; border: 0; padding: 0; color: var(--gold); font: inherit; font-size: 13px; cursor: pointer; text-decoration: underline; text-underline-offset: 3px; }
.adm-wrap { max-width: 1240px; margin: 0 auto; padding: 18px 24px 80px; display: grid; gap: 12px; }
.adm-note, .adm-gate { padding: 14px 16px; border-radius: 12px; border: 1px solid rgba(232,176,75,0.4); background: rgba(232,176,75,0.07); font-size: 14.5px; line-height: 1.6; color: #e6d8bf; }
.adm-note strong { color: var(--gold-hi); }
.adm-section { padding: 26px 0 8px; border-bottom: 1px solid var(--line-soft); display: grid; gap: 14px; }
.adm-section h2 { margin: 0; font-family: var(--display); font-size: 28px; color: var(--bone); }
.adm-lead { margin: -6px 0 0; font-size: 14px; color: var(--ash); max-width: 80ch; line-height: 1.55; }
.adm-section h3 { margin: 0 0 8px; font-size: 14px; font-weight: 600; color: var(--bone); }
.adm-tiles { display: grid; grid-template-columns: repeat(auto-fill, minmax(170px, 1fr)); gap: 10px; }
.adm-tile { display: grid; gap: 2px; padding: 12px 14px; border-radius: 10px; background: var(--adm-surface); border: 1px solid var(--line-soft); }
.adm-tile-label { font-size: 12.5px; color: var(--ash); }
.adm-tile strong { font-size: 20px; font-weight: 700; color: var(--bone); font-variant-numeric: tabular-nums; }
.adm-tile.is-big strong { font-size: 28px; color: var(--gold-hi); }
.adm-tile-hint { font-size: 12px; color: var(--ash-2, #8a7d68); }
.adm-money { padding: 14px 16px; border-radius: 12px; background: var(--adm-surface); border: 1px solid var(--line); max-width: 520px; }
.adm-money dl { margin: 0; display: grid; gap: 6px; }
.adm-money dl div { display: flex; justify-content: space-between; gap: 16px; font-size: 14.5px; color: #e6d8bf; }
.adm-money dt { color: var(--ash); } .adm-money dd { margin: 0; font-variant-numeric: tabular-nums; }
.adm-money .is-total { padding-top: 8px; margin-top: 2px; border-top: 1px solid var(--line); font-weight: 700; }
.adm-money .is-total dd { color: var(--gold-hi); font-size: 18px; } .adm-money .is-neg { color: #ff8f80 !important; }
.adm-fine { margin: 6px 0 0; font-size: 12.5px; color: var(--ash); }
.adm-chart { margin: 0; padding: 14px 16px; border-radius: 12px; background: var(--adm-surface); border: 1px solid var(--line-soft); }
.adm-chart figcaption { display: flex; flex-wrap: wrap; gap: 6px 16px; align-items: baseline; margin-bottom: 8px; }
.adm-chart figcaption h3 { margin: 0; }
.adm-chart-read { font-size: 13px; color: #e6d8bf; font-variant-numeric: tabular-nums; flex: 1; }
.adm-chart svg { display: block; width: 100%; height: auto; }
.adm-bar { fill: var(--adm-mark); } .adm-bar.is-hover { fill: var(--adm-mark-hi); }
.adm-grid { stroke: rgba(232,176,75,0.08); stroke-width: 1; } .adm-axis { stroke: rgba(232,176,75,0.25); stroke-width: 1; }
.adm-tick { fill: var(--ash); font-size: 11px; }
.adm-table { padding: 14px 16px; border-radius: 12px; background: var(--adm-surface); border: 1px solid var(--line-soft); }
.adm-table-scroll { overflow-x: auto; }
.adm-table table, .adm-chart table { width: 100%; border-collapse: collapse; font-size: 13.5px; }
.adm-table th, .adm-chart th { text-align: left; font-weight: 600; font-size: 12.5px; color: var(--ash); padding: 6px 10px; border-bottom: 1px solid var(--line); white-space: nowrap; }
.adm-table td, .adm-chart td { padding: 7px 10px; border-bottom: 1px solid var(--line-soft); color: #e6d8bf; font-variant-numeric: tabular-nums; }
.adm-empty { margin: 0; font-size: 13.5px; color: var(--ash); }
.adm-grid2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
.adm-meters { padding: 14px 16px; border-radius: 12px; background: var(--adm-surface); border: 1px solid var(--line-soft); }
.adm-meters ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; }
.adm-meters li { display: grid; grid-template-columns: minmax(90px, 140px) 1fr auto; gap: 10px; align-items: center; font-size: 13.5px; color: #e6d8bf; }
.adm-m-track { height: 10px; border-radius: 0 4px 4px 0; background: rgba(232,176,75,0.08); overflow: hidden; }
.adm-m-track span { display: block; height: 100%; border-radius: 0 4px 4px 0; background: var(--adm-mark); }
.adm-m-val { font-variant-numeric: tabular-nums; } .adm-m-val em { font-style: normal; color: var(--ash); margin-left: 4px; }
.adm-ret { display: grid; gap: 4px; }
.adm-table-head { display: flex; flex-wrap: wrap; gap: 4px 14px; align-items: baseline; justify-content: space-between; margin-bottom: 8px; }
.adm-table-head h3 { margin: 0; }
.adm-link:disabled { opacity: 0.4; cursor: default; text-decoration: none; }
.adm-alerts { display: grid; gap: 8px; padding-top: 6px; }
.adm-alert { margin: 0; padding: 10px 14px; border-radius: 10px; font-size: 14px; line-height: 1.5; color: #efe5d2; border: 1px solid var(--line); background: var(--adm-surface); }
.adm-alert.is-bad { border-color: rgba(255,120,100,0.6); background: rgba(120,30,20,0.35); }
.adm-alert.is-warn { border-color: rgba(232,176,75,0.6); background: rgba(120,80,20,0.3); }
.adm-alert.is-good { border-color: rgba(120,200,120,0.55); background: rgba(30,90,40,0.3); }
.adm-alert.is-calm { color: var(--ash); }
.adm-funnel { list-style: none; margin: 0; padding: 14px 16px; border-radius: 12px; background: var(--adm-surface); border: 1px solid var(--line-soft); display: grid; gap: 8px; }
.adm-funnel li { position: relative; display: grid; grid-template-columns: minmax(180px, 260px) 120px 1fr; gap: 12px; align-items: center; padding: 8px 10px; border-radius: 8px; overflow: hidden; font-size: 14px; color: #efe5d2; }
.adm-f-bar { position: absolute; left: 0; top: 0; bottom: 0; background: rgba(201,143,44,0.22); border-right: 2px solid var(--adm-mark); border-radius: 0 4px 4px 0; }
.adm-f-label, .adm-f-n, .adm-f-drop { position: relative; }
.adm-f-n { font-variant-numeric: tabular-nums; font-weight: 600; } .adm-f-n em { font-style: normal; color: var(--ash); font-weight: 400; margin-left: 4px; }
.adm-f-drop { font-size: 12.5px; color: #ffb3a6; }
@media (max-width: 700px) { .adm-funnel li { grid-template-columns: 1fr auto; } .adm-f-drop { grid-column: 1 / -1; } }
.adm-form { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)) auto; gap: 10px; align-items: end; padding: 14px 16px; border-radius: 12px; background: var(--adm-surface); border: 1px solid var(--line-soft); }
.adm-form label { display: grid; gap: 4px; font-size: 12.5px; color: var(--ash); }
.adm-form input { padding: 8px 10px; border-radius: 8px; border: 1px solid var(--line); background: rgba(0,0,0,0.35); color: var(--bone); font: inherit; font-size: 14px; }
.adm-form .adm-fine { grid-column: 1 / -1; }
@media (max-width: 860px) {
  .adm-grid2 { grid-template-columns: 1fr; }
  .adm-form { grid-template-columns: 1fr 1fr; }
}
`;
