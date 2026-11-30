function num(name: string, fallback: number): number {
	const raw = process.env[name]
	if (raw === undefined || raw.trim() === '') return fallback
	const value = Number(raw)
	return Number.isFinite(value) ? value : fallback
}

/** Provedor de IA das mensagens: Groq (gratuito) por padrão; AI_PROVIDER=claude usa a API da Anthropic. */
const provider: 'groq' | 'claude' =
	(process.env.AI_PROVIDER || '').trim().toLowerCase() === 'claude'
		? 'claude'
		: 'groq'

export const config = {
	provider,
	/** Chave, nome da variável e modelo do provedor ativo. */
	apiKey: (
		(provider === 'claude'
			? process.env.ANTHROPIC_API_KEY
			: process.env.GROQ_API_KEY) || ''
	).trim(),
	keyName: provider === 'claude' ? 'ANTHROPIC_API_KEY' : 'GROQ_API_KEY',
	model: (
		(provider === 'claude'
			? process.env.ANTHROPIC_MODEL || 'claude-haiku-4-5'
			: process.env.GROQ_MODEL) || 'qwen/qwen3.6-27b'
	).trim(),
	/** Criatividade da Groq (a API da Claude não aceita esse ajuste nos modelos atuais). */
	temp: process.env.GROQ_TEMP ? Number(process.env.GROQ_TEMP) : 0.7,
	/** Nome de quem escreve as mensagens. Sem ele, a apresentação fica só na função ("faço sites pra negócios da região"). */
	seller: (process.env.SELLER_NAME || '').trim(),
	workspaceId: (process.env.ANTHROPIC_WORKSPACE_ID || '').trim(),
	maxChars: process.env.MAX_CHARS ? Number(process.env.MAX_CHARS) : 520,
	evolution: {
		url: (process.env.EVOLUTION_URL || '').trim().replace(/\/+$/, ''),
		apiKey: (process.env.EVOLUTION_APIKEY || '').trim(),
		instance: (process.env.EVOLUTION_INSTANCE || 'nulldev').trim(),
		webhookUrl: (process.env.EVOLUTION_WEBHOOK_URL || '').trim(),
	},
	send: {
		dailyLimit: num('SEND_DAILY_LIMIT', 5),
		minGapSec: num('SEND_MIN_GAP_SEC', 40),
		maxGapSec: num('SEND_MAX_GAP_SEC', 120),
		startHour: num('SEND_START_HOUR', 8),
		endHour: num('SEND_END_HOUR', 18),
		workDays: (process.env.SEND_DAYS || '1,2,3,4,5')
			.split(',')
			.map((d) => Number(d.trim()))
			.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6),
		timeZone: (process.env.SEND_TZ || 'America/Sao_Paulo').trim(),
	},
}

export const evolutionConfigured = Boolean(
	config.evolution.url && config.evolution.apiKey,
)
