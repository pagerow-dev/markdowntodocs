export function extractSitemapUrls(xml: string): string[];
export function mapChangedFilesToUrls(
  changedFiles: string[],
  sitemapUrls: string[],
  options?: {
    prevSitemapXml?: string;
    currentSitemapXml?: string;
    keyFilename?: string;
    submitAll?: boolean;
  }
): string[];
export function buildIndexNowPayload(params: {
  host: string;
  key: string;
  urlList: string[];
}): {
  host: string;
  key: string;
  keyLocation: string;
  urlList: string[];
};
