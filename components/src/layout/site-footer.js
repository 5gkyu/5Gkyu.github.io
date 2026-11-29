class SiteFooter extends HTMLElement {
  connectedCallback() {
    if (this.dataset.rendered) return;
    this.dataset.rendered = 'true';
    const copyText = this.getAttribute('copy') || '5Gkyu';
    const year = new Date().getFullYear();

    this.innerHTML = `
      <style>
        .site-footer__art-wrap {
          max-width: 1100px;
          margin: 0 auto;
          position: relative;
        }

        /* 上部の繊細なアトリエ風ヘアライン装飾 */
        .site-footer__ornament {
          display: flex;
          align-items: center;
          gap: 0.9rem;
          margin-bottom: 1.65rem;
          opacity: 0.55;
        }
        .site-footer__ornament-line {
          flex: 1;
          height: 1px;
          background: linear-gradient(90deg, rgba(251, 246, 234, 0.32), rgba(251, 246, 234, 0.05));
        }
        .site-footer__ornament-line--rev {
          background: linear-gradient(90deg, rgba(251, 246, 234, 0.05), rgba(251, 246, 234, 0.32));
        }
        .site-footer__ornament-mark {
          display: inline-flex;
          align-items: center;
          gap: 0.45rem;
          color: var(--clr-cream);
          font-size: 0.65rem;
          letter-spacing: 0.24em;
          text-transform: uppercase;
          white-space: nowrap;
        }
        .site-footer__ornament-diamond {
          width: 6px;
          height: 6px;
          border: 1px solid var(--clr-peach);
          transform: rotate(45deg);
          display: inline-block;
        }

        /* メインの2カラム（左：ブランド＆ステートメント / 右：ポータル＆リンク） */
        .site-footer__stage {
          display: grid;
          grid-template-columns: minmax(220px, 1.05fr) minmax(0, 1.35fr);
          gap: 2.2rem 3rem;
          align-items: start;
          padding-bottom: 1.8rem;
          border-bottom: 1px solid rgba(251, 246, 234, 0.14);
        }

        /* 左側：エンブレム＋タイポグラフィ */
        .site-footer__identity {
          display: flex;
          flex-direction: column;
          gap: 1rem;
        }
        .site-footer__brand-row {
          display: flex;
          align-items: center;
          gap: 1.15rem;
          text-decoration: none;
          width: fit-content;
          transition: opacity 0.25s ease;
        }
        .site-footer__brand-row:hover {
          opacity: 0.82;
        }
        .site-footer__emblem {
          position: relative;
          width: 54px;
          height: 54px;
          border-radius: 50%;
          border: 1px solid rgba(251, 246, 234, 0.24);
          display: flex;
          align-items: center;
          justify-content: center;
          background: radial-gradient(circle at 30% 30%, rgba(251, 246, 234, 0.1), rgba(251, 246, 234, 0.02));
          flex-shrink: 0;
        }
        .site-footer__emblem::after {
          content: '';
          position: absolute;
          inset: -5px;
          border-radius: 50%;
          border: 1px dashed rgba(238, 175, 161, 0.28);
          pointer-events: none;
        }
        .site-footer__emblem img {
          width: 34px;
          height: 34px;
          filter: brightness(0) invert(1) opacity(0.92);
          display: block;
        }
        .site-footer__brand-title {
          font-family: 'Quicksand', sans-serif;
          font-size: 1.85rem;
          font-weight: 700;
          color: var(--clr-cream);
          margin: 0;
          line-height: 1;
          letter-spacing: 0.06em;
        }
        .site-footer__brand-sub {
          font-size: 0.74rem;
          color: var(--clr-cream);
          opacity: 0.6;
          margin-top: 0.45rem;
          letter-spacing: 0.14em;
        }
        .site-footer__motto {
          font-size: 0.78rem;
          line-height: 1.75;
          color: rgba(251, 246, 234, 0.62);
          letter-spacing: 0.04em;
          max-width: 32ch;
          padding-left: 0.85rem;
          border-left: 2px solid rgba(154, 176, 143, 0.55);
        }

        /* 右側：INDEX（ポータル対応）とSNS導線 */
        .site-footer__nav-area {
          display: flex;
          flex-direction: column;
          gap: 1.5rem;
        }
        .site-footer__sec-label {
          font-size: 0.66rem;
          font-weight: 700;
          color: rgba(251, 246, 234, 0.48);
          letter-spacing: 0.2em;
          text-transform: uppercase;
          margin-bottom: 0.75rem;
          display: flex;
          align-items: center;
          gap: 0.5rem;
        }
        .site-footer__sec-label::before {
          content: '';
          width: 14px;
          height: 1px;
          background: var(--clr-sage);
          opacity: 0.8;
        }

        /* ポータルインデックス（番号付きブックレット風 2×2） */
        .site-footer__portal-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 0.55rem 0.9rem;
        }
        .site-footer__portal-link {
          display: flex;
          align-items: baseline;
          gap: 0.55rem;
          padding: 0.45rem 0.65rem;
          border-radius: 8px;
          border: 1px solid rgba(251, 246, 234, 0.1);
          background: rgba(251, 246, 234, 0.03);
          color: var(--clr-cream);
          text-decoration: none;
          transition: background-color 0.22s ease, border-color 0.22s ease, transform 0.22s ease;
        }
        .site-footer__portal-link:hover {
          background: rgba(251, 246, 234, 0.1);
          border-color: rgba(238, 175, 161, 0.55);
          transform: translateY(-2px);
        }
        .site-footer__portal-no {
          font-family: monospace;
          font-size: 0.66rem;
          color: var(--clr-peach);
          opacity: 0.85;
        }
        .site-footer__portal-name {
          font-size: 0.84rem;
          font-weight: 700;
          letter-spacing: 0.04em;
        }

        /* SNS & ユーティリティ行 */
        .site-footer__connect-row {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 0.55rem;
        }
        .site-footer__sns-pill {
          display: inline-flex;
          align-items: center;
          gap: 0.42rem;
          padding: 0.36rem 0.72rem;
          border-radius: 999px;
          border: 1px solid rgba(251, 246, 234, 0.16);
          background: rgba(251, 246, 234, 0.04);
          color: rgba(251, 246, 234, 0.84);
          font-size: 0.74rem;
          font-weight: 600;
          letter-spacing: 0.04em;
          text-decoration: none;
          transition: background-color 0.2s ease, border-color 0.2s ease, color 0.2s ease, transform 0.2s ease;
        }
        .site-footer__sns-pill:hover {
          background: rgba(154, 176, 143, 0.2);
          border-color: rgba(154, 176, 143, 0.7);
          color: #ffffff;
          transform: translateY(-1px);
        }
        .site-footer__sns-pill svg {
          width: 13px;
          height: 13px;
          fill: currentColor;
          flex-shrink: 0;
        }

        /* 奥付（Colophon）下段バー */
        .site-footer__colophon {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: space-between;
          gap: 0.75rem 1.5rem;
          padding-top: 1.15rem;
        }
        .site-footer__colophon-left {
          display: flex;
          align-items: center;
          gap: 0.9rem;
          flex-wrap: wrap;
        }
        .site-footer__policy-link {
          color: rgba(251, 246, 234, 0.62);
          font-size: 0.74rem;
          letter-spacing: 0.08em;
          text-decoration: none;
          transition: color 0.2s ease;
        }
        .site-footer__policy-link:hover {
          color: var(--clr-peach);
        }
        .site-footer__sep {
          color: rgba(251, 246, 234, 0.24);
          font-size: 0.72rem;
        }
        .site-footer__copy {
          margin: 0;
          color: rgba(251, 246, 234, 0.56);
          font-size: 0.74rem;
          letter-spacing: 0.08em;
        }
        .site-footer__chara-hint {
          font-size: 0.68rem;
          letter-spacing: 0.1em;
          color: rgba(251, 246, 234, 0.42);
        }

        @media (max-width: 820px) {
          .site-footer__stage {
            grid-template-columns: 1fr;
            gap: 1.6rem;
          }
        }
        @media (max-width: 520px) {
          .site-footer__portal-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
          .site-footer__colophon {
            flex-direction: column;
            align-items: flex-start;
          }
        }
      </style>

      <footer class="site-footer fluffy-entry delay-3" role="contentinfo">
        <img class="site-footer__chara" src="/icon/Fuka_footer.png" alt="いちのせ ふうか" role="button" tabindex="0" title="トップへ戻る" draggable="false" oncontextmenu="return false;" id="fuka-chara" onerror="this.style.display='none'">
        <div class="site-footer__body">
          <div class="site-footer__art-wrap">

            <div class="site-footer__ornament" aria-hidden="true">
              <span class="site-footer__ornament-line site-footer__ornament-line--rev"></span>
              <span class="site-footer__ornament-mark">
                <span class="site-footer__ornament-diamond"></span>
                <span>HALCYON ARCHIVE</span>
                <span class="site-footer__ornament-diamond"></span>
              </span>
              <span class="site-footer__ornament-line"></span>
            </div>

            <div class="site-footer__stage">
              <div class="site-footer__identity">
                <a href="/" class="site-footer__brand-row">
                  <span class="site-footer__emblem" aria-hidden="true">
                    <img src="/icon/hl-logo-6A7963.png" alt="" draggable="false" oncontextmenu="return false;">
                  </span>
                  <span>
                    <h2 class="site-footer__brand-title">Halcyon</h2>
                    <p class="site-footer__brand-sub">5Gkyu's Space</p>
                  </span>
                </a>
                <p class="site-footer__motto">
                  Webアプリ、ゲームツール、考察と図解の記録をまとめた個人アーカイブ。
                </p>
              </div>

              <div class="site-footer__nav-area">
                <div>
                  <p class="site-footer__sec-label">Index &amp; Portals</p>
                  <nav class="site-footer__portal-grid" aria-label="サイトインデックス">
                    <a href="/#archive" class="site-footer__portal-link">
                      <span class="site-footer__portal-no">01</span>
                      <span class="site-footer__portal-name">Archive</span>
                    </a>
                    <a href="/#app" class="site-footer__portal-link">
                      <span class="site-footer__portal-no">02</span>
                      <span class="site-footer__portal-name">App</span>
                    </a>
                    <a href="/#play" class="site-footer__portal-link">
                      <span class="site-footer__portal-no">03</span>
                      <span class="site-footer__portal-name">Play</span>
                    </a>
                    <a href="/#other" class="site-footer__portal-link">
                      <span class="site-footer__portal-no">04</span>
                      <span class="site-footer__portal-name">Other</span>
                    </a>
                  </nav>
                </div>

                <div>
                  <p class="site-footer__sec-label">Links</p>
                  <nav class="site-footer__connect-row" aria-label="外部リンク・SNS">
                    <a href="/KyuLink/?tag=Kyu" class="site-footer__sns-pill">KyuLink</a>
                    <a href="https://x.com/5gkyu" class="site-footer__sns-pill" target="_blank" rel="noopener noreferrer">
                      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
                      <span>X</span>
                    </a>
                    <a href="https://steamcommunity.com/id/QueenKyu/" class="site-footer__sns-pill" target="_blank" rel="noopener noreferrer">
                      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11.979 0C5.678 0 .511 4.86.022 11.037l6.432 2.658c.545-.371 1.203-.59 1.912-.59.063 0 .125.004.188.006l2.861-4.142V8.91c0-2.495 2.028-4.524 4.524-4.524 2.494 0 4.524 2.031 4.524 4.527s-2.03 4.525-4.524 4.525h-.105l-4.076 2.911c0 .052.004.105.004.159 0 1.875-1.515 3.396-3.39 3.396-1.635 0-3.016-1.173-3.331-2.727L.436 15.27C1.862 20.307 6.486 24 11.979 24c6.627 0 11.999-5.373 11.999-12S18.605 0 11.979 0z"/></svg>
                      <span>Steam</span>
                    </a>
                    <a href="https://discord.gg/SkvCmGcKZ" class="site-footer__sns-pill" target="_blank" rel="noopener noreferrer">
                      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19.27 4.73a16.14 16.14 0 0 0-3.97-1.23.1.1 0 0 0-.1.05c-.17.3-.37.72-.5 1.03a14.9 14.9 0 0 0-4.4 0c-.13-.31-.33-.73-.5-1.03a.1.1 0 0 0-.1-.05 16.14 16.14 0 0 0-3.97 1.23.1.1 0 0 0-.04.04A15.82 15.82 0 0 0 2 17.68a.1.1 0 0 0 .04.07 16.69 16.69 0 0 0 5.03 2.54.1.1 0 0 0 .1-.03c.42-.57.8-1.19 1.11-1.84a.1.1 0 0 0-.05-.13 10.9 10.9 0 0 1-1.57-.75.1.1 0 0 1-.01-.17c.1-.07.2-.15.3-.23a.1.1 0 0 1 .1-.02 11.53 11.53 0 0 0 9.88 0 .1.1 0 0 1 .1.02c.1.08.2.16.3.23a.1.1 0 0 1-.01.17 10.9 10.9 0 0 1-1.57.75.1.1 0 0 0-.05.13c.31.65.69 1.27 1.11 1.84a.1.1 0 0 0 .1.03 16.69 16.69 0 0 0 5.03-2.54.1.1 0 0 0 .04-.07 15.82 15.82 0 0 0-4.23-12.91.1.1 0 0 0-.04-.04zM9 14.5a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zm6 0a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3z"/></svg>
                      <span>Discord</span>
                    </a>
                    <a href="https://note.com/5gkyu" class="site-footer__sns-pill" target="_blank" rel="noopener noreferrer">
                      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-5 14H7v-2h7v2zm3-4H7v-2h10v2zm0-4H7V7h10v2z"/></svg>
                      <span>note</span>
                    </a>
                    <a href="https://kiite.jp/playlist/TeeyGbDqxe" class="site-footer__sns-pill" target="_blank" rel="noopener noreferrer">
                      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z"/></svg>
                      <span>Kiite</span>
                    </a>
                  </nav>
                </div>
              </div>
            </div>

            <div class="site-footer__colophon">
              <div class="site-footer__colophon-left">
                <p class="site-footer__copy">&copy; ${year} ${copyText}</p>
                <span class="site-footer__sep" aria-hidden="true">/</span>
                <a href="/policy/" class="site-footer__policy-link">Policy</a>
              </div>
              <span class="site-footer__chara-hint">Click character to return top</span>
            </div>

          </div>
        </div>
      </footer>
    `;

    const chara = this.querySelector('#fuka-chara');
    if (chara) {
      if (chara.complete) {
        chara.classList.add('is-loaded');
      } else {
        chara.addEventListener('load', () => chara.classList.add('is-loaded'));
      }
      const handleAction = (e) => {
        e.preventDefault();
        if (chara.classList.contains('is-animating')) return;
        chara.classList.add('is-animating');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        setTimeout(() => {
          chara.classList.remove('is-animating');
        }, 800);
      };
      chara.addEventListener('click', handleAction);
      chara.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') handleAction(e);
      });
    }
  }
}
customElements.define('site-footer', SiteFooter);
