'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'

const items = [
	{ title: 'Funil', href: '/dashboard/leads', exact: true },
	{ title: 'Hoje', href: '/dashboard/leads/hoje', exact: false },
	{ title: 'Métricas', href: '/dashboard/leads/metricas', exact: false },
	{ title: 'Conversas', href: '/dashboard/leads/conversas', exact: false },
	{ title: 'WhatsApp', href: '/dashboard/leads/whatsapp', exact: false },
]

export function LeadsNav() {
	const pathname = usePathname()

	return (
		<nav className="flex flex-wrap items-center gap-1 border-b border-white/10 pb-3">
			{items.map((item) => {
				const active = item.exact
					? pathname === item.href
					: pathname.startsWith(item.href)
				return (
					<Link
						key={item.href}
						href={item.href}
						className={cn(
							'rounded-[2px] px-3 py-1.5 font-mono text-xs uppercase tracking-wider transition-colors',
							active
								? 'bg-primary/10 text-primary'
								: 'text-foreground/50 hover:bg-white/5 hover:text-foreground',
						)}
					>
						{item.title}
					</Link>
				)
			})}
		</nav>
	)
}
