---
id: ontwerp-solution-architecture-document-sad
title: Solution Architecture Document (SAD) opstellen: opbouw, diepgang en sjabloon
category: ontwerp
subcategory: Documentatie
description: Praktische opbouw, diepgangsrichtlijnen en sjabloon voor een Solution Architecture Document (SAD) dat de brug slaat tussen businessdoelen en technische realisatie.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Documentatie, Governance]
tags: [sad, solution-architecture, architectuurdocument, sjabloon, blauwdruk, stakeholders, views, c4-model, ontwerpdocumentatie]
wp: [P2-K1-W1, P2-K2-W1]
related: [functioneel-ontwerp-technisch-ontwerp-fo-to, ontwerp-architectuurplaat-c4-model-lagen-uitleg, architectuur-besluitregistratie-adr, ontwerp-high-level-vs-low-level-design]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een Solution Architecture Document (SAD) legt de samenhangende oplossingsarchitectuur vast voor een specifiek project, systeem of keten. Waar losse deelontwerpen vaak alleen een server, netwerk of applicatie beschrijven, brengt het SAD alle perspectieven samen: bedrijfsdoelen, context, bouwblokken, integraties, beveiliging, beheer en architectuurbesluiten. Zo werken opdrachtgever, leverancier, beheerteam en security officer vanuit één gedeeld waarheidsdocument.

## Ontwerpprincipes en afwegingen

De grootste uitdaging bij een SAD is de juiste diepgang kiezen. Een te oppervlakkig document levert discussies op tijdens de bouw, terwijl een te gedetailleerd document al verouderd is voordat de eerste server staat. Gebruik daarom het principe van *just enough architecture*: beschrijf structuur, grenzen, koppelvlakken en kritieke kwaliteitskeuzes, en verwijs voor configuratiedetails naar het Low-Level Design (LLD) of Infrastructure-as-Code.

| SAD-onderdeel | Kernvraag | Primaire lezer | Gewenste diepgang |
| --- | --- | --- | --- |
| Scope en doelen | Welk bedrijfsprobleem lossen we op en wat valt erbuiten? | Opdrachtgever, projectmanager | Hoog over, meetbare doelen en kaders |
| Context en keten | Met welke gebruikers en externe systemen praat de oplossing? | Architect, businessanalist, leverancier | Systeemcontextdiagram (C4 niveau 1) |
| Logische bouwblokken | Welke componenten en lagen vormen de oplossing? | Ontwikkelaars, infra-engineers | Containerdiagram (C4 niveau 2) en verantwoordelijkheden |
| Kwaliteit en security | Hoe borgen we beschikbaarheid, privacy en prestaties? | CISO, FG, beheerteam | Concrete NFR-doelen, zones en maatregelen |
| Deployment en beheer | Waar draait de oplossing en wie beheert welk deel? | Systeembeheer, cloudbeheer, servicedesk | Omgevingen (OTAP), back-up, monitoring, RACI |
| Besluiten en risico's | Welke keuzes zijn gemaakt en welke risico's blijven over? | Architectuurboard, stuurgroep | Verwijzing naar ADR's en rest-risicomatrix |

## Aanpak en sjabloon

Werk een SAD stapsgewijs uit: begin met een korte afstemming over scope en randvoorwaarden, teken daarna de context en hoofdcomponenten en valideer de kwaliteitsaspecten samen met security en beheer voordat je het document ter goedkeuring aanbiedt. Onderstaand sjabloon biedt een beproefde hoofdstukindeling.

```text safe
Sjabloon Solution Architecture Document (SAD)
1. Documentbeheer
   - Versie, datum, auteur, reviewers, status (Concept / Review / Vastgesteld)
2. Managementsamenvatting & Scope
   - Aanleiding, bedrijfsdoelen, in-scope, out-of-scope, aannames
3. Kaders, principes en randvoorwaarden
   - Relatie met PSA, wet- en regelgeving (AVG, BIO, NIS2, NEN 7510), budget/tijd
4. Functioneel & Contextoverzicht
   - Doelgroepen/rollen, systeemcontextdiagram, belangrijkste ketenprocessen
5. Oplossingsarchitectuur (Logisch & Technisch)
   - Componentoverzicht (applicatie, data, integratie, infrastructuur)
   - Gegevensstromen en koppelvlakken (verwijzing naar ICD)
6. Kwaliteitsattributen (NFR's) & Informatiebeveiliging
   - Beschikbaarheid (RTO/RPO), schaalbaarheid, performance, IAM, segmentatie, logging
7. Deployment, Migratie & Beheer
   - OTAP-landschap, hostingmodel (SaaS/PaaS/IaaS/on-prem), monitoring, back-up, beheer-RACI
8. Architectuurbesluiten (ADR) & Risico's
   - Overzicht vastgestelde ADR's, openstaande keuzes, restrisico's en mitigerende maatregelen
```

## Voorbeeld

Een middelgrote Nederlandse gemeente vervangt het verouderde zaak- en documentmanagementsysteem (DMS) door een cloudgebaseerd SaaS-zaaksysteem met koppelingen naar DigiD, Basisregistratie Personen (BRP) en het financiële pakket. De solution architect stelt één beknopt SAD van 18 pagina's op om leverancier, CISO en team Infrastructuur op één lijn te krijgen.

```text output
SAD Samenvatting — Zaaksysteem Gemeente Voorbeeld (v1.2 — Vastgesteld)
- Scope in     : SaaS Zaaksysteem, ZGW-API koppelingen (BRP, Financiën), Entra ID SSO, e-mailinname
- Scope uit    : Vervanging fysieke postkamer-scanners, archiefmigratie ouder dan 10 jaar
- Kaders       : BIO-basismaatregelen, Common Ground / ZGW-standaarden, dataverblijf binnen EER
- Componenten  : 1) SaaS Zaaksysteem (leverancier), 2) API-gateway (gemeente DMZ),
                 3) Entra ID (SAML 2.0 + MFA), 4) SIEM-koppeling (auditlogs via HTTPS)
- NFR-doelen   : Beschikbaarheid 99,5% (kantooruren), RTO 4 uur, RPO 15 min, responstijd < 2 sec
- Beheer-RACI  : SaaS-platform = Leverancier (R), API-gateway & IAM = Team Infra (R),
                 Functioneel beheer & autorisatiematrix = Informatievoorziening (A/R)
- Kern-ADR's   : ADR-01 Keuze ZGW-API boven maatwerk-ETL; ADR-02 Geen directe VPN, alleen mTLS API
- Restrisico   : Vertraging bij ketentest BRP-leverancier -> gemitigeerd door mock-API in acceptatie
```

## Veelvoorkomende fouten

- **Het SAD volschrijven met configuratiedetails**: IP-adressen, firewallregels en VM-namen horen in het LLD of de CMDB; in een SAD maken ze het document snel verouderd en onleesbaar.
- **Alleen de "happy flow" beschrijven**: zonder aandacht voor foutafhandeling, uitval van koppelingen, back-up en herstel ontstaan er in productie onverwachte ketenstoringen.
- **Beheer en security pas bij de eindreview betrekken**: als logging, monitoring, patchverantwoordelijkheid en autorisatiemodel pas achteraf worden toegevoegd, leidt dit tot kostbaar herontwerp.
- **Geen expliciete out-of-scope opnemen**: onbenoemde verwachtingen zorgen tijdens de bouw voor scope creep en discussies met leveranciers over meerwerk.

## Controle achteraf

- Is elk hoofdcomponent uit de architectuurplaat terug te vinden in de tekst, inclusief eigenaar en beheerpartij?
- Zijn alle verplichte kaders (zoals AVG, BIO/NEN 7510 en organisatieprincipes) aantoonbaar vertaald naar concrete ontwerpkeuzes?
- Bevat het document een expliciet overzicht van gemaakte architectuurbesluiten (ADR's) en geaccepteerde restrisico's?
- Is het SAD formeel gereviewd en goedgekeurd door zowel business, security als beheer voordat het LLD of de bouw start?
---
id: ontwerp-high-level-vs-low-level-design
title: High-Level Design (HLD) versus Low-Level Design (LLD): taakverdeling en overdrachtsmoment
category: ontwerp
subcategory: Architectuur
description: Duidelijke afbakening tussen High-Level Design (HLD) en Low-Level Design (LLD) met rolverdeling, inhoudelijke criteria en een concreet overdrachtsmoment (Design Gate).
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Infrastructuur, Projectmanagement]
tags: [hld, lld, high-level-design, low-level-design, ontwerpfasering, taakverdeling, overdracht, design-gate, blauwdruk]
wp: [P2-K1-W1, B1-K2-W1]
related: [functioneel-ontwerp-technisch-ontwerp-fo-to, logisch-versus-fysiek-ontwerp, ontwerp-solution-architecture-document-sad, ontwerpreview-checklist-it]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In veel IT-projecten lopen architectuurkeuzes en implementatiedetails door elkaar heen. Engineers beginnen al met het inrichten van VLAN's of servers terwijl de hoofdlijnen nog ter discussie staan, of architecten verliezen zich in poortnummers terwijl de kosten en redundantie nog niet akkoord zijn. Een heldere scheiding tussen High-Level Design (HLD) en Low-Level Design (LLD) voorkomt herwerk, verdeelt verantwoordelijkheden scherp en creëert een meetbaar beslismoment voordat de bouw start.

## Ontwerpprincipes en afwegingen

