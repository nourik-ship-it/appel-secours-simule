/* Opérateur sans IA : repère ce qui a été dit, demande ce qui manque, puis prépare le bilan.
   L'opérateur ne reçoit jamais la situation. Seul bilan() la reçoit. */
(function (root) {
const norm = s => (s || '').toLowerCase().replace(/œ/g, 'oe').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/(\d)\s*°/g, '$1 degres ').replace(/[^a-z0-9]+/g, ' ').trim();
const NB = '(?:un|une|deux|trois|quatre|cinq|six|sept|huit|neuf|dix|plusieurs|\\d+)';
const tel = raw => ((raw || '').match(/(?:\+33|0)[\s.\-]*[1-9](?:[\s.\-]*\d){8}/) || [''])[0].replace(/\D/g, '').replace(/^33/, '0');

const conscience = t => {
  t = t.replace(/(bras|jambes?|main|pied|cote|doigts?)( \w+)?( ne)? (repond|reagi)\w* (pas|plus)/g, '');
  if (/conscien/.test(t) && !/inconscien|(pas|plus) (tres |vraiment )?conscien/.test(t)) return 'oui';
  if (/inconscien|pas conscien|plus conscien|sans connaissance|perdu connaissance|evanoui|(repond|reagi[ts]?|reaction)( \w+)? (pas|plus)\b|(aucune|pas de) (reponse|reaction)|(repond|reagit) a rien/.test(t)) return 'non';
  if (/\bconscien|\b(il|elle|victime|homme|femme|enfant|collegue|plongeur|plongeuse) (me |nous |vous |lui )?(repond|parle|crie|pleure|dit|se plaint)|repond (bien|quand|a mes)|\bme (repond|parle)/.test(t)) return 'oui';
  return '';
};
const respiration = t => {
  if (/respir\w* (pas|plus) (tres |vraiment |trop )?(bien|normalement|correctement)|respir\w* (tres |plus |assez |un peu )?(mal|vite|fort|lentement|difficilement)|(mal|du mal|difficulte\w*|peine|gene) (a |pour )?(la )?respir/.test(t)) return 'mal';
  if (/respir\w*( \w+)? (pas|plus)\b|(pas de|aucune|sans|plus de) respiration|arret (cardiaque|respiratoire|cardio)|poitrine (ne )?(se )?souleve pas/.test(t)) return 'non';
  if (/respir/.test(t)) return 'oui';
  return '';
};
const re = r => t => r.test(t) ? 'dit' : '';
const RUE = /\b(rue|avenue|boulevard|allee|impasse|chemin|place|quai|route|departementale|nationale|autoroute|carrefour)\b( \w+)+/;

/* det : repérage spontané. rep : repérage plus souple quand la question vient d'être posée. */
const C = {
  lieu: { n: 'le lieu précis', q: 'Donnez-moi l’adresse exacte, avec la ville.', r: 'Soyez plus précis : la rue, la ville, et l’endroit exact sur place.', c: 'L’adresse exacte ?', det: re(RUE) },
  numero: { n: 'le numéro de rappel', q: 'À quel numéro puis-je vous rappeler ?', r: 'Je n’ai pas le numéro complet. Redonnez-le-moi, chiffre par chiffre.', c: 'Votre numéro ?', raw: 1, det: x => tel(x) ? 'dit' : '', rep: x => (x.match(/\d/g) || []).length >= 8 ? 'dit' : '' },
  nature: { n: 'ce qui s’est passé', q: 'Que s’est-il passé ?', r: 'Expliquez-moi en quelques mots ce qui est arrivé.', c: 'Que s’est-il passé ?',
    det: re(/tombe|chute|accident|malaise|coupe (a|au|avec|la|le|profonde)|coupure|entaille|saign|sang\b|brul|electri|electrocut|ecras|enseveli|eboul|sectionn|douleur|effondr|ecroul|arret card|renvers|percut|\bavc\b|paralys|intoxi|avale|deboucheur|\ba bu\b|noyade|fourmi|inconscient|s est (blesse|coupe)|surpression|decompression|respire (pas|plus)\b|essouffl|vertige/), rep: t => t.split(' ').length > 2 ? 'dit' : '' },
  conscience: { n: 'la conscience', q: 'Est-ce que la victime vous répond ?', r: 'Parlez-lui, demandez-lui de serrer votre main. Est-ce qu’elle réagit ?', c: 'Elle vous répond ?', det: conscience, on: 1 },
  respiration: { n: 'la respiration', q: 'Est-ce qu’elle respire ?', r: 'Regardez si sa poitrine se soulève, pendant dix secondes. Est-ce qu’elle respire ?', c: 'Elle respire ?', det: respiration, on: 1 },
  nb: { n: 'le nombre de victimes', q: 'Combien y a-t-il de victimes ?', r: 'Combien de personnes sont blessées ou malades, au total ?', c: 'Combien de victimes ?',
    det: re(new RegExp('\\b' + NB + ' (seule? )?(autres? )?(victimes?|blesses?|personnes? (blesse|touche|concerne|au sol|inconscient)\\w*)|\\b(une|un) seule?\\b')), rep: re(new RegExp('\\b' + NB + '\\b|seule?|personne d autre')) },
  danger: { n: 'le danger persistant', q: 'Y a-t-il encore un danger sur place ?', r: 'Est-ce que quelque chose peut encore blesser quelqu’un ?', c: 'Encore un danger ?',
    det: re(/danger|risque|securis|balis|courant (est |a ete )?coupe|coupe (le|du) courant|debranch|a l arret|arrete la|eloigne|ecarte tout|peut encore|triangle|feux de detresse|circul/), on: 1, rep: re(/\w/) },
  gestes: { n: 'les gestes déjà faits', q: 'Qu’avez-vous déjà fait ?', r: 'Quels gestes avez-vous commencés ?', c: 'Qu’avez-vous fait ?',
    det: re(/massage|\bmasse\b|reanim|defibrillateur|comprim|appui|appuy|allong|couvert\w* (de|avec|d)|on l a couvert|couverture|maintien|tient la tete|refroid|arros|\bpls\b|position laterale|garrot|pansement|oxygene|\bo2\b|au repos|installe|pas fait (boire|vomir)/), rep: t => /^(non|rien|pas encore|aucun)/.test(t) && t.split(' ').length < 4 ? '' : 'dit' },
  nom: { n: 'votre nom', q: 'Quel est votre nom ?', r: 'Votre nom, s’il vous plaît ?', c: 'Votre nom ?', det: re(/je m appelle|mon nom|je suis (monsieur|madame|mademoiselle)|\bnom de famille/), rep: re(/[a-z]{2}/) },
  accueil: { n: 'l’accueil des secours', q: 'Comment les secours vont-ils vous trouver en arrivant ?', r: '', c: 'Comment vous trouver ?',
    det: re(/accueil|guider|a (votre|leur) rencontre|au devant|attend\w* (les secours|a l entree|au portail|devant|dehors|dans la rue)|(vous|les) attend/), rep: re(/entree|portail|envoi|envoy|quelqu un|collegue|devant|\bva\b|dehors/) },
  navire: { n: 'le nom du navire', q: 'Quel est le nom de votre navire ?', r: 'Répétez le nom du navire.', c: 'Nom du navire ?', det: t => nav(t) ? 'dit' : '', rep: re(/[a-z]{3}/) },
  position: { n: 'la position', q: 'Quelle est votre position exacte ?', r: 'Donnez votre latitude et votre longitude, ou un repère précis.', c: 'Votre position ?', det: re(/\d+ degres|\d+ \w* ?(nord|est|ouest)\b|latitude|longitude|\bsec des\b|au large d|milles? (de|du|au)/), rep: re(/\d|sec d|large|pointe|ile|cap|baie/) },
  symptomes: { n: 'les symptômes', q: 'Quels sont les symptômes exacts ?', r: 'Décrivez ce que ressent la victime, ou ce que vous voyez.', c: 'Quels symptômes ?', det: re(/fourmi|sent (plus|pas)|paraly|touss|\btoux|sang|crach|vertige|vomi|mousse|douleur|mal (a|au|aux) (la |l )?(poitrine|tete|dos|ventre|jambe|bras|oreille)|fatigue|essouff|entend mal|difficulte/), rep: t => t.split(' ').length > 1 ? 'dit' : '' },
  quand: { n: 'l’heure de début', q: 'Depuis quand a-t-elle ces symptômes ?', r: 'À peu près depuis combien de minutes ?', c: 'Depuis quand ?', det: re(/depuis (\w+ )?\d+|depuis (la|sa|une|dix|cinq)|il y a \d+ (min|heure)|\d+ minutes apres|(a|des) la sortie|(a|des) la remontee/), rep: re(/\d|une|cinq|dix|quinze|vingt|trente|tout de suite|sortie|remontee|sorti/) },
  profondeur: { n: 'la profondeur', q: 'À quelle profondeur a-t-elle plongé ?', r: 'La profondeur maximale, en mètres ?', c: 'Quelle profondeur ?', det: re(/\d+ ?(m|metres?)\b/), rep: re(/\d|vingt|trente|quarante|quinze|dix/) },
  duree: { n: 'la durée de plongée', q: 'Combien de temps a duré la plongée ?', r: 'La durée totale, en minutes ?', c: 'Quelle durée ?', det: re(/\d+ ?(mn|min|minutes?) (de plongee|au total|au fond|d immersion)|plongee (de|d une duree de|pendant|a dure) (\w+ )?\d+ ?(mn|min)|(duree|metres?)( \w+)? \d+ ?(mn|min)/), rep: re(/\d|vingt|trente|quarante|quinze|dix|heure/) },
  remontee: { n: 'la remontée', q: 'Comment s’est passée la remontée ?', r: 'Remontée normale ou rapide ? Les paliers ont-ils été faits ?', c: 'Et la remontée ?', det: re(/palier|remontee? (trop )?(rapide|normale|panique|lente|sans|en|a vitesse|controlee|brutale)|vitesse (normale|de remontee)|remonte (trop )?(vite|sans|inconscient|normalement|essouffl)|sans expirer/), rep: re(/\w{3}/) },
  aleau: { n: 'les plongeurs encore à l’eau', q: 'Reste-t-il des plongeurs à l’eau ?', r: 'Tous vos plongeurs sont-ils remontés à bord ?', c: 'Encore des plongeurs à l’eau ?', det: re(/(encore|sont|reste\w*|est) (a|dans) l eau|palanquee|(tout le monde|tous|toutes)( \w+)? (est |sont )?(remontes? )?a bord|personne (a|dans) l eau|(sont|tous) sortis/), on: 1, rep: re(/\w/) },
  manoeuvre: { n: 'la capacité à manœuvrer', q: 'Votre navire peut-il manœuvrer ?', r: 'Pouvez-vous faire route si je vous le demande ?', c: 'Pouvez-vous manœuvrer ?', det: re(/manoeuvr|quitter (le site|la zone)|faire route|rentrer au port/), on: 1, rep: re(/\w/) }
};
const STOP = /^(de|du|le|la|les|a|au|en|est|et|un|une|il|on|je|nous|qui|sur|avec|mayday|pan|cross|navire|bateau|plongee|peut|pour|dans|nom|position|urgence|moniteur|directeur)$/;
function nav(t) {
  const m = t.match(/(?:\bici|navire|bateau de plongee|bateau|vedette|voilier|zodiac)(?: (?:le|la|du|au|nom|de|plongee|bateau|navire|nomme|s|appelle|est))* (\w{3,})/);
  return m && !STOP.test(m[1]) && !/^\d/.test(m[1]) ? m[1][0].toUpperCase() + m[1].slice(1) : '';
}
const OUI = /^(oui|ouais|si|exact|affirmatif|tout a fait|absolument)\b/, NON = /^(non|pas du tout|negatif|aucun|rien|plus rien)\b/;
const SAISPAS = /(sais|sait) pas|aucune idee|pas (sur|sure|certain)\b|je (ne )?(vois|peux) pas (dire|voir)/;
const REPETE = /^(quoi|comment|pardon|hein|vous dites)$|repete[zr]|pas (compris|entendu)|vous dites quoi/;

class Operateur {
  /* o : {filiere, num, vhf, style} — jamais la situation */
  constructor(o) {
    this.o = o; this.cross = !!o.vhf || o.num === '196'; this.f = {}; this.asked = null; this.rel = {}; this.fait = {};
    this.fini = false; this.tours = 0; this.nav = ''; this.ack = 0; this.repete = { lieu: 1, position: 1, numero: 1 };
    this.ordre = this.cross
      ? ['navire', 'position', ...(o.vhf ? [] : ['numero']), 'nature', 'conscience', 'respiration', 'nb', 'profondeur', 'duree', 'remontee', 'aleau', 'manoeuvre', 'symptomes', 'quand', 'gestes']
      : ['lieu', 'numero', 'nature', 'conscience', 'respiration', 'nb', 'danger', 'gestes', ...(o.filiere === 'rifa' ? ['profondeur', 'duree', 'remontee', 'quand'] : []), 'nom', 'accueil'];
  }
  accueil() {
    return { 15: 'SAMU, Centre 15, bonjour. Je vous écoute.', 18: 'Sapeurs-pompiers, bonjour. Je vous écoute.', 112: '112, numéro d’urgence, bonjour. Je vous écoute.', 196: 'CROSS, bonjour. Je vous écoute.' }[this.o.num] || 'Je vous écoute.';
  }
  noter(k, v, n, dit) { const a = this.f[k]; if (!a) this.f[k] = { v, n, dit }; else if (v !== 'dit' && v !== a.v) { a.v = v; a.dit = dit; } else if (a.n === 0) { a.v = v; a.n = n; a.dit = dit; } }
  lire(brut) {
    const t = norm(brut), k = this.asked; let ok = false;
    for (const i of Object.keys(C)) {
      const c = C[i], v = c.det(c.raw ? brut : t);
      if (v) { if (i === k) ok = true; this.noter(i, v, i === k ? 1 : 2, brut); }
    }
    if (nav(t) && !this.nav && this.cross) this.nav = nav(t);
    if (k && !ok) {
      const c = C[k]; let v = '';
      if (SAISPAS.test(t)) v = '';
      else if (c.on && OUI.test(t)) v = 'oui';
      else if (c.on && NON.test(t)) v = 'non';
      else if (c.rep) v = c.rep(c.raw ? brut : t);
      if (v) { ok = true; this.noter(k, v, 1, brut); if (k === 'navire' && !this.nav) { const w = t.split(' ').filter(x => x.length > 2 && !STOP.test(x)); if (w.length && w.length < 4) this.nav = w[w.length - 1][0].toUpperCase() + w[w.length - 1].slice(1); } }
    }
    return ok;
  }
  question(k, relance) {
    const c = C[k]; this.asked = k;
    return relance && c.r ? c.r : this.o.style === 'presse' ? c.c : c.q;
  }
  suivante() {
    const manque = this.ordre.filter(k => !this.f[k]), grave = this.f.conscience?.v === 'non' || ['non', 'mal'].includes(this.f.respiration?.v);
    const base = this.cross ? 'position' : 'lieu';
    if (grave && this.f[base]) for (const k of ['conscience', 'respiration']) if (manque.includes(k)) return k;
    return manque[0];
  }
  dire(s, fin) {
    if (this.o.vhf) { s = (this.nav && !/^CROSS/.test(s) ? this.nav + ', CROSS. ' : 'CROSS. ') + s + (fin ? ' Terminé.' : ' À vous.'); }
    return { texte: s, fin: !!fin };
  }
  repondre(brut) {
    const t = norm(brut); this.tours++;
    if (/(vraie|reelle|veritable) urgence|urgence (reelle|vraie)|(pas|plus) (un |une )?(exercice|simulation)|vraiment (un accident|une urgence)|pour de vrai/.test(t)) {
      return { texte: this.cross ? 'Ceci est une simulation. Appelez le 196 sur votre téléphone, ou le canal 16 sur votre vraie VHF.' : 'Ceci est une simulation. Raccrochez et composez le 15 sur votre téléphone.', fin: true };
    }
    if (this.fini) return this.dire(this.cross ? 'Bien reçu, c’est noté. Restez en veille.' : 'C’est noté, je transmets. Vous pouvez raccrocher.', true);
    const k = this.asked;
    if (k && REPETE.test(t)) return this.dire(this.question(k));
    const avant = k && this.f[k], ok = this.lire(brut), pre = [];

    // Détresse vitale : la consigne passe avant toute question.
    const arret = this.f.respiration?.v === 'non' && this.f.conscience?.v !== 'oui';
    if (arret && !this.fait.rcp) {
      this.fait.rcp = 1;
      pre.push(/massage|\bmasse\b|reanim/.test(norm(Object.values(this.f).map(x => x.dit).join(' ')))
        ? 'Continuez le massage cardiaque sans vous arrêter, et utilisez le défibrillateur dès qu’il est là.'
        : 'Commencez tout de suite le massage cardiaque, et faites apporter un défibrillateur.');
    } else if (/(quoi|que) (faire|dois je|doit on|je fais)|qu est ce (que je|qu on) (dois|doit|fais|fait)|je fais quoi/.test(t)) pre.push('Continuez les gestes appris en formation, et ne la laissez pas seule.');
    else if (/medicament|aspirine|doliprane|paracetamol|ventoline/.test(t)) pre.push('Ne donnez rien sans l’avis du médecin. Je lui transmets.');
    else if (/vous arrivez|combien de temps|depeche|faites vite|venez vite/.test(t) && !this.fait.vite) { this.fait.vite = 1; pre.push('Je m’occupe de vous. Répondez-moi, cela ne retarde pas les secours.'); }
    else if (/mon dieu|panique|au secours|j ai peur|va mourir/.test(t) && !this.fait.calme) { this.fait.calme = 1; pre.push('Restez calme, je suis avec vous.'); }

    // Mauvaise liaison : fait répéter une ou deux informations importantes.
    if (this.o.style === 'ligne') for (const x of ['lieu', 'position', 'numero']) if (this.f[x] && this.repete[x] && this.ordre.includes(x) && !pre.length) {
      this.repete[x] = 0; this.asked = x;
      return this.dire('Je vous entends très mal. Répétez ' + { lieu: 'l’adresse', position: 'votre position', numero: 'le numéro' }[x] + ', lentement.');
    }
    // Réponse absente ou vague : une seule relance, puis on avance.
    if (k && !ok && !avant) {
      if (!this.rel[k] && C[k].r) { this.rel[k] = 1; return this.dire([...pre, this.question(k, true)].join(' ')); }
      this.f[k] = { v: '', n: 0, dit: brut };
    }
    const s = this.suivante();
    if (!s) {
      this.fini = true; this.asked = null;
      return this.dire([...pre, this.cross
        ? 'C’est noté. Le médecin régulateur est associé et les moyens sont engagés. Signalez toute évolution.' + (this.o.vhf ? ' Restez en veille sur le canal 16.' : ' Vous pouvez raccrocher.')
        : 'C’est noté, je transmets au médecin régulateur et les secours partent.' + (this.f.accueil?.n ? '' : ' Envoyez quelqu’un les accueillir.') + ' Rappelez si l’état change. Vous pouvez raccrocher.'].join(' '), true);
    }
    if (!pre.length && this.o.style !== 'presse' && this.tours > 1 && ok) { const A = ['D’accord.', 'C’est noté.', 'Bien.']; if (this.ack++ % 2 === 0) pre.push(A[(this.ack >> 1) % 3]); }
    return this.dire([...pre, this.question(s)].join(' '));
  }
}

const court = s => { s = (s || '').trim(); return s.length > 110 ? s.slice(0, 107) + '…' : s; };
/* Regroupe les informations par critère et compare avec la situation. */
const GROUPES = { id: ['nom', 'numero'], lieu: ['lieu'], nature: ['nature'], risque: ['danger'], nb: ['nb'], etat: ['conscience', 'respiration'], gestes: ['gestes'], accueil: ['accueil'], plongee: ['profondeur', 'duree', 'remontee'], support: ['aleau', 'manoeuvre'] };
function bilan(op, o) { // o : {criteres:[cle], situation, lieu, tel, premier, mayday}
  const F = op.f, res = {}, sit = norm(o.situation);
  for (const k of o.criteres) {
    if (k === 'fin' || k === 'moyen') continue;
    if (k === 'appel') {
      const t = norm(o.premier), nb = (t.match(o.mayday === 'PAN PAN' ? /pan ?pan|panne panne/g : /may ?day|m aider|mai dai/g) || []).length, nv = op.nav ? (t.match(new RegExp(norm(op.nav), 'g')) || []).length : 0;
      res[k] = { n: nb >= 3 && nv >= 2 ? 2 : nb ? 1 : 0, c: nb ? `${o.mayday} entendu ${nb} fois, nom du navire ${nv} fois.` : `${o.mayday} non entendu dans le premier message.` }; continue;
    }
    let g = GROUPES[k];
    if (k === 'lieu' && op.cross) g = ['navire', 'position'];
    if (k === 'etat' && o.filiere === 'rifa') g = [...g, 'symptomes', 'quand'];
    const ok = g.filter(x => F[x] && F[x].n > 0), non = g.filter(x => !ok.includes(x));
    let n = !ok.length ? 0 : non.length || ok.some(x => F[x].n === 1) ? 1 : 2, c = '';
    if (ok.length) c = new Set(ok.map(x => F[x].dit)).size === 1 ? '« ' + court(F[ok[0]].dit) + ' »' : ok.map(x => { const l = C[x].n.replace(/^(le |la |l’|les |votre )/, ''); return l[0].toUpperCase() + l.slice(1) + ' : « ' + court(F[x].dit) + ' »'; }).join('. ');
    if (ok.length && non.length) c += ' Il manque : ' + non.map(x => C[x].n).join(', ') + '.';
    if (!ok.length && F[g[0]]?.dit) c = 'Réponse peu claire : « ' + court(F[g[0]].dit) + ' »';
    if (k === 'etat') {
      const vc = conscience(sit), vr = respiration(sit), al = [];
      if (F.conscience?.v && vc && F.conscience.v !== vc) al.push('la victime est ' + (vc === 'oui' ? 'consciente' : 'inconsciente'));
      if (F.respiration?.v && vr && (F.respiration.v === 'non') !== (vr === 'non')) al.push(vr === 'non' ? 'elle ne respire pas' : 'elle respire');
      if (al.length) { n = 0; c += ' À vérifier, la fiche dit : ' + al.join(', ') + '.'; }
    }
    if (k === 'id' && F.numero?.n) { const a = tel(F.numero.dit), b = tel(o.tel); if (a && b && a !== b) { n = Math.min(n, 1); c += ' Le numéro donné n’est pas celui de la fiche.'; } }
    if (k === 'lieu' && ok.length && o.lieu) {
      const w = [...new Set(norm(o.lieu).split(' ').filter(x => x.length > 3 || /^\d+$/.test(x)))], dit = norm(Object.values(F).map(x => x.dit).join(' ')) + ' ' + norm(o.tout), v = w.filter(x => !dit.includes(x));
      if (w.length && v.length > w.length * .5) { n = Math.min(n, 1); c += ' Peu d’éléments de la fiche ont été reconnus : à vérifier.'; }
    }
    res[k] = { n, c };
  }
  return res;
}
const API = { Operateur, bilan, norm, conscience, respiration, tel };
if (typeof module !== 'undefined') module.exports = API; else root.Moteur = API;
})(this);
