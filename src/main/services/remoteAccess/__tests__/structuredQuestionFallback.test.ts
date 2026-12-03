import { describe, expect, it, vi } from 'vitest'

import { projectInteractionForm } from '../interactionProjection'

vi.mock('@main/ai/agents/agentConfigTool', () => ({ previewAgentConfigChange: vi.fn(() => ({ ok: false })) }))

const singleSelectQuestion = {
  id: 'scope',
  question: 'Which folder?',
  header: 'Scope',
  options: [
    { id: 'src', label: 'Source', description: 'Read the sources' },
    { id: 'docs', label: 'Docs', description: 'Read the docs' }
  ],
  multiSelect: false
}

const multiSelectQuestion = {
  id: 'checks',
  question: 'What should run?',
  header: 'Checks',
  options: [
    { id: 'unit', label: 'Unit' },
    { id: 'lint', label: 'Lint' }
  ],
  multiSelect: true
}

describe('structured-question fallback notice', () => {
  it('renders normalized single-select controls for supported runtimes', () => {
    const form = projectInteractionForm('AskUserQuestion', { questions: [singleSelectQuestion] })
    expect(form).toMatchObject({
      formType: 'question',
      fields: [{ id: 'scope', kind: 'select', multiple: false, options: [{ value: 'src' }, { value: 'docs' }] }]
    })
    expect(form?.notices ?? []).toEqual([])
  })

  it('renders normalized multi-select controls for supported runtimes', () => {
    const form = projectInteractionForm('AskUserQuestion', { questions: [multiSelectQuestion] })
    expect(form?.fields?.[0]).toMatchObject({ kind: 'select', multiple: true })
  })

  it('explains the limitation before the text fallback for unsupported runtimes', () => {
    const form = projectInteractionForm(
      'AskUserQuestion',
      { questions: [singleSelectQuestion] },
      undefined,
      undefined,
      { structuredQuestionsSupported: false }
    )
    // Same usable controls…
    expect(form?.fields?.[0]).toMatchObject({ kind: 'select', multiple: false })
    // …plus an explicit capability notice before the text fallback
    // (customText note entry keeps plain-text answers usable).
    expect(form?.notices).toHaveLength(1)
    expect(form?.notices?.[0]).toMatchObject({ tone: 'warning' })
    expect(form?.fields?.[0]).toMatchObject({ customText: { mode: 'note' } })
  })

  it('keeps answer submission working when the notice is shown', async () => {
    const { resolveInteractionSubmission } = await import('../interactionProjection')
    const input = { questions: [singleSelectQuestion] }
    const form = projectInteractionForm('AskUserQuestion', input, undefined, undefined, {
      structuredQuestionsSupported: false
    })
    expect(form?.fields?.[0]).toBeDefined()
    expect(
      resolveInteractionSubmission(form, input, {
        kind: 'submit',
        actionId: 'submit',
        values: { scope: { selected: ['src'], text: 'also check docs' } }
      })
    ).toEqual({
      approved: true,
      updatedInput: {
        ...input,
        answers: { scope: 'Source' },
        annotations: { 'Which folder?': { notes: 'also check docs' } }
      }
    })
  })
})
