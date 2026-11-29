export interface PreviewUploadCommand {
  /** Onde o upload caiu; o caso de uso move o arquivo para a área de prévias. */
  readonly filePath: string;
  readonly originalName: string;
}
