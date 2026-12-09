---
id: ontwerp-bandbreedte-wan-internet-dimensioneren
title: Benodigde WAN- en internetbandbreedte berekenen voor kantoor, cloud en Teams
category: ontwerp
subcategory: Infrastructuurontwerp
description: Rekenmethode en sjabloon om WAN- en internetbandbreedte te dimensioneren voor kantoorgebruikers, SaaS-applicaties, Microsoft Teams en cloudback-ups.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Netwerkontwerp, Cloud]
tags: [wan, internet, bandbreedte, dimensioneren, teams, saas, gelijktijdigheid, qos, piekbelasting, capaciteit]
wp: [P2-K1-W1, P2-K2-W1]
related: [capaciteitsplanning, ontwerp-netwerk-core-distributie-access-bandbreedte, ontwerp-back-up-bandbreedte-venster-berekenen, ontwerp-latentie-budget-ketenprestaties]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een ondergedimensioneerde internet- of WAN-verbinding leidt direct tot haperende videogesprekken, trage SaaS-applicaties en uitlopende cloudback-ups. Met een gestructureerde bandbreedteberekening op basis van gebruikersprofielen, gelijktijdigheidsfactoren en achtergrondverkeer bepaal je onderbouwd welke lijnverbinding, symmetrie en QoS-reservering nodig zijn voor betrouwbare prestaties.

## Ontwerpprincipes en afwegingen

Bij het dimensioneren van WAN- en internetbandbreedte volstaat een vuistregel per medewerker niet meer. Moderne werkplekken genereren zowel downstream- als upstreamverkeer door videoconferenties (Teams, Zoom), continue OneDrive/SharePoint-synchronisatie en cloudback-ups. Houd naast het gemiddelde verbruik vooral rekening met de gelijktijdigheidsfactor (concurrency) tijdens piekmomenten zoals de maandagochtend of een organisatiebrede online vergadering.

| Verkeerstype | Bandbreedte per sessie (gemiddeld) | Piek / HD-profiel | Richtinggevoeligheid |
| --- | --- | --- | --- |
| Regulier kantoor- en SaaS-gebruik (web, e-mail, ERP) | 0,5 tot 1 Mbps | 2 Mbps | Voornamelijk downstream |
| Teams/Zoom audio + schermdelen | 0,5 tot 1,5 Mbps | 2 Mbps | Symmetrisch (up en down) |
| Teams/Zoom HD-video (1-op-1 of groepscall) | 2 tot 4 Mbps | 4 tot 6 Mbps | Symmetrisch (up en down) |
| VDI / Remote Desktop (RDS/AVD) | 0,5 tot 1,5 Mbps | 3 Mbps | Voornamelijk downstream |
| Cloudback-up / off-site replicatie | Afhankelijk van venster | Bulk (rate-limited) | Voornamelijk upstream |

Voor kantoorlocaties geldt als richtlijn dat de nominale piekbelasting niet boven 70 procent van de gecontracteerde lijnkapaciteit mag uitkomen. De resterende 30 procent fungeert als buffer voor TCP-bursts, Windows-updates en tijdelijke pieken. Bij zakelijke internetlijnen met veel videobellen is een symmetrische glasvezelverbinding (up gelijk aan down) sterk aan te raden.

## Aanpak en sjabloon

Verzamel eerst het aantal gelijktijdig aanwezige gebruikers op locatie, verdeel hen in gebruikersprofielen en tel daar vast achtergrondverkeer (back-up, VPN, gast-wifi, VoIP) bij op. Pas daarna een groeimarge en een overheadfactor van 15 tot 20 procent toe voor VPN-encapsulatie (IPsec/TLS) en protocoloverhead.

```text safe
Rekenmodel WAN- en internetbandbreedte (ontwerpsjabloon)
1. Bepaal aanwezige gebruikers op piekmoment:
   N_piek = Totaal_medewerkers x Aanwezigheidsfactor (bijv. 0,80 bij hybride werken)

2. Bereken interactief gebruikersverkeer (down en up apart):
   BW_saas   = N_piek x 1,0 Mbps x Gelijktijdigheid_saas (bijv. 0,50)
   BW_video  = N_piek x 3,0 Mbps x Gelijktijdigheid_video (bijv. 0,30)
   BW_vdi    = N_vdi  x 1,5 Mbps x Gelijktijdigheid_vdi (bijv. 0,85)

3. Voeg vast en achtergrondverkeer toe:
   BW_gast   = Geconfigureerde limiet gast-wifi (bijv. 50 Mbps)
   BW_backup = (Dagelijkse_wijziging_GB x 8000) / (Venster_uren x 3600) [in Mbps]

4. Tel op en pas overhead + groeimarge toe:
   BW_bruto  = (BW_saas + BW_video + BW_vdi + BW_gast + BW_backup) x 1,20 (overhead)
   BW_target = BW_bruto / 0,70 (max 70% benutting) x 1,25 (groeimarge 3 jaar)

5. Kies redundantie en QoS:
   - Primair: symmetrische glasvezel met SLA
   - Secundair: gescheiden drager (bijv. coax/5G) voor continuiteit op kernverkeer
   - QoS: prioriteer real-time audio/video (DSCP EF/AF41) en beperk bulkverkeer
```

## Voorbeeld

Een middelgrote gemeente opent een vernieuwd stadskantoor met 250 medewerkers. Op drukke dinsdagen en donderdagen is 80 procent aanwezig (200 medewerkers). Tijdens de piek tussen 09:30 en 11:30 werkt 60 procent actief in cloud- en zaakapplicaties en zit 35 procent tegelijk in een Teams-videovergadering (3 Mbps symmetrisch). Daarnaast is er een gast-wifi met een harde limiet van 50 Mbps en een nachtelijke cloudreplicatie die buiten kantoortijden draait (overdag geblokkeerd). De architect rekent de benodigde symmetrische verbinding uit.

```text output
Invoer stadskantoor (piekmoment overdag):
- Aanwezige gebruikers (N_piek) : 250 x 0,80 = 200 gebruikers
- SaaS / zaakapplicaties (60%)  : 200 x 0,60 x 1,0 Mbps = 120 Mbps down /  30 Mbps up
- Teams HD-video (35%)          : 200 x 0,35 x 3,0 Mbps = 210 Mbps down / 210 Mbps up
- Gast-wifi (rate-limited)      :  50 Mbps down /  20 Mbps up
- Cloudback-up overdag          :   0 Mbps (gepland tussen 20:00 en 06:00)

Subtotaal netto piekverkeer:
- Downstream : 120 + 210 + 50 = 380 Mbps
- Upstream   :  30 + 210 + 20 = 260 Mbps

Inclusief 20% protocol-/VPN-overhead:
- Downstream : 380 x 1,20 = 456 Mbps
- Upstream   : 260 x 1,20 = 312 Mbps

Met max 70% lijnbenutting en 25% groeimarge:
- Downstream ontwerp : (456 / 0,70) x 1,25 = 814 Mbps
- Upstream ontwerp   : (312 / 0,70) x 1,25 = 557 Mbps

Ontwerpkeuze:
- Primaire lijn : 1 Gbps symmetrische zakelijke glasvezel (BGP/SLA)
- Back-uplijn   : 200 Mbps symmetrisch via gescheiden toegangspunt (alleen kern-VLANs)
- QoS-beleid    : 30% gegarandeerd voor Teams/VoIP, gast-wifi en Windows Update op max 50 Mbps
```

## Veelvoorkomende fouten

- **Asymmetrische verbinding kiezen bij veel videobellen**: een lijn van 1000/50 Mbps lijkt ruim, maar raakt bij 15 gelijktijdige Teams-gesprekken direct verzadigd op de upstream, waardoor audio wegvalt.
- **Alleen op gemiddelden over 24 uur rekenen**: een maandgemiddelde van 80 Mbps verbergt pieken van 450 Mbps tussen 10:00 en 11:00 uur, precies wanneer medewerkers productief moeten zijn.
- **VPN- en firewalldoorvoer vergeten**: een 1 Gbps glasvezelverbinding levert weinig op als de firewall met SSL-inspectie en IPS maximaal 350 Mbps kan verwerken.
- **Geen verkeersscheiding voor bulkverkeer**: zonder QoS of tijdsvensters drukt een OneDrive-migratie of Windows-update-uitrol het real-time spraak- en videoverkeer weg.

## Controle achteraf

- Controleer of de berekende upstream- en downstreampiek na 20 procent overhead onder 70 procent van de gecontracteerde lijnsnelheid blijft.
- Verifieer of de firewall, router en eventuele SD-WAN-appliance de volledige lijnkapaciteit aankunnen met alle ingeschakelde securityfuncties (IPS, TLS-inspectie, IPsec).
- Toets of bij uitval van de primaire lijn het kritieke verkeer (telefonie, zorg- of zaakapplicaties) op de secundaire lijn blijft werken terwijl gast-wifi automatisch wordt beperkt.
- Richt 95e-percentiel bandbreedtemonitoring (SNMP/NetFlow) in zodat structurele groei tijdig voor het bereiken van de 70%-grens zichtbaar wordt.
---
id: ontwerp-database-sizing-ram-cpu-storage
title: Databaseserver dimensioneren op werkset in RAM, IOPS en transactielogs
category: ontwerp
subcategory: Infrastructuurontwerp
description: Praktisch rekenmodel om CPU, werkgeheugen, storage-IOPS en transactielogopslag van een relationele databaseserver onderbouwd te dimensioneren.
kind: reference
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, Databases, Storage]
tags: [database, sizing, ram, werkset, iops, transactielog, cpu, sql-server, postgresql, capaciteit]
wp: [P2-K1-W1, P2-K2-W1]
related: [server-sizing-rekenvoorbeeld-cpu-ram-disk, storage-ontwerp-raid-iops-rekenvoorbeeld, capaciteitsplanning, ontwerp-memory-overcommit-cpu-ready-virtualisatie]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een relationele database (zoals PostgreSQL, SQL Server of MariaDB) is vaak het centrale knelpunt van een applicatielandschap. Als het werkgeheugen te klein is of de opslag te weinig IOPS levert, stijgt de querylatentie exponentieel. Met een onderbouwde sizing op basis van de actieve werkset, lees-/schrijfverhouding en transactielogs voorkom je zowel dure overdimensionering als onvoorspelbare prestatieproblemen.

## Ontwerpprincipes en afwegingen

