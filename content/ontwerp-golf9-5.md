---
id: ontwerp-rto-rpo-wrt-mtd-samenhang
title: Herstelparameters in samenhang ontwerpen: RPO, RTO, WRT en MTD
category: ontwerp
subcategory: Continuiteit
description: Richtlijn en rekenmodel om RPO, RTO, Work Recovery Time (WRT) en Maximum Tolerable Downtime (MTD) consistent op elkaar af te stemmen in een continuiteitsontwerp.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Continuiteit]
tags: [rto, rpo, wrt, mtd, mtpd, bia, continuiteit, disaster-recovery, hersteldoelen, rekenmodel]
wp: [P2-K1-W1, B1-K2-W1]
related: [business-impactanalyse-bia, ontwerp-hersteldoelen-rto-rpo-kostenafweging, disaster-recovery-plan-bcp-sjabloon, ontwerp-dr-oefeningen-tabletop-simulatie-failover]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In veel continuiteitsplannen worden alleen RTO en RPO vastgelegd, waardoor de daadwerkelijke hersteltijd voor de bedrijfsvoering systematisch wordt onderschat. Nadat IT een server of database heeft teruggezet, heeft de organisatie nog tijd nodig om data te valideren, gemiste transacties in te voeren en processen gecontroleerd op te starten. Door RPO, RTO, Work Recovery Time (WRT) en Maximum Tolerable Downtime (MTD) in samenhang te ontwerpen, sluit het technische herstel aan op de werkelijke bedrijfsgrens.

## Samenhang tussen herstelparameters

De vier kernparameters vormen samen een tijdslijn rondom het incidentmoment (`T0`). RPO kijkt terug in de tijd naar het laatst beschikbare herstelpunt, terwijl RTO en WRT vooruit kijken naar volledig bedrijfsherstel. De harde randvoorwaarde uit de Business Impactanalyse (BIA) is altijd: `RTO + WRT <= MTD` (ook wel MTPD: Maximum Tolerable Period of Disruption).

| Parameter | Betekenis | Eigenaar | Typische afhankelijkheden |
| --- | --- | --- | --- |
| RPO (Recovery Point Objective) | Maximaal aanvaardbaar dataverlies in tijd | Proceseigenaar en IT-architect | Back-upfrequentie, snapshots, synchrone of asynchrone replicatie |
| RTO (Recovery Time Objective) | Maximale tijd voor technisch herstel van infrastructuur en applicatie | IT-beheer en infrastructuurteam | Uitwijklocatie, restore-snelheid, netwerk- en DNS-omschakeling |
| WRT (Work Recovery Time) | Tijd voor datavalidatie, inhalen van achterstand en vrijgave | Functioneel beheer en business | Integriteitscontroles, invoeren papieren noodregistraties, ketentests |
| MTD (Maximum Tolerable Downtime) | Maximale totale uitvalduur voordat onacceptabele schade ontstaat | Directie en proceseigenaar | Wettelijke termijnen, patient- of klantveiligheid, financiele schade |

## Aanpak en sjabloon

Start altijd vanuit de BIA en stel per bedrijfsproces eerst de MTD en RPO vast. Schat daarna realistisch de WRT in overleg met functioneel beheer, omdat een kortere RPO meestal leidt tot minder herstelwerk en dus een lagere WRT. De resterende tijd (`MTD - WRT`) vormt het absolute plafond voor de technische RTO, inclusief een veiligheidsmarge van minimaal 20 procent voor detectie en besluitvorming.

```text safe
Rekenmodel en ontwerpsjabloon herstelparameters (per kritiek proces)
1. Bepaal harde bedrijfsgrens uit BIA:
   MTD (uur) = maximaal toelaatbare totale onderbreking
   RPO (min/uur) = maximaal toelaatbaar dataverlies

2. Splits technische en functionele hersteltijd:
   RTO_technisch = T_detectie + T_besluit + T_infra_herstel + T_app_start
   WRT_functioneel = T_datavalidatie + T_achterstand_inhalen + T_vrijgave

3. Toets de samenhangsformule:
   RTO_technisch + WRT_functioneel + T_marge (20%) <= MTD

4. Koppeling met technische architectuur:
   - RPO <= 15 min  -> continue log-shipping of storage-replicatie
   - RTO <= 2 uur   -> warm/hot standby of geautomatiseerde DR-orchestratie
   - WRT > 4 uur    -> extra aandacht voor noodregistratie en geautomatiseerde reconciliatie
```

## Voorbeeld

Een regionale Nederlandse zorginstelling ontwerpt de herstelparameters voor het Elektronisch Patientendossier (EPD). Uit de BIA blijkt dat het primaire zorgproces maximaal 8 uur zonder EPD kan werken met papieren noodformulieren (`MTD = 8 uur`) en dat maximaal 15 minuten aan recente notities opnieuw mag worden vastgelegd (`RPO = 15 minuten`). Functioneel beheer heeft na technisch herstel tijd nodig om database-integriteit te controleren en papieren noodregistraties over te nemen.

```text output
Proces: Elektronisch Patientendossier (EPD) - Zorginstelling
- Vastgestelde MTD uit BIA          : 8 uur (480 min)
- Vastgestelde RPO uit BIA          : 15 minuten

Berekende opbouw binnen MTD:
- Detectie, triage en DR-besluit    :  45 min
- Technisch herstel (VM + DB + IAM) : 165 min  -> RTO = 3 uur 30 min (210 min)
- Datavalidatie + koppelvlakcheck   :  60 min
- Inhalen noodregistraties (WRT)    : 120 min  -> WRT = 3 uur 00 min (180 min)
- Veiligheidsmarge (ca. 19%)        :  90 min

Toetsing samenhang:
- RTO (210 min) + WRT (180 min) + Marge (90 min) = 480 min (8 uur) <= MTD (8 uur)
- Architectuurkeuze: asynchrone DB-replicatie (10 min RPO) + warm standby DR-cluster
- Conclusie: hersteldoelen zijn haalbaar zonder de MTD te overschrijden.
```

## Veelvoorkomende fouten

- **RTO gelijkstellen aan MTD**: als de volledige MTD wordt opgebruikt door technisch herstel, is er geen tijd meer voor datavalidatie en het verwerken van achterstand, waardoor de organisatie alsnog stilvalt.
- **Detectie- en besluittijd vergeten**: de klok begint te lopen bij het uitvallen van de dienst, niet pas op het moment dat de beheerder op de restore-knop drukt.
- **RPO loskoppelen van WRT**: een ruime RPO van 24 uur lijkt goedkoop voor IT, maar veroorzaakt soms 16 uur aan handmatig herstelwerk (WRT) voor de business.
- **Ketenafhankelijkheden negeren**: een applicatie met een RTO van 1 uur is onbruikbaar als de onderliggende Identity Provider of DNS-zone een RTO van 6 uur heeft.

## Controle achteraf

- Controleer of voor elk kritiek bedrijfsproces de formule `RTO + WRT + marge <= MTD` aantoonbaar klopt.
- Verifieer of alle onderliggende ketencomponenten (IAM, netwerk, database, koppelingen) een RTO en RPO hebben die gelijk zijn aan of strenger zijn dan de applicatie erboven.
- Laat zowel de proceseigenaar als de IT-beheerder schriftelijk akkoord geven op de verdeling tussen RTO en WRT.
- Toets de geschatte RTO en WRT tijdens de eerstvolgende DR-oefening met een stopwatch en pas het ontwerp aan op basis van gemeten tijden.
---
id: ontwerp-dr-oefeningen-tabletop-simulatie-failover
title: Disaster Recovery-testprogramma ontwerpen: walkthrough, tabletop, parallelle test en live failover
category: ontwerp
subcategory: Continuiteit
description: Gestructureerde opzet voor een jaarlijks Disaster Recovery-testprogramma van laagdrempelige walkthroughs tot gecontroleerde live failover-oefeningen.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Continuiteit]
tags: [disaster-recovery, dr-test, tabletop, walkthrough, failover, simulatie, oefenprogramma, bcp, continuiteit, evaluatie]
wp: [P2-K2-W1, B1-K3-W1]
related: [disaster-recovery-plan-bcp-sjabloon, ontwerp-disaster-recovery-uitwijklocatie-cold-warm-hot, ontwerp-disaster-recovery-failback-terugkeerplan, ontwerp-rto-rpo-wrt-mtd-samenhang]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een Disaster Recovery-plan dat nooit wordt geoefend, geeft schijnzekerheid. Infrastructuur verandert voortdurend door patches, nieuwe koppelingen en personeelswisselingen, waardoor draaiboeken binnen enkele maanden verouderen. Met een gefaseerd DR-testprogramma bouw je aantoonbare herstelvaardigheid op zonder de productieomgeving onnodig in gevaar te brengen.

## Testvormen en risiconiveaus

Een volwassen DR-programma combineert meerdere testvormen gedurende het jaar. Je begint met lage impact om draaiboeken en rolverdelingen scherp te krijgen, en schaalt pas op naar technische failovers wanneer voorgaande stappen zonder grote bevindingen zijn doorlopen.

