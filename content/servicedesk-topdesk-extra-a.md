---
id: servicedesk-topdesk-overzichtslijsten-persoonlijke-filters
title: TOPdesk overzichtslijsten en persoonlijke filters instellen
category: servicedesk
subcategory: TOPdesk Beheer
description: Richt persoonlijke selecties, kolommen en filteroverzichten in TOPdesk in om dagelijkse meldingen op prioriteit en behandelaarsgroep te sturen.
kind: procedure
platform: TOPdesk SaaS / Platformonafhankelijk
difficulty: beginner
tech: [TOPdesk, ITSM, ITIL, Servicedesk]
tags: [topdesk, overzichtslijst, selectie, filter, dashboard, behandelaarsgroep, incidentbeheer, werkvoorraad, servicedesk, sla, queue, view]
wp: [B1-K2-W1, B1-K2-W2]
related: [topdesk-meldingen-registreren-eerste-tweedelijn, topdesk-sla-statussen-doorlooptijd-bewaken, servicedesk-topdesk-herhalende-meldingen-signaleren-trend, sla-kpi-afspraken]
status: practice
errorcodes: []
source: TOPdesk Documentatie Selecties en Overzichten | https://www.topdesk.com/nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik persoonlijke filters en overzichtslijsten in TOPdesk om direct overzicht te houden op je eigen werkvoorraad, de groepswachtrij en meldingen die bijna hun streefdatum overschrijden. Zo voorkom je dat meldingen zonder behandelaar blijven liggen en werk je consequent volgens SLA-prioriteit.

## Veelgebruikte filters en kolommen

Richt minimaal drie vaste selecties in: je eigen openstaande meldingen, onverdeelde meldingen van je behandelaarsgroep en meldingen met een naderende streefdatum.

| Selectienaam | Filtercriteria | Aanbevolen sortering | Gebruiksmoment |
| :--- | :--- | :--- | :--- |
| Mijn open meldingen | Behandelaar = ingelogde behandelaar; Afgehandeld = Nee | Streefdatum oplopend | Start van werkdag en na elke afgehandelde melding |
| Groepswachtrij onverdeeld | Behandelaarsgroep = Servicedesk 1e lijn; Behandelaar = leeg; Afgehandeld = Nee | Prioriteit aflopend, daarna Streefdatum | Continu bewaken tijdens balie- en telefoondienst |
| SLA-risico binnen 4 uur | Afgehandeld = Nee; On hold = Nee; Streefdatum binnen 4 uur | Streefdatum oplopend | Elk uur controleren en direct escaleren indien nodig |
| Wachtend op gebruiker | Status = In afwachting van melder; Afgehandeld = Nee | Laatst gewijzigd oplopend | Einde van de dag nabellen of herinnering sturen |

## Stappenplan filter en selectie aanmaken

1. Open in TOPdesk de module **Meldingenbeheer** en klik op **Overzicht meldingen**.
2. Klik op de knop **Filteren** en stel de gewenste criteria in (bijvoorbeeld behandelaarsgroep, status en `Afgehandeld = Nee`).
3. Pas via **Kolommen instellen** de zichtbare velden aan: kies minimaal `Nummer`, `Korte omschrijving`, `Melder`, `Status`, `Prioriteit`, `Streefdatum` en `Behandelaar`.
4. Sla het filter op via **Opslaan als selectie**, geef een herkenbare naam en kies of de selectie alleen voor jou of voor je hele behandelaarsgroep zichtbaar is.
5. Voeg de opgeslagen selectie als widget toe op je TOPdesk-startpagina (Dashboard) zodat je direct aantallen ziet.

```text safe
Selectienaam : SD1 - Onverdeeld en SLA-risico
Module       : Meldingenbeheer (Eerste- en tweedelijnsmeldingen)
Criteria     :
  - Behandelaarsgroep IS "Servicedesk 1e lijn"
  - Behandelaar IS LEEG
  - Afgehandeld IS "Nee"
  - On hold IS "Nee"
Sortering    : 1) Prioriteit (P1 naar P4), 2) Streefdatum (vroegst eerst)
Kolommen     : Nummer | Prio | Streefdatum | Status | Object | Korte omschrijving
```

