---
id: informatiebeveiligingsbeleid-opstellen-opbouw
title: Informatiebeveiligingsbeleid opstellen: opbouw en inhoud (ISO 27001-concept)
category: security
subcategory: Governance en beleid
description: Hoe een praktisch informatiebeveiligingsbeleid is opgebouwd, welke onderdelen erin horen, wie het vaststelt en hoe je het toetsbaar en levend houdt.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [ISO 27001, Governance]
tags: [informatiebeveiligingsbeleid, information security policy, iso 27001, beleid, governance, isms, rollen, verantwoordelijkheden, policy, beleidsdocument, security beleid, richtlijnen, normenkader]
wp: [P2-K2-W1]
related: [security-awareness-checklist, risicoregister-bijhouden-maatregelen-eigenaar, security-uitzondering-risicoacceptatie, cia-triad-least-privilege, data-classificatie-retentieplan]
status: general
source: ISO/IEC 27001 - Information security management systems (algemene uitleg, niet live gecontroleerd) | https://www.iso.org/standard/27001 | general | niet live gecontroleerd
---
## Doel

Een informatiebeveiligingsbeleid is het bovenste document van je beveiligingsaanpak. Het zegt wat de organisatie wil beschermen, wie waarvoor verantwoordelijk is en welke regels daaruit volgen. Dit artikel geeft een bruikbaar skelet. Het is geen citaat of samenvatting van de norm, maar een algemene uitleg van hoe zo'n beleid in de praktijk wordt opgebouwd.

## Wanneer gebruik je dit?

- Je bouwt voor het eerst een beveiligingsaanpak op in een organisatie of afdeling.
- Een klant, auditor of verzekeraar vraagt om "het beleid".
- Bestaande afspraken staan verspreid over mails, wiki-pagina's en hoofden en moeten worden vastgelegd.
- Je wilt aansluiten bij een kader zoals ISO 27001 zonder meteen te certificeren.

## Beleid, standaard, procedure: de lagen

| Laag | Vraag | Voorbeeld | Wie stelt vast |
| --- | --- | --- | --- |
| Beleid | Wat willen we en waarom? | "Toegang tot gegevens wordt beperkt tot wie het nodig heeft" | Directie of MT |
| Standaard of richtlijn | Welke eisen gelden? | "Beheerders gebruiken MFA en een apart beheeraccount" | Security-verantwoordelijke |
| Procedure of werkinstructie | Hoe voer je het uit? | "Stappen voor het aanmaken van een beheeraccount" | Proceseigenaar of team |
| Registratie of bewijs | Is het gedaan? | Ticket, logregel, auditrapport | Uitvoerder |

Houd het beleid zelf kort (2 tot 6 pagina's). Technische details horen in standaarden en procedures. Anders moet de directie het beleid opnieuw vaststellen zodra je een instelling wijzigt.

## Opbouw van een beleidsdocument

1. **Doel en reikwijdte**: voor welke organisatieonderdelen, systemen, medewerkers en externe partijen geldt het?
2. **Doelstellingen**: beschermen van beschikbaarheid, integriteit en vertrouwelijkheid (zie CIA-triade), naleving van wet- en regelgeving, continuiteit van de dienstverlening.
3. **Principes**: least privilege, need-to-know, defense in depth, security by default, meldplicht bij incidenten.
4. **Rollen en verantwoordelijkheden**: directie, security-verantwoordelijke, systeem- en gegevenseigenaren, beheerders, medewerkers, leveranciers.
5. **Onderwerpen die door onderliggende standaarden worden uitgewerkt**: toegangsbeheer, classificatie, back-up, logging, patchen, cryptografie, leveranciers, incidenten, continuiteit.
6. **Naleving en sancties**: hoe wordt gecontroleerd en wat gebeurt bij overtreding.
7. **Uitzonderingen**: wie mag afwijken, hoe lang, en hoe wordt dat vastgelegd.
8. **Beheer van het document**: versie, eigenaar, goedkeurder, reviewfrequentie (bijvoorbeeld jaarlijks en bij grote wijzigingen).

## Voorbeeld: kern van een beleid voor een bedrijf van 80 medewerkers

```text
Informatiebeveiligingsbeleid Contoso BV - versie 1.2 - vastgesteld door de directie op 2026-03-01
Eigenaar: security-verantwoordelijke (IT-manager). Review: jaarlijks, volgende review 2027-03-01.

1. Reikwijdte: alle medewerkers, ingehuurde krachten, IT-systemen en gegevens van Contoso BV, inclusief clouddiensten.
2. Doelen: klantgegevens beschermen, bedrijfsprocessen beschikbaar houden, aan AVG en contractuele eisen voldoen.
3. Principes: toegang op basis van functie (least privilege), MFA op alle externe toegang, versleuteling van laptops, incidenten direct melden.
4. Rollen: directie is eindverantwoordelijk; gegevenseigenaren bepalen classificatie en toegang; IT voert uit; medewerkers melden en volgen de gebruikersregels.
5. Uitgewerkt in: Toegangsbeheerstandaard, Back-upstandaard, Logging- en bewaarstandaard, Incidentprocedure, Leveranciersbeoordeling.
6. Uitzonderingen: schriftelijk, maximaal 6 maanden, goedgekeurd door de gegevenseigenaar en de security-verantwoordelijke.
```

## Veelgemaakte fouten

- Beleid van internet kopieren zonder aan te passen: niemand herkent het en niemand houdt zich eraan.
- Geen eigenaar of vaststelling door de directie: het beleid heeft dan geen gezag.
- Technische details in het beleid: het veroudert binnen een jaar.
- Geen communicatie: medewerkers weten niet dat het bestaat. Koppel het aan onboarding en awareness.
- Geen controle: beleid zonder meting is een wensenlijst. Kies een paar KPI's (zie het artikel over security-KPI's).

## Controle achteraf

- Heeft het document een versie, eigenaar, datum en goedkeurder?
- Kun je voor elke beleidsregel een standaard, procedure of maatregel aanwijzen?
- Weten medewerkers waar ze het vinden (intranet) en is het onderdeel van de onboarding?
- Is er een geplande review in de agenda gezet?

> [!TIP] Begin klein: een beleid van drie pagina's dat gevolgd wordt is meer waard dan een beleid van dertig pagina's dat niemand leest.

> [!LET OP] Dit artikel is een algemene uitleg. Voor certificering volg je de actuele tekst van de norm en laat je je adviseren door een auditor.

---
id: bio-baseline-informatiebeveiliging-overheid-concept
title: BIO (Baseline Informatiebeveiliging Overheid): concept en praktisch gebruik
category: security
subcategory: Governance en beleid
description: Wat de BIO is, voor wie hij geldt, hoe hij zich verhoudt tot ISO 27002 en hoe een IT-beheerder hem gebruikt als normenkader voor maatregelen en bewijs.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [BIO, ISO 27002, Governance]
tags: [bio, baseline informatiebeveiliging overheid, overheid, gemeente, normenkader, iso 27002, verantwoording, maatregelen, compliance, nederlandse overheid]
wp: [P2-K2-W1]
related: [informatiebeveiligingsbeleid-opstellen-opbouw, risicoregister-bijhouden-maatregelen-eigenaar, cis-benchmarks-security-baselines, data-classificatie-retentieplan, nen-7510-zorg-informatiebeveiliging-concept]
status: unverified
source: Digitale Overheid - informatiebeveiliging (algemene info, niet live gecontroleerd) | https://www.digitaleoverheid.nl | unverified | niet live gecontroleerd
---
## Doel

De Baseline Informatiebeveiliging Overheid (BIO) is het normenkader voor informatiebeveiliging van de Nederlandse overheid. Dit artikel legt uit wat een normenkader is, hoe je er als beheerder mee werkt en welke vragen je moet kunnen beantwoorden. Het is een conceptuitleg zonder citaten uit het kader.

> [!VERIFIEER] De precieze versie, reikwijdte en maatregelnummering van de BIO wijzigen over tijd. Controleer altijd de actuele publicatie van de Rijksoverheid of Digitale Overheid voordat je er iets in je organisatie aan koppelt.

## Wanneer gebruik je dit?

- Je werkt bij of voor een gemeente, provincie, waterschap, uitvoeringsorganisatie of ander overheidsonderdeel en krijgt vragen over "BIO-compliance".
- Je moet een maatregel (bijvoorbeeld logging of toegangsbeheer) onderbouwen met een erkend kader.
- Je levert diensten aan de overheid en de klant verwacht aansluiting op het kader.

## Wat is het concept?

- De BIO is een **baseline**: een vast stel minimale beveiligingsmaatregelen, afgeleid van de internationale ISO 27002-systematiek en aangepast aan de overheidscontext.
- Maatregelen zijn gegroepeerd in thema's zoals organisatie van informatiebeveiliging, personeel, toegangsbeheer, cryptografie, fysieke beveiliging, operationele beveiliging, communicatie, leveranciers, incidentbeheer en continuiteit.
- Het kader werkt risicogestuurd: de organisatie bepaalt per systeem hoe zwaar de beschermingsbehoefte is en past de maatregelen daarop aan. Is de baseline niet genoeg, dan is een aanvullende risicoanalyse nodig.
- Er is een verantwoordingsstap: de organisatie legt vast welke maatregelen zijn getroffen, welke niet en waarom.

## Van kader naar beheerpraktijk

| Onderwerp in het kader | Wat de beheerder concreet doet | Bewijs |
| --- | --- | --- |
| Toegangsbeheer | Accounts per functie, MFA voor beheer, periodieke autorisatiereview | Reviewlijst, ticket |
| Logging en monitoring | Centrale logbron, bewaartermijn vastleggen, alerts | Logbeleid, SIEM-rapport |
| Kwetsbaarhedenbeheer | Scannen, prioriteren, patchen met SLA | Scanrapport, patch-SLA-rapportage |
| Back-up en continuiteit | Back-ups, hersteltest | Hersteltestrapport |
| Leveranciers | Afspraken en verwerkersovereenkomst | Contractbijlage |
| Incidentbeheer | Incidentprocedure en registratie | Incidentregister |

## Werkwijze voor een beheerteam

1. Vraag de security-verantwoordelijke (CISO of ISO) welke versie en welk scopedocument van toepassing zijn.
2. Maak een tabel met maatregel, eigenaar, status (voldoet, deels, voldoet niet) en bewijsverwijzing.
3. Leg afwijkingen vast in het risicoregister met een eigenaar en einddatum (zie security-uitzondering en risicoregister).
4. Plan een jaarlijkse controle en gebruik de uitkomst als input voor het verbeterplan.

## Veelgemaakte fouten

- De BIO behandelen als checklist van losse vinkjes zonder risicoafweging.
- Maatregelen claimen zonder bewijs. Een auditor vraagt om het bewijs, niet om de claim.
- Aannemen dat een leverancier "BIO-compliant" is zonder dat scope en maatregelen zijn getoetst.

## Controle achteraf

- Is er een actueel overzicht van maatregelen met status en bewijs?
- Heeft elke afwijking een eigenaar en een einddatum?
- Is de classificatie van de belangrijkste systemen vastgelegd?

> [!INFO] Dit is een conceptuitleg. Het is geen juridisch advies of auditadvies.

---
id: nen-7510-zorg-informatiebeveiliging-concept
title: NEN 7510 in de zorg: concept en wat het voor beheer betekent
category: security
subcategory: Governance en beleid
description: Wat NEN 7510 is, waarom zorgorganisaties het toepassen en hoe IT-beheer de eisen vertaalt naar toegang, logging, back-up en leveranciersafspraken voor patientgegevens.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [NEN 7510, Zorg, Governance]
tags: [nen 7510, zorg, ziekenhuis, huisarts, patientgegevens, medische gegevens, gezondheidsgegevens, bijzondere persoonsgegevens, normenkader, informatiebeveiliging zorg, logging dossierinzage, healthcare security]
wp: [P2-K2-W1, P2-K2-W2]
related: [informatiebeveiligingsbeleid-opstellen-opbouw, avg-gdpr-privacy-voor-it-beheer, bio-baseline-informatiebeveiliging-overheid-concept, logging-bewaartermijnen-avg-afweging, need-to-know-scheiding-van-functies-toegang]
status: unverified
source: NEN - normen voor informatiebeveiliging in de zorg (algemene info, niet live gecontroleerd) | https://www.nen.nl | unverified | niet live gecontroleerd
---
## Doel

NEN 7510 is de Nederlandse norm voor informatiebeveiliging in de zorg. Hij bouwt voort op de algemene ISO 27001/27002-aanpak en voegt aandachtspunten toe voor gezondheidsgegevens. Dit artikel legt het concept uit en vertaalt het naar wat een beheerder in de dagelijkse praktijk doet.

> [!VERIFIEER] De norm is een betaalde publicatie en kent versies. Controleer de actuele versie en de eisen van de eigen organisatie voordat je een maatregel "conform NEN 7510" noemt.

## Wanneer gebruik je dit?

- Je beheert systemen bij een huisartsenpraktijk, apotheek, ziekenhuis, GGZ- of zorginstelling.
- Een zorgklant stelt eisen aan jouw dienst en verwijst naar de norm.
- Je moet toegang tot dossiers of logging van dossierinzage inrichten.

## Waarom zorg anders is

- Gezondheidsgegevens zijn onder de AVG bijzondere persoonsgegevens met extra bescherming.
- Beschikbaarheid kan direct de patientveiligheid raken: een uitgevallen medicatiesysteem is meer dan een storing.
- Veel zorgverleners hebben legitieme toegang. Misbruik is vaak nieuwsgierigheid, geen hacker. Controle achteraf (logging van inzage) is daarom belangrijk.
- Medische apparatuur draait vaak op oude besturingssystemen en kan niet snel gepatcht worden. Segmentatie en compenserende maatregelen zijn dan nodig.

## Vertaling naar beheer

| Onderwerp | Praktische maatregel |
| --- | --- |
| Toegang | Rolgebaseerd (arts, assistent, balie), geen gedeelde accounts, MFA op externe toegang |
| Inzagelogging | Wie opende welk dossier wanneer; steekproefcontrole en gerichte controle bij signalen |
| Beschikbaarheid | Back-ups, hersteltest, noodprocedure op papier voor als het systeem uitvalt |
| Medische apparatuur | Eigen VLAN, geen directe internettoegang, afspraken met leverancier over updates |
| Versleuteling | Laptops en mobiele apparaten versleuteld; verkeer met externe partijen beveiligd |
| Leveranciers | Verwerkersovereenkomst, afspraken over toegang en meldplicht datalekken |
| Bewustzijn | Training voor zorgverleners op inzage, phishing en veilig werken |

## Werkwijze

1. Inventariseer waar gezondheidsgegevens staan (applicaties, bestandsshares, mailboxen, apparaten).
2. Classificeer ze als hoogst vertrouwelijk en leg de eigenaar vast.
3. Controleer per systeem toegang, logging, back-up en leverancier.
4. Leg gaten vast in het risicoregister en plan verbetering.
5. Test periodiek: herstel van een back-up, controle van een inzagelog, melding van een testincident.

## Veelgemaakte fouten

- Gedeelde inlog "voor het gemak" op een werkplek in de behandelkamer.
- Logging aanzetten maar nooit bekijken.
- Medische apparatuur in hetzelfde netwerk als de kantoorautomatisering.
- Datalekken niet melden terwijl er wel een meldplicht kan zijn (zie het artikel over de 72-uursmelding).

## Controle achteraf

- Kun je per dossier aantonen wie er toegang toe had en wie het inzag?
- Is er een geteste noodprocedure bij uitval?
- Staat de lijst van leveranciers met toegang tot patientgegevens actueel in het register?

> [!INFO] Dit is een conceptuitleg zonder normcitaten en geen auditadvies.

---
id: risicoanalyse-uitgewerkt-assetwaarde-dreiging-maatregel
title: Risicoanalyse uitgewerkt: assetwaarde, dreiging, kwetsbaarheid en maatregel
category: security
subcategory: Risicomanagement
description: Een risicoanalyse stap voor stap uitgewerkt voor een klein kantoor: assets waarderen op CIA, dreigingen en kwetsbaarheden koppelen, risico scoren en maatregelen kiezen.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Risicomanagement]
tags: [risicoanalyse, risk assessment, asset, assetwaarde, dreiging, threat, kwetsbaarheid, vulnerability, maatregel, restrisico, scoring, kans impact, risicomatrix, oefening, uitgewerkt voorbeeld]
wp: [P2-K2-W1]
related: [technische-risicoanalyse, risicoregister-bijhouden-maatregelen-eigenaar, cia-triad-least-privilege, security-uitzondering-risicoacceptatie, threat-model-dataflow-vertrouwensgrenzen]
status: general
source: NIST SP 800-30 - Guide for Conducting Risk Assessments (algemene methode, niet live gecontroleerd) | https://csrc.nist.gov/ | general | niet live gecontroleerd
---
## Doel

Dit artikel laat een volledige risicoanalyse zien met concrete cijfers, vanaf de lijst assets tot de gekozen maatregelen. Voor de theorie van kans en impact, zie **Technische risicoanalyse met kans en impact**. Hier ligt de nadruk op het waarderen van assets en het zichtbaar maken van de keten asset, dreiging, kwetsbaarheid en maatregel.

## Wanneer gebruik je dit?

- Je moet voor een nieuw systeem of een wijziging een onderbouwde keuze maken.
- Je wilt maatregelen rangschikken omdat het budget beperkt is.
- Je krijgt als beheerder de opdracht "maak eens een risicoanalyse" en weet niet waar je moet beginnen.

## De keten

Een risico bestaat pas als alle vier aanwezig zijn: een **asset** met waarde, een **dreiging** die erop kan inwerken, een **kwetsbaarheid** waardoor het kan lukken en een **impact** als het gebeurt. Een maatregel verlaagt de kans, de impact of beide.

## Stap 1: assets en waarde

Geef elke asset een score van 1 (laag) tot 3 (hoog) voor vertrouwelijkheid (V), integriteit (I) en beschikbaarheid (B). De assetwaarde is het hoogste van de drie.

| Asset | V | I | B | Waarde |
| --- | --- | --- | --- | --- |
| Klantendatabase (CRM) | 3 | 2 | 2 | 3 |
| Bestandsserver (projecten) | 2 | 3 | 3 | 3 |
| Website (informatief) | 1 | 2 | 2 | 2 |
| Laptops medewerkers | 2 | 2 | 2 | 2 |
| Gastenwifi | 1 | 1 | 1 | 1 |

## Stap 2: dreigingen en kwetsbaarheden

| Asset | Dreiging | Kwetsbaarheid |
| --- | --- | --- |
| Bestandsserver | Ransomware | Back-ups bereikbaar vanaf dezelfde omgeving; RDP open voor beheerders |
| CRM | Diefstal van gegevens via gestolen account | Geen MFA, hergebruik van wachtwoorden |
| Laptops | Diefstal of verlies | Geen schijfversleuteling op 6 van 40 laptops |
| Website | Defacement | Verouderde CMS-plugin |

## Stap 3: kans, impact en score

Gebruik kans 1 tot 3 en impact 1 tot 3 (impact volgt de assetwaarde). Risico is kans maal impact.

| Risico | Kans | Impact | Score | Niveau |
| --- | --- | --- | --- | --- |
| Ransomware op bestandsserver | 2 | 3 | 6 | Hoog |
| Accountovername CRM | 3 | 3 | 9 | Zeer hoog |
| Verlies laptop zonder versleuteling | 2 | 2 | 4 | Middel |
| Defacement website | 2 | 2 | 4 | Middel |

Afspraak voor dit voorbeeld: 1 tot 2 laag, 3 tot 4 middel, 6 hoog, 9 zeer hoog. De drempels bepaalt de organisatie zelf en legt ze vast.

## Stap 4: maatregelen en restrisico

| Risico | Maatregel | Kans na | Impact na | Restscore |
| --- | --- | --- | --- | --- |
| Accountovername CRM | MFA verplicht, wachtwoordmanager | 1 | 3 | 3 |
| Ransomware bestandsserver | Immutable back-up, RDP alleen via VPN met MFA | 1 | 3 | 3 |
| Laptop verlies | BitLocker op alle laptops | 1 | 2 | 2 |
| Defacement | Plugin-update, automatische updates aan | 1 | 2 | 2 |

Leg elke maatregel vast met eigenaar, einddatum en kosten. Een restrisico dat nog hoog is, moet door de eigenaar expliciet worden geaccepteerd (zie risicoacceptatie).

## Veelgemaakte fouten

- Scores zonder uitleg: schrijf per score een korte reden op, anders is de analyse niet te herhalen.
- Alleen technische assets beschouwen en processen, mensen en leveranciers vergeten.
- Maatregelen kiezen voordat risico's zijn gerangschikt.
- De analyse eenmalig doen: herhaal bij grote wijzigingen en minstens jaarlijks.

## Controle achteraf

- Heeft elk risico een eigenaar, maatregel en einddatum in het risicoregister?
- Is te zien waarom een score is gekozen?
- Is het restrisico bekend en geaccepteerd door iemand met mandaat?

> [!TIP] Laat de eigenaar van een bedrijfsproces de impact bepalen. Beheerders schatten impact vaak te technisch in.

---
id: cia-scenarios-uitgewerkt-oefeningen
title: CIA-scenario's uitgewerkt: welk beveiligingsdoel raakt het?
category: security
subcategory: Basisprincipes
description: Zes praktijkscenario's waarin je bepaalt welk CIA-doel (vertrouwelijkheid, integriteit, beschikbaarheid) is geraakt, met uitwerking en bijpassende maatregel.
kind: reference
platform: Platformonafhankelijk
difficulty: beginner
tech: [CIA-triade]
tags: [cia, cia triad, vertrouwelijkheid, integriteit, beschikbaarheid, confidentiality, integrity, availability, scenario, oefening, oefenopdracht, uitwerking, security basis]
wp: [P2-K2-W1]
related: [cia-triad-least-privilege, technische-risicoanalyse, incident-ernstniveaus-prioriteitsmatrix, risicoanalyse-uitgewerkt-assetwaarde-dreiging-maatregel]
status: general
source: NIST Computer Security Resource Center - Glossary (algemene begrippen, niet live gecontroleerd) | https://csrc.nist.gov/glossary | general | niet live gecontroleerd
---
## Doel

Het onderscheid tussen vertrouwelijkheid, integriteit en beschikbaarheid begrijp je pas echt als je het op situaties toepast. Dit artikel geeft zes oefenscenario's met uitwerking. De theorie staat in **CIA-triade en least privilege**.

## Wanneer gebruik je dit?

- Je bereidt je voor op een toets of gesprek over security-basis.
- Je wilt een incident snel inschalen: welk doel is geraakt bepaalt de aanpak.
- Je geeft uitleg aan collega's of nieuwe beheerders.

## Korte herhaling