| Testvorm | Wat wordt getoetst | Impact op productie | Aanbevolen frequentie |
| --- | --- | --- | --- |
| Checklist- en documentreview | Actualiteit van contactlijsten, afhankelijkheden en licenties | Geen | Elk kwartaal |
| Structured Walkthrough | Stap-voor-stap doorlopen van het draaiboek door beheerders | Geen | Halfjaarlijks |
| Tabletop-oefening | Besluitvorming, escalatie en samenwerking bij een realistisch scenario | Geen | Halfjaarlijks |
| Parallelle test | Herstel van systemen in een geisoleerde uitwijkomgeving naast productie | Laag (alleen resourcegebruik) | Halfjaarlijks tot jaarlijks |
| Live failover / volledige onderbreking | Werkelijke omschakeling van gebruikersverkeer naar uitwijklocatie en terug (failback) | Hoog (gepland venster) | Jaarlijks voor Tier-1 systemen |

## Aanpak en sjabloon

Leg voor elke oefening vooraf een duidelijke scope, meetbare succescriteria en harde afbreekcriteria (abort criteria) vast. Wijs naast het uitvoeringsteam altijd een onafhankelijke observator aan die tijdstempels, knelpunten en afwijkingen vastlegt zonder zelf in te grijpen. Verwerk elke bevinding binnen tien werkdagen als concrete verbeteractie in de backlog of het wijzigingsbeheer.

```text safe
Sjabloon DR-oefenplan (per testcyclus)
Oefening-ID       : DR-2026-Q3-01
Testvorm          : [Walkthrough | Tabletop | Parallelle test | Live failover]
Scenario          : Bijv. volledige uitval primaire serverruimte (stroom + netwerk)
Scope (in/uit)    : In: AD, DNS, Financieel ERP | Uit: Archiefomgeving
Succescriteria    :
  1. Technisch herstel binnen vastgestelde RTO (bijv. <= 240 min)
  2. Dataverlies aantoonbaar binnen RPO (bijv. <= 15 min)
  3. Functionele smoke-test geslaagd door kerngebruikers
Afbreekcriteria   :
  - Risico op dataverlies of split-brain in productie
  - Overschrijding gepland onderhoudsvenster met > 30 min
  - Uitval van kritieke monitoring tijdens live failover
Rollen            : Oefenleider, Uitvoeringsteam, Business-testers, Observator
Nazorg            : Evaluatie binnen 5 werkdagen + actiepunten met eigenaar en deadline
```

## Voorbeeld

Een middelgrote Nederlandse gemeente richt een jaarlijks DR-testprogramma in voor haar kritieke dienstverlening (Burgerzaken, Zaaksysteem en Financiele administratie). Omdat directe live failover op werkdagen te risicovol is, kiest de gemeente voor een vierkwartalen-ritme dat opbouwt in complexiteit.

```text output
Jaarkalender DR-testprogramma - Gemeente (45.000 inwoners)
- Q1 (Februari) : Documentreview + Walkthrough (2 uur)
  Doel: controle contactgegevens, beheerrechten en afhankelijkheden Burgerzaken.
- Q2 (Mei)      : Tabletop-oefening met MT en IT-beheer (3 uur)
  Scenario: ransomware-uitbraak op maandagochtend 08:30 uur.
  Resultaat: escalatietijd teruggebracht van 75 naar 25 minuten; 4 draaiboekgaten opgelost.
- Q3 (September): Parallelle test in geisoleerd DR-VLAN (1 werkdag)
  Doel: herstel Domain Controller, SQL-cluster en Zaaksysteem vanaf immutable back-up.
  Meting: gemeten RTO 3u 40m (doel 4u), dataverlies 12 min (doel 15 min).
- Q4 (November) : Geplande live failover op zaterdag (06:00 - 14:00 uur)
  Doel: omschakeling DNS en VPN naar uitwijkdatacenter + gecontroleerde failback.
  Status: geslaagd na aanpassing firewallregel voor extern betaalkoppelvlak.
```

## Veelvoorkomende fouten

- **Alleen testen met de senior beheerder die het systeem bouwde**: als die medewerker op vakantie of ziek is tijdens een echt incident, blijkt het draaiboek onleesbaar voor collega's.
- **Geen failback meenemen in de testscope**: uitwijken naar de secundaire locatie lukt vaak wel, maar gecontroleerd terugkeren zonder dataverlies wordt vergeten en mislukt later in de praktijk.
- **Alleen technisch testen zonder business-validatie**: een server die op ping reageert betekent niet dat gebruikers kunnen inloggen en transacties kunnen verwerken.
- **Bevindingen niet opvolgen**: een testrapport dat in een map verdwijnt zonder gekoppelde tickets en deadlines levert geen hogere weerbaarheid op.

## Controle achteraf

- Controleer of de jaarlijkse testkalender alle Tier-1 en Tier-2 systemen uit de BIA afdekt.
- Verifieer of voor elke technische test vooraf getekende afbreekcriteria en een terugvalplan aanwezig zijn.
- Controleer of gemeten RTO- en RPO-waarden uit de laatste test daadwerkelijk zijn vergeleken met de overeengekomen hersteldoelen.
- Bevestig dat alle verbeterpunten uit de vorige oefening zijn opgelost en opnieuw zijn getoetst.
---
id: ontwerp-graceful-degradation-circuit-breaker
title: Veerkrachtige applicaties ontwerpen met timeouts, retries, circuit breakers en graceful degradation
category: ontwerp
subcategory: Architectuur
description: Ontwerppatronen om ketenuitval in gedistribueerde applicaties te voorkomen met strikte timeouts, begrensde retries, circuit breakers en gecontroleerde functionaliteitsafbouw.
kind: concept
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, Continuiteit]
tags: [graceful-degradation, circuit-breaker, timeout, retry, backoff, bulkhead, resilience, microservices, ketenuitval, beschikbaarheid]
wp: [P2-K1-W1, P2-K1-W2]
related: [sli-slo-errorbudget-ontwerpen, failover-architectuur-actief-actief-passief, ontwerp-chaos-engineering-gamedays-beheer, ontwerp-capaciteitsmanagement-seizoenspieken]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Moderne applicaties zijn afhankelijk van tientallen interne services en externe API's. Wanneer een onderliggende koppeling traag reageert in plaats van direct een fout terug te geven, lopen threadpools en verbindingen vol en ontstaat een kettingreactie (cascading failure) die het hele platform platlegt. Met timeouts, begrensde retries, circuit breakers en graceful degradation blijft de kerndienst beschikbaar, zelfs wanneer deelfuncties uitvallen.

## Veerkrachtpatronen in vergelijking

Elke beveiligingslaag lost een ander faalgedrag op. In een robuust ontwerp combineer je deze patronen op de grenzen tussen applicatiecomponenten en externe leverancierskoppelingen.

| Patroon | Welk probleem het oplost | Ontwerprichtlijn | Risico bij verkeerde inrichting |
| --- | --- | --- | --- |
| Timeout | Eindeloos wachtende threads bij hangende downstream-service | Stel korte, expliciete connect- en read-timeouts in onder de gebruikersdrempel | Te lange timeout houdt resources bezet; te korte breekt normale verzoeken af |
| Retry met exponential backoff + jitter | Korte, tijdelijke netwerk- of piekstoringen | Alleen op idempotente operaties, max 2 tot 3 pogingen met willekeurige vertraging | Retry-storm overbelast een herstellende dienst volledig |
| Circuit Breaker | Herhaald aanroepen van een aantoonbaar defecte service | Open circuit na foutdrempel (bijv. 50% fouten in 30s); periodiek half-open testen | Foutdrempel te laag schakelt onnodig uit bij kleine schommelingen |
| Bulkhead (isolatie) | Een trage koppeling slokt alle CPU, geheugen of verbindingen op | Scheid threadpools of connectiepools per externe afhankelijkheid | Te kleine pools veroorzaken kunstmatige capaciteitsbeperking |
| Graceful Degradation | Volledige uitval door defect aan een niet-kritieke functie | Serveer gecachete data, basisweergave of meld deelfunctie tijdelijk uit | Kernproces blijft afhankelijk van niet-kritieke deelfunctie |

## Aanpak en sjabloon

Classificeer eerst alle externe en interne afhankelijkheden van de applicatie als **kritiek** (zonder dit werkt het kernproces niet) of **optioneel** (waardevol, maar niet noodzakelijk voor doorgang). Definieer per koppeling een expliciet beleidsprofiel voor timeouts, retries, circuit breaker-drempels en terugvalgedrag (fallback).

