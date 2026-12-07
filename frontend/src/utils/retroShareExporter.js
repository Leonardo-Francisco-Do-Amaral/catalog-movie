/**
 * Exportador Canvas 2D de alta resolução (1080×1920 Story / 1080×1350 Feed 4:5)
 * com ajuste automático de fonte e quebra de linha (sem cortar títulos com "...").
 */

const FONT_SANS = 'Inter, "Segoe UI", system-ui, -apple-system, sans-serif';
const FONT_MONO = '"JetBrains Mono", Consolas, monospace';

async function loadCanvasSafeImage(url) {
  if (!url) return null;
  try {
    const isRemote = /^https?:\/\//i.test(url);
    const target = isRemote ? `${url}${url.includes('?') ? '&' : '?'}retro_cors=1` : url;
    const res = await fetch(target, { mode: 'cors', credentials: 'omit' });
    if (!res.ok) return null;
    const blob = await res.blob();
    const objUrl = URL.createObjectURL(blob);
    const img = await new Promise((resolve) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => resolve(null);
      el.src = objUrl;
    });
    URL.revokeObjectURL(objUrl);
    return img;
  } catch {
    return null;
  }
}

function roundRectPath(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function fillRoundedRect(ctx, x, y, w, h, r, fillStyle, strokeStyle = null, lineWidth = 2) {
  ctx.save();
  roundRectPath(ctx, x, y, w, h, r);
  ctx.fillStyle = fillStyle;
  ctx.fill();
  if (strokeStyle) {
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
  ctx.restore();
}

function drawImageCover(ctx, img, x, y, w, h) {
  const iw = img.naturalWidth || img.width || 1;
  const ih = img.naturalHeight || img.height || 1;
  const scale = Math.max(w / iw, h / ih);
  const dw = iw * scale;
  const dh = ih * scale;
  ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
}

function drawPosterRect(ctx, img, title, x, y, w, h, radius = 24, fallbackAccent = '#fbbf24') {
  ctx.save();
  roundRectPath(ctx, x, y, w, h, radius);
  ctx.clip();
  if (img) {
    drawImageCover(ctx, img, x, y, w, h);
  } else {
    const grad = ctx.createLinearGradient(x, y, x + w, y + h);
    grad.addColorStop(0, '#1e1b4b');
    grad.addColorStop(1, '#09090b');
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = fallbackAccent;
    ctx.font = `900 ${Math.round(w * 0.28)}px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText((title || '🎬').slice(0, 2).toUpperCase(), x + w / 2, y + h / 2);
  }
  ctx.restore();
}

function drawFlagRect(ctx, img, isoOrCode, x, y, w, h, radius = 10) {
  ctx.save();
  roundRectPath(ctx, x, y, w, h, radius);
  ctx.clip();
  if (img) {
    drawImageCover(ctx, img, x, y, w, h);
  } else {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#38bdf8';
    ctx.font = `900 ${Math.round(h * 0.45)}px ${FONT_MONO}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(isoOrCode || 'GL').toUpperCase().slice(0, 2), x + w / 2, y + h / 2);
  }
  ctx.restore();
  ctx.save();
  roundRectPath(ctx, x, y, w, h, radius);
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

/**
 * Reduz o tamanho da fonte suavemente até o texto inteiro caber em 1 linha sem "..."
 */
function drawAutoFitLine(
  ctx,
  text,
  x,
  y,
  maxWidth,
  startPx,
  minPx = 22,
  fontPrefix = '900',
  fontFamily = FONT_SANS
) {
  const str = String(text || '');
  let size = startPx;
  while (size > minPx) {
    ctx.font = `${fontPrefix} ${size}px ${fontFamily}`;
    if (ctx.measureText(str).width <= maxWidth) break;
    size -= 2;
  }
  ctx.font = `${fontPrefix} ${size}px ${fontFamily}`;
  ctx.fillText(str, x, y);
  return size;
}

/**
 * Quebra texto em até maxLines linhas e reduz a fonte se preciso para caber tudo SEM "..."
 */
function drawWrappedNoEllipsis(
  ctx,
  text,
  x,
  y,
  maxWidth,
  startPx,
  minPx = 20,
  maxLines = 2,
  lineHeightRatio = 1.15,
  fontPrefix = '900',
  fontFamily = FONT_SANS
) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return 0;

  let chosenSize = startPx;
  let chosenLines = [String(text || '')];

  for (let size = startPx; size >= minPx; size -= 2) {
    ctx.font = `${fontPrefix} ${size}px ${fontFamily}`;
    const lines = [];
    let current = '';
    let overflowed = false;

    for (let i = 0; i < words.length; i += 1) {
      const w = words[i];
      if (ctx.measureText(w).width > maxWidth) {
        overflowed = true;
        break;
      }
      const candidate = current ? `${current} ${w}` : w;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        lines.push(current);
        current = w;
        if (lines.length >= maxLines) {
          overflowed = true;
          break;
        }
      }
    }
    if (!overflowed && current) {
      lines.push(current);
    }

    if (!overflowed && lines.length <= maxLines) {
      chosenSize = size;
      chosenLines = lines;
      break;
    }
    if (size === minPx) {
      chosenSize = minPx;
      chosenLines = lines.length > 0 ? lines.slice(0, maxLines) : [String(text || '')];
    }
  }

  ctx.font = `${fontPrefix} ${chosenSize}px ${fontFamily}`;
  const step = Math.round(chosenSize * lineHeightRatio);
  chosenLines.forEach((ln, idx) => {
    ctx.fillText(ln, x, y + idx * step);
  });
  return chosenLines.length * step;
}

function drawHoloRankingColumn(ctx, title, items, x, y, width, titleColor, textColor, numColor) {
  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = titleColor;
  ctx.font = `900 34px ${FONT_SANS}`;
  ctx.fillText(title, x, y);

  let rowY = y + 54;
  (items || []).slice(0, 5).forEach((entry, idx) => {
    ctx.fillStyle = numColor;
    ctx.font = `900 38px ${FONT_MONO}`;
    ctx.fillText(String(idx + 1), x, rowY);

    ctx.fillStyle = textColor;
    const usedH = drawWrappedNoEllipsis(
      ctx,
      entry,
      x + 42,
      rowY + 2,
      width - 44,
      36,
      24,
      2,
      1.14
    );
    rowY += Math.max(66, usedH + 18);
  });
  ctx.restore();
}

/* 1. HOLO ECLÉTICO (Pôster mais alto, fonte maior, ZERO "...") */
function drawHoloEclectic(ctx, data, images) {
  const W = 1080;
  const H = 1920;

  ctx.fillStyle = '#09090b';
  ctx.fillRect(0, 0, W, H);

  const aura = ctx.createRadialGradient(W / 2, 390, 80, W / 2, 390, 540);
  aura.addColorStop(0, 'rgba(34, 211, 238, 0.72)');
  aura.addColorStop(0.4, 'rgba(16, 185, 129, 0.52)');
  aura.addColorStop(0.72, 'rgba(249, 115, 22, 0.42)');
  aura.addColorStop(1, 'rgba(9, 9, 11, 0)');
  ctx.fillStyle = aura;
  ctx.fillRect(0, 0, W, 1000);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#e4e4e7';
  ctx.font = `900 36px ${FONT_MONO}`;
  ctx.fillText(`RETROSPECTIVA ${data.year}`, W / 2, 46);

  // Pôster subido mais acima para abrir espaço generoso às listas sem cortar nomes
  fillRoundedRect(ctx, 305, 108, 470, 660, 30, '#09090b', 'rgba(255,255,255,0.24)', 3);
  drawPosterRect(ctx, images[0], data.heroTitle, 311, 114, 458, 648, 26, '#22d3ee');

  ctx.fillStyle = '#ffffff';
  drawWrappedNoEllipsis(
    ctx,
    `${data.heroTitle} • ★ ${data.heroRatingStr}`,
    W / 2,
    794,
    920,
    52,
    34,
    2,
    1.15
  );

  // Duas colunas largas sem "..."
  drawHoloRankingColumn(
    ctx,
    'DIRETORES TOP 5',
    data.topDirectorsList,
    68,
    925,
    452,
    'rgba(253, 164, 134, 0.9)',
    '#fed7aa',
    '#fb7185'
  );
  drawHoloRankingColumn(
    ctx,
    'FILMES FAVORITOS',
    data.topMoviesList,
    548,
    925,
    464,
    'rgba(253, 164, 134, 0.9)',
    '#fed7aa',
    '#fb7185'
  );

  // Big Numbers no rodapé
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(253, 164, 134, 0.88)';
  ctx.font = `800 36px ${FONT_SANS}`;
  ctx.fillText('MINUTOS ASSISTIDOS', 68, 1495);
  ctx.fillText('GÊNERO FAVORITO', 548, 1495);

  ctx.fillStyle = '#fda486';
  drawAutoFitLine(ctx, data.totalMinutesStr, 68, 1550, 440, 114, 72, '900', FONT_SANS);
  drawAutoFitLine(ctx, data.topGenreLabel, 548, 1564, 464, 76, 46, '900', FONT_SANS);

  ctx.fillStyle = '#fbbf24';
  ctx.font = `900 40px ${FONT_MONO}`;
  ctx.fillText(`★ MÉDIA ${data.avgRatingStr}  •  ${data.totalMovies} FILMES`, 68, 1710);

  ctx.fillStyle = '#a1a1aa';
  ctx.font = `900 30px ${FONT_MONO}`;
  ctx.textAlign = 'right';
  ctx.fillText(`CINEGUILD • ${data.year}`, 1012, 1815);
}

/* 2. PASSES VIP (Títulos inteiros em até 2 linhas sem "...") */
function drawVipTickets(ctx, data, images) {
  const W = 1080;
  const H = 1920;

  const bg = ctx.createRadialGradient(W / 2, 860, 140, W / 2, 860, 1200);
  bg.addColorStop(0, '#312e81');
  bg.addColorStop(0.55, '#17152e');
  bg.addColorStop(1, '#09090b');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#c7d2fe';
  ctx.font = `900 34px ${FONT_MONO}`;
  ctx.fillText(`TOP 5 • RETROSPECTIVA ${data.year}`, W / 2, 62);

  ctx.fillStyle = '#ffffff';
  ctx.font = `900 68px ${FONT_SANS}`;
  ctx.fillText(data.rankingMode === 'worst' ? 'AS 5 BOMBAS DO ANO' : 'OS 5 GIGANTES DO ANO', W / 2, 114);

  const tickets = (data.topMoviesRaw || []).slice(0, 5);
  const palette = ['#818cf8', '#a78bfa', '#c084fc', '#fde047', '#38bdf8'];
  const slots = [
    { cx: 292, cy: 550, rot: -0.035, w: 465, h: 630 },
    { cx: 788, cy: 575, rot: 0.035, w: 465, h: 630 },
    { cx: 204, cy: 1295, rot: -0.03, w: 332, h: 545 },
    { cx: 540, cy: 1280, rot: 0, w: 332, h: 545 },
    { cx: 876, cy: 1295, rot: 0.03, w: 332, h: 545 },
  ];

  slots.forEach((slot, idx) => {
    const movie = tickets[idx];
    if (!movie) return;
    const accent = palette[idx % palette.length];
    const isTopRow = idx < 2;

    ctx.save();
    ctx.translate(slot.cx, slot.cy);
    ctx.rotate(slot.rot);

    const hw = slot.w / 2;
    const hh = slot.h / 2;
    fillRoundedRect(ctx, -hw, -hh, slot.w, slot.h, 28, '#09090d', 'rgba(255,255,255,0.2)', 3);

    const stripeW = slot.w * 0.145;
    fillRoundedRect(ctx, hw - stripeW - 10, -hh + 12, stripeW, slot.h - 24, 14, accent);
    ctx.save();
    ctx.translate(hw - stripeW / 2 - 10, 0);
    ctx.rotate(Math.PI / 2);
    ctx.fillStyle = '#09090b';
    ctx.font = `900 ${isTopRow ? 30 : 22}px ${FONT_MONO}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`PASS #${idx + 1} • ${data.year}`, 0, 0);
    ctx.restore();

    const pw = slot.w - stripeW - 48;
    const ph = slot.h * 0.49;
    drawPosterRect(ctx, images[idx] || images[0], movie.title, -hw + 20, -hh + 22, pw, ph, 16, accent);

    // Título completo em até 2 linhas + nota grande sem "..."
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#ffffff';
    drawWrappedNoEllipsis(
      ctx,
      movie.title,
      -hw + 20,
      -hh + ph + 38,
      pw,
      isTopRow ? 38 : 30,
      isTopRow ? 24 : 20,
      2,
      1.14
    );

    ctx.fillStyle = '#fde047';
    ctx.font = `900 ${isTopRow ? 46 : 36}px ${FONT_MONO}`;
    const ratingVal = movie.user_rating ? Number(movie.user_rating).toFixed(1) : '—';
    ctx.fillText(`★ ${ratingVal}`, -hw + 20, hh - (isTopRow ? 74 : 64));

    ctx.fillStyle = '#a1a1aa';
    ctx.font = `800 ${isTopRow ? 28 : 22}px ${FONT_MONO}`;
    ctx.fillText(`${movie.release_year || ''}`, -hw + 20 + (isTopRow ? 160 : 128), hh - (isTopRow ? 62 : 56));

    ctx.restore();
  });

  fillRoundedRect(ctx, 76, 1645, 928, 130, 32, 'rgba(255,255,255,0.08)', 'rgba(165,180,252,0.35)', 2);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#e0e7ff';
  ctx.font = `900 40px ${FONT_MONO}`;
  ctx.fillText(`${data.totalMovies} FILMES  •  ${data.totalHoursStr}  •  ★ ${data.avgRatingStr}`, W / 2, 1688);

  ctx.fillStyle = '#818cf8';
  ctx.font = `900 28px ${FONT_MONO}`;
  ctx.fillText(`CINEGUILD RETROSPECTIVA ${data.year}`, W / 2, 1815);
}

