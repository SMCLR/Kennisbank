---
id: ontwerp-privacy-dataminimalisatie-logging-retentie
title: Privacy by design, dataminimalisatie, logging en retentie
category: ontwerp
subcategory: Governance en advies
description: Ontwerpprincipes voor AVG-conforme dataminimalisatie, veilige logging en bewaartermijnen in IT-infrastructuren.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [AVG, Privacy, Logging, SIEM]
tags: [privacy, dataminimalisatie, logging, retentie, avg, gdpr, bewaartermijn, pseudonimisering, retention, privacy-by-design, auditlog]
wp: [P2-K1-W1, P2-K2-W1]
related: [avg-gdpr-privacy-voor-it-beheer, technische-risicoanalyse, ontwerp-technisch-advies-alternatieven-afwegen, ontwerp-cmdb-relatiemodel-impactanalyse]
status: general
errorcodes: []
source: IT-beheer- en privacyrichtlijnen (BiSL/ASL/ITIL/AVG) | https://www.autoriteitpersoonsgegevens.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In een IT-ontwerp moet privacy vanaf het begin worden ingebouwd (*privacy by design*) en als standaardinstelling actief zijn (*privacy by default*). Logbestanden zijn onmisbaar voor beveiliging en storingsanalyse, maar bevatten vaak persoonsgegevens zoals IP-adressen, gebruikersnamen en sessie-ID's. Met dataminimalisatie en een vastgelegd retentiebeleid verzamel je alleen wat technisch noodzakelijk is en verwijder je gegevens tijdig.

## Kernprincipes voor dataminimalisatie en retentie

Onder de AVG mogen persoonsgegevens alleen worden verwerkt voor een welbepaald doel, met zo min mogelijk velden en niet langer dan noodzakelijk. Voor technische logging geldt meestal het gerechtvaardigd belang (informatiebeveiliging en continuïteit), maar dat betekent niet dat onbeperkt alles mag worden opgeslagen.

| Logcategorie | Wel opnemen | Niet opnemen | Richtlijn retentie | Beveiligingsmaatregel |
| :--- | :--- | :--- | :--- | :--- |
| Authenticatie- en IAM-logs | Tijdstip, account-ID, bron-IP, uitkomst, MFA-status | Wachtwoorden, tokens, herstelcodes | 90 tot 180 dagen | Alleen-lezen SIEM, RBAC voor security |
| Firewall- en netwerklogs | Tijdstip, bron/doel-IP, poort, protocol, actie | Volledige payload of onversleutelde inhoud | 30 tot 90 dagen | Geautomatiseerde rotatie en compressie |
| Applicatie- en foutlogs | Foutcode, module, correlatie-ID, tijdstip | BSN, medische data, vrije invoervelden | 14 tot 30 dagen | Maskering van gevoelige velden in logger |
| Audit- en beheerlogs | Beheerder-ID, gewijzigd object, actie, tijdstip | Overbodige gebruikersprofielen | 1 tot 2 jaar | Integriteitscontrole (append-only / WORM) |
| Back-ups met persoonsgegevens | Herstelpunten volgens RPO/RTO | Losse ongecodeerde exports op shares | 30 tot 90 dagen | Versleuteling at-rest en automatische purge |

## Retentie- en loggingsjabloon

Gebruik onderstaand sjabloon in een Technisch Ontwerp (TO) of privacyparagraaf om per logbron de AVG-eisen vast te leggen.

```text safe
PRIVACY- EN RETENTIEONTWERP
Systeem / dienst       : [naam applicatie of infrastructuurcomponent]
Verantwoordelijke      : [proceseigenaar / systeembeheerder]
Doel van verwerking    : [bijv. incidentdetectie, foutanalyse, audittrail]
Grondslag AVG          : [bijv. gerechtvaardigd belang - beveiliging]

DATAMINIMALISATIE
- Toegestane velden    : [timestamp, user_id, source_ip, event_code, result]
- Uitgesloten velden   : [wachtwoorden, sessietokens, BSN, vrije tekstvelden]
- Pseudonimisering     : [bijv. hashed user_id in debuglogs; koppeltabel beperkt]

RETENTIE EN OPSCHONING
- Hot storage (SIEM)   : [bijv. 30 dagen direct doorzoekbaar]
- Cold archive         : [bijv. 150 dagen versleuteld archief]
- Totale bewaartermijn : [bijv. 180 dagen]
- Verwijdermethode     : [geautomatiseerde lifecycle policy, dagelijkse job]

TOEGANGSBEHEER
- Leesrechten          : [alleen rol Security-Analyst en Beheer-L2 via PIM]
- Logging van inzage   : [ja, elke query op auditlogs wordt gelogd]
```

