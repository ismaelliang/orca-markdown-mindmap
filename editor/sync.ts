/**
 * The only code that talks to Orca's document session. The Markmap view is read-only — edits
 * happen in Orca's Source view or outside Orca — so it never calls change(); writes to the file
 * (from Source, an agent or another app) arrive through onReplace().
 */
export function start() {
  const document = orca.document
  if (!document) {
    throw new Error('this file runs as a custom editor')
  }
  return document.session<string>()
}