Databaseprestaties worden primair bepaald door hoeveel van de actieve gegevens (de werkset: veelgebruikte tabellen en indexen) in het RAM-geheugen (buffer pool / shared buffers) past. Elke pagina die niet in RAM staat, vereist een dure schijfbewerking. Daarnaast hebben dataverkeer, transactielogs en tijdelijke werkruimte (tempdb / pg_temp) elk een eigen I/O-profiel.

| Component | I/O-patroon | Belangrijkste metriek | Ontwerprichtlijn |
| --- | --- | --- | --- |
| Geheugen (RAM) | Willekeurige toegang | Buffer cache hit ratio (> 98%) | Volledige actieve werkset + OS + verbindingen in RAM |
| Datafiles (.mdf / base) | Random read/write (8 KB - 16 KB) | IOPS en leeslatentie (< 5 ms) | Snelle SSD/NVMe; scheiden van logverkeer waar mogelijk |
| Transactielogs (.ldf / WAL) | Sequentieel schrijven | Schrijflatentie (< 1-2 ms) | Lage latentie cruciaal; RAID-10 of dedicated NVMe-tier |
| Temp / Sort-ruimte | Gemengd tijdelijk lezen/schrijven | Doorvoer en piek-IOPS | Eigen volume met voldoende vrije ruimte voor grote joins |
| CPU | Query-parsing, joins, compressie | Cores, kloksnelheid, CPU Ready | Liever hogere kloksnelheid per core dan trage vCPU-aantallen |

Houd bij gevirtualiseerde databaseservers rekening met NUMA-grenzen (Non-Uniform Memory Access). Wijs vCPU's en RAM bij voorkeur zo toe dat de VM binnen één fysieke NUMA-node past, of stem de vNUMA-topologie exact af op de onderliggende host.

## Aanpak en sjabloon

Breng eerst de huidige en verwachte databasegrootte over 3 tot 5 jaar in kaart. Schat daarna de actieve werkset (vaak 15 tot 30 procent van de totale databasegrootte bij OLTP-systemen, en hoger bij rapportage) en meet of schat het aantal transacties per seconde (TPS) tijdens piekuren.

```text safe
Rekenmodel Databaseserver Sizing (ontwerpsjabloon)
1. Geheugen (RAM):
   RAM_werkset     = Totale_DB_grootte x Actieve_werkset_factor (bijv. 0,25)
   RAM_verbindingen= Max_gelijktijdige_sessies x 10 MB (indicatief)
   RAM_totaal      = (RAM_werkset + RAM_verbindingen + 8 GB OS) x 1,25 (groeimarge)

2. Opslagcapaciteit (3-5 jaar groei):
   Disk_data       = (Huidige_DB_GB + Jaargroei_GB x Jaren) x 1,35 (indexen + vrije ruimte)
   Disk_logs       = Dagelijkse_loggroei_GB x Retentiedagen_lokaal x 2 (piekbuffer)
   Disk_temp       = 0,25 x Totale_DB_grootte (minimaal 50 GB)

3. Storage IOPS (piekbelasting):
   IOPS_ruw        = Gemeten_of_geschatte_piek_IOPS x 1,30 (groeimarge)
   Controleer read/write-ratio (bijv. 70% read / 30% write) en RAID-write-penalty:
   - RAID-10: schrijfpenalty = 2
   - RAID-5 : schrijfpenalty = 4
   - RAID-6 : schrijfpenalty = 6
   Backend_IOPS    = (IOPS_ruw x Read%) + (IOPS_ruw x Write% x Write_penalty)

4. CPU-capaciteit:
   Start met gemeten piek-CPU-kernen (target max 65% belasting tijdens piek)
   Reserveer 100% RAM en vermijd hoge CPU-overcommit op de virtualisatiehost
```

## Voorbeeld

Een regionale zorginstelling migreert het elektronisch cliëntendossier (ECD) op PostgreSQL naar een nieuwe omgeving. De huidige database is 400 GB groot en groeit met 80 GB per jaar (horizon: 4 jaar). De actieve werkset van recente dossiers en indexen bedraagt 25 procent van de verwachte eindgrootte. Tijdens de ochtendoverdracht zijn er maximaal 350 gelijktijdige databaseverbindingen (via connection pooling teruggebracht tot 120 actieve sessies) en een piekbelasting van 2.400 IOPS (65 procent lezen, 35 procent schrijven) op een RAID-10 NVMe-pool.

```text output
1. Capaciteit over 4 jaar:
- Verwachte DB-grootte : 400 GB + (4 x 80 GB) = 720 GB
- Data-volume (+35%)   : 720 GB x 1,35 = 972 GB -> ontwerp: 1.200 GB
- WAL / transactielogs : 40 GB/dag x 2 dagen x 2 = 160 GB -> ontwerp: 200 GB (eigen volume)
- Temp-volume          : 720 GB x 0,25 = 180 GB -> ontwerp: 200 GB

2. Werkgeheugen (RAM):
- Actieve werkset      : 720 GB x 0,25 = 180 GB (shared_buffers + OS page cache)
- Sessies (120 actief) : 120 x 15 MB = ~2 GB (+ work_mem piekbuffer: 6 GB)
- OS + monitoring      : 8 GB
- Subtotaal            : 196 GB
- Met 25% groeimarge   : 245 GB -> ontwerp: 256 GB RAM (100% gereserveerd)

3. Backend-IOPS (RAID-10, write penalty = 2):
- Piek IOPS + 30% groei: 2.400 x 1,30 = 3.120 IOPS
- Read IOPS (65%)      : 3.120 x 0,65 = 2.028 IOPS
- Write IOPS (35% x 2) : 3.120 x 0,35 x 2 = 2.184 IOPS
- Benodigde backend    : 4.212 IOPS (doellatentie < 2 ms op WAL, < 5 ms op data)

4. CPU-toewijzing:
- Gemeten piek: 5 actieve cores -> met 65% target en groeimarge: 12 vCPU's (hoge kloksnelheid)
```

## Veelvoorkomende fouten

- **Transactielogs en datafiles op dezelfde trage schijf plaatsen**: grote onderhoudstaken of index-rebuilds blokkeren dan het sequentiële schrijven van transactielogs, waardoor elke schrijfactie in de applicatie vastloopt.
- **Alleen op gemiddelde IOPS dimensioneren**: een database kan gemiddeld 300 IOPS gebruiken maar tijdens de maandafsluiting of een checkpoint pieken naar 4.000 IOPS.
- **RAID-5 of RAID-6 kiezen voor schrijfintensieve databases**: door de hoge schrijfpenalty (4 tot 6) stijgt de schrijflatentie sterk zodra de write-ratio boven 30 procent uitkomt.
- **Te veel vCPU's toewijzen zonder meting**: een VM met 32 vCPU's op een drukke host veroorzaakt hoge CPU Ready-wachttijden, wat databasequeries juist trager maakt dan een strak gedimensioneerde 8- of 12-core VM.

## Controle achteraf

- Controleer of de verwachte buffer cache hit ratio op basis van de werksetberekening boven 98 procent uitkomt.
- Verifieer dat data, transactielogs en temp-bestanden op gescheiden volumes staan met eigen schijfmonitoring en alarmering bij 80 procent vulling.
- Bevestig dat het geplande back-up- en onderhoudsvenster (indexbeheer, vacuum, statistieken) binnen de beschikbare IOPS- en tijdsruimte past zonder gebruikers overdag te hinderen.
- Toets of licentieregels (zoals per-core licenties bij commerciële databases) in lijn zijn met het gekozen aantal vCPU's.
---
id: ontwerp-webapplicatie-schalen-stateless-sessies
title: Webapplicaties horizontaal schaalbaar ontwerpen met stateless nodes
category: ontwerp
subcategory: Architectuur
description: Ontwerprichtlijnen om webapplicaties horizontaal schaalbaar te maken door sessiestatus, uploads en caches uit de applicatienodes te halen.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Webapplicaties, Cloud]
tags: [stateless, horizontaal-schalen, load-balancer, sessies, redis, schaalbaarheid, availability, webapplicatie, cache]
wp: [P2-K1-W1, B1-K2-W1]
related: [ontwerp-queue-backpressure-rate-limiting, ontwerp-latentie-budget-ketenprestaties, ontwerp-database-sizing-ram-cpu-storage, capaciteitsplanning]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een webapplicatie groeit in bezoekersaantallen of hoge beschikbaarheid vereist, loop je bij verticaal schalen (een steeds zwaardere server) tegen harde grenzen en onderhoudsstilstand aan. Door applicatienodes stateless te ontwerpen en sessiegegevens centraal op te slaan, kun je tijdens pieken moeiteloos extra nodes bijschakelen en updates uitvoeren zonder dat ingelogde gebruikers worden uitgelogd.

## Ontwerpprincipes en afwegingen

Een applicatienode is pas echt stateless wanneer elk HTTP-verzoek door willekeurig welke node achter de load balancer kan worden afgehandeld, zonder afhankelijkheid van lokaal geheugen of lokale schijfopslag. Zodra een node lokaal sessies, geüploade bestanden of tijdelijke winkelwagens bewaart, ontstaat stateful gedrag. Dat dwingt tot sticky sessions op de load balancer, wat ongelijke belasting en sessieverlies bij een node-uitval veroorzaakt.

| Onderdeel | Stateful (niet schaalbaar) | Stateless (horizontaal schaalbaar) | Aanbevolen oplossing |
| --- | --- | --- | --- |
| Gebruikerssessies | Lokaal in geheugen van webserver | Gedeelde in-memory store of signed token | Redis/Valkey-cluster of kortlopende JWT + refresh store |
| Bestands-uploads | Lokale schijf (`/var/www/uploads`) | Gedeelde object storage | S3-compatibele object storage of Azure Blob |
| Applicatiecache | Alleen in-process per node | Gedeelde cache (eventueel met korte L1) | Gecentraliseerde Redis/Valkey-cache |
| Geplande achtergrondtaken | Cronjob op elke webserver | Centrale scheduler of worker-queue | Dedicated worker-pool met distributed lock |
| Logging | Lokale tekstbestanden op node | Gestructureerde log-streaming | Centrale logverzamelaar (ELK, Loki, SIEM) |

Het gebruik van een externe sessieopslag introduceert een nieuwe gedeelde afhankelijkheid. Ontwerp die sessielaag daarom direct hoogbeschikbaar (bijvoorbeeld Redis Sentinel of een managed multi-AZ cache) met een korte time-out en duidelijke TTL (Time-To-Live) per sessie.

