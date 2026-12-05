---
id: topdesk-meldingen-registreren-eerste-tweedelijn
title: TOPdesk: meldingen registreren, prioriteren en doorzetten naar de 2e lijn
category: servicedesk
subcategory: TOPdesk en servicedesk
description: Praktische werkwijze voor het registreren, categoriseren, prioriteren (impact × urgentie) en overdragen van meldingen (Calls) van de 1e lijn naar de 2e lijn in TOPdesk.
kind: procedure
platform: TOPdesk (SaaS / on-premises)
difficulty: beginner
tech: [TOPdesk, ITIL, Servicedesk, ITSM]
tags: [topdesk, melding, meldingen, call, call management, incidentbeheer, registreren, categoriseren, prioriteren, impact, urgentie, prioriteit, behandelaargroep, eerste lijn, tweedelijn, escalatie, overdracht, deelmelding, hoofdmelding, voortgangsveld, actiespoor, aanmelder, terugkoppeling, ticket]
wp: [B1-K1-W1, B1-K1-W2]
related: [intake-checklist-meldingen, prioriteit-impact-urgentie-matrix, ticketkwaliteit-escalatiematrix, oplossing-documenteren-escaleren, topdesk-sla-statussen-doorlooptijd-bewaken, itil-incident-probleem-wijziging]
status: practice
errorcodes: []
source: TOPdesk-documentatie en kennisbank | https://www.topdesk.com/nl/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Een goed geregistreerde melding in TOPdesk voorkomt onnodig heen-en-weer mailen, verkort de oplostijd en zorgt ervoor dat collega's in de 1e en 2e lijn direct kunnen doorpakken. In dit artikel lees je hoe je een melding (Call) volledig vastlegt, juist categoriseert en prioriteert, kiest tussen een enkele melding of deelmeldingen, en netjes overdraagt naar een 2e-lijns behandelaargroep.

> [!VERIFIEER] Elke organisatie richt TOPdesk (SaaS of on-premises) deels eigen in. Exacte veldnamen, verplichte velden, categorieën, meldingssoorten, behandelaargroepen en menupaden kunnen in jouw omgeving afwijken; controleer deze altijd tegen de eigen servicedesk-werkinstructie.

## Stap 1: Melding volledig registreren

Registreer elke verstoring of vraag direct tijdens of vlak na het contact (telefoon, balie, chat of e-mail). Let bij het aanmaken van de meldingkaart op de kernvelden die later ook voor rapportages en SLA-sturing worden gebruikt.

| Onderdeel op de meldingkaart | Waar let je op? | Goed voorbeeld | Slecht voorbeeld |
|---|---|---|---|
| **Aanmelder en bereikbaarheid** | Controleer naam, afdeling, vestiging en een actief telefoonnummer of werkpleklocatie (zeker als iemand voor een collega belt). | Melder: S. Bakker (Zorg, locatie Noord), bereikbaar op 06-xxxx tot 16:00 | Alleen achternaam zonder terugbelnummer |
| **Meldingssoort** | Onderscheid storing (**Incident**), standaardaanvraag (**Verzoek / Service Request**) en **Informatievraag**. | Incident (storing) | Alles op standaardtype laten staan |
| **Categorie en subcategorie** | Kies zo specifiek mogelijk; dit stuurt vaak rapportages, SLA's en suggesties voor kennisitems. | Werkplek > E-mail / Outlook | Overig > Algemeen |
| **Gekoppeld object / asset** | Koppel de betreffende laptop, printer, werkplek of applicatie uit Asset Management (CMDB). | `LT-2024-0318` (HP EliteBook) | Leeg laten terwijl serienummer bekend is |
| **Korte omschrijving (titel)** | Scanbare samenvatting in één regel: `[Applicatie/Apparaat] - [concreet symptoom]`. | Outlook start niet op - foutmelding OST-bestand beschadigd | Help!! Mail doet het niet |
| **Uitgebreide omschrijving** | Feitelijke klacht, exacte foutmelding, startmoment, aantal getroffen gebruikers en eerste indruk. | Sinds 08:30 na Windows-update; foutmelding: "Kan map niet openen..." | Gebruiker belde dat Outlook raar doet |

> [!TIP] Vermeld in de aanmelding altijd of iemand **namens een ander** belt (bijvoorbeeld een secretaresse of teamleider) en noteer met wie de behandelaar inhoudelijk contact moet opnemen voor testen of overname op afstand.

### Aandachtspunten per binnenkomstkanaal

Meldingen komen op verschillende manieren in TOPdesk terecht. Elk kanaal vraagt een eigen snelle controle bij de registratie:

| Kanaal | Typisch risico | Directe actie bij registratie |
|---|---|---|
| **Telefoon** | Te weinig tijd om tijdens het gesprek volledig te typen | Noteer kernwoorden live en werk direct na ophangen foutmelding, asset en stappen netjes uit |
| **E-mailimport** | Algemene standaardcategorie, onduidelijke onderwerpregel ("Vraagje") of ontbrekend asset | Pas de korte omschrijving, meldingssoort, categorie en het gekoppelde asset direct aan |
| **Selfserviceportaal (SSP)** | Gebruiker kiest soms een verkeerde tegel of vult korte antwoorden in | Controleer of het echt een incident of een standaardverzoek is en vul eventuele ontbrekende context aan |
| **Balie of chat (bijv. Teams)** | "Even snel tussendoor" opgelost zonder registratie | Registreer de melding alsnog (ook bij directe oplossing), anders mist het incident in de historie en rapportages |

## Stap 2: Prioriteren met impact en urgentie

In TOPdesk wordt de prioriteit doorgaans afgeleid uit een combinatie van **impact** (hoeveel mensen of kritieke processen worden geraakt) en **urgentie** (hoe snel is herstel nodig en bestaat er een workaround?). Door beide velden eerlijk in te vullen, berekent TOPdesk meestal automatisch de prioriteit en de bijbehorende streeftijd volgens de SLA.

| Situatie op de servicedesk | Impact | Urgentie | Typisch gevolg |
|---|---|---|---|
| Eén medewerker kan niet printen, maar kan uitwijken naar een printer op dezelfde gang | Laag | Laag | Lage prioriteit (workaround aanwezig) |
| Eén medewerker kan helemaal niet inloggen op de laptop en kan niet werken | Laag (één persoon) | Hoog | Gemiddelde tot hoge prioriteit (afhankelijk van afspraken) |
| Een hele afdeling kan geen toegang krijgen tot de gedeelde schijf tijdens een deadline | Gemiddeld | Hoog | Hoge prioriteit, snelle escalatie naar 2e lijn |
| Kernapplicatie of telefonie ligt er voor de hele organisatie uit | Hoog | Hoog | Kritieke prioriteit / mogelijk Major Incident-procedure |

Komt een gebruiker met het verzoek om "dit met spoed op P1 te zetten", blijf dan vriendelijk maar objectief. Leg kort uit hoe de organisatie prioriteit bepaalt en noteer eventuele harde deadlines feitelijk in de melding, zonder de matrix willekeurig te overrulen.

## Stap 3: Zelf oplossen of doorzetten naar de 2e lijn

Controleer eerst of de melding binnen de afspraken van de 1e lijn valt (raadpleeg kennisitems en bekende fouten). Lukt het niet binnen de afgesproken 1e-lijnstijd of zijn er rechten/specialistische toegang nodig (zoals server-, netwerk- of applicatiebeheer), dan zet je de melding functioneel door naar de juiste **behandelaargroep** in de 2e lijn.

### Beslishulp: 1e lijn houden of doorzetten?

| Situatie | Actie | Toelichting |
|---|---|---|
| Bekend probleem met vastgelegde 1e-lijns workaround of kennisitem | **Zelf oplossen in 1e lijn** | Snel herstel voor de gebruiker; verhoogt First-Time Fix |
| Benodigde rechten ontbreken (bijv. firewall, serverconfiguratie, applicatiebeheer) | **Direct doorzetten met intake** | Verzamel wel eerst foutmelding, gebruiker, asset en basischecks voordat je overdraagt |
| Complex onderzoek loopt vast voorbij de afgesproken 1e-lijns tijd (bijv. 15–20 min) | **Doorzetten naar 2e lijn** | Voorkom dat de SLA-tijd opraakt; documenteer exact wat je al hebt uitgesloten |
| Meerdere meldingen over hetzelfde systeem in korte tijd | **Direct signaleren / escaleren** | Mogelijk beginnend groot incident; overleg met coördinator of 2e lijn |

### Enkele melding versus deelmeldingen

In TOPdesk kun je doorgaans werken met een **enkele melding** of met een **hoofdmelding met deelmeldingen**. De juiste keuze voorkomt dat een ticket zoekraakt tussen teams:

| Situatie | Keuze in TOPdesk | Waarom? |
|---|---|---|
| Eén duidelijke storing of vraag voor één 2e-lijns team (bijv. switchpoort activeren door Netwerkbeheer) | **Enkele melding** doorzetten naar de behandelaargroep | Eenvoudig, direct eigenaarschap bij het uitvoerende team en geen extra administratie |
| Meerdere teams moeten apart werk leveren voor één verzoek (bijv. nieuwe werkplek: Servicedesk geeft laptop uit, Applicatiebeheer maakt rechten aan, Facilitair regelt toegangspas) | **Hoofdmelding met deelmeldingen** | Elk team ziet alleen zijn eigen taak in de werklijst, terwijl de 1e lijn of coördinator op de hoofdmelding het totale overzicht voor de aanmelder bewaakt |
| De 2e lijn moet een deelonderzoek doen terwijl de 1e lijn het klantcontact en de eindcontrole blijft beheren | **Deelmelding** (als de organisatie dit zo heeft ingericht) | Duidelijke scheiding tussen klantcommunicatie op de hoofdmelding en technisch deelwerk |

> [!LET OP] Wijs een melding bij doorzetten in principe toe aan een **behandelaargroep** en niet direct op naam van één specifieke 2e-lijns collega, tenzij dit expliciet is afgesproken. Als die ene collega ziek of op vakantie is, blijft de melding anders onopgemerkt liggen.

### Voortgangsveld en zichtbaarheid voor de aanmelder

Het voortgangsveld (actiespoor / actieveld) van een melding is het logboek van alles wat er is onderzocht en gecommuniceerd. Let bij elke aantekening scherp op de **zichtbaarheid**:

- **Intern (alleen zichtbaar voor behandelaars)**: technische bevindingen, IP-adressen, servernamen, logfragmenten, overdrachtsnotities voor de 2e lijn en interne afstemming.
- **Extern (zichtbaar voor aanmelder / SSP / e-mail)**: korte, begrijpelijke updates in gewone taal zonder vakjargon of interne discussies ("Wij hebben dit overgedragen aan team Werkplekbeheer...").

## Praktijksjabloon: overdracht 1e naar 2e lijn

Gebruik onderstaand sjabloon als interne notitie in het voortgangsveld voordat je de behandelaargroep wijzigt naar de 2e lijn. Zo hoeft de 2e-lijns beheerder de gebruiker niet opnieuw dezelfde basisvragen te stellen.

```text safe
=== OVERDRACHT 1E LIJN -> 2E LIJN ===
Doelgroep:      [Naam 2e-lijns behandelaargroep, bijv. Systeembeheer / Netwerkbeheer]
Samenvatting:   [Korte omschrijving van het probleem in 1-2 zinnen]
Start & scope:  Sinds [datum/tijd]; raakt [1 gebruiker / afdeling X / alle vestigingen]
Exacte melding: "[Letterlijke foutmelding of foutcode]"
Apparaat/User:  Gebruiker: [UPN / gebruikersnaam] | Asset: [assettag / hostnaam] | Locatie: [thuis via VPN / kantoor vloer 2]

Reeds uitgevoerd door 1e lijn:
1. [Check 1 + concreet resultaat, bijv. netwerkverbinding getest: ping naar gateway OK, andere websites bereikbaar]
2. [Check 2 + concreet resultaat, bijv. applicatie herstart en cache geleegd; fout blijft identiek]
3. [Check 3 + concreet resultaat, bijv. getest met ander account / andere werkplek: probleem treedt daar niet op]

Gevraagde actie aan 2e lijn:
- [Concrete vraag, bijv. profielrechten op server X controleren / GPO-toepassing nakijken]

Bereikbaarheid melder:
- [Telefoonnummer / Teams] bereikbaar op [dagen/tijden]; akkoord met overname op afstand: [ja/nee]
```

Combineer een interne overdracht altijd met een korte, klantvriendelijke terugkoppeling aan de melder (zichtbaar op het Selfserviceportaal of per e-mail):