> [!VERIFIEER] De exacte namen van knoppen, filtervelden en dashboardwidgets verschillen per TOPdesk-versie en de rechten die je TOPdesk-beheerder heeft toegekend. Controleer bij je applicatiebeheerder of je gedeelde selecties voor je groep mag aanmaken.

## Voorbeeld

Hieronder zie je een voorbeeld van een gesorteerde overzichtslijst voor de behandelaarsgroep `Servicedesk 1e lijn` tijdens een ochtenddienst in de omgeving `contoso.local`.

```text output
Nummer      Prio  Streefdatum       Status               Object        Korte omschrijving
M2612-0104  P1    02-12-2026 11:45  In behandeling       SRV-01        Netwerkshares op 10.20.10.5 niet bereikbaar
M2612-0109  P2    02-12-2026 13:00  Aangemeld            PC-FIN-14     Aanmelden op domein contoso.local faalt
M2612-0112  P3    02-12-2026 16:30  Aangemeld            PRN-2E-02     Netwerkprinter reageert niet op printopdrachten
M2612-0098  P3    03-12-2026 09:00  Wacht op gebruiker   LAP-HR-07     Outlook synchroniseert agenda niet volledig
```

## Veelvoorkomende fouten

- **Filteren zonder `Afgehandeld = Nee`**: hierdoor verschijnen honderden gesloten meldingen in het overzicht en raakt de lijst onwerkbaar.
- **Alleen op eigen naam filteren**: nieuwe meldingen in de groepswachtrij zonder toegewezen behandelaar blijven dan onzichtbaar voor het team.
- **Sorteren op meldingsnummer in plaats van streefdatum**: oudere P4-meldingen staan bovenaan terwijl een recente P1-melding onderaan blijft staan.
- **On hold-meldingen niet meenemen in een apart overzicht**: gepauzeerde meldingen verouderen ongemerkt zonder dat iemand ze opvolgt.

## Controle achteraf

Test een nieuwe selectie altijd door een eigen test- of voorbeeldmelding op te zoeken en te controleren of de melding exact in de verwachte lijst verschijnt:

1. Open het opgeslagen overzicht op je dashboard en vergelijk het aantal getoonde meldingen met de volledige groepswachtrij.
2. Controleer of zowel eerstelijns- als tweedelijnsmeldingen zichtbaar zijn als jouw team beide behandelt.
3. Pas een status aan naar `Afgehandeld` of `On hold`, ververs het overzicht met `F5` en controleer dat de melding uit de actieve werklijst verdwijnt.
---
id: servicedesk-topdesk-herhalende-meldingen-signaleren-trend
title: Herhalende meldingen signaleren en trendanalyse uitvoeren in TOPdesk
category: servicedesk
subcategory: Probleembeheer
description: Herken terugkerende incidenten in TOPdesk met rapportages en categoriefilters zodat je tijdig een probleemkaart aanmaakt en structurele oorzaken oplost.
kind: procedure
platform: TOPdesk SaaS / Platformonafhankelijk
difficulty: gemiddeld
tech: [TOPdesk, ITIL, Problem Management, PowerShell]
tags: [topdesk, trendanalyse, herhalende meldingen, problem management, probleembeheer, rapportage, categorie, root cause, incident, servicedesk, kpi, csv]
wp: [B1-K2-W2, B1-K3-W1]
related: [itil-incident-probleem-wijziging, servicedesk-topdesk-overzichtslijsten-persoonlijke-filters, servicedesk-topdesk-hoofdmelding-deelmelding-structuur, kennisartikel-schrijven-kb]
status: practice
errorcodes: []
source: TOPdesk Documentatie Rapportages en Probleembeheer | https://www.topdesk.com/nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik trendanalyse in TOPdesk om terugkerende incidenten vroegtijdig op te sporen in plaats van steeds opnieuw dezelfde workaround toe te passen. Zodra meerdere gebruikers hetzelfde probleem ervaren, escaleer je de trend naar Probleembeheer voor een structurele oplossing (root cause).

## Signalen en drempelwaarden voor trendanalyse

