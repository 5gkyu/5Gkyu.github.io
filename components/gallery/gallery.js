/**
 * =============================================================
 * Halcyon Component Gallery - ナビゲーション / 検索 / カタログ
 * -------------------------------------------------------------
 * 使い方:
 *   <hl-layout cols="1" size="full" class="gx-shell">
 *     <nav class="gx-nav" data-page="ui"></nav>
 *     <main class="hl-layout-main gx-main"> ... </main>
 *   </hl-layout>
 *   <script src="./gallery/gallery.js" defer></script>
 *
 * ページ・セクション・コンポーネントの対応表はこのファイルに一元管理する。
 * 新しいデモを追加した場合は PAGES と CATALOG を更新すること。
 * =============================================================
 */
(function () {
  'use strict';

  // ── パス解決（/components/gallery/gallery.js を基準にする） ──
  const scriptEl = document.currentScript;
  const scriptSrc = scriptEl && scriptEl.src ? scriptEl.src : new URL('/components/gallery/gallery.js', location.href).href;
  const COMPONENTS_BASE = new URL('../', scriptSrc);
  const IS_FILE = location.protocol === 'file:';

  // ── アイコン（インラインSVG / currentColor） ──
  const ICON = {
    logo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="3.5"/><rect x="3" y="14" width="7" height="7" rx="3.5"/><rect x="14" y="14" width="7" height="7" rx="2"/></svg>',
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20h14V9.5"/><path d="M10 20v-6h4v6"/></svg>',
    foundation: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="8.5" cy="10" r="1.3" fill="currentColor"/><circle cx="12" cy="7.5" r="1.3" fill="currentColor"/><circle cx="15.5" cy="10" r="1.3" fill="currentColor"/><path d="M12 21a2.5 2.5 0 0 1 0-5h1.5a2.5 2.5 0 0 0 0-5"/></svg>',
    ui: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="6" rx="3"/><rect x="3" y="14" width="11" height="5" rx="2.5"/><circle cx="18.5" cy="16.5" r="2.5"/></svg>',
    content: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4"/><path d="M9 12h7M9 16h5"/></svg>',
    data: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M3 10h18M9 10v10"/></svg>',
    embed: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="5" width="19" height="14" rx="3"/><path d="m10 9.5 5 2.5-5 2.5z" fill="currentColor"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
    menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h10"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>'
  };

  // ── ページ定義（順序 = ナビ・ページャーの順序） ──
  // sections: [id, 表示名, [タブ名...]]
  const PAGES = [
    {
      id: 'index', title: 'インデックス', en: 'Overview', icon: 'home', file: null,
      desc: 'ギャラリー全体の目次と、全コンポーネントの早見表。',
      sections: [
        ['sec-howto', 'はじめかた', []],
        ['sec-gallery', 'ギャラリー一覧', []],
        ['sec-ref', 'コンポーネント早見表', []],
        ['sec-new-demo', '新規追加コンポーネント', []]
      ]
    },
    {
      id: 'foundation', title: 'デザイン基礎', en: 'Foundation', icon: 'foundation', file: 'demo_foundation.html',
      desc: 'カラーパレット・レイアウト・タイポグラフィ・ヘッダー・フッター・グローバルスタイルなど、土台となる設計を解説します。',
      tags: ['Color Palette', 'Layout', 'Typography', 'Header/Footer', 'Animation'],
      sections: [
        ['sec-howto', 'はじめかた', []],
        ['sec-colors', 'Color Palette', []],
        ['sec-layout', 'Layout & Typography', ['見出し階層', 'レイアウト', 'カラム（列）', 'アニメーション']],
        ['sec-header-footer', 'Header / Footer', ['基本構造', 'スマホ専用機能']],
        ['sec-global', 'Global Styles', ['スクロールバー', 'テキスト選択', 'ドラッグ制御', '背景', 'ページ遷移']]
      ]
    },
    {
      id: 'ui', title: 'UI コンポーネント', en: 'UI Components', icon: 'ui', file: 'demo_ui.html',
      desc: 'ボタン・アラート・バッジ・アコーディオン・タブ・モーダル・ツールチップ・モバイルシートなど、最もよく使う基本部品。',
      tags: ['hl-button', 'hl-alert', 'hl-tabs', 'hl-modal', 'hl-tooltip', 'hl-chip'],
      sections: [
        ['sec-extended', 'Extended Components', []],
        ['sec-basic', 'Basic UI', ['hl-button', 'hl-alert', '.hl-badge', '.hl-link']],
        ['sec-interactive', 'Interactive', ['hl-accordion', 'hl-tabs']],
        ['sec-overlays', 'Overlays', ['HlToast (通知)', 'hl-modal (ダイアログ)']],
        ['sec-interaction', 'Interaction', ['hl-tooltip', 'hl-popover', 'hl-drawer']],
        ['sec-utility', 'Utility', ['hl-divider', 'hl-avatar', 'hl-chip', 'hl-image']],
        ['sec-mobile', 'Mobile', ['hl-app-sheet']]
      ]
    },
    {
      id: 'content', title: 'コンテンツ', en: 'Content', icon: 'content', file: 'demo_content.html',
      desc: '記事・シナリオ・ブログで使う部品。チャットUI・カード・カルーセル・引用・リード文・比較・図版・参考文献・脚注など。',
      tags: ['hl-chat', 'hl-card-grid', 'hl-archive-search', 'hl-lead', 'hl-compare', 'hl-fn'],
      sections: [
        ['sec-cards', 'Cards', ['hl-card / hl-card-grid', 'hl-archive-search']],
        ['sec-chat', 'Chat UI', ['基本', 'キャラクター一覧', '会話サンプル', '人数の目安', '画像なしフォールバック', '直接パス指定']],
        ['sec-content', 'Code & Step', ['hl-code', 'hl-step']],
        ['sec-article', 'Article Components', ['hl-lead', 'hl-figure', 'hl-compare', 'hl-cite', 'hl-fn / hl-footnotes', 'hl-quote', 'hl-share']],
        ['sec-carousel', 'Carousel', []],
        ['sec-sidebar', 'Sidebar Components', ['hl-sidebar-box', 'hl-profile', 'hl-toc']],
        ['sec-nav', 'Navigation', []]
      ]
    },
    {
      id: 'data', title: 'データ・フォーム', en: 'Data & Forms', icon: 'data', file: 'demo_data.html',
      desc: 'フォーム入力・データ表示・スライダー・ローディング演出など。情報を受け取り、整理して表示する部品。',
      tags: ['hl-input', 'hl-select', 'hl-file-input', 'hl-table', 'hl-slider', 'hl-skeleton'],
      sections: [
        ['sec-forms', 'Forms', ['hl-input', 'hl-textarea', 'hl-select', 'checkbox / radio', 'hl-toggle', 'hl-file-input']],
        ['sec-slider', 'Slider', ['基本', 'イベント連携', '属性一覧']],
        ['sec-data', 'Data Display', ['hl-table', 'hl-pagination', 'hl-skeleton']],
        ['sec-loading', 'Loading Overlay', ['概要', '進捗バー', 'キャラクター設定']]
      ]
    },
    {
      id: 'embed', title: '動画埋め込み', en: 'Embed', icon: 'embed', file: 'demo_embed.html',
      desc: 'YouTube・ニコニコ動画を記事に埋め込むコンポーネント。URLを指定するだけでレスポンシブな16:9プレーヤーになります。',
      tags: ['hl-embed', 'YouTube', 'Niconico', 'responsive'],
      sections: [
        ['youtube', 'YouTube', []],
        ['niconico', 'ニコニコ動画', []],
        ['direct-src', 'src属性（URL直接指定）', []],
        ['options', 'オプション属性', []],
        ['summary', 'まとめ', []]
      ]
    }
  ];

  // ── コンポーネント早見表 [タグ, ジャンル, 説明, ページID, セクションID, タブ名] ──
  const CATALOG = [
    ['site-header', '基礎', 'ページ上部の固定ナビゲーション', 'foundation', 'sec-header-footer', '基本構造'],
    ['site-footer', '基礎', 'ページ下部のリンク・クレジット', 'foundation', 'sec-header-footer', '基本構造'],
    ['page-title', '基礎', 'H1 ページタイトル（下線付き）', 'foundation', 'sec-layout', '見出し階層'],
    ['section-heading', '基礎', 'H2 セクション見出し（左バー付き）', 'foundation', 'sec-layout', '見出し階層'],
    ['hl-layout', '基礎', '1・2カラムのレイアウトコンテナ', 'foundation', 'sec-layout', 'レイアウト'],
    ['Color Palette', '基礎', 'サイト共通のカラー変数', 'foundation', 'sec-colors', ''],
    ['hl-button', 'UI', 'ボタン（Primary / Secondary / Loading）', 'ui', 'sec-basic', 'hl-button'],
    ['hl-alert', 'UI', 'お知らせ・警告・成功メッセージ', 'ui', 'sec-basic', 'hl-alert'],
    ['.hl-badge', 'UI', 'カテゴリタグ・バッジ', 'ui', 'sec-basic', '.hl-badge'],
    ['.hl-link', 'UI', 'インラインリンクスタイル', 'ui', 'sec-basic', '.hl-link'],
    ['hl-accordion', 'UI', 'クリックで開閉する折りたたみ', 'ui', 'sec-interactive', 'hl-accordion'],
    ['hl-tabs', 'UI', 'タブ切り替えUI', 'ui', 'sec-interactive', 'hl-tabs'],
    ['HlToast', 'UI', '画面に一時表示されるトースト通知', 'ui', 'sec-overlays', 'HlToast (通知)'],
    ['hl-modal', 'UI', 'モーダルダイアログ', 'ui', 'sec-overlays', 'hl-modal (ダイアログ)'],
    ['hl-tooltip', 'UI', 'ホバーでヒントを表示', 'ui', 'sec-interaction', 'hl-tooltip'],
    ['hl-popover', 'UI', 'クリックで吹き出しパネル', 'ui', 'sec-interaction', 'hl-popover'],
    ['hl-drawer', 'UI', 'サイドからスライドインするパネル', 'ui', 'sec-interaction', 'hl-drawer'],
    ['hl-divider', 'UI', '区切り線（ラベル・破線・太線）', 'ui', 'sec-utility', 'hl-divider'],
    ['hl-avatar', 'UI', 'ユーザーアイコン・丸サムネイル', 'ui', 'sec-utility', 'hl-avatar'],
    ['hl-chip', 'UI', '小さなタグ・ラベル要素', 'ui', 'sec-utility', 'hl-chip'],
    ['hl-image', 'メディア', '遅延読み込み（Blur-Up）画像', 'ui', 'sec-utility', 'hl-image'],
    ['hl-app-sheet', 'UI', 'モバイルでサイドバーをボトムシート化', 'ui', 'sec-mobile', 'hl-app-sheet'],
    ['hl-copy-box', '拡張', 'ワンタップでコピーできるテキストボックス', 'ui', 'sec-extended', ''],
    ['hl-gauge', '拡張', '円形のステータス・進行度ゲージ', 'ui', 'sec-extended', ''],
    ['hl-before-after', '拡張', '画像のビフォーアフター比較スライダー', 'ui', 'sec-extended', ''],
    ['hl-tag-filter', '拡張', '動的なタグフィルタリングバー', 'ui', 'sec-extended', ''],
    ['hl-card', 'コンテンツ', 'サムネイル付きの記事・作品カード', 'content', 'sec-cards', 'hl-card / hl-card-grid'],
    ['hl-card-grid', 'コンテンツ', 'カードをグリッド配置するコンテナ', 'content', 'sec-cards', 'hl-card / hl-card-grid'],
    ['hl-archive-search', 'コンテンツ', 'hl-card をリアルタイム検索で絞り込み', 'content', 'sec-cards', 'hl-archive-search'],
    ['hl-chat', 'コンテンツ', 'チャット形式のセリフUI', 'content', 'sec-chat', '基本'],
    ['hl-code', 'コンテンツ', 'コピー機能付きコードブロック', 'content', 'sec-content', 'hl-code'],
    ['hl-step / hl-step-item', 'コンテンツ', '番号付きの手順ステップ', 'content', 'sec-content', 'hl-step'],
    ['hl-lead', 'コンテンツ', '記事冒頭のリード文ブロック', 'content', 'sec-article', 'hl-lead'],
    ['hl-figure', 'メディア', 'キャプション付き画像ブロック', 'content', 'sec-article', 'hl-figure'],
    ['hl-compare', 'コンテンツ', '左右2カラムの比較レイアウト', 'content', 'sec-article', 'hl-compare'],
    ['hl-cite', 'コンテンツ', '参考文献・引用元の情報ブロック', 'content', 'sec-article', 'hl-cite'],
    ['hl-fn / hl-footnotes', 'コンテンツ', '本文脚注の双方向リンク', 'content', 'sec-article', 'hl-fn / hl-footnotes'],
    ['hl-quote', 'コンテンツ', '引用ブロック（出典リンク付き）', 'content', 'sec-article', 'hl-quote'],
    ['hl-share', 'コンテンツ', 'SNSシェア・URLコピーボタン', 'content', 'sec-article', 'hl-share'],
    ['hl-carousel', 'コンテンツ', 'スライドカルーセル', 'content', 'sec-carousel', ''],
    ['hl-sidebar-box', 'コンテンツ', 'サイドバー用のカスタムボックス', 'content', 'sec-sidebar', 'hl-sidebar-box'],
    ['hl-profile', 'コンテンツ', 'サイドバー用プロフィールボックス', 'content', 'sec-sidebar', 'hl-profile'],
    ['hl-toc', 'コンテンツ', '見出しから自動生成される目次', 'content', 'sec-sidebar', 'hl-toc'],
    ['hl-breadcrumb', 'コンテンツ', 'パンくずリスト', 'content', 'sec-nav', ''],
    ['hl-input', 'フォーム', 'テキスト入力フィールド', 'data', 'sec-forms', 'hl-input'],
    ['hl-textarea', 'フォーム', '複数行のテキスト入力', 'data', 'sec-forms', 'hl-textarea'],
    ['hl-select', 'フォーム', 'ドロップダウン選択', 'data', 'sec-forms', 'hl-select'],
    ['hl-checkbox / hl-radio', 'フォーム', 'チェックボックス・ラジオボタン', 'data', 'sec-forms', 'checkbox / radio'],
    ['hl-toggle', 'フォーム', 'トグルスイッチ', 'data', 'sec-forms', 'hl-toggle'],
    ['hl-file-input', 'フォーム', 'ファイル選択（ボタン型・ドロップゾーン型）', 'data', 'sec-forms', 'hl-file-input'],
    ['hl-slider', 'フォーム', 'スライダー入力', 'data', 'sec-slider', '基本'],
    ['hl-table', 'データ', 'テーブル（縞模様・コンパクト対応）', 'data', 'sec-data', 'hl-table'],
    ['hl-pagination', 'データ', 'ページネーション', 'data', 'sec-data', 'hl-pagination'],
    ['hl-skeleton', 'データ', '読み込み中のプレースホルダー', 'data', 'sec-data', 'hl-skeleton'],
    ['Loading Overlay', 'データ', 'ページ読み込み時のローディング演出', 'data', 'sec-loading', '概要'],
    ['hl-embed', 'メディア', '動画埋め込み（YouTube / ニコニコ）', 'embed', 'youtube', '']
  ];

  const GENRES = ['基礎', 'UI', 'コンテンツ', 'フォーム', 'データ', 'メディア', '拡張'];

  // ── ユーティリティ ──
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pageById = (id) => PAGES.find((p) => p.id === id);
  const sectionOf = (page, secId) => (page.sections.find((s) => s[0] === secId) || [secId, secId, []]);

  function pageUrl(page) {
    if (page.id === 'index') {
      const u = new URL('../archive/other/halcyon_ui_design/', COMPONENTS_BASE).href;
      return IS_FILE ? u + 'index.html' : u;
    }
    return new URL(page.file, COMPONENTS_BASE).href;
  }

  function targetUrl(pageId, secId, tab) {
    const base = pageUrl(pageById(pageId));
    const q = tab ? '?tab=' + encodeURIComponent(tab) : '';
    return base + q + (secId ? '#' + secId : '');
  }

  function countFor(pageId) {
    return CATALOG.filter((c) => c[3] === pageId).length;
  }

  // 条件を満たすまで待機（コンポーネントの遅延レンダリング対策）
  function waitFor(fn, timeout) {
    return new Promise((resolve) => {
      const start = performance.now();
      (function tick() {
        const v = fn();
        if (v || performance.now() - start > timeout) return resolve(v || null);
        setTimeout(tick, 60);
      })();
    });
  }

  // ── 初期化 ──
  function init() {
    const nav = document.querySelector('.gx-nav');
    const main = document.querySelector('.gx-main');
    if (!nav || !main) return;

    const currentId = nav.dataset.page || 'index';
    const current = pageById(currentId) || PAGES[0];

    // 現在ページのセクションは DOM から取得（静的定義より正確）
    const domSections = collectDomSections(main);

    renderNav(nav, current, domSections);
    renderToolbarAndDrawer(nav, main, current);
    if (currentId !== 'index') {
      renderJumpChips(main, domSections);
    }
    renderPager(main, current);
    setupSearch(nav, current);
    setupScrollSpy(nav, main, domSections);
    setupLocalLinks(nav, main);
    renderIndexExtras(current);
    handleInitialTarget();
  }

  // 現在ページの section-heading とタブを収集
  function collectDomSections(main) {
    return Array.from(main.querySelectorAll('section-heading[id]')).map((h) => {
      const scope = h.closest('section');
      let tabs = [];
      if (scope) {
        const firstTabs = scope.querySelector('hl-tabs');
        if (firstTabs) {
          tabs = Array.from(firstTabs.querySelectorAll('.hl-tab-panel[data-label]'))
            .filter((p) => p.parentElement === firstTabs || p.parentElement.closest('hl-tabs') === firstTabs)
            .filter((p) => !p.parentElement.closest('.hl-tab-panel'))
            .map((p) => p.getAttribute('data-label'));
        }
      }
      return { id: h.id, title: h.textContent.trim(), tabs, el: h, scope };
    });
  }

  // ── 左ナビ ──
  function renderNav(nav, current, domSections) {
    const pagesHtml = PAGES.map((p) => {
      const isCur = p.id === current.id;
      const count = p.id === 'index' ? CATALOG.length : countFor(p.id);
      let secsHtml = '';
      if (isCur && domSections.length) {
        secsHtml = '<ul class="gx-secs">' + domSections.map((s) => {
          const items = s.tabs.length
            ? '<ul class="gx-items">' + s.tabs.map((t) =>
                `<li><a class="gx-item" href="?tab=${encodeURIComponent(t)}#${esc(s.id)}" data-sec="${esc(s.id)}" data-tab="${esc(t)}" title="${esc(t)}">${esc(t)}</a></li>`
              ).join('') + '</ul>'
            : '';
          return `<li><a class="gx-sec" href="#${esc(s.id)}" data-sec="${esc(s.id)}">${esc(shortTitle(s.title))}</a>${items}</li>`;
        }).join('') + '</ul>';
      }
      return `<li class="gx-page${isCur ? ' is-current' : ''}">
          <a class="gx-page__link" href="${esc(pageUrl(p))}"${isCur ? ' aria-current="page"' : ''}>
            <span class="gx-page__icon">${ICON[p.icon]}</span>
            <span class="gx-page__name">${esc(p.title)}</span>
            <span class="gx-page__count" title="${p.id === 'index' ? '総コンポーネント数' : '収録コンポーネント数'}">${count}</span>
          </a>${secsHtml}
        </li>`;
    }).join('');

    nav.innerHTML = `
      <a class="gx-brand" href="${esc(pageUrl(PAGES[0]))}">
        <span class="gx-brand__mark">${ICON.logo}</span>
        <span class="gx-brand__text">
          <span class="gx-brand__name">Halcyon UI</span>
          <span class="gx-brand__sub">Component Gallery</span>
        </span>
      </a>
      <div class="gx-search" role="search">
        <label class="gx-search__field">
          ${ICON.search}
          <input class="gx-search__input" type="search" placeholder="コンポーネントを検索" autocomplete="off" spellcheck="false" aria-label="コンポーネントを検索" aria-controls="gx-results">
          <kbd class="gx-search__kbd">/</kbd>
        </label>
        <ul class="gx-results" id="gx-results" role="listbox" hidden></ul>
      </div>
      <p class="gx-nav__label">Pages</p>
      <ul class="gx-pages">${pagesHtml}</ul>
      <div class="gx-nav__foot">
        <code>&lt;script src="/components/components.js"&gt;</code> を1行読み込むだけで、すべての部品が使えます。
      </div>`;
  }

  // 長いセクション名を短縮（ナビ表示用）
  function shortTitle(t) {
    return t.replace(/\s*[（(].*?[)）]\s*$/, '').trim() || t;
  }

  // ── ツールバー + ドロワー（1023px以下） ──
  let drawerApi = { open() {}, close() {}, isMobile: () => false };

  function renderToolbarAndDrawer(nav, main, current) {
    const toolbar = document.createElement('div');
    toolbar.className = 'gx-toolbar';
    toolbar.innerHTML = `
      <button type="button" class="gx-toolbar__btn" data-gx-open aria-controls="gx-drawer" aria-expanded="false">${ICON.menu}<span>目次</span></button>
      <div class="gx-toolbar__where">
        <span class="gx-toolbar__page">${esc(current.title)}</span>
        <span class="gx-toolbar__sec" data-gx-where>${esc(current.en)}</span>
      </div>
      <button type="button" class="gx-toolbar__btn gx-toolbar__btn--ghost" data-gx-search aria-label="検索を開く">${ICON.search}</button>`;
    main.insertBefore(toolbar, main.firstChild);

    const overlay = document.createElement('div');
    overlay.className = 'gx-overlay';
    const drawer = document.createElement('aside');
    drawer.className = 'gx-drawer';
    drawer.id = 'gx-drawer';
    drawer.setAttribute('aria-label', 'ギャラリーメニュー');
    drawer.innerHTML = `<div class="gx-drawer__head"><span>Menu</span><button type="button" class="gx-drawer__close" aria-label="閉じる">${ICON.close}</button></div>`;
    document.body.appendChild(overlay);
    document.body.appendChild(drawer);

    // ナビ本体の元の位置を保持し、画面幅に応じて移動する
    const placeholder = document.createComment('gx-nav-slot');
    nav.parentNode.insertBefore(placeholder, nav);
    const mq = window.matchMedia('(max-width: 1023px)');
    const openBtn = toolbar.querySelector('[data-gx-open]');

    function place() {
      if (mq.matches) {
        if (nav.parentNode !== drawer) drawer.appendChild(nav);
      } else {
        close();
        if (nav.parentNode !== placeholder.parentNode) placeholder.parentNode.insertBefore(nav, placeholder.nextSibling);
      }
    }
    function open(focusSearch) {
      if (!mq.matches) return;
      document.body.classList.add('gx-drawer-open');
      openBtn.setAttribute('aria-expanded', 'true');
      const activeLink = nav.querySelector('.gx-item.is-active, .gx-sec.is-active');
      if (activeLink) keepVisible(nav, activeLink);
      setTimeout(() => {
        if (focusSearch) nav.querySelector('.gx-search__input').focus();
        else drawer.querySelector('.gx-drawer__close').focus();
      }, 50);
    }
    function close() {
      if (!document.body.classList.contains('gx-drawer-open')) return;
      document.body.classList.remove('gx-drawer-open');
      openBtn.setAttribute('aria-expanded', 'false');
    }

    openBtn.addEventListener('click', () => open(false));
    toolbar.querySelector('[data-gx-search]').addEventListener('click', () => open(true));
    overlay.addEventListener('click', close);
    drawer.querySelector('.gx-drawer__close').addEventListener('click', close);
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
    if (mq.addEventListener) mq.addEventListener('change', place); else mq.addListener(place);
    place();

    drawerApi = { open, close, isMobile: () => mq.matches };
  }

  // ナビ内でのみスクロールして要素を見える位置に保つ（ウィンドウはスクロールしない）
  function keepVisible(container, el) {
    const c = container.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    if (r.top < c.top + 40) container.scrollTop -= (c.top + 40 - r.top);
    else if (r.bottom > c.bottom - 40) container.scrollTop += (r.bottom - c.bottom + 40);
  }

  // ── ページ冒頭のセクションジャンプ ──
  function renderJumpChips(main, domSections) {
    if (!domSections.length) return;
    const title = main.querySelector('page-title');
    if (!title) return;
    // page-title 直後の説明文（あれば）の後ろに挿入
    let anchor = title;
    let next = title.nextElementSibling;
    while (next && next.classList.contains('hl-content-text')) { anchor = next; next = next.nextElementSibling; }
    const wrap = document.createElement('nav');
    wrap.className = 'gx-jump';
    wrap.setAttribute('aria-label', 'このページのセクション');
    wrap.innerHTML = domSections.map((s) =>
      `<a class="gx-jump__chip" href="#${esc(s.id)}" data-sec="${esc(s.id)}">${esc(shortTitle(s.title))}${s.tabs.length ? `<span class="gx-jump__num">${s.tabs.length}</span>` : ''}</a>`
    ).join('');
    anchor.after(wrap);
  }

  // ── 前後ページ ──
  function renderPager(main, current) {
    const i = PAGES.findIndex((p) => p.id === current.id);
    const prev = PAGES[i - 1];
    const next = PAGES[i + 1];
    if (!prev && !next) return;
    const el = document.createElement('nav');
    el.className = 'gx-pager';
    el.setAttribute('aria-label', 'ギャラリーの前後ページ');
    el.innerHTML =
      (prev ? `<a class="gx-pager__link gx-pager__link--prev" href="${esc(pageUrl(prev))}"><span class="gx-pager__dir">Prev</span><span class="gx-pager__title">${esc(prev.title)}</span></a>` : '') +
      (next ? `<a class="gx-pager__link gx-pager__link--next" href="${esc(pageUrl(next))}"><span class="gx-pager__dir">Next</span><span class="gx-pager__title">${esc(next.title)}</span></a>` : '');
    main.appendChild(el);
  }

  // ── 検索 ──
  function buildSearchIndex() {
    const list = [];
    CATALOG.forEach((c) => {
      const p = pageById(c[3]);
      const s = sectionOf(p, c[4]);
      list.push({ label: c[0], meta: `${p.title} / ${shortTitle(s[1])}`, page: c[3], sec: c[4], tab: c[5], hay: `${c[0]} ${c[1]} ${c[2]} ${s[1]} ${p.title}`.toLowerCase(), mono: true });
    });
    PAGES.forEach((p) => {
      list.push({ label: p.title, meta: 'ページ', page: p.id, sec: '', tab: '', hay: `${p.title} ${p.en}`.toLowerCase() });
      p.sections.forEach((s) => {
        list.push({ label: shortTitle(s[1]), meta: `${p.title} のセクション`, page: p.id, sec: s[0], tab: '', hay: `${s[1]} ${s[2].join(' ')}`.toLowerCase() });
        s[2].forEach((t) => {
          if (CATALOG.some((c) => c[3] === p.id && c[5] === t)) return; // カタログ側と重複させない
          list.push({ label: t, meta: `${p.title} / ${shortTitle(s[1])}`, page: p.id, sec: s[0], tab: t, hay: `${t} ${s[1]}`.toLowerCase() });
        });
      });
    });
    return list;
  }

  function setupSearch(nav, current) {
    const input = nav.querySelector('.gx-search__input');
    const results = nav.querySelector('.gx-results');
    const index = buildSearchIndex();
    let hits = [];
    let sel = 0;

    function run() {
      const q = input.value.trim().toLowerCase();
      if (!q) { results.hidden = true; results.innerHTML = ''; hits = []; return; }
      hits = index
        .map((it) => {
          const l = it.label.toLowerCase();
          const score = l === q ? 0 : l.startsWith(q) ? 1 : l.includes(q) ? 2 : it.hay.includes(q) ? 3 : 9;
          return { it, score };
        })
        .filter((x) => x.score < 9)
        .sort((a, b) => a.score - b.score || a.it.label.length - b.it.label.length)
        .slice(0, 12)
        .map((x) => x.it);
      sel = 0;
      results.hidden = false;
      if (!hits.length) {
        results.innerHTML = '<li class="gx-results__empty">見つかりませんでした</li>';
        return;
      }
      results.innerHTML = hits.map((h, i) =>
        `<li><a class="gx-result${i === 0 ? ' is-selected' : ''}" role="option" href="${esc(targetUrl(h.page, h.sec, h.tab))}" data-i="${i}">
          <span class="gx-result__name"${h.mono ? '' : ' style="font-family:var(--font-main)"'}>${esc(h.label)}</span>
          <span class="gx-result__meta">${esc(h.meta)}</span></a></li>`
      ).join('');
    }
    function highlight() {
      results.querySelectorAll('.gx-result').forEach((a, i) => a.classList.toggle('is-selected', i === sel));
      const a = results.querySelector('.gx-result.is-selected');
      if (a) {
        const r = a.getBoundingClientRect(), c = results.getBoundingClientRect();
        if (r.bottom > c.bottom) results.scrollTop += r.bottom - c.bottom;
        if (r.top < c.top) results.scrollTop -= c.top - r.top;
      }
    }
    function choose(h) {
      if (!h) return;
      if (h.page === current.id && h.sec) {
        input.value = '';
        run();
        goLocal(h.sec, h.tab);
      } else {
        location.href = targetUrl(h.page, h.sec, h.tab);
      }
    }

    input.addEventListener('input', run);
    input.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') { e.preventDefault(); if (hits.length) { sel = (sel + 1) % hits.length; highlight(); } }
      else if (e.key === 'ArrowUp') { e.preventDefault(); if (hits.length) { sel = (sel - 1 + hits.length) % hits.length; highlight(); } }
      else if (e.key === 'Enter') { e.preventDefault(); choose(hits[sel]); }
      else if (e.key === 'Escape') { if (input.value) { e.stopPropagation(); input.value = ''; run(); } else { input.blur(); } }
    });
    results.addEventListener('click', (e) => {
      const a = e.target.closest('.gx-result');
      if (!a) return;
      const h = hits[+a.dataset.i];
      if (h && h.page === current.id && h.sec) { e.preventDefault(); choose(h); }
    });

    // 「/」または Ctrl+K で検索にフォーカス
    document.addEventListener('keydown', (e) => {
      const t = e.target;
      const typing = t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
      const isSlash = e.key === '/' && !typing;
      const isCtrlK = (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k';
      if (!isSlash && !isCtrlK) return;
      e.preventDefault();
      if (drawerApi.isMobile()) drawerApi.open(true);
      else { input.focus(); input.select(); }
    });
  }

  // ── 同一ページ内の移動（タブの切り替えも行う） ──
  function findTabButton(secId, tab) {
    const h = document.getElementById(secId);
    if (!h) return null;
    const scope = h.closest('section');
    if (!scope) return null;
    const tabs = scope.querySelector('hl-tabs');
    if (!tabs) return null;
    const nav = Array.from(tabs.children).find((c) => c.classList && c.classList.contains('hl-tabs-nav'));
    if (!nav) return null;
    return Array.from(nav.querySelectorAll('.hl-tabs-btn')).find((b) => b.textContent.trim() === tab) || null;
  }

  function goLocal(secId, tab, smooth = true) {
    const h = document.getElementById(secId);
    if (!h) return;
    drawerApi.close();
    const scroll = () => h.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' });
    if (tab) {
      waitFor(() => findTabButton(secId, tab), 4000).then((btn) => {
        if (btn && !btn.classList.contains('is-active')) btn.click();
        scroll();
        refreshSpy();
      });
    } else {
      scroll();
    }
    try {
      const u = new URL(location.href);
      if (tab) u.searchParams.set('tab', tab); else u.searchParams.delete('tab');
      u.hash = secId;
      history.replaceState(null, '', u.href);
    } catch (e) { /* 何もしない */ }
  }

  function setupLocalLinks(nav, main) {
    // ナビ・ジャンプチップ内のページ内リンクを横取りしてタブ切替に対応
    document.addEventListener('click', (e) => {
      const a = e.target.closest('a.gx-sec, a.gx-item, a.gx-jump__chip');
      if (!a) return;
      e.preventDefault();
      goLocal(a.dataset.sec, a.dataset.tab || '');
    });
  }

  function handleInitialTarget() {
    const hash = decodeURIComponent(location.hash.replace(/^#/, ''));
    if (!hash) return;
    const tab = new URLSearchParams(location.search).get('tab') || '';
    // コンポーネントの描画で高さが変わるため、少し待ってから位置を合わせ直す
    const run = () => goLocal(hash, tab, false);
    if (document.readyState === 'complete') setTimeout(run, 250);
    else window.addEventListener('load', () => setTimeout(run, 250), { once: true });
  }

  // ── スクロールスパイ ──
  let refreshSpy = () => {};

  function setupScrollSpy(nav, main, domSections) {
    if (!domSections.length) return;
    const where = main.querySelector('[data-gx-where]');
    let lastKey = '';
    let ticking = false;

    function activeTabOf(s) {
      if (!s.scope) return '';
      const tabs = s.scope.querySelector('hl-tabs');
      if (!tabs) return '';
      const navEl = Array.from(tabs.children).find((c) => c.classList && c.classList.contains('hl-tabs-nav'));
      const btn = navEl && navEl.querySelector('.hl-tabs-btn.is-active');
      return btn ? btn.textContent.trim() : '';
    }

    function update() {
      ticking = false;
      const line = drawerApi.isMobile() ? 170 : 130;
      let active = domSections[0];
      for (const s of domSections) {
        if (s.el.getBoundingClientRect().top - line <= 0) active = s; else break;
      }
      // ページ最下部では最後のセクションを強制的に選択
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
        active = domSections[domSections.length - 1];
      }
      const tab = activeTabOf(active);
      const key = active.id + '|' + tab;
      if (key === lastKey) return;
      lastKey = key;

      nav.querySelectorAll('.gx-sec').forEach((a) => a.classList.toggle('is-active', a.dataset.sec === active.id));
      nav.querySelectorAll('.gx-item').forEach((a) => a.classList.toggle('is-active', a.dataset.sec === active.id && a.dataset.tab === tab));
      if (where) where.textContent = shortTitle(active.title) + (tab ? ' / ' + tab : '');

      if (!drawerApi.isMobile()) {
        const link = nav.querySelector('.gx-item.is-active') || nav.querySelector('.gx-sec.is-active');
        if (link) keepVisible(nav, link);
      }
    }

    refreshSpy = () => { lastKey = ''; update(); };
    window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    window.addEventListener('resize', refreshSpy);
    // hl-tabs は stopPropagation するため、キャプチャ段階で検知する
    document.addEventListener('click', (e) => {
      if (e.target.closest && e.target.closest('.hl-tabs-btn')) setTimeout(refreshSpy, 0);
    }, true);
    setTimeout(refreshSpy, 300);
    window.addEventListener('load', () => setTimeout(refreshSpy, 300));
  }

  // ── インデックスページ: 件数・カタログ ──
  function renderIndexExtras(current) {
    document.querySelectorAll('[data-gx-stat="components"]').forEach((el) => { el.textContent = CATALOG.length; });
    document.querySelectorAll('[data-gx-stat="pages"]').forEach((el) => { el.textContent = PAGES.length - 1; });
    document.querySelectorAll('[data-gx-count]').forEach((el) => { el.textContent = countFor(el.dataset.gxCount); });

    const grid = document.getElementById('gx-catalog');
    if (!grid) return;
    const q = document.getElementById('gx-catalog-q');
    const filters = document.getElementById('gx-catalog-filters');
    const count = document.getElementById('gx-catalog-count');
    let genre = '';

    filters.innerHTML = ['', ...GENRES].map((g) =>
      `<button type="button" class="gx-filter${g === '' ? ' is-active' : ''}" data-genre="${esc(g)}" aria-pressed="${g === '' ? 'true' : 'false'}">${g === '' ? 'すべて' : esc(g)}</button>`
    ).join('');

    function draw() {
      const k = (q.value || '').trim().toLowerCase();
      const items = CATALOG.filter((c) =>
        (!genre || c[1] === genre) &&
        (!k || `${c[0]} ${c[1]} ${c[2]}`.toLowerCase().includes(k))
      );
      count.textContent = `${items.length} / ${CATALOG.length} 件`;
      if (!items.length) {
        grid.innerHTML = '<p class="gx-catalog__empty">該当するコンポーネントはありません</p>';
        return;
      }
      grid.innerHTML = items.map((c) => {
        const p = pageById(c[3]);
        const s = sectionOf(p, c[4]);
        return `<a class="gx-entry" href="${esc(targetUrl(c[3], c[4], c[5]))}">
            <span class="gx-entry__top"><span class="gx-entry__name">${esc(c[0])}</span><span class="gx-entry__genre" data-genre="${esc(c[1])}">${esc(c[1])}</span></span>
            <span class="gx-entry__desc">${esc(c[2])}</span>
            <span class="gx-entry__where">${esc(p.title)} / ${esc(shortTitle(s[1]))}</span>
          </a>`;
      }).join('');
    }

    filters.addEventListener('click', (e) => {
      const b = e.target.closest('.gx-filter');
      if (!b) return;
      genre = b.dataset.genre;
      filters.querySelectorAll('.gx-filter').forEach((x) => {
        const on = x === b;
        x.classList.toggle('is-active', on);
        x.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      draw();
    });
    q.addEventListener('input', draw);
    draw();
  }

  // 外部から参照できるよう公開（デバッグ・テスト用）
  window.HalcyonGallery = { PAGES, CATALOG, GENRES };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
