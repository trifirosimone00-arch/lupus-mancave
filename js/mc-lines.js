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
    "Ora, a turno, ognuno dica chi sospetta e perché. Niente voti, solo accuse.",
    "Giro di sospetti. Uno alla volta: chi è il lupo, secondo voi?"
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
  carteFinali: ["Ed ecco, finalmente, chi era chi."],
  // ---- versione Mancave ----
  soffiata: ["Stanotte qualcuno ha ricevuto una soffiata.", "Una voce nella notte: qualcuno ha ricevuto una soffiata."],
  ululatoAlba: ["Stanotte, appena i lupi hanno scelto la vittima, tre corvi hanno gracchiato dai vostri telefoni. Due erano lupi… e uno era innocente. Chi di voi ha le orecchie buone?"],
  ululatoAlbaUno: ["Stanotte, appena il lupo ha scelto la vittima, due corvi hanno gracchiato dai vostri telefoni. Uno era il lupo… l'altro era innocente. Chi di voi ha le orecchie buone?"],
  soffiataNiente: ["Stanotte i lupi non hanno fatto vittime: niente soffiata."],
  soffiataPrima: ["Niente soffiata stamattina: nessuno ha ancora votato. Dalla prossima notte, chi muore lascerà una voce."],
  sindacoCandidature: ["Il villaggio ha bisogno di un sindaco. Chi vuole candidarsi, lo dica sul telefono."],
  sindacoNessuno: ["Nessuno si è candidato. Allora votate tra tutti, in segreto."],
  sindacoCandidati: ["Si sono candidati {lista}. Votate in segreto sul telefono."],
  sindacoEletto: ["Il nuovo sindaco è {nome}. Il suo voto vale doppio. Ma nessuno sa da che parte sta."],
  sindacoMorto: ["Il villaggio è senza sindaco. Oggi se ne elegge un altro."],
  sindacoVia: ["Siamo rimasti in pochi: il sindaco non serve più. Da adesso ogni voto vale uno."],
  turniMC: ["Ora, a turno, ognuno dica la sua. Niente voti per adesso: si vota dopo, in segreto.", "Giro di parola. Uno alla volta: chi è il lupo, secondo voi? Il voto arriva dopo, in segreto."],
  votoMC: ["È il momento del voto. Segreto, sul telefono. Io dirò solo i numeri, mai chi ha votato chi."],
  sindacoPari: ["Pareggio tra {lista}! Si rivota, solo tra loro."],
  sindacoNiente: ["Ancora pari. Oggi il villaggio resta senza sindaco: ci riproviamo domani."],
  cassaforteAperta: ["Stanotte i lupi hanno assaltato la cassaforte… e l'hanno aperta! Qualcuno, tra voi, da stanotte non ha più il suo potere."],
  cassaforteFallita: ["Villaggio, stanotte i lupi hanno provato ad assaltare la cassaforte… e hanno fallito. Da adesso i miei due guardiani non si muovono più da lì: nessun lupo ci riproverà."],
  scudoSalva: ["{nome} aveva uno scudo! Il voto non lo tocca: oggi non esce nessuno."]
};
