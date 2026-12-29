import assert from 'assert'
import {
  codepointsIteratorRTL,
  getCharacterDistance,
  getWordDistance,
} from 'slate/src/utils/string'

const codepoints = [
  ['a', 1],
  ['0', 1],
  [' ', 1],
  ['# ', 1],
  ['* ', 1],
  ['2 ', 1],
  ['🙂', 2],
  ['☺️', 2],
  ['☺️', 2],
  ['⬅️', 2],
  ['🏴', 2],
  ['☺️a', 2, 1],
  ['🏁🇨🇳', 2, 4],
  ['🎌🇩🇪', 2, 4],
  ['🚩🇺🇸', 2, 4],
  ['🇨🇳🎌', 4, 2],
  ['🏴🏳️', 2, 3],
  ['🇷🇺🚩', 4, 2],
] as const

const zwjSequences = [
  ['👁‍🗨', 5],
  ['👨‍👩‍👧‍👧', 11],
  ['👩‍❤️‍👨', 8],
  ['🙋🏽‍♂️', 7],
  ['🙋‍♂️', 5],
  ['🕵️‍♀️', 6],
  ['👨🏿‍🦳', 7],
] as const

const regionalIndicatorSequences = [
  '🇧🇪',
  '🇧🇫',
  '🇧🇬',
  '🇧🇭',
  '🇧🇮',
  '🇧🇯',
  '🇧🇱',
  '🇧🇲',
  '🇧🇳',
  '🇧🇴',
]

const keycapSequences = [
  '#️⃣',
  '*️⃣',
  '0️⃣',
  '1️⃣',
  '2️⃣',
  '3️⃣',
  '4️⃣',
  '5️⃣',
  '6️⃣',
  '7️⃣',
  '8️⃣',
  '9️⃣',
]

const tagSequences = [
  ['🏴󠁧󠁢󠁥󠁮󠁧󠁿', 14],
  ['🏴󠁧󠁢󠁳󠁣󠁴󠁿', 14],
  ['🏴󠁧󠁢󠁷󠁬󠁳󠁿', 14],
] as const

// Sample strings from https://www.unicode.org/Public/UCD/latest/ucd/auxiliary/GraphemeBreakTest.html#samples
// In some strings, explicit Unicode code points are used to prevent accidental normalization.
// Zero-width joiners (U+200D), which are hard to tell, are also made explicit.
const sampleStrings = {
  '2': ['a\u0308'],
  '3': [' \u200d', 'ن'],
  '4': ['ن\u200d', ' '],
  '5': ['ᄀᄀ'],
  '6': ['가\u11a8', 'ᄀ'],
  '7': ['각ᆨ', 'ᄀ'],
  '8': ['🇦🇧', '🇨', 'b'],
  '9': ['a', '🇦🇧', '🇨', 'b'],
  '10': ['a', '🇦🇧\u200d', '🇨', 'b'],
  '11': ['a', '🇦\u200d', '🇧🇨', 'b'],
  '12': ['a', '🇦🇧', '🇨🇩', 'b'],
  '13': ['a\u200d'],
  '14': ['a\u0308', 'b'],
  '15': ['aः', 'b'],
  '16': ['a', '؀b'],
  '17': ['👶🏿', '👶'],
  '18': ['a🏿', '👶'],
  '19': ['a🏿', '👶\u200d🛑'],
  '20': ['👶🏿̈\u200d👶🏿'],
  '21': ['🛑\u200d🛑'],
  '22': ['a\u200d', '🛑'],
  '23': ['✂\u200d✂'],
  '24': ['a\u200d', '✂'],
  // GB9c: do not break within an Indic conjunct cluster, i.e.
  // Consonant + (Extend | Linker)* + Linker + (Extend | Linker)* + Consonant.
  '25': ['\u0915\u094d\u0924'], // KA, VIRAMA, TA
  '26': ['\u0915\u094d\u200d\u0924'], // KA, VIRAMA, ZWJ, TA
  '27': ['\u0915\u094d\u0924\u094d\u092f'], // KA, VIRAMA, TA, VIRAMA, YA
  // Two consonants with no linker between them still break.
  '28': ['\u0915', '\u0924'], // KA | TA
  // GB3: do not break between CR and LF.
  '29': ['a', '\r\n', 'b'],
  // GB4: break after CR, LF and controls, even before Extend or SpacingMark.
  '30': ['\n', '\u0301'], // LF | COMBINING ACUTE ACCENT
  '31': ['\r', '\u200d'], // CR | ZWJ
  '32': ['\t', '\ufe0f'], // TAB | VARIATION SELECTOR-16
  '33': ['\u200b', '\u0903'], // ZERO WIDTH SPACE | DEVANAGARI SIGN VISARGA
  '34': ['\n', '🏻'], // LF | EMOJI MODIFIER
  // GB5: break before CR, LF and controls, even after Prepend.
  '35': ['\u0600', '\n'], // ARABIC NUMBER SIGN | LF
  '36': ['\u0600', '\r\n'],
  '37': ['\u0600', '\u2028'], // ARABIC NUMBER SIGN | LINE SEPARATOR
  '38': ['\u{16d67}\u{16d67}'],
  '39': ['\u{16d63}\u{16d67}'],
  '40': ['a', '\u{16d63}\u{16d67}\u{16d67}', 'b'],
  '41': ['\u{16d69}\u{16d67}'],
  // GB9a: SpacingMark code points missing from the table.
  '42': ['a\u0cf3', 'b'], // KANNADA SIGN COMBINING ANUSVARA ABOVE RIGHT
  '43': ['a\u{113b9}\u{113ba}', 'b'], // TULU-TIGALARI VOWEL SIGN I, II
  '44': ['a\u{113ca}\u{113cc}\u{113cd}', 'b'], // TULU-TIGALARI signs
  '45': ['a\u{1171e}', 'b'], // AHOM CONSONANT SIGN MEDIAL RA
  '46': ['a\u{11b61}\u{11b65}\u{11b67}', 'b'], // SHARADA vowel signs
  '47': ['a\u{11f03}\u{11f34}\u{11f35}\u{11f3e}\u{11f3f}', 'b'], // KAWI signs
  '48': ['a\u{1612a}\u{1612b}\u{1612c}', 'b'], // GURUNG KHEMA medial signs
  // GB9b: Prepend code points missing from the table.
  '49': ['\u{113d1}a', 'b'], // TULU-TIGALARI REPHA
  '50': ['\u{11f02}a', 'b'], // KAWI SIGN REPHA
  // ZANABAZAR SQUARE CLUSTER-INITIAL LETTER RA is not Prepend.
  '51': ['\u{11a3a}', 'a'],
}

