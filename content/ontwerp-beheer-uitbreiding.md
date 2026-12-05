---
id: itil-incident-probleem-wijziging
title: ITIL: incident, probleem en wijziging (change)
category: servicedesk
subcategory: IT-servicemanagement
description: Verschil tussen incidenten, service requests, problemen en wijzigingen (RFC) volgens ITIL, inclusief prioriteringsmatrix, workaround, known error en CAB.
kind: concept
platform: Platformonafhankelijk
difficulty: beginner
tech: [ITIL, ITSM, TOPdesk, ServiceNow]
tags: [itil, itsm, incident, incident management, probleem, problem management, wijziging, change management, rfc, request for change, service request, workaround, known error, kedb, cab, change advisory board, prioriteit, impact, urgentie, major incident, escalatie, servicedesk, storing]
wp: [B1-K1-W1, B1-K2-W2]
related: [sla-kpi-afspraken, oplossing-documenteren-escaleren, wijzigingsbeheer-rfc-sjabloon, kennisartikel-schrijven-kb, incidentrespons-fasen]
status: general
errorcodes: []
source: PeopleCert - ITIL 4 Service Management | https://www.peoplecert.org/browse-certifications/it-governance-and-service-management/ITIL-1 | general | niet live gecontroleerd (2026-12)
---
## Doel

In een IT-beheerorganisatie komen dagelijks tientallen meldingen binnen: een gebruiker kan niet inloggen, een printer hapert, iemand wil een nieuw account, of een server moet worden geüpdatet. Zonder vaste afspraken raakt het overzicht zoek en worden storingen alleen oppervlakkig opgelost.

ITIL (Information Technology Infrastructure Library) is een veelgebruikt raamwerk voor IT-servicemanagement (ITSM). De drie belangrijkste beheerprocessen op de servicedesk en bij systeembeheer zijn **incidentbeheer**, **probleembeheer** en **wijzigingsbeheer**. Wie het verschil kent, registreert meldingen goed, herkent terugkerende oorzaken en voert aanpassingen gecontroleerd door.

## Kernbegrippen en verschillen

| Begrip | Betekenis | Doel | Voorbeeld |
|---|---|---|---|
| **Incident** | Een ongeplande onderbreking of kwaliteitsvermindering van een IT-dienst | Dienst zo snel mogelijk herstellen (desnoods met een workaround) | E-mail werkt niet op een afdeling; laptop maakt geen verbinding met wifi |
| **Service Request** | Een standaardverzoek van een gebruiker voor informatie, toegang of een standaardwijziging | Snel en voorspelbaar leveren via een vaste procedure | Wachtwoordreset, nieuw account aanvragen, standaardsoftware installeren |
| **Probleem (Problem)** | De onderliggende oorzaak van een of meer (terugkerende) incidenten | Structurele oorzaak vinden en blijvend wegnemen of de impact beperken | De printspooler op `SRV-PRINT01` loopt elke week vast door een defecte driver |
| **Workaround** | Een tijdelijke oplossing die de impact van een incident vermindert zonder de oorzaak weg te nemen | Gebruiker weer aan het werk helpen terwijl het probleem wordt onderzocht | Printspooler herstarten of gebruiker tijdelijk via een andere printer laten afdrukken |
| **Known Error** | Een probleem waarvan de oorzaak bekend is en waarvoor meestal een workaround is vastgelegd (vaak in een KEDB) | Snelle herkenning en afhandeling bij nieuwe meldingen | Bekende driverbug bij model X met vastgelegde tijdelijke oplossing |
| **Wijziging (Change / RFC)** | Een gecontroleerde toevoeging, aanpassing of verwijdering van iets dat invloed heeft op IT-diensten | Aanpassingen veilig en zonder onverwachte uitval doorvoeren | Driver op `SRV-PRINT01` vervangen door een geteste nieuwe versie via een RFC |

> [!TIP] Onthoud de vuistregel: een **incident** herstel je zo snel mogelijk, een **probleem** los je structureel op en een **wijziging** voer je gecontroleerd door.

## Prioritering: impact × urgentie

Niet elk incident kan tegelijk worden opgepakt. In ITSM-tools zoals TOPdesk, Jira Service Management of ServiceNow wordt de **prioriteit** daarom bepaald door twee factoren:

- **Impact**: hoeveel gebruikers, afdelingen of kritieke bedrijfsprocessen worden geraakt?
- **Urgentie**: hoe snel heeft de organisatie een oplossing nodig (is er een deadline of workaround)?

| Impact \ Urgentie | Laag (kan wachten) | Gemiddeld (binnen werkdag) | Hoog (direct nodig) |
|---|---|---|---|
| **Hoog** (hele organisatie of kritiek proces) | P2 (Hoog) | P1 (Kritiek) | P1 (Kritiek) |
| **Gemiddeld** (afdeling of groep gebruikers) | P3 (Gemiddeld) | P2 (Hoog) | P1 (Kritiek) |
| **Laag** (een gebruiker of niet-kritiek) | P4 (Laag) | P3 (Gemiddeld) | P2 (Hoog) |

Een **Major Incident (P1)** heeft meestal een eigen procedure: directe escalatie naar een incidentcoördinator, vaste communicatie-updates richting management en gebruikers, en na afloop een evaluatie (Post-Incident Review).

## Typen wijzigingen (Changes)

Niet elke wijziging hoeft langs een zware vergadering. ITIL onderscheidt drie typen wijzigingen:

| Type wijziging | Kenmerken | Goedkeuring | Voorbeeld |
|---|---|---|---|
| **Standaardwijziging** (Standard Change) | Laag risico, vaak uitgevoerd, vaste vooraf goedgekeurde procedure | Vooraf goedgekeurd (geen aparte CAB-beoordeling per keer) | Nieuwe werkplek uitrollen, standaardgebruiker aanmaken, RAM uitbreiden op test-VM |
| **Normale wijziging** (Normal Change) | Gemiddeld of hoog risico, niet routinematig; vereist planning, testplan en terugvalplan | Beoordeling en goedkeuring door wijzigingsmanager of CAB (Change Advisory Board) | Firewallregels aanpassen, domeincontroller upgraden, fileserver migreren |
| **Noodwijziging** (Emergency Change) | Moet direct worden uitgevoerd om een grote storing of acuut beveiligingslek op te lossen | Versnelde goedkeuring door Emergency CAB (ECAB) of gemandateerde manager; administratie eventueel achteraf | Kritieke zero-day patch direct installeren, defecte core-switch direct vervangen |

> [!WAARSCHUWING] Een noodwijziging is geen sluiproute om een vergeten aanvraag snel door te drukken. Gebruik een Emergency Change alleen bij een echte verstoring of acuut risico, en documenteer de uitvoering altijd achteraf.

## Samenhang in de praktijk

De processen versterken elkaar in een vaste keten:

1. **Incidenten komen binnen**: gebruikers melden een storing; de servicedesk registreert de tickets, past zo mogelijk een workaround toe en herstelt de dienst.
2. **Patroonherkenning**: de servicedesk of probleembeheerder ziet dat hetzelfde incident meerdere keren optreedt en opent een **probleemticket**.
3. **Oorzaakanalyse (Root Cause Analysis)**: beheerders onderzoeken logs, configuraties en recente wijzigingen om de echte oorzaak te vinden.
4. **Known Error vastleggen**: zodra de oorzaak bekend is, wordt een kennisartikel of Known Error Record gemaakt zodat de servicedesk nieuwe meldingen sneller kan afhandelen.
5. **Wijziging aanvragen (RFC)**: om de oorzaak definitief weg te nemen, dient de beheerder een Request for Change in met een implementatie- en terugvalplan.
6. **Uitvoeren en sluiten**: na goedkeuring en succesvolle uitvoering worden de RFC, het probleemticket en eventuele openstaande gekoppelde incidenten afgesloten.

## Voorbeeld uit de praktijk

Onderstaand voorbeeld laat zien hoe een terugkerende storing op een fictieve printserver wordt afgehandeld over de drie processen heen.

```text output
[Incident INC-2026-0412]
Melder:      A. de Vries (Financien)
Omschrijving: Kan niet printen op PRT-FIN-01; afdruktaak blijft op "Printing" staan.
Prioriteit:  P3 (Impact: Laag, Urgentie: Gemiddeld)
Actie:       Print Spooler op SRV-PRINT01 herstart (workaround). Gebruiker kan weer printen.
Opmerking:   Dit is de 4e melding deze week op dezelfde server -> gekoppeld aan PRB-2026-0018.

[Probleem PRB-2026-0018]
Titel:       Print Spooler op SRV-PRINT01 stopt herhaaldelijk
Gekoppeld:   INC-2026-0398, INC-2026-0403, INC-2026-0409, INC-2026-0412
Oorzaak:     Verouderde Type 3 printerdriver (v4.12) veroorzaakt crash in spoolsv.exe.
Workaround:  Service Spooler herstarten (zie KB-0142).
Status:      Known Error -> oplossing via wijziging CHG-2026-0077.

[Wijziging CHG-2026-0077]
Type:        Normale wijziging
Doel:        Driver v4.12 vervangen door geteste Type 4 driver v5.2 op SRV-PRINT01.
Venster:     Donderdag 19:00 - 20:00 (buiten kantoortijd)
Rollback:    Snapshot van SRV-PRINT01 terugzetten en oude driver herstellen.
CAB-besluit: Goedgekeurd op 2026-12-01.
Resultaat:   Succesvol uitgevoerd; geen nieuwe spooler-crashes na 14 dagen -> PRB gesloten.
```

