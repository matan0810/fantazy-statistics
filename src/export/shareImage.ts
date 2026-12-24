import {
  BODY,
  drawMedal,
  FAINT,
  fontsReady,
  GOLD,
  IVORY,
  LABEL,
  LINE,
  loadImage,
  METAL,
  MUTED,
  sheet,
  SITE,
  TITLE,
  toPng,
} from './canvas';

/**
 * Draws a ranked table as a PNG "share card" on a canvas.
 * The site's look in miniature: warm black, a single gold hairline frame, the title
 * over a short gold rule, rows divided by hairlines, metal rank rings and each player's
 * medal. Right to left for Hebrew, left to right for English.
 */

export interface ImageRow {
  rank: number | null;
  name: string;
  color: string;
  /** The player's medal picture; without one their colour is shown as a dot. */
  medal: string | undefined;
  sub: string;
  value: number | null;
  valueLabel: string;
  /** Small line under the value, such as the gap to first. */
  note: string | null;
  /** Bar length relative to the leader, 0–1. */
  ratio: number | null;
}

export interface ImageSpec {
  eyebrow: string;
  title: string;
  subtitle: string;
  accent: string;
  rows: ImageRow[];
  footer: string;
  rtl: boolean;
}

const W = 1080;
const PAD = 96;
const ROW = 112;
/** Where a row's text starts, after the rank and the medal. */
const TEXT = 164;
const HEAD = 380;
const FOOT = 150;

export async function renderImage(spec: ImageSpec): Promise<Blob> {
  const [medals] = await Promise.all([
    Promise.all(spec.rows.map((r) => loadImage(r.medal))),
    fontsReady(),
  ]);
  const H = HEAD + spec.rows.length * ROW + FOOT;
  const { canvas, ctx, text, fit } = sheet(W, H, spec.rtl);

  // `at(n)` is n pixels from the start edge of the reading direction.
  const at = (n: number) => (spec.rtl ? W - n : n);
  const startAlign: CanvasTextAlign = spec.rtl ? 'right' : 'left';
  const endAlign: CanvasTextAlign = spec.rtl ? 'left' : 'right';
  const hairline = (y: number, color = LINE) => {
    ctx.fillStyle = color;
    ctx.fillRect(PAD, y, W - PAD * 2, 1);
  };

  // header
  text(spec.eyebrow, W / 2, PAD + 40, `26px ${LABEL}`, GOLD, 'center', W - PAD * 2);
  const titleFont = fit(spec.title, 84, TITLE, W - PAD * 2);
  text(spec.title, W / 2, PAD + 150, titleFont, IVORY, 'center');
  ctx.fillStyle = GOLD;
  ctx.fillRect(W / 2 - 32, PAD + 190, 64, 1.5);
  text(spec.subtitle, W / 2, PAD + 242, `30px ${BODY}`, MUTED, 'center', W - PAD * 2);

  hairline(HEAD - 1, '#35322c');
  const top = spec.rows.reduce((m, r) => Math.max(m, r.value ?? 0), 0);
  spec.rows.forEach((row, i) => {
    const y = HEAD + i * ROW;
    const metal = row.rank !== null ? METAL[row.rank] : undefined;

    // rank: a numeral in a ring, metal for the podium
    const cx = at(PAD + 26);
    const cy = y + ROW / 2;
    ctx.beginPath();
    ctx.arc(cx, cy, 24, 0, Math.PI * 2);
    ctx.strokeStyle = metal ?? '#35322c';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    text(String(row.rank ?? '?'), cx, cy + 10, `30px ${LABEL}`, metal ?? FAINT, 'center');

    // the player's medal, name and sub line
    const medal = medals[i];
    if (medal) drawMedal(ctx, medal, row.color, at(PAD + 108), cy, 72);
    else {
      ctx.beginPath();
      ctx.arc(at(PAD + 108), cy, 8, 0, Math.PI * 2);
      ctx.fillStyle = row.color;
      ctx.fill();
    }
    const nameMax = W - PAD * 2 - TEXT - 240;
    text(
      row.name,
      at(PAD + TEXT),
      y + (row.sub ? 52 : 68),
      `44px ${LABEL}`,
      IVORY,
      startAlign,
      nameMax,
    );
    if (row.sub) text(row.sub, at(PAD + TEXT), y + 88, `25px ${BODY}`, MUTED, startAlign, nameMax);

    // value at the end edge
    const vx = at(W - PAD);
    // the note is a signed number: isolate it so a minus sign stays in front in Hebrew
    const label = row.note ? `${row.valueLabel} · ⁦${row.note}⁩` : row.valueLabel;
    const value = row.value === null ? '—' : String(row.value);
    text(value, vx, y + (label ? 56 : 72), `48px ${LABEL}`, metal ?? IVORY, endAlign);
    if (label) text(label, vx, y + 90, `24px ${BODY}`, FAINT, endAlign);

    if (row.ratio !== null && top > 0) {
      const track = W - PAD * 2 - TEXT - 240;
      const len = track * Math.max(0.02, Math.min(1, row.ratio));
      ctx.fillStyle = row.color;
      ctx.globalAlpha = 0.7;
      ctx.fillRect(spec.rtl ? at(PAD + TEXT) - len : PAD + TEXT, y + ROW - 2, len, 1);
      ctx.globalAlpha = 1;
    }
    hairline(y + ROW - 1);
  });

  text(spec.footer, at(PAD), H - FOOT + 84, `34px ${TITLE}`, GOLD, startAlign);
  text(SITE, at(W - PAD), H - FOOT + 82, `22px ${BODY}`, FAINT, endAlign);

  return toPng(canvas);
}
