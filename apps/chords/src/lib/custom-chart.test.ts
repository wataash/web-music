// SPDX-FileCopyrightText: Copyright (c) 2026 Wataru Ashihara <wataash0607@gmail.com>
// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from 'vitest';
import { createCustomChart, exportCustomChartText, CHORD_NOTATION_GROUPS, refreshCustomChart } from './custom-chart';
import { customChartHeaders, setCustomChartHeader } from './custom-chart-parser';
import { resolveIreal } from './ireal-layout';
import { describeChord } from './chords';
import { exportIrealLink } from './chord-export';
import { extractIrealPlaylist } from '@web-music/ireal';
import { QUALITY_INTERVALS } from '@web-music/ireal/intervals';
import { chordLyric, setImportedMetadata } from './chord-metadata';

const blues = 'A7 D7 A7 A7\nD7 D7 A7 A7\nE7 D7 A7 A7';
describe('custom charts', () => {
  it('documents every supported quality and only advertises usable spellings', () => {
    const symbols = CHORD_NOTATION_GROUPS.flatMap(group => group.symbols);
    expect(new Set(symbols).size).toBe(symbols.length);
    for (const quality of QUALITY_INTERVALS.keys()) expect(symbols).toContain('A' + quality);
    for (const symbol of ['A△7', 'Aø7', 'Adim', 'Aaug', 'A7sus4', 'AmM7(13)', 'Amaj13#11']) expect(symbols).toContain(symbol);
    for (const symbol of symbols) {
      const song = createCustomChart(symbol + '/C#', '', 'A');
      expect(describeChord(song.chords[0], 'A', 'C').tones.length).toBeGreaterThan(0);
    }
  });
  it.each([
    ['A△7', 'A^7'], ['AΔ7', 'A^7'], ['Aø7', 'Ah7'], ['Aø', 'Ah7'], ['Aø9', 'Ah9'],
    ['Adim', 'Ao'], ['Aaug', 'A+'], ['A7sus4', 'A7sus'],
    ['Amaj7', 'A^7'], ['Amaj13', 'A^13'], ['AM13#11', 'Amaj13#11'],
    ['Am13', 'Amin13'], ['Am7b6', 'Amin7b6'], ['Am9b6', 'Amin9b6'],
    ['Amin7', 'A-7'], ['Amin/C#', 'A-/C#'], ['B♭△7/F', 'Bb^7/F'],
  ])('resolves %s to %s with the same tones after transposition', (input, expected) => {
    const song = createCustomChart(input, '', 'A');
    expect(song.chords).toEqual([expected]);
    expect(describeChord(song.chords[0], 'A', 'C')).toEqual(describeChord(expected, 'A', 'C'));
    expect(song.customText).toBe(input);
  });
  it('keeps the twelve bars in three rows with selectable practice occurrences', () => {
    const song = createCustomChart(blues, 'Blues', 'A');
    const { rows, events } = resolveIreal(song.metadata.score.blocks);
    expect(rows).toHaveLength(3);
    expect(rows.map(row => row.items.filter(item => item.token.kind === 'chord').map(item => item.column))).toEqual([[0, 4, 8, 12], [0, 4, 8, 12], [0, 4, 8, 12]]);
    expect(events.map(event => song.chords[event.chordIndex])).toEqual(blues.split(/\s+/));
    expect(describeChord(song.chords[0], 'A', 'C').symbol).toBe('C7');
  });
  it('supports explicit measures, multiple chords, unicode spaces and uneven row lengths', () => {
    const song = createCustomChart(' | Dm7　G7 | Cmaj7 |\r\n\nF♯m7/C♯ N.C. A7', '', 'C');
    expect(song.chords).toEqual(['D-7', 'G7', 'C^7', 'F#-7/C#', 'N.C.', 'A7']);
    const { rows, events } = resolveIreal(song.metadata.score.blocks);
    expect(rows).toHaveLength(2);
    expect(events).toHaveLength(6);
    expect(rows[0].items.filter(item => item.token.kind === 'bar').map(item => item.column)).toEqual([0, 8, 16]);
    expect(song.title).toBe('Untitled');
  });
  it('draws lyrics and free-form annotations after their chords', () => {
    const song = createCustomChart('| C {きらきら ひかる} <quietly, with space> | G {お空の 星よ} |', '', 'C');
    const comments = song.metadata.score.blocks.flat().filter(token => token.kind === 'comment');
    expect(comments.map(token => ({ text: token.text, name: token.name }))).toEqual([
      { text: 'きらきら ひかる', name: 'lyrics' },
      { text: 'quietly, with space', name: undefined },
      { text: 'お空の 星よ', name: 'lyrics' },
    ]);
    expect(song.metadata.annotations).toEqual([{ chordIndex: 0, comments: ['quietly, with space'] }]);
    expect(resolveIreal(song.metadata.score.blocks).events.map(event => event.comments)).toEqual([['quietly, with space'], []]);
    setImportedMetadata([song]);
    expect(chordLyric(song.id, 0)).toBe('きらきら ひかる');
    expect(chordLyric(song.id, 1)).toBe('お空の 星よ');
  });
  it('preserves editable source and identity while replacing content', () => {
    const original = createCustomChart(blues, 'Blues', 'A');
    const edited = createCustomChart('Dm7 G7', 'Exercise', 'C', original.id);
    expect(edited.id).toBe(original.id);
    expect(edited.customText).toBe('Dm7 G7');
    expect(edited.chords).toEqual(['D-7', 'G7']);
    expect(extractIrealPlaylist(exportIrealLink([edited])).songs[0].chords).toEqual(['Dm7', 'G7']);
  });
  it.each(['', 'A7 | | D7', 'A7 nonsense', '{lyrics} A7', '| {lyrics} A7 |', 'Cwat', 'Amaj123', 'Aø13', 'Adimwat', 'A7sus44', 'C '.repeat(17)])('rejects invalid input: %s', input => {
    expect(() => createCustomChart(input, '', 'C')).toThrow();
  });
});