## Aanpak en sjabloon

Doorloop bij het ontwerp of de herarchitectuur van een webapplicatie een vaste checklist om alle verborgen lokale status te verwijderen en de load balancing en health checks correct in te richten.

```text safe
Architectuursjabloon Stateless Webapplicatie
1. Toegangslaag (Load Balancer / Reverse Proxy):
   - TLS-terminatie en HTTP/2 of HTTP/3 aan de rand
   - Round-robin of least-connections verdeling (geen sticky sessions nodig)
   - Actieve health check: GET /healthz (controleert proces) en /readyz (controleert DB/Redis)

2. Applicatielaag (N >= 2 identieke nodes):
   - Minimaal 2 nodes over gescheiden hosts of availability zones (N+1)
   - Configuratie uitsluitend via omgevingsvariabelen of secret manager
   - Geen schrijfacties naar lokaal bestandssysteem (behalve tijdelijke /tmp per request)
   - Graceful shutdown: bij SIGTERM geen nieuwe requests accepteren, lopende afronden (max 30s)

3. Gedeelde status- en datalaag:
   - Sessies: gedeelde Redis/Valkey met TLS, authenticatie en TTL (bijv. 30 min idle)
   - Bestanden: object storage met vooraf ondertekende URL's (presigned URLs)
   - Database: connection pooling per node afgestemd op max_connections van DB
```

## Voorbeeld

Een Nederlandse onderwijsinstelling gebruikt een inschrijfportaal voor 18.000 studenten. Tijdens de start van het nieuwe collegejaar openen 4.500 studenten tegelijk het portaal. In de oude opzet draaide de applicatie op één zware VM met lokale PHP-sessies en een lokale map voor geüploade pasfoto's en diploma's. De nieuwe architectuur maakt de applicatie horizontaal schaalbaar met drie lichte applicatienodes (uitbreidbaar naar zes tijdens piekweken).

```text output
Nieuwe stateless opzet inschrijfportaal:
- Load Balancer   : HAProxy/Nginx actief-passief, least-connections, geen sticky sessions
- Web-nodes       : 3x 4 vCPU / 8 GB RAM (normaal), schaalt naar 6 nodes in augustus
- Sessie-opslag   : 3-node Redis Sentinel cluster (sessie-TTL: 45 min, max 2 GB RAM)
- Uploads         : Object storage bucket (private), download via tijdelijke presigned URL
- Database        : PostgreSQL primary + read-replica voor overzichtspagina's
- Connection pool : PgBouncer (max 300 backend-connecties verdeeld over alle web-nodes)

Resultaat bij piektest (5.000 gelijktijdige gebruikers):
- Gemiddelde responstijd : 185 ms (was 4.200 ms met time-outs)
- Uitval van 1 web-node  : 0 uitgelogde studenten, herstel binnen 5 seconden via /readyz
- Rolling deployment     : Update uitgevoerd tijdens kantooruren zonder onderbreking
```

## Veelvoorkomende fouten

- **Sticky sessions aanzetten als snelle pleister**: hierdoor raken gebruikers alsnog hun sessie kwijt bij een node-herstart en blijft oud verkeer op één overbelaste node hangen na het bijschalen.
- **Databaseverbindingen vergeten bij het opschalen**: als elke web-node een pool van 50 verbindingen opent en je schaalt van 3 naar 12 nodes, bereik je plotseling 600 verbindingen en loopt de database vast.
- **Cronjobs op elke web-node laten meedraaien**: facturen, e-mails of importtaken worden dan drie keer tegelijk uitgevoerd zodra er drie nodes draaien.
- **Lokale bestandsopslag over het hoofd zien**: tijdelijke PDF-generatie of geüploade bijlagen die lokaal worden weggeschreven zijn onvindbaar bij het volgende verzoek op een andere node.

## Controle achteraf

- Test tijdens een acceptatietest of een ingelogde gebruiker zonder foutmelding kan blijven werken wanneer één applicatienode hard wordt uitgezet.
- Controleer of een rolling update (node voor node herstarten) nul 5xx-foutmeldingen oplevert dankzij graceful shutdown en readiness-probes.
- Verifieer de maximale totale databaseverbindingen bij het hoogst geplande aantal web-nodes inclusief marge.
- Bevestig dat alle statische bestanden, uploads en logs buiten de applicatienodes worden opgeslagen.
---
id: ontwerp-queue-backpressure-rate-limiting
title: Pieken opvangen met wachtrijen, backpressure en dead-letter queues
category: ontwerp
subcategory: Architectuur
description: Ontwerppatronen om verkeerspieken en trage afhankelijkheden op te vangen met asynchrone wachtrijen, rate limiting, backpressure en dead-letter queues.
kind: concept
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, Integratie, Cloud]
tags: [queue, backpressure, rate-limiting, dlq, dead-letter-queue, asynchroon, piekbelasting, retry, idempotentie, architectuur]
wp: [P2-K1-W1, B1-K2-W1]
related: [ontwerp-applicatie-integratie-api-bestandsuitwisseling-queue, ontwerp-webapplicatie-schalen-stateless-sessies, ontwerp-latentie-budget-ketenprestaties, capaciteitsplanning]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Synchrone koppelingen tussen applicaties zijn kwetsbaar voor verkeerspieken en korte storingen bij externe systemen: als één schakel traag wordt, lopen de threads en verbindingen van alle voorliggende systemen vol. Door wachtrijen (queues), backpressure, rate limiting en dead-letter queues (DLQ) in het ontwerp op te nemen, demp je pieken gecontroleerd en voorkom je dat één trage dienst de hele keten onderuit haalt.

## Ontwerpprincipes en afwegingen

Het doel van load leveling met een wachtrij is het ontkoppelen van de ontvangstsnelheid (producer) en de verwerkingssnelheid (consumer). De producer plaatst een taak op de queue en geeft direct een bevestiging terug, terwijl workers de taken in een stabiel tempo verwerken dat past bij de capaciteit van de database of externe API.

| Mechanisme | Probleem dat het oplost | Werking in het ontwerp | Typische grenswaarde / instelling |
| --- | --- | --- | --- |
| Wachtrij (Queue) | Korte, hevige verkeerspieken | Buffert taken tussen producer en consumer | Max queue-diepte + maximale bewaartijd (TTL) |
| Rate Limiting | Overbelasting door één afnemer of piek | Beperkt aantal verzoeken per seconde/minuut | HTTP 429 Too Many Requests + `Retry-After` |
| Backpressure | Structureel snellere producer dan consumer | Signaleert terug om aanvoer te vertragen | Prefetch-limiet, begrensde buffer, circuit breaker |
| Retry met backoff | Tijdelijke netwerk- of API-storing | Probeert taak opnieuw met oplopende wachttijd | Exponentiële backoff + jitter (bijv. 2s, 8s, 30s) |
| Dead-Letter Queue (DLQ) | Blijvend falende berichten (poison pills) | Parkeert foutieve berichten apart na N pogingen | Max 3 tot 5 retries, daarna naar DLQ + alert |

Een cruciaal ontwerpprincipe bij wachtrijen is **idempotentie**: omdat netwerkstoringen ervoor kunnen zorgen dat een bericht tweemaal wordt afgeleverd (at-least-once delivery), moet de consumer hetzelfde bericht veilig nogmaals kunnen verwerken zonder dubbele facturen, dubbele betalingen of dubbele records aan te maken.

## Aanpak en sjabloon

Leg bij elke asynchrone integratie de capaciteitsgrenzen, het foutafhandelingsbeleid en de herstelprocedure voor de DLQ expliciet vast in het architectuurontwerp.

```text safe
Ontwerpsjabloon Queue, Backpressure en Foutafhandeling
1. Aanvoer en Rate Limiting (Producer / API Gateway):
   - Rate limit per client: bijv. 60 requests/min (burst: 20)
   - Bij overschrijding: direct HTTP 429 met Retry-After header

2. Queue-configuratie (bijv. RabbitMQ, Azure Service Bus, SQS):
   - Duurzame opslag (persistent messages) tegen broker-herstart
   - Maximale wachttijd (SLA): bijv. < 5 minuten tijdens piek
   - Visibility timeout: 2x de maximale verwachte verwerkingstijd per taak

3. Consumer en Backpressure:
   - Prefetch count beperken (bijv. 1 tot 5 berichten per worker)
   - Concurrency-limiet afstemmen op downstream database/API
   - Idempotentie-sleutel (correlation/order-id) controleren voor verwerking

4. Retry en Dead-Letter Queue (DLQ):
   - Retry-beleid: 4 pogingen met exponentiële backoff + random jitter (5s, 20s, 80s, 300s)
   - Na 4 mislukkingen: verplaats bericht + foutreden naar DLQ
   - Monitoring: directe alert zodra DLQ-aantal > 0 of queue-leeftijd > drempelwaarde
```

## Voorbeeld

Een Nederlands MKB-logistiekbedrijf koppelt zijn webshopportaal aan een extern ERP-systeem en een pakketvervoerder-API. Tijdens actiedagen komen er pieken van 250 orders per minuut binnen, terwijl de ERP-API maximaal 40 orders per minuut betrouwbaar kan verwerken. In het nieuwe ontwerp wordt een message broker tussen het portaal en de ERP-connector geplaatst.

```text output
Verkeersprofiel tijdens piekuur (60 minuten):
- Binnenkomende piek    : 250 orders/min gedurende 15 min = 3.750 orders
- Verwerkingscapaciteit : 40 orders/min (begrensd door ERP-API rate limit)
- Maximale opbouw queue : (250 - 40) x 15 min = 3.150 berichten in wachtrij
- Volledige inhaaltijd  : 3.150 / 40 = ~79 minuten na afloop van de piek

Ontwerpkeuzes:
- Portaal -> Queue      : Order direct opgeslagen, klant krijgt binnen 150 ms bevestiging
- Worker-pool           : 4 workers met globale rate limiter op 35 calls/min (veilige marge)
- Idempotentie          : Ordernummer als unieke sleutel in ERP-tabel
- Retry & DLQ           : 4 pogingen met backoff; ongeldige adresgegevens direct naar DLQ
- Alarmering            : Waarschuwing bij > 2.000 berichten of oudste bericht > 60 min;
                          directe melding aan beheer bij > 0 berichten in DLQ
```

## Veelvoorkomende fouten

