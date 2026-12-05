---
id: go-no-go-criteria-gefaseerde-uitrol
title: Go/no-go-criteria voor een gefaseerde uitrol vastleggen
category: ontwerp
subcategory: Implementatie en overdracht
description: Een gefaseerde uitrol opdelen in pilot-, uitbreidings- en eindfase en per fase meetbare go/no-go-criteria afspreken voordat de volgende groep gebruikers of systemen aan de beurt is.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Projectaanpak, Wijzigingsbeheer]
tags: [go/no-go, go no go, gefaseerde uitrol, fasering, pilot, pilotgroep, phased rollout, ringen, rings, implementatieplan, uitrolplan, stopcriteria, acceptatiecriteria, besluitmoment, uitrol, deployment, rollout]
wp: [P2-K1-W2, P2-K1-W3]
related: [implementatie-testplan-sjabloon, migratieplan-opstellen, veilige-releasepatronen-bluegreen-canary, wijzigingsbeheer-rfc-sjabloon, rollback-plan-triggers-tijdsbox]
status: general
errorcodes: []
source: PeopleCert - ITIL 4 Service Management | https://www.peoplecert.org/browse-certifications/it-governance-and-service-management/ITIL-1 | general | niet live gecontroleerd (2026-12)
---
## Doel

Bij een uitrol naar veel gebruikers of systemen wil je niet alles in een keer omzetten. Je deelt de uitrol op in fasen en spreekt vooraf af op welke meetbare gronden je doorgaat (go) of stopt (no-go). Dit artikel gaat over die besluitcriteria. Voor het kiezen van een techniek als blue-green of canary zie `veilige-releasepatronen-bluegreen-canary`; voor het testplan zie `implementatie-testplan-sjabloon`.

## Wanneer gebruik je dit?

- Een uitrol raakt meer dan een handvol gebruikers (nieuwe client-image, nieuwe VPN, nieuw mailsysteem).
- De opdrachtgever wil weten wanneer en door wie wordt besloten om door te gaan.
- Je wilt voorkomen dat een fout in fase 1 ongemerkt in fase 3 groot wordt.

## Typische fasering

| Fase | Omvang | Doel | Duur (voorbeeld) |
|---|---|---|---|
| 0. Lab/testomgeving | Geen echte gebruikers | Techniek aantonen | 1 week |
| 1. Pilot | 5-10 gebruikers, bij voorkeur IT en enthousiastelingen | Onverwachte problemen vinden | 1-2 weken |
| 2. Uitbreiding | 10-25 procent, gemengde afdelingen | Schaal en variatie testen | 2 weken |
| 3. Eindfase | Rest in batches | Afronden | 2-4 weken |

Neem in elke fase minstens een kritieke gebruiker of locatie mee, anders test je de lastigste situatie pas aan het eind.

## Opbouw van een go/no-go-criterium

Elk criterium is meetbaar, heeft een eigenaar en een bron van het bewijs.

```text safe
Fase: 1 Pilot -> 2 Uitbreiding
Besluitmoment: vrijdag 13-03-2026 14:00, besluitnemer: change manager (M. de Vries)
Criterium                                   Drempel          Bron              Eigenaar
Aantal blokkerende incidenten (prio 1-2)    0                Ticketsysteem     Servicedesk
Aantal open niet-blokkerende meldingen      maximaal 5       Ticketsysteem     Servicedesk
Succesvolle installaties                     minimaal 95%     Uitrolrapport     Beheer
Gebruikerstevredenheid pilotgroep            minimaal 7/10    Korte enquete     Projectleider
Rollback getest                              ja               Testrapport       Beheer
Beheerhandleiding bijgewerkt                 ja               Documentbeheer    Beheer
```

De getallen zijn voorbeeldwaarden; stel ze samen met de opdrachtgever vast.

## Besluit vastleggen

Leg per besluitmoment vast: datum, aanwezigen, de gemeten waarden, het besluit (go, no-go, go met voorwaarden) en eventuele acties. Bewaar dit bij het wijzigingsvoorstel (zie `wijzigingsbeheer-rfc-sjabloon`).

## Veelvoorkomende fouten

- Criteria zijn vaag ("het werkt goed") en niet te meten.
- Pilotgroep bestaat alleen uit IT'ers; gewone gebruikers vinden andere problemen.
- Geen duidelijke besluitnemer; de uitrol loopt door omdat niemand stopt.
- Het rollback-pad is niet getest voordat fase 2 begint.
- Fasen worden bij tijdsdruk samengevoegd zonder nieuw besluit.

## Controle achteraf

- Is elk besluit terug te vinden met de gemeten waarden?
- Zijn de criteria na de uitrol aangepast voor een volgende uitrol (lessons learned)?

> [!TIP] Spreek ook een no-go-vervolg af: wie analyseert, binnen welke termijn komt een nieuw besluitmoment?

---
id: rollback-plan-triggers-tijdsbox
title: Rollback-plan opstellen met triggers en tijdsbox
category: ontwerp
subcategory: Implementatie en overdracht
description: Een rollback-plan schrijven met vooraf afgesproken triggers, een tijdsbox, verantwoordelijken en een controle dat de oude situatie echt terug is.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Wijzigingsbeheer, Back-up]
tags: [rollback, terugdraaien, backout plan, back-out, terugvalplan, fallback, rollbacktrigger, tijdsbox, point of no return, wijziging, change, noodstop, herstelpunt, snapshot]
wp: [P2-K1-W2, B1-K2-W2]
related: [migratieplan-opstellen, wijzigingsbeheer-rfc-sjabloon, go-no-go-criteria-gefaseerde-uitrol, backup-testen-hersteltest-draaiboek, onderhoudsvenster-patchplanning-sjabloon]
status: general
errorcodes: []
source: PeopleCert - ITIL 4 Service Management | https://www.peoplecert.org/browse-certifications/it-governance-and-service-management/ITIL-1 | general | niet live gecontroleerd (2026-12)
---
## Doel

Een rollback-plan beschrijft hoe je een wijziging terugdraait als die niet slaagt. Het belangrijkste is dat de beslissing vooraf vastligt: wanneer draai je terug, wie beslist en hoeveel tijd heb je. Dit artikel beperkt zich tot het plan zelf; het migratiedraaiboek staat in `migratieplan-opstellen`.

## Wanneer gebruik je dit?

- Bij elke wijziging in productie met een onderhoudsvenster.
- Als de wijziging niet eenvoudig ongedaan gemaakt kan worden (databaseschema, firmware, domeinwijziging).
- Als de RFC een back-outplan eist (zie `wijzigingsbeheer-rfc-sjabloon`).

## Onderdelen van het plan

1. **Triggers**: concrete gebeurtenissen die een rollback afdwingen.
2. **Tijdsbox**: uiterlijk tijdstip waarop je moet besluiten, gerekend vanaf het einde van het onderhoudsvenster min de rollbackduur.
3. **Point of no return**: de stap vanaf welke terugdraaien niet meer kan of veel langer duurt.
4. **Stappen**: in omgekeerde volgorde, met verantwoordelijke per stap.
5. **Herstelpunten**: welke back-up, snapshot of configuratie-export is vooraf gemaakt en waar staat die.
6. **Controle**: hoe stel je vast dat de oude situatie terug is.
7. **Communicatie**: wie informeert gebruikers en opdrachtgever.

## Voorbeeld

```text safe
Wijziging: firmware-update van switch SW-KANTOOR-01 (21-03-2026, 22:00-24:00)
Triggers voor rollback:
  - Switch start niet binnen 15 minuten op na herstart
  - Meer dan 2 van de 4 uplinks komt niet binnen 10 minuten op
  - Ping naar de gateway 10.10.10.1 faalt na 20 minuten
Tijdsbox: besluit uiterlijk 23:00 (rollbackduur geschat op 30 minuten)
Point of no return: geen; oude image blijft op de tweede flash-partitie
Herstelpunt: configuratie-export op 21-03-2026 21:45 in de beheershare
Besluitnemer: change manager; uitvoerder: netwerkbeheerder
Controle: alle uplinks op, VLAN-overzicht gelijk aan export, monitoring groen
```

Waarden zijn voorbeeldwaarden; de duur van een echte rollback meet je in de testomgeving.

## Veelvoorkomende fouten

- Rollback nooit getest; pas tijdens de storing blijkt dat de back-up onbruikbaar is.
- Geen tijdsbox: het team blijft "nog even" proberen tot het venster voorbij is.
- Herstelpunt gemaakt voor de wijziging maar niet gecontroleerd op leesbaarheid.
- Afhankelijke systemen vergeten (een vervolgsysteem heeft al data uit de nieuwe versie ontvangen).

## Controle achteraf

- Is de rollback (of de beslissing om niet terug te draaien) vastgelegd?
- Is een mislukte wijziging geanalyseerd voordat een nieuw venster wordt gepland?

> [!WAARSCHUWING] Een herstel van een back-up kan data van na het back-upmoment overschrijven. Leg vooraf vast welke data dan verloren gaat en wie dat accepteert.

---
id: testcases-schrijven-voorbeelden
title: Testcases schrijven: opbouw, voorbeelden en traceerbaarheid
category: ontwerp
subcategory: Test en acceptatie
description: Hoe je een testcase opbouwt met voorwaarden, stappen, verwacht resultaat en status, met voorbeelden voor een IT-uitrol en koppeling aan requirements.
kind: template
platform: Platformonafhankelijk
difficulty: beginner
tech: [Testen]
tags: [testcase, testcases, testscenario, testgeval, verwacht resultaat, voorwaarden, stappen, traceerbaarheid, requirements, positieve test, negatieve test, regressietest, testen, test case, expected result]
wp: [P2-K1-W3]
related: [implementatie-testplan-sjabloon, testrapport-sjabloon, acceptatietest-uat-fat-sat-checklist, requirements-verzamelen, acceptatiecriteria-definieren-meetbaar]
status: general
errorcodes: []
source: ISTQB - Glossary and syllabi | https://www.istqb.org/ | general | niet live gecontroleerd (2026-12)
---
## Doel

Een testcase is een herhaalbare, controleerbare test met een vooraf bepaald verwacht resultaat. Het testplan (`implementatie-testplan-sjabloon`) zegt wat je gaat testen; dit artikel gaat over het schrijven van de afzonderlijke cases.

## Wanneer gebruik je dit?

- Voor een oplevering waarbij een tweede persoon (collega, klant) de test moet kunnen herhalen.
- Om te laten zien dat elke requirement is gedekt.
- Om regressie te testen na een wijziging.

## Velden van een testcase

| Veld | Inhoud |
|---|---|
| ID | Uniek, bijvoorbeeld TC-NET-003 |
| Requirement | Verwijzing, bijvoorbeeld R-12 |
| Titel | Korte omschrijving |
| Voorwaarden | Beginsituatie, testdata, rechten |
| Stappen | Genummerd, een handeling per stap |
| Verwacht resultaat | Waarneembaar en eenduidig |
| Werkelijk resultaat | Bij uitvoering invullen |
| Status | Geslaagd, mislukt, geblokkeerd, niet uitgevoerd |
| Uitvoerder en datum | Wie en wanneer |

## Voorbeelden

```text safe
TC-NET-003 | R-12 | Gastnetwerk bereikt internet maar niet het kantoornetwerk
Voorwaarden: laptop zonder domeinlid, verbonden met SSID Gast, geen VPN
Stappen:
  1. Open een browser en ga naar een publieke website.
  2. Probeer de beheerinterface van de fileserver (192.168.10.20) te bereiken.
  3. Voer een ping uit naar 192.168.10.1.
Verwacht: stap 1 slaagt; stap 2 en 3 geven een time-out.
Status: nog niet uitgevoerd
```

```text safe
TC-ACC-007 | R-21 | Nieuwe gebruiker kan inloggen en bestandsshare benaderen
Voorwaarden: testaccount tst.gebruiker1 aangemaakt in groep GG-Verkoop
Stappen:
  1. Meld aan op een testclient met tst.gebruiker1.
  2. Open \\fs01\Verkoop.
  3. Maak een bestand aan en verwijder het weer.
Verwacht: aanmelden lukt; share opent; aanmaken lukt; verwijderen volgt het afgesproken recht.
```

Voorbeeldnamen en adressen zijn verzonnen; gebruik je eigen omgeving.

## Soorten cases

- **Positief**: het werkt zoals bedoeld.
- **Negatief**: ongeldige invoer of verboden handeling moet netjes falen.
- **Grens**: maximale aantallen, lange namen.
- **Regressie**: bestaand gedrag blijft werken na de wijziging.

## Veelvoorkomende fouten

- Meerdere handelingen of verwachte resultaten in een stap, waardoor niet duidelijk is wat fout ging.
- Verwacht resultaat als "werkt" in plaats van waarneembaar gedrag.
- Voorwaarden ontbreken, bijvoorbeeld welk testaccount nodig is.
- Geen koppeling met requirements, waardoor onbekend is wat niet is gedekt.

## Controle achteraf

- Heeft elke requirement minimaal een case en elke case een requirement?
- Is het werkelijke resultaat bij mislukte cases beschreven met een verwijzing naar een melding?

Resultaten verwerk je in het `testrapport-sjabloon`.

---
id: acceptatiecriteria-definieren-meetbaar
title: Acceptatiecriteria definiëren: meetbaar en toetsbaar
category: ontwerp
subcategory: Test en acceptatie
description: Acceptatiecriteria voor een IT-oplevering formuleren die meetbaar zijn, door opdrachtgever en leverancier hetzelfde worden gelezen en direct in testcases te vertalen zijn.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Projectaanpak, Testen]
tags: [acceptatiecriteria, acceptance criteria, definition of done, meetbaar, SMART, toetsbaar, requirements, oplevercriteria, MoSCoW, opdrachtgever, acceptatie, oplevering, kwaliteitseisen]
wp: [P2-K1-W1, P2-K1-W3]
related: [requirements-verzamelen, testcases-schrijven-voorbeelden, acceptatietest-uat-fat-sat-checklist, opleverdocument-sjabloon, operational-readiness-acceptatie]
status: general
errorcodes: []
source: ISTQB - Glossary and syllabi | https://www.istqb.org/ | general | niet live gecontroleerd (2026-12)
---
## Doel

Acceptatiecriteria zijn de voorwaarden waaraan een oplossing moet voldoen om door de opdrachtgever te worden geaccepteerd. Goede criteria voorkomen discussie bij de oplevering. Het verzamelen van wensen staat in `requirements-verzamelen`; dit artikel gaat over het scherp formuleren van het "klaar"-moment.

## Wanneer gebruik je dit?

- Aan het eind van de ontwerpfase, voordat de bouw begint.
- Bij een offerte of opdrachtomschrijving waarin de oplevering moet worden getoetst.
- Als een eis als "snel" of "veilig" te vaag is om te testen.

## Eigenschappen van een goed criterium

- **Specifiek**: een situatie en een gedrag.
- **Meetbaar**: een getal, een ja/nee of een waarneembare uitkomst.
- **Eenduidig**: twee lezers trekken dezelfde conclusie.
- **Toetsbaar**: er is een manier om het aan te tonen, met bewijs.
- **Prioriteit**: moet, zou moeten, kan (MoSCoW).

## Van vaag naar toetsbaar

| Vaag | Toetsbaar |
|---|---|
| Het netwerk is snel | Kopieeractie van 1 GB naar de fileserver duurt maximaal 30 seconden vanaf een bekabelde werkplek |
| Het systeem is veilig | Beheerinlog vraagt MFA; geen enkele gebruiker buiten groep Beheer heeft beheerrechten (bewijs: ledenlijst) |
| Back-up werkt | Herstel van een testbestand uit de back-up van gisteren slaagt binnen 15 minuten |
| Goed beschikbaar | Server is in testperiode van 14 dagen niet langer dan 5 minuten onbeschikbaar buiten onderhoudsvensters |
| Gebruiksvriendelijk | 8 van 10 testgebruikers voeren taak X uit zonder hulp |

De getallen zijn voorbeelden; ze moeten uit de eisen van de klant komen.

## Sjabloon per criterium

```text safe
ID: AC-05
Eis: R-12 Gastnetwerk gescheiden van kantoornetwerk
Criterium: Vanaf het gastnetwerk is geen enkel kantoorsubnet bereikbaar
Prioriteit: Moet
Toetsing: testcase TC-NET-003
Bewijs: screenshot of uitvoer van de test, gedateerd
Acceptant: IT-manager klant
```

## Veelvoorkomende fouten

- Criteria met woorden als "voldoende", "snel", "indien nodig".
- Alleen functionele criteria; beschikbaarheid, beveiliging en beheerbaarheid ontbreken.
- Het criterium bepaalt niet wie accepteert of welk bewijs telt.
- Nieuwe criteria verschijnen pas tijdens de acceptatietest.

## Controle achteraf

- Zijn alle criteria door de opdrachtgever voorafgaand aan de bouw ondertekend of akkoord bevestigd?
- Staat bij elk criterium naar welke testcase of welk bewijs het verwijst?

De uitvoering van de acceptatie staat in `acceptatietest-uat-fat-sat-checklist`.