```text output
Beste [Voornaam],

Bedankt voor het doorgeven van uw melding over [korte omschrijving]. Wij hebben de eerste controles uitgevoerd, maar voor de verdere oplossing is specialistische toegang nodig.

Ik heb uw melding daarom met alle verzamelde gegevens doorgezet naar [naam 2e-lijns team, bijv. ons team Werkplekbeheer]. Een collega van dat team neemt het onderzoek over en houdt u via deze melding op de hoogte.

Met vriendelijke groet,
[Jouw naam] - IT Servicedesk
```

## Oplossing duidelijk vastleggen bij afmelden

Ook wanneer de 1e lijn een melding zelf oplost (of na terugkomst van de 2e lijn afmeldt), blijft goede documentatie belangrijk. Schrijf nooit alleen *"Opgelost"* of *"Werkt weer"*, want daarmee kan een collega bij een herhaling niets terugvinden. Vermeld kort:

- **Wat de oorzaak was** (voor zover vastgesteld, bijv. corrupt Outlook-profiel of verlopen MFA-sessie);
- **Welke concrete actie is uitgevoerd** (bijv. nieuw profiel aangemaakt en synchronisatie gecontroleerd);
- **Of er een kennisitem is gebruikt** (koppel dit item aan de melding);
- **Dat de gebruiker heeft bevestigd** dat de dienst weer werkt (of dat een afgesproken controletermijn loopt).

## Veelvoorkomende fouten

- **Ping-pongtickets zonder vooronderzoek.** Een melding doorzetten met alleen de tekst "Zie bijlage, graag oplossen" zorgt voor vertraging en frustratie bij zowel de 2e lijn als de gebruiker.
- **Interne notities zichtbaar maken voor de aanmelder.** Technische speculaties, gevoelige infrastructuurgegevens of opmerkingen over collega's horen nooit in een bericht dat de eindgebruiker te zien krijgt.
- **Foutieve categorie of meldingssoort laten staan.** Bij binnenkomst via e-mail staan velden vaak op een standaardwaarde; pas deze aan zodat rapportages en SLA's kloppen.
- **Melding direct op een individuele 2e-lijns behandelaar zetten.** Bij afwezigheid van die medewerker mist de rest van het team de melding in de groepswachtrij.
- **Geen terugkoppeling bij doorzetten.** Als een gebruiker niets hoort nadat het ticket intern is verplaatst, gaat diegene vaak opnieuw bellen of mailen.

## Controle achteraf

1. Staan meldingssoort, categorie, subcategorie en het betrokken asset (CMDB) juist ingevuld?
2. Komen impact en urgentie overeen met de afgesproken prioriteringsmatrix?
3. Bevat de interne overdrachtsnotitie de exacte foutmelding, de uitgevoerde controles met resultaten en een concrete vraag aan de 2e lijn?
4. Is gecontroleerd of interne aantekeningen onzichtbaar zijn voor de melder en of de melder een heldere update heeft ontvangen?
5. Staat de melding toegewezen aan de juiste behandelaargroep (of zijn deelmeldingen correct verdeeld)?

---
id: topdesk-sla-statussen-doorlooptijd-bewaken
title: TOPdesk: statussen, SLA-pauzering en doorlooptijd bewaken
category: servicedesk
subcategory: TOPdesk en servicedesk
description: Werken met meldingstatussen, SLA-pauzering (On Hold), streeftijden, overzichtslijsten en filters in TOPdesk om doorlooptijden te bewaken en SLA-overschrijdingen te voorkomen.
kind: procedure
platform: TOPdesk (SaaS / on-premises)
difficulty: beginner
tech: [TOPdesk, ITIL, Servicedesk, SLA]
tags: [topdesk, sla, status, statussen, on hold, pauzeren, sla-klok, streeftijd, doorlooptijd, open, in behandeling, wachten op gebruiker, wachten op leverancier, opgelost, afgemeld, filter, overzichtslijst, signalering, rappel, escalatie, overschrijding]
wp: [B1-K1-W1, B1-K2-W2]
related: [sla-kpi-afspraken, ola-underpinning-contract-sla-keten, topdesk-meldingen-registreren-eerste-tweedelijn, itil-major-incident-management-proces, major-incident-gebruikersupdates]
status: practice
errorcodes: []
source: TOPdesk-documentatie en kennisbank | https://www.topdesk.com/nl/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Op een drukke servicedesk bepaalt goed statusbeheer of meldingen op tijd worden opgelost of ongemerkt blijven liggen. In TOPdesk sturen statussen niet alleen de communicatie met de gebruiker, maar vaak ook de **SLA-klok** (streeftijd) en overzichtsfilters. Dit artikel laat zien hoe je statussen juist gebruikt, eerlijk omgaat met SLA-pauzering (`On Hold`) en via vaste filtercontroles SLA-overschrijdingen voorkomt.

> [!VERIFIEER] Welke exacte statusnamen bestaan, welke statussen de SLA-tijd pauzeren (`On Hold`), welke servicevensters (werkdagen en -tijden) gelden en of er automatische afmeldtermijnen actief zijn, wordt per organisatie in TOPdesk ingesteld. Controleer altijd de geldende statuslijst en SLA-afspraken van jouw eigen servicedesk.

## Veelgebruikte meldingstatussen en SLA-gedrag

De benamingen kunnen per organisatie licht verschillen, maar de meeste TOPdesk-inrichtingen werken met onderstaande levenscyclus van een melding:

| Gebruikelijke status | Betekenis in de praktijk | SLA-klok (doorgaans) | Wanneer gebruik je deze status? |
|---|---|---|---|
| **Aangemeld / Open / Nieuw** | Melding is binnengekomen maar nog niet inhoudelijk opgepakt | **Loopt** | Direct na registratie of binnenkomst via e-mail/SSP tot een behandelaar start |
| **In behandeling** | Een behandelaar of groep werkt actief aan diagnose of uitvoering | **Loopt** | Zodra je de melding oppakt of actief onderzoekt |
| **Wachten op gebruiker (`On Hold`)** | Behandelaar kan niet verder zonder antwoord, actie of afspraak van de melder | **Gepauzeerd** | Alleen nadat je een duidelijke, concrete vraag hebt gesteld aan de melder |
| **Wachten op leverancier (`On Hold`)** | Herstel wacht aantoonbaar op een externe partij of derde leverancier | **Gepauzeerd** (of apart gemeten) | Nadat de melding bij de leverancier is aangemeld en het externe referentienummer is vastgelegd |
| **Opgelost / Gereed** | Oplossing of workaround is uitgevoerd; eventueel wachtend op akkoord van gebruiker | **Gestopt** | Nadat je de oplossing hebt gecontroleerd en helder hebt teruggekoppeld aan de melder |
| **Afgemeld / Gesloten** | Melding is definitief afgehandeld en gearchiveerd | **Gestopt** | Na bevestiging van de gebruiker of na verloop van de afgesproken controletermijn |

> [!WAARSCHUWING] Zet een melding nooit op `On Hold` ("Wachten op gebruiker") om de SLA-klok kunstmatig stil te zetten terwijl de servicedesk zelf nog moet onderzoeken of terugbellen. Dit vertekent managementrapportages, ondermijnt het vertrouwen van gebruikers en verbergt echte capaciteitsproblemen.

## Eerlijk en strak werken met SLA-pauzering (`On Hold`)

SLA-pauzering is bedoeld om de doorlooptijd eerlijk te meten: tijd waarin IT aantoonbaar wacht op een reactie van de melder of een externe leverancier telt meestal niet mee in de oplostijd. Daar horen drie vaste spelregels bij:

1. **Stel een concrete vraag met vervolgstap.** Zet in het bericht precies wat je nodig hebt (bijvoorbeeld een screenshot, een terugbelmoment of testresultaat) en geef aan wat er gebeurt als er geen reactie komt.
2. **Hanteer een vaste rappelroutine.** Veel servicedesks werken met een rappel- of 3-pogingenregel (bijvoorbeeld een herinnering na enkele werkdagen en een duidelijke aankondiging voordat een melding zonder reactie wordt afgemeld). Houd je aan de termijnen uit jouw lokale werkinstructie.
3. **Bewaak externe leveranciers actief.** Bij "Wachten op leverancier" blijft de servicedesk eigenaar richting de eindgebruiker. Noteer altijd het externe ticketnummer, de verwachte datum van terugkoppeling en plan een opvolgmoment in zodat een leverancier niet stilletjes niets doet.

Zodra een gebruiker reageert (via het Selfserviceportaal of e-mail), zetten veel TOPdesk-omgevingen de status automatisch terug naar een actieve status zodat de SLA-klok weer gaat lopen. Controleer daarom meerdere keren per dag welke meldingen opnieuw actief zijn geworden.

## Responstijd, oplostijd en dienstvensters begrijpen

In TOPdesk worden streeftijden doorgaans berekend op basis van het ingerichte **dienstvenster (service window)**, bijvoorbeeld maandag t/m vrijdag van 08:00 tot 17:00 uur (exclusief feestdagen). Dat verklaart waarom een melding met een oplostijd van 4 uur die om 16:00 uur binnenkomt niet om 20:00 uur verloopt, maar de volgende werkdag om 11:00 uur.

Let daarbij op het verschil tussen twee veelgebruikte SLA-doelen:

- **Responstijd**: de tijd waarbinnen de melding voor het eerst inhoudelijk wordt opgepakt of beantwoord. Een automatische ontvangstbevestiging per e-mail telt in de meeste SLA's **niet** als inhoudelijke respons.
- **Oplostijd**: de netto tijd waarbinnen de dienst voor de gebruiker is hersteld (definitief of via een geaccepteerde workaround), minus geldige `On Hold`-pauzes.

Onderstaand voorbeeld toont hoe de netto SLA-klok meeloopt en pauzeert tijdens een werkdag (dienstvenster 08:30–17:00, oplostijd 4 werkuren):

```text output
09:00  Melding aangemeld via SSP -> Status: Open (SLA-klok start, streeftijd 13:00)
09:20  1e lijn pakt melding op -> Status: In behandeling (20 min verstreken)
09:35  Concrete vraag gesteld aan gebruiker -> Status: Wachten op gebruiker / On Hold
       (35 min verstreken; SLA-klok pauzeert)
11:35  Gebruiker stuurt gevraagde screenshot -> Status: weer actief / In behandeling
       (2 uur gepauzeerd -> nieuwe streeftijd schuift op naar 15:00)
12:15  Oorzaak verholpen en getest met gebruiker -> Status: Opgelost (SLA-klok stopt)
       Netto doorlooptijd: 1 uur en 15 minuten (ruim binnen SLA van 4 uur)
14:00  Gebruiker bevestigt dat alles werkt -> Status: Afgemeld
```

## Streeftijden bewaken met overzichtslijsten en filters

Wacht niet tot een melding rood kleurt of een gebruiker boos belt. Met een vaste dagroutine in je TOPdesk-overzichtslijsten (of persoonlijke dashboards/tegels) houd je grip op je werkvoorraad.

| Controlelijst / Filter | Wat zie je hierin? | Controlefrequentie | Directe actie |
|---|---|---|---|
| **Onverdeelde meldingen in groepswachtrij** | Nieuwe meldingen zonder toegewezen behandelaar | Continu / elk uur | Snel triëren, prioriteit controleren en oppakken of toewijzen |
| **Mijn open meldingen gesorteerd op streeftijd** | Eigen actieve tickets met dichtstbijzijnde deadline bovenaan | Start werkdag, na lunch, einde dag | Eerst werken aan tickets met kortste resterende SLA-tijd |
| **Meldingen bijna over streeftijd** | Tickets waarvan de deadline binnen bijv. 20% van de SLA of vandaag valt | Minstens 2× per dag | Versneld afhandelen, escaleren of proactief communiceren |
| **Meldingen op `On Hold` > X werkdagen** | Tickets die lang wachten op gebruiker of leverancier | Dagelijks of om de dag | Rappel sturen naar gebruiker of leverancier nabellen |
| **Heropende of nieuw beantwoordde meldingen** | Tickets waarop de melder zojuist heeft gereageerd | Meerdere keren per dag | Direct lezen en opvolgen zodat het momentum niet wegzakt |

### Wat doe je als een SLA-overschrijding dreigt?

Een streeftijd overschrijden kan gebeuren bij een complexe storing of plotselinge drukte, maar stilte richting de gebruiker is vrijwel altijd schadelijker dan de vertraging zelf. Volg deze volgorde:

