---
id: ontwerp-rag-architectuur-interne-kennisbank
title: Retrieval-Augmented Generation (RAG) architectuur veilig ontwerpen op interne bedrijfsdocumenten
category: ontwerp
subcategory: Securityarchitectuur
description: Ontwerpblauwdruk om een veilige RAG-pijplijn op interne documenten te bouwen met toegangsbeheer, chunking, bronvermelding en bescherming tegen prompt injection.
kind: reference
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, AI, Security, Data]
tags: [rag, llm, vector-database, chunking, embeddings, security-trimming, prompt-injection, kennisbank, privacy]
wp: [P2-K1-W1, B1-K2-W1]
related: [ontwerp-ai-copilot-data-readiness-rechten, ontwerp-search-architectuur-enterprise-zoeken, data-classificatie-retentieplan, dpia-gegevensbeschermingseffectbeoordeling-it]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met Retrieval-Augmented Generation (RAG) laat je een Large Language Model (LLM) antwoorden formuleren op basis van actuele, interne bedrijfsdocumenten zonder het basismodel opnieuw te trainen. Een goed architectuurontwerp voorkomt dat gevoelige documenten naar onbevoegde gebruikers lekken, vermindert hallucinaties via verplichte bronvermelding en borgt AVG-compliance en beheerbaarheid.

## Ontwerpprincipes en afwegingen

Een veilige RAG-architectuur bestaat uit een ingestie-pijplijn (documenten ophalen, opschonen, opdelen in chunks, embedden en indexeren met ACL-metadata) en een query-pijplijn (gebruikersvraag omzetten, autorisatie filteren vóór het ophalen, context aanleveren aan het LLM en uitvoer controleren). De keuze voor zoekmethode, opslag en LLM-hosting bepaalt direct de betrouwbaarheid en het risicoprofiel.

| Ontwerpkeuze | Optie A | Optie B | Wanneer kiezen |
| --- | --- | --- | --- |
| Zoekstrategie | Puur vector search | Hybride (BM25 + vector + reranker) | Hybride is vrijwel altijd beter voor exacte codes, zaaknummers en vaktermen |
| Rechtenfiltering | Post-filtering na ophalen | Pre-filtering in de index (ACL-filter) | Pre-filtering is verplicht zodat verboden chunks nooit het LLM bereiken |
| LLM-hosting | Publieke SaaS API met zero-retention | Private EU-endpoint of self-hosted | Private EU-endpoint of self-hosted bij vertrouwelijke of bijzondere persoonsgegevens |
| Chunking-strategie | Vaste tekengrootte | Structuurgebaseerd (koppen/alinea's) | Structuurgebaseerd voorkomt dat tabellen, clausules of stappen halverwege breken |

## Aanpak en sjabloon

Ontwerp de RAG-pijplijn vanuit dataclassificatie en bronrechten, niet vanuit het model. Definieer eerst welke bronnen mogen worden geïndexeerd, sluit gevoelige klassen expliciet uit en koppel elke chunk aan de actuele toegangsrechten (groeps-ID's), documentversie en classificatielabel.

```yaml
rag_architectuur_sjabloon:
  bronnen_in_scope:
    - naam: "SharePoint-Kennisbank"
      classificatie_toegestaan: ["Openbaar", "Intern"]
      uitgesloten_mappen: ["HR-Vertrouwelijk", "Directie-Notulen"]
      sync_interval: "elke 15 minuten (incrementeel + delete-sync)"
  ingestie_pijplijn:
    chunking: "structuurgebaseerd, 400-600 tokens, 15% overlap"
    metadata_verplicht: ["doc_id", "versie", "bron_url", "classificatie", "acl_groepen", "laatst_gewijzigd"]
    pii_redactie: "BSN en rekeningnummers maskeren voor embedding"
  query_pijplijn:
    authenticatie: "OIDC/Entra ID gebruikerscontext"
    autorisatie: "pre-filter op acl_groepen vóór top-k selectie"
    retrieval: "hybride zoeken (top 20) + reranker (top 5)"
    systeemprompt: "Antwoord alleen uit meegeleverde bronnen; geef altijd brontitel en datum; weiger bij ontbrekend bewijs."
    beveiliging: "prompt-injection filter op documentinhoud en output-guardrail"
  logging_en_governance:
    auditlog: ["gebruiker_hash", "opgehaalde_doc_ids", "tijdstip", "weigeringsreden"]
    retentie_prompts: "maximaal 30 dagen, geen modeltraining op klantdata"
```

## Voorbeeld

Een regionale zorginstelling met 1.200 medewerkers wil een interne vraagbaak bouwen op kwaliteitsprotocollen, werkinstructies en CAO-regelingen. Cliëntdossiers (EPD) blijven volledig buiten scope. De architect kiest voor een private LLM-endpoint binnen de EU, hybride zoeken en strikte pre-filtering op Entra ID-beveiligingsgroepen.

```text output
RAG-ontwerpoverzicht Zorginstelling Midden-Nederland:
- Scope               : 4.800 protocollen en HR-handboeken (classificatie: Intern)
- Uitgesloten         : EPD-bestanden, salarisstroken, klachtdossiers (classificatie: Vertrouwelijk)
- Indexering          : Structuur-chunking per protocolparagraaf + geldigheidsdatum
- Rechtenhandhaving   : ACL-sync elke 15 min; pre-filter in vector/zoekindex op groeps-SID
- Guardrails          : Verplichte bronlink per antwoord; bij verouderd protocol (>2 jaar) waarschuwing tonen
- DPIA-uitkomst       : Laag restrisico door uitsluiting patiëntdata en EU-residentie zonder training
- Kwaliteitsmeting    : Evaluatieset van 100 praktijkvragen -> 92% correct met juiste bronvermelding
```

## Veelvoorkomende fouten

- **Rechten pas na het LLM of helemaal niet filteren**: zonder pre-filtering in de zoekindex kan het model gevoelige tekst uit verboden documenten samenvatten of indirect prijsgeven.
- **Verouderde of verwijderde documenten in de vector-database laten staan**: als delete-events niet worden gesynchroniseerd, blijft de RAG-assistent vervallen beleid of ingetrokken instructies citeren.
- **Geen verdediging tegen indirecte prompt injection**: een kwaadaardige of onbedoelde instructie in een geïndexeerde bijlage kan het model aanzetten tot het negeren van de systeemprompt.
- **Kwaliteit niet meten met een vaste testset**: zonder representatieve evaluatieset (precisie, recall en trouw aan de bron) merk je regressies na een model- of chunkingwijziging pas bij klachten van gebruikers.

## Controle achteraf

- Test met een gebruiker zonder rechten op een afgeschermde map of de zoekindex exact nul chunks uit die map retourneert.
- Controleer of het verwijderen of herclassificeren van een brondocument binnen het afgesproken synchronisatie-interval uit de index verdwijnt.
- Verifieer dat elk antwoord klikbare bronvermeldingen toont en dat de assistent expliciet aangeeft wanneer informatie ontbreekt in de kennisbank.
- Controleer of de DPIA, verwerkersovereenkomst en zero-data-retention-instellingen aantoonbaar zijn vastgelegd vóór livegang.
---
id: ontwerp-ai-copilot-data-readiness-rechten
title: Data-readiness en rechtenopschoning ontwerpen vóór AI-copilot uitrol
category: ontwerp
subcategory: Governance en advies
description: Gestructureerde aanpak en sjabloon om oversharing, verouderde bestanden en ontbrekende classificatielabels op te schonen voordat een AI-copilot wordt geactiveerd.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, AI, Security, Governance]
tags: [ai-copilot, data-readiness, oversharing, rechtenbeheer, dlp, classificatie, sharepoint, governance, least-privilege]
wp: [P2-K1-W1, B1-K2-W1]
related: [data-classificatie-retentieplan, identity-access-management-ontwerp-rbac-abac, ontwerp-rag-architectuur-interne-kennisbank, avg-gdpr-privacy-voor-it-beheer]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een geïntegreerde AI-copilot (zoals Microsoft 365 Copilot of een vergelijkbare werkplekassistent) respecteert doorgaans de bestaande toegangsrechten van de gebruiker, maar maakt historische fouten in rechtenbeheer razendsnel zichtbaar. Bestanden die jarenlang onopgemerkt op "Iedereen binnen de organisatie" stonden, duiken direct op in samenvattingen en antwoorden. Met een data-readiness-ontwerp voorkom je oversharing en datalekken voordat licenties worden toegewezen.

## Risicogebieden en maatregelen

Oversharing ontstaat zelden door één grote fout, maar door opstapeling van brede deellinks, verweesde teamsites en ontbrekende retentieregels. De tabel hieronder koppelt de belangrijkste risico's aan concrete technische en organisatorische maatregelen.

| Risicogebied | Praktijkvoorbeeld | Technische maatregel | Governance-maatregel |
| --- | --- | --- | --- |
| Brede interne deellinks | Salarislijst gedeeld met "Iedereen behalve externen" | Rapportage en blokkade op organisatiebrede links | Standaard deellink instellen op "Specifieke personen" |
| Verweesde sites en kanalen | Oud projectteam zonder eigenaar met klantdata | Automatische inactiviteitsdetectie (>180 dagen) | Verplichte dubbele site-eigenaar en halfjaarlijkse review |
| Ongeclassificeerde bestanden | Contracten en HR-notities zonder gevoeligheidslabel | Standaardlabel + automatische detectie van BSN/IBAN | Verplichte labels vóór opslag in gevoelige bibliotheken |
| Te ruime zoekscope | Copilots doorzoeken alle archief- en testmappen | Restricted Content Discovery / index-uitsluiting | Gefaseerde uitrol per afdeling na rechten-sign-off |

## Aanpak en sjabloon

Rol een AI-copilot altijd gefaseerd uit in vier ontwerpstappen: inventariseren (nulmeting oversharing), inperken (herstel van rechten en zoekscope), labelen en beschermen (sensitiviteitslabels en DLP) en borgen (doorlopende access reviews). Gebruik onderstaande readiness-checklist als toelatingspoort (go/no-go) per afdeling.

```text safe
Data-readiness toelatingspoort vóór AI-copilot uitrol
1. Scope en nulmeting:
   - Inventariseer alle sites, teamruimtes en netwerkschijven met "Everyone"-toegang
   - Identificeer top 20 gevoelige locaties (HR, Finance, Directie, Juridisch, Zorg/Klant)
2. Rechtenopschoning (Least Privilege):
   - Verwijder organisatiebrede leesrechten van niet-publieke sites
   - Herstel doorbroken overerving op mappen met persoonsgegevens
   - Sluit archief- en migratielocaties uit van AI-indexering
3. Classificatie en retentie:
   - Activeer minimaal 4 labels: Openbaar, Intern, Vertrouwelijk, Strikt Vertrouwelijk
   - Blokkeer AI-verwerking op label "Strikt Vertrouwelijk" via beleidsregel
   - Verwijder of archiveer ROT-data (Redundant, Obsolete, Trivial) ouder dan retentietermijn
4. Doorlopende borging:
   - Wijs per site 2 eigenaren aan met verplichte kwartaal- of halfjaarlijkse access review
   - Activeer meldingen bij nieuwe publieke of organisatiebrede deellinks
```

## Voorbeeld

Een middelgroot accountants- en advieskantoor met 280 medewerkers wil AI-copilot uitrollen voor een pilotgroep van 40 adviseurs. Tijdens de voorbereiding voert het IT-team een rechtenanalyse uit op 140 samenwerkingsites en past de toelatingspoort toe.

```text output
Nulmeting Data-readiness (Advieskantoor Randstad):
- Geanalyseerde sites         : 140
- Sites met "Iedereen"-link   : 27 (waarvan 4 met klantjaarrekeningen en 1 met HR-beoordelingen)
- Sites zonder actieve eigenaar: 19
- Bestanden ouder dan 7 jaar  : 38.400 bestanden (ROT-data)

Herstelacties vóór pilot-start (doorlooptijd 4 weken):
- 27 brede deellinks ingetrokken en vervangen door afdelingsgroepen (RBAC)
- 19 verweesde sites gearchiveerd naar alleen-lezen archief buiten AI-zoekscope
- Label "Strikt Vertrouwelijk" toegepast op HR en Directie (uitgesloten van AI-samenvatting)
- Go/No-Go besluit: pilot gestart voor 40 adviseurs; rest van organisatie volgt per kwartaal
```

## Veelvoorkomende fouten

- **Licenties direct aan alle medewerkers toewijzen zonder nulmeting**: gebruikers vinden binnen één dag vertrouwelijke documenten terug die jarenlang verborgen zaten in diepe mappenstructuren.
- **Alleen op SharePoint letten en e-mail, Teams-chats en OneDrive vergeten**: ook oude groepschats en persoonlijke deellinks worden meegenomen in AI-context als de rechten te ruim staan.
- **Classificatielabels verplicht maken zonder duidelijke werkafspraken**: medewerkers kiezen uit gemak altijd "Intern", waardoor gevoelige bestanden onbeschermd blijven.
- **Rechtenopschoning als eenmalig project zien**: zonder periodieke access reviews en standaard strikte deelinstellingen groeit oversharing binnen enkele maanden weer terug.

## Controle achteraf

- Voer een steekproef uit met een standaard medewerkersaccount en test gerichte zoekvragen naar salaris-, beoordelings- en directiedocumenten.
- Controleer of het aantal sites met organisatiebrede toegang overeenkomt met de goedgekeurde lijst van publieke kennisbanken.
- Verifieer dat beleidsregels (DLP en labels) documenten met het hoogste vertrouwelijkheidsniveau aantoonbaar uitsluiten van AI-verwerking.
- Leg de eigenaarslijst en het schema voor periodieke rechtenreviews vast in het beheerproces.
---
id: ontwerp-data-mesh-vs-centraal-dataplatform
title: Centraal dataplatform versus Data Mesh afwegen op organisatiegrootte en datavolwassenheid
category: ontwerp
subcategory: Architectuur
description: Besliskader en vergelijkingsmatrix om onderbouwd te kiezen tussen een centraal dataplatform, een hybride hub-and-spoke-model of een gedecentraliseerde Data Mesh.
kind: concept
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, Data, Cloud, Governance]
tags: [data-mesh, datawarehouse, lakehouse, dataplatform, data-products, governance, domeinen, architectuurkeuze]
wp: [P2-K1-W1, P2-K2-W1]
related: [ontwerp-data-kwaliteit-validatie-monitoring, ontwerp-bi-rapportage-selfservice-governance, ontwerp-streaming-data-architectuur-kafka, ontwerp-database-keuzematrix-sql-nosql-cloud]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Organisaties die groeien in datagebruik lopen vaak vast op één centraal datateam dat een groeiende wachtlijst heeft, maar stappen soms te vroeg over op een complexe Data Mesh zonder de vereiste teamvolwassenheid. Dit artikel biedt een nuchter afwegingskader om het juiste organisatorische en technische dataplatformmodel te kiezen dat past bij schaal, budget en governance.

