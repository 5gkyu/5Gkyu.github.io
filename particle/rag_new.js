// ============================================================================
// ドットマトリクス・ビットマップ粒子アニメーション: rag_new (フル尺マスター版)
// 【空間別Dual-Resolution ＆ 文字芯束縛型・無関係白化ゼロ ＆ 2938-ラスト全画面倍精度 ＆ 四角ドット専用】
// 総フレーム数: 3022 | FPS: 12.0 | 長さ: 251.83s
// ============================================================================
(function () {
  'use strict';

  const TOTAL_FRAMES = 3022;
  const FPS = 12.0;
  const DURATION = 251.8333;
  const SCALE_X = 420.0;
  const SCALE_Y = 236.2;

  // カラーパレット: 0=背景グレー, 1=黒(線画・髪・背景黒), 2=白(線画白・白キャラ・歌詞)
  const PALETTE = [
    [178, 178, 178], // 0: 背景グレー
    [0, 0, 0],        // 1: 純黒(#000000)
    [255, 255, 255]  // 2: 純白(#FFFFFF)
  ];

  const FRAMES_DATA = new Array(TOTAL_FRAMES);
  const PART_FILES = ["rag_new_part1.js", "rag_new_part2.js", "rag_new_part3.js", "rag_new_part4.js"];
  const PART_QUERY = '?v=20261204_split1';

  // 分割されたフレームデータを受け取り、FRAMES_DATA の該当位置へ格納する
  function applyPartData(startIdx, data) {
    if (!Array.isArray(data)) return;
    for (let i = 0; i < data.length; i++) {
      FRAMES_DATA[startIdx + i] = data[i];
    }
    if (startIdx === 0 && typeof window !== 'undefined') {
      window.ragNewTmpl = decodeFrame(0, true);
    }
  }

  if (typeof window !== 'undefined') {
    window.__onRagNewPartLoaded = applyPartData;
    if (Array.isArray(window.__RAG_NEW_QUEUE)) {
      for (let q = 0; q < window.__RAG_NEW_QUEUE.length; q++) {
        applyPartData(window.__RAG_NEW_QUEUE[q][0], window.__RAG_NEW_QUEUE[q][1]);
      }
      window.__RAG_NEW_QUEUE.length = 0;
    }

    // 自身の script パスから particle/ ディレクトリのベースURLを算出して並列ロード
    let baseUrl = './particle/';
    const cs = document.currentScript;
    if (cs && cs.src) {
      baseUrl = cs.src.replace(/[^/]*(\?.*)?$/, '');
    }
    for (let p = 0; p < PART_FILES.length; p++) {
      const s = document.createElement('script');
      s.src = baseUrl + PART_FILES[p] + PART_QUERY;
      s.async = true;
      document.head.appendChild(s);
    }
  }

  // 歌詞テキストの行範囲 (gy: 240〜340)
  const lyricStartY = 240;
  const lyricEndY = 340;

  // キャッシュ
  let cachedFrameIdx = -1;
  let cachedShowLyrics = null;
  let cachedPoints = null;

  // ★ 水平連続ラン（高速バッチ描画用）キャッシュ
  const runsCache = new Map();

  function getFrameDrawData(frameIdx, showLyrics = true) {
    const safeIdx = Math.max(0, Math.min(TOTAL_FRAMES - 1, frameIdx));
    const cacheKey = (safeIdx << 1) | (showLyrics ? 1 : 0);

    if (runsCache.has(cacheKey)) {
      return runsCache.get(cacheKey);
    }

    const frame = FRAMES_DATA[safeIdx];
    if (!frame) return null;

    const gw = frame.w;
    const gh = frame.h;
    const rle = frame.rle;

    const isSpecialScene = (safeIdx >= 2938);
    const cellSize = (SCALE_X / (gw - 1));

    const totalPixels = gw * gh;
    const grid = new Uint8Array(totalPixels);
    let ptr = 0;
    for (let i = 0; i < rle.length; i += 2) {
      const val = rle[i];
      const count = rle[i + 1];
      for (let c = 0; c < count; c++) {
        grid[ptr++] = val;
      }
    }

    // 歌詞フチ黒ドット判定
    const isBorderBuffer = new Uint8Array(totalPixels);
    if (!isSpecialScene) {
      for (let gy = lyricStartY; gy < lyricEndY; gy++) {
        for (let gx = 0; gx < gw; gx++) {
          const idx = gy * gw + gx;
          if (grid[idx] === 1) {
            let nearText = false;
            for (let dy = -2; dy <= 2; dy++) {
              const ny = gy + dy;
              if (ny < lyricStartY || ny >= lyricEndY) continue;
              for (let dx = -2; dx <= 2; dx++) {
                const nx = gx + dx;
                if (nx < 0 || nx >= gw) continue;
                if (grid[ny * gw + nx] === 2) {
                  nearText = true;
                  break;
                }
              }
              if (nearText) break;
            }
            if (nearText) {
              isBorderBuffer[idx] = 1;
            }
          }
        }
      }
    }

    // 歌詞非表示モード時のフィルタリング適用
    if (!isSpecialScene && !showLyrics) {
      for (let gy = lyricStartY; gy < lyricEndY; gy++) {
        for (let gx = 0; gx < gw; gx++) {
          const idx = gy * gw + gx;
          const val = grid[idx];
          if (val === 2 || (val === 1 && isBorderBuffer[idx] === 1)) {
            grid[idx] = 0;
          }
        }
      }
    }

    // 水平ラン抽出
    const blackRuns = [];
    const whiteRuns = [];

    for (let gy = 0; gy < gh; gy++) {
      let curVal = 0;
      let startGx = 0;
      let curLen = 0;

      for (let gx = 0; gx < gw; gx++) {
        const v = grid[gy * gw + gx];
        if (v === curVal && v !== 0) {
          curLen++;
        } else {
          if (curVal === 1) {
            blackRuns.push(startGx, gy, curLen);
          } else if (curVal === 2) {
            whiteRuns.push(startGx, gy, curLen);
          }
          curVal = v;
          startGx = gx;
          curLen = 1;
        }
      }
      if (curVal === 1) {
        blackRuns.push(startGx, gy, curLen);
      } else if (curVal === 2) {
        whiteRuns.push(startGx, gy, curLen);
      }
    }

    const drawData = {
      gw,
      gh,
      cellSize,
      scaleX: SCALE_X,
      scaleY: SCALE_Y,
      grid,
      blackRuns: new Int16Array(blackRuns),
      whiteRuns: new Int16Array(whiteRuns)
    };

    runsCache.set(cacheKey, drawData);
    return drawData;
  }

  function decodeFrame(frameIdx, showLyrics = true) {
    const safeIdx = Math.max(0, Math.min(TOTAL_FRAMES - 1, frameIdx));

    if (cachedPoints && cachedFrameIdx === safeIdx && cachedShowLyrics === showLyrics) {
      return cachedPoints;
    }

    const frame = FRAMES_DATA[safeIdx];
    if (!frame) return [];

    const gw = frame.w;
    const gh = frame.h;
    const rle = frame.rle;

    const isSpecialScene = (safeIdx >= 2938);
    const cellSize = (SCALE_X / (gw - 1));

    const totalPixels = gw * gh;
    const grid = new Uint8Array(totalPixels);
    let ptr = 0;
    for (let i = 0; i < rle.length; i += 2) {
      const val = rle[i];
      const count = rle[i + 1];
      for (let c = 0; c < count; c++) {
        grid[ptr++] = val;
      }
    }

    // 歌詞フチ黒ドット判定
    const isBorderBuffer = new Uint8Array(totalPixels);
    if (!isSpecialScene) {
      for (let gy = lyricStartY; gy < lyricEndY; gy++) {
        for (let gx = 0; gx < gw; gx++) {
          const idx = gy * gw + gx;
          if (grid[idx] === 1) {
            let nearText = false;
            for (let dy = -2; dy <= 2; dy++) {
              const ny = gy + dy;
              if (ny < lyricStartY || ny >= lyricEndY) continue;
              for (let dx = -2; dx <= 2; dx++) {
                const nx = gx + dx;
                if (nx < 0 || nx >= gw) continue;
                if (grid[ny * gw + nx] === 2) {
                  nearText = true;
                  break;
                }
              }
              if (nearText) break;
            }
            if (nearText) {
              isBorderBuffer[idx] = 1;
            }
          }
        }
      }
    }

    const points = [];

    for (let gy = 0; gy < gh; gy++) {
      const by = (gy / (gh - 1) - 0.5) * SCALE_Y;

      for (let gx = 0; gx < gw; gx++) {
        const idx = gy * gw + gx;
        const val = grid[idx];

        if (val === 0) continue;

        const inLyricBand = (!isSpecialScene && gy >= lyricStartY && gy < lyricEndY);

        // 歌詞非表示モード時の除去
        if (!isSpecialScene && !showLyrics && inLyricBand) {
          if (val === 2) continue;
          if (val === 1 && isBorderBuffer[idx] === 1) continue;
        }

        const isTextBorder = (inLyricBand && val === 1 && isBorderBuffer[idx] === 1);
        const rgb = PALETTE[val];
        const sz = cellSize * 1.02;
        const bx = (gx / (gw - 1) - 0.5) * SCALE_X;

        points.push({
          bx: bx,
          by: by,
          rgb: rgb,
          val: val,
          size: sz,
          isSpecial: isSpecialScene,
          isText: (inLyricBand && val === 2),
          isTextBorder: isTextBorder,
          layer: isSpecialScene ? (val === 2 ? 'special_white' : 'special_black') : (val === 2 ? 'white' : (isTextBorder ? 'text_border' : 'main')),
          gx: gx,
          gy: gy,
          gw: gw,
          gh: gh
        });
      }
    }

    cachedFrameIdx = safeIdx;
    cachedShowLyrics = showLyrics;
    cachedPoints = points;
    return points;
  }

  function generateRagNewTemplate(time, showLyrics = true) {
    const loopTime = (time >= 0) ? (time % DURATION) : ((time % DURATION) + DURATION);
    const frameIdx = Math.floor(loopTime * FPS) % TOTAL_FRAMES;
    return decodeFrame(frameIdx, showLyrics);
  }

  const initialPoints = decodeFrame(0, true);

  if (typeof window !== 'undefined') {
    window.ragNewTmpl = initialPoints;
    window.generateRagNewTemplate = generateRagNewTemplate;
    window.generateRagTemplate = generateRagNewTemplate;
    window.getRagFrameDrawData = getFrameDrawData;
    window.RAG_NEW_CONFIG = {
      fps: FPS,
      totalFrames: TOTAL_FRAMES,
      duration: DURATION,
      scaleX: SCALE_X,
      scaleY: SCALE_Y,
      lyricRange: { minGy: 320, maxGy: 352 },
      specialScene: { start: 2467, end: 2506 },
      highResScenes: [
        { start: 1684, end: 1834 },
        { start: 2467, end: 2506 },
        { start: 2839, end: 2858 },
        { start: 2879, end: 2898 },
        { start: 2919, end: 3022 }
      ],
      defaultGridW: 320,
      defaultGridH: 180
    };
  }
})();
