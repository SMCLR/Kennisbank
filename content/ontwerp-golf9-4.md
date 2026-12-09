---
id: ontwerp-monoliet-versus-microservices-keuze
title: Monoliet, modulaire monoliet en microservices afwegen in een applicatieontwerp
category: ontwerp
subcategory: Architectuur
description: Keuzekader om op basis van teamgrootte, domeincomplexiteit en schaalbehoefte te kiezen tussen een klassieke monoliet, modulaire monoliet of microservices.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Applicatieontwerp, Microservices]
tags: [monoliet, modulaire-monoliet, microservices, applicatiearchitectuur, ddd, bounded-context, schaalbaarheid, teamtopologie]
wp: [P2-K1-W1, P2-K2-W1]
related: [ontwerp-containerplatform-docker-vs-kubernetes-keuze, ontwerp-event-driven-architectuur-message-broker, ontwerp-legacy-applicatie-strangler-fig-migratie, ontwerp-api-gateway-integratiearchitectuur]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De keuze tussen een monoliet, een modulaire monoliet en microservices bepaalt voor jaren de ontwikkelsnelheid, operationele kosten en foutgevoeligheid van een applicatielandschap. Met een gestructureerde afweging voorkom je dat een klein team vastloopt in gedistribueerde complexiteit, of dat een groeiende organisatie klem komt te zitten in een onbeheersbare codebasis.

## Ontwerpprincipes en afwegingen

Een architectuurstijl kies je niet op basis van trends, maar op basis van organisatiestructuur (Wet van Conway), onafhankelijke schaalbehoefte en releasecadans. Een modulaire monoliet biedt voor de meeste MKB- en middelgrote organisaties de beste balans: strikte domeingrenzen binnen één deployable artefact, zonder de netwerklatentie en operationele overhead van gedistribueerde services.

| Criterium | Klassieke monoliet | Modulaire monoliet | Microservices |
| --- | --- | --- | --- |
| Deployment-eenheid | Eén applicatiepakket | Eén pakket met gescheiden modules | Meerdere onafhankelijke services |
| Datamodel | Gedeelde database zonder strikte grenzen | Gedeelde database met gescheiden schema's | Database per service (eigen eigenaarschap) |
| Teamgrootte | 1 klein team (2 tot 6 ontwikkelaars) | 1 tot 3 teams (5 tot 20 ontwikkelaars) | Meerdere autonome teams (20+ ontwikkelaars) |
| Operationele complexiteit | Laag (eenvoudige CI/CD en monitoring) | Laag tot gemiddeld | Hoog (service discovery, tracing, netwerkfalen) |
| Onafhankelijk schalen | Alleen als geheel opschalen | Beperkt tot hele applicatie | Per service fijnmazig schaalbaar |

## Aanpak en sjabloon

Doorloop bij elk nieuw applicatieontwerp of grote herbouw een vaste beslisroute. Begin standaard met een modulaire monoliet en splits pas onderdelen af naar een aparte service wanneer er aantoonbare frictie is op schaalbaarheid, teamautonomie of compliance.

```text safe
Beslismodel applicatiearchitectuur (ontwerpsjabloon)
1. Domeinanalyse (Bounded Contexts):
   - Identificeer kerndomeinen (bijv. Klantbeheer, Facturatie, Planning, Rapportage).
   - Bepaal welke domeinen een eigen wijzigingssnelheid of dataretentie hebben.
2. Organisatiecheck:
   - Aantal ontwikkelteams: [1 / 2-3 / 4+]
   - Beschikbaar platformteam voor Kubernetes, observability en CI/CD: [Ja / Nee]
3. Technische drukfactoren (score 0-2 per punt):
   - Extreem uiteenlopende schaalprofielen per module: [0/1/2]
   - Strikte isolatie-eisen (bijv. AVG/BIO-zone of PCI-DSS): [0/1/2]
   - Noodzaak tot verschillende programmeertalen/runtimes: [0/1/2]
4. Architectuurkeuze:
   - Score 0-2 en < 3 teams  -> Modulaire monoliet (1 repo, strikte module-API's)
   - Score 3-4 of compliance -> Modulaire monoliet + 1 tot 2 geïsoleerde services
   - Score 5-6 en 4+ teams   -> Microservices met API-gateway en centrale observability
```

## Voorbeeld

Een Nederlandse onderwijsinstelling met één ontwikkelteam van zeven medewerkers wil een nieuw studentenportaal bouwen met inschrijving, roosterweergave, cijferadministratie en PDF-diplomageneratie. Tijdens de ontwerpfase wordt overwogen om tien microservices op Kubernetes te draaien, maar een platformteam ontbreekt. Na toepassing van het beslismodel kiest de architect voor een modulaire monoliet met één aparte worker-service voor zware PDF-generatie.

```text output
Architectuurbesluit Studentenportaal (Onderwijsinstelling):
- Teamcapaciteit      : 7 ontwikkelaars, 1 infrastructuurbeheerder (geen K8s-team)
- Domeinmodules       : Inschrijving, Rooster, Cijfers, Notificaties
- Isolatiebehoefte    : Alleen PDF-generatie piekt tijdens examenweken (CPU-intensief)

Gekozen ontwerp:
- Kernapplicatie      : Modulaire monoliet (4 gescheiden modules, eigen DB-schema per module)
- Aparte worker       : 1 container-service voor asynchrone PDF-generatie via queue
- Deployment          : 2 pipelines i.p.v. 10; 1 centrale log- en metricsoplossing
- Resultaat           : 60% lagere beheerlast, duidelijke voorbereiding op latere afsplitsing
```

## Veelvoorkomende fouten

- **Een gedistribueerde monoliet bouwen**: services opsplitsen terwijl ze dezelfde databasetabellen delen en gelijktijdig gedeployed moeten worden; dit combineert de nadelen van beide werelden.
- **Te vroeg kiezen voor microservices**: een klein team verliest maanden aan netwerkbeveiliging, distributed tracing en lokale ontwikkelomgevingen zonder functionele winst.
- **Geen modulegrenzen afdwingen in een monoliet**: zonder automatische architectuurtests (zoals controle op ongeoorloofde imports of cross-schema queries) vervalt een modulaire monoliet snel in spaghetti-code.
- **Netwerklatentie en gedeeltelijk falen onderschatten**: synchrone ketens van vijf microservices achter elkaar verlagen de totale beschikbaarheid drastisch zodra één service traag wordt.

## Controle achteraf

- Controleer of de gekozen architectuur aansluit bij het aantal ontwikkelteams en de beschikbare beheercapaciteit.
- Verifieer dat elke module of service expliciet data-eigenaarschap heeft en dat andere modules alleen via gedefinieerde interfaces of events communiceren.
- Leg de architectuurkeuze, inclusief redenen om bepaalde opties af te wijzen, vast in een Architecture Decision Record (ADR).
---
id: ontwerp-event-driven-architectuur-message-broker
title: Event-driven architectuur ontwerpen met message queues, topics en idempotente consumers
category: ontwerp
subcategory: Architectuur
description: Ontwerprichtlijnen voor asynchrone integratie met een message broker, inclusief keuze tussen queues en topics, foutafhandeling en idempotentie.
kind: reference
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, Messaging, Integratie]
tags: [event-driven, message-broker, queue, topic, pub-sub, idempotentie, dead-letter-queue, outbox-patroon, asynchroon]
wp: [P2-K1-W1, P2-K2-W1]
related: [ontwerp-applicatie-integratie-api-bestandsuitwisseling-queue, ontwerp-batch-vs-realtime-integratie-patronen, ontwerp-monoliet-versus-microservices-keuze, ontwerp-api-gateway-integratiearchitectuur]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In een event-driven architectuur communiceren applicaties asynchroon via een message broker in plaats van directe, synchrone aanroepen. Dit voorkomt kettingreacties bij uitval, vangt verkeerspieken op en ontkoppelt zenders van ontvangers. Een goed ontwerp voorkomt berichtverlies, dubbele verwerking en onzichtbare fouten in achtergrondprocessen.

## Ontwerpprincipes en afwegingen

