import { Directory, File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

import { APP_CONFIG } from '@/config/app';
import { newId } from '@/data/ids';

/**
 * Progress photos live as JPEG files in Documents/photos; SQLite stores only
 * the file name (the container path changes across app updates). Photos are
 * re-encoded, which also strips EXIF/GPS metadata before anything is stored.
 */

export type PickResult =
  | { kind: 'picked'; uri: string; width: number; height: number }
  | { kind: 'cancelled' }
  | { kind: 'denied' };

export function photoDirectory(): Directory {
  const dir = new Directory(Paths.document, APP_CONFIG.photos.directory);
  if (!dir.exists) dir.create({ intermediates: true, idempotent: true });
  return dir;
}

export function photoUri(fileName: string): string {
  return new File(Paths.document, APP_CONFIG.photos.directory, fileName).uri;
}

/** Camera needs permission (asked in context); the library picker does not. */
export async function pickPhoto(source: 'camera' | 'library'): Promise<PickResult> {
  const options: ImagePicker.ImagePickerOptions = {
    mediaTypes: ['images'],
    quality: 1,
    exif: false,
    allowsEditing: false,
  };
  let result: ImagePicker.ImagePickerResult;
  if (source === 'camera') {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) return { kind: 'denied' };
    result = await ImagePicker.launchCameraAsync(options);
  } else {
    result = await ImagePicker.launchImageLibraryAsync(options);
  }
  const asset = result.canceled ? undefined : result.assets[0];
  if (!asset) return { kind: 'cancelled' };
  return { kind: 'picked', uri: asset.uri, width: asset.width, height: asset.height };
}

/** Downscales, re-encodes and copies a picked image into the photo directory. */
export async function storePhoto(
  uri: string,
  width: number,
  height: number,
): Promise<{ fileName: string; width: number; height: number }> {
  const max = APP_CONFIG.photos.maxDimension;
  const context = ImageManipulator.manipulate(uri);
  if (Math.max(width, height) > max) {
    context.resize(width >= height ? { width: max } : { height: max });
  }
  const image = await context.renderAsync();
  const saved = await image.saveAsync({
    compress: APP_CONFIG.photos.jpegQuality,
    format: SaveFormat.JPEG,
  });
  const fileName = `${newId()}.jpg`;
  const temp = new File(saved.uri);
  await temp.copy(new File(photoDirectory(), fileName));
  if (temp.exists) temp.delete();
  return { fileName, width: saved.width, height: saved.height };
}

export function deletePhotoFile(fileName: string): void {
  const file = new File(Paths.document, APP_CONFIG.photos.directory, fileName);
  if (file.exists) file.delete();
}

/** Dev tools / reset: removes every stored photo file. */
export function deleteAllPhotoFiles(): void {
  const dir = new Directory(Paths.document, APP_CONFIG.photos.directory);
  if (dir.exists) dir.delete();
}