| Doel | Vraag | Voorbeeld van schending | Typische maatregel |
| --- | --- | --- | --- |
| Vertrouwelijkheid | Ziet alleen de bevoegde dit? | Salarislijst naar de verkeerde ontvanger gestuurd | Toegangsrechten, versleuteling |
| Integriteit | Is het juist en onaangetast? | Factuurbedrag stiekem gewijzigd | Hashes, logging, wijzigingsrechten |
| Beschikbaarheid | Is het bereikbaar wanneer nodig? | Server onbereikbaar door storing of aanval | Redundantie, back-up, monitoring |

## Scenario's met uitwerking

**Scenario 1.** Een medewerker mailt per ongeluk een Excel met klantadressen naar een externe partij met dezelfde voornaam als de bedoelde ontvanger.
Uitwerking: vertrouwelijkheid. De gegevens zijn bij een onbevoegde terechtgekomen. Maatregelen: DLP-waarschuwing bij externe ontvangers, awareness, en bij persoonsgegevens beoordelen of het een datalek is.

**Scenario 2.** Een aanvaller wijzigt het rekeningnummer in de leveranciersmodule van de boekhouding. Betalingen gaan naar een ander rekeningnummer.
Uitwerking: integriteit. De data is gewijzigd zonder bevoegdheid. De vertrouwelijkheid hoeft niet geschonden te zijn. Maatregelen: wijzigingen in stamgegevens met vier-ogenprincipe, auditlog, terugbelcontrole.

**Scenario 3.** Ransomware versleutelt de bestandsserver. Er is geen bewijs dat data is gekopieerd.
Uitwerking: in eerste instantie beschikbaarheid. Let op: veel ransomware-aanvallers stelen ook data, dus vertrouwelijkheid moet worden onderzocht. Maatregelen: offline of immutable back-up, segmentatie.

**Scenario 4.** Door een stroomstoring is het datacenter een uur offline. Er is geen data verloren of gelekt.
Uitwerking: alleen beschikbaarheid. Maatregelen: UPS, generator, tweede locatie, afspraak over hersteltijd.

**Scenario 5.** Een beheerder ziet dat een logbestand met inloggegevens in een openbare webmap staat.
Uitwerking: vertrouwelijkheid, mogelijk al geschonden. Daarna ook integriteit en beschikbaarheid, omdat de inloggegevens misbruikt kunnen worden. Maatregel: verwijderen, wachtwoorden wijzigen, toegangslogs onderzoeken.

**Scenario 6.** Een update van een leverancier bevat een installatiepakket dat niet overeenkomt met de gepubliceerde hash.
Uitwerking: integriteit. Maatregel: hash vergelijken voor installatie, pakket alleen van de leverancier of een vertrouwde bron, installatie uitstellen en melden.

## Hoe gebruik je dit bij inschaling?

1. Bepaal welk doel is geraakt, vaak meer dan een.
2. Bepaal de omvang: hoeveel gegevens, systemen of personen.
3. Koppel aan de ernst (zie de prioriteitsmatrix) en aan de meldplicht.

## Veelgemaakte fouten

- Denken dat beveiliging alleen vertrouwelijkheid is.
- Een beschikbaarheidsincident afsluiten zonder te onderzoeken of er ook data is weggehaald.
- Vergeten dat een gewijzigd bestand een integriteitsincident is, ook als niemand het gelezen heeft.

## Controle achteraf

- Heb je bij elk incident alle drie de doelen afzonderlijk beoordeeld en de uitkomst vastgelegd?

> [!TIP] Maak er een teamoefening van: noem een scenario uit je eigen omgeving en laat collega's het doel aanwijzen voordat je het antwoord geeft.

---
id: need-to-know-scheiding-van-functies-toegang
title: Need-to-know en scheiding van functies: toegang zo inrichten dat één persoon niet alles kan
category: security
subcategory: Governance en toegang
description: Wat need-to-know en scheiding van functies (segregation of duties) inhouden, hoe je conflicterende rollen herkent in een IT-omgeving en welke compenserende maatregelen er zijn als scheiding niet haalbaar is.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Toegangsbeheer, Governance]
tags: [need-to-know, scheiding van functies, segregation of duties, sod, four-eyes, vier-ogenprincipe, least privilege, rollen, autorisatie, toegangsbeheer, fraude, conflicterende rollen, compenserende maatregel, rbac]
wp: [P2-K2-W1, P2-K2-W2]
related: [cia-triad-least-privilege, tijdelijke-verhoogde-rechten-goedkeuren, serviceaccounts-eigenaarschap-levenscyclus, joiner-mover-leaver-toegangsbeheer-lifecycle, security-uitzondering-risicoacceptatie]
status: general
source: NIST Computer Security Resource Center - begrippen separation of duties en least privilege (algemene uitleg, niet live gecontroleerd) | https://csrc.nist.gov/ | general | niet live gecontroleerd
---
## Doel

Twee principes beperken de schade van fouten en misbruik. **Need-to-know**: iemand krijgt alleen toegang tot informatie die nodig is voor de eigen taak. **Scheiding van functies**: een kritieke handeling vraagt meer dan één persoon of rol, zodat niemand alleen een fout of fraude kan begaan en verbergen.

## Wanneer gebruik je dit?

- Je richt rollen, groepen of beheerdersaccounts in.
- Een auditor of klant vraagt hoe je voorkomt dat één beheerder alles kan.
- Je bent een kleine IT-afdeling en moet bepalen waar scheiding wel en niet haalbaar is.
- Je beoordeelt een rechtenaanvraag die twee rollen combineert.

## Verschil in een tabel

| Principe | Beperkt | Vraag | Voorbeeld |
| --- | --- | --- | --- |
| Least privilege | Rechten (wat mag je doen) | Welke rechten heb je minimaal nodig? | Servicedesk reset wachtwoorden, maar maakt geen domeinadmins |
| Need-to-know | Informatie (wat mag je zien) | Heb je deze gegevens nodig voor je taak? | Helpdesk ziet geen salarisgegevens |
| Scheiding van functies | Combinaties van taken | Kan één persoon een proces van begin tot eind regelen? | Wie een leverancier aanmaakt, keurt geen betaling goed |

## Typische conflicterende combinaties in IT

| Taak A | Taak B | Risico | Maatregel |
| --- | --- | --- | --- |
| Rechten aanvragen | Rechten goedkeuren | Je geeft jezelf toegang | Goedkeuring door manager of gegevenseigenaar |
| Beheerder van systeem | Beheerder van de logging van dat systeem | Sporen kunnen worden gewist | Logs naar een centrale logbron waar de beheerder geen wijzigrechten heeft |
| Wijziging bouwen | Wijziging naar productie zetten zonder review | Ongeteste of kwaadaardige wijziging | Peer review of change-goedkeuring |
| Back-ups beheren | Productiegegevens beheren en verwijderen | Beide kunnen tegelijk verdwijnen | Aparte rechten of immutable back-up |
| Betalingen voorbereiden | Betalingen vrijgeven | Fraude | Vier-ogenprincipe in het financiële systeem |

## Aanpak in vijf stappen

1. Maak per proces een lijst van de stappen (aanvragen, uitvoeren, goedkeuren, controleren).
2. Markeer stappen die door één persoon tot schade kunnen leiden als ze samenkomen.
3. Wijs de stappen aan verschillende rollen toe, niet aan namen. Zo overleeft de scheiding personeelswisselingen.
4. Leg vast welke combinaties verboden zijn (een kleine conflictmatrix).
5. Controleer periodiek of bestaande rechten de matrix schenden (bijvoorbeeld bij de halfjaarlijkse rechtenreview).

## Voorbeeld: conflictmatrix voor een MKB-bedrijf

```text
Rol                 | Mag niet tegelijk ook zijn
--------------------|--------------------------------------------
Domeinbeheerder     | Gewoon gebruikersaccount gebruiken voor e-mail en browsen (apart beheeraccount)
Back-upbeheerder    | Domeinbeheerder
Rechtenverlener     | Aanvrager van dezelfde rechten
Auditor/loggingrol  | Beheerder van de gecontroleerde systemen
```

## Als scheiding niet haalbaar is

Bij een team van twee beheerders lukt volledige scheiding niet. Gebruik dan compenserende maatregelen en leg ze vast als geaccepteerd risico:

- Alle beheerhandelingen worden gelogd naar een bron die de beheerder zelf niet kan wijzigen.
- Een tweede persoon (collega, manager, externe partij) controleert maandelijks een steekproef van logs of wijzigingen.
- Kritieke acties (verwijderen van back-ups, aanmaken van beheerders) geven een melding aan een tweede persoon.
- Tijdelijke verhoogde rechten in plaats van permanente (zie tijdelijke-verhoogde-rechten-goedkeuren).

> [!INFO] Een compenserende maatregel vervangt scheiding niet volledig. Hij maakt misbruik zichtbaar achteraf in plaats van onmogelijk vooraf.

## Veelgemaakte fouten

- Rollen aan personen koppelen in plaats van aan functies, waardoor bij een vervanging de scheiding verdwijnt.
- Een "super-gebruiker" voor het gemak, die alle rollen tegelijk heeft.
- Scheiding alleen in documenten, niet in de systemen afgedwongen.
- Need-to-know vergeten bij gedeelde mappen en teamsites: "iedereen" of "alle medewerkers" met leesrechten.

## Controle achteraf

- Je kunt per kritiek proces aanwijzen welke twee rollen betrokken zijn.
- De conflictmatrix is vastgesteld en wordt bij de rechtenreview gebruikt.
- Voor elke uitzondering staan een compenserende maatregel, een eigenaar en een einddatum vast.

> [!TIP] Vraag bij elke rechtenaanvraag: "Kan deze persoon met deze rechten iets doen en ook de sporen of de controle daarop beheren?" Zo ja, dan is er een conflict.

---
id: logging-bewaartermijnen-avg-afweging
title: Logging en bewaartermijnen: security-belang afwegen tegen de AVG
category: security
subcategory: Governance en privacy
description: Hoe je bepaalt welke logs je bewaart, hoe lang en met welke toegang, zodat incidentonderzoek mogelijk blijft zonder onnodig persoonsgegevens te hoarden.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Logging, AVG, Governance]
tags: [logging, bewaartermijn, retentie, avg, gdpr, privacy, persoonsgegevens, logbeheer, dataminimalisatie, doelbinding, audit trail, siem, log retention, proportionaliteit]
wp: [P2-K2-W1, P2-K2-W2]
related: [avg-gdpr-privacy-voor-it-beheer, data-classificatie-retentieplan, logbeheer-siem-concept, linux-security-log-retention-incident, centrale-logbron-onboarding-validatie, nen-7510-zorg-informatiebeveiliging-concept]
status: general
source: Autoriteit Persoonsgegevens - algemene informatie over de AVG (algemene uitleg, niet live gecontroleerd) | https://autoriteitpersoonsgegevens.nl | general | niet live gecontroleerd
---
## Doel

Logs zijn nodig om incidenten te onderzoeken, maar ze bevatten vaak persoonsgegevens (gebruikersnamen, IP-adressen, bezochte sites, tijden van aanmelden). De AVG vraagt dat je alleen bewaart wat nodig is voor een bepaald doel, niet langer dan nodig, en dat je de toegang beperkt. Dit artikel helpt dat af te wegen. Het is algemene uitleg en geen juridisch advies; stem concrete termijnen af met de functionaris gegevensbescherming (FG) of de privacyjurist.

## Wanneer gebruik je dit?

- Je stelt de retentie in van een SIEM, firewall of clouddienst.
- Een auditor vraagt "hoe lang bewaar je logs en waarom".
- Een collega wil alle logs "voor de zekerheid" jaren bewaren.
- Je moet bepalen wie logs mag inzien.

## De afweging in vier vragen

1. **Doel**: waarvoor log je? Voorbeelden: beveiligingsincidenten onderzoeken, storingen oplossen, aantonen wie wat wijzigde (audit trail), wettelijke of contractuele plicht.
2. **Noodzaak**: welke velden heb je daarvoor echt nodig? Een volledige URL met querystring bevat soms persoonsgegevens; een hostnaam is vaak genoeg.
3. **Duur**: hoe lang heb je de gegevens nodig om dat doel te halen? Denk aan de tijd waarin een aanval doorgaans wordt ontdekt.
4. **Toegang en beveiliging**: wie leest mee, is dat vastgelegd, en zijn de logs zelf beschermd tegen wijziging?

## Voorbeeldtabel retentie

De getallen zijn illustratief. Pas ze aan op je eigen risico, wetgeving en contracten.

| Logtype | Doel | Voorbeeldretentie | Opmerking |
| --- | --- | --- | --- |
| Aanmeldlogs (Entra, AD) | Misbruik van accounts opsporen | 6 tot 12 maanden | Lang genoeg om late ontdekking te dekken |
| Firewall-verkeerslogs | Incident- en netwerkonderzoek | 3 tot 6 maanden | Grote volumes, vaak eerst hot, dan archief |
| Webproxy met gebruikersnaam | Malwareonderzoek | 1 tot 3 maanden | Gevoelig: surfgedrag. Beperk toegang, vooraf communiceren |
| Beheerhandelingen (audit trail) | Aantonen wie wijzigde | 12 maanden of volgens contract | Bescherm tegen wijziging door beheerders |
| Applicatiefoutlogs | Storingen oplossen | 30 tot 90 dagen | Houd persoonsgegevens uit foutmeldingen |
| Loggegevens bij een lopend incident | Onderzoek, eventueel bewijs | Tot het incident is afgesloten | Leg de uitzondering vast, daarna alsnog verwijderen |

## Praktische maatregelen

- Leg per logbron vast: doel, velden, retentie, eigenaar, wie toegang heeft. Eén tabel volstaat.
- Maak verkorte (gepseudonimiseerde) kopieën voor langere analyse waar dat kan, en bewaar het volledige log korter.
- Beperk leestoegang tot de rollen die het nodig hebben (need-to-know) en log de raadpleging zelf ook.
- Informeer medewerkers vooraf over monitoring en het doel, bijvoorbeeld in een gebruikersreglement.
- Automatiseer verwijdering via retentie-instellingen in plaats van handmatig opschonen.
- Bewaar logs op een plek waar beheerders van het bronsysteem ze niet kunnen aanpassen.

> [!LET OP] Meekijken naar gebruikers (mailbox, surfgedrag) is een zwaardere inbreuk op privacy dan technische logs. Doe dat alleen bij een concreet vermoeden, met een vastgelegde procedure en goedkeuring van de juiste functie (bijvoorbeeld HR of FG).

## Voorbeeld: registratie voor een firewalllog

```text
Logbron:       Firewall FW01, verkeerslogs
Doel:          Onderzoek van beveiligingsincidenten en storingen
Velden:        tijd, bron-IP, doel-IP, poort, actie (geen inhoud van verkeer)
Retentie:      90 dagen online, daarna verwijderd
Toegang:       netwerkteam (lezen), security-verantwoordelijke (lezen), geen wijzigrechten voor beheerders
Eigenaar:      netwerkbeheer
Laatste review: 2026-09-15
```

## Veelgemaakte fouten

- "Alles voor altijd bewaren": groeit in kosten en vergroot de schade bij een datalek van de logs zelf.
- Zo kort bewaren dat een aanval die pas na een paar maanden ontdekt wordt, niet meer te onderzoeken is.
- Logs met wachtwoorden of tokens in URL's of parameters.
- Geen eigenaar voor de logbron, waardoor niemand de retentie bewaakt.

## Controle achteraf

- Voor elke belangrijke logbron staat doel, retentie en toegang beschreven.
- Retentie is technisch ingesteld, niet alleen opgeschreven.
- Er is een uitzonderingsprocedure voor logs die om een incident worden bewaard.

---
id: joiner-mover-leaver-toegangsbeheer-lifecycle
title: Joiner, mover, leaver: de levenscyclus van toegang beheren
category: security
subcategory: Governance en toegang
description: Het joiner-mover-leaver-proces voor accounts en rechten: wat er moet gebeuren bij indiensttreding, functiewijziging en uitdiensttreding, met checklists en controles op achterblijvende rechten.
kind: procedure
platform: Platformonafhankelijk, voorbeelden voor Windows/Active Directory
difficulty: gemiddeld
tech: [Active Directory, Toegangsbeheer, IAM]
tags: [joiner, mover, leaver, jml, iam, identity lifecycle, onboarding, offboarding, uitdiensttreding, indiensttreding, functiewijziging, rechtenreview, weesaccounts, orphaned accounts, toegangsbeheer, accountbeheer]
wp: [P2-K2-W1, P2-K2-W2, B1-K1-W2]
related: [need-to-know-scheiding-van-functies-toegang, cmdb-assetbeheer-onboarding-offboarding, serviceaccounts-eigenaarschap-levenscyclus, cloud-bestandsdeling-toegang-review, powershell-active-directory-bulk-onderhoud, externe-leverancier-toegang-onboarding]
status: practice
source: Microsoft Learn - Search-ADAccount | https://learn.microsoft.com/en-us/powershell/module/activedirectory/search-adaccount | official | niet live gecontroleerd
---
## Doel

Rechten groeien vanzelf: mensen komen binnen, wisselen van functie en vertrekken. Zonder vast proces houden ze oude rechten ("privilege creep") en blijven accounts van vertrokken medewerkers actief. Dit artikel geeft het proces en de controles.

## Wanneer gebruik je dit?

- Je richt een onboarding- of offboardingproces in.
- Bij een audit blijken accounts van oud-medewerkers actief.
- Een medewerker verandert van afdeling en je weet niet welke rechten weg moeten.
- Je maakt de periodieke rechtenreview.

## Proces per fase

| Fase | Trigger | Wat moet gebeuren | Verantwoordelijke |
| --- | --- | --- | --- |
| Joiner | Aanstelling bevestigd (HR) | Account aanmaken, rolgebaseerde standaardrechten, MFA registreren, apparaat uitgeven, gebruikersregels laten accepteren | HR meldt, IT voert uit |
| Mover | Functiewijziging (HR) | Rechten van oude rol intrekken, rechten van nieuwe rol toekennen, mailboxen en teamsites herzien | Nieuwe manager vraagt, IT voert uit |
| Leaver | Einddatum (HR) | Account uitschakelen op einddatum, sessies en tokens intrekken, apparaten en toegangspassen innemen, mail doorsturen of overdragen, licenties vrijgeven | HR meldt vooraf, IT voert uit |

## Principes

- **HR is de bron.** Het proces start vanuit HR, niet vanuit een ad-hocmail van een collega.
- **Rolgebaseerd.** Rechten komen uit een rol of functiegroep, niet uit "geef hem hetzelfde als Piet".
- **Mover = intrekken en toekennen.** Alleen toekennen is de meest gemaakte fout.
- **Leaver op tijd.** Bij een conflictvertrek kan uitschakelen direct nodig zijn, op het afgesproken moment en met HR en de manager afgestemd.
- **Uitschakelen voor verwijderen.** Schakel eerst uit, bewaar het account een afgesproken periode (bijvoorbeeld 30 tot 90 dagen), verwijder daarna.

## Leaver-checklist

1. Einddatum en tijdstip bevestigd door HR.
2. Account uitgeschakeld, wachtwoord gereset, MFA-methoden en actieve sessies ingetrokken.
3. Rechten in gedeelde systemen (SaaS, VPN, wachtwoordkluis, externe portalen) ingetrokken.
4. Apparaten, tokens, toegangspassen en sleutels teruggenomen en geregistreerd.
5. Mailbox en bestanden overgedragen aan manager of gearchiveerd volgens de bewaarafspraken.
6. Licenties vrijgemaakt en CMDB bijgewerkt.
7. Gedeelde accounts waar de persoon het wachtwoord van kende: wachtwoord gewijzigd.
8. Afsluiting vastgelegd in het ticket.

## Controle op achterblijvers

Zoek actieve gebruikersaccounts die lang niet zijn aangemeld. Dit leest alleen. Controleer de uitkomst altijd tegen HR-gegevens voordat je iets uitschakelt.

```powershell safe
Search-ADAccount -AccountInactive -UsersOnly -TimeSpan 90.00:00:00 | Where-Object { $_.Enabled } | Select-Object Name, SamAccountName, LastLogonDate | Sort-Object LastLogonDate
```

Uitschakelen van één bevestigd vertrokken account (alleen na bevestiging door HR):

```powershell change admin
Disable-ADAccount -Identity "jdevries"
```

> [!LET OP] `LastLogonDate` wordt niet direct op elke domeincontroller bijgewerkt en is ongeschikt als enig bewijs. Servicedesk-, service- en noodaccounts kunnen ook inactief lijken. Controleer eigenaar en doel voor je uitschakelt.

## Voorbeeld: mover van servicedesk naar systeembeheer

Mehmet verhuist per 1 oktober van de servicedesk naar systeembeheer. De manager dient een verzoek in met de nieuwe rol. IT verwijdert eerst de servicedeskgroepen (wachtwoordreset op gebruikersaccounts, toegang tot het ticketsysteem als beheerder) en kent daarna de rol Systeembeheer toe. Beheerrechten krijgt hij via een apart beheeraccount. Het verzoek en de wijzigingen staan in één ticket.

## Veelgemaakte fouten

- Accounts na vertrek maanden laten staan "voor het geval dat".
- Delen van wachtwoorden en gedeelde mailboxen vergeten bij het vertrek.
- Moverrechten niet intrekken, waardoor gebruikers in een paar jaar veel te veel rechten verzamelen.
- Externe medewerkers en stagiairs niet in het proces opnemen.

## Controle achteraf

- Elk uitgeschakeld account heeft een ticket met datum en reden.
- Halfjaarlijks vergelijk je de HR-lijst met de accountlijst: geen actieve accounts zonder medewerker, geen medewerkers zonder passend account.
- Geen persoon heeft rechten van meer dan één eerdere functie.

---
id: privacy-by-design-checklist-nieuwe-systemen
title: Privacy by design en by default: checklist bij een nieuw systeem of wijziging
category: security
subcategory: Governance en privacy
description: Een praktische checklist voor IT-beheerders en projectleiders om privacy in te bouwen bij een nieuw systeem, nieuwe leverancier of wijziging, inclusief wanneer een DPIA-gesprek nodig is.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [AVG, Governance]
tags: [privacy by design, privacy by default, avg, gdpr, dpia, dataminimalisatie, doelbinding, verwerkingsregister, nieuw systeem, wijzigingsbeheer, privacy checklist, persoonsgegevens, verwerker, grondslag]
wp: [P2-K2-W1]
related: [avg-gdpr-privacy-voor-it-beheer, datalek-melden-ap-72-uur-procedure, data-classificatie-retentieplan, logging-bewaartermijnen-avg-afweging, leveranciersrisico-security-beoordeling-vragenlijst]
status: general
source: Autoriteit Persoonsgegevens - informatie over de AVG (algemene uitleg, niet live gecontroleerd) | https://autoriteitpersoonsgegevens.nl | general | niet live gecontroleerd
---
## Doel