Bij het ontwerpen van messaging kies je eerst het communicatiepatroon (point-to-point queue of publish/subscribe topic) en vervolgens de leveringsgarantie. Omdat netwerken onbetrouwbaar zijn, bieden brokers in de praktijk meestal `at-least-once` levering: een bericht kan meer dan één keer aankomen. Daarom moeten consumers altijd idempotent worden ontworpen.

| Concept | Werking | Geschikt voor | Aandachtspunt |
| --- | --- | --- | --- |
| Queue (Point-to-Point) | Eén consument verwerkt elk bericht uit de wachtrij | Taakverdeling, opdrachten (commands), werklastbuffer | Consumer-scaling via competing consumers |
| Topic (Pub/Sub) | Meerdere abonnees ontvangen een kopie van elk event | Domeinevents (bijv. `OrderGeplaatst`, `KlantGewijzigd`) | Schema-evolutie beheren voor alle abonnees |
| Dead-Letter Queue (DLQ) | Vangt berichten op die na N retries falen | Poison messages isoleren zonder de wachtrij te blokkeren | Monitoring en herverwerkingsprocedure verplicht |
| Transactional Outbox | Schrijft event in dezelfde DB-transactie als de data | Voorkomen van verloren events na DB-commit | Achtergrondproces (relay) publiceert naar broker |

## Aanpak en sjabloon

Leg voor elk event-contract niet alleen de JSON-structuur vast, maar ook het bezorgmodel, de retry-strategie en de manier waarop dubbele berichten worden herkend. Gebruik een uniek `event_id` en een `correlation_id` om transacties over meerdere systemen heen te kunnen volgen.

```yaml
# Ontwerpsjabloon event-contract en broker-configuratie
event_contract:
  name: order.bevestigd.v1
  pattern: pub-sub-topic
  producer: order-service
  consumers:
    - magazijn-service
    - facturatie-service
    - klantnotificatie-service
  delivery_guarantee: at-least-once
  ordering_key: order_id
  schema:
    required_headers: [event_id, occurred_at, correlation_id, schema_version]
    payload_fields: [order_id, klant_id, totaalbedrag_cent, valuta]

foutafhandeling:
  retry_policy:
    max_attempts: 5
    backoff: exponential (2s, 4s, 8s, 16s, 32s)
  dead_letter_queue: dlq.order.bevestigd.v1
  alert_threshold: "> 0 berichten in DLQ binnen 5 minuten"
  idempotency_strategy: "Unieke tabel processed_events(event_id) in consumer-DB"
```

## Voorbeeld

Een Nederlandse logistieke MKB-onderneming verwerkt dagelijks 18.000 pakketorders. Voorheen riep de webshop synchroon het WMS, het facturatiesysteem en de e-mailservice aan; bij onderhoud aan het facturatiesysteem vielen alle bestellingen stil. In het nieuwe ontwerp publiceert de order-service via het Outbox-patroon een `order.bevestigd.v1` event op een topic, waarna drie onafhankelijke consumers het bericht verwerken.

```text output
Event-flow Orderverwerking (Logistiek MKB):
1. Order-service slaat order + outbox-record op in 1 lokale DB-transactie (12 ms).
2. Outbox-relay publiceert event_id=evt-90481 naar topic 'order.bevestigd.v1'.
3. Consumers ontvangen eigen kopie op hun subscription:
   - magazijn-service   : maakt picklijst aan, registreert evt-90481 (OK)
   - notificatie-service: verstuurt bevestigingsmail, registreert evt-90481 (OK)
   - facturatie-service : onderhoudsvenster actief -> berichten bufferen 45 min in queue
4. Na onderhoud verwerkt facturatie-service de wachtrij zonder dataverlies.
5. Netwerk-retry levert evt-90481 nogmaals af -> consumer ziet bestaande key -> genegeerd.
```

## Veelvoorkomende fouten

- **Geen idempotente consumers bouwen**: bij een netwerktimeout na verwerking wordt het bericht opnieuw aangeboden, wat leidt tot dubbele facturen of dubbele zendingen.
- **Dual-write zonder Outbox-patroon**: eerst naar de database schrijven en daarna een losse call naar de broker doen; als de applicatie tussentijds crasht, ontstaat blijvende inconsistentie.
- **Dead-Letter Queue inrichten zonder bewaking**: berichten stapelen zich wekenlang op in de DLQ zonder dat iemand het merkt, waardoor bedrijfsprocessen stilvallen.
- **Grote bestanden via de message broker sturen**: het meesturen van megabytes aan PDF's of afbeeldingen verstopt de broker; sla het bestand op in Object Storage en stuur alleen de referentie mee (Claim-Check-patroon).

## Controle achteraf

- Controleer of elke consumer dubbele berichten veilig kan verwerken door een herleveringstest uit te voeren met hetzelfde `event_id`.
- Verifieer dat voor elke queue een maximale retry-limiet, exponentiële backoff en een gemonitorde Dead-Letter Queue zijn ingericht.
- Bevestig dat alle events versiebeheer hebben (`v1`, `v2`) en een `correlation_id` bevatten voor end-to-end logging.
---
id: ontwerp-caching-strategie-redis-invalidation
title: Caching-architectuur ontwerpen: cache-aside, write-through, TTL en cache-invalidatie
category: ontwerp
subcategory: Infrastructuurontwerp
description: Ontwerpkader voor applicatiecaching met keuze van lees- en schrijfpatronen, TTL-beleid, invalidatiestrategie en bescherming tegen cache-stampedes.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Caching, Performance]
tags: [caching, redis, cache-aside, write-through, ttl, cache-invalidatie, cache-stampede, latency, performance]
wp: [P2-K1-W1, P2-K2-W1]
related: [ontwerp-database-sharding-partitioning-read-replicas, ontwerp-database-keuzematrix-sql-nosql-cloud, ontwerp-api-gateway-integratiearchitectuur, ontwerp-event-driven-architectuur-message-broker]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een caching-laag (zoals Redis of Valkey) verlaagt de responstijd van leesintensieve applicaties en ontlast de primaire database tijdens piekbelasting. Zonder doordachte invalidatie- en foutstrategie veroorzaakt caching echter verouderde gegevens (stale data), geheugenuitputting of juist een plotselinge overbelasting van de database bij een koude cache.

## Ontwerpprincipes en afwegingen

Caching werkt het best voor gegevens die vaak worden gelezen, relatief weinig veranderen en enige mate van tijdelijke veroudering mogen hebben. Voor strikt financiële saldi of voorraadaftrek bij afrekenen blijft de primaire database leidend. Kies het schrijf- en leespatroon bewust per datatype.

| Patroon | Werking | Voordeel | Nadeel |
| --- | --- | --- | --- |
| Cache-Aside (Lazy Loading) | Applicatie leest cache; bij miss leest DB en vult cache | Alleen gevraagde data in geheugen; cache-uitval overleefbaar | Eerste aanvraag is traag; kans op stale data tot TTL |
| Read-Through | Cache-laag haalt zelf data uit DB bij een miss | Eenvoudigere applicatielogica | Vereist specifieke cache-provider of wrapper |
| Write-Through | Applicatie schrijft synchroon naar cache én DB | Cache is altijd actueel na schrijfactie | Hogere schrijflatentie; veel ongelezen data in cache |
| Write-Behind (Write-Back) | Applicatie schrijft naar cache; cache spoelt asynchroon naar DB | Zeer hoge schrijfdoorvoer | Risico op dataverlies bij uitval van de cache-node |

## Aanpak en sjabloon

Definieer per gecachete entiteit de sleutelstructuur (key naming), maximale levensduur (TTL), invalidatiemethode en het eviction-beleid (zoals `allkeys-lru`). Voeg altijd willekeurige spreiding (jitter) toe aan TTL-waarden om te voorkomen dat duizenden sleutels op exact hetzelfde moment verlopen en de database overspoelen (cache stampede).