describe('iReal editor compatibility', () => {
  it.each([
    ['A^ Ah A11 A7b5 A7b13', ['A^7', 'Ah7', 'A9sus', 'A7#11', 'A7#5']],
    ['Am+5 A-+5 A-^ Am^', ['A-#5', 'A-#5', 'A-^7', 'A-^7']],
    ['A-add2 A-add9 Amadd2 Amadd9', ['A-add2', 'A-add2', 'A-add2', 'A-add2']],
    ['A^+ A^#5 A^b5 A^#11 Ao^', ['A^7#5', 'A^7#5', 'A^7b5', 'A^7#11', 'Ao^7']],
    ['Aadd6 Aadd9 A7+ A+7 Aalt', ['A6', 'Aadd2', 'A7#5', 'A7#5', 'A7alt']],
    ['A7b9#5 A7b9b5 A7#9b5 A9+ A+9 A9b5', ['A7b9b13', 'A7b9#11', 'A7#9#11', 'A9#5', 'A9#5', 'A9#11']],
    ['A2 Asus Asus7 A7b9sus A7b13sus A7susb13', ['Asus2', 'Asus4', 'A7sus', 'A7susb9', 'A7susb9b13', 'A7susb9b13']],
    ['Amin13 Amaj13#11 Amaj7b5 Amin7b6 Amin9b6', ['Amin13', 'Amaj13#11', 'A^7b5', 'Amin7b6', 'Amin9b6']],
  ])('normalizes the official shorthands %s', (input, expected) => {
    expect(createCustomChart(input, '', 'A').chords).toEqual(expected);
  });
  it.each([
    ['A^', ['A', 'C#', 'E', 'G#']],
    ['Ah', ['A', 'C', 'Eb', 'G']],
    ['A11', ['A', 'D', 'E', 'G', 'B']],
    ['A7b5', ['A', 'C#', 'E', 'G', 'D#']],
    ['A7b13', ['A', 'C#', 'E#', 'G']],
    ['A7b13sus', ['A', 'D', 'E', 'G', 'Bb', 'F']],
    ['A-add9', ['A', 'C', 'E', 'B']],
  ])('uses iReal harmony for %s', (input, notes) => {
    const song = createCustomChart(input + '/C#', '', 'A');
    const chord = describeChord(song.chords[0], 'A', 'A');
    expect(chord.tones.map(tone => tone.note)).toEqual(notes);
    expect(chord.bass?.note).toBe('C#');
    expect(describeChord(song.chords[0], 'A', 'B').tones.map(tone => tone.pitchClass))
      .toEqual(chord.tones.map(tone => (tone.pitchClass + 2) % 12));
  });
  it('accepts n as no chord without inventing a root or a slash bass', () => {
    expect(createCustomChart('A7 n N.C.', '', 'A').chords).toEqual(['A7', 'N.C.', 'N.C.']);
    expect(() => createCustomChart('n/C#', '', 'A')).toThrow();
  });
  it('refreshes old custom charts from source without changing their identity or import order', () => {
    const stored = { ...createCustomChart('A^ Ah A11', 'Saved', 'A', 'custom-old'),
      chords: ['A^', 'Ah', 'A11'], importedAt: 123 };
    const updated = refreshCustomChart(stored);
    expect(updated.chords).toEqual(['A^7', 'Ah7', 'A9sus']);
    expect(updated.id).toBe('custom-old');
    expect(updated.importedAt).toBe(123);
    expect(updated.customText).toBe('A^ Ah A11');
    expect(resolveIreal(updated.metadata.score.blocks).events).toHaveLength(3);
    const imported = { ...stored, customText: undefined };
    expect(refreshCustomChart(imported)).toBe(imported);
  });
});

