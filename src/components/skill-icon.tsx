import {
	Braces,
	Cpu,
	Database,
	Layers,
	Lightbulb,
	type LucideIcon,
	ShieldCheck,
} from 'lucide-react'
import type { SimpleIcon } from 'simple-icons'
import {
	siBiome,
	siCss,
	siDocker,
	siDotnet,
	siDrizzle,
	siExpress,
	siFastify,
	siGithubcopilot,
	siGooglegemini,
	siGrafana,
	siHtml5,
	siHuggingface,
	siJavascript,
	siKotlin,
	siLangchain,
	siMongodb,
	siNextdotjs,
	siNodedotjs,
	siNpm,
	siNuget,
	siOpenjdk,
	siPostgresql,
	siPulumi,
	siPython,
	siRabbitmq,
	siReact,
	siReacthookform,
	siReactquery,
	siReactrouter,
	siTailwindcss,
	siTurborepo,
	siTypescript,
	siVite,
	siZod,
} from 'simple-icons'

interface SkillIconProps {
	skill: string
	className?: string
}

type SkillIconMatch =
	| { pattern: RegExp; icon: SimpleIcon }
	| { pattern: RegExp; Icon: LucideIcon }

const skillIcons: SkillIconMatch[] = [
	{ pattern: /react query/i, icon: siReactquery },
	{ pattern: /react router/i, icon: siReactrouter },
	{ pattern: /react hook form/i, icon: siReacthookform },
	{ pattern: /turborepo/i, icon: siTurborepo },
	{ pattern: /react/i, icon: siReact },
	{ pattern: /tailwind/i, icon: siTailwindcss },
	{ pattern: /typescript/i, icon: siTypescript },
	{ pattern: /javascript/i, icon: siJavascript },
	{ pattern: /next\.?js/i, icon: siNextdotjs },
	{ pattern: /node[\s.]?js/i, icon: siNodedotjs },
	{ pattern: /fastify/i, icon: siFastify },
	{ pattern: /express/i, icon: siExpress },
	{ pattern: /npm/i, icon: siNpm },
	{ pattern: /postgresql/i, icon: siPostgresql },
	{ pattern: /drizzle/i, icon: siDrizzle },
	{ pattern: /mongodb/i, icon: siMongodb },
	{ pattern: /rabbitmq/i, icon: siRabbitmq },
	{ pattern: /grafana/i, icon: siGrafana },
	{ pattern: /pulumi/i, icon: siPulumi },
	{ pattern: /docker/i, icon: siDocker },
	{ pattern: /copilot/i, icon: siGithubcopilot },
	{ pattern: /agentes? de ia/i, icon: siLangchain },
	{ pattern: /llm|langchain/i, icon: siLangchain },
	{ pattern: /machine learning/i, icon: siHuggingface },
	{ pattern: /gemini/i, icon: siGooglegemini },
	{ pattern: /intelig[nêe]ncia artificial|\bIA\b/i, icon: siGooglegemini },
	{ pattern: /python/i, icon: siPython },
	{ pattern: /kotlin/i, icon: siKotlin },
	{ pattern: /openjdk|java(?!script)/i, icon: siOpenjdk },
	{ pattern: /c#|\.net/i, icon: siDotnet },
	{ pattern: /nuget/i, icon: siNuget },
	{ pattern: /html/i, icon: siHtml5 },
	{ pattern: /css/i, icon: siCss },
	{ pattern: /zod/i, icon: siZod },
	{ pattern: /biome/i, icon: siBiome },
	{ pattern: /vite/i, icon: siVite },
	{
		pattern:
			/sql server|bancos? de dados|relacionais|consultas relacionais|constraints|manipula[çc][ãa]o de dados|tabelas e tipos/i,
		Icon: Database,
	},
	{
		pattern:
			/poo|abstra[çc][ãa]o|encapsulamento|heran[çc]a|polimorfismo|classes abstratas|interfaces|propriedades|m[ée]todos e construtores|exce[çc][õo]es e cole[çc][õo]es|arrays e listas|full-stack/i,
		Icon: Layers,
	},
	{ pattern: /stack, heap|garbage collector/i, Icon: Cpu },
	{
		pattern:
			/l[óo]gica de programa[çc][ãa]o|resolu[çc][ãa]o de problemas|boas pr[áa]ticas/i,
		Icon: Lightbulb,
	},
	{
		pattern:
			/algoritmos|operadores|estruturas de repeti[çc][ãa]o|vari[áa]veis|tuplas|desconstru[çc][ãa]o/i,
		Icon: Braces,
	},
	{ pattern: /\bQA\b|bootcamp almaviva/i, Icon: ShieldCheck },
]

const lightColors: Record<string, string> = {
	nextdotjs: '#E5E7EB',
	fastify: '#C9D1D9',
	express: '#C9D1D9',
	openjdk: '#F97316',
	css: '#A78BFA',
	dotnet: '#8B5CF6',
	pulumi: '#C084FC',
	langchain: '#C084FC',
}

export function SkillIcon({
	skill,
	className = 'h-3.5 w-3.5',
}: SkillIconProps) {
	const match = skillIcons.find(({ pattern }) => pattern.test(skill))

	if (!match) {
		return (
			<span
				aria-hidden="true"
				className={`${className} inline-block shrink-0 rounded-full bg-primary/50`}
			/>
		)
	}

	if ('Icon' in match) {
		const { Icon } = match
		return (
			<Icon
				aria-hidden="true"
				className={`${className} shrink-0 text-primary/70`}
			/>
		)
	}

	const { icon } = match
	const color = lightColors[icon.slug] ?? `#${icon.hex}`

	return (
		<svg
			aria-hidden="true"
			className={`${className} shrink-0`}
			fill={color}
			viewBox="0 0 24 24"
		>
			<path d={icon.path} />
		</svg>
	)
}
