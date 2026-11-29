/**
 * Halcyon ブランドロゴ（B-1 ブックプレート × Fraunces）
 * 使用例:
 *   <hl-logo></hl-logo>
 *   <hl-logo size="sm"></hl-logo>
 *   <hl-logo size="lg" href="/"></hl-logo>
 */
class HlLogo extends HTMLElement {
  connectedCallback() {
    if (this.dataset.rendered) return;
    this.dataset.rendered = 'true';

    // Fraunces フォント（Halcyon 7文字のみ）が未読み込みなら自動注入
    if (!document.getElementById('hl-logo-font')) {
      const link = document.createElement('link');
      link.id = 'hl-logo-font';
      link.rel = 'stylesheet';
      link.href = 'https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600&text=Halcyon&display=swap';
      document.head.appendChild(link);
    }

    const size = this.getAttribute('size') || 'md';
    const href = this.getAttribute('href');
    const isSmall = size === 'sm';

    const heightMap = {
      sm: '30px',
      md: '52px',
      lg: '84px'
    };
    const height = this.getAttribute('height') || heightMap[size] || heightMap.md;

    const outerStroke = isSmall ? '1.5' : '1';
    const innerStroke = isSmall ? '2.1' : '1.5';
    const dotR = isSmall ? '2.6' : '2.2';

    const svgHtml = `
      <svg viewBox="0 0 280 92"
        style="display:block; height:${height}; width:auto; overflow:visible;"
        role="img" aria-label="Halcyon">
        <rect x="4" y="10" width="272" height="76" fill="none"
          stroke="var(--line, rgba(106, 86, 74, 0.28))" stroke-width="${outerStroke}" />
        <rect x="9" y="15" width="262" height="66" fill="none"
          stroke="var(--ink, var(--clr-brown, #6A564A))" stroke-width="${innerStroke}" />
        <circle cx="4" cy="10" r="${dotR}" fill="var(--sage, var(--clr-sage, #9AB08F))" />
        <circle cx="276" cy="10" r="${dotR}" fill="var(--sage, var(--clr-sage, #9AB08F))" />
        <circle cx="4" cy="86" r="${dotR}" fill="var(--sage, var(--clr-sage, #9AB08F))" />
        <circle cx="276" cy="86" r="${dotR}" fill="var(--sage, var(--clr-sage, #9AB08F))" />
        <text x="140" y="60" text-anchor="middle"
          style="font-family:'Fraunces', Georgia, serif; font-weight:600; font-variation-settings:'opsz' 72;"
          font-size="44" letter-spacing="0.2"
          fill="var(--ink, var(--clr-brown, #6A564A))">Halcyon</text>
      </svg>
    `;

    this.style.display = 'inline-block';
    this.style.lineHeight = '0';

    if (href) {
      this.innerHTML = `<a href="${href}" aria-label="Halcyon トップ" style="display:inline-block; text-decoration:none; color:inherit;">${svgHtml}</a>`;
    } else {
      this.innerHTML = svgHtml;
    }
  }
}

if (!customElements.get('hl-logo')) {
  customElements.define('hl-logo', HlLogo);
}
