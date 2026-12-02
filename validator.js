/* Constantes de validation du jeu et du joueur. */
const MIN_GRID_SIZE = 2;
const MAX_GRID_SIZE = 5;
const MAX_NAME_LENGTH = 12;
const ALPHANUMERIC_REGEX = /^[A-Za-z0-9]+$/;

/* Valide le nom du joueur selon les regles de l'enonce. */
export function validatePlayerName(rawName) {
  const cleanedName = String(rawName ?? "").trim();

  if (cleanedName.length === 0) {
    return {
      valid: false,
      error: "Please enter your name (letters and digits only, up to 12 characters).",
      displayName: "",
      normalizedKey: ""
    };
  }

  if (cleanedName.length > MAX_NAME_LENGTH) {
    return {
      valid: false,
      error: `Name must be at most ${MAX_NAME_LENGTH} characters long.`,
      displayName: "",
      normalizedKey: ""
    };
  }

  if (!ALPHANUMERIC_REGEX.test(cleanedName)) {
    return {
      valid: false,
      error: "Your name must contain letters and digits only (no spaces or special characters).",
      displayName: "",
      normalizedKey: ""
    };
  }

  return {
    valid: true,
    error: "",
    displayName: cleanedName,
    normalizedKey: cleanedName.toLowerCase()
  };
}

/* Valide les dimensions de la grille et la parite du nombre de cartes. */
export function validateGridSettings(rawRows, rawCols) {
  const rows = Number(rawRows);
  const cols = Number(rawCols);

  const validBounds =
    Number.isInteger(rows) &&
    Number.isInteger(cols) &&
    rows >= MIN_GRID_SIZE &&
    rows <= MAX_GRID_SIZE &&
    cols >= MIN_GRID_SIZE &&
    cols <= MAX_GRID_SIZE;

  if (!validBounds) {
    return {
      valid: false,
      error: `Rows and columns must be integers between ${MIN_GRID_SIZE} and ${MAX_GRID_SIZE}.`,
      rows,
      cols
    };
  }

  const totalCards = rows * cols;
  if (totalCards % 2 !== 0) {
    return {
      valid: false,
      error: "Number of cards (rows X columns) must be even, please correct your choice.",
      rows,
      cols
    };
  }

  return {
    valid: true,
    error: "",
    rows,
    cols
  };
}