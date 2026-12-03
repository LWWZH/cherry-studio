import { describe, expect, it } from 'vitest'

import { AGENT_RUNTIME_CAPABILITIES } from '../agentRuntimeCapabilities'

describe('agent runtime structured-question capability reporting', () => {
  it('declares structured-question support for every library runtime', () => {
    expect(AGENT_RUNTIME_CAPABILITIES['claude-code'].structuredQuestions).toBe(true)
    expect(AGENT_RUNTIME_CAPABILITIES.pi.structuredQuestions).toBe(true)
    expect(AGENT_RUNTIME_CAPABILITIES['pi-durable'].structuredQuestions).toBe(true)
    // `local` covers all CLI presets; the DeepSeek Harness denylist lives in
    // `supportsStructuredQuestions` (preset-level) rather than here.
    expect(AGENT_RUNTIME_CAPABILITIES.local.structuredQuestions).toBe(true)
  })
})
