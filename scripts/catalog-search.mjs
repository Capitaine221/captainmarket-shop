// Recherche du catalogue. La fonction est aussi copiée telle quelle dans la page (toString),
// elle doit donc rester autonome : rien d'importé, rien de déclaré en dehors d'elle.
export function createSearch(entries) {
  // Mots français (ou usuels) ajoutés aux produits qui contiennent le mot anglais.
  const extra = {
    tee: 'tshirt chandail haut', tshirt: 'tee chandail haut', tshirts: 'tee chandail haut',
    hoodie: 'sweat capuche coton ouate', hoodies: 'sweat capuche coton ouate',
    perfume: 'parfum fragrance', perfumes: 'parfum fragrance',
    shorts: 'short', jorts: 'short jean', jeans: 'jean pantalon', pants: 'pantalon',
    jackets: 'veste manteau', sneakers: 'souliers chaussures espadrilles',
    black: 'noir', blue: 'bleu', red: 'rouge', pink: 'rose', green: 'vert', yellow: 'jaune',
    purple: 'violet mauve', navy: 'marine', plaid: 'carreaux', women: 'femme', men: 'homme',
    cross: 'croix', horseshoe: 'fer cheval', zip: 'fermeture',
  };

  const clean = text => String(text).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/t[\s-]+shirt/g, 'tshirt').split(/[^a-z0-9]+/).filter(Boolean);
  // « B4P3 » se lit « bape », « CHR0M3 H34RTS » se lit « chrome hearts ».
  const unleet = word => /[a-z]/.test(word)
    ? word.replace(/0/g, 'o').replace(/1/g, 'i').replace(/3/g, 'e').replace(/4/g, 'a') : word;

  function wordsOf(text) {
    const words = new Set();
    for (const raw of clean(text)) {
      for (const word of [raw, unleet(raw)]) {
        words.add(word);
        if (Object.prototype.hasOwnProperty.call(extra, word)) extra[word].split(' ').forEach(w => words.add(w));
      }
    }
    return [...words];
  }

  // Nombre de fautes entre deux mots (lettre en trop, manquante, fausse ou inversée).
  function distance(a, b) {
    let before = [], previous = [...Array(b.length + 1).keys()];
    for (let i = 1; i <= a.length; i++) {
      const row = [i];
      for (let j = 1; j <= b.length; j++) {
        row[j] = Math.min(previous[j] + 1, row[j - 1] + 1, previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], before[j - 2] + 1);
      }
      before = previous;
      previous = row;
    }
    return previous[b.length];
  }

  function scoreWord(query, words) {
    let best = 0;
    const slack = query.length >= 7 ? 2 : query.length >= 4 ? 1 : 0;
    for (const word of words) {
      if (word === query) return 10;
      if (word.startsWith(query)) best = Math.max(best, 8);
      else if (query.length >= 3 && word.includes(query)) best = Math.max(best, 5);
      else if (slack) {
        // Compare aussi au début du mot : la personne n'a pas fini de taper.
        const near = Math.min(distance(query, word), distance(query, word.slice(0, query.length)),
          distance(query, word.slice(0, query.length + 1)));
        if (near <= slack) best = Math.max(best, 4 - near);
      }
    }
    return best;
  }

  const index = entries.map(e => ({ id: e.id, title: wordsOf(e.title), other: wordsOf(e.other || '') }));

  return function search(text) {
    const query = clean(text).map(unleet);
    if (!query.length) return [];
    const found = [];
    index.forEach((item, order) => {
      let total = 0;
      for (const word of query) {
        const score = Math.max(scoreWord(word, item.title) * 2, scoreWord(word, item.other));
        if (!score) return;
        total += score;
      }
      found.push({ id: item.id, score: total, order });
    });
    return found.sort((a, b) => b.score - a.score || a.order - b.order).map(f => f.id);
  };
}
