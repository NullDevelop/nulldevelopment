import {
	Document,
	Image,
	Page,
	StyleSheet,
	Text,
	View,
} from '@react-pdf/renderer'
import {
	describeBonusRenewal,
	describePayment,
	formatCurrency,
	formatDate,
} from '@/lib/billing-format'
import { company, companyAddress } from '@/lib/company'
import { clauseSections } from '../contract-clauses'
import { N3_MARK_DATA_URI } from './brand-mark'

const COPPER = '#C97855'
const CHARCOAL = '#171A1E'
const IVORY = '#F3F1EB'
const STEEL = '#AAB0B4'
const GRAPHITE = '#626B72'
const MUTED = '#7A8189'
const LINE = '#DCDCD6'
const SOFT = '#F6F4EF'

const styles = StyleSheet.create({
	page: {
		fontFamily: 'Helvetica',
		fontSize: 9,
		lineHeight: 1.5,
		color: CHARCOAL,
		padding: 40,
		paddingBottom: 56,
	},
	header: {
		flexDirection: 'row',
		justifyContent: 'space-between',
		alignItems: 'flex-start',
		paddingBottom: 16,
		marginBottom: 24,
		borderBottomWidth: 2,
		borderBottomColor: COPPER,
	},
	brandRow: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 8,
		marginBottom: 4,
	},
	brandMark: { width: 34, height: 28 },
	brandName: {
		fontSize: 14,
		fontWeight: 700,
		letterSpacing: 2.4,
		lineHeight: 1.1,
	},
	brandSub: {
		fontSize: 7.5,
		fontWeight: 700,
		letterSpacing: 2.2,
		color: GRAPHITE,
		marginTop: 2,
	},
	brandTagline: {
		fontSize: 6.5,
		letterSpacing: 1.2,
		color: STEEL,
		marginTop: 3,
	},
	brandMeta: { fontSize: 7, color: MUTED },
	docLabel: {
		fontSize: 8,
		fontWeight: 700,
		color: COPPER,
		letterSpacing: 1.2,
		textTransform: 'uppercase',
	},
	docNumber: { fontSize: 10, fontWeight: 700, marginTop: 2 },
	title: {
		fontSize: 21,
		fontWeight: 700,
		letterSpacing: -0.6,
		lineHeight: 1.3,
		marginBottom: 4,
	},
	subtitle: { fontSize: 9, color: MUTED, marginBottom: 20 },
	sectionTitle: {
		fontSize: 11,
		fontWeight: 700,
		marginBottom: 8,
	},
	box: {
		backgroundColor: SOFT,
		borderRadius: 4,
		padding: 12,
		marginBottom: 18,
	},
	row: { flexDirection: 'row', gap: 16, marginBottom: 16 },
	block: { flex: 1 },
	label: {
		fontSize: 7,
		fontWeight: 700,
		color: MUTED,
		letterSpacing: 1,
		textTransform: 'uppercase',
		marginBottom: 3,
	},
	value: { fontSize: 10, fontWeight: 700 },
	subValue: { fontSize: 8, color: MUTED, marginTop: 2 },
	description: { fontSize: 9, color: '#4B5563' },
	scopeNote: { fontSize: 8, color: MUTED, marginBottom: 10 },
	itemBlock: {
		backgroundColor: SOFT,
		borderLeftWidth: 2,
		borderLeftColor: COPPER,
		borderRadius: 3,
		padding: 10,
		marginBottom: 10,
		wrap: 'nowrap',
	},
	itemHeading: {
		flexDirection: 'row',
		justifyContent: 'space-between',
		gap: 12,
		marginBottom: 5,
	},
	itemTitle: { flex: 1, fontSize: 9, fontWeight: 700, paddingRight: 4 },
	itemMeta: { fontSize: 8, color: MUTED, textAlign: 'right' },
	itemDescription: {
		fontSize: 8.5,
		lineHeight: 1.55,
		color: '#4B5563',
	},
	itemMonthly: {
		fontSize: 8,
		color: COPPER,
		marginTop: 5,
	},
	summary: {
		marginLeft: 'auto',
		width: 220,
		marginTop: 16,
		marginBottom: 20,
	},
	summaryRow: {
		flexDirection: 'row',
		justifyContent: 'space-between',
		paddingVertical: 3,
	},
	summaryLabel: { fontSize: 9, color: MUTED },
	summaryValue: { fontSize: 9, fontWeight: 700 },
	totalRow: {
		flexDirection: 'row',
		justifyContent: 'space-between',
		backgroundColor: CHARCOAL,
		padding: 10,
		borderRadius: 3,
		marginTop: 6,
	},
	totalLabel: { fontSize: 8, color: IVORY, textTransform: 'uppercase' },
	totalValue: { fontSize: 13, fontWeight: 700, color: IVORY },
	clause: { marginBottom: 14 },
	clauseBox: { backgroundColor: SOFT, borderRadius: 3, padding: 10 },
	clauseText: { fontSize: 9, color: '#4B5563' },
	signatures: {
		flexDirection: 'row',
		justifyContent: 'space-between',
		marginTop: 28,
		paddingTop: 18,
		borderTopWidth: 1,
		borderTopColor: LINE,
	},
	signature: { width: '45%' },
	signatureRole: {
		fontSize: 7,
		fontWeight: 700,
		color: MUTED,
		textTransform: 'uppercase',
		letterSpacing: 1,
		marginBottom: 6,
	},
	signatureLine: { borderBottomWidth: 1, borderBottomColor: MUTED, height: 34 },
	signatureName: { fontSize: 8, fontWeight: 700, marginTop: 4 },
	signatureMeta: { fontSize: 7, color: MUTED, marginTop: 2 },
	footer: {
		position: 'absolute',
		bottom: 24,
		left: 40,
		right: 40,
		flexDirection: 'row',
		justifyContent: 'space-between',
		fontSize: 7,
		color: MUTED,
	},
})

