import * as Sharing from 'expo-sharing';
import type { ComponentRef, RefObject } from 'react';
import type { View } from 'react-native';
import { captureRef } from 'react-native-view-shot';

/**
 * Renders a view (a ShareCard) to PNG and opens the iOS share sheet. Nothing
 * leaves the device unless the user picks a destination.
 */
export type ShareableRef = RefObject<ComponentRef<typeof View> | null>;

export async function shareView(
  ref: ShareableRef,
  dialogTitle: string,
  preserveTransparency = false,
): Promise<void> {
  if (!ref.current) throw new Error('Nothing to share');
  const uri = await captureRef(ref, {
    format: 'png',
    quality: 1,
    result: 'tmpfile',
    // Render just the card layer, excluding the checkerboard behind it.
    useRenderInContext: preserveTransparency,
  });
  await shareFile(uri, 'image/png', 'public.png', dialogTitle);
}

export async function shareFile(
  uri: string,
  mimeType: string,
  uti: string,
  dialogTitle: string,
): Promise<void> {
  if (!(await Sharing.isAvailableAsync())) throw new Error('Sharing is not available');
  await Sharing.shareAsync(uri, { mimeType, UTI: uti, dialogTitle });
}