---
id: hypercare-periode-na-oplevering
title: Hypercare-periode na oplevering inrichten
category: ontwerp
subcategory: Implementatie en overdracht
description: Een korte periode van verhoogde ondersteuning direct na ingebruikname inrichten, met duur, bemensing, meetpunten, afsluitcriteria en overdracht aan regulier beheer.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Servicemanagement]
tags: [hypercare, nazorg, early life support, ELS, hypercare periode, oplevering, ingebruikname, go-live, overdracht beheer, hulp na livegang, stabilisatie, warranty, garantieperiode, nazorgperiode]
wp: [P2-K2-W2, B1-K1-W1]
related: [beheerhandleiding-overdracht-checklist, opleverdocument-sjabloon, operational-readiness-acceptatie, go-no-go-criteria-gefaseerde-uitrol, sla-kpi-afspraken, project-evaluatie-lessons-learned]
status: general
errorcodes: []
source: PeopleCert - ITIL 4 Service Management | https://www.peoplecert.org/browse-certifications/it-governance-and-service-management/ITIL-1 | general | niet live gecontroleerd (2026-12)
---
## Doel

Direct na de ingebruikname komen vragen en storingen vaker voor dan in regulier beheer. Een hypercare-periode (ook early life support) is een afgebakende periode waarin het projectteam of een extra bezetting snel hulp biedt en de stabiliteit meet, voordat de dienst volledig naar regulier beheer gaat.

## Wanneer gebruik je dit?

- Na de eindfase van een uitrol of na een migratie met veel gebruikers.
- Als de dienst bedrijfskritisch is of veel gebruikers raakt.
- Als regulier beheer nog niet alle kennis van de nieuwe oplossing heeft.

## Afspraken vooraf vastleggen

| Onderdeel | Voorbeeldinvulling |
|---|---|
| Duur | 2 weken na laatste uitrolgolf; verlengen alleen via besluit |
| Bezetting | 1 projecttechnicus op afroep in kantooruren, servicedesk als eerste aanspreekpunt |
| Meldroute | Alle meldingen via ticketsysteem met label "hypercare-projectnaam" |
| Reactietijden | Strenger dan regulier, bijvoorbeeld prio 1 binnen 30 minuten (afspreken met klant) |
| Meetpunten | Aantal meldingen per dag, aantal open meldingen, gemiddelde oplostijd, herhaalmeldingen |
| Afsluiting | Criteria halen, overdracht aan beheer, akkoord opdrachtgever |

Alle getallen zijn voorbeelden.

## Werkwijze

1. Plan de start van de periode op de dag na de laatste uitrolgolf.
2. Maak voor de servicedesk een korte lijst met bekende problemen en workarounds.
3. Beoordeel dagelijks de label-meldingen: oplossen, doorzetten of kennisartikel schrijven (zie `kennisartikel-schrijven-kb`).
4. Neem structurele oorzaken op in een probleemrecord (zie `itil-incident-probleem-wijziging`).
5. Houd een wekelijks kort overleg met de opdrachtgever over trends.
6. Draag aan het eind de kennis over met de `beheerhandleiding-overdracht-checklist`.

## Afsluitcriteria (voorbeeld)

```text safe
Hypercare afgesloten wanneer aan alle punten is voldaan:
  - Gedurende 5 opeenvolgende werkdagen geen prio 1 of 2 melding
  - Aantal open hypercare-meldingen maximaal 3, elk met eigenaar en plan
  - Beheerhandleiding en runbooks zijn overgedragen en door beheer gelezen
  - Monitoring en back-up zijn voor de nieuwe dienst actief en getest
  - Opdrachtgever heeft schriftelijk akkoord gegeven
```

## Veelvoorkomende fouten

- Geen einddatum, waardoor het project blijft meedraaien als gratis beheer.
- Meldingen komen buiten het ticketsysteem binnen via persoonlijke berichten.
- Kennis blijft bij het projectteam; beheer ontvangt niets.
- Geen afspraak wat er met open meldingen gebeurt na afsluiting.

## Controle achteraf

- Zijn alle open meldingen overgedragen met eigenaar?
- Is het aantal meldingen na afloop van de periode gedaald?

> [!TIP] Gebruik de meldingen uit de hypercare om de kennisbank te vullen; dat is de goedkoopste bron van goede artikelen.

---
id: project-evaluatie-lessons-learned
title: Projectevaluatie en lessons learned na een IT-oplevering
category: ontwerp
subcategory: Implementatie en overdracht
description: Een projectevaluatie uitvoeren na oplevering met vaste vragen, meetgegevens, verbeteracties met eigenaar en een korte rapportage voor opdrachtgever en team.
kind: procedure
platform: Platformonafhankelijk
difficulty: beginner
tech: [Projectaanpak]
tags: [evaluatie, projectevaluatie, lessons learned, retrospective, terugblik, oplevering, verbeteracties, afsluiting project, project closure, nazorg, leerpunten, evaluatieverslag, plus-delta]
wp: [P2-K2-W2, P2-K2-W1]
related: [opleverdocument-sjabloon, hypercare-periode-na-oplevering, itil-continual-improvement-pdca-model, testrapport-sjabloon, beheerhandleiding-overdracht-checklist]
status: general
errorcodes: []
source: PeopleCert - ITIL 4 Service Management | https://www.peoplecert.org/browse-certifications/it-governance-and-service-management/ITIL-1 | general | niet live gecontroleerd (2026-12)
---
## Doel

Na de oplevering kijk je terug op wat goed ging, wat beter kan en wat je de volgende keer anders doet. Het resultaat is een korte lijst verbeteracties met eigenaar, geen schuldvraag.

## Wanneer gebruik je dit?

- Na afronding van een project of grote wijziging, na de hypercare (zie `hypercare-periode-na-oplevering`).
- Bij een opdracht van school of werk waarin een evaluatie onderdeel van de oplevering is.
- Na een uitrol die uit de planning of het budget liep.

## Voorbereiding

1. Verzamel feiten: planning versus werkelijk, uren, budget, aantal incidenten, testresultaten en afwijkingen.
2. Nodig team, beheer en een vertegenwoordiger van de opdrachtgever uit.
3. Plan 60 tot 90 minuten, binnen twee weken na afronding zolang het vers is.

## Vragen voor de sessie

- Wat was het doel en is dat gehaald (acceptatiecriteria)?
- Waar week de uitvoering af van het plan en waarom?
- Welke risico's kwamen uit, welke niet verwacht?
- Wat werkte goed en willen we behouden?
- Wat kost de volgende keer minder tijd als we het anders doen?
- Is de overdracht naar beheer volledig?

## Sjabloon evaluatieverslag

```text safe
Project: Migratie bestandsserver naar nieuwe server   Datum evaluatie: 10-04-2026
Deelnemers: projectleider, 2 technici, beheerder, opdrachtgever
Doelen: gehaald / deels / niet gehaald + toelichting
Planning: gepland 4 weken, werkelijk 5 weken (oorzaak: wachttijd op licenties)
Wat ging goed:
  - Pilotgroep vond twee fouten in de rechten voor de eindfase
Wat kan beter:
  - Licentiebestelling pas laat gestart
Verbeteracties:
  # | Actie                                         | Eigenaar | Deadline
  1 | Licenties bestellen bij start ontwerpfase     | PL       | volgend project
  2 | Rechtenmatrix standaard in testplan opnemen   | Beheer   | 30-04-2026
```

## Veelvoorkomende fouten

- Sessie zonder feiten; de discussie wordt gevoelsmatig.
- Verbeteracties zonder eigenaar of deadline.
- Kritiek op personen in plaats van op proces.
- Het verslag verdwijnt in de projectmap en wordt nooit teruggelezen.

## Controle achteraf

- Zijn de acties opgenomen in een lijst die iemand beheert?
- Is een leerpunt dat ook voor andere teams geldt gedeeld, bijvoorbeeld als kennisartikel of sjabloonwijziging?

Voor het structureel doorvoeren van verbeteringen zie `itil-continual-improvement-pdca-model`.

---
id: post-implementation-review-pir-wijziging
title: Post-implementation review (PIR) van een wijziging uitvoeren
category: ontwerp
subcategory: Wijzigingsbeheer
description: Na een wijziging controleren of de doelen zijn bereikt, wat er is afgeweken en wat bij een mislukte wijziging is geleerd, inclusief vaste vragen en sjabloon.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Wijzigingsbeheer, ITIL]
tags: [PIR, post implementation review, post-implementation review, wijziging evalueren, change review, mislukte wijziging, failed change, change closure, wijzigingsevaluatie, change management, ITIL, rfc, afsluiten wijziging]
wp: [B1-K2-W2, P2-K2-W2]
related: [wijzigingsbeheer-rfc-sjabloon, itil-change-enablement-standaard-normaal-nood, rollback-plan-triggers-tijdsbox, testrapport-sjabloon, itil-incident-probleem-wijziging]
status: general
errorcodes: []
source: PeopleCert - ITIL 4 Service Management | https://www.peoplecert.org/browse-certifications/it-governance-and-service-management/ITIL-1 | general | niet live gecontroleerd (2026-12)
---
## Doel

Een post-implementation review (PIR) controleert na een wijziging of de beoogde uitkomst is bereikt en of het proces goed liep. Het is de afsluitstap van de wijziging, kleiner dan een projectevaluatie.

## Wanneer gebruik je dit?

- Altijd bij een mislukte, teruggedraaide of ongepland afwijkende wijziging.
- Bij noodwijzigingen (emergency change) die snel zijn doorgevoerd.
- Steekproefsgewijs bij normale wijzigingen; standaardwijzigingen hoeven meestal niet elke keer.

## Wanneer plannen?

Plan de PIR enkele dagen tot een week na de wijziging, zodat bijwerkingen zichtbaar zijn. Bij een noodwijziging eerder.

## Vaste vragen

1. Is het doel uit de RFC bereikt, aangetoond met een meting of controle?
2. Is de wijziging binnen het venster en zonder onverwachte storing afgerond?
3. Zijn er incidenten ontstaan die aan de wijziging zijn toe te schrijven?
4. Is het rollback-pad gebruikt of nodig geweest?
5. Was de documentatie (CMDB, handleiding, diagram) bijgewerkt?
6. Wat nemen we mee voor een volgende vergelijkbare wijziging?

## Sjabloon

```text safe
RFC: RFC-2026-0142  Wijziging: firmware-update switch SW-KANTOOR-01
Resultaat: geslaagd / geslaagd met afwijking / teruggedraaid / mislukt
Doel bereikt: ja, firmwareversie in inventaris bijgewerkt
Afwijkingen: herstart duurde 12 minuten in plaats van 5
Gerelateerde incidenten: geen
Documentatie bijgewerkt: CMDB ja, netwerkschema nee (actie bij netwerkbeheerder)
Leerpunt: venster van 2 uur bleek ruim genoeg; volgende keer 90 minuten plannen
Vervolgacties: schema bijwerken, deadline 31-03-2026
Besluit: wijziging gesloten door change manager op 28-03-2026
```

Naam, nummers en tijden zijn voorbeelden.

## Veelvoorkomende fouten

- De wijziging wordt gesloten zodra de techniek klaar is, zonder te meten of het doel is gehaald.
- Een mislukte wijziging wordt zonder analyse opnieuw ingepland.
- Leerpunten blijven in het ticket staan en bereiken het wijzigingsproces niet.

## Controle achteraf

- Is bij elke mislukte wijziging een PIR vastgelegd?
- Is een terugkerende oorzaak doorgezet naar probleembeheer of aanpassing van het standaard-wijzigingsmodel (zie `itil-change-enablement-standaard-normaal-nood`)?

---
id: cmdb-ci-attributen-relaties-datakwaliteit
title: CMDB ontwerpen: CI-typen, attributen, relaties en datakwaliteit
category: ontwerp
subcategory: Configuratiebeheer
description: Een kleine CMDB opzetten met configuration item-typen, verplichte velden, relatietypen en afspraken over eigenaarschap, bronnen en datakwaliteit.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [CMDB, ITIL, Configuratiebeheer]
tags: [CMDB, configuration item, CI, CI-type, attributen, relaties, configuratiebeheer, configuration management, datakwaliteit, eigenaar, bron, discovery, afhankelijkheden, asset, velden, config management database]
wp: [B1-K2-W1, P2-K1-W1]
related: [cmdb-assetbeheer-onboarding-offboarding, topdesk-asset-management-cmdb-koppelingen, serverinventarisatie-sjabloon, service-afhankelijkhedenkaart, configuratiebaseline-driftbeheer]
status: general
errorcodes: []
source: PeopleCert - ITIL 4 Service Management | https://www.peoplecert.org/browse-certifications/it-governance-and-service-management/ITIL-1 | general | niet live gecontroleerd (2026-12)
---
## Doel

Een CMDB (configuration management database) bevat de onderdelen waarmee je een IT-dienst levert (configuration items, CI's) en hun onderlinge relaties. Dit artikel gaat over het ontwerp: welke CI-typen, welke velden, welke relaties en hoe houd je de gegevens betrouwbaar. Praktisch assetbeheer en koppelingen met een tool staan in `cmdb-assetbeheer-onboarding-offboarding` en `topdesk-asset-management-cmdb-koppelingen`.

## Wanneer gebruik je dit?

- Je start met een CMDB of een inventarislijst en wilt voorkomen dat die een stortplaats voor velden wordt.
- Je wilt bij een storing snel zien welke diensten door een component worden geraakt.
- Je bereidt een wijziging voor en wilt de impact beoordelen.

## Begin klein

Neem alleen CI's op waarvoor je een beheerbehoefte hebt. Een eerste set is vaak:

| CI-type | Voorbeeld | Waarom |
|---|---|---|
| Dienst | Bestandsdienst, e-mail | Impactbeoordeling vanuit de business |
| Server (fysiek/virtueel) | FS01, DC01 | Basis van de dienst |
| Netwerkcomponent | Switch, firewall, access point | Afhankelijkheden |
| Applicatie | Boekhoudpakket | Licentie en eigenaar |
| Werkplek of apparaat | Laptop | Garantie en levenscyclus |
| Contract/licentie | Support, abonnement | Einddatum bewaken |

## Basisvelden per CI

| Veld | Opmerking |
|---|---|
| Unieke ID en naam | Volgens naamgevingsstandaard |
| Type en status | Besteld, in gebruik, in onderhoud, uit gebruik |
| Eigenaar en beheerteam | Een persoon of rol, geen lege waarde |
| Locatie | Ruimte of datacenter, bij virtueel de host |
| Omgeving | Ontwikkel, test, acceptatie of productie |
| Kritiek niveau | Afgeleid uit BIA |
| Aanschafdatum, garantie-einde | Voor levenscyclus |
| Bron van gegevens | Handmatig, discovery, import |
| Laatst gecontroleerd | Voor datakwaliteit |

## Relatietypen

Kies een kleine vaste lijst en gebruik die consequent:

- **draait op** (applicatie op server, VM op host)
- **verbonden met** (server met switchpoort)
- **hangt af van** (dienst van server, server van opslag)
- **onderdeel van** (component van dienst)

```text safe
Dienst: Bestandsdienst
  hangt af van  -> Server FS01
FS01 draait op  -> Host HV01
FS01 verbonden met -> Switch SW-KANTOOR-01 poort Gi1/0/12
```

## Datakwaliteit

- Een bron is leidend per veld (bijvoorbeeld hostnaam uit discovery, eigenaar handmatig).
- Verplichte velden worden gecontroleerd bij aanmaken.
- Een periodieke controle (bijvoorbeeld per kwartaal) markeert CI's zonder recente controle.
- Wijzigingen lopen via het wijzigingsproces: een wijziging sluit pas als de CMDB is bijgewerkt.

## Veelvoorkomende fouten

- Te veel CI-typen en velden; niemand houdt ze bij.
- Geen eigenaar; verouderde records blijven staan.
- Relaties ontbreken, waardoor de CMDB een lijst is en geen impactkaart.
- Handmatige en geautomatiseerde bronnen overschrijven elkaar.

## Controle achteraf

- Kun je voor een steekproef van 10 CI's binnen minuten de eigenaar, omgeving en afhankelijke dienst noemen?
- Zijn CI's met status "uit gebruik" ook echt afgevoerd (zie `asset-lifecycle-aanschaf-tot-afvoer`)?

---
id: asset-lifecycle-aanschaf-tot-afvoer
title: Asset-lifecycle van IT-middelen: van aanschaf tot afvoer
category: ontwerp
subcategory: Configuratiebeheer
description: De levensfasen van een IT-middel beschrijven (aanschaf, ingebruikname, beheer, vervanging, afvoer) met per fase de vaste stappen, registratie en afschrijving.
kind: concept
platform: Platformonafhankelijk
difficulty: beginner
tech: [Assetbeheer, ITIL]
tags: [asset lifecycle, levenscyclus, aanschaf, afschrijving, afvoer, assetbeheer, IT asset management, ITAM, inventaris, garantie, vervanging, dataverwijdering, bestellen, ingebruikname, uit gebruik]
wp: [B1-K2-W1, P2-K1-W1]
related: [cmdb-assetbeheer-onboarding-offboarding, opslagmedia-veilig-sanitizen-afvoeren, it-platform-lifecycle-eol, device-vervangingscyclus-planning, cmdb-ci-attributen-relaties-datakwaliteit, licentiebeheer-software-inventaris]
status: general
errorcodes: []
source: PeopleCert - ITIL 4 Service Management | https://www.peoplecert.org/browse-certifications/it-governance-and-service-management/ITIL-1 | general | niet live gecontroleerd (2026-12)
---
## Doel

Elk IT-middel (laptop, server, switch, abonnement) doorloopt een levensloop. Door per fase vast te leggen wat er gebeurt en wat er geregistreerd wordt, houd je de inventaris betrouwbaar, bewaak je garantie en kosten en voorkom je dat data of licenties blijven rondzwerven.

## Wanneer gebruik je dit?

- Je richt een inventaris- of CMDB-proces in.
- Je schrijft een beheerplan en wilt de volledige keten beschrijven.
- Je moet uitleggen waarom een afgeschreven apparaat niet zomaar wegmag.

## De fasen

| Fase | Wat gebeurt er | Registratie |
|---|---|---|
| 1. Behoefte en aanschaf | Eisen bepalen, offerte, bestelling, goedkeuring | Inkooporder, leverancier, prijs, verwachte levensduur |
| 2. Ontvangst | Controle op levering, label plakken | Serienummer, asset-ID, status Ontvangen |
| 3. Inrichten | Image of installatie, hardening, rechten | Config-standaard, status Klaar voor gebruik |
| 4. In gebruik | Uitgifte aan gebruiker of plaatsing, monitoring, patching | Gebruiker/locatie, eigenaar, status In gebruik |
| 5. Onderhoud | Reparatie, garantiegeval, upgrade | Ticketnummer, onderdeelwissel |
| 6. Vervanging | Plannen op basis van leeftijd, EOL of prestaties | Planning, budget |
| 7. Uit gebruik en afvoer | Gegevens veilig verwijderen, afvoeren of verkopen | Datum, methode, bewijs, status Afgevoerd |

## Afschrijving

Afschrijving is een boekhoudkundig begrip: de aanschafwaarde wordt over een afgesproken periode verdeeld. Praktisch: een afschrijftermijn van bijvoorbeeld 3 jaar voor laptops en 5 jaar voor servers is een bedrijfskeuze, geen technische wet. De afschrijftermijn en de technische levensduur hoeven niet gelijk te zijn. De afspraken komen van de financiële afdeling; registreer ze als veld naast de aanschafdatum.

## Voorbeeld gegevensrecord

```text safe
Asset-ID: LT-2026-0042      Type: laptop, 14 inch
Serienummer: (invullen vanuit levering)
Aanschaf: 02-02-2026, leverancier X, inkooporder IO-2026-018
Garantie tot: 02-02-2029   Afschrijving: 36 maanden
Status: In gebruik   Gebruiker: j.jansen   Locatie: kantoor Utrecht
Gepland vervangen: 2029-Q1
```

Gegevens zijn voorbeeldwaarden.

## Afvoer

Voordat een apparaat de deur uitgaat, moeten gegevens aantoonbaar zijn verwijderd en moeten licenties en toegang zijn ingetrokken. Werkwijzen staan in `opslagmedia-veilig-sanitizen-afvoeren`. Leg per afgevoerd apparaat het bewijs vast.

## Veelvoorkomende fouten

- Apparaten worden uit gebruik genomen maar blijven met status "In gebruik" in de inventaris staan.
- Gegevens worden niet verwijderd voor verkoop of recycling.
- Garantie en ondersteuning verlopen ongemerkt.
- Gebruikers geven een apparaat door aan een collega zonder registratie.

## Controle achteraf

- Komt de inventaris overeen met een fysieke steekproef?
- Is voor elk afgevoerd apparaat een bewijs van gegevensverwijdering opgeslagen?

---
id: device-vervangingscyclus-planning
title: Vervangingscyclus voor werkplekken en apparaten plannen
category: ontwerp
subcategory: Configuratiebeheer
description: Een vervangingscyclus voor laptops, desktops en randapparatuur opstellen op basis van leeftijd, garantie, OS-ondersteuning en storingen, met een meerjarenplanning en budgetraming.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Assetbeheer, Windows]
tags: [vervangingscyclus, device refresh, hardware refresh, lifecycle planning, laptop vervangen, werkplek vervangen, meerjarenplanning, budget, garantie, end of support, EOL, windows 10 end of support, vervangingsplanning, levensduur]
wp: [B1-K2-W1, P2-K1-W1]
related: [asset-lifecycle-aanschaf-tot-afvoer, it-platform-lifecycle-eol, tco-kostenraming-hardware-cloud-advies, cmdb-ci-attributen-relaties-datakwaliteit, duurzaamheid-it-energie-overwegingen]
status: general
errorcodes: []
source: Microsoft Lifecycle Policy | https://learn.microsoft.com/en-us/lifecycle/ | official | niet live gecontroleerd (2026-12)
---
## Doel

