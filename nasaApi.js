/* מפתח ה-API של נאס"א מוגדר בראש הקובץ כדי לאפשר החלפה נוחה בעת הבדיקה. */
export const API_KEY = "PQk867GFGdK99hmMk7CpDBmhtrGMLNQWjzCzkKmH";

/* כתובת ה-endpoint החדשה של APOD ב-WordPress REST API (מהחדש לישן). */
const APOD_ENDPOINT = "https://science.nasa.gov/wp-json/wp/v2/apod-basic";
const MAX_PAGES = 25;
const MAX_PER_PAGE = 25;

/* יצירת שגיאה מסווגת כדי להבחין בין תקלת רשת לבין תקלה בצד שירות נאס"א. */
function createApiError(type, message) {
  const err = new Error(message);
  err.errorType = type;
  return err;
}

/* טעינה מוקדמת של תמונה אחת לזיכרון הדפדפן בעת הצגת הספינר. */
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

/* שליפת עמוד אחד של רשומות APOD (מהחדש לישן) עם תקרת per_page של 25. */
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

/* חילוץ זוגות ייחודיים { title, imageUrl } מתוך עמוד, תוך דילוג על וידאו או רשומות בלי hdurl. */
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

/* שליפת כמות הזוגות הנדרשת אחורה בזמן עמוד אחר עמוד והורדה מוקדמת של התמונות. */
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

  /* חיתוך לכמות המדויקת של הזוגות וטעינה מוקדמת של התמונות לפני הצגת הלוח. */
  const selectedPairs = pairs.slice(0, safeNeededPairs);
  await Promise.all(selectedPairs.map((pair) => preloadImage(pair.imageUrl)));
  return selectedPairs;
}