## Ontwerpprincipes en afwegingen

Een centraal dataplatform (datawarehouse of lakehouse) bundelt data-engineering en modellering in één kernteam. Data Mesh daarentegen draait om vier principes: domein-eigenaarschap, data als product, een self-service dataplatform en gefedereerde governance. In de praktijk kiezen veel middelgrote Nederlandse organisaties voor een hybride tussenvorm (hub-and-spoke), waarbij het platform centraal wordt beheerd maar domeinen eigen dataproducten bouwen binnen vaste kaders.

| Criterium | Centraal dataplatform | Hybride (Hub-and-Spoke) | Volledige Data Mesh |
| --- | --- | --- | --- |
| Aantal data-domeinen | 1 tot 3 domeinen | 3 tot 8 domeinen | 8+ zelfstandige domeinen |
| Data-engineering capaciteit | 1 klein centraal team (2-6 FTE) | Kernteam + data-analisten/engineers in domeinen | Autonome multidisciplinaire domeinteams |
| Tijd tot eerste waarde | Snel (weken tot maanden) | Gemiddeld (3-6 maanden) | Langzaam (12+ maanden cultuur- en platformbouw) |
| Governance en standaarden | Centraal afgedwongen, eenvoudig | Centrale kaders, lokale uitvoering | Gefedereerde raad + geautomatiseerde policy-as-code |
| Grootste risico | Bottleneck bij centraal team | Onduidelijke grens tussen hub en spoke | Wildgroei, dubbele kosten en inconsistente definities |

## Aanpak en sjabloon

Beoordeel eerst de organisatievolwassenheid op vier assen voordat je een doelarchitectuur tekent. Kies alleen voor decentralisatie wanneer domeinen daadwerkelijk eigenaarschap en technische capaciteit kunnen dragen voor datakwaliteit, SLA's en documentatie.