Spreek binnen de servicedesk vaste drempelwaarden af zodat elke medewerker weet wanneer een reeks incidenten moet leiden tot een probleemmelding of kennisartikel.

| Signaaltype | Praktische drempelwaarde | Eerste actie servicedesk | Vervolgstap |
| :--- | :--- | :--- | :--- |
| Zelfde subcategorie | 5 of meer meldingen binnen 7 dagen | Controleer of een bekend defect of update speelt | Probleemkaart aanmaken of aanvullen |
| Zelfde CI of server | 3 of meer incidenten in 14 dagen | Vergelijk foutmeldingen en tijdstippen | Eskaleren naar systeembeheer / 2e lijn |
| Zelfde afdeling of subnet | 4 meldingen op dezelfde werkdag | Controleer lokale switch, Wi-Fi of VLAN | Hoofdmelding aanmaken bij lopende storing |
| Veel gebruikersvragen | 10 vragen per maand over een functie | Controleer bestaand kennisartikel | Kennisartikel (KB) en SSP-formulier verbeteren |

## Werkwijze in TOPdesk en snelle CSV-analyse

1. Open in TOPdesk **Rapportages** en kies een standaardrapport zoals *Meldingen per categorie en subcategorie* over de afgelopen 30 dagen.
2. Filter op `Soort melding = Incident` (sluit standaardaanvragen en informatievragen uit zodat verstoringen scherp naar voren komen).
3. Groepeer op `Categorie`, `Subcategorie` en `Object (CI)` om pieken direct zichtbaar te maken.
4. Exporteer het overzicht naar CSV als je de top-5 herhalende combinaties snel wilt tellen met PowerShell.

```powershell safe
# Groepeer een geexporteerd TOPdesk-overzicht op Categorie, Subcategorie en Object
$pad = ".\topdesk-incidenten-30d.csv"
Import-Csv -Path $pad -Delimiter ';' |
    Where-Object { $_.Soort -eq 'Incident' } |
    Group-Object Categorie, Subcategorie, Object |
    Where-Object { $_.Count -ge 3 } |
    Sort-Object Count -Descending |
    Select-Object -First 10 Count, Name
```

Maak daarna in TOPdesk een voorstel of probleemkaart aan en koppel alle gevonden incidentnummers met een heldere samenvatting:

```text safe
Probleemtitel : Herhaaldelijke SMB-time-outs op bestandsserver SRV-01
Periode       : 01-11-2026 t/m 01-12-2026 (11 gekoppelde incidenten)
Betrokken CI  : SRV-01 (10.20.10.5, domein contoso.local)
Symptoom      : Gebruikers verliezen tussen 08:45 en 09:15 verbinding met H- en G-schijf
Workaround    : Netwerkverbinding opnieuw opbouwen of heraanmelden herstelt toegang tijdelijk
Verzoek       : Onderzoek naar NIC-driver, SMB-sessielimiet en eventlogs op SRV-01
```

> [!VERIFIEER] De kolomnamen in een CSV-export (zoals `Soort`, `Object` en het scheidingsteken `;` of `,`) hangen af van je TOPdesk-taalinstelling en exportprofiel. Controleer de kopregel van het bestand voordat je het script uitvoert.

## Voorbeeld

Uitvoer van het PowerShell-overzicht op een maandexport van 184 incidenten in `contoso.local`:

```text output
Count Name
----- ----
   11 Netwerk, Bestandsserver, SRV-01
    8 Werkplek, Outlook-profiel, MAIL-CONTOSO
    5 Toegang, Domeinaanmelding, DC-01
    4 Netwerk, VPN-verbinding, GW-10.20.10.5
```

Op basis van deze cijfers is `SRV-01` direct als hoogste prioriteit opgepakt voor een probleemonderzoek, en voor de 8 Outlook-meldingen is een kennisartikel geschreven.

## Veelvoorkomende fouten

- **Onnauwkeurige categorisering bij registratie**: als medewerkers alles onder `Overig` boeken, zijn trends later niet meer terug te vinden in rapportages.
- **Incidenten en aanvragen door elkaar tellen**: veel nieuwe accountaanvragen lijken dan ten onrechte op een storing.
- **Geen object (CI) koppelen**: zonder server-, applicatie- of apparaatkoppeling blijft onduidelijk welk onderdeel de oorzaak is.
- **Trend wel melden maar incidenten niet koppelen**: zonder gekoppelde meldingsnummers kan de tweede lijn de tijdstippen en voorbeelden niet reconstrueren.