```yaml
# Ontwerpprofiel veerkracht per afhankelijkheid (sjabloon)
service_resilience_policy:
  dependency: "aanbevelings-api"
  criticality: "optioneel"
  timeouts:
    connect_ms: 300
    read_ms: 800
  retry:
    enabled: true
    max_attempts: 2
    backoff_ms: [100, 300]
    jitter: true
    only_idempotent: true
  circuit_breaker:
    sliding_window_seconds: 30
    failure_rate_threshold_percent: 50
    minimum_calls: 20
    open_state_duration_seconds: 60
    half_open_probe_calls: 5
  bulkhead:
    max_concurrent_calls: 25
  fallback:
    mode: "graceful_degradation"
    action: "toon_gecachete_top10_producten_en_log_waarschuwing"
```

## Voorbeeld

Een Nederlandse MKB-webwinkel koppelt tijdens het afrekenen aan drie externe diensten: een aanbevelingsservice (optioneel), een postcode-adrescontrole (gemiddeld kritiek) en een betaalprovider (kritiek). Tijdens een storing bij de aanbevelingsservice stijgt de responstijd daar van 80 ms naar 25 seconden. Dankzij het veerkrachtontwerp blijven bestellingen gewoon doorlopen.

```text output
Simulatie storing externe aanbevelings-API (responstijd 25s):
- T+00s : Aanbevelings-API wordt traag; read-timeout breekt verzoeken na 800 ms af.
- T+12s : Foutpercentage overschrijdt 50% over 20 aanroepen -> Circuit Breaker naar OPEN.
- T+13s : Webwinkel stopt met aanroepen van aanbevelings-API (0 ms wachttijd).
          Fallback actief: productpagina toont gecachete populaire artikelen.
- T+15s : Bulkhead bevestigt: betaal- en winkelmandje-threadpools blijven op 22% belasting.
- T+72s : Circuit Breaker gaat naar HALF-OPEN en stuurt 5 testverzoeken.
- T+75s : Alle 5 testverzoeken slagen binnen 120 ms -> Circuit Breaker terug naar CLOSED.

Resultaat: 0% omzetverlies tijdens 1 minuut externe uitval; geen ketenstoring op checkout.
```

## Veelvoorkomende fouten

- **Retries zonder jitter en zonder limiet**: wanneer duizenden clients tegelijk elke seconde opnieuw proberen, veroorzaakt de eigen applicatie een interne DDoS-aanval (thundering herd).
- **Retries op niet-idempotente acties**: een betaal- of bestelverzoek opnieuw sturen na een timeout kan leiden tot dubbele afschrijvingen als er geen idempotency-key wordt gebruikt.
- **Geen totale timeout-budgetten hanteren**: als service A een timeout van 2 seconden heeft, maar service B onder water 3 keer 2 seconden wacht, klapt het bovenliggende verzoek alsnog.
- **Fallback-pad nooit testen**: wanneer de gecachete fallback verouderd of defect is, faalt de applicatie precies op het moment dat de circuit breaker inschakelt.

## Controle achteraf

- Controleer of elke netwerk- en API-aanroep in de architectuur expliciete connect- en read-timeouts heeft (geen oneindige standaardwaarden).
- Verifieer dat circuit breaker-statusovergangen (Closed, Open, Half-Open) zichtbaar zijn in monitoring en alerting.
- Toets in een testomgeving of het uitschakelen van een optionele afhankelijkheid daadwerkelijk leidt tot graceful degradation zonder foutmeldingen voor de eindgebruiker.
- Controleer of alle retry-mechanismen uitsluitend op idempotente aanroepen werken of een unieke idempotency-sleutel meesturen.
---
id: ontwerp-chaos-engineering-gamedays-beheer
title: Chaos Engineering en GameDays veilig ontwerpen voor productie- en acceptatieomgevingen
category: ontwerp
subcategory: Beheerprocessen
description: Gestructureerde ontwerpaanpak om via gecontroleerde foutinjectie en GameDays zwakke plekken in systemen en beheerprocessen bloot te leggen zonder onbeheerste uitval.
kind: procedure
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, Continuiteit]
tags: [chaos-engineering, gameday, foutinjectie, blast-radius, steady-state, betrouwbaarheid, sre, monitoring, incidentrespons, veerkracht]
wp: [P2-K2-W1, B1-K3-W1]
related: [sli-slo-errorbudget-ontwerpen, ontwerp-graceful-degradation-circuit-breaker, ontwerp-dr-oefeningen-tabletop-simulatie-failover, disaster-recovery-plan-bcp-sjabloon]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Traditionele tests controleren vooral of een systeem werkt onder normale omstandigheden. Chaos Engineering gaat een stap verder: je toetst systematisch met gecontroleerde experimenten of de architectuur, alarmering en beheerteams zich gedragen zoals verwacht bij echte storingen (zoals netwerkvertraging, uitval van een node of volle schijven). Een goed ontworpen GameDay voorkomt dat je onverwachte ontwerpfouten pas om drie uur 's nachts tijdens een echte crisis ontdekt.

## Voorwaarden en volwassenheidsfasen

Chaos Engineering is niet bedoeld om willekeurig stekkers uit servers te trekken. Het vereist meetbare gezondheidsindicatoren (steady state), strikte beperking van de impact (blast radius) en een directe noodstop (kill switch).

| Volwassenheidsfase | Doelomgeving | Typisch experiment | Vereiste randvoorwaarden |
| --- | --- | --- | --- |
| Fase 1: Basisobservatie | Acceptatie (ACC) | Uitval van een enkele applicatie-instantie of pod | Basismonitoring, logverzameling en rollback-script aanwezig |
| Fase 2: Keten- en netwerkfouten | Acceptatie (ACC) | 500 ms netwerkvertraging of packet loss op een koppeling | Gedefinieerde SLI/SLO-metrieken en bekende steady-state drempels |
| Fase 3: Begeleide GameDay | Pre-productie of beperkte productie (1% verkeer) | Failover van database-replica of uitval van een beschikbaarheidszone | Automatische noodstop, incidentkanaal en goedkeuring CAB/producteigenaar |
| Fase 4: Geautomatiseerde continue chaos | Productie (binnen error budget) | Periodieke, kleinschalige foutinjectie tijdens kantooruren | Volwassen self-healing, streng begrensde blast radius, voldoende error budget |

## Aanpak en sjabloon

Elk chaos-experiment volgt de wetenschappelijke methode: definieer de normale toestand (steady state), formuleer een concrete hypothese, begrens de impact zo klein mogelijk, voer de verstoring uit en vergelijk het werkelijke gedrag met de hypothese. Stop het experiment onmiddellijk zodra een vooraf vastgestelde veiligheidsdrempel wordt geraakt.

```text safe
Sjabloon Chaos Experiment & GameDay-kaart
Experiment-ID    : CHAOS-2026-04
Omgeving         : Acceptatie / Productie (beperkte cel: 5% verkeer)
Steady State     :
  - Beschikbaarheid API >= 99,9% (HTTP 5xx < 0,1%)
  - P95 responstijd <= 250 ms
Hypothese        :
  "Wanneer een van de drie API-gateway nodes plotseling uitvalt, neemt de load
   balancer binnen 10 seconden over zonder dat het foutpercentage boven 0,2% stijgt."
Verstoring       : Stoppen van gateway-node-02 via geautoriseerde foutinjectie
Blast Radius     : Maximaal 1 node in 1 cluster tijdens rustig tijdslot (di 10:00-11:00)
Noodstop (Abort) :
  - HTTP 5xx > 0,5% gedurende 30 seconden OF P95 > 800 ms
  - Een-klik herstelcommando gereed bij uitvoerder
Deelnemers       : Experimentleider, SRE/Beheerder, Observator, Communicatielead
```

## Voorbeeld

Een Nederlandse SaaS-leverancier voor HR- en salarissoftware organiseert een GameDay van twee uur op de acceptatieomgeving en vervolgens op een geisoleerde productiecel. Het doel is om te testen of de automatische failover van de Redis-cache en de bijbehorende alarmering binnen het team werken.

```text output
GameDay-verslag: Uitval primaire cache-node (SaaS HR-platform)
- 10:00 Start meting steady state: 420 req/s, P95 = 140 ms, 0,02% fouten.
- 10:05 Foutinjectie: primaire Redis-node geisoleerd via netwerkregel.
- 10:06 Observatie 1: Failover naar replica duurt 42 seconden (hypothese was <= 15s).
- 10:07 Observatie 2: P95 piekt kort naar 1.150 ms; noodstop niet geraakt omdat
        applicatie terugvalt op directe database-reads (graceful degradation werkt).
- 10:08 Observatie 3: Monitoring-alert kwam pas na 3 minuten binnen (te trage polling).
- 10:15 Foutinjectie opgeheven; systeem terug in steady state.

Opgeleverde verbeteracties:
1. Sentinel failover-timeout aangescherpt van 30s naar 10s.
2. Alert-interval voor cache-failover verlaagd van 180s naar 30s.
3. Runbook aangevuld met directe verificatiequery voor beheerteam.
```

## Veelvoorkomende fouten