describe('chart notation', () => {
  const blues = `title: Example Blues
key: C
style: Medium Swing
tempo: 120

[Aメロ] 4/4
|: C7 | F7 | C7 % | C7 |
| F7 | F7 | C7 | C7 |
| G7 | F7 | 1. C7 | G7 :|
| 2. C7 <Fine> | G7 |]

[Bメロ]
| Dm7 (Db7) G7 | C^7 | %% | | NC | coda Em7 A7 |`;
  it('compiles bars, repeats, endings, sections, comments and alternates to iReal notation', () => {
    const song = createCustomChart(blues, 'Ignored', 'A', 'custom-blues');
    expect(song.title).toBe('Example Blues');
    expect(song.originalKey).toBe('C');
    expect(song.metadata.score.fields).toEqual([
      { label: 'Title', value: 'Example Blues' }, { label: 'Style', value: 'Medium Swing' }, { label: 'Original key', value: 'C' }, { label: 'Tempo (BPM)', value: '120' },
    ]);
    const raw = song.metadata.score.blocks.flat().map(token => token.raw).join('');
    expect(raw).toBe('*A{T44C7  |F7   |C7 x  |C7   |F7   |F7   |C7   |C7   |G7   |F7   |N1C7   |G7   }N2C7       <Fine>|G7       ZY*B|D-7(Db7)G7 |C^7 |r  |  |n |QE-7 A7 |');
    expect(song.chords).toEqual(['C7', 'F7', 'C7', 'C7', 'F7', 'F7', 'C7', 'C7', 'G7', 'F7', 'C7', 'G7', 'C7', 'G7', 'D-7', 'Db7', 'G7', 'C^7', 'N.C.', 'E-7', 'A7']);
    expect(song.metadata.annotations).toEqual([
      { chordIndex: 0, section: 'Aメロ', comments: [] }, { chordIndex: 12, comments: ['Fine'] }, { chordIndex: 14, section: 'Bメロ', comments: [] },
    ]);
    const { rows, events } = resolveIreal(song.metadata.score.blocks);
    expect(rows).toHaveLength(5);
    expect(rows[2].endings.map(ending => ending.label)).toEqual(['1']);
    // Practice plays the repeat signs: % repeats C7, %% repeats the two bars before it.
    expect(events.map(event => song.chords[event.chordIndex]).slice(15)).toEqual(['D-7', 'Db7', 'G7', 'C^7', 'D-7', 'G7', 'C^7', 'N.C.', 'E-7', 'A7']);
    expect(events.filter(event => event.section === 'Bメロ')).toHaveLength(10);
    // The compiled chart goes out as an iReal link and comes back the same.
    const link = exportIrealLink([song]);
    const imported = extractIrealPlaylist(link).songs[0];
    expect(imported.title).toBe('Example Blues');
    expect(imported.score.blocks.flat().map(token => token.raw).join('')).toBe(raw);
  });
  it('reads a minor key and a section on its own line', () => {
    const song = createCustomChart('key: F#m\n[Intro]\nF#m7 B7', '', 'C');
    expect(song.originalKey).toBe('F#');
    expect(song.metadata.score.fields).toContainEqual({ label: 'Original key', value: 'F#-' });
    expect(song.metadata.score.blocks.flat().map(token => token.raw).join('')).toBe('*i[F#-7       |B7       |');
  });
  it('keeps a section name that has no iReal rehearsal letter', () => {
    const song = createCustomChart('[サビ]\nC G', '', 'C');
    const section = song.metadata.score.blocks.flat().find(token => token.kind === 'section');
    expect(section).toMatchObject({ raw: '*A', text: 'サビ' });
    expect(song.metadata.annotations).toContainEqual({ chordIndex: 0, section: 'サビ', comments: [] });
  });
  it('keeps ASCII arrows in lyrics and transposable key changes', () => {
    const text = `key: Bb
[A]
| C7 {left -> right} | F7 |

key: C
[B]
| D-7 G7 | C^7 | A-7 |`;
    const song = createCustomChart(text, '', 'C');
    expect(song.originalKey).toBe('Bb');
    expect(song.chordKeys).toEqual(['Bb', 'Bb', 'C', 'C', 'C', 'C']);
    expect(song.metadata.score.blocks.flat()).toContainEqual(expect.objectContaining({ kind: 'comment', name: 'lyrics', text: 'left -> right' }));
    expect(song.metadata.score.blocks.flat()).toContainEqual(expect.objectContaining({ kind: 'comment', name: 'key-change', text: 'C' }));
    expect(song.metadata.score.blocks.flat().map(token => token.raw).join('')).toContain('<left → right>');
    expect(resolveIreal(song.metadata.score.blocks).events.every(event => !event.comments.some(comment => comment.startsWith('Key:')))).toBe(true);
  });
  it('keeps ASCII arrows in free-form annotations', () => {
    const song = createCustomChart('| C <repeat D/F# -> G> |', '', 'C');
    expect(song.metadata.annotations).toEqual([{ chordIndex: 0, comments: ['repeat D/F# -> G'] }]);
    expect(song.metadata.score.blocks.flat()).toContainEqual(expect.objectContaining({ kind: 'comment', text: 'repeat D/F# -> G' }));
    const raw = song.metadata.score.blocks.flat().map(token => token.raw).join('');
    expect(raw).toContain('<repeat D/F# → G>');
    expect(raw).not.toContain('->');
  });
  it.each(['| A7 | | D7 |', '| A7 | wrong |', '[A] 4/4 | A7 | 3. D7 x |'])('rejects %s', input => {
    expect(() => createCustomChart(input, '', 'C')).toThrow();
  });
});

