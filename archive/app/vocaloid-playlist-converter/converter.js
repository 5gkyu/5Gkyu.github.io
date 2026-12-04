/**
 * ボカロプレイリスト相互変換（YouTube ⇔ niconico / VocaDB経由）
 * 変換エンジン・入力パーサー・統合ブックマークレット生成スクリプト
 */
(function () {
  'use strict';

  /* ── 定数・状態管理 ──────────────────────────────────── */
  const APP_URL = 'https://5gkyu.github.io/archive/app/vocaloid-playlist-converter/';
  const VOCADB_API = 'https://vocadb.net/api';

  const state = {
    targetMode: 'auto', // 'auto' | 'yt' | 'nico'
    isRunning: false,
    isPaused: false,
    shouldCancel: false,
    results: [], // { index, sourceSite, sourceId, sourceTitle, sourceUrl, status, songId, songTitle, targetSite, targetId, targetUrl, message }
    filter: 'all' // 'all' | 'success' | 'missing'
  };

  /* ── ユーティリティ ──────────────────────────────────── */
  function $(id) {
    return document.getElementById(id);
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  function showToast(msg, isError) {
    const toast = $('vpcToast');
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.toggle('is-error', !!isError);
    toast.classList.add('is-show');
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => {
      toast.classList.remove('is-show');
    }, 2400);
  }

  async function copyToClipboard(text, successMsg) {
    if (!text) {
      showToast('コピーするデータがありません', true);
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
      showToast(successMsg || 'クリップボードにコピーしました');
    } catch (e) {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        showToast(successMsg || 'クリップボードにコピーしました');
      } catch (err) {
        showToast('コピーに失敗しました', true);
      }
      ta.remove();
    }
  }

  /* ── ID・URL 抽出パーサー ────────────────────────────── */
  function extractYoutubeId(token) {
    if (!token) return '';
    const s = String(token).trim();
    if (/^[a-zA-Z0-9_-]{11}$/.test(s)) return s;
    try {
      const u = new URL(s);
      const host = u.hostname.replace(/^www\./, '');
      if (host === 'youtu.be') {
        const id = u.pathname.split('/').filter(Boolean)[0] || '';
        return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : '';
      }
      if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'music.youtube.com') {
        const v = u.searchParams.get('v');
        if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) return v;
        const m = u.pathname.match(/^\/(?:shorts|embed|live|v)\/([a-zA-Z0-9_-]{11})/);
        if (m) return m[1];
      }
    } catch (e) {
      // URLでない場合は正規表現でフォールバック
      const m = s.match(/(?:v=|youtu\.be\/|\/shorts\/)([a-zA-Z0-9_-]{11})/);
      if (m) return m[1];
    }
    return '';
  }

  function extractNicoId(token) {
    if (!token) return '';
    const s = String(token).trim();
    const m = s.match(/(?:nicovideo\.jp\/watch\/|^)([a-z]{2}\d+)(?:[?#\s]|$)/i) || s.match(/\b((?:sm|nm|so)\d+)\b/i);
    return m ? m[1].toLowerCase() : '';
  }

  /**
   * 文字列から niconico / YouTube いずれかの動画ID・サイトを自動判別する
   */
  function detectTokenSiteAndId(rawToken, explicitUrl) {
    const nico = extractNicoId(rawToken) || extractNicoId(explicitUrl);
    if (nico) {
      return {
        site: 'nico',
        id: nico,
        url: explicitUrl || ('https://www.nicovideo.jp/watch/' + nico)
      };
    }
    const yt = extractYoutubeId(rawToken) || extractYoutubeId(explicitUrl);
    if (yt) {
      return {
        site: 'yt',
        id: yt,
        url: explicitUrl || ('https://youtu.be/' + yt)
      };
    }
    return null;
  }

  /**
   * 入力テキストから変換対象の曲リストを自動判別して抽出する（混在・JSON・URL・IDすべて対応）
   */
  function parseInputList(rawText) {
    const trimmed = (rawText || '').trim();
    if (!trimmed) return [];

    const seen = new Set();
    const items = [];

    function pushItem(parsed, title) {
      if (!parsed || !parsed.id) return;
      const key = parsed.site + ':' + parsed.id;
      if (seen.has(key)) return;
      seen.add(key);
      items.push({
        sourceSite: parsed.site,
        id: parsed.id,
        title: title || '',
        url: parsed.url
      });
    }

    // 1. JSON配列として解析を試みる
    if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
      try {
        const parsed = JSON.parse(trimmed);
        const arr = Array.isArray(parsed) ? parsed : (Array.isArray(parsed.items) ? parsed.items : []);
        if (arr.length > 0) {
          arr.forEach((entry) => {
            if (typeof entry === 'string') {
              pushItem(detectTokenSiteAndId(entry, /^https?:\/\//i.test(entry) ? entry : ''), '');
            } else if (entry && typeof entry === 'object') {
              const rawCandidate = entry.id || entry.watchId || entry.nico || entry.yt || entry.url || '';
              pushItem(detectTokenSiteAndId(rawCandidate, entry.url || ''), entry.title || entry.name || '');
            }
          });
          return items;
        }
      } catch (e) {
        // JSONでなければテキストパースへ進む
      }
    }

    // 2. 改行・空白・カンマ区切りのテキストとして解析
    const tokens = trimmed.split(/[\r\n,\s]+/);
    tokens.forEach((tok) => {
      if (!tok) return;
      const detected = detectTokenSiteAndId(tok, /^https?:\/\//i.test(tok) ? tok : '');
      if (detected) {
        pushItem(detected, '');
      }
    });

    return items;
  }

  /* ── VocaDB API 通信（リトライ・レート制限配慮） ────── */
  async function fetchJsonWithRetry(url, maxRetry = 2) {
    let lastErr = null;
    for (let attempt = 0; attempt <= maxRetry; attempt++) {
      try {
        const res = await fetch(url);
        if (res.status === 429) {
          await sleep(2000 * (attempt + 1));
          continue;
        }
        if (res.status === 404) {
          return null;
        }
        if (!res.ok) {
          throw new Error('HTTP ' + res.status);
        }
        return await res.json();
      } catch (err) {
        lastErr = err;
        if (attempt < maxRetry) {
          await sleep(1200 * (attempt + 1));
        }
      }
    }
    throw lastErr || new Error('通信エラー');
  }

  async function convertSingleItem(item, targetMode) {
    const desiredSite = targetMode === 'auto'
      ? (item.sourceSite === 'nico' ? 'yt' : 'nico')
      : targetMode;

    // すでに目的サイトと一致している場合はそのまま保持
    if (item.sourceSite === desiredSite) {
      return {
        sourceSite: item.sourceSite,
        sourceId: item.id,
        sourceTitle: item.title,
        sourceUrl: item.url,
        status: 'success',
        songId: null,
        songTitle: item.title || item.id,
        targetSite: desiredSite,
        targetId: item.id,
        targetUrl: item.url,
        message: '変換不要（指定形式と一致）'
      };
    }

    const pvService = item.sourceSite === 'nico' ? 'NicoNicoDouga' : 'Youtube';
    const byPvUrl = `${VOCADB_API}/songs/byPv?pvService=${encodeURIComponent(pvService)}&pvId=${encodeURIComponent(item.id)}`;

    const song = await fetchJsonWithRetry(byPvUrl);
    if (!song || !song.id) {
      return {
        sourceSite: item.sourceSite,
        sourceId: item.id,
        sourceTitle: item.title,
        sourceUrl: item.url,
        status: 'not-found',
        songId: null,
        songTitle: item.title || '(VocaDB未登録)',
        targetSite: desiredSite,
        targetId: '',
        targetUrl: '',
        message: 'VocaDBに該当曲が見つかりません'
      };
    }

    const detailUrl = `${VOCADB_API}/songs/${encodeURIComponent(song.id)}?fields=PVs,Names`;
    const detail = await fetchJsonWithRetry(detailUrl);
    const pvs = Array.isArray(detail && detail.pvs) ? detail.pvs : [];
    const names = Array.isArray(detail && detail.names) ? detail.names : [];

    let songTitle = song.name || '';
    for (let i = 0; i < names.length; i++) {
      if (names[i] && names[i].language === 'Japanese' && names[i].value) {
        songTitle = names[i].value;
        break;
      }
    }
    if (!songTitle) {
      songTitle = (detail && detail.defaultName) || item.title || item.id;
    }

    let targetId = '';
    let targetUrl = '';

    if (desiredSite === 'yt') {
      const ytPvs = pvs.filter((p) => p && !p.disabled && String(p.service || '') === 'Youtube');
      const preferred = ytPvs.find((p) => p.pvType === 'Original') || ytPvs[0];
      if (preferred) {
        targetId = preferred.pvId || extractYoutubeId(preferred.url);
        targetUrl = preferred.url || (targetId ? 'https://youtu.be/' + targetId : '');
      }
    } else {
      const nicoPvs = pvs.filter((p) => p && !p.disabled && String(p.service || '').indexOf('NicoNico') === 0);
      const preferred = nicoPvs.find((p) => p.pvType === 'Original') || nicoPvs[0];
      if (preferred) {
        targetId = preferred.pvId || extractNicoId(preferred.url);
        targetUrl = preferred.url || (targetId ? 'https://www.nicovideo.jp/watch/' + targetId : '');
      }
    }

    if (!targetId) {
      return {
        sourceSite: item.sourceSite,
        sourceId: item.id,
        sourceTitle: item.title,
        sourceUrl: item.url,
        status: 'no-target',
        songId: song.id,
        songTitle: songTitle,
        targetSite: desiredSite,
        targetId: '',
        targetUrl: '',
        message: (desiredSite === 'yt' ? 'YouTube' : 'niconico') + ' のPVがVocaDBに未登録です'
      };
    }

    return {
      sourceSite: item.sourceSite,
      sourceId: item.id,
      sourceTitle: item.title,
      sourceUrl: item.url,
      status: 'success',
      songId: song.id,
      songTitle: songTitle,
      targetSite: desiredSite,
      targetId: targetId,
      targetUrl: targetUrl,
      message: '変換成功'
    };
  }

  /* ── 変換実行ループ ──────────────────────────────────── */
  async function startConversion() {
    if (state.isRunning) return;

    const rawText = $('vpcInput').value;
    const items = parseInputList(rawText);
    if (!items.length) {
      showToast('有効な動画IDまたはURLが見つかりません', true);
      return;
    }

    state.isRunning = true;
    state.isPaused = false;
    state.shouldCancel = false;
    state.results = [];
    updateControlButtons();
    renderResults();

    const progressWrap = $('vpcProgressWrap');
    if (progressWrap) progressWrap.hidden = false;

    const total = items.length;
    updateProgress(0, total);

    for (let i = 0; i < total; i++) {
      while (state.isPaused && !state.shouldCancel) {
        await sleep(200);
      }
      if (state.shouldCancel) {
        showToast('変換を中止しました');
        break;
      }

      const item = items[i];
      let resObj;
      try {
        resObj = await convertSingleItem(item, state.targetMode);
      } catch (err) {
        resObj = {
          sourceSite: item.sourceSite,
          sourceId: item.id,
          sourceTitle: item.title,
          sourceUrl: item.url,
          status: 'error',
          songId: null,
          songTitle: item.title || item.id,
          targetSite: '',
          targetId: '',
          targetUrl: '',
          message: '通信エラー: ' + (err && err.message ? err.message : err)
        };
      }

      resObj.index = i + 1;
      state.results.push(resObj);
      updateProgress(i + 1, total);
      renderResults();

      if (i < total - 1 && !state.shouldCancel) {
        await sleep(180);
      }
    }

    state.isRunning = false;
    state.isPaused = false;
    updateControlButtons();

    if (!state.shouldCancel) {
      const okCount = state.results.filter((r) => r.status === 'success').length;
      showToast(`変換完了: ${okCount} / ${total} 曲成功`);
    }
  }

  function updateProgress(done, total) {
    const pct = total > 0 ? Math.round((done / total) * 100) : 0;
    const bar = $('vpcProgressBar');
    const text = $('vpcProgressText');
    const remainSec = Math.ceil((total - done) * 0.4);
    if (bar) bar.style.width = pct + '%';
    if (text) {
      text.textContent = done < total
        ? `変換中: ${done} / ${total} 曲 (${pct}%) ・ 残り目安 約${remainSec}秒`
        : `完了: ${done} / ${total} 曲 (100%)`;
    }
  }

  function updateControlButtons() {
    const btnStart = $('btnStartConvert');
    const btnPause = $('btnPauseConvert');
    const btnCancel = $('btnCancelConvert');
    if (btnStart) btnStart.disabled = state.isRunning;
    if (btnPause) {
      btnPause.disabled = !state.isRunning;
      btnPause.textContent = state.isPaused ? '再開する' : '一時停止';
    }
    if (btnCancel) btnCancel.disabled = !state.isRunning;
  }

  /* ── 結果描画・出力エリア更新 ────────────────────────── */
  function renderResults() {
    const section = $('vpcResultSection');
    if (!section) return;

    const total = state.results.length;
    if (total === 0 && !state.isRunning) {
      section.hidden = true;
      return;
    }
    section.hidden = false;

    const successList = state.results.filter((r) => r.status === 'success');
    const missingList = state.results.filter((r) => r.status !== 'success');

    $('statTotal').textContent = total;
    $('statSuccess').textContent = successList.length;
    $('statMissing').textContent = missingList.length;

    // フィルタ済み一覧
    const filtered = state.results.filter((r) => {
      if (state.filter === 'success') return r.status === 'success';
      if (state.filter === 'missing') return r.status !== 'success';
      return true;
    });

    const tbody = $('vpcResultBody');
    if (tbody) {
      tbody.innerHTML = filtered.map((r) => {
        let badgeClass = 'badge-err';
        let badgeText = '未登録';
        if (r.status === 'success') {
          badgeClass = 'badge-ok';
          badgeText = '成功';
        } else if (r.status === 'no-target') {
          badgeClass = 'badge-warn';
          badgeText = 'PVなし';
        } else if (r.status === 'error') {
          badgeClass = 'badge-err';
          badgeText = 'エラー';
        }

        const songCell = r.songId
          ? `<a href="https://vocadb.net/S/${r.songId}" target="_blank" rel="noopener">${escapeHtml(r.songTitle)}</a>`
          : escapeHtml(r.songTitle);

        const srcCell = `<a href="${escapeHtml(r.sourceUrl)}" target="_blank" rel="noopener" class="mono-link">${escapeHtml(r.sourceId)}</a>`;
        const tgtCell = r.targetUrl
          ? `<a href="${escapeHtml(r.targetUrl)}" target="_blank" rel="noopener" class="mono-link">${escapeHtml(r.targetId)}</a>`
          : `<span class="muted-msg">${escapeHtml(r.message)}</span>`;

        return `<tr>
          <td class="col-num">${r.index}</td>
          <td class="col-title">${songCell}</td>
          <td class="col-id">${srcCell}</td>
          <td class="col-id">${tgtCell}</td>
          <td class="col-status"><span class="vpc-badge ${badgeClass}">${badgeText}</span></td>
        </tr>`;
      }).join('');
    }

    // YouTube 一時再生リストURL（50件ずつ分割）生成エリア
    const ytTempBox = $('vpcYtTempListBox');
    const ytTempLinks = $('vpcYtTempLinks');
    if (ytTempBox && ytTempLinks) {
      const ytSuccess = successList.filter((r) => r.targetSite === 'yt');
      if (ytSuccess.length > 0) {
        ytTempBox.hidden = false;
        const chunks = [];
        for (let i = 0; i < ytSuccess.length; i += 50) {
          chunks.push(ytSuccess.slice(i, i + 50));
        }
        ytTempLinks.innerHTML = chunks.map((chunk, idx) => {
          const ids = chunk.map((c) => c.targetId).join(',');
          const url = 'https://www.youtube.com/watch_videos?video_ids=' + encodeURIComponent(ids);
          const startNum = idx * 50 + 1;
          const endNum = startNum + chunk.length - 1;
          return `<a href="${url}" target="_blank" rel="noopener" class="vpc-chunk-link">
            一時プレイリストを開く (${startNum}〜${endNum}曲目)
          </a>`;
        }).join('');
      } else {
        ytTempBox.hidden = true;
      }
    }
  }

  /* ── 出力フォーマット生成 ────────────────────────────── */
  function getSuccessItems() {
    return state.results.filter((r) => r.status === 'success');
  }

  function exportJson() {
    const list = getSuccessItems().map((r) => ({
      title: r.songTitle,
      yt: r.targetSite === 'yt' ? r.targetId : (r.sourceSite === 'yt' ? r.sourceId : ''),
      nico: r.targetSite === 'nico' ? r.targetId : (r.sourceSite === 'nico' ? r.sourceId : ''),
      id: r.targetId,
      url: r.targetUrl
    }));
    if (!list.length) {
      showToast('変換成功した曲がありません', true);
      return;
    }
    copyToClipboard(JSON.stringify(list), `${list.length}件の共通JSONデータをコピーしました（YouTube/niconicoどちらにも貼り付け可能）`);
  }

  function exportUrls() {
    const list = getSuccessItems().map((r) => r.targetUrl);
    if (!list.length) {
      showToast('変換成功した曲がありません', true);
      return;
    }
    copyToClipboard(list.join('\n'), `${list.length}件のURLリストをコピーしました`);
  }

  function exportIds() {
    const list = getSuccessItems().map((r) => r.targetId);
    if (!list.length) {
      showToast('変換成功した曲がありません', true);
      return;
    }
    copyToClipboard(list.join('\n'), `${list.length}件の動画IDリストをコピーしました`);
  }

  function exportMarkdown() {
    const list = getSuccessItems().map((r) => `- [${r.songTitle}](${r.targetUrl})`);
    if (!list.length) {
      showToast('変換成功した曲がありません', true);
      return;
    }
    copyToClipboard(list.join('\n'), `${list.length}件のMarkdownリストをコピーしました`);
  }

  function downloadCsv() {
    if (!state.results.length) {
      showToast('出力する結果がありません', true);
      return;
    }
    const header = ['No', 'Status', 'SongTitle', 'SourceID', 'SourceURL', 'TargetID', 'TargetURL', 'VocaDB', 'Message'];
    const rows = state.results.map((r) => [
      r.index,
      r.status,
      r.songTitle,
      r.sourceId,
      r.sourceUrl,
      r.targetId,
      r.targetUrl,
      r.songId ? 'https://vocadb.net/S/' + r.songId : '',
      r.message
    ]);
    const csvContent = [header].concat(rows).map((cols) =>
      cols.map((c) => '"' + String(c || '').replace(/"/g, '""') + '"').join(',')
    ).join('\r\n');

    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `vocaloid_playlist_${state.targetMode}_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      URL.revokeObjectURL(a.href);
      a.remove();
    }, 1000);
    showToast('CSVファイルをダウンロードしました');
  }

  /* ── 統合ブックマークレット生成 ──────────────────────── */
  function buildBookmarkletCode() {
    // 1ファイルで YouTube 再生リスト ⇔ ニコニコマイリスト の抽出＆一括追加を行うブックマークレット
    const fnBody = async function () {
      'use strict';
      var OV_ID = '__hl_vpc_bm_ov__';
      var old = document.getElementById(OV_ID);
      if (old) {
        old.remove();
        return;
      }

      var CONVERTER_URL = 'https://5gkyu.github.io/archive/app/vocaloid-playlist-converter/';
      var host = (location.hostname || '').replace(/^www\./, '');
      var isYt = host === 'youtube.com' || host === 'm.youtube.com' || host === 'music.youtube.com';
      var isNico = host.indexOf('nicovideo.jp') >= 0;
      var isKiite = host.indexOf('kiite.jp') >= 0;

      function mkEl(tag, css, text) {
        var el = document.createElement(tag);
        if (css) el.style.cssText = css;
        if (text !== undefined) el.textContent = text;
        return el;
      }

      function sleep(ms) {
        return new Promise(function (r) { setTimeout(r, ms); });
      }

      function copyText(text) {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          return navigator.clipboard.writeText(text).catch(function () {
            var ta = document.createElement('textarea');
            ta.value = text;
            ta.style.cssText = 'position:fixed;opacity:0;';
            document.body.appendChild(ta);
            ta.select();
            document.execCommand('copy');
            ta.remove();
          });
        }
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.style.cssText = 'position:fixed;opacity:0;';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
        return Promise.resolve();
      }

      /* ── UI構築 ── */
      var ov = mkEl('div', 'position:fixed;inset:0;z-index:2147483647;background:rgba(0,0,0,0.62);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;padding:16px;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;box-sizing:border-box;');
      ov.id = OV_ID;
      var box = mkEl('div', 'width:min(540px,96vw);max-height:90vh;background:#FBF6EA;border-radius:16px;box-shadow:0 16px 40px rgba(0,0,0,0.32);border:1px solid rgba(154,176,143,0.45);color:#6A564A;display:flex;flex-direction:column;overflow:hidden;');

      var hd = mkEl('div', 'padding:14px 18px;background:#fff;border-bottom:1px solid rgba(154,176,143,0.3);display:flex;align-items:center;justify-content:space-between;gap:10px;');
      var titleEl = mkEl('strong', 'font-size:15px;color:#556B4A;', 'ボカロリスト相互変換 連携ツール');
      var closeBtn = mkEl('button', 'border:none;background:none;font-size:18px;cursor:pointer;color:#6A564A;padding:0 4px;', '✕');
      closeBtn.type = 'button';
      closeBtn.onclick = function () { ov.remove(); };
      hd.appendChild(titleEl);
      hd.appendChild(closeBtn);
      box.appendChild(hd);

      var body = mkEl('div', 'padding:16px 18px;overflow-y:auto;display:flex;flex-direction:column;gap:14px;');
      box.appendChild(body);
      ov.appendChild(box);
      ov.addEventListener('click', function (e) { if (e.target === ov) ov.remove(); });
      document.body.appendChild(ov);

      var statusMsg = mkEl('div', 'font-size:12.5px;line-height:1.5;background:#fff;padding:10px 12px;border-radius:10px;border:1px solid rgba(154,176,143,0.28);');
      body.appendChild(statusMsg);

      function setStatus(heading, desc, subText, isWarn, isCode) {
        while (statusMsg.firstChild) statusMsg.removeChild(statusMsg.firstChild);
        if (heading) {
          var st = mkEl('strong', 'display:block;margin-bottom:2px;', heading);
          statusMsg.appendChild(st);
        }
        if (desc) {
          statusMsg.appendChild(document.createTextNode(desc));
        }
        if (subText) {
          statusMsg.appendChild(document.createElement('br'));
          if (isCode) {
            statusMsg.appendChild(document.createTextNode(subText.label || ''));
            statusMsg.appendChild(mkEl('code', 'background:rgba(154,176,143,0.18);padding:1px 5px;border-radius:4px;', subText.code));
          } else {
            statusMsg.appendChild(mkEl('span', isWarn ? 'color:#c0392b;' : '', subText));
          }
        }
      }

      /* ── VocaDB 共通JSON変換ヘルパー ── */
      async function fetchVocaDbJson(url) {
        for (var a = 0; a < 3; a++) {
          try {
            var res = await fetch(url);
            if (res.status === 429) {
              await sleep(2000 * (a + 1));
              continue;
            }
            if (res.status === 404) return null;
            if (!res.ok) return null;
            return await res.json();
          } catch (e) {
            if (a < 2) await sleep(1000 * (a + 1));
          }
        }
        return null;
      }

      async function resolveBothIds(site, id, fallbackTitle) {
        var pvService = site === 'yt' ? 'Youtube' : 'NicoNicoDouga';
        var ytId = site === 'yt' ? id : '';
        var nicoId = site === 'nico' ? id : '';
        var title = fallbackTitle || '';

        var song = await fetchVocaDbJson('https://vocadb.net/api/songs/byPv?pvService=' + encodeURIComponent(pvService) + '&pvId=' + encodeURIComponent(id));
        if (song && song.id) {
          var detail = await fetchVocaDbJson('https://vocadb.net/api/songs/' + encodeURIComponent(song.id) + '?fields=PVs,Names');
          if (detail) {
            var names = Array.isArray(detail.names) ? detail.names : [];
            for (var n = 0; n < names.length; n++) {
              if (names[n] && names[n].language === 'Japanese' && names[n].value) {
                title = names[n].value;
                break;
              }
            }
            if (!title) title = detail.defaultName || song.name || fallbackTitle || id;
            var pvs = Array.isArray(detail.pvs) ? detail.pvs : [];
            if (!ytId) {
              var ytPvs = pvs.filter(function (p) { return p && !p.disabled && String(p.service || '') === 'Youtube'; });
              var ytPref = ytPvs.find(function (p) { return p.pvType === 'Original'; }) || ytPvs[0];
              if (ytPref && ytPref.pvId) ytId = ytPref.pvId;
            }
            if (!nicoId) {
              var nicoPvs = pvs.filter(function (p) { return p && !p.disabled && String(p.service || '').indexOf('NicoNico') === 0; });
              var nicoPref = nicoPvs.find(function (p) { return p.pvType === 'Original'; }) || nicoPvs[0];
              if (nicoPref && nicoPref.pvId) nicoId = String(nicoPref.pvId).toLowerCase();
            }
          }
        }
        return { title: title || id, yt: ytId, nico: nicoId };
      }

      /* ── 現在のページから曲リストを自動取得 ── */
      async function extractSourceItems() {
        var seen = new Set();
        var items = [];
        if (isYt) {
          var anchors = document.querySelectorAll('ytd-playlist-video-renderer a#video-title, ytd-playlist-panel-video-renderer a#wc-endpoint');
          if (!anchors.length) anchors = document.querySelectorAll('a[href*="watch?v="]');
          anchors.forEach(function (a) {
            try {
              var u = new URL(a.href, location.origin);
              var vid = u.searchParams.get('v') || '';
              if (vid && /^[a-zA-Z0-9_-]{11}$/.test(vid) && !seen.has(vid)) {
                seen.add(vid);
                var t = (a.getAttribute('title') || a.textContent || '').trim().replace(/\s+/g, ' ');
                items.push({ site: 'yt', id: vid, title: t });
              }
            } catch (e) {}
          });
          return items;
        }
        if (isKiite) {
          var nodes = document.querySelectorAll('[data-type="song"][data-video-id]');
          if (!nodes.length) nodes = document.querySelectorAll('[data-video-id]');
          Array.prototype.forEach.call(nodes, function (el) {
            var id = (el.getAttribute('data-video-id') || '').trim().toLowerCase();
            if (id && /^[a-z]{2}\d+$/.test(id) && !seen.has(id)) {
              seen.add(id);
              var titleEl = el.querySelector('.song-title, .title, .playlist-song-title');
              var title = (el.getAttribute('data-song-title') || (titleEl ? titleEl.textContent : '') || '').trim().replace(/\s+/g, ' ');
              items.push({ site: 'nico', id: id, title: title });
            }
          });
          if (!items.length) {
            document.querySelectorAll('a[href]').forEach(function (a) {
              var m = (a.href || '').match(/\/([a-z]{2})(\d+)/i);
              if (m) {
                var id = (m[1] + m[2]).toLowerCase();
                if (!seen.has(id)) {
                  seen.add(id);
                  items.push({ site: 'nico', id: id, title: (a.textContent || '').trim().replace(/\s+/g, ' ') });
                }
              }
            });
          }
          return items;
        }
        if (isNico) {
          var mNico = (location.pathname || '').match(/\/mylist\/(\d+)/);
          var mylistId = mNico ? mNico[1] : '';
          if (mylistId) {
            var apiUrls = [
              'https://nvapi.nicovideo.jp/v2/mylists/' + encodeURIComponent(mylistId) + '?pageSize=500&page=1',
              'https://nvapi.nicovideo.jp/v1/users/me/mylists/' + encodeURIComponent(mylistId) + '?pageSize=500&page=1'
            ];
            for (var uIdx = 0; uIdx < apiUrls.length; uIdx++) {
              try {
                var r = await fetch(apiUrls[uIdx], {
                  credentials: 'include',
                  headers: { 'X-Frontend-Id': '6', 'X-Frontend-Version': '0' }
                });
                if (r.ok) {
                  var json = await r.json();
                  var listItems = json && json.data && json.data.mylist && Array.isArray(json.data.mylist.items) ? json.data.mylist.items : [];
                  if (listItems.length) {
                    listItems.forEach(function (it) {
                      var vid = (it.watchId || (it.video && it.video.id) || '').toLowerCase();
                      if (/^[a-z]{2}\d+$/.test(vid) && !seen.has(vid)) {
                        seen.add(vid);
                        items.push({ site: 'nico', id: vid, title: (it.video && it.video.title) || '' });
                      }
                    });
                    break;
                  }
                }
              } catch (e) {}
            }
          }
          if (!items.length) {
            document.querySelectorAll('a[href*="/watch/"]').forEach(function (a) {
              var m = (a.href || '').match(/\/watch\/([a-z]{2}\d+)/i);
              if (m) {
                var id = m[1].toLowerCase();
                if (!seen.has(id)) {
                  seen.add(id);
                  items.push({ site: 'nico', id: id, title: (a.textContent || '').trim().replace(/\s+/g, ' ') });
                }
              }
            });
          }
          return items;
        }
        return items;
      }

      if (!isYt && !isNico && !isKiite) {
        setStatus('', 'YouTube の再生リスト、niconico のマイリスト、または Kiite のプレイリストページで実行してください。');
        var openApp = mkEl('a', 'display:block;text-align:center;background:#556B4A;color:#fff;text-decoration:none;font-weight:700;font-size:13px;padding:11px;border-radius:10px;', '変換ページを開く');
        openApp.href = CONVERTER_URL;
        openApp.target = '_blank';
        body.appendChild(openApp);
        return;
      }

      var siteLabel = isYt ? 'YouTube モード' : (isKiite ? 'Kiite モード' : 'niconico モード');
      var ytListId = isYt ? (new URL(location.href).searchParams.get('list') || '') : '';
      var nicoMylistId = isNico ? ((location.pathname || '').match(/\/mylist\/(\d+)/) || [])[1] || '' : '';

      setStatus(
        siteLabel,
        'このページの曲リストを自動取得し、YouTube / niconico 共通JSONに変換してコピー・追加できます。',
        isYt
          ? (ytListId ? { label: '再生リストID: ', code: ytListId } : '※ 再生リストページ（list=）で実行してください。')
          : (isNico ? (nicoMylistId ? { label: 'マイリストID: ', code: nicoMylistId } : '※ マイリストページ（/mylist/数字）で実行してください。') : ''),
        (isYt && !ytListId) || (isNico && !nicoMylistId),
        (isYt && !!ytListId) || (isNico && !!nicoMylistId)
      );

      /* ── 1. 自動取得＆VocaDB共通JSON変換コピー ── */
      var extractCard = mkEl('div', 'background:#fff;border:1px solid rgba(154,176,143,0.3);border-radius:12px;padding:12px;display:flex;flex-direction:column;gap:8px;');
      extractCard.appendChild(mkEl('strong', 'font-size:13px;color:#556B4A;', '1. このリストを共通JSONに変換してコピー'));
      var extractProg = mkEl('div', 'font-size:11.5px;color:#556B4A;font-weight:700;display:none;');
      extractCard.appendChild(extractProg);

      var extractBtnRow = mkEl('div', 'display:flex;gap:8px;');
      var btnExtractAll = mkEl('button', 'flex:1;border:none;background:#556B4A;color:#fff;font-weight:700;font-size:13px;padding:10px 12px;border-radius:8px;cursor:pointer;', '自動取得＆VocaDB変換してコピー');
      btnExtractAll.type = 'button';
      var btnAbortExtract = mkEl('button', 'border:1px solid #c0392b;background:#fff;color:#c0392b;font-weight:700;font-size:12px;padding:10px 12px;border-radius:8px;cursor:pointer;display:none;', '中止');
      btnAbortExtract.type = 'button';
      extractBtnRow.appendChild(btnExtractAll);
      extractBtnRow.appendChild(btnAbortExtract);
      extractCard.appendChild(extractBtnRow);

      var manualCopyWrap = mkEl('div', 'display:none;flex-direction:column;gap:6px;');
      var btnManualCopy = mkEl('button', 'border:1px solid #556B4A;background:rgba(154,176,143,0.15);color:#556B4A;font-weight:700;font-size:12px;padding:8px;border-radius:8px;cursor:pointer;', '変換済み共通JSONをもう一度コピー');
      btnManualCopy.type = 'button';
      manualCopyWrap.appendChild(btnManualCopy);
      extractCard.appendChild(manualCopyWrap);

      var lastConvertedJson = '';
      var abortExtract = false;
      btnAbortExtract.onclick = function () { abortExtract = true; };
      btnManualCopy.onclick = async function () {
        if (!lastConvertedJson) return;
        await copyText(lastConvertedJson);
        btnManualCopy.textContent = 'コピーしました ✓';
        setTimeout(function () { btnManualCopy.textContent = '変換済み共通JSONをもう一度コピー'; }, 1500);
      };

      btnExtractAll.onclick = async function () {
        var srcItems = await extractSourceItems();
        if (!srcItems.length) {
          alert('曲リストが見つかりませんでした。\n再生リストやマイリストが表示されている状態で再実行してください。');
          return;
        }
        abortExtract = false;
        btnExtractAll.disabled = true;
        btnAbortExtract.style.display = 'inline-block';
        extractProg.style.display = 'block';
        manualCopyWrap.style.display = 'none';

        var outList = [];
        var ytCount = 0, nicoCount = 0;

        for (var i = 0; i < srcItems.length; i++) {
          if (abortExtract) break;
          extractProg.textContent = 'VocaDBで変換中... ' + (i + 1) + ' / ' + srcItems.length + ' 曲';
          var entry = await resolveBothIds(srcItems[i].site, srcItems[i].id, srcItems[i].title);
          if (entry.yt) ytCount++;
          if (entry.nico) nicoCount++;
          outList.push(entry);
          if (i < srcItems.length - 1 && !abortExtract) await sleep(160);
        }

        btnExtractAll.disabled = false;
        btnAbortExtract.style.display = 'none';

        if (!outList.length) {
          extractProg.textContent = '中止されました。';
          return;
        }

        lastConvertedJson = JSON.stringify(outList);
        manualCopyWrap.style.display = 'flex';
        try {
          await copyText(lastConvertedJson);
          extractProg.textContent = 'コピー完了！ (' + outList.length + '曲中 YouTube: ' + ytCount + '件 / niconico: ' + nicoCount + '件)';
          setStatus(
            '共通JSONをクリップボードにコピーしました！',
            'そのまま移行先のページ（YouTube または niconico）で同じブックマークレットを開き、下の欄に貼り付けてください。'
          );
        } catch (e) {
          extractProg.textContent = '変換完了 (' + outList.length + '曲)。上の「もう一度コピー」を押してください。';
        }
      };

      body.appendChild(extractCard);

      /* ── 2. 共通JSONからこのリストへ一括追加（YouTube / niconico共通） ── */
      if (isYt || isNico) {
        var addCard = mkEl('div', 'background:#fff;border:1px solid rgba(154,176,143,0.3);border-radius:12px;padding:12px;display:flex;flex-direction:column;gap:8px;');
        addCard.appendChild(mkEl('strong', 'font-size:13px;color:#556B4A;', '2. 共通JSONをこのリストへ一括追加'));
        var taInput = mkEl('textarea', 'width:100%;height:76px;padding:8px;border:1px solid #ccc;border-radius:8px;font-size:11px;font-family:monospace;box-sizing:border-box;resize:vertical;');
        taInput.placeholder = 'コピーした共通JSON（またはURL / 動画IDリスト）を貼り付け';
        addCard.appendChild(taInput);

        var progAdd = mkEl('div', 'font-size:11.5px;color:#556B4A;font-weight:700;display:none;');
        addCard.appendChild(progAdd);

        var tempLinkWrap = mkEl('div', 'display:none;flex-wrap:wrap;gap:6px;');
        addCard.appendChild(tempLinkWrap);

        var btnAddAll = mkEl('button', 'border:none;background:#92B5BC;color:#fff;font-weight:700;font-size:12.5px;padding:10px;border-radius:8px;cursor:pointer;', 'このリストへ一括追加');
        btnAddAll.type = 'button';

        btnAddAll.onclick = async function () {
          var targetSite = isYt ? 'yt' : 'nico';
          if (isYt && !ytListId) {
            alert('URLに再生リストID（list=）が見つかりません。追加したい自分の再生リストページで実行してください。');
            return;
          }
          if (isNico && !nicoMylistId) {
            alert('自分のマイリストページ（URLに /mylist/数字 を含む）で実行してください。');
            return;
          }
          var raw = (taInput.value || '').trim();
          if (!raw) {
            alert('共通JSONまたはURL / IDリストを貼り付けてください。');
            return;
          }

          /* 入力解析（共通JSON・従来JSON・URL/IDテキストすべて対応） */
          var parsedEntries = [];
          if (raw.charAt(0) === '[' || raw.charAt(0) === '{') {
            try {
              var pJson = JSON.parse(raw);
              var arr = Array.isArray(pJson) ? pJson : (Array.isArray(pJson.items) ? pJson.items : []);
              arr.forEach(function (it) {
                if (typeof it === 'string') {
                  parsedEntries.push({ raw: it });
                } else if (it && typeof it === 'object') {
                  parsedEntries.push({
                    yt: it.yt || '',
                    nico: it.nico || '',
                    raw: it.id || it.watchId || it.url || ''
                  });
                }
              });
            } catch (e) {}
          }
          if (!parsedEntries.length) {
            raw.split(/[\r\n,\s]+/).forEach(function (tok) {
              if (tok) parsedEntries.push({ raw: tok });
            });
          }

          /* 対象IDを抽出（もし反対サイトIDしか無ければその場でVocaDB補完） */
          btnAddAll.disabled = true;
          progAdd.style.display = 'block';
          while (tempLinkWrap.firstChild) tempLinkWrap.removeChild(tempLinkWrap.firstChild);
          tempLinkWrap.style.display = 'none';

          var targetIds = [];
          var seenTgt = new Set();

          for (var idx = 0; idx < parsedEntries.length; idx++) {
            var ent = parsedEntries[idx];
            var ytVal = ent.yt || '';
            var nicoVal = ent.nico || '';
            if (!ytVal && ent.raw) {
              var my = String(ent.raw).match(/(?:v=|youtu\.be\/|\/shorts\/)([a-zA-Z0-9_-]{11})/) || String(ent.raw).match(/^([a-zA-Z0-9_-]{11})$/);
              if (my) ytVal = my[1];
            }
            if (!nicoVal && ent.raw) {
              var mn = String(ent.raw).match(/([a-z]{2}\d+)/i);
              if (mn) nicoVal = mn[1].toLowerCase();
            }

            var chosenId = targetSite === 'yt' ? ytVal : nicoVal;
            if (!chosenId) {
              var fallbackSrcSite = targetSite === 'yt' ? (nicoVal ? 'nico' : '') : (ytVal ? 'yt' : '');
              var fallbackSrcId = fallbackSrcSite === 'nico' ? nicoVal : ytVal;
              if (fallbackSrcSite && fallbackSrcId) {
                progAdd.textContent = '不足IDをVocaDBで補完中... (' + (idx + 1) + ' / ' + parsedEntries.length + ')';
                var resolved = await resolveBothIds(fallbackSrcSite, fallbackSrcId, '');
                chosenId = targetSite === 'yt' ? resolved.yt : resolved.nico;
                await sleep(160);
              }
            }
            if (chosenId && !seenTgt.has(chosenId)) {
              seenTgt.add(chosenId);
              targetIds.push(chosenId);
            }
          }

          if (!targetIds.length) {
            btnAddAll.disabled = false;
            progAdd.style.display = 'none';
            alert('追加可能な動画IDが見つかりませんでした。');
            return;
          }

          if (!confirm(targetIds.length + ' 曲を現在のリストへ追加します。よろしいですか？')) {
            btnAddAll.disabled = false;
            progAdd.style.display = 'none';
            return;
          }

          if (isYt) {
            var ytcfgObj = window.ytcfg && window.ytcfg.data_ ? window.ytcfg.data_ : null;
            var apiKey = ytcfgObj && ytcfgObj.INNERTUBE_API_KEY;
            var context = ytcfgObj && ytcfgObj.INNERTUBE_CONTEXT;

            if (!apiKey || !context) {
              btnAddAll.disabled = false;
              progAdd.textContent = 'YouTube内部設定が取得できないため、一時再生リストリンクを生成しました。';
              for (var c = 0; c < targetIds.length; c += 50) {
                var ch = targetIds.slice(c, c + 50);
                var lnk = mkEl('a', 'font-size:11.5px;color:#4a8490;font-weight:700;', '一時再生リスト (' + (c + 1) + '〜' + (c + ch.length) + '曲目)');
                lnk.href = 'https://www.youtube.com/watch_videos?video_ids=' + encodeURIComponent(ch.join(','));
                lnk.target = '_blank';
                tempLinkWrap.appendChild(lnk);
              }
              tempLinkWrap.style.display = 'flex';
              return;
            }

            var authHeader = '';
            try {
              var ck = document.cookie || '';
              var cm = ck.match(/(?:^|;\s*)(?:__Secure-3PAPISID|SAPISID|__Secure-1PAPISID)=([^;]+)/);
              if (cm && cm[1] && window.crypto && crypto.subtle) {
                var ts = Math.floor(Date.now() / 1000);
                var enc = new TextEncoder().encode(ts + ' ' + cm[1] + ' ' + location.origin);
                var hashBuf = await crypto.subtle.digest('SHA-1', enc);
                var hashHex = Array.from(new Uint8Array(hashBuf)).map(function (b) { return b.toString(16).padStart(2, '0'); }).join('');
                authHeader = 'SAPISIDHASH ' + ts + '_' + hashHex;
              }
            } catch (e) {}

            var ytOk = 0, ytFail = 0;
            for (var yi = 0; yi < targetIds.length; yi++) {
              progAdd.textContent = 'YouTubeに追加中... ' + (yi + 1) + ' / ' + targetIds.length + ' (成功: ' + ytOk + ', 失敗: ' + ytFail + ')';
              try {
                var headers = { 'Content-Type': 'application/json', 'X-Origin': location.origin };
                if (authHeader) headers['Authorization'] = authHeader;
                var resYt = await fetch('/youtubei/v1/browse/edit_playlist?key=' + encodeURIComponent(apiKey), {
                  method: 'POST',
                  credentials: 'include',
                  headers: headers,
                  body: JSON.stringify({
                    context: context,
                    playlistId: ytListId,
                    actions: [{ action: 'ACTION_ADD_VIDEO', addedVideoId: targetIds[yi] }]
                  })
                });
                var jYt = await resYt.json().catch(function () { return null; });
                if (resYt.ok && jYt && jYt.status !== 'STATUS_FAILED') ytOk++;
                else ytFail++;
              } catch (e) {
                ytFail++;
              }
              if (yi < targetIds.length - 1) await sleep(450);
            }

            btnAddAll.disabled = false;
            progAdd.textContent = '完了: 成功 ' + ytOk + ' 件 / 失敗 ' + ytFail + ' 件';
            if (ytOk === 0) {
              for (var c2 = 0; c2 < targetIds.length; c2 += 50) {
                var ch2 = targetIds.slice(c2, c2 + 50);
                var lnk2 = mkEl('a', 'font-size:11.5px;color:#4a8490;font-weight:700;', '一時再生リストで開く (' + (c2 + 1) + '〜' + (c2 + ch2.length) + '曲目)');
                lnk2.href = 'https://www.youtube.com/watch_videos?video_ids=' + encodeURIComponent(ch2.join(','));
                lnk2.target = '_blank';
                tempLinkWrap.appendChild(lnk2);
              }
              tempLinkWrap.style.display = 'flex';
              alert('自動追加に失敗しました。下に生成した「一時再生リストで開く」リンクをご利用ください。');
            } else if (confirm('完了しました（成功: ' + ytOk + '件, 失敗: ' + ytFail + '件）。\nページを再読み込みして確認しますか？')) {
              location.reload();
            }
          } else {
            var ok = 0, skip = 0, fail = 0, firstErr = '';
            var headerSets = [
              { 'X-Frontend-Id': '23', 'X-Request-With': 'N-garage' },
              { 'X-Frontend-Id': '6', 'X-Frontend-Version': '0', 'X-Request-With': 'https://www.nicovideo.jp' }
            ];
            var activeHeaderIdx = 0;

            async function postNicoMylist(vid, hIdx) {
              var url = 'https://nvapi.nicovideo.jp/v1/users/me/mylists/' + encodeURIComponent(nicoMylistId) + '/items?itemId=' + encodeURIComponent(vid);
              var res = await fetch(url, {
                method: 'POST',
                credentials: 'include',
                mode: 'cors',
                headers: headerSets[hIdx]
              });
              var j = await res.json().catch(function () { return null; });
              var st = (j && j.meta) ? j.meta.status : res.status;
              var ec = (j && j.meta && j.meta.errorCode) ? j.meta.errorCode : '';
              var em = (j && j.meta && j.meta.errorMessage) ? j.meta.errorMessage : '';
              var rawDetail = (!ec && !em && j) ? JSON.stringify(j).slice(0, 120) : '';
              return { ok: (st === 201 || st === 200) && !!j, st: st, ec: ec, em: em, rawDetail: rawDetail };
            }

            for (var ni = 0; ni < targetIds.length; ni++) {
              progAdd.textContent = 'niconicoに登録中... ' + (ni + 1) + ' / ' + targetIds.length + ' (追加: ' + ok + ', 重複: ' + skip + ', 失敗: ' + fail + ')';
              try {
                var r1 = await postNicoMylist(targetIds[ni], activeHeaderIdx);
                if (!r1.ok && r1.st !== 409 && ni === 0 && activeHeaderIdx === 0) {
                  try {
                    var r2 = await postNicoMylist(targetIds[ni], 1);
                    if (r2.ok || r2.st === 409) {
                      activeHeaderIdx = 1;
                      r1 = r2;
                    }
                  } catch (e2) {}
                }
                if (r1.ok) ok++;
                else if (r1.st === 409 && /EXIST|ALREADY|DUPLICATE/i.test(r1.ec)) skip++;
                else {
                  fail++;
                  if (!firstErr) {
                    firstErr = 'HTTP ' + r1.st + (r1.ec ? ' [' + r1.ec + ']' : '') + (r1.em ? ' ' + r1.em : '') + (r1.rawDetail ? ' ' + r1.rawDetail : '') + ' (' + targetIds[ni] + ')';
                  }
                }
              } catch (e) {
                fail++;
                if (!firstErr) firstErr = (e && e.message ? e.message : String(e)) + ' (' + targetIds[ni] + ')';
              }
              if (ni < targetIds.length - 1) await sleep(500);
            }

            btnAddAll.disabled = false;
            progAdd.textContent = '完了: 追加 ' + ok + ' 件 / 重複スキップ ' + skip + ' 件 / 失敗 ' + fail + ' 件' + (firstErr ? ' / 詳細: ' + firstErr : '');
            alert('完了しました！\n追加: ' + ok + '件 / 重複スキップ: ' + skip + '件 / 失敗: ' + fail + '件' + (firstErr ? '\n\nエラー詳細: ' + firstErr : ''));
            if (ok > 0) location.reload();
          }
        };

        addCard.appendChild(btnAddAll);
        body.appendChild(addCard);
      }

      var openConvFooter = mkEl('a', 'display:block;text-align:center;border:1px solid #9AB08F;background:#fff;color:#556B4A;text-decoration:none;font-weight:700;font-size:12px;padding:8px;border-radius:10px;', 'Web詳細確認ページを開く ↗');
      openConvFooter.href = CONVERTER_URL;
      openConvFooter.target = '_blank';
      body.appendChild(openConvFooter);
    };

    const raw = 'javascript:void((' + fnBody.toString() + ')())';
    // 単一行コメントを除去してから改行と連続空白を安全に圧縮する
    return raw
      .replace(/^\s*\/\/.*$/gm, '')
      .replace(/\r?\n\s*/g, ' ')
      .trim();
  }

  function handleUnifiedExport() {
    const fmt = ($('vpcExportFormat') && $('vpcExportFormat').value) || 'json';
    if (fmt === 'json') exportJson();
    else if (fmt === 'urls') exportUrls();
    else if (fmt === 'ids') exportIds();
    else if (fmt === 'md') exportMarkdown();
    else if (fmt === 'csv') downloadCsv();
  }

  /* ── 初期化・イベントバインド ────────────────────────── */
  function init() {
    const targetModeEl = $('vpcTargetMode');
    if (targetModeEl) {
      state.targetMode = targetModeEl.value || 'auto';
      targetModeEl.addEventListener('change', () => {
        state.targetMode = targetModeEl.value || 'auto';
      });
    }

    // 入力変更時のカウント
    const inputEl = $('vpcInput');
    function updateInputStats() {
      const items = parseInputList(inputEl.value);
      const countEl = $('vpcInputCount');
      if (countEl) {
        const nicoCnt = items.filter((i) => i.sourceSite === 'nico').length;
        const ytCnt = items.filter((i) => i.sourceSite === 'yt').length;
        countEl.textContent = items.length > 0
          ? `${items.length} 曲を認識 (niconico: ${nicoCnt} / YouTube: ${ytCnt})`
          : '0 曲を認識';
      }
    }

    if (inputEl) {
      inputEl.addEventListener('input', updateInputStats);
    }

    // クリップボード貼り付け
    const btnPaste = $('btnPasteInput');
    if (btnPaste) {
      btnPaste.addEventListener('click', async () => {
        try {
          const text = await navigator.clipboard.readText();
          if (!text) {
            showToast('クリップボードが空です', true);
            return;
          }
          inputEl.value = text;
          inputEl.dispatchEvent(new Event('input'));
          showToast('クリップボードから貼り付けました');
        } catch (e) {
          showToast('貼り付けの許可が必要です（入力欄へ直接 Ctrl+V してください）', true);
        }
      });
    }

    // クリア
    const btnClear = $('btnClearInput');
    if (btnClear) {
      btnClear.addEventListener('click', () => {
        if (state.isRunning) return;
        inputEl.value = '';
        updateInputStats();
      });
    }

    // サンプル入力
    const btnSample = $('btnLoadSample');
    if (btnSample) {
      btnSample.addEventListener('click', () => {
        if (state.isRunning) return;
        inputEl.value = 'sm1097445\nsm1715919\nsm9714351\nhttps://www.nicovideo.jp/watch/sm22001720';
        inputEl.dispatchEvent(new Event('input'));
        showToast('サンプルを読み込みました');
      });
    }

    // 変換開始・一時停止・中止
    $('btnStartConvert')?.addEventListener('click', startConversion);
    $('btnPauseConvert')?.addEventListener('click', () => {
      if (!state.isRunning) return;
      state.isPaused = !state.isPaused;
      updateControlButtons();
    });
    $('btnCancelConvert')?.addEventListener('click', () => {
      if (!state.isRunning) return;
      state.shouldCancel = true;
    });

    // フィルタボタン
    document.querySelectorAll('.vpc-filter-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.filter = btn.dataset.filter;
        document.querySelectorAll('.vpc-filter-btn').forEach((b) => b.classList.toggle('is-active', b === btn));
        renderResults();
      });
    });

    // 出力ボタン（統一）
    $('btnExportUnified')?.addEventListener('click', handleUnifiedExport);

    // ブックマークレット生成とセット
    const bmCode = buildBookmarkletCode();
    const bmDrag = $('vpcBmDragLink');
    const bmCodeArea = $('vpcBmCodeArea');
    if (bmDrag) bmDrag.href = bmCode;
    if (bmCodeArea) bmCodeArea.value = bmCode;

    $('btnCopyBmCode')?.addEventListener('click', () => {
      copyToClipboard(bmCode, 'ブックマークレットのコードをコピーしました');
    });
  }

  document.addEventListener('DOMContentLoaded', init);
})();