```text safe
Ontwerpsjabloon Caching-beleid per entiteit
1. Key-conventie:
   <omgeving>:<domein>:<entiteit>:<versie>:<id>
   Voorbeeld: prod:catalogus:product:v2:48291

2. Beleid per datatype:
   - Productcatalogus  : Cache-Aside | TTL 15 min + 0-120s jitter | Event-invalidatie bij prijswijziging
   - Gebruikerssessies : Write-Through | TTL 30 min sliding | Geen eviction (aparte Redis-instantie)
   - Rapportagetotalen : Cache-Aside | TTL 5 min | Single-flight lock tegen stampede

3. Geheugen- en foutbeleid:
   - Maxmemory limiet  : 75% van beschikbaar RAM (ruimte voor snapshots/replicatie)
   - Eviction policy   : allkeys-lru (alleen voor puur heropbouwbare cache-data)
   - Fallback bij uitval: Circuit breaker omzeilt cache en past rate limiting toe op DB
```

## Voorbeeld

Een Nederlandse zorgvergelijkingsportal krijgt tijdens het overstapseizoen in december twintig keer zoveel bezoekers. De polisvoorwaarden en premieberekeningen veroorzaken 95% CPU-belasting op de PostgreSQL-database. Door polisgegevens via Cache-Aside met een TTL van 10 minuten (plus jitter) en een single-flight lock in een Redis-cluster te plaatsen, daalt de databasebelasting drastisch en blijft de laadtijd onder 120 ms.

```text output
Effectmeting Caching-ontwerp (Zorgportal piekseizoen):
- Verkeersprofiel    : 4.500 leesverzoeken/sec, 12 wijzigingen/uur (polis-updates)
- Cache-hit ratio    : 96,4% na 10 minuten warmdraaien
- Database CPU       : gedaald van 95% naar 18%
- Gemiddelde latency : gedaald van 680 ms naar 42 ms (p95: 115 ms)
- Invalidatie        : Bij premie-update publiceert CMS een invalidatie-event op key-prefix
- Stampede-preventie : Alleen eerste aanvraag na TTL-verloop haalt DB op; overige wachten 50 ms
```

## Veelvoorkomende fouten

- **Geen TTL instellen op gecachete objecten**: de cache vult zich met oude objecten tot het geheugen vol is en belangrijke sleutels onvoorspelbaar worden verwijderd.
- **Sessie-opslag en reguliere cache op dezelfde instantie met LRU combineren**: zodra het geheugen volloopt, worden actieve gebruikerssessies uit de cache gegooid en loggen gebruikers spontaan uit.
- **Gevoelige persoonsgegevens onversleuteld of zonder autorisatiecheck cachen**: het cachen van een complete API-response zonder gebruikers- of rolcontext kan leiden tot datalekken tussen gebruikers.
- **Niet testen wat er gebeurt als de cache volledig leeg of onbereikbaar is**: een plotselinge herstart van de cache veroorzaakt een thundering herd waardoor de achterliggende database direct omvalt.

## Controle achteraf

- Controleer of elke gecachete entiteit een gedocumenteerde TTL, invalidatiestrategie en key-versienummer heeft.
- Test het gedrag van de applicatie bij een lege cache en bij een volledig onbereikbare cache-instantie (graceful degradation).
- Verifieer dat monitoring is ingericht op cache-hit ratio, eviction rate, geheugengebruik en latentie.
---
id: ontwerp-data-warehouse-vs-data-lakehouse
title: Data Warehouse, Data Lake en Lakehouse vergelijken voor rapportage en analytics
category: ontwerp
subcategory: Architectuur
description: Keuzematrix en architectuurontwerp om te bepalen wanneer een Data Warehouse, Data Lake of Data Lakehouse het best past bij BI, compliance en analytics.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Data-architectuur, Analytics]
tags: [data-warehouse, data-lake, lakehouse, bi, etl, elt, medaillon-architectuur, analytics, governance]
wp: [P2-K1-W1, B1-K2-W1]
related: [ontwerp-master-data-management-bronregistratie, ontwerp-object-block-file-storage-keuze, ontwerp-database-keuzematrix-sql-nosql-cloud, ontwerp-batch-vs-realtime-integratie-patronen]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Operationele applicatiedatabases zijn geoptimaliseerd voor snelle transacties (OLTP), niet voor zware historische analyses of rapportages over meerdere bronsystemen (OLAP). Een goed analytisch data-ontwerp scheidt rapportagebelasting van primaire systemen en kiest het juiste platform — Data Warehouse, Data Lake of Data Lakehouse — passend bij datavolume, datatypen en teamvolwassenheid.

## Ontwerpprincipes en afwegingen

De keuze hangt vooral af van de structuur van de brondata (relationeel versus ongestructureerd zoals logs, sensordata of documenten) en de gewenste toepassingen (financiële BI-dashboards versus data science en machine learning). Een Data Lakehouse combineert goedkope objectopslag met open tabelformaten (zoals Apache Iceberg of Delta Lake) om ACID-transacties en SQL-prestaties op een Data Lake mogelijk te maken.

| Eigenschap | Data Warehouse | Data Lake | Data Lakehouse |
| --- | --- | --- | --- |
| Datatypen | Gestructureerd (tabellen, SQL) | Gestructureerd, semi- en ongestructureerd | Alle datatypen in één platform |
| Schema-aanpak | Schema-on-write (strikt vooraf) | Schema-on-read (flexibel bij lezen) | Hybride (ruwe laag flexibel, gecureerde laag strikt) |
| Opslagkosten | Gemiddeld tot hoog (gekoppelde opslag/compute) | Laag (Object Storage) | Laag (Object Storage met tabelmetadata) |
| Primair gebruik | Managementrapportage, financiële BI | Archivering, ruwe data-inname, ML | Gecombineerde BI, self-service analytics en ML |
| Beheercomplexiteit | Laag tot gemiddeld | Hoog (risico op data swamp) | Gemiddeld tot hoog (vereist sterke data governance) |

## Aanpak en sjabloon

Richt een analytisch platform altijd in met gescheiden lagen (vaak de medaillon-architectuur genoemd: Brons, Zilver, Goud) zodat ruwe bronbestanden herleidbaar blijven en bedrijfsregels op één centrale plek worden toegepast.

```text safe
Ontwerpsjabloon Data-architectuur (Medaillon-structuur)
1. Ingestie (ELT-pijplijn):
   - Bronsystemen: ERP, CRM, HR, IoT/Logs (via CDC of nachtelijke extractie)
   - Doel: Brons-laag (ruwe, ongewijzigde kopie + laaddatum en bron-ID)

2. Transformatie & Kwaliteit:
   - Zilver-laag: Opschonen, dedupliceren, datatypen normaliseren, PII-pseudonimisering
   - Kwaliteitscontroles: Null-checks, referentiele integriteit, volumecontrole

3. Consumptie:
   - Goud-laag: Sterschema's (feiten en dimensies) voor BI-tools en KPI-dashboards
   - Toegangsbeheer: Row-Level Security (RLS) per afdeling of vestiging

4. Platformkeuze-vuistregel:
   - Alleen SQL-rapportage < 5 TB en klein BI-team -> Cloud Data Warehouse
   - Grote volumes logs/documenten + BI + AI-behoefte -> Data Lakehouse
```

## Voorbeeld

