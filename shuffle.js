/* Melange un tableau de facon uniforme avec l'algorithme de Fisher-Yates sans muter l'entree. */
export function shuffleArray(items, rng = Math.random) {
  if (!Array.isArray(items)) {
    return [];
  }

  /* Copie superficielle afin de garder une fonction pure sans effet de bord. */
  const shuffled = [...items];

  /* Parcours de la fin vers le debut : chaque element echange avec un indice aleatoire dans [0, i]. */
  for (let i = shuffled.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  return shuffled;
}