1. **Signaleer op tijd (vóór de deadline).** Wacht niet tot na het verstrijken van de streeftijd.
2. **Escaleer intern indien nodig.** Vraag een collega, 2e-lijns team of teamleider om hulp (functionele of hiërarchische escalatie) als je vastloopt.
3. **Informeer de melder proactief.** Leg kort uit wat de stand van zaken is, waarom het langer duurt (zonder excuses of schuld af te schuiven), of er een tijdelijke workaround is en wanneer de volgende update volgt.
4. **Leg de oorzaak feitelijk vast.** Noteer in het voortgangsveld waarom de streeftijd niet haalbaar was (bijv. wachten op ontbrekend onderdeel); dit helpt bij latere SLA-evaluaties en procesverbetering.

### Overdracht bij vrije dagen, vakantie of ziekte

Een veelvoorkomende oorzaak van stille SLA-overschrijdingen zijn meldingen die op naam staan van een behandelaar die een paar dagen afwezig is. Spreek binnen het team een vaste overdrachtsroutine af:

- **Vóór verlof of een vrije dag**: zet lopende meldingen met een korte streeftijd terug op de **behandelaargroep** of draag ze expliciet over aan een collega met een korte samenvatting in het voortgangsveld.
- **Ook `On Hold`-meldingen meenemen**: als een gebruiker reageert terwijl jij op vakantie bent, springt de melding terug naar actief en loopt de SLA-klok gewoon weer door.
- **Bij onverwachte ziekte**: de dagcoördinator of collega's controleren direct het overzicht van openstaande en nieuw beantwoordde meldingen op naam van de zieke collega en herverdelen deze binnen de groep.

## Praktijksjablonen: On Hold-bericht en proactieve SLA-update

Gebruik onderstaand sjabloon wanneer je een melding op **Wachten op gebruiker** zet:

```text safe
Beste [Voornaam],

Om uw melding over [korte omschrijving] verder te kunnen oplossen, heb ik nog de volgende informatie van u nodig:
1. [Concrete vraag 1, bijv. Kunt u een schermafbeelding sturen van de volledige foutmelding?]
2. [Concrete vraag 2, bijv. Op welk moment vandaag of morgen kunnen wij kort meekijken op uw scherm?]

Ik zet uw melding tijdelijk op "Wachten op gebruiker". Zodra u op dit bericht reageert, pakken wij de melding direct weer op. Mocht ik binnen [X werkdagen volgens werkinstructie] geen reactie ontvangen, dan stuur ik nog een korte herinnering voordat wij de melding afronden.

Met vriendelijke groet,
[Jouw naam] - IT Servicedesk
```

Gebruik onderstaand sjabloon voor een proactieve update zodra duidelijk is dat de afgesproken streeftijd mogelijk niet wordt gehaald:

```text safe
Beste [Voornaam],

Ik wil u graag een tussentijdse update geven over uw melding [meldingsnummer] ([korte omschrijving]).

Op dit moment onderzoekt [team / leverancier] [korte, begrijpelijke status, bijv. waarom uw account de nieuwe rechten nog niet goed overneemt]. Hierdoor lukt het helaas niet om dit binnen de oorspronkelijk verwachte tijd op te lossen.

- Tijdelijke werkwijze (indien van toepassing): [beschrijf workaround of "helaas nog niet beschikbaar"].
- Volgende update: u ontvangt uiterlijk [dag] om [tijdstip] een nieuw bericht van ons, of eerder zodra het is opgelost.

Onze excuses voor het ongemak. Heeft u in de tussentijd dringende vragen, reageer dan gerust op deze melding.

Met vriendelijke groet,
[Jouw naam] - IT Servicedesk
```

## Veelvoorkomende fouten

- **SLA-parking (onterecht op `On Hold` zetten).** De melding pauzeren terwijl er geen echte open vraag bij de gebruiker of leverancier ligt, vervuilt elke SLA-meting.
- **Alleen op eigen naam filteren.** Wie de onverdeelde groepswachtrij vergeet, laat nieuwe P1/P2-meldingen liggen tot de streeftijd bijna op is.
- **Melding op `Opgelost` zetten zonder duidelijke uitleg.** De gebruiker weet dan niet wat er is gedaan of moet eerst zelf testen voordat duidelijk is of het echt werkt.
- **`On Hold`-tickets wekenlang laten staan.** Zonder rappel- en opvolgfilter stapelen vergeten meldingen zich op in het overzicht.
- **Pas communiceren nádat de gebruiker zelf belt.** Een korte update vóór de streeftijd verloopt voorkomt irritatie en extra belverkeer.

## Controle achteraf

1. Sluit de huidige status van al jouw openstaande meldingen exact aan bij de werkelijke stand van zaken?
2. Staat bij elke `On Hold`-melding een concrete, recente vraag aan de gebruiker of een extern referentienummer van de leverancier?
3. Heb je vandaag de onverdeelde groepswachtrij, bijna-verlopen streeftijden en heropende meldingen gecontroleerd?
4. Zijn gebruikers proactief geïnformeerd bij meldingen die dreigen uit te lopen?
5. Bevat elke opgeloste melding een duidelijke omschrijving van de uitgevoerde oplossing voordat deze wordt afgemeld?

---
id: topdesk-kennisitems-standaardantwoorden-selfservice
title: TOPdesk: kennisitems, standaardantwoorden en selfservice beheren
category: servicedesk
subcategory: TOPdesk en servicedesk
description: Kennisitems aanmaken, structureren (symptoom, oorzaak, oplossing) en koppelen in TOPdesk, verschil tussen interne kennis en het Selfserviceportaal (SSP), en slim werken met standaardantwoorden.
kind: procedure
platform: TOPdesk (SaaS / on-premises)
difficulty: beginner
tech: [TOPdesk, ITIL, Servicedesk, Kennisbeheer]
tags: [topdesk, kennisbeheer, kennisitem, kennisbank, knowledge base, kb, standaardantwoord, standaardtekst, tekstblok, selfservice, selfserviceportaal, ssp, shift-left, first time fix, ftf, symptoom, oorzaak, oplossing, trefwoorden, review, opschonen]
wp: [B1-K1-W1, B1-K1-W2]
related: [kennisartikel-schrijven-kb, gebruikersinstructie-schrijven, topdesk-meldingen-registreren-eerste-tweedelijn, topdesk-probleembeheer-bekende-fouten-koppelen, topdesk-formulieren-reserveringen-selfserviceportaal, itil-continual-improvement-pdca-model]
status: practice
errorcodes: []
source: TOPdesk-documentatie en kennisbank | https://www.topdesk.com/nl/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Goed kennisbeheer in TOPdesk zorgt ervoor dat het wiel niet elke week opnieuw wordt uitgevonden. Met heldere **kennisitems** lost de 1e lijn meer meldingen direct op (hogere First-Time Fix), vinden eindgebruikers zelf antwoorden via het **Selfserviceportaal (SSP)** (*Shift-Left*) en bespaar je tijd met verzorgde **standaardantwoorden**. In dit artikel leer je hoe je kennisitems opbouwt, veilig publiceert en actueel houdt.

> [!VERIFIEER] De exacte velden, review- of goedkeuringsflow, autorisaties om op het Selfserviceportaal te publiceren en de manier waarop tekstblokken/standaardantwoorden worden ingevoegd, verschillen per TOPdesk-inrichting. Controleer altijd welke redactie- en publicatieregels binnen jouw organisatie gelden.

## Wanneer maak je een kennisitem aan?

Niet elk eenmalig incident verdient een uitgebreid artikel, maar wacht ook niet te lang. Maak een kennisitem aan (of vul een bestaand item aan) zodra:

- dezelfde vraag of storing **meer dan twee keer** voorbijkomt;
- een 2e-lijns oplossing veilig door de 1e lijn kan worden overgenomen (**Shift-Left**);
- eindgebruikers een terugkerende handeling eenvoudig zelf kunnen uitvoeren via het SSP (bijv. wachtwoord wijzigen, MFA instellen, printer toevoegen);
- er een tijdelijke **workaround** is voor een actueel probleem.

Zoek altijd **eerst** in de TOPdesk-kennisbank voordat je een nieuw item aanmaakt; één goed onderhouden artikel is veel waardevoller dan drie halve duplicaten.

## Opbouw van een goed TOPdesk-kennisitem

Een sterk kennisitem is in enkele seconden scanbaar tijdens een telefoongesprek. Gebruik een vaste structuur:

1. **Zoekbare titel**: schrijf vanuit de vraag of het probleem, niet vanuit een interne codenaam (bijv. *"Outlook vraagt steeds opnieuw om wachtwoord"* in plaats van *"Auth-loop M365"*).
2. **Symptoom / Vraag**: wat ziet of merkt de gebruiker? Neem letterlijke foutmeldingen of foutcodes op zodat zoeken op een foutcode direct raak is.
3. **Oorzaak** (optioneel, maar waardevol voor behandelaars): kort waarom het gebeurt, zodat behandelaars kunnen inschatten of dit artikel echt van toepassing is.
4. **Oplossing / Stappenplan**: genummerde stappen, één actie per stap, met een korte controle achteraf ("Werkt het nu? Zo niet, zet door naar...").
5. **Trefwoorden / Synoniemen**: voeg woorden toe waarop collega's of gebruikers zoeken (bijv. `wifi, draadloos, internet, eduroam, verbinding`).

> [!TIP] Koppel een gebruikt kennisitem altijd aan de melding in TOPdesk (in plaats van alleen tekst over te typen). Zo zie je in rapportages welke kennisitems daadwerkelijk meldingen oplossen en welke onderwerpen veel vragen oproepen.

## Intern (behandelaars) versus Selfserviceportaal (SSP)

In TOPdesk bepaalt de zichtbaarheid wie een kennisitem (of welk deel ervan) te zien krijgt. Scheid interne beheerkennis strikt van eindgebruikersinformatie:

| Aspect | Intern (alleen behandelaars) | Extern (Selfserviceportaal / eindgebruikers) |
|---|---|---|
| **Doelgroep** | 1e- en 2e-lijns IT-medewerkers | Alle (of specifieke groepen) eindgebruikers |
| **Taalgebruik** | Beknopt, technisch mag waar nodig (AD, GPO, eventlogs, PowerShell) | Eenvoudig Nederlands, geen vakjargon, korte actiegerichte stappen |
| **Wat hoort er wél in?** | Diagnosepaden, overdrachtscriteria, beheertools, verwijzing naar probleemtickets | Veilige zelfhulphandleidingen, veelgestelde vragen, uitleg over aanvraagroutes |
| **Wat hoort er NOOIT in?** | Wachtwoorden in platte tekst of privégegevens van gebruikers | Interne servernamen, IP-adressen, admin-URL's, beveiligingszwakheden, interne escaleerregels |

> [!WAARSCHUWING] Controleer bij het aanvinken van publicatie op het Selfserviceportaal (SSP) altijd dubbel dat er geen interne servernamen, adminpaden, beheeraccounts of interne werkafspraken in het zichtbare tekstveld staan. Veel TOPdesk-inrichtingen bieden aparte velden voor eindgebruikerstekst en interne behandelaartekst; controleer hoe dit in jouw omgeving is ingericht.

## Standaardantwoorden en tekstblokken slim inzetten

Naast kennisitems gebruiken veel servicedesks **standaardantwoorden** (standaardteksten of tekstblokken) voor repeterende communicatie in het voortgangsveld, zoals:

- het opvragen van aanvullende informatie (rappel / `On Hold`);
- het doorzetten naar de 2e lijn of een externe leverancier;
- een verzorgde afmeldtekst met korte samenvatting van de oplossing.

Standaardantwoorden besparen veel typwerk en zorgen voor een professionele, eenduidige toon, mits je ze goed gebruikt:

- **Personaliseer altijd**: vul de naam van de melder in en verwijs kort naar het specifieke onderwerp van de melding.
- **Vervang alle invulvelden**: controleer vóór verzenden of er nergens meer `[NAAM]`, `[DATUM]` of `[INVULLEN]` blijft staan.
- **Kies de juiste lengte**: stuur geen halve handleiding mee als een link naar een overzichtelijk SSP-kennisitem duidelijker is.

## Praktijksjabloon: gestructureerd TOPdesk-kennisitem

Onderstaand sjabloon kun je gebruiken om een nieuw kennisitem op te bouwen met een duidelijke scheiding tussen het deel voor eindgebruikers (SSP) en het interne deel voor behandelaars:

```text safe
=== METADATA ===
Titel:           [Heldere titel in zoektaal, bijv. Netwerkschijf ontbreekt na thuiswerken via VPN]
Categorie:       [Hoofdcategorie > Subcategorie]
Zichtbaarheid:   [Alleen behandelaars / Ook zichtbaar op Selfserviceportaal]
Trefwoorden:     [synoniemen, applicatienamen, foutcodes]
Eigenaar:        [Behandelaargroep]
Evaluatiedatum:  [JJJJ-MM-DD, bijv. over 6 of 12 maanden]

=== EINDGEBRUIKERSDEEL (ZICHTBAAR OP SSP) ===
Vraag / Probleem:
[Beschrijf in 1-2 zinnen wat de gebruiker merkt.]

Oplossing:
1. [Eerste stap in duidelijke taal.]
2. [Tweede stap.]
3. [Derde stap + controle: controleer of de schijf weer zichtbaar is.]

Lukt het niet?
Maak dan een melding aan via het Selfserviceportaal en vermeld op welke stap het misgaat.

=== INTERN BEHANDELAARSDEEL (NIET ZICHTBAAR OP SSP) ===
Oorzaak:
[Korte technische achtergrond.]

Extra controles voor 1e lijn:
- [Controle 1, bijv. controleer VPN-verbinding en groepslidmaatschap in AD]
- [Controle 2, bijv. test bereikbaarheid van de fileshare]

Doorzetten naar 2e lijn wanneer:
- [Duidelijk escalatiecriterium + juiste behandelaargroep + benodigde loggegevens]
```

Ter illustratie een kort voorbeeld van hoe een standaardantwoord er verzorgd en gepersonaliseerd uitziet:

```text output
Beste Lisa,

Fijn dat we dit zojuist samen hebben kunnen oplossen. Zoals besproken hebben we de VPN-verbinding opnieuw gestart en uw netwerkschijven vernieuwd, waarna de afdelingsschijf weer zichtbaar was.

Voor een volgende keer vindt u de korte stappen ook terug op het Selfserviceportaal onder "Netwerkschijf ontbreekt na thuiswerken via VPN".

Ik meld uw melding nu af. Mocht het probleem toch terugkomen, dan kunt u eenvoudig op dit bericht reageren.

Met vriendelijke groet,
Mark - IT Servicedesk
```

## Periodiek opschonen en actueel houden

Een kennisbank met verouderde handleidingen verliest snel het vertrouwen van behandelaars én gebruikers. Houd kennis levend met twee eenvoudige gewoonten en een heldere kwartaalcontrole:

- **Bijwerken tijdens het werk (*Improve in the workflow*)**: merk je bij het oplossen van een melding dat een stap is veranderd (bijv. door een nieuwe Office- of Windows-versie), pas het kennisitem direct aan of dien meteen een wijzigingsverzoek in bij de kennisbeheerder.
- **Zoekbaarheid toetsen op echt zoekgedrag**: controleer waarop gebruikers op het SSP zoeken zonder resultaat. Voeg veelgebruikte synoniemen toe (bijv. Nederlands én Engels: *scherm / monitor / beeldscherm*, *wachtwoord / password / inloggen*) en verwijs onderaan een SSP-kennisitem naar het juiste aanvraagformulier als zelfhulp niet voldoende is.
- **Periodieke review**: gebruik evaluatiedata en loop elk kwartaal of halfjaar de vervallen items na aan de hand van onderstaande acties.

| Situatie bij review | Actie in TOPdesk Kennisbeheer | Verantwoordelijke |
|---|---|---|
| Stappen kloppen nog volledig | Evaluatiedatum vooruitzetten (bijv. +6 of +12 maanden) | Eigenaar / behandelaargroep |
| Schermaanduidingen of stappen zijn licht gewijzigd | Tekst en trefwoorden bijwerken; wijziging kort toetsen door een collega | 1e of 2e lijn |
| Twee artikelen beschrijven hetzelfde onderwerp | Beste artikel aanvullen en het duplicaat archiveren | Kennisbeheerder |
| Applicatie of workaround is uitgefaseerd | Kennisitem van SSP halen en archiveren (niet actief laten zwerven) | Eigenaar / probleembeheerder |

## Veelvoorkomende fouten

- **Interne informatie per ongeluk op het SSP publiceren.** Een enkel vinkje verkeerd kan interne servernamen of beheerinstructies zichtbaar maken voor alle medewerkers.
- **Standaardantwoord verzenden met oningevulde placeholders.** Berichten met *"Beste [VOORNAAM], uw probleem met [ONDERWERP]..."* komen slordig en onpersoonlijk over.
- **Kennisitems niet koppelen aan meldingen.** Zonder koppeling blijft onzichtbaar welke artikelen echt helpen en welke onderwerpen veel 1e-lijnstijd kosten.
- **Nieuw artikel schrijven zonder eerst te zoeken.** Dit leidt tot drie verschillende versies over hetzelfde onderwerp waarvan er twee verouderd zijn.
- **Geen evaluatie of eigenaar vastleggen.** Zonder eigenaar (behandelaargroep) voelt niemand zich verantwoordelijk om verouderde artikelen op te schonen.

## Controle achteraf

1. Heb je eerst gecontroleerd of er al een bestaand kennisitem over dit onderwerp aanwezig is?
2. Volgt het kennisitem een scanbare structuur (titel, symptoom, oorzaak, genummerde oplossing, trefwoorden)?
3. Klopt de zichtbaarheid (intern vs. SSP) en staat er geen gevoelige of interne informatie in het publieke deel?
4. Zijn eventuele gebruikte kennisitems gekoppeld aan de melding en zijn alle placeholders in standaardantwoorden ingevuld?
5. Is er een eigenaar (behandelaargroep) en evaluatiedatum vastgelegd voor periodiek onderhoud?

---
id: topdesk-wijzigingsbeheer-aanvragen-activiteiten
title: TOPdesk: wijzigingsbeheer, aanvragen en activiteiten plannen
category: servicedesk
subcategory: TOPdesk en servicedesk
description: Werken met Wijzigingsbeheer (Change Management) in TOPdesk: eenvoudige versus uitgebreide wijzigingen, fasen (aanvraag, autorisatie/CAB, uitvoering, evaluatie), activiteiten toewijzen en koppelingen.
kind: procedure
platform: TOPdesk (SaaS / on-premises)
difficulty: gemiddeld
tech: [TOPdesk, ITIL, Servicedesk, Change Management]
tags: [topdesk, wijzigingsbeheer, change management, wijziging, change, rfc, eenvoudige wijziging, standaardwijziging, uitgebreide wijziging, normale wijziging, noodwijziging, cab, autorisatie, uitvoering, evaluatie, activiteit, activiteiten, parallel, volgtijdelijk, behandelaargroep, terugvalplan, rollback]
wp: [B1-K1-W1, B1-K2-W2, B1-K3-W2]
related: [wijzigingsbeheer-rfc-sjabloon, itil-change-enablement-standaard-normaal-nood, itil-incident-probleem-wijziging, itil-release-deployment-management, topdesk-asset-management-cmdb-koppelingen, topdesk-probleembeheer-bekende-fouten-koppelen]
status: practice
errorcodes: []
source: TOPdesk-documentatie en kennisbank | https://www.topdesk.com/nl/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Ongecoördineerde aanpassingen op servers, netwerken of werkplekken zijn een van de grootste oorzaken van onverwachte storingen. Met **Wijzigingsbeheer (Change Management)** in TOPdesk leg je vooraf vast wat er verandert, laat je risico's beoordelen, verdeel je concrete activiteiten over teams en borg je een terugvalplan. Dit artikel legt uit hoe je in TOPdesk werkt met eenvoudige en uitgebreide wijzigingen, fasen, activiteiten en koppelingen.

> [!VERIFIEER] TOPdesk Wijzigingsbeheer wordt sterk op maat ingericht per organisatie. De exacte benaming van wijzigingstypen, fasen, statussen, autorisatoren (zoals CAB of wijzigingsmanager) en sjablonen kan in jouw omgeving anders heten of werken; controleer dit tegen de eigen wijzigingsprocedure.

## Eenvoudige versus uitgebreide wijzigingen

Niet elke aanpassing vraagt dezelfde zwaarte van goedkeuring. TOPdesk maakt doorgaans onderscheid tussen lichtere en uitgebreidere wijzigingsroutes (vaak ondersteund door vooraf ingerichte **wijzigingssjablonen**):

| Kenmerk | Eenvoudige / Standaardwijziging | Uitgebreide / Normale wijziging | Noodwijziging (Emergency) |
|---|---|---|---|
| **Risico en impact** | Laag risico, goed bekend en vaak herhaald | Gemiddeld tot hoog risico, of raakt meerdere systemen/afdelingen | Hoog en urgent (acuut beveiligingslek of ernstige storing) |
| **Voorbeelden** | Standaard nieuwe medewerker inrichten, reguliere werkplekvervanging, kleine vooraf goedgekeurde rechtenaanpassing | Fileserver migreren, firewallregels aanpassen, nieuwe versie van kernapplicatie uitrollen | Kritieke zero-day patch direct installeren, defecte core-switch met spoed vervangen |
| **Autorisatie** | Vaak vooraf goedgekeurd via een sjabloon of snelle 1-stapsgoedkeuring | Formele beoordeling door wijzigingsmanager en/of CAB (Change Advisory Board) | Versnelde goedkeuring (bijv. gemandateerde manager / ECAB); administratie achteraf voltooien |
| **Planning en activiteiten** | Beperkt aantal vaste stappen, snel uitvoerbaar | Uitgewerkt plan met onderhoudsvenster, testplan, communicatie en terugvalplan (rollback) | Directe uitvoering met extra aandacht voor testen en documentatie achteraf |

> [!LET OP] Twijfel je op de servicedesk of een verzoek als **melding** (Service Request) of als **wijziging** moet worden geregistreerd? Raadpleeg de afgesproken grens in jouw organisatie: zodra een aanpassing invloed heeft op gedeelde infrastructuur, configuraties van productie-omgevingen of meerdere teams gestructureerd moet aansturen, hoort deze vrijwel altijd thuis in Wijzigingsbeheer.

## De fasen van een wijziging in TOPdesk

Een uitgebreide wijziging doorloopt in TOPdesk doorgaans vier herkenbare fasen. Pas wanneer een fase compleet is afgerond (en eventuele verplichte goedkeuringen zijn gegeven), schuift de wijziging door:

| Fase | Kernactiviteiten | Wat moet vastliggen vóór de volgende fase? |
|---|---|---|
| **1. Aanvraag (RFC)** | Doel, aanleiding, scope, geraakte diensten/assets, risico-inschatting, gewenst onderhoudsvenster en terugvalplan invullen | Volledige aanvraag zonder open eindjes; gekoppelde meldingen, problemen en assets |
| **2. Autorisatie / CAB** | Beoordelen op technisch risico, impact voor de business, beschikbaarheid van mensen en botsing met andere geplande wijzigingen | Expliciete goedkeuring (of afwijzing met reden) door de aangewezen autorisator(en) |
| **3. Uitvoering** | Geplande activiteiten uitvoeren per behandelaargroep, tussentijds testen, gebruikers informeren over start/einde onderhoud | Alle activiteiten afgemeld met testresultaat; bij falen wordt het terugvalplan uitgevoerd en gedocumenteerd |
| **4. Evaluatie en afsluiting** | Controleren of het doel is bereikt, eventuele restpunten opvolgen, CMDB en documentatie bijwerken en meldingen/problemen sluiten | Eindoordeel (geslaagd, deels geslaagd of teruggedraaid) en eventuele verbeterpunten vastgelegd |

## Activiteiten plannen: volgtijdelijk en parallel

De kracht van TOPdesk Wijzigingsbeheer zit in **wijzigingsactiviteiten**. In plaats van één grote tekstlap voor het hele project, splits je het werk op in concrete taken per **behandelaargroep** met een duidelijke planning:

- **Volgtijdelijke activiteiten (sequentieel)**: activiteit B mag pas starten nadat activiteit A is afgerond. Voorbeeld: eerst maakt Systeembeheer een back-up/snapshot, pas daarna voert Applicatiebeheer de update uit, en daarna voert de key-user een acceptatietest uit.
- **Parallelle activiteiten**: taken zonder directe afhankelijkheid lopen tegelijk om doorlooptijd te besparen. Voorbeeld: terwijl Systeembeheer de testomgeving voorbereidt, werkt de Servicedesk het kennisitem bij en stuurt Communicatie de onderhoudsaankondiging.

