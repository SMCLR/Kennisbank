---
id: oefen-ont-contextdiagram
title: "Oefenopdracht: Contextdiagram van een bestaand systeem"
category: oefenopdrachten
subcategory: Documentatie en diagrammen
description: "Oefen het maken van een contextdiagram dat laat zien welke externe partijen en systemen met een applicatie gegevens uitwisselen."
kind: template
platform: Platformonafhankelijk
difficulty: beginner
tech: [Visio, draw.io]
tags: [oefenopdracht, oefening, contextdiagram, systeemgrens, interfaces, externe-partijen, documentatie, ontwerp]
labs: [Tekenprogramma of diagramtool, Lege tekening of document, Beschrijving van de gekozen applicatie, Overzicht van externe partijen en systemen, Lijst met uitgewisselde gegevens]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert de grenzen van een systeem vastleggen en de externe partijen die gegevens met het systeem uitwisselen zichtbaar maken in een diagram.

## De opdracht
1. Kies een bestaande applicatie waarmee je werkt, bijvoorbeeld een ticketsysteem of een salarisadministratie. Schrijf in een zin op wat het systeem doet.
2. Teken het systeem als één blok in het midden. Gebruik geen interne componenten.
3. Zet de externe partijen eromheen: gebruikers, andere systemen, leveranciers en externe diensten. Noteer bij elke pijl welke gegevens of berichten lopen.
4. Controleer of elke pijl een richting heeft en of elke externe partij een naam en een rol heeft.

## Beoordelingscriteria
- De systeemgrens is duidelijk en bevat alleen het systeem zelf.
- Elke externe partij heeft een pijl met een beschrijving van de uitwisseling.
- Het diagram is leesbaar zonder uitleg van de maker.

## Verwachte uitkomst
Je hebt een contextdiagram van één pagina dat in een minuut uitlegt wat het systeem doet en met wie het communiceert.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-ont-netwerkschema-locatie
title: "Oefenopdracht: Netwerkschema van een kantoorlocatie"
category: oefenopdrachten
subcategory: Documentatie en diagrammen
description: "Oefen het tekenen van een netwerkschema met segmenten, verbindingen en IP-adresbereiken voor een kantoorlocatie."
kind: template
platform: Platformonafhankelijk
difficulty: beginner
tech: [draw.io, IP-adresplan]
tags: [oefenopdracht, oefening, netwerkschema, vlan, ip-adressering, segmentatie, documentatie, ontwerp]
labs: [Tekenprogramma of diagramtool, Adresplan met IP-bereiken, Lijst met apparaten en verbindingssnelheden, Spreadsheet voor de segmenttabel]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je oefent het vastleggen van de netwerkopbouw van een locatie zodat een beheerder snel ziet welke apparaten waar hangen.

## De opdracht
1. Beschrijf een fictief kantoor met twee verdiepingen, een serverruimte, een wifi-netwerk voor gasten en een netwerk voor werkplekken.
2. Teken de router, firewall, switches en access points. Geef elk segment een VLAN-nummer en een IP-adresbereik.
3. Teken de verbindingen tussen de apparaten en noteer de snelheid van elke verbinding.
4. Maak een tabel met per segment het doel, het bereik en de toegestane verkeersrichting.

```text
Segment | VLAN | Bereik          | Doel              | Toegestaan
Werk    | 10   | 10.10.10.0/24   | Werkplekken       | Internet, fileserver
Gasten  | 30   | 10.10.30.0/24   | Gastennetwerk     | Alleen internet
```

## Beoordelingscriteria
- Elk segment heeft een uniek VLAN-nummer en een niet-overlappend IP-bereik.
- De verbindingen en de snelheden zijn volledig en consistent.
- De tabel geeft per segment duidelijk aan wat is toegestaan.

## Verwachte uitkomst
Je hebt een netwerkschema met tabel dat als basis kan dienen voor een beheerdocument van de locatie.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-ont-runbook-structuur
title: "Oefenopdracht: Runbook opzetten voor een terugkerende handeling"
category: oefenopdrachten
subcategory: Documentatie en diagrammen
description: "Oefen het schrijven van een runbook met vaste onderdelen zodat een collega een handeling zonder hulp kan uitvoeren."
kind: template
platform: Platformonafhankelijk
difficulty: beginner
tech: [Runbook, Markdown]
tags: [oefenopdracht, oefening, runbook, procedure, werkinstructie, onderhoud, documentatie, ontwerp]
labs: [Tekstverwerker of Markdown-editor, Toegang tot een testomgeving, Lijst met vereiste beheerrechten, Voorbeeld van een bestaande werkinstructie]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert een handeling zo beschrijven dat iemand die het niet kent haar correct en veilig kan uitvoeren.