## Controle achteraf

Controleer na het signaleren van een trend dat:

1. Alle gerelateerde incidenten aan de nieuwe probleemkaart of hoofdmelding zijn gekoppeld.
2. De tijdelijke workaround is vastgelegd in een vindbaar kennisartikel voor de eerstelijn.
3. Na 2 weken opnieuw een rapportage wordt gedraaid om te verifiëren of het aantal meldingen in die subcategorie daadwerkelijk is gedaald.
---
id: servicedesk-topdesk-uitgeleende-apparatuur-achterstand-opvolgen
title: Uitgeleende apparatuur en achterstallige reserveringen opvolgen in TOPdesk
category: servicedesk
subcategory: Asset- en Reserveringsbeheer
description: Beheer leenlaptops en randapparatuur in TOPdesk, signaleer verlopen retourdata en volg achterstanden gestructureerd op bij medewerkers.
kind: procedure
platform: TOPdesk SaaS / Platformonafhankelijk
difficulty: beginner
tech: [TOPdesk, Asset Management, CMDB, Servicedesk]
tags: [topdesk, reserveringen, uitlenen, leenlaptop, asset management, cmdb, retourdatum, achterstand, hardware, opvolging, servicedesk, loaner]
wp: [B1-K1-W2, B1-K2-W1]
related: [servicedesk-topdesk-overzichtslijsten-persoonlijke-filters, topdesk-meldingen-registreren-eerste-tweedelijn, topdesk-sla-statussen-doorlooptijd-bewaken, oplossing-documenteren-escaleren]
status: practice
errorcodes: []
source: TOPdesk Documentatie Reserveringenbeheer en Asset Management | https://www.topdesk.com/nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze procedure wanneer medewerkers tijdelijk leenlaptops, adapters, beamers of headsets lenen via de servicedesk. Door uitgifte en retourdatum consequent in TOPdesk vast te leggen en wekelijks op achterstanden te sturen, voorkom je voorraadtekorten en vermiste bedrijfsapparatuur.

## Statussen en escalatiestappen bij te laat inleveren

Hanteer een vast opvolgschema zodat elke medewerker dezelfde professionele en tijdige herinneringen ontvangt.

| Achterstand na retourdatum | TOPdesk-actie | Communicatiekanaal | Verantwoordelijke |
| :--- | :--- | :--- | :--- |
| 1 werkdag voor retourdatum | Automatische of handmatige herinnering | E-mail via melding of reservering | Servicedesk 1e lijn |
| 1 t/m 3 werkdagen te laat | Status bijwerken en opvolgdatum +2 dagen | E-mail + korte Teams- of belactie | Servicedesk 1e lijn |
| 4 t/m 7 werkdagen te laat | Tweede herinnering met leidinggevende in CC | E-mail + telefonisch contact | Servicedesk 1e lijn |
| Meer dan 7 werkdagen te laat | Escalatie naar teamleider IT en Assetbeheer | Officiele escalatie + eventueel apparaat blokkeren | Servicedesk-coördinator / Beheer |

## Opvolgprocedure en herinneringssjabloon

1. Open in TOPdesk **Reserveringenbeheer** (of het overzicht **Uitgeleende assets** in Asset Management) en filter op `Status = Uitgeleend` en `Geplande retourdatum kleiner dan vandaag`.
2. Controleer eerst bij de openstaande incidenten of de eigen laptop van de medewerker nog in reparatie is; verleng in dat geval de retourdatum direct in overleg met de medewerker.
3. Is de leenperiode echt verlopen, stuur dan onderstaand herinneringsbericht vanuit de TOPdesk-kaart zodat alle communicatie in het logboek staat.

