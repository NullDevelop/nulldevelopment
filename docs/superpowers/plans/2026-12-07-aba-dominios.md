# Aba Domínios — desenho aprovado e plano

**Objetivo:** cadastrar os domínios no painel e ver logo o que precisa pagar.

## Desenho (aprovado em 07/12/2026)

- Rota `/dashboard/domains`, item "Domínios" no menu, no padrão da tela de Clientes.
- Campos: domínio, data de expiração, contato (opcional).
- Status calculado pela data (fuso de São Paulo): vencido = Congelado, até 30 dias = Expirando, resto = Publicado.
- Lista ordenada pela expiração, com busca, editar, excluir e "Pagar" (abre o Registro.br) em Congelado/Expirando.
- Os 7 domínios atuais entram pela migração.
- Fora do escopo: avisos por e-mail e consulta automática ao Registro.br.

**Alternativas descartadas:** status manual (fica desatualizado); consulta automática (mais do que o pedido).

## Tarefas

1. `src/lib/domains.ts` + teste: `getDomainStatus(expiresOn, today)`, `todayInSaoPaulo()`, `formatDay()`. Datas como `AAAA-MM-DD`, para o fuso não mudar o dia.
2. Modelo `Domain` em `prisma/schema.prisma` e migração `20261207120000_add_domains`.
3. Página, ações e componente em `src/app/(auth)/dashboard/domains/`, permissões `billing:read` / `billing:write`.
4. Item no menu (`src/components/app-sidebar.tsx`).

**Verificação:** `npx tsx --test src/lib/domains.test.ts`, `npx tsc --noEmit`, `npx biome check`, `npm run build`. A migração só é aplicada com OK do dono.

## Aviso de vencimento (aprovado em 07/12/2026: e-mail e painel)

- Quadro no Dashboard com os domínios Congelados e Expirando.
- Cron da Vercel diário (8h de Brasília) em `/api/cron/domains`, protegido por `CRON_SECRET`.
- E-mail via Resend para o e-mail da empresa quando algum domínio faltar 30, 15, 7, 3, 1 ou 0 dias, e a cada 7 dias depois de vencido. Lista todos os pendentes.
- Sem tabela nova: se uma execução diária falhar, aquele marco é pulado.

**Alternativas descartadas:** só painel (depende de abrir o site); WhatsApp (a Evolution parece rodar local).
