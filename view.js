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

/* Applique les classes row-cols Bootstrap sur le plateau pour gerer de 2 a 5 colonnes. */
export function applyBoardGridColumns(boardContainer, cols) {
  if (!boardContainer) {
    return;
  }

  const safeCols = Math.max(2, Math.min(5, Number(cols) || 4));
  boardContainer.className = `row g-3 row-cols-2 row-cols-sm-${Math.min(3, safeCols)} row-cols-md-${safeCols}`;
}

/* Calcule une hauteur de carte confortable qui reste dans les limites de l'ecran. */
function computeAdaptiveCardHeight(rows) {
  const safeRows = Math.max(2, Math.min(5, Number(rows) || 4));
  const viewportHeight = typeof window !== "undefined" ? window.innerHeight : 800;
  const availableForBoard = Math.max(300, viewportHeight - 250);
  const perRowHeight = Math.floor(availableForBoard / safeRows) - 22;
  return Math.max(120, Math.min(220, perRowHeight));
}

/* Met a jour l'interieur de la carte : carre jaune '?' ou image remplissant le cadre. */
export function syncCardElement(cardEl, card) {
  if (!cardEl || !card) {
    return;
  }

  cardEl.classList.remove("btn-warning", "btn-light", "text-dark", "p-0", "fs-2", "fs-6");
  cardEl.textContent = "";

  if (!card.isFlipped && !card.isMatched) {
    cardEl.classList.add("btn-warning", "fs-2");
    cardEl.textContent = "?";
    return;
  }

  cardEl.classList.add("btn-light", "text-dark", "p-0", "fs-6");
  const label = card.title || `NASA APOD ${card.pairId + 1}`;

  if (card.imageUrl) {
    const img = document.createElement("img");
    img.src = card.imageUrl;
    img.alt = label;
    img.title = label;
    img.className = "w-100 h-100 d-block";
    img.style.objectFit = "cover";
    img.addEventListener("error", () => {
      cardEl.classList.remove("p-0");
      cardEl.textContent = label;
    });
    cardEl.appendChild(img);
  } else {
    cardEl.textContent = label;
  }
}

/* Rend la grille des cartes avec le cadre blanc/gris clair et une hauteur adaptee a l'ecran. */
export function renderBoard(boardContainer, cards, cols, rows = 4) {
  if (!boardContainer) {
    return;
  }

  boardContainer.textContent = "";
  applyBoardGridColumns(boardContainer, cols);
  const cardHeightPx = computeAdaptiveCardHeight(rows);

  cards.forEach((card) => {
    const colDiv = document.createElement("div");
    colDiv.className = "col";

    const cardFrame = document.createElement("div");
    cardFrame.className = "border rounded bg-white p-2 h-100";

    const cardButton = document.createElement("button");
    cardButton.type = "button";
    cardButton.className =
      "btn w-100 fw-bold d-flex align-items-center justify-content-center overflow-hidden rounded-0";
    cardButton.style.height = `${cardHeightPx}px`;
    cardButton.dataset.cardIndex = String(card.index);
    syncCardElement(cardButton, card);

    cardFrame.appendChild(cardButton);
    colDiv.appendChild(cardFrame);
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
    if (!rankInfo.improved) {
      gameoverEls.rank.textContent = `Score: ${score}. This does not beat your best score (${rankInfo.bestScore}), so the leaderboard is unchanged.`;
    } else if (rankInfo.ranked) {
      const displayedCount = Math.min(maxEntries, rankInfo.totalPlayers);
      gameoverEls.rank.textContent = `Score: ${score}. You are ranked ${rankInfo.rank} out of ${displayedCount}`;
    } else {
      gameoverEls.rank.textContent = `Score: ${score}. You did not make the top ${maxEntries} leaderboard.`;
    }
  }
}