## Voorbeeld

Hieronder staat een uitgewerkte beslissingstabel voor een MKB-omgeving met een Microsoft 365-tenant, on-premises firewall en interne webapplicatie.

```text output
RETENTIEPLAN OMGEVING: BEDRIJF-NL (CONTROLE Q4)

1. Identity Provider (Entra ID Sign-in & Audit logs)
   - Velden     : UTC-tijd, UPN, client-IP, app-ID, Conditional Access status
   - Gefilterd  : Geen cookies, geen bearer tokens
   - Bewaring   : 30 dagen in portal + 150 dagen in Log Analytics (totaal 180 dgn)
   - Opschoning : Automatische retentie-instelling op tabelniveau (180 dagen)

2. Perimeter Firewall (FortiGate traffic & IPS)
   - Velden     : Tijd, src-IP, dst-IP, poort, policy-ID, actie
   - Gefilterd  : Geen packet capture buiten goedgekeurd incidentticket
   - Bewaring   : 60 dagen op centrale syslog-server
   - Opschoning : Dagelijkse logrotate + automatische verwijdering ouder dan 60 dgn

3. Interne Klantportaal-applicatie (Web + API)
   - Velden     : Tijd, correlatie-ID, HTTP-status, endpoint, foutcode
   - Gefilterd  : Request body en e-mailadressen gemaskeerd via logging-middleware
   - Bewaring   : 14 dagen debug-niveau op test, 30 dagen warning/error op productie
   - Opschoning : Lifecycle rule op opslagaccount na 30 dagen
```

## Veelvoorkomende fouten

- **Debug-logging op productie laten aanstaan**: hierdoor lekken volledige HTTP-bodies, wachtwoorden of klantgegevens in platte tekst naar logbestanden.
- **Geen einddatum op archieven en back-ups**: logbestanden op de server worden opgeschoond, maar oude back-ups en exportbestanden blijven jarenlang onbeheerd staan.
- **Brede leesrechten op logmappen**: alle beheerders of ontwikkelaars kunnen rechtstreeks in productielogs kijken zonder functiescheiding of inzage-audit.
- **Persoonsgegevens zonder noodzaak in bestandsnamen of URL-parameters**: URL's met e-mailadressen of klantnummers komen automatisch in proxy- en webserverlogs terecht.

## Controle achteraf

- Controleer met een steekproef in de actuele logregels of geen wachtwoorden, tokens of overbodige persoonsgegevens worden weggeschreven.
- Verifieer dat de automatische opschoonjob (logrotate, SIEM-retentie of lifecycle policy) aantoonbaar bestanden ouder dan de norm verwijdert.
- Controleer of de toegang tot logarchieven beperkt is tot geautoriseerde rollen volgens het *least privilege*-principe.
- Leg de afgesproken bewaartermijnen en uitzonderingen vast in het verwerkingsregister en het beheerplan.
---
id: ontwerp-leveranciersselectie-rfi-rfp-wegingsmatrix
title: Leveranciersselectie met RFI, RFP en wegingsmatrix
category: ontwerp
subcategory: Governance en advies
description: Gestructureerd leveranciers en IT-oplossingen vergelijken via RFI, RFP, knock-outcriteria en een gewogen beslissingsmatrix.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Inkoop, Governance, Ontwerp, SLA]
tags: [leveranciersselectie, rfi, rfp, rfq, wegingsmatrix, aanbesteding, vendor-selection, scoring-matrix, knock-outcriteria, tco, offerte]
wp: [P2-K1-W1, B1-K2-W2]
related: [requirements-verzamelen, tco-kostenraming-hardware-cloud-advies, ontwerp-technisch-advies-alternatieven-afwegen, technische-risicoanalyse]
status: general
errorcodes: []
source: IT-beheer- en privacyrichtlijnen (BiSL/ASL/ITIL/AVG) | https://www.autoriteitpersoonsgegevens.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij de aanschaf van hardware, cloud-diensten of managed services voorkomt een gestructureerde leveranciersselectie dat een keuze wordt gemaakt op onderbuikgevoel of uitsluitend op de laagste aanschafprijs. Door eerst de markt te verkennen (RFI), daarna gerichte voorstellen op te vragen (RFP) en alle aanbieders langs dezelfde knock-outcriteria en wegingsmatrix te leggen, ontstaat een transparant en verdedigbaar gunningsadvies.

## Fasen van RFI naar RFP en gunning

