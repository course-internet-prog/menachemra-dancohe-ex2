import { validatePlayerName, validateGridSettings } from "./validator.js";
import { Leaderboard } from "./leaderboard.js";
import { MemoryGame } from "./game.js";

/* Configuration par defaut conforme a l'enonce de l'exercice. */
const gameSettings = {
  rows: 4,
  cols: 4,
  delaySeconds: 1
};

const leaderboard = new Leaderboard(3);
const memoryGame = new MemoryGame();

/* Identifiant du minuteur actif lors de l'affichage d'une paire non identique. */
let mismatchTimeoutId = null;

/* Annule tout minuteur de retournement en cours pour eviter un effet tardif. */
function clearMismatchTimer() {
  if (mismatchTimeoutId !== null) {
    window.clearTimeout(mismatchTimeoutId);
    mismatchTimeoutId = null;
  }
}

/* Affiche ou masque un message d'erreur dans un element DOM Bootstrap. */
function setErrorMessage(element, message) {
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
function setActiveScreen(screens, activeKey) {
  screens.start.classList.toggle("d-none", activeKey !== "start");
  screens.game.classList.toggle("d-none", activeKey !== "game");
  screens.gameover.classList.toggle("d-none", activeKey !== "gameover");
}

/* Calcule les classes de colonnes Bootstrap pour repartir cols cartes par ligne. */
function getCardColumnClass(cols) {
  const safeCols = Math.max(1, Math.min(12, Number(cols) || 4));
  const bootstrapSpan = Math.max(1, Math.floor(12 / safeCols));
  return `col-${bootstrapSpan}`;
}

/* Met a jour l'apparence visuelle d'un bouton de carte selon son etat (face cachee, visible, trouvee). */
function syncCardElement(cardEl, card) {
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

/* Rend la grille des cartes et synchronise l'etat visuel de chaque carte. */
function renderBoard(boardContainer, cards, cols) {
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

/* Met a jour le rendu visuel pour une liste d'indices de cartes modifiees. */
function updateCardsInDom(boardContainer, cards, indices) {
  if (!boardContainer) {
    return;
  }

  indices.forEach((idx) => {
    const cardEl = boardContainer.querySelector(`[data-card-index="${idx}"]`);
    syncCardElement(cardEl, cards[idx]);
  });
}

/* Met a jour l'ecran Game Over avec les statistiques de la partie et le top 3. */
function showGameOverScreen(gameoverEls, screens, gameInstance, boardInstance) {
  const totalCards = gameInstance.getTotalCards();
  const attempts = gameInstance.attempts;
  const score = gameInstance.computeScore();

  const rankInfo = boardInstance.recordScore({
    displayName: gameInstance.player.displayName,
    normalizedKey: gameInstance.player.normalizedKey,
    score
  });

  if (gameoverEls.cards) {
    gameoverEls.cards.textContent = `Number of cards played: ${totalCards}`;
  }

  if (gameoverEls.attempts) {
    gameoverEls.attempts.textContent = `Number of attempts: ${attempts}`;
  }

  if (gameoverEls.rank) {
    if (rankInfo.ranked) {
      const displayedCount = Math.min(boardInstance.maxEntries, rankInfo.totalPlayers);
      gameoverEls.rank.textContent = `Score: ${score}. You are ranked ${rankInfo.rank} out of ${displayedCount}`;
    } else {
      gameoverEls.rank.textContent = `Score: ${score}. You did not make the top ${boardInstance.maxEntries} leaderboard.`;
    }
  }

  if (gameoverEls.heading) {
    gameoverEls.heading.textContent =
      gameInstance.status === "finished" ? "You Win!" : "Game Over!";
  }

  boardInstance.renderTable(gameoverEls.leaderboardBody);
  setActiveScreen(screens, "gameover");
}

/* Initialise l'application, les formulaires, les modales, le jeu et la fin de partie. */
function initApp() {
  const startForm = document.getElementById("start-form");
  const playerNameInput = document.getElementById("player-name-input");
  const nameErrorMsg = document.getElementById("name-error-msg");

  const settingsBtn = document.getElementById("settings-btn");
  const settingsModalEl = document.getElementById("settings-modal");
  const settingsForm = document.getElementById("settings-form");
  const rowsSelect = document.getElementById("rows-select");
  const colsSelect = document.getElementById("cols-select");
  const delaySelect = document.getElementById("delay-select");
  const settingsErrorMsg = document.getElementById("settings-error-msg");

  const highScoresBtn = document.getElementById("high-scores-btn");
  const leaderboardModalEl = document.getElementById("leaderboard-modal");
  const modalLeaderboardBody = document.getElementById("modal-leaderboard-body");

  const screens = {
    start: document.getElementById("start-screen"),
    game: document.getElementById("game-screen"),
    gameover: document.getElementById("gameover-screen")
  };

  const attemptsCountEl = document.getElementById("attempts-count");
  const abandonBtn = document.getElementById("abandon-btn");
  const boardContainer = document.getElementById("board-container");

  const gameoverEls = {
    heading: document.getElementById("gameover-heading"),
    cards: document.getElementById("gameover-cards"),
    attempts: document.getElementById("gameover-attempts"),
    rank: document.getElementById("gameover-rank"),
    leaderboardBody: document.getElementById("gameover-leaderboard-body"),
    okBtn: document.getElementById("gameover-ok-btn")
  };

  const settingsModal =
    settingsModalEl && window.bootstrap ? new window.bootstrap.Modal(settingsModalEl) : null;
  const leaderboardModal =
    leaderboardModalEl && window.bootstrap ? new window.bootstrap.Modal(leaderboardModalEl) : null;

  if (playerNameInput) {
    playerNameInput.addEventListener("input", () => {
      setErrorMessage(nameErrorMsg, "");
    });
  }

  if (startForm && playerNameInput) {
    startForm.addEventListener("submit", (event) => {
      event.preventDefault();

      const nameResult = validatePlayerName(playerNameInput.value);
      if (!nameResult.valid) {
        setErrorMessage(nameErrorMsg, nameResult.error);
        return;
      }

      clearMismatchTimer();
      setErrorMessage(nameErrorMsg, "");
      playerNameInput.value = nameResult.displayName;

      /* Paires temporaires d'essai avant le branchement de l'API NASA APOD (Semaine 2). */
      const pairCount = (gameSettings.rows * gameSettings.cols) / 2;
      const placeholderPairs = Array.from({ length: pairCount }, (_, idx) => ({
        title: `Pair ${idx + 1}`,
        imageUrl: ""
      }));

      memoryGame.startNewGame({
        player: {
          displayName: nameResult.displayName,
          normalizedKey: nameResult.normalizedKey
        },
        rows: gameSettings.rows,
        cols: gameSettings.cols,
        delaySeconds: gameSettings.delaySeconds,
        pairItems: placeholderPairs
      });

      if (attemptsCountEl) {
        attemptsCountEl.textContent = String(memoryGame.attempts);
      }

      renderBoard(boardContainer, memoryGame.cards, memoryGame.cols);
      setActiveScreen(screens, "game");
    });
  }

  if (boardContainer) {
    boardContainer.addEventListener("click", (event) => {
      const cardEl = event.target.closest("[data-card-index]");
      if (!cardEl) {
        return;
      }

      const cardIndex = Number(cardEl.dataset.cardIndex);
      const outcome = memoryGame.flipCard(cardIndex);
      if (outcome.action === "ignored") {
        return;
      }

      updateCardsInDom(boardContainer, memoryGame.cards, outcome.indices);

      if (attemptsCountEl) {
        attemptsCountEl.textContent = String(outcome.attempts);
      }

      if (outcome.action === "mismatch") {
        clearMismatchTimer();
        mismatchTimeoutId = window.setTimeout(() => {
          memoryGame.resolveMismatch(outcome.indices);
          updateCardsInDom(boardContainer, memoryGame.cards, outcome.indices);
          mismatchTimeoutId = null;
        }, outcome.delayMs);
      } else if (outcome.action === "match" && outcome.gameFinished) {
        showGameOverScreen(gameoverEls, screens, memoryGame, leaderboard);
      }
    });
  }

  if (abandonBtn) {
    abandonBtn.addEventListener("click", () => {
      clearMismatchTimer();
      memoryGame.abandonGame();
      if (boardContainer) {
        boardContainer.textContent = "";
      }
      if (attemptsCountEl) {
        attemptsCountEl.textContent = "0";
      }
      setActiveScreen(screens, "start");
    });
  }

  if (gameoverEls.okBtn) {
    gameoverEls.okBtn.addEventListener("click", () => {
      if (boardContainer) {
        boardContainer.textContent = "";
      }
      if (attemptsCountEl) {
        attemptsCountEl.textContent = "0";
      }
      setActiveScreen(screens, "start");
    });
  }

  if (settingsBtn && settingsModal && rowsSelect && colsSelect && delaySelect) {
    settingsBtn.addEventListener("click", () => {
      rowsSelect.value = String(gameSettings.rows);
      colsSelect.value = String(gameSettings.cols);
      delaySelect.value = String(gameSettings.delaySeconds);
      setErrorMessage(settingsErrorMsg, "");
      settingsModal.show();
    });
  }

  if (settingsForm && rowsSelect && colsSelect && delaySelect && settingsModal) {
    settingsForm.addEventListener("submit", (event) => {
      event.preventDefault();

      const gridResult = validateGridSettings(rowsSelect.value, colsSelect.value);
      if (!gridResult.valid) {
        setErrorMessage(settingsErrorMsg, gridResult.error);
        return;
      }

      setErrorMessage(settingsErrorMsg, "");
      gameSettings.rows = gridResult.rows;
      gameSettings.cols = gridResult.cols;
      gameSettings.delaySeconds = Number(delaySelect.value);
      settingsModal.hide();
    });
  }

  if (highScoresBtn && leaderboardModal) {
    highScoresBtn.addEventListener("click", () => {
      leaderboard.renderTable(modalLeaderboardBody);
      leaderboardModal.show();
    });
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initApp);
} else {
  initApp();
}