export interface PdfQuoteItem {
	name: string
	description?: string | null
	hours: number
	unitValue: number
	monthlyFee: number
	monthlyDuration: number
}

export interface PdfQuoteBonus {
	name: string
	freeMonths: number
	renewalFee: number
	renewalCycle: string
}

export interface PdfQuote {
	number: string
	title: string
	description?: string | null
	status: string
	clientName: string
	clientEmail?: string | null
	clientPhone?: string | null
	hourlyRate: number
	discount: number
	urgencyFee: number
	entryAmount: number
	installments: number
	totalHours: number
	totalValue: number
	monthlyTotal: number
	expirationDate?: Date | string | null
	signerName?: string | null
	signatureHash?: string | null
	signedAt?: Date | string | null
	items: PdfQuoteItem[]
	bonuses?: PdfQuoteBonus[]
}

export interface PdfContract {
	number: string
	title: string
	status: string
	clientName: string
	clientEmail?: string | null
	clientDocument?: string | null
	clientAddress?: string | null
	objectClause?: string | null
	timelineClause?: string | null
	paymentClause?: string | null
	ipClause?: string | null
	warrantyClause?: string | null
	lateClause?: string | null
	terminationClause?: string | null
	forumClause?: string | null
	totalValue: number
	startDate?: Date | string | null
	endDate?: Date | string | null
	providerSigned: boolean
	providerSignerName?: string | null
	providerSignatureHash?: string | null
	clientSigned: boolean
	clientSignerName?: string | null
	clientSignatureHash?: string | null
}

function Header({ label, reference }: { label: string; reference: string }) {
	return (
		<View style={styles.header}>
			<View>
				<View style={styles.brandRow}>
					<Image src={N3_MARK_DATA_URI} style={styles.brandMark} />
					<View>
						<Text style={styles.brandName}>NULL</Text>
						<Text style={styles.brandSub}>DEVELOPMENT</Text>
						<Text style={styles.brandTagline}>
							TECNOLOGIA PARA O TRABALHO REAL
						</Text>
					</View>
				</View>
				<Text style={styles.brandMeta}>
					{company.legalName} · {company.legalStatus}
				</Text>
			</View>
			<View>
				<Text style={styles.docLabel}>{label}</Text>
				<Text style={styles.docNumber}>{reference}</Text>
			</View>
		</View>
	)
}

