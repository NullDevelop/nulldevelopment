# Mensalidades e anualidades dos clientes

## Intenção

Ver num só lugar o que cada cliente paga, quando vence e quem atrasou, sem
controlar de cabeça. Quando um vencimento chega, o site avisa **somente o dono**.

## Objetivos

- Cadastrar cobranças mensais e anuais, por cliente.
- Preencher a cobrança a partir de um orçamento (mensalidades dos itens e
  renovações das gratuidades).
- Marcar como recebido em um clique, lançando o valor no Financeiro.
- Avisar no painel e por e-mail.

## Fora do escopo

- Qualquer e-mail ou mensagem automática para o cliente.
- Pix, boleto ou integração com serviço de pagamento.

## Caminhos considerados

1. **Cadastro próprio de cobranças (escolhido como proposta).** Guarda cliente,
   vencimento e situação; o recebimento vai para o Financeiro.
2. **Reaproveitar os lançamentos fixos do Financeiro.** Menos código, mas eles
   não sabem se o mês foi pago, não têm anualidade nem cliente.

## A tela (`/dashboard/subscriptions`, "Mensalidades")

- Resumo: total mensal ativo, total anual ativo, quantas vencendo e atrasadas.
- Lista ordenada pelo vencimento, com situação: **atrasada**, **vence em breve**
  (7 dias na mensal, 30 na anual), **em dia** ou **encerrada**.
- Campos: cliente (cadastrado ou digitado), telefone, serviço, valor, ciclo
  (mensal ou anual) e próximo vencimento.
- **Recebi:** cria um recebimento no Financeiro (valor editável) e passa o
  vencimento para o ciclo seguinte. Dá para desfazer o último.
- **Cobrar no WhatsApp:** abre a conversa com a mensagem pronta (serviço, valor
  e vencimento). Quem envia é o dono.
- Atrasada: mostra o valor com multa de 2% e juros de 1% ao mês por dia, como na
  cláusula de atraso do contrato. A correção pelo IPCA não é calculada.
- Encerrar para de cobrar sem apagar o histórico.

## Avisos

- Cartão no painel inicial com as atrasadas e as que vencem em breve.
- E-mail para a empresa pelo mesmo agendamento diário dos domínios: ao entrar em
  "vence em breve", no dia do vencimento e uma vez por semana enquanto atrasada.
- Depende de `CRON_SECRET` e `RESEND_API_KEY` configuradas na Vercel.

## Restrições

- O banco é o mesmo em desenvolvimento e produção: a migração só roda com o OK
  do dono, e nada de dados de teste.
- Valores em centavos e datas no fuso de São Paulo, como no Financeiro.
- Um vencimento no dia 31 cai no último dia dos meses curtos e volta ao 31.

## Fica a critério de quem implementar

Nomes de tabelas e componentes, e o texto exato da mensagem e do e-mail.
