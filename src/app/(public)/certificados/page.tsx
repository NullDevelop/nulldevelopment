import type { Metadata } from 'next'
import { CertificateCard } from '@/components/certificate-card'
import { Footer } from '@/components/footer'
import { BlurFade } from '@/components/ui/blur-fade'
import { certificates } from '@/lib/certificates-data'

export const metadata: Metadata = {
	title: 'Certificados | Null Development',
	description:
		'Certificados e formações em desenvolvimento de software, Next.js, Node.js, React, Python e inglês.',
	alternates: { canonical: '/certificados' },
}

export default function CertificadosPage() {
	const tracks = certificates.filter(
		(certificate) => certificate.courseCount,
	).length
	const credentials = certificates.length - tracks

	return (
		<main className="min-h-screen bg-background text-foreground">
			<section className="border-b border-white/[0.06] bg-[#0C0C0E] pb-14 pt-28 sm:pb-16 sm:pt-32">
				<div className="max-w-6xl mx-auto px-5 sm:px-8">
					<p className="text-[10px] font-medium uppercase tracking-[0.22em] text-[#C97855] sm:text-[11px]">
						04 / Certificados
					</p>
					<h1 className="mt-4 max-w-3xl text-3xl font-bold leading-[1.08] tracking-[-0.025em] text-foreground sm:text-[42px]">
						Aprendizado que aparece
						<br />
						no código.
					</h1>
					<p className="mt-6 max-w-xl text-xs leading-relaxed text-brand-steel sm:text-sm">
						Formações e credenciais que sustentam o trabalho diário: do
						front-end ao back-end, passando por arquitetura, qualidade e
						comunicação.
					</p>
					<p className="mt-8 font-mono text-[10px] uppercase tracking-[0.18em] text-brand-graphite">
						{String(credentials).padStart(2, '0')} certificados ·{' '}
						{String(tracks).padStart(2, '0')} trilhas
					</p>
				</div>
			</section>

			<section className="py-16 sm:py-20">
				<div className="max-w-6xl mx-auto px-5 sm:px-8">
					<div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
						{certificates.map((certificate, index) => (
							<BlurFade
								key={certificate.credentialCode ?? certificate.title}
								delay={0.04 * (index + 1)}
								inView
								className="h-full"
							>
								<CertificateCard certificate={certificate} />
							</BlurFade>
						))}
					</div>
				</div>
			</section>

			<Footer />
		</main>
	)
}