Privacy by design betekent dat je gegevensbescherming meeneemt vanaf het ontwerp, niet achteraf. Privacy by default betekent dat de standaardinstellingen zo zijn dat alleen de noodzakelijke gegevens worden verwerkt. Dit artikel geeft een checklist voor de technische kant. Het vervangt geen juridisch advies; betrek de functionaris gegevensbescherming (FG) of privacyjurist bij onzekerheid.

## Wanneer gebruik je dit?

- Een afdeling wil een nieuwe applicatie of SaaS-dienst in gebruik nemen.
- Je migreert gegevens naar een andere omgeving of een andere leverancier.
- Een bestaand systeem krijgt een nieuwe functie die meer gegevens verzamelt.
- Je bereidt een wijzigingsverzoek (RFC) voor met persoonsgegevens.

## Vragen die je stelt voor je begint

| Onderwerp | Vraag | Waarom |
| --- | --- | --- |
| Doel | Waarvoor worden de gegevens verwerkt? | Doelbinding: geen gebruik voor een ander doel |
| Grondslag | Op welke grondslag gebeurt het (bijvoorbeeld overeenkomst, wettelijke plicht, gerechtvaardigd belang, toestemming)? | Zonder grondslag geen verwerking; laat de keuze door privacy-deskundigen bevestigen |
| Minimalisatie | Welke velden zijn echt nodig? | Wat je niet verzamelt, kan niet lekken |
| Bewaartermijn | Hoe lang en wat gebeurt er daarna? | Verwijdering moet technisch kunnen |
| Toegang | Wie heeft toegang en waarom? | Need-to-know, rolgebaseerd |
| Verwerkers | Welke leveranciers verwerken gegevens en is er een verwerkersovereenkomst? | Verplicht bij verwerking namens jou |
| Locatie | Waar staan de gegevens (land, regio)? | Doorgifte buiten de EER vraagt extra aandacht |
| Beveiliging | Versleuteling, MFA, logging, back-up? | Passende technische maatregelen |
| Rechten van betrokkenen | Kunnen we gegevens vinden, corrigeren, exporteren en verwijderen? | Verzoeken van betrokkenen moeten uitvoerbaar zijn |
| Datalek | Weten we hoe een lek wordt gemeld en door wie? | Meldplicht binnen 72 uur bij de toezichthouder, waar van toepassing |

## Technische checklist

1. Standaardinstellingen: geen openbare delen, geen automatische tracking, kleinste set profielvelden.
2. Versleuteling van gegevens onderweg (TLS) en opgeslagen (schijf-, database- of veldversleuteling) waar passend.
3. Rolgebaseerde toegang en MFA voor beheerders.
4. Logging van toegang tot persoonsgegevens, met een beperkte retentie.
5. Test- en ontwikkelomgevingen werken met synthetische of gemaskeerde gegevens, niet met een kopie van productie.
6. Een geautomatiseerde of beschreven manier om gegevens na afloop van de termijn te verwijderen, ook in back-ups op termijn.
7. Leveranciersgegevens: verwerkersovereenkomst getekend, subverwerkers bekend.
8. Het verwerkingsregister is bijgewerkt voor de nieuwe verwerking.

## Wanneer is een DPIA-gesprek nodig?

Een gegevensbeschermingseffectbeoordeling (DPIA) is nodig bij verwerkingen met een hoog risico voor betrokkenen. Signalen: grootschalige verwerking van gevoelige gegevens (bijvoorbeeld gezondheid), systematisch volgen van personen, geautomatiseerde besluitvorming met grote gevolgen, nieuwe technologie met onduidelijk risico. Jouw taak als IT'er: de signalen herkennen en het tijdig aan de privacyfunctionaris voorleggen. Of een DPIA verplicht is, beoordeelt de privacyfunctionaris.

## Voorbeeld: nieuw HR-pakket als SaaS

```text
Systeem:        HR-pakket (SaaS), 80 medewerkers
Gegevens:       naam, adres, BSN, functie, salaris, verzuim
Opmerking:      BSN en verzuim zijn bijzonder of gevoelig: FG vooraf betrekken
Verwerker:      leverancier met verwerkersovereenkomst, gegevens in de EER
Toegang:        HR-rollen, geen IT-beheerder met inzicht in salarisvelden
Bewaartermijn:  volgens de HR-bewaarregels, automatische verwijdering ingesteld
Test:           geen echte medewerkergegevens in de testomgeving
```

## Veelgemaakte fouten

- Privacy pas bij livegang bespreken.
- Productiegegevens kopiëren naar test.
- Alle velden "voor de zekerheid" verzamelen.
- Geen idee hoe je gegevens van één persoon volledig verwijdert.

## Controle achteraf

- De checklist is ingevuld en bewaard bij het wijzigingsverzoek.
- Het verwerkingsregister en de verwerkersovereenkomst zijn bijgewerkt.
- Een proefverzoek (inzage of verwijdering) lukt binnen de afgesproken termijn.

> [!TIP] Voeg deze checklist toe aan je standaard RFC- of projectintake. Een vraag in het formulier ("verwerkt dit persoonsgegevens?") triggert het hele proces.

---
id: security-awareness-programma-phishing-simulaties
title: Security-awareness programma en phishing-simulaties opzetten en meten
category: security
subcategory: Bewustzijn
description: Hoe je een bewustwordingsprogramma opbouwt met korte trainingen en phishing-simulaties, wat je meet en hoe je het verantwoord en zonder beschuldiging uitvoert.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Awareness, Phishing]
tags: [security awareness, bewustwording, training, phishing simulatie, phishing simulation, meldknop, klikratio, meldratio, cultuur, just culture, onboarding, e-learning, social engineering, awareness campagne]
wp: [P2-K2-W1, B1-K1-W2]
related: [security-awareness-checklist, phishing-herkennen-gebruikersinstructie, phishingbericht-veilig-melden, social-engineering-types-herkennen, security-kpis-meten-dashboard, ceo-fraude-bec-herkennen-voorkomen]
status: practice
source: NCSC (Nationaal Cyber Security Centrum) - algemene informatie over bewustwording (algemene uitleg, niet live gecontroleerd) | https://www.ncsc.nl | general | niet live gecontroleerd
---
## Doel

Technische maatregelen vangen veel aanvallen af, maar niet alles. Bewuste medewerkers herkennen verdachte berichten en melden ze. Dit artikel beschrijft een eenvoudig jaarprogramma met trainingen en gecontroleerde phishing-simulaties en laat zien hoe je effect meet zonder een beschuldigende cultuur te maken.

## Wanneer gebruik je dit?

- Je start een awarenessprogramma voor een organisatie van 20 tot 500 medewerkers.
- Het management vraagt "wat doen we aan phishing" en wil cijfers.
- Er zijn meerdere phishing-incidenten geweest.
- Je wilt een meldcultuur opbouwen.

## Onderdelen van het programma

| Onderdeel | Frequentie | Doel | Duur |
| --- | --- | --- | --- |
| Onboarding-instructie | Bij indiensttreding | Basisregels: wachtwoordmanager, MFA, melden | 20 tot 30 minuten |
| Korte microtrainingen | Elk kwartaal | Eén onderwerp tegelijk (bijvoorbeeld QR-codes, CEO-fraude) | 5 tot 10 minuten |
| Phishing-simulatie | 2 tot 4 keer per jaar | Gedrag oefenen en meten | n.v.t. |
| Meldknop in de mailclient | Doorlopend | Laagdrempelig melden | n.v.t. |
| Terugkoppeling | Na elke melding of simulatie | Leren en motiveren | Direct |
| Extra training voor risicorollen | Jaarlijks | Financiën, HR, beheerders, directie | 30 minuten |

## Phishing-simulaties verantwoord uitvoeren

1. **Draagvlak**: laat directie en ondernemingsraad (indien aanwezig) vooraf instemmen. Leg doel en regels vast.
2. **Scope**: alleen mailbox-simulaties naar medewerkers; geen simulaties met echte merknamen van derden zonder toestemming, geen emotioneel kwetsbare thema's zoals ziekte of ontslag.
3. **Afstemming met IT**: sta het simulatieplatform en de afzenderdomeinen toe in mailfilters, zodat het testbericht aankomt.
4. **Plan**: wissel moeilijkheid af (makkelijk herkenbaar tot geloofwaardig) en spreid verzending over meerdere dagen.
5. **Direct leren**: wie klikt, krijgt meteen een korte uitleg, geen straf.
6. **Rapportage**: resultaten op groeps- of afdelingsniveau, niet op naam, tenzij dat vooraf is afgesproken en juridisch is getoetst.

> [!LET OP] Naam-en-schandelijst of disciplinaire maatregelen na een klik schaden de meldbereidheid. Wie bang is, meldt een echte aanval niet.

## Wat meet je?

| Maat | Betekenis | Doelrichting |
| --- | --- | --- |
| Klikratio | Percentage dat op de link klikt | Daalt over tijd |
| Meldratio | Percentage dat de simulatie meldt | Stijgt over tijd; belangrijker dan klikratio |
| Tijd tot melding | Minuten tussen ontvangst en eerste melding | Daalt |
| Gegevensinvoer | Percentage dat inloggegevens invult | Nul is het doel |
| Echte meldingen per maand | Aantal echt gemelde verdachte berichten | Stijgt eerst (meer bewustzijn), stabiliseert daarna |

## Voorbeeld: jaarplan

```text
Q1: onboardingmodule vernieuwen + simulatie 1 (makkelijk herkenbare factuurmail)
Q2: microtraining "QR-codes en nep-inlogpagina's" + simulatie 2 (nep-MFA-melding)
Q3: extra sessie voor financiën (CEO-fraude) + simulatie 3 (opdracht van "directeur")
Q4: terugblik, cijfers naar directie, jaarplan volgend jaar
Doel jaar 1: meldratio van 20 procent naar 50 procent, klikratio onder 10 procent
```

De doelen zijn een voorbeeld. Stel ze vast op basis van een eerste meting (nulmeting).

## Veelgemaakte fouten

- Eenmalige jaarlijkse e-learning zonder oefening of terugkoppeling.
- Simulaties zonder meldmogelijkheid: medewerkers weten niet wat ze moeten doen.
- Alleen klikratio sturen. Een daling kan ook betekenen dat het bericht te simpel was.
- Simulatieverkeer niet afstemmen met de servicedesk, die dan een stroom meldingen krijgt.

## Controle achteraf

- Er is een nulmeting en jaarlijkse vergelijking.
- Medewerkers weten waar ze verdachte berichten melden en krijgen altijd een reactie.
- Resultaten zijn besproken met de directie en leiden tot concrete acties.

> [!TIP] Bedank melders ook bij een vals alarm. Een bericht van de servicedesk "goed gezien, dit was echt phishing" versterkt het gedrag meer dan elke slide.

---
id: gebruikersinstructie-veilig-thuiswerken
title: Gebruikersinstructie: veilig thuiswerken in 10 regels
category: security
subcategory: Gebruikersinstructies
description: Een kant-en-klare instructie voor medewerkers over veilig thuiswerken: thuisnetwerk, apparaat, scherm, gesprekken, papier en wat te doen bij verlies of verdachte situaties.
kind: template
platform: Windows 10/11 en thuisnetwerk
difficulty: beginner
tech: [Thuiswerken, Awareness]
tags: [thuiswerken, veilig thuiswerken, remote work, gebruikersinstructie, thuisnetwerk, router, wifi, vpn, scherm vergrendelen, huisgenoten, werkplek thuis, clean desk, awareness, medewerkers]
wp: [B1-K1-W2]
related: [wachtwoordrichtlijnen-nist-wachtwoordmanager, mfa-authenticatie, security-awareness-checklist, gebruikersinstructie-schrijven, verloren-bedrijfslaptop-eerste-melding, gebruikersinstructie-usb-publieke-wifi]
status: general
source: NCSC - algemene tips voor veilig thuiswerken (algemene uitleg, niet live gecontroleerd) | https://www.ncsc.nl | general | niet live gecontroleerd
---
## Doel

Thuis ontbreken de beveiligingsmaatregelen van het kantoor. Deze instructie geeft medewerkers tien duidelijke regels. IT kan de tekst aanpassen en uitdelen.

## Wanneer gebruik je dit?

- Bij onboarding van medewerkers die (deels) thuiswerken.
- Als vast onderdeel van de awarenesskalender.
- Na een incident dat met thuiswerken te maken had.

## De tien regels

1. **Gebruik je werklaptop voor werk.** Laat huisgenoten er niet op werken en gebruik geen privélaptop voor bedrijfsgegevens, tenzij dat expliciet is toegestaan.
2. **Vergrendel je scherm** als je wegloopt (Windows-toets + L), ook thuis.
3. **Houd je thuisnetwerk bij.** Wijzig het standaardwachtwoord van de router, gebruik WPA2 of WPA3 met een lang wifi-wachtwoord en installeer firmware-updates. Verwacht van de provider geen perfect beveiligd netwerk.
4. **Gebruik de VPN of de afgesproken beveiligde toegang** voor interne systemen. Maak geen eigen uitzonderingen.
5. **Gebruik MFA en je wachtwoordmanager.** Keur nooit een MFA-melding goed die je niet zelf hebt gestart.
6. **Houd gesprekken en scherm privé.** Bedrijfsgegevens zijn niet voor huisgenoten, gasten of mensen op een webcam-achtergrond. Gebruik bij gevoelige onderwerpen een koptelefoon.
7. **Print weinig en ruim op.** Papier met bedrijfsgegevens bewaar je veilig en vernietig je volgens de regels van de organisatie, niet in de gewone papierbak.
8. **Installeer geen eigen software of browserextensies** op de werklaptop zonder toestemming van IT.
9. **Installeer updates** wanneer de laptop erom vraagt. Herstart bij een verzoek.
10. **Meld meteen** bij verlies, diefstal of een verdacht bericht. Wacht niet tot de dag erna.

## Controles voor IT

| Controle | Waarom |
| --- | --- |
| Schijfversleuteling aan op alle laptops | Bij diefstal geen leesbare data |
| Automatische schermvergrendeling na enkele minuten | Beperkt misbruik bij onbeheerd apparaat |
| Updates en antivirus/EDR centraal beheerd en rapporterend | Je ziet achterstanden op afstand |
| Meldadres of telefoonnummer bekend bij iedereen | Snel melden |
| Conditional access of VPN-vereiste voor kritieke systemen | Toegang alleen vanaf beheerde apparaten |

## Voorbeeld: korte mail aan medewerkers

```text
Onderwerp: Thuiswerken? Zo houd je het veilig

Hoi allemaal,
Werk je vanuit huis? Lees de 10 regels op het intranet (pagina "Veilig thuiswerken").
Kort samengevat: vergrendel je scherm, gebruik alleen je werklaptop, houd je router bij,
en meld verlies of verdachte berichten direct via servicedesk@contoso.example of 088 000 0000.
Vragen? Mail of bel de servicedesk.
IT-team Contoso
```

## Veelgemaakte fouten

- Thuiswerkregels zijn ver verstopt of juridisch geschreven. Houd het kort en concreet.
- Alleen regels uitdelen zonder technische maatregelen (versleuteling, vergrendeling).
- Medewerkers aanspreken op het routerwachtwoord zonder te zeggen hoe ze dat wijzigen.

## Controle achteraf

- Alle thuiswerkers hebben de instructie ontvangen en bevestigd (bijvoorbeeld bij onboarding).
- Een steekproef toont dat versleuteling en schermvergrendeling bij alle laptops aan staan.

> [!TIP] Voeg een eenvoudige stap-voor-stap toe voor het wijzigen van het routerwachtwoord. Dat is de regel die medewerkers het vaakst niet uitvoeren, omdat ze niet weten hoe.

---
id: gebruikersinstructie-usb-publieke-wifi
title: Gebruikersinstructie: USB-sticks, publieke wifi en onderweg werken
category: security
subcategory: Gebruikersinstructies
description: Korte, praktische regels voor medewerkers over USB-sticks, opladen onderweg, publieke wifi, hotspots en het gebruik van laptops en telefoons in openbare ruimtes.
kind: template
platform: Windows 10/11, Android, iOS
difficulty: beginner
tech: [Awareness, Mobiel werken]
tags: [usb stick, usb-stick, publieke wifi, public wifi, hotspot, openbare ruimte, trein, café, opladen, juice jacking, gebruikersinstructie, vpn, onderweg werken, shoulder surfing, bluetooth, awareness]
wp: [B1-K1-W2]
related: [gebruikersinstructie-veilig-thuiswerken, security-awareness-checklist, wachtwoordrichtlijnen-nist-wachtwoordmanager, mfa-authenticatie, linux-usb-storage-mount-policy, verloren-bedrijfslaptop-eerste-melding]
status: general
source: NCSC - algemene adviezen over USB en openbare wifi (algemene uitleg, niet live gecontroleerd) | https://www.ncsc.nl | general | niet live gecontroleerd
---
## Doel

Onderweg en met verwisselbare media loop je andere risico's dan op kantoor. Deze instructie geeft medewerkers eenvoudige regels en geeft IT argumenten en controles.

## Wanneer gebruik je dit?

- Medewerkers werken veel in trein, café of bij klanten.
- Er zijn USB-sticks gevonden of er is malware via een stick binnengekomen.
- Je stelt een gebruikersreglement of onboardingpresentatie op.

## USB-sticks: regels

1. **Steek nooit een gevonden of gekregen stick in je laptop.** Lever hem in bij IT. Aanvallers laten bewust sticks "per ongeluk" achter.
2. **Gebruik alleen sticks die de organisatie levert**, bij voorkeur versleuteld, en alleen als er geen veilig alternatief is (zoals OneDrive, SharePoint of een beveiligde bestandsoverdracht).
3. **Zet geen bedrijfsgegevens op privéstickjes.** Een kwijtgeraakte stick is een datalek.
4. **Meld verlies** van een stick met bedrijfsgegevens direct.
5. **Geef geen stick uit handen** aan een onbekende voor het afdrukken of delen van bestanden.

## Publieke wifi en onderweg: regels

| Situatie | Advies |
| --- | --- |
| Hotel-, trein- of caféwifi | Gebruik liever de hotspot van je telefoon. Moet het publiek, gebruik dan de VPN van de organisatie. |
| Inlogpagina die om meer vraagt dan een naam of e-mailadres | Niet invullen; stop en bel IT of gebruik een hotspot. |
| Opladen in openbare ruimte | Gebruik je eigen lader en stekker. Vermijd onbekende USB-laadpunten of gebruik een data-blokkerende laadadapter. |
| Werken met zicht van anderen | Gebruik een privacyfilter of zoek een rustige plek. Kijk om je heen bij het invoeren van wachtwoorden. |
| Bluetooth en AirDrop-achtige deelfuncties | Zet uit of beperk tot contacten als je ze niet gebruikt. |
| Laptop onbeheerd achterlaten | Nooit zichtbaar in de auto, vergrendeld meenemen, nooit onbeheerd in de trein of op een terras. |

> [!INFO] Moderne websites gebruiken HTTPS, maar een nep-wifinetwerk (evil twin) kan toch verkeer omleiden naar een phishingpagina. Controleer daarom de naam van het netwerk bij de locatie en laat je niet verleiden tot "Gratis wifi, log in met je zakelijke account".

## Voor IT: maatregelen

- Blokkeer of beperk USB-opslag via beleid, tenzij een uitzondering is goedgekeurd.
- Versleutel meegegeven USB-sticks en leg uit hoe je hersteltoegang regelt.
- Zorg voor een VPN of beveiligde toegang die automatisch start.
- Zorg dat EDR en updates ook buiten kantoor werken.
- Zorg dat elke medewerker weet hoe hij verlies meldt, ook buiten kantooruren.

## Voorbeeld: hotelwifi tijdens een zakenreis

Fatima moet in een hotel een offerte versturen. Het hotelnetwerk vraagt om een e-mailadres en wachtwoord om "toegang te verifiëren". Zij vult niets in, zet de hotspot van haar bedrijfstelefoon aan, verbindt de laptop daarmee en start de VPN. Ze meldt de verdachte inlogpagina daarna bij de servicedesk.

## Veelgemaakte fouten

- "Ik gebruik alleen even snel de gratis wifi" zonder VPN.
- Gevonden sticks "even bekijken" op een gewone werkplek.
- Het wachtwoord van de hotspot niet wijzigen of delen met anderen.
- Geen idee wie je moet bellen bij verlies tijdens een reis.

## Controle achteraf

- Je hebt een controlemelding in de EDR- of beheertooling als een niet-toegelaten USB-apparaat wordt aangesloten.
- Er is een 24/7 of in elk geval duidelijk bereikbaar meldpunt voor verlies of diefstal.

> [!TIP] Bij USB-vragen helpt een alternatief: leg uit hoe je grote bestanden veilig deelt via de afgesproken cloudoplossing. Een verbod zonder alternatief wordt omzeild.

---
id: social-engineering-types-herkennen
title: Social engineering: soorten aanvallen en hoe je ze herkent
category: security
subcategory: Bewustzijn
description: Overzicht van social engineering-technieken (phishing, spearphishing, vishing, smishing, pretexting, baiting, tailgating), de psychologische trucs erachter en praktische signalen en gedragsregels.
kind: reference
platform: Platformonafhankelijk
difficulty: beginner
tech: [Social engineering, Awareness]
tags: [social engineering, phishing, spearphishing, vishing, smishing, pretexting, baiting, tailgating, quishing, qr-code phishing, nepbellers, urgentie, autoriteit, manipulatie, awareness, helpdesk fraude]
wp: [P2-K2-W1, B1-K1-W2]
related: [phishing-herkennen-gebruikersinstructie, nep-supportmelding-remote-access, ceo-fraude-bec-herkennen-voorkomen, security-awareness-programma-phishing-simulaties, phishingbericht-veilig-melden, mfa-authenticator-herstel-identiteitscontrole]
status: general
source: MITRE ATT&CK - technieken rond phishing en social engineering (algemene uitleg, niet live gecontroleerd) | https://attack.mitre.org | general | niet live gecontroleerd
---
## Doel

Social engineering is het manipuleren van mensen om iets te doen waar de aanvaller wat aan heeft: een link openen, een wachtwoord geven, een betaling doen of een deur openhouden. Dit artikel geeft een overzicht van de vormen en de signalen.

## Wanneer gebruik je dit?

- Je maakt awarenessmateriaal of een training.
- Je beoordeelt een verdacht bericht of telefoontje met een collega.
- Je ontwerpt procedures die niet op vertrouwen alleen leunen (bijvoorbeeld identiteitscontrole bij wachtwoordreset).

## Vormen in een tabel