- **Starten in productie zonder basisobservability**: als logging, metrics en tracing niet op orde zijn, kun je niet meten wat het experiment veroorzaakt en leer je niets.
- **Geen harde noodstop of te grote blast radius**: direct een hele regio of primaire database uitschakelen in een eerste oefening leidt tot echte, ongecontroleerde uitval.
- **Chaos uitvoeren wanneer het error budget al op is**: als de dienst de afgelopen week al instabiel was, moet eerst het herstel prioriteit krijgen voordat je nieuwe verstoringen injecteert.
- **Alleen techniek testen en mensen vergeten**: een GameDay hoort ook te toetsen of de juiste alerts de juiste dienstdoende beheerder bereiken en of runbooks kloppen.

## Controle achteraf

- Controleer of de steady-state metrieken en afbreekcriteria vooraf schriftelijk zijn vastgelegd en door de systeemeigenaar zijn goedgekeurd.
- Verifieer dat de noodstop-procedure vooraf is getest en binnen enkele seconden de verstoring ongedaan maakt.
- Controleer of het systeem na afloop volledig is teruggekeerd naar de normale toestand zonder achtergebleven foutinjectieregels.
- Zorg dat elke afwijking tussen hypothese en realiteit is vertaald naar een concrete ontwerp- of monitoringverbetering.
---
id: ontwerp-active-active-multi-region-uitdagingen
title: Actief-actief multi-region ontwerp: datareplicatie, split-brain en globale load balancing
category: ontwerp
subcategory: Cloudontwerp
description: Architectuurafwegingen voor actief-actief multi-region omgevingen met aandacht voor dataconsistentie, split-brain-preventie, latency en globale verkeersroutering.
kind: concept
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, Cloud, Continuiteit]
tags: [active-active, multi-region, split-brain, datareplicatie, gslb, consistentie, latency, cloudarchitectuur, failover, quorum]
wp: [P2-K1-W1, P2-K2-W1]
related: [failover-architectuur-actief-actief-passief, ontwerp-disaster-recovery-uitwijklocatie-cold-warm-hot, ontwerp-disaster-recovery-failback-terugkeerplan, sli-slo-errorbudget-ontwerpen]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Organisaties met extreem strenge beschikbaarheidseisen overwegen vaak een actief-actief ontwerp over twee of meer geografische regio's. Op papier belooft dit een RTO van vrijwel nul en volledige benutting van capaciteit. In de praktijk introduceert actief-actief over lange afstand complexe problemen rondom dataconsistentie, schrijfconflicten, split-brain en kosten. Een gedegen architectuurontwerp maakt deze afwegingen expliciet voordat je de complexiteit in productie haalt.

## Kernuitdagingen en replicatiemodellen

De fysieke netwerkvertraging (latency) tussen twee regio's dwingt tot een keuze tussen sterke consistentie en lage responstijd (het CAP- en PACELC-principe). Daarnaast moet het ontwerp voorkomen dat beide regio's bij een verbroken onderlinge verbinding onafhankelijk tegenstrijdige data gaan wegschrijven (split-brain).

| Ontwerppatroon | Schrijfgedrag | RPO / RTO | Complexiteit en risico | Geschikt voor |
| --- | --- | --- | --- | --- |
| Actief-actief stateless + centrale DB (actief-passief data) | Alleen applicatielaag actief in 2 regio's; 1 primaire schrijf-DB | RPO: seconden, RTO: minuten | Gemiddeld; hogere cross-region lees-/schrijflatency | Webportalen, API's met veel leesverkeer |
| Actief-actief met synchrone replicatie (3e witness-regio) | Schrijven pas bevestigd na quorum over regio's | RPO: 0, RTO: seconden | Hoog; latency tussen regio's vertraagt elke transactie | Financiele kernsystemen binnen korte afstand (< 10 ms RTT) |
| Actief-actief met asynchrone multi-master replicatie | Beide regio's accepteren lokaal schrijfacties | RPO: seconden, RTO: seconden | Zeer hoog; schrijfconflicten en datamerge-logica nodig | Wereldwijde catalogi, telemetrie, sessiedata |
| Geo-partitioned actief-actief (cellen per klantgroep) | Elke regio is eigenaar van een eigen subset van klanten | RPO: seconden (bij uitwijk), RTO: minuten | Hoog; geen schrijfconflicten in normaal bedrijf | Multi-tenant SaaS en internationale logistiek |

## Aanpak en sjabloon

Beoordeel eerst of actief-actief echt nodig is voor de datalaag, of dat actief-actief op de applicatielaag gecombineerd met een snel promoveerbare database-replica al voldoet aan de RTO. Als je kiest voor volledig actief-actief, ontwerp dan expliciet de globale load balancing (GSLB/Anycast), het quorum-mechanisme tegen split-brain, de capaciteitsreservering (elke regio maximaal 40% belast in normaal bedrijf) en het conflictresolutiemodel.

```text safe
Ontwerpchecklist Actief-Actief Multi-Region
1. Globale verkeersroutering (GSLB / DNS / Anycast):
   - Health checks vanuit onafhankelijke meetpunten (niet alleen intern)
   - Lage DNS-TTL (bijv. 30-60s) of Anycast-routering voor snelle omleiding
2. Capaciteitsregel (N+1 over regio's):
   - Normale belasting per regio <= 40% (of autoscaling binnen < 3 min gegarandeerd)
   - Voorkom overbelasting van Regio B zodra 100% verkeer van Regio A overkomt
3. Dataconsistentie en split-brain-preventie:
   - Definieer eigenaarschap per record (geo-sharding) of gebruik 3e witness/arbiter
   - Leg conflictresolutie vast (bijv. CRDT, zakelijke regel, nooit blind 'last-write-wins' voor financiele data)
4. Onafhankelijkheid van control plane:
   - IAM, DNS, certificaatbeheer en secrets mogen geen single point of failure in 1 regio zijn
```

## Voorbeeld

Een Nederlandse logistieke dienstverlener met Europese sorteercentra ontwerpt een actief-actief cloudplatform over West Europe (Nederland) en North Europe (Ierland) met een onderlinge RTT van circa 22 ms. Omdat 22 ms extra per database-commit de scansnelheid in magazijnen te veel vertraagt, kiest het architectuurteam voor een geo-gepartitioneerd actief-actief model.

```text output
Architectuurkeuze: Geo-partitioned Actief-Actief (West Europe + North Europe)
- Applicatie- en API-laag : Actief-actief via globale Anycast load balancer (health check 5s).
- Dataverdeling           : Benelux/Duitsland primair op West Europe; UK/Nordics op North Europe.
- Replicatie              : Asynchrone cross-region replicatie (RPO < 10 seconden).
- Split-brain preventie   : Elke zending heeft een vaste eigenaar-regio; geen gelijktijdige
                            schrijfacties op hetzelfde record vanuit twee regio's.
- Capaciteitsontwerp      : Beide regio's draaien op 35% normaalgebruik + pre-warmed autoscale.
- Gedrag bij regio-uitval : GSLB routeert Benelux-verkeer binnen 30s naar North Europe;
                            North Europe neemt eigenaarschap over na geautomatiseerde promotie.
- Resultaat               : Lage lokale latency (< 15 ms), geen schrijfconflicten, RTO < 2 min.
```

## Veelvoorkomende fouten

- **Actief-actief bouwen met slechts twee regio's zonder arbiter**: als de onderlinge netwerkverbinding wegvalt maar beide regio's online blijven, ontstaat direct een split-brain met corrupte of uiteenlopende data.
- **Vergeten dat een overgebleven regio dubbele belasting krijgt**: als beide regio's normaal op 75% draaien, crasht de tweede regio zodra de eerste uitvalt.
- **Gedeelde afhankelijkheden over het hoofd zien**: twee actieve regio's hebben weinig zin als beide afhankelijk zijn van een enkele Identity Provider of licentieserver in een van de twee regio's.
- **Onderschatting van egress- en beheerkosten**: continue cross-region datareplicatie, dubbele infrastructuur en complexe deployments kunnen de totale eigendomskosten meer dan verdubbelen.

## Controle achteraf

- Controleer of het gedrag bij een netwerkpartitie (verbroken link tussen Regio A en Regio B) expliciet is ontworpen en split-brain uitsluit.
- Verifieer met een belastingstest of een enkele regio de volledige piekbelasting van beide regio's aankan zonder SLO-schending.
- Controleer of alle ondersteunende diensten (DNS, IAM, secrets, monitoring, CI/CD) regionaal onafhankelijk blijven functioneren.
- Bevestig dat de extra kosten en beheercomplexiteit in verhouding staan tot de bedrijfsschade uit de BIA.
---
id: ontwerp-ransomware-clean-room-recovery
title: Clean Room Recovery-omgeving ontwerpen voor forensisch veilig herstel na ransomware
category: ontwerp
subcategory: Securityarchitectuur
description: Architectuur en werkproces voor een netwerkgeisoleerde Clean Room-omgeving om systemen na ransomware gecontroleerd te scannen, op te schonen en vrij te geven.
kind: reference
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, Security, Continuiteit]
tags: [ransomware, clean-room, forensisch-herstel, isolatie, incident-response, herstelomgeving, malware-scan, active-directory, immutability, security]
wp: [P2-K1-W1, B1-K2-W2]
related: [ontwerp-backup-immutability-airgap-ransomware-architectuur, ontwerp-back-up-3-2-1-1-0-regel-toepassen, ontwerp-backup-verificatie-automatische-restoretest, ontwerp-cyber-crisismanagement-draaiboek]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Na een ransomware-aanval is het terugzetten van back-ups in het bestaande productienetwerk levensgevaarlijk. Aanvallers zijn vaak weken voor de versleuteling al binnengedrongen (dwell time), waardoor ook oudere back-ups achterdeurtjes, gecompromitteerde accounts of sluimerende malware kunnen bevatten. Een Clean Room Recovery-omgeving biedt een strikt geisoleerde herstelzone waarin je systemen veilig terugzet, forensisch inspecteert, opschoont en pas na formele vrijgave weer in productie neemt.