Elke fase vernauwt de selectie van een brede longlist naar één onderbouwde voorkeursleverancier.

| Fase | Betekenis | Doel | Concrete opbrengst |
| :--- | :--- | :--- | :--- |
| RFI | Request for Information | Markt verkennen en mogelijkheden inventariseren | Longlist van 5 tot 8 leveranciers en realistische eisen |
| RFP | Request for Proposal | Inhoudelijke, technische en financiële aanbiedingen vergelijken | Shortlist van 2 tot 3 leveranciers met gescoorde voorstellen |
| RFQ | Request for Quotation | Prijsopgave vragen bij volledig vaststaande specificaties | Definitieve prijzen en licentiestructuur (TCO) |
| PoC | Proof of Concept | Kritieke werking toetsen in een representatieve testopstelling | Praktijkbewijs voor prestaties, integratie en beheer |

## Wegingsmatrix-sjabloon

Bepaal de knock-outcriteria en gewichten *voordat* de offertes binnenkomen, zodat de beoordeling objectief blijft. De som van alle weegfactoren is altijd exact 100%.

```text safe
LEVERANCIERSSELECTIE - WEGINGSMATRIX
Traject             : [bijv. Selectie Managed Backup-as-a-Service]
Beoordelingsteam    : [IT-beheer, Security, Inkoop, Proceseigenaar]
Scoringschaal       : 1 = onvoldoende, 2 = matig, 3 = voldoende, 4 = goed, 5 = uitstekend

STAP 1: KNOCK-OUTCRITERIA (JA / NEE - bij NEE directe uitsluiting)
- KO-1 : Opslag uitsluitend binnen EU/EER + geldige verwerkersovereenkomst
- KO-2 : Aantoonbare ISO 27001- of SOC 2 Type II-certificering
- KO-3 : Ondersteuning voor immutable back-ups (ransomware-bescherming)

STAP 2: GEWOGEN BEOORDELINGSCRITERIA (Totaal = 100%)
Criterium                         | Gewicht | Score (1-5) | Gewogen (G x S / 100)
----------------------------------|---------|-------------|----------------------
1. Technische fit & integratie    |   30%   |    [1-5]    | [berekening]
2. Security & compliance          |   25%   |    [1-5]    | [berekening]
3. TCO over 3 jaar (incl. exit)   |   25%   |    [1-5]    | [berekening]
4. SLA, support & responstijden   |   15%   |    [1-5]    | [berekening]
5. Referenties & implementatieplan|    5%   |    [1-5]    | [berekening]
----------------------------------|---------|-------------|----------------------
TOTAALSCORE (maximaal 5,00)       |  100%   |             | [som]
```

## Voorbeeld

Drie aanbieders (Vendor A, B en C) zijn beoordeeld op een RFP voor een centrale back-upoplossing. Alle drie voldeden aan de knock-outcriteria (EU-opslag, ISO 27001, immutability).

```text output
UITKOMST WEGINGSMATRIX: MANAGED BACKUP (3-JAARS CONTRACT)

Criterium                    Gewicht | Vendor A      | Vendor B      | Vendor C
-------------------------------------|---------------|---------------|--------------
1. Technische fit (M365/VM)    30%   | 4 -> 1,20     | 5 -> 1,50     | 3 -> 0,90
2. Security & compliance       25%   | 4 -> 1,00     | 5 -> 1,25     | 4 -> 1,00
3. TCO 3 jaar (incl. egress)   25%   | 5 -> 1,25     | 3 -> 0,75     | 4 -> 1,00
4. SLA & NL-support (24/7)     15%   | 3 -> 0,45     | 4 -> 0,60     | 3 -> 0,45
5. Implementatie & exit-plan    5%   | 3 -> 0,15     | 4 -> 0,20     | 2 -> 0,10
-------------------------------------|---------------|---------------|--------------
EINDSCORE (max 5,00)          100%   | 4,05          | 4,30          | 3,45

Conclusie:
- Vendor B scoort het hoogst (4,30) dankzij sterkere technische integratie en
  aantoonbaar snellere hersteltijden (RTO), ondanks een 12% hogere jaarprijs.
- Vervolgstap: 14-daagse Proof of Concept met Vendor B op een test-restore
  voordat definitieve gunning plaatsvindt.
```

## Veelvoorkomende fouten