describe('chart notation errors', () => {
  it('treats inherited object names as unknown chart input', () => {
    const source = 'constructor: Study\nC';
    expect(customChartHeaders(source)).toEqual([]);
    expect(() => createCustomChart(source, '', 'C')).toThrow('Line 1, bar 1: unrecognized chord “constructor:”.');
    for (const word of ['constructor', '__proto__']) {
      expect(() => createCustomChart('C ' + word, '', 'C')).toThrow(`Line 1, bar 2: unrecognized chord “${word}”.`);
    }
  });
  it.each([
    ['A7 wrong', 'Line 1, bar 2'], ['| A7 | wrong |', 'Line 1, bar 2'], ['A7 | wrong', 'Line 1, bar 2'], ['| wrong', 'Line 1, bar 1'], ['\n[A]\n| A7 | D7 | wrong', 'Line 3, bar 3'],
    ['[A] 4/4 | wrong |', 'Line 1, bar 1'],
    ['title: Study\n[A] 4/4 |: C | wrong :|', 'Line 2, bar 2'],
    ['[A] C | wrong', 'Line 1, bar 2'],
    ['C G (wrong)', 'Line 1, bar 2'],
  ])('names the bar of %s', (input, where) => {
    expect(() => createCustomChart(input, '', 'C')).toThrow(where);
  });
});

