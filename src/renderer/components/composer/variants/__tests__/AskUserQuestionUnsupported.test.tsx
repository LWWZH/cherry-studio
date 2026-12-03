import { MockCacheUtils } from '@test-mocks/renderer/CacheService'
import { fireEvent, render, screen } from '@testing-library/react'
import type * as ReactI18next from 'react-i18next'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { CherryMessagePart } from '@shared/data/types/message'

import AskUserQuestionComposer, { type AskUserQuestionComposerRequest } from '../AskUserQuestionComposer'

vi.mock('react-i18next', async (importOriginal) => ({
  ...(await importOriginal<typeof ReactI18next>()),
  useTranslation: () => ({
    t: (key: string, options?: Record<string, number>) => {
      if (key === 'agent.askUserQuestion.progress') return `${options?.current} of ${options?.total}`
      return (
        {
          'agent.askUserQuestion.close': 'Close',
          'agent.askUserQuestion.customPlaceholder': 'Enter your answer...',
          'agent.askUserQuestion.next': 'Next',
          'agent.askUserQuestion.skip': 'Skip',
          'agent.askUserQuestion.submit': 'Submit',
          'agent.askUserQuestion.unsupportedNotice': 'Unsupported runtime notice'
        }[key] ?? key
      )
    }
  })
}))

function makeRequest(): AskUserQuestionComposerRequest {
  const questions = [
    {
      question: 'Choose logger',
      header: 'Logger',
      options: [
        { label: 'Winston', description: 'Mature ecosystem' },
        { label: 'Pino', description: 'JSON native' }
      ],
      multiSelect: false
    }
  ]
  const part = {
    type: 'tool-AskUserQuestion',
    toolCallId: 'call-1',
    state: 'approval-requested',
    input: { questions },
    approval: { id: 'approval-notice-1' }
  } as unknown as CherryMessagePart
  return {
    messageId: 'message-1',
    toolCallId: 'call-1',
    approvalId: 'approval-notice-1',
    input: { questions },
    match: {
      part,
      state: 'approval-requested',
      toolCallId: 'call-1',
      messageId: 'message-1',
      approvalId: 'approval-notice-1',
      input: { questions }
    }
  }
}

describe('AskUserQuestionComposer unsupported runtime', () => {
  beforeEach(() => {
    MockCacheUtils.resetMocks()
  })

  it('shows no notice for supported runtimes', () => {
    render(<AskUserQuestionComposer request={makeRequest()} onRespond={vi.fn()} />)
    expect(screen.queryByTestId('ask-user-question-unsupported-notice')).not.toBeInTheDocument()
  })

  it('explains the limitation before the text fallback for unsupported runtimes', () => {
    render(<AskUserQuestionComposer request={makeRequest()} onRespond={vi.fn()} supported={false} />)
    expect(screen.getByTestId('ask-user-question-unsupported-notice')).toHaveTextContent('Unsupported runtime notice')
    // The plain-text fallback stays usable alongside the controls.
    expect(screen.getByPlaceholderText('Enter your answer...')).toBeInTheDocument()
  })

  it('still submits a text answer when the notice is shown', () => {
    const onRespond = vi.fn()
    render(<AskUserQuestionComposer request={makeRequest()} onRespond={onRespond} supported={false} />)
    fireEvent.change(screen.getByPlaceholderText('Enter your answer...'), { target: { value: 'plain text answer' } })
    fireEvent.click(screen.getByText('Submit'))
    expect(onRespond).toHaveBeenCalledWith(
      expect.objectContaining({
        approved: true,
        updatedInput: expect.objectContaining({
          answers: expect.objectContaining({ 'Choose logger': 'plain text answer' })
        })
      })
    )
  })
})