Geef elke activiteit een duidelijke **titel**, **uitvoerende behandelaargroep**, **geplande start- en einddatum** en een **concreet gereedcriterium** ("Wanneer is deze taak echt klaar?").

## Koppelen aan meldingen, problemen en assets

Koppel een wijziging in TOPdesk altijd aan de bijbehorende kaarten:

- **Gekoppelde meldingen of probleemkaart**: zodra de wijziging de structurele oplossing biedt voor terugkerende storingen, is de hele keten herleidbaar en weet je wie je achteraf moet informeren.
- **Gekoppelde assets (CMDB)**: koppel elke server, applicatie, switch of werkplekgroep die wordt geraakt. Als de volgende ochtend een storing binnenkomt op een gekoppelde server, ziet de 1e lijn direct op het asset dat daar gisteravond een wijziging is uitgevoerd!

## Rol van de servicedesk rondom wijzigingen

Ook als de 2e of 3e lijn de technische uitvoering doet, speelt de servicedesk een onmisbare rol in het wijzigingsproces:

1. **Aanvragen voorbereiden voor de CAB-beoordeling**: help aanvragers om risico, geraakte gebruikers, tijdstip (let op drukke bedrijfsmomenten zoals maandafsluiting of piekuren) en het terugvalplan concreet op te schrijven, zodat de CAB de aanvraag niet hoeft terug te sturen.
2. **Eigen wijzigingsactiviteiten uitvoeren**: denk aan onderhoudsaankondigingen plaatsen op het SSP, functioneel testen als eindgebruiker na de uitrol, of kennisitems bijwerken voor nieuwe functionaliteit.
3. **Wijzigingskalender (Change Calendar) checken bij storingen**: komt er om 08:30 uur een plotselinge reeks meldingen binnen over een applicatie of netwerkdienst? Kijk direct in het overzicht van recente en lopende wijzigingen om snel te zien of een nachtelijke aanpassing de waarschijnlijke oorzaak is.

### Waarop toetst de wijzigingsmanager of CAB?

Een goed voorbereide wijzigingsaanvraag in TOPdesk beantwoordt vóór de autorisatiefase altijd deze vijf kernvragen:

| Beoordelingscriterium | Wat controleert de CAB / wijzigingsmanager? |
|---|---|
| **Noodzaak en scope** | Is duidelijk wat er verandert, waarom dit nodig is en welke assets/diensten worden geraakt? |
| **Technisch risico en test** | Is de wijziging vooraf getest in een test- of acceptatieomgeving (OTAP)? |
| **Planning en botsingen** | Past het onderhoudsvenster bij andere geplande wijzigingen en bedrijfskritieke momenten? |
| **Terugvalplan (rollback)** | Is precies vastgelegd hoe je binnen acceptabele tijd terugkeert als de uitvoering mislukt? |
| **Communicatie en nazorg** | Weten gebruikers en de 1e lijn wat ze kunnen verwachten en wie de nazorg oppakt? |

> [!TIP] Merk je dat dezelfde uitgebreide wijziging telkens zonder problemen wordt goedgekeurd en uitgevoerd? Bespreek dan met de wijzigingsmanager om er een vooraf goedgekeurd **standaardwijzigingssjabloon** in TOPdesk van te maken.

## Praktijksjabloon: wijzigingsaanvraag met activiteitenplan

Gebruik onderstaand sjabloon als voorbereiding voor een uitgebreide wijziging in TOPdesk:

```text safe
=== WIJZIGINGSAANVRAAG (RFC) ===
Titel:             Printdriver op printserver SRV-PRINT01 upgraden naar versie 5.2
Type wijziging:    Uitgebreide (normale) wijziging
Aanvrager:         [Naam aanvrager / afdeling]
Gekoppeld aan:     Probleem [PRB-nummer] | Assets: SRV-PRINT01, afdelingsprinters Financiën
Aanleiding/Doel:   Voorkomen van wekelijkse printspooler-crashes (4 incidenten afgelopen maand).
Impact & risico:   Printen op locatie Hoofdkantoor max. 15 min niet beschikbaar tijdens herstart.
Onderhoudsvenster: Donderdag [datum] van 19:00 tot 20:00 (buiten kantoortijd).
Communicatie:      Aankondiging 2 werkdagen vooraf op intranet/SSP; afmelding na geslaagde test.
Terugvalplan:      1) Oude driver v4.12 herinstalleren of VM-snapshot van SRV-PRINT01 terugzetten.
                   2) Print Spooler starten en testpagina afdrukken. Geschatte terugvaltijd: 15 min.

=== ACTIVITEITENPLAN ===
Stap | Volgorde   | Behandelaargroep | Omschrijving activiteit                         | Gereedcriterium
1    | Parallel   | Servicedesk      | Onderhoudsmelding plaatsen op SSP (2 dagen voor) | Bericht gepubliceerd
2    | Parallel   | Systeembeheer    | Driver v5.2 testen op testserver SRV-PRINT-TEST  | Testprint zonder fouten
3    | Na stap 2  | Systeembeheer    | Snapshot maken van SRV-PRINT01 voor wijziging    | Snapshot geverifieerd
4    | Na stap 3  | Systeembeheer    | Driver v5.2 uitrollen en spooler herstarten      | Service actief, geen eventlogfouten
5    | Na stap 4  | Servicedesk      | Functionele testprint op 2 afdelingsprinters     | Testpagina's correct geprint
6    | Na stap 5  | Systeembeheer    | Snapshot opruimen (na 48u stabiel) & CMDB-update | Versie 5.2 in CMDB, snapshot weg
```

Voorbeeld van een korte, duidelijke onderhoudsaankondiging die de servicedesk vanuit activiteit 1 op het Selfserviceportaal of intranet plaatst:

```text output
Gepland onderhoud: afdelingsprinters Hoofdkantoor - donderdag [datum] 19:00 - 20:00

Op donderdag [datum] tussen 19:00 en 20:00 uur voert IT onderhoud uit aan de printserver om recente printstoringen blijvend te verhelpen.

Wat merkt u hiervan?
- Tijdens dit onderhoudsvenster is printen op locatie Hoofdkantoor maximaal 15 minuten niet beschikbaar.
- Afdruktaken die u daarna verstuurt, worden weer normaal verwerkt.

Ervaart u na 20:00 uur toch nog problemen met printen? Meld dit dan via het Selfserviceportaal onder vermelding van wijziging [CHG-nummer].
```

## Veelvoorkomende fouten

- **Alvast beginnen vóórdat de autorisatie rond is.** Zonder goedkeuring uitvoeren omzeilt de risicobeoordeling en kan botsen met andere onderhoudswerkzaamheden.
- **Een leeg of onrealistisch terugvalplan.** "We kijken wel als het misgaat" is geen terugvalplan; bepaal vooraf binnen welke tijd en met welke stappen je terug kunt.
- **Alles in één grote activiteit stoppen.** Als drie teams aan één taak moeten werken zonder opdeling, weet niemand wie er aan zet is en wanneer een afhankelijkheid is afgerond.
- **Vergeten assets of onderliggende problemen te koppelen.** Hierdoor ontbreekt cruciale context bij incidenten na de wijziging en blijven probleemkaarten openstaan.
- **Evaluatie en CMDB-bijwerking overslaan.** Na een drukke avondwijziging vergeten teams soms de wijziging af te melden en nieuwe versienummers of configuraties bij te werken.

## Controle achteraf

1. Is het juiste wijzigingstype gekozen (eenvoudig/standaard, uitgebreid of nood)?
2. Staan doel, impact, onderhoudsvenster, communicatie en een uitvoerbaar terugvalplan volledig in de aanvraag?
3. Is formele autorisatie (wijzigingsmanager/CAB) vastgelegd voordat de uitvoeringsactiviteiten zijn gestart?
4. Zijn alle activiteiten logisch (volgtijdelijk/parallel) toegewezen aan behandelaargroepen en na afloop afgemeld met testresultaat?
5. Zijn gekoppelde assets (CMDB), documentatie, meldingen en eventuele probleemkaarten na de evaluatie bijgewerkt?

---
id: topdesk-probleembeheer-bekende-fouten-koppelen
title: TOPdesk: probleembeheer, terugkerende meldingen en bekende fouten
category: servicedesk
subcategory: TOPdesk en servicedesk
description: Terugkerende meldingen koppelen aan een probleemkaart in TOPdesk, workarounds en bekende fouten delen met de 1e lijn, en na de structurele oplossing alle betrokkenen gestructureerd informeren en afmelden.
kind: procedure
platform: TOPdesk (SaaS / on-premises)
difficulty: gemiddeld
tech: [TOPdesk, ITIL, Servicedesk, Problem Management]
tags: [topdesk, probleembeheer, problem management, probleemkaart, bekende fout, known error, kedb, workaround, terugkerende meldingen, koppelen, oorzaakanalyse, root cause analysis, rca, structurele oplossing, afmelden, eerste lijn, incidentbeheer]
wp: [B1-K1-W1, B1-K2-W2]
related: [itil-problem-management-root-cause-kedb, itil-incident-probleem-wijziging, topdesk-kennisitems-standaardantwoorden-selfservice, topdesk-wijzigingsbeheer-aanvragen-activiteiten, topdesk-meldingen-registreren-eerste-tweedelijn]
status: practice
errorcodes: []
source: TOPdesk-documentatie en kennisbank | https://www.topdesk.com/nl/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Op de servicedesk kom je geregeld dezelfde storing steeds opnieuw tegen: elke maandag valt een service stil of krijgen meerdere gebruikers exact dezelfde foutmelding. Zonder **Probleembeheer (Problem Management)** blijf je brandjes blussen. In dit artikel leer je wanneer je in TOPdesk een probleemkaart aanmaakt, hoe je terugkerende meldingen koppelt, hoe je een workaround als bekende fout deelt met de 1e lijn en hoe je na de definitieve oplossing alle gekoppelde meldingen netjes afhandelt.

> [!VERIFIEER] Niet elke TOPdesk-omgeving heeft de aparte module Probleembeheer actief op dezelfde manier ingericht. Sommige organisaties gebruiken aparte probleemkaarten en bekende-foutvelden; andere werken met een overkoepelende hoofdmelding gekoppeld aan kennisitems. Controleer altijd welke werkwijze en veldnamen jouw organisatie hanteert.

## Wanneer maak je een probleemkaart aan?

Een **melding (incident)** is gericht op snel herstel voor de gebruiker; een **probleem** is gericht op het wegnemen van de onderliggende oorzaak (*Root Cause Analysis*). Maak een probleemkaart aan (of draag dit voor aan de probleembeheerder / 2e lijn) bij een van deze signalen:

| Trigger | Type probleembeheer | Praktijkvoorbeeld |
|---|---|---|
| **Herhalende meldingen (trend)** | Reactief | Dezelfde VPN-foutmelding komt deze week al voor de 5e keer binnen bij verschillende medewerkers |
| **Groot incident met onbekende oorzaak** | Reactief | Na een Major Incident is de server herstart en draait alles weer, maar niemand weet nog waarom deze crashte |
| **Leveranciersmelding of monitoringtrend** | Proactief | Monitoring toont wekelijks groeiend geheugengebruik op een applicatieserver, of de leverancier meldt een bug in de huidige build |
| **Structurele workaround nodig** | Reactief / Proactief | De 1e lijn moet telkens dezelfde handmatige omweg uitvoeren totdat de fabrikant een patch levert |

> [!TIP] Houd incidenten en problemen strikt gescheiden in hun doorlooptijd: zodra een gebruiker met een werkende workaround verder kan, kun je de individuele melding (volgens lokale afspraak) oplossen en afmelden, terwijl de **probleemkaart** open blijft voor het echte oorzaakonderzoek.

## Samenhang tussen melding, probleem en wijziging in TOPdesk

In de dagelijkse praktijk lopen deze drie kaarten vaak in elkaars verlengde. Dit overzicht helpt om de juiste rol en sluitingsvolgorde vast te houden:

| TOPdesk-kaart | Hoofddoel | Typische eigenaar | Wanneer sluit je de kaart? |
|---|---|---|---|
| **Melding (Incident)** | Gebruiker zo snel mogelijk weer laten werken (desnoods met workaround) | 1e lijn / 2e lijn | Zodra de gebruiker weer kan werken (en de melding gekoppeld is aan het probleem) |
| **Probleemkaart** | Grondoorzaak vinden, bekende fout delen en structurele oplossing begeleiden | Probleembeheerder / 2e lijn | Pas nadat de definitieve wijziging is geverifieerd en nieuwe meldingen uitblijven |
| **Wijziging (Change)** | Structurele oplossing (patch, update, configuratie) gecontroleerd in productie brengen | Wijzigingsmanager / uitvoerders | Na succesvolle implementatie, test en evaluatie |

