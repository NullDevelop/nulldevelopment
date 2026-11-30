import { config } from './config'
import { createEvolutionClient } from './evolution'

/**
 * Cliente único do processo: mantém o QR mais recente em memória entre as
 * requisições de status/conexão. As rotas nunca devem criar o próprio cliente.
 */
export const evolutionClient = createEvolutionClient({ ...config.evolution })