Het HLD beantwoordt de vragen *wat* we bouwen, *waarom* deze structuur wordt gekozen en *hoe* de hoofdcomponenten samenwerken. Het LLD beantwoordt de vraag *hoe precies* elk onderdeel wordt geconfigureerd, gekoppeld en getest zodat een engineer het zonder giswerk kan realiseren. Beide documenten moeten naadloos op elkaar aansluiten: elk bouwblok in het HLD krijgt een traceerbare uitwerking in het LLD.

| Kenmerk | High-Level Design (HLD) | Low-Level Design (LLD) |
| --- | --- | --- |
| Focus | Architectuur, bouwblokken, zones, koppelvlakken, NFR's | Concrete configuratie, IP-plan, poorten, naamgeving, scripts |
| Opsteller | Solution Architect / Infrastructuurarchitect | Senior Engineer / Netwerk- of Cloudspecialist |
| Goedkeuring door | Architectuurboard, CISO, opdrachtgever, beheerlead | Technisch lead, peer-engineers, beheerteam |
| Detailniveau | Logisch en globaal fysiek (bijv. 2N-firewallcluster in DMZ) | Bouwbaar tot op parameters (VLAN-ID, subnet, HA-heartbeat, BGP ASN) |
| Houdbaarheid | Lang (wijzigt alleen bij architectuur- of scopewijziging) | Kort tot middellang (wordt bijgewerkt tot As-Built / IaC) |
| Risico bij overslaan | Verkeerde oplossing, te duur, voldoet niet aan security/SLA | Inconsistente bouw, beheerproblemen, ongeteste randgevallen |

## Aanpak en sjabloon

Introduceer een expliciete **Design Gate** tussen HLD en LLD. Pas wanneer het HLD is vastgesteld (inclusief budgetimpact en security-akkoord), start het engineeringteam met het LLD. Zo voorkom je dat tientallen uren aan gedetailleerde firewalltabellen en subnetberekeningen worden weggegooid na een koerswijziging.

```text safe
Overdrachtschecklist HLD -> LLD (Design Gate)
1. Scope & Kaders bevroren
   [ ] Hoofdcomponenten, hostingmodel en redundantieniveau (N+1 / 2N) zijn vastgesteld
   [ ] Budget- en licentie-impact van het HLD zijn goedgekeurd door opdrachtgever
2. Kwaliteit & Security akkoord
   [ ] RTO/RPO, capaciteitsprognose en securityzones zijn afgestemd met CISO/beheer
   [ ] Alle benodigde externe koppelingen en protocolrichtingen zijn benoemd
3. Traceerbaarheid naar LLD
   [ ] Per HLD-bouwblok is één verantwoordelijke engineer voor het LLD aangewezen
   [ ] Openstaande technische keuzes (bijv. exacte SKU, VLAN-nummers, naming convention)
       zijn expliciet overgedragen als invoer voor het LLD
4. Afspraak over As-Built
   [ ] Vastgelegd hoe het LLD na oplevering wordt bijgewerkt (CMDB, Git/IaC of As-Built)
```

## Voorbeeld

Een regionale zorginstelling met 12 locaties vernieuwt het bedrijfsnetwerk naar een SD-WAN-architectuur met gecentraliseerde firewalling. De infrastructuurarchitect levert eerst een HLD op voor de stuurgroep en de security officer. Na goedkeuring op de Design Gate werkt de netwerkengineer het LLD uit per locatietype.

```text output
Taakverdeling netwerkvernieuwing Zorginstelling (HLD vs LLD)

In het HLD (vastgesteld door Architectuurboard & CISO):
- Topologie       : Hub-and-Spoke SD-WAN met 2 redundante hubs in datacenter A en B
- Segmentatie     : 5 logische zones (Kantoor, Zorg-EPD, Medisch-IoT, Gasten, Management)
- Beschikbaarheid : Hoofdlocaties dubbele uplink (glas + 5G fallback), 99,9% doelstelling
- Security        : Inspectie van inter-zone verkeer centraal op hubs; lokale internet-breakout
                    alleen voor gastnetwerk

Overdrachtsmoment (Design Gate — goedgekeurd op 14 mei):
- HLD bevroren; open actie voor LLD: exacte QoS-profielen voor VoIP en EPD-verkeer uitwerken

In het LLD (opgesteld door Senior Netwerkengineer):
- Adressering     : Locatie-template 10.<LocID>.10.0/24 (Kantoor), .20.0/24 (EPD), .30.0/24 (IoT)
- VLAN & Poorten  : VLAN 10/20/30/40/99, 802.1X op access-poorten, MAB met NAC voor medische devices
- Routing & HA    : BGP ASN 65100 (Hubs), VRRP timers 1s/3s, IPSec IKEv2 AES-256-GCM tunnels
- Monitoring      : SNMPv3 + syslog naar centrale SIEM, alert bij uplink-failover > 10 sec
```

## Veelvoorkomende fouten

- **LLD schrijven zonder goedgekeurd HLD**: engineers bouwen op basis van aannames, waarna een security- of budgetreview halverwege dwingt tot volledig opnieuw beginnen.
- **HLD en LLD samenvoegen in één monsterdocument**: managers en bestuurders haken af op poortnummers, terwijl engineers de configuratieparameters niet snel kunnen terugvinden.
- **Geen wijzigingsproces tijdens de bouw**: als een engineer in het veld afwijkt van het LLD zonder terugkoppeling, ontstaat er een ongedocumenteerde kloof tussen ontwerp en werkelijkheid.
- **Verantwoordelijkheid voor niet-functionele eisen vergeten**: als het HLD wel een RTO van 2 uur noemt maar het LLD geen concrete back-upschema's en herstelstappen bevat, wordt de eis in de praktijk niet gehaald.

## Controle achteraf

- Is elk bouwblok uit het HLD één-op-één terug te vinden in het LLD zonder tegenstrijdigheden?
- Kan een andere beheerder of engineer het systeem volledig configureren en opleveren aan de hand van het LLD, zonder mondelinge toelichting van de auteur?
- Zijn alle afwijkingen die tijdens de bouw ontstonden teruggevoerd in het LLD of vastgelegd als As-Built-documentatie?
- Is het formele goedkeuringsmoment (Design Gate) inclusief datum en akkoordverklaringen gearchiveerd in het projectdossier?
---
id: ontwerp-project-start-architectuur-psa
title: Project Start Architectuur (PSA) opstellen om kaders vóór de projectstart vast te leggen
category: ontwerp
subcategory: Governance en advies
description: Methode en sjabloon voor het opstellen van een Project Start Architectuur (PSA) waarmee enterprise-kaders, principes en randvoorwaarden vóór de projectstart worden geborgd.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Governance, Projectmanagement]
tags: [psa, project-start-architectuur, enterprise-architectuur, kaders, governance, projectstart, randvoorwaarden, compliance, principes]
wp: [P2-K1-W1, P2-K2-W1]
related: [ontwerp-projectdocumentatie-pid-ontwerp-test-overdracht, ontwerp-architectuurprincipes-opstellen-organisatie, architectuurreview-proces-ontwerpen, ontwerp-solution-architecture-document-sad]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een Project Start Architectuur (PSA) vertaalt organisatiebrede architectuurprincipes, wet- en regelgeving en het bestaande IT-landschap naar concrete spelregels voor één specifiek project. Door de PSA op te stellen *voordat* het projectteam oplossingen ontwerpt of leveranciers selecteert, voorkom je dat projecten nieuwe silo's, onbeheerbare maatwerkkoppelingen of non-compliant clouddiensten introduceren.

## Ontwerpprincipes en afwegingen

