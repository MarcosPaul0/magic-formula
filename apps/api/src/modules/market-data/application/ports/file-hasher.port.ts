/** REL-02: SHA-256 do arquivo bruto, o mesmo em download e upload. */
export interface FileHasher {
  sha256(filePath: string): Promise<string>;
}