Een vervangingscyclus voorkomt dat alle apparaten tegelijk verouderd raken en dat vervanging een noodgreep wordt. Je bepaalt per apparaattype een richtlevensduur en spreidt de vervangingen over de jaren, zodat het budget voorspelbaar blijft.

## Wanneer gebruik je dit?

- Bij het opstellen van een jaarbegroting of beheerplan.
- Als een besturingssysteem einde ondersteuning bereikt en je moet bepalen welke apparaten niet mee kunnen.
- Als de storingsfrequentie van oudere apparaten toeneemt.

## Stappen

1. **Inventariseer** leeftijd, model, garantie-einde en OS-versie per apparaat (zie `asset-lifecycle-aanschaf-tot-afvoer`). Op Windows is `Get-CimInstance Win32_BIOS` bruikbaar voor serienummer en BIOS-versie; zie `powershell-cim-wmi-systeeminventaris`.
2. **Bepaal de richtlevensduur** per type, bijvoorbeeld laptops 4 jaar, desktops 5 jaar, monitoren 7 jaar. Dit zijn bedrijfskeuzes.
3. **Controleer technische beperkingen**: einde van ondersteuning van het OS of firmware, en of de hardware de nieuwe versie ondersteunt volgens de fabrikant.
4. **Toets op gebruik**: storingen per apparaat, accuconditie en klachten over prestaties.
5. **Plan** de vervangingen per kwartaal en spreid ze, bijvoorbeeld 25 procent per jaar.
6. **Raam** het budget met aanschaf, inrichting en afvoer (zie `tco-kostenraming-hardware-cloud-advies`).

```powershell safe
Get-CimInstance -ClassName Win32_BIOS | Select-Object SerialNumber, SMBIOSBIOSVersion, ReleaseDate
```

## Overzicht voor drie jaar

```text safe
Type      Aantal  Gem. leeftijd  Cyclus  2026  2027  2028  Prijs/stuk  Budget
Laptop      60       3,2 jr       4 jr    20    15    25    EUR 950     EUR 57.000
Desktop     15       4,5 jr       5 jr     5     5     5    EUR 700     EUR 10.500
Monitor     80       5,0 jr       7 jr    10    20    20    EUR 190     EUR 9.500
```

Aantallen, leeftijden en prijzen zijn verzonnen voorbeelden; gebruik echte offertes.

## Criteria om eerder te vervangen

- Garantie en ondersteuning zijn voorbij en reparatie is duurder dan een afgesproken deel van een nieuw apparaat (bedrijfsregel).
- Besturingssysteem of firmware krijgt geen beveiligingsupdates meer.
- Meer dan een afgesproken aantal storingen per jaar.
- Hardware voldoet niet meer aan de eisen van een applicatie.

## Veelvoorkomende fouten

- Een grote aankoop in een jaar; daarna na vier jaar weer een piek.
- Vervangen op leeftijd alleen, zonder naar OS-ondersteuning of storingen te kijken.
- Kosten voor inrichting, migratie van gegevens en afvoer vergeten.
- Geen afspraak voor nog bruikbare apparaten (doorgeven of verkopen met veilige gegevensverwijdering).

## Controle achteraf

- Komt het feitelijke aantal vervangen apparaten overeen met de planning?
- Zijn afgevoerde apparaten uit de inventaris verwijderd en is de gegevensverwijdering vastgelegd?

> [!VERIFIEER] Controleer de actuele einddatum van ondersteuning van een OS-versie op de officiële lifecycle-pagina van de fabrikant voordat je de planning vastlegt.

---
id: duurzaamheid-it-energie-overwegingen
title: Duurzaamheid en energieverbruik als ontwerpafweging in IT
category: ontwerp
subcategory: Advies en afwegingen
description: Duurzaamheid meenemen in een IT-ontwerp of advies: levensduur, energieverbruik, consolidatie, energiebeheer van werkplekken, koeling, circulair afvoeren en hoe je dat meetbaar maakt.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Windows, Datacenter, Assetbeheer]
tags: [duurzaamheid, energieverbruik, green IT, groene IT, energiezuinig, stroomverbruik, PUE, consolidatie, virtualisatie, levensduur verlengen, circulair, e-waste, koeling, energiebeheer, CO2, kWh, sustainability]
wp: [P2-K2-W1, P2-K1-W1]
related: [tco-kostenraming-hardware-cloud-advies, device-vervangingscyclus-planning, asset-lifecycle-aanschaf-tot-afvoer, windows-power-mode-per-situatie, capaciteitsplanning, adviesrapport-structuur-technisch-advies]
status: general
errorcodes: []
source: Europese Commissie - EU Energy Label en ecodesign | https://commission.europa.eu/ | general | hoofd-URL, niet live gecontroleerd (2026-12)
---
## Doel

Duurzaamheid is naast prijs, prestaties en beheerbaarheid een wegingsfactor in een advies. Dit artikel geeft concrete aanknopingspunten in IT: hoe je energieverbruik en levensduur meeneemt, zonder dat het een los verhaal wordt.

## Wanneer gebruik je dit?

- Je schrijft een advies of ontwerp en de opdrachtgever vraagt om duurzaamheid.
- Je kiest tussen een extra server, virtualisatie of cloud.
- Je plant de vervanging van apparatuur.

## Aanknopingspunten

| Onderwerp | Maatregel | Meetbaar met |
|---|---|---|
| Levensduur | Langer gebruiken als beveiligingsupdates en prestaties dat toelaten | Gemiddelde levensduur in jaren |
| Consolidatie | Meerdere lichte servers op een virtualisatiehost | Aantal fysieke servers |
| Dimensionering | Niet veel groter inkopen dan de groeiprognose | Gebruik versus capaciteit |
| Werkplekken | Energiebeheer en slaapstand instellen (zie `windows-power-mode-per-situatie`) | kWh per apparaat |
| Netwerk en opslag | Ongebruikte poorten, schijven en oude systemen uitzetten | Vermogen in watt |
| Koeling | Warme/koude gangen, geen overbodige koeling van kleine serverkasten | Temperatuur, PUE bij een datacenter |
| Afvoer | Hergebruik, doorverkoop, gecertificeerde verwerking | Percentage hergebruikt |
| Cloud | Kiezen voor een regio en leverancier die duurzaamheidsgegevens publiceert | Rapportage leverancier |

PUE (power usage effectiveness) is de verhouding tussen het totale vermogen van een datacenter en het vermogen van de IT-apparatuur zelf. Een lagere waarde dichter bij 1 is gunstiger.

## Eenvoudige rekenvoorbeeld

Het jaarverbruik van een apparaat schat je als gemiddeld vermogen in watt keer aantal uren per jaar gedeeld door 1000.

```text safe
Server die 24/7 draait met gemiddeld 150 W:
150 W x 8760 uur / 1000 = 1314 kWh per jaar
Bij een tarief van EUR 0,25 per kWh: ongeveer EUR 328 per jaar (alleen stroom, zonder koeling)
Twee servers van 150 W samenvoegen op een host van 200 W bespaart ongeveer 100 W
```

Vermogens en tarief zijn voorbeeldwaarden; meet het echte verbruik met een stroommeter of de beheerinterface van de PDU of server.

## Afwegen in een advies

1. Noem duurzaamheid als eigen criterium in de vergelijking, naast kosten en risico.
2. Geef een indicatie in kWh of aantal apparaten, geen vage uitspraak als "groener".
3. Benoem het spanningsveld: langer gebruiken bespaart productie-impact maar kan meer verbruik of beveiligingsrisico geven.
4. Neem afvoer en hergebruik mee in de TCO (zie `tco-kostenraming-hardware-cloud-advies`).

## Veelvoorkomende fouten

- Aannemen dat cloud automatisch zuiniger is zonder gegevens.
- Alleen naar aanschaf kijken en niet naar verbruik over de levensduur.
- Apparatuur te vroeg vervangen terwijl die technisch en veilig bruikbaar is.
- Claims zonder meting of bron.

## Controle achteraf

- Is het verbruik voor en na de wijziging gemeten?
- Is afgevoerde apparatuur aantoonbaar hergebruikt of verantwoord verwerkt?

> [!VERIFIEER] Gebruik voor rapportage actuele standaarden en wetgeving (bijvoorbeeld rapportageverplichtingen) en controleer die bij de officiële bron voordat je ze noemt.

---
id: adviesrapport-structuur-technisch-advies
title: Technisch adviesrapport schrijven: opbouw en afwegingen
category: ontwerp
subcategory: Advies en afwegingen
description: Een technisch adviesrapport opbouwen met probleemstelling, eisen, opties, afweging, aanbeveling, risico's en vervolgstappen, zodat de opdrachtgever een onderbouwd besluit kan nemen.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Advies, Documentatie]
tags: [adviesrapport, technisch advies, advies schrijven, aanbeveling, afweging, opties vergelijken, eisen, wensen, rapportstructuur, management samenvatting, besluit, P2-K2-W1, advies aan klant, adviesdocument]
wp: [P2-K2-W1, P2-K1-W1]
related: [requirements-verzamelen, tco-kostenraming-hardware-cloud-advies, it-leveranciersbeoordeling-matrix, presentatie-oplossing-niet-technische-klant, technische-risicoanalyse, architectuur-besluitregistratie-adr]
status: general
errorcodes: []
source: Algemene praktijk voor adviesrapportage | https://www.rijksoverheid.nl/ | general | hoofd-URL als verwijzing, niet live gecontroleerd (2026-12)
---
## Doel

Een adviesrapport helpt een opdrachtgever een besluit te nemen. Het toont het probleem, de afgewogen opties en een duidelijke aanbeveling met onderbouwing. De lezer is vaak niet technisch; het rapport moet zonder jouw toelichting te volgen zijn.

## Wanneer gebruik je dit?

- Een klant vraagt welke oplossing het beste past (server, cloud, netwerk, back-up).
- Je levert een opdracht waarin advisering een beoordeeld onderdeel is (werkproces P2-K2-W1).
- Je wilt een keuze later kunnen verantwoorden.

## Opbouw

1. **Titel en versiegegevens**: opdrachtgever, auteur, datum, versie.
2. **Managementsamenvatting** (maximaal een pagina): vraag, aanbeveling, kosten, belangrijkste risico, gewenst besluit.
3. **Aanleiding en doel**: wat is het probleem of de wens.
4. **Uitgangssituatie**: huidige omgeving, gebruikers, knelpunten.
5. **Eisen en randvoorwaarden**: met prioriteit (zie `requirements-verzamelen`), budget, planning.
6. **Opties**: twee tot vier realistische varianten, inclusief "niets doen".
7. **Afweging**: criteria, weging, score, kosten (zie `tco-kostenraming-hardware-cloud-advies`).
8. **Risico's** per voorkeursoptie (zie `technische-risicoanalyse`).
9. **Aanbeveling**: een keuze met motivatie.
10. **Vervolgstappen**: planning, benodigd besluit, verantwoordelijken.
11. **Bijlagen**: gespreksverslagen, specificaties, offertes, bronnen.

## Afwegingsmatrix

| Criterium | Weging | Optie A: nieuwe server | Optie B: cloud | Optie C: niets doen |
|---|---|---|---|---|
| Kosten over 5 jaar | 30% | 3 | 3 | 1 |
| Beschikbaarheid | 25% | 3 | 4 | 1 |
| Beheerlast | 20% | 2 | 4 | 3 |
| Beveiliging en privacy | 15% | 3 | 3 | 2 |
| Past bij bestaande kennis | 10% | 4 | 2 | 4 |
| Gewogen score | 100% | 2,95 | 3,45 | 1,70 |

Scores 1 tot 5 en weging zijn voorbeeldwaarden. Laat de weging door de opdrachtgever bevestigen voordat je scoort; zo voorkom je dat je een uitkomst naar je toe rekent.

## Schrijfregels

- Onderbouw elke bewering met een bron of meting.
- Houd aanbevelingen en feiten uit elkaar.
- Leg aannames expliciet vast ("uitgaande van 60 gebruikers en 10 procent groei per jaar").
- Gebruik korte alinea's, tabellen voor vergelijkingen en een verklarende lijst voor vakjargon.

## Veelvoorkomende fouten

- Alleen de gewenste oplossing beschrijven; de lezer ziet de afweging niet.
- Eisen en oplossingen door elkaar halen.
- Kosten zonder beheer-, licentie- en afvoerkosten.
- Een aanbeveling die niet uit de afweging volgt.

## Controle achteraf

- Kan de opdrachtgever uit alleen de samenvatting besluiten?
- Staat bij elke optie wat het kost, wat het oplevert en wat het risico is?
- Is het besluit later vastgelegd (zie `architectuur-besluitregistratie-adr`)?

