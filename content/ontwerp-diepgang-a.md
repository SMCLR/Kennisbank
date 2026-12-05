---
id: moscow-prioritering-eisen
title: MoSCoW-prioritering van eisen toepassen
category: ontwerp
subcategory: Requirements
description: Eisen indelen in Must, Should, Could en Won't met toetsvragen, een uitgewerkt voorbeeld voor een serverrenovatie en afspraken om scope-creep te beperken.
kind: procedure
platform: Platformonafhankelijk
difficulty: beginner
tech: [Requirements, MoSCoW]
tags: [moscow, must should could wont, prioritering, prioriteren, eisen, requirements, scope, scope creep, programma van eisen, dsdm, prioritization, wensen, knock-out criteria]
wp: [P2-K1-W1]
related: [requirements-verzamelen, programma-van-eisen-sjabloon, it-leveranciersbeoordeling-matrix, technische-risicoanalyse]
status: general
source: Agile Business Consortium - MoSCoW Prioritisation | https://www.agilebusiness.org | unverified | niet live gecontroleerd
---
## Doel

MoSCoW verdeelt eisen in vier klassen, zodat opdrachtgever en uitvoerder vooraf weten wat zeker geleverd wordt en wat sneuvelt als tijd of budget krap wordt. De methode komt uit DSDM (agile projectaanpak) en werkt ook voor een gewoon IT-project.

## Wanneer gebruik je dit?

- Na het verzamelen van eisen, voordat je een leverancier of oplossing kiest.
- Als de wensenlijst groter is dan het budget.
- Bij een wijzigingsverzoek halverwege het project: in welke klasse valt de nieuwe eis en wat schuift eruit?

## De vier klassen

| Klasse | Betekenis | Toetsvraag |
|---|---|---|
| Must have | Zonder dit is de oplossing niet bruikbaar of niet toegestaan | Is de livegang zinloos of onwettig zonder dit? |
| Should have | Belangrijk, maar er is een tijdelijke omweg | Is er een workaround voor enkele weken? |
| Could have | Prettig, kleine impact als het ontbreekt | Merkt de gebruiker het nauwelijks? |
| Won't have (this time) | Bewust uitgesteld of afgewezen | Is het afgesproken dat het nu niet komt? |

> [!INFO] "Won't" betekent niet "nooit": het is "nu niet". Leg het vast zodat de wens niet opnieuw als nieuwe eis binnenkomt.

## Procedure

1. Zet alle eisen in een lijst met een uniek nummer (zie het sjabloon in het programma van eisen).
2. Haal eerst de knock-outcriteria eruit: wettelijke eisen (AVG, bewaartermijn) en harde randvoorwaarden zijn altijd Must.
3. Laat de opdrachtgever per eis de toetsvraag beantwoorden. De uitvoerder bewaakt dat niet alles Must wordt.
4. Controleer de verdeling. Een DSDM-richtlijn is dat Must-eisen maximaal ongeveer 60% van de inspanning vormen; blijft 90% Must, dan is er geen ruimte voor onvoorziene zaken.
5. Laat de opdrachtgever de lijst schriftelijk accorderen en bewaar de versie.

## Voorbeeld: vervanging van een bestandsserver

| Nr | Eis | Klasse | Reden |
|---|---|---|---|
| E-01 | Bestanden zijn dagelijks te herstellen tot 30 dagen terug | Must | Bedrijfsproces en back-upbeleid |
| E-02 | Toegang via bestaande AD-groepen | Must | Rechtenmodel mag niet wijzigen |
| E-03 | Schijfruimte voor 5 jaar groei | Should | Uitbreiding is later mogelijk |
| E-04 | Voorgaande versies zichtbaar voor gebruikers (self-service herstel) | Could | Beheer kan nu zelf herstellen |
| E-05 | Cloudsynchronisatie voor thuiswerkers | Won't | Staat voor fase 2 |

## Veelvoorkomende fouten

- Alles Must noemen. Gevolg: geen prioriteit, dus geen keuze meer.
- Eisen prioriteren op basis van wie het hardst roept, niet op bedrijfswaarde.
- Won't-eisen niet vastleggen: ze komen later als verrassing terug.
- Must-eisen zonder meetbaar criterium ("snel", "veilig"). Maak ze toetsbaar, bijvoorbeeld "herstel binnen 4 uur".

## Controle achteraf

- Elke eis heeft precies een klasse en een eigenaar.
- Elke Must is toetsbaar in de acceptatietest.
- De opdrachtgever heeft de lijst geaccordeerd, met datum.


---
id: programma-van-eisen-sjabloon
title: Programma van eisen (PvE) opstellen, sjabloon met voorbeeld
category: ontwerp
subcategory: Requirements
description: Opbouw van een programma van eisen voor een IT-aanschaf of -ontwerp met functionele en niet-functionele eisen, meetbare criteria, MoSCoW en acceptatiecriteria.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Requirements, Documentatie]
tags: [programma van eisen, pve, requirements, eisenlijst, sjabloon, template, functionele eisen, niet-functionele eisen, acceptatiecriteria, uitvraag, offerteaanvraag, rfp, specificatie]
wp: [P2-K1-W1]
related: [requirements-verzamelen, moscow-prioritering-eisen, niet-functionele-eisen-it-ontwerp, it-leveranciersbeoordeling-matrix, acceptatietest-uat-fat-sat-checklist]
status: general
source: Eigen werkwijze, algemeen gangbare PvE-opbouw | https://www.iso.org | unverified | niet live gecontroleerd
---
## Doel

Een programma van eisen (PvE) beschrijft wat een oplossing moet kunnen, niet hoe die gebouwd wordt. Het is de basis voor een offerteaanvraag, de leveranciersvergelijking en de acceptatietest.

## Wanneer gebruik je dit?

- Bij aanschaf van hardware, software of een dienst.
- Voor het ontwerp begint: het PvE is de input, het functioneel en technisch ontwerp is de uitwerking.
- Als je een leverancier moet kunnen afrekenen op toegezegde functionaliteit.

## Opbouw van het document

```text
1. Inleiding en doel
   1.1 Aanleiding (waarom dit project)
   1.2 Doel en scope (wat valt erbinnen, wat niet)
   1.3 Betrokkenen en opdrachtgever
2. Uitgangssituatie (korte as-is beschrijving)
3. Eisen
   3.1 Functionele eisen
   3.2 Niet-functionele eisen (beschikbaarheid, performance, security, beheer)
   3.3 Randvoorwaarden en uitgangspunten
   3.4 Wettelijke en beleidseisen (AVG, bewaartermijnen)
4. Planning en budgetkader
5. Acceptatiecriteria en opleverwijze
6. Bijlagen: begrippenlijst, versiehistorie, akkoord
```

## Sjabloon voor een eis

| Veld | Inhoud | Voorbeeld |
|---|---|---|
| Nr | Unieke code, nooit hergebruiken | F-012 |
| Eis | Een zin, een onderwerp | Het systeem versleutelt back-ups tijdens opslag. |
| Type | Functioneel, niet-functioneel, randvoorwaarde | Niet-functioneel (security) |
| Prioriteit | MoSCoW | Must |
| Toetsing | Hoe en door wie gecontroleerd | Inspectie van de back-upinstellingen bij oplevering |
| Bron | Wie vroeg erom | Informatiebeveiligingsbeleid |

## Schrijfregels

- Een eis, een nummer, een toetsbaar criterium. "Het systeem is snel" is geen eis; "een inlogactie duurt minder dan 3 seconden bij 50 gelijktijdige gebruikers" wel.
- Gebruik "moet" voor Must en "zou moeten" voor Should; wees consequent.
- Beschrijf het wat, niet het hoe. "Het systeem is bereikbaar voor 99,9% per maand" laat de oplossing open; "gebruik twee servers" doet dat niet.
- Voeg geen merknamen toe tenzij het een harde randvoorwaarde is (bijvoorbeeld bestaande licenties).

## Veelvoorkomende fouten

- Eisen en oplossing door elkaar zetten.
- Geen acceptatiecriteria: dan is er bij oplevering ruzie over "klaar".
- Niet-functionele eisen vergeten; die bepalen vaak de kosten.
- Versiebeheer ontbreekt, waardoor leveranciers op verschillende versies offreren.

## Controle achteraf

- Elke eis is genummerd, geprioriteerd en toetsbaar.
- De acceptatietest verwijst per eis naar het nummer.
- Het document heeft een versiehistorie en een akkoord van de opdrachtgever.


---
id: niet-functionele-eisen-it-ontwerp
title: Niet-functionele eisen (NFR) voor een IT-ontwerp formuleren
category: ontwerp
subcategory: Requirements
description: Checklist en formuleervoorbeelden voor niet-functionele eisen zoals beschikbaarheid, performance, security, beheerbaarheid en herstelbaarheid, met meetbare getallen.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Requirements, Architectuur]
tags: [niet-functionele eisen, nfr, kwaliteitseisen, non-functional requirements, beschikbaarheid, performance, schaalbaarheid, security, beheerbaarheid, rpo, rto, meetbaar, kwaliteitsattributen]
wp: [P2-K1-W1]
related: [programma-van-eisen-sjabloon, high-availability-beschikbaarheid-sla-rekenen, backup-herstelprocedure, capaciteitsplanning]
status: general
source: ISO/IEC 25010 productkwaliteitsmodel | https://www.iso.org/standard/78176.html | unverified | niet live gecontroleerd
---
## Doel

Niet-functionele eisen (NFR) beschrijven hoe goed een systeem iets moet doen: snelheid, beschikbaarheid, veiligheid, beheerbaarheid. Ze sturen het ontwerp en de kosten vaak sterker dan de functionele eisen.

## Wanneer gebruik je dit?

- Bij het opstellen van een PvE, direct na de functionele eisen.
- Als een klant zegt "het moet gewoon altijd werken": vertaal dat naar getallen.
- Bij het toetsen van een offerte: voldoet het voorstel aan de NFR's?

## Categorieen met vragen en voorbeeldformulering

| Categorie | Vraag aan de opdrachtgever | Meetbare formulering |
|---|---|---|
| Beschikbaarheid | Hoeveel uitval is acceptabel, en wanneer? | Beschikbaar 99,9% per kalendermaand, onderhoud buiten 07:00-19:00 niet meegerekend |
| Herstelbaarheid | Hoeveel data en tijd mag verloren gaan? | RPO 4 uur, RTO 8 uur |
| Performance | Wat is traag? | 95% van de openingen van een document duurt minder dan 2 seconden |
| Capaciteit en groei | Hoeveel gebruikers, data en groei? | 120 gebruikers, 3 TB nu, 25% groei per jaar, 5 jaar planning |
| Security | Welke gegevens, welke normen? | Gegevens in rust versleuteld, toegang via MFA, logging 12 maanden |
| Beheerbaarheid | Wie beheert het en hoe? | Patchen via bestaande tooling, monitoring met alarmering naar servicedesk |
| Compatibiliteit | Wat moet ermee samenwerken? | Koppeling met bestaande AD en Microsoft 365 |
| Gebruiksgemak | Wie gebruikt het en met welke kennis? | Nieuwe medewerker kan zonder training in een uur zelf inloggen en afdrukken |

## Procedure

1. Loop de tabel langs met de opdrachtgever; stel de vraag letterlijk.
2. Noteer per antwoord een getal, een eenheid en een meetmoment.
3. Reken de kosten door: 99,9% kost meer dan 99%. Laat de opdrachtgever een bewuste keuze maken (zie het artikel over HA en SLA-rekenen).
4. Leg per NFR vast hoe je het toetst (meting, test, inspectie).

## Veelvoorkomende fouten

- Vage woorden: "snel", "veilig", "betrouwbaar", "gebruiksvriendelijk".
- Alle NFR's op het hoogste niveau zetten omdat het "gratis" lijkt; het kost vooral hardware, licenties en beheer.
- NFR's alleen met IT bespreken terwijl de bedrijfsimpact bij de business ligt (zie BIA).

> [!TIP] Zet bij elke NFR een korte reden. Bij budgetdiscussies is "waarom 99,9%?" dan snel te beantwoorden.

## Controle achteraf

- Elke NFR bevat een getal, een eenheid en een toetsmethode.
- De NFR's zijn in de acceptatietest opgenomen.


---
id: functioneel-ontwerp-technisch-ontwerp-fo-to
title: Functioneel ontwerp (FO) en technisch ontwerp (TO), verschil en sjablonen
category: ontwerp
subcategory: Ontwerpdocumenten
description: Wat het functioneel ontwerp en het technisch ontwerp van elkaar onderscheidt, wat erin hoort, hoe ze zich verhouden tot het PvE en een inhoudsopgave voor beide documenten.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Documentatie, Architectuur]
tags: [functioneel ontwerp, technisch ontwerp, fo, to, ontwerpdocument, design document, hld, lld, high level design, low level design, sjabloon, template, ontwerp oplevering]
wp: [P2-K1-W1, P2-K1-W2]
related: [programma-van-eisen-sjabloon, logisch-versus-fysiek-ontwerp, architectuur-besluitregistratie-adr, opleverdocument-sjabloon, ontwerpreview-checklist-it]
status: general
source: Eigen werkwijze, algemeen gangbare documentstructuur | https://www.opengroup.org/togaf | unverified | niet live gecontroleerd
---
## Doel

Het functioneel ontwerp (FO) beschrijft wat de oplossing doet voor de gebruiker en de organisatie. Het technisch ontwerp (TO) beschrijft hoe dat technisch is ingericht. Wie ze scheidt, kan de opdrachtgever laten tekenen op het FO en de beheerder laten bouwen en beheren vanuit het TO.

## Wanneer gebruik je dit?

- Bij een project waar opdrachtgever en uitvoerder verschillende mensen zijn.
- Voor een omgeving die later door een ander team beheerd wordt.
- Bij een leverancier die moet bouwen op basis van jouw ontwerp.

## Verschil in een oogopslag

| Aspect | Functioneel ontwerp | Technisch ontwerp |
|---|---|---|
| Vraag | Wat en voor wie? | Hoe en waarmee? |
| Lezer | Opdrachtgever, key users, projectleider | Beheerders, bouwers, security |
| Inhoud | Processen, functies, eisen, rollen, rapportages | Servers, netwerk, IP-plan, versies, instellingen |
| Taal | Gewone bedrijfstaal | Technische termen en waarden |
| Wordt getest met | Acceptatietest (UAT) | Technische oplevertest en controles |

In de praktijk heet het FO vaak ook "high level design" (HLD) en het TO "low level design" (LLD); de grens verschilt per organisatie, dus spreek de definitie af.

## Inhoud FO (voorbeeld)

```text
1. Doel, scope en uitgangspunten
2. Verwijzing naar PvE (eisen en prioriteiten)
3. Functionele beschrijving per dienst (bijv. bestandsdeling, afdrukken, e-mail)
4. Gebruikersgroepen en rollen
5. Beschikbaarheid, herstel en beveiliging in bedrijfstermen
6. Beheer en support (wie doet wat)
7. Openstaande punten en risico's
```

## Inhoud TO (voorbeeld)