## Veelvoorkomende fouten

- **Service Requests als incident registreren.** Een wachtwoordreset of aanvraag voor een extra monitor is geen storing. Als je die als incident boekt, vervuil je de storingsstatistieken en kloppen SLA-rapportages niet meer.
- **Alleen symptomen bestrijden.** Steeds opnieuw een server of service herstarten zonder een probleemticket aan te maken lost niets op en kost elke week opnieuw tijd.
- **Wijzigingen zonder RFC uitvoeren.** "Even snel een instelling aanpassen" op een productieserver leidt vaak tot onverklaarbare incidenten, omdat collega's niet weten wat er veranderd is.
- **Urgentie door de melder laten bepalen zonder toetsing.** Voor een gebruiker voelt eigen hinder vaak als spoed, maar de prioriteit wordt altijd bepaald aan de hand van de afgesproken impact-urgentiematrix.
- **Vergeten om een workaround te documenteren.** Zonder vastgelegde workaround moet de volgende collega het onderzoek helemaal opnieuw doen.

## Controle achteraf

1. Is de melding in het juiste tickettype geregistreerd (incident, service request, probleem of wijziging)?
2. Klopt de gekozen prioriteit met de impact-urgentiematrix van de organisatie?
3. Zijn terugkerende incidenten gekoppeld aan een probleemticket of Known Error?
4. Is voor een structurele aanpassing op productie een goedgekeurde wijziging (RFC) met terugvalplan vastgelegd?

***

---
id: sla-kpi-afspraken
title: SLA, OLA en KPI-afspraken in IT-beheer
category: servicedesk
subcategory: IT-servicemanagement
description: Uitleg van SLA, OLA, UC en veelgebruikte IT-KPI's zoals responstijd, oplostijd, First-Time Fix, MTTR en beschikbaarheidspercentages.
kind: concept
platform: Platformonafhankelijk
difficulty: beginner
tech: [ITIL, ITSM, SLA, KPI]
tags: [sla, service level agreement, ola, operational level agreement, uc, underpinning contract, kpi, key performance indicator, responstijd, oplostijd, first time fix, ftf, fcr, beschikbaarheid, availability, uptime, downtime, mttr, mtbf, csat, klanttevredenheid, rapportage, dienstverlening]
wp: [B1-K1-W1, B1-K2-W2, P2-K1-W1]
related: [itil-incident-probleem-wijziging, backup-herstelprocedure, oplossing-documenteren-escaleren, monitoring-alerting-ontwerp, requirements-verzamelen]
status: general
errorcodes: []
source: PeopleCert - ITIL 4 Service Management | https://www.peoplecert.org/browse-certifications/it-governance-and-service-management/ITIL-1 | general | niet live gecontroleerd (2026-12)
---
## Doel

Een IT-afdeling of leverancier kan niet alles tegelijk en niet alles met 100% garantie leveren. Met een **SLA** (Service Level Agreement) leg je vooraf meetbare afspraken vast over de kwaliteit, snelheid en beschikbaarheid van IT-diensten. **KPI's** (Key Performance Indicators) maken zichtbaar of die afspraken in de praktijk worden gehaald.

## SLA, OLA en UC

Een IT-dienst is zelden afhankelijk van een enkel team. Daarom worden afspraken vaak op drie niveaus vastgelegd:

| Afspraak | Tussen wie? | Doel | Voorbeeld |
|---|---|---|---|
| **SLA** (Service Level Agreement) | IT-dienstverlener en klant/opdrachtgever | Vastleggen van dienstverlening, openingstijden, respons- en oplostijden en beschikbaarheid | Servicedesk lost P2-incidenten binnen 4 werkuren op; webportaal is 99,9% beschikbaar |
| **OLA** (Operational Level Agreement) | Interne IT-teams onderling | Zorgen dat interne overdrachten snel genoeg zijn om de SLA te halen | 1e lijn escaleert een P2-melding binnen 30 minuten; 2e lijn pakt hem binnen 1 uur op |
| **UC** (Underpinning Contract) | IT-dienstverlener en externe leverancier | Juridisch contract dat externe afhankelijkheden afdekt | ISP garandeert herstel van de glasvezelverbinding binnen 4 uur |

> [!LET OP] Een SLA is alleen haalbaar als onderliggende OLA's en UC's strakker of minstens gelijk zijn. Als je klant een oplostijd van 4 uur belooft maar de hardwareleverancier pas de volgende werkdag levert, kun je de SLA niet waarmaken.

## Belangrijke KPI's en meetwaarden

| KPI / Meetwaarde | Betekenis | Waar let je op? |
|---|---|---|
| **Responstijd** (Response Time) | Tijd tussen het binnenkomen van een melding en de eerste inhoudelijke reactie of toewijzing | Een automatische ontvangstbevestiging telt meestal niet als inhoudelijke respons |
| **Oplostijd** (Resolution Time) | Tijd tussen het aanmelden en het herstellen van de dienst (inclusief workaround) | Wordt vaak gepauzeerd als het ticket op "Wacht op gebruiker" staat |
| **First-Time Fix (FTF / FCR)** | Percentage meldingen dat direct bij het eerste contact door de 1e lijn wordt opgelost | Te hoog nastreven zonder kennisdeling kan leiden tot te lang vasthouden van complexe tickets |
| **Beschikbaarheid** (Availability) | Percentage van de afgesproken tijd dat een dienst daadwerkelijk werkt | Gepland onderhoud telt in veel SLA's niet mee als ongeplande uitval; spreek dit expliciet af |
| **MTTR** (Mean Time To Resolve / Repair) | Gemiddelde tijd om een storing te verhelpen | Meet hoe snel het team herstelt bij uitval |
| **MTBF** (Mean Time Between Failures) | Gemiddelde tijd tussen twee storingen van hetzelfde systeem | Meet hoe stabiel en betrouwbaar een systeem is |
| **CSAT** (Klanttevredenheid) | Score die gebruikers na het sluiten van een ticket geven | Laat zien of de gebruiker de hulp als prettig en duidelijk ervaart, los van alleen snelheid |

## Beschikbaarheid en maximale uitvaltijd

Beschikbaarheid wordt vaak uitgedrukt in "negens". Een klein verschil in percentage betekent een groot verschil in toegestane uitvaltijd en kosten voor redundantie.

| Beschikbaarheid | Maximale uitval per jaar (365 dagen) | Maximale uitval per maand (30 dagen) | Typische toepassing |
|---|---|---|---|
| **99%** ("twee negens") | 3 dagen, 15 uur, 36 minuten | 7 uur, 12 minuten | Interne testomgeving of niet-kritieke tool |
| **99,5%** | 1 dag, 19 uur, 48 minuten | 3 uur, 36 minuten | Standaard kantoorapplicatie |
| **99,9%** ("drie negens") | 8 uur, 45 minuten, 36 seconden | 43 minuten, 12 seconden | Bedrijfskritieke applicatie of webshop |
| **99,95%** | 4 uur, 22 minuten, 48 seconden | 21 minuten, 36 seconden | Zorg-, financiële of 24/7-omgeving |
| **99,99%** ("vier negens") | 52 minuten, 34 seconden | 4 minuten, 19 seconden | Zeer kritieke infrastructuur met volledige HA/failover |

Formule voor beschikbaarheid:

```text safe
Beschikbaarheid (%) = ((Afgesproken tijd - Ongeplande uitvaltijd) / Afgesproken tijd) * 100
```

## Voorbeeld: SLA-matrix en maandrapportage

Onderstaand voorbeeld toont een fictieve SLA-afspraak voor kantoortijden (maandag t/m vrijdag, 08:00–17:00) en een bijbehorende KPI-samenvatting.

