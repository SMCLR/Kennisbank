---
id: ontwerp-applicatie-integratie-api-bestandsuitwisseling-queue
title: Applicatie-integratie ontwerpen met API, bestandsuitwisseling en queue
category: ontwerp
subcategory: Architectuur
description: Keuzehulp en ontwerpprincipes voor koppelingen tussen applicaties via REST API, bestandsuitwisseling (SFTP) of message queue.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, API, Integratie, Ontwerp]
tags: [applicatie-integratie, api, rest, sftp, bestandsuitwisseling, message-queue, ontkoppeling, integratiepatroon, enterprise-integration, asynchroon, synchroon, webhook]
wp: [P2-K1-W1, B1-K2-W2]
related: [requirements-verzamelen, technische-risicoanalyse, ontwerp-architectuurplaat-c4-model-lagen-uitleg, monitoring-alerting-ontwerp]
status: general
errorcodes: []
source: C4 Model en IT-architectuurrichtlijnen | https://c4model.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer twee applicaties gegevens moeten uitwisselen — bijvoorbeeld een HR-pakket en Active Directory, of een webshop en een ERP-systeem — kies je tijdens het ontwerp een passend integratiepatroon. Met dit artikel vergelijk je synchrone API-koppelingen, batchgewijze bestandsuitwisseling en asynchrone message queues, zodat je een onderbouwde, veilige en beheerbare koppeling ontwerpt.

## Integratiepatronen vergelijken

Elke koppelvorm heeft een eigen balans tussen snelheid (latentie), foutafhandeling, complexiteit en afhankelijkheid tussen bron- en doelsysteem.

| Kenmerk | REST/HTTP API | Bestandsuitwisseling (SFTP/CSV/XML) | Message Queue (AMQP/Service Bus) |
| :--- | :--- | :--- | :--- |
| Communicatie | Synchroon (request/response) | Asynchroon in batches (schema) | Asynchroon per bericht (event) |
| Latentie | Milliseconden tot seconden | Minuten tot eens per nacht | Milliseconden tot enkele seconden |
| Koppeling | Sterk gekoppeld (doel moet online zijn) | Los gekoppeld via bestandsmap | Los gekoppeld via broker/queue |
| Foutafhandeling | Directe HTTP-statuscode en retry | Foutmap, handmatige of geplande herverwerking | Automatische retry en dead-letter queue |
| Typisch gebruik | Live opvragen klantstatus of voorraad | Nachtelijke salaris- of factuurimport | Orderverwerking met piekbelasting |
| Beheerlast | Gemiddeld (API-keys, versiebeheer) | Laag tot gemiddeld (mappen, opschonen) | Hoger (broker, monitoring queue-lengte) |

### Beslisregels voor het ontwerp

1. **Kies een API** als de gebruiker direct antwoord nodig heeft (zoals een live adrescontrole of voorraadcheck) en beide systemen hoge beschikbaarheid hebben.
2. **Kies bestandsuitwisseling** als een legacy-applicatie geen API ondersteunt, of als een grote bulkverwerking eenmaal per dag volstaat (zoals boekhoudexports).
3. **Kies een message queue** als piekbelasting opgevangen moet worden, berichten nooit verloren mogen gaan bij tijdelijke uitval van het doelsysteem, of meerdere afnemers op een gebeurtenis moeten reageren.

## Ontwerpsjabloon koppelingspecificatie

Leg voor elke koppeling minimaal onderstaande ontwerpkeuzes vast in het technisch ontwerp voordat de bouw start.

```text safe
KOPPELINGSSPECIFICATIE (SJABLOON)
------------------------------------------------------------
Naam koppeling     : HR-naar-IAM Medewerker-synchronisatie
Bronsysteem        : AFAS HR (Cloud)
Doelsysteem        : Microsoft Entra ID / On-prem AD
Integratiepatroon  : Message Queue (asynchroon, event-driven)
Trigger            : Event 'MedewerkerAangemaakt' of 'UitDienst'
Dataformaat        : JSON (UTF-8, schema v1.2)
Authenticatie      : OAuth 2.0 Client Credentials + TLS 1.3
Idempotentie       : Uniek kenmerk 'employeeId' + 'eventId'
Foutafhandeling    : 5x exponential backoff -> Dead-Letter Queue
Monitoring/Alert   : Alert bij DLQ > 0 of queue-vertraging > 5 min
Retentie & Logging : Auditlog 90 dagen (geen BSN in plaintext)
```

