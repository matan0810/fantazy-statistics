import { useCallback, useState } from 'react';
import { canShareFiles, downloadBlob, fileName, shareFile, sheetsBlob } from '../export/download';
import type { Sheet } from '../export/xlsx';
import { renderImage, type ImageSpec } from '../export/shareImage';
import { useI18n } from '../i18n/context';
import { Button } from '../ui/Button';
import { ImageIcon, ShareIcon, TableIcon } from '../ui/icons';
import { Menu, type MenuItem } from '../ui/Menu';
import { Toast } from '../ui/Toast';

interface Props {
  /** Used for file names and the share title. */
  title: string;
  image: () => ImageSpec;
  sheet: () => Sheet;
}

/** A table's one button: send it as a picture, or save it as a picture or a spreadsheet. */
export function ShareMenu({ title, image, sheet }: Props) {
  const { t } = useI18n();
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const clearToast = useCallback(() => setToast(null), []);

  const withImage = async (act: (blob: Blob, file: string) => Promise<void> | void) => {
    setBusy(true);
    try {
      await act(await renderImage(image()), fileName(title, 'png'));
    } catch {
      setToast(t.downloadFailed);
    } finally {
      setBusy(false);
    }
  };

  const items: MenuItem[] = [
    ...(canShareFiles()
      ? [
          {
            key: 'share',
            label: t.send,
            hint: t.sendHint,
            icon: <ShareIcon />,
            onSelect: () =>
              void withImage(async (blob, file) => {
                if (!(await shareFile(blob, file, title))) downloadBlob(blob, file);
              }),
          },
        ]
      : []),
    {
      key: 'png',
      label: t.downloadPng,
      hint: t.downloadPngHint,
      icon: <ImageIcon />,
      onSelect: () =>
        void withImage((blob, file) => {
          downloadBlob(blob, file);
          setToast(t.downloaded);
        }),
    },
    {
      key: 'sheet',
      label: t.downloadSheet,
      hint: t.downloadSheetHint,
      icon: <TableIcon />,
      onSelect: () => {
        downloadBlob(sheetsBlob([sheet()], t.dir === 'rtl'), fileName(title, 'xlsx'));
        setToast(t.downloaded);
      },
    },
  ];

  return (
    <>
      <Menu
        label={t.share}
        items={items}
        trigger={(props) => (
          <Button {...props} disabled={busy}>
            <ShareIcon />
            {t.share}
          </Button>
        )}
      />
      <Toast message={toast} onDone={clearToast} />
    </>
  );
}