## De opdracht
1. Kies een terugkerende handeling, bijvoorbeeld het herstarten van een printserver of het verlengen van een certificaat.
2. Schrijf de vaste onderdelen op: doel, vereisten, voorbereiding, stappen, controle en terugdraaien.
3. Schrijf elke stap als één actie met het verwachte resultaat erbij. Gebruik de exacte namen van knoppen, menu's en commando's.
4. Voeg onderaan een lijst met veelvoorkomende fouten toe en wat je daarbij doet.

```text
Stap 3: Open het beheerscherm via https://beheer.intern.
Verwacht: loginpagina verschijnt. Lukt dit niet, ga naar fout 1.
```

## Beoordelingscriteria
- Het runbook bevat alle zes vaste onderdelen.
- Elke stap is één actie met een controleerbaar resultaat.
- Het terugdraaiplan is concreet en uitvoerbaar.

## Verwachte uitkomst
Je hebt een runbook dat een nieuwe collega zonder begeleiding door de handeling leidt.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-ont-sequentiediagram-aanmelding
title: "Oefenopdracht: Sequentiediagram van een aanmeldproces"
category: oefenopdrachten
subcategory: Documentatie en diagrammen
description: "Oefen het tekenen van een sequentiediagram dat de volgorde van berichten tussen gebruiker, webapplicatie en identiteitsdienst laat zien."
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [PlantUML, Mermaid]
tags: [oefenopdracht, oefening, sequentiediagram, aanmelden, single-sign-on, oauth, documentatie, ontwerp]
labs: [Sequentiediagramtool zoals PlantUML of Mermaid, Beschrijving van het aanmeldproces, Voorbeeld van een SSO-stroom, Webbrowser om de stroom te bekijken]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je oefent het vastleggen van de volgorde van berichten tussen onderdelen, zodat de werking van een proces duidelijk is voor ontwikkelaars en beheerders.

## De opdracht
1. Kies het aanmeldproces van een webapplicatie met een externe identiteitsdienst, zoals single sign-on met een token.
2. Noem de deelnemers: gebruiker, browser, webapplicatie en identiteitsdienst. Zet ze als levenslijnen boven het diagram.
3. Teken de berichten in de juiste volgorde, inclusief de verzoeken, de doorverwijzing en de tokenuitgifte. Markeer de fout situatie bij een ongeldig wachtwoord.
4. Voeg bij elk bericht een korte toelichting toe over wat er wordt meegestuurd.

```text
Gebruiker -> Browser: Open applicatie
Browser -> Webapp: GET /login
Webapp -> Identiteit: Redirect met aanvraag
```

## Beoordelingscriteria
- De volgorde van de berichten klopt met het gekozen proces.
- Alle deelnemers zijn benoemd en hebben een levenslijn.
- De foutsituatie is apart uitgewerkt.

## Verwachte uitkomst
Je hebt een sequentiediagram dat de aanmeldstroom in een oogopslag toont en kan worden gebruikt bij een beveiligingsreview.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-ont-adr-cache-keuze
title: "Oefenopdracht: Architectuurbesluit vastleggen voor een cachelaag"
category: oefenopdrachten
subcategory: Architectuur en besluiten
description: "Oefen het schrijven van een architectuurbesluit met context, alternatieven en gevolgen voor de keuze van een cachelaag."
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [ADR, Markdown]
tags: [oefenopdracht, oefening, architectuurbesluit, adr, caching, alternatieven, afwegingen, ontwerp]
labs: [Tekstverwerker of Markdown-editor, Overzicht van cachetechnieken, Gegevens over budget en beheercapaciteit, Voorbeeld van een bestaande ADR]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert een ontwerpkeuze vastleggen met de reden erachter, zodat collega's later begrijpen waarom de keuze is gemaakt.

## De opdracht
1. Beschrijf de context: een webshop heeft trage productpagina's bij piekbelasting en de database raakt overbelast.
2. Noem minimaal drie alternatieven, bijvoorbeeld een in-memory cache, een gedistribueerde cache en een CDN-laag. Benoem per alternatief de voor- en nadelen.
3. Schrijf de beslissing op en leg uit waarom deze past bij het budget en de beheercapaciteit.
4. Beschrijf de gevolgen, inclusief risico's zoals verouderde data en extra beheer.

```text
Status: Geaccepteerd
Besluit: Gedistribueerde cache met een TTL van 5 minuten.
Gevolg: Gegevens kunnen tot 5 minuten achterlopen.
```

## Beoordelingscriteria
- De context beschrijft het probleem en de randvoorwaarden.
- Er zijn minimaal drie alternatieven met voor- en nadelen.
- De gevolgen en risico's zijn expliciet benoemd.