## Voorbeeld

Hieronder zie je een beknopte beoordeling waarbij drie integratie-opties voor een webshop-ERP-koppeling zijn doorgerekend tegen de functionele eisen.

```text output
[Integratiekeuze: Webshop -> ERP Orderinvoer]
Eis 1: Orderbevestiging aan klant binnen 2 seconden
Eis 2: ERP heeft elke zondag 02:00-04:00 onderhoudsvenster
Eis 3: Piek tijdens acties: 400 orders per minuut

Evaluatie:
- REST API direct  : AFGEWEZEN -> Orders falen tijdens ERP-onderhoud
- SFTP CSV batch   : AFGEWEZEN -> Klant krijgt geen snelle orderstatus
- Message Queue    : GEKOZEN   -> Webshop plaatst order direct in queue;
                                  ERP verwerkt op eigen tempo na onderhoud

Resultaat:
Queue 'orders.incoming' met retry=5, TTL=24h, DLQ='orders.deadletter'
Alerting gekoppeld aan beheerteam bij > 0 berichten in DLQ.
```

## Veelvoorkomende fouten

- **Geen idempotentie inbouwen**: Als een netwerkfout een retry veroorzaakt zonder uniek bericht-ID, wordt dezelfde factuur of bestelling twee keer aangemaakt.
- **Onbeveiligde bestandsuitwisseling**: FTP zonder versleuteling of gedeelde SMB-mappen gebruiken in plaats van SFTP met SSH-sleutels of beheerde objectopslag.
- **Dead-letter queue niet monitoren**: Uitgevallen berichten stapelen zich ongemerkt op in de foutwachtrij totdat gebruikers ontbrekende gegevens melden.
- **Te veel logica in een synchrone keten**: Drie systemen synchroon aan elkaar knopen verlaagt de totale beschikbaarheid drastisch en veroorzaakt timeouts.

## Controle achteraf

- Is voor elke koppeling vastgelegd welk systeem de bron van waarheid (system of record) is?
- Zijn authenticatie, transportversleuteling (TLS/SFTP) en dataminimalisatie (AVG) expliciet benoemd?
- Is het gedrag bij uitval van het doelsysteem getest (retry, backoff, foutmap of dead-letter queue)?
- Weten beheerders via welk dashboard of alert een vastgelopen koppeling zichtbaar wordt?
---
id: ontwerp-migratie-email-onprem-naar-cloud-stappenplan
title: Migratieplan opstellen voor e-mail van on-premises naar cloud
category: ontwerp
subcategory: Migratie
description: Gestructureerd fasemodel en stappenplan voor het veilig migreren van een on-premises mailserver naar een cloudplatform zoals Exchange Online.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Migratie, E-mail, Cloud, DNS, Ontwerp]
tags: [email-migratie, exchange-online, on-premises, cutover, hybrid-migratie, mx-record, autodiscover, spf-dkim-dmarc, migratieplan, mailserver, rollback, cloudmigratie]
wp: [P2-K1-W1, B1-K2-W2, B1-K3-W1]
related: [migratieplan-opstellen, technische-risicoanalyse, ontwerp-risk-register-mitigatie-rest-risico, requirements-verzamelen]
status: general
errorcodes: []
source: C4 Model en IT-architectuurrichtlijnen | https://c4model.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een e-mailmigratie raakt elke medewerker direct en heeft weinig ruimte voor fouten of dataverlies. Dit artikel geeft een praktisch stappenplan en ontwerpkeuzes voor de overgang van een on-premises mailserver (zoals Exchange Server of IMAP) naar een cloud-maildienst, inclusief DNS-voorbereiding, fasering en terugvalplan.

## Migratiestrategie kiezen

De keuze van de migratieaanpak hangt af van het aantal postvakken, de databehoefte en de gewenste overgangstijd.