Een goede PSA is richtinggevend zonder de oplossingsvrijheid van het projectteam onnodig dicht te timmeren. De PSA legt vast *binnen welke lijnen* het project moet kleuren (kaders, standaarden, beoogde doelarchitectuur), terwijl het latere SAD of HLD beschrijft *hoe* het project die ruimte invult. Houd een PSA beknopt (vaak 6 tot 12 pagina's) zodat opdrachtgever en projectleider het document daadwerkelijk gebruiken bij aanbesteding en ontwerp.

| Aspect | Wat staat WEL in de PSA | Wat staat NIET in de PSA |
| --- | --- | --- |
| Richting en doelen | Bijdrage aan bedrijfsstrategie en doelarchitectuur | Gedetailleerde projectplanning en urenraming |
| Principes en standaarden | Verplichte standaarden (bijv. SAML/OIDC, TLS 1.3, SaaS-tenzij) | Keuze voor een specifiek leveranciersproduct (tenzij standaard) |
| Context en raakvlakken | Welke bestaande ketens en registraties geraakt worden | Exacte API-payloads en veldnamen |
| Compliance en security | Van toepassing zijnde normen (AVG, BIO, NIS2, DPIA-plicht) | Volledige firewall-rulebase of pentestrapport |
| Governance | Reviewmomenten, afwijkingsprocedure (waiver) en escalatie | Dagelijkse sprint- en taakverdeling van het team |

## Aanpak en sjabloon

De enterprise- of domeinarchitect stelt de PSA op tijdens de initiatiefase, parallel aan het Project Initiatie Document (PID). Stem de concept-PSA altijd af met de opdrachtgever, de informatiebeveiliger (CISO) en de architectuurboard voordat de aanbesteding of ontwerpfase start.

```text safe
Sjabloon Project Start Architectuur (PSA)
1. Aanleiding en Projectdoelen
   - Strategisch doel, beoogde baten en afbakening (in/out of scope)
2. Huidige situatie (IST) en Gewenste situatie (SOLL)
   - Korte schets van het geraakte applicatie- en infrastructuurlandschap
   - Welke legacy-componenten worden uitgefaseerd?
3. Van toepassing zijnde Architectuurprincipes & Standaarden
   - Lijst met verplichte organisatieprincipes (met motivatie per project)
   - Verplichte technische standaarden (IAM, netwerk, hosting, logging, integratie)
4. Wet- en regelgeving & Beveiligingskaders
   - BIV-classificatie (Beschikbaarheid, Integriteit, Vertrouwelijkheid)
   - Verplichte toetsen: DPIA, leveranciersbeoordeling, pentest, BIO/NIS2-eisen
5. Ketenafhankelijkheden en Programma-raakvlakken
   - Andere lopende projecten, gedeelde platforms, datamigratie-afhankelijkheden
6. Governance, Toetsing en Afwijkingen
   - Verplichte reviewgates (SAD/HLD-review, go-live review)
   - Procedure om gemotiveerd en tijdelijk af te wijken (waiver via architectuurboard)
```

## Voorbeeld

Een mbo-onderwijsinstelling met 9.000 studenten wil een nieuw rooster- en aanwezigheidssysteem aanschaffen. Vóór de Europese aanbesteding stelt de domeinarchitect een PSA op, zodat de architectuurkaders direct als knock-out-eisen in het Programma van Eisen (PvE) terechtkomen.

```text output
PSA Kernkaders — Nieuw Roostersysteem MBO-College (v1.0)
- BIV-classificatie   : B=Hoog (piek bij start studiejaar), I=Hoog, V=Midden (leerlinggegevens)
- Hostingprincipe     : SaaS-tenzij; dataverwerking en back-ups uitsluitend binnen de EU/EER
- Identiteit & Toegang: Verplichte koppeling met SURFconext / Entra ID (OIDC + MFA voor docenten);
                        geen lokale wachtwoorddatabases toegestaan
- Integratiestandaard : Koppeling met Studentinformatiesysteem (SIS) uitsluitend via OOAPI / REST;
                        directe databasekoppelingen of handmatige CSV-exports zijn uitgesloten
- Privacy & Security  : DPIA verplicht vóór gunning; SOC 2 Type II of ISO 27001 certificaat vereist
- Uitfasering         : Oude on-premise roosterserver (Windows Server 2016) uiterlijk 3 maanden
                        na go-live ontmantelen
- Governance          : Leveranciersontwerp (SAD) wordt getoetst door Architectuurboard vóór bouw;
                        elke afwijking op bovenstaande kaders vereist schriftelijke waiver
```

## Veelvoorkomende fouten

- **De PSA pas schrijven nadat de leverancier al gekozen is**: dan werkt het document slechts als stempel achteraf en blijken essentiële eisen zoals SSO of dataverblijf niet ingekocht.
- **Alle organisatieprincipes klakkeloos kopiëren**: een generieke lijst van 40 principes zonder vertaling naar het project wordt door het projectteam genegeerd.
- **Geen uitfasering (decommissioning) opnemen**: nieuwe systemen worden toegevoegd terwijl oude servers en licenties blijven doorlopen, wat leidt tot hogere kosten en technisch schuld.
- **Geen afwijkingsprocedure (waiver) vastleggen**: wanneer een kader in de praktijk onhaalbaar blijkt, gaan teams het informeel omzeilen in plaats van het risico transparant te wegen.

## Controle achteraf

- Zijn alle PSA-kaders aantoonbaar overgenomen in het Programma van Eisen (PvE) of de opdrachtformulering?
- Is de BIV-classificatie vastgesteld en afgestemd met de proceseigenaar en CISO/FG?
- Zijn de afhankelijkheden met andere projecten en uit te faseren legacy-systemen expliciet benoemd?
- Heeft de opdrachtgever de PSA formeel ondertekend als randvoorwaarde voor de start van het project?
---
id: ontwerp-systeemcontextdiagram-interfaces-matrix
title: Systeemcontextdiagram en Interface Control Document (ICD) opstellen voor koppelingen
category: ontwerp
subcategory: Documentatie
description: Praktische aanpak en sjabloon voor het opstellen van een systeemcontextdiagram en een Interface Control Document (ICD) om systeemkoppelingen foutloos te specificeren.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Integratie, Documentatie]
tags: [contextdiagram, icd, interface-control-document, koppelingen, integratie, koppelvlakken, api, gegevensstromen, datastromen]
wp: [P2-K1-W1, B1-K2-W1]
related: [ontwerp-architectuurplaat-c4-model-lagen-uitleg, ontwerp-solution-architecture-document-sad, logisch-versus-fysiek-ontwerp, ontwerp-impactanalyse-nieuwe-applicatie-infra]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De meeste vertragingen en productiestoringen bij IT-implementaties ontstaan niet binnen één applicatie, maar op de koppelvlakken tussen systemen. Een systeemcontextdiagram biedt in één oogopslag overzicht over welke actoren en externe systemen met de oplossing communiceren. Het bijbehorende Interface Control Document (ICD) legt per koppeling de technische, functionele en beveiligingsafspraken contractueel vast tussen zendende en ontvangende partij.

## Ontwerpprincipes en afwegingen

Scheid altijd het **visuele overzicht** (systeemcontextdiagram) van de **specifieke koppelvlakdetails** (ICD-matrix en koppelvlakfiches). Geef elke koppeling in het contextdiagram een unieke code (bijvoorbeeld `IF-01`, `IF-02`) die exact terugkomt in het ICD, de firewall-aanvraag en het ketentestplan. Zo blijft elke datastroom end-to-end traceerbaar van architectuur tot productie.

| Koppelingspatroon | Sterke punten | Aandachtspunten | Typische toepassing |
| --- | --- | --- | --- |
| Synchrone REST / GraphQL API | Direct antwoord, eenvoudig te testen, breed ondersteund | Ketenafhankelijkheid bij uitval ontvanger, timeouts nodig | Klantportaal raadpleegt real-time voorraad of BRP |
| Asynchrone Messaging / Queue | Losse koppeling, piekbelasting opvangen, retry-mechanisme | Eventual consistency, dead-letter queue monitoring vereist | Orderverwerking naar magazijn en facturatie |
| Batch / SFTP bestandsoverdracht | Eenvoudig bij legacy-systemen, grote volumes ineens | Geen real-time data, bestandsvergrendeling en opschoning nodig | Nachtelijke loon- of grootboekmutaties |
| Webhook / Event streaming | Directe reactie op wijzigingen zonder polling | Handtekeningverificatie (HMAC) en idempotentie verplicht | Betaalstatus van PSP naar webshop |

## Aanpak en sjabloon

Teken eerst het systeemcontextdiagram met het doelsysteem in het midden en alle gebruikersgroepen en externe systemen eromheen, voorzien van genummerde pijlen in de richting van de initiërende partij. Werk daarna elke pijl uit in het ICD-sjabloon hieronder.

```text safe
Interface Control Document (ICD) — Sjabloon per koppelvlak
- Koppelvlak-ID    : IF-XX (komt overeen met systeemcontextdiagram)
- Naam & Doel      : Korte omschrijving van de zakelijke functie
- Bron -> Doel     : Initiërend systeem (client) -> Ontvangend systeem (server)
- Gegevens & Scope : Welke objecten/velden (incl. persoonsgegevens / AVG-classificatie)
- Patroon & Trigger: Synchroon/Asynchroon, real-time of batchschema (bijv. elke 15 min)
- Protocol & Poort : HTTPS/TLS 1.3 (TCP 443), SFTP (TCP 22), AMQPS (TCP 5671)
- Authenticatie    : OAuth 2.0 Client Credentials, mTLS-certificaat, API-key + IP-allowlist
- Volume & SLA     : Gemiddeld en piekvolume (berichten/uur), max payload, responstijd
- Foutafhandeling  : Retry-beleid (exponential backoff), idempotentie, alerting bij uitval
- Beheer & Contact : Technisch contactpersoon bronpartij en doelpartij + certificaatvernieuwing
```

## Voorbeeld

Een middelgrote Nederlandse groothandel koppelt een nieuw cloud-ERP-systeem aan het bestaande Warehouse Management System (WMS), de webshop en de bank. In het systeemcontextdiagram staan vier hoofdkoppelingen (`IF-01` t/m `IF-04`), die in de ICD-samenvattingsmatrix worden vastgelegd.

```text output
ICD Koppelingsmatrix — ERP-vernieuwing Groothandel (v1.1)

ID    | Bron -> Doel      | Patroon / Protocol      | Auth / Security        | Volume & Foutafhandeling
------+-------------------+-------------------------+------------------------+-----------------------------------
IF-01 | Webshop -> ERP    | REST API / HTTPS 443    | OAuth 2.0 + mTLS       | 400 orders/u; retry 3x + wachtrij
IF-02 | ERP -> WMS        | AMQPS Queue / TCP 5671  | Client cert + VPN/TLS  | 1.200 pickregels/u; DLQ + alert
IF-03 | WMS -> ERP        | Webhook / HTTPS 443     | HMAC-SHA256 + allowlist| Direct bij verzending; idempotent
IF-04 | ERP -> Bank       | SFTP Batch / TCP 22     | SSH-key (ED25519)      | 1x/dag 18:00; validatie SEPA XML

Kritieke afspraak IF-02 (ERP -> WMS):
- Bij uitval WMS buffert de message broker maximaal 24 uur aan pickopdrachten.
- Certificaatrotatie vindt jaarlijks plaats met 30 dagen overlap (dual-cert ondersteuning).
- Geen directe database-toegang toegestaan tussen ERP en WMS.
```

## Veelvoorkomende fouten

