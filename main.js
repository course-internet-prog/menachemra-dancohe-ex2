import { validatePlayerName, validateGridSettings } from "./validator.js";
import { Leaderboard } from "./leaderboard.js";
import { MemoryGame } from "./game.js";
import { API_KEY, fetchApodPairs } from "./nasaApi.js";
import {
  setErrorMessage,
  setLoadingState,
  setActiveScreen,
  renderBoard,
  updateCardsInDom,
  renderGameOverSummary
} from "./view.js";

/* Etat global de session : configuration par defaut, classement, modele de partie et minuteur actif. */
const gameSettings = {
  rows: 4,
  cols: 4,
  delaySeconds: 1
};

const leaderboard = new Leaderboard(3);
const memoryGame = new MemoryGame();

let mismatchTimeoutId = null;
let isFetchingImages = false;

/* Nettoie le timer de retournement pour eviter qu'une paire non trouvee ne soit retournee apres un abandon ou une relance. */
function clearMismatchTimer() {
  if (mismatchTimeoutId !== null) {
    window.clearTimeout(mismatchTimeoutId);
    mismatchTimeoutId = null;
  }
}

/* Reinitialise l'affichage de la grille et du compteur d'essais lors du retour a l'accueil. */
function resetBoardDisplay(boardContainer, attemptsCountEl) {
  if (boardContainer) {
    boardContainer.textContent = "";
  }
  if (attemptsCountEl) {
    attemptsCountEl.textContent = "0";
  }
}

/* Formate un message d'erreur explicite distinguant panne reseau et erreur du service NASA. */
function formatFetchErrorMessage(error) {
  if (!error) {
    return "NASA service error: unable to load images. Please try again.";
  }

  if (error.errorType === "network") {
    return error.message;
  }

  if (error.errorType === "nasa") {
    return error.message;
  }

  return `NASA service error: ${error.message || "unexpected error while loading images."}`;
}