| Strategie | Geschikt voor | Voordeel | Aandachtspunt |
| :--- | :--- | :--- | :--- |
| Cutover-migratie | Tot circa 150 postvakken | Snel afgerond in een enkel weekend | Alle gebruikers gaan tegelijk over; nieuwe Outlook-profielen |
| Staged / Batch-migratie | 150 tot 1.000 postvakken | Gefaseerd per afdeling, minder servicedeskdruk | Tijdelijke co-existentie en doorstuurregels nodig |
| Hybrid-migratie | Grotere of complexe omgevingen | Gedeelde adreslijst (GAL) en agenda-inzage tijdens overgang | Hogere technische inrichting (Hybrid Configuration, AD Sync) |
| IMAP-migratie | Niet-Exchange bronservers | Platformonafhankelijk voor e-mailmappen | Agenda, contacten en regels migreren niet automatisch mee |

### Kritieke voorbereidingsstappen

1. **Inventarisatie**: Breng postvakgroottes, gedeelde postvakken, distributielijsten, archieven en applicaties die via SMTP mailen (printers, ERP, monitoring) in kaart.
2. **DNS TTL verlagen**: Verlaag 48 tot 72 uur voor de overgang de TTL van `MX`, `TXT` (SPF) en `Autodiscover` naar 300 seconden, zodat wijzigingen snel wereldwijd doorkomen.
3. **E-mailauthenticatie voorbereiden**: Richt SPF, DKIM en DMARC in op de nieuwe cloudtenant zodat uitgaande mail niet als spam wordt geweigerd.
4. **Pre-staging (vooraf synchroniseren)**: Kopieer alvast de oudere e-maildata dagen voor het migratieweekend, zodat tijdens de cutover alleen de laatste delta overgezet hoeft te worden.

## Stappenplan en draaiboek (sjabloon)

Gebruik onderstaand sjabloon als basis voor het migratiedraaiboek en stem elk tijdslot af met de opdrachtgever.

```text safe
MIGRATIEDRAAIBOEK E-MAIL ON-PREMISES -> CLOUD
------------------------------------------------------------
Fase 1 - Voorbereiding (T-14 tot T-3 dagen)
  [ ] Domein verifieren in cloudtenant en licenties toewijzen
  [ ] Directory-synchronisatie en testpostvak (pilot) inrichten
  [ ] Inventarisatie SMTP-relay (scanners, webapps, scripts)
  [ ] Gebruikerscommunicatie versturen met instructie mobiel/desktop

Fase 2 - Pre-staging (T-3 tot T-1 dagen)
  [ ] TTL van MX en Autodiscover verlagen naar 300 seconden
  [ ] Initiele mailbox-sync starten (alle mail ouder dan 24 uur)
  [ ] Controle sync-rapport: 0 blijvende fouten of corrupte items

Fase 3 - Cutover (Zaterdag 09:00 - 14:00)
  [ ] Finale delta-sync uitvoeren en migratiebatches afronden
  [ ] MX-, Autodiscover- en SPF-records omzetten naar cloud
  [ ] DKIM activeren en mailflow intern/extern testen
  [ ] SMTP-relays omzetten naar nieuwe connector of relay-host

Fase 4 - Nazorg & Decommissioning (T+1 tot T+14 dagen)
  [ ] Floorwalking / extra servicedesk op maandagochtend
  [ ] Oude mailserver na 14 dagen zonder verkeer gecontroleerd uitzetten
  [ ] TTL terugzetten naar 3600 seconden
```

## Voorbeeld

Onderstaand logoverzicht toont een gecontroleerde verificatie direct na de DNS-cutover van een mkb-omgeving met 85 gebruikers.

```text output
[Cutover Verificatie - domein: voorbeeld-bedrijf.nl]
10:15 - Delta-sync voltooid: 85/85 mailboxen (0 fouten, 412 GB totaal)
10:22 - DNS MX bijgewerkt -> voorbeeld-bedrijf-nl.mail.protection.outlook.com
10:28 - DNS Autodiscover -> autodiscover.outlook.com (TTL: 300s)
10:35 - Mailflow test extern -> intern: AFGELEVERD (3 sec)
10:37 - Mailflow test intern -> extern: AFGELEVERD (SPF=PASS, DKIM=PASS, DMARC=PASS)
10:42 - Scanner-SMTP test vanaf MFP-01: AFGELEVERD via cloud connector
Status: GO voor vrijgave aan pilotgebruikers (rollback-venster sluit 13:00)
```