/* 3. CARTAZ DO ARLEQUIM */
function drawHarlequinPoster(ctx, data, images) {
  const W = 1080;
  const H = 1920;

  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#140c02');
  bg.addColorStop(0.5, '#070709');
  bg.addColorStop(1, '#12081e');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  fillRoundedRect(ctx, 44, 44, 992, 1832, 40, 'rgba(9,9,11,0.8)', 'rgba(251,191,36,0.55)', 3);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#fbbf24';
  ctx.font = `900 36px ${FONT_MONO}`;
  ctx.fillText(`🎭 CARTAZ DO ARLEQUIM • ${data.year}`, W / 2, 86);

  const aura = ctx.createRadialGradient(W / 2, 480, 60, W / 2, 480, 420);
  aura.addColorStop(0, 'rgba(251,191,36,0.48)');
  aura.addColorStop(1, 'rgba(251,191,36,0)');
  ctx.fillStyle = aura;
  ctx.fillRect(100, 120, 880, 740);

  fillRoundedRect(ctx, 300, 155, 480, 700, 30, '#18181b', '#fbbf24', 5);
  drawPosterRect(ctx, images[0], data.heroTitle, 312, 167, 456, 676, 24, '#fbbf24');

  fillRoundedRect(ctx, 90, 845, 900, 108, 54, '#fbbf24');
  ctx.fillStyle = '#09090b';
  drawAutoFitLine(
    ctx,
    `👑 ${data.heroTitle} • ★ ${data.heroRatingStr}`,
    W / 2,
    877,
    830,
    42,
    24,
    '900',
    FONT_SANS
  );

  const cells = [
    { label: '🌍 PASSAPORTE #2', val: data.passportCountryName, color: '#38bdf8' },
    { label: '⏳ DÉCADA', val: data.favoriteDecadeLabel, color: '#c084fc' },
    { label: '🎬 DIRETOR #1', val: data.topDirectorName, color: '#34d399' },
    data.showWorst && data.worstTitle
      ? { label: '💀 PIOR BOMBA', val: `${data.worstTitle} (${data.worstRatingStr})`, color: '#f43f5e' }
      : { label: '🎭 GÊNERO #1', val: data.topGenreLabel, color: '#fbbf24' },
  ];

  cells.forEach((c, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const cx = 86 + col * 462;
    const cy = 995 + row * 225;
    fillRoundedRect(ctx, cx, cy, 444, 202, 28, '#111116', 'rgba(255,255,255,0.14)', 2);

    ctx.textAlign = 'left';
    ctx.fillStyle = c.color;
    ctx.font = `900 30px ${FONT_MONO}`;
    ctx.fillText(c.label, cx + 28, cy + 26);

    ctx.fillStyle = '#ffffff';
    drawWrappedNoEllipsis(ctx, c.val, cx + 28, cy + 78, 388, 42, 26, 2, 1.15);
  });

  fillRoundedRect(ctx, 86, 1470, 908, 250, 30, 'rgba(251,191,36,0.12)', 'rgba(251,191,36,0.45)', 3);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fde047';
  ctx.font = `900 54px ${FONT_MONO}`;
  ctx.fillText(`${data.totalMovies} FILMES • ${data.totalMinutesStr}m • ★ ${data.avgRatingStr}`, W / 2, 1515);

  ctx.fillStyle = '#f4f4f5';
  const footerRpg =
    data.showGuild && data.isGuildEra
      ? `🛡️ Nv.${data.level} • +${data.xpYearStr} XP • +${data.goldYearStr} 🪙 • ${data.trophiesTotal} 🏆`
      : `📍 ${data.topPlatformLabel} • ${data.audioSummary}`;
  drawAutoFitLine(ctx, footerRpg, W / 2, 1615, 840, 38, 24, '900', FONT_SANS);

  ctx.fillStyle = '#a1a1aa';
  ctx.font = `900 28px ${FONT_MONO}`;
  ctx.fillText(`CINEGUILD • ${data.year}`, W / 2, 1775);
}

/* 4. PELÍCULA 35MM ANALÓGICA */
function drawFilmStrip35mm(ctx, data, images) {
  const W = 1080;
  const H = 1920;

  ctx.fillStyle = '#090806';
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = '#181410';
  ctx.fillRect(28, 0, 82, H);
  ctx.fillRect(W - 110, 0, 82, H);
  for (let y = 40; y < H; y += 92) {
    fillRoundedRect(ctx, 48, y, 42, 52, 8, '#050505', 'rgba(251,191,36,0.28)', 2);
    fillRoundedRect(ctx, W - 90, y, 42, 52, 8, '#050505', 'rgba(251,191,36,0.28)', 2);
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#f59e0b';
  ctx.font = `900 34px ${FONT_MONO}`;
  ctx.fillText(`KODAK CINEGUILD 35MM • ${data.year}`, W / 2, 64);

  ctx.fillStyle = '#ffffff';
  ctx.font = `900 72px ${FONT_SANS}`;
  ctx.fillText('ROLO DO ANO', W / 2, 118);

  const list = (data.topMoviesRaw || []).slice(0, 3);
  list.forEach((m, i) => {
    const fy = 240 + i * 395;
    fillRoundedRect(ctx, 136, fy, 808, 360, 26, '#14110c', 'rgba(245,158,11,0.4)', 3);
    drawPosterRect(ctx, images[i] || images[0], m.title, 162, fy + 24, 212, 312, 18, '#f59e0b');

    ctx.textAlign = 'left';
    ctx.fillStyle = '#f59e0b';
    ctx.font = `900 30px ${FONT_MONO}`;
    ctx.fillText(`FRAME 0${i + 1}A  •  ${m.release_year || data.year}`, 404, fy + 32);

    ctx.fillStyle = '#ffffff';
    drawWrappedNoEllipsis(ctx, m.title, 404, fy + 82, 515, 48, 28, 2, 1.12);

    ctx.fillStyle = '#fde047';
    ctx.font = `900 74px ${FONT_MONO}`;
    const rStr = m.user_rating ? Number(m.user_rating).toFixed(1) : '—';
    ctx.fillText(`★ ${rStr}`, 404, fy + 206);

    ctx.fillStyle = '#a8a29e';
    drawAutoFitLine(ctx, m.directors || data.topDirectorName, 404, fy + 296, 515, 32, 22, '800', FONT_SANS);
  });

  fillRoundedRect(ctx, 136, 1445, 808, 345, 28, '#1f180e', '#f59e0b', 4);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fbbf24';
  ctx.font = `900 34px ${FONT_MONO}`;
  ctx.fillText('RESUMO DA PROJEÇÃO', W / 2, 1485);

  ctx.fillStyle = '#ffffff';
  ctx.font = `900 84px ${FONT_SANS}`;
  ctx.fillText(`${data.totalMovies} FILMES`, W / 2, 1545);

  ctx.fillStyle = '#fde68a';
  ctx.font = `900 44px ${FONT_MONO}`;
  ctx.fillText(`${data.totalMinutesStr} MIN  •  MÉDIA ★ ${data.avgRatingStr}`, W / 2, 1665);

  ctx.fillStyle = '#d6d3d1';
  drawAutoFitLine(ctx, `${data.topGenreLabel} • ${data.topPlatformLabel}`, W / 2, 1732, 740, 32, 22, '800', FONT_SANS);
}

/* 5. DUELO CÉU VS ABISMO */
function drawHeavenVsAbyss(ctx, data, images) {
  const W = 1080;
  const H = 1920;

  const topBg = ctx.createLinearGradient(0, 0, 0, H * 0.52);
  topBg.addColorStop(0, '#2e1d04');
  topBg.addColorStop(1, '#09090b');
  ctx.fillStyle = topBg;
  ctx.fillRect(0, 0, W, H * 0.52);

  const botBg = ctx.createLinearGradient(0, H * 0.48, 0, H);
  botBg.addColorStop(0, '#09090b');
  botBg.addColorStop(1, '#310614');
  ctx.fillStyle = botBg;
  ctx.fillRect(0, H * 0.48, W, H * 0.52);

  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, 960);
  ctx.lineTo(W, 960);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#fbbf24';
  ctx.font = `900 38px ${FONT_MONO}`;
  ctx.fillText(`👑 O CÉU DE ${data.year}`, W / 2, 74);

  const best = data.bestMovie || {};
  drawPosterRect(ctx, images[0], best.title || data.heroTitle, 88, 165, 360, 540, 26, '#fbbf24');

  ctx.textAlign = 'left';
  ctx.fillStyle = '#fde047';
  ctx.font = `900 132px ${FONT_MONO}`;
  ctx.fillText(best.user_rating ? Number(best.user_rating).toFixed(1) : data.heroRatingStr, 488, 195);

  ctx.fillStyle = '#ffffff';
  drawWrappedNoEllipsis(ctx, best.title || data.heroTitle, 488, 378, 520, 56, 34, 2, 1.15);

  ctx.fillStyle = '#fcd34d';
  ctx.font = `800 36px ${FONT_SANS}`;
  ctx.fillText(best.release_year ? `Lançamento ${best.release_year}` : data.topGenreLabel, 488, 520);

  fillRoundedRect(ctx, 180, 888, 720, 144, 72, '#09090b', '#e4e4e7', 4);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 44px ${FONT_MONO}`;
  ctx.fillText(
    data.gapPoints > 0 ? `⚡ ABISMO DE ${data.gapPoints.toFixed(1)} PONTOS` : '⚡ DUELO DA TEMPORADA',
    W / 2,
    936
  );

  const botMovie = data.showWorst && data.worstMovie ? data.worstMovie : data.topMoviesRaw[1] || best;
  const botImg = data.showWorst && data.worstMovie ? images[5] || images[1] || images[0] : images[1] || images[0];
  const isWorstMode = Boolean(data.showWorst && data.worstMovie);

  ctx.textAlign = 'center';
  ctx.fillStyle = isWorstMode ? '#fb7185' : '#38bdf8';
  ctx.font = `900 38px ${FONT_MONO}`;
  ctx.fillText(isWorstMode ? `💀 O ABISMO DE ${data.year}` : `🥈 VICE-CAMPEÃO DE ${data.year}`, W / 2, 1095);

  drawPosterRect(ctx, botImg, botMovie?.title || '—', 632, 1185, 360, 540, 26, '#fb7185');

  ctx.textAlign = 'right';
  ctx.fillStyle = isWorstMode ? '#fb7185' : '#38bdf8';
  ctx.font = `900 132px ${FONT_MONO}`;
  ctx.fillText(botMovie?.user_rating !== undefined ? Number(botMovie.user_rating).toFixed(1) : '—', 590, 1215);

  ctx.fillStyle = '#ffffff';
  drawWrappedNoEllipsis(ctx, botMovie?.title || '—', 590, 1398, 520, 56, 34, 2, 1.15);

  ctx.fillStyle = '#d4d4d8';
  ctx.font = `800 36px ${FONT_SANS}`;
  ctx.fillText(`${data.totalMovies} filmes avaliados • ★ ${data.avgRatingStr}`, 590, 1540);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#a1a1aa';
  ctx.font = `900 30px ${FONT_MONO}`;
  ctx.fillText(`CINEGUILD DUELO • ${data.year}`, W / 2, 1815);
}

/* 6. CARTA RPG LENDÁRIA DA GUILDA (Parte inferior EMPILHADA 1 embaixo do outro, BEM MAIOR!) */
function drawGuildRpgCard(ctx, data, images) {
  const W = 1080;
  const H = 1920;

  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#041f1a');
  bg.addColorStop(0.5, '#070b12');
  bg.addColorStop(1, '#181004');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  fillRoundedRect(ctx, 44, 44, 992, 1832, 44, 'rgba(7, 11, 18, 0.9)', '#10b981', 5);
  fillRoundedRect(ctx, 64, 64, 952, 1792, 34, 'transparent', 'rgba(251, 191, 36, 0.45)', 2);

  // Topo
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#34d399';
  ctx.font = `900 34px ${FONT_MONO}`;
  ctx.fillText(`🛡️ CARTA LENDÁRIA • ${data.year}`, 106, 98);

  fillRoundedRect(ctx, 738, 86, 236, 72, 20, '#fbbf24');
  ctx.textAlign = 'center';
  ctx.fillStyle = '#09090b';
  ctx.font = `900 42px ${FONT_MONO}`;
  ctx.fillText(data.isGuildEra ? `NV. ${data.level}` : `ANO ${data.year}`, 856, 102);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  drawAutoFitLine(
    ctx,
    data.isGuildEra ? data.levelTitle : 'Guardião da Sétima Arte',
    106,
    166,
    860,
    58,
    36,
    '900',
    FONT_SANS
  );

  // Filme Estrela
  fillRoundedRect(ctx, 106, 250, 868, 365, 28, '#0f172a', '#34d399', 3);
  drawPosterRect(ctx, images[0], data.heroTitle, 128, 272, 214, 320, 18, '#34d399');

  ctx.fillStyle = '#34d399';
  ctx.font = `900 28px ${FONT_MONO}`;
  ctx.fillText('FILME ESTRELA', 372, 284);

  ctx.fillStyle = '#ffffff';
  drawWrappedNoEllipsis(ctx, data.heroTitle, 372, 334, 576, 50, 32, 2, 1.12);

  ctx.fillStyle = '#fde047';
  ctx.font = `900 72px ${FONT_MONO}`;
  ctx.fillText(`★ ${data.heroRatingStr}`, 372, 468);

  ctx.fillStyle = '#a7f3d0';
  drawAutoFitLine(ctx, `${data.topGenreLabel} • ${data.topDirectorName}`, 372, 558, 576, 32, 22, '800', FONT_SANS);

  // 4 Barras compactas de Atributos RPG
  const stats = [
    { label: '🎬 SESSÕES', val: `${data.totalMovies} filmes`, pct: Math.min(1, data.totalMovies / 100), color: '#38bdf8' },
    { label: '⏱️ MARATONA', val: data.totalHoursStr, pct: Math.min(1, data.totalMinutes / 9000), color: '#fbbf24' },
    { label: '⚖️ MÉDIA', val: `★ ${data.avgRatingStr}`, pct: Math.min(1, data.avgRatingNum / 10), color: '#34d399' },
    { label: '🌍 PAÍSES', val: `${data.countriesCount} países`, pct: Math.min(1, data.countriesCount / 30), color: '#f472b6' },
  ];

  stats.forEach((st, idx) => {
    const sy = 655 + idx * 124;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#e4e4e7';
    ctx.font = `900 32px ${FONT_MONO}`;
    ctx.fillText(st.label, 106, sy);

    ctx.textAlign = 'right';
    ctx.fillStyle = st.color;
    ctx.font = `900 38px ${FONT_MONO}`;
    ctx.fillText(st.val, 974, sy - 4);

    fillRoundedRect(ctx, 106, sy + 48, 868, 28, 14, '#18181b');
    fillRoundedRect(ctx, 106, sy + 48, Math.max(80, 868 * st.pct), 28, 14, st.color);
  });

  // PARTE INFERIOR EMPILHADA (1 embaixo do outro ocupando largura inteira para ficar GIGANTE!)
  const stackedArsenal = data.isGuildEra
    ? [
        { k: '⚡ XP GANHO NO ANO', v: `+${data.xpYearStr} XP`, c: '#22d3ee' },
        { k: '🪙 OURO OBTIDO', v: `+${data.goldYearStr} 🪙`, c: '#fbbf24' },
        { k: '🏆 TROFÉUS CONQUISTADOS', v: `${data.trophiesTotal} 🏆`, c: '#38bdf8' },
        { k: '🃏 CARTAS & FIGURINHAS', v: `${data.cardsCompleted} Cartas • ${data.walkStarsCount} Estrelas`, c: '#f472b6' },
      ]
    : [
        { k: '⏳ DÉCADA FAVORITA', v: data.favoriteDecadeLabel, c: '#c084fc' },
        { k: '🌍 PAÍS CAMPEÃO (#2)', v: data.passportCountryName, c: '#38bdf8' },
        { k: '🎭 GÊNERO #1', v: data.topGenreLabel, c: '#34d399' },
        { k: '⏱️ MINUTOS TOTAIS', v: `${data.totalMinutesStr} min`, c: '#fbbf24' },
      ];

  stackedArsenal.forEach((row, idx) => {
    const ry = 1180 + idx * 144;
    fillRoundedRect(ctx, 106, ry, 868, 122, 26, '#0f172a', 'rgba(255,255,255,0.14)', 2);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#cbd5e1';
    ctx.font = `900 32px ${FONT_MONO}`;
    ctx.fillText(row.k, 140, ry + 42);

    ctx.textAlign = 'right';
    ctx.fillStyle = row.c;
    drawAutoFitLine(ctx, row.v, 940, ry + 34, 430, 50, 28, '900', FONT_SANS);
  });

  ctx.textAlign = 'center';
  ctx.fillStyle = '#6ee7b7';
  ctx.font = `900 28px ${FONT_MONO}`;
  ctx.fillText(`CINEGUILD RPG EDITION • ${data.year}`, W / 2, 1785);
}

/* 7. CARTAZ TIPOGRÁFICO NEON BRUTALISTA */
function drawNeonBrutalist(ctx, data, images) {
  const W = 1080;
  const H = 1920;

  ctx.fillStyle = '#050505';
  ctx.fillRect(0, 0, W, H);

  fillRoundedRect(ctx, 64, 68, 952, 86, 22, '#eab308');
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#050505';
  ctx.font = `900 42px ${FONT_MONO}`;
  ctx.fillText(`EDIÇÃO ${data.year} // ARQUIVO FINAL`, 96, 90);

  ctx.fillStyle = '#eab308';
  ctx.font = `900 245px ${FONT_SANS}`;
  ctx.fillText(String(data.totalMovies), 64, 170);

  ctx.fillStyle = '#ffffff';
  ctx.font = `900 72px ${FONT_SANS}`;
  ctx.fillText('FILMES', 64, 435);
  ctx.fillStyle = '#22d3ee';
  ctx.font = `900 50px ${FONT_MONO}`;
  ctx.fillText(`${data.totalHoursStr.toUpperCase()} • ★ ${data.avgRatingStr}`, 64, 525);

  drawPosterRect(ctx, images[0], data.heroTitle, 648, 195, 368, 540, 20, '#eab308');

  const list = (data.topMoviesRaw || []).slice(0, 3);
  list.forEach((m, i) => {
    const ry = 785 + i * 220;
    fillRoundedRect(ctx, 64, ry, 952, 192, 24, '#111114', i === 0 ? '#eab308' : '#27272a', 3);
    drawPosterRect(ctx, images[i] || images[0], m.title, 84, ry + 18, 112, 156, 12, '#22d3ee');

    ctx.fillStyle = i === 0 ? '#eab308' : '#22d3ee';
    ctx.font = `900 40px ${FONT_MONO}`;
    ctx.fillText(`#0${i + 1}`, 220, ry + 20);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#fde047';
    ctx.font = `900 46px ${FONT_MONO}`;
    ctx.fillText(`★ ${m.user_rating ? Number(m.user_rating).toFixed(1) : '—'}`, 986, ry + 18);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    drawWrappedNoEllipsis(ctx, m.title, 220, ry + 78, 756, 48, 28, 2, 1.12);
  });

  fillRoundedRect(ctx, 64, 1475, 464, 275, 24, '#082f49', '#22d3ee', 3);
  ctx.fillStyle = '#67e8f9';
  ctx.font = `900 30px ${FONT_MONO}`;
  ctx.fillText('DIRETOR #1', 96, 1510);
  ctx.fillStyle = '#ffffff';
  drawWrappedNoEllipsis(ctx, data.topDirectorName, 96, 1570, 400, 52, 32, 2, 1.14);

  fillRoundedRect(ctx, 552, 1475, 464, 275, 24, '#3b0764', '#e879f9', 3);
  ctx.fillStyle = '#f0abfc';
  ctx.font = `900 30px ${FONT_MONO}`;
  ctx.fillText('GÊNERO #1', 584, 1510);
  ctx.fillStyle = '#ffffff';
  drawWrappedNoEllipsis(ctx, data.topGenreLabel, 584, 1570, 400, 52, 32, 2, 1.14);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#71717a';
  ctx.font = `900 30px ${FONT_MONO}`;
  ctx.fillText(`CINEGUILD BRUTALIST EDITION • ${data.year}`, W / 2, 1805);
}

