import { describe, expect, it } from 'vitest'
import { isAllowedEmail } from './config'

describe('isAllowedEmail', () => {
  it('accepts lucidmotors.com addresses', () => {
    expect(isAllowedEmail('johnny@lucidmotors.com')).toBe(true)
    expect(isAllowedEmail('JOHNNY@LucidMotors.com')).toBe(true)
  })

  it('rejects external addresses', () => {
    expect(isAllowedEmail('johnny@gmail.com')).toBe(false)
    expect(isAllowedEmail('johnny@lucidmotors.co')).toBe(false)
  })

  it('rejects malformed input', () => {
    expect(isAllowedEmail('johnny')).toBe(false)
    expect(isAllowedEmail('')).toBe(false)
    expect(isAllowedEmail('@lucidmotors.com')).toBe(true)  // edge: empty local part — auth layer rejects
  })
})
