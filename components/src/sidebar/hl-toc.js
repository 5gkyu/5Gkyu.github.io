class HlToc extends HTMLElement {
  connectedCallback() {
    if (this.dataset.customMode === 'true') return;
    if (this.dataset.rendered) return;
    this.dataset.rendered = 'true';
    this._onContentLoaded = () => this.render();
    window.addEventListener('halcyon-content-loaded', this._onContentLoaded);
    this.render();
  }

  render() {
    if (this.dataset.customMode === 'true') return;
    setTimeout(() => {
      if (this.dataset.customMode === 'true') return;
      const headingHosts = Array.from(document.querySelectorAll('section-heading'));

      // 既存の監視・リスナーを解除（再描画時の重複登録を防止）
      if (this._observer) {
        this._observer.disconnect();
        this._observer = null;
      }
      if (this._onScroll) {
        window.removeEventListener('scroll', this._onScroll);
        this._onScroll = null;
      }
      if (this._onResize) {
        window.removeEventListener('resize', this._onResize);
        this._onResize = null;
      }

      // page-titleを取得 (先頭にあるか確認)
      const pageTitleHost = document.querySelector('page-title');
      let tocTargets = [];

      if (pageTitleHost) {
        const titleId = 'hl-heading-top';
        pageTitleHost.id = titleId;
        const titleText = pageTitleHost.textContent.trim();
        tocTargets.push({ id: titleId, text: titleText || 'Top', target: pageTitleHost, level: 2, isTop: true });
      }

      if (headingHosts.length > 0) {
        const headingTargets = headingHosts.map((host, index) => {
          const section = host.closest('section');
          const target = section || host.querySelector('h2') || host;
          if (!target.id) target.id = `hl-heading-${index}`;
          return { id: target.id, text: host.textContent.trim(), target, level: 2 };
        }).filter(item => item.text.length > 0);

        tocTargets = tocTargets.concat(headingTargets);
      } else {
        // 記事ページ用: .hl-layout-main 内の h2 / h3 を収集（idがなければ自動付与）
        const contentHeadings = Array.from(
          document.querySelectorAll('.hl-layout-main h2, .hl-layout-main h3')
        );
        let currentH2Id = null;
        contentHeadings.forEach((el, index) => {
          if (!el.id) {
            el.id = `hl-sec-${index + 1}`;
          }
          const isH3 = el.tagName === 'H3';
          if (!isH3) currentH2Id = el.id;
          tocTargets.push({
            id: el.id,
            text: el.textContent.trim(),
            target: el,
            level: isH3 ? 3 : 2,
            parentH2: isH3 ? currentH2Id : null
          });
        });
      }

      if (tocTargets.length === 0) return;

      // h2・h3 をすべて常時表示で階層構築（1行省略時にホバーで全文確認できるよう title 属性を付与）
      const escapeAttr = (str) => String(str).replace(/&/g, '&amp;').replace(/"/g, '&quot;');
      const hasH3 = tocTargets.some(t => t.level === 3);
      let linksHtml = '';

      if (!hasH3) {
        tocTargets.forEach((item) => {
          linksHtml += `<a href="#${item.id}" class="hl-toc__link" data-toc-id="${item.id}" title="${escapeAttr(item.text)}"><span class="hl-toc__dot" aria-hidden="true"></span><span class="hl-toc__text">${item.text}</span></a>`;
        });
      } else {
        let i = 0;
        while (i < tocTargets.length) {
          const item = tocTargets[i];
          if (item.level === 3) {
            linksHtml += `<a href="#${item.id}" class="hl-toc__link hl-toc__link--h3" data-toc-id="${item.id}" data-parent="" title="${escapeAttr(item.text)}"><span class="hl-toc__dot" aria-hidden="true"></span><span class="hl-toc__text">${item.text}</span></a>`;
            i++;
          } else {
            linksHtml += `<a href="#${item.id}" class="hl-toc__link" data-toc-id="${item.id}" data-h2id="${item.id}" title="${escapeAttr(item.text)}"><span class="hl-toc__dot" aria-hidden="true"></span><span class="hl-toc__text">${item.text}</span></a>`;
            const h3Items = [];
            let j = i + 1;
            while (j < tocTargets.length && tocTargets[j].level === 3) {
              h3Items.push(tocTargets[j]);
              j++;
            }
            if (h3Items.length > 0) {
              const h3Links = h3Items.map(h =>
                `<a href="#${h.id}" class="hl-toc__link hl-toc__link--h3" data-toc-id="${h.id}" data-parent="${item.id}" title="${escapeAttr(h.text)}"><span class="hl-toc__dot" aria-hidden="true"></span><span class="hl-toc__text">${h.text}</span></a>`
              ).join('');
              linksHtml += `<div class="hl-toc__sub-list is-open" data-group="${item.id}"><div class="hl-toc__sub-list__inner">${h3Links}</div></div>`;
              i = j;
            } else {
              i++;
            }
          }
        }
      }

      this.innerHTML = `
        <div class="hl-sidebar-block hl-toc-box" style="margin-bottom:0;">
          <div class="hl-sidebar-title">
            <span><img src="https://5gkyu.github.io/icon/content.svg" alt="" style="width:1em;height:1em;vertical-align:middle;display:inline-block;"></span>
            Contents
          </div>
          <nav class="hl-toc__list" aria-label="目次">
            <div class="hl-toc__rail" aria-hidden="true"></div>
            <div class="hl-toc__rail-fill" aria-hidden="true"></div>
            ${linksHtml}
          </nav>
        </div>`;

      const listEl = this.querySelector('.hl-toc__list');
      const railEl = this.querySelector('.hl-toc__rail');
      const railFillEl = this.querySelector('.hl-toc__rail-fill');
      const linkElements = Array.from(this.querySelectorAll('.hl-toc__link'));
      const dotElements = linkElements.map(link => link.querySelector('.hl-toc__dot'));
      let lastActiveId = null;

      // スクロール位置に基づく現在地・通過済み状態・縦ライン進行の更新
      const updateProgressAndActive = () => {
        const doc = document.documentElement;
        const maxScroll = Math.max(0, doc.scrollHeight - window.innerHeight);

        // ヘッダー高さ + 余白を基準ラインとし、最後に通過した見出しをアクティブにする
        const anchorY = 128;
        let activeIndex = 0;
        const isNearBottom = maxScroll > 0 && (window.innerHeight + window.scrollY) >= (doc.scrollHeight - 40);

        if (isNearBottom) {
          activeIndex = tocTargets.length - 1;
        } else {
          for (let k = 0; k < tocTargets.length; k++) {
            const rect = tocTargets[k].target.getBoundingClientRect();
            if (rect.top <= anchorY) {
              activeIndex = k;
            } else {
              break;
            }
          }
        }

        const activeItem = tocTargets[activeIndex];
        const activeId = activeItem ? activeItem.id : null;

        linkElements.forEach((link, idx) => {
          link.classList.toggle('is-active', idx === activeIndex);
          link.classList.toggle('is-passed', idx < activeIndex);
        });

        // 親h2の強調表示（h3がアクティブなとき親h2も現在セクションとして示す）
        this.querySelectorAll('.hl-toc__link[data-h2id]').forEach(h2Link => {
          const isParentOfActive = activeItem && activeItem.parentH2 === h2Link.dataset.h2id;
          h2Link.classList.toggle('is-parent-active', !!isParentOfActive);
        });

        // 縦の進行ライン（最初の○の中心〜現在位置）を更新
        if (listEl && railEl && railFillEl && dotElements.length > 1) {
          const listRect = listEl.getBoundingClientRect();
          const firstDotRect = dotElements[0].getBoundingClientRect();
          const lastDotRect = dotElements[dotElements.length - 1].getBoundingClientRect();
          const curDotRect = dotElements[activeIndex].getBoundingClientRect();

          const firstCenter = firstDotRect.top - listRect.top + firstDotRect.height / 2;
          const lastCenter = lastDotRect.top - listRect.top + lastDotRect.height / 2;
          const curCenter = curDotRect.top - listRect.top + curDotRect.height / 2;

          railEl.style.top = `${firstCenter}px`;
          railEl.style.height = `${Math.max(0, lastCenter - firstCenter)}px`;

          let fillCenter = curCenter;
          if (isNearBottom) {
            fillCenter = lastCenter;
          } else if (activeIndex < tocTargets.length - 1) {
            const nextDotRect = dotElements[activeIndex + 1].getBoundingClientRect();
            const nextCenter = nextDotRect.top - listRect.top + nextDotRect.height / 2;
            const curTargetTop = tocTargets[activeIndex].target.getBoundingClientRect().top;
            const nextTargetTop = tocTargets[activeIndex + 1].target.getBoundingClientRect().top;
            const span = nextTargetTop - curTargetTop;
            if (span > 0) {
              const ratio = Math.min(1, Math.max(0, (anchorY - curTargetTop) / span));
              fillCenter = curCenter + (nextCenter - curCenter) * ratio;
            }
          }

          railFillEl.style.top = `${firstCenter}px`;
          railFillEl.style.height = `${Math.max(0, fillCenter - firstCenter)}px`;
        } else if (railEl && railFillEl) {
          railEl.style.height = '0px';
          railFillEl.style.height = '0px';
        }

        // アクティブ見出しが変わったときのみ、TOCコンテナ内で見える位置へ調整
        if (activeId && activeId !== lastActiveId) {
          lastActiveId = activeId;
          const activeLink = linkElements[activeIndex];
          const scrollContainer = activeLink && (activeLink.closest('.sidebar-sticky') || activeLink.closest('hl-toc'));
          if (activeLink && scrollContainer && scrollContainer.scrollHeight > scrollContainer.clientHeight) {
            const linkTop = activeLink.offsetTop;
            const linkBottom = linkTop + activeLink.offsetHeight;
            const viewTop = scrollContainer.scrollTop;
            const viewBottom = viewTop + scrollContainer.clientHeight;
            if (linkTop < viewTop + 24 || linkBottom > viewBottom - 24) {
              const targetScrollTop = linkTop - scrollContainer.clientHeight / 2 + activeLink.clientHeight / 2;
              scrollContainer.scrollTo({ top: Math.max(0, targetScrollTop), behavior: 'smooth' });
            }
          }
        }
      };

      let ticking = false;
      const scheduleUpdate = () => {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(() => {
          ticking = false;
          updateProgressAndActive();
        });
      };

      this._onScroll = scheduleUpdate;
      this._onResize = scheduleUpdate;
      window.addEventListener('scroll', this._onScroll, { passive: true });
      window.addEventListener('resize', this._onResize, { passive: true });

      // 初期状態を即時反映
      updateProgressAndActive();
    }, 50);
  }

  disconnectedCallback() {
    if (this._onContentLoaded) {
      window.removeEventListener('halcyon-content-loaded', this._onContentLoaded);
    }
    if (this._onScroll) {
      window.removeEventListener('scroll', this._onScroll);
    }
    if (this._onResize) {
      window.removeEventListener('resize', this._onResize);
    }
    if (this._observer) {
      this._observer.disconnect();
      this._observer = null;
    }
  }
}
customElements.define('hl-toc', HlToc);