```text safe
Keuzematrix Dataplatformmodel (score 1 = laag, 3 = hoog per criterium)
1. Aantal onafhankelijke bronsystemen en bedrijfsdomeinen:
   [1] < 10 bronnen, 1-2 domeinen  [2] 10-30 bronnen, 3-6 domeinen  [3] > 30 bronnen, > 6 domeinen
2. Technische volwassenheid binnen domeinteams:
   [1] Alleen centraal IT-team     [2] Enkele BI/SQL-specialisten   [3] Eigen data engineers per domein
3. Snelheid van wijzigingen en backlog-druk op centraal team:
   [1] Beheersbaar (< 4 weken)     [2] Groeiende wachtlijst         [3] Structurele blokkade (> 3 mnd)
4. Volwassenheid van datagovernance en platformautomatisering (CI/CD, catalogus):
   [1] In opbouw / handmatig       [2] Basisstandaarden aanwezig    [3] Geautomatiseerde self-service

Interpretatie totaalscore (4 tot 12 punten):
- 4 tot 6 punten  : Centraal dataplatform (Lakehouse/DWH met medaillonarchitectuur)
- 7 tot 9 punten  : Hybride Hub-and-Spoke (centraal platform + domein-dataproducten)
- 10 tot 12 punten: Data Mesh (gefedereerde domeinen met formele datacontracten)
```

## Voorbeeld

Een Nederlandse gemeente met 900 medewerkers heeft vier grote domeinen (Sociaal Domein, Fysieke Leefomgeving, Dienstverlening en Bedrijfsvoering). Het centrale BI-team van 4 FTE kan de vraag naar rapportages niet meer bijbenen, maar de afdelingen hebben geen eigen data-engineers. Op basis van de keuzematrix scoort de gemeente 7 punten en kiest bewust voor een hybride Hub-and-Spoke-model in plaats van een volledige Data Mesh.

```text output
Architectuurkeuze Gemeente (Hybride Hub-and-Spoke):
- Hub (Centraal datateam, 4 FTE):
  * Beheert cloud-lakehouse, ingestie-templates, IAM, pseudonimisering en datacatalogus
  * Levert gecertificeerde basisentiteiten (BAG, BRP-gepseudonimiseerd, Financiën)
- Spokes (Domein-analisten per afdeling):
  * Bouwen domeinspecifieke dataproducten in eigen werkruimte op basis van hub-tabellen
  * Verantwoordelijk voor domeindefinities en afstemming met beleidsadviseurs
- Afspraken (Gefedereerde governance):
  * Verplichte naamgevingsconventie, datakwaliteitscheck en eigenaar per dataproduct
  * Kwartaaloverleg tussen hub en domeinen voor gedeelde kernbegrippen
```

## Veelvoorkomende fouten

- **Data Mesh kiezen als technologieproject in plaats van organisatiemodel**: nieuwe tooling lost een gebrek aan domeineigenaarschap en data-vaardigheden niet op.
- **Geen gemeenschappelijke definities voor kernentiteiten afspreken**: als elk domein een eigen definitie van "klant", "inwoner" of "omzet" hanteert, kloppen directierapportages niet meer met elkaar.
- **Vergeten dat decentralisatie de platformkosten kan verhogen**: zonder gedeelde infrastructuurstandaarden en kostenallocatie per domein ontstaan dubbele opslag en overgedimensioneerde rekenclusters.
- **Onduidelijke verantwoordelijkheid bij storingen**: als niet vaststaat of de hub of het domein een kapotte pijplijn herstelt, blijven dataproducten dagenlang verouderd.

## Controle achteraf

- Controleer of voor elk domein dat zelf dataproducten bouwt een benoemde data-eigenaar én voldoende technische capaciteit is toegewezen.
- Verifieer dat er één centrale datacatalogus en eenduidige definities bestaan voor organisatiebrede kernentiteiten.
- Toets of de beheer- en cloudkosten transparant per domein kunnen worden toegerekend.
- Plan na 6 maanden een architectuurreview om te beoordelen of de verdeling tussen centraal en decentraal nog past bij de praktijk.
---
id: ontwerp-streaming-data-architectuur-kafka
title: Realtime dataverwerking ontwerpen met event streaming en schema registry
category: ontwerp
subcategory: Infrastructuurontwerp
description: Ontwerprichtlijnen voor betrouwbare event-streaming-architecturen met Kafka of Event Hubs, partitie-ontwerp, schema-evolutie en foutafhandeling.
kind: reference
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, Data, Integratie, Cloud]
tags: [event-streaming, kafka, event-hubs, schema-registry, partities, dlq, idempotentie, realtime, messaging]
wp: [P2-K1-W1, P2-K2-W1]
related: [ontwerp-applicatie-integratie-api-bestandsuitwisseling-queue, ontwerp-data-kwaliteit-validatie-monitoring, ontwerp-data-mesh-vs-centraal-dataplatform, api-contract-versiebeheer-ontwerp]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer bedrijfsprocessen direct moeten reageren op gebeurtenissen — zoals voorraadmutaties, betalingen, IoT-sensoren of fraude-alerts — schiet nachtelijke batchverwerking tekort. Met een event-streaming-architectuur (zoals Apache Kafka of Azure Event Hubs) ontkoppel je producenten en consumenten en verwerk je gebeurtenissen schaalbaar en herhaalbaar. Een doordacht ontwerp voorkomt dataverlies, schemabreuken en onbeheersbare achterstanden (consumer lag).

## Ontwerpprincipes en afwegingen

Event streaming verschilt fundamenteel van traditionele message queues: events blijven gedurende een retentietijd bewaard in een append-only log, zodat meerdere onafhankelijke consumenten dezelfde stroom in eigen tempo kunnen lezen of opnieuw afspelen (replay). Belangrijke ontwerpkeuzes zijn de partitiesleutel (voor volgordegarantie), aflevergaranties en schemacompatibiliteit.

| Ontwerpaspect | Keuzeopties | Gevolg voor het ontwerp |
| --- | --- | --- |
| Aflevergarantie | At-most-once / At-least-once / Exactly-once | Kies standaard at-least-once + idempotente consumenten; exactly-once is zwaarder en complexer |
| Partitiesleutel | Entiteit-ID (bijv. order_id) vs. willekeurig | Volgorde geldt alleen binnen één partitie; kies een sleutel met goede spreiding tegen hotspots |
| Schema-evolutie | Backward / Forward / Full compatibility | Backward compatibility in een Schema Registry voorkomt dat nieuwe producenten oude consumenten breken |
| Foutafhandeling | Retry met backoff + Dead Letter Queue (DLQ) | Voorkomt dat één ongeldig bericht (poison pill) de hele partitie blokkeert |

## Aanpak en sjabloon

Leg voor elk event-topic een expliciet datacontract vast met naamgevingsconventie, retentietijd, partitie-aantal, schemaregels en eigenaarschap. Gebruik Avro of Protobuf met een Schema Registry zodat foutieve berichten al aan de producentzijde worden geweigerd.

```yaml
topic_ontwerp_sjabloon:
  naam: "logistiek.zendingen.status-gewijzigd.v1"
  eigenaar: "Team-Logistiek-Integratie"
  partities: 12
  partitiesleutel: "zending_id"
  replicatiefactor: 3
  min_insync_replicas: 2
  retentie: "14 dagen (compaction uit, replay mogelijk)"
  schema_registry:
    formaat: "Avro"
    compatibiliteit: "BACKWARD"
    verplichte_velden: ["event_id", "zending_id", "status", "tijdstip_utc", "bronsysteem"]
  consument_regels:
    aflevermodel: "at-least-once met idempotente verwerking op event_id"
    retry_beleid: "3 pogingen (1s, 5s, 30s), daarna naar DLQ-topic"
    dlq_topic: "logistiek.zendingen.status-gewijzigd.dlq"
  beveiliging:
    encryptie: "TLS 1.3 in transit, KMS-encryptie at rest"
    autorisatie: "mTLS/OAuth per topic-ACL (produce/consume gescheiden)"
```

## Voorbeeld

Een Nederlandse logistiek dienstverlener met 6 distributiecentra verwerkt gemiddeld 1.500 pakketscans per seconde, met pieken tot 8.000 scans per seconde rond feestdagen. Voorheen veroorzaakten directe API-calls naar het ERP-systeem timeouts tijdens pieken. Met een Kafka-eventstream worden scans direct opgevangen en onafhankelijk verwerkt door het ERP, de klant-track-and-trace-portal en het dataplatform.

