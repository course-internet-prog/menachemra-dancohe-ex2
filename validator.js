/* Constantes de validation du jeu et du joueur. */
const MIN_GRID_SIZE = 2;
const MAX_GRID_SIZE = 5;
const MAX_NAME_LENGTH = 12;
const ALPHANUMERIC_REGEX = /^[A-Za-z0-9]+$/;

/* Construit un resultat de validation du nom en echec (evite de dupliquer la structure). */
const invalidName = (error) => ({ valid: false, error, displayName: "", normalizedKey: "" });

/* Valide le nom du joueur selon les regles de l'enonce. */
export function validatePlayerName(rawName) {
  const cleanedName = String(rawName ?? "").trim();

  if (cleanedName.length === 0) {
    return invalidName("Please enter your name (letters and digits only, up to 12 characters).");
  }

  if (cleanedName.length > MAX_NAME_LENGTH) {
    return invalidName(`Name must be at most ${MAX_NAME_LENGTH} characters long.`);
  }

  if (!ALPHANUMERIC_REGEX.test(cleanedName)) {
    return invalidName("Your name must contain letters and digits only (no spaces or special characters).");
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
  const isValidSize = (n) => Number.isInteger(n) && n >= MIN_GRID_SIZE && n <= MAX_GRID_SIZE;
  const result = (error) => ({ valid: error === "", error, rows, cols });

  if (!isValidSize(rows) || !isValidSize(cols)) {
    return result(`Rows and columns must be integers between ${MIN_GRID_SIZE} and ${MAX_GRID_SIZE}.`);
  }

  if ((rows * cols) % 2 !== 0) {
    return result("Number of cards (rows X columns) must be even, please correct your choice.");
  }

  return result("");
}