```text
1. Architectuuroverzicht (diagram, zie architectuurdiagram-conventies)
2. Servers en virtuele machines (naam, rol, CPU, RAM, schijf, OS-versie)
3. Netwerk (VLAN's, IP-plan, firewallregels, DNS, DHCP)
4. Identiteit en toegang (AD, groepen, GPO's)
5. Opslag en back-up (RAID, schijfindeling, schema, retentie)
6. Beveiliging (hardening, logging, patchbeleid)
7. Monitoring en alarmering
8. Installatie- en configuratiestappen of verwijzing naar scripts
9. Testresultaten en opleverchecklist
10. Ontwerpbeslissingen (ADR-lijst)
```

## Werkwijze

1. Eerst PvE accorderen, dan FO, dan TO. Een TO schrijven zonder geaccordeerd FO leidt tot herwerk.
2. Verwijs vanuit elk TO-onderdeel naar het FO-onderdeel of de eis die het dient (traceerbaarheid).
3. Zet keuzes met alternatieven in een ADR en verwijs ernaar.
4. Houd getallen en namen op een plek (bijvoorbeeld het IP-plan) en verwijs ernaar; dubbele bronnen lopen uit de pas.

## Veelvoorkomende fouten

- FO vol technische details of TO vol bedrijfsverhaal.
- TO verouderd na de bouw; werk het bij tot "as built".
- Geen versie en datum op het document.

## Controle achteraf

- Elke Must-eis uit het PvE is terug te vinden in FO en TO.
- Het TO volstaat om de omgeving door een ander te laten herbouwen.


---
id: logisch-versus-fysiek-ontwerp
title: Logisch versus fysiek ontwerp onderscheiden en uitwerken
category: ontwerp
subcategory: Ontwerpdocumenten
description: Het verschil tussen een logisch en een fysiek ontwerp, met een voorbeeld van een netwerk en serveromgeving die eerst logisch en daarna fysiek wordt uitgewerkt.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Netwerk]
tags: [logisch ontwerp, fysiek ontwerp, logical design, physical design, abstractielagen, topologie, logical topology, physical topology, architectuur, ontwerp lagen, conceptueel ontwerp]
wp: [P2-K1-W1, P2-K1-W2]
related: [functioneel-ontwerp-technisch-ontwerp-fo-to, netwerkdiagram-tekenen-conventies, architectuurdiagram-conventies-c4-lagen]
status: general
source: Eigen werkwijze, algemeen gangbare ontwerplagen | https://www.opengroup.org/togaf | unverified | niet live gecontroleerd
---
## Doel

Een ontwerp bestaat uit lagen van abstractie. Het conceptuele en logische ontwerp beschrijft rollen, zones en verbindingen zonder merk of aantal. Het fysieke ontwerp zet er concrete apparaten, poorten, kabels en locaties onder.

## Wanneer gebruik je dit?

- Je wilt eerst overeenstemming over de opzet, voor je hardware kiest.
- Je moet een ontwerp aan twee doelgroepen tonen: management en bouwers.
- Je vergelijkt leveranciers: het logische ontwerp blijft gelijk, het fysieke verschilt.

## Lagen

| Laag | Beschrijft | Voorbeeld |
|---|---|---|
| Conceptueel | Doel en grote blokken | "Kantoor, serverruimte, internet, cloud" |
| Logisch | Functies, zones, protocollen, adresbereiken | Zones: clients, servers, gasten, beheer; routering tussen zones via firewall |
| Fysiek | Apparaten, modellen, poorten, kabels, racks, locaties | Twee 24-poorts switches in rack A, firewall op poort 1 van switch 1 |

## Uitgewerkt voorbeeld

**Logisch:** drie zones (clients, servers, gasten) verbonden via een firewall met een regel per zone-paar. Clients mogen naar servers op bestandsdeling en afdrukken; gasten alleen naar internet. IP-bereiken per zone staan in het IP-plan.

**Fysiek:** firewall in rack A (U40), toegangsswitches per verdieping met een uplink van twee kabels, een aparte switch voor de serverzone. Elke VLAN-id, poortindeling en kabellabel staat in de poortlijst.

## Werkwijze

1. Maak eerst het logische diagram zonder merknamen. Controleer de eisen op volledigheid.
2. Laat de opdrachtgever het logische ontwerp accorderen.
3. Werk het fysiek uit: aantallen, modellen, poorten, kabels, voeding, locatie.
4. Leg in het fysieke ontwerp per element vast welke logische functie het vervult. Zo blijft het ontwerp te toetsen.

## Veelvoorkomende fouten

- Direct het fysieke ontwerp tekenen; dan blijft onduidelijk waarom een keuze is gemaakt.
- Fysieke details in het logische diagram, wat het onleesbaar maakt voor niet-technici.
- Logisch en fysiek diagram met verschillende namen voor hetzelfde ding.

> [!TIP] Zet in het fysieke diagram dezelfde namen als in het logische diagram. Een vertaaltabel logisch naar fysiek helpt bij onderhoud.

## Controle achteraf

- Elke logische verbinding is terug te vinden als fysieke kabel of virtuele verbinding.
- Het logische diagram bevat geen apparaatmodellen.


---
id: as-is-to-be-analyse-it
title: As-is en to-be analyse uitvoeren voor een IT-omgeving
category: ontwerp
subcategory: Analyse
description: De huidige situatie (as-is) vastleggen, de gewenste situatie (to-be) beschrijven en de verschillen als basis voor een migratie- en ontwerpplan gebruiken.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Analyse, Documentatie]
tags: [as-is, to-be, huidige situatie, gewenste situatie, current state, target state, nulmeting, inventarisatie, analyse, ontwerp, baseline, referentiearchitectuur]
wp: [P2-K1-W1]
related: [gap-analyse-it-omgeving, serverinventarisatie-sjabloon, migratieplan-opstellen, requirements-verzamelen]
status: general
source: Eigen werkwijze, algemeen gangbare analysestructuur | https://www.opengroup.org/togaf | unverified | niet live gecontroleerd
---
## Doel

De as-is beschrijft hoe de omgeving nu werkt, de to-be hoe die na het project moet werken. Pas als beide vastliggen is te zien wat er moet veranderen en wat het kost.

## Wanneer gebruik je dit?

- Aan het begin van een migratie, renovatie of overname van beheer.
- Voor een offerte: een leverancier kan zonder as-is niet realistisch prijzen.
- Als bewijs van de nulmeting, zodat verbeteringen aantoonbaar zijn.

## Procedure

1. **Afbakenen.** Welke onderdelen vallen binnen de scope: servers, netwerk, applicaties, locaties, processen, contracten?
2. **As-is verzamelen.** Combineer drie bronnen: documentatie, metingen en gesprekken met beheerders en gebruikers. Documentatie klopt zelden helemaal.
3. **As-is vastleggen** in een vast formaat (zie onder).
4. **To-be beschrijven** op basis van de geaccordeerde eisen en de uitgangspunten (bijvoorbeeld "alles in de cloud" of "twee locaties").
5. **Verschillen markeren** per onderdeel: blijft, wijzigt, vervalt, nieuw. Dit is de input voor de gap-analyse.
6. **Laten valideren** door een beheerder die de as-is kent en door de opdrachtgever voor de to-be.

## Voorbeeld van vastlegging

| Onderdeel | As-is | To-be | Verschil |
|---|---|---|---|
| Bestandsserver | 1 fysieke server, Windows Server 2012 R2, 2 TB, geen redundantie | 2 VM's op cluster, Windows Server 2022, 4 TB | Vervangen en vergroot |
| Back-up | Wekelijks naar USB-schijf | Dagelijks naar NAS plus kopie extern | Nieuw proces |
| Internetlijn | 100/100 Mbit/s, 1 provider | 1 Gbit/s glasvezel plus 4G-backup | Upgrade en redundantie |
| Wifi | 3 consumentenroutertjes | Centraal beheerde APs met SSID per doelgroep | Vervangen |

## Metingen die je kunt doen

```powershell safe
Get-CimInstance Win32_OperatingSystem | Select-Object CSName, Caption, Version, LastBootUpTime
Get-CimInstance Win32_LogicalDisk -Filter "DriveType=3" | Select-Object DeviceID, @{n='GB';e={[math]::Round($_.Size/1GB)}}, @{n='VrijGB';e={[math]::Round($_.FreeSpace/1GB)}}
```

Voor Linux:

```bash safe
uname -r; lsb_release -d; df -hT --total; free -h
```

> [!INFO] `lsb_release` is niet op elke distributie geinstalleerd; `cat /etc/os-release` werkt vrijwel overal.

## Veelvoorkomende fouten

- Alleen op oude documentatie vertrouwen.
- De to-be beschrijven als wensenlijst zonder eisen en prioriteit.
- Afhankelijkheden vergeten: een "losse" server blijkt een koppeling met een andere applicatie te hebben.

## Controle achteraf

- Voor elk onderdeel in de to-be bestaat een as-is of de vermelding "nieuw".
- Een beheerder heeft de as-is gecontroleerd en getekend.


---
id: gap-analyse-it-omgeving
title: Gap-analyse uitvoeren: verschillen tussen as-is en to-be omzetten in acties
category: ontwerp
subcategory: Analyse
description: Een gap-analyse in tabelvorm opstellen met afwijking, impact, oplossingsrichting, inspanning en prioriteit en de uitkomst gebruiken voor een projectplan.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Analyse, Planning]
tags: [gap-analyse, gap analysis, verschillenanalyse, as-is, to-be, afwijking, maatregelen, roadmap, planning, prioriteit, inspanning, impact, norm, baseline]
wp: [P2-K1-W1]
related: [as-is-to-be-analyse-it, moscow-prioritering-eisen, technische-risicoanalyse, migratieplan-opstellen]
status: general
source: Eigen werkwijze, algemeen gangbare analysestructuur | https://www.opengroup.org/togaf | unverified | niet live gecontroleerd
---
## Doel

Een gap-analyse zet de verschillen tussen de huidige en de gewenste situatie om in een lijst van concrete acties met inspanning en prioriteit. Je gebruikt dezelfde methode om een omgeving tegen een norm of baseline te toetsen.

## Wanneer gebruik je dit?

- Na de as-is en to-be analyse.
- Bij toetsing tegen een norm (bijvoorbeeld een hardeningbaseline of het eigen beveiligingsbeleid).
- Om een roadmap voor meerdere jaren te onderbouwen.

## Sjabloon

| Nr | Onderdeel | As-is | To-be | Gap | Impact | Oplossing | Inspanning | Prioriteit |
|---|---|---|---|---|---|---|---|---|
| G-01 | Back-up | Wekelijks naar USB | Dagelijks plus externe kopie | Frequentie en locatie | Hoog (RPO 7 dagen) | NAS plus cloudkopie | 3 dagen | Must |
| G-02 | Serverbesturingssysteem | Windows Server 2012 R2 | Windows Server 2022 | Verouderd, einde support | Hoog | Nieuwe VM's, migratie | 8 dagen | Must |
| G-03 | Monitoring | Geen | Alarmering op schijfruimte en uptime | Ontbreekt | Midden | Monitoringtool | 2 dagen | Should |
| G-04 | Documentatie | Verspreid | Een beheerhandleiding | Onvolledig | Laag | Handleiding schrijven | 2 dagen | Could |

## Procedure

1. Neem de verschillen uit de as-is/to-be tabel over, een gap per rij.
2. Beschrijf de impact als gevolg voor de organisatie (risico, kosten, wet), niet als technisch detail.
3. Bepaal een oplossingsrichting en schat de inspanning grof (uren of dagen); noteer de aannames.
4. Prioriteer met MoSCoW, of met een matrix van impact tegen inspanning: hoge impact en lage inspanning eerst.
5. Groepeer acties tot werkpakketten en zet ze in een volgorde met afhankelijkheden.

## Veelvoorkomende fouten

- Gaps zonder impact: dan is niet te verdedigen waarom het geld kost.
- Te vroeg schatten zonder aannames; een inspanning van "3 dagen" zonder voorwaarden is een belofte.
- Alleen technische gaps; processen en beheerafspraken ook meenemen.

## Controle achteraf

- Elke gap heeft een eigenaar, een prioriteit en een inspanning.
- De som van de Must-acties past in tijd en budget, of de opdrachtgever heeft bewust gekozen.


---
id: proof-of-concept-plan-opstellen
title: Proof of concept (PoC) plannen met succescriteria en afbakening
category: ontwerp
subcategory: Besluitvorming
description: Een PoC opzetten om een ontwerpkeuze aan te tonen met hypothese, scope, meetbare succescriteria, tijdbox, testopzet en een beslismoment, plus veelgemaakte fouten.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Testen, Architectuur]
tags: [proof of concept, poc, pilot, proefopstelling, haalbaarheid, succescriteria, hypothese, tijdbox, evaluatie, testplan, proof-of-value, go no-go, lab, testomgeving]
wp: [P2-K1-W1, P2-K1-W3]
related: [implementatie-testplan-sjabloon, technische-risicoanalyse, it-leveranciersbeoordeling-matrix, otap-straat-ontwikkel-test-acceptatie-productie]
status: general
source: Eigen werkwijze, algemeen gangbare PoC-aanpak | https://www.iso.org | unverified | niet live gecontroleerd
---
## Doel

Een proof of concept toont in kleine omvang aan dat een ontwerpkeuze werkt voordat je er veel geld in steekt. Een goede PoC beantwoordt een vraag en eindigt met een besluit, niet met een half werkende productieomgeving.

## Wanneer gebruik je dit?

- Een technologie is nieuw voor het team (bijvoorbeeld een andere hypervisor of back-upoplossing).
- Er is onzekerheid over performance, compatibiliteit of gebruikersacceptatie.
- Twee leveranciers lijken gelijk op papier.

## Sjabloon

```text
PoC-plan: <naam>
1. Aanleiding en vraag: welke onzekerheid willen we wegnemen?
2. Hypothese: "Oplossing X kan Y binnen grens Z."
3. Scope: wat testen we, wat nadrukkelijk niet.
4. Succescriteria (meetbaar, vooraf vastgesteld):
   - K1: herstel van een VM van 100 GB binnen 30 minuten
   - K2: 10 testgebruikers kunnen 5 dagen zonder blokkerende fout werken
   - K3: beheer van de oplossing is zonder training uit te voeren met de handleiding
5. Opzet: omgeving, data (geen productiegegevens zonder toestemming), testscenario's
6. Planning: start, einde (tijdbox), wie doet wat
7. Risico's en afbakening van de impact op productie
8. Beslismoment: wie besluit, op welke datum, met welke opties (go, aanpassen, stoppen)
9. Resultaat: meetgegevens, bevindingen, advies
```

## Procedure

1. Formuleer de vraag en de hypothese; als je die niet kunt opschrijven, is er geen PoC nodig.
2. Stel de succescriteria vast voordat je begint, om achteraf kiezen van gunstige cijfers te voorkomen.
3. Bouw de testomgeving gescheiden van productie. Gebruik gemaskeerde of synthetische data als er persoonsgegevens in het spel zijn.
4. Voer de scenario's uit en leg de metingen vast, ook mislukte.
5. Evalueer tegen de criteria, schrijf een kort advies en leg het besluit vast (bijvoorbeeld als ADR).
6. Ruim de PoC-omgeving op of maak expliciet een vervolgplan; een PoC die stilzwijgend productie wordt, is een risico.

## Veelvoorkomende fouten

- Geen succescriteria; achteraf is alles "geslaagd".
- Te grote scope: de PoC wordt een mini-project.
- Productiedata of productienetwerk gebruiken zonder afspraken.
- Geen einddatum: de PoC blijft maanden draaien.