```text output
=== SLA-AFSPRAKEN (SERVICEDESK CONTOSO) ===
Serviceraam: ma-vr 08:00 - 17:00 (excl. feestdagen)

Prioriteit | Responstijd | Oplostijd   | Doelstelling
-----------+-------------+-------------+-------------
P1 Kritiek | 15 minuten  | 2 uur       | >= 95%
P2 Hoog    | 30 minuten  | 4 uur       | >= 90%
P3 Normaal | 2 uur       | 2 werkdagen | >= 85%
P4 Laag    | 4 uur       | 5 werkdagen | >= 85%

=== MAANDRAPPORTAGE NOVEMBER 2026 ===
Totaal incidenten:          240
Binnen SLA opgelost:        222 (92,5%)
First-Time Fix (1e lijn):   168 (70,0%)
Gemiddelde oplostijd (MTTR): 3,4 werkuren
Beschikbaarheid portaal:    99,86% (ongeplande uitval: 18 min op 210 afgesproken uren)
Gemiddelde CSAT:            4,3 / 5,0 (86 reacties)

Actiepunt: P2-oplostijd was 84% (doel 90%) door late overdracht naar 2e lijn.
           OLA voor escalatie naar 2e lijn wordt besproken in het teamoverleg.
```

## Veelvoorkomende fouten

- **Onmeetbare afspraken opschrijven.** Termen als "zo snel mogelijk" of "hoge beschikbaarheid" zijn niet toetsbaar. Gebruik altijd concrete getallen, tijden en het serviceraam (bijvoorbeeld 8×5 of 24×7).
- **SLA-tijden beloven zonder naar back-up (RTO/RPO) of leveranciers te kijken.** Als een serverherstel volgens het back-upplan 6 uur duurt (RTO), kun je geen P1-oplostijd van 2 uur garanderen zonder high availability.
- **Alleen sturen op snelheid (watermelon-effect).** Alle KPI's staan op groen, maar gebruikers zijn ontevreden omdat tickets te vroeg worden gesloten of zonder uitleg worden afgehandeld. Combineer tijds-KPI's daarom altijd met kwaliteit (heropeningen en CSAT).
- **Vergeten wanneer de SLA-klok pauzeert.** Spreek duidelijk af welke ticketstatussen de klok stopzetten (bijvoorbeeld "Wacht op gebruiker" of "Wacht op leverancier") en wanneer een ticket automatisch wordt gesloten of geëscaleerd.
- **Geen onderscheid tussen gepland onderhoud en ongeplande uitval.** Zonder onderhoudsvenster in de SLA lijkt elk patchmoment een SLA-schending.

## Controle achteraf

1. Zijn voor elke prioriteit zowel responstijd, oplostijd als het serviceraam vastgelegd?
2. Sluiten interne OLA's en externe leverancierscontracten (UC's) aan op de beloofde SLA?
3. Worden de KPI's periodiek gerapporteerd en gebruikt om verbeteracties af te spreken?
4. Is vastgelegd welke uitzonderingen gelden (gepland onderhoud, wachtstatussen, overmacht)?

***

---
id: netwerkdiagram-tekenen-conventies
title: Netwerkdiagram tekenen: conventies en opbouw
category: ontwerp
subcategory: Netwerkontwerp en documentatie
description: Richtlijnen voor het tekenen van overzichtelijke logische en fysieke netwerkdiagrammen met consistente symbolen, lagen, labels, kleurcodes en een legenda.
kind: reference
platform: Platformonafhankelijk
difficulty: beginner
tech: [Netwerken, draw.io, Visio, VLAN, TCP/IP]
tags: [netwerkdiagram, netwerktekening, topologie, network diagram, logisch diagram, fysiek diagram, logical topology, physical topology, draw.io, diagrams.net, visio, legenda, symbolen, conventies, netwerkdocumentatie, interfaces, vlan, subnet, kabelplan, ontwerp]
wp: [B1-K2-W1, B1-K2-W2, P2-K1-W1]
related: [ip-adresplan-sjabloon, vlan-subnetplan-vlsm, netwerkontwerp-3-tier-collapsed-core, netwerkdocumentatie-kabelplan, cisco-netwerkdocumentatie-sjabloon, cisco-routing-lab-topologie]
status: general
errorcodes: []
source: draw.io (diagrams.net) Documentatie | https://www.drawio.com/doc/ | general | niet live gecontroleerd (2026-12)
---
## Doel

Een goed netwerkdiagram laat in een oogopslag zien hoe apparaten, subnetten en verbindingen samenhangen. Tijdens het ontwerpen helpt het om fouten (zoals ontbrekende redundantie of verkeerde VLAN-scheiding) vroeg te ontdekken. Tijdens een storing bespaart een actueel diagram veel zoektijd.

## Logisch versus fysiek netwerkdiagram

Stop niet alle informatie in een enkele tekening. Maak onderscheid tussen een **logisch** en een **fysiek** diagram.

| Kenmerk | Logisch netwerkdiagram | Fysiek netwerkdiagram |
|---|---|---|
| **Focus** | Datastroom, IP-adressering, subnetten, VLAN's, routing en beveiligingszones | Fysieke locaties, racks, apparatuur, bekabeling en poortnummers |
| **Wat staat erin?** | Hostnamen, IP-adressen, CIDR-notatie, VLAN-ID's, gateways, trunks, routingprotocollen, WAN/VPN-tunnels | Gebouw/verdieping/patchkast, rack-eenheden (U), merk/model, kabeltype (Cat6A, glasvezel OM4), patchpaneel- en switchpoorten |
| **Wanneer gebruik je het?** | Bij ontwerpen, firewallregels bepalen, routing/VLAN-troubleshooting | Bij aanleg, patchen, vervanging van defecte hardware of kabelstoringen |

## Verplichte onderdelen in een netwerkdiagram

| Onderdeel | Wat vermeld je minimaal? | Voorbeeld |
|---|---|---|
| **Titelblok** | Naam omgeving/locatie, type diagram (logisch/fysiek), versie, datum en auteur | `Hoofdkantoor Contoso - Logisch Netwerk v1.2 (2026-12-01, Beheerteam)` |
| **Apparaten** | Consistente pictogrammen, unieke hostnaam, rol en beheer-IP (of loopback) | `SW-CORE-01 (10.10.99.2)` |
| **Verbindingen** | Interfacenamen aan beide uiteinden, snelheid/medium en type (access, trunk, LAG/EtherChannel) | `Gi0/1 <-> Gi0/24 (1G Trunk: VLAN 10,20,99)` |
| **Subnetten en VLAN's** | Netwerkadres met prefixlengte, VLAN-ID en naam, default gateway | `VLAN 10 - Kantoor | 10.10.10.0/24 | GW .1` |
| **Legenda** | Verklaring van alle gebruikte kleuren, lijnstijlen, kaders en afkortingen | Doorgetrokken = koper, gestippeld = wifi/VPN, dik = 10G glasvezel |

## Tekenconventies en leesbaarheid

Houd je aan een paar vaste regels zodat collega's (en beoordelaars) de tekening zonder uitleg begrijpen:

1. **Werk van boven naar beneden (hiërarchisch)**:
   - Bovenin: internet/WAN en externe verbindingen (wolk-symbool).
   - Daaronder: perimeter/firewall en edge-routers.
   - Midden: core- en distributieswitches, DMZ en serversegment.
   - Onderin: access-switches, access points en eindgebruikersapparatuur.
2. **Gebruik een consistente naamgeving**: bijvoorbeeld `<TYPE>-<LOCATIE>-<NR>`, zoals `FW-HK-01`, `SW-CORE-01`, `SW-ACC-02`, `AP-V1-03`, `SRV-DC-01`.
3. **Beperk kruisende lijnen**: gebruik haakse (orthogonale) verbindingslijnen op een vast raster. Als lijnen toch kruisen, gebruik dan een duidelijke lijnonderbreking of boogje (line jump).
4. **Gebruik kleur met een vaste betekenis**: bijvoorbeeld een kleur per beveiligingszone (rood = WAN/untrusted, oranje = DMZ, blauw = intern LAN, groen = management) en niet willekeurig voor de sier. Zorg dat het diagram ook in zwart-wit leesbaar blijft door labels toe te voegen.
5. **Groepeer op functie of zone**: zet servers, DMZ en gebruikers-VLAN's in duidelijke kaders met een label.
6. **Sla het bronbestand altijd op**: bewaar naast een export (PDF/PNG) ook het bewerkbare bronbestand (`.drawio` of `.vsdx`) in versiebeheer of de documentatiemap.

## Voorbeeld: logische topologie met titelblok en legenda

Onderstaand tekstschema laat zien welke gegevens in een overzichtelijk logisch diagram thuishoren (met fictieve RFC 1918-adressen).

