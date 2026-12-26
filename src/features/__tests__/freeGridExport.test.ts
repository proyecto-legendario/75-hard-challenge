import * as Sharing from 'expo-sharing';
import type { ComponentRef } from 'react';
import type { View } from 'react-native';
import { captureRef } from 'react-native-view-shot';

import { shareView } from '@/services/share';

jest.mock('expo-sharing', () => ({
  isAvailableAsync: jest.fn(),
  shareAsync: jest.fn(),
}));
jest.mock('react-native-view-shot', () => ({ captureRef: jest.fn() }));

describe('progress grid export', () => {
  const ref = { current: {} as ComponentRef<typeof View> };
  const uri = 'file:///tmp/progress-grid.png';

  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(captureRef).mockResolvedValue(uri);
    jest.mocked(Sharing.isAvailableAsync).mockResolvedValue(true);
  });

  it.each([false, true])('exports a PNG with transparency set to %s', async (transparent) => {
    await shareView(ref, 'Share', transparent);

    expect(captureRef).toHaveBeenCalledWith(ref, {
      format: 'png',
      quality: 1,
      result: 'tmpfile',
      useRenderInContext: transparent,
    });
    expect(Sharing.shareAsync).toHaveBeenCalledWith(uri, {
      mimeType: 'image/png',
      UTI: 'public.png',
      dialogTitle: 'Share',
    });
  });

  it('reports an unavailable share sheet so the composer can show an error', async () => {
    jest.mocked(Sharing.isAvailableAsync).mockResolvedValue(false);

    await expect(shareView(ref, 'Share')).rejects.toThrow('Sharing is not available');
    expect(Sharing.shareAsync).not.toHaveBeenCalled();
  });
});