## Componenten van een Clean Room-architectuur

Een Clean Room is geen tijdelijk los VLAN naast productie, maar een vooraf ontworpen, logisch of fysiek gescheiden omgeving met eigen identiteitsbeheer, strenge netwerksegmentatie en forensische analyse-instrumenten.

| Laag | Ontwerpeis in Clean Room | Doel |
| --- | --- | --- |
| Netwerkisolatie | Geen routing naar productie of internet (alleen gecontroleerde jump-host/bastion) | Voorkomt dat herstelde malware opnieuw verspreidt of contact legt met C2-servers |
| Identiteit en toegang | Volledig gescheiden beheeraccounts en MFA (geen koppeling met gecompromitteerd AD) | Voorkomt misbruik van gestolen Domain Admin-gegevens tijdens herstel |
| Back-upkoppeling | Alleen-lezen toegang tot immutable back-upopslag via eenrichtingskoppeling | Beschermt de onveranderlijke back-ups tegen besmetting tijdens het herstellen |
| Inspectie en opschoning | Offline bijgewerkte EDR/AV-scanners, YARA-regels, IoC-lijsten en patch-repository | Opsporen van persistentie (scheduled tasks, web shells, backdoor-accounts) |
| Vrijgavepoort (Promotion) | Formele controle op forensische bevindingen en schone rebuild van OS waar mogelijk | Garandeert dat alleen geverifieerde systemen en data terugkeren naar productie |

## Aanpak en sjabloon

Richt de Clean Room bij voorkeur als Infrastructure-as-Code (IaC) in een aparte cloud-tenant of op gescheiden on-premises hardware in, zodat deze op afroep binnen enkele uren beschikbaar is. Hanteer tijdens het herstel de volgorde: eerst een schone kerninfrastructuur (Identity/AD, DNS, PKI), daarna dataservers en applicaties in gecontroleerde golven.

```text safe
Herstelworkflow Clean Room Recovery (stappensjabloon)
1. Activeren en isoleren:
   - Rol Clean Room-omgeving uit (strikt deny-all egress naar internet en productie)
   - Bevestig dat forensisch bewijs van getroffen productie eerst is veiliggesteld
2. Schone basis opbouwen (Tier-0):
   - Herstel of herbouw Active Directory/IAM vanuit geverifieerde, schone bron
   - Roteer direct KRBTGT (2x), serviceaccounts en alle beheerwachtwoorden
3. Gefaseerde restore en inspectie:
   - Zet gekozen herstelpunt (voor eerste IoC-datum) terug in Clean Room
   - Scan op malware, YARA-regels, onbekende scheduled tasks en gewijzigde binaries
   - Installeer ontbrekende beveiligingspatches die tijdens de aanval zijn misbruikt
4. Formele vrijgave naar schone productie:
   - CISO / Incident Commander tekent vrijgavechecklist per systeem
   - Migreer uitsluitend geverifieerde data naar nieuw uitgerolde productieservers
```

## Voorbeeld

Een Nederlands maakbedrijf (350 medewerkers) wordt getroffen door ransomware via een kwetsbare VPN-appliance. Forensisch onderzoek toont aan dat de aanvaller 18 dagen eerder al toegang had. In plaats van direct terug te zetten op het bestaande cluster, activeert het crisisteam de vooraf ontworpen Clean Room in een gescheiden cloud-omgeving.

```text output
Clean Room Recovery-traject - Nederlands maakbedrijf
- Dag 1 (09:00): Clean Room-omgeving geactiveerd via IaC-sjabloon (0 internet-egress).
- Dag 1 (14:00): Schone Domain Controller opgebouwd; alle wachtwoorden en KRBTGT geroteerd.
- Dag 2 (10:00): ERP-databaseserver hersteld vanaf immutable back-up (T-21 dagen) voor
                 vergelijking en recente transactielogs (T-1 dag) geinspecteerd.
- Dag 2 (15:00): YARA-scan vindt 1 achtergebleven web shell op een IIS-applicatieserver.
                 Besluit: OS niet herstellen, maar applicatieserver schoon herinstalleren
                 en uitsluitend gecontroleerde ERP-database overzetten.
- Dag 3 (11:00): EDR-agent actief, kwetsbare VPN-appliance vervangen en gepatcht.
                 Vrijgave getekend door IT-manager en extern IR-team.
- Dag 3 (16:00): Gefaseerde ingebruikname productie zonder herbesmetting.
```

## Veelvoorkomende fouten

- **Clean Room koppelen aan het bestaande beheernetwerk of AD**: hierdoor kunnen gestolen credentials of laterale bewegingen de schone omgeving direct opnieuw besmetten.
- **Alleen de nieuwste back-up terugzetten zonder dwell-time analyse**: als de aanvaller twee weken eerder binnendrong, zet je het achterdeurtje met de back-up van gisteren gewoon weer terug.
- **Clean Room pas gaan ontwerpen tijdens een aanval**: midden in een crisis ontbreekt de tijd om netwerkisolatie, aparte licenties en veilige back-uptoegang foutloos op te bouwen.
- **Vergeten dat kwetsbaarheid die de aanval mogelijk maakte nog openstaat**: een schoon herstelde server die weer direct achter dezelfde ongepatchte VPN of firewall hangt, wordt vaak binnen uren opnieuw versleuteld.

## Controle achteraf

- Controleer met een netwerktest of vanuit de Clean Room geen enkel onbedoeld verkeer mogelijk is naar productie of het publieke internet.
- Verifieer dat de toegangsgegevens voor de Clean Room en de immutable back-ups volledig losstaan van het primaire identiteitsplatform.
- Controleer of de Clean Room-uitrol en een proefherstel minstens eenmaal per jaar zijn geoefend.
- Leg vast wie formeel bevoegd is om een hersteld systeem na forensische inspectie vrij te geven voor productie.
---
id: ontwerp-backup-verificatie-automatische-restoretest
title: Geautomatiseerde hersteltests ontwerpen voor periodieke back-upverificatie
category: ontwerp
subcategory: Continuiteit
description: Ontwerprichtlijn om de nul fouten uit de 3-2-1-1-0 back-upregel aantoonbaar te borgen met geautomatiseerde hersteltests in een geisoleerde testomgeving.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Continuiteit]
tags: [backup-verificatie, restore-test, 3-2-1-1-0, automatisering, hersteltest, database-integriteit, continuiteit, sandbox, monitoring, audit]
wp: [P2-K2-W1, B1-K3-W1]
related: [ontwerp-back-up-3-2-1-1-0-regel-toepassen, ontwerp-backup-immutability-airgap-ransomware-architectuur, ontwerp-ransomware-clean-room-recovery, ontwerp-rto-rpo-wrt-mtd-samenhang]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een groene melding van een voltooide back-uptaak bewijst alleen dat bytes zijn weggeschreven, niet dat je een werkend systeem kunt herstellen. Beschadigde databases, ontbrekende encryptiesleutels of corrupte opslagblokken komen vaak pas aan het licht tijdens een echte storing. Door geautomatiseerde hersteltests te ontwerpen, maak je de laatste `0` (nul fouten na herstelverificatie) uit de 3-2-1-1-0-regel continu en aantoonbaar waar.

## Verificatieniveaus voor back-upherstel

Niet elke server vereist elke nacht een volledige end-to-end ketentest. Een doordacht ontwerp combineert lichte dagelijkse controles met diepere geautomatiseerde applicatietests op basis van kritikaliteit (Tier 1 tot en met Tier 3).

| Verificatieniveau | Wat wordt gecontroleerd | Wat het wel en niet bewijst | Aanbevolen frequentie |
| --- | --- | --- | --- |
| Niveau 1: Integriteitscheck | Checksums (SHA-256) en leesbaarheid van back-upbestanden | Bewijst dat opslag niet corrupt is; bewijst niet dat OS of DB start | Dagelijks (alle back-ups) |
| Niveau 2: Boot- en heartbeat-test | VM start op in geisoleerd test-VLAN en reageert op OS-heartbeat | Bewijst bootbaarheid van OS; bewijst geen applicatie- of dataconsistentie | Wekelijks (Tier-1 en Tier-2) |
| Niveau 3: Applicatie- en DB-validatie | Start van database-service, `DBCC CHECKDB` / consistentiecheck en poorttest | Bewijst dat database en kernservices schoon starten zonder corruptie | Wekelijks (Tier-1) / Maandelijks (Tier-2) |
| Niveau 4: Volledige bare-metal / externe restore | Werkelijke overdracht vanaf offsite of immutable copy naar schone hardware | Bewijst werkelijke herstelsnelheid (RTO) en beschikbaarheid van encryptiesleutels | Kwartaal (steekproef Tier-1) |