## Verwachte uitkomst
Je hebt een korte ADR die een nieuwe collega in vijf minuten laat begrijpen waarom de cachelaag er zo uitziet.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-ont-c4-containerdiagram
title: "Oefenopdracht: C4-containerdiagram van een klantportaal"
category: oefenopdrachten
subcategory: Architectuur en besluiten
description: "Oefen het maken van een C4-containerdiagram dat de opbouw van een klantportaal in webapplicatie, API en databases toont."
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [C4-model, draw.io]
tags: [oefenopdracht, oefening, c4-model, containers, architectuur, api, database, ontwerp]
labs: [Tekenprogramma of diagramtool, Richtlijnen van het C4-model, Beschrijving van het klantportaal, Lijst met technologieën per container]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je oefent het beschrijven van de hoofdonderdelen van een softwaresysteem en hoe die met elkaar samenwerken, op het niveau van containers.

## De opdracht
1. Beschrijf een klantportaal voor het inzien van facturen en het indienen van tickets.
2. Teken de containers: single-page webapplicatie, API, achtergronddienst, relationele database en een berichtenwachtrij.
3. Zet bij elke container de verantwoordelijkheid en de gebruikte technologie in een korte tekst.
4. Teken de verbindingen met een label per pijl, zoals HTTPS/JSON of SQL.

```text
Container: API
Technologie: REST, JSON over HTTPS
Verantwoordelijk voor: authenticatie, facturen, tickets
```

## Beoordelingscriteria
- Alle containers hebben een naam, een technologie en een verantwoordelijkheid.
- De verbindingen zijn voorzien van een protocol of label.
- Het diagram bevat geen componenten van het niveau daaronder.

## Verwachte uitkomst
Je hebt een C4-containerdiagram dat de hoofdopbouw van het portaal zichtbaar maakt voor ontwikkelaars en beheerders.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-ont-architectuurprincipes-opstellen
title: "Oefenopdracht: Architectuurprincipes opstellen voor een organisatie"
category: oefenopdrachten
subcategory: Architectuur en besluiten
description: "Oefen het opstellen van een kleine set architectuurprincipes die ontwerpkeuzes in een organisatie richting geven."
kind: template
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuurprincipes, ADR]
tags: [oefenopdracht, oefening, architectuurprincipes, richtlijnen, standaardisatie, governance, besluitvorming, ontwerp]
labs: [Tekstverwerker of Markdown-editor, Profiel van een organisatie van 300 medewerkers, Overzicht van bestaande cloud- en on-premise-systemen, Voorbeeld van een principelijst]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert richtinggevende principes formuleren die consistente ontwerpkeuzes mogelijk maken zonder elk besluit vooraf te laten goedkeuren.

## De opdracht
1. Kies een organisatie van circa 300 medewerkers met een mix van cloud- en on-premise-systemen.
2. Formuleer vijf principes. Schrijf per principe de formulering, de reden en de consequentie.
3. Maak van elk principe een meetbare uitspraak, bijvoorbeeld: nieuwe applicaties draaien in de cloud, tenzij een uitzondering is goedgekeurd.
4. Beschrijf hoe een team een uitzondering aanvraagt en wie daarover beslist.

```text
Principe 2: Gegevens worden op één plek vastgelegd.
Reden: Dubbele administratie leidt tot fouten.
Consequentie: Bestaande kopieën worden per kwartaal opgeschoond.
```

## Beoordelingscriteria
- Elk principe is concreet en kan bij een ontwerp worden nagelopen.
- Elk principe heeft een reden en een consequentie.
- Het uitzonderingsproces is helder beschreven.

## Verwachte uitkomst
Je hebt een set van vijf principes die als referentiekader dient voor nieuwe architectuurbesluiten.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-ont-integratiepatroon-kiezen
title: "Oefenopdracht: Integratiepatroon kiezen tussen twee systemen"
category: oefenopdrachten
subcategory: Architectuur en besluiten
description: "Oefen het kiezen tussen synchrone en asynchrone integratie tussen een ordersysteem en een magazijnsysteem."
kind: template
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Integratiepatronen, ADR]
tags: [oefenopdracht, oefening, integratie, asynchroon, synchroon, berichtenwachtrij, koppeling, ontwerp]
labs: [Tekstverwerker of Markdown-editor, Beschrijving van het order- en magazijnsysteem, Overzicht van integratiepatronen, ADR-sjabloon]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je oefent het onderbouwd kiezen van een integratiepatroon op basis van beschikbaarheid, koppeling en beheerbaarheid.

## De opdracht
1. Beschrijf een ordersysteem dat orders aanmaakt en een magazijnsysteem dat ze moet verwerken. Het magazijn is soms enkele uren offline.
2. Werk drie patronen uit: directe REST-aanroep, gebeurtenis via een berichtenwachtrij en batchbestanden per uur.
3. Beoordeel per patroon de latency, het effect van uitval, de koppeling tussen de systemen en de bewaking.
4. Kies een patroon, motiveer de keuze en noem wat je bewust niet oplost.

```text
Gekozen: Berichtenwachtrij
Reden: Orders gaan niet verloren tijdens uitval.
Niet opgelost: Volgorde bij herstart van het magazijn.
```