function Footer({ label }: { label: string }) {
	return (
		<View style={styles.footer} fixed>
			<View>
				<Text>{label} · Null Development</Text>
				<Text>
					CNPJ {company.cnpj} · {companyAddress}
				</Text>
				<Text>
					{company.email} · {company.phone}
				</Text>
			</View>
			<Text
				render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`}
			/>
		</View>
	)
}

export function QuotePdf({ quote }: { quote: PdfQuote }) {
	const payment = describePayment(
		quote.totalValue,
		quote.entryAmount,
		quote.installments,
		quote.monthlyTotal,
	)

	return (
		<Document>
			<Page size="A4" style={styles.page}>
				<Header label="Proposta comercial" reference={quote.number} />
				<Text style={styles.title}>{quote.title}</Text>
				<Text style={styles.subtitle}>
					Gerada em {formatDate(new Date())} · Validade até{' '}
					{formatDate(quote.expirationDate)}
				</Text>

				<View style={styles.row}>
					<View style={styles.block}>
						<Text style={styles.label}>Contratante</Text>
						<Text style={styles.value}>{quote.clientName}</Text>
						<Text style={styles.subValue}>{quote.clientEmail ?? '—'}</Text>
						{quote.clientPhone ? (
							<Text style={styles.subValue}>{quote.clientPhone}</Text>
						) : null}
					</View>
					<View style={styles.block}>
						<Text style={styles.label}>Valor da hora</Text>
						<Text style={styles.value}>{formatCurrency(quote.hourlyRate)}</Text>
						<Text style={styles.subValue}>
							{quote.totalHours} horas estimadas
						</Text>
					</View>
				</View>

				{quote.description ? (
					<View style={styles.box}>
						<Text style={styles.label}>Resumo</Text>
						<Text style={styles.description}>{quote.description}</Text>
					</View>
				) : null}

				<Text style={styles.sectionTitle}>Escopo e investimento</Text>
				<Text style={styles.scopeNote}>
					Cada entrega abaixo é descrita em detalhes para servir como base do
					trabalho contratado.
				</Text>
				{quote.items.map((item, index) => (
					<View key={`${item.name}-${index}`} style={styles.itemBlock}>
						<View style={styles.itemHeading}>
							<Text style={styles.itemTitle}>
								{String(index + 1).padStart(2, '0')} · {item.name}
							</Text>
							<Text style={styles.itemMeta}>
								{item.hours}h · {formatCurrency(item.unitValue)}
							</Text>
						</View>
						<Text style={styles.itemDescription}>
							{item.description || 'Escopo detalhado a definir em conjunto.'}
						</Text>
						{item.monthlyFee > 0 ? (
							<Text style={styles.itemMonthly}>
								Mensalidade de {formatCurrency(item.monthlyFee)} por mês
								{item.monthlyDuration > 0
									? ` · validade de ${item.monthlyDuration} meses`
									: ''}
							</Text>
						) : null}
					</View>
				))}

				{quote.bonuses && quote.bonuses.length > 0 ? (
					<View style={styles.box}>
						<Text style={styles.label}>Gratuidades incluídas</Text>
						{quote.bonuses.map((bonus, index) => (
							<Text key={`${bonus.name}-${index}`} style={styles.description}>
								{bonus.name}: {describeBonusRenewal(bonus)}
							</Text>
						))}
					</View>
				) : null}

				<View style={styles.summary}>
					<View style={styles.summaryRow}>
						<Text style={styles.summaryLabel}>Subtotal</Text>
						<Text style={styles.summaryValue}>
							{formatCurrency(quote.totalHours * quote.hourlyRate)}
						</Text>
					</View>
					{quote.discount > 0 ? (
						<View style={styles.summaryRow}>
							<Text style={styles.summaryLabel}>Desconto</Text>
							<Text style={styles.summaryValue}>
								-
								{formatCurrency(
									quote.totalHours * quote.hourlyRate * (quote.discount / 100),
								)}
							</Text>
						</View>
					) : null}
					{quote.urgencyFee > 0 ? (
						<View style={styles.summaryRow}>
							<Text style={styles.summaryLabel}>Urgência</Text>
							<Text style={styles.summaryValue}>
								+
								{formatCurrency(
									quote.totalHours *
										quote.hourlyRate *
										(quote.urgencyFee / 100),
								)}
							</Text>
						</View>
					) : null}
					<View style={styles.totalRow}>
						<Text style={styles.totalLabel}>Total</Text>
						<Text style={styles.totalValue}>
							{formatCurrency(quote.totalValue)}
						</Text>
					</View>
				</View>

				<View style={styles.box}>
					<Text style={styles.label}>Condições comerciais</Text>
					{payment.lines.map((line) => (
						<Text key={line} style={styles.description}>
							{line}
						</Text>
					))}
				</View>

				<View style={styles.signatures}>
					<View style={styles.signature}>
						<Text style={styles.signatureRole}>Contratado</Text>
						<View style={styles.signatureLine} />
						<Text style={styles.signatureName}>{company.ownerName}</Text>
						<Text style={styles.signatureMeta}>
							{quote.signatureHash ?? 'Assinatura pendente'}
						</Text>
					</View>
					<View style={styles.signature}>
						<Text style={styles.signatureRole}>Contratante</Text>
						<View style={styles.signatureLine} />
						<Text style={styles.signatureName}>
							{quote.signerName ?? 'Aguardando aprovação'}
						</Text>
						<Text style={styles.signatureMeta}>
							{quote.signedAt ? formatDate(quote.signedAt) : '—'}
						</Text>
					</View>
				</View>

				<Footer label={`Proposta ${quote.number}`} />
			</Page>
		</Document>
	)
}

// Cláusulas curtas vão inteiras para a página seguinte; só as maiores que isso
// podem ser divididas, e sempre entre linhas.
const MAX_UNSPLIT_LINES = 30

function Clause({ title, text }: { title: string; text: string }) {
	const lines = text.split(/\r?\n/)
	const printed = lines.reduce(
		(total, line) => total + Math.max(1, Math.ceil(line.length / 110)),
		0,
	)

	return (
		<View style={styles.clause} wrap={printed > MAX_UNSPLIT_LINES}>
			<Text style={styles.sectionTitle} minPresenceAhead={60}>
				{title}
			</Text>
			<View style={styles.clauseBox}>
				{lines.map((line, index) => (
					// biome-ignore lint/suspicious/noArrayIndexKey: linhas fixas de um texto
					<Text key={index} style={styles.clauseText}>
						{line || ' '}
					</Text>
				))}
			</View>
		</View>
	)
}

export function ContractPdf({ contract }: { contract: PdfContract }) {
	return (
		<Document>
			<Page size="A4" style={styles.page}>
				<Header label="Contrato" reference={contract.number} />
				<Text style={styles.title}>{contract.title}</Text>
				<Text style={styles.subtitle}>
					{contract.startDate
						? contract.endDate
							? `${formatDate(contract.startDate)} a ${formatDate(contract.endDate)}`
							: `Início em ${formatDate(contract.startDate)}`
						: ' '}
				</Text>

				<View style={styles.row}>
					<View style={styles.block}>
						<Text style={styles.label}>Contratado</Text>
						<Text style={styles.value}>{company.legalName}</Text>
						<Text style={styles.subValue}>CNPJ {company.cnpj}</Text>
						<Text style={styles.subValue}>{companyAddress}</Text>
						<Text style={styles.subValue}>
							{company.email} · {company.phone}
						</Text>
					</View>
					<View style={styles.block}>
						<Text style={styles.label}>Contratante</Text>
						<Text style={styles.value}>{contract.clientName}</Text>
						<Text style={styles.subValue}>{contract.clientEmail ?? '—'}</Text>
						{contract.clientDocument ? (
							<Text style={styles.subValue}>
								CPF/CNPJ {contract.clientDocument}
							</Text>
						) : null}
						{contract.clientAddress ? (
							<Text style={styles.subValue}>{contract.clientAddress}</Text>
						) : null}
					</View>
				</View>

				{clauseSections.map(([key, title]) =>
					contract[key] ? (
						<Clause key={title} title={title} text={contract[key]} />
					) : null,
				)}

				<View style={styles.totalRow} wrap={false}>
					<Text style={styles.totalLabel}>Valor total</Text>
					<Text style={styles.totalValue}>
						{formatCurrency(contract.totalValue)}
					</Text>
				</View>

				<View style={styles.signatures} wrap={false}>
					<View style={styles.signature}>
						<Text style={styles.signatureRole}>Contratado</Text>
						<View style={styles.signatureLine} />
						<Text style={styles.signatureName}>
							{contract.providerSignerName ?? company.ownerName}
						</Text>
						<Text style={styles.signatureMeta}>
							{contract.providerSignatureHash ?? 'Assinatura pendente'}
						</Text>
					</View>
					<View style={styles.signature}>
						<Text style={styles.signatureRole}>Contratante</Text>
						<View style={styles.signatureLine} />
						<Text style={styles.signatureName}>
							{contract.clientSignerName ?? 'Aguardando assinatura'}
						</Text>
						<Text style={styles.signatureMeta}>
							{contract.clientSignatureHash ?? '—'}
						</Text>
					</View>
				</View>

				<Footer label={`Contrato ${contract.number}`} />
			</Page>
		</Document>
	)
}