```text output
Dimensionering Event Streaming (Logistiek NL):
- Piekvolume          : 8.000 events/sec x 1 KB = 8 MB/sec ingang
- Partities           : 24 partities op sleutel 'zending_id' (max ~333 events/sec per partitie)
- Replicatie          : Factor 3 over 3 beschikbaarheidszones (min.insync.replicas = 2)
- Consumentgroepen    :
  1. cg-track-and-trace (SLA < 2 sec latency)
  2. cg-erp-sync        (rate-limited om ERP te beschermen, vangt pieken op via buffer)
  3. cg-lakehouse-sink  (micro-batch elke 60 sec naar opslaglaag)
- Monitoring-alerts   : Waarschuwing bij consumer lag > 10.000 berichten of DLQ > 0 berichten
```

## Veelvoorkomende fouten

- **Een scheve partitiesleutel kiezen**: bijvoorbeeld partitioneren op `landcode` ("NL" krijgt 90% van het verkeer), waardoor één partitie overbelast raakt terwijl andere partities leeg blijven.
- **Geen Schema Registry gebruiken**: een kleine veldnaamwijziging door de producent laat downstream-consumenten ongemerkt crashen of verkeerde data opslaan.
- **Consumenten niet idempotent maken**: bij netwerkstoringen wordt een event bij at-least-once tweemaal afgeleverd; zonder deduplicatie op `event_id` ontstaan dubbele facturen of dubbele voorraadmutaties.
- **Geen procedure voor de Dead Letter Queue (DLQ)**: berichten belanden wel in de DLQ, maar niemand monitort of herverwerkt ze, waardoor stilletjes dataverlies optreedt.

## Controle achteraf

- Controleer of de partitiesleutel zowel de benodigde volgordegarantie biedt als voldoende spreiding over partities bij piekbelasting.
- Test een gecontroleerde schemawijziging (nieuw optioneel veld toevoegen) en verifieer dat de Schema Registry brekende wijzigingen automatisch blokkeert.
- Simuleer dubbele aflevering van hetzelfde `event_id` en controleer dat de eindstatus in de database exact gelijk blijft.
- Verifieer dat monitoring-alerts voor consumer lag, under-replicated partitions en DLQ-berichten zijn gekoppeld aan de beheerploeg.
---
id: ontwerp-data-kwaliteit-validatie-monitoring
title: Datakwaliteitsraamwerk ontwerpen met dimensies en geautomatiseerde controles
category: ontwerp
subcategory: Governance en advies
description: Praktisch ontwerpraamwerk om datakwaliteit meetbaar te maken op volledigheid, juistheid en tijdigheid met geautomatiseerde controles in datapijplijnen.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Data, Governance]
tags: [datakwaliteit, data-observability, validatie, datacontract, volledigheid, tijdigheid, monitoring, governance]
wp: [P2-K1-W1, B1-K2-W2]
related: [ontwerp-data-mesh-vs-centraal-dataplatform, ontwerp-bi-rapportage-selfservice-governance, ontwerp-streaming-data-architectuur-kafka, data-classificatie-retentieplan]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Onbetrouwbare data ondermijnt het vertrouwen in dashboards, AI-modellen en operationele processen. Zodra gebruikers handmatig cijfers in Excel gaan narekenen, verliest het hele dataplatform zijn waarde. Met een gestructureerd datakwaliteitsraamwerk borg je vooraf afgesproken kwaliteitsnormen, detecteer je afwijkingen automatisch tijdens de verwerking en wijs je herstelacties direct toe aan de juiste eigenaar.

## Dimensies en controlepunten

Datakwaliteit wordt pas beheerbaar als je haar opdeelt in meetbare dimensies met duidelijke drempelwaarden en een actie bij overschrijding (waarschuwen, in quarantaine plaatsen of de pijplijn stoppen).

| Kwaliteitsdimensie | Wat meet je? | Voorbeeldcontrole | Actie bij afwijking |
| --- | --- | --- | --- |
| Volledigheid | Ontbreken verplichte velden of hele leveringen? | `klant_id` en `factuurbedrag` mogen 0% NULL zijn | Rij naar quarantaine + melding aan broneigenaar |
| Juistheid | Voldoen waarden aan formaat en domeinregels? | Geldig IBAN-formaat, btw-tarief in `{0, 9, 21}` | Pijplijn waarschuwen of record afwijzen |
| Uniekheid | Komen sleutelrecords dubbel voor? | 0 dubbele `factuurnummer` in gouden laag | Pijplijn blokkeren (voorkomt dubbele omzet) |
| Tijdigheid | Is de data op tijd binnen volgens SLA? | Dagelijkse levering vóór 07:00 CET aanwezig | Escalatie naar beheer vóór opening werkdag |
| Consistentie | Kloppen totalen tussen bron en doel? | Aantal rijen en som bedrag gelijk aan bron-extract | Automatische reconciliatie-alert |

## Aanpak en sjabloon

Plaats validaties zo dicht mogelijk bij de bron (shift-left) en hanteer een duidelijke indeling in lagen (bijvoorbeeld brons/raw, zilver/gevalideerd, goud/gepubliceerd). Leg per kritieke dataset een uitvoerbaar kwaliteitsprofiel vast dat automatisch meedraait in de CI/CD- en datapijplijn.

```yaml
datakwaliteit_contract:
  dataset: "goud.financien.verkoopfacturen"
  data_eigenaar: "Controller-Financien"
  technisch_beheerder: "Team-DataPlatform"
  tijdigheid_sla: "Dagelijks uiterlijk 06:30 CET bijgewerkt"
  controles:
    - regel: "uniekheid_factuurnummer"
      dimensie: "Uniekheid"
      drempel: "0 duplicaten"
      ernst: "kritiek (blokkeer publicatie)"
    - regel: "verplichte_velden_gevuld"
      dimensie: "Volledigheid"
      velden: ["factuurnummer", "debiteur_id", "factuurdatum", "bedrag_excl_btw"]
      drempel: "100% gevuld"
      ernst: "kritiek (plaats ongeldige rijen in quarantaine)"
    - regel: "volume_afwijking"
      dimensie: "Consistentie"
      drempel: "aantal rijen binnen +/- 25% van 30-daags gemiddelde"
      ernst: "waarschuwing (ticket naar broneigenaar)"
  meldingen:
    kanaal: "Monitoring-alert + ITSM-incident bij kritieke fout"
    hersteltijd_doel: "binnen 4 werkuren"
```

## Voorbeeld

Een mbo-onderwijsinstelling met 12.000 studenten gebruikt student- en verzuimdata voor verplichte DUO-rapportages en interne begeleidingsdashboards. Na eerdere fouten door ontbrekende opleidingscodes ontwerpt het datateam een geautomatiseerde validatielaag tussen het studentinformatiesysteem en het datawarehouse.

```text output
Dagelijkse datakwaliteitsrun 06:15 CET (Onderwijsinstelling):
- Dataset             : zilver.studenten.inschrijvingen (12.418 records)
- Volledigheid        : PASS (100% studentnummer en crebo_code gevuld)
- Uniekheid           : PASS (0 dubbele inschrijving_id's)
- Juistheid           : WARN (14 records met ongeldige postcode -> in quarantaine gezet)
- Tijdigheid          : PASS (bronbestand ontvangen om 05:42, SLA 06:30)
- Consistentie        : PASS (totaal aantal actieve inschrijvingen gelijk aan bron)
- Actie               : Gouden laag gepubliceerd; 14 quarantaine-records automatisch gemeld bij studentenadministratie
```

## Veelvoorkomende fouten

- **Datakwaliteit alleen in de rapportagelaag herstellen**: handmatige filters in een dashboard maskeren het probleem, terwijl andere afnemers (zoals AI of exportbestanden) dezelfde vervuilde brondata blijven gebruiken.
- **Te veel strenge alerts instellen zonder prioritering**: als elke kleine afwijking een urgente melding geeft, ontstaat alarmmoeheid en worden echte fouten genegeerd.
- **Geen data-eigenaar in de business aanwijzen**: IT kan een fout wel signaleren, maar kan niet beslissen wat de juiste klant- of studentwaarde in het bronsysteem moet zijn.
- **Quarantaine-tabellen niet opvolgen**: afgekeurde rijen verdwijnen geruisloos uit rapportages als niemand verantwoordelijk is voor bronherstel.

## Controle achteraf