```text safe
Onderwerp : Herinnering inleveren leenapparatuur - [Asset-ID] ([Reserveringsnummer])

Beste [Naam medewerker],

Volgens onze administratie in TOPdesk heb je op [Uitleendatum] de volgende apparatuur geleend:
- Apparaat  : [Type + Asset-ID, bijv. Leenlaptop LT-LOAN-04]
- Accessoires : [Oplader / laptoptas / muis]
- Afgesproken retourdatum : [Retourdatum]

De afgesproken retourdatum is inmiddels verstreken. Wil je de apparatuur uiterlijk [Nieuwe uiterste datum] inleveren bij de IT-servicedesk, of even reageren als je verlenging nodig hebt omdat je eigen werkplek nog in behandeling is?

Met vriendelijke groet,
IT Servicedesk
```

Controleer bij langdurig vermiste leenlaptops (na akkoord van je leidinggevende) wanneer het apparaat voor het laatst actief was in het domein:

```powershell safe
# Controleer laatste aanmeldtijd van een leenlaptop in Active Directory
Get-ADComputer -Identity "LT-LOAN-04" -Properties LastLogonDate, OperatingSystem, Enabled |
    Select-Object Name, Enabled, LastLogonDate, OperatingSystem
```

> [!VERIFIEER] Afhankelijk van de TOPdesk-licentie worden uitleenitems bijgehouden in **Reserveringenbeheer**, **Asset Management** of via een gekoppelde **Melding**. Stem met de TOPdesk-beheerder af welke module leidend is binnen jouw organisatie.

## Voorbeeld

Wekelijkse controle op achterstallige uitleenapparatuur bij `contoso.local` (domeincontroller `SRV-01` op `10.20.10.5`):

```text output
Reservering  Asset-ID    Medewerker     Retourdatum  Achterstand  Actie
R2611-0042   LT-LOAN-04  S. de Vries    27-11-2026   3 werkdagen  1e herinnering verzonden; AD LastLogon 01-12-2026 via SRV-01 (10.20.10.5)
R2611-0039   HDMI-ADP-9  M. Bakker      25-11-2026   5 werkdagen  2e herinnering met teamleider in CC
R2611-0051   LT-LOAN-07  A. Jansen      01-12-2026   1 werkdag    Verlengd tot 04-12-2026 i.v.m. lopende reparatie M2611-0881
```

## Veelvoorkomende fouten

- **Apparatuur meegeven zonder registratie**: bij drukte aan de balie wordt een adapter of laptop snel uitgeleend zonder naam en serienummer vast te leggen.
- **Accessoires niet apart vermelden**: de laptop komt terug, maar de USB-C-oplader of dongle ontbreekt zonder dat duidelijk is of die was meegegeven.
- **Retour ontvangen maar status niet afsluiten**: de gebruiker krijgt dan onterecht herinneringen terwijl het apparaat alweer in de kast ligt.
- **Geen visuele en technische innamecontrole**: een beschadigd scherm of vergeten gebruikersprofiel wordt pas ontdekt bij de volgende uitgifte.

## Controle achteraf

Voer bij elke ingeleverde leenlaptop direct deze innamecontrole uit voordat je de reservering op `Afgerond` zet:

1. Controleer serienummer, fysieke staat en alle uitgeleende accessoires (oplader, tas, muis).
2. Zet de assetstatus in TOPdesk terug naar `Beschikbaar` (of `In onderhoud` tot de laptop opnieuw is ingericht/gewist).
3. Ververs het achterstandenoverzicht en controleer dat de melding of reservering niet meer als openstaand wordt getoond.
---
id: servicedesk-topdesk-hoofdmelding-deelmelding-structuur
title: Hoofdmelding en deelmeldingen structureren in TOPdesk
category: servicedesk
subcategory: Incidentbeheer
description: Koppel meerdere deelmeldingen aan een hoofdmelding in TOPdesk om grootschalige storingen of complexe wijzigingsverzoeken centraal te besturen en af te melden.
kind: procedure
platform: TOPdesk SaaS / Platformonafhankelijk
difficulty: gemiddeld
tech: [TOPdesk, ITSM, ITIL, Incident Management]
tags: [topdesk, hoofdmelding, deelmelding, major incident, storing, koppelen, afmelden, communicatie, servicedesk, tweedelijn, master ticket, incidentbeheer]
wp: [B1-K2-W1, B1-K2-W2, B1-K3-W1]
related: [topdesk-meldingen-registreren-eerste-tweedelijn, topdesk-sla-statussen-doorlooptijd-bewaken, servicedesk-topdesk-herhalende-meldingen-signaleren-trend, itil-incident-probleem-wijziging]
status: practice
errorcodes: []
source: TOPdesk Documentatie Meldingenbeheer Hoofd- en Deelmeldingen | https://www.topdesk.com/nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik de structuur van een hoofdmelding met gekoppelde deelmeldingen in TOPdesk wanneer meerdere gebruikers door dezelfde storing worden geraakt (zoals een uitgevallen server, e-mailstoring of netwerkonderbreking) of wanneer een samengestelde aanvraag over meerdere behandelaarsgroepen wordt verdeeld. Zo houd je de voortgang centraal en voorkom je dubbel werk.