> [!WAARSCHUWING] Een PoC is geen productiebewijs. Schaal, beveiliging en beheer moeten voor productie nog apart worden ontworpen en getest.

## Controle achteraf

- Elk succescriterium heeft een gemeten waarde en een oordeel (gehaald of niet).
- Het besluit en de reden zijn vastgelegd.
- De PoC-omgeving is opgeruimd of omgezet via een geaccordeerd plan.


---
id: architectuurdiagram-conventies-c4-lagen
title: Architectuurdiagram tekenen met lagen en C4-niveaus
category: ontwerp
subcategory: Diagrammen
description: Conventies voor een leesbaar architectuurdiagram van een IT-oplossing, met het C4-model (context, containers, componenten), legenda, richting van verbindingen en veelgemaakte tekenfouten.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Draw.io, Documentatie]
tags: [architectuurdiagram, c4 model, c4, systeemcontext, container diagram, component diagram, diagram conventies, draw.io, visio, legenda, lagenmodel, architecture diagram, notatie]
wp: [P2-K1-W1, P2-K1-W2]
related: [netwerkdiagram-tekenen-conventies, logisch-versus-fysiek-ontwerp, functioneel-ontwerp-technisch-ontwerp-fo-to, service-afhankelijkhedenkaart]
status: general
source: C4 model | https://c4model.com | unverified | niet live gecontroleerd
---
## Doel

Een architectuurdiagram laat zien welke onderdelen een oplossing heeft en hoe ze samenwerken. Het onderscheidt zich van een netwerkdiagram doordat het functies, diensten en gegevensstromen toont, niet alleen apparaten en kabels (zie het artikel over netwerkdiagrammen voor dat laatste).

## Wanneer gebruik je dit?

- In het FO/TO om de opzet voor een publiek van beheerders en opdrachtgevers te tonen.
- Bij overdracht naar een beheerteam.
- Als je een afhankelijkheid of koppeling wilt bespreken.

## C4 in een notendop

Het C4-model beschrijft software- en systeemarchitectuur in vier zoomniveaus. Voor IT-infra gebruik je meestal de eerste twee of drie.

| Niveau | Toont | Voor wie |
|---|---|---|
| 1 Context | Het systeem als een blok, met gebruikers en externe systemen eromheen | Iedereen |
| 2 Containers | De afzonderlijk draaiende onderdelen (webapplicatie, database, bestandsserver) en hun verbindingen | Beheerders, architecten |
| 3 Componenten | Onderdelen binnen een container | Bouwers |
| 4 Code | Klassen en code | Ontwikkelaars (zelden getekend) |

> [!INFO] "Container" in C4 betekent een afzonderlijk draaiend onderdeel, niet per se een Docker-container.

## Conventies

- **Eén diagram, één boodschap en één niveau.** Meng context en detail niet.
- **Titel, datum en versie** in de hoek, plus een **legenda** voor vormen, kleuren en lijnstijlen.
- **Elk blok heeft een naam en een korte rol**, bijvoorbeeld "Bestandsserver FS01 (SMB-bestandsdeling)".
- **Verbindingen krijgen een label** met protocol of doel ("HTTPS", "SMB 445", "back-up elke nacht") en een pijlrichting die de initiatiefnemer toont.
- **Groepeer** met kaders voor zones, locaties of cloudomgevingen. Teken een externe partij buiten het kader.
- **Links naar rechts of boven naar onder**: gebruikers aan de ene kant, gegevens aan de andere. Voorkom kruisende lijnen.
- **Maximaal ongeveer 15 blokken** per diagram; splits daarboven.
- **Consistente kleuren** met betekenis (bijvoorbeeld grijs voor extern, blauw voor eigen beheer) en niet alleen kleur als onderscheid, voor leesbaarheid in print.

## Voorbeeld van een containerdiagram in tekst

```text
[Medewerker] --HTTPS--> [Webportaal VM-WEB01] --SQL 1433--> [Database VM-SQL01]
[Medewerker] --SMB 445--> [Bestandsserver VM-FS01]
[VM-FS01] --back-up elke nacht--> [Back-up NAS] --kopie--> [Externe opslag]
[VM-WEB01] --LDAP/Kerberos--> [Domeincontrollers DC01/DC02]
```

## Hulpmiddelen

Draw.io (diagrams.net) en Visio werken beide met sjablonen en bibliotheken. Draw.io bewaart bestanden als `.drawio` in XML; dat is tekstueel en daardoor geschikt voor versiebeheer. Sla naast het bronbestand ook een PDF of PNG op voor de documentatie.

## Veelvoorkomende fouten

- Een diagram zonder legenda of zonder datum.
- Pijlen zonder richting of zonder label.
- Alle details in een diagram; niemand leest het.
- Ontwerp en werkelijkheid lopen uit de pas; markeer "as built" versus "ontwerp".

## Controle achteraf

- Een collega die het project niet kent, kan in drie minuten uitleggen wat het diagram toont.
- Alle namen komen overeen met de inventaris en het IP-plan.


---
id: dhcp-scopeplan-ontwerpen
title: DHCP-scopeplan ontwerpen: grootte, leasetijd, reserveringen en exclusions
category: ontwerp
subcategory: Adressering
description: Een DHCP-scopeplan opstellen per VLAN met rekenvoorbeeld voor de scopegrootte, leasetijden, uitgesloten bereiken, reserveringen en een controle met PowerShell.
kind: procedure
platform: Windows Server 2019/2022
difficulty: gemiddeld
tech: [DHCP, PowerShell, Netwerk]
tags: [dhcp, scope, scopeplan, leasetijd, lease duration, exclusion, reservering, reservation, scopegrootte, ip-adressering, vlan, dhcp design, failover, adresbereik, Add-DhcpServerv4Scope]
wp: [P2-K1-W1, P2-K1-W2]
related: [dhcp-scope-beheren, dhcp-scope-uitputting-diagnose, ip-adresplan-sjabloon, vlan-subnetplan-vlsm]
status: practice
source: Microsoft Learn - DhcpServer module | https://learn.microsoft.com/en-us/powershell/module/dhcpserver/ | official | niet live gecontroleerd
---
## Doel

Een scopeplan legt per VLAN vast welk adresbereik DHCP uitdeelt, hoe lang een lease duurt en welke adressen buiten DHCP blijven. Een goed plan voorkomt uitgeputte scopes en conflicten met statische adressen.

## Wanneer gebruik je dit?

- Bij een nieuw netwerk of een nieuw VLAN.
- Als een scope regelmatig vol raakt.
- Voor de beheerhandleiding: waar staat welk bereik?

## Rekenvoorbeeld: scopegrootte

Kantoor met 120 medewerkers. Elke medewerker heeft gemiddeld 2 apparaten (laptop en telefoon), plus 15 vaste apparaten (printers via reservering, wifi-APs).

1. Apparaten: 120 x 2 = 240.
2. Gasten en vaste apparaten: 15 + 25 marge voor bezoek = 40.
3. Subtotaal 280. Groeimarge 25%: 280 x 1,25 = 350.
4. Een /24 heeft 254 bruikbare adressen: te klein. Een /23 (255.255.254.0) heeft 510 bruikbare adressen: past.

Controleer: 2^9 = 512 adressen, min netwerk- en broadcastadres = 510.

## Voorbeeldplan

| Gegeven | Waarde |
|---|---|
| VLAN | 20 (clients) |
| Subnet | 10.20.0.0/23 |
| Gateway | 10.20.0.1 |
| Exclusion (statisch, infrastructuur) | 10.20.0.1 - 10.20.0.20 |
| Reserveringen (printers, AP's) | 10.20.0.21 - 10.20.0.60, per MAC-adres |
| Dynamisch bereik | 10.20.0.100 - 10.20.1.250 |
| Leasetijd | 8 dagen (vast kantoor), 4 uur voor gasten |
| DNS-servers | 10.10.0.11 en 10.10.0.12 |
| DNS-suffix | corp.voorbeeld.nl |

## Leasetijd kiezen

- Lang (dagen): stabiel vast personeel, minder DHCP-verkeer, maar adressen van vertrokken apparaten blijven lang bezet.
- Kort (uren): gastwifi en omgevingen met veel wisselende apparaten, zodat adressen snel vrijkomen.
- Regel: kies de leasetijd zo kort als schaarste vraagt en zo lang als de stabiliteit toelaat.

## Commando's

Bestaande scopes bekijken:

```powershell safe
Get-DhcpServerv4Scope | Select-Object ScopeId, Name, StartRange, EndRange, SubnetMask, LeaseDuration, State
```

Gebruiksgraad per scope:

```powershell safe
Get-DhcpServerv4ScopeStatistics | Select-Object ScopeId, Free, InUse, PercentageInUse
```

Scope aanmaken volgens het voorbeeld (wijzigt de DHCP-configuratie):

```powershell change admin
Add-DhcpServerv4Scope -Name "VLAN20-Clients" -StartRange 10.20.0.100 -EndRange 10.20.1.250 -SubnetMask 255.255.254.0 -LeaseDuration 8.00:00:00 -State Active
Set-DhcpServerv4OptionValue -ScopeId 10.20.0.0 -Router 10.20.0.1 -DnsServer 10.10.0.11,10.10.0.12 -DnsDomain corp.voorbeeld.nl
```

Reservering voor een printer:

```powershell change admin
Add-DhcpServerv4Reservation -ScopeId 10.20.0.0 -IPAddress 10.20.0.30 -ClientId "00-11-22-33-44-55" -Name "PRN-ADM-01"
```

## Veelvoorkomende fouten

- Scope exact op het aantal apparaten dimensioneren; zonder marge loopt hij na een jaar vol.
- Het dynamische bereik overlapt statische adressen; maak daarom een duidelijk gescheiden blok.
- Geen DHCP-failover of tweede server: een uitgevallen server betekent dat nieuwe apparaten geen adres krijgen.
- Vergeten dat een DHCP-relay (IP-helper) op de router of L3-switch nodig is voor andere VLAN's.

> [!LET OP] Wijzig een scope in productie buiten kantoortijd en controleer daarna of clients een lease krijgen. Een scope verwijderen verwijdert ook de leases en reserveringen.

## Controle achteraf

- `Get-DhcpServerv4ScopeStatistics` toont een gebruik onder ongeveer 70%.
- Een testclient in het VLAN krijgt een adres uit het dynamische bereik.
- Het scopeplan staat in het IP-plan.

---
id: dns-naamruimte-naamgevingsconventie-ontwerp
title: DNS-naamruimte en naamgeving ontwerpen voor een organisatie
category: ontwerp
subcategory: Adressering
description: Een DNS-naamruimte kiezen voor intern en extern gebruik, het gebruik van .local vermijden, split-horizon begrijpen, zonegrenzen bepalen en namen voor diensten afspreken.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [DNS, Active Directory]
tags: [dns, naamruimte, namespace, domeinnaam, split dns, split-horizon, .local, subdomein, ad domeinnaam, interne zone, cname, dienstnamen, dns ontwerp, naamgeving, resolve-dnsname]
wp: [P2-K1-W1, P2-K1-W2]
related: [hostnaam-conventies-servers-clients, dns-forwarders-conditional-reverse-lookup, dns-server-zones-records, ad-forestdomein-structuur-ontwerpen]
status: practice
source: RFC 6762 Multicast DNS (gebruik van .local) | https://www.rfc-editor.org/rfc/rfc6762 | official | niet live gecontroleerd
---
## Doel

De DNS-naamruimte is het fundament voor Active Directory, e-mail, certificaten en dienstnamen. Een verkeerde keuze valt later nauwelijks te herstellen. Dit artikel beschrijft de keuzes en de conventies.

## Wanneer gebruik je dit?

- Bij een nieuwe AD-omgeving of een nieuwe organisatie.
- Bij een fusie of rebranding.
- Als intern en extern dezelfde domeinnaam gebruikt moet worden.

## Keuzes

| Keuze | Advies | Reden |
|---|---|---|
| Naam van het interne domein | Een subdomein van een domeinnaam die je zelf bezit, bijvoorbeeld `ad.voorbeeld.nl` | Je kunt openbare certificaten krijgen en voorkomt conflicten met derden |
| Het gebruik van `.local` | Vermijden | `.local` is gereserveerd voor multicast DNS (RFC 6762); het geeft resolutieproblemen op Apple- en Linux-clients |
| Dezelfde naam intern en extern | Bewust kiezen (split-horizon) of een aparte naam | Zie onder |
| Aantal zones | Zo min mogelijk, delegeer alleen met reden | Elke zone is beheerwerk en een foutbron |

## Split-horizon

Bij split-horizon (split-brain) DNS bestaat dezelfde domeinnaam intern en extern met verschillende inhoud, bijvoorbeeld `www.voorbeeld.nl` extern naar de webhoster en intern naar een eigen server. Voordeel: gebruikers gebruiken dezelfde naam overal. Nadeel: je moet beide zones bijhouden. Een record dat alleen extern bestaat, moet je ook intern toevoegen, anders valt het voor interne gebruikers weg.

## Conventies voor dienstnamen

- Gebruik een CNAME of een alias voor een dienst (`files.voorbeeld.nl`) zodat de onderliggende server vervangen kan worden zonder de gebruikers te raken.
- Een naam wijst naar een rol, niet naar een persoon of een locatie die kan wijzigen.
- Reken met de TTL: verlaag de TTL een dag voor een geplande migratie en zet hem daarna terug.
- Gebruik kleine letters en koppeltekens; geen underscores in hostnamen (wel gangbaar in sommige servicerecords).

## Commando's

Naam oplossen en servers vergelijken (leest alleen):

```powershell safe
Resolve-DnsName files.voorbeeld.nl -Type A
Resolve-DnsName files.voorbeeld.nl -Server 8.8.8.8 -Type A
```

Zones op een Windows-DNS-server bekijken:

```powershell safe admin
Get-DnsServerZone | Select-Object ZoneName, ZoneType, IsDsIntegrated, DynamicUpdate
```

## Veelvoorkomende fouten

- Een AD-domein `.local` kiezen; achteraf hernoemen van een forest is ingrijpend.
- Het interne domein gelijk aan het externe domein zonder dat de interne zone alle externe records bevat.
- Een dienstnaam direct aan een A-record van een specifieke server koppelen, waardoor migratie klantimpact heeft.

> [!INFO] Heb je al een `.local`-domein, dan hoef je dat niet direct te veranderen. Documenteer het als risico en plan een migratie bij de volgende grote vernieuwing.

## Controle achteraf

- Intern en extern resolven alle gepubliceerde namen naar het juiste adres.
- Een publiek certificaat voor een dienstnaam kan worden uitgegeven.
- De naamruimte staat in het ontwerp, met reden.

---
id: hostnaam-conventies-servers-clients
title: Hostnaamconventie ontwerpen voor servers en clients
category: ontwerp
subcategory: Adressering
description: Regels en voorbeelden voor een hostnaamconventie met locatie, rol en volgnummer, met technische grenzen (15 tekens NetBIOS, 63 tekens DNS-label) en het hernoemen veilig uitvoeren.
kind: reference
platform: Windows en Linux
difficulty: beginner
tech: [DNS, Windows, Linux]
tags: [hostnaam, hostname, naamconventie, naming convention, computernaam, netbios, 15 tekens, rename-computer, hostnamectl, servernaam, clientnaam, asset tag, naamgeving]
wp: [P2-K1-W1, P2-K1-W2]
related: [dns-naamruimte-naamgevingsconventie-ontwerp, vmware-naamgeving-tagging-beleid, serverinventarisatie-sjabloon, linux-hostnamectl-timedatectl]
status: general
source: RFC 1123 Requirements for Internet Hosts | https://www.rfc-editor.org/rfc/rfc1123 | official | niet live gecontroleerd
---
## Doel

Een vaste conventie maakt een hostnaam voorspelbaar: iedereen ziet aan de naam wat het is en waar het staat. Het voorkomt dubbele namen en scheelt zoektijd bij een storing.

## Wanneer gebruik je dit?

- Bij het opzetten van een nieuwe omgeving of een nieuwe locatie.
- Voor het opstellen van inventaris, monitoring en DNS.
- Voor het automatiseren van uitrol (de naam is dan afleidbaar).

## Technische grenzen

| Grens | Waarde |
|---|---|
| NetBIOS-computernaam (Windows) | Maximaal 15 tekens |
| DNS-label (een deel tussen punten) | Maximaal 63 tekens |
| Volledige DNS-naam (FQDN) | Maximaal 253 tekens |
| Toegestane tekens in hostnamen | Letters, cijfers en koppelteken; niet beginnen of eindigen met een koppelteken |

Houd de naam daarom onder de 15 tekens, ook al gebruik je DNS.

## Een bruikbare conventie

Patroon: `<locatie>-<rol><nummer>`.

| Naam | Betekenis |
|---|---|
| `AMS-DC01` | Domeincontroller 01 in Amsterdam |
| `AMS-FS01` | Bestandsserver 01 |
| `AMS-SQL02` | Databaseserver 02 |
| `RTD-HV03` | Hyper-V-host 03 in Rotterdam |
| `LT-0457` | Laptop met assetnummer 0457 |
| `PRN-ADM-01` | Printer afdeling administratie |

Regels:

- Een naam beschrijft de rol, niet de eigenaar (personen wisselen).
- Geen versienummers of besturingssysteem in de naam (`WIN2012`); dat wordt snel onwaar.
- Geen spaties en geen speciale tekens.
- Gebruik een volgnummer met nullen (`01`) zodat sortering klopt.
- Gebruik voor clients een assetnummer, geen gebruikersnaam.

## Commando's

Huidige naam controleren:

```powershell safe
hostname
$env:COMPUTERNAME
```

```bash safe
hostnamectl status
```

Een computer hernoemen (wijzigt de naam; herstart nodig):

```powershell change admin
Rename-Computer -NewName "AMS-FS02" -Restart
```

Linux:

```bash change admin
sudo hostnamectl set-hostname ams-fs02
```

> [!WAARSCHUWING] Hernoem een domeinlid, een databaseserver of een server met certificaten niet zonder plan. Naam, DNS-record, certificaat, SPN's en back-upkoppelingen moeten mee.

## Veelvoorkomende fouten

- Namen langer dan 15 tekens, waardoor Windows ze afkapt.
- Een naam die aan een locatie gebonden is, terwijl de server verhuist.
- Verschillende schrijfwijzen in inventaris, DNS en monitoring.

## Controle achteraf

- `hostname` toont de verwachte naam.
- De naam resolvet via DNS naar het juiste adres (`Resolve-DnsName AMS-FS02`).
- Inventaris, monitoring en back-up gebruiken dezelfde naam.

---
id: adressering-servers-printers-iot-strategie
title: Adresseringsstrategie voor servers, printers en IoT-apparaten
category: ontwerp
subcategory: Adressering
description: Per apparaatklasse bepalen wat statisch, gereserveerd of dynamisch wordt, welk VLAN erbij hoort, hoe IoT wordt geisoleerd en hoe je vaste adressen documenteert.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerk, DHCP, VLAN]
tags: [statisch ip, dhcp reservering, printers, iot, servers, adressering, apparaatklasse, iot vlan, segmentatie, cameras, access points, ip-adresbeheer, ipam, static ip, device classes]
wp: [P2-K1-W1, P2-K1-W2]
related: [ip-adresplan-sjabloon, dhcp-scopeplan-ontwerpen, zero-trust-netwerksegmentatie-microsegmentatie, firewall-zones-dmz-stateful-nat]
status: practice
source: RFC 1918 Address Allocation for Private Internets | https://www.rfc-editor.org/rfc/rfc1918 | official | niet live gecontroleerd
---
## Doel