```text output
+-------------------------------------------------------------------+
| TITEL:   Contoso Kantoor - Logisch Netwerkdiagram                 |
| VERSIE:  1.1   DATUM: 2026-12-01   AUTEUR: Netwerkbeheer          |
+-------------------------------------------------------------------+

                        [ Internet / ISP ]
                                |
                       WAN: 198.51.100.2/30
                                |
                        +---------------+
                        |   FW-HK-01    |
                        | 10.10.99.1/24 |
                        +-------+-------+
                                |
               eth1 (Trunk: VLAN 10, 20, 30, 99)
                                |
                    Gi1/0/24 (10G Glasvezel)
                        +---------------+
                        |  SW-CORE-01   |
                        | 10.10.99.2/24 |
                        +---+-------+---+
                            |       |
          +-----------------+       +------------------+
          | Gi1/0/1 (Trunk: 10,99)                     | Gi1/0/2 (Trunk: 20,30,99)
          | Gi0/24                                     | Gi0/24
  +-------+-------+                            +-------+-------+
  |   SW-ACC-01   |                            |   SW-SRV-01   |
  | 10.10.99.11   |                            | 10.10.99.12   |
  +-------+-------+                            +-------+-------+
          |                                            |
  +-------+---------------------+              +-------+---------------------+
  | ZONE: Kantoor               |              | ZONE: Servers & DMZ         |
  | VLAN 10 - Werkplekken       |              | VLAN 20 - Intern Servers    |
  | Subnet: 10.10.10.0/24       |              | Subnet: 10.10.20.0/24       |
  | GW:     10.10.10.1          |              | GW:     10.10.20.1          |
  +-----------------------------+              | VLAN 30 - DMZ               |
                                               | Subnet: 10.10.30.0/24       |
                                               | GW:     10.10.30.1          |
                                               +-----------------------------+

LEGENDA:
  ---  Koper 1 Gbps   ===  Glasvezel 10 Gbps   VLAN 99 = Management (10.10.99.0/24)
```

> [!TIP] Werk je met grote omgevingen? Maak dan een **overzichtsdiagram** (high-level) op een pagina en aparte **detaildiagrammen** per locatie, datacentrum of beveiligingszone.

## Veelvoorkomende fouten

- **Logisch en fysiek door elkaar halen.** Alle IP-adressen, VLAN's, patchpaneelnummers en rack-posities in een tekening proppen maakt het diagram onleesbaar.
- **Geen interfacenamen of subnetmaskers vermelden.** Een lijn tussen twee switches zonder poortnummers (`Gi0/24`) of een adres zonder prefix (`/24`) dwingt de beheerder alsnog om alles handmatig op te zoeken.
- **Verouderde diagrammen.** Een netwerkdiagram dat niet wordt bijgewerkt na een wijziging (RFC) is gevaarlijker dan geen diagram, omdat je verkeerde aannames doet tijdens een storing.
- **Ontbrekend titelblok of legenda.** Zonder datum, versienummer en kleurverklaring weet niemand of het bestand actueel is of wat een gestippelde lijn betekent.
- **Geen echte IP-adressen of wachtwoorden in gedeelde voorbeelden.** Zet nooit wachtwoorden, SNMP-communitystrings of privésleutels in een netwerkdiagram.

## Controle achteraf

1. Bevat het diagram een titelblok met omgevingsnaam, versienummer, datum en auteur?
2. Zijn alle apparaten voorzien van een consistente hostnaam en beheer-IP?
3. Staan bij alle belangrijke links de interfacenamen en (indien van toepassing) VLAN-ID's en subnetten met prefix?
4. Is er een legenda aanwezig voor alle gebruikte lijnstijlen, kleuren en kaders?
5. Is het bronbestand opgeslagen op de centrale documentatieplek en klopt het met het IP-adresplan?

***

---
id: kennisartikel-schrijven-kb
title: Kennisartikel (KB) schrijven en onderhouden
category: servicedesk
subcategory: Documentatie en kennisbeheer
description: Praktische opbouw, sjabloon en onderhoudsregels voor het schrijven van herbruikbare kennisartikelen (Knowledge Base) op de servicedesk volgens KCS-principes.
kind: template
platform: Platformonafhankelijk
difficulty: beginner
tech: [ITSM, KCS, Knowledge Base, TOPdesk]
tags: [kennisartikel, kb, knowledge base, kcs, knowledge-centered service, servicedesk, documentatie, oplossing documenteren, sjabloon, template, foutmelding, symptoom, workaround, kennisbeheer, kennisbank, review, levenscyclus, zoekbaarheid]
wp: [B1-K1-W1, B1-K1-W2, B1-K2-W2]
related: [oplossing-documenteren-escaleren, gebruikersinstructie-schrijven, itil-incident-probleem-wijziging, beheerhandleiding-overdracht-checklist]
status: general
errorcodes: []
source: Consortium for Service Innovation - KCS v6 Practices Guide | https://library.serviceinnovation.org/KCS/KCS_v6/KCS_v6_Practices_Guide | general | niet live gecontroleerd (2026-12)
---
## Doel

Een kennisbank (Knowledge Base, KB) voorkomt dat servicedeskmedewerkers en beheerders steeds opnieuw hetzelfde probleem uitzoeken. Een goed kennisartikel is snel vindbaar op de exacte foutmelding of klacht, bevat een duidelijke oplossing en blijft actueel.

## Wanneer schrijf of werk je een kennisartikel bij?

Volgens de **KCS-methode** (Knowledge-Centered Service) is het schrijven en bijwerken van kennisartikelen geen losse klus voor "als er tijd over is", maar een vast onderdeel van het afhandelen van meldingen:

1. **Zoek eerst** in de kennisbank zodra een melding binnenkomt.
2. **Gebruik en controleer** een bestaand artikel. Klopt een stap niet meer of is een menu verplaatst? Pas het artikel direct aan (Flag it or Fix it).
3. **Maak een nieuw artikel** als je een storing of vraag hebt opgelost die vaker kan voorkomen en waarover nog niets is vastgelegd.
4. **Koppel het KB-artikel** aan het ticket zodat zichtbaar is welke artikelen vaak worden gebruikt.

> [!TIP] Schrijf het artikel in de taal en met de foutmeldingen die gebruikers of collega's echt in het zoekveld intypen. Een exacte foutcode in de titel of het symptoomveld maakt een artikel direct vindbaar.

## Vaste structuur van een kennisartikel

| Onderdeel | Inhoud | Voorbeeld |
|---|---|---|
| **Titel** | Kort en specifiek: onderwerp + symptoom of foutcode | `Outlook: profiel laadt niet na wachtwoordwijziging` |
| **Doelgroep / Zichtbaarheid** | Intern (servicedesk/beheer) of extern (selfserviceportaal voor gebruikers) | `Intern - 1e en 2e lijn` |
| **Symptoom / Foutmelding** | Wat ziet of meldt de gebruiker? Letterlijke fouttekst en eventuele foutcode | `Fout 0x80040115 of wachtwoordprompt blijft terugkomen` |
| **Omgeving** | Besturingssysteem, applicatieversie, netwerk of rol waarop dit speelt | `Windows 11, Microsoft 365 Apps (Classic Outlook)` |
| **Oorzaak** | Korte uitleg waarom het probleem ontstaat (indien bekend) | `Verouderde opgeslagen inloggegevens in Windows Credential Manager` |
| **Oplossing / Stappenplan** | Genummerde, uitvoerbare stappen met concrete commando's of menupaden | `1. Sluit Outlook... 2. Open Referentiebeheer...` |
| **Workaround** | Tijdelijke oplossing als de definitieve oplossing nog niet beschikbaar is | `Tijdelijk werken via Outlook op het web` |
| **Controle achteraf** | Hoe stel je vast dat het echt opgelost is? | `Outlook start zonder wachtwoordprompt en synchroniseert nieuwe mail` |
| **Metadata** | KB-nummer, eigenaar, status, aanmaakdatum en volgende reviewdatum | `KB-0215 | Eigenaar: Servicedesk | Review: 2027-06-01` |

## Sjabloon voor een kennisartikel

Kopieer onderstaand sjabloon als basis voor nieuwe interne kennisartikelen.

```text safe
KB-ID:            KB-XXXX
Titel:            [Applicatie/Systeem]: [Kort symptoom of foutmelding]
Zichtbaarheid:    Intern (Servicedesk) / Extern (Selfservice)
Eigenaar:         [Team of naam]
Status:           Concept / Gecontroleerd / Gepubliceerd
Laatst gewijzigd: JJJJ-MM-DD
Reviewdatum:      JJJJ-MM-DD

1. Symptoom / Foutmelding
   - Beschrijf wat de gebruiker meldt of ziet.
   - Exacte foutmelding / foutcode: "..."

2. Omgeving
   - OS / Applicatie / Versie:
   - Voorwaarden (bijv. alleen op VPN of op specifieke afdeling):

3. Oorzaak
   - Korte technische uitleg (of: "Nog in onderzoek, zie PRB-XXXX").

4. Oplossing (stappenplan)
   1. ...
   2. ...
   3. ...

5. Workaround (optioneel)
   - Tijdelijke oplossing als stap 4 niet lukt.

6. Controle achteraf
   - Hoe controleer je samen met de gebruiker dat het werkt?

7. Gerelateerd
   - Link naar probleemticket, RFC of andere KB-artikelen.
```

## Voorbeeld: ingevuld kennisartikel

Onderstaand voorbeeld toont een fictief, volledig ingevuld kennisartikel voor een veelvoorkomend servicedeskprobleem.

