# Melhorias de produto — inSeries

Leitura de 31/12/2026 sobre o estado do produto (código + site no ar).
O inSeries já tem superfície de sobra (catálogo, progresso, calendário, listas,
feed, recomendações, gamificação, recap, admin). O gargalo
não é falta de feature: é **ativação, retenção e aquisição**. As melhorias
abaixo estão ordenadas por impacto nesse funil.

## Já implementado nesta rodada

- **Retenção D1/D7/D30** no painel `/admin/funnel`, a partir de login e
  episódio marcado, só com coorte velha o bastante para medir.
- **Filtro "nos meus streamings"** no catálogo (`/series?meus=1`), usando os
  streamings marcados no onboarding e editáveis em Configurações → Perfil.
- **Automação social de posts removida** a pedido do operador: pacote
  `packages/social-automation`, painel `/admin/social`, APIs, componentes,
  scripts e as 4 tabelas exclusivas dela. A parte social do produto
  (feed, listas, reviews, seguir usuários) não foi tocada.

- **Analytics de funil próprio**: tabela `ProductEvent` (sem PII, allowlist de
  eventos), eventos de landing/cadastro/onboarding/primeira série/primeiro
  episódio/push/compartilhamento/reset, e painel em `/admin/funnel` com
  pessoas distintas e conversão por etapa nos últimos 30 dias.
- **Cards de compartilhamento**: lista pública com metadata + imagem OG
  (posters) e botão compartilhar; recap com link público opt-in revogável
  (`/recap/compartilhado/<token>`), página pública e card OG próprios.
- **Recuperação de senha pelo Gmail (SMTP, custo zero)**: `/forgot-password`
  e `/reset-password`, token de uso único com hash no banco e expiração de
  60 minutos, resposta genérica anti-enumeração e rate limit. Requer senha
  de app do Gmail nas variáveis `SMTP_*` (ver `.env.example`); limite de
  ~500 e-mails/dia da conta.

- **Onboarding de 1 minuto**: cadastro cai em `/onboarding` para escolher
  séries que já assiste (entram como "Assistindo"), streamings que assina
  (`User.streamingProviders`) e ativar o aviso de episódio novo. Conta antiga
  sem nenhuma série também passa por ele; quem já acompanha foi marcado como
  concluído no backfill da migration.
- **Push de episódio novo (Web Push/VAPID, custo zero)**: opt-in no onboarding
  e em Configurações → Notificações, inscrição por dispositivo
  (`PushSubscription`), um push resumido por usuário na rodada diária do cron
  e limpeza automática de inscrições mortas. Exige gerar as chaves VAPID uma
  vez e definir as variáveis no ambiente (ver `.env.example`); sem elas, o
  push fica desligado e a notificação in-app continua funcionando.
- **Janela de episódio novo de 7 dias**: a notificação não dispara mais para
  o catálogo antigo inteiro de uma série recém-adicionada.

- **Notificação de episódio novo automática**: existia a geração
  (`generateNewEpisodeAvailableNotifications`), mas só rodava manualmente.
  Agora é cron diário (`/api/cron/episode-notifications`, 13h UTC = 10h BRT),
  fail-closed por `CRON_SECRET`. É a promessa central da landing
  ("nunca perca o próximo episódio") funcionando sozinha.
- **SEO e compartilhamento**: `robots.txt`, `sitemap.xml` (rotas públicas +
  até 5 mil séries mais populares, regenerado 1x/dia), Open Graph/Twitter no
  layout e metadata dinâmica por série (título, sinopse, imagem, canonical).
  Antes, link colado no WhatsApp/X mostrava o título genérico do site e
  nenhuma página de série era descoberta pelo Google.

## Próximo lote recomendado (ativação)

1. ~~**Recuperação de senha por e-mail**~~ — implementada via SMTP do
   Gmail do operador (ver acima). Se o volume passar do limite do Gmail,
   migrar para provedor transacional trocando só as variáveis `SMTP_*`.
2. ~~**Onboarding de 1 minuto**~~ — implementado (ver acima). Evolução
   natural: oferecer a importação do TV Time dentro do próprio onboarding.
3. **Login social (Google)** — reduz atrito de cadastro; avaliar custo de
   manter auth própria + OAuth lado a lado.

## Retenção

4. ~~**Push no PWA (Web Push/VAPID)**~~ — implementado (ver acima).
   Evolução natural: horário silencioso configurável por usuário.
5. **Resumo semanal por e-mail** (opcional, opt-in): episódios da semana das
   séries acompanhadas + o que ficou pendente. Reusa o calendário existente.
6. **"Meus streamings"** — salvar quais serviços o usuário assina e filtrar
   descoberta/recomendações por "disponível no que eu já pago" (os
   `watchProviders` já são sincronizados; falta a preferência do usuário).

## Aquisição

7. **Páginas públicas ricas por série** — o SEO desta rodada é a base; o
   passo seguinte é conteúdo que ranqueia em pt-BR ("onde assistir X",
   "quando estreia a temporada Y"), gerado dos dados já sincronizados.
8. ~~**Cards de compartilhamento de lista/recap**~~ — implementados
   (ver acima). Falta o card de perfil público.
9. ~~**Analytics de produto**~~ — funil próprio implementado (ver acima).
   Evolução natural: retenção D1/D7/D30 a partir dos mesmos eventos.

## Monetização (depois de tração)

10. A área de apoiadores já existe; antes de cobrar, o produto precisa de
    usuários ativos semanais. Recursos candidatos a premium: estatísticas
    avançadas, recap completo, listas ilimitadas/privadas extras, push
    prioritário. Não antecipar paywall sem audiência.

## O que NÃO fazer agora

- Novas superfícies sociais (grupos, DMs, stories): o feed atual precisa de
  gente, não de mais formatos.
- App nativo: o PWA + push cobre o caso até haver tração que justifique lojas.
- Reescrever a automação social: ela já consome ~19% do código; o retorno
  vem de audiência, não de mais templates.
