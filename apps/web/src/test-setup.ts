import '@testing-library/jest-dom/vitest'

// jsdom tidak mengimplementasikan object URL — dipakai pratinjau file lokal.
if (typeof URL.createObjectURL !== 'function') {
  URL.createObjectURL = () => 'blob:mock'
}
if (typeof URL.revokeObjectURL !== 'function') {
  URL.revokeObjectURL = () => undefined
}
