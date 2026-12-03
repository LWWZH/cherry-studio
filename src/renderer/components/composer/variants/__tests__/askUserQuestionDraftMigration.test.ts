import { MockCacheUtils } from '@test-mocks/renderer/CacheService'
import { beforeEach, describe, expect, it } from 'vitest'

import {
  migrateAskUserQuestionDraftCache,
  readAskUserQuestionDraftCache,
  writeAskUserQuestionDraftCache
} from '../askUserQuestionDraftCache'

describe('migrateAskUserQuestionDraftCache', () => {
  beforeEach(() => {
    MockCacheUtils.resetMocks()
  })

  it('preserves the selected answer when a runtime switch re-issues the same questions', () => {
    writeAskUserQuestionDraftCache('approval-dsh', {
      selectedAnswers: { 0: ['Winston'] },
      customAnswers: { 0: 'use JSON' },
      currentIndex: 1
    })

    expect(migrateAskUserQuestionDraftCache('approval-dsh', 'approval-claude')).toBe(true)
    expect(readAskUserQuestionDraftCache('approval-claude')).toEqual({
      selectedAnswers: { 0: ['Winston'] },
      customAnswers: { 0: 'use JSON' },
      currentIndex: 1
    })
    // The source stays until the persisted answer clears it; the answer is
    // still submitted exactly once against the new approval id.
    expect(readAskUserQuestionDraftCache('approval-dsh').selectedAnswers).toEqual({ 0: ['Winston'] })
  })

  it('does not overwrite an answer already given for the new approval', () => {
    writeAskUserQuestionDraftCache('approval-old', {
      selectedAnswers: { 0: ['Winston'] },
      customAnswers: {},
      currentIndex: 0
    })
    writeAskUserQuestionDraftCache('approval-new', {
      selectedAnswers: { 0: ['Pino'] },
      customAnswers: {},
      currentIndex: 0
    })

    expect(migrateAskUserQuestionDraftCache('approval-old', 'approval-new')).toBe(false)
    expect(readAskUserQuestionDraftCache('approval-new').selectedAnswers).toEqual({ 0: ['Pino'] })
  })

  it('does nothing when there is nothing to preserve or the id is unchanged', () => {
    expect(migrateAskUserQuestionDraftCache('approval-empty', 'approval-new')).toBe(false)
    expect(migrateAskUserQuestionDraftCache('approval-same', 'approval-same')).toBe(false)
  })
})