## Beoordelingscriteria
- Alle drie de patronen zijn op dezelfde punten beoordeeld.
- De keuze sluit aan op de eis dat orders niet verloren gaan.
- Beperkingen van de gekozen oplossing zijn expliciet benoemd.

## Verwachte uitkomst
Je hebt een onderbouwde keuze voor een integratiepatroon die je als ADR kunt vastleggen.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-ont-backup-3-2-1
title: "Oefenopdracht: Back-upstrategie volgens de 3-2-1-regel"
category: oefenopdrachten
subcategory: Continuïteit en back-up-ontwerp
description: "Oefen het ontwerpen van een back-upstrategie met drie kopieën op twee media en één kopie buiten de deur."
kind: template
platform: Platformonafhankelijk
difficulty: beginner
tech: [3-2-1-regel, Back-upontwerp]
tags: [oefenopdracht, oefening, back-up, 3-2-1-regel, herstel, offsite, bewaartermijn, ontwerp]
labs: [Spreadsheet voor de back-uptabel, Overzicht van datasets en omvang, Notitie met bewaartermijnen en frequenties, Voorbeeld van een 3-2-1-schema]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert een back-upontwerp opzetten dat bestand is tegen hardwarefouten, ransomware en een locatieramp.

## De opdracht
1. Kies een fictief kantoor met een fileserver van 2 TB, een boekhoudsysteem en een SharePoint-achtige documentomgeving.
2. Bepaal per dataset de drie kopieën: de productiedata, een lokale back-up op een ander medium en een kopie buiten de locatie.
3. Leg per kopie het medium, de frequentie, de bewaartermijn en de plek vast.
4. Voeg een regel toe die beschrijft hoe een kopie offline of onveranderlijk wordt bewaard tegen ransomware.

```text
Kopie 1: Productie, fileserver
Kopie 2: Lokaal NAS, dagelijks, 30 dagen
Kopie 3: Cloudopslag, wekelijks, 12 weken, onveranderlijk
```

## Beoordelingscriteria
- Elke dataset heeft drie kopieën op twee verschillende media.
- Er is precies één kopie buiten de locatie.
- Frequentie en bewaartermijn zijn per kopie vastgelegd.

## Verwachte uitkomst
Je hebt een back-uptabel die aantoont dat het kantoor een locatieramp of ransomware-aanval kan overleven.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-ont-rto-rpo-bepalen
title: "Oefenopdracht: RTO en RPO bepalen per bedrijfsproces"
category: oefenopdrachten
subcategory: Continuïteit en back-up-ontwerp
description: "Oefen het bepalen van de maximale hersteltijd en het maximale dataverlies per bedrijfsproces als basis voor het continuïteitsontwerp."
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [RTO, RPO]
tags: [oefenopdracht, oefening, rto, rpo, continuiteit, bedrijfsimpact, herstel, ontwerp]
labs: [Spreadsheet of tabelprogramma, Lijst met vier bedrijfsprocessen, Beschrijving van de bedrijfsimpact per proces, Voorbeeld van een hersteleistabel]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je oefent het vertalen van bedrijfsimpact naar concrete hersteleisen, zodat techniek en management dezelfde taal spreken.

## De opdracht
1. Kies vier bedrijfsprocessen van een fictief zorgbedrijf: afspraken plannen, medicatieoverzicht, salarisverwerking en intern nieuws.
2. Bepaal per proces hoeveel uur uitval acceptabel is (RTO) en hoeveel data mag verloren gaan, uitgedrukt in tijd (RPO).
3. Beschrijf de bedrijfsimpact per proces in één zin, zoals kosten, veiligheid of wettelijke verplichting.
4. Leg de uitkomsten vast in een tabel en markeer welke processen een hot standby nodig hebben.

```text
Proces: Medicatieoverzicht
RTO: 1 uur
RPO: 5 minuten
Impact: Patiëntveiligheid
```

## Beoordelingscriteria
- Elk proces heeft een RTO en een RPO in concrete eenheden.
- De onderbouwing koppelt de eisen aan bedrijfsimpact.
- De tabel maakt zichtbaar welke processen zwaardere maatregelen vragen.

## Verwachte uitkomst
Je hebt een tabel met hersteleisen die als input dient voor de keuze van back-up- en failoveroplossingen.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-ont-failover-webapplicatie
title: "Oefenopdracht: Failover-ontwerp voor een webapplicatie"
category: oefenopdrachten
subcategory: Continuïteit en back-up-ontwerp
description: "Oefen het ontwerpen van een failover voor een webapplicatie met load balancer, meerdere instanties en een replicerende database."
kind: template
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Load balancer, Databasereplicatie]
tags: [oefenopdracht, oefening, failover, load-balancer, replicatie, hoge-beschikbaarheid, herstel, ontwerp]
labs: [Tekenprogramma of diagramtool, Beschrijving van de webapplicatie, Overzicht van RTO- en RPO-eisen, Documentatie van de load balancer, Testomgeving voor het testscenario]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert een webapplicatie zo ontwerpen dat één uitvallend onderdeel niet tot volledige onbeschikbaarheid leidt.