Niet elk apparaat heeft dezelfde adresbehoefte. Een strategie per klasse maakt duidelijk welke apparaten statisch, via reservering of dynamisch hun adres krijgen en in welk VLAN ze thuishoren.

## Wanneer gebruik je dit?

- Naast het IP-adresplan, als aanvulling met beleid per klasse.
- Bij het toevoegen van nieuwe categorieen zoals camera's, slimme schermen of sensoren.
- Voor een audit: welke apparaten staan niet in DHCP en waarom?

## Strategie per klasse

| Klasse | Adressering | VLAN | Reden |
|---|---|---|---|
| Netwerkapparatuur (switches, firewall, AP's) | Statisch, in een vast beheerbereik | Beheer-VLAN | Moet bereikbaar zijn als DHCP stuk is |
| Servers | Statisch op de server, of DHCP-reservering | Server-VLAN | Voorspelbaar adres voor DNS en firewallregels |
| Hypervisorhosts | Statisch, aparte VLAN's voor beheer, opslag en live migration | Beheer en opslag | Scheiding van verkeer |
| Printers en MFP's | DHCP-reservering op MAC-adres, of statisch met DNS-naam | Printer-VLAN of client-VLAN | Aanpassen zonder naar de printer te lopen |
| Clients (laptops, desktops) | Dynamisch (DHCP) | Client-VLAN | Geen beheerlast |
| Mobiele apparaten en gasten | Dynamisch met korte lease | Gast-VLAN, alleen internet | Geen toegang tot intern netwerk |
| IoT (camera's, sensoren, slimme schermen) | DHCP-reservering | IoT-VLAN met beperkte regels | Zwakke beveiliging, beperk het bereik |

## IoT isoleren

IoT-apparaten krijgen zelden updates en hebben vaak vaste inloggegevens. Zet ze daarom in een eigen VLAN en laat de firewall alleen het minimaal noodzakelijke toe:

- Naar internet alleen voor de dienst die de fabrikant nodig heeft; een lijst van doelen of poorten.
- Naar het interne netwerk niets, behalve een gedefinieerde beheerserver (bijvoorbeeld camerasoftware).
- Geen verkeer tussen IoT-apparaten onderling als dat niet hoeft (client isolation of private VLAN).

## Statische adressen documenteren

Leg elk vast adres vast in een IPAM of in het IP-plan met: adres, DNS-naam, MAC, eigenaar, VLAN, datum en reden. Zet het vaste bereik buiten het DHCP-bereik, of gebruik een reservering zodat DHCP het adres kent.

```text
Adres        | Naam       | MAC               | Klasse  | VLAN | Eigenaar
10.10.0.11   | AMS-DC01   | 00-15-5D-01-AA-01 | Server  | 10   | Beheer
10.20.0.30   | PRN-ADM-01 | 00-11-22-33-44-55 | Printer | 20   | Facilitair
10.60.0.12   | CAM-ING-01 | AA-BB-CC-00-11-22 | IoT     | 60   | Facilitair
```

## Controle van het netwerk (leest alleen)

```powershell safe
Get-DhcpServerv4Reservation -ScopeId 10.20.0.0 | Select-Object IPAddress, ClientId, Name
```

```bash safe
ip -br addr
ip neigh show
```

## Veelvoorkomende fouten

- Statische adressen binnen het DHCP-bereik, met dubbele adressen als gevolg.
- Printers dynamisch zonder reservering; gebruikers raken de verbinding kwijt na een nieuwe lease.
- IoT in het clientnetwerk, waardoor een gehackte camera toegang tot bestandsservers heeft.
- Geen administratie van vaste adressen.

## Controle achteraf

- Elk vast adres staat in de administratie.
- Het IoT-VLAN heeft geen route naar het server- of clientnetwerk, behalve afgesproken uitzonderingen.
- Een willekeurig apparaat is binnen een minuut terug te vinden op naam of adres.

---
id: wifi-ontwerp-access-points-kanaalplan
title: Wifi-ontwerp: aantal access points rekenen en kanaalplan opstellen
category: ontwerp
subcategory: Wifi
description: Het aantal access points bepalen op basis van capaciteit en dekking, kanalen en bandbreedtes kiezen voor 2,4 en 5 GHz, SSID-opzet en een controle met een site survey.
kind: procedure
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Wifi, Netwerk]
tags: [wifi ontwerp, access point, ap aantal, kanaalplan, site survey, capaciteit, dekking, 2.4 ghz, 5 ghz, kanalen, ssid, kanaalbreedte, channel plan, roaming, wlan design, dfs, zendvermogen]
wp: [P2-K1-W1, P2-K1-W2]
related: [wifi-rf-kanaalbezetting-interferentie, wifi-standaarden-kanalen-frequenties, wifi-basis, poe-bekabeling-utp-glasvezel]
status: practice
source: Wi-Fi Alliance | https://www.wi-fi.org | unverified | niet live gecontroleerd
---
## Doel

Een wifi-ontwerp bepaalt waar access points (AP's) komen, welk kanaal en vermogen ze krijgen en welke netwerken ze uitzenden. De uitkomst is een plan dat zowel dekking als capaciteit levert.

## Wanneer gebruik je dit?

- Bij nieuwbouw, verhuizing of vervanging van het wifi.
- Als gebruikers klagen over wegvallers of traagheid ondanks "volle balken".
- Bij toename van het aantal apparaten.

## Stap 1: capaciteit rekenen

Voorbeeld: kantoor van 1200 m2, 80 medewerkers.

1. Apparaten per persoon: 2 (laptop en telefoon). 80 x 2 = 160 apparaten.
2. Praktijkrichtlijn: ongeveer 25 tot 30 actieve clients per AP op 5 GHz voor normaal kantoorgebruik (indicatief; hangt af van applicaties en wifi-generatie).
3. 160 / 30 = 5,3, dus afgerond 6 AP's voor capaciteit.
4. Dekking: reken met een AP per circa 300 tot 400 m2 bij kantoormuren (indicatief): 1200 / 400 = 3 AP's.
5. De grootste uitkomst wint: **6 AP's**. Capaciteit is hier bepalend.

> [!INFO] Dit zijn richtwaarden. Muurmateriaal, gebouwvorm en toepassingen (video, spraak) wijzigen het aantal. Controleer altijd met een predictive of on-site survey.

## Stap 2: kanaalplan

| Band | Opties | Advies |
|---|---|---|
| 2,4 GHz | Kanalen 1, 6 en 11 overlappen niet bij 20 MHz | Alleen 20 MHz; zet 2,4 GHz op een deel van de AP's uit; houd het voor oude apparaten |
| 5 GHz | In Europa 19 kanalen van 20 MHz (36-48, 52-64 DFS, 100-140 DFS) | 20 of 40 MHz; 80 MHz alleen bij weinig AP's |

Regels:

- Naburige AP's krijgen verschillende kanalen; hergebruik pas op afstand.
- Verlaag het zendvermogen zodat cellen kleiner worden; een AP op maximaal vermogen veroorzaakt meer interferentie dan dekking.
- DFS-kanalen kunnen tijdelijk uitvallen als er radar wordt gedetecteerd; neem ze mee in het plan maar controleer in de praktijk.
- Houd het aantal SSID's beperkt (meestal 3 of 4); elk SSID kost beaconcapaciteit.

## Stap 3: SSID-opzet

| SSID | Beveiliging | VLAN |
|---|---|---|
| Corp | WPA2/WPA3-Enterprise (802.1X) | Client-VLAN |
| Gast | Open met portal of een wachtwoord, client isolation | Gast-VLAN |
| IoT | Wachtwoord, beperkte regels | IoT-VLAN |

## Stap 4: aansluiten en voeding

Elke AP krijgt een UTP-kabel naar een PoE-switch. Controleer het PoE-budget: de som van het vermogen van alle AP's moet binnen het switchbudget blijven (zie het artikel over PoE).

## Stap 5: controle

Voer na installatie een survey uit en kijk op een client naar de signaalsterkte en omringende netwerken (Windows, leest alleen):

```cmd safe
netsh wlan show interfaces
netsh wlan show networks mode=bssid
```

## Veelvoorkomende fouten

- Te weinig AP's en te hoog zendvermogen.
- Alle AP's op hetzelfde kanaal.
- 80 MHz-kanalen in een dichte omgeving, waardoor er geen gescheiden kanalen overblijven.
- Geen rekening gehouden met roaming: te weinig overlap leidt tot haperingen bij lopen.

## Controle achteraf

- Signaal in alle ruimtes sterker dan ongeveer -67 dBm (richtwaarde voor spraak en video) met een goede signaal-ruisverhouding.
- Geen kanaalconflicten tussen naburige AP's.
- Een speedtest en een belasting met meerdere clients voldoen aan de eisen.

---
id: structurele-bekabeling-dimensioneren-patchpanelen
title: Structurele bekabeling dimensioneren: werkplekken, patchpanelen en labels
category: ontwerp
subcategory: Fysieke infrastructuur
description: Bekabeling dimensioneren met kabelaantallen per werkplek, maximale lengte (90 m permanent link), patchpanelen per rack, poortreserve en een labelschema dat bij beide uiteinden klopt.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Bekabeling, Netwerk]
tags: [structurele bekabeling, patchpaneel, patch panel, utp, cat6a, 90 meter, permanent link, channel, labelschema, werkplek, kabelaantallen, poortreserve, wandcontactdoos, label, kabelontwerp, bekabeling dimensioneren]
wp: [P2-K1-W1, P2-K1-W2]
related: [netwerkdocumentatie-kabelplan, poe-bekabeling-utp-glasvezel, rack-layout-ontwerp-serverruimte, ip-adresplan-sjabloon]
status: general
source: ISO/IEC 11801 en TIA-568 structured cabling | https://www.iso.org | unverified | niet live gecontroleerd
---
## Doel

Structurele bekabeling blijft jaren liggen, dus de dimensionering moet kloppen voor de gewenste levensduur. Dit artikel gaat over aantallen, lengtes en labels; het vastleggen van de kabeltabel zelf staat in het artikel over netwerkdocumentatie.

## Wanneer gebruik je dit?

- Bij nieuwbouw, verbouwing of een kantoorverhuizing.
- Bij het plannen van een nieuwe patchkast of een extra verdieping.
- Bij een offerteaanvraag aan een installateur.

## Richtlijnen

| Onderwerp | Richtwaarde |
|---|---|
| Maximale lengte vaste kabel (permanent link) | 90 m |
| Totale lengte inclusief patchsnoeren (channel) | 100 m (samen maximaal 10 m patchsnoeren) |
| Kabeltype nieuw | Minimaal Cat6A voor nieuwe bekabeling die jaren meegaat; Cat6 voor 1 Gbit/s |
| Werkplek | Minimaal 2 aansluitingen (computer en telefoon of reserve) |
| Extra punten | AP's (1 per AP, op het plafond), printers, vergaderschermen, deurpanelen |
| Reserve poorten per patchpaneel en switch | Minimaal 20% |

## Rekenvoorbeeld

Verdieping met 40 werkplekken, 4 AP's, 3 printers, 2 vergaderschermen.

1. Werkplekken: 40 x 2 = 80 punten.
2. AP's 4 + printers 3 + schermen 2 = 9 punten.
3. Totaal 89 punten. Reserve 20% = 17,8, afgerond 18. Totaal 107 punten.
4. Patchpaneel van 24 poorten: 107 / 24 = 4,46, dus 5 panelen van 24 (120 poorten).
5. Switchpoorten: 3 switches van 48 poorten = 144 poorten, voldoende voor 89 actieve punten plus uplinks en groei.
6. Patchkast: 5 panelen x 1U = 5U, 3 switches = 3U, kabelgeleiders ongeveer 5U; reken in totaal ongeveer 15U.

Controleer de maximumlengte: de afstand tot de verst gelegen aansluiting mag niet boven 90 m uitkomen; gebruik zo nodig een tweede etageverdeler.

## Labelschema

Gebruik een vast schema en label beide kanten identiek en leesbaar.

| Element | Patroon | Voorbeeld |
|---|---|---|
| Wandpunt | `<verdieping>-<ruimte>-<nummer>` | `02-14-03` |
| Patchpaneelpoort | `<rack>-<paneel>-<poort>` | `A02-PP3-17` |
| Switchpoort | `<switch>-<poort>` | `SW02-1/0/17` |
| Patchsnoer | Kleur plus lengte | Blauw 1 m voor clients, geel voor PoE |

De koppeling wandpunt naar paneelpoort leg je vast in een tabel. Een label dat naar een tabel verwijst, voorkomt dat je alles opnieuw moet labelen bij verhuizing.

## Meten bij oplevering

Laat de installateur elk punt doormeten en ontvang het meetrapport; die rapporten zijn de basis voor garantie. Bewaar ze bij het opleverdossier.

## Veelvoorkomende fouten

- Te weinig punten ("een per werkplek"), waardoor later tijdelijke wifi of een mini-switch nodig is.
- Geen reserve in het paneel; groei vereist een nieuw rack.
- Labels die alleen aan een kant zitten of met de hand zijn geschreven.
- Geen meetrapport, dus geen bewijs van kabelkwaliteit.

## Controle achteraf

- Elk punt heeft een label, een meetrapport en staat in de kabeltabel.
- De totale lengte is nergens meer dan 90 m.
- Minimaal 20% poorten vrij.

---
id: rack-layout-ontwerp-serverruimte
title: Rack-layout ontwerpen voor een serverruimte of netwerkkast
category: ontwerp
subcategory: Fysieke infrastructuur
description: Apparatuur in een 19 inch rack indelen op basis van gewicht, koeling, kabelroutes en toegankelijkheid, met een voorbeeldindeling per U, voeding via twee PDU's en rekenregels.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Rack, Fysieke infra]
tags: [rack layout, rack, 19 inch, u-positie, serverruimte, rackindeling, pdu, kabelbeheer, koude gang, warme gang, blanking panel, gewichtsverdeling, rack elevation, serverkast, datacenter]
wp: [P2-K1-W1, P2-K1-W2]
related: [structurele-bekabeling-dimensioneren-patchpanelen, ups-dimensionering-rekenvoorbeeld, koeling-serverruimte-basis, netwerkdocumentatie-kabelplan]
status: general
source: EIA-310 19-inch rack standaard | https://www.ecianow.org | unverified | niet live gecontroleerd
---
## Doel

Een rack-layout beschrijft op welke U-positie elk apparaat komt en hoe voeding en kabels lopen. Een goede indeling vermindert risico's, maakt onderhoud makkelijker en houdt de koeling in balans.

## Wanneer gebruik je dit?

- Bij het inrichten van een nieuwe serverruimte of kast.
- Voor het plaatsen van nieuwe apparatuur.
- Voor de documentatie ("rack elevation") die een beheerder bij elke wijziging nodig heeft.

## Basisgegevens

- Een 19 inch rack heeft een breedte van 19 inch voor de apparatuur; een U (rack unit) is 1,75 inch, dus 44,45 mm.
- Gangbare racks zijn 42U; een kleine kast is 12U tot 24U.
- Diepte: let op de diepte van servers (soms meer dan 700 mm) en reken kabelruimte achter in; veel racks zijn 1000 tot 1200 mm diep.
- Kijk naar het draagvermogen van de rackvloer en de rails.

## Indelingsregels

1. **Zwaar onder, licht boven.** UPS en zware servers onderin, switches en patchpanelen bovenin. Dit voorkomt kantelen.
2. **Koele lucht van voor naar achter.** Zet alle apparatuur in dezelfde richting en vul lege U's met blanking panels (blindpanelen) zodat warme lucht niet terugstroomt.
3. **Patchpanelen en switches dicht bij elkaar** met kabelgeleiders ertussen, om korte patchsnoeren te houden.
4. **Voeding gescheiden:** twee PDU's (A en B) aan weerszijden; dubbel gevoede apparaten sluit je op beide aan, enkelvoudige apparaten verdeel je gelijkmatig.
5. **Kabelbeheer:** stroomkabels aan een kant, datakabels aan de andere, om storing en warmte te beperken.
6. **Ruimte voor groei:** houd minimaal 20% van de U's vrij.
7. **Toegang:** zet apparaten die vaak bereikt moeten worden (KVM, back-up) op werkhoogte.

## Voorbeeldindeling 24U

| U | Apparaat | Opmerking |
|---|---|---|
| 24 | Patchpaneel 24 poorten | Naar verdieping 1 |
| 23 | Kabelgeleider 1U | |
| 22 | Switch core A | |
| 21 | Switch core B | |
| 20 | Kabelgeleider 1U | |
| 19 | Firewall 1U | |
| 18-15 | Blanking panels | Reserve |
| 14-13 | Server HV01 (2U) | |
| 12-11 | Server HV02 (2U) | |
| 10-9 | NAS back-up (2U) | |
| 8-6 | Reserve | |
| 5-1 | UPS 3U plus accupakket | Onderin vanwege gewicht |

## Gewichts- en vermogenscontrole

Tel het gewicht van alle apparatuur op en controleer dit met de rackspecificatie. Tel het verbruik per PDU op: bij twee gevoede PDU's moet een PDU het totaal kunnen dragen als de ander uitvalt (zie het UPS-artikel).

## Veelvoorkomende fouten

- Een zware UPS bovenin of in het midden.
- Apparatuur die tegen de koelrichting in staat.
- Geen blindpanelen, waardoor warme lucht terugkomt.
- Slechts een voedingspad; een PDU die uitvalt zet het hele rack uit.
- Geen rack elevation in de documentatie, zodat niemand weet wat waar staat.

## Controle achteraf

- De rack elevation (tekening) komt overeen met de werkelijkheid.
- Beide PDU's zijn belast onder 80% van hun capaciteit, ook bij uitval van een PDU.
- De temperatuur aan de voorzijde van de bovenste apparatuur blijft binnen de specificatie.

---
id: ups-dimensionering-rekenvoorbeeld
title: UPS dimensioneren: vermogen, VA, overbruggingstijd en gecontroleerd afsluiten
category: ontwerp
subcategory: Fysieke infrastructuur
description: Een UPS kiezen met een rekenvoorbeeld voor het verbruik in watt, omrekening naar VA via de arbeidsfactor, groeimarge, belastinggraad, overbruggingstijd en koppeling met shutdown-software.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [UPS, Stroom, Fysieke infra]
tags: [ups, dimensioneren, vermogen, watt, va, arbeidsfactor, power factor, overbrugging, runtime, accu, shutdown, nut, upsc, groeimarge, noodstroom, stroomuitval, belasting, rekenvoorbeeld]
wp: [P2-K1-W1, P2-K1-W2]
related: [rack-layout-ontwerp-serverruimte, koeling-serverruimte-basis, high-availability-beschikbaarheid-sla-rekenen, spof-analyse-redundantiepatronen]
status: practice
source: Network UPS Tools (NUT) | https://networkupstools.org | unverified | niet live gecontroleerd
---
## Doel

Een UPS (onderbrekingsvrije voeding) overbrugt een stroomonderbreking en geeft apparaten de tijd om netjes af te sluiten. Een te kleine UPS valt direct uit bij belasting; een te grote kost onnodig geld.

## Wanneer gebruik je dit?

- Bij het inrichten van een serverruimte of netwerkkast.
- Bij uitbreiding van apparatuur in een bestaand rack.
- Als een UPS-alarm "overbelasting" meldt.

## Begrippen

- **Watt (W):** het werkelijke vermogen dat apparatuur opneemt.
- **VA (voltampere):** het schijnbare vermogen. VA = W / arbeidsfactor (power factor, PF).
- Moderne servervoedingen hebben vaak een PF van ongeveer 0,9 of hoger; kijk naar de UPS-specificatie, die zowel VA als W vermeldt. Kijk altijd naar de wattwaarde van de UPS.

## Rekenvoorbeeld

Belasting: twee servers van 450 W, een switch van 150 W, een NAS van 80 W en een firewall van 40 W.

1. Totaal: 2 x 450 + 150 + 80 + 40 = **1170 W**. Gebruik gemeten waarden als je ze hebt, niet het typeplaatje (dat is het maximum).
2. Groei van 20%: 1170 x 1,2 = **1404 W**.
3. Maximale belasting van de UPS op ongeveer 80%: 1404 / 0,8 = **1755 W** minimaal.
4. Omrekening naar VA bij PF 0,9: 1755 / 0,9 = **1950 VA**. Kies een UPS van minimaal 2000 VA en 1800 W of groter, afhankelijk van het aanbod.

## Overbruggingstijd

Formule (grof): tijd in uren = accucapaciteit (Wh) x rendement / belasting (W).

Voorbeeld: vier accu's van 12 V en 9 Ah = 4 x 12 x 9 = 432 Wh. Met een rendement van 0,85: 432 x 0,85 = 367 Wh. Bij 1170 W: 367 / 1170 = 0,31 uur, ongeveer **19 minuten**.

> [!INFO] De werkelijke tijd is korter bij hoge belasting en bij oudere accu's. Gebruik de runtimetabel van de fabrikant en reken met een accu die na 3 tot 5 jaar vervangen wordt.

Bepaal welke tijd nodig is: tijd voor een gecontroleerde shutdown van alle servers (bijvoorbeeld 10 minuten) plus marge. Wil je langer door, dan is een externe accupack of een generator nodig; bij een korte uitval van enkele minuten volstaat de UPS.

## Gecontroleerd afsluiten

De UPS moet apparaten laten afsluiten voordat de accu leeg is. Dat kan via een netwerkkaart en de software van de fabrikant, of met Network UPS Tools (NUT).

Status van een UPS uitlezen met NUT (leest alleen):

```bash safe
upsc myups@localhost
upsc myups@localhost battery.charge
upsc myups@localhost ups.load
```

Controleer ook dat de shutdown-drempel (bijvoorbeeld bij 30% accu of 5 minuten resterend) en de volgorde (eerst applicaties, dan databases, dan hypervisors) vastgelegd zijn.

## Aansluiten

- Sluit de UPS aan op een eigen groep van de verdeelkast.
- Sluit geen laserprinters of stofzuigers aan; die trekken piekvermogens.
- Gebruik twee UPS-en en twee PDU's voor kritieke servers met dubbele voeding (zie het artikel over SPOF's).

