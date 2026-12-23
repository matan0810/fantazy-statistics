import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Player } from '../../../shared/types';
import { BRAG, drawBragCard } from '../../export/bragCard';
import { canShareFiles, downloadBlob, fileName, shareFile } from '../../export/download';
import { toPng } from '../../export/canvas';
import { useI18n } from '../../i18n/context';
import { useLeague } from '../../league';
import { Button } from '../../ui/Button';
import { Dialog } from '../../ui/Dialog';
import { DownloadIcon, ShareIcon } from '../../ui/icons';
import { Toast } from '../../ui/Toast';
import styles from './BragCard.module.css';
import { bragSpec } from './bragSpec';

/** The button that opens a player's card, and the card itself: a picture to send or keep. */
export function BragCard({ player }: { player: Player }) {
  const { t, name, language } = useI18n();
  const league = useLeague();
  const [open, setOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const clear = useCallback(() => setToast(null), []);
  const title = t.bragOf(name(player));
  const spec = useMemo(
    () => (open ? bragSpec(league, player, t, name, language) : null),
    [open, league, player, t, name, language],
  );
  const drawn = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!spec) return;
    let current = true;
    drawBragCard(spec).then(
      (card) => {
        if (!current) return;
        drawn.current?.getContext('2d')?.drawImage(card, 0, 0);
        setReady(true);
      },
      () => current && setToast(t.downloadFailed),
    );
    return () => {
      current = false;
    };
  }, [spec, t]);

  const send = async (share: boolean) => {
    if (!drawn.current) return;
    try {
      const blob = await toPng(drawn.current);
      const file = fileName(`${t.brand} ${name(player)}`, 'png');
      if (share && (await shareFile(blob, file, title))) return;
      downloadBlob(blob, file);
      setToast(t.downloaded);
    } catch {
      setToast(t.downloadFailed);
    }
  };
  const close = () => {
    setOpen(false);
    setReady(false);
  };

  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <ShareIcon />
        {t.brag}
      </Button>
      <Dialog open={open} title={title} onClose={close}>
        <canvas
          ref={drawn}
          className={styles.card}
          width={BRAG.width}
          height={BRAG.height}
          data-ready={ready ? '' : undefined}
          role="img"
          aria-label={title}
        />
        <div className={styles.actions}>
          {canShareFiles() && (
            <Button variant="primary" disabled={!ready} onClick={() => void send(true)}>
              <ShareIcon />
              {t.share}
            </Button>
          )}
          <Button disabled={!ready} onClick={() => void send(false)}>
            <DownloadIcon />
            {t.download}
          </Button>
        </div>
      </Dialog>
      <Toast message={toast} onDone={clear} />
    </>
  );
}
