export const instructionsUrl = new URL('../shopping-agent.md?v=store-kit-2', import.meta.url);
let cachedText;
let pending;

export function readyInstructions() {
  return cachedText;
}

export function loadInstructions() {
  if (!pending) {
    pending = fetch(instructionsUrl).then(async response => {
      if (!response.ok) throw Error('Could not load shopping instructions');
      const text = await response.text();
      if (!text.startsWith('# Bring my store to iMessage with Keiki\n')) {
        throw Error('Unexpected shopping instructions response');
      }
      cachedText = text;
      return text;
    }).catch(error => {
      pending = undefined;
      throw error;
    });
  }
  return pending;
}