## Aanpak en sjabloon

Ontwerp een strikt geisoleerde testzone (sandbox-VLAN zonder routing naar productie) met voldoende tijdelijke compute- en storagecapaciteit. Automatiseer het opstarten in de juiste volgorde (bijvoorbeeld eerst Domain Controller en DNS, daarna database en applicatie), voer gerichte validatiescripts uit, log het resultaat inclusief gemeten hersteltijd en ruim de test-VM's daarna automatisch op.

```yaml
# Ontwerpsjabloon geautomatiseerde restore-verificatie (wekelijkse job)
restore_verification_job:
  name: "Tier1-Wekelijkse-Hersteltest"
  schedule: "zondag 02:00"
  isolation:
    network: "VLAN-999-Restore-Sandbox"
    egress_to_production: false
    dns_override: "intern-sandbox-dc"
  boot_order:
    - vm: "DC-01"
      checks: ["os_heartbeat", "tcp_port_389", "dns_query_intern"]
    - vm: "SQL-ERP-01"
      checks: ["service_mssql_running", "script_dbcc_checkdb_ok"]
    - vm: "APP-ERP-01"
      checks: ["http_health_200_ok", "login_testaccount_ok"]
  reporting:
    alert_on_failure: "beheer-incidentqueue"
    log_metrics: ["restore_duration_min", "backup_timestamp", "check_status"]
    cleanup_after_test: true
```

## Voorbeeld

Een Nederlandse onderwijsinstelling (ROC met 12.000 studenten) automatiseert de wekelijkse hersteltest voor de drie belangrijkste ketensystemen: Identity (Active Directory), het Studenten Informatie Systeem (SQL-database) en de digitale leeromgeving. De tests draaien elke zondagnacht direct vanaf de onveranderlijke back-upkopie in een gescheiden sandbox-VLAN.

```text output
Rapport Geautomatiseerde Back-upverificatie - ROC (Zondag 02:00 - 03:18)
- Bron            : Immutable Backup Copy (Offsite Locatie B)
- Isolatiecheck   : Sandbox-VLAN actief, 0 pakketten richting productie

Resultaten per systeem:
1. DC-01 (Identity)    : Boot 3m 10s | AD/DNS-check OK        | Status: GESLAAGD
2. SQL-SIS-01 (DB)     : Boot 5m 40s | DBCC CHECKDB 0 fouten  | Status: GESLAAGD
3. LMS-WEB-01 (App)    : Boot 4m 05s | HTTP /health 200 OK    | Status: GESLAAGD

Afwijking gedetecteerd:
- Encryptiesleutel-check voor archief-VM 'DOC-01' faalde (sleutel niet gesynchroniseerd
  in herstelkluis). Automatisch P2-ticket aangemaakt voor maandagochtend.

Gemeten keten-RTO      : 78 minuten (binnen vastgestelde RTO van 180 minuten)
Opruimactie            : Alle 4 test-VM's succesvol verwijderd om 03:20 uur.
```

## Veelvoorkomende fouten

- **Restore-test uitvoeren zonder netwerkisolatie**: een herstelde Domain Controller of mailserver die per ongeluk het productienetwerk raakt, veroorzaakt IP-conflicten, dubbele e-mails of AD-replicatieschade.
- **Alleen testen vanaf de lokale snelle schijf en nooit vanaf de offsite-kopie**: bij een echte brand is de lokale back-up verdwenen en blijkt de offsite-kopie onleesbaar of veel te traag.
- **Alleen controleren of de VM opstart**: een Linux- of Windows-VM kan keurig booten terwijl de database erop volledig corrupt is door het ontbreken van application-consistent snapshots.
- **Testrapporten niet koppelen aan incidentbeheer**: als mislukte hersteltests alleen in een e-mailmap belanden, blijft een defecte back-up maandenlang onopgemerkt.

## Controle achteraf

- Controleer of elke mislukte geautomatiseerde hersteltest automatisch een zichtbaar incident of alert genereert met een duidelijke eigenaar.
- Verifieer dat minstens eenmaal per kwartaal ook de externe of immutable kopie wordt meegenomen in een volledige restore-test.
- Controleer of de benodigde decryptiesleutels en herstelwachtwoorden buiten het primaire systeem beschikbaar zijn en mee worden getoetst.
- Bevestig dat auditlogboeken van geslaagde en mislukte hersteltests minimaal 12 maanden worden bewaard voor interne en externe audits.
---
id: ontwerp-cyber-crisismanagement-draaiboek
title: IT-crisisorganisatie en communicatiedraaiboek ontwerpen voor grootschalige uitval
category: ontwerp
subcategory: Governance en advies
description: Ontwerpsjabloon voor een gelaagde IT-crisisorganisatie, heldere beslisbevoegdheden en out-of-band communicatiekanalen tijdens een grootschalige storing of cyberaanval.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Governance, Continuiteit]
tags: [crisismanagement, draaiboek, communicatieplan, out-of-band, escalatie, cybercrisis, rollen, governance, incident-commander, bcp]
wp: [B1-K2-W1, B1-K2-W2]
related: [disaster-recovery-plan-bcp-sjabloon, business-impactanalyse-bia, ontwerp-ransomware-clean-room-recovery, ontwerp-offline-noodprocedures-handmatige-terugval]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Tijdens een grootschalige IT-storing of cyberaanval schiet het reguliere incidentproces tekort. Beslissingen moeten onder hoge tijdsdruk worden genomen (zoals het loskoppelen van de internetverbinding of het informeren van toezichthouders), terwijl e-mail en chatdiensten vaak zelf zijn uitgevallen. Een vooraf ontworpen crisisorganisatie en communicatiedraaiboek voorkomen chaos, dubbel werk en tegenstrijdige berichtgeving.

## Gelaagde crisisstructuur en beslisbevoegdheid

Een effectief crisisontwerp scheidt technische uitvoering van tactische coordinatie en strategische besluitvorming. Zo worden techneuten niet continu onderbroken door directievragen en houdt het bestuur overzicht op continuiteit, juridische plichten en reputatie.

| Crisislaag | Samenstelling | Kerntaak | Typische beslissingen |
| --- | --- | --- | --- |
| Strategisch (Crisisteam / GBT) | Directie, CISO, Juridisch, Communicatie | Bestuurlijke koers, externe verantwoording en wettelijke meldingen | Melding Autoriteit Persoonsgegevens / NIS2, persbericht, noodbudget |
| Tactisch (IT-Crisiscoordinatie) | IT-manager, Incident Commander, Proceseigenaren | Prioritering herstelvolgorde, afstemming business en leveranciers | Activeren DR-locatie, inzet extern IR-team, vrijgave noodprocedures |
| Operationeel (Herstelteams) | Systeembeheerders, Netwerk, Security, Servicedesk | Technische isolatie, onderzoek, herstel en gebruikerscommunicatie | Netwerksegment isoleren, Clean Room starten, back-ups terugzetten |

## Aanpak en sjabloon

Leg de opschalingscriteria helder vast (wanneer wordt een P1-incident een crisis?), benoem voor elke rol zowel een primaire functionaris als een vervanger, en richt vooraf **out-of-band** communicatie in (onafhankelijk van het eigen bedrijfsnetwerk, Active Directory en Microsoft 365). Spreek een vast vergaderritme (battle rhythm) af zodat elke laag op vaste momenten wordt bijgepraat.

```text safe
Sjabloon IT-Crisisdraaiboek en Communicatiematrix
1. Opschalingsdrempel (activatie crisisorganisatie):
   - Uitval van >= 1 Tier-1 dienst langer dan 2 uur OF
   - Bevestigde cyberaanval / ransomware / vermoeden datalek met grote impact
2. Out-of-Band (OOB) voorzieningen (buiten eigen IT-omgeving):
   - Communicatie : Vooraf ingerichte beveiligde OOB-chatgroep + telefonische brug
   - Documentatie : Offline versleutelde USB + geprinte noodmap bij crisiscoordinator
   - Contactlijst : 24/7 nummers van directie, IR-partner, verzekeraar, AP, NCSC/CERT
3. Vast overlegritme (Battle Rhythm - eerste 24 uur):
   - Elk heel uur      : Operationeel -> Tactisch (korte statusupdate, max 10 min)
   - Elke 2 uur        : Tactisch -> Strategisch (beslispunten en verwachte hersteltijd)
   - Elke 4 uur        : Medewerkers- en klantupdate (ook als er nog geen oplossing is)
4. Vastlegging (Logboek):
   - Een vaste logger noteert elk besluit met tijdstip, eigenaar en motivatie
```

