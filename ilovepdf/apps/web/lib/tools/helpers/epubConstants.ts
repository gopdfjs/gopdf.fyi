export const EPUB_DEVICE_PRESET = {
  GENERIC: "generic",
  KINDLE: "kindle",
  KOBO: "kobo",
  IPAD: "ipad",
} as const;

export type EpubDevicePreset = (typeof EPUB_DEVICE_PRESET)[keyof typeof EPUB_DEVICE_PRESET];
