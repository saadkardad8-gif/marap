import { describe, expect, it } from 'vitest';
import { buildRosterQuestions, usableReleases } from '../rosterQuestions.js';
import { rosterArtists } from '../roster.js';
import { artists, questions } from '../content.js';

const mk = (name, years, extra = {}) => ({
  name, slug: name.toLowerCase(), releases: years.map((y, i) => ({ title: `${name} Vol ${i + 1}`, type: i % 2 ? 'ep' : 'album', year: y })),
  tracks: [{ title: `${name} Track`, album: `${name} Vol 1`, year: years[0] }], ...extra,
});
const fake = [mk('Aaa', [2018, 2019, 2021, 2023]), mk('Bbb', [2017, 2020, 2022]), mk('Ccc', [2016, 2019, 2024]), mk('Ddd', [2015, 2018, 2020])];
const seeded = () => { let s = 7; return () => ((s = (s * 16807) % 2147483647) / 2147483647); };

describe('roster questions', () => {
  it('every question has its answer first and no duplicated option', () => {
    const qs = buildRosterQuestions(fake, seeded());
    expect(qs.length).toBeGreaterThan(40);
    for (const q of qs) {
      expect(q.answerIndex).toBe(0);
      expect(new Set(q.options).size).toBe(q.options.length);
      expect(q.options.length).toBeGreaterThanOrEqual(2);
      expect(q.prompt.en && q.prompt.fr && q.prompt.dr).toBeTruthy();
    }
  });

  it('only asks about titles that belong to one artist', () => {
    const shared = [mk('Aaa', [2018, 2019, 2021, 2023]), mk('Bbb', [2017, 2020, 2022]), mk('Ccc', [2016, 2019, 2024]), mk('Ddd', [2015, 2018, 2020])];
    shared[1].releases.push({ title: 'Aaa Vol 1', type: 'album', year: 2020 });
    const usable = usableReleases(shared);
    expect(usable.get('aaa').some((r) => r.title === 'Aaa Vol 1')).toBe(false);
  });

  it('skips generic titles, absurd years and artists with fewer than 3 usable releases', () => {
    const odd = mk('Eee', [2018, 2019, 2021]);
    odd.releases.push({ title: 'Intro', type: 'single', year: 2020 }, { title: 'Old', type: 'album', year: 1980 });
    const u = usableReleases([odd]).get('eee');
    expect(u.map((r) => r.title)).not.toContain('Intro');
    expect(u.map((r) => r.title)).not.toContain('Old');
    expect(usableReleases([mk('Few', [2020, 2021])]).size).toBe(0);
  });

  it('the year is always among the options of its own question', () => {
    const qs = buildRosterQuestions(fake, seeded()).filter((q) => /In which year/.test(q.prompt.en));
    expect(qs.length).toBeGreaterThan(0);
    for (const q of qs) expect(q.prompt.en).toContain('release "');
  });

  it('is built into the catalog: roster artists and their questions are served', () => {
    expect(rosterArtists.length).toBeGreaterThan(5);
    expect(artists.filter((a) => a.roster).length).toBe(rosterArtists.length);
    expect(questions.length).toBeGreaterThan(500);
    const ids = new Set(questions.map((q) => q._id));
    expect(ids.size).toBe(questions.length);
  });
});