Een Nederlandse gemeente met 65.000 inwoners wil managementrapportages maken over sociaal domein, financiën, meldingen openbare ruimte (inclusief foto's en GPS-coördinaten) en energieverbruik van gemeentelijke panden. Een klassiek Data Warehouse ondersteunt de ongestructureerde meldingdata slecht, terwijl een los Data Lake te weinig structuur biedt voor wettelijke verantwoording. De gemeente ontwerpt een Data Lakehouse met een strikte scheiding tussen persoonsgegevens (AVG) en geaggregeerde sturingsinformatie.

```text output
Architectuurkeuze Gemeentelijk Dataplatform:
- Datavolume         : 1,8 TB gestructureerd (ERP/WMO) + 6 TB sensordata & meldingen
- Gekozen patroon    : Data Lakehouse (Object Storage + open tabelformaat + SQL-engine)
- Lagenmodel         :
  * Brons            : Ruwe extracties, 7 jaar bewaartermijn, alleen data-engineers
  * Zilver           : Gepseudonimiseerde kernentiteiten, automatische datakwaliteitstests
  * Goud             : 14 gecertificeerde datamarts voor Power BI / managementdashboards
- Privacy & BIO      : BSN en NAW blijven in aparte kluistabel; analytische laag werkt met hash-ID
```

## Veelvoorkomende fouten

- **Een Data Lake inrichten zonder governance (Data Swamp)**: iedereen dumpt bestanden zonder metadata, eigenaarschap of bewaartermijn, waardoor niemand de cijfers nog vertrouwt.
- **BI-tools rechtstreeks op de productiedatabase aansluiten**: zware rapportagequeries blokkeren operationele transacties en vertragen de primaire bedrijfsapplicatie.
- **Bedrijfslogica verstoppen in individuele dashboards**: als elke analist in zijn eigen rapport een andere definitie van "omzet" of "actieve klant" gebruikt, ontstaan tegenstrijdige managementcijfers.
- **Persoonsgegevens ongefilterd kopiëren naar de analytische laag**: zonder dataminimalisatie en pseudonimisering vergroot het dataplatform onnodig het AVG-risico.

## Controle achteraf

- Controleer of elke KPI in de Goud-laag één eenduidige definitie en een aangewezen data-eigenaar heeft.
- Verifieer dat persoonsgegevens in de Zilver- en Goud-laag zijn geminimaliseerd of gepseudonimiseerd en voldoen aan bewaartermijnen.
- Bevestig dat datakwaliteitscontroles automatisch draaien bij elke laadrun en bij afwijkingen een melding sturen vóórdat dashboards worden ververst.
---
id: ontwerp-master-data-management-bronregistratie
title: Master Data Management (MDM) en single source of truth ontwerpen over meerdere applicaties
category: ontwerp
subcategory: Governance en advies
description: Ontwerpaanpak om stamgegevens zoals klanten, leveranciers of medewerkers consistent te beheren vanuit één authentieke bronregistratie over het hele applicatielandschap.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Data-architectuur, Governance]
tags: [mdm, master-data, single-source-of-truth, bronregistratie, stamgegevens, datakwaliteit, golden-record, integratie]
wp: [P2-K1-W1, B1-K2-W1]
related: [ontwerp-data-warehouse-vs-data-lakehouse, ontwerp-event-driven-architectuur-message-broker, ontwerp-batch-vs-realtime-integratie-patronen, ontwerp-applicatie-integratie-api-bestandsuitwisseling-queue]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In veel organisaties staan klant-, product- of medewerkergegevens verspreid over CRM, ERP, HR-systemen en servicedesks. Zonder Master Data Management (MDM) ontstaan tegenstrijdige adressen, dubbele records en mislukte koppelingen. Een ontwerp met een duidelijke bronregistratie (Single Source of Truth) zorgt voor betrouwbare stamgegevens en voorkomt handmatig overtikken.

## Ontwerpprincipes en afwegingen

MDM is zowel een organisatorisch als technisch ontwerp: eerst leg je vast welk systeem en welke afdeling eigenaar is van welk attribuut, pas daarna ontwerp je de distributie naar afnemende systemen. Afhankelijk van het applicatielandschap kies je één van vier gangbare MDM-architectuurstijlen.

| MDM-stijl | Werking | Voordeel | Nadeel |
| --- | --- | --- | --- |
| Registry | Centrale index verwijst naar bronsystemen zonder zelf data te wijzigen | Snel in te voeren, lage impact op bronsystemen | Geen centrale correctie; afnemers moeten zelf samenvoegen |
| Consolidation | Gegevens worden periodiek samengevoegd tot een Golden Record voor rapportage | Goed geschikt voor BI en analytics | Operationele systemen blijven onderling afwijken |
| Coexistence | Golden Record wordt centraal beheerd en gesynchroniseerd met bronsystemen | Hoge datakwaliteit in operationele processen | Complexe synchronisatie en conflictoplossing |
| Centralized (Transactional) | Alle aanmaak en wijzigingen lopen exclusief via de MDM-hub | Hoogste consistentie en direct één waarheid | Grote aanpassing in bestaande werkprocessen en applicaties |

## Aanpak en sjabloon

Begin niet met alle data tegelijk, maar kies één kritiek stamgegeven (bijvoorbeeld Medewerker of Relatie). Maak een CRUD-matrix per attribuutgroep: precies één bronsysteem mag aanmaken en wijzigen (Create/Update), terwijl alle andere applicaties alleen lezen (Read).

```text safe
Ontwerpsjabloon Bronregistratie & Attribuutmatrix (MDM)
Domein: Medewerkergegevens (Joiner-Mover-Leaver proces)

1. Eigenaarschap:
   - Data Owner     : Manager HR (inhoudelijke juistheid en retentie)
   - Data Steward   : HR-beheerder (kwaliteitscontrole en uitzonderingen)

2. Bronmatrix per attribuutgroep:
   - NAW, contractdatum, afdeling, manager : HR-systeem = BRON (CRUD)
   - E-mailadres, UPN, groepslidmaatschap  : Identity Provider (Entra ID) = BRON (CRUD)
   - Kostenplaats, declaratierechten       : ERP-systeem = AFNEMER (alleen Read uit HR)
   - Ticketprofiel, laptop-toewijzing      : ITSM-tool = AFNEMER (alleen Read uit HR + IdP)

3. Distributieregels:
   - Koppelingskey  : Onveranderlijk uniek personeelsnummer (nooit naam of e-mail als key!)
   - Synchronisatie : Event-driven bij wijziging + nachtelijke reconciliatie-check
   - Conflictbeleid : Bron overschrijft afnemer; handmatige bewerking in afnemer blokkeren
```

## Voorbeeld

Een Nederlandse zorginstelling met 1.400 medewerkers kampt met vertraagde toegangsrechten en spookaccounts: HR, het roosterpakket, het ECD en Active Directory worden los van elkaar bijgehouden. Door het HR-systeem als enige bronregistratie voor dienstverbanden aan te wijzen (Centralized/Coexistence-hybride) en via een integratielaag automatisch accounts in de Identity Provider, het ECD en het roosterpakket aan te sturen, worden wijzigingen binnen 15 minuten verwerkt.

```text output
MDM-inrichting Medewerkerdata (Zorginstelling):
- Authentieke bron   : HR-systeem (personeelsnummer als onveranderlijke sleutel)
- Afnemers           : Entra ID, ECD, Roosterpakket, ITSM-servicedesk
- Reconciliatie      : Dagelijkse vergelijking detecteert handmatige afwijkingen (> 0 = ticket)
- Resultaat na 3 mnd :
  * Dubbele relatierecords gedaald van 6,2% naar 0,1%
  * Uitdiensttreders binnen 1 uur geblokkeerd in alle 4 systemen (voorheen gemiddeld 9 dagen)
  * Handmatige invoer bij servicedesk verminderd met 75%
```

## Veelvoorkomende fouten

- **Een veranderlijk veld als koppelingsleutel gebruiken**: koppelen op e-mailadres of achternaam gaat mis bij huwelijk, naamswijziging of functiewissel; gebruik altijd een betekenisloze, onveranderlijke ID.
- **Twee bronnen tegelijk schrijfbevoegdheid geven op hetzelfde veld**: zonder strikte master-rol ontstaan pingpong-updates en overschreven correcties.
- **MDM als puur IT-toolproject benaderen**: zonder aangewezen Data Owners en Data Stewards vanuit de business vervalt de datakwaliteit binnen enkele maanden opnieuw.
- **Geen reconciliatiecontrole inrichten**: als één synchronisatiebericht faalt zonder periodieke vergelijking, groeien bron en afnemer ongemerkt uit elkaar.

## Controle achteraf