## De opdracht
1. Beschrijf een webapplicatie met twee applicatieservers, één databaseserver en een statische bestandsopslag.
2. Teken de load balancer met health checks en bepaal per component de failovermethode: actief-actief of actief-passief.
3. Ontwerp de databasereplicatie en beschrijf wat er gebeurt bij het uitvallen van de primaire database.
4. Maak een testscenario waarin je één applicatieserver uitschakelt en verwacht gedrag beschrijft.

```text
Scenario: Applicatieserver 1 uitgeschakeld
Verwacht: Load balancer stuurt verkeer na 30 seconden naar server 2
Verwacht: Geen sessieverlies voor gebruikers
```

## Beoordelingscriteria
- Elk component heeft een beschreven failovermethode.
- Het scenario bevat een verwacht resultaat en een bijbehorende tijdsduur.
- De keuze voor de databasereplicatie is motiveerbaar met RTO en RPO.

## Verwachte uitkomst
Je hebt een failoverontwerp met een uitvoerbaar testscenario dat de beschikbaarheid van de applicatie onderbouwt.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-ont-dr-site-ontwerp
title: "Oefenopdracht: Disaster-recoverylocatie kiezen voor een ziekenhuisafdeling"
category: oefenopdrachten
subcategory: Continuïteit en back-up-ontwerp
description: "Oefen het kiezen tussen een warme, koude of hete uitwijklocatie op basis van hersteltijd en kosten."
kind: template
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [DR-strategie, Kostenafweging]
tags: [oefenopdracht, oefening, disaster-recovery, uitwijklocatie, warme-standby, koude-standby, kosten, ontwerp]
labs: [Spreadsheet voor de kostenvergelijking, Overzicht van hersteleisen RTO en RPO, Beschrijving van het patiëntenregistratiesysteem, Prijsindicatie van uitwijklocaties, Testplan voor de uitwijklocatie]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je oefent het kiezen van een disaster-recoverystrategie die past bij de hersteleisen en het budget van een organisatie.

## De opdracht
1. Beschrijf een afdeling met een patiëntenregistratiesysteem dat een RTO van vier uur en een RPO van vijftien minuten heeft.
2. Vergelijk drie varianten: koude standby, warme standby en hete standby. Noem per variant de hersteltijd, de maandelijkse kosten en het beheerwerk.
3. Kies een variant en leg de keuze uit met de hersteleisen als uitgangspunt.
4. Beschrijf hoe je de uitwijklocatie jaarlijks test zonder productie te verstoren.

```text
Variant: Warme standby
Hersteltijd: circa 2 uur
Kosten: Middelhoog, replicatie loopt continu
```

## Beoordelingscriteria
- De drie varianten zijn vergeleken op hersteltijd, kosten en beheer.
- De keuze sluit aan op de gestelde RTO en RPO.
- Er is een concreet plan om de uitwijklocatie te testen.

## Verwachte uitkomst
Je hebt een onderbouwde keuze voor een DR-strategie met een testplan dat jaarlijks uitgevoerd kan worden.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-ont-capaciteitsprognose-opslag
title: "Oefenopdracht: Capaciteitsprognose voor opslag over drie jaar"
category: oefenopdrachten
subcategory: Capaciteit en kosten
description: "Oefen het maken van een opslagprognose op basis van groeicijfers, bewaartermijnen en een veiligheidsmarge."
kind: template
platform: Platformonafhankelijk
difficulty: beginner
tech: [Excel, Capaciteitsplanning]
tags: [oefenopdracht, oefening, capaciteit, opslag, groeiprognose, bewaartermijn, veiligheidsmarge, ontwerp]
labs: [Spreadsheet zoals Excel, Historische groeicijfers van het bestand, Overzicht van bewaartermijnen, Notitie met groeibeperkende maatregelen]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert op basis van historische groei een opslagbehoefte voor de komende drie jaar berekenen, zodat aanschaf op tijd kan plaatsen.

## De opdracht
1. Ga uit van een bestand van 4 TB dat jaarlijks met 25 procent groeit en een bewaartermijn van zeven jaar heeft.
2. Maak een tabel per jaar met de nieuwe data, de cumulatieve opslag en de benodigde ruimte inclusief back-ups.
3. Voeg een veiligheidsmarge van 20 procent toe en bepaal het jaar waarin de huidige capaciteit tekortschiet.
4. Noem twee maatregelen die de groei kunnen beperken, zoals deduplicatie of archivering.

```text
Jaar | Nieuwe data | Cumulatief | Met marge
1    | 1,0 TB      | 5,0 TB     | 6,0 TB
2    | 1,25 TB     | 6,25 TB    | 7,5 TB
```