## Verschil tussen losse melding, hoofdmelding en deelmelding

Kies de juiste meldingsstructuur zodra je merkt dat een incident breder is dan een enkele werkplek.

| Type kaart in TOPdesk | Wanneer gebruiken | Wie werkt erin | Voordeel |
| :--- | :--- | :--- | :--- |
| Losse melding | Enkelvoudig incident of aanvraag voor een gebruiker | 1e of 2e lijn | Snel te registreren en af te handelen |
| Hoofdmelding | Overkoepelende storing met meerdere melders of meerdere sub-taken | Coördinator / 2e lijn | Een centrale waarheid voor status, oorzaak en communicatie |
| Deelmelding | Individuele gebruikersmelding of aparte deeltaak onder de hoofdmelding | 1e lijn of specialistengroep | Elke melder blijft geregistreerd en kan collectief worden geupdate |

## Werkwijze aanmaken, koppelen en collectief afmelden

1. Herken je een brede storing (bijvoorbeeld 3 of meer vergelijkbare meldingen binnen enkele minuten), maak dan een **Hoofdmelding** aan of zet de eerste goed gedocumenteerde melding om naar een hoofdmelding.
2. Vul op de hoofdmelding het getroffen `Object (CI)`, de `Prioriteit`, de `Impact` en de verantwoordelijke tweedelijns behandelaarsgroep in.
3. Koppel alle binnenkomende gebruikersmeldingen als **Deelmelding** aan deze hoofdmelding (of maak deelmeldingen aan via de knop *Nieuwe deelmelding* op de hoofdmelding).
4. Plaats technische updates alleen op de hoofdmelding en gebruik de functie voor het doorzetten van actie-updates om alle gekoppelde melders tegelijk op de hoogte te houden.
5. Zodra de storing is opgelost en geverifieerd, meld je de hoofdmelding af met een duidelijke oorzaak- en oplossingstekst en zet je de bijbehorende deelmeldingen collectief op `Afgehandeld` (tenzij voor een specifieke gebruiker nog nazorg nodig is).

```text safe
Hoofdmelding : M2612-0200 (Major Incident - P1)
Titel        : Centrale storing netwerkschijven op SRV-01 (10.20.10.5)
Publieke update voor alle gekoppelde deelmeldingen:
  - Status   : Opgelost en geverifieerd
  - Oorzaak  : SMB-service op SRV-01.contoso.local was vastgelopen na nachtelijke back-up
  - Actie    : Service herstart en back-upschema aangepast om blokkade te voorkomen
  - Verzoek  : Heropen verkenner of meld kort opnieuw aan; reageer als toegang nog faalt
```

> [!VERIFIEER] Of tekst uit de hoofdmelding automatisch wordt gekopieerd naar deelmeldingen bij afmelding, hangt af van de instellingen in TOPdesk (Meldingenbeheer-instellingen en eventuele gebeurtenissen). Controleer na de eerste update op een deelmelding of de gebruiker de melding daadwerkelijk zichtbaar krijgt.

## Voorbeeld

Structuur van een actieve hoofdmelding met drie gekoppelde deelmeldingen tijdens een storing op `SRV-01.contoso.local` (`10.20.10.5`):