- **Geen Dead-Letter Queue inrichten**: één corrupt bericht met een ongeldige postcode blijft eindeloos opnieuw worden geprobeerd en bezet de volledige worker-capaciteit (poison pill).
- **Retrying zonder backoff en jitter**: als een externe API kort hapert en duizenden berichten exact tegelijk opnieuw worden verstuurd, veroorzaak je zelf een nieuwe storing (thundering herd).
- **De DLQ wel aanmaken maar nooit monitoren**: berichten stapelen zich wekenlang ongemerkt op in de DLQ totdat klanten bellen over ontbrekende orders of facturen.
- **Onbegrensde wachtrijen zonder backpressure**: wanneer de aanvoer structureel hoger is dan de verwerking, loopt de schijf of het geheugen van de message broker uiteindelijk vol en crasht het hele platform.

## Controle achteraf

- Test met een foutinjectie (bijvoorbeeld door de downstream-API tijdelijk uit te schakelen) of berichten netjes worden gebufferd, vertraagd opnieuw worden geprobeerd en na herstel zonder dubbele verwerking worden afgehandeld.
- Controleer of een bewust foutief bericht na het ingestelde aantal pogingen in de DLQ belandt en binnen één minuut een melding triggert.
- Verifieer dat er een gedocumenteerde en geteste procedure bestaat om gecorrigeerde berichten vanuit de DLQ opnieuw aan te bieden (replay).
- Toets of de maximale verwachte wachtrijdiepte past binnen het geheugen, de schijfruimte en de zakelijke SLA voor verwerkingstijd.
---
id: ontwerp-dns-ttl-strategie-migratie-failover
title: DNS TTL-strategie ontwerpen voor normale operatie, migraties en failover
category: ontwerp
subcategory: Infrastructuurontwerp
description: Richtlijnen en stappenplan om DNS Time-To-Live (TTL) waarden strategisch te kiezen voor stabiel bedrijf, soepele migraties en snelle failover.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Netwerkontwerp, DNS]
tags: [dns, ttl, migratie, failover, caching, rto, beschikbaarheid, cutover, resolver, continuiteit]
wp: [P2-K1-W1, P2-K2-W1]
related: [ontwerp-latentie-budget-ketenprestaties, capaciteitsplanning, ontwerp-webapplicatie-schalen-stateless-sessies, ontwerp-bandbreedte-wan-internet-dimensioneren]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De Time-To-Live (TTL) van een DNS-record bepaalt hoe lang resolvers en clients een opgevraagd IP-adres mogen cachen voordat zij opnieuw de autoritatieve DNS-server raadplegen. Een te hoge TTL blokkeert een snelle migratie of uitwijk, terwijl een onnodig lage TTL de DNS-belasting en verbindingslatentie verhoogt. Met een bewuste TTL-strategie stem je prestaties, kosten en hersteltijd (RTO) op elkaar af.

## Ontwerpprincipes en afwegingen

Bij het kiezen van een TTL maak je een afweging tussen drie factoren: responstijd voor eindgebruikers (cache-hits zijn veel sneller dan nieuwe lookups), belasting en querykosten op de DNS-dienst, en de snelheid waarmee verkeer omgeschakeld kan worden bij een wijziging of storing.

| Recordtype / Scenario | Aanbevolen TTL | Reden | Aandachtspunt |
| --- | --- | --- | --- |
| Statische infrastructuur (NS, MX, SPF/TXT) | 3600 tot 14400 s (1 - 4 uur) | Wijzigt zelden, maximale cache-efficiëntie | Vooraf verlagen bij e-mailmigratie |
| Reguliere web- en applicatierecords (A/AAAA/CNAME) | 900 tot 3600 s (15 - 60 min) | Goede balans tussen cache en wendbaarheid | Past bij standaard geplande wijzigingen |
| Actieve DNS-failover / multi-site uitwijk | 60 tot 300 s (1 - 5 min) | Snelle omleiding binnen strenge RTO | Hogere DNS-querybelasting; niet alle clients respecteren < 60 s |
| Tijdelijk tijdens geplande migratie (cutover) | 60 tot 300 s (1 - 5 min) | Minimale uitloop van verkeer naar oude server | Verlaag ruim vóór de oude TTL verloopt |
| Negative caching (SOA Minimum / NXDOMAIN) | 300 tot 900 s (5 - 15 min) | Voorkomt langdurig cachen van niet-bestaande records | Belangrijk bij nieuwe subdomeinen |

Houd er rekening mee dat het verlagen van een TTL pas volledig effect heeft nadat de **oude** TTL-termijn is verstreken. Als een record op 86400 seconden (24 uur) staat en je zet deze pas een uur voor de migratie op 60 seconden, houden veel resolvers het oude IP-adres alsnog tot 23 uur vast.

## Aanpak en sjabloon

Werk bij elke geplande migratie met een vaste tijdlijn in vier fasen, en koppel de TTL voor kritieke diensten expliciet aan de afgesproken Recovery Time Objective (RTO) in het continuïteitsplan.

```text safe
Stappenplan DNS TTL-beheer bij geplande migratie
Fase 1 - Voorbereiding (minimaal oude_TTL + 24 uur voor cutover):
  - Inventariseer alle betrokken records (A, AAAA, CNAME, MX, TXT, CAA)
  - Noteer huidige TTL (bijv. 3600 s) en verlaag naar 300 s (of 60 s bij kritieke cutover)
  - Controleer SOA-record (negative caching) en eventuele CNAME-ketens

Fase 2 - Verificatie (1 uur voor cutover):
  - Controleer via externe resolvers (bijv. 1.1.1.1, 8.8.8.8, ISP-resolvers)
    of de verlaagde TTL zichtbaar is
  - Zet de nieuwe omgeving volledig klaar met geldige TLS-certificaten

Fase 3 - Cutover (migratietijdstip):
  - Pas doelrecord(s) aan naar nieuwe IP-adres(sen) of hostname
  - Monitor verkeer op zowel oude als nieuwe omgeving (houd oude omgeving
    minimaal 2x oude_TTL of 24 uur read-only/redirect beschikbaar voor hardnekkige caches)

Fase 4 - Nazorg (24 tot 48 uur na stabiele livegang):
  - Verhoog de TTL weer terug naar de standaard operationele waarde (bijv. 1800 of 3600 s)
  - Ruim tijdelijke records en de oude omgeving gecontroleerd op
```

## Voorbeeld

Een Nederlandse zorgverlener migreert het patiëntenportaal (`portaal.voorbeeldzorg.nl`) van een on-premises datacenter naar een nieuw cloudplatform met een onderhoudsvenster op zaterdagavond om 22:00 uur. De huidige TTL van het A-record is 14400 seconden (4 uur). Daarnaast wil de organisatie na de migratie binnen 10 minuten (RTO) kunnen uitwijken naar een secundaire regio via DNS-healthchecks.

```text output
Migratieplanning portaal.voorbeeldzorg.nl:
- Donderdag 12:00 (T - 58 uur) : TTL verlaagd van 14400 s naar 60 s (ruim > 4 uur vooraf)
- Vrijdag 12:00   (T - 34 uur) : Verificatie op autoritatieve NS en publieke resolvers -> TTL = 60 s
- Zaterdag 22:00  (T = 0)      : A-record gewijzigd naar nieuw cloud-IP; oud platform op onderhoudspagina
- Zaterdag 22:05  (T + 5 min)  : 96% van het verkeer landt op nieuw platform
- Zaterdag 22:20  (T + 20 min) : Resterende 4% (clients met eigen cache/JVM) overgegaan
- Zondag 22:00    (T + 24 uur) : Oude omgeving uitgezet na 0 binnenkomende hits in laatste 4 uur

Operationele TTL na migratie (gebaseerd op RTO = 10 minuten):
- Healthcheck-detectie (3x 30 s) : 1,5 minuut
- DNS TTL op failover-record     : 120 seconden (2 minuten)
- Marge voor client/browser-cache: 3 minuten
- Totale verwachte omschakeltijd : ~6,5 minuten (ruim binnen RTO van 10 minuten)
```

## Veelvoorkomende fouten

- **De TTL pas op de dag van migratie verlagen**: resolvers die het record eerder opvroegen met een TTL van 24 uur negeren de wijziging tot hun lokale timer afloopt, waardoor verkeer urenlang gesplitst blijft tussen oud en nieuw.
- **Een TTL van 0 of 5 seconden als standaard instellen**: veel publieke resolvers en besturingssystemen dwingen een minimum van 30 tot 60 seconden af, terwijl de autoritatieve DNS-servers onnodig veel verkeer en kosten krijgen.
- **De TTL van tussenliggende CNAME-records vergeten**: als `app.bedrijf.nl` via een CNAME verwijst naar `lb.provider.nl`, bepaalt de hoogste caching in de keten of het IP-adres op tijd ververst wordt.
- **Applicatie- en JVM-caching over het hoofd zien**: sommige back-endservices (zoals Java-applicaties of oudere reverse proxies) cachen opgeloste IP-adressen in het eigen proces en negeren DNS-TTL's totdat de service herstart wordt.

## Controle achteraf

- Controleer ruim vóór een migratie met `dig` of `Resolve-DnsName` tegen de autoritatieve naamservers én publieke resolvers of de verlaagde TTL actief is.
- Verifieer na een succesvolle migratie of tijdelijk verlaagde TTL's weer zijn teruggezet naar de afgesproken operationele waarde.
- Toets bij DNS-gebaseerde failover of de optelsom van healthcheck-interval, TTL en client-cache daadwerkelijk onder de afgesproken RTO blijft.
- Controleer of zowel IPv4 (`A`) als IPv6 (`AAAA`) records dezelfde TTL- en migratiebehandeling krijgen zodat dual-stack clients niet op een oud adres blijven hangen.
---
id: ontwerp-latentie-budget-ketenprestaties
title: Latentiebudget verdelen over browser, CDN, netwerk, API en database
category: ontwerp
subcategory: Architectuur
description: Rekenmethode om een end-to-end responstijddoel (SLO) op te splitsen in concrete latentiebudgetten per schakel in de applicatieketen.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Webapplicaties, Netwerkontwerp]
tags: [latentie, budget, prestaties, p95, p99, slo, keten, cdn, api, database]
wp: [P2-K1-W1, B1-K2-W1]
related: [ontwerp-webapplicatie-schalen-stateless-sessies, ontwerp-database-sizing-ram-cpu-storage, ontwerp-queue-backpressure-rate-limiting, ontwerp-dns-ttl-strategie-migratie-failover]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Eindgebruikers ervaren een applicatie als snel wanneer interacties binnen enkele honderden milliseconden reageren, maar in een moderne keten tellen kleine vertragingen bij DNS, TLS, API-gateways, microservices en databases razendsnel op. Met een latentiebudget verdeel je de maximaal toegestane end-to-end responstijd vooraf over alle schakels, zodat ontwikkel- en beheerteams meetbare grenzen hebben en knelpunten doelgericht kunnen oplossen.