- **Alleen de gegevensrichting tekenen en niet wie de verbinding initieert**: voor firewalls, NAT en TLS-certificaten is het essentieel om te weten welk systeem de TCP-verbinding opzet (push vs. pull).
- **Foutafhandeling en herstartgedrag vergeten**: zonder idempotentie leidt een netwerk-timeout gevolgd door een retry tot dubbele facturen of dubbele verzendopdrachten.
- **Geen afspraken over certificaat- en sleutelrotatie**: koppelingen vallen na precies één jaar onaangekondigd stil omdat een clientcertificaat of API-secret verloopt zonder eigenaar.
- **Test- en acceptatiekoppelingen overslaan**: als externe partijen geen representatieve acceptatieomgeving (of stub) aanbieden, worden formaatfouten pas in productie ontdekt.

## Controle achteraf

- Heeft elke pijl in het systeemcontextdiagram een uniek ID dat terugkomt in het ICD en het firewall-ontwerp?
- Zijn voor elke koppeling authenticatie, versleuteling, piekbelasting en foutafhandeling expliciet ingevuld?
- Is vastgelegd of er bijzondere of gewone persoonsgegevens over het koppelvlak gaan (in lijn met dataminimalisatie)?
- Hebben zowel de bron- als de doeleigenaar het ICD gereviewd en akkoord gegeven vóór de bouw van de koppeling?
---
id: ontwerp-niet-functionele-eisen-meetbaar-toetsen
title: Meetbare kwaliteitsscenario's (Quality Attribute Scenarios) schrijven voor NFR's
category: ontwerp
subcategory: Architectuur
description: Gestructureerde methode om vage niet-functionele eisen om te zetten in toetsbare Quality Attribute Scenarios met stimulus, omgeving, respons en meetwaarde.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Kwaliteit, Testen]
tags: [nfr, kwaliteitsscenarios, quality-attribute-scenarios, iso25010, meetbaarheid, performance, beschikbaarheid, security, toetsbaarheid]
wp: [P2-K1-W1, B1-K2-W2]
related: [non-functional-requirements-iso25010-kwaliteit, ontwerp-trade-off-analyse-architectuurkeuzes, ontwerpreview-checklist-it, ontwerp-project-start-architectuur-psa]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Niet-functionele eisen (NFR's) worden in projecten vaak vaag geformuleerd, zoals "het systeem moet snel, veilig en altijd beschikbaar zijn". Zulke uitspraken zijn onmogelijk te ontwerpen en onmogelijk te testen bij acceptatie. Met **Quality Attribute Scenarios (QAS)** — afkomstig uit de SEI-architectuurmethodiek — maak je elke kwaliteitseis concreet, ondubbelzinnig en verifieerbaar door precies vast te leggen wat er gebeurt, onder welke omstandigheden en welke meetbare uitkomst verplicht is.

## Ontwerpprincipes en afwegingen

Een goed kwaliteitsscenario bestaat uit zes vaste elementen: **Bron**, **Stimulus**, **Omgeving**, **Artefact**, **Respons** en **Meetwaarde**. Door deze zes velden in te vullen, dwing je opdrachtgever en architect om realistische randvoorwaarden te kiezen en dure overdimensionering te voorkomen. Focus op de 8 tot 15 meest risicovolle scenario's in plaats van honderden triviale eisen uit te schrijven.

| Kwaliteitsattribuut | Vaag geformuleerde eis (fout) | Meetbare kernparameter in QAS (goed) | Typische toetsmethode |
| --- | --- | --- | --- |
| Prestatie (Performance) | "De applicatie moet snel laden" | 95e percentiel (p95) responstijd <= 1,5 s bij 300 gelijktijdige gebruikers | Load- en stresstest (bijv. k6, JMeter) |
| Beschikbaarheid | "Het systeem mag nooit uitvallen" | Automatische failover binnen 60 s zonder dataverlies (RPO = 0) bij hostuitval | Failover- en chaostest in acceptatie |
| Beveiliging (Security) | "Goed beveiligd tegen hackers" | Bruteforce-poging (> 10 fouten/min) wordt geblokkeerd en meldt binnen 2 min in SIEM | Pentest en SIEM-detectietest |
| Herstelbaarheid | "Snelle back-up restore" | Volledige database-restore naar punt-in-tijd (PITR) binnen RTO <= 2 uur | Periodieke restore-oefening |
| Schaalbaarheid | "Moet kunnen meegroeien" | Verdubbeling van transactievolume binnen 10 min opgevangen via autoscaling zonder downtime | Capaciteits- en piektest |

## Aanpak en sjabloon

Verzamel eerst de belangrijkste risico's bij de proceseigenaar, beheer en security. Schrijf vervolgens per kwaliteitsattribuut één of meerdere scenario's volgens het 6-delige QAS-sjabloon en koppel direct een acceptatietest aan elk scenario.

```text safe
Sjabloon Quality Attribute Scenario (QAS)
- Scenario-ID      : QAS-XX
- Attribuut        : [Beschikbaarheid | Prestatie | Security | Herstelbaarheid | Onderhoudbaarheid]
- 1. Bron          : Wie of wat veroorzaakt de gebeurtenis? (gebruiker, aanvaller, defecte node)
- 2. Stimulus      : Welke concrete gebeurtenis treedt op? (piekbelasting, hostcrash, aanval)
- 3. Omgeving      : In welke toestand bevindt het systeem zich? (normaal bedrijf, piekuur, onderhoud)
- 4. Artefact      : Welk systeemonderdeel wordt geraakt? (API-gateway, databasecluster, volledig platform)
- 5. Respons       : Hoe moet het systeem reageren? (failover, blokkeren, loggen, schalen)
- 6. Meetwaarde    : Welke exacte drempelwaarde bepaalt geslaagd/gezakt? (sec, %, aantal, RTO/RPO)
- Verificatie      : Hoe en wanneer toetsen we dit vóór go-live?
```

## Voorbeeld

Een Nederlandse ziekenhuisorganisatie vervangt het patiëntenportaal. Tijdens een workshop met de afdeling Zorgadministratie, CISO en Infrastructuur worden de drie belangrijkste NFR's vertaald naar toetsbare kwaliteitsscenario's.

```text output
Uitgewerkte Quality Attribute Scenarios — Patiëntenportaal

QAS-01 (Prestatie bij piekbelasting)
- Bron / Stimulus : 1.500 patiënten loggen tegelijk in na verzending van een vaccinatie-uitnodiging
- Omgeving        : Normaal productiebedrijf tijdens kantooruren (maandagochtend 09:00)
- Artefact        : Webportaal, DigiD-authenticatiekoppeling en afspraken-API
- Respons         : Portaal schaalt automatisch op en verwerkt alle inlog- en afspraakverzoeken
- Meetwaarde      : p95 responstijd <= 2,0 seconden; foutpercentage (HTTP 5xx) < 0,1%
- Verificatie     : Geautomatiseerde loadtest in acceptatieomgeving met 1.500 virtuele gebruikers

QAS-02 (Beschikbaarheid bij datacenteruitval)
- Bron / Stimulus : Onverwachte uitval van primaire virtualisatiehost of beschikbaarheidszone
- Omgeving        : Actief productiebedrijf met 400 ingelogde gebruikers
- Artefact        : Applicatieservers en primaire SQL-database
- Respons         : Loadbalancer schakelt om naar secundaire zone; database voert failover uit
- Meetwaarde      : Dienstverlening hersteld binnen <= 120 seconden; RPO = 0 transacties verloren
- Verificatie     : Geplande failover-test tijdens acceptatie-oplevering (stekker-uit-test)

QAS-03 (Beveiliging — ongeautoriseerde toegangspoging)
- Bron / Stimulus : Externe aanvaller probeert 50 verschillende patiënt-ID's op te vragen via API
- Omgeving        : Normaal productiebedrijf
- Artefact        : API-gateway en autorisatielaag
- Respons         : Aanvragen buiten eigen sessiecontext worden geweigerd (HTTP 403), IP krijgt rate-limit
- Meetwaarde      : 100% van ongeautoriseerde verzoeken geblokkeerd; alert in SOC/SIEM binnen <= 3 minuten
- Verificatie     : Geautomatiseerde OWASP-API-test en handmatige pentest vóór livegang
```

## Veelvoorkomende fouten

- **Alleen gemiddelde responstijden meten**: een gemiddelde van 0,8 seconden verbergt dat 5% van de gebruikers 15 seconden moet wachten; gebruik altijd percentielen zoals p95 of p99.
- **Onrealistische 99,999%-eisen zonder kostenafweging**: vijf negens (maximaal 5 minuten downtime per jaar) vereisen extreem dure multi-region architectuur die vaak niet past bij het bedrijfsrisico.
- **De omgeving weglaten**: een hersteltijd tijdens rustige nachtelijke uren is heel anders dan tijdens een piekbelasting op maandagochtend.
- **Scenario's wel opschrijven maar niet opnemen in het testplan**: ongetoetste NFR's blijken pas bij de eerste echte storing of piekdag niet te kloppen.

## Controle achteraf

- Bevat elk kwaliteitsscenario een concreet getal of meetbare drempelwaarde zonder subjectieve woorden als "snel" of "voldoende"?
- Is bij elk scenario een realistische test- of verificatiemethode vastgelegd voor de acceptatiefase?
- Zijn de gekozen drempelwaarden getoetst op haalbaarheid en kostenimpact bij infrastructuur en leverancier?
- Dekken de scenario's minimaal de hoogste risico's uit de BIV-classificatie (beschikbaarheid, integriteit, vertrouwelijkheid)?
---
id: ontwerp-trade-off-analyse-architectuurkeuzes
title: Architectuur trade-off-analyse (ATAM-geïnspireerd) voor prestaties versus veiligheid en kosten
category: ontwerp
subcategory: Architectuur
description: Gestructureerde, op ATAM gebaseerde methode om spanningsvelden (trade-offs) tussen prestaties, beveiliging, beschikbaarheid en kosten transparant af te wegen.
kind: procedure
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, Governance, Security]
tags: [trade-off, atam, architectuurkeuzes, afweging, prestaties, veiligheid, kosten, risicoanalyse, sensitiviteitspunten]
wp: [P2-K1-W1, P2-K2-W1]
related: [ontwerp-technisch-advies-alternatieven-afwegen, ontwerp-niet-functionele-eisen-meetbaar-toetsen, architectuur-besluitregistratie-adr, adviesrapport-technisch-keuzedocument-schrijven]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Elke serieuze architectuurkeuze kent een spanningsveld: extra encryptie of inspectie verhoogt de veiligheid maar verlaagt de doorvoersnelheid; synchrone replicatie over twee datacenters verhoogt de beschikbaarheid maar verhoogt de latentie en de licentiekosten. Met een lichtgewicht trade-off-analyse — geïnspireerd op de *Architecture Tradeoff Analysis Method* (ATAM) — maak je deze wisselwerking expliciet voordat je bouwt, zodat bestuurders en engineers bewuste, onderbouwde keuzes maken in plaats van verrast te worden in productie.