## Veelvoorkomende fouten

- **SMTP-relays vergeten**: Factuursoftware, websiteformulieren of multifunctionele printers kunnen na de cutover plots geen mail meer verzenden.
- **TTL te laat verlagen**: Bij een oude TTL van 86400 seconden blijft e-mail tot 24 uur verdeeld binnenkomen op zowel de oude als de nieuwe server (split-brain mailflow).
- **Gedeelde postvakken en machtigingen missen**: `Send As`, `Full Access` en agendarechten worden niet geverifieerd, waardoor afdelingen op maandagochtend niet bij gezamenlijke boxen kunnen.
- **Geen helder go/no-go-moment voor rollback**: Zonder afgesproken beslismoment ontstaat verwarring of de MX-records teruggezet moeten worden bij problemen.

## Controle achteraf

- Komen interne en externe e-mails betrouwbaar aan in de cloud zonder bounce-meldingen?
- Tonen de e-mailheaders bij een externe testmail `SPF=PASS`, `DKIM=PASS` en `DMARC=PASS`?
- Werken gedeelde postvakken, distributielijsten, mobiele apparaten en alle SMTP-relays?
- Is het terugvalplan afgesloten en staat het uitschakelen van de oude server gepland in de wijzigingskalender?
---
id: ontwerp-risk-register-mitigatie-rest-risico
title: Risk register opstellen met mitigatie en restrisico
category: ontwerp
subcategory: Governance en advies
description: Methode en sjabloon voor het vastleggen, scoren en beheersen van technische en organisatorische projectrisico's inclusief restrisico.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Governance, Risicomanagement, ITIL, Ontwerp]
tags: [risk-register, risicoregister, risicoanalyse, mitigatie, restrisico, kans-impact, risicomatrix, governance, beheersmaatregel, eigenaar, projectbeheersing, advies]
wp: [P2-K1-W1, B1-K3-W1]
related: [technische-risicoanalyse, migratieplan-opstellen, ontwerp-migratie-email-onprem-naar-cloud-stappenplan, requirements-verzamelen]
status: general
errorcodes: []
source: C4 Model en IT-architectuurrichtlijnen | https://c4model.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Elk IT-ontwerp, migratieproject of beheerwijziging kent onzekerheden die kunnen leiden tot uitval, dataverlies of budgetoverschrijding. Met een gestructureerd risk register maak je risico's vooraf zichtbaar, wijs je een eigenaar en concrete mitigatiemaatregel toe, en bepaal je het overblijvende restrisico zodat het management een weloverwogen besluit kan nemen.

## Risico's scoren en behandelen

Een risico druk je standaard uit in **Kans** (1 tot 5) en **Impact** (1 tot 5). De vermenigvuldiging geeft de **Risicoscore** (1 tot 25).

| Score | Risiconiveau | Vereiste actie |
| :--- | :--- | :--- |
| 1 - 4 | Laag | Accepteren en periodiek monitoren |
| 5 - 9 | Gemiddeld | Mitigerende maatregel plannen met vaste eigenaar |
| 10 - 15 | Hoog | Verplichte mitigatie voor livegang en actieve opvolging |
| 16 - 25 | Kritiek | Direct escaleren; geen go-live zolang restrisico niet daalt |

### Vier behandelstrategieen

1. **Mitigeren (beperken)**: Maatregelen treffen die de kans of de impact verlagen (bijvoorbeeld een extra redundantie-link of een proefmigratie).
2. **Vermijden**: De risicovolle keuze schrappen uit het ontwerp (bijvoorbeeld verouderde software niet meemigreren maar vervangen).
3. **Overdragen**: De financiële of operationele last beleggen bij een externe partij (zoals een SLA met een cloudleverancier of cyberverzekering).
4. **Accepteren**: Bewust geen extra maatregel treffen omdat de kosten hoger zijn dan de mogelijke schade; altijd formeel laten tekenen door de opdrachtgever.

### Bruto risico versus restrisico

