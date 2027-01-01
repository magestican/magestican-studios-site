
export const NEW = { done: 0, sound: true, stones: [], found: [] };

export const startOver = ({ sound }) => ({ ...NEW, stones: [], found: [], sound });
