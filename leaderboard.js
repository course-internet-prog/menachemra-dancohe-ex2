/* Manages the leaderboard of the 3 best scores since the page was loaded. */
export class Leaderboard {
  constructor(maxEntries = 3) {
    this.maxEntries = maxEntries;
    this.entries = [];
  }

  /*
   * Records a score (one score per player: their best) and returns:
   * - improved: true if this game created or improved the player's best score;
   * - bestScore: the player's best score after this game;
   * - ranked / rank: the rank obtained by THIS game (only if improved), or null outside the top.
   * If the game does not beat the player's record, the leaderboard is unchanged and ranked is false,
   * so that a rank earned by an older game is not announced.
   */
  recordScore({ displayName, normalizedKey, score }) {
    const cleanKey = String(normalizedKey).toLowerCase();
    const numericScore = Number(score);

    const previous = this.entries.find((item) => item.normalizedKey === cleanKey);
    const improved = !previous || numericScore > previous.score;

    if (improved) {
      this.entries = this.entries.filter((item) => item.normalizedKey !== cleanKey);
      this.entries.push({ displayName, normalizedKey: cleanKey, score: numericScore });
      this.entries.sort((a, b) => b.score - a.score);
    }

    const rankIndex = this.entries.findIndex((item) => item.normalizedKey === cleanKey);
    const isTopRanked = improved && rankIndex < this.maxEntries;

    return {
      score: numericScore,
      improved,
      bestScore: this.entries[rankIndex].score,
      ranked: isTopRanked,
      rank: isTopRanked ? rankIndex + 1 : null,
      totalPlayers: this.entries.length
    };
  }

  /* Returns a copy of the best scores to display. */
  getTopScores() {
    return this.entries.slice(0, this.maxEntries).map((item) => ({ ...item }));
  }

  /* Renders the table rows into the given tbody element. */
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