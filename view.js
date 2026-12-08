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

/* Affiche ou masque le spinner de chargement lors de l'appel asynchrone a l'API. */
export function setLoadingState(spinnerEl, isLoading) {
  if (!spinnerEl) {
    return;
  }

  spinnerEl.classList.toggle("d-none", !isLoading);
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

/* Met a jour l'apparence visuelle d'un bouton de carte : '?' face cachee ou image NASA visible. */
export function syncCardElement(cardEl, card) {
  if (!cardEl || !card) {
    return;
  }

  cardEl.classList.remove("btn-warning", "btn-light", "btn-success", "text-dark", "p-1", "py-4");
  cardEl.textContent = "";

  const isRevealed = Boolean(card.isFlipped || card.isMatched);

  if (card.isMatched) {
    cardEl.classList.add("btn-success", "p-1");
  } else if (card.isFlipped) {
    cardEl.classList.add("btn-light", "text-dark", "p-1");
  } else {
    cardEl.classList.add("btn-warning", "py-4");
    cardEl.textContent = "?";
    return;
  }

  const label = card.title || `NASA APOD ${card.pairId + 1}`;
  if (card.imageUrl) {
    const img = document.createElement("img");
    img.src = card.imageUrl;
    img.alt = label;
    img.title = label;
    img.className = "img-fluid rounded w-100";
    img.style.height = "120px";
    img.style.objectFit = "cover";
    cardEl.appendChild(img);
  } else {
    cardEl.textContent = label;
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
    cardButton.className = "btn w-100 fw-bold fs-4 border";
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