- **Gewichten achteraf aanpassen**: weegfactoren wijzigen nadat offertes zijn gelezen ondermijnt de objectiviteit en leidt tot discussie bij inkoop of management.
- **Alleen licentie- of aanschafprijs vergelijken**: verborgen kosten zoals implementatie, dataverkeer (egress), training, supporturen en exit-kosten ontbreken dan in de TCO.
- **Vage eisen in de RFP**: een eis als "hoge beschikbaarheid" levert onvergelijkbare antwoorden op; specificeer meetbare waarden zoals 99,9% uptime en een RTO van maximaal 4 uur.
- **Geen exit-strategie opnemen**: zonder afspraken over data-export en overdracht ontstaat *vendor lock-in* bij contractbeëindiging.

## Controle achteraf

- Controleer of de som van alle gewichten exact 100% bedraagt en elke score schriftelijk is onderbouwd met bewijs uit de offerte of demo.
- Verifieer dat alle knock-outcriteria met documentatie (certificaten, verwerkersovereenkomst, SLA-bijlage) zijn aangetoond en niet alleen mondeling zijn toegezegd.
- Laat minimaal twee beoordelaars onafhankelijk scoren en bespreek afwijkingen van meer dan één punt voordat de eindscore wordt vastgesteld.
- Archiveer de RFI/RFP-documenten, vragenrondes (nota van inlichtingen) en definitieve matrix in het projectdossier.
---
id: ontwerp-technisch-advies-alternatieven-afwegen
title: Technisch advies opstellen en alternatieven afwegen
category: ontwerp
subcategory: Governance en advies
description: Methode om technische alternatieven objectief te vergelijken en onderbouwd te presenteren in een adviesrapport.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Advies, Architectuur, Governance, Ontwerp]
tags: [technisch-advies, alternatieven, afweging, adviesrapport, beslisdocument, scenarioanalyse, trade-off, moscw, tco, decision-record]
wp: [P2-K1-W1, B1-K2-W2, P2-K2-W1]
related: [requirements-verzamelen, tco-kostenraming-hardware-cloud-advies, technische-risicoanalyse, ontwerp-leveranciersselectie-rfi-rfp-wegingsmatrix]
status: general
errorcodes: []
source: IT-beheer- en privacyrichtlijnen (BiSL/ASL/ITIL/AVG) | https://www.autoriteitpersoonsgegevens.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een goed technisch advies presenteert nooit maar één oplossing als voldongen feit. Opdrachtgevers en managers willen begrijpen welk probleem wordt opgelost, welke realistische alternatieven zijn onderzocht (inclusief het nulscenario), wat de kosten en risico's per optie zijn en waarom één voorkeursscenario het beste aansluit op de bedrijfsdoelen.

## Opbouw van een onderbouwd technisch advies

Een beslisrijp advies weegt ten minste drie duidelijke opties af langs vaste dimensies. Het nulscenario (niets veranderen) dient als referentiepunt om de urgentie en kosten van stilstand zichtbaar te maken.

| Afwegingsdimensie | Kernvraag | Concrete indicatoren |
| :--- | :--- | :--- |
| Functionele dekking | In hoeverre voldoet de optie aan de eisen? | Percentage *Must-have* en *Should-have* (MoSCoW) |
| Financiële impact (TCO) | Wat kost de oplossing over 3 tot 5 jaar? | CAPEX, OPEX, migratiekosten, licenties, beheeruren |
| Beheerbaarheid & kennis | Kan het eigen team dit duurzaam beheren? | Benodigde FTE, leercurve, automatisering, afhankelijkheid |
| Security & compliance | Voldoet de optie aan AVG en beveiligingseisen? | Datasoevereiniteit, encryptie, IAM, auditbaarheid |
| Continuïteit & schaalbaarheid | Groeit de oplossing mee en herstelt zij snel? | Beschikbaarheid, RTO/RPO, piekbelasting, exit-mogelijkheid |

## Advies- en afwegingssjabloon

Gebruik deze structuur voor een beknopt adviesrapport of Architecture Decision Record (ADR) richting opdrachtgever of Change Advisory Board (CAB).

```text safe
TECHNISCH ADVIESDOCUMENT
Onderwerp            : [bijv. Vernieuwing verouderd file- en applicatieplatform]
Opdrachtgever        : [naam / rol]
Datum & versie       : [JJJJ-MM-DD / v1.0]

1. MANAGEMENTSAMENVATTING (max 5 regels)
- Probleem           : [korte beschrijving van knelpunt en risico]
- Voorkeursoptie     : [gekozen scenario + 3-jaars TCO]
- Gevraagd besluit   : [akkoord op budget, planning en start implementatie]

2. RANDVOORWAARDEN EN EISEN
- Must-haves         : [bijv. 99,5% uptime, MFA, AVG-conform, budgetplafond]
- Beperkingen        : [bijv. migratie buiten kantoortijd, 2 FTE beheer]

3. VERGELIJKING ALTERNATIEVEN
- Optie 0 (Nulscenario) : [huidige situatie handhaven - risico's en kosten]
- Optie 1               : [eerste oplossingsrichting]
- Optie 2               : [tweede oplossingsrichting]

4. AFWEGING EN RISICO'S
- Belangrijkste trade-off : [bijv. hogere maandkosten vs. lagere beheerlast]
- Mitigatie hoofd-risico  : [concrete tegenmaatregel per risico]

5. ADVIES EN VERVOLGSTAPPEN
- Besluitadvies      : [keuze + kernargumenten]
- Eerste mijlpalen   : [PoC, ontwerp goedkeuren, migratieplan, livegang]
```

