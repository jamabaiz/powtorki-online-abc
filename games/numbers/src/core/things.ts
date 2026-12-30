import type { PictureName } from '@abc/assets/pictures.ts';

/** What a child counts. Each looks unlike the others, also when it is small. */
export const THINGS = ['apple', 'banana', 'lemon', 'strawberry', 'carrot', 'fish', 'duck', 'cat', 'frog', 'butterfly', 'ladybird', 'star', 'ball', 'car', 'balloon', 'flower', 'rocket', 'crab', 'biscuit'] as const satisfies PictureName[];
/** Animals and what they like to eat. */
export const MEALS = [['frog', 'fly'], ['bee', 'flower'], ['monkey', 'banana'], ['rabbit', 'carrot'], ['mouse', 'cheese'], ['dog', 'bone'], ['cat', 'fish'], ['bear', 'honey'], ['hen', 'corn'], ['bird', 'worm']] as const satisfies [PictureName, PictureName][];
