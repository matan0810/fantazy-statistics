import {
  BODY,
  drawMedal,
  FAINT,
  fontsReady,
  GOLD,
  IVORY,
  LABEL,
  loadImage,
  METAL,
  MUTED,
  sheet,
  SITE,
  TITLE,
} from './canvas';

/** A player's card to send around: their medal, their trophies and the record they hold. */
export interface BragSpec {
  brand: string;
  name: string;
  color: string;
  medal: string | undefined;
  /** The trophies won, or the place medals of a player with no title. */
  pictures: string[];
  /** Said instead of pictures by a player who has none yet. */
  waiting: string;
  /** Three figures; `place` gives one its metal. */
  counts: { place: 1 | 2 | 3 | null; value: number; label: string }[];
  record: { label: string; value: string } | null;
  tagline: string;
  rtl: boolean;
}

export const BRAG = { width: 1080, height: 1350 };
const { width: W, height: H } = BRAG;
const MID = W / 2;
const ROOM = W - 160;
/** The strip the trophies stand in. */
const SHELF = { top: 636, height: 300 };
const PER_ROW = 6;

/** Draws the pictures in the middle of the strip, as large as they fit: many take two rows. */
function drawShelf(ctx: CanvasRenderingContext2D, pictures: HTMLImageElement[]) {
  const rows = pictures.length > PER_ROW ? 2 : 1;
  const inRow = Math.ceil(pictures.length / rows);
  const step = Math.min(200, ROOM / inRow);
  const height = Math.min(SHELF.height / rows, step * 1.45, 260);
  const top = SHELF.top + (SHELF.height - height * rows) / 2;
  // The pictures are mostly black at their sides, so they may overlap a little.
  ctx.globalCompositeOperation = 'lighten';
  pictures.forEach((picture, i) => {
    const row = Math.floor(i / inRow);
    const count = Math.min(inRow, pictures.length - row * inRow);
    const width = (height * picture.naturalWidth) / picture.naturalHeight;
    const x = MID + ((i % inRow) - (count - 1) / 2) * step - width / 2;
    ctx.drawImage(picture, x, top + row * height, width, height);
  });
  ctx.globalCompositeOperation = 'source-over';
}

export async function drawBragCard(spec: BragSpec): Promise<HTMLCanvasElement> {
  const [medal, pictures] = await Promise.all([
    loadImage(spec.medal),
    Promise.all(spec.pictures.map(loadImage)),
    fontsReady(),
  ]);
  const { canvas, ctx, text, fit } = sheet(W, H, spec.rtl);
  ctx.imageSmoothingQuality = 'high';

  text(spec.brand, MID, 112, `40px ${TITLE}`, GOLD, 'center');
  if (medal) drawMedal(ctx, medal, spec.color, MID, 285, 270);
  else {
    ctx.beginPath();
    ctx.arc(MID, 285, 130, 0, Math.PI * 2);
    ctx.strokeStyle = spec.color;
    ctx.lineWidth = 2;
    ctx.stroke();
    text(spec.name.charAt(0), MID, 330, `140px ${LABEL}`, IVORY, 'center');
  }
  text(spec.name, MID, 556, fit(spec.name, 150, TITLE, ROOM), IVORY, 'center');

  const shown = pictures.filter((p) => p !== null);
  if (shown.length) drawShelf(ctx, shown);
  else
    text(
      spec.waiting,
      MID,
      SHELF.top + SHELF.height / 2 + 14,
      fit(spec.waiting, 44, BODY, ROOM),
      MUTED,
      'center',
    );

  // The first count stands where reading starts.
  spec.counts.forEach((count, i) => {
    const x = MID + (spec.rtl ? 1 - i : i - 1) * 270;
    const metal = (count.place && METAL[count.place]) || IVORY;
    text(String(count.value), x, 1012, `84px ${LABEL}`, metal, 'center');
    text(count.label, x, 1052, `28px ${BODY}`, MUTED, 'center', 250);
  });

  if (spec.record) {
    ctx.fillStyle = GOLD;
    ctx.fillRect(MID - 32, 1084, 64, 1.5);
    const { label, value } = spec.record;
    text(label, MID, 1144, fit(label, 50, LABEL, ROOM), GOLD, 'center');
    text(value, MID, 1186, fit(value, 30, BODY, ROOM), MUTED, 'center');
  }

  text(spec.tagline, MID, 1252, fit(spec.tagline, 34, LABEL, ROOM), IVORY, 'center');
  text(SITE, MID, 1290, `22px ${BODY}`, FAINT, 'center');
  return canvas;
}
