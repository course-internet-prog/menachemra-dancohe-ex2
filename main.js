import { validatePlayerName, validateGridSettings } from "./validator.js";
import { Leaderboard } from "./leaderboard.js";

/* Configuration par defaut du jeu. */
const gameSettings = {
  rows: 4,
  cols: 4,
  delaySeconds: 1
};

const leaderboard = new Leaderboard(3);

/* Affiche ou masque un message d'erreur dans un element DOM. */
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

/* Initialise les formulaires, la modale Settings et la modale Leaderboard. */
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

      setErrorMessage(nameErrorMsg, "");
      playerNameInput.value = nameResult.displayName;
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