/* 8. PAÍS TEMÁTICO 1: ATLAS TOP 5 PAÍSES */
function drawCountryAtlas(ctx, data, images, flagImages, selectedCountryFlags = []) {
  const W = 1080;
  const H = 1920;

  const bg = ctx.createRadialGradient(W / 2, 340, 80, W / 2, 340, 1300);
  bg.addColorStop(0, '#0c2742');
  bg.addColorStop(0.55, '#071222');
  bg.addColorStop(1, '#04060d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#38bdf8';
  ctx.font = `900 36px ${FONT_MONO}`;
  ctx.fillText(`🌍 ATLAS CINEMATOGRÁFICO • ${data.year}`, W / 2, 72);

  ctx.fillStyle = '#ffffff';
  ctx.font = `900 118px ${FONT_SANS}`;
  ctx.fillText(`${data.countriesCount} PAÍSES`, W / 2, 132);

  ctx.fillStyle = '#93c5fd';
  ctx.font = `800 38px ${FONT_SANS}`;
  ctx.fillText(
    data.hasCustomCountryPick ? 'SELEÇÃO ESPECIAL DE TERRITÓRIOS' : 'ORIGENS ÚNICAS DESBRAVADAS NO ANO',
    W / 2,
    272
  );

  const usingCustom = Boolean(data.hasCustomCountryPick && data.selectedCountryCards?.length > 0);
  const list = usingCustom
    ? data.selectedCountryCards.slice(0, 5)
    : (data.topCountriesList || []).slice(0, 5);
  const maxCnt = Math.max(1, ...list.map((c) => c.count || 1));

  list.forEach((c, idx) => {
    const ry = 365 + idx * 195;
    fillRoundedRect(ctx, 76, ry, 928, 168, 28, 'rgba(15, 23, 42, 0.85)', idx === 0 ? '#38bdf8' : 'rgba(255,255,255,0.14)', 3);

    const flagImg = usingCustom ? selectedCountryFlags[idx] : flagImages[idx];
    drawFlagRect(ctx, flagImg, c.iso || c.name, 108, ry + 38, 114, 78, 12);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    drawAutoFitLine(ctx, `#${idx + 1} ${c.name}`, 250, ry + 26, 490, 48, 30, '900', FONT_SANS);

    const barPct = Math.max(0.12, (c.count || 1) / maxCnt);
    fillRoundedRect(ctx, 250, ry + 100, 480, 22, 11, '#1e293b');
    fillRoundedRect(ctx, 250, ry + 100, 480 * barPct, 22, 11, idx === 0 ? '#38bdf8' : '#34d399');

    ctx.textAlign = 'right';
    ctx.fillStyle = '#fde047';
    ctx.font = `900 46px ${FONT_MONO}`;
    ctx.fillText(`${c.count || 1} ${(c.count || 1) === 1 ? 'filme' : 'filmes'}`, 970, ry + 32);

    ctx.fillStyle = '#94a3b8';
    ctx.font = `800 30px ${FONT_MONO}`;
    ctx.fillText(c.isNew ? '🆕 Inédito' : c.avgRating > 0 ? `Média ★ ${c.avgRating.toFixed(1)}` : '', 970, ry + 96);
  });

  // Destaque do País #2 (Campeão fora EUA) embaixo
  fillRoundedRect(ctx, 76, 1365, 928, 365, 32, '#081b2e', '#fbbf24', 3);
  drawPosterRect(
    ctx,
    images[6] || images[0],
    data.passportTopMovieTitle || data.heroTitle,
    112,
    1398,
    200,
    296,
    18,
    '#fbbf24'
  );

  ctx.textAlign = 'left';
  ctx.fillStyle = '#fbbf24';
  ctx.font = `900 30px ${FONT_MONO}`;
  ctx.fillText('🏆 DESTAQUE FORA DE HOLLYWOOD', 344, 1412);

  ctx.fillStyle = '#ffffff';
  drawAutoFitLine(ctx, data.passportCountryName, 344, 1466, 624, 58, 34, '900', FONT_SANS);

  ctx.fillStyle = '#bae6fd';
  drawWrappedNoEllipsis(
    ctx,
    data.passportTopMovieTitle ? `Melhor sessão: ${data.passportTopMovieTitle}` : data.heroTitle,
    344,
    1546,
    624,
    38,
    26,
    2,
    1.15
  );

  ctx.fillStyle = '#34d399';
  ctx.font = `900 34px ${FONT_MONO}`;
  ctx.fillText(`${data.newCountriesCount} PAÍSES INÉDITOS EM ${data.year}`, 344, 1656);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#7dd3fc';
  ctx.font = `900 30px ${FONT_MONO}`;
  ctx.fillText(`CINEGUILD ATLAS • ${data.year}`, W / 2, 1790);
}

/* 9. PAÍS TEMÁTICO 2: PASSAPORTE & VISTO OFICIAL */
function drawCountryPassport(
  ctx,
  data,
  images,
  flagImages,
  selectedCountryFlags = [],
  selectedCountryPosters = []
) {
  const W = 1080;
  const H = 1920;

  const customStamp =
    data.hasCustomCountryPick && data.selectedCountryCards?.length > 0
      ? data.selectedCountryCards[0]
      : null;
  const stampName = customStamp?.name || data.passportCountryName;
  const stampIso = customStamp?.iso || data.passportCountryIso || stampName;
  const stampCount = customStamp?.count || data.passportCountryCount;
  const stampMovie = customStamp?.movieTitle || data.passportTopMovieTitle || data.heroTitle;
  const stampFlagImg = customStamp
    ? selectedCountryFlags[0] || flagImages[5] || flagImages[0]
    : flagImages[5] || flagImages[0];
  const stampPosterImg = customStamp
    ? selectedCountryPosters[0] || images[6] || images[0]
    : images[6] || images[0];

  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#07142b');
  bg.addColorStop(0.55, '#0b1e3d');
  bg.addColorStop(1, '#040a16');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  fillRoundedRect(ctx, 56, 56, 968, 1808, 42, 'rgba(6, 14, 30, 0.88)', '#eab308', 4);

  // Cabeçalho Estilo Passaporte Oficial
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#eab308';
  ctx.font = `900 34px ${FONT_MONO}`;
  ctx.fillText('PASSAPORTE CINEMATOGRÁFICO • VISTO ANUAL', W / 2, 108);

  ctx.fillStyle = '#ffffff';
  ctx.font = `900 72px ${FONT_SANS}`;
  ctx.fillText(`EXPEDIÇÃO ${data.year}`, W / 2, 164);

  // Carimbo Principal do País Campeão ou Selecionado
  fillRoundedRect(ctx, 104, 285, 872, 470, 32, '#0f2547', '#38bdf8', 3);
  drawFlagRect(ctx, stampFlagImg, stampIso, 144, 330, 225, 152, 16);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#38bdf8';
  ctx.font = `900 30px ${FONT_MONO}`;
  ctx.fillText(customStamp ? 'CARIMBO SELECIONADO' : 'CARIMBO CAMPEÃO (S/ EUA)', 402, 336);

  ctx.fillStyle = '#ffffff';
  drawWrappedNoEllipsis(ctx, stampName, 402, 392, 540, 66, 40, 2, 1.12);

  ctx.fillStyle = '#fde047';
  ctx.font = `900 42px ${FONT_MONO}`;
  ctx.fillText(`${stampCount} ${stampCount === 1 ? 'SESSÃO REGISTRADA' : 'SESSÕES REGISTRADAS'}`, 144, 526);

  ctx.fillStyle = '#cbd5e1';
  drawWrappedNoEllipsis(
    ctx,
    stampMovie ? `Embaixador: ${stampMovie}` : data.heroTitle,
    144,
    598,
    792,
    40,
    28,
    2,
    1.15
  );

  // 2 Cartões Grandes: Países Inéditos + Salto Temporal
  fillRoundedRect(ctx, 104, 795, 420, 310, 28, '#0b1830', 'rgba(234,179,8,0.45)', 3);
  ctx.fillStyle = '#eab308';
  ctx.font = `900 28px ${FONT_MONO}`;
  ctx.fillText('🌍 PAÍSES INÉDITOS', 136, 830);
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 108px ${FONT_SANS}`;
  ctx.fillText(String(data.newCountriesCount || data.countriesCount), 136, 886);
  ctx.fillStyle = '#93c5fd';
  ctx.font = `800 30px ${FONT_SANS}`;
  ctx.fillText(`de ${data.countriesCount} no total`, 136, 1030);

  fillRoundedRect(ctx, 556, 795, 420, 310, 28, '#0b1830', 'rgba(56,189,248,0.45)', 3);
  ctx.fillStyle = '#38bdf8';
  ctx.font = `900 28px ${FONT_MONO}`;
  ctx.fillText('⏳ SALTO TEMPORAL', 588, 830);
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 108px ${FONT_SANS}`;
  ctx.fillText(`${data.spanYears}a`, 588, 886);
  ctx.fillStyle = '#cbd5e1';
  ctx.font = `800 30px ${FONT_MONO}`;
  ctx.fillText(`${data.oldestMovieYear || '?'} → ${data.newestMovieYear || data.year}`, 588, 1030);

  // Pôster destaque + Rota de Embarque
  fillRoundedRect(ctx, 104, 1145, 872, 540, 32, '#071021', 'rgba(255,255,255,0.16)', 2);
  drawPosterRect(
    ctx,
    stampPosterImg,
    stampMovie || data.heroTitle,
    138,
    1185,
    290,
    435,
    22,
    '#eab308'
  );

  ctx.fillStyle = '#eab308';
  ctx.font = `900 30px ${FONT_MONO}`;
  ctx.fillText('DESTINO DE HONRA', 462, 1200);

  ctx.fillStyle = '#ffffff';
  drawWrappedNoEllipsis(
    ctx,
    stampMovie || data.heroTitle,
    462,
    1256,
    480,
    50,
    30,
    2,
    1.15
  );

  ctx.fillStyle = '#34d399';
  ctx.font = `900 36px ${FONT_SANS}`;
  ctx.fillText(`Década: ${data.favoriteDecadeLabel}`, 462, 1412);
  ctx.fillStyle = '#cbd5e1';
  drawAutoFitLine(ctx, `Onde mais viu: ${data.topPlatformLabel}`, 462, 1478, 480, 34, 24, '800', FONT_SANS);
  ctx.fillStyle = '#fde047';
  ctx.font = `900 36px ${FONT_MONO}`;
  ctx.fillText(`Áudio: ${data.audioSummary}`, 462, 1546);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#eab308';
  ctx.font = `900 30px ${FONT_MONO}`;
  ctx.fillText(`AUTORIZADO PELA GUILDA • ${data.totalMovies} FILMES • ★ ${data.avgRatingStr}`, W / 2, 1758);
}

/* 10. PAÍS TEMÁTICO 3: HOLLYWOOD VS CINEMA MUNDIAL */
function drawCountryWorldSplit(
  ctx,
  data,
  images,
  flagImages,
  selectedCountryFlags = [],
  selectedCountryPosters = []
) {
  const W = 1080;
  const H = 1920;

  ctx.fillStyle = '#07090e';
  ctx.fillRect(0, 0, W, H);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#34d399';
  ctx.font = `900 36px ${FONT_MONO}`;
  ctx.fillText(`🗺️ DUELO GLOBAL • ${data.year}`, W / 2, 68);

  ctx.fillStyle = '#ffffff';
  drawAutoFitLine(ctx, 'EUA vs CINEMA MUNDIAL', W / 2, 126, 920, 62, 34, '900', FONT_SANS);

  // Placar Visual % EUA vs % Mundo
  fillRoundedRect(ctx, 76, 232, 928, 280, 30, '#0f172a', 'rgba(52,211,153,0.4)', 3);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#f87171';
  ctx.font = `900 92px ${FONT_SANS}`;
  ctx.fillText(`${data.usaPct}%`, 116, 268);
  drawFlagRect(ctx, flagImages[10], 'us', 116, 378, 52, 34, 6);
  ctx.fillStyle = '#fca5a5';
  ctx.font = `900 32px ${FONT_MONO}`;
  ctx.fillText(`EUA (${data.usaCount})`, 180, 379);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#34d399';
  ctx.font = `900 92px ${FONT_SANS}`;
  ctx.fillText(`${data.worldPct}%`, 964, 268);
  ctx.fillStyle = '#6ee7b7';
  drawAutoFitLine(ctx, `🌍 MUNDIAL (${data.worldCount})`, 964, 379, 440, 32, 22, '900', FONT_MONO);

  const barW = 848;
  fillRoundedRect(ctx, 116, 444, barW, 34, 17, '#34d399');
  if (data.usaPct > 0) {
    fillRoundedRect(ctx, 116, 444, Math.max(44, (barW * data.usaPct) / 100), 34, 17, '#ef4444');
  }

  // Top 3 Melhores Filmes Estrangeiros ou Países Selecionados
  const customCards =
    data.hasCustomCountryPick && data.selectedCountryCards?.length > 0
      ? data.selectedCountryCards.slice(0, 3).map((c, idx) => ({
          title: c.movieTitle || c.name,
          ratingStr: c.ratingStr || '—',
          releaseYear: c.releaseYear || null,
          countryName: c.name,
          countryIso: c.iso || c.name,
          origIdx: c.origIdx ?? idx,
        }))
      : null;

  ctx.textAlign = 'left';
  ctx.fillStyle = '#38bdf8';
  ctx.font = `900 36px ${FONT_MONO}`;
  ctx.fillText(
    customCards ? '🏆 SELEÇÃO MUNDIAL ESCOLHIDA' : '🏆 TOP 3 OBRAS FORA DOS EUA',
    76,
    560
  );

  const intl = customCards || (data.topIntlMovies || []).slice(0, 3);
  if (intl.length === 0) {
    fillRoundedRect(ctx, 76, 630, 928, 300, 28, '#111827', '#334155', 2);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#94a3b8';
    ctx.font = `800 42px ${FONT_SANS}`;
    ctx.fillText('Todos os filmes registrados foram dos EUA.', W / 2, 755);
  } else {
    intl.forEach((entry, idx) => {
      const iy = 626 + idx * 305;
      const posterImg =
        entry.origIdx !== undefined
          ? selectedCountryPosters[entry.origIdx] || images[0]
          : images[7 + idx] || images[0];
      const flagImg =
        entry.origIdx !== undefined
          ? selectedCountryFlags[entry.origIdx] || flagImages[idx]
          : flagImages[7 + idx];

      fillRoundedRect(ctx, 76, iy, 928, 272, 28, '#0f172a', 'rgba(56,189,248,0.35)', 3);
      drawPosterRect(ctx, posterImg, entry.title, 104, iy + 22, 152, 228, 16, '#38bdf8');

      // Bandeira + País
      drawFlagRect(ctx, flagImg, entry.countryIso || entry.countryName, 286, iy + 28, 80, 54, 8);

      ctx.textAlign = 'left';
      ctx.fillStyle = '#7dd3fc';
      drawAutoFitLine(ctx, entry.countryName, 384, iy + 36, 420, 36, 24, '900', FONT_MONO);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#fde047';
      ctx.font = `900 50px ${FONT_MONO}`;
      ctx.fillText(`★ ${entry.ratingStr}`, 972, iy + 28);

      ctx.textAlign = 'left';
      ctx.fillStyle = '#ffffff';
      drawWrappedNoEllipsis(ctx, entry.title, 286, iy + 108, 680, 48, 30, 2, 1.15);

      ctx.fillStyle = '#94a3b8';
      ctx.font = `800 28px ${FONT_MONO}`;
      ctx.fillText(entry.releaseYear ? `Ano ${entry.releaseYear}` : '', 286, iy + 222);
    });
  }

  // Barra inferior Áudio & Idioma (com auto-fit para nunca cortar nas bordas!)
  fillRoundedRect(ctx, 76, 1575, 928, 195, 28, '#06281e', '#10b981', 3);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#6ee7b7';
  ctx.font = `900 32px ${FONT_MONO}`;
  ctx.fillText('CABINE DE ÁUDIO DA TEMPORADA', W / 2, 1612);

  ctx.fillStyle = '#ffffff';
  drawAutoFitLine(
    ctx,
    `🎙️ ${data.dubbedPct}% Dublado  •  📝 ${data.subtitledPct}% Legendado`,
    W / 2,
    1678,
    840,
    46,
    24,
    '900',
    FONT_SANS
  );

  ctx.fillStyle = '#a1a1aa';
  ctx.font = `900 28px ${FONT_MONO}`;
  ctx.fillText(`CINEGUILD MUNDIAL • ${data.year}`, W / 2, 1815);
}

/* 11. PIORES TEMÁTICO 1: PROCURADOS — FICHA CRIMINAL DAS BOMBAS */
function drawWorstWanted(ctx, data, images) {
  const W = 1080;
  const H = 1920;

  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#1f0409');
  bg.addColorStop(0.5, '#090708');
  bg.addColorStop(1, '#18050b');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Tarja amarela & preta de cena do crime no topo e rodapé
  fillRoundedRect(ctx, 56, 56, 968, 92, 18, '#eab308');
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#09090b';
  drawAutoFitLine(ctx, `⚠️ PROCURADO: CRIME CONTRA O CINEMA (${data.year})`, W / 2, 82, 910, 38, 24, '900', FONT_MONO);

  const worstList = data.worstAll || [];
  const p1 = worstList[0] || {};

  // Mugshot da Bomba #1
  fillRoundedRect(ctx, 76, 185, 928, 560, 32, '#14080c', '#e11d48', 4);
  drawPosterRect(ctx, images[10] || images[5] || images[0], p1.title || 'Bomba #1', 112, 222, 320, 480, 20, '#e11d48');

  // Carimbo DADO 1 SUPREMO sobre a direita
  ctx.textAlign = 'left';
  ctx.fillStyle = '#fb7185';
  ctx.font = `900 34px ${FONT_MONO}`;
  ctx.fillText('💀 RÉU #1 • DADO 1 SUPREMO', 464, 225);

  ctx.fillStyle = '#f43f5e';
  ctx.font = `900 144px ${FONT_MONO}`;
  ctx.fillText(p1.user_rating !== undefined ? Number(p1.user_rating).toFixed(1) : '—', 464, 275);

  ctx.fillStyle = '#ffffff';
  drawWrappedNoEllipsis(ctx, p1.title || 'Sem registro', 464, 465, 500, 52, 30, 3, 1.12);

  ctx.fillStyle = '#fda4af';
  ctx.font = `800 32px ${FONT_MONO}`;
  ctx.fillText(
    `${p1.release_year || data.year}${p1.runtime ? ` • ${p1.runtime} min perdidos` : ''}`,
    464,
    662
  );

  // Lista dos Cúmplices (#2 a #5 sem cortar nome!)
  ctx.fillStyle = '#fbbf24';
  ctx.font = `900 34px ${FONT_MONO}`;
  ctx.fillText('DOSSIÊ DOS CÚMPLICES:', 76, 785);

  worstList.slice(1, 5).forEach((m, idx) => {
    const ry = 850 + idx * 208;
    fillRoundedRect(ctx, 76, ry, 928, 184, 24, '#111013', 'rgba(244,63,94,0.35)', 2);
    drawPosterRect(ctx, images[11 + idx] || images[0], m.title, 98, ry + 16, 102, 152, 12, '#f43f5e');

    ctx.textAlign = 'left';
    ctx.fillStyle = '#fb7185';
    ctx.font = `900 34px ${FONT_MONO}`;
    ctx.fillText(`#${idx + 2}`, 224, ry + 20);

    ctx.fillStyle = '#ffffff';
    drawWrappedNoEllipsis(ctx, m.title, 296, ry + 20, 495, 42, 26, 2, 1.14);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#f43f5e';
    ctx.font = `900 58px ${FONT_MONO}`;
    ctx.fillText(m.user_rating !== undefined ? Number(m.user_rating).toFixed(1) : '—', 972, ry + 56);
  });

  fillRoundedRect(ctx, 76, 1695, 928, 118, 24, '#e11d48');
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  drawAutoFitLine(
    ctx,
    `⏱️ ${data.bottom5RuntimeStr} PERDIDOS NAS 5 PIORES SESSÕES`,
    W / 2,
    1734,
    860,
    38,
    24,
    '900',
    FONT_MONO
  );
}

/* 12. PIORES TEMÁTICO 2: TRIBUNAL DOS PODRES (Você vs Crítica/IMDb) */
function drawWorstRottenCourt(ctx, data, images) {
  const W = 1080;
  const H = 1920;

  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#071c0e');
  bg.addColorStop(0.5, '#090a0d');
  bg.addColorStop(1, '#260611');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#a3e635';
  ctx.font = `900 36px ${FONT_MONO}`;
  ctx.fillText(`🍅 TRIBUNAL DOS PODRES • ${data.year}`, W / 2, 72);

  ctx.fillStyle = '#ffffff';
  ctx.font = `900 68px ${FONT_SANS}`;
  ctx.fillText('BOMBAS TÓXICAS', W / 2, 130);

  ctx.fillStyle = '#bef264';
  ctx.font = `800 34px ${FONT_SANS}`;
  ctx.fillText('SUA SENTENÇA CONTRA A NOTA DO IMDb', W / 2, 222);

  const worst3 = (data.worstAll || []).slice(0, 3);
  worst3.forEach((m, idx) => {
    const cy = 310 + idx * 415;
    fillRoundedRect(ctx, 76, cy, 928, 382, 30, '#0f1410', idx === 0 ? '#a3e635' : '#3f3f46', 3);
    drawPosterRect(ctx, images[10 + idx] || images[0], m.title, 108, cy + 28, 214, 322, 18, '#a3e635');

    ctx.textAlign = 'left';
    ctx.fillStyle = '#a3e635';
    ctx.font = `900 30px ${FONT_MONO}`;
    ctx.fillText(`RÉU #${idx + 1} • ${m.release_year || data.year}`, 354, cy + 32);

    ctx.fillStyle = '#ffffff';
    drawWrappedNoEllipsis(ctx, m.title, 354, cy + 84, 616, 48, 28, 2, 1.12);

    // Caixa Nota Você vs Caixa IMDb
    fillRoundedRect(ctx, 354, cy + 218, 288, 128, 20, '#3f0b17', '#fb7185', 2);
    ctx.fillStyle = '#fda4af';
    ctx.font = `900 26px ${FONT_MONO}`;
    ctx.fillText('SUA NOTA', 382, cy + 236);
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 58px ${FONT_MONO}`;
    ctx.fillText(m.user_rating !== undefined ? Number(m.user_rating).toFixed(1) : '—', 382, cy + 274);

    fillRoundedRect(ctx, 668, cy + 218, 288, 128, 20, '#1e293b', '#eab308', 2);
    ctx.fillStyle = '#fde047';
    ctx.font = `900 26px ${FONT_MONO}`;
    ctx.fillText('IMDb PÚBLICO', 696, cy + 236);
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 58px ${FONT_MONO}`;
    ctx.fillText(Number(m.imdb_rating) > 0 ? Number(m.imdb_rating).toFixed(1) : 'N/A', 696, cy + 274);
  });

  fillRoundedRect(ctx, 76, 1585, 928, 195, 28, '#1a2e05', '#a3e635', 3);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#bef264';
  ctx.font = `900 44px ${FONT_SANS}`;
  ctx.fillText(
    data.lowRatedCount > 0
      ? `${data.lowRatedCount} FILMES COM NOTA ≤ 5.0`
      : 'AS 3 MAIORES DECEPÇÕES',
    W / 2,
    1625
  );
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 38px ${FONT_MONO}`;
  ctx.fillText(`${data.lowRatedRuntimeStr || data.bottom5RuntimeStr} DE TEMPO TESTADO`, W / 2, 1695);

  ctx.fillStyle = '#84cc16';
  ctx.font = `900 28px ${FONT_MONO}`;
  ctx.fillText(`CINEGUILD TRIBUNAL • ${data.year}`, W / 2, 1820);
}

/* 13. PIORES TEMÁTICO 3: OBITUÁRIO DAS SESSÕES */
function drawWorstCoffin(ctx, data, images) {
  const W = 1080;
  const H = 1920;

  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#14050a');
  bg.addColorStop(0.5, '#070608');
  bg.addColorStop(1, '#09090b');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  fillRoundedRect(ctx, 56, 56, 968, 1808, 42, 'rgba(10, 8, 12, 0.9)', 'rgba(244,63,94,0.45)', 3);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#fb7185';
  ctx.font = `900 36px ${FONT_MONO}`;
  ctx.fillText(`⚰️ ARQUIVO MORTO • ${data.year}`, W / 2, 102);

  ctx.fillStyle = '#ffffff';
  ctx.font = `900 120px ${FONT_SANS}`;
  ctx.fillText(data.lowRatedRuntimeStr || data.bottom5RuntimeStr, W / 2, 166);

  ctx.fillStyle = '#fda4af';
  ctx.font = `800 38px ${FONT_SANS}`;
  ctx.fillText('QUE NUNCA MAIS VOLTAM NA VIDA', W / 2, 312);

  const stamps = ['DADO 1 SUPREMO', 'BOMBA TÓXICA', 'REPROVADO', 'DECEPÇÃO', 'TEMPO PERDIDO'];
  const worst5 = (data.worstAll || []).slice(0, 5);
  worst5.forEach((m, idx) => {
    const ly = 415 + idx * 195;
    fillRoundedRect(ctx, 100, ly, 880, 170, 26, '#141118', 'rgba(255,255,255,0.12)', 2);
    drawPosterRect(ctx, images[10 + idx] || images[0], m.title, 122, ly + 16, 94, 138, 12, '#fb7185');

    ctx.textAlign = 'left';
    ctx.fillStyle = '#fb7185';
    ctx.font = `900 26px ${FONT_MONO}`;
    ctx.fillText(`💀 ${stamps[idx] || 'BOMBA'}`, 244, ly + 22);

    ctx.fillStyle = '#ffffff';
    drawWrappedNoEllipsis(ctx, m.title, 244, ly + 62, 540, 42, 26, 2, 1.12);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#f43f5e';
    ctx.font = `900 60px ${FONT_MONO}`;
    ctx.fillText(m.user_rating !== undefined ? Number(m.user_rating).toFixed(1) : '—', 944, ly + 52);
  });

  // Sobrevivente (Melhor do Ano que salvou!)
  const best = data.bestMovie || {};
  fillRoundedRect(ctx, 100, 1435, 880, 290, 28, '#0c231a', '#34d399', 3);
  drawPosterRect(ctx, images[0], best.title || data.heroTitle, 132, 1465, 152, 228, 16, '#34d399');

  ctx.textAlign = 'left';
  ctx.fillStyle = '#34d399';
  ctx.font = `900 30px ${FONT_MONO}`;
  ctx.fillText('🛡️ O SOBREVIVENTE QUE SALVOU O ANO', 316, 1478);

  ctx.fillStyle = '#ffffff';
  drawWrappedNoEllipsis(ctx, best.title || data.heroTitle, 316, 1536, 630, 50, 32, 2, 1.12);

  ctx.fillStyle = '#fde047';
  ctx.font = `900 44px ${FONT_MONO}`;
  ctx.fillText(`★ ${best.user_rating ? Number(best.user_rating).toFixed(1) : data.heroRatingStr}`, 316, 1656);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#71717a';
  ctx.font = `900 28px ${FONT_MONO}`;
  ctx.fillText(`CINEGUILD OBITUÁRIO • ${data.year}`, W / 2, 1785);
}

/* 14. NOVO PAÍS 4: ROTA DAS 5 FRONTEIRAS (5 Países Novos / Selecionados) */
function drawCountryFrontiers(ctx, data, images, flagImages, selectedCountryFlags = []) {
  const W = 1080;
  const H = 1920;

  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#04121c');
  bg.addColorStop(0.55, '#031d19');
  bg.addColorStop(1, '#05080d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#34d399';
  drawAutoFitLine(ctx, `✈️ ROTA DAS 5 FRONTEIRAS • ${data.year}`, W / 2, 68, 900, 34, 24, '900', FONT_MONO);

  const cards = (data.selectedCountryCards || []).slice(0, 5);
  const newOnlyCount = cards.filter((c) => c.isNew).length;

  ctx.fillStyle = '#ffffff';
  drawAutoFitLine(
    ctx,
    data.newCountriesCount > 0 ? `${data.newCountriesCount} NOVOS PAÍSES` : `${data.countriesCount} PAÍSES NO ANO`,
    W / 2,
    126,
    900,
    80,
    42,
    '900',
    FONT_SANS
  );

  ctx.fillStyle = '#6ee7b7';
  drawAutoFitLine(
    ctx,
    newOnlyCount > 0
      ? 'NOVOS TERRITÓRIOS INAUGURADOS NO SEU MAPA'
      : `SELEÇÃO DE EXPEDIÇÃO (${cards.length} ESCALAS)`,
    W / 2,
    236,
    900,
    34,
    22,
    '800',
    FONT_MONO
  );

  // Linha conectora vertical à esquerda ligando as 5 escalas
  if (cards.length > 1) {
    ctx.save();
    ctx.setLineDash([12, 12]);
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.45)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(114, 415);
    ctx.lineTo(114, 415 + (cards.length - 1) * 246);
    ctx.stroke();
    ctx.restore();
  }

  cards.forEach((c, idx) => {
    const ry = 325 + idx * 246;
    fillRoundedRect(
      ctx,
      166,
      ry,
      838,
      218,
      28,
      'rgba(10, 24, 29, 0.92)',
      c.isNew ? '#34d399' : '#38bdf8',
      3
    );

    fillRoundedRect(ctx, 76, ry + 70, 76, 76, 38, c.isNew ? '#10b981' : '#38bdf8');
    ctx.textAlign = 'center';
    ctx.fillStyle = '#05080d';
    ctx.font = `900 34px ${FONT_MONO}`;
    ctx.fillText(`0${idx + 1}`, 114, ry + 92);

    drawFlagRect(ctx, selectedCountryFlags[idx] || flagImages[idx], c.iso || c.name, 198, ry + 34, 128, 86, 12);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    drawAutoFitLine(ctx, c.name, 352, ry + 32, 435, 48, 28, '900', FONT_SANS);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#fde047';
    ctx.font = `900 34px ${FONT_MONO}`;
    ctx.fillText(
      c.ratingStr && c.ratingStr !== '—' ? `★ ${c.ratingStr}` : c.isNew ? '🆕 NOVO' : `${c.count || 1}x`,
      972,
      ry + 36
    );

    ctx.textAlign = 'left';
    ctx.fillStyle = '#a7f3d0';
    drawWrappedNoEllipsis(
      ctx,
      c.movieTitle ? `🎬 ${c.movieTitle}` : 'Território conquistado',
      198,
      ry + 136,
      770,
      36,
      24,
      2,
      1.12
    );
  });

  fillRoundedRect(ctx, 76, 1595, 928, 165, 28, '#06261d', '#34d399', 3);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fde047';
  drawAutoFitLine(
    ctx,
    data.newCountriesCount > 0
      ? `${data.newCountriesCount} NOVOS TERRITÓRIOS • ${data.countriesCount} PAÍSES TOTAIS`
      : `${data.countriesCount} PAÍSES NO GLOBO • MÉDIA ★ ${data.avgRatingStr}`,
    W / 2,
    1656,
    840,
    40,
    24,
    '900',
    FONT_MONO
  );

  ctx.fillStyle = '#6ee7b7';
  ctx.font = `900 28px ${FONT_MONO}`;
  ctx.fillText(`CINEGUILD EXPEDIÇÃO • ${data.year}`, W / 2, 1805);
}

/* 15. PAÍS 5: VITRINE DOS 5 TESOUROS GLOBAIS (Com NOTA em vez de XP, sem cortar título) */
function drawCountryTreasures(
  ctx,
  data,
  images,
  flagImages,
  selectedCountryFlags = [],
  selectedCountryPosters = []
) {
  const W = 1080;
  const H = 1920;

  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#140f04');
  bg.addColorStop(0.5, '#08090e');
  bg.addColorStop(1, '#041221');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#fbbf24';
  drawAutoFitLine(ctx, `🧭 VITRINE DOS 5 TESOUROS GLOBAIS • ${data.year}`, W / 2, 66, 900, 34, 24, '900', FONT_MONO);

  ctx.fillStyle = '#ffffff';
  drawAutoFitLine(
    ctx,
    data.hasCustomCountryPick ? 'MINHA SELEÇÃO MUNDIAL' : '5 NOVOS TERRITÓRIOS & FILMES',
    W / 2,
    122,
    900,
    62,
    32,
    '900',
    FONT_SANS
  );

  const cards = (data.selectedCountryCards || []).slice(0, 5);
  const c0 = cards[0];

  // Tesouro #1 Largo no Topo
  if (c0) {
    fillRoundedRect(ctx, 76, 230, 928, 370, 30, '#120e07', '#fbbf24', 4);
    drawPosterRect(
      ctx,
      selectedCountryPosters[0] || images[0],
      c0.movieTitle || c0.name,
      108,
      258,
      208,
      312,
      20,
      '#fbbf24'
    );
    drawFlagRect(ctx, selectedCountryFlags[0] || flagImages[0], c0.iso || c0.name, 250, 502, 102, 68, 10);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#fbbf24';
    ctx.font = `900 32px ${FONT_MONO}`;
    ctx.fillText(
      c0.ratingStr && c0.ratingStr !== '—' ? `🏺 TESOURO #1  •  ★ ${c0.ratingStr}` : `🏺 TESOURO #1`,
      382,
      268
    );

    ctx.fillStyle = '#ffffff';
    drawAutoFitLine(ctx, c0.name, 382, 326, 590, 58, 34, '900', FONT_SANS);

    ctx.fillStyle = '#fde68a';
    drawWrappedNoEllipsis(
      ctx,
      c0.movieTitle || 'Filme desbravador',
      382,
      416,
      590,
      44,
      28,
      2,
      1.14
    );
  }

  // Tesouros #2 a #5 em Grid 2x2 Largo
  cards.slice(1, 5).forEach((c, idx) => {
    const realIdx = idx + 1;
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const bx = 76 + col * 476;
    const by = 635 + row * 505;

    fillRoundedRect(ctx, bx, by, 452, 475, 28, '#0d111a', c.isNew ? 'rgba(251,191,36,0.55)' : 'rgba(56,189,248,0.4)', 3);

    drawPosterRect(
      ctx,
      selectedCountryPosters[realIdx] || images[realIdx] || images[0],
      c.movieTitle || c.name,
      bx + 24,
      by + 24,
      172,
      256,
      16,
      '#38bdf8'
    );

    drawFlagRect(
      ctx,
      selectedCountryFlags[realIdx] || flagImages[realIdx],
      c.iso || c.name,
      bx + 220,
      by + 30,
      118,
      80,
      10
    );

    ctx.textAlign = 'left';
    ctx.fillStyle = c.isNew ? '#fbbf24' : '#38bdf8';
    ctx.font = `900 28px ${FONT_MONO}`;
    ctx.fillText(`#0${realIdx + 1}`, bx + 220, by + 132);

    ctx.fillStyle = '#fde047';
    ctx.font = `900 44px ${FONT_MONO}`;
    ctx.fillText(
      c.ratingStr && c.ratingStr !== '—' ? `★ ${c.ratingStr}` : `${c.count || 1}x`,
      bx + 220,
      by + 178
    );

    ctx.fillStyle = '#ffffff';
    drawAutoFitLine(ctx, c.name, bx + 24, by + 298, 404, 40, 26, '900', FONT_SANS);

    ctx.fillStyle = '#cbd5e1';
    drawWrappedNoEllipsis(
      ctx,
      c.movieTitle || 'Obra registrada',
      bx + 24,
      by + 354,
      404,
      32,
      22,
      2,
      1.14
    );
  });

  fillRoundedRect(ctx, 76, 1665, 928, 128, 28, '#171207', '#fbbf24', 3);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fde68a';
  drawAutoFitLine(
    ctx,
    `${data.countriesCount} PAÍSES • ${data.totalMovies} FILMES • ★ ${data.avgRatingStr}`,
    W / 2,
    1708,
    840,
    38,
    24,
    '900',
    FONT_MONO
  );

  ctx.fillStyle = '#94a3b8';
  ctx.font = `900 26px ${FONT_MONO}`;
  ctx.fillText(`CINEGUILD TESOUROS • ${data.year}`, W / 2, 1825);
}