## Ontwerpprincipes en afwegingen

In een ATAM-geïnspireerde analyse onderscheid je drie kernbegrippen: een **sensitiviteitspunt** (een parameter die één kwaliteitsattribuut sterk beïnvloedt, zoals encryptiesleutellengte), een **trade-off-punt** (een ontwerpkeuze die één attribuut verbetert terwijl een ander aantoonbaar verslechtert) en een **risico** (een ontwerpkeuze waarvan de gevolgen nog niet beheerst of getoetst zijn). Gebruik concrete kwaliteitsscenario's (QAS) als toetssteen.

| Ontwerpkeuze (Trade-off-punt) | Positief effect op | Negatief effect op | Mitigerende maatregel |
| --- | --- | --- | --- |
| Synchrone DB-replicatie over 2 regio's | Beschikbaarheid (RPO = 0) | Latentie (+5 tot 15 ms per commit) en hoge kosten | Kies twee zones binnen één regio (< 2 ms RTT) |
| Diepe TLS-inspectie + WAF op al het verkeer | Beveiliging en detectie | Extra latentie, complex certificaatbeheer | TLS-offloading op dedicated hardware + uitzonderingsbeleid |
| Microservices i.p.v. modulaire monoliet | Onafhankelijk schalen en deployen | Operationele complexiteit, netwerkoverhead, kosten | Start met modulaire monoliet tenzij teamgrootte het rechtvaardigt |
| Agressieve caching (CDN / Redis) | Prestaties en lagere DB-belasting | Risico op verouderde data (stale data) en datalek bij foutieve cache-key | Korte TTL, strikte cache-isolatie per gebruiker/tenant |

## Aanpak en sjabloon

Voer een trade-off-analyse uit in een gestructureerde sessie van 90 tot 120 minuten met de architect, opdrachtgever, security officer en beheerlead. Leg de uitkomst vast in een kort overzicht en veranker de definitieve keuze in een Architecture Decision Record (ADR).

```text safe
Stappenplan lichtgewicht ATAM Trade-off-analyse
1. Verzamel top-5 kwaliteitsscenario's (QAS) en rangschik op bedrijfsprioriteit (H/M/L)
2. Presenteer de 2 of 3 reële architectuurvarianten (bijv. Optie A, B, C)
3. Identificeer per variant:
   - Sensitiviteitspunten (waar zit de bottleneck of gevoelige parameter?)
   - Trade-off-punten (welke winst gaat ten koste van welk ander doel?)
   - Risico's en non-risico's (wat is onzeker en vraagt om een PoC?)
4. Scoor de varianten per QAS met onderbouwing (+ / 0 / -) én TCO-indicatie (3 jaar)
5. Leg de aanbevolen keuze, de geaccepteerde nadelen en benodigde mitigaties vast in een ADR
```

## Voorbeeld

Een Nederlandse onderwijsinstelling ontwerpt een nieuw digitaal toetsplatform voor 4.000 gelijktijdige studenten. Het team weegt drie architectuurvarianten af op prestaties (p95 < 1,5 s), beveiliging (AVG + fraudepreventie), beschikbaarheid tijdens toetsweken en 3-jaars TCO.

```text output
Trade-off-analyse — Digitaal Toetsplatform (3-jaars horizon)

Variant A: On-premise 2-node cluster (bestaande datacenterruimte)
- Prestaties   : [0] Voldoende tot 2.500 studenten; bij piek 4.000 risico op CPU/IO-knelpunt
- Security     : [+] Volledige controle over netwerk en data binnen eigen firewall
- Beschikbaarh.: [-] Enkel datacenter; bij stroom/glasstoring valt volledige toetsweek uit
- 3-jaars TCO  : EUR 185.000 (hardware-upgrade + beheeruren)

Variant B: Cloud PaaS (EU-regio, multi-AZ) met autoscaling + WAF
- Prestaties   : [+] Schaling binnen 3 min naar 6.000 gebruikers; p95 < 0,8 s aangetoond
- Security     : [+] WAF, DDoS-bescherming, ISO 27001, DPIA vereist voor verwerker
- Beschikbaarh.: [+] Multi-AZ failover < 60 s; geen single-datacenter risico
- 3-jaars TCO  : EUR 142.000 (piekgebruik alleen 8 toetsweken per jaar, rest schaalt terug)

Trade-off-punt : Variant B geeft maximale piekprestaties en lagere kosten door elastisch
                 schalen, maar introduceert afhankelijkheid van publieke internetverbinding
                 en cloudleverancier (vendor lock-in).
Besluit (ADR)  : Keuze voor Variant B; risico internetuitval op campus gemitigeerd door
                 bestaande redundante SURFnet-uplinks en 15 min offline-buffer in toetsbrowser.
```

## Veelvoorkomende fouten

- **Gewogen puntentabellen manipuleren naar de voorkeursoptie**: willekeurige wegingsfactoren wekken schijnnauwkeurigheid; een heldere kwalitatieve uitleg van de trade-offs met harde kosten- en meetcijfers overtuigt veel beter.
- **Alleen initiële aanschafkosten (CAPEX) vergelijken**: zonder 3- tot 5-jaars TCO (inclusief beheeruren, licenties, back-up en uitfasering) lijkt een beheerintensieve oplossing onterecht goedkoop.
- **Een stropop-alternatief toevoegen**: twee onrealistische opties opnemen om één gewenste optie te laten winnen ondermijnt het vertrouwen van de stuurgroep en architectuurboard.
- **Onzekere trade-offs niet valideren met een Proof of Concept (PoC)**: als latentie of licentiekosten doorslaggevend zijn, meet ze dan eerst kleinschalig in plaats van te gokken.

## Controle achteraf

- Zijn de beoordeelde varianten getoetst aan vooraf geprioriteerde, meetbare kwaliteitsscenario's?
- Zijn niet alleen de voordelen, maar ook de bewust geaccepteerde nadelen (trade-offs) van de gekozen optie expliciet opgeschreven?
- Bevat de analyse een realistische meerjarige kostenvergelijking (TCO) inclusief beheer- en licentie-impact?
- Is het uiteindelijke besluit inclusief verworpen alternatieven vastgelegd in een ADR?
---
id: ontwerp-architectuurprincipes-opstellen-organisatie
title: Organisatiebrede architectuurprincipes formuleren (stelling, rationale, implicaties)
category: ontwerp
subcategory: Governance en advies
description: Praktische handleiding en sjabloon voor het schrijven van scherpe, toetsbare architectuurprincipes volgens de TOGAF-structuur met stelling, rationale en implicaties.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Governance, Beleid]
tags: [architectuurprincipes, togaf, stelling, rationale, implicaties, enterprise-architectuur, governance, kaders, besluitvorming]
wp: [P2-K1-W1, P2-K2-W1]
related: [ontwerp-project-start-architectuur-psa, architectuurreview-proces-ontwerpen, architectuur-besluitregistratie-adr, ontwerp-roadmap-meerjarenplan-it-landschap]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Architectuurprincipes zijn fundamentele, stabiele richtlijnen die richting geven aan alle IT-beslissingen in een organisatie. Zonder expliciete principes neemt elk project zijn eigen keuzes over cloud, integratie, maatwerk of beveiliging, met versnippering en stijgende beheerlast als gevolg. Goed geformuleerde principes versnellen besluitvorming bij aanbestedingen en ontwerpen, omdat fundamentele discussies niet bij elk project opnieuw gevoerd hoeven te worden.

## Ontwerpprincipes en afwegingen

Een principe is alleen waardevol als het **sturend** is: het moet iets uitsluiten. Een uitspraak als "IT moet veilig en gebruiksvriendelijk zijn" is een open deur — niemand is tegen, dus het helpt niet bij keuzes. Een scherp principe zoals "Standaard SaaS, tenzij aantoonbaar onmogelijk" of "Gegevens worden eenmalig vastgelegd bij de bron" dwingt concrete ontwerpkeuzes af en levert merkbare implicaties op voor budget en werkwijze.

| Kwaliteitscriterium | Zwak principe (vermijden) | Sterk principe (sturend) |
| --- | --- | --- |
| Begrijpelijk | "We passen enterprise-wide loose coupling toe" | "Systemen koppelen uitsluitend via gestandaardiseerde API's" |
| Toetsbaar | "We gaan verantwoord om met leveranciers" | "Geen maatwerkaanpassingen in de kern van standaardpakketten" |
| Onderscheidend | "Systemen moeten betrouwbaar zijn" | "Cloud-first: nieuwe voorzieningen landen op SaaS/PaaS, on-prem alleen bij uitzondering" |
| Compleet | Alleen een oneliner op een poster | Bevat naam, stelling, rationale (waarom) én concrete implicaties |
| Behapbaar | 45 losse principes in een dik boekwerk | Compacte set van 8 tot 15 kernprincipes per organisatie |