| Vorm | Kanaal | Hoe werkt het | Voorbeeld |
| --- | --- | --- | --- |
| Phishing | E-mail | Massaal bericht met link of bijlage | "Uw pakket kon niet worden bezorgd" |
| Spearphishing | E-mail | Gericht op één persoon of groep, met persoonlijke details | Bericht met naam van je leidinggevende en een lopend project |
| Vishing | Telefoon | Beller doet zich voor als bank, IT of leverancier | "Ik ben van de helpdesk, lees de code op uw scherm voor" |
| Smishing | SMS en chat | Link in een kort bericht | "Uw bank: bevestig uw rekening via deze link" |
| Quishing | QR-code | QR-code leidt naar nep-inlogpagina | QR op een poster of in een mail |
| Pretexting | Elk kanaal | Verzonnen verhaal voor vertrouwen | Nep-auditor die toegang tot de serverruimte vraagt |
| Baiting | Fysiek of digitaal | Lokaas, zoals een gevonden USB-stick | Stick met label "Salarissen 2026" bij de ingang |
| Tailgating | Fysiek | Meelopen door een toegangsdeur | Iemand met dozen vraagt "even de deur vasthouden" |
| Helpdeskfraude | Telefoon of chat | Aanvaller belt de servicedesk voor een wachtwoord- of MFA-reset | "Ik heb mijn telefoon verloren, reset mijn MFA even" |

## De truc achter het verhaal

| Hefboom | Voorbeeld | Wat je jezelf vraagt |
| --- | --- | --- |
| Urgentie | "Binnen 30 minuten, anders vervalt het" | Waarom kan dit niet even gecontroleerd worden? |
| Autoriteit | "Directie", "de politie", "de bank" | Kan ik dit via een bekend kanaal bevestigen? |
| Angst | "Uw account wordt geblokkeerd" | Wat gebeurt er echt als ik even wacht? |
| Hebzucht of nieuwsgierigheid | "Bekijk je bonus" | Past dit bij wat ik verwacht? |
| Behulpzaamheid | "Kun je me even helpen?" | Hoort deze vraag bij mijn rol? |
| Vertrouwen | Informatie die alleen een collega kan weten | Kan dit uit een eerder lek of social media komen? |

## Praktische gedragsregels

1. **Pauzeer.** Druk en haast zijn het signaal. Neem tijd.
2. **Controleer via een tweede, bekend kanaal.** Bel het nummer uit je eigen administratie, niet het nummer in het bericht.
3. **Deel nooit wachtwoorden, MFA-codes of herstelcodes**, ook niet met "IT". Echte IT vraagt er niet om.
4. **Volg het proces.** Servicedesk voert een reset alleen uit na vastgestelde identiteitscontrole.
5. **Meld.** Ook als je niets hebt gedaan of als je een fout maakte. Snel melden beperkt de schade.

## Voorbeeld: telefonische aanval op de servicedesk

Een beller zegt dat hij Jan Willems van Financiën is, op reis, zonder telefoon en met een deadline voor een betaling. Hij vraagt om een MFA-reset en zegt dat hij geen toegang tot mail heeft. De servicedeskmedewerker volgt de procedure: geen reset op telefonisch verzoek zonder terugbel naar het bekende nummer en toestemming van de manager. De poging wordt als incident geregistreerd en alle collega's op de servicedesk krijgen een waarschuwing.

## Veelgemaakte fouten

- Denken dat alleen onoplettende of onervaren mensen slachtoffer worden. Goede aanvallen zijn overtuigend.
- Een controle overslaan omdat de beller "belangrijk" is.
- Slachtoffers beschuldigen. Dat leidt tot minder meldingen.

## Controle achteraf

- Voor identiteitscontrole en betalingen is een procedure met een tweede kanaal vastgelegd.
- Het team heeft de meest voorkomende vormen besproken en geoefend.

> [!WAARSCHUWING] Een pasje, uniform of kennis van interne namen is geen bewijs van identiteit. Controleer altijd via een betrouwbaar kanaal.

---
id: ceo-fraude-bec-herkennen-voorkomen
title: CEO-fraude en Business Email Compromise (BEC) herkennen en voorkomen
category: security
subcategory: Bewustzijn
description: Hoe CEO-fraude, factuurfraude en wijziging van bankrekeningnummers werken, welke signalen je ziet, welke procesmaatregelen helpen en wat je doet als er al betaald is.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [E-mail, Fraude, Awareness]
tags: [ceo-fraude, bec, business email compromise, factuurfraude, bankrekeningwijziging, spearphishing, betaalfraude, financiële afdeling, imitatie, lookalike domein, mailbox overname, vier-ogenprincipe, terugbellen, betaling teruggeven]
wp: [P2-K2-W1, P2-K2-W2]
related: [social-engineering-types-herkennen, emailbeveiliging-spf-dkim-dmarc, phishing-mailheaders-analyseren, gecompromitteerd-account-afhandelen, exchange-mailbox-forwarding-rule-audit, need-to-know-scheiding-van-functies-toegang]
status: general
source: NCSC en Politie - algemene informatie over CEO-fraude (algemene uitleg, niet live gecontroleerd) | https://www.ncsc.nl | general | niet live gecontroleerd
---
## Doel

Bij CEO-fraude en BEC overtuigt een aanvaller iemand in de organisatie om geld over te maken of gegevens te sturen, door zich voor te doen als directeur, leverancier of collega. Er is vaak geen malware bij betrokken, dus technische filters missen het. Dit artikel beschrijft de varianten, signalen en maatregelen.

## Wanneer gebruik je dit?

- Je adviseert de financiële afdeling over betaalprocessen.
- Er is een verdachte opdracht of bankrekeningwijziging binnengekomen.
- Je bouwt een training voor risicorollen.
- Je beoordeelt mailbeveiliging (SPF, DKIM, DMARC) en lookalike domeinen.

## Varianten

| Variant | Hoe werkt het | Signalen |
| --- | --- | --- |
| CEO-fraude | Nep-bericht van de directeur: "Maak vandaag dit bedrag over, vertrouwelijk" | Geheimhouding, tijdsdruk, onbekend rekeningnummer, buitenlandse rekening |
| Factuurfraude | Echte factuur wordt onderschept of nagebootst met een ander IBAN | Wijziging van bankgegevens, afwijkend afzenderdomein |
| Gekaapt mailaccount | De aanvaller leest mee in het echte mailaccount van een leverancier of collega en grijpt op het juiste moment in | Bericht komt van het echte adres, toon of timing wijkt iets af |
| Lookalike domein | Domein lijkt op het echte, bijvoorbeeld met een letter gewisseld | Afzenderdomein verschilt in kleine details |
| Gift cards of voorschot | "Koop cadeaubonnen voor een relatie" | Ongewone opdracht, vraag om codes te sturen |

## Maatregelen in het proces (belangrijkst)

1. **Wijziging van bankgegevens altijd verifiëren** via een bekend telefoonnummer uit de eigen administratie, niet via het nummer in de mail.
2. **Vier-ogenprincipe** voor betalingen boven een drempel en voor nieuwe of gewijzigde begunstigden.
3. **Geen betalingen op e-mail of chat alleen**, ook niet voor de directeur. Leg dit vast in een betaalprocedure en laat de directeur het aantoonbaar steunen.
4. **Bekende betaalcyclus**: spoedbetalingen buiten het normale proces zijn een signaal, geen uitzondering.
5. **Cultuur**: een medewerker die vragen stelt over een verdacht verzoek van de directeur, wordt gesteund.

## Technische maatregelen

- SPF, DKIM en DMARC op het eigen domein, zodat niemand eenvoudig jouw domein kan vervalsen.
- Waarschuwingsbanner voor externe afzenders bij mail die lijkt op een interne naam.
- Blokkeren of markeren van lookalike-domeinen die je zelf kent.
- MFA op alle mailaccounts en controle op verdachte inboxregels (automatisch doorsturen of verwijderen).
- Logging en alarm bij ongebruikelijke aanmeldingen.

## Wat als er al betaald is?

1. Bel **direct** de eigen bank en vraag om het bedrag terug te halen of te blokkeren. Tijd is bepalend: hoe sneller, hoe groter de kans.
2. Meld het incident intern en volg de incidentprocedure. Betrek financieel verantwoordelijke en directie.
3. Doe aangifte bij de politie en overweeg een melding bij de bank en verzekeraar.
4. Onderzoek of een mailaccount is overgenomen (inboxregels, aanmeldlogs) en reset de gegevens en MFA van het betrokken account.
5. Bewaar de originele berichten met headers als bewijs.

## Voorbeeld: verdacht verzoek

```text
Van: "Peter de Jong (CEO)" <peter.dejong@contoso-bv.example>   <- echt domein is contoso.example
Onderwerp: Vertrouwelijk - overboeking
"Ik zit in een overleg en kan niet bellen. Maak vandaag EUR 24.800 over naar het rekeningnummer in de bijlage
voor een overname. Zeg er niets over tegen anderen. Bevestig zodra het gedaan is."
```

Signalen: lookalike domein (`contoso-bv` in plaats van `contoso`), geheimhouding, tijdsdruk, niet kunnen bellen, vooraf onbekend rekeningnummer. De juiste reactie: niet betalen, de directeur via bekend nummer bellen en het bericht melden.

## Veelgemaakte fouten

- Vertrouwen op de weergavenaam, die een aanvaller zelf kiest, en niet naar het echte adres kijken.
- De bankwijziging controleren via het nummer in de verdachte mail.
- Pas na uren melden bij de bank.

## Controle achteraf

- De betaalprocedure vereist verificatie en tweede goedkeuring voor nieuwe begunstigden.
- Financiële medewerkers zijn getraind en weten wie ze bellen bij twijfel.
- DMARC staat op een beleid dat vervalsing tegengaat.

> [!GEVAAR] Voer bij een vermoeden van CEO-fraude geen betaling uit "om de directeur niet te beledigen". Een snelle controle kost minuten, een fout kost soms tienduizenden euro's.

---
id: ransomware-herstelplan-opstellen-paraatheid
title: Ransomware-herstelplan opstellen: paraatheid vóór het incident
category: security
subcategory: Incidentafhandeling
description: Hoe je vooraf een ransomware-herstelplan maakt: kritieke systemen, hersteltijden, volgorde, communicatie, rollen, offline instructies en de beslissingen die je niet pas in de crisis wilt nemen.
kind: template
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Ransomware, Business continuity]
tags: [ransomware, herstelplan, recovery plan, rto, rpo, kritieke systemen, noodprocedure, offline draaiboek, business continuity, crisisteam, back-up herstel, prioriteitenlijst, losgeld beleid, paraatheid, preparedness]
wp: [P2-K2-W1, P2-K2-W2]
related: [malware-ransomware-incident-procedure, ransomware-herstelvolgorde-wederopbouw, back-ups-beschermen-tegen-ransomware, backup-testen-hersteltest-draaiboek, incident-communicatieplan-sjabloon, incidentrespons-tabletop-oefening, dr-test-sjabloon-oefening]
status: practice
source: NCSC - algemene richtlijnen over ransomware (algemene uitleg, niet live gecontroleerd) | https://www.ncsc.nl | general | niet live gecontroleerd
---
## Doel

Tijdens een ransomwareaanval is er weinig tijd en veel stress. Beslissingen over wat eerst herstelt, wie mag beslissen en hoe je communiceert, neem je beter vooraf. Dit artikel beschrijft de onderdelen van een herstelplan. De uitvoerende stappen staan in de incidentprocedure; de technische herstelvolgorde in ransomware-herstelvolgorde-wederopbouw.

## Wanneer gebruik je dit?

- Je organisatie heeft geen schriftelijk plan voor een ransomware-aanval.
- Een oefening toonde dat niemand weet wie wat beslist.
- De directie vraagt hoe lang je zonder IT zou zitten.
- Je bereidt een audit of verzekeringsaanvraag voor.

## Onderdelen van het plan

| Onderdeel | Vraag | Voorbeeldinhoud |
| --- | --- | --- |
| Rollen | Wie leidt, wie voert uit, wie communiceert? | Incidentmanager, technisch leider, communicatie, juridisch/FG, directie, plaatsvervangers |
| Kritieke systemen | Welke processen mogen het langst niet stilstaan? | Lijst met per systeem eigenaar, afhankelijkheden, RTO en RPO |
| Herstelvolgorde | Wat komt eerst terug? | Identiteit en netwerk, back-upinfrastructuur, kernapplicaties, bestandsservers, overige |
| Isolatiebeslissing | Wie mag netwerkdelen loskoppelen? | Vooraf gemandateerde persoon; criteria voor loskoppelen |
| Buiten-band communicatie | Hoe praat het team als mail en chat uitvallen? | Telefoonlijst op papier, alternatieve chat of mobiele nummers |
| Bewijs en melden | Wie doet melding en aangifte? | Zie incidentprocedure, datalek-meldplicht en verzekeraar |
| Externe partijen | Wie schakel je in? | Incident-responspartij, verzekeraar, juridisch adviseur, leveranciers |
| Besluitkader losgeld | Betalen? | Beleid dat vooraf is vastgelegd door directie, met juridisch advies; standaard geen automatische betaling |
| Noodproces | Hoe werk je zonder IT? | Papieren procedures voor kernprocessen, handmatige alternatieven |

## RTO en RPO per systeem

- **RTO** (recovery time objective): hoe lang mag het systeem maximaal onbeschikbaar zijn.
- **RPO** (recovery point objective): hoeveel gegevensverlies is acceptabel, uitgedrukt in tijd.

```text
Systeem            | Eigenaar      | RTO     | RPO      | Afhankelijk van
-------------------|---------------|---------|----------|--------------------------------
Active Directory   | IT-beheer     | 4 uur   | 24 uur   | Netwerk, DNS
ERP / boekhouding  | Financien     | 8 uur   | 4 uur    | AD, database, netwerk
Bestandsserver     | Alle teams    | 24 uur  | 24 uur   | AD, netwerk
Website            | Marketing     | 48 uur  | 24 uur   | Hosting, DNS
```

De waarden zijn een voorbeeld. De bedrijfsvoering bepaalt de eisen, IT toetst of ze haalbaar zijn met de huidige back-ups en hersteltests.

## Voorbereidend werk

1. Maak een actuele lijst van kritieke systemen en afhankelijkheden (CMDB of eenvoudig overzicht).
2. Zorg voor back-ups die ransomware overleven (offline of immutable) en test het herstel regelmatig.
3. Bewaar het plan en contactlijsten **offline**: op papier en op een apart apparaat, niet alleen op de bestandsserver die kan worden versleuteld.
4. Bewaar installatiemedia, licentiegegevens en documentatie van kernsystemen buiten de productieomgeving.
5. Maak een beslisboom: wanneer isoleren, wanneer uitschakelen, wanneer bellen met de verzekeraar.
6. Oefen jaarlijks met een tabletop (zie incidentrespons-tabletop-oefening) en pas het plan aan.

## Voorbeeld: beslisboom voor eerste uur

```text
1. Verdenking van versleuteling door gebruiker of EDR-alarm?
   - Ja: servicedesk meldt direct aan incidentmanager.
2. Incidentmanager bevestigt en besluit:
   - Getroffen apparaten loskoppelen van het netwerk (niet uitzetten als geheugenbewijs nodig is; afstemmen met technisch leider).
   - Back-upinfrastructuur beschermen: geen aanmelding van beheerders vanaf getroffen systemen.
3. Crisisteam bijeenroepen via de vooraf afgesproken telefoonlijst.
4. Externe incident-responspartij en verzekeraar bellen volgens contractinstructies.
5. Directie informeren; communicatieplan activeren.
```

## Veelgemaakte fouten

- Plan alleen op de eigen fileserver bewaren.
- RTO's bepalen zonder de back-uptijd te meten. Een restore van meerdere terabytes duurt vaak dagen.
- Geen contact met de verzekeraar of responspartij voordat het mis is.
- Geen besluitkader over losgeld, waardoor onder druk emotioneel wordt besloten.

## Controle achteraf

- Het plan is vastgesteld door de directie en offline beschikbaar.
- Een tabletop of herstelproef toont dat de RTO's haalbaar zijn.
- Rollen hebben een plaatsvervanger en actuele telefoonnummers.

> [!WAARSCHUWING] Betaling van losgeld garandeert geen herstel, kan juridische en financiële gevolgen hebben en moedigt aanvallers aan. Neem een besluit hierover vooraf, met juridisch advies, en leg het vast.

---
id: playbook-gestolen-laptop-telefoon
title: Incident-playbook: gestolen of verloren laptop of telefoon (beheerderskant)
category: security
subcategory: Incidentafhandeling
description: Stappenplan voor IT bij een gestolen of verloren bedrijfslaptop of -telefoon: risico inschatten, accounts en sessies intrekken, apparaat op afstand beveiligen, datalek beoordelen en afronden.
kind: procedure
platform: Windows 10/11, Microsoft 365, mobiele apparaten
difficulty: gemiddeld
tech: [Incident response, Intune, BitLocker]
tags: [gestolen laptop, verloren laptop, playbook, diefstal, apparaat kwijt, remote wipe, bitlocker, mdm, intune, sessies intrekken, datalek beoordelen, aangifte, incidentafhandeling, mobiele telefoon verloren]
wp: [P2-K2-W2, B1-K1-W2]
related: [verloren-bedrijfslaptop-eerste-melding, bitlocker-herstelkeys-toegang-review, datalek-melden-ap-72-uur-procedure, incidentrespons-fasen, incident-afsluiting-checklist, gecompromitteerd-account-afhandelen]
status: practice
source: Microsoft Learn - BitLocker overzicht | https://learn.microsoft.com/en-us/windows/security/operating-system-security/data-protection/bitlocker/ | official | niet live gecontroleerd
---
## Doel

Bij verlies of diefstal moet IT snel bepalen hoe groot het risico is en welke stappen nodig zijn. Dit playbook is voor de beheerder. De eerste melding door de servicedesk staat in verloren-bedrijfslaptop-eerste-melding.

## Wanneer gebruik je dit?

- Een medewerker meldt dat een laptop, telefoon of tablet is gestolen of kwijt.
- Een apparaat met bedrijfsgegevens is niet teruggebracht na een vertrek.
- Een apparaat is achtergelaten op een openbare plek.

## Eerste beslissing: hoe groot is het risico?

| Vraag | Als ja | Als nee |
| --- | --- | --- |
| Was de schijf versleuteld (bijvoorbeeld BitLocker) en met pre-boot-authenticatie of TPM? | Leesbaarheid van data is laag, risico meestal beperkt | Ga uit van leesbare data: hoog risico |
| Stonden er sessies, tokens of opgeslagen wachtwoorden in browser of apps? | Intrekken is dringend | Minder urgent, maar controleer |
| Bevatte het apparaat gevoelige of persoonsgegevens (klantlijsten, HR, medisch)? | Mogelijk meldplicht, betrek FG | Lager risico |
| Is het apparaat gestolen bij een gerichte aanval (bijvoorbeeld inbraak bij een specifiek persoon)? | Ga uit van bewust misbruik | Opportunistische diefstal |

## Stappen

1. **Registreer de melding**: wie, wat, wanneer, waar, welk apparaat (serienummer, asset-tag), laatste bekende locatie, tijdstip van verlies.
2. **Intrek toegang**: reset wachtwoord, trek actieve sessies en refresh-tokens in en blokkeer het apparaat in de identiteitsomgeving. MFA-methoden controleren.
3. **Beveilig het apparaat op afstand**: als MDM of apparaatbeheer beschikbaar is, vergrendel het apparaat. Een **wipe** is destructief en niet terug te draaien; voer die uit na afstemming met de eigenaar en alleen als het apparaat zeker niet terugkomt of risico hoog is.
4. **Controleer de versleuteling**: bevestig in de beheertooling dat de schijf versleuteld was en dat de herstelsleutel veilig is.
5. **Controleer aanmeldingen**: zoek in de aanmeldlogs naar activiteit van het apparaat of het account na het moment van verlies (nieuwe locaties, nieuwe apparaten, mislukte pogingen).
6. **Doe aangifte** (door de medewerker of organisatie) bij diefstal en bewaar het aangiftenummer voor verzekering en administratie.
7. **Beoordeel datalek**: bepaal welke gegevens op het apparaat stonden. Als persoonsgegevens mogelijk in verkeerde handen zijn gekomen, volg de datalekprocedure (beoordeling en eventuele melding binnen 72 uur na kennisname).
8. **Registreer in CMDB**: markeer het apparaat als verloren of gestolen en geef vervanging uit.
9. **Leg lessen vast**: was versleuteling aan, werd het snel gemeld, waren tokens in te trekken?

## Voorbeeld: logboek

```text
2026-10-12 09:15  Melding door Sanne P.: laptop LT-0231 gisteravond uit auto gestolen
2026-10-12 09:20  Account Sanne P.: wachtwoord reset, sessies ingetrokken, MFA gecontroleerd
2026-10-12 09:25  Apparaat LT-0231 geblokkeerd in beheeromgeving, BitLocker bevestigd actief
2026-10-12 09:40  Aanmeldlogs: geen aanmeldingen vanaf LT-0231 na 2026-10-11 22:00
2026-10-12 10:05  Gegevens: lokale OneDrive-synchronisatie, geen lokale klantlijsten volgens medewerker
2026-10-12 10:20  Besluit: laag risico, geen melding AP, wel intern vastgelegd door FG
2026-10-12 11:00  Vervangende laptop uitgegeven, aangiftenummer ontvangen
```

## Veelgemaakte fouten

- Wachten met intrekken omdat het apparaat "wel weer opduikt".
- Direct wipen terwijl het apparaat later toch gevonden wordt of bewijs nodig is.
- Vergeten dat telefoons toegang hebben tot mail, MFA-apps en wachtwoordmanagers.
- Geen onderzoek naar wat er lokaal stond, waardoor de datalekbeoordeling achterwege blijft.

## Controle achteraf

- Tokens, sessies en wachtwoord zijn ingetrokken en gelogd.
- De datalekbeoordeling is vastgelegd, ook als de conclusie "geen melding" is.
- De CMDB toont het juiste statuut van het apparaat.

> [!WAARSCHUWING] Een remote wipe verwijdert gegevens definitief. Controleer eerst of het apparaat het juiste is en of er geen lokale gegevens zijn die nergens anders staan.

---
id: playbook-ddos-aanval-concept
title: Incident-playbook: DDoS-aanval herkennen en afhandelen (concept)
category: security
subcategory: Incidentafhandeling
description: Conceptueel stappenplan voor een denial-of-service-aanval op een publieke dienst: herkennen, onderscheiden van een gewone piek, eerste maatregelen, communicatie en voorbereiding met een provider of DDoS-bescherming.
kind: concept
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [DDoS, Incident response, Netwerk]
tags: [ddos, dos, denial of service, volumetrisch, flood, beschikbaarheid, playbook, rate limiting, cdn, provider, scrubbing, webserver overbelast, piek, botnet, incident]
wp: [P2-K2-W2]
related: [incidentrespons-fasen, incident-ernstniveaus-prioriteitsmatrix, incident-communicatieplan-sjabloon, webserver-accesslog-aanvallen-analyseren, monitoring-alerts-ontwerpen-ruis, cia-scenarios-uitgewerkt-oefeningen]
status: general
source: NCSC - algemene informatie over DDoS-aanvallen (algemene uitleg, niet live gecontroleerd) | https://www.ncsc.nl | general | niet live gecontroleerd
---
## Doel

