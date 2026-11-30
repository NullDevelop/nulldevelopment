export interface CertificateData {
	title: string
	issuer: string
	initials: string
	description: string
	issued: string
	expires?: string
	courseCount?: number
	credentialCode?: string
	skills: string[]
	credentialUrl?: string
}

export const certificates: CertificateData[] = [
	{
		title: 'EF SET English Certificate 51/100 (B2 Upper Intermediate)',
		issuer: 'EF SET',
		initials: 'EF',
		description:
			'Me deu segurança para ler documentação, escrever e-mails e conversar com times internacionais em inglês.',
		issued: 'Emitida em nov. de 2026',
		skills: ['ESL (Inglês como segunda língua)'],
		credentialUrl: 'https://cert.efset.org/F3NURv',
	},
	{
		title: 'Formação Node.js Fundamentals',
		issuer: 'DIO',
		initials: 'DIO',
		description:
			'Base para construir APIs em Node e entender eventos, módulos e assincronicidade no dia a dia.',
		issued: 'Emitida em set. de 2026',
		credentialCode: 'ASEQRQML',
		skills: [
			'Fundamentos do Node.js',
			'CommonJS e ES Modules',
			'NPM e gerenciamento de pacotes',
			'NPM Scripts',
			'Variáveis de ambiente',
			'TypeScript para Node.js',
			'Debugging com Node.js',
			'Como a web funciona e protocolo HTTP',
			'Desenvolvimento de APIs',
			'APIs com Fastify e Express',
			'Projetos práticos e desafios de código',
		],
		credentialUrl: 'https://hermes.dio.me/certificates/ASEQRQML.pdf',
	},
	{
		title: 'NLW Agents - Avançado',
		issuer: 'Rocketseat',
		initials: 'R',
		description:
			'Aprendi a integrar agentes de IA em aplicações web, com fluxos automatizados de ponta a ponta.',
		issued: 'Emitida em jul. de 2025',
		credentialCode: '67bf185a-dfaf-4c07-b04d-3cd6ea180628',
		skills: [
			'Construção de aplicações full-stack',
			'Back-end com Node.js e Fastify',
			'Docker',
			'PostgreSQL com Drizzle ORM',
			'Front-end com React, Vite e Tailwind CSS',
			'React Router DOM',
			'React Query',
			'Hooks personalizados',
			'Gravação e upload de áudio no navegador',
			'Transcrição com Inteligência Artificial',
			'Embeddings',
			'Respostas inteligentes com a API do Gemini',
		],
		credentialUrl:
			'https://app.rocketseat.com.br/certificates/67bf185a-dfaf-4c07-b04d-3cd6ea180628',
	},
	{
		title: 'Criando SaaS com Next.js e RBAC',
		issuer: 'Rocketseat',
		initials: 'R',
		description:
			'Mostrou como estruturar um SaaS com autenticação, permissões por papel e rotas protegidas.',
		issued: 'Emitida em jun. de 2025',
		credentialCode: 'a5275cd3-9e26-46b7-8185-f00e1deda36a',
		skills: [
			'SaaS multi-tenant',
			'RBAC',
			'Autenticação',
			'Fastify',
			'Next.js',
			'CASL',
			'TurboRepo',
			'OAuth',
			'Server Actions',
			'Hooks customizados',
			'Organizações e projetos',
			'Temas dark/light',
			'Permissões avançadas',
			'Deploy completo do app',
		],
		credentialUrl:
			'https://app.rocketseat.com.br/certificates/a5275cd3-9e26-46b7-8185-f00e1deda36a',
	},
	{
		title: 'Fundamentos do Next.js',
		issuer: 'Rocketseat',
		initials: 'R',
		description:
			'Solidificou rotas, renderização no servidor e composição de interfaces com o App Router.',
		issued: 'Emitida em jun. de 2025',
		credentialCode: '47b171f3-4a70-48de-a24f-04d627084c81',
		skills: [
			'Fundamentos do Next',
			'Roteamento',
			'Data fetching',
			'Renderização',
			'Pages Router',
			'Estilização com Tailwind',
			'Image e Link',
			'Blog',
			'CMS',
			'SSR',
			'SSG',
			'ISR',
			'App Router',
			'Migração de roteamento',
			'Deploy',
			'SEO',
		],
		credentialUrl:
			'https://app.rocketseat.com.br/certificates/47b171f3-4a70-48de-a24f-04d627084c81',
	},
	{
		title: 'Clean Code',
		issuer: 'Rocketseat',
		initials: 'R',
		description:
			'Ajudou a escrever código mais legível, com nomes claros, funções pequenas e menos acoplamento.',
		issued: 'Emitida em jun. de 2025',
		credentialCode: '1771a54d-3725-42ec-b600-b6a847597409',
		skills: [
			'Princípios de código limpo',
			'Código limpo com JavaScript',
			'ReactJS',
			'Node.js',
		],
		credentialUrl:
			'https://app.rocketseat.com.br/certificates/1771a54d-3725-42ec-b600-b6a847597409',
	},
	{
		title:
			'Desafio Microsserviços Escaláveis - Desafio Microsserviços Escaláveis',
		issuer: 'Rocketseat',
		initials: 'R',
		description:
			'Exercitou o desenho de serviços independentes, comunicação assíncrona e escalabilidade.',
		issued: 'Emitida em jun. de 2025',
		credentialCode: '8fb49904-e254-43dd-8b18-3fa080c524aa',
		skills: [
			'Microsserviços independentes',
			'Comunicação assíncrona com RabbitMQ',
			'Modelagem de tabelas no PostgreSQL',
			'Consistência eventual',
			'Replicação de dados',
			'Observabilidade com Grafana',
			'Logging estruturado',
			'Tracing distribuído',
			'Deploy com AWS Fargate',
			'Infraestrutura como código com Pulumi',
		],
		credentialUrl:
			'https://app.rocketseat.com.br/certificates/8fb49904-e254-43dd-8b18-3fa080c524aa',
	},
	{
		title: 'NLW Connect - React',
		issuer: 'Rocketseat',
		initials: 'R',
		description:
			'Reforçou componentes, estado e composição de interfaces React em projetos reais.',
		issued: 'Emitida em fev. de 2025',
		credentialCode: '752501ec-e6ef-4088-b903-384c22dd5463',
		skills: [
			'Fundamentos do React',
			'Fundamentos do Next.js',
			'Composição de componentes',
			'Estilização com Tailwind',
			'App Router',
			'Server Components',
			'Client Components',
			'React Hook Form',
			'Cliente HTTP com Orval',
			'Toolchain com Biome',
			'Validação com Zod',
			'TypeScript',
		],
		credentialUrl:
			'https://app.rocketseat.com.br/certificates/752501ec-e6ef-4088-b903-384c22dd5463',
	},
	{
		title:
			'HTML e CSS: ambientes de desenvolvimento, estrutura de arquivos e tags',
		issuer: 'Alura',
		initials: 'A',
		description:
			'Organizou a base da web: estrutura semântica, organização de arquivos e estilos responsivos.',
		issued: 'Emitida em jan. de 2025',
		credentialCode: '04964899-8b19-4512-a8c7-4fa4c88ab69b',
		skills: ['HTML', 'CSS'],
		credentialUrl:
			'https://cursos.alura.com.br/certificate/04964899-8b19-4512-a8c7-4fa4c88ab69b?lang',
	},
	{
		title: 'Python Básic',
		issuer: 'Solyd Offensive Security',
		initials: 'S',
		description:
			'Deu a base em Python para automações, scripts e leitura de dados.',
		issued: 'Emitido em mai. de 2024',
		expires: 'Expira em dez. de 2035',
		credentialCode: '91966642-7cb4-4d8d-aaef-35ccb3a17201',
		skills: ['Python', 'Desenvolvimento aplicativos da web'],
	},
	{
		title: 'Formação Front-End',
		issuer: 'Udemy',
		initials: 'U',
		description:
			'Cobriu o ciclo completo do front-end, do HTML e CSS ao React e ao Node.',
		issued: 'Emitido em dez. de 2024',
		expires: 'Expira em dez. de 2035',
		credentialCode: 'UC-38d31052-ddbf-41dd-8809-5fb00cbcfd24',
		skills: ['HTML', 'CSS', 'JavaScript', 'React', 'Node JS'],
		credentialUrl:
			'https://udemy-certificate.s3.amazonaws.com/image/UC-38d31052-ddbf-41dd-8809-5fb00cbcfd24.jpg',
	},
	{
		title: 'Imersão Dev com Google Gemini',
		issuer: 'Alura',
		initials: 'A',
		description:
			'Mostrou como usar IA generativa no fluxo de desenvolvimento para prototipar mais rápido.',
		issued: 'Emitida em jan. de 2025',
		credentialCode: '3e5649a8-863c-4661-bcce-71e9be2fa53a',
		skills: ['Desenvolvimento aplicativos da web'],
		credentialUrl:
			'https://cursos.alura.com.br/immersion/certificate/3e5649a8-863c-4661-bcce-71e9be2fa53a?lang=pt_BR',
	},
	{
		title: 'Trilha .NET e C#',
		issuer: 'DIO',
		initials: '.NET',
		description:
			'Trilha com 29 microcertificados: da sintaxe de C# e .NET à POO, coleções, exceções e primeiras APIs.',
		issued: 'out. de 2026',
		courseCount: 29,
		skills: [
			'C#',
			'.NET',
			'POO',
			'Abstração e encapsulamento',
			'Herança e polimorfismo',
			'Classes abstratas e interfaces',
			'Propriedades, métodos e construtores',
			'Exceções e coleções',
			'Arrays e listas',
			'Tuplas e desconstrução',
			'Stack, heap e garbage collector',
			'APIs com C#',
			'Boas práticas e comentários',
		],
	},
	{
		title: 'Trilha de Banco de Dados',
		issuer: 'DIO',
		initials: 'DB',
		description:
			'Trilha com 8 microcertificados sobre modelagem, consultas e manipulação de dados em SQL Server e MongoDB.',
		issued: 'out. de 2026',
		courseCount: 8,
		skills: [
			'SQL Server',
			'MongoDB',
			'Bancos relacionais',
			'Bancos não relacionais',
			'Consultas relacionais',
			'Constraints, funções e procedures',
			'Manipulação de dados',
			'Tabelas e tipos de dados',
		],
	},
	{
		title: 'Trilha Java, Kotlin e QA',
		issuer: 'DIO',
		initials: 'J',
		description:
			'Trilha com 4 microcertificados de introdução à plataforma Java, ambiente de desenvolvimento, Kotlin e QA.',
		issued: 'set. de 2026',
		courseCount: 4,
		skills: [
			'Java',
			'Plataforma Java',
			'Ambiente de desenvolvimento Java',
			'Kotlin',
			'QA',
			'Bootcamp Almaviva',
		],
	},
	{
		title: 'Trilha de Lógica de Programação',
		issuer: 'DIO',
		initials: 'L',
		description:
			'Trilha com 4 microcertificados de fundamentos: algoritmos, operadores, estruturas de repetição e resolução de problemas.',
		issued: 'mar. de 2026',
		courseCount: 4,
		skills: [
			'Lógica de programação',
			'Algoritmos',
			'Operadores',
			'Estruturas de repetição',
			'Variáveis',
			'Resolução de problemas',
		],
	},
	{
		title: 'Trilha de IA Generativa',
		issuer: 'DIO',
		initials: 'IA',
		description:
			'Trilha com 5 microcertificados sobre IA generativa, machine learning, LLMs, agentes e copilotos de desenvolvimento.',
		issued: 'mar. de 2026',
		courseCount: 5,
		skills: [
			'IA generativa',
			'Machine learning',
			'LLMs',
			'Agentes de IA',
			'Copilotos de desenvolvimento',
			'Impacto da IA no trabalho',
		],
	},
]