### Hoe de 1e lijn een trend goed onderbouwt

Zie je op de servicedesk een terugkerend patroon en wil je een probleemkaart aanvragen of openen? Lever dan direct vier concrete feiten mee zodat de 2e lijn snel kan starten:

- **Frequentie en periode**: bijv. *"7 meldingen in de afgelopen 5 werkdagen"*.
- **Voorbeeld-meldingsnummers**: minstens 3 recente meldingen met volledige foutmelding of screenshot.
- **Gemeenschappelijke factor**: bijv. alleen Windows 11-laptops, alleen thuiswerkers via VPN, of uitsluitend vestiging Zuid.
- **Effect van geteste omwegen**: wat hielp tijdelijk wél en wat hielp nadrukkelijk niet?

## Terugkerende meldingen koppelen aan één probleemkaart

Het koppelen van losse meldingen aan één centrale probleemkaart in TOPdesk levert direct drie grote voordelen op:

1. **Zichtbare impact**: één melding lijkt klein, maar 14 gekoppelde meldingen overtuigen management, 2e lijn en leveranciers direct om prioriteit te geven aan een blijvende oplossing.
2. **Minder dubbel onderzoek**: de 1e lijn ziet direct dat het verschijnsel al wordt onderzocht en stuurt geen tien losse escalaties naar de 2e lijn.
3. **Gebundeld overzicht bij afronding**: zodra de definitieve oplossing klaar is, zie je in één lijst welke openstaande meldingen of melders je moet bijpraten en sluiten.

### Werkwijze voor de 1e lijn bij een vermoedelijk bekend probleem

1. **Zoek eerst** in openstaande problemen, bekende fouten en recente kennisitems op foutcode, applicatienaam of symptoom.
2. **Registreer de melding** van de gebruiker toch altijd apart (zodat het echte volume meetelt in de rapportage).
3. **Koppel de melding** aan de bestaande probleemkaart in TOPdesk.
4. **Pas de vastgelegde workaround toe** als die er is, en noteer in de melding of deze voor deze gebruiker werkte (nieuwe symptomen of afwijkende logs zijn waardevolle input voor de probleembeheerder!).

## Workaround en bekende fout delen met de 1e lijn

Zodra de oorzaak (gedeeltelijk) is vastgesteld of een betrouwbare tijdelijke oplossing werkt, leg je dit vast als **bekende fout (Known Error)** en maak je de workaround direct vindbaar voor de 1e lijn (bijvoorbeeld door de probleemkaart op de status voor bekende fout te zetten en/of een gekoppeld intern kennisitem te publiceren).

Zorg dat de 1e lijn in één oogopslag vier dingen ziet:

- **Herkenning**: exacte foutmelding, applicatieversie en welke gebruikersgroep wordt geraakt.
- **Workaround**: stap-voor-stap tijdelijke oplossing die de 1e lijn direct mag uitvoeren.
- **Wat níét te doen**: voorkom onnodige acties (bijv. *"Laptop niet opnieuw installeren; dit verhelpt de bug niet"*).
- **Koppelinstructie**: het probleemnummer waaraan elke nieuwe melding moet worden gekoppeld en of extra loggegevens nog gewenst zijn.

## Van structurele oplossing naar gestructureerd afmelden

Meestal vraagt de definitieve oplossing van een probleem om een aanpassing in productie (een patch, driverupdate of configuratiewijziging). Dat loopt via **Wijzigingsbeheer**:

1. **Koppel een wijziging (Change)** aan de probleemkaart voor de structurele oplossing.
2. **Verifieer na uitvoering** (bijvoorbeeld gedurende enkele werkdagen) of de fout daadwerkelijk wegblijft en geen nieuwe meldingen meer oplevert.
3. **Informeer gekoppelde melders gestructureerd**: stuur een helder, eensluidend bericht naar alle openstaande gekoppelde meldingen (en indien relevant ook naar afdelingen die tijdelijk met een workaround werkten).
4. **Werk de kennisbank bij**: archiveer of pas het tijdelijke workaround-kennisitem aan zodat niemand maanden later nog een verouderde noodoplossing gebruikt.
5. **Meld gekoppelde open meldingen af** en sluit daarna pas de **probleemkaart** met een korte samenvatting van oorzaak en definitieve oplossing.

### Proactief signaleren vanuit maandelijkse TOPdesk-rapportages

Probleembeheer stopt niet bij spoedtrends. Plan met de servicedesk en 2e lijn een kort maandelijks overleg aan de hand van TOPdesk-overzichten:

- **Top-5 subcategorieën met de meeste incidenten**: waar gaat structureel de meeste 1e-lijnstijd verloren?
- **Top-5 assets met de meeste meldingen**: welke specifieke printer, applicatie of laptopserie veroorzaakt steeds uitval?
- **Langst openstaande probleemkaarten**: welke onderzoeken wachten op een leverancier of op een nog niet ingediende wijziging?

## Praktijksjablonen: bekende fout (1e lijn) en afsluitbericht

Gebruik onderstaand sjabloon om een probleemkaart en bekende fout overzichtelijk vast te leggen voor de 1e lijn:

```text safe
=== PROBLEEMKAART / BEKENDE FOUT (INTERN 1E LIJN) ===
Probleemnummer:  [PRB-nummer in TOPdesk]
Status:          Bekende fout (Known Error) - structurele oplossing in voorbereiding
Geraakt systeem: [Applicatie / server / model laptop + versienummer]
Symptomen:       Gebruiker krijgt bij opstarten foutmelding "[exacte foutmelding]".
Grondoorzaak:    [Korte samenvatting oorzaak, bijv. bug in clientversie 4.12 na Windows-update]

Workaround voor 1e lijn:
1. Sluit [applicatie] volledig af (controleer ook Taakbeheer).
2. Verwijder de lokale cachemap [pad volgens lokale werkinstructie].
3. Start de applicatie opnieuw op en test samen met de gebruiker.

Niet doen:
- Geen compleet nieuw Windows-profiel aanmaken en niet doorzetten naar 2e lijn als de workaround werkt.

Registratie-instructie:
- Registreer elke melding apart en koppel deze aan [PRB-nummer].
- Gekoppelde wijziging voor definitieve oplossing: [CHG-nummer], gepland op [datum].
```

Na succesvolle uitrol van de definitieve wijziging informeer je de betrokken melders bijvoorbeeld met dit bericht:

```text output
Beste [Voornaam],

U heeft onlangs melding [meldingsnummer] gemaakt over [korte omschrijving van het terugkerende probleem].

Goed nieuws: de onderliggende oorzaak is inmiddels verholpen door [korte begrijpelijke uitleg, bijv. het bijwerken van de applicatie naar de nieuwste versie tijdens het onderhoud van gisteravond]. De tijdelijke omweg is daardoor niet meer nodig.

Wilt u controleren of [applicatie/functie] bij u weer zonder problemen werkt? Mocht u de fout toch opnieuw tegenkomen, reageer dan gerust op dit bericht. Anders ronden wij deze melding af.

Met vriendelijke groet,
[Jouw naam] - IT Servicedesk
```

## Veelvoorkomende fouten

- **Individuele meldingen wekenlang openhouden tot het probleem is opgelost.** Als een gebruiker met een workaround kan werken, vervuilt het openhouden van tien meldingen de incident-SLA's en het werklijstoverzicht.
- **Nieuwe meldingen niet koppelen aan de probleemkaart.** Hierdoor lijkt een groot, breed probleem op losse kleine incidenten en krijgt het te weinig prioriteit.
- **Workaround alleen in één losse melding noteren.** Collega's op de 1e lijn vinden de oplossing dan niet terug en beginnen bij elke nieuwe beller weer van voor af aan.
- **Productie-oplossing doorvoeren zonder wijziging (Change).** Ook een definitieve fix vanuit een probleem hoort gecontroleerd met test- en terugvalplan te worden uitgevoerd.
- **Verouderde workaround laten staan na de definitieve oplossing.** Zonder opschonen van bekende fouten en kennisitems blijven behandelaars onnodige stappen adviseren.

## Controle achteraf

1. Zijn alle terugkerende meldingen met hetzelfde symptoom gekoppeld aan één centrale probleemkaart?
2. Is er een duidelijke, voor de 1e lijn vindbare workaround of bekende fout vastgelegd met herkenningspunten?
3. Is voor de structurele oplossing op productie een wijziging (Change) gekoppeld aan het probleem?
4. Zijn na verificatie van de oplossing alle openstaande gekoppelde meldingen geïnformeerd en netjes afgemeld?
5. Is het gekoppelde workaround-kennisitem bijgewerkt of gearchiveerd voordat de probleemkaart definitief is gesloten?

---
id: topdesk-asset-management-cmdb-koppelingen
title: TOPdesk: Asset Management (CMDB), relaties en uitgifte beheren
category: servicedesk
subcategory: TOPdesk en servicedesk
description: Assets registreren in TOPdesk Asset Management (CMDB) met sjablonen, relaties (persoon, locatie, boven- en onderliggende assets), koppelingen aan meldingen en wijzigingen, en checklists voor onboarding en offboarding.
kind: procedure
platform: TOPdesk (SaaS / on-premises)
difficulty: gemiddeld
tech: [TOPdesk, ITIL, Servicedesk, CMDB]
tags: [topdesk, asset management, cmdb, asset, assets, configuratiebeheer, configuration item, ci, sjabloon, assettype, relaties, koppelen, serienummer, assettag, laptop, werkstation, server, licentie, telefoon, onboarding, offboarding, uitgifte, inname]
wp: [B1-K1-W1, B1-K1-W3, B1-K2-W2]
related: [cmdb-assetbeheer-onboarding-offboarding, topdesk-wijzigingsbeheer-aanvragen-activiteiten, topdesk-meldingen-registreren-eerste-tweedelijn, topdesk-formulieren-reserveringen-selfserviceportaal, service-afhankelijkhedenkaart, verloren-bedrijfslaptop-eerste-melding]
status: practice
errorcodes: []
source: TOPdesk-documentatie en kennisbank | https://www.topdesk.com/nl/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Een betrouwbare CMDB (Configuration Management Database) in **TOPdesk Asset Management** geeft de servicedesk direct antwoord op cruciale vragen: welke laptop gebruikt deze medewerker, hoe vaak is dat apparaat al stuk geweest, welke servers draaien een kwetsbare dienst en welke spullen moet een vertrekkende collega inleveren? In dit artikel leer je hoe je assets gestructureerd registreert, relaties legt en de CMDB actueel houdt bij dagelijkse meldingen, wijzigingen, onboarding en offboarding.

> [!VERIFIEER] In TOPdesk Asset Management bepaalt elke organisatie zelf de assettypen (sjablonen), naamgevingsconventies, verplichte velden, statuswaarden (zoals *In voorraad*, *In gebruik*, *Defect*, *Afgevoerd*) en eventuele automatische imports vanuit bijvoorbeeld Microsoft Intune, MECM/SCCM of leveranciers. Controleer altijd het lokale CMDB-beleid voordat je handmatig assets aanmaakt of wijzigt.

## Assettypen, sjablonen en kerngegevens

In TOPdesk werk je met **sjablonen (assettypen)** zodat elk type bedrijfsmiddel precies de velden heeft die relevant zijn. Registreer alleen gegevens die je ook echt kunt en gaat bijhouden: een compacte, betrouwbare CMDB is veel waardevoller dan een uitgebreide lijst vol verouderde data.

| Assettype (voorbeeld) | Unieke kenmerken | Belangrijke kernvelden |
|---|---|---|
| **Laptop / Werkstation** | Assettag, serienummer, hostnaam | Merk/model, status, toegewezen persoon, locatie, aankoop- en garantiedatum |
| **Monitor / Docking / Randapparatuur** | Assettag of serienummer (indien gevolgd) | Model, locatie/werkplek of gekoppelde persoon, status |
| **Mobiele telefoon / Tablet** | IMEI-nummer, serienummer, telefoonnummer | Model, gekoppelde simkaart, gebruiker, MDM-registratie, status |
| **Server / Virtuele machine (VM)** | Hostnaam, IP-adres / FQDN | Omgeving (OTAP), besturingssysteem, beheergroep, onderliggende host/cluster |
| **Netwerkapparatuur (switch, AP, firewall)** | Hostnaam, serienummer, beheer-IP | Locatie (patchkast/verdieping), model, firmware/supportcontract, beheergroep |
| **Softwarelicentie / Abonnement** | Licentie-ID of contractnummer | Leverancier, aantal seats, vervaldatum, eigenaar, gekoppelde gebruikers of apparaten |