---
id: presentatie-oplossing-niet-technische-klant
title: Een technische oplossing presenteren aan een niet-technische klant
category: ontwerp
subcategory: Advies en afwegingen
description: Een IT-oplossing begrijpelijk presenteren aan een opdrachtgever zonder technische achtergrond, met voorbereiding, opbouw, taalgebruik, visuals, omgaan met vragen en vastleggen van afspraken.
kind: procedure
platform: Platformonafhankelijk
difficulty: beginner
tech: [Communicatie, Advies]
tags: [presentatie, presenteren, niet-technische klant, klantcommunicatie, uitleg, begrijpelijk, jargon, technisch advies presenteren, opdrachtgever, demo, eindpresentatie, P2-K2-W1, P2-K2-W2, communicatie, vragen beantwoorden, oplevering presentatie]
wp: [P2-K2-W1, P2-K2-W2]
related: [adviesrapport-structuur-technisch-advies, opleverdocument-sjabloon, gebruikersinstructie-schrijven, acceptatiecriteria-definieren-meetbaar, stakeholderanalyse-it-project]
status: general
errorcodes: []
source: Algemene presentatiepraktijk | https://www.rijksoverheid.nl/ | general | hoofd-URL als verwijzing, niet live gecontroleerd (2026-12)
---
## Doel

De klant moet na de presentatie begrijpen wat er gebeurt, wat het oplevert, wat het kost en wat van hem wordt verwacht. Techniek is het middel; het gesprek gaat over effect voor mensen en bedrijf.

## Wanneer gebruik je dit?

- Bij de oplevering of een adviespresentatie aan een directie, afdelingshoofd of eigenaar van een klein bedrijf.
- Bij een examenpresentatie waarin je een oplossing toelicht aan een niet-technische beoordelaar.

## Voorbereiding

1. Bepaal wat de klant moet besluiten of onthouden. Schrijf dat in een zin.
2. Weet wie aanwezig is, wat zij al kennen en wat zij belangrijk vinden (zie `stakeholderanalyse-it-project`).
3. Kies drie tot vijf kernpunten; de rest staat in het rapport of de bijlage.
4. Bereid een eenvoudige tekening voor: van links naar rechts, gebruikers, dienst, beveiliging.
5. Oefen op een collega die geen IT doet en vraag waar die afhaakt.

## Opbouw

| Onderdeel | Inhoud | Tijd (voorbeeld voor 20 minuten) |
|---|---|---|
| Aanleiding | Het probleem in de woorden van de klant | 2 min |
| Oplossing in een zin | Wat gaan we doen | 2 min |
| Wat betekent het voor jullie | Gebruikers, werkwijze, tijdstip | 5 min |
| Kosten, planning, risico's | Getallen en wat als het misgaat | 5 min |
| Wat hebben we van jullie nodig | Besluit, toegang, tijd | 3 min |
| Vragen | | 3 min |

## Taal

| In plaats van | Zeg liever |
|---|---|
| Redundantie | Als een onderdeel uitvalt, neemt een tweede het automatisch over |
| Back-up met RPO van 4 uur | Bij een storing verliest u maximaal 4 uur werk |
| VLAN-segmentatie | Het gastnetwerk staat los van het bedrijfsnetwerk |
| MFA | Inloggen met een extra code op de telefoon |

Leg een vaktermen uit bij eerste gebruik of laat hem weg. Vermijd afkortingen zonder uitleg.

## Vragen en bezwaren

- Herhaal de vraag in je eigen woorden om te controleren dat je hem begrijpt.
- Antwoord kort; verwijs voor details naar het rapport.
- Weet je het niet, zeg dat en noteer een termijn voor het antwoord.
- Vermijd discussie over techniekkeuzes; ga terug naar het effect en de risico's.

## Afspraken vastleggen

```text safe
Besluiten: optie B (cloud) gekozen, akkoord op budget EUR 18.000 per jaar
Acties: klant levert lijst gebruikers (bij: directeur, voor 12-05)
        beheerder plant migratieweekend (bij: projectleider, voor 15-05)
Volgend moment: terugkoppeling op 19-05
```

Namen en bedragen zijn voorbeelden. Stuur de afspraken dezelfde dag per e-mail.

## Veelvoorkomende fouten

- Te veel techniek; de klant haakt na de tweede dia af.
- Geen duidelijke vraag of besluit aan het eind.
- Kosten of risico's weggelaten omdat ze ongemakkelijk zijn.
- Alleen dia's lezen in plaats van met de klant praten.

## Controle achteraf

- Kan de klant in eigen woorden navertellen wat er gaat gebeuren?
- Zijn de afspraken en acties schriftelijk bevestigd?

---
id: stakeholderanalyse-it-project
title: Stakeholderanalyse voor een IT-project uitvoeren
category: ontwerp
subcategory: Advies en afwegingen
description: Betrokkenen bij een IT-project in kaart brengen op belang en invloed, hun wensen en weerstand vastleggen en bepalen hoe en hoe vaak je met elk van hen communiceert.
kind: template
platform: Platformonafhankelijk
difficulty: beginner
tech: [Projectaanpak, Communicatie]
tags: [stakeholder, stakeholderanalyse, belanghebbenden, invloed, belang, communicatieplan, opdrachtgever, gebruikers, key user, machtsbelang, weerstand, betrokkenen, projectorganisatie, power interest grid]
wp: [P2-K1-W1, P2-K2-W1]
related: [requirements-verzamelen, service-eigenaarschap-raci-matrix, presentatie-oplossing-niet-technische-klant, incident-communicatieplan-sjabloon, adviesrapport-structuur-technisch-advies]
status: general
errorcodes: []
source: PMI - Project Management Institute | https://www.pmi.org/ | general | hoofd-URL, niet live gecontroleerd (2026-12)
---
## Doel

Een stakeholderanalyse laat zien wie een project raakt of beinvloedt, wat zij nodig hebben en hoe je ze betrekt. Het voorkomt dat een afdeling pas bij de uitrol hoort dat haar werkwijze verandert.

## Wanneer gebruik je dit?

- Aan het begin van een project, voor het verzamelen van requirements.
- Voor een uitrol die de werkwijze van gebruikers verandert.
- Als een project vastloopt door gebrek aan steun of beslissers.

## Stappen

1. **Lijst maken**: opdrachtgever, budgethouder, directie, afdelingshoofden, eindgebruikers, key users, interne IT, leveranciers, externe partijen (accountant, toezichthouder).
2. **Belang en invloed beoordelen** op een schaal laag/midden/hoog.
3. **Indelen** in een raster.
4. **Aanpak bepalen** per groep.
5. **Herhalen** na elke fase; de situatie verandert.

## Raster en aanpak

| | Laag belang | Hoog belang |
|---|---|---|
| **Hoge invloed** | Tevreden houden: korte periodieke update | Nauw betrekken: besluiten samen, regelmatig overleg |
| **Lage invloed** | Monitoren: algemene berichtgeving | Informeren: nieuwsbrief, instructie, ruimte voor vragen |

## Register (voorbeeld)

```text safe
Stakeholder       Rol              Belang  Invloed  Wensen/zorgen                       Aanpak                Contact
Directeur         Opdrachtgever    hoog    hoog     Kosten en continuiteit              Wekelijks overleg     Projectleider
Teamleider boekh. Key user         hoog    midden   Geen storing in maandafsluiting     Planning afstemmen    Beheerder
Medewerkers       Eindgebruikers   hoog    laag     Geen nieuwe handelingen             Instructie en hulp    Servicedesk
Leverancier       Software         midden  midden   Duidelijk venster                   Mail met planning     Inkoop
```

Alle namen en rollen zijn voorbeelden.

## Veelvoorkomende fouten

- Alleen de opdrachtgever spreken en gebruikers vergeten.
- Weerstand negeren in plaats van de reden begrijpen.
- Eenmalig invullen en nooit bijwerken.
- Communicatie die alleen technisch is.

## Controle achteraf

- Heeft elke stakeholder met hoog belang of hoge invloed een vaste contactpersoon en frequentie?
- Zijn zorgen uit de analyse terug te vinden in eisen of acceptatiecriteria?

Voor verantwoordelijkheden per taak zie `service-eigenaarschap-raci-matrix`.

---
id: planning-schatting-it-project-buffers
title: Planning en schatting van een IT-project met buffers en afhankelijkheden
category: ontwerp
subcategory: Advies en afwegingen
description: Een realistische planning maken voor een IT-implementatie met werkpakketten, afhankelijkheden, schattingstechnieken, buffers, mijlpalen en bijsturing.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Projectaanpak]
tags: [planning, schatting, project, werkpakketten, WBS, afhankelijkheden, kritiek pad, buffer, mijlpaal, tijdschatting, drie-puntsschatting, PERT, Gantt, doorlooptijd, uren, planning IT-project, projectplanning]
wp: [P2-K1-W1, P2-K1-W2]
related: [requirements-verzamelen, implementatie-testplan-sjabloon, go-no-go-criteria-gefaseerde-uitrol, technische-risicoanalyse, onderhoudsvenster-patchplanning-sjabloon]
status: general
errorcodes: []
source: PMI - Project Management Institute | https://www.pmi.org/ | general | hoofd-URL, niet live gecontroleerd (2026-12)
---
## Doel

Een planning laat zien wat er in welke volgorde gedaan moet worden, door wie en wanneer het klaar is. Bij een IT-project is de planning meestal onzeker door levertijden, afhankelijkheden van de klant en onderhoudsvensters. Dit artikel laat een werkbare aanpak zien.

## Wanneer gebruik je dit?

- Bij een offerte of projectplan voor een uitrol of migratie.
- Als de opdrachtgever een einddatum vraagt.
- Bij een opdracht waarin je een planning moet onderbouwen.

## Stappen

1. **Werk uitsplitsen** in werkpakketten van maximaal enkele dagen (werkbreakdown).
2. **Afhankelijkheden** vastleggen: welke taak moet eerst klaar zijn (bijvoorbeeld licenties binnen voor installatie).
3. **Schatten** per pakket, bij voorkeur met de uitvoerder.
4. **Buffer toevoegen** voor onzekerheid.
5. **Mijlpalen** bepalen: akkoord ontwerp, testomgeving klaar, pilot klaar, oplevering.
6. **Kritiek pad** bepalen: de keten van taken die de einddatum bepaalt.
7. **Bijsturen** wekelijks: geplande versus werkelijke voortgang.

## Drie-puntsschatting

Per taak schat je een optimistische tijd (O), een meest waarschijnlijke (M) en een pessimistische (P). Een gangbare verwachtingswaarde is (O + 4M + P) / 6.

```text safe
Taak: Server installeren en inrichten
O = 4 uur, M = 8 uur, P = 20 uur
Verwachting = (4 + 4 x 8 + 20) / 6 = 56 / 6 = 9,3 uur
```

De uren zijn voorbeeldwaarden.

## Planning (voorbeeld)

```text safe
Week  Werkpakket                         Afhankelijk van        Eigenaar
1     Eisen en ontwerp akkoord           -                      Projectleider
2     Bestellen hardware en licenties    Ontwerp akkoord        Inkoop
3-4   Levertijd (extern, risico)         Bestelling             Leverancier
4     Testomgeving inrichten             -                      Technicus
5     Server installeren, hardening      Levering               Technicus
6     Test en acceptatie pilot           Installatie            Projectleider
7     Uitrol en migratie (venster za)    Go-besluit             Beheer
8     Hypercare en oplevering            Uitrol                 Projectleider
Buffer: 1 week voor levertijd, 3 dagen voor onvoorzien
```

## Buffers

- Plaats buffer bij de afhankelijkheden die je niet in de hand hebt (levertijd, beslissing klant).
- Een gangbare vuistregel is 15 tot 25 procent buffer; de juiste waarde hangt van de onzekerheid af.
- Houd de buffer zichtbaar en benoem wanneer hij wordt aangesproken.

## Veelvoorkomende fouten

- Alleen de optimistische schatting gebruiken.
- Wachttijd op de klant niet inplannen.
- Geen tijd voor test, documentatie en overdracht.
- Planning een keer maken en nooit bijwerken.

## Controle achteraf

- Zijn werkelijke uren vergeleken met schattingen voor de volgende planning (zie `project-evaluatie-lessons-learned`)?
- Is elke afhankelijkheid van de klant als verwachting met datum met hem afgestemd?

---
id: servicerapportage-maandrapport-sla
title: Maandelijkse servicerapportage opstellen voor een IT-dienst
category: ontwerp
subcategory: Monitoring en beheer
description: Een maandrapportage voor opdrachtgever of management opstellen met beschikbaarheid, incidenten, wijzigingen, SLA-prestaties, trends en verbeterpunten, met sjabloon en rekenvoorbeeld.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Servicemanagement, Rapportage]
tags: [servicerapportage, maandrapport, service review, SLA-rapportage, beschikbaarheid, rapportage, management rapportage, KPI, incidenten, wijzigingen, trends, opdrachtgever, servicereview, dashboard, voortgangsrapportage]
wp: [B1-K2-W2, P2-K2-W2]
related: [sla-kpi-afspraken, ola-underpinning-contract-sla-keten, high-availability-beschikbaarheid-sla-rekenen, monitoring-capaciteitsplan, itil-continual-improvement-pdca-model]
status: general
errorcodes: []
source: PeopleCert - ITIL 4 Service Management | https://www.peoplecert.org/browse-certifications/it-governance-and-service-management/ITIL-1 | general | niet live gecontroleerd (2026-12)
---
## Doel

Een servicerapportage laat de opdrachtgever periodiek zien of de afgesproken dienstverlening wordt gehaald en waar aandacht nodig is. De afspraken zelf (SLA, KPI) staan in `sla-kpi-afspraken`; dit artikel gaat over het rapport.

## Wanneer gebruik je dit?

- Het contract of de SLA vraagt periodieke rapportage.
- Je wilt in een vast overleg (servicereview) de dienstverlening bespreken.
- Je moet laten zien dat verbeteringen effect hebben.

## Inhoud

1. **Samenvatting**: een alinea met de kern en eventuele afwijkingen.
2. **SLA-prestaties**: per afgesproken norm de gemeten waarde en of die is gehaald.
3. **Incidenten**: aantal per prioriteit, gemiddelde oplostijd, grote incidenten met oorzaak.
4. **Wijzigingen**: aantal, geslaagd en mislukt, noodwijzigingen.
5. **Capaciteit en gezondheid**: trend van schijf, geheugen, licenties, back-upresultaat.
6. **Beveiliging**: patchstatus en relevante meldingen.
7. **Verbeterpunten en acties**, met eigenaar.
8. **Vooruitblik**: geplande werkzaamheden, vervangingen, risico's.

## Tabel SLA-prestaties (voorbeeld)

| Norm | Afspraak | Gemeten (maart) | Status |
|---|---|---|---|
| Beschikbaarheid bestandsdienst | 99,5% per maand | 99,8% | Gehaald |
| Prio 1 incident gemeld binnen | 30 min | 20 min gemiddeld | Gehaald |
| Prio 2 opgelost binnen | 8 uur | 9 uur in 2 van 10 gevallen | Niet gehaald |
| Back-up succesvol | 100% van de nachten | 29 van 30 | Niet gehaald |

Normen en waarden zijn voorbeelden.

## Beschikbaarheid berekenen

Beschikbaarheid is de beschikbare tijd gedeeld door de afgesproken servicetijd, meestal zonder geplande onderhoudsvensters als dat zo is afgesproken.

```text safe
Maand met 30 dagen = 43.200 minuten servicetijd
Ongeplande onderbreking: 86 minuten
Beschikbaarheid = (43.200 - 86) / 43.200 = 99,80%
Voor 99,5% mag maximaal 216 minuten onderbreking optreden.
```

Zie voor reken- en negens-uitleg `high-availability-beschikbaarheid-sla-rekenen`.

## Opmaak

- Een pagina samenvatting, details in bijlagen.
- Trendgrafieken voor drie tot zes maanden; een enkele maand zegt weinig.
- Gebruik dezelfde definities elke maand; wijzigingen in meetmethode benoem je.
- Verwijs bij afwijkingen naar oorzaak en actie, niet alleen naar het getal.

## Veelvoorkomende fouten

- Alleen groene cijfers; de opdrachtgever vertrouwt het rapport niet meer.
- Cijfers uit verschillende bronnen met verschillende definities.
- Geen acties of eigenaar bij gemiste normen.
- Rapport wordt verstuurd maar nooit besproken.

## Controle achteraf

- Zijn gemiste normen toegelicht en zijn acties in het volgende rapport terug te vinden?
- Kan de opdrachtgever de cijfers herleiden tot een bron (ticketsysteem, monitoring)?

---
id: wijzigingskalender-change-freeze-planning
title: Wijzigingskalender en change freeze plannen
category: ontwerp
subcategory: Wijzigingsbeheer
description: Een gezamenlijke wijzigingskalender opzetten met onderhoudsvensters, botsingscontrole, change freeze-periodes rond piekmomenten en afspraken over uitzonderingen.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Wijzigingsbeheer, ITIL]
tags: [wijzigingskalender, change calendar, change freeze, freeze periode, code freeze, onderhoudsvenster, planning wijzigingen, botsing, forward schedule of change, FSC, piekperiode, jaarafsluiting, uitzondering, wijzigingsvenster]
wp: [B1-K2-W2, P2-K1-W2]
related: [wijzigingsbeheer-rfc-sjabloon, itil-change-enablement-standaard-normaal-nood, onderhoudsvenster-patchplanning-sjabloon, post-implementation-review-pir-wijziging, rollback-plan-triggers-tijdsbox]
status: general
errorcodes: []
source: PeopleCert - ITIL 4 Service Management | https://www.peoplecert.org/browse-certifications/it-governance-and-service-management/ITIL-1 | general | niet live gecontroleerd (2026-12)
---
## Doel