## Beoordelingscriteria
- De berekening is consistent en de rekenstappen zijn zichtbaar.
- De veiligheidsmarge en de backupruimte zijn expliciet meegenomen.
- Het jaar van het tekort is duidelijk aangegeven.

## Verwachte uitkomst
Je hebt een prognose die als onderbouwing dient voor een investeringsvoorstel voor opslag.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-ont-tco-vergelijking-cloud
title: "Oefenopdracht: Total cost of ownership vergelijken voor on-premise en cloud"
category: oefenopdrachten
subcategory: Capaciteit en kosten
description: "Oefen een TCO-vergelijking van een on-premise serveromgeving met een cloudoplossing over vijf jaar."
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [TCO-model, Excel]
tags: [oefenopdracht, oefening, tco, cloudkosten, on-premise, afschrijving, licenties, ontwerp]
labs: [Spreadsheet zoals Excel, Prijslijst van hardware en cloudcompute, Overzicht van licentiekosten, Gegevens over stroom, koeling en beheeruren]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je oefent het vergelijken van de totale kosten van twee oplossingen, inclusief verborgen kosten die bij een keuze vaak worden vergeten.

## De opdracht
1. Beschrijf een middelgrote organisatie met tien virtuele servers die nu on-premise draaien en vervangen moeten worden.
2. Bereken de kosten van on-premise: hardware, afschrijving, stroom, koeling, licenties en beheeruren over vijf jaar.
3. Bereken de cloudkosten: rekenkracht, opslag, uitgaand verkeer, licenties en beheeruren over dezelfde periode.
4. Vergelijk de totalen per jaar en noteer welke aannames het resultaat het meest beïnvloeden.

```text
Post               | On-premise  | Cloud
Hardware/afschrijving | 60.000    | 0
Cloudcompute          | 0         | 72.000
Beheeruren (per jaar) | 12.000    | 6.000
```

## Beoordelingscriteria
- Alle kostenposten van beide scenario's zijn meegenomen.
- De aannames zijn expliciet benoemd en onderbouwd.
- De gevoeligheid van het resultaat voor de belangrijkste aanname is beschreven.

## Verwachte uitkomst
Je hebt een TCO-vergelijking met aannames die laat zien onder welke voorwaarden de cloud of on-premise goedkoper is.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-ont-schaalbaarheid-piekbelasting
title: "Oefenopdracht: Schaalontwerp voor een piekbelasting bij een inschrijfactie"
category: oefenopdrachten
subcategory: Capaciteit en kosten
description: "Oefen het ontwerpen van een schaalbare opzet die een korte piek van inschrijvingen opvangt zonder de vaste kosten onnodig te verhogen."
kind: template
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Autoscaling, Load testing]
tags: [oefenopdracht, oefening, schaalbaarheid, piekbelasting, autoscaling, load-test, wachtrij, ontwerp]
labs: [Tekenprogramma of diagramtool, Beschrijving van de inschrijfsite, Load-testtool, Overzicht van schaalregels en drempelwaarden, Monitoringdashboard met latency en foutpercentage]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert een systeem ontwerpen dat in korte tijd veel extra belasting kan verwerken en daarna weer terugschaalt naar een normaal niveau.

## De opdracht
1. Beschrijf een inschrijfsite voor een cursus die op één moment duizend aanvragen per minuut ontvangt. Normaal zijn het er tien per minuut.
2. Ontwerp de schaalregels: minimum- en maximumaantal instanties, de drempelwaarde en de afkoelperiode.
3. Voeg een wachtrij toe voor de verwerking van inschrijvingen en beschrijf wat de gebruiker ziet bij een lange wachttijd.
4. Plan een load test met een doel, een belastingprofiel en een meetpunt voor succes.

```text
Testdoel: 1.000 aanvragen per minuut, 15 minuten
Succes: Foutpercentage onder 0,5 procent, p95 onder 2 seconden
```

## Beoordelingscriteria
- De schaalregels zijn concreet met getallen voor minimum, maximum en drempel.
- De wachtrij is onderbouwd en de gebruikerservaring is beschreven.
- De load test heeft meetbare succescriteria.

## Verwachte uitkomst
Je hebt een schaalontwerp en testplan dat de piek opvangt en de kosten buiten de piek beperkt.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-ont-kostenbewaking-licenties
title: "Oefenopdracht: Licentiekosten bewaken met een maandelijks overzicht"
category: oefenopdrachten
subcategory: Capaciteit en kosten
description: "Oefen het opzetten van een overzicht van softwarelicenties met gebruik, kosten per gebruiker en signaleringsgrenzen."
kind: template
platform: Platformonafhankelijk
difficulty: beginner
tech: [Excel, Licentiebeheer]
tags: [oefenopdracht, oefening, licenties, kostenbewaking, softwarebeheer, gebruik, signalering, ontwerp]
labs: [Spreadsheet zoals Excel, Overzicht van softwarepakketten en licenties, Gebruiksrapportage per pakket, Lijst met prijzen per licentie]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je oefent het bijhouden van licentiekosten zodat ongebruikte licenties en stijgende kosten tijdig opvallen.

