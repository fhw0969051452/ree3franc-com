import { describe, expect, it } from 'vitest';
import { channelLookup, playableYouTubeVideo, shouldSkipChannelImport } from '../../supabase/functions/api/channelImportRules';

describe('public channel import', () => {
  it('resolves the three supplied channel handles, including the accented handle', () => {
    expect(channelLookup('https://www.youtube.com/@Coasscc.CoassccLondonaSquad')).toEqual({ forHandle: '@Coasscc.CoassccLondonaSquad' });
    expect(channelLookup('https://www.youtube.com/@yinwiwloPRADOOAQUAND%C3%8B')).toEqual({ forHandle: '@yinwiwloPRADOOAQUANDË' });
    expect(channelLookup('https://www.youtube.com/@yinwinwloTOKYOSQUAD')).toEqual({ forHandle: '@yinwinwloTOKYOSQUAD' });
  });
  it('rejects arbitrary URLs and non-public or non-embeddable videos', () => {
    expect(channelLookup('https://youtube.com.evil.test/@name')).toBeNull();
    expect(playableYouTubeVideo({ id: 'dQw4w9WgXcQ', status: { privacyStatus: 'public', embeddable: true } })).toBe(true);
    expect(playableYouTubeVideo({ id: 'dQw4w9WgXcQ', status: { privacyStatus: 'private', embeddable: true } })).toBe(false);
    expect(playableYouTubeVideo({ id: 'dQw4w9WgXcQ', status: { privacyStatus: 'public', embeddable: false } })).toBe(false);
  });
  it('lets an authenticated admin refresh channel names after the daily import already ran', () => {
    expect(shouldSkipChannelImport(false, false)).toBe(true);
    expect(shouldSkipChannelImport(false, true)).toBe(false);
    expect(shouldSkipChannelImport(true, false)).toBe(false);
  });
});