## Veelvoorkomende fouten

- VA en W verwisselen: een UPS van 1500 VA kan 900 W leveren, niet 1500 W.
- Op het typeplaatje rekenen in plaats van op gemeten verbruik.
- Geen test van de UPS; de accu blijkt na 4 jaar leeg.
- Geen shutdown-koppeling, dus de servers vallen hard uit zodra de accu leeg is.

> [!WAARSCHUWING] Test de uitval nooit tijdens kantooruren zonder afspraak; een UPS die niet blijkt te werken, zet de omgeving uit.

## Controle achteraf

- Belasting op de UPS-display onder 80%.
- Geplande test: stekker eruit op een afgesproken moment; servers sluiten gecontroleerd af en starten daarna weer op.
- Vervangdatum van de accu staat in de planning.

---
id: koeling-serverruimte-basis
title: Koeling van een serverruimte: warmtelast rekenen en basiskeuzes
category: ontwerp
subcategory: Fysieke infrastructuur
description: De warmtelast van apparatuur omrekenen naar kW en BTU/h, koelcapaciteit met marge kiezen, temperatuurrichtlijnen, luchtstroom en meting van temperaturen.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Koeling, Fysieke infra]
tags: [koeling, airco, serverruimte, warmtelast, btu, kw, temperatuur, luchtstroom, hot aisle, cold aisle, blanking panels, cooling, thermal load, precisiekoeling, sensors, ipmitool]
wp: [P2-K1-W1, P2-K1-W2]
related: [ups-dimensionering-rekenvoorbeeld, rack-layout-ontwerp-serverruimte, capaciteitsplanning]
status: practice
source: ASHRAE TC 9.9 thermal guidelines | https://www.ashrae.org | unverified | niet live gecontroleerd
---
## Doel

Alle elektrische energie die IT-apparatuur opneemt, komt als warmte vrij. De koeling moet die warmte afvoeren, anders loopt de temperatuur op en vallen apparaten uit of verslijten sneller.

## Wanneer gebruik je dit?

- Bij het inrichten van een serverkast of -ruimte.
- Voor een rack met meer apparatuur.
- Als een ruimte bij warm weer te heet wordt.

## Warmtelast rekenen

Regels:

- 1 W elektrisch vermogen levert 1 W warmte. 1 kW = 3412 BTU/h (afgerond 3,412 BTU/h per W).
- Gebruik gemeten of gespecificeerd verbruik van alle apparatuur, inclusief UPS-verliezen (ongeveer 5 tot 10% extra, indicatief).

Voorbeeld (zelfde belasting als in het UPS-artikel): 1170 W.

1. Warmtelast IT: 1170 W = 1,17 kW.
2. UPS-verlies, indicatief 8%: 1170 x 0,08 = 94 W.
3. Verlichting en overige: neem 100 W.
4. Totaal: 1170 + 94 + 100 = 1364 W, ongeveer 1,36 kW.
5. Marge voor groei van 20%: 1364 x 1,2 = 1637 W, dus ongeveer 1,6 kW koelcapaciteit.
6. In BTU/h: 1637 x 3,412 = 5586, ongeveer 5600 BTU/h.

Een comfortairco is meestal niet bedoeld voor continu bedrijf of lage buitentemperaturen; gebruik een airco die 24/7 mag draaien en bij voorkeur een tweede unit voor redundantie (N+1).

## Temperatuur en luchtstroom

- Veel fabrikanten adviseren een inlaattemperatuur van ongeveer 18 tot 27 graden Celsius voor serverapparatuur (ASHRAE-richtlijn voor luchtinlaat); controleer de specificatie van je apparatuur.
- Meet aan de voorzijde (inlaat) van de apparatuur, niet in het midden van de ruimte.
- Zorg voor koude lucht aan de voorzijde en warme afvoer aan de achterzijde (zie het rackartikel); gebruik blindpanelen.
- Condensatie: vermijd extreem lage temperaturen en hoge luchtvochtigheid.

## Controleren