it('updates only leading metadata headers while preserving modulations and incomplete music', () => {
  const source = ' TITLE : Old\r\ntitle: Latest\r\nkey: Am\r\n\r\n[A]\r\nAm {unfinished\r\nkey: D\r\nD7';
  expect(customChartHeaders(source).map(({ name, value }) => [name, value])).toEqual([
    ['title', 'Old'], ['title', 'Latest'], ['key', 'Am'],
  ]);
  const renamed = setCustomChartHeader(source, 'title', 'New $& title');
  expect(renamed).toContain(' TITLE : New $& title\r\ntitle: New $& title');
  const rekeyed = setCustomChartHeader(renamed, 'key', 'F');
  expect(rekeyed).toContain('key: Fm\r\n');
  expect(rekeyed).toContain('key: D\r\nD7');
  expect(setCustomChartHeader('C F G', 'title', 'Name')).toBe('C F G');
});

it('exports missing title and key headers for lossless text reimport', () => {
  const song = createCustomChart('F Bb C7', 'My practice', 'F');
  const exported = exportCustomChartText(song);
  const restored = createCustomChart(exported, '', 'C');
  expect(restored).toMatchObject({ title: song.title, originalKey: song.originalKey, chords: song.chords, chordKeys: song.chordKeys });
  expect(exportCustomChartText(restored)).toBe(exported);
});

it('preserves existing minor keys, spelling and line endings in text exports', () => {
  const source = 'title: Minor\r\nkey: Am\r\nAm E7\r\nkey: Dm\r\nDm A7';
  expect(exportCustomChartText(createCustomChart(source, '', 'C'))).toBe(source);
  const noTitle = 'key: Am\r\nAm E7';
  expect(exportCustomChartText(createCustomChart(noTitle, 'Minor', 'C'))).toBe('title: Minor\r\n' + noTitle);
});

 it.each(['Am', 'A-', 'A'])('preserves the mode of %s when editing its tonic', (key) => {
  const source = setCustomChartHeader('key: ' + key + '\nAm E7', 'key', 'D');
  const song = createCustomChart(source, 'Minor', 'D');
  expect(song.metadata.score.fields).toContainEqual({label: 'Original key', value: key === 'A' ? 'D' : 'D-'});
  expect(extractIrealPlaylist(exportIrealLink([song])).songs[0].originalKey).toBe(key === 'A' ? 'D' : 'D-');
 });

it('round-trips minor modulations and Unicode lyrics across scramble blocks', () => {
  const lyrics = 'ラ'.repeat(46) + '🎵𝄪歌詞'.repeat(16);
  const song = createCustomChart('| C {' + lyrics + '} |\nkey: D-\nDm', '', 'C');
  const raw = song.metadata.score.blocks.flat().map(token => token.raw).join('');
  expect(raw).toContain(lyrics);
  expect(raw).toContain('<Key: Dm>');
  expect(song.chordKeys).toEqual(['C', 'D']);
  const restored = extractIrealPlaylist(exportIrealLink([song]));
  expect(restored.errors).toEqual([]);
  expect(restored.songs[0].score.blocks.flat().map(token => token.raw).join('')).toBe(raw);
});

it('keeps lyrics, notes and alternate chords inside implicit bars', () => {
  const compact = createCustomChart('3/4 C {one} <soft> (Am) G {two}', 'Bars', 'C');
  const explicit = createCustomChart('|| 3/4 C {one} <soft> (Am) | G {two} |', 'Bars', 'C');
  expect(compact.metadata.annotations).toEqual([{ chordIndex: 0, comments: ['soft'] }]);
  expect(compact.metadata.score.blocks).toEqual(explicit.metadata.score.blocks);
  expect(exportIrealLink([compact])).toBe(exportIrealLink([explicit]));
});

it.each(['(Db7) C', '| C | (Db7) G |', 'C\n(Db7) G'])('rejects an alternate with no preceding chord in its bar: %s', source => {
  expect(() => createCustomChart(source, '', 'C')).toThrow(`Line ${source.split('\n').length}: write an alternate after a chord in the same bar.`);
});