Het **bruto risico** is de score zonder maatregelen. Nadat de mitigatiemaatregel is ingevoerd, scoor je kans en impact opnieuw: dit is het **restrisico**. Een risico verdwijnt zelden volledig naar nul; het restrisico moet wel binnen de risicobereidheid van de organisatie vallen.

## Sjabloon risk register

Neem onderstaande velden op in het ontwerp- of projectdossier en werk de tabel bij op elk voortgangsmoment.

```text safe
RISK REGISTER SJABLOON
------------------------------------------------------------
ID            : R-01
Categorie     : Beschikbaarheid / Netwerk
Omschrijving  : Uitval van enkele internetlijn blokkeert toegang tot cloud-ERP
Bruto Kans    : 3 (Mogelijk)
Bruto Impact  : 5 (Zeer hoog - stilstand 60 medewerkers)
Bruto Score   : 15 (Hoog)
Strategie     : Mitigeren
Mitigatie     : Tweede onafhankelijke glasvezellijn + automatische SD-WAN failover
Eigenaar      : Netwerkbeheerder (Team Infra)
Deadline      : 2 weken voor go-live
Rest Kans     : 1 (Zeer klein - dubbele uitval tegelijk)
Rest Impact   : 2 (Laag - korte onderbreking van max 30 sec)
Rest Score    : 2 (Laag - geaccepteerd door IT-manager)
Status        : In uitvoering
```

## Voorbeeld

Hieronder zie je een ingevuld overzicht van drie projectrisico's voor een servermigratie, klaar voor bespreking in een Change Advisory Board (CAB).

```text output
ID   | Risico                          | Bruto (KxI) | Mitigatie                        | Rest (KxI) | Eigenaar
-----+---------------------------------+-------------+----------------------------------+------------+-----------
R-01 | Dataverlies bij opslagmigratie  | 3x5 = 15    | Volledige backup + restore-test  | 1x4 = 4    | Beheerder A
R-02 | Legacy app werkt niet op OS v2  | 4x4 = 16    | Acceptatietest in labomgeving    | 2x3 = 6    | App-owner
R-03 | Overschrijding onderhoudsraam   | 3x3 = 9     | Droogloop uitvoeren + rollback   | 1x3 = 3    | Projectl.

CAB-besluit: Go-live akkoord zodra R-02 in acceptatietest is afgetekend (restscore <= 6).
```

## Veelvoorkomende fouten

- **Risico verwarren met een probleem (issue)**: Een risico is iets dat *mogelijk* gebeurt; een probleem speelt *nu* al en hoort op een issuelijst.
- **Vage mitigaties opschrijven**: "Goed opletten tijdens de migratie" is geen maatregel; schrijf een controleerbare actie met deadline en eigenaar.
- **Geen eigenaar benoemen**: Zonder duidelijke verantwoordelijke blijft een mitigatie onuitgevoerd totdat het misgaat.
- **Restrisico overslaan**: Alleen een bruto score noteren maakt niet duidelijk of de gekozen maatregel ook echt genoeg effect heeft.

## Controle achteraf

- Heeft elk risico een concrete oorzaak-gevolgbeschrijving in plaats van een enkel steekwoord?
- Is bij elke maatregel een naam/rol als eigenaar en een duidelijke deadline ingevuld?
- Zijn zowel de bruto score als het restrisico berekend met dezelfde schaal?
- Heeft de opdrachtgever hoge restrisico's formeel goedgekeurd voordat het ontwerp wordt uitgevoerd?
---
id: ontwerp-kpi-dashboard-beschikbaarheid-mttr-mtbf
title: KPI-dashboard ontwerpen voor beschikbaarheid, MTTR en MTBF
category: ontwerp
subcategory: Governance en advies
description: Praktische uitleg en rekenvoorbeelden voor het inrichten van een beheer-KPI-dashboard met beschikbaarheid, MTTR, MTBF en SLA-normen.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Governance, ITIL, Monitoring, Ontwerp]
tags: [kpi-dashboard, beschikbaarheid, availability, mttr, mtbf, sla, slo, uptime, incidentmanagement, itil, rapportage, betrouwbaarheid]
wp: [B1-K2-W2, B1-K3-W1]
related: [monitoring-alerting-ontwerp, ontwerp-risk-register-mitigatie-rest-risico, requirements-verzamelen, technische-risicoanalyse]
status: general
errorcodes: []
source: C4 Model en IT-architectuurrichtlijnen | https://c4model.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een goed KPI-dashboard vertaalt ruwe monitoring- en ticketdata naar stuurinformatie voor beheerders en management. In dit naslagwerk leer je welke kernindicatoren (beschikbaarheid, MTTR en MTBF) je opneemt, hoe je ze foutloos berekent en hoe je ze koppelt aan SLA-afspraken.