Een wijzigingskalender toont alle geplande wijzigingen en onderhoudsvensters op een plek. Zo voorkom je dat twee wijzigingen elkaar raken en dat een grote wijziging op het slechtste moment plaatsvindt. Een change freeze is een periode waarin alleen noodzakelijke wijzigingen mogen. De vorm van de RFC staat in `wijzigingsbeheer-rfc-sjabloon`.

## Wanneer gebruik je dit?

- Meerdere teams voeren wijzigingen uit op dezelfde omgeving.
- Er zijn vaste piekmomenten (maandafsluiting, jaarafsluiting, verkoopactie, examens).
- Een eerdere wijziging ging mis doordat een andere wijziging tegelijk liep.

## Wat staat in de kalender

| Item | Voorbeeld |
|---|---|
| Wijziging | RFC-nummer en korte omschrijving |
| Datum en tijd | Start en einde van het venster |
| Systemen en diensten | Waar de impact zit |
| Verwachte impact | Geen, korte onderbreking, langere onderbreking |
| Uitvoerder en goedkeurder | Namen of rollen |
| Rollback-moment | Uiterlijk besluittijdstip |
| Vaste vensters | Wekelijks patchvenster, maandelijks onderhoud |
| Freeze-periodes | Periodes met beperkte toelating |

## Stappen

1. Leg vaste onderhoudsvensters vast (zie `onderhoudsvenster-patchplanning-sjabloon`).
2. Leg freeze-periodes vast in overleg met de organisatie, bij voorkeur voor het jaar vooruit.
3. Elke goedgekeurde wijziging krijgt een plek in de kalender.
4. Bij aanvraag controleer je botsingen: zelfde systeem, afhankelijke dienst of dezelfde uitvoerder.
5. Publiceer de kalender voor servicedesk en betrokken teams.
6. Bepaal welke wijzigingen tijdens een freeze mogen: bijvoorbeeld alleen noodwijzigingen, beveiligingsfixes of wijzigingen met expliciete goedkeuring van een aangewezen persoon.

## Voorbeeld freeze-afspraak

```text safe
Freeze: 15 december t/m 5 januari
Toegestaan: noodwijzigingen en kritieke beveiligingspatches met goedkeuring change manager en directie
Niet toegestaan: standaard- en normale wijzigingen, migraties, upgrades
Uitzonderingsroute: aanvraag via RFC met vermelding "freeze-uitzondering", besluit door change manager
Na afloop: ophoping gespreid inplannen, niet alles in de eerste week
```

Data en rollen zijn voorbeelden.

## Veelvoorkomende fouten

- Kalender wordt alleen door een team bijgehouden; andere teams plannen er dwars doorheen.
- Freeze zonder uitzonderingsroute; een noodzakelijke beveiligingspatch wordt daardoor uitgesteld.
- Alles wordt direct na de freeze ingepland; dat geeft een nieuw risicomoment.
- Impact op afhankelijke diensten niet bekeken (zie `service-afhankelijkhedenkaart`).

## Controle achteraf

- Zijn er in de periode botsende wijzigingen geweest?
- Is het aantal uitzonderingen tijdens de freeze beoordeeld en het beleid zo nodig aangepast?

---
id: capaciteitsrapport-schijfgroei-trend-powershell
title: Capaciteitsrapport schijfgroei en prognose met PowerShell
category: ontwerp
subcategory: Monitoring en beheer
description: Periodiek schijfgebruik vastleggen met Get-Volume, groei per maand berekenen en een prognose maken van het moment waarop een volume vol raakt, als basis voor een capaciteitsrapport.
kind: script
platform: Windows Server, Windows 10/11
difficulty: gemiddeld
tech: [PowerShell, Capaciteitsbeheer]
tags: [capaciteitsrapport, schijfgroei, prognose, trend, Get-Volume, SizeRemaining, schijfruimte, groeipercentage, volume vol, capaciteitsplanning, Export-Csv, rapportage, maandelijkse meting, doorlooptijd tot vol, storage growth, forecast]
wp: [B1-K2-W1, P2-K1-W1]
related: [capaciteitsplanning, monitoring-capaciteitsplan, alertdrempels-baseline-hysterese-bepalen, servicerapportage-maandrapport-sla, powershell-cim-wmi-systeeminventaris]
rights: Lezen van volume-informatie is lokaal meestal zonder verhoogde rechten mogelijk; plan via een geplande taak met een eigen account
status: official
errorcodes: []
source: Microsoft Learn - Get-Volume | https://learn.microsoft.com/en-us/powershell/module/storage/get-volume | official | niet live gecontroleerd (2026-12)
---
## Doel

Een capaciteitsrapport laat zien hoeveel ruimte er is, hoe snel het gebruik groeit en wanneer een volume naar verwachting vol is. Dit artikel gebruikt eenvoudige metingen met PowerShell om de groei te volgen. De algemene opzet staat in `capaciteitsplanning` en `monitoring-capaciteitsplan`.

## Wanneer gebruik je dit?

- Je hebt geen monitoringtool met trendgrafieken en wilt toch groei bijhouden.
- Je wilt een onderbouwing voor een uitbreiding van opslag.
- Je schrijft een maandrapportage en wilt cijfers per volume.

## Meten

Lees volumes uit. `Get-Volume` toont onder meer `DriveLetter`, `FileSystemLabel`, `Size` en `SizeRemaining`.

```powershell safe
Get-Volume | Where-Object { $_.DriveLetter } | Select-Object DriveLetter, FileSystemLabel, @{n='GrootteGB';e={[math]::Round($_.Size/1GB,1)}}, @{n='VrijGB';e={[math]::Round($_.SizeRemaining/1GB,1)}}
```

Verwachte uitvoer (voorbeeld, waarden verschillen):

```text output
DriveLetter FileSystemLabel GrootteGB VrijGB
----------- --------------- --------- ------
C           OS                  120,0   45,3
D           Data                500,0  180,7
```

## Meting vastleggen

Voeg elke meting aan een CSV-bestand toe. Plan dit bijvoorbeeld wekelijks of maandelijks met een geplande taak.

```powershell change
$map = 'C:\Beheer\Capaciteit'
New-Item -ItemType Directory -Path $map -Force | Out-Null
Get-Volume | Where-Object { $_.DriveLetter } |
  Select-Object @{n='Datum';e={(Get-Date).ToString('yyyy-MM-dd')}}, @{n='Server';e={$env:COMPUTERNAME}}, DriveLetter, Size, SizeRemaining |
  Export-Csv -Path "$map\schijfgebruik.csv" -Append -NoTypeInformation
```

Het bestand krijgt een regel per volume per meting. `-Append` voegt toe zonder het bestand te overschrijven.

## Groei en prognose berekenen

Met twee metingen bereken je de gemiddelde groei per dag en daaruit de resterende dagen.

```text safe
Meting 1-1-2026: vrij 250 GB op volume van 500 GB (gebruikt 250 GB)
Meting 1-4-2026: vrij 190 GB (gebruikt 310 GB)
Groei = 60 GB in 90 dagen = 0,67 GB per dag
Resterend = 190 GB / 0,67 GB per dag = ongeveer 285 dagen
Bij een waarschuwingsgrens van 20% vrij (100 GB): ongeveer (190 - 100) / 0,67 = 135 dagen
```

Getallen zijn voorbeeldwaarden. Een lineaire schatting is bruikbaar voor korte termijn; houd rekening met pieken, nieuwe projecten en versnellende groei.

## In het rapport

| Volume | Gebruikt | Groei per maand | Drempel bereikt over | Actie |
|---|---|---|---|---|
| D: Data | 310 GB van 500 GB | 20 GB | ca. 4,5 maand (20% vrij) | Uitbreiding plannen in budget |
| C: OS | 75 GB van 120 GB | 1 GB | > 2 jaar | Geen |

## Veelvoorkomende fouten

- Een meting van een dag gebruiken; schommelingen door tijdelijke bestanden of back-ups vertekenen.
- Groei meten zonder rekening te houden met opschoning.
- Vergeten dat een snapshot of schaduwkopie ruimte inneemt.
- Alleen naar vrije ruimte kijken en niet naar het groeitempo.

## Controle achteraf

- Komt het gemeten verbruik na een kwartaal overeen met de prognose? Pas de aanpak aan op de afwijking.
- Staat het CSV-bestand op een plek met back-up en juiste rechten?

> [!LET OP] Dit script meet alleen lokale volumes van de server waarop het draait. Voor meerdere servers voer je het uit via een geplande taak per server of gebruik een monitoringtool.

---
id: risicoregister-bijhouden-maatregelen-eigenaar
title: Risicoregister bijhouden: statussen, eigenaar en maatregelen
category: ontwerp
subcategory: Advies en afwegingen
description: Een risicoregister voor een IT-project of dienst opzetten en actueel houden, met risicoscore, eigenaar, maatregelen, restrisico, statussen en reviewmomenten.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Risicobeheer]
tags: [risicoregister, risicomanagement, risico, kans, impact, risicoscore, maatregel, mitigatie, restrisico, risico-eigenaar, accepteren, vermijden, overdragen, reduceren, review, risk register, project risico]
wp: [P2-K1-W1, P2-K2-W1]
related: [technische-risicoanalyse, business-impactanalyse-bia, threat-model-dataflow-vertrouwensgrenzen, planning-schatting-it-project-buffers, operational-readiness-acceptatie]
status: general
errorcodes: []
source: ISO - ISO 31000 Risicomanagement | https://www.iso.org/iso-31000-risk-management.html | general | niet live gecontroleerd (2026-12)
---
## Doel

Een risicoregister is de lopende lijst van risico's met wie ervoor verantwoordelijk is en welke maatregelen zijn genomen. Het bepalen van kans en impact staat in `technische-risicoanalyse`; dit artikel gaat over het bijhouden als levend document.

## Wanneer gebruik je dit?

- Een project of dienst heeft meerdere risico's die opvolging nodig hebben.
- Een opdrachtgever wil weten welke risico's open staan en wat eraan wordt gedaan.
- Je levert een beheerplan waarin risicobeheer is opgenomen.

## Velden

| Veld | Uitleg |
|---|---|
| ID | R-01, R-02 |
| Omschrijving | Oorzaak, gebeurtenis, gevolg in een zin |
| Kans en impact | Schaal 1-5 |
| Score | Kans x impact |
| Eigenaar | Een persoon |
| Strategie | Vermijden, reduceren, overdragen, accepteren |
| Maatregel | Concrete actie met deadline |
| Restscore | Verwachte score na de maatregel |
| Status | Open, in behandeling, beheerst, geaccepteerd, gesloten, opgetreden |
| Volgende review | Datum |

## Voorbeeldregel

```text safe
R-03  Omschrijving: Door een enkele bestaande beheerder (oorzaak) kan bij uitval of vertrek kennis van
      het back-upsysteem verloren gaan (gebeurtenis), waardoor herstel vertraagt (gevolg).
      Kans 3, Impact 4, Score 12 (hoog)
      Eigenaar: teamleider beheer   Strategie: reduceren
      Maatregel: runbook herstel schrijven en door tweede beheerder testen, voor 30-06-2026
      Restscore: kans 2 x impact 4 = 8 (midden)   Status: in behandeling   Review: 01-06-2026
```

De schaal, namen en data zijn voorbeelden; spreek de schaalbetekenis met de opdrachtgever af.

## Scoreklassen (voorbeeld)

| Score | Klasse | Reactie |
|---|---|---|
| 1-5 | Laag | Monitoren |
| 6-11 | Midden | Maatregel plannen |
| 12-25 | Hoog | Maatregel direct, rapporteren aan opdrachtgever |

## Bijhouden

1. Review per project minstens elke twee weken, bij een dienst per kwartaal.
2. Voeg nieuwe risico's toe bij nieuwe wijzigingen, leveranciers of incidenten.
3. Bij een opgetreden risico: registreer de gevolgen en pas kans of impact van gelijksoortige risico's aan.
4. Een geaccepteerd risico heeft een schriftelijke acceptatie door de risico-eigenaar of opdrachtgever.
5. Sluit een risico alleen als de oorzaak is weggenomen of de dreiging is vervallen.

## Veelvoorkomende fouten

- Een register dat bij de start wordt gemaakt en daarna nooit meer wordt gewijzigd.
- Risico's zonder eigenaar ("het team").
- Maatregelen die geen concrete actie zijn ("beter opletten").
- Scores zonder gedeelde schaal; iedereen leest "hoog" anders.

## Controle achteraf

- Heeft elk open risico een eigenaar, maatregel en reviewdatum?
- Zijn risico's die zijn opgetreden besproken in de evaluatie (zie `project-evaluatie-lessons-learned`)?

---
id: incident-review-blameless-postmortem
title: Incident-review (blameless postmortem) uitvoeren en vastleggen
category: ontwerp
subcategory: Beheer en overdracht
description: Na een storing een incident-review uitvoeren zonder schuldvraag: tijdlijn, oorzaak en bijdragende factoren, wat werkte, verbeteracties met eigenaar, en een sjabloon voor het verslag.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Incidentbeheer, ITIL]
tags: [postmortem, post-mortem, incident review, blameless, schuldvrij, tijdlijn, oorzaakanalyse, root cause, bijdragende factoren, verbeteracties, major incident evaluatie, 5x waarom, five whys, storingsanalyse, lessons learned, RCA]
wp: [B1-K1-W1, B1-K2-W2]
related: [itil-major-incident-management-proces, incidentrespons-fasen, itil-incident-probleem-wijziging, project-evaluatie-lessons-learned, post-implementation-review-pir-wijziging, kennisartikel-schrijven-kb]
status: general
errorcodes: []
source: Google SRE Book - Postmortem Culture | https://sre.google/sre-book/postmortem-culture/ | general | niet live gecontroleerd (2026-12)
---
## Doel

Een incident-review (postmortem) onderzoekt na een ernstige storing wat er is gebeurd, waarom en wat verbeterd moet worden. Uitgangspunt is dat je processen en systemen verbetert, niet iemand de schuld geeft. De afhandeling zelf staat in `itil-major-incident-management-proces`; dit artikel gaat over de analyse achteraf.

## Wanneer gebruik je dit?

- Na een major incident of storing met veel impact.
- Na een bijna-ongeluk (near miss) dat anders ernstig had kunnen aflopen.
- Als een soortgelijk incident herhaaldelijk voorkomt.

## Voorbereiding

1. Plan de review binnen enkele werkdagen nadat het incident is opgelost.
2. Verzamel feiten: tickets, logregels, meldingen, chatverloop, wijzigingen vlak voor het incident.
3. Nodig betrokkenen uit, ook degene die de oplossing uitvoerde.
4. Spreek af: geen schuldvraag, wel eerlijk over wat er gebeurde.

## Tijdlijn en oorzaak

- Maak een tijdlijn in vaste tijdzone met wat is waargenomen, wat is besloten en wat is gedaan.
- Zoek **oorzaak en bijdragende factoren**: vaak is er niet een enkele oorzaak maar een samenloop.
- Een methode is "vijf keer waarom": steeds de vraag stellen waarom iets gebeurde tot een beïnvloedbare oorzaak in proces of ontwerp zichtbaar wordt. Stop bij iets waar je iets aan kunt veranderen, niet bij een persoon.
- Beoordeel ook wat goed ging, bijvoorbeeld snelle detectie of een goed runbook.

## Sjabloon

```text safe
Incident: INC-2026-0231  Datum: 12-03-2026  Duur: 10:05-12:40 (2 u 35 min)
Impact: 60 gebruikers konden niet bij de bestandsdienst; geen dataverlies
Samenvatting: Volume D: van FS01 liep vol, waardoor de dienst stopte.
Tijdlijn:
  10:05 Gebruikers melden dat opslaan niet lukt
  10:20 Servicedesk zet incident door naar beheer
  10:35 Oorzaak gevonden: volume vol door logbestanden van applicatie X
  11:30 Ruimte vrijgemaakt, dienst hersteld
  12:40 Bevestigd door gebruikers, incident gesloten
Oorzaak en bijdragende factoren:
  - Geen alert voor vrije ruimte op D: (drempel ontbrak)
  - Logrotatie van applicatie X niet ingesteld bij installatie
  - Runbook voor volle schijf bestond niet
Wat ging goed: snel besluit tot doorzetten, duidelijke communicatie naar gebruikers
Acties:
  1 Alert vrije ruimte op alle datavolumes   | Beheer   | 20-03-2026
  2 Logrotatie instellen en documenteren     | Appbeheer| 31-03-2026
  3 Runbook "volle schijf" schrijven         | Beheer   | 31-03-2026
```

Alle gegevens zijn voorbeelden.

## Veelvoorkomende fouten

- De review wordt een schuldgesprek; mensen houden informatie achter.
- Alleen de directe oorzaak noteren ("schijf vol") en niet de reden dat niemand het zag.
- Acties zonder eigenaar of deadline.
- Het verslag wordt niet gedeeld; andere teams herhalen dezelfde fout.

## Controle achteraf

- Zijn acties opgenomen in een lijst met een eigenaar en wordt de voortgang bewaakt?
- Is een kennisartikel of runbook geschreven of bijgewerkt (zie `kennisartikel-schrijven-kb`)?
- Zijn ook gerelateerde probleemrecords bijgewerkt?

