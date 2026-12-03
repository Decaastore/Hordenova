# Criadores e Recompensas da Live — o que fazer no dia de ligar o servidor

O que já funciona sem servidor:

- Página **Criadores** (rodapé da Home) com as regras, os ganhos e o botão de inscrição (abre o Suporte já preenchido).
- **Código de criador na Loja** e o link do criador (`https://hordenova.vercel.app/?criador=CODIGO`): o jogador ganha o Estandarte e a Moldura do Apoiador no Duelo, e o código fica na conta para as compras.
- Os códigos aprovados ficam em `src/config/creators.ts` (lista `CREATORS`). Para aprovar um criador antes do servidor, é só pedir para adicionar o código dele ali.

O que liga com o servidor (Supabase):

1. Rodar no SQL Editor, nesta ordem: `0001_init.sql`, `0002_support_tickets.sql`, `0003_creators_and_live.sql`, `0004_admin_analytics.sql`.
2. Colocar o seu e-mail em `support_admins` (está explicado no topo do `0002`). É com ele que você aprova criadores e lê as inscrições.
3. Na Vercel, as variáveis `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`.
4. Os criadores passam a ser aprovados na tabela `creators` (status `APPROVED`); o site passa a ler a lista de lá.

Recompensas da Live (Twitch):

1. Criar o app do HORDE NOVA em https://dev.twitch.tv/console/apps e anotar o Client ID e o Client Secret.
2. No Supabase → Authentication → Providers, ligar a **Twitch** com esse Client ID/Secret (é assim que o jogador vincula a Twitch dele).
3. Publicar as funções `supabase/functions/live-watch` e `supabase/functions/creator-connect`, com os segredos: `TWITCH_CLIENT_ID`, `TWITCH_CLIENT_SECRET`, `HORDENOVA_TWITCH_GAME_ID` (id da categoria HORDE NOVA na Twitch), `CRON_SECRET` (senha longa) e `SITE_URL`.
4. Agendar a `live-watch` a cada 5 minutos, enviando o cabeçalho `x-cron-secret`.
5. Cada criador aprovado conecta a Twitch dele uma vez pelo link explicado no topo de `creator-connect/index.ts`.
6. Ligar `LIVE_REWARDS_ENABLED = true` em `src/config/liveRewards.ts`: a seção aparece na página Criadores e os visuais da Live aparecem na loja do Duelo.

Pagamento dos criadores: quando as compras com dinheiro abrirem, o servidor de pagamento grava cada compra com código em `creator_sales`; a visão `creator_monthly_sales` mostra o total do mês por criador para o pagamento.

## Painel de Admin

Endereço: `https://hordenova.vercel.app/?admin` (não tem link no site).

- **Antes do servidor:** mostra só os dados do aparelho em que você abrir (para ver funcionando).
- **Depois do servidor:** entre com o e-mail que está em `support_admins` e o painel mostra todos os jogadores, atualizando sozinho a cada minuto. Ele mostra:
  - dinheiro: o que entrou, reembolsos, taxas, parte dos criadores, divulgação e o que sobra no mês;
  - jogadores: ativos, novos, quantos voltam;
  - de onde vêm: criadores, campanhas `utm_source` e outros sites;
  - aparelhos, controle, até onde chegam, economia das gemas, suporte e Live.
- **O que já está pronto:** o jogo já guarda os eventos em cada aparelho e envia sozinho quando o servidor ligar (`telemetry_events`).
- **Compras:** o servidor de pagamento precisa gravar cada compra em `purchases`, com `provider_ref` único e, quando houver, o `creator_code`. Reembolso: mudar o `status` para `REFUNDED`.
- **Divulgação:** lance os gastos no próprio painel, na seção Divulgação.
- **Limpeza:** agende `select public.prune_telemetry();` uma vez por semana em Database → Cron. Ela apaga eventos com mais de 13 meses.
- **Privacidade (LGPD):** antes de ligar, publique no site um aviso de privacidade dizendo que o jogo registra dados anônimos de uso. Esses dados são: tipo de aparelho, jeito de jogar, idioma, de onde veio, tempo de jogo, progresso e gastos de gemas. Diga também que é sem nome nem e-mail e para que servem: melhorar o jogo e pagar os criadores.
