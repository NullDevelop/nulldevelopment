# Financeiro — desenho e plano

**Objetivo:** ter mais controle da empresa: o que entrou, o que saiu e para onde foi.

## Desenho (pedido em 07/12/2026: gastos e recebimentos)

- Rota `/dashboard/finance`, item "Financeiro" no menu.
- Por mês: Entrou, Saiu, Saldo, saldo do ano até o mês, gastos por categoria e a lista de lançamentos.
- Lançamento: tipo, descrição, categoria, valor em reais, data.
- Lançamento fixo é cadastrado uma vez e conta em todos os meses a partir da data, até o mês final (opcional).
- Para mudar o preço de um fixo: encerrar o antigo e criar outro, para não alterar o passado.
- Fora do escopo: vínculo com contratos e domínios, conversão de moeda, anexos.

**Alternativas descartadas:** rotina que grava uma linha por mês (pode falhar); copiar o mês à mão (fácil esquecer).

## Tarefas

1. `src/lib/finance.ts` + testes: valor em centavos, ocorrências do mês, totais.
2. Modelo `FinanceEntry` e migração `20261207130000_add_finance`.
3. Página, ações e componente em `src/app/(auth)/dashboard/finance/`, permissões `billing:*`; item no menu.

**Atenção:** o `.env` e a produção usam o mesmo banco; a migração só é aplicada com OK do dono.

**Ajuste (07/12/2026):** campo Conta/cartão (texto livre, com sugestões do que já foi usado) e máscara de moeda no valor.
