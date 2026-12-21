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

/* Session state: default settings, leaderboard, game model and active timer. */
const gameSettings = {
  rows: 4,
  cols: 4,
  delaySeconds: 1
};

const leaderboard = new Leaderboard(3);
const memoryGame = new MemoryGame();

let mismatchTimeoutId = null;
let isFetchingImages = false;

/* Clears the flip-back timer so that an unmatched pair is not flipped after an abandon or a restart. */
function clearMismatchTimer() {
  if (mismatchTimeoutId !== null) {
    window.clearTimeout(mismatchTimeoutId);
    mismatchTimeoutId = null;
  }
}

/* Resets the board display and the attempts counter when returning to the start screen. */
function resetBoardDisplay(boardContainer, attemptsCountEl) {
  if (boardContainer) {
    boardContainer.textContent = "";
  }
  if (attemptsCountEl) {
    attemptsCountEl.textContent = "0";
  }
}

/* Builds the user-facing error message: typed errors (network / nasa) already carry their own message. */
function formatFetchErrorMessage(error) {
  if (error?.errorType) {
    return error.message;
  }
  return `NASA service error: ${error?.message || "unable to load images. Please try again."}`;
}

/* Main entry point: caches DOM references, creates the modals and wires up the events. */
function initApp() {
  /* Start screen references: form, name input, spinner and error message. */
  const startForm = document.getElementById("start-form");
  const playerNameInput = document.getElementById("player-name-input");
  const nameErrorMsg = document.getElementById("name-error-msg");
  const playBtn = document.getElementById("play-btn");
  const loadingSpinner = document.getElementById("loading-spinner");

  /* Settings modal references: grid dimensions and flip-back delay. */
  const settingsBtn = document.getElementById("settings-btn");
  const settingsModalEl = document.getElementById("settings-modal");
  const settingsForm = document.getElementById("settings-form");
  const rowsSelect = document.getElementById("rows-select");
  const colsSelect = document.getElementById("cols-select");
  const delaySelect = document.getElementById("delay-select");
  const settingsErrorMsg = document.getElementById("settings-error-msg");

  /* Leaderboard modal references and the table displayed inside it. */
  const highScoresBtn = document.getElementById("high-scores-btn");
  const leaderboardModalEl = document.getElementById("leaderboard-modal");
  const modalLeaderboardBody = document.getElementById("modal-leaderboard-body");

  /* Containers of the three screens of the app, and game screen elements. */
  const screens = {
    start: document.getElementById("start-screen"),
    game: document.getElementById("game-screen"),
    gameover: document.getElementById("gameover-screen")
  };

  const attemptsCountEl = document.getElementById("attempts-count");
  const abandonBtn = document.getElementById("abandon-btn");
  const boardContainer = document.getElementById("board-container");

  /* Summary and leaderboard elements of the game-over screen. */
  const gameoverEls = {
    heading: document.getElementById("gameover-heading"),
    cards: document.getElementById("gameover-cards"),
    attempts: document.getElementById("gameover-attempts"),
    rank: document.getElementById("gameover-rank"),
    leaderboardBody: document.getElementById("gameover-leaderboard-body"),
    okBtn: document.getElementById("gameover-ok-btn")
  };

  /* Safe creation of the Bootstrap modals, only if the global script and the DOM element are present. */
  const settingsModal =
    settingsModalEl && window.bootstrap ? new window.bootstrap.Modal(settingsModalEl) : null;
  const leaderboardModal =
    leaderboardModalEl && window.bootstrap ? new window.bootstrap.Modal(leaderboardModalEl) : null;

  /* Clears the name error message as soon as the user edits the input. */
  if (playerNameInput) {
    playerNameInput.addEventListener("input", () => {
      setErrorMessage(nameErrorMsg, "");
    });
  }

  /* Validates the name, shows the spinner, fetches the NASA APOD images and starts the game. */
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

  /* Click delegation on the board: handles flips, attempts, the mismatch delay and the win. */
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

  /* Abandons the current game: stops the timer, resets the state and returns to the start screen. */
  if (abandonBtn) {
    abandonBtn.addEventListener("click", () => {
      clearMismatchTimer();
      memoryGame.abandonGame();
      resetBoardDisplay(boardContainer, attemptsCountEl);
      setActiveScreen(screens, "start");
    });
  }

  /* Game-over Ok button: clears the board and returns to the start screen. */
  if (gameoverEls.okBtn) {
    gameoverEls.okBtn.addEventListener("click", () => {
      resetBoardDisplay(boardContainer, attemptsCountEl);
      setActiveScreen(screens, "start");
    });
  }

  /* Opens the Settings modal: pre-fills the lists with the current configuration. */
  if (settingsBtn && settingsModal && rowsSelect && colsSelect && delaySelect) {
    settingsBtn.addEventListener("click", () => {
      rowsSelect.value = String(gameSettings.rows);
      colsSelect.value = String(gameSettings.cols);
      delaySelect.value = String(gameSettings.delaySeconds);
      setErrorMessage(settingsErrorMsg, "");
      settingsModal.show();
    });
  }

  /* Validates and saves the grid and delay settings from the Settings modal. */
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

  /* Opens the Leaderboard modal: refreshes the top 3 table before showing it. */
  if (highScoresBtn && leaderboardModal) {
    highScoresBtn.addEventListener("click", () => {
      leaderboard.renderTable(modalLeaderboardBody);
      leaderboardModal.show();
    });
  }
}

/* Runs initApp once the DOM is loaded, or immediately if the document is already ready. */
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initApp);
} else {
  initApp();
}