import { instructionsUrl, loadInstructions, readyInstructions } from './agent-instructions.js?v=store-kit-2';

const template = document.createElement('template');
template.innerHTML = `
  <button type="button" class="copy-button" aria-label="Copy for agents" aria-describedby="copy-agent-support">
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true"><rect x="5" y="5" width="9" height="9" rx="2"/><path d="M3 11H2V2h9v1"/></svg>
    <span class="copy-label" aria-hidden="true">
      <span class="copy-idle">Copy for agents</span>
      <span class="copy-success">Copied</span>
      <span class="copy-agent-logos">
        <img src="/assets/agent-logos/codex.webp" alt="" width="152" height="152">
        <img src="/assets/agent-logos/claude-code.webp" alt="" width="152" height="152">
        <img src="/assets/agent-logos/cursor.webp" alt="" width="152" height="152">
      </span>
    </span>
  </button>
  <span class="sr" id="copy-agent-support">For Codex, Claude Code, and Cursor.</span>
  <span class="sr" role="status"></span>
`;

class AgentCopy extends HTMLElement {
  connectedCallback() {
    if (this.firstElementChild) return;
    this.append(template.content.cloneNode(true));

    const button = this.querySelector('.copy-button');
    const status = this.querySelector('[role="status"]');
    let timeout;
    // Start loading before the gesture, so Safari can copy synchronously on most visits.
    loadInstructions().catch(() => {});

    button.addEventListener('click', async () => {
      try {
        const text = readyInstructions();
        if (text) {
          await navigator.clipboard.writeText(text);
        } else {
          // Preserve the gesture on a cold click while the Markdown is still in flight.
          const blob = loadInstructions().then(value => new Blob([value], {type: 'text/plain'}));
          blob.catch(() => {});
          await navigator.clipboard.write([new ClipboardItem({'text/plain': blob})]);
        }
      } catch {
        const dialog = document.querySelector('#copy-fallback');
        const field = dialog.querySelector('textarea');
        let link = dialog.querySelector('a');
        try {
          field.value = await loadInstructions();
          field.hidden = false;
          if (link) link.remove();
          if (!dialog.open) dialog.showModal();
          field.focus();
          field.select();
        } catch {
          field.hidden = true;
          if (!link) {
            link = document.createElement('a');
            link.href = instructionsUrl.href;
            link.textContent = 'Open the shopping instructions';
            dialog.append(link);
          }
          if (!dialog.open) dialog.showModal();
          link.focus();
        }
        return;
      }

      this.classList.add('is-copied');
      status.textContent = 'Shopping agent instructions copied';
      clearTimeout(timeout);
      timeout = setTimeout(() => {
        this.classList.remove('is-copied');
        status.textContent = '';
      }, 1800);
    });

    button.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') this.classList.add('preview-dismissed');
    });
    button.addEventListener('blur', () => this.classList.remove('preview-dismissed'));
    this.addEventListener('pointerleave', () => this.classList.remove('preview-dismissed'));
  }
}

customElements.define('agent-copy', AgentCopy);
