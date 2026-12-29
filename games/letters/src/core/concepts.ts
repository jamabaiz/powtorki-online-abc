import type { Language } from '@abc/shared/core/languages.ts';

/** The longest word that stays readable on a phone. */
export const MAX_WORD_LENGTH = 8;

/**
 * One meaning with one picture and a word per language. A language is left out when its word needs
 * letters the game does not have yet (SŁOŃCE), has a space (ICE CREAM) or is too long (BUTTERFLY).
 */
export interface Concept {
  id: string;
  /** The emoji that names a file in the pictures of the shared package. A word for several things has three, from the back to the front. */
  picture: string;
  words: Partial<Record<Language, string>>;
}

const TABLE: [id: string, picture: string, pl: string, en: string][] = [
  ['mum', '👩', 'MAMA', 'MUM'], ['dad', '👨', 'TATA', 'DAD'],
  ['cat', '🐱', 'KOT', 'CAT'], ['dog', '🐶', 'PIES', 'DOG'], ['fish', '🐟', 'RYBA', 'FISH'], ['fox', '🦊', 'LIS', 'FOX'],
  ['lion', '🦁', 'LEW', 'LION'], ['tiger', '🐯', 'TYGRYS', 'TIGER'], ['cow', '🐮', 'KROWA', 'COW'], ['hen', '🐔', 'KURA', 'HEN'],
  ['duck', '🦆', 'KACZKA', 'DUCK'], ['owl', '🦉', 'SOWA', 'OWL'], ['zebra', '🦓', 'ZEBRA', 'ZEBRA'], ['panda', '🐼', 'PANDA', 'PANDA'],
  ['koala', '🐨', 'KOALA', 'KOALA'], ['mouse', '🐭', 'MYSZ', 'MOUSE'], ['crab', '🦀', 'KRAB', 'CRAB'], ['dolphin', '🐬', 'DELFIN', 'DOLPHIN'],
  ['butterfly', '🦋', 'MOTYL', ''], ['pig', '🐷', '', 'PIG'], ['frog', '🐸', '', 'FROG'], ['bear', '🐻', '', 'BEAR'], ['snake', '🐍', '', 'SNAKE'],
  ['house', '🏠', 'DOM', 'HOUSE'], ['castle', '🏰', 'ZAMEK', 'CASTLE'], ['bed', '🛏️', '', 'BED'], ['key', '🔑', 'KLUCZ', 'KEY'], ['clock', '⏰', 'ZEGAR', 'CLOCK'],
  ['eye', '👁️', 'OKO', 'EYE'], ['nose', '👃', 'NOS', 'NOSE'], ['ear', '👂', 'UCHO', 'EAR'], ['leg', '🦵', 'NOGA', 'LEG'], ['heart', '❤️', 'SERCE', 'HEART'],
  ['banana', '🍌', 'BANAN', 'BANANA'], ['lemon', '🍋', 'CYTRYNA', 'LEMON'], ['tomato', '🍅', 'POMIDOR', 'TOMATO'], ['watermelon', '🍉', 'ARBUZ', ''], ['apple', '🍎', '', 'APPLE'],
  ['cheese', '🧀', 'SER', 'CHEESE'], ['bread', '🍞', 'CHLEB', 'BREAD'], ['egg', '🥚', 'JAJKO', 'EGG'], ['milk', '🥛', 'MLEKO', 'MILK'], ['cake', '🎂', 'TORT', 'CAKE'], ['ice-cream', '🍨🍦🍦', 'LODY', ''],
  ['car', '🚗', 'AUTO', 'CAR'], ['bus', '🚌', 'BUS', 'BUS'], ['bike', '🚲', 'ROWER', 'BIKE'], ['plane', '✈️', 'SAMOLOT', 'PLANE'], ['rocket', '🚀', 'RAKIETA', 'ROCKET'],
  ['forest', '🌲🌳🌲', 'LAS', 'FOREST'], ['tree', '🌳', 'DRZEWO', 'TREE'], ['flower', '🌸', 'KWIAT', 'FLOWER'], ['cactus', '🌵', 'KAKTUS', 'CACTUS'],
  ['sun', '☀️', '', 'SUN'], ['star', '⭐', 'GWIAZDA', 'STAR'], ['water', '💧', 'WODA', 'WATER'],
  ['robot', '🤖', 'ROBOT', 'ROBOT'], ['balloon', '🎈', 'BALON', 'BALLOON'], ['ball', '⚽', '', 'BALL'], ['shoe', '👟', 'BUT', 'SHOE'], ['crown', '👑', 'KORONA', 'CROWN'], ['guitar', '🎸', 'GITARA', 'GUITAR'],
];

export const CONCEPTS: readonly Concept[] = TABLE.map(([id, picture, pl, en]) => ({ id, picture, words: { ...(pl && { pl }), ...(en && { en }) } }));
