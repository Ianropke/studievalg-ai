/** Decision-support pages can place personal choices in URLs. Allow clean paths, fail closed on personal parameters. */
export function allowTelemetry(eventUrl: string, currentUrl: string): boolean {
  try {
    const event = new URL(eventUrl, currentUrl);
    const current = new URL(currentUrl);
    const privateKeys = ["gpa", "q", "u", "ai", "sort", "a", "b", "c", "wAi"];
    const containsChoices = (url: URL) =>
      url.hash.startsWith("#valg?") ||
      url.hash.startsWith("#retning?") ||
      privateKeys.some((key) => url.searchParams.has(key));
    return !containsChoices(event) && !containsChoices(current);
  } catch {
    return false;
  }
}