## Kern-KPI's voor systeembeheer

Kies een beperkte set KPI's die direct aansluiten op gebruikerservaring en contractuele afspraken (SLA's).

| KPI | Volledige naam | Wat meet het? | Doelrichting |
| :--- | :--- | :--- | :--- |
| Beschikbaarheid | Availability (uptime %) | Percentage van de afgesproken tijd dat de dienst werkt | Zo hoog mogelijk (bijv. >= 99,5%) |
| MTBF | Mean Time Between Failures | Gemiddelde bedrijfstijd tussen twee storingen | Zo hoog mogelijk (stabiliteit) |
| MTTR | Mean Time To Repair / Restore | Gemiddelde tijd om een storing te verhelpen | Zo laag mogelijk (herstelsnelheid) |
| MTTD | Mean Time To Detect | Gemiddelde tijd tussen ontstaan en opmerken storing | Zo laag mogelijk (monitoring) |
| FCR | First Contact Resolution | Percentage incidenten direct bij eerste lijn opgelost | Hoog (efficiëntie servicedesk) |

### Formules en definities

- **Beschikbaarheid (%)** = `(Totale afgesproken tijd - Ongeplande uitvaltijd) / Totale afgesproken tijd * 100`
- **MTBF** = `Totale operationele tijd / Aantal storingen`
- **MTTR** = `Totale hersteltijd (uitvaltijd) / Aantal storingen`
- **Verband**: `Beschikbaarheid = MTBF / (MTBF + MTTR)`

Let bij het berekenen altijd op het **servicevenster** uit de SLA: wordt 24x7 gemeten (720 uur in een maand van 30 dagen) of alleen tijdens kantooruren (bijvoorbeeld 5 dagen x 10 uur = 50 uur per week)? En telt vooraf aangekondigd onderhoud wel of niet mee als uitvaltijd?

## Rekenvoorbeeld beschikbaarheid, MTBF en MTTR

Onderstaand rekenvoorbeeld toont een maandrapportage van een bedrijfskritieke applicatie met een 24x7-servicevenster.

```text safe
REKENVOORBEELD MAANDRAPPORTAGE (30 DAGEN, 24x7)
------------------------------------------------------------
Totale afgesproken tijd : 30 dagen x 24 uur = 720 uur (43.200 minuten)
SLA-norm beschikbaarheid: 99,5% (maximaal 216 minuten uitval per maand)

Opgetreden ongeplande storingen in deze maand:
  Storing 1 (DNS-cache)     : 30 minuten uitval
  Storing 2 (Storage-pad)   : 90 minuten uitval
  Storing 3 (Certificaat)   : 60 minuten uitval

Berekeningen:
  Aantal storingen          = 3
  Totale uitvaltijd         = 30 + 90 + 60 = 180 minuten (3 uur)
  Totale operationele tijd  = 43.200 - 180 = 43.020 minuten (717 uur)

  Beschikbaarheid = (43.020 / 43.200) x 100 = 99,58%  --> VOLDOET AAN SLA
  MTTR            = 180 min / 3             = 60 minuten per storing
  MTBF            = 717 uur / 3             = 239 uur (~10 dagen)
```

## Voorbeeld

Zo presenteer je dezelfde cijfers overzichtelijk in een beheer- en managementdashboard met directe statusindicatie (stoplichtmodel).

