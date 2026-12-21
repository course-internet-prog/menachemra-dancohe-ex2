/* NASA API key, defined at the top of the file so it can be easily replaced during grading. */
export const API_KEY = "PQk867GFGdK99hmMk7CpDBmhtrGMLNQWjzCzkKmH";

/* New APOD endpoint on the WordPress REST API (newest to oldest). */
const APOD_ENDPOINT = "https://science.nasa.gov/wp-json/wp/v2/apod-basic";
const MAX_PAGES = 25;
const MAX_PER_PAGE = 25;

/* Creates a typed error to distinguish a network failure from a NASA service failure. */
function createApiError(type, message) {
  const err = new Error(message);
  err.errorType = type;
  return err;
}

/* Preloads a single image into the browser while the spinner is shown. */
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

/* Fetches one page of APOD entries (newest to oldest), with a per_page cap of 25. */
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

/* Extracts unique { title, imageUrl } pairs from a page, skipping videos and entries without hdurl. */
function appendUniquePairsFromPage(entries, neededPairs, pairs, seenUrls) {
  if (!Array.isArray(entries)) {
    return;
  }

  for (let i = 0; i < entries.length; i += 1) {
    if (pairs.length >= neededPairs) {
      break;
    }

    const entry = entries[i];
    if (!entry || (entry.media_type && entry.media_type !== "image")) {
      continue;
    }

    const imageUrl = typeof entry.hdurl === "string" ? entry.hdurl.trim() : "";
    if (!imageUrl || seenUrls.has(imageUrl)) {
      continue;
    }

    seenUrls.add(imageUrl);
    const title =
      typeof entry.title === "string" && entry.title.trim() !== ""
        ? entry.title.trim()
        : `NASA APOD ${pairs.length + 1}`;

    pairs.push({ title, imageUrl });
  }
}

/* Fetches the required number of pairs going back in time, page by page, and preloads the images. */
export async function fetchApodPairs(neededPairs, apiKey = API_KEY) {
  const safeNeededPairs = Math.max(1, Number(neededPairs) || 1);
  const pairs = [];
  const seenUrls = new Set();
  const perPage = Math.min(MAX_PER_PAGE, Math.max(10, safeNeededPairs * 2));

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

  /* Trims to the exact number of pairs and preloads the images before the board is shown. */
  const selectedPairs = pairs.slice(0, safeNeededPairs);
  await Promise.all(selectedPairs.map((pair) => preloadImage(pair.imageUrl)));
  return selectedPairs;
}