- Controleer of voor alle bedrijfskritieke datasets meetbare kwaliteitsregels op minimaal volledigheid, uniekheid en tijdigheid actief zijn.
- Test met een bewust foutief testrecord of de quarantaine- of blokkeeractie en de melding naar de eigenaar correct werken.
- Verifieer dat de kwaliteitsscore en het aantal openstaande quarantaine-records zichtbaar zijn voor zowel beheer als data-eigenaren.
- Evalueer per kwartaal of drempelwaarden nog aansluiten bij seizoensinvloeden en gewijzigde bedrijfsregels.
---
id: ontwerp-bi-rapportage-selfservice-governance
title: Self-service BI governance ontwerpen met workspaces, certificering en RLS
category: ontwerp
subcategory: Governance en advies
description: Ontwerpmodel voor gecontroleerde self-service BI (zoals Power BI of Looker) met workspace-inrichting, gecertificeerde datasets en Row-Level Security.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Data, Governance, Security]
tags: [bi, power-bi, looker, self-service, governance, rls, gecertificeerde-datasets, workspaces, rapportage]
wp: [P2-K1-W1, B1-K2-W1]
related: [ontwerp-data-kwaliteit-validatie-monitoring, ontwerp-data-mesh-vs-centraal-dataplatform, identity-access-management-ontwerp-rbac-abac, data-classificatie-retentieplan]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Self-service Business Intelligence (BI) geeft afdelingen de vrijheid om snel eigen rapportages te bouwen zonder voor elke grafiek op IT te wachten. Zonder governance leidt die vrijheid echter snel tot tientallen tegenstrijdige omzetcijfers, ongeautoriseerde Excel-exports en onbeheerde rapporten van vertrokken medewerkers. Een goed BI-governance-ontwerp combineert autonomie aan de voorkant met centrale betrouwbaarheid en databeveiliging aan de achterkant.

## Ontwerpprincipes en afwegingen

De kern van schaalbare self-service BI is het scheiden van het **semantisch model (dataset)** en de **visualisatie (rapport)**. Centrale of gecertificeerde datasets bevatten de gevalideerde berekeningen (KPI-definities) en Row-Level Security (RLS), terwijl geautoriseerde gebruikers daar bovenop veilige eigen rapporten bouwen.

| Governance-laag | Beheerder | Doelgroep | Kenmerken |
| --- | --- | --- | --- |
| Persoonlijke werkruimte | Individuele gebruiker | Alleen maker | Alleen voor klad en verkenning; delen buiten eigen account blokkeren |
| Team- / Afdelingsworkspace | Domein-analisten | Afdelingsteam | Gedeelde rapporten op basis van gecertificeerde datasets; promotie mogelijk |
| Enterprise / Gecertificeerde workspace | Centraal BI-team | Hele organisatie | OTAP-straat (Dev/Test/Prod), versiebeheer, formele certificering en RLS |
| Publicatie-app (Read-only) | BI-beheer / Domein-eigenaar | Eindgebruikers (viewers) | Gescheiden leeslaag zonder schrijfrechten op onderliggende datasets |

## Aanpak en sjabloon

Richt werkruimtes in volgens vaste naamgevingsconventies, scheid gegevensmodellen van rapporten en koppel Row-Level Security aan beveiligingsgroepen uit het centrale IAM-systeem in plaats van losse gebruikersnamen.

```text safe
BI Governance-blauwdruk (Workspaces, Certificering en RLS)
1. Workspace-structuur (OTAP voor kernmodellen):
   - [BI-DATA-DEV / TEST / PROD]  : alleen gecertificeerde semantische modellen
   - [BI-RPT-<Domein>-PROD]       : rapportages die verbinden met BI-DATA-PROD
   - Publicatie naar eindgebruikers uitsluitend via read-only BI-App
2. Certificeringsniveaus:
   - Niet-gelabeld : ad-hoc of in ontwikkeling (banner: "Niet gevalideerd")
   - Gepromoveerd  : getoetst door domein-eigenaar voor afdelingsgebruik
   - Gecertificeerd: getoetst door BI-CoE op datakwaliteit, KPI-definitie en RLS
3. Toegang en Row-Level Security (RLS):
   - Autorisatie uitsluitend via Entra ID / LDAP-groepen (geen losse accounts)
   - Dynamische RLS op basis van autorisatietabel (gebruiker -> vestiging/kostenplaats)
   - Export naar Excel/CSV uitschakelen voor datasets met persoonsgegevens
4. Levenscyclus:
   - Rapporten zonder weergaven in 180 dagen automatisch markeren voor archivering
```

## Voorbeeld

Een Nederlandse retailketen met 45 vestigingen gebruikt Power BI voor omzet-, marge- en personeelsrapportages. Voorheen kopieerde elke regiomanager een eigen Excel-bestand en ontstonden discussies over margepercentages. Na invoering van het governance-ontwerp werken alle winkels vanuit één gecertificeerd verkoopmodel met dynamische RLS.

```text output
BI-inrichting Retailketen (45 vestigingen):
- Centraal model      : 'Verkoop-en-Marge-NL' (Status: Gecertificeerd, verversing 4x per dag)
- RLS-inrichting      :
  * Rol 'Winkelmanager' -> ziet alleen eigen vestiging_id via dynamische mappingtabel
  * Rol 'Regiomanager'  -> ziet gekoppelde regio (8-12 vestigingen)
  * Rol 'Directie'      -> ziet alle vestigingen en geconsolideerde marge
- Self-service beleid : 12 gecertificeerde key-users bouwen eigen rapporten op het centrale model
- Beveiliging         : Downloaden van onderliggende ruwe data uitgeschakeld; export alleen toegestaan voor geaggregeerde tabellen
- Resultaat           : Van 63 losse schaduwrapporten terug naar 1 gecertificeerd model en 9 beheerde apps
```

## Veelvoorkomende fouten

- **Gebruikers direct lid maken van een workspace met schrijfrechten**: in veel BI-platformen omzeilen rollen zoals Contributor of Member de ingestelde Row-Level Security, waardoor gevoelige rijen zichtbaar worden.
- **Elke afdeling een eigen kopie van de database laten inladen**: dit veroorzaakt hoge belasting op bronsystemen, dubbele opslagkosten en afwijkende KPI-formules.
- **RLS baseren op handmatig onderhouden lijsten in het rapportbestand**: bij functiewisselingen of uitdiensttreding blijven rechten achterlopen als er geen koppeling is met het centrale IAM- of HR-systeem.
- **Geen export- en deelbeleid instellen**: strikte RLS in het dashboard verliest zijn waarde als één gebruiker de volledige tabel naar Excel exporteert en via e-mail doorstuurt.

## Controle achteraf

- Test de RLS-rollen met de functie "Weergeven als rol" én met echte testaccounts uit verschillende vestigingen of afdelingen.
- Controleer dat eindgebruikers alleen Viewer-toegang of App-toegang hebben en geen onbedoelde schrijfrechten op de dataset-workspace.
- Verifieer dat gecertificeerde datasets onder versiebeheer vallen en een benoemde functioneel eigenaar hebben.
- Controleer de auditlogs op ongewenste externe deellinks ("Publish to web") en schakel publieke links tenantbreed uit.
---
id: ontwerp-rpa-procesautomatisering-architectuur
title: Robotic Process Automation (RPA) versus API-integratie afwegen en beheerbaar ontwerpen
category: ontwerp
subcategory: Architectuur
description: Afwegingskader en beheerarchitectuur om te bepalen wanneer RPA verantwoord is naast API-integraties en hoe je softwarebots veilig en veerkrachtig ontwerpt.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Integratie, Automatisering, Security]
tags: [rpa, procesautomatisering, api-integratie, softwarebots, orchestrator, legacy, credentials, beheerbaarheid]
wp: [P2-K1-W1, P2-K2-W1]
related: [ontwerp-applicatie-integratie-api-bestandsuitwisseling-queue, ontwerp-api-gateway-integratiearchitectuur, identity-access-management-ontwerp-rbac-abac, ontwerp-api-catalogus-developer-portal]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Robotic Process Automation (RPA) automatiseert repetitieve taken door gebruikershandelingen op een scherm (UI) na te bootsen. Dat is aantrekkelijk voor snelle winst op verouderde applicaties zonder API, maar ondoordacht gebruik leidt tot kwetsbare "scherm-bots" die bij elke applicatie-update omvallen. Dit ontwerpdocument helpt om RPA alleen in te zetten waar het echt past en de bot-infrastructuur professioneel te beheren.

## Afweging RPA versus API-integratie

De hoofdregel in moderne integratiearchitectuur is **API-first, RPA-als-overbrugging**. Gebruik RPA niet om een ontbrekende systeemkoppeling permanent te verbergen als de leverancier wel een API biedt of het bronsysteem binnenkort wordt vernieuwd.