const dirs = ['ltr', 'rtl']

dirs.forEach(dir => {
  const isRTL = dir === 'rtl'

  describe(`getCharacterDistance - ${dir}`, () => {
    codepoints.forEach(([str, ltrDist, rtlDist]) => {
      const dist = isRTL && rtlDist != null ? rtlDist : ltrDist

      it(str, () => {
        assert.strictEqual(getCharacterDistance(str + str, isRTL), dist)
      })
    })

    zwjSequences.forEach(([str, dist]) => {
      it(str, () => {
        assert.strictEqual(getCharacterDistance(str + str, isRTL), dist)
      })
    })

    regionalIndicatorSequences.forEach(str => {
      it(str, () => {
        assert.strictEqual(getCharacterDistance(str + str, isRTL), 4)
      })
    })

    keycapSequences.forEach(str => {
      it(str, () => {
        assert.strictEqual(getCharacterDistance(str + str, isRTL), 3)
      })
    })

    tagSequences.forEach(([str, dist]) => {
      it(str, () => {
        assert.strictEqual(getCharacterDistance(str + str, isRTL), dist)
      })
    })

    Object.entries(sampleStrings).forEach(([label, strs]) => {
      for (let i = 0; i < strs.length; i++) {
        let str = ''
        if (isRTL) {
          str = strs.slice(0, i + 1).join('')
        } else {
          str = strs.slice(i).join('')
        }
        it(`Sample string ${label}, boundary ${isRTL ? i : i + 1}`, () => {
          assert.strictEqual(getCharacterDistance(str, isRTL), strs[i].length)
        })
      }
    })
  })
})

const ltrCases = [
  ['hello foobarbaz', 5],
  ['🏴󠁧󠁢󠁥󠁮󠁧󠁿🏴󠁧󠁢󠁳󠁣󠁴󠁿 🏴󠁧󠁢󠁷󠁬󠁳󠁿', 28],
  ["Don't do this", 5],
  ["I'm ok", 3],
  ['今日は良い天気です', 2],
  ['我们今天去公园', 2],
  ['วันนี้อากาศดีมาก', 3],
  ['  今日は', 4],
] as const

const rtlCases = [
  ['hello foobarbaz', 9],
  ['🏴󠁧󠁢󠁥󠁮󠁧󠁿🏴󠁧󠁢󠁳󠁣󠁴󠁿 🏴󠁧󠁢󠁷󠁬󠁳󠁿', 14],
  ["Don't", 5],
  ["Don't do this", 4],
  ["I'm", 3],
  ['Tags 🏴󠁧󠁢󠁥󠁮󠁧󠁿🏴󠁧󠁢󠁳󠁣󠁴󠁿', 28],
  ['今日は良い天気です', 2],
  ['我们今天去公园', 2],
  ['วันนี้อากาศดีมาก', 3],
  ['天気です。', 3],
] as const

describe(`getWordDistance - ltr`, () => {
  ltrCases.forEach(([str, dist]) => {
    it(str, () => {
      assert.strictEqual(getWordDistance(str), dist)
    })
  })

  it('handles long sequences of chameleon characters without stack overflow', () => {
    assert.strictEqual(getWordDistance("'".repeat(15000)), 15000)
  })
})

describe(`getWordDistance - rtl`, () => {
  rtlCases.forEach(([str, dist]) => {
    it(str, () => {
      assert.strictEqual(getWordDistance(str, true), dist)
    })
  })

  it('handles long sequences of chameleon characters without stack overflow', () => {
    assert.strictEqual(getWordDistance("'".repeat(15000), true), 15000)
  })
})

const cases = [
  ...[...codepoints, ...zwjSequences, ...tagSequences, ...rtlCases].map(
    ([str]) => str
  ),
  ...keycapSequences,
  ...regionalIndicatorSequences,
]

describe('codepointsIteratorRTL', () => {
  cases.forEach(str => {
    it(str, () => {
      const arr1 = [...codepointsIteratorRTL(str)]
      const arr2 = Array.from(str).reverse()

      assert.deepStrictEqual(arr1, arr2)
    })
  })
})