## Aanpak en sjabloon

Formuleer principes altijd samen met zowel business- als IT-vertegenwoordigers en laat ze formeel vaststellen door het managementteam of de CIO. Gebruik de beproefde vierdelige TOGAF-structuur zodat elk principe direct toepasbaar is in een PSA en tijdens architectuurreviews.

```text safe
Sjabloon Architectuurprincipe (TOGAF-structuur)
- Principe-ID & Naam : AP-XX — Korte, herkenbare titel (bijv. "SaaS, tenzij")
- Domein             : [Business | Data | Applicatie | Infrastructuur | Security]
- Stelling           : Korte, actieve regel die duidelijk maakt wat wel en niet de norm is
- Rationale          : Zakelijke en technische onderbouwing (waarom dit principe loont)
- Implicaties        : 3 tot 5 concrete gevolgen voor projecten, inkoop, kosten en beheer
- Uitzonderingen     : Onder welke voorwaarden mag tijdelijk worden afgeweken (waiver-route)?
- Eigenaar & Review  : Bestuurlijk eigenaar en jaarlijkse herijkingsdatum
```

## Voorbeeld

Een middelgrote Nederlandse zorgorganisatie (1.800 medewerkers) merkt dat het applicatielandschap is gegroeid naar 90 applicaties met tientallen kwetsbare maatwerkkoppelingen. De enterprise architect stelt een kernset van 10 principes op; hieronder staan twee uitgewerkte principes.

```text output
AP-03 — Standaard tenzij (Configureer, bouw geen maatwerk)
- Domein      : Applicatie
- Stelling    : Nieuwe bedrijfsfunctionaliteit wordt ingevuld met standaard SaaS- of
                pakketsoftware zonder maatwerkaanpassingen in de broncode.
- Rationale   : Maatwerk vertraagt updates, verhoogt beveiligingsrisico's en leidt tot hoge
                onderhoudskosten en leveranciersafhankelijkheid.
- Implicaties : 1) Werkprocessen worden waar mogelijk aangepast aan de marktstandaard.
                2) Aanbestedingen wegen uitbreidbaarheid via configuratie zwaarder dan maatwerk.
                3) Bij noodzakelijk maatwerk wordt dit als losse component buiten de kern gebouwd.
- Uitzondering: Alleen met schriftelijke waiver van de Architectuurboard en MT-goedkeuring.

AP-07 — Centrale identiteit en toegang (IAM)
- Domein      : Security
- Stelling    : Alle applicaties authenticeren medewerkers via het centrale Identity Provider-
                platform (Entra ID) met SSO en MFA; lokale gebruikersaccounts zijn verboden.
- Rationale   : Voorkomt spookaccounts bij uitdiensttreding, vermindert wachtwoordmoeheid en
                garandeert uniforme MFA-handhaving conform NEN 7510.
- Implicaties : 1) Applicaties zonder SAML 2.0 of OIDC vallen af tijdens de selectie.
                2) In-, door- en uitstroom verloopt geautomatiseerd vanuit het HR-systeem.
                3) Bestaande legacy-apps zonder SSO komen op de uitfaseringsroadmap.
```

## Veelvoorkomende fouten

- **Alleen de stelling opschrijven zonder implicaties**: juist de implicaties maken pijnlijk duidelijk wat het principe kost aan gedragsverandering, inkoopdiscipline of procesaanpassing — en voorkomen verrassingen achteraf.
- **Te veel principes vaststellen**: een lijst van meer dan 20 principes kan niemand onthouden en zorgt voor onderlinge tegenstrijdigheden tijdens ontwerpreviews.
- **Principes en technische standaarden door elkaar halen**: "TLS 1.3 gebruiken" is een veranderlijke technische standaard; "Alle datatransport wordt end-to-end versleuteld volgens actuele NCSC-richtlijnen" is het stabiele principe erachter.
- **Geen bestuurlijk mandaat organiseren**: principes die alleen door IT zijn bedacht zonder steun van directie of opdrachtgevers worden bij het eerste spoedproject terzijde geschoven.

## Controle achteraf

- Sluit elk principe aantoonbaar een ongewenste ontwerpkeuze uit (geen open deuren)?
- Zijn voor elk principe zowel de zakelijke rationale als de concrete implicaties voor projecten en beheer uitgewerkt?
- Is de totale set principes onderling consistent en beperkt tot een werkbare omvang (circa 8 tot 15)?
- Zijn de principes formeel bekrachtigd door het management en gekoppeld aan het PSA- en architectuurreviewproces?
---
id: ontwerp-impactanalyse-nieuwe-applicatie-infra
title: Infrastructuur-impactanalyse opstellen bij de introductie van een nieuwe bedrijfsapplicatie
category: ontwerp
subcategory: Infrastructuurontwerp
description: Gestructureerde aanpak en checklist om de impact van een nieuwe applicatie op netwerk, compute, storage, IAM, security, back-up en beheer vooraf in kaart te brengen.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Infrastructuur, Beheer]
tags: [impactanalyse, infrastructuur, nieuwe-applicatie, capaciteit, netwerk, security, iam, backup, beheerimpact]
wp: [P2-K1-W1, B1-K2-W1]
related: [ontwerp-systeemcontextdiagram-interfaces-matrix, non-functional-requirements-iso25010-kwaliteit, ontwerpreview-checklist-it, ontwerp-high-level-vs-low-level-design]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een bedrijfsafdeling een nieuwe applicatie aanschaft — on-premise, in de cloud of als SaaS — wordt vaak onderschat wat de gevolgen zijn voor de onderliggende infrastructuur en het beheerteam. Zonder voorafgaande infrastructuur-impactanalyse duiken tijdens de implementatie onverwachte kosten en vertragingen op: onvoldoende bandbreedte, ontbrekende firewallregels, extra back-upopslag, licentietekorten of onduidelijke 24/7-beheerlast. Een gestructureerde impactanalyse brengt alle technische en operationele effecten in beeld vóór de definitieve aankoop of projectstart.

## Ontwerpprincipes en afwegingen

Beoordeel een nieuwe applicatie nooit alleen op servercapaciteit (CPU/RAM), maar altijd over de **volledige infrastructuurketen**: werkplek, netwerk, identiteit, compute/storage, koppelingen, beveiliging, continuïteit en beheerorganisatie. Ook bij een "volledige SaaS-oplossing" blijft er vrijwel altijd lokale infrastructuurimpact over, zoals SSO-inrichting, DNS/SPF/DKIM voor uitgaande e-mail, browser- of endpointvereisten, bandbreedte en SIEM-logging.

| Impactdomein | Kritieke beoordelingsvragen | Vaak vergeten neveneffect |
| --- | --- | --- |
| Compute & Storage | Hoeveel vCPU, RAM, IOPS en jaarlijkse datagroei (OTAP)? | Non-productieomgevingen (O/T/A) verdubbelen vaak de benodigde capaciteit |
| Netwerk & Bandbreedte | Welke poorten, VLAN-zones, DNS-records en WAN-bandbreedte? | Piekverkeer op vestigingen of VPN-concentrators bij thuiswerkers |
| Identiteit & Werkplek | SSO (SAML/OIDC), MFA, SCIM-provisioning, browser/client-eisen? | Extra licentietier nodig bij leverancier voor SSO of SCIM |
| Security & Compliance | BIV-niveau, dataverblijf (EER), encryptie, auditlogs naar SIEM? | Leverancier levert geen standaard log-connector of vereist extra add-on |
| Continuïteit & Back-up | RTO/RPO, back-upretentie, immutable opslag, hersteltest? | SaaS-leveranciers bieden vaak beperkte retentie zonder klant-restore |
| Beheer & Support | Patchvensters, monitoring-alerts, 1e/2e-lijns servicedeskuren? | Geen kennis of bezetting bij servicedesk voor ondersteuning buiten kantooruren |

## Aanpak en sjabloon

Stuur het leveranciers-vragenformulier (technische specificaties) uit tijdens de selectiefase en verwerk de antwoorden samen met de domeinspecialisten (netwerk, werkplek, security, beheer) in een beknopt impactrapport.

```text safe
Sjabloon Infrastructuur-impactanalyse
1. Applicatieprofiel
   - Naam, leverancier, hostingmodel (SaaS/PaaS/IaaS/On-prem), aantal gebruikers (totaal/piek)
   - Geplande OTAP-omgevingen en verwachte levensduur (3-5 jaar)
2. Technische impact per domein (Laag / Midden / Hoog + toelichting)
   - Compute & Storage  : vCPU, RAM, schijfruimte jaar 1-3, IOPS, database-engine
   - Netwerk & Firewall : Benodigde zones, bandbreedte, externe endpoints, DNS/certificaten
   - IAM & Werkplek     : SSO/MFA-protocol, rollenmodel, clientsoftware/Intune-packaging
   - Integraties        : Aantal en type koppelingen (verwijzing naar ICD)
   - Security & Logging : Encryptie, SIEM-aansluiting, DPIA/pentest-behoefte
   - Back-up & DR       : RTO/RPO, retentie, extra back-upopslag (GB/TB)
3. Operationele & Financiële impact
   - Eenmalige inrichtingsuren (infra, security, werkplek) en licentie-/hardwarekosten
   - Structurele beheerlast (uren/maand) en eventuele SLA-aanpassingen
4. Randvoorwaarden & Advies
   - Go / Go-onder-voorwaarden / No-Go met concrete voorwaarden vóór contractondertekening
```