```text output
Hoofdmelding: M2612-0200 | P1 | Status: Opgelost | CI: SRV-01 (10.20.10.5)
  |-- Deelmelding: M2612-0201 | Melder: K. Visser (Financien)   | Status: Afgehandeld (collectief)
  |-- Deelmelding: M2612-0202 | Melder: R. Smit (Inkoop)        | Status: Afgehandeld (collectief)
  |-- Deelmelding: M2612-0203 | Melder: L. Meijer (HR)          | Status: In behandeling (lokale cache herstellen)
```

Doordat `M2612-0203` apart open blijft staan terwijl de overige deelmeldingen collectief zijn afgemeld, gaat individuele nazorg niet verloren.

## Veelvoorkomende fouten

- **Geen losse deelmeldingen registreren voor nieuwe bellers**: je mist dan inzicht in de werkelijke impact (hoeveel afdelingen en gebruikers last hadden) en bellers krijgen geen automatische afmeldmail.
- **Technisch jargon doorzetten naar eindgebruikers**: interne aantekeningen met IP-adressen of foutcodes horen in een intern actieveld, niet in de publieke update naar melders.
- **Deelmeldingen sluiten voordat de oplossing is getest**: als de storing terugkeert moeten alle gekoppelde meldingen opnieuw worden geopend.
- **Ongelijke problemen aan een hoofdmelding hangen**: een gebruiker met een ander netwerkprobleem krijgt dan een onjuiste afmeldmelding.

## Controle achteraf

Controleer bij het sluiten van een hoofdmelding altijd deze punten:

1. Alle gekoppelde deelmeldingen hebben een passende eindstatus en de melders hebben een heldere terugkoppeling ontvangen.
2. De hoofdmelding bevat een korte samenvatting van oorzaak, doorlooptijd en eventueel een koppeling naar een probleemkaart voor structurele opvolging.
3. Eventuele uitzonderingsgevallen (gebruikers bij wie de storing nog niet weg is) staan nog open als individuele vervolgactie.
---
id: servicedesk-topdesk-externe-leverancier-escalatie-bewaken
title: Externe leveranciersescalaties registreren en bewaken in TOPdesk
category: servicedesk
subcategory: Leveranciersbeheer
description: Leg derdelijns escalaties naar externe leveranciers vast in TOPdesk met leveranciersnummer, wachtstatus en opvolgdatum zodat SLA-afspraken bewaakt blijven.
kind: procedure
platform: TOPdesk SaaS / Platformonafhankelijk
difficulty: gemiddeld
tech: [TOPdesk, ITSM, SLA, Leveranciersbeheer]
tags: [topdesk, escalatie, externe leverancier, derdelijn, sla, ola, uc, leveranciersnummer, opvolgdatum, on hold, servicedesk, vendor]
wp: [B1-K2-W2, B1-K3-W2]
related: [topdesk-sla-statussen-doorlooptijd-bewaken, sla-kpi-afspraken, oplossing-documenteren-escaleren, servicedesk-topdesk-overzichtslijsten-persoonlijke-filters]
status: practice
errorcodes: []
source: TOPdesk Documentatie Leveranciersbeheer en SLA-bewaking | https://www.topdesk.com/nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze werkwijze wanneer je een incident of hardwaredefect niet intern kunt oplossen en moet escaleren naar een externe partij (derdelijn), zoals een ISP, SaaS-leverancier of hardwarepartner. Ook na escalatie blijft de eigen servicedesk eigenaar van de communicatie richting de eindgebruiker en van de voortgangsbewaking.

## Velden en statussen bij externe escalatie

Leg bij elke overdracht aan een leverancier minimaal deze velden vast in TOPdesk, zodat collega's het dossier direct kunnen overnemen.

| TOPdesk-veld | Wat leg je vast | Waarom belangrijk |
| :--- | :--- | :--- |
| Leverancier | Naam van de externe partij (gekoppeld aan contract/UC) | Maakt rapportage op leveranciersprestaties mogelijk |
| Extern nummer | Ticket- of referentienummer van de leverancier | Nodig bij nabellen, e-mailcorrespondentie en escalatie |
| Status | `Wacht op externe leverancier` (met of zonder On hold) | Onderscheidt interne vertraging van externe wachttijd |
| Opvolgdatum | Datum en tijd voor volgende voortgangscheck | Voorkomt dat een ticket wekenlang stil blijft liggen |
| Voortgangsupdate | Laatste terugkoppeling aan de eigen eindgebruiker | Houdt de melder op de hoogte volgens interne SLA |