> [!LET OP] Als jouw organisatie apparaten automatisch importeert vanuit bijvoorbeeld Microsoft Intune of een leverancierskoppeling, maak dan geen dubbele handmatige assetkaarten aan met een eigen naamgevingsstijl. Controleer eerst of het serienummer al bestaat in TOPdesk.

## Levenscyclus en statussen van een asset

Elke fysieke laptop, telefoon of server doorloopt een vaste levenscyclus. Door de status in TOPdesk bij elke overgang direct bij te werken, klopt je voorraad- en beheeroverzicht op elk moment:

| Levensfase (voorbeeldstatus) | Wat gebeurt er fysiek? | Actie in TOPdesk Asset Management |
|---|---|---|
| **Besteld / Verwacht** | Apparaat is ingekocht en onderweg van leverancier | Asset voorlopig registreren (of automatisch inlezen via leveranciersimport) |
| **In voorraad** | Apparaat ligt geconfigureerd en gecontroleerd op de IT-opslaglocatie | Locatie = voorraadkast/magazijn; geen persoon gekoppeld |
| **In gebruik** | Apparaat is uitgereikt aan een medewerker of staat actief in productie | Persoon (of vaste werkplek/serverlocatie) en uitgiftedatum koppelen |
| **Defect / In reparatie** | Apparaat is stuk of opgestuurd voor garantieherstel | Status wijzigen, reparatieticket koppelen; leenapparaat als apart asset uitgeven |
| **In controle / Heruitgifte** | Apparaat is ingeleverd bij offboarding of vervanging | Persoon ontkoppelen; controleren op schade, data wissen en opnieuw inrichten |
| **Afgevoerd / Vermist** | End-of-life (vernietigd/opgekocht) of gestolen/verloren | Status definitief bijwerken en datum/reden vastleggen; kaart bewaren voor historie |

## Relaties en koppelingen leggen in de CMDB

Losse assets zijn pas echt nuttig zodra je **relaties** vastlegt. In TOPdesk koppel je assets aan personen, locaties, andere assets en aan lopende processen:

- **Persoon en afdeling**: laat op de persoonskaart direct zien welke laptops, telefoons, toegangspassen en licenties iemand in gebruik heeft.
- **Locatie / vestiging / ruimte**: onmisbaar voor vaste werkplekken, printers, beamers, switches en servers in specifieke patchkasten.
- **Bovenliggende en onderliggende assets (impactrelaties)**: leg vast welke componenten van elkaar afhankelijk zijn. Voorbeeld: een applicatie draait op een VM (bovenliggend/onderliggend), die VM draait op een hypervisor-host, en een mobiele telefoon is gekoppeld aan een specifieke simkaart. Bij een storing of geplande wijziging zie je zo meteen welke diensten en gebruikers worden geraakt.
- **Koppelen aan meldingen en wijzigingen**:
  - **Bij meldingen**: de volledige storingshistorie blijft op het asset zichtbaar. Zie je dat dezelfde laptop voor de vierde keer uitvalt, dan kun je onderbouwd kiezen voor garantieclaim of vervanging.
  - **Bij wijzigingen**: bij een incident na een onderhoudsvenster ziet de 1e lijn direct op het asset welke wijziging recent is uitgevoerd.

Onderstaand voorbeeld laat zien hoe relaties in de CMDB direct impact en eigenaarschap zichtbaar maken voor de servicedesk:

```text output
[Dienst: Financieel ERP]
  |-- draait op -> [VM: SRV-ERP-APP01] (Beheergroep: Applicatiebeheer)
  |                  |-- draait op -> [Host: ESXI-HOST-02] (Locatie: Serverruimte A, Rack 2)
  |-- gebruikt  -> [VM: SRV-SQL-01] (Beheergroep: Databasebeheer)

[Persoon: J. van Dijk - Afdeling Financiën]
  |-- gebruikt  -> [Laptop: LT-2025-0144] (S/N: 5CG41209AB, Status: In gebruik)
  |-- gebruikt  -> [Telefoon: PH-2025-0082] -- gekoppeld aan --> [SIM: 06-xxxx]
  |-- gebruikt  -> [Licentie: Microsoft 365 E3]
```

## Gebruik bij onboarding, vervanging en offboarding

De meeste fouten in een CMDB ontstaan tijdens fysieke bewegingen van hardware. Maak de TOPdesk-update daarom een vast onderdeel van elke uitgifte, ruil en inname:

1. **Onboarding en nieuwe uitgifte**: zoek het beschikbare apparaat op uit voorraad, controleer het fysieke serienummer en de assettag tegen de kaart in TOPdesk, koppel de nieuwe medewerker en locatie, zet de status op *In gebruik* (of lokale term) en leg de uitgiftedatum vast in de melding of het verzoek.
2. **Reparatie of omruiling**: zet het defecte apparaat op status *Defect* of *In reparatie* (ontkoppel indien nodig van de gebruiker) en koppel het vervangende of leenapparaat als **apart asset** aan de gebruiker. Overschrijf nooit het serienummer van de oude kaart met het nieuwe apparaat; dan raak je de volledige historie kwijt.
3. **Verlies of diefstal**: zoek direct via de persoonskaart het serienummer, IMEI en de hostnaam op zodat beheer het apparaat kan blokkeren of wissen, en zet het asset op de juiste status (*Vermist / Gestolen*).
4. **Offboarding en inname**: open de persoonskaart van de vertrekkende medewerker om de complete lijst met uitgegeven assets te controleren. Vink elk ingeleverd item af, ontkoppel de persoon, werk de status bij (bijv. *In controle / Heruitgifte* of *Afgevoerd*) en zet het apparaat pas terug op *In voorraad* nadat het volledig is gewist, gecontroleerd en opnieuw ingericht.

## Periodieke CMDB-controle en datakwaliteit

Zelfs bij een goede werkwijze sluipen er na verloop van tijd kleine afwijkingen in een CMDB. Met vier korte, periodieke controles in TOPdesk-overzichten (bijvoorbeeld maandelijks of per kwartaal) houd je de gegevens betrouwbaar:

| Controle in TOPdesk | Wat spoor je op? | Directe herstelactie |
|---|---|---|
| **Assets op naam van uitdienst-medewerkers** | Niet-ingeleverde of niet-ontkoppelde hardware na offboarding | Navragen bij leidinggevende/HR of inname alsnog administratief verwerken |
| **Fysieke voorraad vs. status *In voorraad*** | Apparaten die zijn uitgegeven zonder TOPdesk-update | Voorraadkast steekproefsgewijs tellen en afwijkingen direct corrigeren |
| **Assets langdurig op *In reparatie* of *In controle*** | Apparaten die zijn blijven liggen bij leverancier of op werkbank | Status opvragen bij leverancier of apparaat afwerken en vrijgeven |
| **Lege sleutelvelden (serienummer, eigenaar, locatie)** | Onvolledige kaarten die niet goed vindbaar zijn bij storingen | Aanvullen vanuit MDM/Intune, factuur of fysieke sticker |

## Praktijksjabloon: checklist asset-uitgifte en inname (TOPdesk)

Gebruik deze checklist in de melding of het verzoek bij elke hardware-uitgifte of offboarding zodat de fysieke werkelijkheid en TOPdesk gelijk blijven lopen:

```text safe
=== CHECKLIST ASSET-UITGIFTE (ONBOARDING / VERVANGING) ===
Medewerker:      [Voor- en achternaam] | Afdeling / Locatie: [afdeling / vestiging]
Datum uitgifte:  [JJJJ-MM-DD] | Uitgegeven door: [naam behandelaar]

Uitgegeven assets (controleer serienummer & assettag fysiek!):
- [ ] Laptop/PC:   Tag [________] | S/N [______________] | Status in TOPdesk -> In gebruik
- [ ] Oplader/tas: Meegeleverd [ja/nee]
- [ ] Telefoon:    Tag [________] | IMEI [_____________] | SIM gekoppeld [ja/nee]
- [ ] Overig:      [bijv. dockingstation, headset, toegangspas]

TOPdesk-acties uitgevoerd:
- [ ] Persoon en vestiging/locatie gekoppeld op elke assetkaart
- [ ] Eventueel oud/defect apparaat op status Defect/Inname gezet (niet overschreven)
- [ ] Asset gekoppeld aan deze melding/aanvraag
- [ ] Ontvangst bevestigd door medewerker (handtekening / akkoord in melding)

=== CHECKLIST ASSET-INNAME (OFFBOARDING) ===
Medewerker:      [Voor- en achternaam] | Laatste werkdag: [JJJJ-MM-DD]
TOPdesk-overzicht gecontroleerd op alle gekoppelde assets: [ja/nee]

Ingeleverd en gecontroleerd:
- [ ] Laptop + oplader ontvangen | Schade: [geen / omschrijf]
- [ ] Telefoon + simkaart ontvangen | Find My / MDM-lock verwijderd: [ja/nee]
- [ ] Overige assets / licenties gecontroleerd en ingetrokken

TOPdesk-acties uitgevoerd:
- [ ] Medewerker ontkoppeld van alle ingenomen assets
- [ ] Status bijgewerkt naar [In controle / Heruitgifte / Afgevoerd]
- [ ] Ontbrekende spullen gemeld bij leidinggevende/HR en vastgelegd in de melding
```

## Veelvoorkomende fouten

- **Hardware omruilen zonder TOPdesk bij te werken ("spook-assets").** Zodra één keer een laptop wordt gewisseld zonder registratie, kloppen zowel het overzicht bij verlies als het offboarding-overzicht niet meer.
- **Een bestaande assetkaart overschrijven bij vervanging.** Door het nieuwe serienummer in de oude kaart te typen, koppel je oude storingshistorie en garantiegegevens aan een heel ander apparaat.
- **Assets niet aan meldingen koppelen.** Zonder deze koppeling zie je niet dat een specifieke lichting laptops structureel dezelfde hardwarefout vertoont.
- **Status *In voorraad* laten staan na uitgifte.** Collega's denken dan dat er nog werkplekken beschikbaar zijn terwijl de kast al leeg is.
- **Licenties, simkaarten en leenapparatuur vergeten bij offboarding.** Kijk niet alleen naar de laptop, maar controleer alle gekoppelde objecten op de persoonskaart.

## Controle achteraf

1. Komen het fysieke serienummer en de assettag exact overeen met de assetkaart in TOPdesk?
2. Zijn de juiste relaties gelegd (persoon, locatie en eventuele boven- of onderliggende assets)?
3. Staat de status van het asset juist ingesteld (*In gebruik*, *In voorraad*, *Defect*, *In controle* of *Afgevoerd*)?
4. Is het betrokken asset gekoppeld aan de relevante melding of wijziging voor een volledige historie?
5. Zijn bij offboarding álle gekoppelde assets en licenties van de persoonskaart nagelopen en bijgewerkt?

---
id: topdesk-formulieren-reserveringen-selfserviceportaal
title: TOPdesk: Selfserviceportaal, aanvraagformulieren en reserveringen
category: servicedesk
subcategory: TOPdesk en servicedesk
description: Werken met het TOPdesk Selfserviceportaal (SSP), de dienstencatalogus, gestandaardiseerde aanvraagformulieren (onboarding, rechten, hardware), verplichte velden, reserveringen/uitleen en heldere voortgangscommunicatie.
kind: procedure
platform: TOPdesk (SaaS / on-premises)
difficulty: beginner
tech: [TOPdesk, ITIL, Servicedesk, SSP]
tags: [topdesk, selfserviceportaal, ssp, selfservice, formulier, formulieren, aanvraagformulier, dienstencatalogus, service catalog, service request, verzoek, verplichte velden, goedkeuring, rechtenaanvraag, onboarding, hardware, reservering, reserveringen, uitleen, leenlaptop, voortgangslijn]
wp: [B1-K1-W1, B1-K1-W2, B1-K1-W3]
related: [itil-service-request-management-fulfilment, it-servicecatalogus-ontwerp, topdesk-kennisitems-standaardantwoorden-selfservice, topdesk-asset-management-cmdb-koppelingen, topdesk-meldingen-registreren-eerste-tweedelijn]
status: practice
errorcodes: []
source: TOPdesk-documentatie en kennisbank | https://www.topdesk.com/nl/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Via het **TOPdesk Selfserviceportaal (SSP)** dienen eindgebruikers zelf standaardaanvragen in, zoeken ze kennisitems op en reserveren ze uitleenmiddelen. Voor de servicedesk betekent een goed gebruik van de dienstencatalogus en gestandaardiseerde formulieren veel minder onvolledige e-mails, snellere routering naar de juiste behandelaargroep en betere beveiliging rondom goedkeuringen. In dit artikel lees je hoe je in de praktijk omgaat met SSP-formulieren, verplichte velden, reserveringen en heldere updates via de voortgangslijn.