## Voorbeeld

Een Nederlandse productie-MKB-onderneming (350 medewerkers, 2 fabrieken) wil een nieuw Cloud-MES (Manufacturing Execution System) aanschaffen met een lokale edge-gateway op de fabrieksvloer. De infrastructuurarchitect voert vóór de contractondertekening een impactanalyse uit.

```text output
Infrastructuur-impactanalyse — Cloud-MES (Fabriek Noord & Zuid)
Advies: GO ONDER VOORWAARDEN

Samenvatting impact per domein:
- Compute/Edge  [Midden]: 2x redundante edge-VM per fabriek (4 vCPU, 16 GB RAM, 200 GB SSD);
                          past binnen huidige VMware-cluster, geen nieuwe host nodig
- Netwerk/OT    [Hoog]  : Koppeling tussen OT-machine-VLAN en Cloud-MES vereist nieuwe
                          DMZ-tussenzone (Purdue-niveau 3.5); 4G/5G-fallback per fabriek nodig
                          omdat productielijn stilvalt na 30 min zonder cloudverbinding
- IAM/Werkplek  [Laag]  : Entra ID SAML 2.0 (inbegrepen in Enterprise-plan); 40 tablets op
                          werkvloer uitrollen via Intune in kioskmodus
- Security/Log  [Hoog]  : Leverancier vroeg om uitgaande RDP/TeamViewer -> AFGEWEZEN;
                          vervangen door beheerde bastiontoegang met MFA en sessielogging
- Back-up/DR    [Midden]: Edge-VM dagelijks geback-upt (RTO 1 uur); SaaS-export wekelijks naar
                          eigen Azure Blob Storage (immutable, 1 jaar retentie)
- Beheer & TCO  [Midden]: Eenmalig 95 uur infra-inrichting + EUR 6.400 voor 5G-routers/tablets;
                          structureel +8 uur/maand beheer en 24/7 storingsafspraak met leverancier
```

## Veelvoorkomende fouten

- **De impactanalyse pas starten na ondertekening van het contract**: als dure vereisten (zoals een aparte SSO-licentie of extra WAN-redundantie) pas later blijken, is er geen onderhandelingsruimte of budget meer.
- **Alleen productie doorrekenen en O/T/A vergeten**: een realistische acceptatieomgeving vraagt om aparte compute, storage, certificaten en koppelvlakken.
- **SaaS gelijkstellen aan "nul infrastructuurimpact"**: ook SaaS raakt identiteit, werkplekbeheer, e-mailauthenticatie, netwerkbandbreedte, back-upexitstrategie en servicedeskprocessen.
- **Geen exit- en retentie-impact meenemen**: zonder vooraf te toetsen hoe data wordt geëxporteerd bij contractbeëindiging ontstaat kostbare vendor lock-in.

## Controle achteraf

- Zijn alle zes domeinen (compute/storage, netwerk, IAM/werkplek, security, continuïteit en beheer) aantoonbaar getoetst?
- Zijn zowel de eenmalige implementatiekosten als de structurele jaarlijkse beheer- en infrastructuurkosten opgenomen in de businesscase?
- Zijn alle voorwaarden voor "Go onder voorwaarden" overgedragen aan inkoop en projectmanagement vóór contracttekening?
- Heeft de beheerorganisatie bevestigd dat de extra beheerlast en benodigde kennis binnen de beschikbare capaciteit passen?
---
id: ontwerp-roadmap-meerjarenplan-it-landschap
title: Meerjaren-IT-roadmap ontwerpen: horizon 1-2-3, afhankelijkheden en budgetlijnen
category: ontwerp
subcategory: Governance en advies
description: Methode en sjabloon voor het ontwerpen van een realistische meerjaren-IT-roadmap met horizonindeling, ketenafhankelijkheden, capaciteitsgrenzen en budgetlijnen.
kind: reference
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, Governance, Strategie]
tags: [roadmap, meerjarenplan, horizon, it-strategie, afhankelijkheden, budgetlijnen, portfolio, vernieuwing, doelarchitectuur]
wp: [P2-K2-W1, P2-K1-W2]
related: [ontwerp-architectuurprincipes-opstellen-organisatie, ontwerp-technisch-advies-alternatieven-afwegen, adviesrapport-technisch-keuzedocument-schrijven, ontwerp-ontwerpbesluit-escalatie-stuurgroep]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een doelarchitectuur beschrijft waar de organisatie over drie tot vijf jaar wil staan, maar zonder een realistische **meerjaren-IT-roadmap** blijft dat een papieren droom. De roadmap vertaalt strategische doelen, end-of-life-risico's en wetgeving (zoals NIS2 of BIO) naar een logisch geordende reeks bouwblokken en projecten over tijd. Zo krijgt de directie grip op investeringspieken (CAPEX/OPEX), ketenafhankelijkheden en de beschikbare veranderkracht van de organisatie.

## Ontwerpprincipes en afwegingen

Werk bij een meerjarenroadmap met het **drie-horizonnenmodel**: hoe dichterbij de horizon, hoe concreter de planning, budgetraming en bemensing. Voorkom het schijnzeker plannen van kwartaaltaken in jaar 3; leg daar juist de richting, mijlpalen en strategische keuzemomenten vast. Breng bovendien altijd het **kritieke pad** in beeld: een dataplatform bouwen heeft weinig zin voordat bronsystemen en identiteitsbeheer op orde zijn.

| Horizon | Tijdvak | Focus en karakter | Detailniveau & Budgetzekerheid |
| --- | --- | --- | --- |
| Horizon 1 — Fundament & Continuïteit | 0 tot 12 maanden | End-of-life vervanging, acute security/compliance, basis op orde | Hoog detail (kwartalen); vastgesteld budget (+/- 10%) |
| Horizon 2 — Transformatie & Integratie | 12 tot 24 maanden | Cloudmigratie, kernsystemen vernieuwen, API-integratielaag | Middelgroot detail (halfjaren); begrote raming (+/- 25%) |
| Horizon 3 — Innovatie & Optimalisatie | 24 tot 36+ maanden | Datagedreven werken, AI-automatisering, verdere consolidatie | Globaal op themaniveau (jaren); indicatieve bandbreedte (+/- 40%) |

## Aanpak en sjabloon

Inventariseer eerst de **verplichte drivers** (contractafloop, hardware/OS end-of-life, wettelijke deadlines) en de **strategische ambities** van de business. Plaats de initiatieven in de drie horizonnen, teken harde afhankelijkheden tussen initiatieven en toets elk kwartaal op zowel budgetplafond als beschikbare interne sleutelmedewerkers.

```text safe
Sjabloon Meerjaren-IT-roadmap (3 jaar)
1. Strategische uitgangspunten & Drivers
   - Bedrijfsdoelen, compliance-deadlines (AVG/NIS2/BIO/NEN 7510), EoL-kalender
2. Overzicht per Horizon (H1 / H2 / H3)
   - Initiatief-ID & Naam
   - Type: [Run/Compliance | Modernisering | Innovatie]
   - Afhankelijkheden: "Vereist afronding van [ID]" / "Ontsluit [ID]"
   - Globale impact op teamcapaciteit (Intern FTE / Extern)
3. Financiële Meerjarenlijn (CAPEX vs OPEX)
   - Eenmalige projectinvesteringen per jaar
   - Verschuiving structurele exploitatiekosten (oude licenties uit, nieuwe SaaS/cloud in)
4. Beslismomenten & Herijking
   - Halfjaarlijkse review van H1/H2 en doorrollen van H3 naar H2 bij begrotingscyclus
```

## Voorbeeld

Een Nederlandse gemeente (45.000 inwoners) stelt een 3-jaren-IT-roadmap op om legacy-servers uit te faseren, te voldoen aan de BIO/NIS2-aanscherpingen en over te stappen op een modern koppelingslandschap.

```text output
Meerjaren-IT-roadmap Gemeente (2026 - 2028)

HORIZON 1 (2026 — Fundament & Risicoreductie) | Budget: EUR 420k eenmalig
- RM-01 [Q1-Q2] Vernieuwing IAM + verplichte MFA/FIDO2 voor beheerders (NIS2-plicht)
- RM-02 [Q2-Q3] Vervanging EoL netwerk-core & VLAN-segmentatie (afhankelijk van: geen)
- RM-03 [Q3-Q4] Uitfasering Windows Server 2016 + uitbreiding immutable back-up

HORIZON 2 (2027 — Modernisering & Koppelen)   | Budget: EUR 580k eenmalig
- RM-04 [H1]    Inrichting centrale API-gateway (vereist: RM-01 IAM & RM-02 Netwerk)
- RM-05 [H1-H2] Migratie Zaaksysteem naar SaaS + ZGW-koppelingen (vereist: RM-04)
- RM-06 [H2]    Ontmanteling lokaal SAN-cluster 1 (besparing OPEX: -EUR 45k/jr vanaf 2028)

HORIZON 3 (2028 — Optimalisatie & Data)       | Budget: EUR 310k indicatief
- RM-07 [2028]  Centraal dataplatform & managementrapportages (vereist: RM-04 & RM-05)
- RM-08 [2028]  Automatisering burgerdienstverlening & selfservice-portaal

Capaciteitsgrens: Maximaal 2 grote infra-/applicatieprojecten gelijktijdig actief om
overbelasting van team Infrastructuur (6 FTE) en Informatieveiligheid (2 FTE) te voorkomen.
```