- Controleer of voor elk stamgegeven-attribuut exact één bronsysteem met schrijfbevoegdheid is vastgelegd in de CRUD-matrix.
- Verifieer dat velden die uit een bron worden gesynchroniseerd in afnemende applicaties op alleen-lezen staan.
- Bevestig dat een periodieke reconciliatierapportage draait die ontbrekende of afwijkende records tussen bron en afnemers signaleert.
---
id: ontwerp-object-block-file-storage-keuze
title: Opslagtype kiezen per workload: Block Storage, File Storage (SMB/NFS) of Object Storage (S3/Blob)
category: ontwerp
subcategory: Infrastructuurontwerp
description: Besliskader om per applicatieworkload het juiste opslagtype te kiezen op basis van toegangsprotocol, latentie, schaalbaarheid en kosten.
kind: reference
platform: Platformonafhankelijk
difficulty: beginner
tech: [Architectuur, Storage, Cloud]
tags: [storage, block-storage, file-storage, object-storage, s3, smb, nfs, iops, opslagarchitectuur]
wp: [P2-K1-W1, P2-K2-W1]
related: [storage-architectuur-ontwerp-iops-tiering, ontwerp-data-warehouse-vs-data-lakehouse, ontwerp-database-sharding-partitioning-read-replicas, ontwerp-database-keuzematrix-sql-nosql-cloud]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Het kiezen van een verkeerd opslagtype leidt tot hoge cloudkosten, trage applicaties of onnodige beheercomplexiteit. Door per workload bewust te kiezen tussen Block Storage, File Storage en Object Storage stem je toegangsprotocol, prestaties (IOPS en doorvoer), gedeelde toegang en levenscyclusbeheer nauwkeurig af op de applicatie-eisen.

## Ontwerpprincipes en afwegingen

Elk opslagtype is gebouwd voor een ander toegangspatroon. Block Storage gedraagt zich als een lokale harde schijf met zeer lage latentie, File Storage biedt een gedeelde mappenstructuur voor meerdere gebruikers of servers, en Object Storage biedt via HTTP/HTTPS een vrijwel oneindig schaalbare, goedkope opslagplaats met rijke metadata en versiebeheer.

| Criterium | Block Storage (SAN, EBS, Managed Disk) | File Storage (NAS, SMB, NFS, Azure Files) | Object Storage (S3, Azure Blob, MinIO) |
| --- | --- | --- | --- |
| Toegangswijze | Ruwe blokken via OS-bestandssysteem | Hiërarchische mappen en bestanden via netwerk | API over HTTP/HTTPS (bucket + key + metadata) |
| Gelijktijdig delen | Meestal 1 server tegelijk (tenzij cluster-FS) | Meerdere servers/gebruikers met file locking | Wereldwijd door duizenden clients tegelijk |
| Latentie & IOPS | Zeer laag (< 1 ms), hoge IOPS mogelijk | Laag tot gemiddeld (1 tot 10 ms) | Hoger (tientallen ms), hoge doorvoer voor grote objecten |
| Kosten per TB | Hoogst (zeker bij hoge IOPS-tiers) | Gemiddeld | Laagst (met automatische archieflagen/tiering) |
| Ideaal voor | Databases, VM-schijven, transactielogs | Gedeelde netwerkschijven, legacy-apps, profielen | Back-ups, media, PDF-archieven, Data Lakes, webassets |

## Aanpak en sjabloon

Inventariseer alle opslagstromen van een applicatie afzonderlijk; één applicatie gebruikt in de praktijk vaak meerdere opslagtypen naast elkaar (bijvoorbeeld Block Storage voor de database en Object Storage voor geüploade bijlagen).

```text safe
Keuzematrix opslagtype per workload (ontwerpsjabloon)
1. Draait er een relationele database of VM-besturingssysteem op?
   -> Kies Block Storage (NVMe/SSD-tier passend bij piek-IOPS en doorvoer).

2. Moeten meerdere servers of gebruikers gelijktijdig bestanden bewerken via SMB/NFS?
   -> Kies File Storage (let op NTFS/POSIX-rechten, file locking en back-upsnapshots).

3. Gaat het om grote aantallen ongestructureerde bestanden, back-ups, media of archief?
   -> Kies Object Storage:
      - Zet versiebeheer en lifecycle rules aan (Hot -> Cool na 30d -> Archive na 365d).
      - Activeer Object Lock / Immutability voor back-ups tegen ransomware.
      - Blokkeer standaard publieke toegang; gebruik tijdelijke signed URL's.
```

## Voorbeeld

Een Nederlands ingenieursbureau migreert zijn projectomgeving (45 TB) naar een hybride cloudarchitectuur. Voorheen stond alles — SQL-databases, actieve CAD-tekeningen, opgeleverde PDF-dossiers en 5 jaar aan back-ups — op één dure All-Flash SAN (Block Storage). Door de opslag op te splitsen naar workload dalen de opslagkosten met ruim 55% en verbetert de ransomware-weerbaarheid.

```text output
Opslagontwerp Ingenieursbureau (45 TB totaal):
1. ERP & Project-SQL-database (2 TB)
   -> Block Storage (Premium SSD, 6.000 IOPS, dagelijkse snapshots)
2. Actieve CAD-projectmappen voor 80 medewerkers (8 TB)
   -> File Storage (SMB 3.1.1 met AD-integratie, lokale cache voor lage latentie)
3. Afgeronde projectdossiers, foto's en dronebeelden (25 TB)
   -> Object Storage (Hot eerste 90 dagen, daarna automatisch Cool/Archive tier)
4. Back-up repository met 3-2-1-1-0 strategie (10 TB)
   -> Object Storage met Object Lock (30 dagen immutable) op gescheiden regio
```

## Veelvoorkomende fouten

- **Databases op Object Storage of standaard SMB-shares draaien**: hoge latentie en gebrek aan block-level locking veroorzaken trage queries en risico op databasecorruptie.
- **Grote bestanden (PDF's, foto's, video's) opslaan als BLOB in de SQL-database**: dit blaast dure Block Storage en database-back-ups op; sla bestanden op in Object Storage en bewaar alleen de URL/metadata in de database.
- **Lifecycle-beleid op Object Storage vergeten**: archiefbestanden en oude back-upversies blijven jarenlang op de duurste Hot-tier staan.
- **Publieke leesrechten op Object Storage buckets aanzetten**: een verkeerd ingestelde bucket-policy is een van de meest voorkomende oorzaken van datalekken.

## Controle achteraf

- Controleer of elke opslagstroom (OS, database, gedeelde bestanden, bijlagen, back-ups) is toegewezen aan het meest geschikte opslagtype.
- Verifieer dat voor Object Storage versleuteling (at-rest en in-transit), geblokkeerde publieke toegang en lifecycle-regels zijn vastgelegd.
- Bevestig dat voor Block Storage de benodigde IOPS, doorvoer (MB/s) en snapshot-retentie zijn afgestemd op piekbelasting.
---
id: ontwerp-database-sharding-partitioning-read-replicas
title: Databases schalen in het ontwerp: verticale schaling, read replicas, partitioning en sharding
category: ontwerp
subcategory: Infrastructuurontwerp
description: Stapsgewijs schalingskader voor databases van indexoptimalisatie en verticale schaling tot read replicas, tabelpartitioning en horizontale sharding.
kind: reference
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, Databases, Schaalbaarheid]
tags: [database, schaalbaarheid, read-replica, partitioning, sharding, verticale-schaling, replicatievertraging, performance]
wp: [P2-K1-W1, P2-K2-W1]
related: [ontwerp-database-keuzematrix-sql-nosql-cloud, ontwerp-database-high-availability-failover-kosten, ontwerp-caching-strategie-redis-invalidation, storage-architectuur-ontwerp-iops-tiering]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een applicatie groeit in gebruikersaantal of datavolume, vormt de centrale database vaak als eerste een knelpunt. Met een gestructureerde schalingsladder kies je altijd de eenvoudigste maatregel die het knelpunt oplost, zodat je pas complexe technieken zoals sharding inzet wanneer eenvoudigere stappen aantoonbaar niet meer volstaan.

## Ontwerpprincipes en afwegingen