```text output
[KPI-DASHBOARD BEHEER - PERIODE: MAAND 11]
Dienst           | Uptime  | SLA-norm | MTBF   | MTTR   | Storingen | Status
-----------------+---------+----------+--------+--------+-----------+-------
ERP-Portaal      | 99,58%  | 99,50%   | 239 u  | 60 min | 3         | GROEN
Mail & Agenda    | 99,97%  | 99,90%   | 720 u  | 13 min | 1         | GROEN
VPN-Gateway      | 98,80%  | 99,50%   | 118 u  | 86 min | 6         | ROOD

Actiepunt (ROOD): VPN-Gateway overschrijdt foutbudget (518 min vs max 216 min).
Vervolgstap: Root Cause Analysis gepland voor firmware-bug en failover-tijd.
```

## Veelvoorkomende fouten

- **Te veel grafieken op een dashboard**: Twintig technische CPU-grafieken verbergen de kernvraag of de dienst aan de SLA voldoet; scheid management-KPI's van technische diagnoseschermen.
- **Geen eenduidige meting van start- en eindtijd**: Als de ene beheerder rekent vanaf het ticket en de ander vanaf het monitoring-alert, wordt MTTR onbetrouwbaar.
- **Alleen gemiddelden tonen**: Een gemiddelde MTTR van 45 minuten kan vijf kleine incidenten van 5 minuten en een grote uitval van 4 uur verbergen; toon daarom ook het maximum of het 95e percentiel.
- **Gepland onderhoud ongemerkt meetellen of wegmoffelen**: Spreek vooraf in de SLA af hoe onderhoudsvensters gerapporteerd worden.

## Controle achteraf

- Is voor elke KPI vastgelegd uit welke bron (monitoringtool of ITSM-ticketsysteem) de data komt?
- Kloppen het servicevenster en de uitsluiting van gepland onderhoud met de getekende SLA?
- Bevat het dashboard duidelijke drempelwaarden (groen/oranje/rood) zodat afwijkingen direct opvallen?
- Leiden rode KPI-scores tot een vast verbeterproces (zoals een probleemonderzoek of wijzigingsvoorstel)?
---
id: ontwerp-architectuurplaat-c4-model-lagen-uitleg
title: Architectuurplaten tekenen met de vier lagen van het C4-model
category: ontwerp
subcategory: Architectuur
description: Uitleg van het C4-model (Context, Container, Component, Code) voor het helder visualiseren van IT- en softwarearchitecturen voor elke doelgroep.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, C4-model, Documentatie, Ontwerp]
tags: [c4-model, architectuurplaat, contextdiagram, containerdiagram, componentdiagram, softwarearchitectuur, systeemarchitectuur, diagrammen, documentatie, visualisatie, ontwerp]
wp: [P2-K1-W1, B1-K2-W2]
related: [netwerkdiagram-tekenen-conventies, ontwerp-applicatie-integratie-api-bestandsuitwisseling-queue, requirements-verzamelen, technische-risicoanalyse]
status: general
errorcodes: []
source: C4 Model en IT-architectuurrichtlijnen | https://c4model.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Veel architectuurtekeningen mislukken omdat alle technische details en bedrijfsprocessen door elkaar op een enkele pagina staan. Het **C4-model** (ontwikkeld door Simon Brown) lost dit op door een IT-landschap als een inzoombare landkaart op te delen in vier vaste abstractieniveaus: Context, Container, Component en Code.

## De vier lagen van het C4-model

Net zoals je op een kaart kunt inzoomen van land naar stad naar straat, kies je per doelgroep het juiste diagramniveau. Voor MBO-4 systeem- en infrastructuurontwerpen zijn vooral **niveau 1 (Context)** en **niveau 2 (Container)** onmisbaar.

