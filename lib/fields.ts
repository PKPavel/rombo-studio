export function validateSlug(value: string | string[] | null | undefined) {
  return (typeof value === 'string' && /^[a-z0-9-]+$/.test(value)) || 'Только латинские буквы, цифры и дефис'
}

export function validateHex(value: string | string[] | null | undefined) {
  return (typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value)) || 'Формат: #A1B2C3'
}
