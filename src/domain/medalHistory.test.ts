import { describe, expect, it } from 'vitest';
import { league } from './league';
import { medalHistory } from './medalHistory';
import { medalTable } from './career';

const FILTER = new Set(['ucl', 'world-cup', 'euro'] as const);
const line = (row: ReturnType<typeof medalTable>[number]) =>
  [row.player.id, row.titles, row.seconds, row.thirds, row.appearances].join();

describe('the medal table through the years', () => {
  const frames = medalHistory(league, FILTER);

  it('has a frame for every season counted, in the order they ended', () => {
    expect(frames).toHaveLength(
      league.seasons.filter((s) => s.competition !== 'ligat-haal').length,
    );
    const years = frames.map((f) => f.season.year);
    expect(years).toEqual([...years].sort((a, b) => a - b));
  });

  it("ends in today's table", () => {
    expect(frames.at(-1)?.rows.map(line)).toEqual(medalTable(league, FILTER).map(line));
  });

  it('adds one title a season, to its champion', () => {
    const titles = (rows: { titles: number }[]) => rows.reduce((sum, r) => sum + r.titles, 0);
    frames.forEach((frame, i) => {
      expect(titles(frame.rows)).toBe(i + 1);
      const before = frames[i - 1]?.rows.find((r) => r.player.id === frame.champion?.player.id);
      const after = frame.rows.find((r) => r.player.id === frame.champion?.player.id);
      expect(after?.titles).toBe((before?.titles ?? 0) + 1);
    });
  });

  it('keeps those yet to play at the end', () => {
    for (const { rows } of frames) {
      const playing = rows.map((r) => r.appearances > 0);
      expect(playing).toEqual([...playing].sort((a, b) => Number(b) - Number(a)));
    }
  });
});