## De opdracht
1. Kies vijf softwarepakketten in een fictief bedrijf, zoals een officepakket, een CRM-systeem, een ontwikkeltool en een beveiligingsoplossing.
2. Maak een tabel met per pakket het aantal licenties, het aantal actieve gebruikers, de prijs per licentie en de maandelijkse totaalkosten.
3. Bereken per pakket het gebruikspercentage en markeer alles onder de 70 procent.
4. Stel een signaleringsgrens in voor kostenstijging van meer dan 10 procent per kwartaal en beschrijf wie dan wordt gewaarschuwd.

```text
Pakket   | Licenties | Actief | Gebruik | Signaal
CRM      | 120       | 84     | 70%     | Nee
Ontwikkeltool | 40   | 18     | 45%     | Ja
```

## Beoordelingscriteria
- De tabel bevat alle vijf pakketten met consistente cijfers.
- Het gebruikspercentage is correct berekend en de signalen volgen uit de grens.
- De wijze van waarschuwen en de verantwoordelijke zijn benoemd.

## Verwachte uitkomst
Je hebt een maandelijks overzicht dat direct laat zien welke licenties geen waarde meer hebben.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-ont-raci-wijzigingsproces
title: "Oefenopdracht: RACI-matrix voor een wijzigingsproces"
category: oefenopdrachten
subcategory: Beheer en processen
description: "Oefen het toewijzen van rollen in een wijzigingsproces met een RACI-matrix die duidelijk maakt wie verantwoordelijk, eindverantwoordelijk, geraadpleegd en geïnformeerd is."
kind: template
platform: Platformonafhankelijk
difficulty: beginner
tech: [RACI, ITIL-wijzigingsbeheer]
tags: [oefenopdracht, oefening, raci, wijzigingsbeheer, rollen, verantwoordelijkheden, proces, ontwerp]
labs: [Spreadsheet of tabelprogramma, Beschrijving van het wijzigingsproces, Lijst met rollen en verantwoordelijkheden, Voorbeeld van een RACI-matrix]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert verantwoordelijkheden in een wijzigingsproces helder verdelen, zodat geen stap onbelegd blijft en niemand dubbel werk doet.

## De opdracht
1. Beschrijf het wijzigingsproces van een IT-afdeling in vijf stappen: indienen, beoordelen, goedkeuren, uitvoeren en evalueren.
2. Noem de rollen: wijzigingsaanvrager, service desk, change-manager, technisch specialist, beheerder en de business-eigenaar.
3. Maak een RACI-matrix met de stappen als rijen en de rollen als kolommen. Geef per cel precies één letter, en zorg dat elke stap één A heeft.
4. Controleer of de matrix geen stap zonder verantwoordelijke laat en noteer waar rollen samenvallen.

```text
Stap         | Aanvrager | Change-manager | Specialist
Beoordelen   | I         | A              | C
Uitvoeren    | I         | I              | R
```

## Beoordelingscriteria
- Elke stap heeft precies één eindverantwoordelijke (A).
- Alle rollen en stappen zijn in de matrix opgenomen.
- Samenvallende rollen zijn expliciet benoemd en gemotiveerd.

## Verwachte uitkomst
Je hebt een RACI-matrix die als bijlage bij het wijzigingsbeleid kan worden opgenomen.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-ont-servicecatalogus-opzet
title: "Oefenopdracht: Servicecatalogus opzetten voor een interne IT-afdeling"
category: oefenopdrachten
subcategory: Beheer en processen
description: "Oefen het opzetten van een servicecatalogus met diensten, eigenaren, servicetijden en leveringsafspraken."
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Servicecatalogus, ITIL]
tags: [oefenopdracht, oefening, servicecatalogus, dienstverlening, servicetijden, sla, eigenaarschap, ontwerp]
labs: [Tekstverwerker of spreadsheet, Overzicht van IT-diensten, Gegevens over servicetijden en levertijden, Lijst met meetbare doelstellingen]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je oefent het beschrijven van IT-diensten op een manier die gebruikers begrijpen en die afdelingen intern kunnen aanspreken.

## De opdracht
1. Kies een interne IT-afdeling die diensten levert aan vijfhonderd medewerkers, zoals accountbeheer, laptops, netwerktoegang en printen.
2. Beschrijf per dienst: doel, eigenaar, servicetijden, aanvraagwijze en gewenste levertijd.
3. Maak onderscheid tussen standaarddiensten en diensten op aanvraag, en noteer waarvoor de gebruiker betaalt of niet.
4. Voeg per dienst één meetbare servicedoelstelling toe, zoals responstijd of beschikbaarheid.

