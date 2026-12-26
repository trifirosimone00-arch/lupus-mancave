// Frasi del gufo narratore. {nome}, {a}, {b} vengono sostituiti dal gioco.
// Ogni momento ha più versioni: il gioco ne pesca una a caso, così non si ripete.
window.LINES = {
  benvenuto: [
    "Benvenuti al villaggio. Prendete il telefono e inquadrate il codice sulla TV.",
    "Avvicinatevi al fuoco, viaggiatori. Inquadrate il codice e ditemi il vostro nome."
  ],
  carte: [
    "Guardate la vostra carta, di nascosto. Nessuno deve vedere chi siete davvero.",
    "Girate la carta senza farvi vedere. Da questo momento, fidatevi di nessuno."
  ],
  notte: [
    "Scende la notte sul villaggio. Tutti giù le bende.",
    "Il sole è tramontato. Bende sugli occhi, e silenzio.",
    "Cala il buio. Mettete le bende, e pregate di vedere l'alba."
  ],
  lupi: [
    "Lupi, toglietevi la benda. Avete un minuto e mezzo per scegliere la vostra preda.",
    "Lupi, aprite gli occhi. Il villaggio dorme, e voi avete fame.",
    "Lupi, svegliatevi. Scegliete in silenzio chi non vedrà il mattino."
  ],
  lupiFine: [
    "Lupi, rimettetevi la benda.",
    "Basta così, lupi. Bende giù."
  ],
  veggente: [
    "Veggente, togliti la benda. Su chi posi lo sguardo stanotte?",
    "Veggente, apri gli occhi. La sfera è pronta a risponderti."
  ],
  veggenteFine: ["Veggente, rimettiti la benda."],
  guardia: [
    "Guardia, togliti la benda. Chi difenderai stanotte con il tuo scudo?",
    "Guardia, svegliati. Scegli chi proteggere fino all'alba."
  ],
  guardiaFine: ["Guardia, rimettiti la benda."],
  medium: [
    "Medium, togliti la benda e accendi la candela. Gli spiriti hanno qualcosa da dirti.",
    "Medium, apri gli occhi. Ascolta cosa sussurrano gli spiriti."
  ],
  mediumFine: ["Medium, rimettiti la benda."],
  alba: [
    "Suona la campana. È l'alba: togliete tutti la benda.",
    "Il sole sorge sul villaggio. Via le bende."
  ],
  morto: [
    "Stanotte la casa di {nome} è andata a fuoco. {nome} non c'è più.",
    "Brutte notizie: {nome} non si è svegliato. I lupi sono passati di lì.",
    "Il villaggio piange {nome}. Qualcuno, qui in mezzo, sa benissimo chi è stato."
  ],
  salvato: [
    "Stanotte nessuno è morto. Il villaggio si sveglia tutto intero.",
    "Miracolo: tutti vivi! Stanotte nessuna casa è bruciata."
  ],
  nessunaPreda: [
    "Stanotte nessuno è morto. Il villaggio si sveglia tutto intero.",
    "Miracolo: tutti vivi! Stanotte nessuna casa è bruciata."
  ],
  turni: [
    "Ora, a turno, ognuno dica chi sospetta e perché. Il sospetto, alla fine, diventa il vostro voto.",
    "Giro di sospetti. Uno alla volta: chi è il lupo, secondo voi? E ricordate, il sospetto diventa voto."
  ],
  turno: [
    "Tocca a {nome}.",
    "{nome}, la parola a te.",
    "Sentiamo {nome}.",
    "{nome}, chi sospetti?"
  ],
  discussione: [
    "Adesso discussione libera. Accusatevi pure, tutti contro tutti.",
    "Via alla discussione. Fatevi sentire, e guardatevi bene in faccia."
  ],
  voto: [
    "Basta parlare. Votate sul telefono chi volete cacciare. È un voto segreto.",
    "È il momento del voto. Segreto, sul telefono. Nessuno vede cosa votate."
  ],
  lettura: [
    "Leggo i voti.",
    "Vediamo cosa ha deciso il villaggio."
  ],
  unVoto: ["Un voto per {nome}.", "{nome}.", "Ancora {nome}.", "Un altro per {nome}."],
  nessunVoto: ["Nessuno ha votato. Il villaggio è troppo spaventato per decidere. Torna la notte."],
  ballottaggio: [
    "{a} e {b} sono i più votati. Si va al faccia a faccia!",
    "Faccia a faccia tra {a} e {b}. Il villaggio deciderà chi dei due se ne va."
  ],
  mitomane: ["Mitomane, togliti la benda. Indica chi vuoi imitare: prenderai il suo ruolo, se ne vale la pena."],
  mitomaneFine: ["Mitomane, ora sai chi sei. Rimettiti la benda."],
  civetta: ["Civetta, apri gli occhi. Indica chi domani dovrà per forza finire al faccia a faccia."],
  civettaFine: ["Civetta, rimettiti la benda."],
  civettaIndica: ["La civetta stanotte ha indicato {nome}: anche lui va dritto al faccia a faccia."],
  // l'Oste: ogni notte offre da bere a uno
  oste: ["Oste, togliti la benda. A chi offri da bere stanotte?"],
  osteFine: ["Oste, chiudi la locanda e rimettiti la benda."],
  osteOffre: ["Stanotte l'Oste ha offerto da bere a {nome}. {nome}, alla salute!"],
  osteOffreTanti: ["Stanotte l'Oste ha offerto da bere a {lista}. Alla salute!"],
  osteUltimo: ["Stanotte l'Oste aveva offerto da bere proprio a {nome}. Un ultimo sorso, {nome}, e poi silenzio."],
  osteTelefono: ["Prima di mettere la benda, date tutti un'occhiata al telefono."],
  osteBevutoUno: ["E il più bevuto della serata è {lista}!"],
  osteBevutoTanti: ["E i più bevuti della serata sono {lista}!"],
  vinceCriceto: ["Sorpresa! Il criceto mannaro è ancora vivo: vince lui, e tutti gli altri perdono!"],
  ballottaggioUno: ["Solo {a} ha preso voti. Può portarsi dietro qualcuno al faccia a faccia, oppure affrontare il villaggio da solo."],
  ballottaggioTanti: ["Al faccia a faccia vanno {lista}."],
  spareggio: [
    "{sure}Per l'ultimo posto c'è un pareggio tra {lista}. Si va al ballottaggio: votino veloce, solo tra loro!",
    "{sure}Pareggio tra {lista}. Ballottaggio: votate sul telefono chi va al faccia a faccia."
  ],
  spareggioPari: ["Ancora pari. Allora al faccia a faccia ci andate tutti: {lista}."],
  portati: ["Ecco chi c'è al faccia a faccia: {lista}."],
  faccia: [
    "Faccia a faccia! {lista}: difendetevi. Gli altri possono fare domande. Uno alla volta!",
    "Che il faccia a faccia abbia inizio. {lista}, convinceteci."
  ],
  votoBallottaggio: [
    "Basta così. Votate chi deve uscire. Solo tra chi è al faccia a faccia.",
    "Ultimo voto della giornata. Scegliete chi deve lasciare il villaggio."
  ],
  pareggio: ["Pareggio! Si rivota, solo tra {lista}."],
  pareggioFinale: ["Ancora pareggio. Il villaggio non riesce a decidere: oggi non esce nessuno."],
  esce: [
    "Il villaggio ha deciso: {nome} esce. Da adesso, {nome}, non puoi più parlare.",
    "{nome}, il villaggio ti caccia. Esci in silenzio: da adesso non puoi più parlare."
  ],
  addio: [
    "Addio, {nome}. Nessuno saprà mai cos'eri davvero.",
    "Fuoco alla casa di {nome}. Lupo o innocente? Lo sapremo solo alla fine."
  ],
  vinceVillaggio: [
    "L'ultimo lupo è stato scacciato. Il villaggio è salvo: che la festa cominci!"
  ],
  vinconoLupi: [
    "Troppo tardi. Il villaggio è caduto, e stanotte la luna è dei lupi."
  ],
  carteFinali: ["Ed ecco, finalmente, chi era chi."]
};
