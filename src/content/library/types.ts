export interface LibraryText {
  id: string;
  /** Work id from literature/works*.ts (optional for poems not catalogued as works). */
  workId?: string;
  authorId: string;
  title: string;
  /** Year as given in the source edition. */
  year?: string;
  kind: 'poem' | 'prose' | 'drama';
  /** Chapters/sections; for poems a single section. Lines inside a section are separated by "\n", stanzas by "\n\n". */
  body: { title?: string; text: string }[];
  /** Exact source of the text (URL of the edition/page it was taken from). */
  source: string;
  /** Copyright note: why the text may be reproduced. */
  rights: string;
  /** Approximate words, computed by the build check. */
  words?: number;
}
