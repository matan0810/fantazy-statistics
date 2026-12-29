/** The longest side a screenshot is kept at: its text stays easy to read. */
const LONG_SIDE = 1800;
/** What the server takes (worker/src/pictures.ts), with room to spare. */
const MAX_BYTES = 480_000;

const jpeg = (canvas: HTMLCanvasElement, quality: number) =>
  new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/jpeg', quality));

/** The picture anew, no longer than `side`. */
function drawn(picture: ImageBitmap, side: number): HTMLCanvasElement {
  const scale = Math.min(1, side / Math.max(picture.width, picture.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(picture.width * scale));
  canvas.height = Math.max(1, Math.round(picture.height * scale));
  canvas.getContext('2d')?.drawImage(picture, 0, 0, canvas.width, canvas.height);
  return canvas;
}

/**
 * A picture from the phone, small enough to keep: base64 of a JPEG. It is drawn anew, so
 * nothing else in the file (the place, the device, the time) goes with it.
 */
export async function shrink(file: Blob): Promise<string> {
  const picture = await createImageBitmap(file);
  try {
    for (const side of [LONG_SIDE, 1400, 1000]) {
      const canvas = drawn(picture, side);
      for (const quality of [0.85, 0.7, 0.55]) {
        const blob = await jpeg(canvas, quality);
        if (blob && blob.size <= MAX_BYTES) return base64(new Uint8Array(await blob.arrayBuffer()));
      }
    }
  } finally {
    picture.close();
  }
  throw new Error('The picture could not be made small enough');
}

function base64(bytes: Uint8Array): string {
  let binary = '';
  // In pieces: a call takes only so many arguments.
  for (let i = 0; i < bytes.length; i += 8192)
    binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(binary);
}