## Voorbeeld

Een Nederlandse gemeente (65.000 inwoners) activeert het crisisdraaiboek nadat op dinsdagochtend verdachte versleutelingsactiviteit wordt gemeld op een bestandsserver en de primaire e-mailomgeving uit voorzorg wordt afgeschakeld. Dankzij de vooraf ingerichte structuur verloopt de opschaling gecontroleerd.

```text output
Tijdslijn crisisrespons - Gemeente (eerste 4 uur)
- 08:15 Detectie door SOC; beheerder escaleert naar Incident Commander (P1 -> Crisis).
- 08:25 Out-of-band chatgroep en telefoonbrug geactiveerd (buiten eigen netwerk).
- 08:35 Tactisch team besluit tot isolatie van het getroffen server-VLAN en schakelt
        extern Incident Response-team in via vooraf afgesloten retainer-contract.
- 09:00 Strategisch team bijeen: burgemeester/gemeentesecretaris geinformeerd;
        juridisch adviseur start 72-uursklok beoordeling meldplicht datalek (AP).
- 09:30 Eerste gecontroleerde bericht naar medewerkers via SMS-alert en externe
        statuspagina: "Storing in onderzoek, schakel over op papieren balie-noodprocedure."
- 11:00 Vast logboek bevat 14 tijdgestempelde besluiten; technische teams werken
        ongestoord aan Clean Room-analyse zonder ad-hoc telefoontjes uit het MT.
```

## Veelvoorkomende fouten

- **Crisisdraaiboek alleen op SharePoint of de eigen fileserver bewaren**: precies op het moment dat het netwerk platligt of versleuteld is, kan niemand bij het draaiboek of de telefoonnummers.
- **Geen vervangers aanwijzen voor sleutelrollen**: als de enige Incident Commander onbereikbaar is, valt de coordinatie in de cruciale eerste twee uur stil.
- **Technici direct laten rapporteren aan bestuurders en pers**: dit vertraagt het herstel enorm en vergroot de kans op ongetoetste, tegenstrijdige uitspraken.
- **Wachten met communiceren tot de oplossing bekend is**: stilte leidt tot geruchten, paniek bij medewerkers en overbelasting van de servicedesk.

## Controle achteraf

- Controleer of de fysieke noodmap en de out-of-band contactlijsten minstens elk kwartaal zijn gecontroleerd op vertrokken of gewijzigde medewerkers.
- Verifieer dat elk lid van het crisisteam de out-of-band communicatie-app vooraf heeft geinstalleerd en getest.
- Controleer of wettelijke meldtermijnen (zoals AVG/AP binnen 72 uur en NIS2/sectorale meldplichten) expliciet in de checklist staan.
- Oefen het volledige communicatie- en opschalingsdraaiboek minstens eenmaal per jaar in een tabletop-oefening met directie en IT.
---
id: ontwerp-offline-noodprocedures-handmatige-terugval
title: Handmatige terugvalprocedures ontwerpen wanneer primaire IT-systemen volledig uitvallen
category: ontwerp
subcategory: Continuiteit
description: Praktische richtlijn en sjabloon voor offline noodprocedures en handmatige terugval zodat kritieke bedrijfsprocessen veilig kunnen doordraaien zonder IT.
kind: template
platform: Platformonafhankelijk
difficulty: beginner
tech: [Architectuur, Continuiteit]
tags: [noodprocedure, fallback, offline-werken, handmatige-terugval, bcp, continuiteit, noodmap, reconciliatie, uitval, bedrijfsproces]
wp: [B1-K2-W1, B1-K2-W2]
related: [business-impactanalyse-bia, disaster-recovery-plan-bcp-sjabloon, ontwerp-cyber-crisismanagement-draaiboek, ontwerp-rto-rpo-wrt-mtd-samenhang]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Zelfs de best ontworpen IT-infrastructuur kan uren of dagen onbereikbaar zijn door een grote stroomstoring, glasvezelbreuk of cyberaanval. Voor processen die niet stil mogen vallen (zoals zorgverlening, logistieke afhandeling of baliedienstverlening) is een handmatige terugvalprocedure (manual fallback) onmisbaar. Een goed ontwerp beschrijft niet alleen hoe medewerkers zonder computers doorwerken, maar ook hoe alle offline vastgelegde gegevens na herstel foutloos worden overgenomen in het systeem.

## Ontwerpelementen van een offline terugvalprocedure

Een handmatige noodprocedure mag geen improvisatie zijn. Medewerkers moeten direct kunnen terugvallen op vooraf voorbereide formulieren, actuele offline basisgegevens en heldere grenzen voor wat wel en niet mag tijdens uitval.

| Onderdeel | Ontwerpeis | Waarom cruciaal |
| --- | --- | --- |
| Start- en stopcriterium | Duidelijk beslispunt (bijv. uitval > 30 min) en wie de noodprocedure afkondigt | Voorkomt dat de helft van het team nog op papier werkt terwijl IT al hersteld is |
| Minimale offline dataset | Periodieke, versleutelde of geprinte momentopname van kerngegevens | Zonder actuele klant-, rooster- of medicatielijst is veilig doorwerken onmogelijk |
| Gestandaardiseerde noodformulieren | Voorgedrukte papieren formulieren of offline invulbestanden met verplichte velden | Voorkomt onvolledige notities op losse briefjes die later niet in te voeren zijn |
| Beperkte bevoegdheden (noodmodus) | Expliciete lijst van handelingen die tijdelijk worden uitgesteld (bijv. grote betalingen) | Beperkt financiele, juridische en veiligheidsrisico's zonder geautomatiseerde controles |
| Reconciliatieplan (invoer achteraf) | Vaste procedure en prioritering om noodregistraties terug in het systeem te zetten | Voorkomt dataverlies, dubbele invoer en een onbeheersbare WRT na herstel |

## Aanpak en sjabloon

Ontwerp de noodprocedure altijd samen met de medewerkers op de werkvloer, niet alleen vanuit de IT-afdeling. Houd de instructie kort (maximaal twee pagina's per proces), bewaar een actuele papieren versie op elke locatie en spreek af hoe vaak de offline basislijst (zoals dagroosters of uitgifteoverzichten) automatisch wordt ververst en beveiligd opgeslagen.

```text safe
Sjabloon Handmatige Terugvalprocedure (per kritiek proces)
Procesnaam        : [Bijv. Medicatie-uitgifte / Balie-afhandeling / Goederenontvangst]
Activering        : Bij IT-uitval > 30 min na melding door teamleider / crisisleider
Locatie noodmap   : [Fysieke afsluitbare kast + locatie offline noodlaptop]
Benodigde middelen:
  - Geprinte formulieren (minimaal voor 48 uur verbruik)
  - Laatste offline daglijst (automatisch gegenereerd om 06:00 uur)
  - Telefoonlijst noodnummers en alternatieve betaal- of meldmethoden
Werkwijze tijdens uitval:
  1. Gebruik uitsluitend genummerde noodformulieren (noteer datum, tijd, paraaf).
  2. Voer alleen urgente kernhandelingen uit; stel niet-urgente wijzigingen uit.
  3. Bewaar ingevulde formulieren centraal in de rode verzamelmap (privacy/AVG).
Herstel en reconciliatie (na vrijgave IT):
  1. Stop direct met papieren formulieren na officieel sein 'Systeem vrijgegeven'.
  2. Voer verzamelde formulieren in chronologische volgorde in (4-ogen controle).
  3. Vernietig tijdelijke papieren persoonsgegevens veilig na controle en akkoord.
```

## Voorbeeld

Een Nederlandse verpleeghuis- en thuiszorgorganisatie ontwerpt een offline terugvalprocedure voor het Elektronisch Clientendossier (ECD) en de medicatietoediening. Omdat een uitval direct gevolgen heeft voor de patientveiligheid, mag de zorg geen minuut stagneren.

```text output
Praktijkontwerp Offline Terugval - Zorglocatie (120 bewoners)
- Offline dataset   : Elke nacht om 04:00 uur wordt automatisch een versleutelde PDF
                      met actuele medicatielijsten en allergieen naar 1 lokale
                      noodlaptop per afdeling (zonder internet) gesynchroniseerd.
- Fysieke noodmap   : In de afgesloten medicijnkamer liggen 200 genummerde papieren
                      toedienlijsten, pennen en de gelamineerde instructiekaart.
- Uitvoering uitval : Bij uitval > 20 min opent de dienstdoende verpleegkundige de
                      noodlaptop (via noodcode in verzegelde envelop), print de
                      daglijst op de lokale USB-printer en tekent toediening op papier af.
- Na IT-herstel     : Binnen 4 uur (WRT) worden alle afgetekende papieren lijsten
                      met dubbele controle overgenomen in het ECD en daarna via de
                      vertrouwelijk-papierbak vernietigd.
```

## Veelvoorkomende fouten

- **Offline nooddata op het eigen netwerk opslaan**: een PDF-export die op dezelfde netwerkschijf staat als de uitgevallen applicatie is onbereikbaar tijdens de storing.
- **Privacy en beveiliging vergeten bij papier**: rondslingerende papieren klant- of patientlijsten veroorzaken direct een datalek, ook tijdens een noodsituatie.
- **Geen plan voor het inhalen van achterstand (reconciliatie)**: losse kladbriefjes zonder tijdstempel en volgnummer leiden na herstel tot dubbele transacties en fouten in de administratie.
- **Noodprocedure nooit oefenen met nieuwe medewerkers**: pas tijdens een echte storing blijkt dat niemand weet waar de noodmap ligt of wat het wachtwoord van de noodlaptop is.

## Controle achteraf

- Controleer of de fysieke noodmap op elke werklocatie aanwezig, compleet en actueel is.
- Verifieer dat de offline basisdataset (indien gebruikt) daadwerkelijk onafhankelijk van het primaire netwerk en de primaire Identity Provider toegankelijk is.
- Test halfjaarlijks met een korte praktijkoefening (bijvoorbeeld 1 uur) of medewerkers het noodformulier foutloos kunnen invullen en daarna kunnen overzetten.
- Controleer of de vernietiging van tijdelijke papieren persoonsgegevens na herstel is geborgd volgens het AVG-beleid.
---
id: ontwerp-capaciteitsmanagement-seizoenspieken
title: Capaciteitsontwerp voor voorspelbare piekbelasting en seizoenspieken
category: ontwerp
subcategory: Infrastructuurontwerp
description: Rekenmethode en architectuuraanpak om infrastructuur en applicaties tijdig te schalen voor voorspelbare piekmomenten zoals tentamenweken, Black Friday en maandafsluitingen.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Infrastructuur, Continuiteit]
tags: [capaciteitsmanagement, piekbelasting, seizoenspiek, autoscaling, loadtesting, wachtrij, tentamenweek, black-friday, performance, bottleneck]
wp: [P2-K1-W1, P2-K2-W1]
related: [capaciteitsplanning, sli-slo-errorbudget-ontwerpen, ontwerp-graceful-degradation-circuit-breaker, failover-architectuur-actief-actief-passief]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Veel grootschalige prestatieproblemen ontstaan niet door onverwachte defecten, maar door volledig voorspelbare piekbelasting: duizenden studenten die om 09:00 uur tegelijk een digitaal tentamen starten, consumenten tijdens Black Friday of salaris- en maandafsluitingen. Zonder gericht capaciteitsontwerp raken databases, verbindingen of externe licenties binnen seconden verzadigd. Door pieken vooraf door te rekenen en te testen voorkom je uitval zonder het hele jaar voor overcapaciteit te betalen.