it('reads CR-delimited charts and preserves line endings when editing or exporting', () => {
  const source = 'key: Am\rAm E7\rkey: Dm\rDm A7';
  const song = createCustomChart(source, 'Changes', 'C');
  expect(song.chordKeys).toEqual(['A', 'A', 'D', 'D']);
  expect(resolveIreal(song.metadata.score.blocks).rows).toHaveLength(2);
  const exported = exportCustomChartText(song);
  expect(exported).toBe('title: Changes\r' + source);
  expect(createCustomChart(exported, '', 'C').metadata.score).toEqual(song.metadata.score);

  const mixed = 'title: Old\nkey: Am\r\nAm E7\rkey: Dm\rDm A7';
  expect(setCustomChartHeader(mixed, 'key', 'G')).toBe(mixed.replace('key: Am', 'key: Gm'));
});

it('keeps a minor starting key supplied separately from the chart text', () => {
  const source = 'F#m C#7\r\nkey: Bm\r\nBm F#7';
  const song = createCustomChart(source, 'Changes', 'F#m');
  const saved = { ...song, customText: source };
  for (const chart of [song, refreshCustomChart(saved)]) {
    const text = exportCustomChartText(chart);
    const reopened = createCustomChart(text, '', 'C');
    expect(reopened.metadata.score).toEqual(song.metadata.score);
    expect(reopened.chordKeys).toEqual(['F#', 'F#', 'B', 'B']);
    expect(createCustomChart(chart.customText!, chart.title, chart.originalKey).metadata.score).toEqual(song.metadata.score);
  }
  expect(createCustomChart(exportCustomChartText(saved), '', 'C').metadata.score).toEqual(song.metadata.score);
});

it('keeps lyrics on the main chord across alternatives and bar repeats', () => {
  const song = createCustomChart('| C {one} (Am) (Em) {two} G {three} | % |', 'Lyrics', 'C');
  setImportedMetadata([song]);
  const events = resolveIreal(song.metadata.score.blocks).events;
  expect(events.map(event => song.chords[event.chordIndex])).toEqual(['C', 'A-', 'E-', 'G', 'C', 'G']);
  expect(events.map((_, index) => chordLyric(song.id, index))).toEqual(['one two', '', '', 'three', 'one two', 'three']);
});

it('reads lyrics and annotations directly after chord symbols', () => {
  const chart = (source: string) => createCustomChart(source, 'Verse', 'C');
  const compact = chart('|Am7(13)/E{hello}<soft>|G7{world}|');
  const spaced = chart('| Am7(13)/E {hello} <soft> | G7 {world} |');
  expect(compact.metadata).toEqual(spaced.metadata);
  expect(compact.chords).toEqual(spaced.chords);
  expect(exportIrealLink([compact])).toEqual(exportIrealLink([spaced]));
});

it.each(['n', 'NC', 'N.C.'])('round-trips %s as an alternate rest in an iReal link', (rest) => {
  const chart = createCustomChart(`| C7 (${rest}) G7 |`, 'Alternate rest', 'C');
  const playlist = extractIrealPlaylist(exportIrealLink([chart]));
  expect(playlist.errors).toEqual([]);
  expect(playlist.songs[0].chords).toEqual(['C7', 'N.C.', 'G7']);
  const alternate = resolveIreal(playlist.songs[0].score.blocks).rows[0].items.find(item => item.alternate);
  expect(alternate?.token.raw).toBe('n');
});

it('preserves Unicode minor keys across editor changes, reload and export', () => {
  const source = 'key: B♭−\nB♭−7\nkey: F♯−\nF♯−7';
  expect(setCustomChartHeader(source, 'key', 'D')).toBe(source.replace('B♭−', 'D−'));
  const song = createCustomChart(source, 'Changes', 'C');
  const ascii = createCustomChart('key: Bb-\nBb-7\nkey: F#-\nF#-7', 'Changes', 'C');
  for (const chart of [song, refreshCustomChart(song), createCustomChart(exportCustomChartText(song), '', 'C')]) {
    expect(chart.chordKeys).toEqual(['Bb', 'F#']);
    expect(chart.metadata.score).toEqual(ascii.metadata.score);
  }
});