Database-schaling kent een duidelijke volgorde van toenemende complexiteit. Begin altijd met query- en indexoptimalisatie en een caching-laag. Pas daarna schaal je de database zelf: eerst verticaal (meer CPU/RAM/IOPS), vervolgens voor leesverkeer met read replicas, daarna voor grote tabellen met partitioning, en pas in het uiterste geval voor extreem schrijfverkeer met sharding.

| Schalingstechniek | Lost op | Complexiteit | Belangrijkste aandachtspunt |
| --- | --- | --- | --- |
| Verticale schaling (Scale-up) | Algemene CPU-, RAM- of IOPS-krapte | Laag | Fysieke bovengrens en kosten lopen steil op; korte downtime bij resize |
| Read Replicas | Hoog leesverkeer (rapportage, zoekqueries) | Laag tot gemiddeld | Asynchrone replicatievertraging (replication lag); geen schrijfschaal |
| Tabelpartitioning | Tabellen van honderden GB's of miljarden rijen | Gemiddeld | Partition key (vaak datum) moet in bijna elke WHERE-clause zitten |
| Horizontale Sharding | Schrijfdoorvoer of opslag groter dan 1 server aankan | Zeer hoog | Geen eenvoudige cross-shard joins of transacties; herverdelen is complex |

## Aanpak en sjabloon

Meet eerst of het knelpunt zit in CPU, geheugen (buffer pool misses), schijf-IOPS, lock-contention of netwerkverkeer. Kies op basis van het gemeten lees-/schrijfprofiel de juiste trede op de schalingsladder.

```text safe
Database Schalingsladder (ontwerpsjabloon)
Stap 1 - Optimalisatie (geen architectuurwijziging):
  - Analyseer trage queries, voeg ontbrekende indexen toe, implementeer connection pooling.
  - Voeg applicatiecaching (Redis) toe voor veelgelezen, weinig wijzigende data.

Stap 2 - Verticale schaling (Scale-up):
  - Verhoog vCPU, RAM (werkset moet in buffer pool passen) en storage-IOPS.

Stap 3 - Leesbelasting scheiden (Read Replicas):
  - Routeer rapportage, zoekfuncties en lees-API's naar 1 of meer Read Replicas.
  - Behoud "read-your-own-writes" op de primaire node direct na een mutatie.

Stap 4 - Grote tabellen beheersbaar maken (Partitioning):
  - Splits tabellen > 50-100 GB op datum (bijv. per maand) of tenant_id.
  - Maakt oud archief verwijderen mogelijk via DROP PARTITION (milliseconden i.p.v. DELETE).

Stap 5 - Horizontale Sharding (alleen bij extreme schrijfbelasting):
  - Kies shard key met gelijke spreiding (bijv. tenant_id) om hotspots te voorkomen.
  - Accepteer beperkingen op cross-shard joins en gedistribueerde transacties.
```

## Voorbeeld

Een Nederlands SaaS-platform voor urenregistratie en facturatie bedient 1.200 MKB-bedrijven op één PostgreSQL-database van 1,4 TB. De tabel `audit_logs` en `urenregels` vertragen zowel de dagelijkse invoer als de maandelijkse facturatierun. In plaats van direct over te stappen op complexe sharding, past de architect een combinatie van read replicas en maandelijkse partitioning toe.

```text output
Schalingsontwerp SaaS-platform (PostgreSQL 1,4 TB):
- Knelpuntanalyse    : 82% leesverkeer (dashboards/exports), 18% schrijfverkeer
- Maatregel 1        : PgBouncer connection pooling (van 900 naar 80 actieve DB-verbindingen)
- Maatregel 2        : 1 Read Replica exclusief voor rapportage-exports en dashboards
- Maatregel 3        : Range-partitioning op 'urenregels' (per kwartaal) en 'audit_logs' (per maand)
- Retentie           : Partities ouder dan 24 maanden worden verplaatst naar Object Storage
- Resultaat          : Piekbelasting primaire node daalt van 88% naar 31% CPU; geen sharding nodig
```

## Veelvoorkomende fouten

- **Te vroeg kiezen voor sharding**: sharding introduceert enorme applicatiecomplexiteit (routing, cross-shard rapportages, schema-migraties) terwijl verticale schaling en read replicas voor 95% van de organisaties ruim voldoende zijn.
- **Replication lag negeren bij Read Replicas**: een gebruiker slaat een wijziging op en ziet bij het direct herladen van de pagina nog de oude waarde omdat de replica 200 ms achterloopt.
- **Partitioneren zonder de partition key in queries op te nemen**: de database moet alsnog alle partities scannen, waardoor prestaties juist verslechteren.
- **Een scheve shard key kiezen**: sharden op `datum` of `landcode` stuurt al het huidige schrijfverkeer naar één enkele shard (hotspot), waardoor de overige shards niets doen.

## Controle achteraf

- Controleer met gemeten workload-statistieken (lees/schrijf-verhouding, p95-latentie, tabelgrootte) of de gekozen schalingsstap proportioneel is.
- Verifieer hoe de applicatie omgaat met replicatievertraging bij leesverzoeken direct na een schrijfactie.
- Leg de maximale groeimarge per stap vast in de capaciteitsplanning, inclusief drempelwaarden waarop de volgende schalingsstap wordt geactiveerd.
---
id: ontwerp-batch-vs-realtime-integratie-patronen
title: Integratiepatroon kiezen: synchrone REST API, asynchrone webhook of periodieke batchverwerking
category: ontwerp
subcategory: Architectuur
description: Keuzematrix om voor systeemkoppelingen het juiste integratiepatroon te bepalen op basis van actualiteitseis, volume, fouttolerantie en kosten.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Integratie, API]
tags: [integratie, rest-api, webhook, batch, realtime, synchronisatie, idempotentie, rate-limiting, koppeling]
wp: [P2-K1-W1, P2-K2-W1]
related: [ontwerp-applicatie-integratie-api-bestandsuitwisseling-queue, ontwerp-event-driven-architectuur-message-broker, ontwerp-api-gateway-integratiearchitectuur, api-contract-versiebeheer-ontwerp]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Niet elke koppeling tussen twee systemen hoeft realtime te zijn. Onnodig realtime integreren verhoogt de kwetsbaarheid voor storingen en API-limieten, terwijl te trage batchverwerking bedrijfsprocessen kan vertragen. Met een heldere keuze tussen synchrone REST API, asynchrone webhook/event en periodieke batch bouw je robuuste, betaalbare koppelingen.

## Ontwerpprincipes en afwegingen

De keuze voor een integratiepatroon draait om drie vragen: moet de gebruiker direct wachten op het antwoord, hoeveel records worden tegelijk verplaatst, en mag de koppeling tijdelijk vertraagd zijn als het doelsysteem in onderhoud is?

| Integratiepatroon | Latentie | Geschikt voor | Risico / aandachtspunt |
| --- | --- | --- | --- |
| Synchrone REST API | Milliseconden tot seconden | Directe validatie (bijv. voorraadcheck, betaling, login) | Sterke koppeling: uitval doelsysteem raakt gebruiker direct |
| Asynchrone webhook / event | Seconden tot minuten | Statusupdates, orderbevestigingen, cross-systeem triggers | Handtekeningverificatie (HMAC), retries en idempotentie vereist |
| Periodieke batch (SFTP/Bulk API) | Uren of dagelijks | Salarisruns, grootboekboekingen, bulk-import en DWH-lading | Piekbelasting tijdens batchvenster; foutafhandeling bij deels mislukte batch |

## Aanpak en sjabloon

Leg voor elke nieuwe koppeling een Integratie Ontwerp Document (IOD) vast waarin het patroon, volume, foutafhandeling en beveiliging expliciet worden gespecificeerd. Combineer waar nodig patronen: bijvoorbeeld realtime webhooks voor directe afhandeling aangevuld met een nachtelijke reconciliatie-batch om gemiste meldingen op te vangen.

