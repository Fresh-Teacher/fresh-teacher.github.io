/** Match the source site's automatic low-data / low-memory fallback. */
export function canRunBookFlight(device: {
  reducedMotion: boolean;
  saveData: boolean;
  effectiveType: string;
  deviceMemory: number | null;
}): boolean {
  return !device.reducedMotion && !device.saveData &&
    !/2g/.test(device.effectiveType) &&
    !(device.deviceMemory !== null && device.deviceMemory < 2);
}