Temperaturen uitlezen op een server met IPMI (administrator; leest alleen):

```bash safe admin
sudo ipmitool sdr type Temperature
```

Op een Linux-host met lm-sensors:

```bash safe
sensors
```

Zet bij voorkeur een temperatuursensor met alarm in de ruimte, gekoppeld aan monitoring, zodat een uitgevallen airco opvalt voordat servers uitvallen.

## Veelvoorkomende fouten

- Een serverkast in een afgesloten ruimte zonder luchtverversing of koeling.
- Een airco zonder herstart na een stroomuitval; hij blijft uit staan.
- Een tweede airco ontbreekt; bij uitval is er direct een probleem.
- Geen temperatuurmonitoring.

> [!LET OP] Een koeling zonder noodstroom valt bij stroomuitval uit terwijl de UPS de servers nog laat draaien. Plan de overbrugging mee of schakel servers bij temperatuurstijging af.

## Controle achteraf

- De inlaattemperatuur blijft binnen de specificatie op de warmste dag.
- Een alarm bij overschrijding gaat af naar de beheerders.
- De koelcapaciteit is groter dan de warmtelast plus marge.

---
id: spof-analyse-redundantiepatronen
title: Single point of failure (SPOF) analyse en redundantiepatronen
category: ontwerp
subcategory: Continuiteit
description: Een SPOF-analyse uitvoeren per laag van de omgeving, de gangbare redundantiepatronen (N+1, 2N, active-active, active-passive) kiezen en de restrisico's vastleggen.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Redundantie, Architectuur]
tags: [spof, single point of failure, redundantie, n+1, 2n, active-active, active-passive, failover, beschikbaarheid, ontwerpreview, keten, afhankelijkheden, risicoanalyse, redundancy, resilience]
wp: [P2-K1-W1, P2-K1-W2]
related: [high-availability-beschikbaarheid-sla-rekenen, service-afhankelijkhedenkaart, technische-risicoanalyse, fhrp-hsrp-vrrp-gateway-redundantie, failover-clustering-concept-quorum]
status: general
source: Eigen werkwijze, algemeen gangbare betrouwbaarheidsanalyse | https://www.iso.org | unverified | niet live gecontroleerd
---
## Doel

Een single point of failure is een onderdeel waarvan de uitval de hele dienst stilzet. Een SPOF-analyse zoekt die onderdelen op en maakt bewust een keuze: dubbel uitvoeren of het risico accepteren.

## Wanneer gebruik je dit?

- In elk ontwerp waar beschikbaarheid een eis is.
- Bij een ontwerpreview of na een storing.
- Bij het vergelijken van varianten met en zonder redundantie.

## Procedure

1. Teken de keten van de dienst, van gebruiker tot gegevens (zie de afhankelijkhedenkaart).
2. Loop elke laag langs en vraag: "Wat gebeurt er als dit uitvalt?"
3. Noteer per onderdeel: enkelvoudig of dubbel, impact bij uitval, herstelmethode en -tijd.
4. Markeer de SPOF's en kies per SPOF: redundantie, snelle vervanging (reserveonderdeel, garantie) of accepteren.
5. Bereken de beschikbaarheid van de keten (serieschakeling vermenigvuldigt, zie het HA-artikel).
6. Leg de restrisico's vast met een eigenaar.

## Lagen om langs te lopen

| Laag | Voorbeelden van SPOF's |
|---|---|
| Voeding | Een stopcontactgroep, een UPS, een PDU, een voedingsmodule |
| Koeling | Een airco |
| Netwerk | Een switch, een uplink, een firewall, een router, een internetlijn |
| Server | Een hypervisorhost, een voeding, een netwerkkaart |
| Opslag | Een controller, een schijf (RAID), een SAN |
| Dienst | Een domeincontroller, een DHCP-server, een DNS-server, een certificaatautoriteit |
| Gegevens | Een back-up op dezelfde opslag, geen externe kopie |
| Mensen en proces | Een beheerder met kennis, een enkel account met rechten, een onbekende procedure |

## Redundantiepatronen

| Patroon | Betekenis | Voorbeeld |
|---|---|---|
| N+1 | Een extra eenheid boven wat nodig is | Hypervisorcluster met een host reserve |
| 2N | Volledig dubbel, elk pad draagt alles | Twee voedingspaden A en B |
| Active-active | Beide delen werken tegelijk | Twee webservers achter een load balancer |
| Active-passive | Een werkt, de ander wacht | Twee firewalls met failover |
| Koud reserveonderdeel | Onderdeel op de plank | Een reserveswitch |

> [!INFO] Redundantie die niet getest wordt, is een aanname. Plan een failovertest en leg de uitslag vast.

## Voorbeeld

| Onderdeel | Enkelvoudig? | Impact | Maatregel |
|---|---|---|---|
| Internetlijn | Ja | Geen toegang tot cloud | 4G-backuplijn |
| Firewall | Ja | Alles uit | Tweede firewall in HA-paar |
| Domeincontroller | Nee (2 stuks) | Geen | Geen |
| Back-up | Zelfde NAS | Verlies bij brand | Kopie extern |
| Beheerder | 1 persoon | Kennisverlies | Handleiding en tweede beheerder |

## Veelvoorkomende fouten

- Alleen hardware bekijken en mensen of processen vergeten.
- Twee onderdelen die dezelfde afhankelijkheid delen (twee servers op een voeding).
- Failover niet getest.
- Redundantie toevoegen waar de kosten niet in verhouding staan tot de impact.

## Controle achteraf

- Elke SPOF heeft een besluit: dubbel, vervangbaar of geaccepteerd.
- De beschikbaarheid van de keten is herberekend.
- Een failovertest is gepland of uitgevoerd.

---
id: server-sizing-rekenvoorbeeld-cpu-ram-disk
title: Server sizing: CPU, RAM en schijfruimte berekenen voor een virtuele omgeving
category: ontwerp
subcategory: Capaciteit
description: Hostcapaciteit rekenen vanuit een lijst met VM's, met overcommit voor CPU, RAM zonder overcommit, groeimarge, N+1 en meten van de huidige belasting met PowerShell of Linux-tools.
kind: procedure
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Virtualisatie, Capaciteit, PowerShell]
tags: [server sizing, dimensionering, cpu, ram, vcpu, overcommit, overcommitment, schijfruimte, groeimarge, n+1, host, hypervisor, performance counters, get-counter, free, iostat, rekenvoorbeeld, capacity]
wp: [P2-K1-W1, P2-K1-W2]
related: [capaciteitsplanning, vsphere-ha-admission-control-capaciteit, serverinventarisatie-sjabloon, storage-ontwerp-raid-iops-rekenvoorbeeld]
status: practice
source: Microsoft Learn - Get-Counter | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.diagnostics/get-counter | official | niet live gecontroleerd
---
## Doel

Sizing bepaalt hoeveel CPU, geheugen en opslag de hosts nodig hebben. Je rekent van de vereisten van de virtuele machines naar de fysieke host, met marge voor groei en uitval.

## Wanneer gebruik je dit?

- Bij de aanschaf van nieuwe virtualisatiehosts.
- Bij consolidatie van fysieke servers naar virtuele machines.
- Bij een offerte: de leverancier moet kunnen onderbouwen wat hij aanbiedt.

## Stap 1: inventariseer de huidige belasting

Meet minimaal een volledige werkweek, inclusief piekmomenten (maandafsluiting, back-upvenster).

```powershell safe
Get-Counter '\Processor(_Total)\% Processor Time','\Memory\Available MBytes','\PhysicalDisk(_Total)\Disk Transfers/sec' -SampleInterval 5 -MaxSamples 3
```

```powershell safe
Get-CimInstance Win32_OperatingSystem | Select-Object @{n='RAM_GB';e={[math]::Round($_.TotalVisibleMemorySize/1MB,1)}}
```

Linux:

```bash safe
lscpu | grep -E "^CPU\(s\)|Model name"
free -h
iostat -x 5 3
```

> [!INFO] `iostat` zit in het pakket `sysstat`; installeer dat eerst als het ontbreekt.

## Stap 2: rekenvoorbeeld

| Soort | Aantal | vCPU per VM | RAM per VM | vCPU totaal | RAM totaal |
|---|---|---|---|---|---|
| Kleine dienstservers | 8 | 2 | 8 GB | 16 | 64 GB |
| Applicatieservers | 6 | 4 | 16 GB | 24 | 96 GB |
| Databaseservers | 2 | 8 | 64 GB | 16 | 128 GB |
| Lichte servers | 4 | 2 | 4 GB | 8 | 16 GB |
| **Totaal** | 20 | | | **64** | **304 GB** |

CPU:

1. Gekozen overcommit-verhouding vCPU:fysieke core van 4:1 (indicatief voor een gemiddelde kantooromgeving; lager voor zware belasting).
2. 64 / 4 = 16 cores.
3. Groei van 30%: 64 x 1,3 = 83,2 vCPU; 83,2 / 4 = 20,8, afgerond **21 cores**.

RAM (zonder overcommit):

1. 304 GB x 1,3 groei = 395,2 GB.
2. Overhead hypervisor en reserve, 10%: 395,2 x 1,1 = 434,7, afgerond **435 GB**.

Schijfruimte:

1. Besturingssysteem: 20 x 60 GB = 1200 GB.
2. Gegevens: 2 databases x 500 GB = 1000 GB, plus bestanden en overig 800 GB = 1800 GB.
3. Totaal 3000 GB. Groei 30%: 3900 GB. Snapshots en vrije ruimte 20%: 3900 x 1,2 = **4680 GB** bruikbaar.

## Stap 3: N+1

Bij twee hosts moet elke host het totaal kunnen dragen: dus elke host minimaal 21 cores en 435 GB. Kies bijvoorbeeld twee hosts van 24 cores en 512 GB. Met drie hosts is dat per host ongeveer de helft van het totaal (11 cores en 218 GB), maar kies dan een marge op de werkelijke verdeling.

## Veelvoorkomende fouten

- Rekenen met het gemiddelde in plaats van de piek.
- RAM overcommitten voor databases.
- Hosts zonder N+1; bij onderhoud of uitval staat de capaciteit tekort.
- Vergeten dat CPU-licenties (per core) bij sommige software extra kosten betekenen.
- Geen rekening houden met opslagprestaties (IOPS), zie het opslagartikel.

## Controle achteraf

- Na ingebruikname: CPU-ready, geheugengebruik en latency meten tegen de aannames.
- De capaciteitsplanning wordt per half jaar herzien (zie het artikel over capaciteitsplanning).

---
id: storage-ontwerp-raid-iops-rekenvoorbeeld
title: Storage-ontwerp: RAID-keuze, nuttige capaciteit en IOPS rekenen
category: ontwerp
subcategory: Capaciteit
description: Opslag ontwerpen met een vergelijking van RAID 5, 6 en 10 op nuttige capaciteit en schrijfstraf, een IOPS-rekenvoorbeeld, hot spare en afwegingen voor flash en HDD.
kind: procedure
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Opslag, RAID]
tags: [storage ontwerp, raid, raid 10, raid 5, raid 6, iops, write penalty, schrijfstraf, nuttige capaciteit, usable capacity, hot spare, ssd, hdd, latency, storage design, rebuild]
wp: [P2-K1-W1, P2-K1-W2]
related: [raid-niveaus-0-1-5-6-10-vergelijking, capaciteitsplanning, server-sizing-rekenvoorbeeld-cpu-ram-disk, backup-herstelprocedure]
status: practice
source: SNIA Dictionary | https://www.snia.org/education/dictionary | unverified | niet live gecontroleerd
---
## Doel

Bij het ontwerpen van opslag draait het om drie vragen: hoeveel bruikbare ruimte, hoeveel prestaties (IOPS en latency) en hoeveel uitval kan het systeem aan. De RAID-keuze bepaalt alle drie.

## Wanneer gebruik je dit?

- Bij de aanschaf van een server, NAS of SAN.
- Als virtuele machines traag zijn terwijl CPU en RAM voldoende zijn.
- Bij de keuze tussen RAID 5, 6 en 10 voor een nieuw volume.

## Nuttige capaciteit

Voorbeeld: 8 SSD's van 1,92 TB.

| RAID | Formule nuttige capaciteit | Resultaat | Uitval die het overleeft |
|---|---|---|---|
| RAID 10 | (n / 2) x grootte | 4 x 1,92 = 7,68 TB | 1 schijf per paar (minimaal 1 gegarandeerd) |
| RAID 5 | (n - 1) x grootte | 7 x 1,92 = 13,44 TB | 1 schijf |
| RAID 6 | (n - 2) x grootte | 6 x 1,92 = 11,52 TB | 2 schijven |

Een hot spare telt niet mee voor capaciteit en haalt een schijf van het totaal af.

## Schrijfstraf en IOPS

Elke schrijfactie van een host kost bij RAID meerdere schrijfacties op schijven. Gangbare waarden:

| RAID | Schrijfstraf |
|---|---|
| RAID 10 | 2 |
| RAID 5 | 4 |
| RAID 6 | 6 |

Formule: back-end IOPS = lees-IOPS + (schrijf-IOPS x schrijfstraf).

Voorbeeld: de werklast is 3000 IOPS met 70% lezen en 30% schrijven.

1. Lezen: 0,7 x 3000 = 2100.
2. Schrijven: 0,3 x 3000 = 900.
3. RAID 10: 2100 + 900 x 2 = **3900** IOPS op de schijven.
4. RAID 5: 2100 + 900 x 4 = **5700** IOPS.
5. RAID 6: 2100 + 900 x 6 = **7500** IOPS.

Aantal schijven voor IOPS bij HDD: neem als indicatie ongeveer 140 IOPS voor een 10K-SAS-schijf (afhankelijk van model en werklast). Voor RAID 10: 3900 / 140 = 27,9, dus **28 schijven**. Een SSD levert vele duizenden IOPS per schijf; dan wordt capaciteit de bepalende factor, niet IOPS.

## Keuzes

- **Databases en virtuele machines (veel schrijven):** RAID 10, bij flash is ook RAID 5 of 6 vaak acceptabel.
- **Archief, bestanden en back-ups (veel lezen, grote schijven):** RAID 6. Bij grote HDD's duurt een rebuild lang, en in die tijd is een tweede uitval een risico.
- **RAID is geen back-up.** Een verwijderde of versleutelde bestand staat ook op alle schijven.

## Controle van de huidige belasting

```powershell safe
Get-Counter '\PhysicalDisk(_Total)\Disk Reads/sec','\PhysicalDisk(_Total)\Disk Writes/sec','\PhysicalDisk(_Total)\Avg. Disk sec/Transfer' -SampleInterval 5 -MaxSamples 3
```

```bash safe
iostat -x 5 3
```

## Veelvoorkomende fouten

- Alleen op terabytes selecteren en geen IOPS rekenen.
- RAID 5 met grote HDD's voor databases.
- Geen hot spare of geen monitoring van schijfstatus.
- Vergeten dat een virtuele omgeving de belasting van alle machines optelt.

## Controle achteraf

- De gemeten latency bij belasting blijft onder de afgesproken waarde (vaak 10 ms of lager voor databases; controleer de eis van de applicatie).
- Het alarm bij schijfuitval bereikt de beheerder.
- De restore van een back-up is getest.