---
id: kennisbank-governance-reviewcyclus
title: Kennisbank beheren: eigenaarschap, reviewcyclus en kwaliteitsmeting
category: ontwerp
subcategory: Documentatie
description: Een interne kennisbank betrouwbaar houden met artikelstatussen, eigenaar per artikel, reviewdata, kwaliteitscontrole, meetpunten voor gebruik en een werkwijze om verouderde artikelen op te sporen.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Kennisbeheer, Servicemanagement]
tags: [kennisbank, knowledge management, governance, reviewcyclus, artikelstatus, eigenaar, verouderde artikelen, kwaliteitscontrole, meetpunten, hergebruik, zoekopdrachten zonder resultaat, concept, gepubliceerd, vervallen, kennisbeheer, KCS]
wp: [B1-K1-W1, B1-K2-W1]
related: [kennisartikel-schrijven-kb, documentatiestandaarden-naamgeving-versie-review, itil-continual-improvement-pdca-model, gebruikersinstructie-schrijven, runbook-standaardprocedure-sop-sjabloon]
status: general
errorcodes: []
source: PeopleCert - ITIL 4 Service Management | https://www.peoplecert.org/browse-certifications/it-governance-and-service-management/ITIL-1 | general | niet live gecontroleerd (2026-12)
---
## Doel

Een kennisbank is alleen waardevol als de artikelen kloppen en worden gevonden. Dit artikel beschrijft hoe je een kennisbank beheert: wie is eigenaar, wanneer wordt een artikel herzien en hoe meet je of de kennisbank werkt. Het schrijven van een artikel staat in `kennisartikel-schrijven-kb`.

## Wanneer gebruik je dit?

- De kennisbank bevat veel artikelen en niemand weet welke nog kloppen.
- De servicedesk gebruikt hem weinig of krijgt tegenstrijdige antwoorden.
- Je richt een nieuwe kennisbank in en wilt vooraf afspraken maken.

## Artikelstatussen

| Status | Betekenis |
|---|---|
| Concept | In bewerking, niet zichtbaar voor gebruikers |
| Ter review | Wacht op controle door een tweede persoon |
| Gepubliceerd | Zichtbaar, in gebruik |
| Herziening nodig | Reviewdatum verstreken of melding van fout |
| Vervallen | Niet meer van toepassing; gearchiveerd |

## Afspraken

1. **Eigenaar**: elk artikel heeft een eigenaar (persoon of team) en een reviewdatum.
2. **Review voor publicatie**: een tweede persoon controleert op juistheid en leesbaarheid; commando's worden getest.
3. **Reviewfrequentie**: bijvoorbeeld elk half jaar voor technische artikelen, jaarlijks voor algemene; afhankelijk van hoe snel het onderwerp verandert.
4. **Aanleiding voor eerdere review**: wijziging in het systeem, incident, reactie van een lezer.
5. **Lezersterugkoppeling**: een eenvoudige melding "dit klopt niet" of duim omhoog/omlaag.
6. **Vervallen**: artikelen zonder eigenaar of die niet meer kloppen worden vervallen verklaard.

## Meetpunten

| Meting | Wat het zegt |
|---|---|
| Aantal keer geraadpleegd | Welke artikelen worden gebruikt |
| Percentage tickets met gekoppeld artikel | Hergebruik door servicedesk |
| Zoekopdrachten zonder resultaat | Onderwerpen die ontbreken |
| Artikelen met verstreken reviewdatum | Achterstand |
| Aantal meldingen "onjuist" | Kwaliteit |
| Tijd tot oplossing bij tickets met artikel | Effect |

## Maandelijkse routine (voorbeeld)

```text safe
1. Lijst artikelen met verstreken reviewdatum -> verdelen over eigenaren, afronden binnen 4 weken
2. Top 10 zoekopdrachten zonder resultaat -> artikelen laten schrijven of synoniemen/tags toevoegen
3. Meldingen "onjuist" behandelen binnen 5 werkdagen
4. Bijdrage uit nieuwe oplossingen (tickets) -> concept-artikelen maken
5. Resultaten bespreken in het teamoverleg
```

Termijnen zijn voorbeelden.

## Veelvoorkomende fouten

- Alleen schrijven en nooit herzien; na een jaar is de helft verouderd.
- Geen eigenaar; niemand voelt zich verantwoordelijk.
- Te lange artikelen die niemand leest; splits per onderwerp.
- Zoektermen en tags ontbreken waardoor goede artikelen niet worden gevonden.

## Controle achteraf

- Heeft elk gepubliceerd artikel een eigenaar en geldige reviewdatum?
- Daalt het aantal zoekopdrachten zonder resultaat en stijgt het hergebruik in tickets?

---
id: beheerorganisatie-lijnenmodel-taakverdeling
title: Beheerorganisatie: lijnenmodel en taakverdeling tussen 1e, 2e en 3e lijn
category: ontwerp
subcategory: Beheer en overdracht
description: Het lijnenmodel voor IT-ondersteuning uitleggen met taken, bevoegdheden, doorzetcriteria, kennisborging en kosten per lijn, inclusief een voorbeeld voor een klein en een middelgroot bedrijf.
kind: concept
platform: Platformonafhankelijk
difficulty: beginner
tech: [Servicemanagement, ITIL]
tags: [lijnenmodel, eerste lijn, tweede lijn, derde lijn, 1e lijn, 2e lijn, 3e lijn, servicedesk, taakverdeling, doorzetten, functionele escalatie, beheerorganisatie, tier 1, tier 2, tier 3, first line, second line, support model, doorzetcriteria]
wp: [B1-K1-W1, B1-K2-W2]
related: [itil-incident-probleem-wijziging, ticketkwaliteit-escalatiematrix, oncall-escalatiebeleid-ontwerpen, ola-underpinning-contract-sla-keten, service-eigenaarschap-raci-matrix, kennisbank-governance-reviewcyclus]
status: general
errorcodes: []
source: PeopleCert - ITIL 4 Service Management | https://www.peoplecert.org/browse-certifications/it-governance-and-service-management/ITIL-1 | general | niet live gecontroleerd (2026-12)
---
## Doel

In een lijnenmodel is ondersteuning in niveaus verdeeld, zodat eenvoudige meldingen snel en goedkoop worden opgelost en complexe meldingen bij specialisten terechtkomen. Dit artikel legt de verdeling uit en geeft criteria voor doorzetten. De ticketmatrix zelf staat in `ticketkwaliteit-escalatiematrix`.

## Wanneer gebruik je dit?

- Je richt een servicedesk of beheerteam in.
- Je beschrijft in een advies wie wat doet na oplevering.
- Meldingen blijven te lang hangen omdat onduidelijk is wie ze oppakt.

## De lijnen

| Lijn | Typische taken | Kennis | Voorbeeld |
|---|---|---|---|
| 1e lijn (servicedesk) | Melding opnemen, registreren, eenvoudige oplossingen volgens kennisbank, wachtwoordreset, doorzetten | Breed, procedureel | Gebruiker kan niet printen: stuurprogramma opnieuw koppelen |
| 2e lijn (beheer) | Technische analyse, inrichting, configuratie, gebruikersbeheer, patches | Dieper per vakgebied | Printserver reageert niet: service herstarten, logs bekijken |
| 3e lijn (specialist, leverancier, ontwikkelaar) | Complexe problemen, ontwerp, firmwarefouten, code | Specialistisch | Fout in firmware van de printer: leverancier |

Een kleine organisatie heeft vaak een IT-medewerker die 1e en 2e lijn combineert en een externe partij voor de 3e lijn. De rollen zijn dan nog steeds apart te beschrijven.

## Doorzetten

Een melding gaat naar de volgende lijn als:

1. De 1e lijn de oplossing niet in de kennisbank of via een standaardstap vindt binnen een afgesproken tijd (bijvoorbeeld 15 tot 20 minuten).
2. Bevoegdheid of toegang nodig is die de lijn niet heeft.
3. De impact groot is (meerdere gebruikers, bedrijfskritische dienst).
4. De SLA-tijd dreigt te verlopen.

Bij doorzetten stuurt de eerste lijn mee: wat is gemeld, wat is al geprobeerd, impact, contactgegevens en uitkomsten van controles. Zonder deze informatie begint de volgende lijn opnieuw.

## Voorbeeldregeling

```text safe
1e lijn: opnemen en categoriseren binnen 5 minuten; oplossen volgens kennisbank binnen 20 minuten; anders doorzetten naar 2e lijn met verslag
2e lijn: reactie binnen 2 uur (prio 3), analyse en oplossing of doorzetten naar 3e lijn binnen 8 uur
3e lijn: volgens contract met leverancier; 2e lijn blijft aanspreekpunt van de gebruiker
Terugkoppeling: de lijn die oplost werkt het ticket bij en voegt een kennisartikel toe als het nog niet bestaat
```

Tijden zijn voorbeelden.

## Veelvoorkomende fouten

- 1e lijn zet alles door omdat de kennisbank ontbreekt; 2e lijn raakt overbelast.
- 2e lijn lost dingen op zonder registratie, waardoor kennis verdwijnt.
- Gebruiker wordt van lijn naar lijn gestuurd zonder vast aanspreekpunt.
- Geen afspraken met de 3e lijn over reactietijd (zie `ola-underpinning-contract-sla-keten`).

## Controle achteraf

- Hoeveel meldingen lost de 1e lijn zelf op? Een stijgend percentage wijst op een werkende kennisbank.
- Hoe lang blijft een melding gemiddeld in elke lijn?

---
id: onboarding-nieuwe-beheerder-inwerkplan
title: Inwerkplan voor een nieuwe systeembeheerder of stagiair
category: ontwerp
subcategory: Beheer en overdracht
description: Een inwerkplan voor een nieuwe systeembeheerder of stagiair opstellen: toegang, rechten in stappen, leerdoelen per week, begeleiding, veilige oefenomgeving en beoordeling.
kind: template
platform: Platformonafhankelijk
difficulty: beginner
tech: [Active Directory, Toegangsbeheer]
tags: [onboarding beheerder, inwerkplan, stagiair, nieuwe collega, beheerder inwerken, toegang stapsgewijs, rechten, least privilege, mentor, leerdoelen, 30-60-90, oefenomgeving, introductie, werkplek inrichten, accounts aanmaken]
wp: [B1-K1-W1, B1-K2-W1]
related: [cmdb-assetbeheer-onboarding-offboarding, beheerder-uitdiensttreding-overdracht-checklist, cia-triad-least-privilege, ad-tiering-model-admin-hardening, runbook-standaardprocedure-sop-sjabloon, kennisbank-governance-reviewcyclus]
status: general
errorcodes: []
source: Algemene praktijk voor onboarding in IT-beheer | https://www.ncsc.nl/ | general | hoofd-URL als verwijzing, niet live gecontroleerd (2026-12)
---
## Doel

Een nieuwe beheerder of stagiair moet snel nuttig kunnen werken zonder dat hij te veel of te weinig toegang heeft. Een inwerkplan regelt wat er voor de eerste dag klaar staat, welke rechten er in welke volgorde bijkomen en wat de persoon in de eerste weken leert. Onboarding van een gewone gebruiker staat in `cmdb-assetbeheer-onboarding-offboarding`.

## Wanneer gebruik je dit?

- Een nieuwe collega of stagiair start in het beheerteam.
- Je wilt voorkomen dat beheerrechten uit gemak direct breed worden uitgedeeld.
- Je moet een inwerktraject beschrijven voor een opdracht of stage.

## Voor de eerste dag

| Onderdeel | Actie |
|---|---|
| Account | Persoonlijk account volgens naamgeving, tijdelijk wachtwoord via veilig kanaal, MFA instellen |
| Apparaat | Laptop ingericht volgens standaard, gelabeld en geregistreerd in de inventaris |
| Toegang | Basisgroepen: e-mail, kennisbank, ticketsysteem, chat |
| Beheerrechten | Nog niet; apart beheeraccount na instructie (zie `ad-tiering-model-admin-hardening`) |
| Mentor | Een vaste aanspreekpersoon |
| Planning | Eerste weken in een gedeelde agenda |

## Rechten in stappen

1. **Week 1**: alleen lezen in beheersystemen, meekijken met de mentor.
2. **Week 2 tot 4**: beperkte beheerrechten op test- en acceptatieomgeving; productie onder begeleiding.
3. **Na eerste beoordeling**: beheerrechten op productie voor afgesproken taken, persoonlijk beheeraccount met MFA.
4. Elk extra recht wordt aangevraagd, goedgekeurd en vastgelegd (zie `cia-triad-least-privilege`).

## Leerdoelen (voorbeeld)

```text safe
Week 1: omgeving, netwerkschema, diensten, ticketproces, veiligheidsregels
Week 2: gebruikersbeheer, wachtwoordreset, standaardhandelingen volgens runbooks
Week 3: monitoring en alerts begrijpen, een melding afhandelen onder begeleiding
Week 4: een kleine wijziging doorvoeren via het wijzigingsproces op testomgeving
Week 5-8: eigen taakgebied, een kennisartikel schrijven, deelname aan piket als toeschouwer
Beoordeling: gesprek na 4 en 8 weken met mentor en teamleider
```

Termijnen zijn voorbeelden.

## Oefenomgeving

Zorg voor een testomgeving of virtuele machines waarin de nieuwe collega kan oefenen zonder productierisico. Beschrijf waar die staat en welke regels gelden (geen productiegegevens, geen koppeling met het bedrijfsnetwerk zonder afspraak).

## Veelvoorkomende fouten

- Direct domeinbeheerrechten "omdat het sneller is".
- Geen mentor; vragen blijven liggen.
- Documentatie en wachtwoordkluis zijn niet toegankelijk op dag 1.
- Geen afspraak wanneer rechten worden uitgebreid of ingetrokken (bij einde stage).

## Controle achteraf

- Heeft de nieuwe collega alleen de rechten die bij zijn taken horen?
- Is de volgende nieuwe collega sneller ingewerkt doordat het plan is aangepast?

---
id: onderhoudscontract-leverancier-afspraken-checklist
title: Onderhouds- en supportcontract met een leverancier beoordelen: checklist
category: ontwerp
subcategory: Advies en afwegingen
description: Een IT-onderhouds- of supportcontract beoordelen op reactie- en hersteltijden, servicetijden, dekking, vervangingsonderdelen, escalatie, exitafspraken en kosten, met een checklist en voorbeeldafspraken.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Contractbeheer, Leveranciersbeheer]
tags: [onderhoudscontract, supportcontract, leverancier, SLA contract, reactietijd, hersteltijd, servicetijden, next business day, NBD, 24x7, garantie, vervangende onderdelen, exit, opzegtermijn, contractbeoordeling, support, onderhoud, hardwareonderhoud]
wp: [P2-K2-W1, B1-K2-W1]
related: [it-leveranciersbeoordeling-matrix, ola-underpinning-contract-sla-keten, sla-kpi-afspraken, tco-kostenraming-hardware-cloud-advies, externe-leverancier-toegang-onboarding]
status: general
errorcodes: []
source: PeopleCert - ITIL 4 Service Management | https://www.peoplecert.org/browse-certifications/it-governance-and-service-management/ITIL-1 | general | niet live gecontroleerd (2026-12)
---
## Doel

Een onderhoudscontract bepaalt wat een leverancier moet doen als iets stuk gaat of ondersteuning nodig is. Dit artikel is een checklist om een contract of offerte te beoordelen op punten die in de praktijk uitmaken of de dienstverlening past bij wat de organisatie nodig heeft. Dit is geen juridisch advies; laat contracten voor ondertekening juridisch beoordelen.

## Wanneer gebruik je dit?

- Je adviseert over aanschaf van een server, firewall of applicatie met bijbehorend onderhoud.
- Een contract wordt verlengd en je wilt weten of het nog past.
- Je vergelijkt twee leveranciers (zie `it-leveranciersbeoordeling-matrix`).

## Checklist

| Onderwerp | Vraag |
|---|---|
| Dekking | Welke systemen, versies en locaties vallen eronder? Wat niet? |
| Servicetijden | Kantooruren of 24/7? Gelden feestdagen? |
| Reactietijd | Hoe snel na melding reageert de leverancier, per prioriteit? |
| Hersteltijd of oplostijd | Is er een norm voor herstel of alleen voor reactie? Een reactietijd is niet hetzelfde als een hersteltijd. |
| Vervangende onderdelen | Hoe snel aanwezig (bijvoorbeeld volgende werkdag), of vervangend apparaat? |
| Meldprocedure | Waar en door wie mag worden gemeld, in welke taal, welke gegevens zijn nodig? |
| Escalatie | Contactpersonen en stappen bij overschrijding |
| Updates en patches | Inbegrepen? Binnen welke termijn komen beveiligingsupdates beschikbaar? |
| Kosten | Vaste prijs, uurtarief, voorrijkosten, buiten-kantooruren-toeslag |
| Aansprakelijkheid | Beperkingen, verzekeringen |
| Gegevens | Wat gebeurt er met data op defecte schijven die worden ingeleverd? |
| Rapportage | Periodieke servicerapportage, evaluatiemoment |
| Looptijd | Duur, stilzwijgende verlenging, opzegtermijn |
| Exit | Overdracht van documentatie, configuratie en gegevens bij beëindiging |

## Voorbeeld van afspraken

```text safe
Dekking: firewall FW01 en bijbehorende licenties
Servicetijden: ma-vr 08:00-18:00, uitgezonderd erkende feestdagen
Reactie: prio 1 binnen 1 uur, prio 2 binnen 4 uur, prio 3 binnen 1 werkdag
Herstel: prio 1 streefwaarde 8 uur, onderdeel vervangen binnen 1 werkdag na diagnose
Updates: beveiligingsupdates binnen 14 dagen na release van de fabrikant
Looptijd: 3 jaar, opzegging 3 maanden voor einddatum
Exit: configuratiebestanden en documentatie binnen 10 werkdagen na beëindiging
```