## Ontwerpprincipes en afwegingen

Een latentiebudget baseer je nooit op gemiddelden, maar op hoge percentielen zoals **p95** of **p99** (de responstijd waarbinnen 95 of 99 procent van alle verzoeken valt). Een gemiddelde van 200 ms verbergt vaak dat 5 procent van de gebruikers 3 seconden moet wachten. Houd bovendien rekening met **seriele aanroepen**: als een pagina drie API-calls achter elkaar uitvoert, tel je hun latenties op; bij parallelle aanroepen bepaalt de traagste schakel de wachttijd.

| Schakel in de keten | Typisch p95-budget (interactieve app) | Belangrijkste vertragingsfactoren | Optimalisatiehefboom |
| --- | --- | --- | --- |
| DNS + TCP + TLS-handshake | 40 tot 100 ms (eerste bezoek) | Hoge RTT, ontbrekende HTTP/2-3 of TLS 1.3 | Keep-alive, TLS 1.3, CDN dicht bij gebruiker |
| CDN / WAF / Load Balancer | 15 tot 40 ms | Cache-miss, zware WAF-inspectie | Edge-caching, statische assets via CDN |
| API Gateway + Authenticatie | 20 tot 50 ms | Externe tokenvalidatie per request | Lokale JWKS-caching, korte ketens |
| Applicatielogica (backend) | 50 tot 120 ms | Serialisatie, synchrone ketenaanroepen | Parallelle calls, asynchrone queues, caching |
| Database / Storage | 20 tot 80 ms | Ontbrekende indexen, N+1 queries, lock-waits | Indexen, read-replica, werkset in RAM |
| Browser-rendering (frontend) | 100 tot 250 ms | Grote JS-bundels, layout shifts | Code-splitting, compressie (Brotli), lazy loading |

Reserveer altijd 10 tot 15 procent van het totale budget als onvoorziene marge voor netwerkjitter, garbage collection of tijdelijke piekbelasting.

## Aanpak en sjabloon

Bepaal eerst het end-to-end gebruikersdoel (bijvoorbeeld p95 < 600 ms voor een zaakoverzicht of p95 < 1.200 ms voor een volledige paginalading) en wijs daarna elke component een hard plafond toe dat via distributed tracing (OpenTelemetry) wordt gemeten.

```text safe
Sjabloon Latentiebudget (p95 end-to-end doel: 500 ms voor API-interactie)
1. Vaststellen einddoel (SLO):
   T_totaal (p95) = 500 ms (gemeten vanaf browser tot zichtbaar resultaat)

2. Verdeling over ketenschakels:
   - Netwerk + CDN/WAF (RTT + TLS reuse) :  60 ms  (12%)
   - API Gateway + autorisatie           :  35 ms  ( 7%)
   - Applicatieserver (businesslogica)   : 110 ms  (22%)
   - Databasequeries (totaal per call)   :  85 ms  (17%)
   - Externe koppeling (indien synchroon):  90 ms  (18%)
   - Frontend parsing + rendering        :  70 ms  (14%)
   - Onvoorziene marge (10%)             :  50 ms  (10%)
   Som                                   : 500 ms (100%)

3. Time-out en circuit-breaker regels per schakel:
   - Timeout downstream altijd korter dan bovenliggende timeout (bijv. DB 300 ms < API 800 ms)
   - Voorkom N+1 queries: maximaal 5 database-roundtrips per API-verzoek
   - Voeg correlation-ID (traceparent) toe aan elke HTTP-header voor end-to-end meting
```

## Voorbeeld

Een Nederlandse gemeente bouwt een burgerportaal voor vergunningaanvragen met als prestatie-eis dat het laden van het statusoverzicht bij 95 procent van de bezoekers binnen 800 ms klaar is. Uit een eerste praktijkmeting blijkt de p95-responstijd echter 1.480 ms te zijn. Door het latentiebudget naast de gemeten tracing-data te leggen, wordt het knelpunt direct zichtbaar.

```text output
Ketenmeting statusoverzicht burgerportaal (p95):
Schakel                   | Budget  | Gemeten | Verschil | Bevinding
Netwerk + CDN + WAF       |  90 ms  |  75 ms  |  -15 ms  | Binnen budget (HTTP/2 + TLS 1.3)
API Gateway + DigiD-check |  60 ms  |  55 ms  |   -5 ms  | Binnen budget (sessie in Redis)
Applicatieserver          | 150 ms  | 210 ms  |  +60 ms  | 4 seriele interne calls ipv parallel
Database (PostgreSQL)     | 120 ms  | 580 ms  | +460 ms  | N+1 query (38 queries voor 1 overzicht)
Externe BAG-API           | 150 ms  | 340 ms  | +190 ms  | Geen caching op statische adresdata
Frontend rendering        | 150 ms  | 220 ms  |  +70 ms  | Ongecomprimeerde JSON-payload (1,8 MB)
Marge                     |  80 ms  |   0 ms  |  -80 ms  | Volledig opgebruikt
-----------------------------------------------------------------------------------------
Totaal (p95)              | 800 ms  | 1480 ms | +680 ms  | Doel niet gehaald

Gerichte maatregelen op basis van budgetoverschrijding:
1. Database: N+1 query herschreven naar 1 JOIN + index -> 580 ms terug naar 65 ms
2. BAG-API : 24-uurs Redis-cache op adresgegevens     -> 340 ms terug naar 15 ms (cache hit)
3. Backend : Calls parallel uitvoeren + Brotli        -> totaal p95 daalt naar 540 ms
```

## Veelvoorkomende fouten

- **Sturen op gemiddelde responstijd in plaats van p95/p99**: een gemiddelde van 250 ms lijkt uitstekend, terwijl de 5 procent zwaarste gebruikers (vaak met de meeste dossiers of grootste winkelwagens) onwerkbaar trage schermen ervaren.
- **Synchrone ketens te diep stapelen**: als vijf microservices elkaar serieel aanroepen en elke dienst heeft 99% kans om binnen 100 ms te antwoorden, schiet de kans op een trage eindreactie voor de gebruiker sterk omhoog (tail latency amplification).
- **Externe API's zonder cache of time-out in het kritieke pad opnemen**: wanneer een externe registratie- of betaaldienst 4 seconden traag is, verbrandt die ene schakel het volledige latentiebudget.
- **Alleen server-side meten en de browser negeren**: een API kan in 80 ms antwoorden terwijl de gebruiker nog 1,5 seconden wacht op het downloaden en uitvoeren van te grote JavaScript-bundels.

## Controle achteraf

- Controleer of elke schakel in het ontwerp een concreet p95-latentiebudget heeft en of de som inclusief marge binnen de afgesproken gebruikers-SLO past.
- Verifieer dat distributed tracing (met één doorgegeven trace-ID) actief is van reverse proxy tot databasequery.
- Toets of alle time-outs in de keten hiërarchisch aflopen (de binnenste aanroep breekt altijd eerder af dan de buitenste aanroep).
- Voer een belastingtest uit bij het verwachte piekverkeer om te controleren of het latentiebudget ook onder belasting standhoudt.
---
id: ontwerp-vdi-sizing-gebruikersprofielen-logonstorm
title: VDI- en RDS-omgeving dimensioneren voor bootstorms en logonstorms
category: ontwerp
subcategory: Infrastructuurontwerp
description: Rekenmethode voor CPU, RAM, opslag-IOPS en gebruikersprofielen bij VDI- of RDS-omgevingen, inclusief opvang van ochtend-logonstorms.
kind: reference
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, Virtualisatie, Werkplek]
tags: [vdi, rds, avd, logonstorm, bootstorm, fslogix, iops, sizing, gebruikersprofielen, werkplek]
wp: [P2-K1-W1, P2-K2-W1]
related: [ontwerp-server-virtualisatie-n-plus-1-capaciteit, ontwerp-memory-overcommit-cpu-ready-virtualisatie, storage-ontwerp-raid-iops-rekenvoorbeeld, capaciteitsplanning]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een Virtual Desktop Infrastructure (VDI) of Remote Desktop Services (RDS/AVD) omgeving gedraagt zich heel anders dan reguliere serverworkloads. Tussen 08:30 en 09:00 uur starten en loggen honderden medewerkers vrijwel tegelijk in (de logonstorm), terwijl overdag browser-tabs en Microsoft Teams veel CPU en geheugen vragen. Met een realistische VDI-sizing op gebruikersprofielen, piek-IOPS en N+1-capaciteit voorkom je trage aanmeldtijden en haperende sessies.

## Ontwerpprincipes en afwegingen

De grootste ontwerpfout bij VDI/RDS is het dimensioneren op basis van het rustige daggemiddelde. Tijdens een **bootstorm** (alle VM's starten na patching) of **logonstorm** (gebruikers loggen in, GPO's worden toegepast, FSLogix-profielcontainers worden aangekoppeld en Outlook/Teams starten op) piekt het IOPS- en CPU-verbruik kortstondig tot 3 à 5 keer de normale waarde.

| Gebruikersprofiel | Typisch gebruik | Multi-session (RDS/AVD) richtlijn | Dedicated VDI (1:1) richtlijn | Steady-state / Logon IOPS |
| --- | --- | --- | --- | --- |
| Taakwerker (Light) | 1-2 webapps, e-mail, administratie | 6 tot 8 gebruikers per fysieke core, 1,5 GB RAM/gebruiker | 2 vCPU, 4 tot 6 GB RAM | 10 IOPS / 35 IOPS bij logon |
| Kenniswerker (Medium) | Office 365, Teams (audio/video), 10+ browsertabs | 3 tot 4 gebruikers per fysieke core, 3 tot 4 GB RAM/gebruiker | 2 tot 4 vCPU, 8 GB RAM | 20 IOPS / 55 IOPS bij logon |
| Power user (Heavy) | Grote Excel-modellen, BI, ontwikkeltools, CAD | 1 tot 2 gebruikers per fysieke core, 6 tot 8 GB RAM/gebruiker | 4 tot 8 vCPU, 16+ GB RAM (+ GPU) | 35+ IOPS / 80 IOPS bij logon |