Een DDoS-aanval (distributed denial of service) maakt een dienst onbeschikbaar door overbelasting met verkeer of verzoeken van veel bronnen. Dit playbook geeft het denkkader. Het gaat om beschikbaarheid, niet om gegevensdiefstal; let wel op dat een DDoS soms als afleiding dient.

## Wanneer gebruik je dit?

- Een website, VPN of API is plotseling traag of onbereikbaar.
- Je ontwerpt een incidentplan voor publieke diensten.
- Je overlegt met een hostingprovider over beschermingsopties.

## Is het een DDoS of een gewone piek?

| Aspect | Gewone piek (bijvoorbeeld actie of nieuwsbericht) | Mogelijke DDoS |
| --- | --- | --- |
| Herkomst | Verwacht publiek, gewone landen | Zeer veel bronnen, vreemde of wisselende regio's |
| Verzoeken | Verdeeld over echte pagina's en gedrag | Eén pagina, zoekfunctie of login herhaaldelijk |
| User-agent | Gevarieerde browsers | Gelijk of vreemd |
| Verloop | Geleidelijk | Abrupt begin en einde |
| Lagen | Meestal applicatie | Kan bandbreedte, protocol (netwerklaag) of applicatie (laag 7) betreffen |

## Stappen (concept)

1. **Bevestig het probleem**: is de dienst onbereikbaar voor iedereen of voor sommigen, vanaf meerdere locaties? Controleer eigen monitoring en een externe controle.
2. **Verzamel gegevens**: bandbreedtegebruik, aantal verbindingen, toplijst van bron-IP's, meest gevraagde URL's, serverbelasting (CPU, geheugen, verbindingstabellen).
3. **Classificeer**: volumetrisch (bandbreedte vol), protocolaanval (verbindingstabel vol) of applicatielaag (dure verzoeken). De maatregel hangt hiervan af.
4. **Neem contact op met de internet- of hostingprovider** en, als je die hebt, de DDoS-beschermingsdienst. Een aanval die je lijn vult, kun je zelf niet stoppen; filtering moet voor de lijn gebeuren.
5. **Pas eenvoudige maatregelen toe waar passend**: rate limiting per IP, caching, tijdelijk dure functies (zoeken, formulieren) beperken, onnodige poorten sluiten, extra capaciteit inschakelen als het kan.
6. **Communiceer**: informeer intern en, indien nodig, klanten over de storing met een statusbericht, zonder technische details die de aanvaller helpen.
7. **Bewaar logs** voor analyse en eventuele melding of aangifte.
8. **Herstel en evalueer**: monitor na afloop op een tweede golf, houd extra waakzaamheid en evalueer de voorbereiding.

> [!LET OP] Blokkeer niet blind hele landen of netwerken als je klanten daar kunnen zitten. Weeg beschikbaarheid voor echte gebruikers mee.

## Voorbeeld: eenvoudige analyse van een accesslog

Alleen lezen. Dit telt het aantal verzoeken per bron-IP in een Apache- of Nginx-accesslog in het gebruikelijke formaat waarbij het IP het eerste veld is. Controleer het logformaat van je eigen server voor je de uitkomst vertrouwt.

```bash safe
awk '{print $1}' /var/log/nginx/access.log | sort | uniq -c | sort -rn | head -10
```

Voorbeelduitvoer (illustratief):

```text output
  48211 203.0.113.17
  47980 198.51.100.44
  46920 192.0.2.88
   1210 203.0.113.200
```

Een kleine groep IP's met een extreem aantal verzoeken wijst op misbruik. Bij een echte DDoS zie je vaak duizenden verschillende bronnen met een laag aantal per bron; dan helpt een telling per IP minder en zijn provider- en CDN-maatregelen nodig.

## Voorbereiding (vooraf)

- Weet wie bij de provider te bellen is en wat de reactietijd is.
- Overweeg een CDN of DDoS-bescherming voor kritieke publieke diensten.
- Heb een plan voor communicatie bij onbereikbaarheid (alternatief kanaal, statuspagina buiten de eigen infrastructuur).
- Monitor bandbreedte en verzoeken met alarmdrempels.
- Heb een noodnummer en procedure voor aanvallen op een weekenddag.

## Veelgemaakte fouten

- Tijd verliezen met zoeken naar een bug in de eigen applicatie terwijl de lijn vol zit.
- Het enige IP-adres van de dienst gebruiken zonder alternatief.
- Geen communicatie, waardoor klanten denken dat het langdurig kapot is.

## Controle achteraf

- De aanvalssoort is vastgesteld en gedocumenteerd.
- De evaluatie bevat maatregelen: bescherming, monitoring, contactlijst.

---
id: playbook-malware-op-server
title: Incident-playbook: malware of verdachte activiteit op een server
category: security
subcategory: Incidentafhandeling
description: Stappenplan voor beheerders bij een verdachte server: beoordelen, isoleren zonder bewijs te verliezen, onderzoeken, herstellen op een betrouwbare manier en afronden, voor Windows en Linux.
kind: procedure
platform: Windows Server en Linux
difficulty: gevorderd
tech: [Incident response, Malware, Server]
tags: [malware server, verdachte server, playbook, isoleren, bewijs, geheugenbeeld, herinstalleren, rebuild, webshell, cryptominer, persistentie, compromised server, containment, eradication, recovery]
wp: [P2-K2-W2]
related: [incidentrespons-fasen, malware-ransomware-incident-procedure, bewijs-veiligstellen-forensisch, verdachte-processen-netwerkverbindingen, windows-persistentie-controleren-taken-services-runkeys, linux-persistentie-controleren-incident, chain-of-custody-bewijs-hash-registratie]
status: practice
source: NIST SP 800-61 - Computer Security Incident Handling Guide (algemene uitleg, niet live gecontroleerd) | https://csrc.nist.gov/pubs/sp/800/61/r2/final | general | niet live gecontroleerd
---
## Doel

Een server met mogelijk malware of misbruik vraagt een andere aanpak dan een werkplek: meer afhankelijkheden, meer data en vaak hoge urgentie. Dit playbook helpt je gestructureerd te werken en geen bewijs te vernietigen of de aanvaller te waarschuwen.

## Wanneer gebruik je dit?

- EDR of monitoring meldt malware, een webshell of een cryptominer op een server.
- Een server toont onverklaarbare CPU-belasting, nieuwe accounts of uitgaand verkeer.
- Een externe partij meldt dat jouw server aanvalsverkeer verstuurt.

## Fasen

| Fase | Doel | Acties |
| --- | --- | --- |
| 1. Beoordelen | Is het echt en hoe ernstig? | Alarm valideren, rol van de server vaststellen (functie, data, verbindingen), eigenaar informeren, incident openen |
| 2. Veiligstellen | Bewijs behouden | Tijdstip noteren, vluchtige gegevens volgens volgorde van vluchtigheid vastleggen (bijvoorbeeld processen, verbindingen), logs veiligstellen, snapshot of schijfkopie in overleg |
| 3. Insluiten | Verspreiding stoppen | Netwerkisolatie via firewall, VLAN of EDR-isolatie in plaats van uitschakelen; gedeelde wachtwoorden en serviceaccounts van deze server roteren |
| 4. Onderzoeken | Hoe kwam het binnen en wat is geraakt? | Tijdlijn bouwen: eerste verdachte gebeurtenis, aanmeldlogs, nieuwe taken en services, uitgaande verbindingen, laterale beweging naar andere hosts |
| 5. Uitroeien en herstellen | Betrouwbare toestand terugbrengen | Bij ernstige compromittering de server opnieuw opbouwen vanuit een vertrouwd image en gegevens terugzetten vanuit een back-up van vóór de compromittering; kwetsbaarheid dichten |
| 6. Afronden | Leren | Incident sluiten, lessen vastleggen, monitoring verbeteren |

## Belangrijke keuzes

- **Netwerkisolatie versus uitschakelen.** Isoleren behoudt geheugen en lopende processen voor onderzoek. Uitschakelen stopt activiteit maar wist vluchtig bewijs. Kies bewust en leg de keuze vast.
- **Opschonen versus herinstalleren.** Bij een bevestigde compromittering met beheerrechten ben je zelden zeker dat alle sporen weg zijn. Herinstalleren vanuit een vertrouwde bron is betrouwbaarder.
- **Aangrenzende systemen.** Controleer andere servers waarmee dezelfde accounts, sleutels of wachtwoorden worden gedeeld.

## Voorbeeld: Linux-server met cryptominer

```text
09:10 EDR-alarm: onbekend proces met hoge CPU op web02, verbindt naar onbekend extern IP
09:15 Incident geopend, eigenaar informeerd, web02 geisoleerd via firewallregel (verkeer van en naar beheer blijft toe)
09:25 Vluchtige gegevens vastgelegd: lijst met processen, verbindingen, ingelogde gebruikers; output opgeslagen op een extern medium
09:40 Onderzoek: nieuwe cron-regel onder het account van de webapplicatie, vermoedelijk via kwetsbare plugin
10:30 Besluit: server herbouwen uit image; webapplicatie bijwerken; secrets roteren; back-up van gisteren terugzetten
12:00 Herstel klaar, extra monitoring ingesteld, tijdlijn en bevindingen vastgelegd
```

## Handige controles (alleen lezen)

Linux: lopende processen en actieve verbindingen bekijken.

```bash safe
ps aux --sort=-%cpu | head -15
ss -tupn
```

Windows PowerShell: actieve TCP-verbindingen met proces.

```powershell safe
Get-NetTCPConnection -State Established | Select-Object LocalAddress, LocalPort, RemoteAddress, RemotePort, OwningProcess | Sort-Object RemoteAddress
```

> [!LET OP] Voer onderzoekscommando's uit zonder het systeem te veranderen en sla de uitvoer op een extern medium of een aparte locatie op, niet op de verdachte server zelf als dat te vermijden is.

## Veelgemaakte fouten

- De server meteen herstarten of "schoonmaken" zonder iets vast te leggen.
- Alleen het gevonden bestand verwijderen en de ingang (kwetsbaarheid, gestolen wachtwoord) laten bestaan.
- Niet kijken naar andere servers met dezelfde beheerdersaccounts of sleutels.
- Herstellen vanuit een back-up die al na de compromittering is gemaakt.

## Controle achteraf

- Je kunt aantonen wanneer en hoe de aanvaller binnenkwam, of vastleggen dat dit onbekend blijft.
- Alle gedeelde geheimen van de server zijn gewijzigd.
- Monitoring dekt het gedrag dat nu is opgevallen.

---
id: playbook-insider-verdachte-activiteit
title: Incident-playbook: verdachte activiteit van een medewerker (insider)
category: security
subcategory: Incidentafhandeling
description: Hoe IT omgaat met een vermoeden van misbruik door een eigen medewerker: voorzichtig, vertrouwelijk, juridisch verantwoord, met bewijs veiligstellen en de juiste betrokkenen zoals HR en de privacyfunctionaris.
kind: procedure
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Incident response, Insider threat]
tags: [insider threat, insider, verdachte activiteit medewerker, dataontvreemding, data exfiltratie, hr, privacy, vertrouwelijkheid, onderzoek, bewijs, logging, proportionaliteit, misbruik toegang, intern onderzoek, vertrekkende medewerker]
wp: [P2-K2-W2]
related: [bewijs-veiligstellen-forensisch, logging-bewaartermijnen-avg-afweging, need-to-know-scheiding-van-functies-toegang, joiner-mover-leaver-toegangsbeheer-lifecycle, chain-of-custody-bewijs-hash-registratie, avg-gdpr-privacy-voor-it-beheer]
status: practice
source: CISA - algemene informatie over insider threat mitigation (algemene uitleg, niet live gecontroleerd) | https://www.cisa.gov | general | niet live gecontroleerd
---
## Doel

Een insider is iemand met legitieme toegang die die toegang misbruikt, bewust of onbewust. Onderzoek raakt direct de privacy en rechtspositie van een collega. Daarom geldt: voorzichtig, vertrouwelijk, proportioneel en nooit op eigen initiatief. Dit artikel is een werkwijze voor beheerders, geen juridisch advies.

## Wanneer gebruik je dit?

- Een alarm toont grote downloads, kopieën naar USB of privé-cloud, of toegang buiten gebruikelijke tijden.
- Een leidinggevende vermoedt misbruik of datadiefstal bij een vertrekkende medewerker.
- Een collega meldt verdacht gedrag.

## Belangrijkste regel

Als beheerder start je **geen eigen onderzoek naar collega's** zonder opdracht van de daartoe bevoegde functie (meestal HR, directie of security-verantwoordelijke, vaak met de privacyfunctionaris). Je hebt technische toegang, maar niet automatisch het mandaat om iemands mailbox of bestanden in te zien.

## Stappen

1. **Vastleggen van de melding**: wat is gezien, door wie, wanneer. Houd het feitelijk, zonder conclusies.
2. **Escaleren naar de juiste personen**: security-verantwoordelijke en HR, en bij persoonsgegevens de FG. Beperk de kring (need-to-know).
3. **Mandaat en afbakening**: schriftelijk vastleggen wat onderzocht mag worden (welke accounts, welke periode, welke logs).
4. **Bewijs veiligstellen**: beperk je eerst tot wat zonder inbreuk kan, zoals bestaande logs (aanmeldingen, bestandstoegang, proxy, DLP, e-mailstroomlogs). Bewaar ze met hash en registratie (zie chain-of-custody-bewijs-hash-registratie).
5. **Risico beperken**: afhankelijk van ernst kunnen rechten worden beperkt of toegang worden ingetrokken. Dit besluit neemt de opdrachtgever, niet de beheerder alleen.
6. **Inhoud lezen alleen met toestemming**: het inzien van mail of persoonlijke bestanden volgt de vastgelegde procedure en wettelijke regels.
7. **Rapporteren aan de opdrachtgever**: feiten, bewijs, beperkingen, geen oordeel over schuld.
8. **Afronden en leren**: maatregelen als betere logging, DLP, offboarding en toegangsbeperking.

## Signalen (indicatoren, geen bewijs)

| Signaal | Mogelijke onschuldige verklaring |
| --- | --- |
| Groot volume bestanden gedownload | Back-up of project, opschoning voor vertrek met toestemming |
| Aanmeldingen buiten werktijd | Ander tijdzone, thuiswerk, deadline |
| Toegang tot mappen buiten de eigen functie | Verkeerde rechten door verhuizing (mover), nieuwsgierigheid |
| Kopie naar privéopslag of USB | Gebrek aan een goed alternatief, onbekendheid met regels |
| Poging om logging uit te zetten | Technische vergissing, maar serieus nemen |

> [!LET OP] Een signaal is geen bewijs. Voorkom vooroordeel. Veel afwijkend gedrag blijkt een rechtenprobleem of procesprobleem.

## Voorbeeld: vertrekkende medewerker

Een medewerker Sales heeft zijn ontslag ingediend. Het DLP-systeem meldt dat hij in een week 4 GB aan klantbestanden naar zijn privé-cloud heeft gestuurd. De security-verantwoordelijke raadpleegt HR en de FG, legt de afbakening vast, laat de beheerder de bestaande DLP- en proxylogs veiligstellen met hash en overlegt met de directie over een gesprek met de medewerker. De beheerder voert geen eigen opsporing uit en deelt de uitkomst niet buiten de kring.

## Veelgemaakte fouten

- Collega's of de afdeling informeren, waardoor schade aan de reputatie ontstaat.
- Mailboxen doorzoeken "even snel" zonder mandaat.
- Bewijs wijzigen of per ongeluk wissen door het account te resetten voordat de logs zijn veiliggesteld.
- Een medewerker beschuldigen op basis van één alarm.

## Controle achteraf

- Het mandaat, de afbakening en de betrokken functies zijn vastgelegd.
- Bewijs is bewaard volgens de afgesproken registratie.
- De beveiligingsmaatregelen (DLP, offboarding, rechten) zijn verbeterd.

> [!WAARSCHUWING] Onjuist handelen kan arbeidsrechtelijk en privacyrechtelijk gevolgen hebben voor de organisatie en voor jou persoonlijk. Werk altijd binnen een vastgelegd mandaat.

---
id: chain-of-custody-bewijs-hash-registratie
title: Chain of custody en hash: digitaal bewijs registreren en onderbouwen
category: security
subcategory: Incidentafhandeling
description: Hoe je digitaal bewijs zo vastlegt dat de herkomst en onveranderdheid aantoonbaar zijn: SHA-256-hash, registratieformulier, overdracht, opslag en een voorbeeld met Get-FileHash en sha256sum.
kind: template
platform: Windows en Linux
difficulty: gemiddeld
tech: [Forensiek, Hash, PowerShell, Bash]
tags: [chain of custody, bewijsketen, hash, sha256, get-filehash, sha256sum, bewijs, forensisch, integriteit, overdracht, registratie, evidence, logbestanden veiligstellen, werkkopie, schijfkopie]
wp: [P2-K2-W2]
related: [bewijs-veiligstellen-forensisch, linux-incident-log-integrity-copy, linux-security-file-hash-manifest-audit, incident-timeline-sjabloon, playbook-insider-verdachte-activiteit, playbook-malware-op-server]
status: practice
source: Microsoft Learn - Get-FileHash | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.utility/get-filehash | official | niet live gecontroleerd
---
## Doel

Bewijs is alleen bruikbaar als je kunt aantonen dat het sinds het veiligstellen niet is gewijzigd en wie het in handen had. Met een **hash** laat je onveranderdheid zien; met een **chain of custody** (bewijsketen) leg je vast wie het bewijs wanneer beheerde en waarom. De principes van veiligstellen staan in bewijs-veiligstellen-forensisch; dit artikel geeft de registratie.

## Wanneer gebruik je dit?

- Je bewaart logs, schijfkopieën of bestanden voor een incident, een arbeidsconflict of een mogelijke aangifte.
- Een externe partij, verzekeraar of politie vraagt om bewijs.
- Je levert bewijs over aan een onderzoeker.

## Werkwijze

1. **Noteer** wat je veiligstelt, waar, wanneer en door wie.
2. **Maak een kopie of image** van het origineel; werk niet op het origineel. Houd het origineel zoveel mogelijk onaangeroerd.
3. **Bereken een hash** van het bewijsbestand direct na het veiligstellen, en na elke kopie.
4. **Sla het bewijs en de hashwaarde apart op**, bij voorkeur op alleen-lezen of immutable opslag, en beperk toegang.
5. **Registreer elke overdracht** in het formulier: wie, wanneer, aan wie, waarom.
6. **Werk met werkkopieën** voor onderzoek en controleer de hash van het origineel periodiek of bij overdracht.

## Hash berekenen

Windows PowerShell, SHA-256 van een bestand (alleen lezen):

```powershell safe
Get-FileHash -Algorithm SHA256 -Path "D:\Bewijs\INC-2026-0042\fw01-export.zip"
```

Linux of macOS (alleen lezen):

```bash safe
sha256sum /evidence/INC-2026-0042/fw01-export.zip
```

Hash opslaan in een tekstbestand naast het bewijs:

```bash change
sha256sum /evidence/INC-2026-0042/fw01-export.zip > /evidence/INC-2026-0042/fw01-export.zip.sha256
```

Later controleren of het bestand ongewijzigd is (geeft per bestand OK of FAILED):

```bash safe
sha256sum -c /evidence/INC-2026-0042/fw01-export.zip.sha256
```

## Registratieformulier (sjabloon)

```text
Incidentnummer:      INC-2026-0042
Bewijsnummer:        EV-001
Omschrijving:        Export firewall FW01 verkeerslogs 2026-10-10 00:00 t/m 2026-10-12 12:00
Bron / locatie:      FW01, beheerinterface; export door R. Smit
Verzameld op:        2026-10-12 11:20 (tijdzone CET), door R. Smit
Methode:             export via beheerinterface naar USB-stick, daarna gekopieerd naar evidence-share
Bestandsnaam:        fw01-export.zip
SHA-256:             <hash invullen>
Opslaglocatie:       \\bewaar01\evidence\INC-2026-0042 (alleen lezen)

Overdracht:
Datum/tijd        Van          Naar            Reden                      Handtekening/akkoord
2026-10-12 11:45  R. Smit      Security lead   Onderzoek                  ...
2026-10-14 09:00  Security     Externe partij  Forensische analyse        ...
```

## Veelgemaakte fouten

- Hash pas berekenen na het onderzoek, zodat onduidelijk is of het bestand eerder is gewijzigd.
- De hashwaarde alleen naast het bestand zelf bewaren op een plek waar een aanvaller beide kan wijzigen.
- Zonder tijdzone of tijdsbron noteren.
- Origineel gebruiken voor analyse en per ongeluk wijzigen (bestandstijden veranderen al bij openen in sommige situaties).

## Controle achteraf

- Elke bewijsstuk heeft een nummer, hash, locatie en overdrachtsregistratie.
- De controle van de hash lukt (OK) op het moment van overdracht.
- Het formulier is bewaard bij het incidentdossier volgens de bewaartermijn.

> [!INFO] Een hash toont dat gegevens gelijk zijn aan op het moment van berekenen. Het bewijst niet dat de bron zelf betrouwbaar was; leg daarom ook vast hoe je het bewijs verkreeg.

---
id: lessons-learned-register-incidenten
title: Lessons-learned-register bijhouden: van incident naar aantoonbare verbetering
category: security
subcategory: Incidentafhandeling
description: Hoe je lessen uit incidenten en oefeningen vastlegt in een register met eigenaar, deadline en effectcontrole, zodat verbeteracties niet verdwijnen en je trends ziet.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Incident response, Governance]
tags: [lessons learned, register, verbeteracties, actielijst, post-incident, trendanalyse, continual improvement, incidenten, oefening, eigenaar, deadline, effectcontrole, root cause, terugkerende incidenten]
wp: [P2-K2-W2, P2-K2-W1]
related: [post-incident-review-blameless-sjabloon, security-incident-nazorg-verbeteracties, incident-afsluiting-checklist, itil-continual-improvement-pdca-model, incidentrespons-tabletop-oefening, security-kpis-meten-dashboard]
status: practice
source: NIST SP 800-61 - Computer Security Incident Handling Guide (algemene uitleg, niet live gecontroleerd) | https://csrc.nist.gov/pubs/sp/800/61/r2/final | general | niet live gecontroleerd
---
## Doel

Na een incident volgt een review met verbeterpunten. Zonder register verdwijnen die in een rapport. Een lessons-learned-register verzamelt alle verbeteracties over incidenten en oefeningen heen, met eigenaar, deadline en een controle of de maatregel werkt. De review zelf staat in post-incident-review-blameless-sjabloon.

## Wanneer gebruik je dit?

- Na elk incident van een bepaalde ernst of na elke oefening.
- Bij een kwartaaloverleg over security-verbetering.
- Als dezelfde soort incidenten terugkomt.
- Bij een audit die aantoonbare verbetering vraagt.

## Kolommen van het register