| Criterium | API-integratie | RPA (UI-automatisering) | Ontwerpconclusie |
| --- | --- | --- | --- |
| Beschikbaarheid interface | REST/GraphQL/Event API aanwezig | Alleen grafische UI (legacy/extern portaal) | Kies API zodra beschikbaar |
| Stabiliteit bij updates | Hoog (geversioneerd contract) | Laag (kwetsbaar bij UI- of lay-outwijziging) | RPA vereist nauwe afstemming met releasemanagement |
| Volume en snelheid | Zeer hoog (duizenden/sec) | Laag tot gemiddeld (seconden per transactie) | Hoge volumes horen in API of queue |
| Doorlooptijd realisatie | Gemiddeld (ontwikkeling + test) | Snel (dagen tot enkele weken) | RPA is sterk als tijdelijke brug bij urgente werkdruk |
| Beheer- en licentielast | Laag na oplevering | Hoog (bot-runners, orchestrator, herstel) | Neem 25-35% jaarlijks onderhoud mee in businesscase |

## Aanpak en sjabloon

Wanneer RPA de beste keuze blijkt (bijvoorbeeld voor een extern overheidsportaal of een uitfaserend legacy-systeem), ontwerp de oplossing dan als volwaardige productiesoftware met aparte bot-identiteiten, een kluis voor inloggegevens, wachtrijverwerking en een expliciete einddatum (uitfaseringsplan).

```text safe
RPA-ontwerprichtlijn en beheersjabloon
1. Toetsing vóór bouw (Architectuurpoort):
   - Is een API of bestandskoppeling mogelijk binnen budget? (Ja -> bouw geen RPA)
   - Is het proces stabiel, regelgebaseerd en gestandaardiseerd? (Nee -> eerst proces verbeteren)
   - Wat is de verwachte levensduur / uitfaseringsdatum van het legacy-systeem?
2. Technische architectuur:
   - Uitvoering op gescheiden, geharde VDI/bot-runners (geen gebruikerswerkplekken)
   - Centrale Orchestrator met work-queues, planning en foutafhandeling
   - Uniek non-human service-account per bot met least-privilege rechten
   - Inloggegevens uitsluitend uit centrale Secrets Vault (nooit in code of configuratie)
3. Veerkracht en monitoring:
   - Scheid "business exceptions" (ongeldige invoer -> terug naar medewerker) van "system exceptions" (applicatie down -> retry + IT-alert)
   - Volledige auditlog van elke transactie (wie/welke bot, tijdstip, resultaat)
   - OTAP-omgeving: wijzigingen eerst testen na elke patch van de doelapplicatie
```

## Voorbeeld

Een Nederlandse zorgverzekeraar verwerkt maandelijks 4.200 wijzigingsformulieren die nog deels moeten worden ingevoerd in een 15 jaar oud administratiesysteem zonder API, dat over 18 maanden wordt vervangen. Het architectuurteam keurt een tijdelijke RPA-oplossing goed met een vaste einddatum en duidelijke uitzonderingsafhandeling.

```text output
RPA-ontwerp Zorgadministratie (Tijdelijke overbrugging 18 maanden):
- Proces              : Verwerken adres- en poliswijzigingen uit klantportaal naar Legacy-Admin
- Architectuur        : 2 unattended bot-runners in geïsoleerd VLAN + centrale Orchestrator
- Identiteit          : Service-accounts 'svc-rpa-polis-01/02' met alleen schrijfrechten op polismodule
- Verwerking          : Work-queue met max 3 retries; bij onbekende postcode -> business-exception naar backoffice
- Monitoring          : Dashboard toont succesratio (doel > 95%) en wachtrijlengte; alert bij > 5 opeenvolgende systeemfouten
- Uitfasering         : Gekoppeld aan migratiekalender nieuw kernsysteem (Q3 volgend jaar)
```

## Veelvoorkomende fouten

- **RPA inzetten op een ongestructureerd of veranderlijk proces**: als medewerkers wekelijks uitzonderingen op gevoel oplossen, produceert een bot vooral foutmeldingen en extra herstelwerk.
- **Bots laten draaien onder het account van een echte medewerker**: dit schendt functiescheiding, maakt auditlogs onbruikbaar en laat de bot stilvallen zodra het wachtwoord of de MFA van die medewerker wijzigt.
- **Geen koppeling met het wijzigingsbeheer (CAB) van doelapplicaties**: een kleine UI-update in het ERP of een browserupdate legt onaangekondigd alle bots plat op maandagochtend.
- **Geen exit-strategie vastleggen**: tijdelijke RPA-oplossingen blijven jarenlang draaien en vormen een kostbare laag technische schuld.

## Controle achteraf

- Controleer of de keuze voor RPA boven een API aantoonbaar is onderbouwd en voorzien van een herbeoordelings- of uitfaseringsdatum.
- Verifieer dat elke bot een eigen service-account met minimale rechten gebruikt en dat alle wachtwoorden uit een centrale secrets vault komen.
- Test zowel een zakelijke fout (ongeldige invoer) als een technische fout (doelapplicatie onbereikbaar) en controleer de juiste escalatie.
- Bevestig dat de RPA-afhankelijkheden zijn vastgelegd in de CMDB bij de doelapplicaties.
---
id: ontwerp-document-management-dms-archief
title: Document Management Systeem (DMS) ontwerpen voor metadata, versiebeheer en archiefwet
category: ontwerp
subcategory: Documentatie
description: Ontwerpkader voor een duurzaam DMS met metadatamodel, zaakgericht werken, versiebeheer, bewaartermijnen en duurzame toegankelijkheid volgens archiefwetgeving.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Governance, Documentatie, Compliance]
tags: [dms, document-management, metadata, versiebeheer, zaakgericht-werken, archiefwet, retentie, compliance]
wp: [P2-K1-W1, B1-K2-W2]
related: [data-classificatie-retentieplan, documentatiestructuur-kennisbank-beheren, avg-gdpr-privacy-voor-it-beheer, ontwerp-search-architectuur-enterprise-zoeken]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Veel organisaties bewaren cruciale contracten, vergunningen, bouwtekeningen en besluiten in diepe mappenstructuren op netwerkschijven. Daardoor zijn definitieve versies lastig vindbaar, blijven persoonsgegevens te lang bewaard en kan bij audits of verzoeken (zoals Woo of AVG-inzage) niet worden aangetoond wat de officiële versie was. Een goed ontworpen Document Management Systeem (DMS) vervangt willekeurige mappen door gestructureerde metadata, zaakgericht werken en geautomatiseerde bewaar- en vernietigingsregels.

## Ontwerpprincipes en afwegingen

Een toekomstbestendig DMS scheidt opslag van presentatie: documenten worden niet gevonden door het onthouden van een mapnaam, maar via verplichte metadata en zaaknummers. Voor publieke organisaties gelden aanvullend eisen vanuit de Archiefwet (duurzame toegankelijkheid, selectielijst en overbrenging naar een e-depot), terwijl commerciële bedrijven moeten voldoen aan fiscale bewaarplichten (7 jaar) en AVG-opslagbeperking.

| Ontwerponderdeel | Traditionele mappenstructuur | Metadatagedreven DMS / Zaaksysteem | Meerwaarde voor de organisatie |
| --- | --- | --- | --- |
| Vindbaarheid | Afhankelijk van mapnaam en pad | Filteren op zaaktype, status, datum, eigenaar | Sneller zoeken, ook bij reorganisaties |
| Versiebeheer | `Contract_v2_DEF_echtDEF.docx` | Automatisch minor (0.1) en major (1.0) + audittrail | Altijd aantoonbaar welke versie is vastgesteld |
| Retentie & vernietiging | Handmatig (gebeurt zelden) | Automatische retentielabels op basis van documenttype | Compliance met AVG en fiscale/archiefwetgeving |
| Duurzame opslag | Eigen bestandsformaten | Automatische conversie naar PDF/A bij vaststelling | Document blijft over 10-20 jaar nog leesbaar |

## Aanpak en sjabloon

Houd het metadatamodel bewust compact (maximaal 6 tot 8 velden per documenttype) en vul zoveel mogelijk velden automatisch vanuit het zaak- of CRM-systeem. Te veel handmatige invulvelden leiden ertoe dat gebruikers het DMS omzeilen en bestanden lokaal opslaan.