Kies voor moderne profielopslag (zoals FSLogix VHDX-containers op snelle SMB-opslag) een gescheiden storage-tier met lage schrijflatentie (< 5 ms), omdat elk profiel tijdens het inloggen en bij het sluiten van sessies intensief wordt gelezen en geschreven.

## Aanpak en sjabloon

Bereken de benodigde capaciteit apart voor de **steady-state** (normale werkdag) én de **logonstorm** (bijvoorbeeld 80 procent van de gebruikers logt binnen 15 minuten in). De hoogste van beide uitkomsten bepaalt de hardware- en storage-eis, waarna je N+1 redundantie toevoegt.

```text safe
Rekenmodel VDI / RDS Sizing (ontwerpsjabloon)
1. Bepaal piekaantal gelijktijdige gebruikers per profiel:
   N_concurrent = Totaal_gebruikers x Gelijktijdigheidsfactor (bijv. 0,85)

2. Compute-sizing (multi-session hosts of VDI-cluster):
   Fysieke_cores_nodig = Som(N_profiel / Gebruikers_per_core_profiel)
   RAM_nodig (GB)      = Som(N_profiel x RAM_per_gebruiker) + (Aantal_VMs x OS_overhead_GB)
   Voeg 20% groeimarge toe en pas N+1 toe:
   Hosts_totaal        = Afronden_omhoog(Benodigde_hosts) + 1 host voor N+1

3. Opslagcapaciteit profielen (bijv. FSLogix):
   Profiel_opslag_GB   = Totaal_gebruikers (niet alleen concurrent!) x Gem_profiel_GB x 1,35

4. IOPS-berekening voor logonstorm (kritiek!):
   N_logon_piek        = N_concurrent x 0,80 (80% logt in tijdens ochtendpiek)
   IOPS_logon_piek     = N_logon_piek x Logon_IOPS_per_gebruiker (bijv. 55 IOPS)
   Controleer read/write-ratio (bij logon vaak 30% read / 70% write door profielen + temp)
   Verifieer dat profiel-storage + VM-storage deze piek onder 5 ms latentie aankunnen
```

## Voorbeeld

Een Nederlandse onderwijs- en trainingsorganisatie ontwerpt een on-premises RDS/VDI-cluster voor 300 kenniswerkers (Office 365, browser, Teams met media-offloading naar het endpoint). Op piekdagen werken 240 medewerkers gelijktijdig (80 procent). Tussen 08:30 en 08:45 uur loggen 180 medewerkers in. De organisatie gebruikt Windows Server session hosts (multi-session VM's met elk 8 vCPU en 64 GB RAM voor maximaal 20 gebruikers per session host) op fysieke servers met 2x 16-core CPU's (32 fysieke cores) en 384 GB RAM.

```text output
1. Session hosts en compute (240 gelijktijdige kenniswerkers):
- Session hosts nodig : 240 / 20 gebruikers = 12 session hosts (+ 2 voor groei/onderhoud = 14)
- Benodigde fys. cores: 240 / 3,5 gebruikers per core = 69 fysieke cores (+ 20% = 83 cores)
- Benodigd RAM        : 14 session hosts x 64 GB = 896 GB (+ 15% clusteroverhead = 1.030 GB)

2. Fysieke hosts (32 cores / 384 GB RAM per host) inclusief N+1:
- Op basis van cores  : 83 / 32 = 2,6 -> 3 hosts + 1 (N+1) = 4 hosts
- Op basis van RAM    : 1.030 / 384 = 2,7 -> 3 hosts + 1 (N+1) = 4 hosts
- Clusterontwerp      : 4 fysieke hosts (bij uitval 1 host blijft 3x 32 = 96 cores, 1.152 GB RAM)

3. FSLogix-profielopslag (alle 300 gebruikers, gemiddeld 12 GB per profiel):
- Capaciteit          : 300 x 12 GB x 1,35 (groei + vrije ruimte) = 4.860 GB -> 5 TB SSD/NVMe

4. IOPS tijdens ochtend-logonstorm (180 logins binnen 15 min):
- Steady-state (240)  : 240 x 20 IOPS = 4.800 IOPS
- Logonstorm-piek     : 180 x 55 IOPS = 9.900 IOPS (70% write op profiel- en OS-storage)
- Ontwerpeis storage  : All-flash NVMe/SSD pool met minimaal 12.000 gegarandeerde backend-IOPS
```

## Veelvoorkomende fouten

- **Teams- en videoverkeer zonder media-offloading via de VDI-host routeren**: als audio- en videodecodering op de centrale server draait, halveert het aantal gebruikers per host direct en stottert het geluid.
- **Alleen op gelijktijdige gebruikers rekenen voor profielopslag**: ook medewerkers die vandaag vrij zijn hebben een opgeslagen FSLogix-profiel op de fileserver, dus capaciteit reken je altijd over het totaal aantal gebruikers.
- **Antivirus-scans niet afstemmen op VDI**: een geplande volledige virusscan om 09:00 uur op alle session hosts tegelijk veroorzaakt een enorme I/O-storm die de hele omgeving onwerkbaar maakt.
- **Geen pilot of belastingstest uitvoeren met echte applicaties**: één zware brancheapplicatie of slecht geschreven browserextensie kan het RAM-verbruik per gebruiker verdubbelen ten opzichte van standaard vuistregels.

## Controle achteraf

- Controleer of de omgeving tijdens een gesimuleerde logonstorm een aanmeldtijd onder 30 tot 45 seconden haalt en de CPU Ready-tijd onder 5 procent blijft.
- Verifieer dat bij uitval van één fysieke host (N+1) alle actieve gebruikers zonder geheugen-swapping of ernstige vertraging kunnen blijven doorwerken.
- Bevestig dat Windows-updates en herstarts gefaseerd (in golven) plaatsvinden om bootstorms te voorkomen.
- Controleer of FSLogix-exclusies voor antivirus en back-up van de profielshare correct zijn opgenomen in het ontwerp.
---
id: ontwerp-backup-storage-deduplicatie-sizing
title: Back-upopslag dimensioneren met change rate, deduplicatie en GFS-retentie
category: ontwerp
subcategory: Continuiteit
description: Rekenmethode om benodigde back-upopslag te dimensioneren op basis van brondata, dagelijkse change rate, compressie, deduplicatie en GFS-retentie.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Continuiteit, Storage]
tags: [backup, storage, sizing, deduplicatie, compressie, change-rate, gfs, retentie, immutability, capaciteit]
wp: [P2-K1-W1, P2-K2-W1]
related: [backup-retentieschema-gfs-ontwerpen, ontwerp-back-up-bandbreedte-venster-berekenen, ontwerp-capaciteitsmodel-storage-groei-retentie, capaciteitsplanning]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een back-uprepository die halverwege het jaar volloopt, breekt de volledige herstelketen en dwingt beheerders om kritieke herstelpunten weg te gooien. Door vooraf nauwkeurig te rekenen met brondata, dagelijkse wijzigingsgraad (change rate), datareductie (compressie en deduplicatie), GFS-retentie en immutability-overhead ontwerp je een back-upopslag die voorspelbaar meegroeit.

## Ontwerpprincipes en afwegingen

De werkelijke omvang van back-upopslag hangt sterk af van het type data en de gebruikte back-upmethode (forever-forward incremental versus periodieke fulls met Fast Clone/Reflink). Niet alle data laat zich goed comprimeren of dedupliceren: versleutelde bestanden, video's, PDF's en reeds gecomprimeerde database-dumps leveren nauwelijks reductie op.

| Datatype | Gemiddelde dagelijkse change rate | Realistische compressie/dedup-factor | Aandachtspunt voor sizing |
| --- | --- | --- | --- |
| Bestandsservers (Office, tekst, gedeelde mappen) | 1% tot 3% | 2,0x tot 3,0x (50% - 67% reductie) | Media, foto's en ZIP-bestanden reduceren slecht |
| Virtuele servers (OS + applicaties) | 2% tot 5% | 2,5x tot 4,0x (hoge dedup over identieke OS) | Windows-updates veroorzaken maandelijkse piek (10-15%) |
| Relationele databases (SQL/PostgreSQL) | 5% tot 15% | 1,5x tot 2,5x (zonder TDE-encryptie) | Met TDE-encryptie zakt reductie naar ~1,0x - 1,1x |
| Medische beelden / video / archieven | 0,5% tot 2% | 1,0x tot 1,1x (vrijwel geen reductie) | Reken met conservatieve factor 1,0x |

Daarnaast vereisen moderne ransomware-bestendige ontwerpen **immutability** (onveranderbare back-ups op Linux Hardened Repository of S3 Object Lock). Bij immutable opslag kunnen oudere blokken pas na afloop van de volledige retentie- en lockperiode worden vrijgegeven, wat doorgaans 10 tot 20 procent extra tijdelijke werkruimte vraagt.

## Aanpak en sjabloon

Werk altijd met conservatieve reductiefactoren (beter 2,0x rekenen dan optimistische verkoopcijfers van 10,0x) en neem ruimte voor een volledige synthetische of actieve full, jaarlijkse datagroei en 20 procent vrije werkruimte op het bestandssysteem mee.

```text safe
Rekenmodel Back-upopslag (GFS + Deduplicatie + Immutability)
1. Bepaal bruikbare brondata aan einde van levensduur (bijv. over 3 jaar):
   Bron_eind_TB = Bron_nu_TB x (1 + Jaargroei)^Jaren

2. Bereken omvang van 1 volledige back-up na reductie (compressie/dedup):
   Full_TB      = Bron_eind_TB / Reductiefactor (conservatief bijv. 2,0)

3. Bereken incrementele keten (dagelijkse retentie):
   Dag_inc_TB   = Full_TB x Dagelijkse_change_rate (bijv. 0,04)
   Dag_totaal   = Full_TB + (Aantal_dagen - 1) x Dag_inc_TB

4. Bereken GFS-retentiepunten (wekelijks, maandelijks, jaarlijks):
   - Met Fast Clone / Reflink (XFS/ReFS): elke GFS-full kost vooral gewijzigde blokken
     (conservatief: 25% van Full_TB per weekpunt, 40% per maandpunt, 60% per jaarpunt)
   - Zonder Fast Clone / bij losse fulls: tel 100% van Full_TB per GFS-punt

5. Tel op en voeg buffers toe:
   Subtotaal    = Dag_totaal + GFS_totaal
   Werkruimte   = Subtotaal x 1,15 (immutability + merge/compact-buffer)
   Eind_opslag  = Werkruimte / 0,80 (max 80% vulling van repository)
```