## Veelvoorkomende fouten

- **De roadmap vullen zonder rekening te houden met de veranderkracht van de organisatie**: op papier passen acht projecten in één jaar, maar dezelfde twee senior engineers en functioneel beheerders zijn de bottleneck waardoor alles vertraagt.
- **Uitfasering (decommissioning) vergeten op de tijdlijn**: nieuwe cloud- en SaaS-oplossingen worden ingepland, maar zonder expliciet uitfaseringsmoment blijven oude servers en licenties jarenlang dubbele OPEX kosten.
- **De roadmap als statisch beleidsstuk behandelen**: een roadmap die niet halfjaarlijks wordt geactualiseerd aan de hand van realisatie, budget en nieuwe wetgeving verliest binnen een jaar zijn waarde.
- **Alleen IT-projecten opnemen zonder zakelijke mijlpalen**: bestuurders herkennen de waarde pas wanneer technische bouwblokken (zoals IAM of netwerksegmentatie) gekoppeld zijn aan concrete bedrijfsbaten of risicoreductie.

## Controle achteraf

- Zijn alle bekende end-of-life-data, contractverlengingen en wettelijke deadlines zichtbaar verwerkt in Horizon 1 en 2?
- Zijn de onderlinge ketenafhankelijkheden tussen initiatieven logisch geordend (fundament vóór applicatie en innovatie)?
- Sluit de budgetlijn aan op de jaarlijkse begrotingscyclus, inclusief zowel eenmalige projectkosten (CAPEX) als verschuivende exploitatiekosten (OPEX)?
- Is de roadmap getoetst op haalbare inzet van interne sleutelrollen en formeel besproken met directie en portfoliomanagement?
---
id: ontwerp-ontwerpbesluit-escalatie-stuurgroep
title: Beslisnotitie voor de stuurgroep schrijven bij scope-, budget- of risicoverschuivingen
category: ontwerp
subcategory: Governance en advies
description: Praktische structuur en sjabloon voor een beknopte beslisnotitie waarmee architecten en projectleiders ontwerpafwijkingen, budget- of risicokeuzes helder escaleren naar de stuurgroep.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Governance, Advies]
tags: [beslisnotitie, stuurgroep, escalatie, ontwerpbesluit, scope, budget, risico, besluitvorming, mandaat]
wp: [P2-K2-W1, P2-K1-W2]
related: [adviesrapport-technisch-keuzedocument-schrijven, architectuur-besluitregistratie-adr, ontwerp-projectdocumentatie-pid-ontwerp-test-overdracht, ontwerp-trade-off-analyse-architectuurkeuzes]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Tijdens een IT-project ontstaan vrijwel altijd situaties die buiten het mandaat van de architect of projectleider vallen: een leverancier kan niet voldoen aan een beveiligingseis, de gewenste beschikbaarheid blijkt twee keer zo duur, of een koppeling loopt acht weken uit. Als je zulke kwesties te lang zelf probeert op te lossen of vaag aankaart in een voortgangsrapportage, verlies je kostbare tijd en draagvlak. Een scherpe **beslisnotitie** legt het dilemma op één à twee pagina's voor aan de stuurgroep, inclusief concrete scenario's en een duidelijk advies, zodat er direct een gedragen besluit valt.

## Ontwerpprincipes en afwegingen

Bestuurders in een stuurgroep lezen geen diepgravende technische analyses; zij sturen op **scope, tijd, geld, risico en strategische doelen**. Pas daarom het *piramideprincipe* toe: start bovenaan met de exacte beslisvraag en het geadviseerde scenario, en geef daarna pas de feitelijke aanleiding en vergelijking van opties. Presenteer altijd een afgebakende keuze (bij voorkeur twee of drie reële scenario's) en benoem expliciet wat er gebeurt als er *niet* tijdig wordt besloten (het "niets-doen"-scenario).

| Escalatie-aanleiding | Typische drempel voor stuurgroep | Kernvraag voor de beslisnotitie |
| --- | --- | --- |
| Budgetoverschrijding | Afwijking > 10% van projectbudget of > vastgesteld mandaat | Extra budget vrijmaken of scope/kwaliteit terugbrengen? |
| Tijdsvertraging | Uitloop op kritieke pad die go-live of wettelijke deadline raakt | Go-live verschuiven, gefaseerd live gaan of extra capaciteit inhuren? |
| Scope- of architectuurafwijking | Afwijking op vastgestelde PSA, principe of BIV-norm | Tijdelijke waiver + compensatiemaatregel accepteren of herontwerpen? |
| Onacceptabel restrisico | Hoog security- of continuïteitsrisico zonder akkoord CISO | Risico formeel accepteren op bestuursniveau of livegang uitstellen? |

## Aanpak en sjabloon

Stem een concept-beslisnotitie altijd vooraf kort af met de opdrachtgever, CISO (bij security-impact) en financieel adviseur, zodat er tijdens de stuurgroepvergadering geen verrassingen ontstaan over de cijfers. Beperk het document strikt tot maximaal 2 pagina's.

```text safe
Sjabloon Beslisnotitie Stuurgroep (max. 2 pagina's)
1. Metagegevens
   - Project, datum, indiener, uiterste beslisdatum (deadline vóór vertraging)
2. Gevraagd Besluit & Advies (max. 5 regels)
   - "De stuurgroep wordt gevraagd te kiezen tussen Scenario A, B of C.
      Het projectteam en de architect adviseren Scenario [X]."
3. Aanleiding & Dilemma (feitelijk, zonder vakjargon)
   - Wat is er vastgesteld? Welke kaders (scope/budget/tijd/risico) botsen?
4. Vergelijking van Scenario's (tabel)
   - Scenario A / B / C (inclusief effect op Tijd, Geld, Scope en Restrisico)
   - Expliciet: gevolg bij uitstel van besluitvorming na [datum]
5. Vervolgstappen na besluit
   - Directe acties, aanpassing projectplan/ADR en communicatie naar stakeholders
```

## Voorbeeld

Tijdens de implementatie van een nieuw klantportaal bij een Nederlandse woningcorporatie (18.000 woningen) blijkt bij de voorbereidende pentest dat de legacy-koppeling met het verhuursysteem geen moderne OAuth 2.0 ondersteunt, maar alleen basisauthenticatie over een vaste IP-tunnel. De CISO geeft geen akkoord voor livegang zonder oplossing. De architect en projectleider dienen een beslisnotitie in bij de stuurgroep.

```text output
BESLISNOTITIE STUURGROEP — Koppeling Klantportaal & Verhuursysteem
Datum: 18 november | Uiterste beslisdatum: 25 november | Indiener: Projectleider & Architect

GEVRAAGD BESLUIT & ADVIES
De stuurgroep wordt gevraagd te kiezen tussen Scenario A, B of C voor de beveiliging van
koppeling IF-02. Architect, CISO en projectleider adviseren unaniem SCENARIO B.

AANLEIDING
Het huidige verhuursysteem ondersteunt pas vanaf Q3 volgend jaar OAuth 2.0. De geplande
livegang van het klantportaal op 15 januari mag volgens het vastgestelde PSA-securitykader
niet plaatsvinden met een enkelvoudige wachtwoordkoppeling.

SCENARIOVERGELIJKING
- Scenario A: Livegang uitstellen tot Q3 (wachten op OAuth-release leverancier)
  Tijd: +7 maanden | Kosten: +EUR 28.000 (projectdoorloop) | Risico: Laag | Baten: Vertraagd
- Scenario B: Tussenoplossing via API-gateway met mTLS + IP-allowlist + tijdelijke waiver (ADVIES)
  Tijd: +2 weken   | Kosten: +EUR 9.500 (inrichting + hertest) | Risico: Laag-Midden (CISO akkoord)
- Scenario C: Live gaan zoals gebouwd met basisauthenticatie
  Tijd: 0 weken    | Kosten: EUR 0 | Risico: HOOG (niet compliant met AVG/PSA; CISO-veto)

GEVOLG BIJ GEEN BESLUIT VÓÓR 25 NOVEMBER
De gereserveerde inhuurcapaciteit voor de pentest-hertest vervalt, waardoor livegang
automatisch minimaal 6 weken opschuift.
```

## Veelvoorkomende fouten

- **Een probleem presenteren zonder oplossingsrichtingen en voorkeursadvies**: een stuurgroep wil kunnen kiezen uit doordachte scenario's, niet tijdens de vergadering zelf een technisch ontwerp bedenken.
- **Te veel technisch jargon gebruiken**: termen als "mTLS-handshake", "reverse proxy cipher suite" of "deadlock" moeten worden vertaald naar impact op veiligheid, beschikbaarheid, kosten en planning.
- **Te laat escaleren**: pas melden dat een deadline niet wordt gehaald wanneer de datum al bijna voorbij is, ontneemt de stuurgroep alle reële keuzeruimte.
- **Het genomen besluit niet formeel vastleggen**: zonder notulenverwijzing en bijbehorende ADR ontstaat maanden later discussie over wie akkoord heeft gegeven op de extra kosten of het restrisico.

## Controle achteraf

- Staat de concrete beslisvraag inclusief voorkeursadvies direct bovenaan op pagina 1?
- Zijn alle reële scenario's eerlijk vergeleken op tijd, geld, scope en restrisico (inclusief de deadline waarop besloten moet zijn)?
- Zijn de cijfers en risico-inschattingen vooraf afgestemd met de relevante adviseurs (CISO, finance, beheer)?
- Is het uiteindelijke stuurgroepbesluit vastgelegd in de besluitenlijst én verwerkt in een ADR of projectwijzigingsverzoek (RFC)?