```yaml
dms_metadatamodel_sjabloon:
  documenttype: "Overeenkomst / Besluit"
  verplichte_velden:
    - naam: "zaak_id"
      bron: "automatisch overgenomen uit zaaksysteem/CRM"
    - naam: "documentcategorie"
      type: "vaste keuzelijst (Contract, Vergunning, Beleid, Factuur, HR)"
    - naam: "status"
      waarden: ["Concept", "Ter beoordeling", "Vastgesteld", "Vervallen"]
    - naam: "classificatie"
      waarden: ["Openbaar", "Intern", "Vertrouwelijk", "Strikt Vertrouwelijk"]
    - naam: "eigenaar_afdeling"
      bron: "automatisch uit gebruikersprofiel"
    - naam: "retentieklasse"
      bron: "automatisch gekoppeld aan documentcategorie (bijv. 7 jaar na afloop)"
  levenscyclus_regels:
    vaststelling: "alleen major versie (1.0), automatische PDF/A-conversie en read-only lock"
    vernietiging: "automatische vernietigingslijst na afloop retentietermijn + akkoord recordmanager"
    audittrail: "onveranderlijke log van aanmaak, wijziging, raadpleging en vernietiging"
```

## Voorbeeld

Een woningcorporatie met 14.000 woningen en 160 medewerkers vervangt drie verouderde netwerkschijven door een zaakgericht DMS gekoppeld aan het ERP-systeem. Huurcontracten, onderhoudsdossiers en klachtafhandeling krijgen een vast metadatamodel en geautomatiseerde bewaartermijnen.

```text output
DMS-ontwerp Woningcorporatie:
- Zaaktypen           : Huurovereenkomst, Mutatie-onderhoud, Klacht, Inkoopcontract
- Automatische vulling: Adres, huurder-ID en zaaknummer komen direct uit het vastgoed-ERP
- Versiebeheer        : Concepten (0.x) alleen zichtbaar voor behandelaar; getekend contract (1.0) als PDF/A vergrendeld
- Retentieregels      :
  * Huurcontract      : 7 jaar na beëindiging huurrelatie -> daarna vernietigingsvoorstel
  * Sollicitatiebrief : 4 weken na afwijzing (of 1 jaar met toestemming) -> automatische verwijdering
- Resultaat           : Gemiddelde zoektijd per dossier daalt van 6 minuten naar 20 seconden; AVG-audit direct geslaagd
```

## Veelvoorkomende fouten

- **Oude mappenstructuren één-op-één migreren ("lift-and-shift")**: zonder opschoning en metadata verplaats je de rommel alleen naar een duurder platform.
- **Te veel verplichte handmatige metadatavelden eisen**: als opslaan 2 minuten kost, wijken medewerkers uit naar e-mailbijlagen en lokale mappen.
- **Geen koppeling maken tussen documentstatus en bewaartermijn**: als de retentieklok start bij aanmaak in plaats van bij afsluiten van een zaak of einde contract, worden lopende contracten te vroeg genomineerd voor vernietiging.
- **Gebruikersondersteuning en recordmanagement vergeten**: een DMS slaagt alleen als er een beheerder (recordmanager) is voor keuzelijsten, vernietigingsgoedkeuring en gebruikersadoptie.

## Controle achteraf

- Test de volledige levenscyclus van één documenttype: aanmaak (concept), goedkeuring (PDF/A + slot), zoeken op metadata en het genereren van een vernietigingsvoorstel.
- Controleer of gebruikers maximaal 2 tot 3 velden handmatig hoeven in te vullen bij opslag.
- Verifieer dat de audittrail ongewijzigd vastlegt wie een vastgesteld document heeft goedgekeurd en bekeken.
- Toets de retentieklassen tegen de actuele selectielijst, fiscale bewaarplicht en het AVG-verwerkingsregister.
---
id: ontwerp-search-architectuur-enterprise-zoeken
title: Enterprise Search ontwerpen over meerdere bronnen met security trimming
category: ontwerp
subcategory: Securityarchitectuur
description: Architectuurrichtlijnen voor organisatiebreed zoeken over meerdere systemen met behoud van bronsysteemrechten, connectoren, relevantie-tuning en performance.
kind: reference
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, Security, Data, Integratie]
tags: [enterprise-search, security-trimming, acl, connectoren, zoekindex, relevantie, federated-search, architectuur]
wp: [P2-K1-W1, B1-K2-W1]
related: [ontwerp-rag-architectuur-interne-kennisbank, ontwerp-document-management-dms-archief, identity-access-management-ontwerp-rbac-abac, ontwerp-ai-copilot-data-readiness-rechten]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Medewerkers verliezen dagelijks veel tijd omdat kennis verspreid staat over SharePoint, een DMS, een ticketsysteem, wiki's en ERP-modules. Enterprise Search biedt één centrale zoekbalk over al deze bronnen. De grootste architectuuruitdaging is niet het vinden van tekst, maar **security trimming**: garanderen dat iedere gebruiker uitsluitend zoekresultaten en tekstfragmenten (snippets) ziet waarvoor hij in het bronsysteem ook daadwerkelijk geautoriseerd is.

## Ontwerpprincipes en afwegingen

Bij Enterprise Search kies je tussen een gecentraliseerde zoekindex (connectoren halen content en rechten op) en federated search (de zoekvraag wordt realtime doorgestuurd naar bronsystemen). Voor goede snelheid en uniforme relevantiesortering is een centrale index meestal nodig, mits rechtenbetrouwbaarheid strak is ontworpen.

| Ontwerpaspect | Centrale index met ACL-sync | Federated search (live query) | Wanneer toepassen |
| --- | --- | --- | --- |
| Zoeksnelheid | Zeer snel (< 300 ms) | Afhankelijk van traagste bronsysteem | Centrale index bij grote volumes en meerdere bronnen |
| Actualiteit van rechten | Near-realtime (seconden tot minuten) | Direct actueel in bronsysteem | Federated alleen bij extreem gevoelige, snel wisselende ACL's |
| Relevantie & ranking | Uniform over alle bronnen (facetten/boosts) | Lastig te combineren tussen systemen | Centrale index biedt veruit de beste gebruikerservaring |
| Belasting bronsystemen | Alleen tijdens incrementele crawl | Bij elke zoekopdracht van elke gebruiker | Centrale index beschermt ERP/CRM tegen zoekpieken |

## Aanpak en sjabloon

Ontwerp de zoekarchitectuur rond een canoniek documentmodel (uniforme velden voor titel, auteur, datum, bron en toegangsrechten) en hanteer **early binding** (rechten filteren in de zoekindex op basis van een eenduidige identiteitsmapping) in plaats van late binding, zodat zoekresultaten, aantallen en facetten nooit verboden informatie lekken.

```text safe
Enterprise Search ontwerpsjabloon (Met Security Trimming)
1. Identiteitsmapping:
   - Koppel elke gebruiker aan één centrale identiteit (OIDC/Entra ID Object-ID + groeps-ID's)
   - Vertaal lokale bronsysteemgroepen via een Identity Mapper naar centrale ACL-tokens
2. Bronconnectoren en synchronisatie:
   - Content-crawl : incrementeel (elke 15-60 min) + delete-detectie
   - ACL-crawl     : aparte, snelle permissie-sync (elke 5-15 min) bij rechtenwijzigingen
   - Uitsluiting   : bronnen met "Strikt Vertrouwelijk" alleen opnemen na expliciete security-goedkeuring
3. Index- en relevantie-ontwerp:
   - Canoniek schema: [id, bron, titel, samenvatting, tekst, gewijzigd_op, eigenaar, acl_allow, acl_deny]
   - Security trimming: verplichte filterquery op (acl_allow MATCH user_tokens AND NOT acl_deny MATCH user_tokens)
   - Ranking: boost op titel, recente wijzigingsdatum en gecertificeerde kennisartikelen
4. Monitoring en kwaliteit:
   - Meet zoeklatentie (p95 < 500 ms), "0-resultaten"-zoekopdrachten en click-through-rate
```

## Voorbeeld

Een ingenieursbureau met 650 adviseurs wil projectdocumenten uit het DMS, meldingen uit het ITSM-portaal en technische standaarden uit de interne wiki doorzoekbaar maken vanuit één intranetzoekbalk. Het beveiligingsteam eist dat vertrouwelijke aanbestedingsprojecten alleen zichtbaar zijn voor het toegewezen projectteam.

```text output
Enterprise Search architectuur Ingenieursbureau:
- Gekoppelde bronnen  : DMS (420.000 docs), Wiki (14.000 pagina's), ITSM-Kennisbank (9.500 artikelen)
- Security trimming   : Early binding op Entra ID groeps-ID's; acl_deny krijgt altijd voorrang boven acl_allow
- Sync-frequenties    : ACL-wijzigingen elke 5 minuten; nieuwe documenten elke 15 minuten
- Gebruikerservaring  : Facetten op Bron, Projectfase, Jaar en Documentstatus; verouderde versies standaard verborgen
- Beveiligingstest    : Gebruiker uit projectgroep verwijderd -> binnen 5 min verdwenen uit resultaten én facet-tellers
```