## Voorbeeld

Een middelgrote Nederlandse productie- en handelsonderneming (MKB) heeft 25 TB aan actieve brondata (10 TB filedata, 10 TB VM's, 5 TB SQL-databases) met een verwachte groei van 15 procent per jaar over 3 jaar. Het back-upbeleid is een GFS-schema op een on-premises Linux Hardened Repository (XFS met Reflink/Fast Clone en immutability): 14 dagen dagelijks, 4 wekelijks, 12 maandelijks en 2 jaarlijks. De gemeten gemiddelde dagelijkse change rate is 4 procent en de conservatief gekozen reductiefactor is 2,0x.

```text output
1. Brondata over 3 jaar (15% groei/jaar):
- Bron_eind     : 25 TB x (1,15)^3 = 38,0 TB
- 1x Full (2,0x): 38,0 TB / 2,0 = 19,0 TB

2. Dagelijkse keten (14 dagen, 4% change rate):
- 1x dag-inc    : 19,0 TB x 0,04 = 0,76 TB
- 14 dagen      : 19,0 TB + (13 x 0,76 TB) = 28,9 TB

3. GFS-retentie met XFS Fast Clone (conservatieve blokgroei):
- 4 wekelijks   : 4 x (19,0 TB x 0,25)  = 19,0 TB
- 12 maandelijks: 12 x (19,0 TB x 0,40) = 91,2 TB (of afgestemd via off-site object storage)
- 2 jaarlijks   : 2 x (19,0 TB x 0,60)  = 22,8 TB

Ontwerpoptimalisatie (3-2-1-1-0 met tiered opslag):
- Lokaal (snel herstel: 14 dagen + 4 weken): 28,9 + 19,0 = 47,9 TB
  + 15% immutability-buffer = 55,1 TB -> bij max 80% vulling: 69 TB bruikbaar (ontwerp: 80 TB)
- Off-site Object Storage (12 maanden + 2 jaar, immutable S3):
  ~114 TB + 15% buffer = 131 TB (betaald per verbruik, gescheiden van lokale schijven)
```

## Veelvoorkomende fouten

- **Rekenen met maximale marketing-deduplicatieratio's (zoals 10:1)**: zodra databases versleuteld zijn of veel afbeeldingen bevatten, valt de werkelijke ratio terug naar 1,5:1 en raakt de schijf binnen enkele maanden vol.
- **Ruimte voor een extra full back-up tijdens merge of heropbouw vergeten**: wanneer een back-upketen gerepareerd of opnieuw gecompacteerd moet worden, is tijdelijk 100 procent van een extra full nodig.
- **Patch Tuesday en grote eenmalige datamigraties negeren**: een maandelijkse OS-update op 50 VM's of een herstructurering van mappen kan de dagelijkse change rate eenmalig van 3 procent naar 25 procent tillen.
- **Lange GFS-retentie volledig op dure lokale disk zetten**: door maand- en jaarretentie te verplaatsen naar off-site immutable object storage houd je de lokale repository betaalbaar en voldoe je direct aan het 3-2-1-1-0 principe.

## Controle achteraf

- Controleer of de berekende capaciteit aan het einde van de afschrijvingstermijn (3 tot 5 jaar) onder 80 procent van de netto beschikbare opslag blijft.
- Verifieer of de gekozen datareductiefactor per datatype (vooral bij versleutelde databases en media) realistisch en conservatief is ingeschat.
- Bevestig dat de lokale opslag voldoende vrije buffer heeft voor immutability-retentie én een onverwachte volledige back-up.
- Controleer of het berekende datavolume ook binnen het beschikbare back-upvenster en de netwerkbandbreedte past.
---
id: ontwerp-logopslag-siem-gb-per-dag-berekenen
title: Logvolume (GB/dag) en EPS berekenen voor SIEM- en logplatformontwerp
category: ontwerp
subcategory: Securityarchitectuur
description: Praktisch rekenmodel om het dagelijks logvolume (GB/dag), events per seconde (EPS) en retentieopslag voor een SIEM- of logplatform te schatten.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Security, Logging]
tags: [siem, logging, eps, gb-per-dag, logvolume, retentie, hot-warm-cold, sizing, monitoring, security]
wp: [P2-K1-W1, P2-K2-W1]
related: [ontwerp-logging-siem-architectuur-klein-middelgroot, ontwerp-capaciteitsmodel-storage-groei-retentie, capaciteitsplanning, ontwerp-bandbreedte-wan-internet-dimensioneren]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De licentie- en opslagkosten van een SIEM- of centraal logplatform (zoals Microsoft Sentinel, Elastic, Splunk of Wazuh) worden vrijwel altijd afgerekend op ingestievolume (GB per dag) of verwerkingssnelheid (Events Per Second, EPS). Zonder voorafgaande volumeberekening lopen de kosten onverwacht hoog op of raakt de opslag vol tijdens een beveiligingsincident, precies op het moment dat forensisch onderzoek cruciaal is.

## Ontwerpprincipes en afwegingen

Het totale logvolume wordt bepaald door drie variabelen: het aantal logbronnen, het gemiddeld aantal events per seconde (EPS) per bron en de gemiddelde eventgrootte in bytes. Let op dat **piek-EPS** tijdens een incident (zoals een DDoS-aanval, brute-force of ransomware-uitbraak) gemakkelijk 3 tot 5 keer hoger ligt dan het daggemiddelde. De verwerkingslaag (collectors/parsers) dimensioneer je op piek-EPS; opslag en licenties op dagelijks GB-volume plus groeimarge.

| Logbron | Gemiddelde EPS per bron | Gemiddelde eventgrootte | Indicatie MB/dag per bron |
| --- | --- | --- | --- |
| Windows Domain Controller (Security/AD) | 15 tot 60 EPS | 800 tot 1.200 bytes | 1.000 tot 5.000 MB/dag |
| Windows Member Server (OS + Sysmon basis) | 3 tot 12 EPS | 700 tot 1.000 bytes | 200 tot 900 MB/dag |
| Linux-server (auth, syslog, auditd) | 2 tot 10 EPS | 400 tot 600 bytes | 70 tot 450 MB/dag |
| Perimeter Firewall (allow + deny traffic) | 50 tot 300 EPS | 400 tot 600 bytes | 1.700 tot 15.000 MB/dag |
| Microsoft 365 / Entra ID (per 100 gebruikers) | 3 tot 10 EPS | 1.500 tot 2.500 bytes (JSON) | 400 tot 2.000 MB/dag |
| EDR-agent op werkstation (per 100 endpoints) | 5 tot 15 EPS | 1.000 tot 1.500 bytes | 450 tot 1.800 MB/dag |

Voor betaalbare lange retentie (bijvoorbeeld 90 dagen direct doorzoekbaar en 365 dagen voor audit/BIO/NIS2) deel je de opslag in tiers in: **Hot** (snelle SSD, volledig geïndexeerd, 30-90 dagen) en **Cold/Archive** (goedkope object storage, sterk gecomprimeerd met 5x tot 10x reductie, 1 tot 5 jaar).

## Aanpak en sjabloon

Inventariseer alle beoogde logbronnen, reken EPS om naar GB per dag en maak een expliciete keuze welke ruisrijke logs (zoals toegestane DNS- of firewall-allow-verkeer) gefilterd of direct naar goedkopere archiefopslag gestuurd worden.

```text safe
Rekenmodel SIEM-logvolume en Opslag (ontwerpsjabloon)
1. Omrekenformule per brontype:
   GB_per_dag_bron = (Aantal_bronnen x Gem_EPS x Eventgrootte_bytes x 86.400) / 1.073.741.824

2. Totaal dagelijks ingestievolume en piekcapaciteit:
   GB_dag_ruw      = Som van GB_per_dag over alle brontypen
   GB_dag_ontwerp  = GB_dag_ruw x 1,25 (25% marge voor groei en incidentpieken)
   Piek_EPS        = Som(Aantal_bronnen x Gem_EPS) x 3,5 (sizing voor collectors/ingest)

3. Opslag per retentietier (voorbeeld Elastic/on-prem SIEM):
   - Hot tier (bijv. 90 dagen, geindexeerd, factor 1,2x ruwe data inclusief replica):
     Hot_GB  = GB_dag_ontwerp x 90 x 1,2 (of x 2,2 bij 1 replica-shard)
   - Cold/Archive tier (bijv. 275 extra dagen tot 1 jaar, gzip/zstd compressie 0,15x):
     Cold_GB = GB_dag_ontwerp x 275 x 0,15

4. Filter- en kostenregel:
   - Log altijd deny-verkeer, authenticatie, privilege-escalatie en EDR-alerts in Hot
   - Routeer hoog-volume flow- en DNS-debuglogs naar aparte goedkope tier of filter ruis
```

## Voorbeeld

Een Nederlandse zorginstelling met 400 medewerkers en 45 servers richt een centraal SIEM in om te voldoen aan NEN 7510 en NIS2-richtlijnen. De retentie-eis is 90 dagen snel doorzoekbaar (Hot) en daarna nog 275 dagen gearchiveerd (totaal 365 dagen). De architect berekent het verwachte dagvolume en de opslag.

```text output
Inventarisatie logbronnen (gemiddeld):
- 2x Domain Controllers : 2 x 25 EPS x 1.000 B =  4,02 GB/dag
- 25x Windows-servers   : 25 x 5 EPS x   800 B =  8,05 GB/dag
- 18x Linux-servers     : 18 x 4 EPS x   500 B =  2,90 GB/dag
- 2x Perimeter Firewall : 2 x 80 EPS x   500 B =  6,44 GB/dag (alleen security + key flows)
- Entra ID + M365 (400u): 4 x  6 EPS x 2.000 B =  3,86 GB/dag
- EDR (400 werkplekken) : 4 x  8 EPS x 1.200 B =  3,09 GB/dag
----------------------------------------------------------------
Subtotaal ruwe ingestie : 28,36 GB/dag (gemiddeld ~451 EPS)

Ontwerpwaarden met 25% groeimarge:
- Dagelijks budget      : 28,36 x 1,25 = 35,5 GB/dag (~1.065 GB/maand)
- Collector piek-EPS    : 451 x 3,5 = ~1.580 EPS (ontwerp: 2.500 EPS capaciteit)

Opslagberekening (365 dagen totaal):
- Hot tier (90 dgn, index+replica 1,8x) : 35,5 x 90 x 1,8 = 5.751 GB -> 7 TB NVMe/SSD
- Archive tier (275 dgn, 0,15x gzip)    : 35,5 x 275 x 0,15 = 1.464 GB -> 2 TB Object Storage
```

