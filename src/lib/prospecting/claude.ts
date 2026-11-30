import { type Llm, LlmRefusal } from './llm'

const CLAUDE_URL = 'https://api.anthropic.com/v1/messages'

interface ClaudeBlock {
	type: string
	text?: string
}

interface ClaudeResponse {
	stop_reason?: string
	content?: ClaudeBlock[]
}

/** Traduz os erros da API para mensagens que o painel mostra ao usuário. */
export function claudeErrorMessage(status: number, detail: string): string {
	if (status === 401 || status === 403) {
		return 'ANTHROPIC_API_KEY recusada pela Anthropic — confira a chave no .env e reinicie o servidor.'
	}
	if (status === 429) {
		return 'Limite de requisições da Claude atingido. Tente de novo em alguns segundos.'
	}
	if (status === 400) {
		if (/credit balance/i.test(detail)) {
			return 'Sua conta da Anthropic está sem créditos. Adicione saldo em Plans & Billing no Console (platform.claude.com) e tente de novo.'
		}
		if (/workspace/i.test(detail)) {
			return (
				'Sua chave da Anthropic não está ligada a um workspace. Crie a chave dentro de um workspace no Console, ' +
				'ou defina ANTHROPIC_WORKSPACE_ID no .env (o ID aparece em Settings > Workspaces) e reinicie o servidor.'
			)
		}
		return `Pedido recusado pela Claude: ${detail}`
	}
	return `Claude API ${status}${detail ? `: ${detail}` : ''}`
}

/** Cliente Claude via `fetch` (sem o SDK), com a mesma interface dos demais provedores. */
export function createClaudeLlm(
	apiKey: string,
	model: string,
	workspaceId = '',
): Llm {
	return {
		name: 'claude',
		model,

		async complete({ system, messages }) {
			let response: Response
			try {
				response = await fetch(CLAUDE_URL, {
					method: 'POST',
					headers: {
						'Content-Type': 'application/json',
						'x-api-key': apiKey,
						'anthropic-version': '2023-06-01',
						...(workspaceId ? { 'anthropic-workspace-id': workspaceId } : {}),
					},
					body: JSON.stringify({
						model,
						// Mensagens de WhatsApp são curtas; o modelo mais barato dispensa o raciocínio estendido.
						max_tokens: 1024,
						thinking: { type: 'disabled' },
						system,
						messages,
					}),
				})
			} catch (err) {
				throw new Error(
					'Não foi possível falar com a API da Anthropic. Confira a conexão com a internet.',
					{ cause: err },
				)
			}

			if (!response.ok) {
				let detail = ''
				try {
					const body = (await response.json()) as {
						error?: { message?: string }
					}
					detail = body.error?.message || ''
				} catch {
					detail = ''
				}
				throw new Error(claudeErrorMessage(response.status, detail))
			}

			const data = (await response.json()) as ClaudeResponse
			if (data.stop_reason === 'refusal') throw new LlmRefusal()

			return (data.content ?? [])
				.filter(
					(block): block is ClaudeBlock & { text: string } =>
						block.type === 'text' && typeof block.text === 'string',
				)
				.map((block) => block.text)
				.join('')
		},
	}
}
