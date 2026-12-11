export interface User {
  id: number
  name: string
  email: string
  blockchain_address: string
}

export interface BlockchainTransaction {
  transaction_hash: string | null
  block_number: number | null
  status: string
}

export interface Artwork {
  id: number
  artwork_id: string
  title: string
  description: string | null
  original_filename: string
  mime_type: string
  file_size: number
  file_hash: string
  creator_address: string
  registration_status: string
  transaction: BlockchainTransaction | null
  created_at: string
}

export interface Pagination<T> {
  data: T[]
  current_page: number
  last_page: number
  per_page: number
  total: number
  links: Array<{ url: string | null; label: string; active: boolean }>
  meta?: { current_page: number; last_page: number; total: number }
}

export interface VerifyResult {
  artwork_id: string
  result: 'VERIFIED' | 'TAMPERED' | 'NOT_FOUND'
  submitted_hash: string
  blockchain_hash: string | null
  artwork: { creator_address: string; registered_at: string } | null
}

export interface AuditResult {
  artwork_id: string
  integrity: 'MATCH' | 'MISMATCH'
  mismatches: string[]
  database: { file_hash: string; creator_address: string; registration_status: string }
  stored_file_hash: string | null
  blockchain: { file_hash: string; creator_address: string; registered_at: string }
}

export interface ApiError extends Error {
  status?: number
  code?: string
  errors?: Record<string, string[]>
}