```text
Dienst: Nieuwe laptop
Eigenaar: Clientbeheer
Servicetijden: Ma-vr 08:00-17:00
Levertijd: 5 werkdagen
```

## Beoordelingscriteria
- Elke dienst heeft een eigenaar, servicetijden en een levertijd.
- Standaard en op aanvraag zijn duidelijk gescheiden.
- Elke dienst heeft een meetbare doelstelling.

## Verwachte uitkomst
Je hebt een servicecatalogus van vijf diensten die gebruikers in één overzicht kunnen raadplegen.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-ont-monitoring-alarmering
title: "Oefenopdracht: Monitoring- en alarmeringsontwerp voor een database"
category: oefenopdrachten
subcategory: Beheer en processen
description: "Oefen het kiezen van meetpunten en alarmdrempels voor een productiedatabase, met onderscheid tussen waarschuwing en kritiek alarm."
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Monitoring, Alarmering]
tags: [oefenopdracht, oefening, monitoring, alarmering, drempelwaarde, databasebeheer, meetpunten, ontwerp]
labs: [Monitoringtool of dashboard, Overzicht van de productiedatabase, Lijst met meetpunten en drempelwaarden, Rooster van dienstdoende beheerders]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je leert welke meetpunten er toe doen en bij welke waarden iemand moet worden gewaarschuwd, zonder de beheerder te overspoelen met meldingen.

## De opdracht
1. Beschrijf een productiedatabase voor een klantenportaal met een gemiddelde belasting en pieken aan het einde van de maand.
2. Kies vijf meetpunten, zoals CPU-belasting, opslagruimte, aantal open verbindingen, replicatievertraging en het aantal mislukte inlogpogingen.
3. Stel per meetpunt een waarschuwingsdrempel en een kritieke drempel in, met de duur die de waarde moet aanhouden.
4. Beschrijf wie per niveau wordt gewaarschuwd en binnen welke termijn er gereageerd moet worden.

```text
Meetpunt: Opslag
Waarschuwing: boven 80 procent, 10 minuten
Kritiek: boven 90 procent, 5 minuten
Ontvanger: Dienstdoende beheerder
```

## Beoordelingscriteria
- Elk meetpunt heeft een waarschuwing en een kritieke drempel met een duur.
- De drempels houden rekening met de piek aan het einde van de maand.
- De ontvangers en reactietermijnen zijn per niveau benoemd.

## Verwachte uitkomst
Je hebt een alarmeringstabel die zorgt dat de juiste persoon op het juiste moment wordt gewaarschuwd.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.

---
id: oefen-ont-overdracht-beheer
title: "Oefenopdracht: Overdracht van een systeem naar het beheerteam"
category: oefenopdrachten
subcategory: Beheer en processen
description: "Oefen het opstellen van een overdrachtsdocument waarmee een ontwikkelteam een systeem overdraagt aan het beheerteam."
kind: template
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Overdrachtsdocument, Checklist]
tags: [oefenopdracht, oefening, overdracht, beheer, kennisoverdracht, checklist, verantwoordelijkheid, ontwerp]
labs: [Tekstverwerker of Markdown-editor, Checklist voor overdracht, Toegang tot het beheerportaal, Overzicht van architectuur en afhankelijkheden, Planning van de overgangsperiode]
wp: []
related: []
status: unverified
errorcodes: []
---
## Doel
Je oefent het vastleggen van alles wat een beheerteam nodig heeft om een systeem veilig over te nemen, zodat kennis niet bij één persoon blijft.

## De opdracht
1. Beschrijf een intern systeem voor orderverwerking dat na zes maanden van het ontwikkelteam naar het beheerteam gaat.
2. Maak een checklist met onderdelen als architectuur, afhankelijkheden, toegangsrechten, back-up, bewaking en contactpersonen.
3. Leg per onderdeel vast waar de documentatie staat en wie de kennis heeft gedeeld.
4. Beschrijf een overgangsperiode van twee weken waarin het ontwikkelteam bereikbaar blijft, en de criteria waarop de overdracht als afgerond geldt.

```text
Onderdeel: Toegangsrechten
Locatie: Beheerportaal, sectie 4
Kennisdrager: Ontwikkellead, sessie 12 maart
Status: Gereed
```

## Beoordelingscriteria
- Alle zes onderdelen van de checklist zijn ingevuld met locatie en kennisdrager.
- De overgangsperiode en de afrondingscriteria zijn concreet.
- Er is een duidelijke eigenaar voor elk open punt na de overdracht.

## Verwachte uitkomst
Je hebt een overdrachtsdocument en checklist waarmee het beheerteam het systeem zelfstandig kan voortzetten.

> [!VERIFIEER] Oefensjabloon zonder bron. Controleer de stappen in je eigen omgeving.
