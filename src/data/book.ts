export const BOOK: 1 | 2 = import.meta.env.MODE === 'book2' ? 2 : 1;

export const bookInfo = BOOK === 2
  ? {
      count: 48,
      part: '2-qism',
      title: 'Juho va uning hikoyalari — 2-qism',
      shortTitle: 'Juho va uning hikoyalari · 2-qism',
      storageKey: 'juho-audio-state-2',
      otherPart: { label: '1-qismga o‘tish', href: '../' },
      coverAlt: 'Juho va uning hikoyalari, 2-qism kitobi muqovasi',
    }
  : {
      count: 30,
      part: '1-qism',
      title: 'Juho va uning hikoyalari',
      shortTitle: 'Juho va uning hikoyalari',
      storageKey: 'juho-audio-state',
      otherPart: { label: '2-qismga o‘tish', href: 'qism-2/' },
      coverAlt: 'Juho va uning hikoyalari kitobi muqovasi',
    };
