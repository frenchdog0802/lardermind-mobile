import { CHAT_REPLY_FAILED, isInternalChatError } from '../../utils/chatError';

describe('isInternalChatError', () => {
  it('flags raw JSON parser messages and the sentinel', () => {
    expect(isInternalChatError('Unterminated string in JSON at position 27 (line 2 column 26)')).toBe(true);
    expect(isInternalChatError('JSON Parse error: Unexpected end of input')).toBe(true);
    expect(isInternalChatError(CHAT_REPLY_FAILED)).toBe(true);
  });
  it('keeps normal server messages', () => {
    expect(isInternalChatError('Daily AI message limit reached')).toBe(false);
    expect(isInternalChatError('')).toBe(false);
  });
});