```text output
KB-ID:            KB-0318
Titel:            Netwerkshare K: niet bereikbaar na thuiswerken (fout 53 / 1219)
Zichtbaarheid:    Intern (1e lijn Servicedesk)
Eigenaar:         Team Werkplekbeheer
Status:           Gepubliceerd
Laatst gewijzigd: 2026-12-01
Reviewdatum:      2027-06-01

1. Symptoom / Foutmelding
   - Gebruiker meldt dat schijf K: een rood kruis heeft en niet opent.
   - Bij handmatig verbinden verschijnt: "Systeemfout 53: Kan het netwerkpad niet vinden"
     of "Systeemfout 1219: Meerdere verbindingen met een server zijn niet toegestaan".

2. Omgeving
   - Windows 11 bedrijfslaptops buiten het kantoornetwerk (thuiswerkplek).

3. Oorzaak
   - De bedrijfs-VPN is niet actief (fout 53), of er staat nog een oude SMB-sessie
     open onder andere inloggegevens (fout 1219).

4. Oplossing (stappenplan)
   1. Controleer of de bedrijfs-VPN verbonden is. Zo niet, laat de gebruiker eerst
      inloggen op VPN en test opnieuw met: Test-NetConnection srv-file01.contoso.local -Port 445
   2. Is VPN wel verbonden maar geeft koppelen fout 1219? Bekijk open sessies:
      net use
   3. Verbreek oude sessies (let op: open bestanden eerst opslaan):
      net use * /delete /y
   4. Koppel de share opnieuw of laat het aanmeldscript/GPO verwerken:
      net use K: \\srv-file01.contoso.local\afdelingen /persistent:yes

5. Workaround
   - Geen; VPN is vereist voor toegang tot de on-premises fileserver.

6. Controle achteraf
   - Gebruiker kan K: openen in Verkenner en een bestaand bestand lezen.
   - Controleer of de fout wegblijft na vergrendelen en ontgrendelen.

7. Gerelateerd
   - Artikel: Netwerkshare-fouten bij net use (5, 53, 67, 1219, 1326)
   - Gebruikersinstructie: Verbinden met bedrijfs-VPN (KB-0104)
```

## Levenscyclus en onderhoud

Een kennisbank veroudert snel als niemand artikelen onderhoudt. Werk met vier duidelijke statussen:

- **Concept (Draft)**: snel vastgelegd na een opgelost incident; bruikbaar voor collega's maar nog niet nagelezen.
- **Gecontroleerd (Approved)**: technisch getoetst door een ervaren collega of 2e lijn op juistheid en veiligheid.
- **Gepubliceerd (Published)**: actief in gebruik op de servicedesk of zichtbaar op het selfserviceportaal.
- **Gearchiveerd (Retired)**: verouderde software of opgelost probleem; niet meer tonen in standaard zoekresultaten maar wel bewaard voor historie.

## Veelvoorkomende fouten

- **Twee onderwerpen in een artikel proppen.** Een artikel over "Alle Outlook-problemen" wordt lang en onvindbaar. Houd het bij een oorzaak of scenario per artikel.
- **Te weinig context of te veel aannames.** "Start de service opnieuw" zonder te vermelden op welke server en welke servicenaam helpt een nieuwe collega niet.
- **Interne en externe artikelen door elkaar halen.** Een eindgebruiker op het selfserviceportaal mag geen interne servernamen, admin-commando's of netwerkadressen te zien krijgen.
- **Geen reviewdatum of eigenaar invullen.** Zonder eigenaar blijven verouderde stappen jarenlang staan en verliezen medewerkers het vertrouwen in de kennisbank.
- **Wachtwoorden of persoonsgegevens in voorbeelden opnemen.** Gebruik altijd fictieve namen (`jan.jansen`, `srv-app01.contoso.local`) en nooit echte klantgegevens of inloggegevens.

## Controle achteraf

1. Is de titel duidelijk en bevat het artikel de exacte foutmelding of zoektermen?
2. Kan een collega die het probleem niet kent het stappenplan foutloos uitvoeren?
3. Klopt de zichtbaarheid (intern vs. extern) en staan er geen gevoelige gegevens in?
4. Zijn eigenaar, status en reviewdatum ingevuld?

***

---
id: gebruikersinstructie-schrijven
title: Gebruikersinstructie schrijven en geven
category: servicedesk
subcategory: Gebruikersondersteuning
description: Richtlijnen en sjabloon voor het schrijven van begrijpelijke handleidingen voor eindgebruikers en het effectief instrueren tijdens ondersteuning.
kind: template
platform: Platformonafhankelijk
difficulty: beginner
tech: [Servicedesk, Documentatie, Selfservice]
tags: [gebruikersinstructie, handleiding, user guide, eindgebruiker, instrueren, instructie schrijven, werkinstructie, selfservice, b1-taalniveau, duidelijke taal, stappenplan, onboarding, servicedesk, uitleg geven, gebruikersdocumentatie]
wp: [B1-K1-W2, B1-K1-W1]
related: [kennisartikel-schrijven-kb, oplossing-documenteren-escaleren, beheerhandleiding-overdracht-checklist, mfa-authenticatie, vpn-problemen-diagnosepad]
status: general
errorcodes: []
source: Gebruiker Centraal - Begrijpelijke taal | https://www.gebruikercentraal.nl/ | general | niet live gecontroleerd (2026-12)
---
## Doel

Een goede gebruikersinstructie helpt eindgebruikers om zelfstandig een handeling uit te voeren — bijvoorbeeld inloggen met MFA, verbinden met wifi of VPN, of een wachtwoord wijzigen — zonder dat ze de servicedesk hoeven te bellen. Dit sluit direct aan op het werkproces **Instrueert gebruikers (B1-K1-W2)**.

## Verschil tussen gebruikersinstructie, kennisartikel en beheerhandleiding

Stem taalgebruik en inhoud altijd af op de doelgroep.

| Documenttype | Doelgroep | Taalgebruik | Inhoud |
|---|---|---|---|
| **Gebruikersinstructie** | Eindgebruikers (niet-technisch) | Eenvoudig, actief, geen onverklaard jargon (taalniveau B1) | Korte genummerde stappen, exacte knopnamen, wat je op het scherm ziet, waar je hulp krijgt |
| **Intern kennisartikel (KB)** | 1e en 2e lijn servicedesk | Vakjargon toegestaan | Foutcodes, oorzaken, commando's, diagnosepaden, workarounds |
| **Beheerhandleiding** | Systeem- en netwerkbeheerders | Technisch en gedetailleerd | Architectuur, serverconfiguratie, back-up, rechten, onderhoud en herstel |

## Schrijfrichtlijnen voor een duidelijke instructie

1. **Begin met doel en voorwaarden**: vertel in twee zinnen wat de gebruiker bereikt en wat er vooraf nodig is (bijvoorbeeld een werkende internetverbinding en een smartphone met de authenticator-app).
2. **Een handeling per stap**: schrijf geen hele alinea met vier klikken achter elkaar. Nummer elke stap.
3. **Schrijf actief en direct**: gebruik de gebiedende wijs ("Klik op **Opslaan**", "Typ uw gebruikersnaam"), niet de lijdende vorm ("Er dient op opslaan geklikt te worden").
4. **Gebruik de exacte namen van knoppen en menu's**: zet knop- en menunamen **vet** zodat het oog ze snel vindt, en houd rekening met de taal van het besturingssysteem (Nederlands of Engels).
5. **Vermijd of verklaar vakjargon**: schrijf liever "tijdelijke beveiligingscode" dan "TOTP-token", of leg een afkorting zoals VPN kort uit.
6. **Beschrijf het verwachte resultaat**: geef na belangrijke stappen aan wat de gebruiker ziet ("U ziet nu een groen vinkje naast de verbindingsnaam").
7. **Voeg een blok "Lukt het niet?" toe**: noem 2 of 3 veelvoorkomende struikelblokken en vermeld hoe de gebruiker contact opneemt met de servicedesk (en wat hij dan moet doorgeven).

## Sjabloon gebruikersinstructie

```text safe
Titel: [Actieve titel, bijv. "Verbinden met het bedrijfsnetwerk via VPN"]
Doelgroep: Alle medewerkers
Laatst bijgewerkt: JJJJ-MM-DD | Versie: 1.0

Waarvoor is deze instructie?
Met deze handleiding [korte uitleg van het doel in 1-2 zinnen].

Wat hebt u nodig?
- [Bijv. uw bedrijfslaptop met Windows 11]
- [Bijv. een werkende internetverbinding]
- [Bijv. uw telefoon voor de inlogcode (MFA)]

Stappenplan
1. [Eerste concrete handeling, bijv. Klik rechtsonder op ...]
2. [Tweede concrete handeling]
   Resultaat: [Wat ziet de gebruiker nu op het scherm?]
3. [Derde concrete handeling]

Gelukt?
U weet dat het werkt wanneer [duidelijk herkenbaar eindresultaat].

Lukt het niet?
- [Veelvoorkomende fout 1 + korte oplossing]
- [Veelvoorkomende fout 2 + korte oplossing]
- Komt u er niet uit? Neem contact op met de Servicedesk via [telefoon/portaal]
  en vermeld eventueel de foutmelding op uw scherm.
```