/* Point d'entree principal : cache les references DOM, instancie les modales et branche les evenements. */
function initApp() {
  /* References de l'ecran d'accueil, du formulaire, du spinner et du message d'erreur. */
  const startForm = document.getElementById("start-form");
  const playerNameInput = document.getElementById("player-name-input");
  const nameErrorMsg = document.getElementById("name-error-msg");
  const playBtn = document.getElementById("play-btn");
  const loadingSpinner = document.getElementById("loading-spinner");

  /* References de la modale des parametres (dimensions de la grille et delai de retournement). */
  const settingsBtn = document.getElementById("settings-btn");
  const settingsModalEl = document.getElementById("settings-modal");
  const settingsForm = document.getElementById("settings-form");
  const rowsSelect = document.getElementById("rows-select");
  const colsSelect = document.getElementById("cols-select");
  const delaySelect = document.getElementById("delay-select");
  const settingsErrorMsg = document.getElementById("settings-error-msg");

  /* References de la modale du classement et du tableau affiche dedans. */
  const highScoresBtn = document.getElementById("high-scores-btn");
  const leaderboardModalEl = document.getElementById("leaderboard-modal");
  const modalLeaderboardBody = document.getElementById("modal-leaderboard-body");

  /* Conteneurs des trois ecrans de la SPA et elements de l'ecran de jeu. */
  const screens = {
    start: document.getElementById("start-screen"),
    game: document.getElementById("game-screen"),
    gameover: document.getElementById("gameover-screen")
  };

  const attemptsCountEl = document.getElementById("attempts-count");
  const abandonBtn = document.getElementById("abandon-btn");
  const boardContainer = document.getElementById("board-container");

  /* Elements d'affichage du resume et du classement sur l'ecran de fin de partie. */
  const gameoverEls = {
    heading: document.getElementById("gameover-heading"),
    cards: document.getElementById("gameover-cards"),
    attempts: document.getElementById("gameover-attempts"),
    rank: document.getElementById("gameover-rank"),
    leaderboardBody: document.getElementById("gameover-leaderboard-body"),
    okBtn: document.getElementById("gameover-ok-btn")
  };

  /* Instanciation securisee des modales Bootstrap si le script global et l'element DOM sont presents. */
  const settingsModal =
    settingsModalEl && window.bootstrap ? new window.bootstrap.Modal(settingsModalEl) : null;
  const leaderboardModal =
    leaderboardModalEl && window.bootstrap ? new window.bootstrap.Modal(leaderboardModalEl) : null;

  /* Efface le message d'erreur du nom des que l'utilisateur modifie sa saisie. */
  if (playerNameInput) {
    playerNameInput.addEventListener("input", () => {
      setErrorMessage(nameErrorMsg, "");
    });
  }

  /* Valide le nom, affiche le spinner, recupere les images NASA APOD et demarre la partie. */
  if (startForm && playerNameInput) {
    startForm.addEventListener("submit", async (event) => {
      event.preventDefault();

      if (isFetchingImages) {
        return;
      }

      const nameResult = validatePlayerName(playerNameInput.value);
      if (!nameResult.valid) {
        setErrorMessage(nameErrorMsg, nameResult.error);
        return;
      }

      clearMismatchTimer();
      setErrorMessage(nameErrorMsg, "");
      playerNameInput.value = nameResult.displayName;

      const pairCount = (gameSettings.rows * gameSettings.cols) / 2;
      isFetchingImages = true;
      if (playBtn) {
        playBtn.disabled = true;
      }
      setLoadingState(loadingSpinner, true);

      try {
        const pairItems = await fetchApodPairs(pairCount, API_KEY);

        memoryGame.startNewGame({
          player: {
            displayName: nameResult.displayName,
            normalizedKey: nameResult.normalizedKey
          },
          rows: gameSettings.rows,
          cols: gameSettings.cols,
          delaySeconds: gameSettings.delaySeconds,
          pairItems
        });

        if (attemptsCountEl) {
          attemptsCountEl.textContent = String(memoryGame.attempts);
        }

        renderBoard(boardContainer, memoryGame.cards, memoryGame.cols, memoryGame.rows);
        setActiveScreen(screens, "game");
      } catch (error) {
        setErrorMessage(nameErrorMsg, formatFetchErrorMessage(error));
      } finally {
        isFetchingImages = false;
        setLoadingState(loadingSpinner, false);
        if (playBtn) {
          playBtn.disabled = false;
        }
      }
    });
  }

  /* Delegation de clic sur le plateau : gere le retournement, les essais, le delai d'erreur et la victoire. */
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
        const totalCards = memoryGame.getTotalCards();
        const attempts = memoryGame.attempts;
        const score = memoryGame.computeScore();
        const rankInfo = leaderboard.recordScore({
          displayName: memoryGame.player.displayName,
          normalizedKey: memoryGame.player.normalizedKey,
          score
        });

        renderGameOverSummary(gameoverEls, {
          isWin: memoryGame.status === "finished",
          totalCards,
          attempts,
          score,
          rankInfo,
          maxEntries: leaderboard.maxEntries
        });
        leaderboard.renderTable(gameoverEls.leaderboardBody);
        setActiveScreen(screens, "gameover");
      }
    });
  }

  /* Abandon de la partie en cours : coupe le timer, reinitialise l'etat et retourne a l'accueil. */
  if (abandonBtn) {
    abandonBtn.addEventListener("click", () => {
      clearMismatchTimer();
      memoryGame.abandonGame();
      resetBoardDisplay(boardContainer, attemptsCountEl);
      setActiveScreen(screens, "start");
    });
  }

  /* Bouton Ok de fin de partie : nettoie le plateau et ramene l'utilisateur sur l'ecran d'accueil. */
  if (gameoverEls.okBtn) {
    gameoverEls.okBtn.addEventListener("click", () => {
      resetBoardDisplay(boardContainer, attemptsCountEl);
      setActiveScreen(screens, "start");
    });
  }

  /* Ouverture de la modale Settings : pre-remplit les listes avec la configuration active. */
  if (settingsBtn && settingsModal && rowsSelect && colsSelect && delaySelect) {
    settingsBtn.addEventListener("click", () => {
      rowsSelect.value = String(gameSettings.rows);
      colsSelect.value = String(gameSettings.cols);
      delaySelect.value = String(gameSettings.delaySeconds);
      setErrorMessage(settingsErrorMsg, "");
      settingsModal.show();
    });
  }

  /* Validation et sauvegarde des parametres de grille et de delai depuis la modale Settings. */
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

  /* Ouverture de la modale Leaderboard : rafraichit le tableau des 3 meilleurs scores avant affichage. */
  if (highScoresBtn && leaderboardModal) {
    highScoresBtn.addEventListener("click", () => {
      leaderboard.renderTable(modalLeaderboardBody);
      leaderboardModal.show();
    });
  }
}

/* Lance initApp une fois le DOM charge, ou immediatement si le document est deja pret. */
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initApp);
} else {
  initApp();
}