/* 16. NOVO ANO 1: VITRINE DOS 5 MARCOS DO TEMPO (Com Nota + Pôster + Ano de Lançamento) */
function drawYearTreasures(
  ctx,
  data,
  images,
  _flagImages,
  _selectedCountryFlags,
  _selectedCountryPosters,
  selectedYearPosters = []
) {
  const W = 1080;
  const H = 1920;

  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#071226');
  bg.addColorStop(0.5, '#090910');
  bg.addColorStop(1, '#160b24');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#22d3ee';
  drawAutoFitLine(ctx, `🕰️ 5 MARCOS DO TEMPO • TEMPORADA ${data.year}`, W / 2, 66, 900, 34, 24, '900', FONT_MONO);

  ctx.fillStyle = '#ffffff';
  drawAutoFitLine(
    ctx,
    data.hasCustomYearPick ? 'MINHA MÁQUINA DO TEMPO' : '5 ANOS DO CINEMA DESBRAVADOS',
    W / 2,
    122,
    900,
    60,
    32,
    '900',
    FONT_SANS
  );

  const cards = (data.selectedYearCards || []).slice(0, 5);
  const y0 = cards[0];

  if (y0) {
    fillRoundedRect(ctx, 76, 230, 928, 370, 30, '#091526', '#22d3ee', 4);
    drawPosterRect(
      ctx,
      selectedYearPosters[0] || images[0],
      y0.movieTitle || String(y0.year),
      108,
      258,
      208,
      312,
      20,
      '#22d3ee'
    );

    ctx.textAlign = 'left';
    ctx.fillStyle = '#22d3ee';
    ctx.font = `900 32px ${FONT_MONO}`;
    ctx.fillText(
      y0.ratingStr && y0.ratingStr !== '—'
        ? `⏳ MARCO #1 (${y0.decade})  •  ★ ${y0.ratingStr}`
        : `⏳ MARCO #1 (${y0.decade})`,
      356,
      268
    );

    ctx.fillStyle = '#ffffff';
    ctx.font = `900 92px ${FONT_MONO}`;
    ctx.fillText(String(y0.year), 356, 316);

    ctx.fillStyle = '#a5f3fc';
    drawWrappedNoEllipsis(
      ctx,
      y0.movieTitle || `Sessão de ${y0.year}`,
      356,
      435,
      610,
      44,
      28,
      2,
      1.14
    );
  }

  cards.slice(1, 5).forEach((yr, idx) => {
    const realIdx = idx + 1;
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const bx = 76 + col * 476;
    const by = 635 + row * 505;

    fillRoundedRect(ctx, bx, by, 452, 475, 28, '#0c101d', yr.isNew ? 'rgba(34,211,238,0.55)' : 'rgba(192,132,252,0.4)', 3);

    drawPosterRect(
      ctx,
      selectedYearPosters[realIdx] || images[realIdx] || images[0],
      yr.movieTitle || String(yr.year),
      bx + 24,
      by + 24,
      172,
      256,
      16,
      '#22d3ee'
    );

    ctx.textAlign = 'left';
    ctx.fillStyle = '#22d3ee';
    ctx.font = `900 28px ${FONT_MONO}`;
    ctx.fillText(`#0${realIdx + 1} • ${yr.decade}`, bx + 218, by + 34);

    ctx.fillStyle = '#ffffff';
    ctx.font = `900 58px ${FONT_MONO}`;
    ctx.fillText(String(yr.year), bx + 218, by + 84);

    ctx.fillStyle = '#fde047';
    ctx.font = `900 44px ${FONT_MONO}`;
    ctx.fillText(
      yr.ratingStr && yr.ratingStr !== '—' ? `★ ${yr.ratingStr}` : `${yr.count || 1}x`,
      bx + 218,
      by + 168
    );

    ctx.fillStyle = '#e0f2fe';
    drawWrappedNoEllipsis(
      ctx,
      yr.movieTitle || `Ano ${yr.year}`,
      bx + 24,
      by + 306,
      404,
      36,
      24,
      3,
      1.15
    );
  });

  fillRoundedRect(ctx, 76, 1665, 928, 128, 28, '#091526', '#22d3ee', 3);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#a5f3fc';
  drawAutoFitLine(
    ctx,
    `SALTO DE ${data.spanYears} ANOS  •  ${data.totalMovies} FILMES  •  ★ ${data.avgRatingStr}`,
    W / 2,
    1708,
    840,
    38,
    24,
    '900',
    FONT_MONO
  );

  ctx.fillStyle = '#94a3b8';
  ctx.font = `900 26px ${FONT_MONO}`;
  ctx.fillText(`CINEGUILD MÁQUINA DO TEMPO • ${data.year}`, W / 2, 1825);
}