Alle waarden zijn voorbeelden.

## Afstemmen op de eigen eisen

Gebruik de uitkomsten van de business-impactanalyse (zie `business-impactanalyse-bia`) om te bepalen welke hersteltijd nodig is. Een dienst die een dag uit mag vallen, vraagt een ander contract dan een bedrijfskritische dienst.

## Veelvoorkomende fouten

- Alleen op prijs kiezen en niet kijken naar servicetijden en hersteltijden.
- Reactietijd aanzien voor hersteltijd.
- Stilzwijgende verlenging niet bewaken; contract loopt door zonder evaluatie.
- Geen exitafspraken; overstappen wordt duur.

## Controle achteraf

- Staan einddatum, opzegtermijn en contactgegevens in de inventaris of CMDB?
- Wordt de prestatie van de leverancier periodiek getoetst aan de afspraken?

---
id: periodieke-beheertaken-jaarkalender
title: Periodieke beheertaken plannen met een jaarkalender
category: ontwerp
subcategory: Monitoring en beheer
description: Terugkerende beheertaken (patchen, back-uptest, certificaten, licenties, accountreview, DR-oefening) vastleggen in een jaarkalender met frequentie, eigenaar, bewijs en controle.
kind: template
platform: Platformonafhankelijk
difficulty: beginner
tech: [Beheer, Servicemanagement]
tags: [periodieke taken, beheerkalender, jaarkalender, onderhoudsplanning, terugkerende taken, patch, back-uptest, certificaten, licenties, accountreview, DR-oefening, kwartaal, maandelijks, wekelijks, beheerroutine, checklist, planning beheer]
wp: [B1-K1-W1, B1-K2-W1]
related: [patchmanagement-procedure, backup-testen-hersteltest-draaiboek, onderhoudsvenster-patchplanning-sjabloon, licentiebeheer-software-inventaris, disaster-recovery-plan-bcp-sjabloon, runbook-standaardprocedure-sop-sjabloon]
status: general
errorcodes: []
source: PeopleCert - ITIL 4 Service Management | https://www.peoplecert.org/browse-certifications/it-governance-and-service-management/ITIL-1 | general | niet live gecontroleerd (2026-12)
---
## Doel

Veel beheerproblemen ontstaan doordat een terugkerende taak vergeten wordt: een certificaat verloopt, een back-up wordt nooit getest of een account van een vertrokken medewerker blijft actief. Een jaarkalender met vaste taken, eigenaren en bewijs voorkomt dat.

## Wanneer gebruik je dit?

- Je neemt een omgeving over of schrijft een beheerplan.
- Je wilt aantonen dat beheer aantoonbaar volgens afspraak plaatsvindt.
- Je hebt een eenmanszaak of klein team zonder tools voor taakplanning.

## Voorbeeld van taken

| Frequentie | Taak | Bewijs | Referentie |
|---|---|---|---|
| Dagelijks | Controle back-upresultaat en monitoringmeldingen | Logboek of ticket | `backup-herstelprocedure` |
| Wekelijks | Patchvenster, controle op mislukte updates | Patchrapport | `patchmanagement-procedure` |
| Maandelijks | Controle vrije ruimte en trend, controle op licenties, review van beheeraccounts | Rapport, lijst | `capaciteitsplanning` |
| Kwartaal | Hersteltest van een back-up, test van alertpad, controle inactieve accounts | Testrapport | `backup-testen-hersteltest-draaiboek` |
| Halfjaar | Review van handleidingen en runbooks, test van noodtoegang | Reviewlog | `documentatiestandaarden-naamgeving-versie-review` |
| Jaarlijks | DR-oefening, risicoreview, contract- en leveranciersreview, vervangingsplanning | Verslag | `disaster-recovery-plan-bcp-sjabloon` |
| Per datum | Certificaten (verloop), domeinregistratie, support- en garantie-einde | Lijst met einddata | Zie hieronder |

Frequenties zijn voorbeelden; stem ze af op risico en afspraken.

## Einddatums bewaken

Maak een lijst van alles wat verloopt, met een waarschuwing ruim voor de einddatum.

```text safe
Item                         Einddatum    Waarschuwing   Eigenaar
Webcertificaat portal        2026-09-30   30 dagen eerder  Beheer
Domeinregistratie            2027-01-15   60 dagen eerder  Beheer
Firewall-support             2027-03-31   90 dagen eerder  Inkoop
Software-abonnement CRM      2026-12-31   60 dagen eerder  Applicatiebeheer
```

## Uitvoering en bewijs

1. Elke taak krijgt een eigenaar en een plek in een gedeelde agenda of taaksysteem.
2. Voer de taak uit en leg het bewijs vast: datum, wie, resultaat, afwijkingen.
3. Bij afwijkingen volgt een ticket of wijziging.
4. Controleer elk kwartaal of alle geplande taken zijn uitgevoerd.

## Veelvoorkomende fouten

- Taken staan in iemands hoofd; bij ziekte of vertrek gaan ze verloren.
- Geen bewijs; achteraf kan niet worden aangetoond dat de taak is gedaan.
- Alle taken op dezelfde dag; piek en slordigheid.
- Taken die geen nut meer hebben blijven staan; herzie de lijst jaarlijks.

## Controle achteraf

- Zijn alle taken van het vorige kwartaal afgevinkt met bewijs?
- Is een nieuw systeem of dienst toegevoegd aan de kalender bij ingebruikname (zie `operational-readiness-acceptatie`)?

---
id: cab-vergadering-agenda-besluitvorming
title: CAB-vergadering voorbereiden en leiden: agenda en besluitvorming
category: ontwerp
subcategory: Wijzigingsbeheer
description: Een Change Advisory Board (CAB) of wijzigingsoverleg organiseren met samenstelling, agenda, beoordelingscriteria, besluiten, notulen en afhandeling van spoedwijzigingen.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Wijzigingsbeheer, ITIL]
tags: [CAB, change advisory board, wijzigingsoverleg, wijzigingsadviesraad, ECAB, emergency CAB, agenda, besluitvorming, notulen, beoordeling RFC, impact, risico, goedkeuren, afwijzen, uitstellen, change manager, change authority]
wp: [B1-K2-W2, P2-K1-W2]
related: [wijzigingsbeheer-rfc-sjabloon, itil-change-enablement-standaard-normaal-nood, wijzigingskalender-change-freeze-planning, post-implementation-review-pir-wijziging, rollback-plan-triggers-tijdsbox]
status: general
errorcodes: []
source: PeopleCert - ITIL 4 Service Management | https://www.peoplecert.org/browse-certifications/it-governance-and-service-management/ITIL-1 | general | niet live gecontroleerd (2026-12)
---
## Doel

Een CAB (change advisory board) is een groep die wijzigingen beoordeelt op risico en impact en de change manager adviseert. In ITIL 4 wordt het begrip change authority gebruikt voor degene of het orgaan dat een wijziging goedkeurt; een CAB kan die rol vervullen of adviseren. Dit artikel gaat over de praktijk van het overleg. De soorten wijzigingen staan in `itil-change-enablement-standaard-normaal-nood`.

## Wanneer gebruik je dit?

- Normale wijzigingen met merkbare impact hebben een afgewogen besluit nodig.
- Je richt wijzigingsbeheer in en bepaalt wie beslist.
- Het overleg duurt te lang of levert geen besluiten.

## Samenstelling

| Rol | Reden |
|---|---|
| Change manager (voorzitter) | Leidt, bewaakt proces |
| Beheer/technisch specialist | Technische haalbaarheid en risico |
| Servicedesk of servicemanager | Impact op gebruikers |
| Vertegenwoordiger business | Timing en bedrijfsimpact |
| Beveiligingsverantwoordelijke | Voor wijzigingen met beveiligingsrisico |
| Aanvrager | Licht toe |

Klein team: dezelfde groep als het beheeroverleg, met een beperkte agenda.

## Voorbereiding

1. RFC's moeten uiterlijk een afgesproken tijd voor het overleg binnen zijn (bijvoorbeeld twee werkdagen).
2. De change manager controleert of elke RFC compleet is: doel, impact, plan, testresultaat, rollback.
3. Standaardwijzigingen komen niet in het overleg; zij zijn vooraf toegestaan.
4. Stuur de agenda en RFC-overzicht vooraf rond.

## Agenda (voorbeeld, 30 minuten)

```text safe
1. Terugblik: wijzigingen sinds vorige keer (geslaagd, mislukt, noodwijzigingen) - 5 min
2. Nieuwe RFC's: per RFC doel, impact, risico, planning, rollback - 15 min
3. Botsingscontrole met wijzigingskalender - 5 min
4. Besluiten en acties herhalen - 5 min
```

## Beoordelingsvragen per RFC

- Wat is het doel en wat gebeurt er als we het niet doen?
- Welke diensten en gebruikers worden geraakt?
- Is het getest en zijn de resultaten bekend?
- Wat is het rollback-plan en de tijdsbox (zie `rollback-plan-triggers-tijdsbox`)?
- Past het in het onderhoudsvenster en botst het niet met een andere wijziging?
- Wie voert uit en wie is bereikbaar tijdens de wijziging?

## Besluiten

| Besluit | Betekenis |
|---|---|
| Goedgekeurd | Uitvoeren volgens plan |
| Goedgekeurd met voorwaarden | Bijvoorbeeld extra test of ander tijdstip |
| Uitgesteld | Informatie ontbreekt of timing past niet |
| Afgewezen | Risico te groot of onvoldoende onderbouwing |

Leg elk besluit vast met reden, in het RFC en in de notulen.

## Spoedwijzigingen

Voor noodwijzigingen is er een kleinere groep (vaak ECAB genoemd) die snel kan beslissen, meestal telefonisch. Registreer achteraf alles volledig en doe een evaluatie (zie `post-implementation-review-pir-wijziging`).

## Veelvoorkomende fouten

- Het overleg wordt een technische discussie in plaats van een risicobeoordeling.
- RFC's komen te laat of incompleet binnen.
- Geen duidelijke beslisser; adviezen blijven hangen.
- Besluiten worden niet vastgelegd en niet teruggekoppeld aan de aanvrager.

## Controle achteraf

- Zijn alle besluiten en acties gedateerd vastgelegd en de aanvragers geïnformeerd?
- Is het percentage mislukte wijzigingen en noodwijzigingen gemeten en besproken?


---
id: alertdrempels-baseline-hysterese-bepalen
title: Alertdrempels bepalen met baseline, duur en hysterese
category: ontwerp
subcategory: Monitoring en beheer
description: Drempelwaarden voor monitoringalerts onderbouwen met een gemeten baseline, een minimale duur en een herstelwaarde, zodat alerts bruikbaar zijn en niet continu flapperen, met voorbeeld in Prometheus en Zabbix-termen.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Monitoring, Prometheus, Zabbix]
tags: [alertdrempel, drempelwaarde, threshold, baseline, hysterese, hysteresis, flapping, for, minimale duur, alert fatigue, waarschuwing, kritiek, warning, critical, CPU, schijfruimte, geheugen, alertregel, trigger]
wp: [B1-K2-W1, P2-K1-W2]
related: [monitoring-alerting-ontwerp, monitoring-capaciteitsplan, oncall-escalatiebeleid-ontwerpen, sli-slo-errorbudget-ontwerpen, monitoring-alerts-ontwerpen-ruis]
status: official
errorcodes: []
source: Prometheus - Alerting rules | https://prometheus.io/docs/prometheus/latest/configuration/alerting_rules/ | official | niet live gecontroleerd (2026-12)
source: Zabbix documentation - Triggers | https://www.zabbix.com/documentation/current/ | official | hoofdpagina documentatie, niet live gecontroleerd (2026-12)
---
## Doel

Een drempel is het punt waarop een meetwaarde een melding veroorzaakt. Te strakke drempels leveren ruis op; te ruime drempels melden te laat. Dit artikel gaat over het onderbouwen van de waarden. De bredere opzet van monitoring staat in `monitoring-alerting-ontwerp`.

## Wanneer gebruik je dit?

- Je richt een nieuwe alert in en weet niet bij welke waarde je moet melden.
- Een bestaande alert gaat steeds af zonder dat er iets mis is.
- Je past drempels aan na een capaciteitswijziging.

## Aanpak

1. **Baseline meten**: bekijk minimaal een tot twee weken normaal gebruik, inclusief pieken zoals back-ups of maandafsluiting.
2. **Bepaal wat de gebruiker merkt**: een hoog CPU-gebruik is pas een probleem als de dienst traag wordt.
3. **Twee niveaus**: waarschuwing (actie binnen een werkdag) en kritiek (nu handelen).
4. **Minimale duur**: alleen melden als de situatie langer duurt dan een korte piek.
5. **Hysterese**: het herstelpunt lager dan de meldpunt, zodat een waarde rond de grens niet steeds aan- en uitgaat.
6. **Actie koppelen**: elke alert verwijst naar een runbook of vervolgstap.

## Voorbeeldtabel

| Meting | Waarschuwing | Kritiek | Duur | Opmerking |
|---|---|---|---|---|
| Schijfruimte vrij | minder dan 20% | minder dan 10% | 15 min | Per volume; groeiende schijven eerder |
| CPU-gebruik | boven 85% | boven 95% | 15 min | Pieken door back-up uitzonderen |
| Beschikbaar geheugen | minder dan 15% | minder dan 5% | 10 min | Let op cache-gedrag van het OS |
| Ping/poort niet bereikbaar | n.v.t. | ja | 3 opeenvolgende mislukte checks | Voorkomt valse alarmen door een dropped packet |
| Certificaat verloopt | binnen 30 dagen | binnen 7 dagen | n.v.t. | Datumgebaseerd |

De percentages zijn uitgangspunten; stel ze af op de baseline en afspraken in de SLA.

## Voorbeeld in Prometheus

Het veld `for` houdt in dat de voorwaarde de hele aangegeven duur waar moet zijn voordat de alert actief wordt.

```yaml safe
groups:
  - name: voorbeeld-host
    rules:
      - alert: HoogCpuGebruik
        expr: 100 - (avg by (instance) (rate(node_cpu_seconds_total{mode="idle"}[5m])) * 100) > 90
        for: 15m
        labels:
          severity: warning
        annotations:
          summary: "CPU boven 90% gedurende 15 minuten op {{ $labels.instance }}"
```

Dit gaat uit van de node_exporter-metric `node_cpu_seconds_total`. Pas de drempel en duur aan je eigen baseline aan.

## Hysterese in Zabbix

Zabbix laat een probleemexpressie en een aparte herstelexpressie toe. Zo meld je bij bijvoorbeeld meer dan 90 procent en herstel je pas onder 80 procent. De exacte syntaxis hangt af van de Zabbix-versie; raadpleeg de documentatie van de versie die je gebruikt.

> [!VERIFIEER] Controleer de triggersyntaxis voor probleem- en herstelexpressie in de documentatie van jouw Zabbix-versie voordat je ze overneemt.

## Veelvoorkomende fouten

- Drempels uit een handleiding overnemen zonder baseline.
- Geen minimale duur; elke piek geeft een melding.
- Alle meldingen als kritiek; niemand weet wat echt dringend is.
- Alert zonder eigenaar of vervolgstap.

## Controle achteraf

- Is het aantal meldingen per week na een maand gemeten en is minstens de helft nog echt actiegericht?
- Zijn drempels herzien na wijzigingen in de omgeving (zie `monitoring-capaciteitsplan`)?

---
id: oncall-escalatiebeleid-ontwerpen
title: Escalatiebeleid en bereikbaarheid (on-call) voor IT-alerts ontwerpen
category: ontwerp
subcategory: Monitoring en beheer
description: Een escalatiepad voor alerts ontwerpen met niveaus, reactietijden, piketrooster, overdracht, vervanging bij geen reactie en vastlegging, zodat een kritieke melding altijd bij iemand terechtkomt.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Monitoring, Servicemanagement]
tags: [escalatie, escalatiebeleid, on-call, piket, bereikbaarheidsdienst, escalatiepad, reactietijd, piketrooster, alert routing, functionele escalatie, hiërarchische escalatie, overdracht, bereikbaarheid, incident, prioriteit, waakdienst]
wp: [B1-K1-W1, B1-K2-W2]
related: [monitoring-alerting-ontwerp, alertdrempels-baseline-hysterese-bepalen, ticketkwaliteit-escalatiematrix, itil-major-incident-management-proces, sla-kpi-afspraken, linux-ops-service-owner-escalation]
status: general
errorcodes: []
source: PeopleCert - ITIL 4 Service Management | https://www.peoplecert.org/browse-certifications/it-governance-and-service-management/ITIL-1 | general | niet live gecontroleerd (2026-12)
---
## Doel

Een alert is nutteloos als niemand reageert. Een escalatiebeleid beschrijft wie wanneer wordt gewaarschuwd, wat er gebeurt als die niet reageert en wie de leiding neemt bij een groot incident. Voor de ticketmatrix van de servicedesk zie `ticketkwaliteit-escalatiematrix`; dit artikel gaat over alerts en bereikbaarheid.

## Wanneer gebruik je dit?

- Je richt monitoring in voor diensten die buiten kantooruren beschikbaar moeten zijn.
- Een kritieke melding bleef onopgemerkt omdat de ontvanger niet bereikbaar was.
- Je moet in een SLA vastleggen wanneer en door wie wordt gereageerd.

