import { ArrowUpRight, CalendarDays, ChevronDown } from 'lucide-react'
import Link from 'next/link'
import { IssuerMark } from '@/components/issuer-mark'
import { SkillIcon } from '@/components/skill-icon'
import type { CertificateData } from '@/lib/certificates-data'

interface CertificateCardProps {
	certificate: CertificateData
}

export function CertificateCard({ certificate }: CertificateCardProps) {
	const totalSkills = certificate.skills.length

	return (
		<article className="group relative flex h-full flex-col overflow-hidden rounded-[2px] border border-white/[0.08] bg-[#16191C] p-5 transition-colors duration-300 hover:border-primary/40 sm:p-6">
			<div
				aria-hidden="true"
				className="absolute inset-x-0 top-0 z-10 h-px bg-linear-to-r from-primary/70 via-primary/25 to-transparent"
			/>

			<div className="flex items-start gap-4">
				<IssuerMark
					issuer={certificate.issuer}
					initials={certificate.initials}
				/>
				<div className="min-w-0 flex-1">
					<p className="text-[11px] font-medium uppercase tracking-[0.18em] text-primary/80">
						{certificate.issuer}
					</p>
					<h3 className="mt-1.5 line-clamp-2 min-h-[52px] font-sentient text-xl font-medium leading-tight text-pretty text-foreground">
						{certificate.title}
					</h3>
				</div>
			</div>

			<p className="mt-3 line-clamp-2 min-h-[40px] text-[13px] leading-relaxed text-pretty text-brand-steel">
				{certificate.description}
			</p>

			<div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-brand-graphite">
				<span className="inline-flex items-center gap-1.5">
					<CalendarDays aria-hidden="true" className="h-4 w-4 shrink-0" />
					{certificate.issued}
				</span>
				{certificate.expires && <span>{certificate.expires}</span>}
				{certificate.courseCount && (
					<span className="text-primary/70">
						{certificate.courseCount} cursos
					</span>
				)}
			</div>

			<div className="mt-4 flex flex-wrap gap-1.5">
				{certificate.skills.slice(0, 3).map((skill) => (
					<span
						key={skill}
						className="inline-flex items-center gap-1.5 rounded-[2px] border border-white/[0.08] bg-white/[0.02] px-2 py-1 text-[11px] leading-tight text-brand-steel"
					>
						<SkillIcon skill={skill} className="h-3 w-3" />
						{skill}
					</span>
				))}
			</div>

			{totalSkills > 3 && (
				<details className="group/details mt-3">
					<summary className="inline-flex cursor-pointer list-none items-center gap-1.5 text-[11px] text-brand-graphite transition-colors hover:text-primary [&::-webkit-details-marker]:hidden">
						Ver todas as {totalSkills} competências
						<ChevronDown
							aria-hidden="true"
							className="h-3.5 w-3.5 transition-transform duration-200 group-open/details:rotate-180"
						/>
					</summary>
					<ul className="mt-3 space-y-1.5 border-l border-primary/20 pl-3">
						{certificate.skills.map((skill) => (
							<li
								key={skill}
								className="flex items-start gap-2 text-[11px] leading-snug text-brand-steel"
							>
								<SkillIcon
									skill={skill}
									className="mt-0.5 h-3.5 w-3.5 shrink-0"
								/>
								{skill}
							</li>
						))}
					</ul>
				</details>
			)}

			{(certificate.credentialUrl || certificate.credentialCode) && (
				<div className="mt-auto border-t border-white/[0.06] pt-4">
					{certificate.credentialUrl && (
						<Link
							href={certificate.credentialUrl}
							target="_blank"
							rel="noopener noreferrer"
							className="inline-flex items-center gap-1.5 text-xs font-medium text-primary transition-colors hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
						>
							Exibir credencial
							<ArrowUpRight
								aria-hidden="true"
								className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
							/>
						</Link>
					)}
					{certificate.credentialCode && (
						<p className="mt-2 break-all font-mono text-[10px] tracking-wide text-brand-graphite/60">
							{certificate.credentialCode}
						</p>
					)}
				</div>
			)}
		</article>
	)
}
