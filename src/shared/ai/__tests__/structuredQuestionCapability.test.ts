import { describe, expect, it } from 'vitest'

import {
  STRUCTURED_QUESTION_LIMITS,
  STRUCTURED_QUESTION_UNSUPPORTED_PRESETS,
  structuredQuestionDigest,
  supportsStructuredQuestions
} from '../structuredQuestionCapability'

describe('structuredQuestionCapability', () => {
  it('declares the AskUserQuestion contract limits', () => {
    expect(STRUCTURED_QUESTION_LIMITS).toEqual({
      minQuestions: 1,
      maxQuestions: 4,
      minOptions: 2,
      maxOptions: 4
    })
  })

  it('marks DeepSeek Harness as unsupported', () => {
    expect(STRUCTURED_QUESTION_UNSUPPORTED_PRESETS.has('deepseek-harness')).toBe(true)
    expect(supportsStructuredQuestions({ presetId: 'deepseek-harness' })).toBe(false)
    expect(supportsStructuredQuestions({ agentType: 'local', presetId: 'deepseek-harness' })).toBe(false)
  })

  it('supports Claude Agent and Pi runtimes', () => {
    expect(supportsStructuredQuestions({ agentType: 'claude-code' })).toBe(true)
    expect(supportsStructuredQuestions({ agentType: 'pi' })).toBe(true)
    expect(supportsStructuredQuestions({ agentType: 'pi-durable' })).toBe(true)
    expect(supportsStructuredQuestions({})).toBe(true)
  })

  it('supports other local presets (fail-open)', () => {
    expect(supportsStructuredQuestions({ agentType: 'local', presetId: 'claude-code' })).toBe(true)
    expect(supportsStructuredQuestions({ agentType: 'local' })).toBe(true)
  })

  it('produces a stable digest for the same questions', () => {
    const questions = [{ question: 'Q?', header: 'H', options: [{ label: 'A' }, { label: 'B' }] }]
    expect(structuredQuestionDigest(questions)).toBe(structuredQuestionDigest(questions))
    expect(structuredQuestionDigest(questions)).toMatch(/^[0-9a-f]{8}$/)
  })

  it('produces different digests for different questions', () => {
    const a = [{ question: 'Q1?', header: 'H', options: [] }]
    const b = [{ question: 'Q2?', header: 'H', options: [] }]
    expect(structuredQuestionDigest(a)).not.toBe(structuredQuestionDigest(b))
  })
})
