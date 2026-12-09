import advanced from './dayWords.json'
import suneung from './suneungWords.json'
import middle1Unit7 from './middle1Unit7.json'
import middle1Unit8 from './middle1Unit8.json'
import dongaLeeMiddle1 from './dongaLeeMiddle1.json'
import chunjaeUnit7 from './chunjaeLeeMiddle1Unit7.json'
import chunjaeUnit8 from './chunjaeLeeMiddle1Unit8.json'
import chunjaeSoUnit7 from './chunjaeSoMiddle1Unit7.json'
import chunjaeSoMiddle2Unit8 from './chunjaeSoMiddle2Unit8.json'
import middle2Unit7 from './middle2Unit7.json'
import middle2Unit8 from './middle2Unit8.json'
import { vocabItems, definitionItems } from './vocabulary'
import { vocab6Items, definition6Items } from './vocabulary6'
import middle3 from './middle3Data'
import middle3Unit78 from './mid3_7_8.json'

function dayEntries(days) {
  return days.slice().sort((a, b) => a.day - b.day).map(({ day, words }) => ({
    name: `Day ${String(day).padStart(2, '0')}`,
    words: words.filter(row => row.english?.trim() && row.korean?.trim())
      .sort((a, b) => a.no - b.no)
      .map(row => ({ word: row.english.trim(), meaning: row.korean.trim() })),
  })).filter(entry => entry.words.length)
}

function lesson(number, words, definitions) {
  return [
    { name: `${number}과 · 교과서 어휘`, words },
    { name: `${number}과 · 영영풀이`, words: definitions.map(({ word, definition }) => ({ word, definition })) },
  ]
}

function textbookUnit(number, data) {
  return lesson(number, data.english_to_korean, data.english_definitions)
}

function chunjaeUnit(number, words, definitions) {
  return lesson(number,
    words.map(({ english, korean }) => ({ word: english, meaning: korean })),
    definitions.map(row => ({ word: row.word ?? row.english, definition: row.definition })),
  )
}

function middle2Unit(number, words, defs) {
  return lesson(number,
    words.map(item => ({ word: item.word, meaning: item.answer })),
    defs.map(item => ({ word: item.word, definition: item.prompt })),
  )
}

function middle3Unit(number) {
  const early = middle3[number]
  if (early) {
    return lesson(number,
      early.ko.map(([word, meaning]) => ({ word, meaning })),
      early.def.map(([word, definition]) => ({ word, definition })),
    )
  }
  const data = middle3Unit78[`${number}과`]
  const rows = data.wordList.flatMap(word => word.pluralForm ? [word, word.pluralForm] : [word])
  return lesson(number, [...rows, ...data.phraseList].filter(row => row.english && row.korean).map(row => ({
    word: row.partOfSpeech ? `${row.english} (${row.partOfSpeech})` : row.english,
    meaning: row.korean,
  })), data.definitions.map(row => ({ word: row.english, definition: row.definition })))
}

const suneungDays = new Map()
for (const row of suneung) {
  if (!suneungDays.has(row.day)) suneungDays.set(row.day, [])
  suneungDays.get(row.day).push(row)
}

export const BOOKS = [
  { id: 'suneung', name: '수능 필수 단어', limit: 120,
    entries: dayEntries(Array.from(suneungDays, ([day, words]) => ({ day, words }))) },
  { id: 'advanced', name: '고난도 VOCA', limit: 120, entries: dayEntries(advanced.days) },
  { id: 'middle1', name: '동아(윤정미) 중1', entries: [
    ...textbookUnit(7, middle1Unit7), ...textbookUnit(8, middle1Unit8),
  ] },
  { id: 'donga-lee-middle1', name: '동아(이병민) 중1',
    entries: dongaLeeMiddle1.units.flatMap(({ unit, word_list, english_definitions }) =>
      lesson(unit,
        word_list.map(({ en, ko }) => ({ word: en, meaning: ko })),
        english_definitions.map(({ en, definition }) => ({ word: en, definition })),
      )),
  },
  { id: 'chunjae-lee-middle1', name: '천재(이) 중1', entries: [
    ...chunjaeUnit(7, chunjaeUnit7.step1_word_list, chunjaeUnit7.step3_english_definitions),
    ...chunjaeUnit(8, chunjaeUnit8.stage1_word_list, chunjaeUnit8.stage3_english_definitions),
  ] },
  { id: 'chunjae-so-middle1', name: '천재(소) 중1',
    entries: chunjaeUnit(7, chunjaeSoUnit7.stage1_word_list, chunjaeSoUnit7.stage3_definitions) },
  { id: 'middle2', name: '동아(윤정미) 중2', entries: [
    ...middle2Unit(5, vocabItems, definitionItems), ...middle2Unit(6, vocab6Items, definition6Items),
    ...textbookUnit(7, middle2Unit7), ...textbookUnit(8, middle2Unit8),
  ] },
  { id: 'chunjae-so-middle2', name: '천재(소) 중2',
    entries: chunjaeUnit(8, chunjaeSoMiddle2Unit8.stage1_word_list, chunjaeSoMiddle2Unit8.stage3_english_definitions) },
  { id: 'middle3', name: '동아(윤정미) 중3', entries: [5, 6, 7, 8].flatMap(middle3Unit) },
]