> [!VERIFIEER] Welke tegels, formulieren, verplichte velden, goedkeuringsstromen en of de module Reserveringen/Uitleen actief zijn op het Selfserviceportaal, verschilt per TOPdesk-inrichting. Controleer altijd welke formulieren en autorisatieregels binnen jouw organisatie van toepassing zijn.

## Dienstencatalogus en gestandaardiseerde aanvraagformulieren

Een losse e-mail als *"Hoi, er begint maandag iemand bij ons, kun je alles even regelen?"* kost de servicedesk al snel drie tot vier heen-en-weer berichten. Gestandaardiseerde formulieren in de **dienstencatalogus** lossen dit op door direct de juiste vragen verplicht uit te vragen en de aanvraag automatisch in het goede proces (melding of wijziging met vaste deelactiviteiten) te routeren.

| Veelgebruikt SSP-formulier | Typische verplichte gegevens | Waar let je als servicedesk extra op? |
|---|---|---|
| **Nieuwe medewerker (onboarding)** | Volledige naam, startdatum, afdeling/locatie, leidinggevende, referentiegebruiker, hardwarekeuze | Is de aanvraag op tijd binnen (doorlooptijd levering/inrichting)? Klopt de referentiegebruiker voor rechten? |
| **Rechten- of applicatieaanvraag** | Naam medewerker, exacte applicatie/map/mailbox, rechtenniveau (lezen/bewerken), reden | Is expliciete goedkeuring van de data-eigenaar of leidinggevende geregistreerd? |
| **Hardware- of werkplekaanvraag** | Standaardartikel uit catalogus, kostenplaats, afleverlocatie, budgetgoedkeuring | Past het verzoek binnen de standaardcatalogus of is uitzonderingsgoedkeuring nodig? |
| **Uitdiensttreding (offboarding)** | Laatste werkdag/tijdstip, bestemming mailbox en bestanden, afspraak inleveren hardware | Direct koppelen aan CMDB-assetoverzicht en blokkeermoment van account afstemmen |

> [!WAARSCHUWING] Ken nooit rechten toe op mappen, gedeelde mailboxen of bedrijfsapplicaties uitsluitend op basis van een verzoek van een collega zonder aantoonbare goedkeuring van de aangewezen eigenaar of leidinggevende (via de SSP-goedkeuringsstap of een vastgelegd akkoord volgens het autorisatiebeleid).

### Verschil tussen vrije e-mail en SSP-formulier in de praktijk

Onderstaand voorbeeld laat zien waarom verplichte velden in een TOPdesk-formulier direct meerdere mailrondes besparen:

```text output
[Zonder formulier - vrije e-mail]
"Hoi IT, maandag begint Lotte op onze afdeling. Kunnen jullie haar laptop,
mail en toegang tot de afdelingsschijf regelen? Alvast bedankt! - Peter"
-> Ontbreekt: achternaam, afdeling, locatie, referentiegebruiker, soort laptop,
   telefoon nodig ja/nee, kostenplaats en goedkeuring budgethouder.

[Met gestandaardiseerd SSP-formulier "Nieuwe medewerker"]
Voor- en achternaam:  Lotte Vermeulen
Startdatum:           2026-12-14 (vestiging Utrecht)
Afdeling / Functie:   Klantenservice / Medewerker Backoffice
Leidinggevende:       P. Jansen (automatisch akkoord vastgelegd)
Referentiegebruiker:  S. de Groot (voor standaard rechten & gedeelde mailboxen)
Hardware:             Standaard laptop 14" + headset (ophalen bij balie Utrecht)
-> Direct uitvoerbaar; deelactiviteiten voor Servicedesk en Applicatiebeheer
   kunnen zonder uitstel starten.
```

## Omgaan met vrije e-mails en onvolledige formulieren

In de praktijk zullen medewerkers toch regelmatig bellen of mailen voor zaken waarvoor een SSP-formulier bestaat, of een verplicht veld ontwijken met een tekst als *"n.v.t."* of *"zie vorige collega"*.

- **Vriendelijk sturen naar het SSP**: help de gebruiker klantgericht verder, maar wijs (met een korte uitleg of directe verwijzing) op het formulier voor een volgende keer. Leg het voordeel voor de gebruiker uit: *"Via het formulier gaat de goedkeuring automatisch naar uw leidinggevende en kunnen wij uw aanvraag direct sneller verwerken."*
- **Ontbrekende info in één keer opvragen**: controleer eerst het héle formulier voordat je reageert. Vraag alle ontbrekende details gebundeld in één genummerd bericht op en zet de aanvraag zo nodig tijdelijk op wachten op gebruiker.
- **Doorlooptijd realistisch bewaken**: controleer direct of de gewenste opleverdatum haalbaar is binnen de afgesproken levertijd (bijv. 5 werkdagen voor een nieuwe werkplek). Zo niet, communiceer dit meteen met de aanvrager in plaats van op de startdag zelf.
- **Structurele formulierknelpunten melden**: merk je dat gebruikers steeds hetzelfde veld verkeerd invullen omdat de vraag onduidelijk is? Geef dit door aan de TOPdesk-applicatiebeheerder zodat de hulptekst of keuzelijst op het SSP verbeterd kan worden.

## Reserveringen en uitleenbeheer in TOPdesk

Veel organisaties gebruiken TOPdesk (via Reserveringen of Asset Management) voor het uitlenen van spullen zoals leenlaptops, beamers, headsets, presentatieclickers of mobiele routers, en soms ook voor vergaderruimtes of flexwerkplekken. Een strakke routine voorkomt dat uitleenspullen zoekraken of defect bij de volgende gebruiker belanden:

1. **Controleer de reservering vooraf**: kloppen begin- en einddatum, tijdvak, locatie en beschikbaarheid van het gevraagde middel?
2. **Controleer het apparaat vóór uitgifte**: is de leenlaptop opgeladen, schoon, vrij van oude gebruikersprofielen of bestanden en compleet met oplader en muis/tas?
3. **Registreer uitgifte direct**: zet de reservering op uitgegeven (en koppel het specifieke asset/serienummer) op het moment dat de gebruiker het apparaat ophaalt — geef nooit "even snel los" iets mee zonder registratie.
4. **Bewaak de retourdatum**: controleer dagelijks de lijst met verlopen reserveringen en stuur tijdig een vriendelijke herinnering wanneer een apparaat niet op tijd terug is.
5. **Verwerk de retour volledig**: controleer op schade en accessoires, wis tijdelijke gebruikersdata / reset het apparaat volgens werkinstructie en geef het middel pas daarna weer vrij voor de volgende reservering.

## Heldere communicatie via de voortgangslijn

Via het Selfserviceportaal kijken eindgebruikers zelf mee met de status en de **voortgangslijn** van hun aanvraag. Goede communicatie op de voortgangslijn voorkomt onnodige belletjes ("Hoe staat het ervoor?"):

- **Noem de concrete fase**: zeg niet alleen *"In behandeling"*, maar bijvoorbeeld *"Goedkeuring ontvangen; account is aangemaakt en de laptop staat klaar voor inrichting"*.
- **Geef een realistische verwachting**: noem wanneer de gebruiker iets kan verwachten (bijv. *"Uiterlijk donderdag om 14:00 ontvangt u bericht wanneer u de laptop kunt ophalen"*).
- **Sluit helder af**: bevestig wat er is opgeleverd (inclusief eventuele eerste-inloginstructie of verwijzing naar een SSP-kennisitem).

### Overzicht: vaste afhandelstappen voor een standaardaanvraag

| Stap | Focus van de servicedesk | Wat leg je vast in TOPdesk? |
|---|---|---|
| **1. Intake en volledigheid** | Controleren of alle velden logisch zijn ingevuld en of de datum haalbaar is | Eventuele aanvullende vragen op de voortgangslijn |
| **2. Autorisatie toetsen** | Controleren of verplichte goedkeuring van eigenaar/budgethouder binnen is | Goedkeuringstatus of vastgelegd akkoord |
| **3. Werk verdelen** | Controleren of alle nodige deelactiviteiten bij de juiste groepen staan | Behandelaargroep en planning per deelstap |
| **4. Uitvoeren en bijwerken** | Account, rechten of hardware inrichten en direct registreren | Koppeling met CMDB-asset, licentie of gebruikersaccount |
| **5. Opleveren en bevestigen** | Aanvrager én ontvanger informeren inclusief startinstructie | Duidelijke oplevertekst op voortgangslijn en afmelding |

## Praktijksjablonen: voortgangsupdate en uitleen-herinnering

Gebruik onderstaand sjabloon wanneer een SSP-aanvraag aanvullende gegevens of goedkeuring nodig heeft:

```text safe
Beste [Voornaam],

Bedankt voor uw aanvraag [aanvraagnummer] ([bijv. Rechtenaanvraag gedeelde mailbox / Onboarding nieuwe medewerker]) via het Selfserviceportaal.

Om uw aanvraag direct goed te kunnen uitvoeren, ontbreken er nog twee gegevens:
1. [Bijv. De volledige naam van de referentiegebruiker of het exacte pad van de afdelingsmap.]
2. [Bijv. Het akkoord van de eigenaar/leidinggevende [naam] op het gevraagde rechtenniveau (lezen/bewerken).]

Zodra wij deze gegevens via een reactie op deze aanvraag ontvangen, pakken wij de uitvoering direct op. De verwachte doorlooptijd na compleetheid is [X werkdagen volgens afspraak].

Met vriendelijke groet,
[Jouw naam] - IT Servicedesk
```

Voorbeeld van een korte, klantvriendelijke retourherinnering voor een gereserveerd uitleenapparaat:

```text output
Beste [Voornaam],

Volgens reservering [reserveringsnummer] had u [bijv. leenlaptop LT-LEEN-04 inclusief oplader] in bruikleen tot [datum en tijdstip].

Wij hebben het apparaat nog niet retour mogen ontvangen, terwijl het binnenkort weer gereserveerd staat voor een collega. Kunt u aangeven wanneer u het apparaat vandaag kunt inleveren bij de IT-balie, of wilt u laten weten als u de uitleenperiode wilt verlengen?

Alvast bedankt voor uw reactie!

Met vriendelijke groet,
[Jouw naam] - IT Servicedesk
```

## Veelvoorkomende fouten

- **Rechten toekennen zonder vastgelegde goedkeuring.** Zonder controleerbaar akkoord van de eigenaar of leidinggevende ontstaan beveiligings- en auditrisico's.
- **Uitleenapparatuur meegeven buiten het reserveringssysteem om.** Een leenlaptop "even voor een uurtje" meegeven zonder registratie zorgt ervoor dat spullen verdwijnen en dubbele boekingen ontstaan.
- **Leenapparatuur zonder controle opnieuw uitlenen.** Een lege accu, ontbrekende oplader of nog ingelogd account van de vorige gebruiker is zowel onprofessioneel als een privacyrisico.
- **Onduidelijke berichten op de voortgangslijn.** Korte interne kreten zoals *"Wacht op 2e lijn"* zeggen een eindgebruiker weinig en leiden tot extra telefoontjes.
- **Nooit feedback geven op onhandige SSP-formulieren.** Als gebruikers structureel verkeerde velden invullen, los je dat niet op door het elke keer handmatig te corrigeren, maar door het formulier te laten verbeteren.

## Controle achteraf

1. Is voor de standaardaanvraag het juiste formulier/verzoektype gebruikt en zijn alle verplichte gegevens compleet en logisch ingevuld?
2. Is bij rechten-, account- of budgetaanvragen de vereiste goedkeuring aantoonbaar vastgelegd voordat de uitvoering start?
3. Bevat de voortgangslijn duidelijke, voor de gebruiker begrijpelijke updates met een concrete vervolgstap of oplevermoment?
4. Zijn uitgegeven en geretourneerde uitleenmiddelen direct bijgewerkt in de reservering en gecontroleerd op volledigheid, schade en opschoning?
5. Zijn terugkerende onduidelijkheden in SSP-formulieren doorgegeven aan de TOPdesk-beheerder voor verbetering?
