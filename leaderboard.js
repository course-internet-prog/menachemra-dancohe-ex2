/* Gestion du classement des 3 meilleurs scores depuis le chargement de la page. */
export class Leaderboard {
  constructor(maxEntries = 3) {
    this.maxEntries = maxEntries;
    this.entries = [];
  }

  /* Enregistre un score et retourne le rang obtenu ou un statut hors top 3. */
  recordScore({ displayName, normalizedKey, score }) {
    const cleanKey = String(normalizedKey).toLowerCase();
    const numericScore = Number(score);

    const existingIndex = this.entries.findIndex((item) => item.normalizedKey === cleanKey);
    if (existingIndex !== -1) {
      if (numericScore > this.entries[existingIndex].score) {
        this.entries[existingIndex] = {
          displayName,
          normalizedKey: cleanKey,
          score: numericScore
        };
      }
    } else {
      this.entries.push({
        displayName,
        normalizedKey: cleanKey,
        score: numericScore
      });
    }

    this.entries.sort((a, b) => b.score - a.score);
    const rankIndex = this.entries.findIndex((item) => item.normalizedKey === cleanKey);
    const isTopRanked = rankIndex !== -1 && rankIndex < this.maxEntries;

    return {
      score: numericScore,
      ranked: isTopRanked,
      rank: isTopRanked ? rankIndex + 1 : null,
      totalPlayers: this.entries.length
    };
  }

  /* Retourne une copie des meilleurs scores a afficher. */
  getTopScores() {
    return this.entries.slice(0, this.maxEntries).map((item) => ({ ...item }));
  }

  /* Rend les lignes du tableau dans un element tbody donne. */
  renderTable(tbodyElement) {
    if (!tbodyElement) {
      return;
    }

    const topScores = this.getTopScores();
    tbodyElement.textContent = "";

    if (topScores.length === 0) {
      const emptyTr = document.createElement("tr");
      const emptyTd = document.createElement("td");
      emptyTd.colSpan = 3;
      emptyTd.className = "text-muted text-center";
      emptyTd.textContent = "No scores recorded yet.";
      emptyTr.appendChild(emptyTd);
      tbodyElement.appendChild(emptyTr);
      return;
    }

    topScores.forEach((entry, index) => {
      const tr = document.createElement("tr");

      const rankTd = document.createElement("td");
      rankTd.textContent = String(index + 1);

      const playerTd = document.createElement("td");
      playerTd.textContent = entry.displayName;

      const scoreTd = document.createElement("td");
      scoreTd.textContent = String(entry.score);

      tr.appendChild(rankTd);
      tr.appendChild(playerTd);
      tr.appendChild(scoreTd);
      tbodyElement.appendChild(tr);
    });
  }
}