/* 17. NOVO ANO 2: LINHA DO TEMPO — 5 ÉPOCAS */
function drawYearTimeline(
  ctx,
  data,
  images,
  _flagImages,
  _selectedCountryFlags,
  _selectedCountryPosters,
  selectedYearPosters = []
) {
  const W = 1080;
  const H = 1920;

  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#100821');
  bg.addColorStop(0.55, '#070a18');
  bg.addColorStop(1, '#04050a');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#c084fc';
  drawAutoFitLine(ctx, `🚀 LINHA DO TEMPO • ${data.year}`, W / 2, 68, 900, 34, 24, '900', FONT_MONO);

  const cards = [...(data.selectedYearCards || []).slice(0, 5)].sort((a, b) => a.year - b.year);
  const firstY = cards[0]?.year || data.oldestMovieYear || data.year;
  const lastY = cards[cards.length - 1]?.year || data.newestMovieYear || data.year;
  const customSpan = Math.max(0, Number(lastY) - Number(firstY));

  ctx.fillStyle = '#ffffff';
  drawAutoFitLine(ctx, `${firstY}  →  ${lastY}`, W / 2, 124, 900, 88, 46, '900', FONT_MONO);

  ctx.fillStyle = '#e9d5ff';
  drawAutoFitLine(
    ctx,
    data.newYearsCount > 0 ? `${data.newYearsCount} ANOS INÉDITOS DESCOBERTOS` : `VIAGEM POR ${cards.length} ÉPOCAS`,
    W / 2,
    236,
    900,
    34,
    22,
    '800',
    FONT_MONO
  );

  if (cards.length > 1) {
    ctx.save();
    ctx.setLineDash([12, 12]);
    ctx.strokeStyle = 'rgba(192, 132, 252, 0.5)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(114, 415);
    ctx.lineTo(114, 415 + (cards.length - 1) * 246);
    ctx.stroke();
    ctx.restore();
  }

  cards.forEach((yr, idx) => {
    const ry = 325 + idx * 246;
    fillRoundedRect(
      ctx,
      166,
      ry,
      838,
      218,
      28,
      'rgba(17, 12, 32, 0.92)',
      yr.isNew ? '#c084fc' : '#38bdf8',
      3
    );

    fillRoundedRect(ctx, 64, ry + 70, 100, 76, 38, yr.isNew ? '#c084fc' : '#38bdf8');
    ctx.textAlign = 'center';
    ctx.fillStyle = '#05080d';
    ctx.font = `900 28px ${FONT_MONO}`;
    ctx.fillText(String(yr.year), 114, ry + 93);

    drawPosterRect(
      ctx,
      selectedYearPosters[yr.origIdx ?? idx] || images[idx] || images[0],
      yr.movieTitle || String(yr.year),
      194,
      ry + 24,
      114,
      170,
      14,
      '#c084fc'
    );

    ctx.textAlign = 'left';
    ctx.fillStyle = '#c084fc';
    ctx.font = `900 28px ${FONT_MONO}`;
    ctx.fillText(`${yr.decade}${yr.isNew ? '  •  🆕 INÉDITO' : ''}`, 334, ry + 32);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#fde047';
    ctx.font = `900 40px ${FONT_MONO}`;
    ctx.fillText(
      yr.ratingStr && yr.ratingStr !== '—' ? `★ ${yr.ratingStr}` : `${yr.count || 1}x`,
      972,
      ry + 28
    );

    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    drawWrappedNoEllipsis(
      ctx,
      yr.movieTitle || `Obra de ${yr.year}`,
      334,
      ry + 86,
      630,
      44,
      26,
      2,
      1.14
    );
  });

  fillRoundedRect(ctx, 76, 1595, 928, 165, 28, '#190c2e', '#c084fc', 3);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fde047';
  drawAutoFitLine(
    ctx,
    `SALTO DE ${customSpan || data.spanYears} ANOS ENTRE ESSAS SESSÕES`,
    W / 2,
    1656,
    840,
    40,
    24,
    '900',
    FONT_MONO
  );

  ctx.fillStyle = '#d8b4fe';
  ctx.font = `900 28px ${FONT_MONO}`;
  ctx.fillText(`CINEGUILD TEMPORAL • ${data.year}`, W / 2, 1805);
}