```text safe
Ontwerpsjabloon Koppelingsspecificatie (IOD-samenvatting)
Koppeling      : [Bronsysteem] -> [Doelsysteem]
Proces         : [Korte omschrijving bedrijfsproces]

1. Patroonkeuze:
   - Gebruiker wacht op resultaat? [Ja -> Synchrone API | Nee -> Asynchroon of Batch]
   - Maximaal toegestane vertraging (SLA): [< 2s / < 5 min / 24 uur]
   - Verwacht volume: [aantal berichten/records per uur en piek]

2. Betrouwbaarheid & Foutafhandeling:
   - Timeout & retries : Timeout 5s, max 3 retries met backoff (alleen op idempotente calls)
   - Foutmelding       : Gecentraliseerde foutqueue + melding naar functioneel beheer
   - Reconciliatie     : [Dagelijkse telling / hash-vergelijking ja/nee]

3. Beveiliging:
   - Transport         : TLS 1.2+ (bij voorkeur TLS 1.3)
   - Authenticatie     : OAuth 2.0 Client Credentials / mTLS / HMAC-handtekening (webhook)
```

## Voorbeeld

Een Nederlandse groothandel koppelt zijn B2B-webshop aan het ERP-systeem en de boekhouding. In plaats van alle koppelingen via één mechanisme af te dwingen, kiest de architect per bedrijfsproces het meest passende integratiepatroon.

```text output
Integratie-overzicht B2B-groothandel:
1. Prijs- en voorraadcontrole in winkelwagen
   -> Patroon: Synchrone REST API (p95 < 250 ms, fallback op 5 min gecachete voorraad)
2. Verzending bevestigd door vervoerder -> statusupdate naar klant
   -> Patroon: Asynchrone webhook (HMAC-SHA256 geverifieerd, verwerkt via interne queue)
3. Dagelijkse grootboekmutaties naar financieel pakket (12.000 regels/dag)
   -> Patroon: Nachtelijke batch om 02:00 via Bulk API met controlegetal (totaalbedrag)
4. Beveiliging & Beheer:
   -> API-gateway handhaaft rate limiting; mislukte batch start nooit dubbel door batch_id
```

## Veelvoorkomende fouten

- **Polling elke seconde gebruiken waar een webhook of event past**: continu vragen of er iets nieuws is belast beide systemen onnodig en loopt snel tegen API rate limits aan.
- **Synchrone API-aanroepen gebruiken voor bulkverwerking**: 50.000 individuele HTTP-verzoeken sturen in een lus veroorzaakt timeouts en blokkeert threads; gebruik hiervoor een bulk-endpoint of batchbestand.
- **Webhooks accepteren zonder authenticatie of replay-bescherming**: een publiek webhook-endpoint zonder handtekeningcontrole en tijdstempelcheck kan worden misbruikt om valse statusupdates te injecteren.
- **Een deels mislukte batch niet kunnen herstarten**: als regel 4.000 van 10.000 faalt en de hele batch opnieuw wordt gedraaid zonder idempotente sleutel, ontstaan 3.999 dubbele boekingen.

## Controle achteraf

- Controleer of de gekozen actualiteit (realtime vs. batch) aantoonbaar aansluit bij de functionele eis van het bedrijfsproces.
- Verifieer dat synchrone koppelingen een expliciete timeout, circuit breaker of fallback hebben zodat het bronsysteem niet vastloopt bij een storing.
- Test bij batch- en webhookkoppelingen wat er gebeurt als exact dezelfde payload twee keer achter elkaar wordt aangeboden.
---
id: ontwerp-feature-flags-progressive-delivery
title: Feature flags en progressive delivery ontwerpen voor veilige uitrol en snelle rollback
category: ontwerp
subcategory: Beheerprocessen
description: Ontwerpkader om deployment en release te scheiden met feature flags, ring-based rollouts en geautomatiseerde rollback zonder nieuwe softwarebuild.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, DevOps, Releasebeheer]
tags: [feature-flags, progressive-delivery, rollout, rollback, canary, releasebeheer, technical-debt, kill-switch]
wp: [P2-K2-W1, P2-K1-W2]
related: [veilige-releasepatronen-bluegreen-canary, ontwerp-legacy-applicatie-strangler-fig-migratie, migratieplan-opstellen, ontwerp-monoliet-versus-microservices-keuze]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Traditioneel vallen het uitrollen van code (deployment) en het zichtbaar maken van nieuwe functionaliteit voor gebruikers (release) samen. Door deze twee momenten te scheiden met feature flags en progressive delivery kun je nieuwe functies gecontroleerd activeren voor kleine gebruikersgroepen en bij problemen binnen seconden uitschakelen zonder een risicovolle code-rollback.

## Ontwerpprincipes en afwegingen

Niet elke feature flag heeft dezelfde levensduur of hetzelfde doel. Een veelgemaakte fout is om tijdelijke release-flags permanent in de code te laten staan. Maak daarom al in het ontwerp onderscheid tussen soorten flags en koppel een vervaldatum aan elke tijdelijke flag.

| Type feature flag | Levensduur | Primair doel | Voorbeeld |
| --- | --- | --- | --- |
| Release flag | Kort (dagen tot weken) | Onvoltooide of risicovolle code veilig uitrollen | Nieuwe betaalmodule eerst voor 5% van de gebruikers |
| Operational flag (Kill switch) | Lang (permanent) | Snel uitschakelen van zware niet-kritieke functies bij piekbelasting | Live aanbevelingsengine uitzetten tijdens storing |
| Experiment flag (A/B) | Kort tot middellang | Meten van gebruikersgedrag tussen variant A en B | Twee varianten van een aanmeldformulier vergelijken |
| Permission / Entitlement flag | Lang (permanent) | Licentie- of klantgebonden functies beheren | Premium-rapportage alleen voor Enterprise-klanten |

## Aanpak en sjabloon

Richt een gefaseerde uitrol (ring-based progressive delivery) in met vooraf vastgestelde gezondheidsindicatoren (foutpercentage, responstijd, business-KPI's). Leg voor elke flag een eigenaar, veilige standaardwaarde (fallback als de flag-service onbereikbaar is) en opruimdatum vast.

```yaml
# Ontwerpsjabloon Feature Flag & Progressive Delivery
flag_definition:
  key: checkout_nieuwe_ideal_flow
  type: release-flag
  owner: team-betalingen
  created_at: "2026-11-15"
  remove_by: "2027-01-15"
  safe_default: false # Fallback bij uitval van flag-provider

rollout_rings:
  - ring_0: interne-medewerkers (100% van eigen domein, duur: 24 uur)
  - ring_1: pilotklanten (5% van verkeer, duur: 48 uur)
  - ring_2: brede-uitrol (25% -> 50% -> 100% in stappen van 24 uur)

stop_criteria_rollback:
  - http_5xx_rate > 0.5% gedurende 5 minuten
  - checkout_conversie daalt > 10% t.o.v. controlegroep
  - p95_latency > 800 ms
  actie: "Zet flag op false; incidentanalyse vóór hervatting"
```

## Voorbeeld

Een Nederlandse zorgverzekeraar vernieuwt de declaratiemodule in zijn Mijn-omgeving. Een grote "big bang"-release aan het begin van het nieuwe jaar geeft te veel risico voor de klantenservice. Met een release-flag en een ring-based uitrol activeert het team de nieuwe declaratiestroom stapsgewijs en voorkomt een grote verstoring wanneer in Ring 1 een bug bij specifieke buitenlandse facturen naar voren komt.

```text output
Progressive Delivery Log (Declaratieportaal):
- Dag 1 (Ring 0 - 150 interne testers)  : Flag AAN -> 42 testdeclaraties succesvol (0 fouten)
- Dag 2 (Ring 1 - 5% verzekerden)       : Flag AAN -> p95 210 ms, foutpercentage op PDF-upload 2,4%
- Automatische alert na 18 minuten      : Drempel (> 0,5% fouten) overschreden
- Actie                                 : Flag binnen 10 seconden terug naar UIT (geen nieuwe build)
- Impact                                : 95% van verzekerden merkte niets; bug opgelost in 1 dag
- Dag 4 t/m 8                           : Hervatting Ring 1 -> 25% -> 100%; flag verwijderd op Dag 21
```

## Veelvoorkomende fouten

- **Oude feature flags nooit opruimen (Flag Debt)**: honderden verouderde `if/else`-takken maken de code onleesbaar, ontestbaar en verhogen het risico dat een vergeten flag per ongeluk wordt omgezet.
- **Database-migraties niet backwards-compatible maken**: als de nieuwe code een kolom verwijdert of hernoemt, crasht de applicatie zodra je de feature flag terugzet; gebruik altijd het Expand-and-Contract-patroon.
- **Geen veilige fallback-waarde definiëren**: als de externe feature-flag-service onbereikbaar is, moet de applicatie terugvallen op een lokaal gecachete of veilige standaardwaarde.
- **Gevoelige autorisatie verwarren met client-side feature flags**: een frontend-flag mag nooit dienen als enige beveiliging voor beheerdersfuncties; autorisatie hoort altijd aan de serverkant.

## Controle achteraf

- Controleer of elke nieuwe release-flag een eigenaar, veilige default-waarde en automatische opruimtaak in de backlog heeft.
- Verifieer dat zowel de `true`- als de `false`-toestand van een flag werkt tegen hetzelfde databaseschema.
- Test vóór productie-uitrol dat het uitschakelen van de flag direct effect heeft zonder herstart of herdeploy van de applicatie.
---
id: ontwerp-legacy-applicatie-strangler-fig-migratie
title: Legacy-applicaties stapsgewijs vervangen met het Strangler Fig-patroon
category: ontwerp
subcategory: Architectuur
description: Ontwerpaanpak om een verouderde applicatie zonder big-bang-risico in kleine, beheersbare stappen te vervangen via een routeringslaag en datacoëxistentie.
kind: procedure
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, Migratie, Modernisering]
tags: [strangler-fig, legacy, modernisering, migratie, api-gateway, reverse-proxy, coexistentie, decomissie]
wp: [P2-K1-W1, P2-K1-W2]
related: [migratieplan-opstellen, ontwerp-api-gateway-integratiearchitectuur, ontwerp-monoliet-versus-microservices-keuze, ontwerp-feature-flags-progressive-delivery]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Het in één keer volledig herbouwen en omzetten van een bedrijfskritieke legacy-applicatie ("big bang") leidt in de praktijk vaak tot grote budgetoverschrijdingen, langdurige stilstand en mislukte migraties. Met het Strangler Fig-patroon plaats je een routeringslaag voor het oude systeem en vervang je functionaliteit onderdeel voor onderdeel, zodat je vroeg waarde levert en het risico per stap klein blijft.