## Voorbeeld: gebruikersinstructie

Onderstaand voorbeeld laat een beknopte, direct bruikbare eindgebruikersinstructie zien voor een fictieve organisatie.

```text output
Titel: Verbinden met de bedrijfs-VPN op Windows 11
Doelgroep: Thuiswerkende medewerkers van Contoso
Laatst bijgewerkt: 2026-12-01 | Versie: 1.2

Waarvoor is deze instructie?
Als u buiten kantoor werkt, gebruikt u een VPN-verbinding (een beveiligde
verbinding met het kantoornetwerk) om bij uw gedeelde mappen en het intranet
te kunnen.

Wat hebt u nodig?
- Uw Contoso-laptop met een werkende internetverbinding (wifi of kabel).
- Uw zakelijke e-mailadres en wachtwoord.
- Uw telefoon met de Microsoft Authenticator-app.

Stappenplan
1. Klik rechtsonder op de taakbalk op het pictogram voor wifi/netwerk.
2. Klik op de tegel **VPN**.
3. Klik bij **Contoso-VPN** op **Verbinding maken**.
4. Vul uw zakelijke e-mailadres en wachtwoord in en klik op **Volgende**.
5. Keur de aanmelding goed op uw telefoon via de Authenticator-app.
   Resultaat: Onder **Contoso-VPN** staat nu **Verbonden**.

Gelukt?
Open Verkenner en klik op schijf **K:** (Afdelingen). Als u uw mappen ziet,
werkt de VPN-verbinding.

Verbinding weer verbreken
1. Klik rechtsonder op het netwerkpictogram en daarna op **VPN**.
2. Klik bij **Contoso-VPN** op **Verbinding verbreken**.

Lukt het niet?
- Krijgt u geen verbinding? Controleer eerst of een gewone website (zoals
  www.rijksoverheid.nl) opent. Zo niet, controleer uw thuiswifi.
- Krijgt u geen melding op uw telefoon? Open de Authenticator-app handmatig
  en controleer of uw telefoon internet heeft.
- Blijft het probleem bestaan? Bel de Servicedesk op 088-555-0199 of meld
  een storing via het portaal. Noteer de exacte tekst van de foutmelding.
```

## Mondeling of op afstand instrueren

Naast schriftelijke handleidingen instrueer je gebruikers vaak aan de telefoon, via remote support of aan de balie:

1. **Sluit aan op het niveau van de gebruiker**: vraag kort wat iemand al geprobeerd heeft en praat rustig, zonder kleinerend te zijn.
2. **Laat de gebruiker zelf handelen**: neem de muis niet direct over als het doel is dat de gebruiker het zelf leert. Stuur aan met duidelijke aanwijzingen ("Klik linksboven op **Bestand**").
3. **Werk stap voor stap**: geef een instructie tegelijk en wacht tot de gebruiker aangeeft dat die stap gelukt is.
4. **Controleer het begrip**: laat de gebruiker de handeling of het resultaat kort bevestigen en stuur de schriftelijke instructie na als naslagwerk.

> [!LET OP] Deel tijdens een instructie nooit een wachtwoord hardop in een open ruimte en laat de gebruiker zijn eigen wachtwoord altijd zelf intypen.

## Veelvoorkomende fouten

- **Te technisch taalgebruik.** Termen als "DHCP-lease", "UNC-pad" of "FQDN" zorgen bij eindgebruikers voor verwarring. Vertaal ze naar wat de gebruiker ziet.
- **Stappen overslaan die voor een IT'er vanzelfsprekend zijn.** Voor een beheerder is het logisch om eerst een programma opnieuw te starten of op **Toepassen** te klikken; voor een gebruiker niet altijd.
- **Instructie niet zelf testen op een schone gebruikersaccount.** Als je test met een beheerdersaccount zie je andere schermen of krijg je geen UAC-melding waar een gewone gebruiker wel op vastloopt.
- **Geen eindcontrole opnemen.** Zonder beschrijving van het gewenste eindresultaat weet de gebruiker niet zeker of de actie geslaagd is.

## Controle achteraf

1. Is de instructie geschreven in duidelijke, actieve taal zonder onverklaard vakjargon?
2. Bevat elke genummerde stap een concrete handeling met exacte knop- en menunamen?
3. Is de instructie getest door een collega of gebruiker op een standaard gebruikersaccount?
4. Staan voorwaarden, gewenst eindresultaat en hulpopties ("Lukt het niet?") erin?

***

---
id: migratieplan-opstellen
title: Migratieplan opstellen: strategie, draaiboek en rollback
category: ontwerp
subcategory: Project- en wijzigingsbeheer
description: Opbouw van een technisch migratieplan met keuze van migratiestrategie, afhankelijkheden, cutover-draaiboek, Go/No-Go-criteria, terugvalplan en nazorg.
kind: template
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Migratie, Projectbeheer, ITSM, Infrastructuur]
tags: [migratieplan, migratie, migration plan, cutover, draaiboek, rollback, terugvalplan, go no-go, point of no return, big bang, gefaseerde migratie, parallelle migratie, pilot, hypercare, nazorg, servermigratie, datamigratie, cloudmigratie, rfc, ontwerp]
wp: [P2-K1-W1, B1-K2-W1, B1-K2-W2]
related: [implementatie-testplan-sjabloon, wijzigingsbeheer-rfc-sjabloon, backup-herstelprocedure, technische-risicoanalyse, beheerhandleiding-overdracht-checklist, ha-dr-p2v-v2v-concept]
status: general
errorcodes: []
source: Microsoft Learn - Cloud Adoption Framework Migration | https://learn.microsoft.com/en-us/azure/cloud-adoption-framework/migrate/ | general | niet live gecontroleerd (2026-12)
---
## Doel

Een migratie — zoals het overzetten van een fileserver, Active Directory, database, e-mailomgeving of netwerksegment — brengt risico op dataverlies en uitval met zich mee. Een goed migratieplan beschrijft vooraf exact **wat** er overgaat, in **welke volgorde**, **wie** wat uitvoert, hoe je **test** en wanneer je **terugkeert** als het misgaat.

## Migratiestrategieën

Kies een strategie die past bij de omvang, de toegestane uitvaltijd (downtime) en de afhankelijkheden van het systeem.

| Strategie | Werkwijze | Voordelen | Nadelen / Risico's | Wanneer kiezen? |
|---|---|---|---|---|
| **Big Bang** | Alles in een keer overzetten binnen een gepland onderhoudsvenster | Kort traject, geen dubbele omgeving of synchronisatie nodig | Hoog risico; bij problemen raakt het alle gebruikers tegelijk | Kleine omgevingen of systemen die niet op te splitsen zijn |
| **Gefaseerd (Phased)** | Overzetten in golven (per afdeling, locatie of applicatie) | Beperkte impact per fase; leerpunten meenemen naar volgende fase | Langere doorlooptijd; tijdelijke koppelingen tussen oud en nieuw nodig | Middelgrote en grote organisaties (bijv. werkplekken of mailboxen) |
| **Parallel (Co-existentie)** | Oude en nieuwe omgeving draaien tijdelijk naast elkaar met synchronisatie | Zeer lage uitvaltijd; gebruiker kan eerst wennen of testen | Complexer beheer, dubbele licenties/capaciteit, risico op split-brain bij data | Kritieke bedrijfssystemen waar minimale downtime vereist is |
| **Pilot / Ring-model** | Eerst een kleine testgroep (IT + key users), daarna grotere ringen | Vroege foutdetectie in echte praktijk zonder bedrijfsbrede impact | Kost extra planning en communicatie per ring | Uitrol van nieuwe clients, GPO's, M365 of nieuwe applicatieversies |

## Vaste onderdelen van een migratieplan