## Escalatiesjabloon en bewakingsritme

1. Verzamel vooraf alle bewijslast: exacte foutmelding, tijdstippen, betrokken object (CI), serienummer of contractnummer en welke diagnosestappen je al hebt uitgevoerd.
2. Dien de melding in via het leveranciersportaal of per e-mail met een gestructureerde overdrachtstekst.
3. Noteer het ontvangen externe ticketnummer direct in TOPdesk, zet de status op `Wacht op externe leverancier` en vul een concrete opvolgdatum in (bij P1/P2 binnen 2 tot 4 uur, bij P3/P4 binnen 1 tot 2 werkdagen).
4. Informeer de eindgebruiker kort over de escalatie en het verwachte volgende contactmoment.

```text safe
Leverancier      : Contoso Fiber / Hardware Partner B.V.
Contract / UC    : UC-NET-2026 (Responstijd 4 uur, herstel 8 uur)
Intern nummer    : M2612-0315
Betrokken object : SRV-01 / WAN-router 10.20.10.5 (contoso.local)
Omschrijving     : Periodiek pakketverlies (18%) op zakelijke glasvezellijn sinds 02-12-2026 08:30
Al uitgevoerd    :
  - Interne switch en bekabeling getest (geen fouten op poort Gi0/1)
  - Router herstart om 08:50, pakketverlies blijft aanwezig naar eerste hop buiten LAN
Verzoek          : Lijnmeting uitvoeren en terugkoppeling geven voor 13:00 uur
Contactpersoon   : Servicedesk Contoso (servicedesk@contoso.local)
```

> [!VERIFIEER] Of de status `Wacht op externe leverancier` de interne SLA-klok pauzeert (`On hold`), hangt af van de afspraken met de klantorganisatie en de TOPdesk-inrichting. Controleer het SLA-overzicht voordat je een melding op `On hold` zet.

## Voorbeeld

Overzicht van bewaakte externe escalaties in een aparte TOPdesk-selectie voor `Wacht op externe leverancier`:

```text output
Intern nr   Extern nr    Leverancier         Object       Prio  Opvolgdatum       Laatste actie
M2612-0315  SUP-884120   Contoso Fiber B.V.  10.20.10.5   P2    02-12-2026 13:00  Lijnmeting gestart; melder geinformeerd
M2611-0972  RMA-44219    HP Hardware Support LT-DEV-12    P3    03-12-2026 10:00  Moederbord in nalevering; leenlaptop actief
M2611-0950  CASE-77103   SaaS Mail Provider  SRV-01       P3    02-12-2026 16:00  Logbestanden contoso.local aangeleverd
```

## Veelvoorkomende fouten

- **Geen extern ticketnummer invullen**: bij een telefoontje met de leverancier moet het hele dossier opnieuw worden uitgelegd.
- **Melding uit het oog verliezen na `On hold`**: de SLA-klok staat stil, maar de eindgebruiker wacht nog steeds op een oplossing.
- **Eindgebruiker niet op de hoogte houden**: ook als de leverancier geen update geeft, verwacht de melder op het afgesproken moment een korte statusmelding.
- **Onvolledige escalatie zonder vooronderzoek**: de leverancier stuurt het ticket terug met basisvragen waardoor kostbare hersteltijd verloren gaat.

## Controle achteraf

Zodra de externe leverancier aangeeft dat het probleem is verholpen:

1. Verifieer de oplossing eerst samen met de eindgebruiker of met een eigen technische test voordat je de TOPdesk-melding sluit.
2. Leg de uiteindelijke oorzaak, leveranciersoplossing en eventuele kosten of garantieafhandeling vast in het oplossingsveld.
3. Sluit zowel de TOPdesk-melding als (indien vereist) het externe portaalticket en evalueer bij structurele overschrijdingen de SLA/UC met de contractbeheerder.
