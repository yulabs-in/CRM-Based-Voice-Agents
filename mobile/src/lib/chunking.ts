export const SECURE_STORE_CHUNK_SIZE = 1800;

export function splitIntoChunks(value: string, chunkSize = SECURE_STORE_CHUNK_SIZE): string[] {
  if (!value) return [""];
  const chunks: string[] = [];
  for (let i = 0; i < value.length; i += chunkSize) {
    chunks.push(value.slice(i, i + chunkSize));
  }
  return chunks;
}
