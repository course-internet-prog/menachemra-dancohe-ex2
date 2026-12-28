import { shuffleArray } from "./shuffle.js";

/* State model of a game: card pairs, attempts and score. */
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

  /* Returns the total number of cards on the active grid. */
  getTotalCards() {
    return this.rows * this.cols;
  }

  /* Returns the number of pairs needed to fill the grid. */
  getPairCount() {
    return this.getTotalCards() / 2;
  }

  /* Checks whether every card on the board has been matched. */
  areAllCardsMatched() {
    return this.cards.length > 0 && this.cards.every((card) => card.isMatched);
  }

  /* Prepares a new game: duplicates the pairs and shuffles the board with Fisher-Yates. */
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

    /* Each pair is duplicated into two distinct cards sharing the same pairId. */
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

    /* Fisher-Yates shuffle, then re-sync each card's index with its grid position. */
    const shuffledCards = shuffleArray(pairedCards, rng);
    this.setShuffledCards(shuffledCards);
    this.status = "playing";
  }

  /* Stores the shuffled cards and updates their logical position (index). */
  setShuffledCards(shuffledCards) {
    this.cards = shuffledCards.map((card, idx) => ({
      ...card,
      index: idx,
      isFlipped: false,
      isMatched: false
    }));
    this.flippedIndices = [];
  }

  /* Handles a card flip and returns the outcome of the turn for the view. */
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

    /* Flipping two cards counts as one attempt. */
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

  /* Flips unmatched cards face down after the delay and resumes play. */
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

  /* Stops the current game and resets the round state. */
  abandonGame() {
    this.cards = [];
    this.flippedIndices = [];
    this.attempts = 0;
    this.status = "abandoned";
  }

  /* Computes the score: ((totalCards^2) * 10) / max(1, attempts), rounded, with a minimum of 1. */
  computeScore() {
    const totalCards = this.getTotalCards();
    const safeAttempts = Math.max(1, this.attempts);
    const rawScore = (totalCards * totalCards * 10) / safeAttempts;
    return Math.max(1, Math.round(rawScore));
  }
}