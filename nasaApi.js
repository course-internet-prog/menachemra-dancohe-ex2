/* Cle API NASA : definie en haut du fichier pour faciliter son remplacement lors de la correction. */
export const API_KEY = "PQk867GFGdK99hmMk7CpDBmhtrGMLNQWjzCzkKmH";

/* Nouvel endpoint APOD de la NASA (pagination WordPress REST API du plus recent au plus ancien). */
const APOD_ENDPOINT = "https://science.nasa.gov/wp-json/wp/v2/apod-basic";
const MAX_PAGES = 25;

/* Cree une erreur typee afin de distinguer une panne reseau d'une erreur cote service NASA. */
function createApiError(type, message) {
  const err = new Error(message);
  err.errorType = type;
  return err;
}

/* Precharge une image dans le cache du navigateur pendant l'affichage du spinner. */
function preloadImage(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(url);
    img.onerror = () =>
      reject(
        createApiError(
          "nasa",
          "Could not load the images from NASA. Please try again later."
        )
      );
    img.src = url;
  });
}

/* Recupere une page d'entrees APOD (de la plus recente a la plus ancienne) via page et per_page. */
async function fetchApodPage(apiKey, page, perPage) {
  const params = new URLSearchParams({
    api_key: apiKey,
    page: String(page),
    per_page: String(perPage)
  });

  let response;
  try {
    response = await fetch(`${APOD_ENDPOINT}?${params.toString()}`);
  } catch {
    throw createApiError(
      "network",
      "Network error - check your internet connection and try again."
    );
  }

  if (!response.ok) {
    throw createApiError(
      "nasa",
      `NASA service is unavailable right now (error ${response.status}). Please try again later.`
    );
  }

  try {
    return await response.json();
  } catch {
    throw createApiError(
      "nasa",
      "NASA service error: invalid response format received from the API."
    );
  }
}

/* Extrait les paires uniques { title, imageUrl } en utilisant hdurl et en ignorant les entrees sans image. */
function appendUniquePairsFromPage(entries, neededPairs, pairs, seenUrls) {
  if (!Array.isArray(entries)) {
    return;
  }

  for (let i = 0; i < entries.length; i += 1) {
    if (pairs.length >= neededPairs) {
      break;
    }

    const entry = entries[i];
    const imageUrl = entry && typeof entry.hdurl === "string" ? entry.hdurl.trim() : "";
    if (!imageUrl || seenUrls.has(imageUrl)) {
      continue;
    }

    seenUrls.add(imageUrl);
    const title =
      entry && typeof entry.title === "string" && entry.title.trim() !== ""
        ? entry.title.trim()
        : `NASA APOD ${pairs.length + 1}`;

    pairs.push({ title, imageUrl });
  }
}

/* Recupere neededPairs images en reculant page par page puis les precharge en memoire. */
export async function fetchApodPairs(neededPairs, apiKey = API_KEY) {
  const safeNeededPairs = Math.max(1, Number(neededPairs) || 1);
  const pairs = [];
  const seenUrls = new Set();
  const perPage = Math.min(50, Math.max(10, safeNeededPairs * 2));

  let page = 1;
  while (pairs.length < safeNeededPairs && page <= MAX_PAGES) {
    const entries = await fetchApodPage(apiKey, page, perPage);
    if (!Array.isArray(entries) || entries.length === 0) {
      break;
    }

    appendUniquePairsFromPage(entries, safeNeededPairs, pairs, seenUrls);
    page += 1;
  }

  if (pairs.length < safeNeededPairs) {
    throw createApiError(
      "nasa",
      "Could not load enough valid APOD images from NASA. Please try again later."
    );
  }

  /* Coupe a la quantite exacte de paires necessaires et precharge les images avant l'affichage. */
  const selectedPairs = pairs.slice(0, safeNeededPairs);
  await Promise.all(selectedPairs.map((pair) => preloadImage(pair.imageUrl)));
  return selectedPairs;
}