## Schaalstrategieen voor voorspelbare pieken

Reactief autoscalen op basis van CPU-belasting is vaak te traag voor steile pieken (thundering herd), omdat nieuwe instanties pas na enkele minuten opgewarmd zijn. Voor voorspelbare pieken combineer je daarom vooraf geplande schaling met belastingdemping.

| Strategie | Werking | Sterk punt | Beperking / aandachtspunt |
| --- | --- | --- | --- |
| Scheduled Pre-scaling | Capaciteit vooraf opschalen op vaste datum en tijdstip | Direct beschikbaar bij plotselinge piekstart (09:00 uur) | Vereist tijdige afschaling na piek om kosten te beheersen |
| Horizontale schaling (stateless) | Extra web- en applicatie-instanties achter load balancer | Goed schaalbaar en flexibel in cloud of containers | Verschuift het knelpunt vaak naar database of sessieopslag |
| Verticale schaling (stateful) | Tijdelijk zwaardere CPU/RAM/IOPS op database tijdens piek | Snel toepasbaar op relationele databases zonder codewijziging | Vaak kort herstartvenster nodig; heeft een fysiek plafond |
| Caching en Read-Replica's | Leesverkeer afvangen met CDN, Redis of lees-replica's | Ontlast primaire database met 60 tot 90 procent | Cache moet vooraf worden opgewarmd (cache warming) |
| Wachtrij / Virtual Waiting Room | Instroom geleidelijk doseren bij extreme kortstondige piek | Beschermt backend tegen instorten bij onverwachte uitschieters | Alleen inzetbaar waar korte wachttijd acceptabel is |

## Aanpak en sjabloon

Start minimaal zes tot acht weken voor een grote piek met het analyseren van historische piekdata en verwachte groei. Vertaal gebruikersaantallen naar concrete belasting per laag (requests per seconde, gelijktijdige logins, database-connecties, bandbreedte en externe API-limieten) en valideer het geheel met een realistische belastingtest op 125 tot 150 procent van de verwachte piek.

```text safe
Ontwerp- en rekensjabloon Piekcapaciteit
1. Belastingprofiel vaststellen:
   - N_gebruikers     = gelijktijdig actieve gebruikers op piekmoment
   - Login_burst      = aantal logins in eerste 5 minuten (vaak de zwaarste piek)
   - Req_per_sec      = (N_gebruikers x acties_per_minuut) / 60
   - Ontwerpdoel      = berekende piek x 1,30 (30% veiligheidsmarge)

2. Ketenanalyse op verborgen limieten (per laag):
   - Netwerk / Firewall : NAT-poorten, TLS-handshakes/sec, bandbreedte (Mbps)
   - Identity (SSO/MFA) : token-uitgifte per seconde, rate-limits leverancier
   - Applicatie         : aantal instanties, threadpools, geheugen per sessie
   - Database           : max_connections, IOPS, lock-contention op schrijf-tabellen

3. Uitvoeringsplan piekvenster:
   - T-24 uur : Change freeze actief (geen nieuwe releases of grote patches)
   - T-2 uur  : Scheduled pre-scaling uitvoeren + cache opwarmen
   - T+0      : Live monitoring op P95 latency, foutpercentage en DB-connecties
   - T+24 uur : Terugschalen naar normaalprofiel + evaluatie gemeten piekwaarden
```

## Voorbeeld

Een Nederlandse hogeschool bereidt het digitale toetsplatform voor op de centrale tentamenweek, waarin op maandagochtend om 09:00 uur exact 4.500 studenten binnen drie minuten tegelijk inloggen via SSO en hun toets openen. Uit eerdere metingen blijkt dat een enkele applicatienode 400 gelijktijdige studenten comfortabel aankan bij maximaal 65 procent belasting.

```text output
Capaciteitsberekening Tentamenweek - Hogeschool (4.500 gelijktijdige studenten)
- Doelbelasting met 30% marge : 4.500 x 1,30 = 5.850 studenten
- Login-piek (eerste 3 min)   : 4.500 / 180 s = 25 logins/sec (piek 40/sec)

Dimensionering per laag:
1. Applicatielaag : 5.850 / 400 = 15 nodes (normaal: 4 nodes)
   Actie: scheduled pre-scaling op zondag 22:00 uur naar 16 nodes (N+1).
2. Database       : Primaire DB tijdelijk opgeschaald van 8 naar 16 vCPU + 2 read-replica's;
   connection pool verhoogd van 500 naar 1.500 verbindingen.
3. Netwerk & SSO  : Firewall-sessielimiet gecontroleerd; SSO-leverancier vooraf aangemeld
   voor verhoogde rate-limit (50 tokens/sec).
4. Loadtest (T-14 dagen): 6.000 gesimuleerde studenten -> P95 responstijd 310 ms (< 500 ms),
   0% fouten. Gevonden bottleneck (trage export-query op mediatabel) tijdig opgelost.
```

## Veelvoorkomende fouten

- **Vertrouwen op reactieve autoscaling bij een harde starttijd**: als 4.000 gebruikers om precies 09:00 uur klikken, is het platform al gecrasht voordat de eerste extra VM in 4 minuten is opgestart.
- **Alleen CPU en RAM berekenen en zachte limieten vergeten**: database-connectiepools, NAT-poortlimieten op firewalls, threadpools of API rate-limits van externe leveranciers lopen vaak veel eerder vol dan CPU.
- **Een koude cache gebruiken aan het begin van de piek**: als de cache leeg is bij de start van de drukte, schiet 100% van de aanvragen alsnog direct door naar de database (cache stampede).
- **Nog snel een applicatie-update uitrollen vlak voor de piek**: zonder change freeze vlak voor het piekvenster introduceer je ongeteste vertragingen of bugs op het slechtst mogelijke moment.

## Controle achteraf

- Controleer of de volledige keten (inclusief SSO, firewall, database en externe koppelingen) is meegenomen in de capaciteitsberekening en niet alleen de webservers.
- Verifieer dat minstens twee weken voor de piek een realistische loadtest is uitgevoerd op minimaal 125 procent van de verwachte belasting.
- Controleer of een change freeze en een terugschaal-datum voor na de piek zijn ingepland in het wijzigingsbeheer.
- Leg de werkelijk gemeten piekwaarden na afloop vast als nieuwe referentie voor de volgende seizoenspiek.