## Voorbeeld

Een middelgrote organisatie met 120 medewerkers moet twee verouderde on-premises file- en applicatieservers (end-of-support over 6 maanden) vervangen. Hieronder staat de samengevatte afweging uit het adviesrapport.

```text output
VERGELIJKING SCENARIO'S: VERVANGING LEGACY SERVERS (LOOPTIJD 3 JAAR)

Criterium              | Optie 0: Niets doen | Optie 1: Nieuwe      | Optie 2: Hybride
                       | (verlengen legacy)  | on-prem servers      | (SharePoint + 1 VM)
-----------------------|---------------------|----------------------|---------------------
3-jaars TCO            | EUR 28.000 (beheer) | EUR 54.000 (CAPEX)   | EUR 46.500 (OPEX)
Beveiliging & AVG      | Onvoldoende (EOS)   | Goed (eigen beheer)  | Goed (MFA + DLP)
Beheerlast per week    | Hoog (8 uur)        | Gemiddeld (5 uur)    | Laag (2,5 uur)
Thuiswerken & schaal   | Matig (VPN-knelpunt)| Matig (VPN nodig)    | Hoog (direct cloud)
Migratierisico         | Kritiek (uitval)    | Laag (bekende stack) | Gemiddeld (adoptie)
Eindoordeel            | Afgewezen           | Tweede keuze         | VOORKEURSADVIES

Onderbouwing voorkeursadvies (Optie 2):
- Elimineert end-of-support risico binnen 4 maanden en verlaagt beheerlast met 50%.
- 3-jaars TCO is EUR 7.500 lager dan volledige hardwarevervanging (Optie 1).
- Enige legacy ERP-applicatie blijft veilig op een compacte cloud-VM tot uitfasering.
- Randvoorwaarde: 2 halve dagen gebruikerstraining voor Teams/SharePoint inplannen.
```

## Veelvoorkomende fouten

- **Stroman-alternatieven verzinnen**: twee duidelijk onrealistische opties opnemen alleen om de favoriete techniek er beter uit te laten zien; kies serieuze, verdedigbare alternatieven.
- **Alleen technische argumenten gebruiken**: directie en opdrachtgevers sturen op bedrijfsrisico, kosten, doorlooptijd en impact op medewerkers; vertaal techniek altijd naar bedrijfswaarde.
- **Verander- en adoptiekosten vergeten**: een cloudmigratie kost niet alleen licenties, maar ook datamigratie, herinrichting van rechten en training van eindgebruikers.
- **Geen concreet gevraagd besluit formuleren**: eindig het rapport met een heldere beslisvraag (akkoord budget, scope en startdatum), niet met een vrijblijvende conclusie.

## Controle achteraf

- Controleer of de managementsamenvatting op zichzelf leesbaar is voor een niet-technische beslisser en direct het probleem, de kosten en het advies benoemt.
- Verifieer dat alle gebruikte bedragen, uren en licentietarieven herleidbaar zijn naar actuele offertes of een TCO-berekening.
- Controleer of elke eis uit het programma van eisen aantoonbaar terugkomt in de vergelijking van de alternatieven.
- Vraag een collegiale review (techniek én taal/helderheid) voordat het advies wordt gepresenteerd aan de opdrachtgever.
---
id: ontwerp-cmdb-relatiemodel-impactanalyse
title: CMDB-relatiemodel en impactanalyse bij wijzigingen
category: ontwerp
subcategory: Beheerprocessen
description: Configuration Items, onderlinge relaties en afhankelijkheden modelleren in een CMDB voor betrouwbare impact- en risicoanalyse.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [ITIL, CMDB, Change Management, Ontwerp]
tags: [cmdb, configuration-item, ci, relatiemodel, impactanalyse, change-management, service-mapping, afhankelijkheden, itil, beheer]
wp: [P2-K2-W1, B1-K2-W2]
related: [itil4-service-value-system-guiding-principles, technische-risicoanalyse, ontwerp-beheermodel-bisl-asl-itil-samenhang, ontwerp-privacy-dataminimalisatie-logging-retentie]
status: general
errorcodes: []
source: IT-beheer- en privacyrichtlijnen (BiSL/ASL/ITIL/AVG) | https://www.autoriteitpersoonsgegevens.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een Configuration Management Database (CMDB) is meer dan een inventarislijst van laptops en servers. De echte waarde ontstaat pas wanneer *Configuration Items* (CI's) via expliciete relaties met elkaar worden verbonden. Met een goed CMDB-relatiemodel zie je direct welke bedrijfsdiensten, applicaties en gebruikers geraakt worden bij een incident of een geplande wijziging (change).

