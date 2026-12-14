










export const COPY = Object.freeze({
  wordle: Object.freeze({
    line: 'One hidden farm word, six guesses, no clock',
    help: Object.freeze([
      'Guess the hidden five-letter word in six tries.',
      'Read the colours. Green with a square is right and in place.',
      'Look for gold with a diamond. The letter belongs somewhere else.',
      'Rule out grey with a cross. That letter is not there.',
      'Press Hint for a letter. Two a puzzle, and each costs points.',
      'Take your time. There is no clock and no streak.',
    ]),
    keys: 'Type a five-letter word and press Enter. Backspace deletes.',
    goal: 'Solve one Guesswise word in six guesses.',
    prize: 'Case closed',
  }),
  bee: Object.freeze({
    line: 'Seven letters, the middle one in every word',
    help: Object.freeze([
      'Make words of four letters or more from the seven.',
      'Use the middle letter, {centre}, in every word.',
      'Repeat any letter, in any order you like.',
      'Find a word with all seven letters for seven extra points.',
      'Press the letters to spell, or drag across them, or type.',
      'Press Hints to count what is left, by first letter and length.',
      'Hold a found word to see it whole and who found it.',
    ]),
    keys: 'Spell with the letters or the keyboard, then press Enter.',
    goal: 'Find {need} words in one Combword hive.',
    goalBest: 'Find {need} words in one Combword hive. Your best is {best}.',
    goalSeven: 'Find one word that uses all seven letters.',
    prize: 'Ten-word hive',
    prizeSeven: 'All seven',
  }),
  connections: Object.freeze({
    line: 'Sixteen words hiding four secret groups',
    help: Object.freeze([
      'Sort the sixteen words into four groups of four.',
      'Drag across four words, or pick them one at a time.',
      'Hold a word to see it spelled out in full.',
      'Mind your mistakes. The fourth one ends the puzzle.',
      'Look for One away. Three of your four belong together.',
      'Read the marks. Circle is easiest, then triangle, square, diamond.',
    ]),
    keys: 'Drag across four words, or press them one by one, then Enter.',
    goal: 'Solve every group in one Groupseek puzzle.',
    prize: 'All four groups',
  }),
  strands: Object.freeze({
    line: 'Trace hidden words until every letter is used',
    help: Object.freeze([
      'Find the theme words. Every letter belongs to one.',
      'Drag across touching letters to spell a word. Corners count.',
      'Drag back over the last letter to take it off.',
      'Type a word and press Enter, if you prefer.',
      'Look for the spangram. It names the theme and crosses the grid.',
      'Find three spare words of four letters or more for a hint.',
    ]),
    keys: 'Drag across touching letters, or type the word and press Enter.',
    goal: 'Find every word in one Gridseek grid.',
    prize: 'Whole field',
  }),
});


export const fill = (text, values = {}) => text.replace(/\{(\w+)\}/g, (all, k) => (k in values ? String(values[k]) : all));