| Kolom | Inhoud | Voorbeeld |
| --- | --- | --- |
| ID | Uniek nummer | LL-2026-014 |
| Bron | Incident of oefening | INC-2026-0042 |
| Datum | Wanneer vastgesteld | 2026-10-14 |
| Observatie | Wat gebeurde of wat bleek (feitelijk) | Wachtwoordreset gebeurde zonder tweede identiteitscontrole |
| Oorzaak of factor | Waarom (proces, techniek, kennis) | Procedure was verouderd, niet bekend bij nieuwe collega |
| Actie | Wat gaan we doen | Procedure bijwerken en training geven |
| Eigenaar | Een persoon, geen team | Servicedeskcoördinator |
| Deadline | Datum | 2026-11-15 |
| Status | Open, bezig, afgerond, afgewezen (met reden) | Bezig |
| Effectcontrole | Hoe en wanneer meten we dat het werkt | Steekproef van 10 resets in december |
| Categorie | Voor trends | Proces, techniek, mens, leverancier |

## Werkwijze

1. Neem **alle** actiepunten uit de review over, ook de kleine.
2. Formuleer acties **concreet en toetsbaar** ("MFA verplicht stellen voor alle beheerders vóór 1 december"), niet vaag ("beter letten op").
3. Geef elke actie een **eigenaar en een datum**. Zonder beide gebeurt er niets.
4. **Bespreek het register periodiek** (bijvoorbeeld maandelijks) en rapporteer achterstallige acties aan het management.
5. **Controleer het effect**: markeer een actie pas als afgerond als je hebt gecontroleerd dat de situatie is verbeterd.
6. **Analyseer trends** per kwartaal: terugkerende oorzaken, categorieën, tijd tot afronding.

## Voorbeeld: drie regels

```text
LL-2026-011 | INC-2026-0038 | Phishingmail bleef 5 uur in 14 mailboxen | Geen automatische verwijdering | Zoekopdracht en verwijderprocedure voor mailbericht maken | Mailbeheer | 2026-11-01 | Afgerond | Oefening: verwijderen binnen 30 min
LL-2026-014 | INC-2026-0042 | Reset MFA zonder identiteitscontrole | Procedure onbekend | Procedure herzien + training | Servicedesk | 2026-11-15 | Bezig | Steekproef december
LL-2026-015 | OEF-2026-Q3  | Telefoonlijst alleen op fileserver | Geen offline kopie | Papieren en mobiele lijst bijhouden | IT-manager | 2026-10-31 | Open | Controle bij volgende oefening
```

## Hoe lees je trends?

| Vraag | Wat het kan betekenen |
| --- | --- |
| Veel acties in de categorie "mens" | Meer training of betere procedures, niet alleen techniek |
| Dezelfde oorzaak in meerdere incidenten | Een structurele maatregel ontbreekt of is niet effectief |
| Acties blijven lang open | Capaciteit of prioriteit ontbreekt; escaleren naar management |
| Veel acties afgewezen | Dat kan terecht (kosten-baten) zijn: leg de risicoacceptatie vast |

## Veelgemaakte fouten

- Actiepunten in een document laten staan zonder bewaking.
- Eén grote "actie" voor een team zonder eigenaar.
- Afronden zonder effectcontrole.
- Alleen incidenten registreren en oefeningen en bijna-incidenten overslaan.

## Controle achteraf

- Alle review-acties staan in het register met eigenaar en datum.
- Het register staat elke maand op de agenda en achterstanden worden besproken.
- Je kunt voor het afgelopen jaar laten zien welke verbeteringen zijn doorgevoerd.

> [!TIP] Neem ook bijna-incidenten ("bijna-ongelukken") op. Ze leveren dezelfde lessen op zonder de schade.

---
id: security-kpis-meten-dashboard
title: Security-KPI's kiezen en rapporteren: wat zegt een cijfer echt?
category: security
subcategory: Governance en beleid
description: Een bruikbare set security-KPI's voor een IT-afdeling (patching, incidenten, MFA-dekking, awareness, back-ups), met definitie, bron, valkuilen en een eenvoudig rapportageformat voor het management.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Governance, Rapportage]
tags: [kpi, security kpi, metrics, dashboard, rapportage, patchdekking, mfa dekking, mttr, mttd, incidenten per maand, meldratio, back-up succes, management rapportage, key performance indicator, risicoindicator]
wp: [P2-K2-W1, P2-K2-W2]
related: [sla-kpi-afspraken, security-awareness-programma-phishing-simulaties, vulnerability-management-cyclus, patch-sla-tabel-ernst-uitzonderingen, lessons-learned-register-incidenten, backup-testen-hersteltest-draaiboek]
status: practice
source: NIST - algemene uitleg over meten van informatiebeveiliging (niet live gecontroleerd) | https://csrc.nist.gov/ | general | niet live gecontroleerd
---
## Doel

Een KPI maakt zichtbaar of beveiliging verbetert. Een slechte KPI stuurt op het verkeerde gedrag. Dit artikel geeft een kleine set bruikbare maten met definities en valkuilen, en een eenvoudig formaat voor een maandrapport.

## Wanneer gebruik je dit?

- Het management vraagt hoe het met de beveiliging gaat.
- Je bereidt een jaarplan of audit voor.
- Je wilt weten of een maatregel werkt.

## Selectie van KPI's

| KPI | Definitie | Bron | Richting | Valkuil |
| --- | --- | --- | --- | --- |
| Patchdekking kritiek | Percentage systemen met kritieke patches binnen de SLA | Patch- of beheertool | Omhoog | Alleen managed systemen tellen; onbekende systemen vallen buiten beeld |
| Open kritieke kwetsbaarheden ouder dan SLA | Aantal | Scanner | Omlaag | Scannerdekking moet compleet zijn |
| MFA-dekking | Percentage accounts met MFA, apart voor beheerders | Identiteitsomgeving | Omhoog, doel 100 procent bij beheerders | Uitzonderingen en noodaccounts vermelden |
| Beheerdersaccounts | Aantal permanente beheerdersaccounts | Directory | Omlaag | Aantal alleen zegt weinig zonder rolverdeling |
| Incidenten per ernst | Aantal per maand per prioriteit | Ticketsysteem | Context nodig | Meer meldingen kan beter bewustzijn zijn |
| Tijd tot detectie (MTTD) | Tijd tussen start en ontdekking | Incidentdossier | Omlaag | Start vaak pas achteraf bekend |
| Tijd tot herstel (MTTR) | Tijd tussen melding en afsluiting | Ticketsysteem | Omlaag | Gemiddelde verbergt uitschieters, toon ook mediaan |
| Phishing-meldratio | Percentage meldingen bij simulatie | Awarenessplatform | Omhoog | Zie awarenessprogramma |
| Back-upsucces en hersteltest | Percentage geslaagde back-ups en geslaagde proefherstellen | Back-uptool | Omhoog, doel 100 procent geslaagde test | Back-up slaagt zonder dat herstel getest is |
| Acties lessons learned op tijd | Percentage tijdig afgerond | Register | Omhoog | Alleen kleine acties afronden |

> [!LET OP] Kies weinig KPI's (6 tot 10). Meer meten dan je kunt opvolgen levert alleen ruis op.

## Goed definieer je een KPI met zes vragen

1. Wat precies tellen we (teller en noemer)?
2. Uit welke bron, hoe vaak?
3. Wie is eigenaar?
4. Wat is de streefwaarde en waarom?
5. Wat doen we als de waarde afwijkt?
6. Welk gedrag kan de KPI ongewenst stimuleren?

## Voorbeeld: maandrapport (een pagina)

```text
Security-maandrapport oktober 2026
1. Patchdekking kritiek (binnen 14 dagen):   92 procent (doel 95)   -- trend: +3
2. Open kritieke kwetsbaarheden > SLA:       4 (doel 0)            -- oorzaak: 3 oude printerservers, plan december
3. MFA beheerders / alle gebruikers:          100 / 97 procent
4. Incidenten: hoog 0, middel 3, laag 11     -- 2 phishing, 1 gestolen laptop (versleuteld)
5. Meldratio phishingsimulatie:               46 procent (vorig kwartaal 38)
6. Hersteltest back-up:                       geslaagd, ERP-database in 3 uur 10 min (RTO 8 uur)
Aandachtspunten: printerservers, 2 beheerders zonder tweede identiteitscontrole in proces
Besluit nodig: budget vervanging printerservers (EUR 4.500)
```

De waarden zijn een voorbeeld.

## Veelgemaakte fouten

- Alleen "groene" cijfers tonen of de definitie aanpassen om beter te scoren.
- KPI's zonder eigenaar of actie bij afwijking.
- Een KPI als doel verheffen (bijvoorbeeld "nul incidenten" leidt tot niet melden).
- Absolute aantallen tonen zonder context of trend.

## Controle achteraf

- Elke KPI heeft definitie, bron, eigenaar en streefwaarde.
- Het rapport leidt tot minstens één concreet besluit of actie per maand.
- Jaarlijks beoordeel je of de KPI's nog bij de risico's passen.

---
id: patch-sla-tabel-ernst-uitzonderingen
title: Patch-SLA's opstellen: doorlooptijden per ernst en uitzonderingsprocedure
category: security
subcategory: Kwetsbaarheidsbeheer
description: Een voorbeeld van een patch-SLA met doorlooptijden per ernst en type systeem, de uitzonderingsprocedure, compenserende maatregelen en hoe je naleving meet.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Patchmanagement, Governance]
tags: [patch sla, patchbeleid, doorlooptijd, kritieke patch, cvss, uitzondering, compenserende maatregel, patchmanagement, onderhoudsvenster, noodpatch, kwetsbaarheidsbeheer, sla, vulnerability sla, patch window]
wp: [P2-K2-W1, P2-K2-W2]
related: [patchmanagement-procedure, patch-prioritering-kev-epss-cvss, vulnerability-management-cyclus, security-uitzondering-risicoacceptatie, cve-cvss-kwetsbaarheden-uitleg, security-kpis-meten-dashboard]
status: practice
source: FIRST - Common Vulnerability Scoring System (CVSS) | https://www.first.org/cvss/ | official | niet live gecontroleerd
---
## Doel

Een patch-SLA legt vast binnen hoeveel tijd een kwetsbaarheid na publicatie van een patch moet zijn opgelost, afhankelijk van ernst en blootstelling. Het helpt prioriteren en maakt achterstand meetbaar. De rangschikking op risico (CVSS, EPSS, bekende misbruikbaarheid) staat in patch-prioritering-kev-epss-cvss; het proces in patchmanagement-procedure.

## Wanneer gebruik je dit?

- Je stelt een patchbeleid op of herziet het.
- Een auditor vraagt om doorlooptijden.
- Er is discussie over wanneer een noodpatch het onderhoudsvenster mag verstoren.

## Voorbeeldtabel

De termijnen zijn een voorbeeld. Pas ze aan op risico, bedrijfsvoering en contracten.

| Ernst | Voorbeeldcriterium | Internet-gerichte systemen | Interne systemen | Werkplekken |
| --- | --- | --- | --- | --- |
| Kritiek | CVSS 9.0 of hoger, of bekend actief misbruik | 48 uur tot 7 dagen | 7 tot 14 dagen | 7 dagen |
| Hoog | CVSS 7.0 tot 8.9 | 14 dagen | 30 dagen | 14 tot 30 dagen |
| Middel | CVSS 4.0 tot 6.9 | 30 dagen | 60 dagen | Volgende patchcyclus |
| Laag | CVSS onder 4.0 | 90 dagen | Volgens cyclus | Volgens cyclus |

Aanpassingen op basis van context:

- **Verhogen** als er actief misbruik bekend is of het systeem publiek bereikbaar is.
- **Verlagen** als de kwetsbare functie niet wordt gebruikt of het systeem niet bereikbaar is voor een aanvaller (documenteer waarom).

## Uitzonderingsprocedure

Soms kan een patch niet binnen de termijn: vendor ondersteunt het niet, applicatie breekt, onderhoudsvenster is pas later.

1. De systeemeigenaar dient een uitzondering in met reden, risico en gewenste duur.
2. De security-verantwoordelijke beoordeelt en legt **compenserende maatregelen** vast (netwerksegmentatie, toegang beperken, extra monitoring, tijdelijke workaround of virtual patching door WAF).
3. De risico-eigenaar (management) accepteert het restrisico schriftelijk.
4. De uitzondering heeft een **einddatum** (bijvoorbeeld maximaal 90 dagen) en wordt in het register opgenomen (zie security-uitzondering-risicoacceptatie).
5. Op de einddatum volgt een herbeoordeling, niet een automatische verlenging.

## Noodpatch

Bij een kritieke kwetsbaarheid met actief misbruik geldt een versnelde route:

1. Beoordeel blootstelling: staat het systeem bereikbaar voor de aanvaller? Is de kwetsbare component aanwezig?
2. Pas indien mogelijk eerst een mitigatie toe (uitschakelen van de functie, firewallregel).
3. Test beknopt op een representatieve omgeving en maak een terugvalplan.
4. Voer het via een spoedwijziging (emergency change) uit en leg de beslissing vast.
5. Controleer achteraf met een scan of versiecontrole of de kwetsbaarheid echt weg is.

## Meten

| Maat | Doel |
| --- | --- |
| Percentage patches binnen SLA per ernst | 95 procent of hoger voor kritiek |
| Aantal openstaande uitzonderingen en gemiddelde ouderdom | Omlaag |
| Tijd tot patch na publicatie (mediaan) | Omlaag |
| Dekking: percentage systemen dat in het patch- of scansysteem staat | 100 procent |

## Veelgemaakte fouten

- Eén SLA voor alles zonder onderscheid in blootstelling.
- Alleen CVSS gebruiken terwijl actief misbruik een kleinere score kan hebben maar urgenter is.
- Uitzonderingen zonder einddatum.
- Patchen zonder verificatie, waardoor de kwetsbaarheid blijft staan.

## Controle achteraf

- De SLA is vastgesteld door de verantwoordelijke en bekend bij de beheerders.
- Voor elk systeem is een eigenaar en een onderhoudsvenster bekend.
- Naleving wordt maandelijks gerapporteerd.

> [!INFO] CVSS drukt technische ernst uit, niet het risico in jouw omgeving. Gebruik hem als ingang, combineer met misbruikinformatie en de context van het systeem.

---
id: leveranciersrisico-security-beoordeling-vragenlijst
title: Leveranciersrisico beoordelen: security-vragenlijst en afspraken
category: security
subcategory: Governance en beleid
description: Hoe je het beveiligingsrisico van een leverancier of SaaS-dienst beoordeelt: classificatie, vragenlijst, bewijsstukken, contractafspraken en periodieke herbeoordeling.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Governance, Leveranciersbeheer]
tags: [leveranciersrisico, third party risk, vendor risk, leveranciersbeoordeling, saas, verwerkersovereenkomst, due diligence, vragenlijst, iso 27001 certificaat, soc 2, pentest rapport, exit, subverwerkers, supply chain, toeleveringsketen]
wp: [P2-K2-W1]
related: [it-leveranciersbeoordeling-matrix, externe-leverancier-toegang-onboarding, leveranciers-exitstrategie-vendor-lock-in, privacy-by-design-checklist-nieuwe-systemen, cloud-shared-responsibility-model-praktijk, onderhoudscontract-leverancier-afspraken-checklist]
status: general
source: ENISA - algemene informatie over supply chain security (algemene uitleg, niet live gecontroleerd) | https://www.enisa.europa.eu | general | niet live gecontroleerd
---
## Doel

Leveranciers hebben toegang tot je gegevens of systemen, of hun product draait in je omgeving. Een zwakke leverancier is een zwakke schakel in jouw keten. Dit artikel geeft een beoordelingsmethode voor het beveiligingsrisico. Voor functionele vergelijking zie it-leveranciersbeoordeling-matrix.

## Wanneer gebruik je dit?

- Een afdeling wil een nieuwe SaaS-dienst of externe beheerpartij inschakelen.
- Je jaarlijkse herbeoordeling van bestaande leveranciers.
- Een leverancier meldt een incident.
- Een klant vraagt hoe jij je leveranciers beheert.

## Stap 1: classificeer de leverancier

| Klasse | Kenmerk | Voorbeeld | Diepte beoordeling |
| --- | --- | --- | --- |
| Hoog | Verwerkt gevoelige of grote hoeveelheden gegevens, of heeft beheerrechten of kritieke afhankelijkheid | Beheerpartij, HR-systeem, hostingprovider | Uitgebreide vragenlijst, bewijs, contractafspraken, jaarlijkse review |
| Middel | Verwerkt beperkt gegevens of is belangrijk maar vervangbaar | CRM, e-learningplatform | Standaard vragenlijst en certificaten |
| Laag | Geen gegevens of toegang, weinig impact | Kantoorartikelen | Basischeck |

## Stap 2: vragenlijst (kern)

| Onderwerp | Vragen |
| --- | --- |
| Governance | Heeft u een beveiligingsbeleid en een verantwoordelijke? Welke certificeringen of onafhankelijke rapporten (bijvoorbeeld ISO 27001, SOC 2) heeft u, en voor welke scope? |
| Toegang | Is MFA verplicht voor beheerders en medewerkers? Hoe regelt u toegang van uw personeel tot onze gegevens? |
| Gegevens | Waar worden de gegevens opgeslagen (land, regio)? Zijn ze versleuteld onderweg en opgeslagen? Wie zijn subverwerkers? |
| Incidenten | Hoe en binnen welke termijn meldt u beveiligingsincidenten en datalekken aan ons? |
| Continuïteit | Wat zijn uw back-up-, herstel- en beschikbaarheidsafspraken? Test u het herstel? |
| Kwetsbaarheden | Hoe vaak test u (pentest) en hoe gaat u om met patches en meldingen van kwetsbaarheden? |
| Personeel | Screening, training, geheimhouding? |
| Exit | Kunnen wij onze gegevens exporteren en hoe worden ze verwijderd na afloop? |

> [!LET OP] Een certificaat zegt iets over een scope en een datum. Vraag welke systemen onder het certificaat vallen en of dit jouw dienst omvat.

## Stap 3: contractafspraken

- Verwerkersovereenkomst bij persoonsgegevens, met subverwerkerslijst en doorgifte-afspraken.
- Meldtermijn voor incidenten (zodat jij je eigen meldplicht kunt halen).
- Recht op audit of inzage in auditrapporten.
- Beschikbaarheids- en herstelafspraken (SLA).
- Exit: teruglevering van gegevens in een bruikbaar formaat en aantoonbare verwijdering.
- Aansprakelijkheid en verzekering waar relevant.

## Stap 4: besluit en opvolging

1. Beoordeel de antwoorden en bewijs; leg openstaande punten vast als risico met eigenaar.
2. Bij onvoldoende antwoorden: eisen stellen, extra maatregelen nemen (versleuteling met eigen sleutels, beperkte gegevensset) of een andere leverancier kiezen.
3. Leg het besluit en de risico-acceptatie vast in een register.
4. Herbeoordeel jaarlijks en bij een incident of wijziging van de dienst.

## Voorbeeld: uitslag voor een nieuw HR-pakket

```text
Leverancier:        HR-Soft BV (klasse hoog)
Bewijs:             ISO 27001-certificaat (scope: SaaS-platform), pentestsamenvatting 2026
Bevindingen:        MFA voor eindgebruikers optioneel -> eis: verplicht stellen voor HR-rollen
                    Subverwerker buiten EER voor support -> afspraken over doorgifte vragen
Contract:           verwerkersovereenkomst, meldtermijn datalek 24 uur, exit met export in CSV
Besluit:            akkoord onder voorwaarden, herbeoordeling over 12 maanden
```

## Veelgemaakte fouten

- Alleen op prijs en functies kiezen en security pas aan het eind vragen.
- Vragenlijst opsturen zonder de antwoorden te beoordelen.
- Geen herbeoordeling na de start.
- Vergeten dat toegang van leveranciersmedewerkers tot jouw systemen ook beheerd moet worden (joiner-mover-leaver).

## Controle achteraf

- Er is een register met per leverancier klasse, bewijs, afspraken en reviewdatum.
- De beheerder van de relatie en een contactpersoon bij incidenten zijn bekend.

---
id: cloud-shared-responsibility-model-praktijk
title: Cloud shared responsibility: wie beveiligt wat bij IaaS, PaaS en SaaS
category: security
subcategory: Governance en beleid
description: Uitleg van het gedeelde-verantwoordelijkheidsmodel in de cloud, met een praktische tabel per dienstmodel en een checklist van wat jij altijd zelf moet regelen, zoals identiteit, configuratie, gegevens en back-ups.
kind: concept
platform: Cloud (Microsoft 365, Azure, AWS en andere)
difficulty: gemiddeld
tech: [Cloud, Governance]
tags: [shared responsibility, gedeelde verantwoordelijkheid, cloud, iaas, paas, saas, verantwoordelijkheidsmodel, cloudbeveiliging, configuratie, identiteit, back-up cloud, microsoft 365, azure, aws, misconfiguratie]
wp: [P2-K2-W1, B1-K1-W2]
related: [leveranciersrisico-security-beoordeling-vragenlijst, entra-conditional-access-concept, cloud-bestandsdeling-toegang-review, zero-trust-principes-praktisch-uitgelegd, data-classificatie-retentieplan, backup-testen-hersteltest-draaiboek]
status: general
source: Microsoft Learn - Shared responsibility in the cloud | https://learn.microsoft.com/en-us/azure/security/fundamentals/shared-responsibility | official | niet live gecontroleerd
---
## Doel

Bij cloud neemt de provider een deel van de beveiliging over, maar niet alles. Het misverstand "het staat in de cloud dus het is veilig" is een veelvoorkomende oorzaak van incidenten. Dit artikel laat zien wie waarvoor verantwoordelijk is en wat je altijd zelf moet regelen.

## Wanneer gebruik je dit?

- Je migreert naar een cloudoplossing of neemt een SaaS-dienst in gebruik.
- Een collega gaat ervan uit dat de provider back-ups en toegang voor je regelt.
- Je beoordeelt een cloudleverancier of schrijft een risicoanalyse.

## Verdeling per dienstmodel

| Onderdeel | On-premises | IaaS | PaaS | SaaS |
| --- | --- | --- | --- | --- |
| Fysieke beveiliging datacenter | Jij | Provider | Provider | Provider |
| Netwerkinfrastructuur provider | Jij | Provider | Provider | Provider |
| Virtualisatielaag | Jij | Provider | Provider | Provider |
| Besturingssysteem en patches | Jij | **Jij** | Provider | Provider |
| Runtime, middleware | Jij | **Jij** | Gedeeld, meestal provider | Provider |
| Applicatie en code | Jij | **Jij** | **Jij** | Provider |
| Configuratie en instellingen (toegang, delen, firewall) | Jij | **Jij** | **Jij** | **Jij** |
| Identiteiten en toegang | Jij | **Jij** | **Jij** | **Jij** |
| Gegevens en classificatie | Jij | **Jij** | **Jij** | **Jij** |
| Eindgebruikersapparaten | Jij | **Jij** | **Jij** | **Jij** |