## CI-typen en relatietypen in een CMDB

Een CMDB groepeert onderdelen van boven (bedrijfsdienst) naar beneden (fysieke infrastructuur). Relaties hebben altijd een duidelijke richting (*upstream* richting de dienst en *downstream* richting de onderliggende techniek).

| Relatietype | Richting (voorbeeld) | Betekenis voor beheer | Effect bij uitval onderste CI |
| :--- | :--- | :--- | :--- |
| `Runs on` | VM-SQL01 runs on HV-HOST02 | Software of VM draait op dit platform | Directe uitval zonder failover/cluster |
| `Depends on` | ERP-App depends on DB-ERP | Applicatie kan niet werken zonder doel-CI | Dienstverstoring of foutmeldingen voor gebruikers |
| `Connects to` | HV-HOST02 connects to SW-CORE01 | Netwerkverbinding tussen twee componenten | Verlies van bereikbaarheid bij ontbreken redundantie |
| `Used by` | Klantportaal used by Afdeling Verkoop | Koppelt IT-dienst aan gebruikersgroep | Bepaalt zakelijke impact en communicatiedoelgroep |
| `Backed up by` | DB-ERP backed up by BKP-SRV01 | Koppelt CI aan herstelvoorziening | Risico op verlies herstelpunt (RPO), geen directe uitval |

## CMDB-relatie- en impactanalysesjabloon

Gebruik dit model bij het voorbereiden van een *Request for Change* (RFC) om vooraf de impactketen en benodigde maatregelen in kaart te brengen.

```text safe
CMDB IMPACTANALYSE VOOR WIJZIGING
RFC-nummer           : [bijv. CHG-2026-0142]
Primair CI           : [CI-ID en naam, bijv. CI-NET-004 / SW-CORE01]
Type wijziging       : [Standard / Normal / Emergency]
Gepland tijdvenster  : [datum, starttijd - eindtijd]

AFHANKELIJKHEIDSKETEN (VAN ONDER NAAR BOVEN)
- Laag 1 (Infrastructuur) : [fysieke host, switch, storage, UPS]
- Laag 2 (Platform / VM)  : [hypervisor, VM's, database-instanties]
- Laag 3 (Applicatie)     : [webapplicaties, API's, koppelingen]
- Laag 4 (Bedrijfsdienst) : [kernproces + aantal geraakte gebruikers]

RISICO- EN FALLBACKBEOORDELING
- Redundantie aanwezig    : [ja/nee + getest op datum]
- Verwachte downtime      : [bijv. 15 minuten of 0 min bij live-migratie]
- Communicatie vereist    : [welke afdelingen en servicedesk informeren]
- Terugvalplan (rollback) : [concrete stappen + maximale terugvaltijd]
```

## Voorbeeld

Beheer wil firmware-updates installeren op hypervisor `HV-HOST01`, waarvoor een herstart nodig is. Uit het CMDB-relatiemodel blijkt dat één kritieke applicatie-VM geen cluster-failover heeft.

```text output
IMPACTANALYSE RFC: CHG-2026-0188 (FIRMWARE-UPDATE HV-HOST01)

Relatieboom (downstream -> upstream):
[CI-HW-011: HV-HOST01]
  |-- (hosts) --> [CI-VM-021: VM-DC02]        -> Redundant via VM-DC01 (geen impact)
  |-- (hosts) --> [CI-VM-034: VM-APP-FACTUUR] -> GEEN cluster-failover!
  |                 |-- (depends on) --> [CI-DB-009: SQL-FIN01]
  |                 '-- (supports)   --> [CI-SVC-004: Facturatiedienst]
  |                                        '-- (used by) --> Financiële Adm. (18 mdw)
  '-- (connects to) --> [CI-NET-002: SW-CORE-A] (LACP-redundantie actief)

Conclusie impactanalyse:
- Zonder voorbereiding valt Facturatiedienst 20 minuten uit voor 18 medewerkers.
- Maatregel: Live-migratie van VM-APP-FACTUUR naar HV-HOST02 voorafgaand aan reboot,
  of onderhoud uitvoeren buiten kantoortijd (dinsdag 19:00-20:00).
- Actie na wijziging: Firmwareversie van CI-HW-011 bijwerken in CMDB.
```