| Laag | Naam | Wat laat je zien? | Primaire doelgroep |
| :--- | :--- | :--- | :--- |
| Level 1 | System Context | Het hele systeem als een blok, gebruikersrollen en gekoppelde externe systemen | Management, opdrachtgever, product owner |
| Level 2 | Container | Deploybare eenheden (webapps, API's, databases, queues, file shares) en protocollen | Systeembeheerders, architecten, ontwikkelaars |
| Level 3 | Component | Hoofdbouwstenen binnen een specifieke container (bijv. Auth-module, OrderService) | Softwareontwikkelaars en lead-architecten |
| Level 4 | Code | Klassendiagrammen of ER-modellen op codeniveau (vaak automatisch gegenereerd) | Ontwikkelaars tijdens implementatie |

Let op de term **Container** in C4: hiermee wordt een zelfstandig draaiende of opslag-eenheid bedoeld (zoals een webserver, SQL-database, Docker-container, mobiele app of message broker), en dus niet uitsluitend Docker.

### Tekenregels voor leesbare platen

1. **Gebruik altijd een titel, legenda en datum/versie** op elk diagram zodat symbolen en kleuren zonder mondelinge toelichting begrepen worden.
2. **Label elke pijl met richting, actie en protocol**, bijvoorbeeld: `Leest en schrijft orders [HTTPS / JSON]` in plaats van alleen een lijn zonder tekst.
3. **Meng geen lagen in een tekening**: zet geen individuele database-tabellen of firewall-poortregels in een Context-diagram.
4. **Voeg een Deployment-diagram toe** wanneer infrastructuurkeuzes (VLAN's, DMZ, cloudregio's, VM-hosts) moeten worden gekoppeld aan de C4-containers.

## Ontwerpsjabloon C4-lagenoverzicht

Gebruik onderstaand tekstuele schema om vooraf te bepalen welke elementen op welke C4-plaat thuishoren voordat je gaat tekenen in Draw.io, Visio of PlantUML.

```text safe
C4 ARCHITECTUURINVENTARISATIE (KLANTPORTAAL)
------------------------------------------------------------
Level 1 - System Context:
  Personen        : Klant, Servicedeskmedewerker
  Centraal systeem: Klantportaal (eigen beheer)
  Externe systemen: Entra ID (SSO), ERP-systeem, E-maildienst (SMTP/API)

Level 2 - Containers (binnen Klantportaal):
  [Web App]       : Single-Page Application (HTTPS/443 naar browser)
  [API Service]   : REST API op Linux-container (verwerkt bedrijfslogica)
  [Database]      : PostgreSQL 16 (opslag klanttickets en status)
  [Queue Broker]  : RabbitMQ (asynchrone koppeling met extern ERP)

Level 3 - Componenten (alleen indien nodig voor API Service):
  [AuthController] -> valideert OAuth2/OIDC tokens via Entra ID
  [TicketService]  -> beheert aanmaken en bijwerken van tickets
  [ErpPublisher]   -> stuurt JSON-events naar Queue Broker
```

## Voorbeeld

Hieronder zie je een schematische weergave van een C4 Level 2 (Container) relatieoverzicht met expliciete protocollen en richtingen.

```text output
[C4 Level 2 - Containeroverzicht: Klantportaal v1.0]

  (Klant / Browser)
         |  HTTPS (TLS 1.3)
         v
  [Web App: SPA] --- HTTPS/JSON ---> [API Service: Node/NET]
                                        |          |
                         SQL over TLS   |          | AMQPS (5671)
                                        v          v
                                 [(PostgreSQL)]  [[Queue Broker]]
                                                      |
                                                      | HTTPS Webhook
                                                      v
                                                {Extern: ERP-systeem}

Legenda: ( ) Gebruiker | [ ] Applicatie | [( )] Database | [[ ]] Queue | { } Extern
```

## Veelvoorkomende fouten

- **Alles in een enkel diagram proppen**: Netwerk-IP's, gebruikersrollen, microservices en cloud-firewalls op een vel maken de plaat onleesbaar voor zowel management als beheerders.
- **Pijlen zonder tekst of richting**: Een lijn tussen twee blokken zegt niet wie het initiatief neemt en welk protocol of poort vereist is.
- **Alleen Level 1 tekenen bij technisch beheer**: Een Context-diagram laat niet zien welke servers, databases en koppelingen geback-upt en gemonitord moeten worden.
- **Diagram niet bijwerken na wijzigingen**: Een verouderde architectuurplaat leidt tijdens storingen tot verkeerde aannames en langere hersteltijd (MTTR).

## Controle achteraf

- Sluit het gekozen C4-niveau aan op de doelgroep van het document (management versus technisch beheer)?
- Is elke pijl voorzien van een duidelijke werkwoordomschrijving en bij Level 2 van het gebruikte protocol?
- Bevat het diagram een duidelijke titel, versienummer en legenda voor alle gebruikte vormen en kleuren?
- Komen alle externe koppelingen uit Level 1 consistent terug in de Container-plaat op Level 2?