## Veelvoorkomende fouten

- **Late binding zonder facet-correctie gebruiken**: zelfs als een verboden document wordt verborgen uit de lijst, kan een facet-teller ("Aanbesteding X: 12 documenten") of auto-complete suggestie vertrouwelijke informatie verraden.
- **Alleen content synchroniseren en rechtenwijzigingen vergeten**: als een medewerker van afdeling wisselt maar de ACL-sync pas een week later draait bij een volledige crawl, blijven oude resultaten veel te lang zichtbaar.
- **Lokale applicatierechten verkeerd mappen naar centrale groepen**: complexe `deny`-regels of geneste groepen in het bronsysteem worden vaak vereenvoudigd, waardoor gebruikers onbedoeld te veel zien.
- **Relevantie nooit bijsturen na livegang**: zonder analyse van veelgezochte termen met 0 resultaten en zonder synoniemenlijst (bijv. vakjargon en afkortingen) haken gebruikers snel af.

## Controle achteraf

- Voer een negatieve autorisatietest uit: verwijder een testgebruiker uit een beveiligingsgroep en controleer dat zowel documenten, snippets, auto-complete als facet-aantallen binnen de SLA-tijd verdwijnen.
- Controleer hoe het systeem omgaat met conflicterende rechten (`allow` en `deny` tegelijk) en bevestig dat `deny` altijd wint.
- Verifieer dat de zoeklatentie (p95) bij gelijktijdig piekgebruik onder de afgesproken norm blijft zonder het bronsysteem te overbelasten.
- Richt een maandelijks kort overleg in om 0-resultaten-zoekopdrachten en synoniemenlijsten bij te werken.
---
id: ontwerp-api-catalogus-developer-portal
title: Interne API-catalogus en developer portal ontwerpen voor hergebruik en levenscyclusbeheer
category: ontwerp
subcategory: Architectuur
description: Ontwerpblauwdruk voor een interne API-catalogus en developer portal waarmee teams API's ontdekken, hergebruiken, veilig afnemen en gecontroleerd uitfaseren.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Integratie, API, Governance]
tags: [api-catalogus, developer-portal, openapi, api-governance, levenscyclus, hergebruik, self-service, integratie]
wp: [P2-K1-W1, P2-K2-W1]
related: [ontwerp-api-gateway-integratiearchitectuur, api-contract-versiebeheer-ontwerp, ontwerp-applicatie-integratie-api-bestandsuitwisseling-queue, ontwerp-rpa-procesautomatisering-architectuur]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In groeiende IT-landschappen bouwen teams regelmatig dubbele koppelingen omdat niemand weet welke interne API's al bestaan, wie de eigenaar is of hoe toegang moet worden aangevraagd. Een interne API-catalogus met developer portal lost dit op door alle API-contracten, documentatie, testomgevingen en toegangsprocedures centraal en vindbaar aan te bieden. Zo vergroot je hergebruik, verkort je de aansluittijd en voorkom je ongecontroleerde "shadow API's".

## Ontwerpprincipes en afwegingen

Een goede API-catalogus is geen handmatig bijgehouden Word-lijst, maar een levend portaal dat automatisch wordt gevoed vanuit versiebeheer (Git) en de API-gateway. Het ontwerp moet zowel aanbieders (API-providers) als afnemers (API-consumers) ondersteunen zonder onnodige bureaucratie.

| Onderdeel | Minimale variant (Startend) | Volwassen Developer Portal | Meerwaarde |
| --- | --- | --- | --- |
| Registratie | Handmatige upload OpenAPI-spec | Automatische publicatie via CI/CD-pijplijn | Documentatie blijft altijd synchroon met productie |
| Toegangsaanvraag | ITSM-ticket met handmatige sleuteluitgifte | Self-service aanvraag + eigenaar-goedkeuring -> OAuth-client | Aansluittijd daalt van weken naar uren |
| Levenscyclus | Alleen status "Actief" | Design -> Beta -> Actief -> Deprecated -> Uitgefaseerd | Afnemers weten tijdig wanneer ze moeten migreren |
| Ontdekbaarheid | Simpele alfabetische lijst | Zoeken op domein, dataklasse, SLA, eigenaar en voorbeelden | Sneller hergebruik en minder dubbele koppelingen |

## Aanpak en sjabloon

Verplicht een minimaal metadatabestand naast elke OpenAPI- of AsyncAPI-specificatie in Git. Koppel de publicatie aan een automatische linting-check (bijvoorbeeld op naamgeving, authenticatie en foutmeldingen) zodat alleen kwalitatief goede API's in de catalogus verschijnen.

```yaml
api_catalogus_registratie:
  api_id: "klant-kerngegevens-v2"
  titel: "Klant Kerngegevens API"
  domein: "Klantbeheer"
  eigenaar_team: "Team-CRM-Integratie"
  contactkanaal: "crm-integratie@organisatie.nl"
  levenscyclus:
    status: "Actief"
    gelanceerd_op: "2026-03-01"
    uitfasering_vorige_versie: "v1 vervalt op 2027-01-01"
  contract:
    specificatie: "openapi-v2.yaml (automatisch gepubliceerd vanuit Git)"
    sandbox_url: "https://sandbox-api.intern.organisatie.nl/klanten/v2"
  beveiliging_en_sla:
    authenticatie: "OAuth 2.0 Client Credentials + mTLS"
    classificatie: "Vertrouwelijk (persoonsgegevens)"
    beschikbaarheid_sla: "99,9% tijdens kantooruren"
    rate_limit: "100 requests/seconde per afnemer"
  onboarding:
    goedkeuring_vereist: true
    goedkeurder: "Product Owner Klantbeheer"
```

## Voorbeeld

Een middelgrote onderwijs- en examenorganisatie met 8 ontwikkelteams en 45 interne API's merkt dat nieuwe webportalen gemiddeld 4 weken wachten op documentatie en testtoegang. Het integratieteam ontwerpt een interne developer portal (gekoppeld aan de bestaande API-gateway en Git-repositories) met geautomatiseerde OpenAPI-publicatie en self-service sandbox-toegang.

```text output
Resultaat Developer Portal (Examenorganisatie):
- Geregistreerde API's : 45 productie-API's + 6 in ontwerp (design-first review)
- Automatische checks  : CI/CD valideert OpenAPI-spec, verplichte foutcodes en OAuth-scopes vóór publicatie
- Self-service flow    :
  * Sandbox-toegang    : direct automatisch verstrekt na klikken in portal
  * Productie-toegang  : goedkeuringsverzoek naar API-eigenaar (gemiddelde doorlooptijd: 1 werkdag)
- Levenscyclusbeheer   : 5 verouderde v1-API's gemarkeerd als 'Deprecated' met zichtbare lijst van actieve afnemers
- Effect na 6 maanden  : Aansluittijd verkort van 4 weken naar 2 dagen; 7 voorgenomen dubbele koppelingen voorkomen
```

## Veelvoorkomende fouten

- **De catalogus loskoppelen van de ontwikkelstraat**: als teams documentatie handmatig in een apart portaal moeten overtypen, raakt de catalogus binnen enkele maanden verouderd en verliest zij haar geloofwaardigheid.
- **Geen inzicht bijhouden in wie welke API afneemt**: zonder registratie van afnemers (via OAuth-clients of API-gateway-abonnementen) kun je bij een brekende wijziging of uitfasering niemand gericht informeren.
- **Alleen technische endpoints tonen zonder functionele context**: ontwikkelaars en architecten moeten ook snel zien welke domeinregels, SLA's, dataklassificatie en sandbox-voorbeelden gelden.
- **Shadow API's niet detecteren**: als teams nieuwe API's direct live kunnen zetten buiten de API-gateway en catalogus om, blijft een groot deel van het landschap onzichtbaar.

## Controle achteraf

- Controleer of nieuwe API-versies automatisch via de CI/CD-pijplijn in de catalogus worden gepubliceerd zonder handmatige kopieerstappen.
- Verifieer dat voor elke productie-API een actieve eigenaar, dataklassificatie, SLA en actuele lijst van aangesloten afnemers bekend is.
- Test de volledige onboarding-flow voor een nieuwe afnemer van zoeken in de portal tot eerste succesvolle aanroep op de sandbox-omgeving.
- Vergelijk periodiek de geregistreerde API's in de catalogus met de actieve routes op de API-gateway om ongeregistreerde API's op te sporen.