## Veelvoorkomende fouten

- **Te veel detail vastleggen (over-modelleren)**: elk los patchkabeltje of elke muis als CI met relaties opnemen maakt de CMDB onbeheerbaar en snel verouderd.
- **CMDB niet koppelen aan Change Management**: als wijzigingen wel worden uitgevoerd maar de CMDB niet wordt bijgewerkt, verliezen beheerders het vertrouwen in de gegevens.
- **Alleen technische lagen zonder bedrijfsdiensten**: zonder koppeling naar diensten en afdelingen blijft onduidelijk wie geïnformeerd moet worden bij een storing of onderhoudsvenster.
- **Verborgen afhankelijkheden missen**: vergeten koppelingen zoals geplande batchtaken, certificaten of DNS-records veroorzaken onverwachte uitval tijdens onderhoud.

## Controle achteraf

- Controleer na elke goedgekeurde wijziging of nieuwe, verplaatste of uitgefaseerde CI's en hun relaties binnen 24 uur in de CMDB zijn bijgewerkt.
- Vergelijk de CMDB periodiek met automatische netwerk- en cloud-discovery om *shadow IT* en verouderde records op te sporen.
- Toets het relatiemodel tijdens een oefening of onderhoudsvenster: klopte de voorspelde impact met de werkelijk geraakte diensten?
- Controleer of elk kritiek CI een aangewezen technisch eigenaar en een status (*In gebruik*, *Onderhoud*, *Uitgefaseerd*) heeft.
---
id: ontwerp-beheermodel-bisl-asl-itil-samenhang
title: Beheermodel en samenhang tussen BiSL, ASL en ITIL
category: ontwerp
subcategory: Beheerprocessen
description: Verdeling van verantwoordelijkheden over functioneel beheer (BiSL), applicatiebeheer (ASL) en technisch beheer (ITIL) volgens het 9-vlaksmodel.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [ITIL, BiSL, ASL, Governance]
tags: [beheermodel, bisl, asl, itil, functioneel-beheer, applicatiebeheer, technisch-beheer, looijen, governance, service-management]
wp: [B1-K2-W2, P2-K2-W1]
related: [itil4-service-value-system-guiding-principles, ontwerp-cmdb-relatiemodel-impactanalyse, ontwerp-technisch-advies-alternatieven-afwegen, requirements-verzamelen]
status: general
errorcodes: []
source: IT-beheer- en privacyrichtlijnen (BiSL/ASL/ITIL/AVG) | https://www.autoriteitpersoonsgegevens.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een nieuw systeem in gebruik wordt genomen, ontstaat vaak verwarring over wie waarvoor verantwoordelijk is: de business, de softwareleverancier of de systeembeheerder. Door het beheer te structureren met de drie bekende raamwerken — BiSL, ASL en ITIL (gebaseerd op het tripartiete beheermodel van Looijen) — leg je helder vast wie de vraag stuurt, wie de applicatie onderhoudt en wie de infrastructuur draaiend houdt.

## De drie beheerdomeinen en het 9-vlaksmodel

Het model scheidt de **vraagzijde** (gebruikersorganisatie) van de **aanbodzijde** (IT-leveranciers en interne IT). Elk domein kent een uitvoerend (operationeel), sturend (tactisch) en richtinggevend (strategisch) niveau.

| Raamwerk | Beheervorm | Positie | Kerntaken | Typische rol |
| :--- | :--- | :--- | :--- | :--- |
| BiSL | Functioneel beheer & informatiemanagement | Vraagzijde (business) | Gebruikersondersteuning, autorisatiematrix, opstellen wijzigingsverzoeken, acceptatietest (GAT) | Functioneel beheerder / informatiemanager |
| ASL | Applicatiebeheer | Aanbodzijde (software) | Onderhoud programmacode, bugfixes, releases, koppelingen en applicatieontwerp | Applicatiebeheerder / softwareleverancier |
| ITIL | Technisch beheer & IT-servicemanagement | Aanbodzijde (infra & service) | Servers, netwerken, cloudplatform, monitoring, back-ups, incident-, problem- en changeproces | Systeem- / netwerkbeheerder / servicedesk |