## Veelvoorkomende fouten

- **Alle firewall-allow-logs en Windows-debuglogs ongefilterd naar een duur cloud-SIEM sturen**: één drukke firewall kan 50 procent van het hele SIEM-budget opslokken zonder proportionele detectiewaarde.
- **Vergeten dat geïndexeerde SIEM-opslag met replica's groter kan zijn dan ruwe tekstlogs**: zonder rekening te houden met index-overhead en shard-replica's loopt de Hot-tier tweemaal zo snel vol als verwacht.
- **Alleen op gemiddelde EPS dimensioneren voor de log-collectors**: tijdens een beveiligingsincident piekt het logvolume het hardst; als de collector dan berichten weggooit (drops), mis je het belangrijkste bewijs.
- **Geen dagelijkse ingestie-limieten of kostenalerts instellen**: een verkeerd ingestelde debug-flag op één applicatieserver kan binnen één weekend het maandbudget van een pay-per-GB SIEM verbruiken.

## Controle achteraf

- Controleer na de eerste twee weken in productie het daadwerkelijk gemeten GB/dag per logbron tegen de ontwerpschatting en stel filters bij.
- Verifieer dat er geautomatiseerde alarmering staat op plotselinge volumepieken (+50% t.o.v. 7-daags gemiddelde) én op stilvallende logbronnen (0 events gedurende 1 uur).
- Toets of de Hot- en Archive-retentie exact aansluiten op wettelijke en sectorale kaders (zoals BIO, NEN 7510 of NIS2).
- Test of gearchiveerde logs uit de Cold-tier binnen een acceptabele tijd teruggehaald (rehydrated) en doorzocht kunnen worden.
---
id: ontwerp-memory-overcommit-cpu-ready-virtualisatie
title: CPU-overcommitratio en geheugenreservering ontwerpen voor virtualisatie
category: ontwerp
subcategory: Infrastructuurontwerp
description: Ontwerprichtlijnen voor veilige vCPU-naar-pCPU overcommitratio's, geheugenreservering en CPU Ready-drempels voor voorspelbare VM-prestaties.
kind: reference
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, Virtualisatie, Infrastructuur]
tags: [virtualisatie, cpu-overcommit, cpu-ready, memory-overcommit, ballooning, numa, vmware, hyper-v, proxmox, prestaties]
wp: [P2-K1-W1, P2-K2-W1]
related: [ontwerp-server-virtualisatie-n-plus-1-capaciteit, ontwerp-database-sizing-ram-cpu-storage, ontwerp-vdi-sizing-gebruikersprofielen-logonstorm, capaciteitsplanning]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Virtualisatie bespaart hardwarekosten door fysieke CPU's en geheugen te delen over meerdere virtuele machines (VM's), maar te agressieve overcommit leidt tot onverklaarbare vertragingen, hoge CPU Ready-wachttijden en geheugen-swapping. Met heldere ontwerpgrenzen voor vCPU-overcommit en RAM-reservering per workloadklasse garandeer je stabiele prestaties, ook na uitval van een host in een N+1-cluster.

## Ontwerpprincipes en afwegingen

Bij **CPU-overcommit** wijs je meer virtuele CPU's (vCPU's) toe dan er fysieke cores (pCPU's) in de host aanwezig zijn. Omdat niet alle VM's tegelijk op 100 procent draaien, werkt dit goed totdat te veel VM's tegelijk rekentijd vragen. De hypervisor laat VM's dan wachten in de wachtrij: dit heet **CPU Ready** (of CPU Wait Time). Zodra CPU Ready boven 5 procent per vCPU stijgt, merken gebruikers en applicaties duidelijke haperingen.

Bij **geheugen (RAM)** is overcommit in productieomgevingen vrijwel altijd af te raden. Zodra het fysieke RAM van een host volraakt, grijpt de hypervisor in via memory ballooning, compressie of hypervisor-swapping naar schijf, waardoor VM-prestaties direct instorten.

| Workloadklasse | Aanbevolen vCPU:pCPU ratio (N-1) | RAM-overcommit | RAM-reservering | Doelwaarde CPU Ready |
| --- | --- | --- | --- | --- |
| Tier 1: Databases, VoIP, real-time / latency-kritiek | 1:1 tot 2:1 | Geen (<= 1:1) | 100% gereserveerd | < 2% per vCPU |
| Tier 2: Reguliere productie-applicaties, ERP, web | 3:1 tot 4:1 | Geen (<= 1:1) | Optioneel (host < 85% vol) | < 5% per vCPU |
| Tier 3: Test, acceptatie, ontwikkeling, lab | 5:1 tot 8:1 | Licht (tot 1,2:1) | Geen | < 10% per vCPU |

Reken alle overcommitratio's altijd uit op basis van de **overgebleven N-1 capaciteit** (dus na uitval van één host), en tel fysieke cores zonder hyperthreading als basis voor een conservatief, voorspelbaar ontwerp.

## Aanpak en sjabloon

Classificeer elke VM in Tier 1, 2 of 3, voorkom overgedimensioneerde VM's (right-sizing) en bewaak de NUMA-grenzen van de fysieke servers.

```text safe
Ontwerpsjabloon CPU- en Geheugendimensionering Virtualisatiecluster
1. Bepaal netto fysieke capaciteit na N+1 aftrek:
   pCPU_netto = (Aantal_hosts - 1) x Fysieke_cores_per_host
   RAM_netto  = (Aantal_hosts - 1) x (RAM_per_host_GB x 0,90)  [10% hypervisor-overhead]

2. Toets CPU-overcommit (apart per cluster of gewogen gemiddelde):
   vCPU_totaal = Som van alle toegewezen vCPU's aan draaiende VM's
   Ratio_Nmin1 = vCPU_totaal / pCPU_netto
   - Eis productiecluster: Ratio_Nmin1 <= 4,0 (en <= 2,0 voor dedicated Tier-1 cluster)

3. Toets RAM-capaciteit (geen memory overcommit in productie):
   RAM_toegewezen <= RAM_netto x 0,90 (minimaal 10% vrije buffer op N-1)
   Tier-1 VM's (databases, domain controllers): 100% RAM-reservering of strikte HA-admission control

4. Right-sizing en vNUMA-regels:
   - Wijs alleen extra vCPU's toe als aantoonbaar nodig (kleinere VM's schedulen sneller!)
   - Houd vCPU-aantal van één VM <= aantal cores van één fysieke CPU-socket (1 NUMA-node)
```

## Voorbeeld

Een middelgrote gemeente beheert een 4-node virtualisatiecluster (VMware/Proxmox/Hyper-V). Elke host heeft 2x 16 fysieke cores (32 pCPU's, 16 cores per NUMA-node) en 512 GB RAM. Op het cluster draaien 65 productie-VM's met in totaal 290 toegewezen vCPU's (waaronder 2 grote SQL-VM's van elk 12 vCPU en 96 GB RAM) en 1.180 GB toegewezen RAM. De architect toetst of het cluster bij uitval van één host (N-1) binnen de ontwerpgrenzen blijft.

```text output
1. Netto clustercapaciteit bij uitval van 1 host (N-1 = 3 actieve hosts):
- Netto fysieke cores : 3 x 32 cores = 96 pCPU's
- Netto bruikbaar RAM : 3 x (512 GB x 0,90) = 1.382 GB RAM

2. Toetsing vCPU:pCPU ratio en RAM-bezetting op N-1:
- CPU-overcommit      : 290 vCPU / 96 pCPU = 3,02 : 1  -> VOLDOET (onder 4:1 norm)
- RAM-bezetting       : 1.180 GB / 1.382 GB = 85,4%    -> VOLDOET (geen overcommit, 14,6% vrij)

3. Controle NUMA en Tier-1 workloads:
- SQL-VM's            : 12 vCPU <= 16 cores per socket -> past binnen 1 NUMA-node (optimaal)
- SQL-RAM             : 96 GB <= 256 GB per NUMA-node  -> lokale geheugentoegang gegarandeerd
- Anti-affinity rule  : SQL-01 en SQL-02 verplicht op gescheiden fysieke hosts geplaatst

4. Groeiruimte tot herziening:
- Nog ruimte voor ~94 vCPU en ~120 GB RAM voordat de 4:1 CPU- of 90% RAM-grens wordt bereikt
```

## Veelvoorkomende fouten

- **Hyperthreading-threads meetellen als volledige fysieke cores**: een 16-core CPU met hyperthreading toont 32 logische threads, maar levert in de praktijk slechts 15 tot 25 procent extra doorvoer; rekenen met 32 cores leidt tot verborgen overbelasting.
- **VM's standaard te veel vCPU's geven ("voor de zekerheid 8 vCPU's")**: een 8-vCPU VM die maar 2 cores gebruikt, moet van de scheduler wachten tot er gelijktijdig cores vrij zijn, wat de CPU Ready-tijd voor de hele host verhoogt.
- **Geheugen overcommitten op productiehosts**: zolang het gemiddelde geheugengebruik laag lijkt gaat het goed, maar tijdens een host-uitval (HA-failover) schiet het cluster in memory ballooning en disk-swapping, waardoor alle VM's tegelijk vastlopen.
- **Geen HA Admission Control inschakelen**: zonder harde reservering van de N+1 capaciteit blijven beheerders ongemerkt VM's bijplaatsen totdat het cluster bij de eerste hardwarestoring niet meer kan herstarten.

## Controle achteraf

- Controleer of de berekende vCPU:pCPU-ratio op N-1 onder 4:1 (algemeen) en onder 2:1 (Tier 1) blijft, gerekend over fysieke cores zonder hyperthreading.
- Verifieer via monitoring dat de p95 CPU Ready-tijd tijdens piekuren onder 5 procent blijft (en onder 2 procent voor databases en telefonie) en dat hypervisor memory swapping op 0 MB staat.
- Controleer of grote VM's binnen één fysieke NUMA-node passen of correct zijn geconfigureerd voor vNUMA.
- Bevestig dat HA Admission Control actief is op minimaal één host-uitval (N+1) en dat anti-affinity regels zijn ingesteld voor redundante serverparen.
