/* Shuffles an array uniformly with the Fisher-Yates algorithm without mutating the input. */
export function shuffleArray(items, rng = Math.random) {
  if (!Array.isArray(items)) {
    return [];
  }

  /* Shallow copy to keep the function pure, with no side effects. */
  const shuffled = [...items];

  /* Walk from the end to the start: each element is swapped with a random index in [0, i]. */
  for (let i = shuffled.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  return shuffled;
}