1. **Doel en scope**: wat hoort wel bij de migratie en wat expliciet niet (out of scope)?
2. **Inventarisatie en afhankelijkheden**: welke servers, shares, databases, DNS-records, firewallregels, certificaten, geplande taken en gekoppelde applicaties zijn afhankelijk van de bron?
3. **Migratiestrategie en onderhoudsvenster**: gekozen aanpak, toegestane uitvaltijd en akkoord van opdrachtgever/CAB.
4. **Voorbereiding (Pre-checks)**: nieuwe omgeving bouwen, rechten en netwerk testen, voor-kopie (pre-seed) van grote data maken, verse geverifieerde back-up draaien en DNS-TTL tijdelijk verlagen (bijv. naar 300 seconden).
5. **Cutover-draaiboek**: chronologische tabel met tijdstip, concrete actie, uitvoerder, geschatte duur en controlepunt.
6. **Go / No-Go-beslismomenten**: objectieve criteria voorafgaand aan de start (is de back-up geslaagd? werkt de testomgeving?) en voor de definitieve overgang.
7. **Terugvalplan (Rollback) en Point of No Return**: exacte stappen om terug te gaan naar de oude situatie en het uiterste tijdstip waarop terugvallen nog zonder dataverlies mogelijk is.
8. **Test- en acceptatieplan**: functionele en technische tests direct na de cutover, bij voorkeur uitgevoerd samen met een kerngebruiker (key user).
9. **Communicatieplan**: wie wordt wanneer geïnformeerd (vooraf, bij start, bij vertraging, na livegang)?
10. **Nazorg (Hypercare) en uitfasering**: verhoogde monitoring direct na livegang en een gepland moment (bijv. na 14 tot 30 dagen) om de oude omgeving definitief uit te zetten en op te ruimen.

> [!WAARSCHUWING] Verwijder of formatteer de oude bronserver nooit direct na een migratie. Zet de oude dienst eerst uit (of alleen-lezen) en bewaar de oude server of back-up nog gedurende de afgesproken nazorgperiode.

## Sjabloon migratiedraaiboek (cutover)

```text safe
Migratie:         [Naam van de migratie]
RFC-nummer:       CHG-XXXX-XXXX
Onderhoudsvenster:[Datum, starttijd - eindtijd]
Migratieleider:   [Naam]
Uitvoerders:      [Namen / rollen]
Communicatie:     [Kanaal / contactpersoon]

Pre-checks (voor start venster):
- [ ] Verse back-up gemaakt en herstelbaarheid geverifieerd
- [ ] Nieuwe omgeving ingericht, gepatcht en bereikbaar
- [ ] DNS-TTL verlaagd (indien van toepassing)
- [ ] Gebruikers vooraf geïnformeerd
- [ ] Go/No-Go akkoord gegeven

Cutover-tabel:
Stap | Tijd  | Actie                                | Eigenaar | Duur  | Controle / Resultaat
-----+-------+--------------------------------------+----------+-------+---------------------
1    | 18:00 | Bron-dienst stoppen / read-only      | Beheer 1 | 10 m  | Geen actieve sessies
2    | 18:10 | Laatste delta-synchronisatie         | Beheer 1 | 30 m  | 0 fouten in log
3    | 18:40 | Omschakelen (DNS / DFS / GPO / IP)   | Beheer 2 | 15 m  | Naam wijst naar nieuw
4    | 18:55 | Technische en gebruikerstest         | Testteam | 30 m  | Alle testcases OK
5    | 19:25 | Go / No-Go livegang (of Rollback)    | Leider   | 10 m  | Akkoord / Rollback
6    | 19:35 | Communicatie livegang + monitoring   | Leider   | 15 m  | Bericht verstuurd
```

## Voorbeeld: draaiboek voor een fileserver-migratie

Onderstaand voorbeeld toont een beknopt cutover-draaiboek voor het migreren van afdelingsmappen van `SRV-FILE01` naar `SRV-FILE02` (fictieve omgeving) met behulp van DFS Namespaces en een vooraf gemaakte `robocopy` pre-seed.

```text output
=== MIGRATIEDRAAIBOEK: FILESERVER SRV-FILE01 -> SRV-FILE02 ===
RFC: CHG-2026-0114 | Venster: Vrijdag 18:00 - 21:00 | Point of No Return: 20:00

Pre-checks (vrijdag 16:00):
- [x] Pre-seed van 1,2 TB via robocopy voltooid op donderdagavond.
- [x] Back-up van SRV-FILE01 en SRV-FILE02 succesvol geverifieerd.
- [x] DFS-doelmap op SRV-FILE02 aangemaakt maar nog uitgeschakeld.

Cutover:
18:00 | Actieve SMB-sessies controleren en shares op SRV-FILE01 op alleen-lezen zetten.
      | Controle: Get-SmbSession toont geen schrijvende sessies.
18:15 | Laatste delta-kopie uitvoeren met robocopy (/MIR /COPYALL /R:2 /W:5 /LOG).
      | Controle: robocopy-log toont 0 Failed; bestandsaantallen komen overeen.
18:50 | DFS-doel op SRV-FILE01 uitschakelen en DFS-doel op SRV-FILE02 inschakelen.
      | Controle: \\contoso.local\afdelingen verwijst naar SRV-FILE02.
19:05 | Acceptatietest met 2 testaccounts (Financien en HR):
      | - Bestaand bestand openen, aanpassen en opslaan.
      | - Controleren dat HR geen toegang heeft tot map Financien (NTFS-rechten).
      | - Controleren dat back-upjob op SRV-FILE02 handmatig slaagt.
19:35 | Go / No-Go besluit door migratieleider:
      | - GO: alle tests geslaagd -> livegang melden, monitoring bewaken.
      | - NO-GO (uiterlijk 20:00): rollback uitvoeren.

Rollback-procedure (duur: ~15 minuten):
1. DFS-doel op SRV-FILE02 uitschakelen.
2. DFS-doel op SRV-FILE01 weer inschakelen en shares weer schrijfbaar maken.
3. Controleren dat gebruikers weer op SRV-FILE01 kunnen werken.
4. Incident/evaluatie inplannen om oorzaak te onderzoeken voor een nieuwe poging.
```

## Veelvoorkomende fouten

- **Geen of ongetest terugvalplan.** Een rollback die pas bedacht wordt op het moment dat de migratie halverwege vastloopt, leidt tot paniek en lange uitval. Test de rollback-stappen waar mogelijk vooraf in een testomgeving.
- **Vergeten afhankelijkheden.** Hardcoded IP-adressen in scripts, printers die scannen naar een oude share, of firewallregels die alleen het oude IP toestaan komen pas aan het licht na livegang als de inventarisatie onvolledig was.
- **Geen pre-seed bij grote hoeveelheden data.** Terabytes aan data pas tijdens het onderhoudsvenster beginnen te kopiëren zorgt er bijna altijd voor dat het venster wordt overschreden.
- **Geen Point of No Return afspreken.** Als gebruikers al uren op het nieuwe systeem gewerkt hebben, betekent terugvallen naar het oude systeem dat nieuwe wijzigingen verloren gaan. Spreek vooraf een hard tijdstip af.
- **Oude systeem voor altijd laten draaien.** Zonder geplande uitfaseringsdatum blijven "tijdelijke" oude servers nog jaren aanstaan met beveiligingsrisico's en onnodige kosten.

## Controle achteraf

1. Is de scope duidelijk afgebakend en zijn alle afhankelijkheden (DNS, firewall, rechten, back-up, koppelingen) geïnventariseerd?
2. Bevat het plan concrete Go/No-Go-criteria, een realistisch tijdpad en een Point of No Return?
3. Is het terugvalplan (rollback) stap voor stap uitgewerkt en uitvoerbaar binnen het onderhoudsvenster?
4. Zijn acceptatietests, communicatie richting gebruikers en de nazorgperiode (hypercare + uitfasering) opgenomen?

***

---
id: monitoring-alerting-ontwerp
title: Monitoring en alerting ontwerpen
category: ontwerp
subcategory: Beheer en monitoring
description: Hoe je een effectief monitoring- en alertingontwerp maakt: wat je meet (lagen en Golden Signals), push versus pull, drempelwaarden, escalatie en het voorkomen van alert fatigue.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Monitoring, SNMP, Zabbix, PRTG, Prometheus, Alerting]
tags: [monitoring, alerting, ontwerp, monitoringplan, alert fatigue, drempelwaarden, thresholds, golden signals, latency, errors, saturation, traffic, snmp, agent, agentless, push, pull, escalatie, onderhoudsvenster, maintenance window, hysteresis, beschikbaarheid, proactief beheer]
wp: [B1-K2-W2, P2-K1-W1, B1-K3-W2]
related: [netwerkmonitoring-zabbix-prtg-pingsweep, monitoring-capaciteitsplan, snmp-concept, server-prestaties-get-counter-perfmon, sla-kpi-afspraken, logbeheer-siem-concept]
status: general
errorcodes: []
source: Google SRE Book - Monitoring Distributed Systems | https://sre.google/sre-book/monitoring-distributed-systems/ | general | niet live gecontroleerd (2026-12)
---
## Doel

Monitoring maakt zichtbaar hoe systemen, netwerken en applicaties presteren; alerting waarschuwt beheerders zodra iets dreigt mis te gaan of al is uitgevallen. Het doel van een goed ontwerp is **proactief beheer**: problemen signaleren voordat gebruikers bellen, zonder dat beheerders verdrinken in valse meldingen (**alert fatigue**).

## Wat monitor je? Lagen en Golden Signals

Een veelgemaakte fout is alleen controleren of een server reageert op `ping`. Een server kan pingen terwijl de webserver vastgelopen is of de schijf vol zit. Monitor daarom over meerdere lagen:

| Laag | Voorbeelden van meetwaarden | Wat detecteer je? |
|---|---|---|
| **Hardware / Hypervisor** | Temperatuur, ventilatoren, voeding (PSU), RAID-status, SMART, host-CPU/RAM | Dreigende hardware-uitval voordat een server crasht |
| **Netwerk** | Interface-status (up/down), bandbreedtegebruik, packet loss, CRC-fouten, VPN-tunnels | Kabel- of poortproblemen, verzadigde uplinks, uitgevallen verbindingen |
| **Besturingssysteem** | CPU-belasting, vrij geheugen, schijfruimte (% vrij en groeisnelheid), uptime, tijdssynchronisatie (NTP) | Vollopende schijven, geheugenlekken, onverwachte herstarts |
| **Applicatie / Service** | Status van kritieke services (DNS, DHCP, IIS, SQL), databaseverbindingen, wachtrijen, certificaatverloopdatum | Gestopte diensten, bijna verlopen TLS-certificaten, trage queries |
| **End-to-end (Synthetisch)** | HTTP-check op webportaal (status 200 + verwachte tekst), login-check, DNS-query vanaf clientzijde | Of de dienst vanuit het perspectief van de gebruiker echt werkt |

Voor moderne applicaties en diensten worden vaak de **Four Golden Signals** (uit Site Reliability Engineering) aangehouden:

- **Latency**: hoe lang duurt het om een verzoek te verwerken?
- **Traffic**: hoeveel vraag/verkeer komt er op het systeem af?
- **Errors**: hoeveel verzoeken mislukken (bijv. HTTP 5xx-fouten of mislukte queries)?
- **Saturation**: hoe vol zit het systeem (CPU, geheugen, schijf-I/O, netwerkbandbreedte)?

## Verzamelmethoden: agent, agentless, pull en push

| Methode | Werking | Voordelen | Nadelen | Voorbeeld |
|---|---|---|---|---|
| **Agentless (Pull)** | Monitoringserver pollt het apparaat via SNMP, WMI/WinRM, SSH of HTTP | Geen software op het apparaat nodig; ideaal voor switches, routers, printers | Beperktere diepgang; meer netwerkverkeer en credentials centraal nodig | SNMP op Cisco-switches, HTTP-check op website |
| **Agent-based (Pull of Push)** | Kleine dienst op de server verzamelt lokaal gegevens en stuurt of exposeert die | Rijke metingen (services, logs, eigen scripts), minder belasting door lokale filtering | Agent moet worden uitgerold en onderhouden/geüpdatet | Zabbix Agent, Prometheus exporters |
| **Event-driven (Push)** | Apparaat stuurt zelf direct een melding bij een gebeurtenis | Directe melding zonder wachten op de volgende poll-interval | Als een apparaat volledig uitvalt of netwerk weg is, komt er geen melding binnen | SNMP Traps, Syslog |

> [!TIP] Combineer altijd **actieve checks** (polling/heartbeat) met **event-driven meldingen** (traps/syslog). Alleen vertrouwen op traps betekent dat je niet merkt wanneer een switch volledig stroomloos raakt.

## Drempelwaarden, ernstniveaus en alert fatigue voorkomen

Elke alert moet **actiegericht** zijn: als een beheerder niets hoeft te doen bij een melding, is het geen alert maar hooguit een logregel of grafiek op een dashboard.

| Ernstniveau (Severity) | Betekenis | Kanaal / Reactie | Voorbeeld |
|---|---|---|---|
| **Info** | Informatief; geen directe actie nodig | Dashboard / log (geen e-mail of telefoon) | Configuratie gewijzigd, server netjes herstart in onderhoudsvenster |
| **Warning** | Aandachtspunt; dreigt binnenkort een probleem te worden | Ticket of teamkanaal tijdens kantoortijd | Schijf 80% vol, TLS-certificaat verloopt over 30 dagen |
| **Critical / High** | Dienstverlening is aangetast of direct in gevaar | Directe notificatie (chat/SMS/oproep) + ticket | Schijf 95% vol, kernservice gestopt, firewall-uplink down |
| **Disaster / P1** | Volledige uitval van bedrijfskritieke dienst | Directe escalatie (ook buiten kantoortijd volgens SLA) | Core-switch down, domeincontroller + fallback onbereikbaar |

### Technieken tegen alert fatigue

1. **Duurzaamheidsduur (Duration / `for`)**: vuur een CPU-alert pas af als CPU langer dan 10 minuten boven 90% zit, niet bij een korte piek van 15 seconden.
2. **Hysteresis**: gebruik een andere waarde voor herstel dan voor alarm (bijv. alarm bij schijf > 85%, pas herstellen onder 80%) om klapperende alerts (flapping) te voorkomen.
3. **Afhankelijkheden (Dependencies / Root-cause suppression)**: als `SW-CORE-01` down is, onderdruk dan de alerts van de 40 apparaten erachter zodat je 1 duidelijke oorzaakmelding krijgt in plaats van 41 meldingen.
4. **Onderhoudsvensters (Maintenance Windows)**: schakel alerts tijdelijk op stil tijdens gepland patchen of migraties, maar laat metingen wel doorlopen.
5. **Runbook-link in elke alert**: voeg een korte link naar het bijbehorende kennisartikel of diagnosepad toe zodat de dienstdoende beheerder direct weet wat te doen.

## Voorbeeld: monitoringbeleid en alertmelding

Onderstaand YAML-voorbeeld laat een overzichtelijke opzet van drempelwaarden en alertingregels zien voor een fictieve fileserver.

```yaml safe
# Voorbeeld van een conceptueel monitoringbeleid voor een Windows-fileserver
target: srv-file01.contoso.local
poll_interval: 60s
maintenance_window: "Sun 02:00-04:00"
depends_on: sw-srv-01.contoso.local

checks:
  - name: schijfruimte_data_volume
    metric: disk_used_percent{drive="D:"}
    warning: ">= 80% voor 15m"
    critical: ">= 90% voor 5m"
    recovery: "< 78%"
    action: "Runbook KB-0190: oude tijdelijke bestanden en shadow copies controleren"

  - name: smb_service_status
    metric: service_state{name="LanmanServer"}
    critical: "!= running voor 2m"
    action: "Runbook KB-0145: Windows-service start niet diagnosepad"

  - name: backup_leeftijd
    metric: last_successful_backup_hours
    warning: "> 26h"
    critical: "> 50h"
    action: "Controleer back-upjob en opslagdoel volgens back-upprocedure"
```

Voorbeeld van een duidelijke, actiegerichte alertmelding in een teamkanaal of ticketsysteem:

```text output
[CRITICAL] srv-file01.contoso.local - Schijfruimte D: >= 90%
Tijdstip:   2026-12-01 10:15:00 CET (al 5 minuten boven drempel)
Huidig:     92,4% gebruikt (152 GB vrij van 2000 GB)
Impact:     Gebruikers kunnen binnen enkele uren geen bestanden meer opslaan op K:
Runbook:    KB-0190 (Schijf vol op fileserver onderzoeken)
Escalatie:  Indien niet bevestigd binnen 30 min -> 2e lijn Systeembeheer
```

## Veelvoorkomende fouten

- **Te veel e-mailalerts instellen.** Als een beheerder elke ochtend 200 automatische monitoringmails krijgt, maakt iedereen een filter aan naar een submap en worden echte storingen gemist.
- **Alleen infrastructuur meten, niet de eindgebruikersdienst.** CPU en RAM op de webserver kunnen prima zijn terwijl het TLS-certificaat verlopen is of de databaseverbinding eruit ligt.
- **De monitoringserver zelf niet bewaken.** Als de monitoringserver of de mailrelay eruit ligt, krijg je geen enkele melding meer en lijkt alles "groen". Gebruik een externe heartbeat ("dead man's switch") of secundaire check.
- **Standaarddrempels blind overnemen.** Een drempel van 90% schijfgebruik op een schijf van 50 GB betekent 5 GB vrij (urgent), terwijl 90% op een 20 TB back-upvolume nog 2 TB vrij is. Stem drempels af op capaciteit en groeisnelheid.
- **Alerts zonder eigenaar of opvolgactie.** Een waarschuwing waarvoor niemand verantwoordelijk is blijft wekenlang openstaan.

## Controle achteraf

1. Worden alle relevante lagen bewaakt (hardware, netwerk, OS, applicatie/service en end-to-end)?
2. Zijn voor alle kritieke checks realistische drempelwaarden, duurzaamheidsduur (`for`) en herstelwaarden ingesteld?
3. Zijn afhankelijkheden en onderhoudsvensters ingericht om alertstormen te voorkomen?
4. Is getest of notificaties (mail, chat, ticketkoppeling of escalatie) daadwerkelijk aankomen, en wordt de monitoringserver zelf bewaakt?