## Twee soorten escalatie

- **Functionele escalatie**: doorzetten naar iemand met meer kennis (van servicedesk naar netwerkbeheer naar leverancier).
- **Hiërarchische escalatie**: doorzetten naar iemand met meer bevoegdheid of verantwoordelijkheid (teamleider, manager) als tijd, impact of besluit dat vraagt.

## Niveaus (voorbeeld)

| Niveau | Wie | Wanneer | Reactietijd (voorbeeld) |
|---|---|---|---|
| 1 | Dienstdoende beheerder (piket) | Kritieke alert | 15 minuten bevestigen |
| 2 | Tweede beheerder of specialist | Geen bevestiging na 15 min of niet oplosbaar | 30 minuten |
| 3 | Teamleider beheer | Geen oplossing na 60 minuten of impact op meerdere diensten | 30 minuten |
| 4 | Leverancier of manager/crisisteam | Majeur incident of leveranciersprobleem | Volgens contract |

Tijden zijn voorbeeldwaarden; leid ze af uit de SLA en de impact van de dienst.

## Elementen van het beleid

1. **Welke alerts** leiden tot een oproep buiten kantooruren (alleen kritiek).
2. **Rooster**: vaste wisseling (bijvoorbeeld wekelijks), vervanging bij ziekte, regels voor rust.
3. **Kanalen**: primair, aanvullend en een back-up als het hoofdkanaal uitvalt.
4. **Bevestigen**: de ontvanger meldt dat hij het oppakt.
5. **Automatische doorschakeling** naar het volgende niveau bij uitblijven van bevestiging.
6. **Overdracht** bij wisseling: lopende meldingen en bijzonderheden.
7. **Vastleggen**: tijd van melding, bevestiging en oplossing, voor rapportage.

## Voorbeeld escalatiekaart voor de beheerder

```text safe
Dienst: Bedrijfskritische bestandsdienst   Venster: 24/7 voor prio 1
Alert prio 1: bevestigen binnen 15 min -> geen bevestiging: tweede beheerder
Na 60 min geen oplossing: teamleider beheer
Impact meerdere diensten of data-verlies verdacht: major incident-proces starten
Communicatie: eerste bericht binnen 30 min naar servicedesk, daarna elke 60 min
Runbook: link in de alert (zie runbookstandaard)
```

## Veelvoorkomende fouten

- Een telefoonnummer van een persoon dat niet wordt bijgehouden.
- Geen vervanging bij ziekte of vakantie.
- Alle alerts buiten kantooruren als oproep; vermoeidheid en negeren volgen.
- Geen afspraak over vergoeding of rust voor de dienstdoende; dit moet via arbeidsvoorwaarden en regelgeving, dat valt buiten dit artikel.

## Controle achteraf

- Test het pad minstens een keer per kwartaal met een testalert en meet de bevestigingstijd.
- Zijn gemiste of late bevestigingen besproken en is het pad aangepast?

---
id: documentatiestandaarden-naamgeving-versie-review
title: Documentatiestandaarden: naamgeving, versiebeheer en reviewcyclus
category: ontwerp
subcategory: Documentatie
description: Afspraken voor technische documentatie vastleggen: bestandsnamen, versienummers, documenteigenaar, goedkeuring, reviewfrequentie en archivering, met een sjabloon voor de documentkop en een voorbeeld.
kind: reference
platform: Platformonafhankelijk
difficulty: beginner
tech: [Documentatie]
tags: [documentatiestandaard, naamgeving, bestandsnaam, versiebeheer, versienummer, documenteigenaar, reviewcyclus, goedkeuring, wijzigingshistorie, documentbeheer, archivering, sjabloon documentkop, technische documentatie, revisie]
wp: [P2-K2-W2, B1-K2-W1]
related: [beheerhandleiding-overdracht-checklist, runbook-standaardprocedure-sop-sjabloon, kennisartikel-schrijven-kb, opleverdocument-sjabloon, netwerkdocumentatie-kabelplan]
status: general
errorcodes: []
source: Algemene documentbeheerpraktijk | https://www.iso.org/ | general | hoofd-URL, niet live gecontroleerd (2026-12)
---
## Doel

Een gemeenschappelijke standaard maakt documentatie vindbaar, actueel en betrouwbaar. Zonder afspraken ontstaan meerdere versies van hetzelfde schema en weet niemand welke klopt.

## Wanneer gebruik je dit?

- Je start een nieuw team of project en wilt een vaste manier van documenteren.
- Meerdere mensen werken aan dezelfde handleidingen.
- Een audit of overdracht vraagt aantoonbaar actuele documentatie.

## Bestandsnamen

Kies een patroon en pas het overal toe. Voorbeeld:

```text safe
[Klant]_[Onderwerp]_[Type]_v[Hoofd.Klein]_[JJJJ-MM-DD].docx
ACME_Bestandsserver_Beheerhandleiding_v1.2_2026-03-14.docx
```

- Gebruik geen spaties of speciale tekens als de bestanden in scripts of op URL's worden gebruikt.
- Zet datums als JJJJ-MM-DD zodat sortering klopt.
- Laat woorden als "definitief", "nieuw" en "def2" weg; de versie zegt het al.

## Versienummers

| Wijziging | Versie |
|---|---|
| Eerste concept | 0.1, 0.2 ... |
| Eerste goedgekeurde versie | 1.0 |
| Kleine correctie of aanvulling | 1.1, 1.2 |
| Grote herziening | 2.0 |

Leg per versie vast: wie, wanneer, wat is gewijzigd. Bij tekst in een versiebeheersysteem als Git doet de historie dat; zie `git-basis-versiebeheer-scripts`.

## Documentkop (sjabloon)

```text safe
Titel:            Beheerhandleiding bestandsserver FS01
Documenteigenaar: Teamleider beheer
Auteur:           J. Jansen
Versie:           1.2
Status:           Concept / Ter review / Goedgekeurd / Vervallen
Datum:            2026-03-14
Goedgekeurd door: M. de Vries op 2026-03-20
Volgende review:  2026-09-20
Wijzigingshistorie:
  1.2  2026-03-14  J. Jansen  Hoofdstuk 4 herstelprocedure bijgewerkt
  1.1  2026-02-02  J. Jansen  Contactlijst aangepast
```

Namen en data zijn voorbeelden.

## Reviewcyclus

- Een vaste frequentie per documenttype: bijvoorbeeld handleidingen en runbooks elk half jaar, beleid jaarlijks.
- Een extra review na elke relevante wijziging of incident.
- De eigenaar is verantwoordelijk; zonder eigenaar vervalt het document.
- Verlopen documenten krijgen de status "vervallen" en worden gearchiveerd, niet verwijderd (tenzij bewaartermijnen anders vragen).

## Opslag

Een centrale locatie met rechten per rol. Persoonlijke mappen en e-mailbijlagen zijn geen bron van waarheid. Zet in de documentkop waar de actuele versie staat.

## Veelvoorkomende fouten

- Kopieen op meerdere plekken die uit de pas lopen.
- Geen eigenaar en geen reviewdatum.
- Geheimen (wachtwoorden) in documentatie; gebruik een wachtwoordkluis en verwijs ernaar.
- Standaard bestaat maar wordt niet gecontroleerd.

## Controle achteraf

- Controleer een steekproef: heeft elk document een eigenaar, versie en reviewdatum?
- Zijn documenten ouder dan de reviewtermijn herzien of als vervallen gemarkeerd?

---
id: beheerder-uitdiensttreding-overdracht-checklist
title: Overdracht en toegangsintrekking bij vertrek van een beheerder
category: ontwerp
subcategory: Beheer en overdracht
description: Checklist voor het vertrek van een systeembeheerder: kennisoverdracht, lopende werkzaamheden, beheerdersaccounts, gedeelde geheimen, leveranciersrelaties en controle achteraf, met voorbeeldopdrachten voor Active Directory en Linux.
kind: procedure
platform: Windows, Linux
difficulty: gemiddeld
tech: [Active Directory, PowerShell, Linux]
tags: [uitdiensttreding, vertrek beheerder, offboarding beheerder, kennisoverdracht, overdracht, beheerdersaccount, privileged account, wachtwoord roteren, geheimen, toegang intrekken, Disable-ADAccount, passwd -l, leaver, exit procedure, kennisborging]
wp: [B1-K1-W1, B1-K2-W1]
related: [cmdb-assetbeheer-onboarding-offboarding, ad-tiering-model-admin-hardening, beheerhandleiding-overdracht-checklist, linux-ops-user-offboarding-host-keys, runbook-standaardprocedure-sop-sjabloon, linux-ops-breakglass-test]
rights: Domeinbeheerder of delegatie voor account- en groepswijzigingen
status: official
errorcodes: []
source: Microsoft Learn - Disable-ADAccount | https://learn.microsoft.com/en-us/powershell/module/activedirectory/disable-adaccount | official | niet live gecontroleerd (2026-12)
source: Microsoft Learn - Search-ADAccount | https://learn.microsoft.com/en-us/powershell/module/activedirectory/search-adaccount | official | niet live gecontroleerd (2026-12)
---
## Doel

Een vertrekkende beheerder heeft vaak veel toegang en kennis die nergens is vastgelegd. Dit artikel is een checklist voor de overdracht en het intrekken van toegang bij vertrek van een systeembeheerder. Het algemene offboarding van een gebruiker (apparaat, mailbox, licenties) staat in `cmdb-assetbeheer-onboarding-offboarding`; hier ligt de nadruk op beheerrechten en geheimen.

## Wanneer gebruik je dit?

- Een beheerder gaat uit dienst, wisselt van team of stopt als externe.
- Je bereidt het vertrek voor, ook bij een geplande wisseling over weken.

## Planning

| Moment | Actie |
|---|---|
| Zodra vertrek bekend | Overdrachtsplan, kennissessies plannen, lijst met taken en systemen |
| Laatste weken | Documentatie bijwerken, opvolger meelopen, runbooks testen |
| Laatste werkdag | Accounts uitzetten, geheimen roteren, apparatuur innemen |
| Na vertrek | Controle op restanten, logging nalopen |

## Kennisoverdracht

1. Lijst van verantwoordelijkheden: systemen, taken, terugkerende werkzaamheden, leveranciers.
2. Lijst van lopende wijzigingen, tickets en beloftes aan gebruikers.
3. Documentatie die ontbreekt: schrijf die voor het vertrek (zie `beheerhandleiding-overdracht-checklist`).
4. Plekken waar alleen deze persoon toegang heeft: opvolger krijgt toegang of een noodprocedure.
5. Contactgegevens van leveranciers en contactpersonen, inclusief contracten.

## Toegang intrekken

Zoek eerst op wat het account allemaal heeft; schakel uit op het afgesproken moment.

```powershell safe
Get-ADUser -Identity j.jansen -Properties MemberOf, LastLogonDate, Enabled | Select-Object SamAccountName, Enabled, LastLogonDate, MemberOf
```

Beheerdersaccount uitzetten (gebruik het formele proces en maak eerst een notitie in het ticket):

```powershell change admin
Disable-ADAccount -Identity j.jansen
```

Overzicht van accounts die langere tijd niet zijn gebruikt, om restanten te vinden:

```powershell safe
Search-ADAccount -AccountInactive -TimeSpan 90.00:00:00 -UsersOnly | Select-Object SamAccountName, LastLogonDate, Enabled
```

Op een Linux-server blokkeer je het wachtwoord en bekijk je de status:

```bash change admin
sudo passwd -l j.jansen
```

```bash safe
sudo chage -l j.jansen
```

Het blokkeren van een wachtwoord verhindert niet inloggen met een SSH-sleutel; verwijder ook de sleutel uit `~/.ssh/authorized_keys` (zie `linux-ops-user-offboarding-host-keys`).

## Geheimen en gedeelde toegang

- Wachtwoorden van gedeelde beheeraccounts, service-accounts en noodaccounts wijzigen waar de vertrekkende persoon ze kende.
- API-sleutels, certificaatwachtwoorden en wifi-sleutels van beheersystemen beoordelen.
- Toegang tot leveranciersportalen, domeinregistratie en cloudtenant overdragen.
- Sleutels, pasjes en tokens innemen.

## Veelvoorkomende fouten

- Account wordt uitgezet maar service-accounts met bekend wachtwoord blijven ongewijzigd.
- Persoonlijke scripts en geplande taken draaien nog onder het account van de vertrekker; na uitzetten stoppen ze.
- Documentatie wordt pas na vertrek gemist.
- Toegang tot leveranciersportalen blijft op een persoonlijk e-mailadres.

## Controle achteraf

- Controleer de status in de directory en controleer dat geen taken of services nog het oude account gebruiken.
- Bekijk de auditlog van de laatste weken op onverwachte activiteit.
- Is de inventaris en CMDB bijgewerkt met de nieuwe eigenaar per systeem?

> [!WAARSCHUWING] Verwijder het account niet direct. Zet het eerst uit en bewaar het tot controle is afgerond; een account verwijderen kan niet eenvoudig worden teruggedraaid.

---
id: externe-leverancier-toegang-onboarding
title: Externe leverancier of beheerpartij toegang geven en onboarden
category: ontwerp
subcategory: Beheer en overdracht
description: Een externe leverancier veilig toegang geven tot de IT-omgeving: afspraken, minimale rechten, tijdsbeperking, identiteit, logging, geheimenbeheer en een afrondingscontrole.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Toegangsbeheer, Leveranciersbeheer]
tags: [leverancier, externe partij, vendor onboarding, leveranciersonboarding, toegang extern, onderhoudspartij, minimale rechten, least privilege, tijdelijke toegang, verwerkersovereenkomst, geheimhouding, remote toegang, VPN, gastaccount, offboarding leverancier, derde partij]
wp: [B1-K2-W1, P2-K1-W1]
related: [it-leveranciersbeoordeling-matrix, cia-triad-least-privilege, ad-tiering-model-admin-hardening, avg-gdpr-privacy-voor-it-beheer, mfa-authenticatie, ola-underpinning-contract-sla-keten]
status: general
errorcodes: []
source: NCSC-NL - Richtlijnen voor beveiliging | https://www.ncsc.nl/ | general | hoofd-URL, niet live gecontroleerd (2026-12)
---
## Doel

Een leverancier heeft soms tijdelijk of structureel toegang nodig tot systemen. Dit artikel beschrijft hoe je dat afspreekt en regelt, zodat de leverancier kan werken en jij de controle houdt. De beoordeling van een leverancier vooraf staat in `it-leveranciersbeoordeling-matrix`.

## Wanneer gebruik je dit?

- Een softwareleverancier moet op afstand ondersteuning geven.
- Een externe partij voert een project of onderhoudscontract uit.
- Een auditor of tester krijgt tijdelijk inzage.

## Stappen

1. **Doel en omvang**: wat doet de leverancier, op welke systemen, in welke periode.
2. **Afspraken vastleggen**: contract of overeenkomst met geheimhouding, beveiligingseisen, meldplicht bij incidenten en, bij persoonsgegevens, een verwerkersovereenkomst (zie `avg-gdpr-privacy-voor-it-beheer`).
3. **Contactpersoon en aanspreekpunt** aan beide kanten.
4. **Identiteit**: persoonlijke accounts per medewerker, geen gedeeld leveranciersaccount.
5. **Minimale rechten**: alleen wat nodig is voor de taak, bij voorkeur niet permanent beheerder (zie `cia-triad-least-privilege`).
6. **Veilige toegang**: via VPN of jumpserver met meervoudige authenticatie (zie `mfa-authenticatie`).
7. **Tijdsbeperking**: einddatum op het account of toegang alleen na aanvraag.
8. **Logging**: beheerhandelingen zijn te herleiden tot een persoon.
9. **Overdracht van geheimen**: via een kluis of beveiligd kanaal, nooit via gewone e-mail.
10. **Afronding**: toegang intrekken, geheimen roteren, bevestiging van de leverancier dat gegevens zijn verwijderd.

## Checklist (voorbeeld)

```text safe
Leverancier: Softwareleverancier X     Periode: 01-04-2026 t/m 30-06-2026
Systemen: applicatieserver APP01 (acceptatie en productie)
Rechten: beheerder op de applicatie, geen domeinbeheer
Toegang: VPN-groep Leverancier-X, MFA verplicht, accounts verlopen op 30-06-2026
Contact leverancier: servicedesk-leverancier, escalatie accountmanager
Contact intern: applicatiebeheerder en change manager
Afspraken: wijzigingen in productie alleen na RFC, venster volgens planning
Gegevens: geen kopie van productiegegevens buiten de omgeving zonder toestemming
Afronding: accounts uit, wachtwoorden gewisseld, bevestiging verwijdering ontvangen
```

Namen en data zijn voorbeelden.

## Veelvoorkomende fouten

- Een gedeeld account dat jaren blijft bestaan en door meerdere personen wordt gebruikt.
- Domeinbeheerrechten "voor het gemak".
- Geen einddatum; toegang loopt door na afloop van het project.
- Leverancier neemt data mee naar eigen omgeving zonder afspraak.

## Controle achteraf

- Zijn alle accounts van de leverancier uitgeschakeld op de afgesproken datum?
- Zijn voor de periode de gebruikte rechten en uitgevoerde wijzigingen beoordeeld in de logging?
- Is de leverancier in het register van verwerkers en leveranciers bijgewerkt?

