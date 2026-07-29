export function buildPixelImgTag(publicCode: string, domain: string): string {
  const normalizedDomain = domain.replace(/^https?:\/\//, "").replace(/\/$/, "");
  return `<img src="https://${normalizedDomain}/na/${publicCode}" width="1" height="1" alt="" style="border:0;width:1px;height:1px;" />`;
}

export function buildSnippetTag(siteId: string, baseUrl: string): string {
  const url = baseUrl.replace(/\/$/, "");
  return `<script src="${url}/embed.js" data-site-id="${siteId}" defer></script>`;
}

export function getAppBaseUrl(): string {
  return (
    process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"
  ).replace(/\/$/, "");
}
