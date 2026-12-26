// How likely a thing is, in words: the game never shows a player a percentage for this. Shared with the screens.
export const oddsWord = (p: number) => (p >= 0.88 ? 'as good as done' : p >= 0.7 ? 'likely' : p >= 0.5 ? 'better than even' : p >= 0.32 ? 'a long shot' : 'next to none');