## Overdrachts- en verantwoordelijkheidsmodel (RACI)

Leg bij de overdracht van project naar beheer (*inbeheername*) per kernactiviteit vast welke rol **R**esponsible (uitvoerend), **A**ccountable (eindverantwoordelijk), **C**onsulted (geraadpleegd) en **I**nformed (geïnformeerd) is.

```text safe
BEHEERMODEL RACI-OVERZICHT (BIJ INBEHEERNAME)
Systeem / dienst : [naam applicatie + onderliggend platform]
SLA-niveau       : [bijv. Kantooruren 08:00-18:00, 99,5% beschikbaarheid]

Activiteit                        | BiSL (FB) | ASL (AB) | ITIL (TB) | Proceseigenaar
----------------------------------|-----------|----------|-----------|---------------
1. Eerstelijns melding registreren|     I     |    I     |    R/A    |       I
2. Gebruiksvraag / inrichting     |    R/A    |    C     |     I     |       I
3. Functionele wijziging opstellen|     R     |    C     |     C     |       A
4. Softwarepatch bouwen & testen  |     C     |   R/A    |     I     |       I
5. Acceptatietest (GAT) uitvoeren |     R     |    C     |     I     |       A
6. OS-, DB- en infra-patching     |     I     |    C     |    R/A    |       I
7. Monitoring, back-up & restore  |     I     |    C     |    R/A    |       I
```

## Voorbeeld

Een opleidingscentrum gebruikt een studentvolgsysteem (SaaS/applicatie met interne AD-koppeling). Docenten melden dat nieuwe studenten niet automatisch in de juiste klassen verschijnen. Hieronder zie je hoe de drie domeinen samenwerken zonder dat het ticket tussen wal en schip valt.

```text output
KETENVERLOOP INCIDENT EN WIJZIGING: STUDENTVOLGSYSTEEM

1. ITIL (Servicedesk - Incident Management)
   - Registreert melding INC-4021, controleert netwerk en SSO-authenticatie.
   - Constatering: SSO werkt; synchronisatieservice op koppelserver geeft geen fout.
   - Routeert ticket naar Functioneel Beheer (BiSL) voor inhoudelijke controle.

2. BiSL (Functioneel Beheer)
   - Controleert klassenindeling en rechtenmatrix: nieuwe studiecode "ICT-26"
     ontbreekt in de verplichte vertaaltabel.
   - Dient wijzigingsverzoek (RFC) in om ontbrekende validatieregel toe te voegen.

3. ASL (Applicatiebeheer / Leverancier)
   - Past de importmapping aan in de acceptatieomgeving en levert releasememo.

4. Samenwerking bij uitrol (BiSL + ITIL)
   - BiSL voert Gebruikersacceptatietest (GAT) uit en geeft formeel akkoord.
   - ITIL (Change Management) plant onderhoudsvenster, maakt pre-change snapshot
     en zet de update door naar productie. Ticket INC-4021 wordt gesloten.
```

## Veelvoorkomende fouten

- **Functioneel en technisch beheer op één hoop gooien**: systeembeheerders gaan zelf inhoudelijke rechten of bedrijfsregels aanpassen zonder mandaat van de proceseigenaar.
- **Geen duidelijke escalatiepaden naar externe SaaS-leveranciers**: bij cloudapplicaties verschuift een groot deel van ASL en ITIL naar de leverancier, maar regie en BiSL blijven altijd bij de eigen organisatie.
- **Wijzigingen zonder acceptatietest (GAT) in productie zetten**: technisch beheer installeert een applicatie-update zonder dat functioneel beheer de werking van kernprocessen heeft gevalideerd.
- **Ontbrekende afspraken over DTA-omgevingen**: zonder gescheiden Test- en Acceptatieomgeving testen beheerders en gebruikers noodgedwongen op productie.

## Controle achteraf

- Controleer of voor elk kritiek systeem één eindverantwoordelijke (`A`) per activiteit is vastgelegd in de RACI-matrix.
- Verifieer dat contactgegevens, responstijden en escalatieroutes tussen interne IT (ITIL), functioneel beheer (BiSL) en externe leveranciers (ASL) zijn opgenomen in het beheerplan en de SLA/OLA.
- Test de keten tijdens een periodieke review of wijziging: worden meldingen direct bij het juiste domein gelegd zonder onnodig doorschuiven?
- Zorg dat documentatie (beheerhandboek, autorisatiematrix en CMDB-koppelingen) voor alle drie de beheerdomeinen op één afgesproken plek actueel blijft.