/* =========================================================================
   CINEMA & BLU-RAY (4 MODELOS CRIATIVOS EXCLUSIVOS)
   ========================================================================= */

function drawEmptyMediaCanvasNotice(ctx, x, y, w, h, borderHex, textHex, message) {
  fillRoundedRect(ctx, x, y, w, h, 28, 'rgba(9, 9, 14, 0.85)', borderHex, 3);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = textHex;
  drawWrappedNoEllipsis(ctx, message, x + w / 2, y + h / 2 - 22, w - 80, 46, 32, 3, 1.2);
  ctx.restore();
}

/* 18. BILHETE VIP: TELONA (Ingresso Dourado Perfurado de Cinema) */
function drawCinemaTicket(
  ctx,
  data,
  images,
  _flagImages,
  _scf,
  _scp,
  _syp,
  mediaPosters = {}
) {
  const W = 1080;
  const H = 1920;

  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#2a060e');
  bg.addColorStop(0.55, '#0b0608');
  bg.addColorStop(1, '#1c1003');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Moldura do ingresso gigante com picotes semicirculares nas laterais
  const tx = 64;
  const ty = 62;
  const tw = W - 128;
  const th = H - 124;
  fillRoundedRect(ctx, tx, ty, tw, th, 44, '#110a0c', '#fbbf24', 4);

  // Picotes laterais do cupom (em cima da linha pontilhada inferior)
  const stubY = 1565;
  ctx.save();
  ctx.fillStyle = '#150809';
  ctx.beginPath();
  ctx.arc(tx, stubY, 32, -Math.PI / 2, Math.PI / 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(tx + tw, stubY, 32, Math.PI / 2, (Math.PI * 3) / 2);
  ctx.fill();
  ctx.setLineDash([14, 14]);
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(tx + 44, stubY);
  ctx.lineTo(tx + tw - 44, stubY);
  ctx.stroke();
  ctx.restore();

  // Faixa superior vermelha VIP
  fillRoundedRect(ctx, tx + 28, ty + 28, tw - 56, 86, 22, '#be123c');
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#fde047';
  drawAutoFitLine(
    ctx,
    `🎟️ INGRESSO VIP TELONA • TEMPORADA ${data.year}`,
    W / 2,
    ty + 52,
    tw - 100,
    34,
    22,
    '900',
    FONT_MONO
  );

  ctx.fillStyle = '#ffffff';
  drawAutoFitLine(
    ctx,
    `${data.cinemaCount || 0} ${(data.cinemaCount || 0) === 1 ? 'SESSÃO NO CINEMA' : 'SESSÕES NO CINEMA'}`,
    W / 2,
    208,
    tw - 80,
    64,
    34,
    '900',
    FONT_SANS
  );

  const cards = (data.cinemaCards || []).slice(0, 5);
  const posters = mediaPosters.cinema || [];

  if (cards.length === 0) {
    drawEmptyMediaCanvasNotice(
      ctx,
      tx + 44,
      340,
      tw - 88,
      1160,
      'rgba(251,191,36,0.45)',
      '#fde68a',
      'Nenhuma ida ao cinema registrada nesta temporada — escolha ou cadastre sessões com plataforma Cinema.'
    );
  } else {
    const hero = cards[0];
    const heroPoster = posters[hero.origIdx ?? 0] || posters[0] || images[0];
    fillRoundedRect(ctx, tx + 38, 308, tw - 76, 376, 28, '#1b0f11', '#fbbf24', 3);
    drawPosterRect(ctx, heroPoster, hero.title, tx + 64, 336, 212, 318, 18, '#fbbf24');

    ctx.textAlign = 'left';
    ctx.fillStyle = '#fbbf24';
    ctx.font = `900 28px ${FONT_MONO}`;
    ctx.fillText(
      `👑 SALA #1 • ${hero.ratingStr && hero.ratingStr !== '—' ? `★ ${hero.ratingStr}` : 'TELONA'}`,
      tx + 306,
      348
    );

    ctx.fillStyle = '#ffffff';
    drawWrappedNoEllipsis(ctx, hero.title, tx + 306, 404, tw - 372, 52, 32, 3, 1.12);

    ctx.fillStyle = '#fda4af';
    drawAutoFitLine(
      ctx,
      [hero.releaseYear, hero.audioType, hero.runtime ? `${hero.runtime} min` : null].filter(Boolean).join('  •  ') ||
        'Exibição Especial em Cinema',
      tx + 306,
      592,
      tw - 372,
      30,
      20,
      '800',
      FONT_MONO
    );

    cards.slice(1, 5).forEach((m, idx) => {
      const ry = 712 + idx * 206;
      const pImg = posters[m.origIdx ?? idx + 1] || posters[idx + 1] || images[0];
      fillRoundedRect(ctx, tx + 38, ry, tw - 76, 182, 24, '#161116', 'rgba(251, 191, 36, 0.35)', 2);
      drawPosterRect(ctx, pImg, m.title, tx + 60, ry + 18, 98, 146, 12, '#f59e0b');

      ctx.textAlign = 'left';
      ctx.fillStyle = '#fbbf24';
      ctx.font = `900 26px ${FONT_MONO}`;
      ctx.fillText(`SALA 0${idx + 2}${m.releaseYear ? `  •  ${m.releaseYear}` : ''}`, tx + 184, ry + 26);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#fde047';
      ctx.font = `900 42px ${FONT_MONO}`;
      ctx.fillText(m.ratingStr && m.ratingStr !== '—' ? `★ ${m.ratingStr}` : '🎟️', W - tx - 64, ry + 20);

      ctx.textAlign = 'left';
      ctx.fillStyle = '#ffffff';
      drawWrappedNoEllipsis(ctx, m.title, tx + 184, ry + 72, tw - 280, 40, 26, 2, 1.14);
    });
  }

  // Canhoto inferior estilo código de barras
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fde68a';
  drawAutoFitLine(
    ctx,
    `${data.cinemaHoursStr || '0h'} NA POLTRONA  •  MÉDIA ★ ${data.cinemaAvgStr || '—'}`,
    W / 2,
    1608,
    tw - 100,
    40,
    24,
    '900',
    FONT_MONO
  );

  // Barrinhas decorativas estilo ticket + código
  const bxStart = W / 2 - 220;
  for (let i = 0; i < 36; i += 1) {
    const bw = i % 3 === 0 ? 7 : i % 2 === 0 ? 4 : 9;
    const bx = bxStart + i * 12;
    ctx.fillStyle = i % 4 === 0 ? '#fbbf24' : 'rgba(255,255,255,0.65)';
    ctx.fillRect(bx, 1680, bw, 56);
  }

  ctx.fillStyle = '#fda4af';
  ctx.font = `900 26px ${FONT_MONO}`;
  ctx.fillText(`CINEGUILD BILHETERIA • ADMIT ONE • ${data.year}`, W / 2, 1768);
}

/* 19. STEELBOOK COLECIONADOR BLU-RAY (1080p / 4K Alta Definição) */
function drawBluraySteelbook(
  ctx,
  data,
  images,
  _flagImages,
  _scf,
  _scp,
  _syp,
  mediaPosters = {}
) {
  const W = 1080;
  const H = 1920;

  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#041432');
  bg.addColorStop(0.5, '#070b15');
  bg.addColorStop(1, '#041b29');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Topo metálico azul Blu-ray oficial
  fillRoundedRect(ctx, 76, 58, 928, 94, 24, '#0284c7', '#7dd3fc', 3);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#ffffff';
  drawAutoFitLine(
    ctx,
    `💿 BLU-RAY DISC™  •  EDIÇÃO DE COLECIONADOR ${data.year}`,
    W / 2,
    88,
    860,
    34,
    22,
    '900',
    FONT_MONO
  );

  ctx.fillStyle = '#e0f2fe';
  drawAutoFitLine(
    ctx,
    `${data.blurayCount || 0} ${(data.blurayCount || 0) === 1 ? 'DISCO EM ALTA DEFINIÇÃO' : 'DISCOS EM ALTA DEFINIÇÃO'}`,
    W / 2,
    182,
    920,
    56,
    30,
    '900',
    FONT_SANS
  );

  const cards = (data.blurayCards || []).slice(0, 5);
  const posters = mediaPosters.bluray || [];

  if (cards.length === 0) {
    drawEmptyMediaCanvasNotice(
      ctx,
      76,
      300,
      928,
      1320,
      'rgba(56,189,248,0.45)',
      '#bae6fd',
      'Nenhum disco em Blu-ray registrado nesta temporada.'
    );
  } else {
    const hero = cards[0];
    const heroPoster = posters[hero.origIdx ?? 0] || posters[0] || images[0];

    fillRoundedRect(ctx, 76, 278, 928, 392, 30, '#071426', '#38bdf8', 4);

    // Disco óptico iridescente atrás/à direita da capa hero
    ctx.save();
    const discX = 330;
    const discY = 474;
    const discGrad = ctx.createRadialGradient(discX, discY, 24, discX, discY, 134);
    discGrad.addColorStop(0, '#0f172a');
    discGrad.addColorStop(0.22, '#38bdf8');
    discGrad.addColorStop(0.55, '#bae6fd');
    discGrad.addColorStop(0.85, '#0284c7');
    discGrad.addColorStop(1, '#e0f2fe');
    ctx.fillStyle = discGrad;
    ctx.beginPath();
    ctx.arc(discX, discY, 132, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#071426';
    ctx.beginPath();
    ctx.arc(discX, discY, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    drawPosterRect(ctx, heroPoster, hero.title, 108, 310, 212, 318, 18, '#38bdf8');

    ctx.textAlign = 'left';
    ctx.fillStyle = '#38bdf8';
    ctx.font = `900 28px ${FONT_MONO}`;
    ctx.fillText(
      `💎 STEELBOOK #1  •  ${hero.ratingStr && hero.ratingStr !== '—' ? `★ ${hero.ratingStr}` : '1080p/4K'}`,
      492,
      314
    );

    ctx.fillStyle = '#ffffff';
    drawWrappedNoEllipsis(ctx, hero.title, 492, 368, 480, 50, 30, 3, 1.12);

    ctx.fillStyle = '#7dd3fc';
    drawAutoFitLine(
      ctx,
      [hero.releaseYear, hero.audioType, hero.runtime ? `${hero.runtime} min` : null].filter(Boolean).join(' • ') ||
        'Edição Especial Blu-ray',
      492,
      586,
      480,
      30,
      20,
      '800',
      FONT_MONO
    );

    // Prateleira 2x2 estilo caixinhas Blu-ray
    cards.slice(1, 5).forEach((m, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const bx = 76 + col * 476;
      const by = 702 + row * 472;
      const pImg = posters[m.origIdx ?? idx + 1] || posters[idx + 1] || images[0];

      fillRoundedRect(ctx, bx, by, 452, 444, 26, '#091122', 'rgba(56,189,248,0.5)', 3);
      // Tarja Blu-ray no topo da mini-caixinha
      fillRoundedRect(ctx, bx + 16, by + 16, 420, 42, 12, '#0284c7');
      ctx.textAlign = 'left';
      ctx.fillStyle = '#ffffff';
      ctx.font = `900 22px ${FONT_MONO}`;
      ctx.fillText(`💿 BLU-RAY #0${idx + 2}`, bx + 32, by + 25);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#fde047';
      ctx.fillText(m.ratingStr && m.ratingStr !== '—' ? `★ ${m.ratingStr}` : 'HD', bx + 420, by + 25);

      drawPosterRect(ctx, pImg, m.title, bx + 22, by + 74, 152, 228, 14, '#38bdf8');

      ctx.textAlign = 'left';
      ctx.fillStyle = '#7dd3fc';
      ctx.font = `900 26px ${FONT_MONO}`;
      ctx.fillText(m.releaseYear ? `Ano ${m.releaseYear}` : 'Acervo', bx + 194, by + 84);

      ctx.fillStyle = '#e0f2fe';
      if (m.runtime) {
        ctx.font = `700 24px ${FONT_MONO}`;
        ctx.fillText(`${m.runtime} min`, bx + 194, by + 132);
      }

      ctx.fillStyle = '#ffffff';
      drawWrappedNoEllipsis(ctx, m.title, bx + 22, by + 318, 408, 36, 24, 2, 1.14);
    });
  }

  fillRoundedRect(ctx, 76, 1665, 928, 128, 28, '#061a33', '#38bdf8', 3);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#bae6fd';
  drawAutoFitLine(
    ctx,
    `${data.blurayHoursStr || '0h'} EM ALTA DEFINIÇÃO  •  MÉDIA ★ ${data.blurayAvgStr || '—'}`,
    W / 2,
    1708,
    840,
    38,
    24,
    '900',
    FONT_MONO
  );

  ctx.fillStyle = '#7dd3fc';
  ctx.font = `900 26px ${FONT_MONO}`;
  ctx.fillText(`CINEGUILD STEELBOOK • ${data.year}`, W / 2, 1825);
}

/* 20. DUELO FORMATO: TELONA (CINEMA) × BLU-RAY DISC */
function drawCinemaVsBluray(
  ctx,
  data,
  images,
  _flagImages,
  _scf,
  _scp,
  _syp,
  mediaPosters = {}
) {
  const W = 1080;
  const H = 1920;

  ctx.fillStyle = '#07080e';
  ctx.fillRect(0, 0, W, H);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#fbbf24';
  drawAutoFitLine(ctx, `🍿 SESSÃO DUPLA • TEMPORADA ${data.year}`, W / 2, 62, 900, 34, 22, '900', FONT_MONO);

  ctx.fillStyle = '#ffffff';
  drawAutoFitLine(ctx, 'TELONA (CINEMA) × BLU-RAY', W / 2, 118, 940, 60, 32, '900', FONT_SANS);

  const cCount = Number(data.cinemaCount || 0);
  const bCount = Number(data.blurayCount || 0);
  const total = Math.max(1, cCount + bCount);
  const cPct = Math.round((cCount / total) * 100);
  const bPct = Math.max(0, 100 - cPct);

  // Placar topo comparativo
  fillRoundedRect(ctx, 76, 214, 928, 220, 28, '#10121d', 'rgba(255,255,255,0.16)', 3);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#fbbf24';
  ctx.font = `900 54px ${FONT_SANS}`;
  ctx.fillText(`🎟️ ${cCount}`, 114, 240);
  ctx.fillStyle = '#fde68a';
  ctx.font = `800 28px ${FONT_MONO}`;
  ctx.fillText(`CINEMA • ★ ${data.cinemaAvgStr || '—'}`, 114, 312);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#38bdf8';
  ctx.font = `900 54px ${FONT_SANS}`;
  ctx.fillText(`${bCount} 💿`, 966, 240);
  ctx.fillStyle = '#bae6fd';
  ctx.font = `800 28px ${FONT_MONO}`;
  ctx.fillText(`BLU-RAY • ★ ${data.blurayAvgStr || '—'}`, 966, 312);

  const barW = 852;
  fillRoundedRect(ctx, 114, 372, barW, 28, 14, '#0284c7');
  if (cPct > 0) {
    fillRoundedRect(ctx, 114, 372, Math.max(36, (barW * cPct) / 100), 28, 14, '#f59e0b');
  }
  if (cPct === 0 && bPct === 0) {
    fillRoundedRect(ctx, 114, 372, barW, 28, 14, '#334155');
  }

  // Bloco Superior: CINEMA (Top 3)
  const renderBlock = (startY, titleLabel, borderHex, bgHex, accentHex, cards, posters, badgePrefix) => {
    fillRoundedRect(ctx, 76, startY, 928, 566, 28, bgHex, borderHex, 3);
    ctx.textAlign = 'left';
    ctx.fillStyle = accentHex;
    ctx.font = `900 30px ${FONT_MONO}`;
    ctx.fillText(titleLabel, 110, startY + 26);

    if (cards.length === 0) {
      ctx.textAlign = 'center';
      ctx.fillStyle = '#94a3b8';
      ctx.font = `800 32px ${FONT_SANS}`;
      ctx.fillText('Nenhuma sessão registrada neste formato.', W / 2, startY + 265);
      return;
    }

    cards.slice(0, 3).forEach((m, idx) => {
      const ry = startY + 82 + idx * 154;
      const pImg = posters[m.origIdx ?? idx] || posters[idx] || images[0];
      fillRoundedRect(ctx, 108, ry, 864, 136, 20, 'rgba(9,10,16,0.88)', 'rgba(255,255,255,0.12)', 2);
      drawPosterRect(ctx, pImg, m.title, 126, ry + 12, 76, 112, 10, accentHex);

      ctx.textAlign = 'left';
      ctx.fillStyle = accentHex;
      ctx.font = `900 24px ${FONT_MONO}`;
      ctx.fillText(`${badgePrefix} #${idx + 1}${m.releaseYear ? `  •  ${m.releaseYear}` : ''}`, 226, ry + 18);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#fde047';
      ctx.font = `900 38px ${FONT_MONO}`;
      ctx.fillText(m.ratingStr && m.ratingStr !== '—' ? `★ ${m.ratingStr}` : '—', 944, ry + 18);

      ctx.textAlign = 'left';
      ctx.fillStyle = '#ffffff';
      drawWrappedNoEllipsis(ctx, m.title, 226, ry + 56, 610, 36, 24, 2, 1.12);
    });
  };

  renderBlock(
    468,
    `🎟️ DESTAQUES NA TELONA (${cPct}%)`,
    '#f59e0b',
    '#1b0c0a',
    '#fbbf24',
    data.cinemaCards || [],
    mediaPosters.cinema || [],
    'CINEMA'
  );

  renderBlock(
    1066,
    `💿 DESTAQUES EM BLU-RAY (${bPct}%)`,
    '#38bdf8',
    '#071326',
    '#38bdf8',
    data.blurayCards || [],
    mediaPosters.bluray || [],
    'BLU-RAY'
  );

  fillRoundedRect(ctx, 76, 1666, 928, 126, 26, '#141522', 'rgba(251,191,36,0.45)', 3);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  drawAutoFitLine(
    ctx,
    `${cCount + bCount} SESSÕES ESPECIAIS  •  ${data.cinemaHoursStr || '0h'} CINE + ${data.blurayHoursStr || '0h'} BD`,
    W / 2,
    1710,
    840,
    36,
    22,
    '900',
    FONT_MONO
  );

  ctx.fillStyle = '#94a3b8';
  ctx.font = `900 26px ${FONT_MONO}`;
  ctx.fillText(`CINEGUILD FORMATOS • ${data.year}`, W / 2, 1825);
}

/* 21. LETREIRO LUMINOSO EM CARTAZ (Seleção Flexível Cinema & Blu-ray) */
function drawCinemaMarquee(
  ctx,
  data,
  images,
  _flagImages,
  _scf,
  _scp,
  _syp,
  mediaPosters = {}
) {
  const W = 1080;
  const H = 1920;

  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#1e050a');
  bg.addColorStop(0.5, '#09070b');
  bg.addColorStop(1, '#140814');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Letreiro externo com fileira de lâmpadas douradas
  fillRoundedRect(ctx, 56, 56, W - 112, H - 112, 40, 'rgba(12, 8, 14, 0.92)', '#fbbf24', 5);
  for (let bx = 92; bx <= W - 92; bx += 48) {
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(bx, 74, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(bx, H - 74, 8, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#fbbf24';
  drawAutoFitLine(ctx, `📽️ LETREIRO EM CARTAZ • ${data.year}`, W / 2, 114, 880, 34, 22, '900', FONT_MONO);

  ctx.fillStyle = '#ffffff';
  drawAutoFitLine(
    ctx,
    data.hasCustomMediaPick ? 'PROGRAMAÇÃO ESPECIAL' : 'TELONA & ALTA DEFINIÇÃO',
    W / 2,
    170,
    880,
    60,
    30,
    '900',
    FONT_SANS
  );

  const cards = (data.selectedMediaCards || []).slice(0, 5);
  const posters = mediaPosters.mixed || [];

  if (cards.length === 0) {
    drawEmptyMediaCanvasNotice(
      ctx,
      104,
      320,
      W - 208,
      1280,
      'rgba(251,191,36,0.45)',
      '#fde68a',
      'Selecione de 1 a 5 filmes de Cinema ou Blu-ray no painel ao lado.'
    );
  } else {
    cards.forEach((m, idx) => {
      const ry = 285 + idx * 268;
      const isBd = m.mediaKind === 'bluray';
      const borderHex = isBd ? '#38bdf8' : '#fbbf24';
      const pImg = posters[m.origIdx ?? idx] || images[idx] || images[0];

      fillRoundedRect(ctx, 96, ry, W - 192, 238, 26, isBd ? '#081326' : '#1b0d10', borderHex, 3);
      drawPosterRect(ctx, pImg, m.title, 122, ry + 20, 134, 198, 14, borderHex);

      ctx.textAlign = 'left';
      ctx.fillStyle = borderHex;
      ctx.font = `900 26px ${FONT_MONO}`;
      ctx.fillText(
        `${isBd ? '💿 BLU-RAY' : '🎟️ CINEMA'}  •  PROGRAMA #0${idx + 1}`,
        286,
        ry + 26
      );

      ctx.textAlign = 'right';
      ctx.fillStyle = '#fde047';
      ctx.font = `900 44px ${FONT_MONO}`;
      ctx.fillText(m.ratingStr && m.ratingStr !== '—' ? `★ ${m.ratingStr}` : '🎬', W - 126, ry + 20);

      ctx.textAlign = 'left';
      ctx.fillStyle = '#ffffff';
      drawWrappedNoEllipsis(ctx, m.title, 286, ry + 78, W - 440, 44, 28, 2, 1.14);

      ctx.fillStyle = '#cbd5e1';
      ctx.font = `800 24px ${FONT_MONO}`;
      ctx.fillText(
        [m.releaseYear ? `Ano ${m.releaseYear}` : null, m.audioType, m.runtime ? `${m.runtime} min` : null]
          .filter(Boolean)
          .join(' • '),
        286,
        ry + 186
      );
    });
  }

  fillRoundedRect(ctx, 96, 1656, W - 192, 126, 26, '#1a1004', '#fbbf24', 3);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fde68a';
  drawAutoFitLine(
    ctx,
    `🎟️ ${data.cinemaCount || 0} CINEMA  •  💿 ${data.blurayCount || 0} BLU-RAY  •  ★ ${data.avgRatingStr}`,
    W / 2,
    1700,
    820,
    38,
    22,
    '900',
    FONT_MONO
  );
}

const TEMPLATE_RENDERERS = {
  holo: drawHoloEclectic,
  tickets: drawVipTickets,
  harlequin: drawHarlequinPoster,
  filmstrip: drawFilmStrip35mm,
  duel: drawHeavenVsAbyss,
  rpgcard: drawGuildRpgCard,
  brutalist: drawNeonBrutalist,
  country_atlas: drawCountryAtlas,
  country_passport: drawCountryPassport,
  country_world: drawCountryWorldSplit,
  country_frontiers: drawCountryFrontiers,
  country_treasures: drawCountryTreasures,
  year_treasures: drawYearTreasures,
  year_timeline: drawYearTimeline,
  cinema_ticket: drawCinemaTicket,
  bluray_steelbook: drawBluraySteelbook,
  cinema_vs_bluray: drawCinemaVsBluray,
  cinema_marquee: drawCinemaMarquee,
  worst_wanted: drawWorstWanted,
  worst_rotten: drawWorstRottenCourt,
  worst_coffin: drawWorstCoffin,
};

export async function exportShareStoryPng({
  templateId = 'holo',
  format = 'story',
  data,
}) {
  const posterUrls = data.allPosterUrls || data.posterUrls || [];
  const flagUrls = data.allFlagUrls || [];
  const selectedCountryFlagUrls = (data.selectedCountryCards || []).map((c) => c.flagUrl || null);
  const selectedCountryPosterUrls = (data.selectedCountryCards || []).map((c) => c.posterUrl || null);
  const selectedYearPosterUrls = (data.selectedYearCards || []).map((y) => y.posterUrl || null);
  const cinemaPosterUrls = (data.cinemaCards || []).map((m) => m.posterUrl || null);
  const blurayPosterUrls = (data.blurayCards || []).map((m) => m.posterUrl || null);
  const selectedMediaPosterUrls = (data.selectedMediaCards || []).map((m) => m.posterUrl || null);

  const [
    loadedImages,
    loadedFlags,
    loadedCountryFlags,
    loadedCountryPosters,
    loadedYearPosters,
    loadedCinemaPosters,
    loadedBlurayPosters,
    loadedMediaPosters,
  ] = await Promise.all([
    Promise.all(posterUrls.map((u) => loadCanvasSafeImage(u))),
    Promise.all(flagUrls.map((u) => loadCanvasSafeImage(u))),
    Promise.all(selectedCountryFlagUrls.map((u) => loadCanvasSafeImage(u))),
    Promise.all(selectedCountryPosterUrls.map((u) => loadCanvasSafeImage(u))),
    Promise.all(selectedYearPosterUrls.map((u) => loadCanvasSafeImage(u))),
    Promise.all(cinemaPosterUrls.map((u) => loadCanvasSafeImage(u))),
    Promise.all(blurayPosterUrls.map((u) => loadCanvasSafeImage(u))),
    Promise.all(selectedMediaPosterUrls.map((u) => loadCanvasSafeImage(u))),
  ]);

  const mediaPosters = {
    cinema: loadedCinemaPosters,
    bluray: loadedBlurayPosters,
    mixed: loadedMediaPosters,
  };

  const canvas = document.createElement('canvas');
  const W = 1080;
  const H = format === 'feed' ? 1350 : 1920;
  canvas.width = W;
  canvas.height = H;

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D indisponível neste navegador.');

  const renderer = TEMPLATE_RENDERERS[templateId] || drawHoloEclectic;

  if (format === 'feed') {
    const offscreen = document.createElement('canvas');
    offscreen.width = 1080;
    offscreen.height = 1920;
    const octx = offscreen.getContext('2d');
    if (octx) {
      renderer(
        octx,
        data,
        loadedImages,
        loadedFlags,
        loadedCountryFlags,
        loadedCountryPosters,
        loadedYearPosters,
        mediaPosters
      );
      ctx.fillStyle = '#09090b';
      ctx.fillRect(0, 0, W, H);
      const scale = H / 1920;
      const dw = 1080 * scale;
      const dx = (W - dw) / 2;
      ctx.drawImage(offscreen, dx, 0, dw, H);
    }
  } else {
    renderer(
      ctx,
      data,
      loadedImages,
      loadedFlags,
      loadedCountryFlags,
      loadedCountryPosters,
      loadedYearPosters,
      mediaPosters
    );
  }

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error('Falha ao gerar imagem PNG.'));
        return;
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `cineguild-retro-${data.year}-${templateId}-${format}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      resolve(true);
    }, 'image/png');
  });
}
