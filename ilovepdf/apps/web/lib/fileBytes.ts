/** Read a browser File into a standalone Uint8Array for engine calls. */
export async function fileToBytes(file: File): Promise<Uint8Array> {
  return new Uint8Array(await file.arrayBuffer());
}

export async function filesToBytes(files: File[]): Promise<Uint8Array[]> {
  return Promise.all(files.map(fileToBytes));
}