## Ontwerpprincipes en afwegingen

De kern van het Strangler Fig-patroon bestaat uit drie fases die zich per domeinonderdeel herhalen: onderscheppen (routing via proxy of API-gateway), coëxisteren (oud en nieuw draaien naast elkaar met gecontroleerde datasynchronisatie) en uitfaseren (oude functionaliteit uitzetten). Het lastigste onderdeel is vrijwel altijd het databeheer tijdens de overgangsfase.

| Overgangsstrategie voor data | Werking | Geschikt voor | Risico |
| --- | --- | --- | --- |
| Gedeelde database (tijdelijk) | Nieuwe module leest/schrijft tijdelijk op legacy-DB via view of anti-corruption layer | Snelle eerste stap bij strak gekoppelde legacy | Legacy-schema lekt door naar nieuw ontwerp |
| Change Data Capture (CDC) | Wijzigingen in legacy-DB worden bijna realtime gerepliceerd naar nieuwe DB | Leesintensieve nieuwe modules naast actief legacy-systeem | Vertraging tussen oud en nieuw (eventual consistency) |
| Bidirectionele synchronisatie | Oud en nieuw schrijven beide en synchroniseren over en weer | Alleen als domeinen onmogelijk netjes te scheiden zijn | Zeer hoge kans op dataconflicten; zoveel mogelijk vermijden |
| Bronoverdracht per domein | Nieuwe service wordt direct bron voor 1 domein; legacy leest via API/sync | Schone afsplitsing met duidelijk eigenaarschap | Vereist aanpassing in legacy om schrijfacties te blokkeren |

## Aanpak en sjabloon

Start nooit met het meest complexe kernonderdeel, maar kies een relatief losstaand onderdeel met duidelijke gebruikerswaarde om de routeringslaag, authenticatie (SSO) en monitoring te bewijzen. Gebruik een Anti-Corruption Layer (ACL) zodat verouderde veldnamen en datastructuren het nieuwe domeinmodel niet vervuilen.

```text safe
Stappenplan Strangler Fig-migratie (ontwerpsjabloon)
1. Plaats routeringslaag (Reverse Proxy / API-Gateway):
   - Al het verkeer loopt via de gateway; initieel gaat 100% naar Legacy.
   - Zorg voor gedeelde authenticatie (OIDC/SAML SSO) tussen oud en nieuw.

2. Selecteer en isoleer eerste slice (bijv. Factuurinzage of Klantportaal):
   - Ontwerp nieuw datamodel achter een Anti-Corruption Layer (ACL).
   - Richt datasynchronisatie (bijv. CDC) en reconciliatiechecks in.

3. Gefaseerd omleiden:
   - Routeer pad /api/v1/facturen/* naar de nieuwe applicatie (eerst shadow/canary, daarna 100%).
   - Monitor foutcodes, responstijden en dataconsistentie vergeleken met Legacy.

4. Uitfaseren (Cruciale stap!):
   - Schakel oude route en schrijfpaden in Legacy definitief uit.
   - Herhaal stappen 2-4 tot Legacy volledig leeg is en ontmanteld kan worden.
```

## Voorbeeld

Een Nederlandse onderwijskoepel met 18 scholen draait een 15 jaar oude on-premises administratie-applicatie voor leerlingen, roosters, verzuim en facturatie. Een volledige vervanging in één zomervakantie wordt als te risicovol beoordeeld. Met het Strangler Fig-patroon plaatst de architect een API-gateway met Entra ID SSO voor de legacy-applicatie en migreert de modules over vier kwartalen.

```text output
Strangler Fig Roadmap (Onderwijskoepel - 4 kwartalen):
- Kwartaal 1 : API-gateway + SSO live; 100% verkeer nog naar legacy (nul verstoring)
- Kwartaal 2 : Module 'Verzuimregistratie' naar nieuwe cloud-app (/verzuim/*)
               Data via CDC naar legacy-rapportage; oude verzuimschermen op alleen-lezen
- Kwartaal 3 : Module 'Ouderportaal & Facturatie' omgeleid (/ouders/*, /facturen/*)
               85% van het dagelijkse gebruikersverkeer loopt nu op het nieuwe platform
- Kwartaal 4 : Leerlingadministratie overgezet + historische data gearchiveerd -> Legacy uit
- Resultaat  : Geen enkele lesdag uitval; elke 3 maanden aantoonbare functionele oplevering
```

## Veelvoorkomende fouten

- **De uitfaseringsstap vergeten**: er wordt een nieuw systeem naast het oude gebouwd, maar het oude systeem blijft jarenlang "voor de zekerheid" draaien, waardoor de beheer- en licentiekosten verdubbelen.
- **Zonder Anti-Corruption Layer werken**: het nieuwe systeem neemt direct de cryptische kolomnamen en foutieve aannames van de 15 jaar oude database over, waardoor direct nieuwe legacy ontstaat.
- **Beginnen met het moeilijkste en meest verweven onderdeel**: als de eerste stap zes maanden duurt zonder resultaat, verliest het management het vertrouwen in de aanpak.
- **Authenticatie en sessies tussen oud en nieuw niet gelijktrekken**: gebruikers moeten halverwege hun werkproces opnieuw inloggen zodra ze naar een gemigreerde pagina klikken.

## Controle achteraf

- Controleer of al het verkeer via één centrale routeringslaag loopt zodat routes zonder grote netwerkwijzigingen kunnen worden omgezet.
- Verifieer dat voor elke gemigreerde slice een concrete decomissiedatum voor het bijbehorende legacy-onderdeel in de planning staat.
- Bevestig dat een geautomatiseerde reconciliatiecontrole draait zolang oud en nieuw gegevens delen.
