// Gör om raderna i kalkylarket till det format som skärmarna använder.
// Trasiga rader hoppas över, så att ett skrivfel i arket inte kan stoppa appen.

export const OVERALLT = 'Överallt';
const MINST_FRAGOR = 5;

/** Arkets kategori blir en av appens fyra. Ord som inte känns igen hamnar i Mat & kuriosa. */
export function tillKategori(ord) {
  const o = String(ord).toLowerCase();
  if (/histor/.test(o)) {
    return 'historia';
  }
  if (/arkitek|konst/.test(o)) {
    return 'arkitektur';
  }
  return /kultur|person|musik/.test(o) ? 'kultur' : 'kuriosa';
}

/** Läser CSV-text, även med citattecken och radbrytningar inuti fält. */
export function lasCsv(text) {
  const rader = [];
  let rad = [];
  let falt = '';
  let citat = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (citat) {
      if (c === '"' && text[i + 1] === '"') {
        falt += '"';
        i++;
      } else if (c === '"') {
        citat = false;
      } else {
        falt += c;
      }
    } else if (c === '"') {
      citat = true;
    } else if (c === ',') {
      rad.push(falt);
      falt = '';
    } else if (c === '\n') {
      rad.push(falt);
      rader.push(rad);
      rad = [];
      falt = '';
    } else if (c !== '\r') {
      falt += c;
    }
  }
  if (falt !== '' || rad.length > 0) {
    rad.push(falt);
    rader.push(rad);
  }
  return rader;
}

const text = v => String(v ?? '').trim();
const tal = v => {
  const n = parseFloat(text(v).replace(',', '.'));
  return Number.isFinite(n) ? n : null;
};
// Google visar "#N/A" eller "Loading..." medan en översättning räknas ut
const oversatt = (v, sv) => {
  const s = text(v);
  return s === '' || s.startsWith('#') || /^(loading|läser in)/i.test(s) ? sv : s;
};

export function kortId(s) {
  let h = 5381;
  for (let i = 0; i < s.length; i++) {
    h = (h * 33 + s.charCodeAt(i)) % 4294967296;
  }
  return h.toString(36);
}

/** ark = {fragor, platser, engelska, tyska}, varje del är en lista av rader med rubrik först. */
export function byggPlatser(ark) {
  const lagen = new Map();
  for (const r of ark.platser.slice(1)) {
    if (text(r[0])) {
      lagen.set(text(r[0]), [tal(r[1]), tal(r[2])]);
    }
  }
  const platser = new Map();
  const sedda = new Set();
  ark.fragor.slice(1).forEach((r, i) => {
    const [visa, plats, kategori, fraga, ratt, ...resten] = r.map(text);
    const fel = resten.slice(0, 3).filter(Boolean);
    const lage = lagen.get(plats);
    if (/^nej$/i.test(visa) || !plats || !kategori || !fraga || !ratt || fel.length === 0 || fel.includes(ratt)) {
      return;
    }
    if (plats !== OVERALLT && (!lage || lage[0] === null || lage[1] === null)) {
      return;
    }
    const en = ark.engelska[i + 1] || [];
    const de = ark.tyska[i + 1] || [];
    const pa = (kolumn, sv) => ({sv, en: oversatt(en[kolumn], sv), de: oversatt(de[kolumn], sv)});
    const kat = tillKategori(kategori);
    const qid = kortId(plats + fraga);
    if (sedda.has(qid)) {
      return;
    }
    sedda.add(qid);
    if (!platser.has(plats)) {
      platser.set(plats, {
        id: plats === OVERALLT ? 'overallt' : kortId(plats),
        category: kat,
        title:
          plats === OVERALLT
            ? {sv: 'Frågor om Malmö', en: 'Questions about Malmö', de: 'Fragen über Malmö'}
            : pa(0, plats),
        latitude: plats === OVERALLT ? null : lage[0],
        longitude: plats === OVERALLT ? null : lage[1],
        questions: [],
      });
    }
    const options = [{id: 'ratt', label: pa(2, ratt)}];
    resten.slice(0, 3).forEach((f, n) => {
      if (f) {
        options.push({id: `fel${n + 1}`, label: pa(3 + n, f)});
      }
    });
    platser.get(plats).questions.push({
      id: qid,
      category: kat,
      type: 'multiple-choice',
      prompt: pa(1, fraga),
      options,
      correctOptionId: 'ratt',
      fact: resten[3] ? pa(6, resten[3]) : null,
    });
  });
  return [...platser.values()];
}

/** Ett hämtat ark används bara om det ser helt ut. */
export function arDugligt(platser) {
  return platser.reduce((s, p) => s + p.questions.length, 0) >= MINST_FRAGOR && platser.some(p => p.latitude !== null);
}

/** Behåller bara frågorna i de valda kategorierna. Inga valda betyder alla. */
export function valjKategorier(platser, kategorier) {
  if (!kategorier || kategorier.length === 0) {
    return platser;
  }
  return platser
    .map(p => {
      const questions = p.questions.filter(q => kategorier.includes(q.category));
      return {...p, questions, category: questions[0]?.category};
    })
    .filter(p => p.questions.length > 0);
}

export function blanda(lista) {
  const a = [...lista];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