De rijen "configuratie", "identiteit", "gegevens" en "apparaten" blijven bij elk model van jou. De exacte verdeling verschilt per provider en dienst; lees de documentatie van jouw dienst.

## Wat je altijd zelf moet regelen (checklist)

1. **Identiteit**: MFA, conditional access, beheerdersrollen beperkt, noodaccounts, offboarding.
2. **Configuratie**: openbaar gedeelde opslag, standaardinstellingen, externe delingsregels, logging aan.
3. **Gegevens**: classificatie, versleuteling waar mogelijk, bewaartermijnen, verwijdering.
4. **Back-up**: cloudproviders borgen beschikbaarheid van het platform, maar niet altijd herstel van per ongeluk verwijderde of door ransomware versleutelde gegevens. Controleer wat de dienst standaard biedt en test herstel.
5. **Logging en monitoring**: schakel auditlogs in, bewaar ze lang genoeg, laat verdachte activiteit melden.
6. **Apparaten**: beheerde of gecontroleerde apparaten, updates, schijfversleuteling.
7. **Leveranciersafspraken**: verwerkersovereenkomst, incidentmelding, exit.

## Voorbeeld: Microsoft 365 (SaaS) en een misverstand

Een organisatie denkt dat Microsoft 365 alle bestanden "voor altijd" bewaart. Een medewerker verwijdert per ongeluk een gedeelde map en na de herstelperiode van de prullenbak is de inhoud weg. De dienst werkt zoals bedoeld; het ontbrekende was een eigen back-upafspraak en retentieregel. De les: lees in de documentatie van de dienst welke herstelmogelijkheden bestaan en vul het gat op waar nodig.

## Typische oorzaken van cloudincidenten

| Oorzaak | Verantwoordelijkheid |
| --- | --- |
| Openbare opslagcontainer of deellink zonder beperking | Klant |
| Geen MFA op beheerdersaccount | Klant |
| Gelekte sleutel of token in code | Klant |
| Te ruime rechten (bijvoorbeeld "iedereen is eigenaar") | Klant |
| Storing in het datacenter van de provider | Provider, maar klant moet continuïteit regelen |

## Veelgemaakte fouten

- Het model alleen als juridisch begrip zien in plaats van als een taakverdeling in beheer.
- Aannemen dat standaardinstellingen veilig genoeg zijn voor jouw situatie.
- Geen eigenaar voor cloudconfiguratie, waardoor niemand de instellingen controleert.
- Auditlogs niet inschakelen of te kort bewaren.

## Controle achteraf

- Per clouddienst is vastgelegd wie waarvoor verantwoordelijk is en wie de eigenaar is.
- Identiteit, logging en back-up zijn aantoonbaar geregeld.
- Een periodieke configuratiecontrole (bijvoorbeeld kwartaal) is ingepland.

> [!INFO] Kijk naar de officiële documentatie van de provider voor de exacte verdeling per dienst; deze tabel is een generieke samenvatting.

---
id: zero-trust-principes-praktisch-uitgelegd
title: Zero trust: de principes praktisch uitgelegd voor een kleine of middelgrote organisatie
category: security
subcategory: Governance en beleid
description: Wat zero trust inhoudt (nooit vertrouwen, altijd verifiëren), de kernprincipes en een stapsgewijs groeipad met concrete maatregelen voor identiteit, apparaten, netwerk en gegevens.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Zero trust, Identiteit, Governance]
tags: [zero trust, never trust always verify, least privilege, assume breach, identiteit, apparaatcompliance, microsegmentatie, conditional access, continue verificatie, perimeter, vpn, beleid, groeipad, mkb]
wp: [P2-K2-W1]
related: [zero-trust-netwerksegmentatie-microsegmentatie, entra-conditional-access-concept, mfa-authenticatie, cia-triad-least-privilege, cloud-shared-responsibility-model-praktijk, need-to-know-scheiding-van-functies-toegang]
status: general
source: NIST SP 800-207 - Zero Trust Architecture (algemene uitleg, niet live gecontroleerd) | https://csrc.nist.gov/pubs/sp/800/207/final | general | niet live gecontroleerd
---
## Doel

Het traditionele model vertrouwt alles binnen het bedrijfsnetwerk. Zodra een aanvaller binnen is, beweegt hij vrij. Zero trust vertrouwt niets op basis van locatie en controleert elk toegangsverzoek. Dit artikel legt de principes uit en geeft een groeipad. De netwerkkant (segmentatie) staat in zero-trust-netwerksegmentatie-microsegmentatie.

## Wanneer gebruik je dit?

- Je organisatie werkt vanuit huis en met cloud, en het "kantoornetwerk als veilige zone" bestaat niet meer.
- Een leverancier of adviseur promoot "zero trust" en je wilt de kern begrijpen.
- Je maakt een securityroadmap.

## Kernprincipes

| Principe | Betekenis | Voorbeeld |
| --- | --- | --- |
| Verifieer expliciet | Gebruik alle beschikbare signalen: identiteit, apparaat, locatie, risico | Toegang tot mail alleen met MFA en een apparaat dat voldoet aan beleid |
| Least privilege | Minimale rechten, zo kort mogelijk | Tijdelijke beheerdersrechten in plaats van permanente |
| Ga uit van inbreuk (assume breach) | Ontwerp zo dat een compromittering beperkt blijft | Segmentatie, logging, snelle detectie |
| Verifieer continu | Niet eenmalig bij het inloggen | Hertoetsing bij verandering van risico |

## Zero trust is geen product

Het is een aanpak, geen doos die je koopt. Producten ondersteunen de principes, maar zonder goed identiteits- en apparaatbeheer bereik je niets.

## Groeipad in vijf stappen

| Stap | Maatregel | Waarom eerst |
| --- | --- | --- |
| 1. Identiteit | MFA overal, vooral voor beheerders en externe toegang; conditional access | De meeste aanvallen beginnen met gestolen inloggegevens |
| 2. Apparaten | Inventaris, beheer, versleuteling, updates, endpoint-bescherming; toegang vereist een gezond apparaat | Een slecht beveiligd apparaat ondermijnt elke identiteitsmaatregel |
| 3. Toegang | Rolgebaseerd, least privilege, regelmatige review, aparte beheeraccounts | Beperkt de schade bij een gestolen account |
| 4. Netwerk | Segmentatie, beperk laterale bewegingen, beheerverkeer apart, geen platte vlakke netwerken | Aanvaller komt niet overal bij |
| 5. Gegevens en monitoring | Classificatie, versleuteling, logging, detectie en respons | Zichtbaarheid en bescherming waar het erom gaat |

## Wat verandert er voor gebruikers?

- Meer verificatie op risicomomenten (nieuwe locatie, nieuw apparaat).
- Toegang tot interne apps via een identiteitsbewuste toegangslaag in plaats van "binnen de VPN is alles bereikbaar".
- Toegang alleen vanaf beheerde of gecontroleerde apparaten voor gevoelige gegevens.

## Voorbeeld: toegangsbeleid in woorden

```text
Regel 1: Alle gebruikers hebben MFA nodig voor alle cloudapplicaties.
Regel 2: Toegang tot de financiele applicatie vereist een door de organisatie beheerd apparaat.
Regel 3: Aanmeldingen vanuit landen waar wij niet werken worden geblokkeerd, tenzij een goedgekeurde uitzondering.
Regel 4: Beheerdersrechten zijn tijdelijk (maximaal 8 uur) en vereisen goedkeuring.
Regel 5: Aanmeldingen met hoog risico (ongebruikelijk gedrag) vragen extra verificatie of worden geblokkeerd.
```

## Veelgemaakte fouten

- "Zero trust" kopen zonder de basis (inventaris, identiteit, patching) op orde.
- Te grote stappen tegelijk, waardoor gebruikers omwegen zoeken.
- Eén keer instellen en niet evalueren.
- Noodaccounts vergeten, waardoor jezelf buitensluit bij een storing.

## Controle achteraf

- Je kunt per toepassing zeggen welke signalen meetellen voor toegang.
- MFA-dekking en apparaatcompliance worden gemeten.
- Er is een noodtoegangsprocedure die is getest.

> [!TIP] Begin met de identiteit en beheerders. Dat levert de grootste risicoreductie met de minste verstoring.

---
id: osint-basis-verdediging-eigen-organisatie
title: OSINT voor verdedigers: wat weet een aanvaller over je organisatie?
category: security
subcategory: Risico en bewustzijn
description: Hoe je met openbare bronnen (OSINT) onderzoekt welke informatie over je eigen organisatie en medewerkers te vinden is, wat dat voor aanvallers betekent en hoe je de zichtbare aanvalsoppervlakte beperkt, binnen wettelijke en ethische grenzen.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [OSINT, DNS, Awareness]
tags: [osint, open source intelligence, aanvalsoppervlak, attack surface, recon, reconnaissance, whois, dns, subdomeinen, certificaattransparantie, social media, medewerkersgegevens, datalekken, shadow it, verdediging, red team]
wp: [P2-K2-W1, B1-K1-W2]
related: [social-engineering-types-herkennen, ceo-fraude-bec-herkennen-voorkomen, emailbeveiliging-spf-dkim-dmarc, mitre-attack-concept-gebruik, kwetsbaarheden-scannen-nmap, pentest-versus-vulnerability-scan]
status: general
source: MITRE ATT&CK - Reconnaissance tactic (algemene uitleg, niet live gecontroleerd) | https://attack.mitre.org/tactics/TA0043/ | general | niet live gecontroleerd
---
## Doel

Aanvallers beginnen met verkenning in openbare bronnen. Als verdediger kijk je dezelfde kant op en kijkt wat zichtbaar is: domeinen, servers, medewerkers, documenten en gelekte gegevens. Wat je vindt, kun je verkleinen of beter beschermen. Doe dit alleen voor je eigen organisatie of met schriftelijke toestemming.

## Wanneer gebruik je dit?

- Je wilt de zichtbare aanvalsoppervlakte inventariseren (ook bekend als attack surface).
- Je bereidt awareness voor met echte voorbeelden van openbare informatie.
- Je zoekt vergeten of onbekende systemen (shadow IT).
- Je bereidt een pentest of red-teamopdracht voor.

## Wat zoek je?

| Categorie | Voorbeelden | Waarom relevant |
| --- | --- | --- |
| Domeinen en DNS | Eigen domeinen, vergeten subdomeinen, MX, SPF/DMARC-records | Misbruik van vergeten domeinen, mailspoofing |
| Publieke diensten | Webservers, VPN, RDP, beheerpagina's, API's, testomgevingen | Ingang voor aanvallen |
| Certificaten | Publieke certificaatregisters tonen welke hostnamen er zijn | Geeft inzicht in subdomeinen |
| Medewerkers | Namen, functies, e-mailpatronen via bedrijfswebsite en zakelijke netwerken | Doelwit voor spearphishing en CEO-fraude |
| Documenten | Metadata in PDF's en Office-bestanden (auteur, software, paden) | Geeft interne informatie weg |
| Code en configuratie | Publieke repositories met sleutels, wachtwoorden, interne namen | Directe toegang |
| Gelekte gegevens | Eerdere datalekken met zakelijke e-mailadressen | Hergebruik van wachtwoorden |

## Veilige, passieve methoden (lezen alleen)

Opzoeken van DNS-gegevens van het eigen domein:

```cmd safe
nslookup -type=MX contoso.example
nslookup -type=TXT contoso.example
```

Het TXT-record toont onder meer het SPF-beleid; DMARC staat meestal onder `_dmarc.contoso.example`:

```cmd safe
nslookup -type=TXT _dmarc.contoso.example
```

> [!LET OP] Actief scannen (poortscans, brute force op subdomeinen) van systemen die niet van jou zijn, is zonder toestemming mogelijk strafbaar. Beperk je tot passieve bronnen of tot eigen systemen met toestemming van de eigenaar.

## Aanpak

1. **Bepaal scope en toestemming**: eigen domeinen, eigen IP-ranges, eigen merknamen.
2. **Verzamel passief**: DNS-records, certificaatregisters, zoekmachines, bedrijfswebsite, openbare repositories, social media van de organisatie.
3. **Inventariseer** de bevindingen in een tabel: wat, waar, wie is eigenaar, is het bedoeld zichtbaar?
4. **Beoordeel**: wat helpt een aanvaller? Wat is onnodig zichtbaar?
5. **Verbeter**: vergeten systemen uitfaseren, DNS opruimen, MFA en patches op publieke diensten, metadata strippen uit documenten, medewerkers adviseren over wat ze delen.
6. **Herhaal** periodiek, bijvoorbeeld per kwartaal of na grote wijzigingen.

## Voorbeeld: bevindingentabel

```text
Bevinding                         | Eigenaar      | Risico | Actie
----------------------------------|---------------|--------|---------------------------------------
test.contoso.example bereikbaar   | Webteam       | Hoog   | Uitfaseren of achter VPN, deze week
PDF-brochures met auteursnaam     | Marketing     | Laag   | Metadata strippen in exportproces
E-mailpatroon voornaam.achternaam | n.v.t.        | Middel | Awareness voor financien en directie
DMARC op p=none                   | Mailbeheer    | Middel | Verhogen naar quarantine na meting
```

## Veelgemaakte fouten

- Zoeken in systemen van derden zonder toestemming.
- Alleen een momentopname maken; je aanvalsoppervlak verandert continu.
- Niet doorpakken: een lijst bevindingen zonder acties of eigenaren.
- Persoonsgegevens van medewerkers verzamelen en opslaan zonder noodzaak; houd het bij wat voor het beveiligingsdoel nodig is.

## Controle achteraf

- Er is een actueel overzicht van publiek zichtbare systemen met eigenaren.
- Onbedoeld zichtbare systemen zijn verwijderd of beschermd.
- Het resultaat is gebruikt in awareness en in de pentestscope.

---
id: meldpunten-cert-csirt-ncsc-algemeen
title: Meldpunten voor incidenten en kwetsbaarheden: wie meld je wat (algemeen overzicht)
category: security
subcategory: Incidentafhandeling
description: Overzicht van welke instanties en partijen je in Nederland meestal informeert bij een cyberincident of kwetsbaarheid (toezichthouder, politie, CSIRT/NCSC, verzekeraar, bank, klanten) en wat je daarvoor moet voorbereiden.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Incident response, Compliance]
tags: [meldpunt, ncsc, csirt, cert, datalek, autoriteit persoonsgegevens, politie aangifte, verzekeraar, cvd, coordinated vulnerability disclosure, meldplicht, nis2, sector csirt, melden incident, contactlijst]
wp: [P2-K2-W2]
related: [datalek-melden-ap-72-uur-procedure, incident-communicatieplan-sjabloon, incidentrespons-fasen, privacyincident-eerste-triage-escalatie, ioc-concept-verzamelen-delen, incident-ernstniveaus-prioriteitsmatrix]
status: unverified
source: NCSC (Nationaal Cyber Security Centrum) | https://www.ncsc.nl | general | niet live gecontroleerd
source: Autoriteit Persoonsgegevens | https://autoriteitpersoonsgegevens.nl | general | niet live gecontroleerd
---
## Doel

Bij een incident moet je weten wie je moet informeren, in welke volgorde en wat je dan nodig hebt. Dit artikel geeft een algemeen overzicht van typen meldpunten, zodat je vooraf een contactlijst kunt maken. Meldplichten, termijnen en loketten wijzigen; controleer altijd de actuele regels en contactgegevens.

> [!VERIFIEER] Dit artikel beschrijft typen meldpunten en algemene principes zonder specifieke formulieren, telefoonnummers of termijnen. Controleer de actuele meldplicht en het juiste loket voor jouw sector bij de officiële bron voor je meldt.

## Wanneer gebruik je dit?

- Je stelt het incidentplan of de contactlijst op.
- Je moet beoordelen of een incident gemeld moet worden.
- Je vraagt je af of je een kwetsbaarheid mag of moet melden.

## Overzicht van typen meldpunten

| Partij | Wanneer | Wat je meestal nodig hebt |
| --- | --- | --- |
| Toezichthouder persoonsgegevens (in Nederland de Autoriteit Persoonsgegevens) | Datalek met risico voor betrokkenen; termijn is 72 uur na kennisname, zie datalek-melden-ap-72-uur-procedure | Aard van het lek, aantallen, gevolgen, genomen maatregelen, contactpersoon (FG) |
| Betrokkenen (klanten, medewerkers) | Als het datalek waarschijnlijk een hoog risico voor hen oplevert | Duidelijke uitleg, wat is gebeurd, wat kunnen zij doen, contactpunt |
| Politie | Bij een strafbaar feit: aangifte bij hacking, afpersing, fraude, diefstal | Tijdlijn, bewijs, schade, contactgegevens |
| Nationale of sectorale CSIRT / NCSC | Voor organisaties met meldplicht (bijvoorbeeld vitale of essentiële sectoren) of vrijwillig voor advies en waarschuwingen | Beschrijving incident, getroffen systemen, indicatoren (IOC's) |
| Sectortoezichthouder | Bij sectorspecifieke regels (bijvoorbeeld financiële of zorgsector) | Volgens sectorregels |
| Verzekeraar | Cyberverzekering heeft vaak meldplicht en eigen responspartij | Polisnummer, korte beschrijving, afstemming vooraf over wie wat inschakelt |
| Bank | Bij betalingsfraude of gestolen betaalgegevens | Transactiegegevens, tijdstip |
| Leveranciers en partners | Als hun systemen of gegevens geraakt zijn | Contactpersoon incidentmeldingen uit het contract |
| Interne partijen | Directie, FG, juridisch, communicatie, HR | Zie incidentcommunicatieplan |

## Kwetsbaarheden: coordinated vulnerability disclosure (CVD)

- **Ontvang je een melding** van een externe onderzoeker: bevestig ontvangst, beoordeel, houd de melder op de hoogte, los het op en bedank. Heb een CVD-beleid met een meldadres op je website.
- **Vind je zelf een kwetsbaarheid in andermans product**: meld het bij de leverancier of via de door hen aangegeven route en, indien aanwezig, via de nationale CVD-route. Maak de kwetsbaarheid niet openbaar voordat de leverancier de kans had te herstellen en overleg een redelijke termijn.

> [!LET OP] Test geen systemen van anderen zonder toestemming. Een goede bedoeling is geen garantie tegen juridische gevolgen.

## Voorbereiden: contactlijst

```text
Contactlijst incidentmeldingen (jaarlijks controleren)
Functie                    | Naam / organisatie        | Bereikbaar via            | Wanneer bellen
---------------------------|---------------------------|---------------------------|--------------------------
Incidentmanager            | (naam)                    | mobiel + privenummer      | Altijd bij incident hoog
Functionaris gegevensb.    | (naam)                    | mobiel                    | Bij persoonsgegevens
Verzekeraar (cyber)        | (naam polis)              | 24/7-nummer uit polis     | Bij ernstig incident
Responspartij              | (bedrijf)                 | 24/7-nummer uit contract  | Bij ernstig incident
Juridisch adviseur         | (kantoor)                 | telefoon                  | Bij datalek of afpersing
Toezichthouder             | (loket)                   | via officiele website     | Volgens meldplicht
```

## Veelgemaakte fouten

- Pas tijdens het incident zoeken naar telefoonnummers.
- Niet weten of de organisatie meldplichtig is volgens sectorregels.
- Intern wachten op "zekerheid" terwijl een meldtermijn al loopt.
- Betaling of onderhandeling met aanvallers zonder verzekeraar, juridisch advies en politie te betrekken.

## Controle achteraf

- De contactlijst is actueel en bevat plaatsvervangers.
- Per type incident is bekend welke melding verplicht of aan te raden is, en wie die doet.
- Elke melding is met tijdstip vastgelegd in het incidentlogboek.

---
id: pentest-opdracht-rapport-lezen-opvolgen
title: Pentest laten uitvoeren: opdracht formuleren, rapport lezen en bevindingen opvolgen
category: security
subcategory: Kwetsbaarheidsbeheer
description: Praktische gids voor opdrachtgevers: scope en regels van een penetratietest vastleggen, het rapport lezen, bevindingen beoordelen en opvolgen met eigenaar, deadline en hertest.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Pentest, Governance, Kwetsbaarheidsbeheer]
tags: [pentest, penetratietest, opdracht, scope, rules of engagement, rapport, bevindingen, management summary, risico, hertest, remediation, black box, grey box, white box, opdrachtgever, testrapport]
wp: [P2-K2-W1, P2-K2-W2]
related: [pentest-versus-vulnerability-scan, kwetsbaarhedenbevindingen-opvolgen, vulnerability-management-cyclus, security-adviesrapport-sjabloon, osint-basis-verdediging-eigen-organisatie, cve-cvss-kwetsbaarheden-uitleg]
status: practice
source: OWASP - Web Security Testing Guide (algemene uitleg, niet live gecontroleerd) | https://owasp.org/www-project-web-security-testing-guide/ | general | niet live gecontroleerd
---
## Doel

Een pentest is alleen nuttig als de opdracht helder is en de uitkomsten worden opgevolgd. Dit artikel helpt je als opdrachtgever: wat leg je vooraf vast, hoe lees je het rapport, hoe zet je bevindingen om in acties. Het verschil met een kwetsbaarheidsscan staat in pentest-versus-vulnerability-scan.

## Wanneer gebruik je dit?

- Je laat een extern bedrijf een applicatie, netwerk of cloudomgeving testen.
- Een klant of auditor eist een jaarlijkse pentest.
- Je hebt een rapport ontvangen en weet niet hoe je het moet beoordelen.

## Opdracht en afspraken (vooraf)

| Onderdeel | Wat leg je vast |
| --- | --- |
| Doel | Wat wil je weten of aantonen (bijvoorbeeld nieuwe webapplicatie vóór livegang) |
| Scope | Welke systemen, URL's, IP-bereiken, applicaties en omgevingen (liefst test- of acceptatieomgeving); wat valt er expliciet buiten |
| Type test | Zonder voorkennis (black box), met beperkte kennis (grey box), met volledige kennis (white box); met of zonder inloggegevens |
| Rules of engagement | Toegestane technieken, verboden handelingen (bijvoorbeeld denial of service, social engineering), testtijden, wat te doen bij kritieke bevindingen |
| Toestemming | Schriftelijke autorisatie, ook van hostingpartijen of cloudproviders waar dat nodig is |
| Contactpersonen | Aanspreekpunt bij jou en bij de tester, noodnummer bij storingen |
| Gegevens | Omgang met gevonden persoonsgegevens, geheimhouding, bewaartermijn van testdata |
| Oplevering | Rapportformaat, management summary, bespreking, termijn, hertest inbegrepen of niet |

> [!WAARSCHUWING] Informeer je eigen SOC, serviceprovider en betrokken beheerders over testtijden en bronnen, zodat een test niet als echt incident wordt behandeld en omgekeerd. Zorg dat er een back-up of herstelmogelijkheid is voor een testomgeving.

