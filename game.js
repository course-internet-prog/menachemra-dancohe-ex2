import { shuffleArray } from "./shuffle.js";

/* Modele d'etat d'une partie, des paires de cartes, des essais et du score. */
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

  /* Retourne le nombre total de cartes de la grille active. */
  getTotalCards() {
    return this.rows * this.cols;
  }

  /* Retourne le nombre de paires necessaires pour remplir la grille. */
  getPairCount() {
    return this.getTotalCards() / 2;
  }

  /* Verifie si toutes les cartes du plateau ont ete appariees. */
  areAllCardsMatched() {
    return this.cards.length > 0 && this.cards.every((card) => card.isMatched);
  }

  /* Prepare une nouvelle partie, duplique les paires et melange le plateau avec Fisher-Yates. */
  startNewGame({ player, rows, cols, delaySeconds, pairItems, rng = Math.random }) {
    this.player = player;
    this.rows = rows;
    this.cols = cols;
    this.delaySeconds = delaySeconds;
    this.attempts = 0;
    this.flippedIndices = [];

    const pairCount = this.getPairCount();
    const selectedPairs = pairItems.slice(0, pairCount);
    const pairedCards = [];

    /* Chaque paire est dupliquee en deux cartes distinctes partageant le meme pairId. */
    selectedPairs.forEach((item, pairId) => {
      for (let copy = 0; copy < 2; copy += 1) {
        pairedCards.push({
          index: 0,
          pairId,
          title: item.title,
          imageUrl: item.imageUrl,
          isFlipped: false,
          isMatched: false
        });
      }
    });

    /* Melange Fisher-Yates puis resynchronisation de l'index de chaque carte sur la grille. */
    const shuffledCards = shuffleArray(pairedCards, rng);
    this.setShuffledCards(shuffledCards);
    this.status = "playing";
  }

  /* Stocke les cartes melangees et met a jour leur position logique (index). */
  setShuffledCards(shuffledCards) {
    this.cards = shuffledCards.map((card, idx) => ({
      ...card,
      index: idx,
      isFlipped: false,
      isMatched: false
    }));
    this.flippedIndices = [];
  }

  /* Traite le retournement d'une carte et retourne le resultat du tour pour la vue. */
  flipCard(cardIndex) {
    if (this.status !== "playing") {
      return { action: "ignored" };
    }

    const card = this.cards[cardIndex];
    if (!card || card.isFlipped || card.isMatched) {
      return { action: "ignored" };
    }

    card.isFlipped = true;
    this.flippedIndices.push(cardIndex);

    if (this.flippedIndices.length === 1) {
      return {
        action: "first-flip",
        indices: [...this.flippedIndices],
        attempts: this.attempts
      };
    }

    /* Retourner une paire de deux cartes compte pour une tentative. */
    this.attempts += 1;
    const [firstIdx, secondIdx] = this.flippedIndices;
    const firstCard = this.cards[firstIdx];
    const secondCard = this.cards[secondIdx];

    if (firstCard.pairId === secondCard.pairId) {
      firstCard.isMatched = true;
      secondCard.isMatched = true;
      this.flippedIndices = [];

      const completed = this.areAllCardsMatched();
      if (completed) {
        this.status = "finished";
      }

      return {
        action: "match",
        indices: [firstIdx, secondIdx],
        attempts: this.attempts,
        gameFinished: completed
      };
    }

    this.status = "resolving";
    return {
      action: "mismatch",
      indices: [firstIdx, secondIdx],
      attempts: this.attempts,
      delayMs: this.delaySeconds * 1000
    };
  }

  /* Retourne face cachee les cartes non appariees a l'issue du delai et repasse en jeu. */
  resolveMismatch(indices) {
    if (this.status !== "resolving") {
      return;
    }

    indices.forEach((idx) => {
      const card = this.cards[idx];
      if (card && !card.isMatched) {
        card.isFlipped = false;
      }
    });

    this.flippedIndices = [];
    this.status = "playing";
  }

  /* Interrompt la partie en cours et reinitialise l'etat de la manche. */
  abandonGame() {
    this.cards = [];
    this.flippedIndices = [];
    this.attempts = 0;
    this.status = "abandoned";
  }

  /* Calcule le score : ((totalCards^2) * 10) / max(1, attempts), arrondi et au minimum 1. */
  computeScore() {
    const totalCards = this.getTotalCards();
    const safeAttempts = Math.max(1, this.attempts);
    const rawScore = (totalCards * totalCards * 10) / safeAttempts;
    return Math.max(1, Math.round(rawScore));
  }
}