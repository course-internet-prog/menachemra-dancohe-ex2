/* Affiche ou masque un message d'erreur dans un element DOM Bootstrap. */
export function setErrorMessage(element, message) {
  if (!element) {
    return;
  }

  if (message) {
    element.textContent = message;
    element.classList.remove("d-none");
  } else {
    element.textContent = "";
    element.classList.add("d-none");
  }
}

/* Bascule entre l'ecran d'accueil, l'ecran de jeu et l'ecran de fin de partie. */
export function setActiveScreen(screens, activeKey) {
  screens.start.classList.toggle("d-none", activeKey !== "start");
  screens.game.classList.toggle("d-none", activeKey !== "game");
  screens.gameover.classList.toggle("d-none", activeKey !== "gameover");
}

/* Calcule les classes de colonnes Bootstrap pour repartir cols cartes par ligne. */
export function getCardColumnClass(cols) {
  const safeCols = Math.max(1, Math.min(12, Number(cols) || 4));
  const bootstrapSpan = Math.max(1, Math.floor(12 / safeCols));
  return `col-${bootstrapSpan}`;
}

/* Met a jour l'apparence visuelle d'un bouton de carte selon son etat. */
export function syncCardElement(cardEl, card) {
  if (!cardEl || !card) {
    return;
  }

  cardEl.classList.remove("btn-warning", "btn-light", "btn-success", "text-dark");

  if (card.isMatched) {
    cardEl.classList.add("btn-success");
    cardEl.textContent = card.title || `Pair ${card.pairId + 1}`;
  } else if (card.isFlipped) {
    cardEl.classList.add("btn-light", "text-dark");
    cardEl.textContent = card.title || `Pair ${card.pairId + 1}`;
  } else {
    cardEl.classList.add("btn-warning");
    cardEl.textContent = "?";
  }
}

/* Rend la grille des cartes dans le conteneur cible. */
export function renderBoard(boardContainer, cards, cols) {
  if (!boardContainer) {
    return;
  }

  boardContainer.textContent = "";
  const colClass = getCardColumnClass(cols);

  cards.forEach((card) => {
    const colDiv = document.createElement("div");
    colDiv.className = colClass;

    const cardButton = document.createElement("button");
    cardButton.type = "button";
    cardButton.className = "btn w-100 py-4 fw-bold fs-4 border";
    cardButton.dataset.cardIndex = String(card.index);
    syncCardElement(cardButton, card);

    colDiv.appendChild(cardButton);
    boardContainer.appendChild(colDiv);
  });
}

/* Met a jour uniquement les cartes dont l'etat a change. */
export function updateCardsInDom(boardContainer, cards, indices) {
  if (!boardContainer) {
    return;
  }

  indices.forEach((idx) => {
    const cardEl = boardContainer.querySelector(`[data-card-index="${idx}"]`);
    syncCardElement(cardEl, cards[idx]);
  });
}

/* Affiche les informations de fin de partie sur l'ecran Game Over. */
export function renderGameOverSummary(
  gameoverEls,
  { isWin, totalCards, attempts, score, rankInfo, maxEntries }
) {
  if (gameoverEls.heading) {
    gameoverEls.heading.textContent = isWin ? "You Win!" : "Game Over!";
  }

  if (gameoverEls.cards) {
    gameoverEls.cards.textContent = `Number of cards played: ${totalCards}`;
  }

  if (gameoverEls.attempts) {
    gameoverEls.attempts.textContent = `Number of attempts: ${attempts}`;
  }

  if (gameoverEls.rank) {
    if (rankInfo.ranked) {
      const displayedCount = Math.min(maxEntries, rankInfo.totalPlayers);
      gameoverEls.rank.textContent = `Score: ${score}. You are ranked ${rankInfo.rank} out of ${displayedCount}`;
    } else {
      gameoverEls.rank.textContent = `Score: ${score}. You did not make the top ${maxEntries} leaderboard.`;
    }
  }
}