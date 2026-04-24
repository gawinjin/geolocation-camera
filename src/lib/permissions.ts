import type { PermissionSnapshot, PermissionStateName } from '../types';

async function query(name: PermissionName): Promise<PermissionStateName> {
  if (!navigator.permissions?.query) return 'unknown';
  try {
    const status = await navigator.permissions.query({ name });
    return status.state;
  } catch {
    return 'unknown';
  }
}

export async function getPermissionSnapshot(): Promise<PermissionSnapshot> {
  const [camera, geolocation] = await Promise.all([query('camera' as PermissionName), query('geolocation')]);
  return { camera, geolocation };
}

export function cameraErrorMessage(error: unknown): string {
  const name = error instanceof DOMException ? error.name : '';
  if (name === 'NotAllowedError') return 'Camera permission is blocked.';
  if (name === 'NotFoundError') return 'No camera was found on this device.';
  if (name === 'NotReadableError') return 'Camera is already in use by another app.';
  return error instanceof Error ? error.message : 'Camera could not be started.';
}
