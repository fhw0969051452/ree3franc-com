/** Completion is recorded by the offline importer, never inferred from text length. */
export function hasCompleteThemeArticle(article: { content?: string; content_complete?: boolean }) {
  return article.content_complete === true && Boolean(article.content?.trim());
}