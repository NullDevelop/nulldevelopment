# Mensalidades — plano

**Desenho:** [../specs/2026-12-07-mensalidades-design.md](../specs/2026-12-07-mensalidades-design.md)

**Execução:** nesta sessão, em ordem. Nenhuma escrita no banco sem o OK do dono.

1. **Regras** (`src/lib/subscriptions.ts` + teste): próximo vencimento (dia 31),
   situação (7 dias na mensal, 30 na anual), multa e juros, dias de aviso,
   e-mail, link do WhatsApp e cobranças sugeridas pelo orçamento.
2. **Banco**: tabela `subscriptions` (com `endsOn`, a última cobrança de uma
   mensalidade com duração) e, em `finance_entries`, `subscriptionId` e `dueOn`,
   únicos juntos para o mesmo vencimento não ser recebido duas vezes.
3. **Tela** (`/dashboard/subscriptions`): lista, cadastro, "do orçamento",
   Recebi, desfazer, encerrar, WhatsApp; item no menu.
4. **Avisos**: cartão no painel e e-mail pela rota diária `/api/cron/domains`.
5. **Verificação**: testes, tipos, lint, build e a tela (depois da migração).

## Pontos de atenção

- Clique duplo em "Recebi" lança uma vez só.
- Excluir a cobrança não apaga o que já entrou no Financeiro.
- Telefone sem o 55 ou com máscara abre o WhatsApp certo.
