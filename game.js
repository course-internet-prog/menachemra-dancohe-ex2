/* Modele d'etat et de regles d'une partie de Memory Game. */
export class MemoryGame {
  constructor() {
    this.player = null;
    this.rows = 4;
    this.cols = 4;
    this.delaySeconds = 1;
    this.cards = [];
    this.flippedIndices = [];
    this.attempts = 0;
    this.status = "idle";
  }

  /* Retourne le nombre total de cartes de la grille courante. */
  getTotalCards() {
    return this.rows * this.cols;
  }

  /* Retourne le nombre de paires necessaires pour remplir la grille. */
  getPairCount() {
    return this.getTotalCards() / 2;
  }

  /* Initialise une nouvelle partie avec les parametres et les paires fournies. */
  startNewGame({ player, rows, cols, delaySeconds, pairItems }) {
    this.player = player;
    this.rows = rows;
    this.cols = cols;
    this.delaySeconds = delaySeconds;
    this.attempts = 0;
    this.flippedIndices = [];
    this.cards = [];

    const pairCount = this.getPairCount();
    const selectedPairs = pairItems.slice(0, pairCount);

    selectedPairs.forEach((item, pairId) => {
      for (let copy = 0; copy < 2; copy += 1) {
        this.cards.push({
          index: this.cards.length,
          pairId,
          title: item.title,
          imageUrl: item.imageUrl,
          isFlipped: false,
          isMatched: false
        });
      }
    });

    this.cards.forEach((card, idx) => {
      card.index = idx;
    });

    this.status = "playing";
  }

  /* Remplace la liste des cartes melangees tout en resynchronisant leurs index. */
  setShuffledCards(shuffledCards) {
    this.cards = shuffledCards.map((card, idx) => ({
      ...card,
      index: idx,
      isFlipped: false,
      isMatched: false
    }));
    this.flippedIndices = [];
  }

  /* Interrompt la partie en cours et reinitialise l'etat actif. */
  abandonGame() {
    this.cards = [];
    this.flippedIndices = [];
    this.attempts = 0;
    this.status = "abandoned";
  }

  /* Calcule un score positif base sur le nombre de cartes et le nombre de tentatives. */
  computeScore() {
    const totalCards = this.getTotalCards();
    const safeAttempts = Math.max(1, this.attempts);
    const rawScore = (totalCards * totalCards * 10) / safeAttempts;
    return Math.max(1, Math.round(rawScore));
  }
}