---
id: virtualisatiecluster-ontwerpen-n-plus-1
title: Virtualisatiecluster ontwerpen: hosts, netwerk, opslag en N+1
category: ontwerp
subcategory: Virtualisatie
description: Een cluster van hypervisorhosts ontwerpen met het aantal hosts bij N+1, scheiding van verkeerstypen, gedeelde opslag, quorum en een controle met PowerCLI of FailoverClusters.
kind: procedure
platform: VMware vSphere, Hyper-V
difficulty: gevorderd
tech: [Virtualisatie, Cluster, PowerShell]
tags: [cluster, virtualisatie, n+1, hosts, ha, drs, live migration, vmotion, quorum, gedeelde opslag, vsan, csv, hypervisor, cluster ontwerp, failover cluster, powercli, get-cluster, get-clusternode, capaciteit]
wp: [P2-K1-W1, P2-K1-W2]
related: [vsphere-ha-admission-control-capaciteit, failover-clustering-concept-quorum, hyperv-replica-live-migration-cluster, server-sizing-rekenvoorbeeld-cpu-ram-disk, spof-analyse-redundantiepatronen]
status: practice
source: Microsoft Learn - Failover Clustering | https://learn.microsoft.com/en-us/windows-server/failover-clustering/failover-clustering-overview | official | niet live gecontroleerd
---
## Doel

Een virtualisatiecluster laat virtuele machines herstarten op een andere host bij uitval en maakt onderhoud zonder downtime mogelijk. Het ontwerp bepaalt het aantal hosts, het netwerk, de opslag en de bescherming tegen split-brain.

## Wanneer gebruik je dit?

- Bij een nieuwe virtualisatieomgeving of bij uitbreiding van twee naar meer hosts.
- Bij het opstellen van een ontwerp met de eis "onderhoud zonder uitval".

## Aantal hosts

De hoofdregel: reken het aantal hosts dat nodig is voor de belasting en voeg minimaal een host toe (N+1), zodat een uitval of onderhoud de dienstverlening niet raakt.

Voorbeeld uit het sizingartikel: de totale vraag past op 21 cores en 435 GB RAM.

- **Twee hosts:** elke host moet de volledige belasting kunnen dragen; dat betekent in normale toestand 50% benutting. Kleinste cluster.
- **Drie hosts:** elke host draagt in normale toestand een derde; bij uitval van een host moeten twee hosts alles dragen. Elke host heeft minimaal de helft van de vraag nodig: ongeveer 11 cores en 218 GB. Bij drie hosts is de benutting in normale toestand hoger (66% bij N+1) en zijn de hosts kleiner.
- Meer hosts verdelen het risico, maar verhogen de beheerlast en licentiekosten.

## Netwerk

Scheid het verkeer, fysiek of met VLAN's:

| Verkeer | Eigenschap |
|---|---|
| Beheer | Laag volume, hoge betrouwbaarheid |
| Virtuele machines | Meerdere VLAN's, trunk |
| Opslag (iSCSI, NFS of SMB) | Eigen VLAN, vaak 10 Gbit/s of meer |
| Live migration (vMotion) | Grote bursts, eigen netwerk |
| Cluster/heartbeat (Hyper-V) | Betrouwbaar en laag latent |

Gebruik minimaal twee netwerkkaarten per verkeerstype en sluit ze aan op twee switches, zodat een switch geen SPOF is.

## Opslag

- Gedeelde opslag (SAN, NAS of een software-gedefinieerde oplossing) is nodig om een VM op een andere host te starten.
- De opslag zelf moet redundant zijn: dubbele controllers, meerdere paden.
- Bij Hyper-V gebruik je Cluster Shared Volumes (CSV); bij vSphere VMFS- of NFS-datastores, of vSAN.

## Quorum en witness

Een cluster heeft een meerderheid nodig om te beslissen welke helft doorgaat. Bij een even aantal knooppunten (bijvoorbeeld twee) is een witness nodig: een schijf of een bestandsdeling of een cloudwitness. Zie het conceptartikel over quorum.

## Controle

Windows Failover Cluster (leest alleen):

```powershell safe
Get-ClusterNode | Select-Object Name, State
Get-ClusterQuorum
Get-ClusterSharedVolume | Select-Object Name, State
```

VMware (PowerCLI, leest alleen):

```powershell safe
Get-Cluster | Select-Object Name, HAEnabled, HAFailoverLevel, DrsEnabled
```

Een host voor onderhoud in maintenance mode zetten (wijzigt de omgeving; zorg dat de rest de VM's kan dragen):

```powershell change
Get-VMHost "esx02.corp.voorbeeld.nl" | Set-VMHost -State Maintenance
```

## Veelvoorkomende fouten

- Twee hosts zonder witness of met een slechte witnessplek.
- Het cluster op 90% benutting laten draaien, waardoor N+1 niet haalbaar is.
- Hosts met verschillende CPU-generaties zonder compatibiliteitsinstelling (EVC), waardoor live migratie niet werkt.
- Een enkele opslagcontroller of switch voor het hele cluster.

> [!LET OP] Test een host-uitval vooraf: haal een host gecontroleerd uit, kijk of de VM's op de andere hosts starten en of de prestaties acceptabel blijven.

## Controle achteraf

- Bij uitval van een host starten alle kritieke VM's binnen de afgesproken tijd.
- De totale benutting met een host minder blijft onder de afgesproken drempel.
- Alle verkeerstypen hebben twee paden.

---
id: ad-forestdomein-structuur-ontwerpen
title: Active Directory ontwerpen: forest, domeinen, domeincontrollers en FSMO-rollen
category: ontwerp
subcategory: Identiteit
description: De keuze tussen een of meerdere forests en domeinen, het aantal domeincontrollers, plaatsing van FSMO-rollen en de naamgeving, met een controle met PowerShell en netdom.
kind: concept
platform: Windows Server 2019/2022
difficulty: gevorderd
tech: [Active Directory, PowerShell]
tags: [active directory, forest, domein, domain, domeincontroller, fsmo, schema master, rid master, pdc emulator, global catalog, ad ontwerp, trust, een domein, netdom query fsmo, get-adforest, get-addomain, functional level]
wp: [P2-K1-W1, P2-K1-W2]
related: [ad-ds-forest-installeren, ad-sites-and-services-subnetten, gpo-ontwerp-ou-structuur-richtlijnen, dns-naamruimte-naamgevingsconventie-ontwerp, ad-tiering-model-admin-hardening]
status: practice
source: Microsoft Learn - Active Directory Domain Services | https://learn.microsoft.com/en-us/windows-server/identity/ad-ds/get-started/virtual-dc/active-directory-domain-services-overview | unverified | niet live gecontroleerd
---
## Doel

De structuur van Active Directory (forest, domeinen, sites en domeincontrollers) is lastig te wijzigen na ingebruikname. Dit artikel beschrijft de keuzes en geeft een ontwerp dat voor de meeste MKB-organisaties volstaat.

## Wanneer gebruik je dit?

- Bij een nieuwe omgeving of een migratie van een oude AD.
- Bij een fusie van twee organisaties.
- Als de vraag opkomt om een extra domein te maken.

## Uitgangspunten

| Onderwerp | Advies | Reden |
|---|---|---|
| Aantal forests | Een, tenzij een harde scheiding vereist is (bijvoorbeeld beveiligingsgrens of juridische scheiding) | Een forest is de beveiligingsgrens; meer forests betekent meer beheer |
| Aantal domeinen | Een, tenzij er een duidelijke reden is | Een domein is een beheergrens; meer domeinen geven meer complexiteit en meer domeincontrollers |
| Structuur | Gebruik OU's voor delegatie en GPO's, geen extra domeinen | OU's zijn flexibel te wijzigen |
| Domeincontrollers | Minimaal twee per domein, op verschillende hosts | Geen SPOF |
| Global catalog | Op alle domeincontrollers in een domein met een forest | Eenvoudig en robuust |
| DNS | AD-geintegreerd op de domeincontrollers | Replicatie via AD |
| Functioneel niveau | Zo hoog als alle DC's toestaan | Nieuwe functies; zie documentatie van het niveau |

## FSMO-rollen

Er zijn vijf rollen met een enkele houder. Twee gelden voor het hele forest, drie per domein.

| Rol | Bereik | Taak |
|---|---|---|
| Schema Master | Forest | Wijzigingen in het AD-schema |
| Domain Naming Master | Forest | Toevoegen en verwijderen van domeinen |
| PDC Emulator | Domein | Tijdbron, wachtwoordwijzigingen en lockouts |
| RID Master | Domein | Uitgifte van RID-blokken voor nieuwe objecten |
| Infrastructure Master | Domein | Verwijzingen naar objecten in andere domeinen |

In een omgeving met een domein plaats je alle rollen op een domeincontroller en documenteer je welke. Zorg dat de PDC Emulator een betrouwbare tijdbron heeft en dat een tweede DC de rollen kan overnemen bij uitval.

## Domeincontrollers plaatsen

- Een DC per locatie met meer dan een paar gebruikers en onbetrouwbare WAN-lijn (zie sites en subnetten).
- Op kleine locaties kan een DC in de cloud of op de hoofdlocatie volstaan.
- Houd domeincontrollers puur voor AD, DNS en DHCP/CA indien nodig, niet voor bestands- of applicatieservices.
- Maak een systeemstatus-back-up van minimaal twee DC's (zie back-upartikel).

## Naamgeving

Zie het artikel over DNS-naamruimte: kies een subdomein van een domein dat je bezit. Een NetBIOS-naam van maximaal 15 tekens komt mee met de domeinnaam. De naam van het domein is bijna niet meer te wijzigen, dus kies zorgvuldig.

## Controle (leest alleen)

```powershell safe admin
Get-ADForest | Select-Object Name, ForestMode, SchemaMaster, DomainNamingMaster, GlobalCatalogs
Get-ADDomain | Select-Object DNSRoot, NetBIOSName, DomainMode, PDCEmulator, RIDMaster, InfrastructureMaster
```

```cmd safe
netdom query fsmo
```

```cmd safe
dcdiag /q
```

## Veelvoorkomende fouten

- Extra domeinen "voor afdelingen" in plaats van OU's.
- Slechts een domeincontroller; een uitval betekent geen aanmelding.
- Alle DC's op een enkele hypervisorhost of opslag.
- FSMO-rollen niet gedocumenteerd, waardoor niemand weet welke DC overgenomen moet worden.
- Een domeincontroller die ook als bestandsserver of toepassingsserver dient.

> [!WAARSCHUWING] Verplaats FSMO-rollen en demoot een domeincontroller alleen met een plan. Verwijder een uitgevallen DC nooit zonder metadata op te schonen en de rollen te herstellen.

## Controle achteraf

- `dcdiag` geeft geen fouten en replicatie loopt (zie het replicatie-artikel).
- Tenminste twee DC's op gescheiden fysieke hosts.
- De houders van alle vijf FSMO-rollen staan in de documentatie.

---
id: rbac-agdlp-rechtenmodel-ontwerp
title: Rechtenmodel ontwerpen met RBAC en AGDLP: rollen, groepen en naamgeving
category: ontwerp
subcategory: Identiteit
description: Een rechtenmodel opzetten met rollen (RBAC) en het AGDLP-patroon in Active Directory, een rollenmatrix, groepsnaamconventie en procedure voor wijzigingen en periodieke controle.
kind: procedure
platform: Windows Server 2019/2022
difficulty: gemiddeld
tech: [Active Directory, PowerShell, Rechtenbeheer]
tags: [rbac, agdlp, rechtenmodel, rollen, groepen, global group, domain local group, rollenmatrix, groepsnaamconventie, least privilege, autorisatie, toegangsbeheer, new-adgroup, add-adgroupmember, access review, role based access control]
wp: [P2-K1-W1, P2-K1-W2]
related: [fileserver-agdlp-smbshare, gpo-security-filtering-delegatie, ad-tiering-model-admin-hardening, ad-forestdomein-structuur-ontwerpen]
status: practice
source: Microsoft Learn - Active Directory security groups | https://learn.microsoft.com/en-us/windows-server/identity/ad-ds/manage/understand-security-groups | official | niet live gecontroleerd
---
## Doel

Een rechtenmodel bepaalt wie waar bij mag. Met rollen (RBAC, role-based access control) koppel je rechten aan functies in plaats van aan personen. Het AGDLP-patroon zorgt ervoor dat dit in AD beheersbaar blijft.

## Wanneer gebruik je dit?

- Bij het opzetten van een bestandsserver of een nieuwe toepassing.
- Als rechten verspreid staan en niemand weet wie waar bij mag.
- Bij een overgang naar een nieuwe omgeving of bij een audit.

## AGDLP

AGDLP staat voor: **A**ccounts gaan in **G**lobal groups (rollen), die in **D**omain **L**ocal groups (bronrechten) gaan, waaraan **P**ermissions worden gegeven.

```text
Gebruiker (Account)
   -> G_Finance_Medewerker (Global group = de rol)
       -> DL_FS-Finance_RW (Domain Local group = recht op de resource)
           -> NTFS-recht Modify op \\FS01\Finance
```

Voordeel: je wijzigt rechten door een gebruiker in een rolgroep te zetten of eruit te halen, en je past een recht op een map aan door de domain local group te wijzigen, niet de gebruikers.

## Stap 1: rollenmatrix

| Rol | Finance-map | HR-map | Algemeen |
|---|---|---|---|
| Medewerker Finance | Schrijven | Geen | Lezen |
| Teamleider Finance | Schrijven | Geen | Lezen |
| HR-medewerker | Geen | Schrijven | Lezen |
| Beheerder bestandsserver | Beheer, zonder inhoud te lezen waar mogelijk | Idem | Beheer |

## Stap 2: naamconventie

| Type | Patroon | Voorbeeld |
|---|---|---|
| Rolgroep (global) | `G_<afdeling>_<rol>` | `G_Finance_Medewerker` |
| Resourcegroep (domain local) | `DL_<resource>_<recht>` | `DL_FS-Finance_RW` |
| Rechten | `R` (lezen), `RW` (wijzigen), `FC` (volledig) | |

Zet beschrijving, eigenaar en rolomschrijving in het notitieveld van de groep, in een aparte OU voor groepen.

## Stap 3: aanmaken en vullen

Groepen aanmaken (wijzigt AD):

```powershell change admin
New-ADGroup -Name "G_Finance_Medewerker" -GroupScope Global -GroupCategory Security -Path "OU=Groepen,OU=Beheer,DC=ad,DC=voorbeeld,DC=nl" -Description "Rol: medewerker Finance"
New-ADGroup -Name "DL_FS-Finance_RW" -GroupScope DomainLocal -GroupCategory Security -Path "OU=Groepen,OU=Beheer,DC=ad,DC=voorbeeld,DC=nl" -Description "Wijzigen op \\FS01\Finance"
Add-ADGroupMember -Identity "DL_FS-Finance_RW" -Members "G_Finance_Medewerker"
Add-ADGroupMember -Identity "G_Finance_Medewerker" -Members "jjansen"
```

Rechten op de map zet je vervolgens op de domain local group (zie het bestandsserverartikel).

## Stap 4: controle (leest alleen)

```powershell safe admin
Get-ADGroupMember -Identity "G_Finance_Medewerker" | Select-Object Name, SamAccountName
Get-ADPrincipalGroupMembership -Identity "jjansen" | Select-Object Name
```

## Procedures

- **Nieuwe medewerker:** alleen in de rolgroep(en); nooit rechten direct aan een account.
- **Functiewijziging:** oude rol eruit, nieuwe erin, op dezelfde dag.
- **Vertrek:** account uitschakelen en groepen verwijderen.
- **Periodieke controle:** per half jaar laten bevestigen door de eigenaar wie in welke rolgroep zit en welke rechten een rol heeft (access review).

## Veelvoorkomende fouten

- Rechten direct aan gebruikers of aan "Everyone" of "Domain Users" op gevoelige mappen.
- Geneste groepen op meer dan twee of drie niveaus; onoverzichtelijk.
- Rollen die per persoon een uitzondering krijgen; maak liever een nieuwe rol.
- Geen eigenaar per groep, dus niemand die lidmaatschap goedkeurt.
- Beheerrechten gemengd met gewone rollen (zie ook het tieringmodel).

## Controle achteraf

- Elke map heeft rechten voor alleen domain local groups, geen personen.
- Elke groep heeft een eigenaar en een beschrijving.
- Een tijdelijke gebruiker toevoegen en verwijderen werkt zonder rechten aan te passen op de map.

---
id: cloud-versus-on-premises-afweging-beslismatrix
title: Cloud versus on-premises afwegen met een gewogen beslismatrix
category: ontwerp
subcategory: Besluitvorming
description: Een objectieve afweging tussen cloud en on-premises met criteria, gewichten en scores in een beslismatrix met rekenvoorbeeld, plus aanwijzingen voor gevoeligheidsanalyse en vastlegging als besluit.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Cloud, Besluitvorming]
tags: [cloud, on-premises, on-prem, afweging, beslismatrix, gewogen score, criteria, hybride, cloud first, exit, lock-in, kosten, security, compliance, weighted decision matrix, keuze]
wp: [P2-K1-W1, P2-K1-W3]
related: [cloudmodellen-iaas-paas-saas-hybride, tco-kostenraming-hardware-cloud-advies, cloudexit-portabiliteit-ontwerp, architectuur-besluitregistratie-adr, it-leveranciersbeoordeling-matrix]
status: general
source: Eigen werkwijze, algemeen gangbare gewogen beslismatrix | https://www.iso.org | unverified | niet live gecontroleerd
---
## Doel