## Het rapport lezen

1. **Management summary**: algemeen beeld, aantal bevindingen per ernst, belangrijkste risico's.
2. **Scope en methode**: wat is wel en niet getest? Wat is niet getest, is geen bewijs van veiligheid.
3. **Bevindingen**: per bevinding een titel, ernst, beschrijving, bewijs (reproductiestappen), impact en advies.
4. **Ernstclassificatie**: kijk of de ernst klopt voor jouw context. Een kritieke bevinding op een testsysteem zonder gegevens heeft ander risico dan op productie.
5. **Positieve bevindingen**: welke controles werkten, nuttig voor behoud.

## Bevindingen opvolgen

| Stap | Actie |
| --- | --- |
| 1. Valideren | Ontwikkelaar of beheerder reproduceert de bevinding; vals-positieven worden onderbouwd afgewezen |
| 2. Beoordelen | Combineer de ernst van de tester met de context in jouw organisatie (blootstelling, gegevens, bestaande maatregelen) |
| 3. Toewijzen | Elke bevinding krijgt een eigenaar en deadline (bijvoorbeeld kritiek 7 dagen, hoog 30, middel 90) |
| 4. Oplossen | Oplossing aan de oorzaak, niet alleen aan het symptoom; bij uitstel: compenserende maatregel en risicoacceptatie |
| 5. Hertesten | Laat de tester of een collega controleren dat de bevinding is opgelost |
| 6. Leren | Zijn dezelfde fouten ook elders te vinden? Neem lessen op in ontwikkel- en beheerprocessen |

## Voorbeeld: bevindingenregister

```text
ID   | Bevinding                                    | Ernst  | Eigenaar      | Deadline   | Status
-----|----------------------------------------------|--------|---------------|------------|-----------
P-01 | SQL-injectie in zoekfunctie klantportaal     | Kritiek| Dev-team      | 2026-11-10 | Opgelost, hertest gepland
P-02 | Beheerinterface bereikbaar vanaf internet    | Hoog   | Netwerkbeheer | 2026-11-30 | Bezig
P-03 | Ontbrekende security headers                 | Laag   | Dev-team      | 2027-01-31 | Open
P-04 | Verouderde TLS-versie op testserver          | Middel | Systeembeheer | 2026-12-15 | Risico geaccepteerd (testserver, geen data)
```

## Veelgemaakte fouten

- Scope te klein of te vaag, waardoor het rapport weinig zegt.
- Rapport in een la laten liggen zonder acties.
- Alleen symptomen oplossen, niet de onderliggende oorzaak.
- Geen hertest, waardoor de oplossing onbewezen blijft.
- Pentest alleen voor het certificaat doen zonder lessen te trekken.

## Controle achteraf

- Voor elke bevinding staan eigenaar, deadline en status vast.
- Kritieke en hoge bevindingen zijn opgelost en hertest, of er is een geaccepteerd risico met einddatum.
- De lessen zijn doorgevoerd in processen en bij nieuwe projecten.

---
id: security-adviesrapport-sjabloon
title: Security-adviesrapport schrijven: sjabloon en voorbeeld
category: security
subcategory: Governance en beleid
description: Sjabloon voor een helder security-adviesrapport voor het management of een klant: aanleiding, scope, bevindingen met risico, aanbevelingen met prioriteit, kosten en vervolgstappen.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Rapportage, Governance]
tags: [adviesrapport, security rapport, sjabloon, template, rapportage, management summary, aanbevelingen, prioritering, risico, bevindingen, advies, klantadvies, onderzoeksrapport, audit rapport, beveiligingsadvies]
wp: [P2-K2-W1, P2-K2-W2]
related: [risicoanalyse-uitgewerkt-assetwaarde-dreiging-maatregel, pentest-opdracht-rapport-lezen-opvolgen, security-kpis-meten-dashboard, security-checklist-werkplek-server-netwerk, kwetsbaarhedenbevindingen-opvolgen, security-uitzondering-risicoacceptatie]
status: practice
source: NIST - algemene richtlijnen voor risicobeoordeling (algemene uitleg, niet live gecontroleerd) | https://csrc.nist.gov/ | general | niet live gecontroleerd
---
## Doel

Een adviesrapport helpt de lezer een besluit te nemen. Het moet kort genoeg zijn om gelezen te worden en concreet genoeg om op te handelen. Dit sjabloon geeft de opbouw en een uitgewerkt voorbeeld.

## Wanneer gebruik je dit?

- Je rapporteert over een beveiligingsonderzoek, risicoanalyse of audit.
- Je adviseert een klant of directie over beveiligingsmaatregelen.
- Je schrijft een opdracht voor een school- of werkopdracht.

## Opbouw

| Onderdeel | Inhoud | Lengte |
| --- | --- | --- |
| 1. Management summary | Conclusie, belangrijkste risico's, gevraagde besluiten (leesbaar zonder techniek) | Maximaal 1 pagina |
| 2. Aanleiding en doel | Waarom dit onderzoek, welke vraag moet beantwoord worden | Een paar zinnen |
| 3. Scope en aanpak | Wat is onderzocht en wat niet, methode, periode, bronnen | Korte alinea |
| 4. Bevindingen | Per bevinding: wat, bewijs, risico (kans en impact), betrokken systemen | Tabel of korte secties |
| 5. Aanbevelingen | Per bevinding een concrete actie, prioriteit, inspanning en kosten (indicatie), eigenaar | Tabel |
| 6. Planning en vervolgstappen | Wat eerst, wat later, besluitpunten | Korte lijst |
| 7. Bijlagen | Technische details, uitvoer, checklists, begrippenlijst | Naar behoefte |

## Schrijfregels

1. **Begin met de conclusie.** De lezer heeft weinig tijd.
2. **Eén bevinding, één aanbeveling.** Houd ze herkenbaar gekoppeld met een nummer.
3. **Onderbouw met feiten** (wat zag je, waar, wanneer) en scheid die van interpretatie.
4. **Geef risico in gewone taal**: wat kan er gebeuren, hoe waarschijnlijk, wat is de impact voor het bedrijf.
5. **Prioriteer**: maak onderscheid tussen "nu doen", "binnen drie maanden" en "later".
6. **Wees eerlijk over onzekerheid**: schrijf wat je niet hebt kunnen onderzoeken.
7. **Vermijd jargon** in het hoofdstuk voor het management.

## Voorbeeld: kort uittreksel

```text
SECURITY-ADVIESRAPPORT - Contoso BV, kantoor- en thuiswerkomgeving
Datum: 2026-11-05 | Auteur: A. Janssen | Versie: 1.0

1. MANAGEMENT SUMMARY
De basisbeveiliging is redelijk, maar drie punten verhogen het risico op een ransomware-incident aanzienlijk:
(1) back-ups zijn niet onveranderbaar en hersteltests ontbreken, (2) beheerders gebruiken dezelfde account voor beheer en
dagelijks werk, (3) externe toegang via RDP is bereikbaar vanaf internet.
Gevraagd besluit: akkoord op de aanbevelingen 1 t/m 3 (indicatie EUR 9.000 eenmalig, 2 dagen per maand beheerinspanning).

4. BEVINDINGEN (selectie)
B1  Back-ups op dezelfde omgeving, geen hersteltest sinds 2025.   Risico: hoog  (kans middel, impact hoog)
B2  Beheerders werken met domeinadmin-account op werkplek.          Risico: hoog
B3  RDP naar de bestandsserver direct bereikbaar via internet.       Risico: kritiek

5. AANBEVELINGEN
A3  RDP sluiten, toegang alleen via VPN met MFA.      Prioriteit: nu (deze week)    Inspanning: 1 dag    Eigenaar: netwerkbeheer
A2  Aparte beheeraccounts, geen beheer vanaf werkplek. Prioriteit: binnen 3 maanden  Inspanning: 5 dagen   Eigenaar: systeembeheer
A1  Immutable of offline back-up + halfjaarlijkse hersteltest. Prioriteit: binnen 2 maanden Inspanning: 3 dagen Eigenaar: IT-manager

Beperking: de testomgeving en de cloudapplicaties zijn niet onderzocht (buiten scope).
```

Het voorbeeld is fictief en bedoeld als illustratie.

## Checklist voor oplevering

- Kan de directie in een minuut zien wat er mis is en wat er van haar gevraagd wordt?
- Heeft elke bevinding een aanbeveling met eigenaar en prioriteit?
- Is duidelijk wat niet is onderzocht?
- Zijn vertrouwelijke gegevens (wachtwoorden, persoonsgegevens) niet in het rapport opgenomen?
- Is het rapport als vertrouwelijk gemarkeerd en gedeeld met de juiste personen?

## Veelgemaakte fouten

- Een lijst met technische bevindingen zonder samenvatting of prioriteit.
- Alles "kritiek" noemen, waardoor niets nog opvalt.
- Aanbevelingen zonder eigenaar, kosten of tijdspad.
- Wachtwoorden of gevoelige screenshots in het rapport opnemen.

## Controle achteraf

- Het management heeft besloten en de acties staan in het actieregister (zie lessons-learned-register-incidenten voor een voorbeeld van opzet).
- Na een afgesproken periode volgt een voortgangscontrole.

---
id: security-checklist-werkplek-server-netwerk
title: Security-checklist per laag: werkplek, server en netwerk
category: security
subcategory: Hardening
description: Compacte controlelijsten voor de basisbeveiliging van werkplekken, servers en netwerk, bedoeld als periodieke beheercheck of oplevering, met per punt een vraag en het beoogde antwoord.
kind: template
platform: Windows, Linux en netwerkapparatuur
difficulty: gemiddeld
tech: [Hardening, Checklist, Governance]
tags: [security checklist, baseline, werkplek, server, netwerk, basismaatregelen, hardening, controlelijst, periodieke controle, oplevering, mfa, patch, back-up, firewall, segmentatie, logging, beheercheck]
wp: [P2-K2-W1, P2-K2-W2]
related: [hardening-checklist-windows-linux, cis-benchmarks-security-baselines, security-awareness-checklist, patch-sla-tabel-ernst-uitzonderingen, zero-trust-principes-praktisch-uitgelegd, back-ups-beschermen-tegen-ransomware]
status: practice
source: CIS Controls - overzicht van basismaatregelen (algemene uitleg, niet live gecontroleerd) | https://www.cisecurity.org/controls | general | niet live gecontroleerd
---
## Doel

Drie compacte lijsten voor een snelle controle of oplevering. Ze vervangen geen volledige baseline (zie cis-benchmarks-security-baselines en hardening-checklist-windows-linux), maar helpen de belangrijkste zaken niet te vergeten. Beantwoord elke vraag met ja, nee of onbekend; "onbekend" telt als "nee" tot het bewezen is.

## Wanneer gebruik je dit?

- Bij oplevering van een nieuwe werkplek-image, server of netwerkdeel.
- Bij een kwartaal- of jaarlijkse controle.
- Als eerste inventarisatie bij een nieuwe klant of nieuwe collega.

## Checklist werkplek

| Nr | Vraag | Gewenst |
| --- | --- | --- |
| W1 | Is de schijf versleuteld (bijvoorbeeld BitLocker) en is de herstelsleutel veilig opgeslagen? | Ja |
| W2 | Staan updates (OS, browser, Office) automatisch aan en worden achterstanden gerapporteerd? | Ja |
| W3 | Is endpoint-bescherming (antivirus of EDR) actief, bijgewerkt en gemonitord? | Ja |
| W4 | Is de standaardgebruiker geen lokale beheerder? | Ja |
| W5 | Is de firewall van het besturingssysteem aan? | Ja |
| W6 | Is schermvergrendeling na inactiviteit ingesteld? | Ja |
| W7 | Is MFA actief voor alle accounts die op deze werkplek worden gebruikt? | Ja |
| W8 | Is USB-opslag beperkt of gecontroleerd? | Ja, volgens beleid |
| W9 | Is het apparaat ingeschreven in beheer (MDM/Intune/inventaris)? | Ja |
| W10 | Zijn het lokale beheerderswachtwoord uniek per apparaat (bijvoorbeeld LAPS) en is er geen gedeeld wachtwoord? | Ja |

## Checklist server

| Nr | Vraag | Gewenst |
| --- | --- | --- |
| S1 | Heeft de server een eigenaar, doel en documentatie en staat hij in de CMDB? | Ja |
| S2 | Voldoet het besturingssysteem aan de basisbaseline en draaien alleen noodzakelijke rollen en services? | Ja |
| S3 | Zijn patches binnen de afgesproken SLA geïnstalleerd en zo niet, is er een uitzondering? | Ja |
| S4 | Beheer via aparte beheeraccounts met MFA, niet via gedeelde of standaardaccounts? | Ja |
| S5 | Is RDP/SSH alleen bereikbaar vanuit een beheernetwerk of via een beveiligde toegang? | Ja |
| S6 | Is de back-up actief, versleuteld, offline of immutable en is herstel recent getest? | Ja |
| S7 | Worden logs naar een centrale logbron gestuurd en bewaard volgens het beleid? | Ja |
| S8 | Is endpoint-/serverbescherming actief en gemonitord? | Ja |
| S9 | Zijn serviceaccounts beperkt in rechten, met eigenaar en wachtwoordrotatie? | Ja |
| S10 | Is ongebruikte software verwijderd en zijn standaardwachtwoorden gewijzigd? | Ja |

## Checklist netwerk

| Nr | Vraag | Gewenst |
| --- | --- | --- |
| N1 | Is er een actueel netwerkoverzicht (tekening, IP-plan, VLAN's)? | Ja |
| N2 | Zijn gast-, werkplek-, server-, beheer- en IoT-netwerken gescheiden met firewallregels tussen de zones? | Ja |
| N3 | Staat er van buiten geen beheerinterface of onnodige poort open? | Ja |
| N4 | Is wifi beveiligd met WPA2 of WPA3 (zakelijk met individuele authenticatie waar mogelijk) en is het gastnetwerk gescheiden? | Ja |
| N5 | Worden firmware en configuratie van netwerkapparatuur bijgehouden en wordt de configuratie back-up gemaakt? | Ja |
| N6 | Zijn standaardwachtwoorden gewijzigd en beheerprotocollen veilig (SSH in plaats van Telnet, HTTPS) ingesteld? | Ja |
| N7 | Wordt netwerkapparatuur gelogd naar centraal beheer met correcte tijdsynchronisatie (NTP)? | Ja |
| N8 | Zijn ongebruikte switchpoorten uitgeschakeld of in een beperkt VLAN gezet? | Ja |
| N9 | Wordt DNS- en e-mailbeveiliging (SPF, DKIM, DMARC) beheerd? | Ja |
| N10 | Is er monitoring op bandbreedte, storingen en afwijkend verkeer? | Ja |

## Voorbeeld: invulling en actielijst

```text
Controle werkplekken kantoor Rotterdam, 2026-11-02
W1 ja | W2 ja | W3 ja | W4 nee (12 gebruikers zijn lokale beheerder) | W5 ja | W6 ja
W7 ja | W8 onbekend | W9 ja | W10 nee (LAPS niet uitgerold)

Acties:
- W4: lokale beheerrechten intrekken per afdeling, uitzonderingen via aanvraag (eigenaar: servicedesk, 2026-12-15)
- W8: USB-beleid nagaan en vastleggen (eigenaar: security, 2026-11-15)
- W10: LAPS uitrollen (eigenaar: systeembeheer, 2027-01-31)
```

## Veelgemaakte fouten

- De lijst invullen "op gevoel" zonder te meten of te controleren.
- Alleen de ja-antwoorden tellen en de "onbekend" negeren.
- Bevindingen niet omzetten in acties met eigenaar.
- Lijst nooit actualiseren terwijl dreigingen en systemen veranderen.

## Controle achteraf

- Elke "nee" heeft een actie met eigenaar en einddatum of een vastgelegd geaccepteerd risico.
- De lijst is bewaard en wordt over een afgesproken periode herhaald.

---
id: tabletop-scenarios-drie-uitgewerkt
title: Tabletop-scenario's: drie uitgewerkte oefeningen met vragen en verwachte antwoorden
category: security
subcategory: Incidentafhandeling
description: Drie kant-en-klare tabletop-scenario's (phishing met accountovername, ransomware op een fileserver, gelekt klantbestand) met injecties per fase, discussievragen en wat een goed antwoord bevat.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Incident response, Oefening]
tags: [tabletop, oefening, scenario, incident response oefening, phishing, ransomware, datalek, injects, discussievragen, crisisteam, draaiboek, evaluatie, tafeloefening, simulatie incident]
wp: [P2-K2-W2, P2-K2-W1]
related: [incidentrespons-tabletop-oefening, incidentrespons-fasen, datalek-melden-ap-72-uur-procedure, gecompromitteerd-account-afhandelen, ransomware-herstelplan-opstellen-paraatheid, lessons-learned-register-incidenten, incident-communicatieplan-sjabloon]
status: practice
source: NCSC - algemene informatie over oefenen met crisis en incidenten (algemene uitleg, niet live gecontroleerd) | https://www.ncsc.nl | general | niet live gecontroleerd
---
## Doel

Dit artikel levert drie uitgewerkte scenario's voor een tabletop-oefening. De voorbereiding, rollen en evaluatie staan in incidentrespons-tabletop-oefening; hier vind je de inhoud: de verhaallijn, de injecties (nieuwe informatie per ronde) en de verwachte antwoorden. Alle namen en organisaties zijn fictief.

## Wanneer gebruik je dit?

- Je organiseert een oefening van 60 tot 90 minuten met IT, management en communicatie.
- Je wilt bepaalde procedures toetsen (melden, isoleren, communiceren).
- Je zoekt snelle voorbeelden voor een training of opdracht.

## Gebruiksaanwijzing

1. Kies een scenario en een facilitator die de injecties voorleest.
2. Laat het team per ronde bespreken: wat doen we, wie doet het, wat hebben we nodig?
3. Noteer de beslissingen en de knelpunten, niet de "juiste" antwoorden alleen.
4. Sluit af met de evaluatie en neem acties op in het lessons-learned-register.

## Scenario 1: phishing met accountovername (Finance)

| Ronde | Inject | Discussievragen | Goed antwoord bevat |
| --- | --- | --- | --- |
| 1 (09:00) | Een medewerker financiën meldt dat hij op een link in een mail heeft geklikt en zijn inloggegevens heeft ingevuld op een Microsoft-achtige pagina. | Wat doen we eerst? Is dit een incident? | Account direct beveiligen: wachtwoord reset, sessies intrekken, MFA-methoden controleren; incident registreren |
| 2 (09:30) | Uit de logs blijkt dat om 08:40 een aanmelding vanuit het buitenland is geweest en een inboxregel is aangemaakt die mail doorstuurt. | Hoe breed is het? Wat controleren we? | Inboxregels verwijderen, verzonden mails en aanmeldingen onderzoeken, andere ontvangers van dezelfde mail zoeken en verwijderen |
| 3 (10:15) | Een leverancier belt: hij heeft een factuur met een nieuw IBAN ontvangen van de mail van de medewerker. | Wat betekent dit? Wie informeren we? | BEC-risico: betaalproces blokkeren, bank bellen, leverancier waarschuwen, mogelijke aangifte, directie informeren |
| 4 (11:00) | Bij de mailbox van de medewerker zaten ook klantbestanden met persoonsgegevens. | Moeten we melden? | Datalekbeoordeling door FG; termijn van 72 uur loopt vanaf kennisname; documenteren |

## Scenario 2: ransomware op de bestandsserver

| Ronde | Inject | Discussievragen | Goed antwoord bevat |
| --- | --- | --- | --- |
| 1 (08:15) | Meerdere medewerkers melden dat bestanden niet openen en de extensie is gewijzigd; een tekstbestand met een eis staat in elke map. | Wat is de eerste actie? Wie beslist? | Incidentmanager aanwijzen, verbindingen van getroffen systemen verbreken volgens plan, back-up beschermen |
| 2 (08:45) | Het team ziet dat ook de back-upserver bereikbaar was met hetzelfde beheerderswachtwoord. | Wat nu? | Back-upomgeving isoleren, beheeraccounts resetten, controleren op versleutelde of verwijderde back-ups, offline kopie opzoeken |
| 3 (09:30) | De directie vraagt hoe lang het duurt en of er losgeld betaald moet worden. | Wat zeggen we? | Eerlijk over onzekerheid; RTO's uit het herstelplan; besluitkader losgeld; externe responspartij en verzekeraar inschakelen |
| 4 (10:30) | De journalist van een regionale krant belt. | Wie praat? Wat zeggen we? | Eén woordvoerder, vooraf afgestemde korte verklaring, geen speculatie, zie communicatieplan |
| 5 (13:00) | Er blijken ook gegevens te zijn gekopieerd; de aanvaller dreigt met publicatie. | Welke verplichtingen volgen? | Datalekbeoordeling en melding, informeren betrokkenen waar nodig, politie |

## Scenario 3: gelekt klantbestand door verkeerde deling

| Ronde | Inject | Discussievragen | Goed antwoord bevat |
| --- | --- | --- | --- |
| 1 (14:00) | Een klant meldt dat hij via een openbare link de offerte en gegevens van andere klanten kan zien. | Hoe controleren we dit? | Melding registreren, link direct ontoegankelijk maken, bevestigen via beheer |
| 2 (14:20) | Uit de deellogs blijkt dat de link drie weken geleden is aangemaakt en 120 keer is geopend, ook vanuit onbekende IP-adressen. | Is dit een datalek? | Ja, mogelijk: onbevoegde toegang; omvang en aard bepalen, FG betrekken |
| 3 (15:00) | In het bestand staan 450 klanten met naam, adres, telefoon en afgesproken kortingen. | Moeten we melden aan de toezichthouder en aan de klanten? | Risicoafweging; melden binnen 72 uur na kennisname als er risico is; betrokkenen informeren bij hoog risico; reden vastleggen |
| 4 (16:00) | Een collega blijkt de link bewust breed gedeeld te hebben "voor het gemak". | Hoe gaan we hiermee om? | Geen schuldvraag in het incidentteam; HR volgt eigen proces; maatregelen: standaard besloten delen, verlooptijd van links, awareness |

## Evaluatievragen na elke oefening

- Wisten alle rollen wat van hen verwacht werd?
- Waren contactgegevens en procedures beschikbaar en actueel?
- Welke beslissing kostte de meeste tijd en waarom?
- Welke drie verbeteracties nemen we, met eigenaar en datum?

## Veelgemaakte fouten

- De facilitator geeft de oplossing weg in plaats van het team te laten nadenken.
- Oefenen zonder management, waardoor de beslissingen ontbreken.
- Geen vervolgacties vastleggen.
- Oefenen met een perfect team; laat ook plaatsvervangers meedoen.

## Controle achteraf

- Er is een verslag met beslissingen, knelpunten en acties.
- De acties staan in het register en worden opgevolgd.
- De oefening wordt jaarlijks herhaald met een ander scenario.