Een keuze tussen cloud en eigen datacenter is zelden zwart-wit. Een gewogen beslismatrix maakt de afweging inzichtelijk en toetsbaar: welke criteria tellen, hoe zwaar, en hoe scoort elke optie.

## Wanneer gebruik je dit?

- Bij vervanging van een omgeving die aan het einde van de levensduur is.
- Als de organisatie twijfelt tussen hosting, eigen servers en cloud.
- Om een advies te onderbouwen richting de opdrachtgever.

## Procedure

1. Stel de opties vast: bijvoorbeeld (A) on-premises vernieuwen, (B) cloud (IaaS of SaaS), eventueel (C) hybride.
2. Kies 6 tot 10 criteria, afgeleid uit het programma van eisen.
3. Verdeel gewichten die samen 100 vormen; laat de opdrachtgever dit bepalen, niet de uitvoerder.
4. Geef per optie en criterium een score van 1 (slecht) tot 5 (goed), met een korte reden.
5. Vermenigvuldig score met gewicht en tel op.
6. Controleer de uitkomst met een gevoeligheidsanalyse.
7. Leg het besluit en de afwegingen vast (ADR).

## Rekenvoorbeeld

| Criterium | Gewicht | On-premises score | Cloud score |
|---|---|---|---|
| Kosten over 5 jaar (TCO) | 25 | 4 | 3 |
| Beschikbaarheid | 20 | 3 | 4 |
| Beveiliging en compliance | 20 | 4 | 3 |
| Flexibiliteit en schaalbaarheid | 15 | 2 | 5 |
| Beheerlast voor het eigen team | 10 | 2 | 4 |
| Afstand en latency tot de gebruikers | 10 | 5 | 3 |
| **Totaal gewicht** | **100** | | |

Berekening on-premises: 25 x 4 + 20 x 3 + 20 x 4 + 15 x 2 + 10 x 2 + 10 x 5 = 100 + 60 + 80 + 30 + 20 + 50 = **340**.

Berekening cloud: 25 x 3 + 20 x 4 + 20 x 3 + 15 x 5 + 10 x 4 + 10 x 3 = 75 + 80 + 60 + 75 + 40 + 30 = **360**.

Maximale score is 5 x 100 = 500. Cloud wint met 360 tegen 340; het verschil is klein.

## Gevoeligheidsanalyse

Het verschil van 20 punten is klein. Pas de gewichten aan: verhoog "kosten" van 25 naar 35 en verlaag "flexibiliteit" van 15 naar 5. Dan: on-premises 35 x 4 + 60 + 80 + 5 x 2 + 20 + 50 = 140 + 60 + 80 + 10 + 20 + 50 = 360; cloud 35 x 3 + 80 + 60 + 5 x 5 + 40 + 30 = 105 + 80 + 60 + 25 + 40 + 30 = 340. De uitkomst draait om. De conclusie is dat de keuze gevoelig is voor het gewicht van kosten en flexibiliteit: bespreek dit expliciet met de opdrachtgever.

## Naast de matrix

- Knock-outcriteria eerst: een optie die niet aan een Must voldoet (bijvoorbeeld dataverblijf in de EU) valt af, ongeacht de score.
- Kosten komen uit een TCO-berekening, niet uit een schatting.
- Houd rekening met een exit-strategie (zie het artikel over cloud-exit).
- De score hangt af van de uitwerking; "cloud" is geen enkele score, kies een concrete variant.

## Veelvoorkomende fouten

- Gewichten achteraf aanpassen om een voorkeur te bevestigen.
- Een criterium dubbel tellen (bijvoorbeeld kosten en beheerlast beide op uren).
- Scores zonder toelichting.
- Alleen de aanschafprijs vergelijken in plaats van de totale kosten.

## Controle achteraf

- De opdrachtgever heeft gewichten en uitkomst geaccordeerd.
- De gevoeligheidsanalyse staat in het document.
- Het besluit staat als ADR met datum.

---
id: kosten-batenanalyse-terugverdientijd-npv
title: Kosten-batenanalyse voor een IT-investering: terugverdientijd, ROI en netto contante waarde
category: ontwerp
subcategory: Besluitvorming
description: Een kosten-batenanalyse opstellen met investering, jaarlijkse kosten en baten, het berekenen van terugverdientijd, ROI en netto contante waarde (NPV) in een uitgewerkt voorbeeld.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Financieel, Besluitvorming]
tags: [kosten-batenanalyse, kba, terugverdientijd, roi, npv, netto contante waarde, business case, investering, baten, kosten, besparing, payback, discontovoet, it investering, rendement]
wp: [P2-K1-W1, P2-K1-W3]
related: [tco-kostenraming-hardware-cloud-advies, cloud-versus-on-premises-afweging-beslismatrix, technische-risicoanalyse, it-platform-lifecycle-eol]
status: general
source: Eigen werkwijze, algemeen gangbare financiele methoden | https://www.iso.org | unverified | niet live gecontroleerd
---
## Doel

Een kosten-batenanalyse (KBA) zet de kosten van een investering af tegen de baten, zodat de opdrachtgever een onderbouwd besluit kan nemen. Het verschilt van de TCO-berekening: de TCO telt kosten van een optie, de KBA vergelijkt kosten met baten.

## Wanneer gebruik je dit?

- Voor een voorstel dat budget vraagt (nieuwe back-up, automatisering, vervanging).
- Om te laten zien of een investering zich terugverdient.
- Als twee projecten om hetzelfde budget strijden.

## Procedure

1. Beschrijf de situatie zonder en met de investering (nulalternatief tegenover voorstel).
2. Verzamel eenmalige kosten: hardware, licenties, uitvoering, migratie, opleiding.
3. Verzamel jaarlijkse kosten: onderhoud, licenties, beheer, energie.
4. Verzamel baten: bespaarde uren, lagere licentiekosten, minder uitval, lagere risico's, vermeden boetes. Waardeer alleen wat je kunt onderbouwen.
5. Bereken het jaarlijkse netto-effect, de terugverdientijd, de ROI en de NPV.
6. Voeg een voorzichtig scenario toe (baten 25% lager).

## Rekenvoorbeeld

- Investering (eenmalig): 24.000 euro.
- Jaarlijkse baten: 9.000 euro (minder storingsuren en lagere licentiekosten).
- Extra jaarlijkse kosten: 1.500 euro.
- Netto per jaar: 9.000 - 1.500 = **7.500 euro**.

**Terugverdientijd** = investering / netto per jaar = 24.000 / 7.500 = **3,2 jaar**.

**ROI over 5 jaar** = (netto baten 5 jaar - investering) / investering = (5 x 7.500 - 24.000) / 24.000 = 13.500 / 24.000 = **56,25%**.

**NPV** (netto contante waarde) met een rekenrente van 5%: de som van netto baten per jaar gedeeld door 1,05 tot de macht t, minus de investering.

- Annuiteitsfactor = (1 - 1,05^-5) / 0,05 = (1 - 0,7835) / 0,05 = 4,3295.
- Contante waarde baten = 7.500 x 4,3295 = 32.471.
- NPV = 32.471 - 24.000 = **8.471 euro**.

Een positieve NPV betekent dat de investering meer oplevert dan de rekenrente.

## Voorzichtig scenario

Baten 25% lager: 9.000 x 0,75 = 6.750. Netto: 6.750 - 1.500 = 5.250 per jaar. Terugverdientijd: 24.000 / 5.250 = **4,6 jaar**. NPV: 5.250 x 4,3295 = 22.730; minus 24.000 = **-1.270 euro**. Met voorzichtige aannames is het voorstel dus net niet rendabel; dit hoort in het advies.

## Veelvoorkomende fouten

- Baten meetellen die niet in euro's te onderbouwen zijn, zoals "meer tevredenheid", zonder dat te vermelden. Noem dat apart als kwalitatief voordeel.
- Eenmalige kosten vergeten (migratie, opleiding, dubbele licenties in de overgang).
- De levensduur te lang kiezen (bijvoorbeeld 10 jaar voor hardware die na 5 jaar vervangen wordt).
- Geen scenario's.

> [!INFO] Vaak zijn de belangrijkste baten risicovermindering (minder kans op uitval of dataverlies). Reken die door met kans en impact uit de risicoanalyse en benoem de aannames.

## Controle achteraf

- Alle bedragen hebben een bron of aanname.
- Terugverdientijd, ROI en NPV zijn herleidbaar uit de tabel.
- Het voorzichtige scenario staat in het advies.

---
id: ontwerpreview-checklist-it
title: Ontwerpreview-checklist voor een IT-ontwerp (volledigheid en kwaliteit)
category: ontwerp
subcategory: Besluitvorming
description: Een checklist om een IT-ontwerp te toetsen op eisen, beschikbaarheid, beveiliging, beheer, documentatie en uitvoerbaarheid, met een werkwijze voor het vastleggen van bevindingen.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Review, Architectuur]
tags: [ontwerpreview, checklist, review, ontwerp toetsen, design review, kwaliteitscontrole, peer review, bevindingen, volledigheid, beveiliging, beheerbaarheid, uitvoerbaarheid, oplevering ontwerp]
wp: [P2-K1-W1, P2-K1-W3]
related: [architectuurreview-proces-ontwerpen, functioneel-ontwerp-technisch-ontwerp-fo-to, spof-analyse-redundantiepatronen, operational-readiness-acceptatie, acceptatietest-uat-fat-sat-checklist]
status: general
source: Eigen werkwijze, algemeen gangbare reviewchecklist | https://www.iso.org | unverified | niet live gecontroleerd
---
## Doel

Een collega-review voor het ontwerp wordt uitgevoerd vangt gaten en fouten op voordat ze geld kosten. Dit artikel geeft een checklist voor de inhoud; het proces rond architectuurreviews staat in het aparte procesartikel.

## Wanneer gebruik je dit?

- Voor het ontwerp naar de opdrachtgever gaat of aan de bouw begint.
- Na grote wijzigingen in het ontwerp.
- Als zelfcontrole voor een oplevering.

## Werkwijze

1. De ontwerper levert het document en de bijlagen minimaal drie werkdagen voor de review.
2. De reviewer loopt de checklist langs en noteert bevindingen met ernst (blokkerend, belangrijk, advies).
3. Gesprek: bevindingen bespreken, niet verdedigen.
4. De ontwerper verwerkt de bevindingen en markeert wat gewijzigd is of waarom niet.
5. De reviewer controleert de blokkerende bevindingen opnieuw; de reviewdatum en uitkomst staan in het document.

## Checklist

**Eisen en scope**

- Zijn alle Must-eisen terug te vinden in het ontwerp, met verwijzing?
- Is duidelijk wat buiten de scope valt?
- Zijn de aannames en randvoorwaarden benoemd?

**Beschikbaarheid en herstel**

- Zijn SPOF's geidentificeerd en is per SPOF een besluit genomen?
- Is de beschikbaarheid van de keten berekend en komt die overeen met de eis?
- Staan RPO en RTO vast en past het back-upontwerp daarbij? Is een herstel getest?

**Capaciteit en prestaties**

- Is de capaciteit onderbouwd met metingen, groei en marge?
- Is N+1 uitgewerkt voor hosts, voeding en koeling?

**Beveiliging**

- Zijn netwerkzones en toegang onderbouwd (least privilege)?
- Zijn beheeraccounts gescheiden en is MFA waar nodig toegepast?
- Staat er logging, patching en hardening in het ontwerp?
- Is de AVG-impact beoordeeld voor persoonsgegevens?

**Beheer en overdracht**

- Is er monitoring met alarmering naar een vaste ontvanger?
- Zijn beheerprocedures, rollen en verantwoordelijkheden beschreven?
- Is er een plan voor licenties, support en einde van levensduur?

**Documentatie en consistentie**

- Kloppen namen, IP-adressen en VLAN's in alle documenten en diagrammen?
- Hebben diagrammen een legenda, titel en versie?
- Zijn belangrijke keuzes vastgelegd met alternatieven (ADR)?

**Uitvoerbaarheid**

- Is er een migratie- of implementatieplan met terugvalmogelijkheid?
- Zijn planning, budget en vereiste kennis realistisch?
- Is er een testplan met acceptatiecriteria?

## Sjabloon voor bevindingen

| Nr | Onderdeel | Bevinding | Ernst | Voorstel | Status |
|---|---|---|---|---|---|
| R-01 | Back-up | Back-up staat op dezelfde opslag als productie | Blokkerend | Externe kopie toevoegen | Open |
| R-02 | Netwerk | VLAN-id's verschillen tussen TO en IP-plan | Belangrijk | Bron aanpassen | Open |
| R-03 | Documentatie | Diagram zonder legenda | Advies | Legenda toevoegen | Opgelost |

## Veelvoorkomende fouten

- Een review achteraf, als het ontwerp al gebouwd is.
- De reviewer is dezelfde als de ontwerper.
- Bevindingen zonder ernst, waardoor alles even belangrijk lijkt.
- Geen heronderzoek van blokkerende bevindingen.

## Controle achteraf

- Alle blokkerende bevindingen zijn opgelost of expliciet geaccepteerd door de opdrachtgever.
- Reviewer, datum en uitkomst staan in het document.
