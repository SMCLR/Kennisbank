---
id: ontwerp-cutover-draaiboek-migratieweekend
title: Minuut-tot-minuut cutover-draaiboek ontwerpen voor een migratieweekend
category: ontwerp
subcategory: Beheerprocessen
description: Ontwerpmethode en sjabloon voor een strak getimed cutover-draaiboek met afhankelijkheden, beslismomenten en point of no return tijdens een migratieweekend.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Migratie, Beheerprocessen]
tags: [cutover, draaiboek, migratieweekend, go-no-go, rollback, point-of-no-return, runbook, afhankelijkheden, kritiek-pad, communicatie]
wp: [P2-K2-W1, B1-K2-W1]
related: [migratieplan-opstellen, rollback-plan-triggers-tijdsbox, go-no-go-criteria-gefaseerde-uitrol, ontwerp-data-migratie-etl-validatie-reconciliatie]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een migratieweekend slaagt of faalt op de precisie van het cutover-draaiboek. Waar een globaal migratieplan de strategie beschrijft, legt een minuut-tot-minuut draaiboek exact vast welke uitvoerder op welk tijdstip welke technische stap zet, hoe lang die stap mag duren en wanneer de migratieleider ingrijpt. Zo voorkom je improvisatie onder tijdsdruk, onduidelijke overdrachten tussen teams en een te late beslissing om terug te vallen op de oude omgeving.

## Ontwerpprincipes en afwegingen

Een robuust cutover-draaiboek draait om vier elementen: het kritieke pad, harde voorwaarden (predecessors), expliciete verificatiestappen en vooraf vastgestelde beslismomenten (checkpoints). Elke tijdsschatting moet gebaseerd zijn op een eerdere proefmigratie (dress rehearsal), aangevuld met een realistische buffer.

Het belangrijkste ankerpunt is het **Point of No Return (PoNR)**. Dat is het uiterste tijdstip waarop je nog veilig een volledige rollback kunt uitvoeren binnen het beschikbare onderhoudsvenster. Zodra je na een Go-besluit het PoNR passeert en gebruikers nieuwe transacties op het doelsysteem gaan boeken, is terugrollen meestal alleen nog mogelijk met dataverlies of handmatig herstel.

| Element in draaiboek | Functie tijdens cutover | Risico bij ontbreken |
| --- | --- | --- |
| Taak-ID en afhankelijkheid | Voorkomt dat stap B start voordat stap A is geverifieerd | Race conditions, corrupte data of half geconfigureerde koppelingen |
| Geplande duur + max. uitloop | Maakt vertraging op het kritieke pad direct zichtbaar | Sluipende uitloop tot voorbij het onderhoudsvenster |
| Enkele eigenaar (naam + rol) | Eenduidige verantwoordelijkheid per regel | Niemand pakt een taak op of twee engineers werken langs elkaar heen |
| Verificatiecriterium | Objectief bewijs dat een stap echt geslaagd is | Verborgen fouten komen pas maandagochtend aan het licht |
| Checkpoint (Go/No-Go/Rollback) | Formeel beslismoment met mandaat van change-eigenaar | Emotionele of te late beslissing om door te modderen |

## Aanpak en sjabloon

Bouw het draaiboek van achter naar voren op. Begin bij het uiterste moment waarop de organisatie maandagochtend weer operationeel moet zijn, trek daar de tijd voor functionele validatie en een eventuele rollback vanaf, en bepaal zo het PoNR. Verdeel het draaiboek daarna in vaste fasen: Freeze, Extract/Sync, Switchover, Validatie en Vrijgave.

```text safe
Sjabloon cutover-draaiboek (CSV/tabelstructuur)
Fase | ID   | Start | Duur | Max  | Voorwaarde | Actie                                      | Eigenaar        | Verificatie / Bewijs
-----+------+-------+------+------+------------+--------------------------------------------+-----------------+------------------------------------
PRE  | C01  | 18:00 | 15m  | 20m  | -          | Change-freeze en melding onderhoudsvenster | Migratieleider  | Bevestiging in war-room kanaal
FRZ  | C02  | 18:15 | 15m  | 25m  | C01        | Stop inkomende interfaces en achtergrondjobs| App-beheerder   | 0 actieve jobs in taakplanner
BKP  | C03  | 18:30 | 30m  | 45m  | C02        | Finale snapshot + consistente DB-backup    | Infra-engineer  | Backup-hash en restore-check OK
MIG  | C04  | 19:00 | 90m  | 120m | C03        | Delta-migratie data en reconciliatie       | Data-specialist | Aantallen en totalen 100% gelijk
CHK  | G01  | 20:30 | 15m  | 15m  | C04        | CHECKPOINT 1 (PoNR-check): Go of Rollback  | Change-eigenaar | Formeel akkoord in migratielog
SWI  | C05  | 20:45 | 30m  | 45m  | G01=GO     | DNS/VIP omzetten en koppelingen herstarten | Netwerk/Infra   | DNS resolveert nieuw IP, TLS geldig
VAL  | C06  | 21:15 | 45m  | 60m  | C05        | Smoke test + ketentest kernprocessen       | Key-users + QA  | 100% P1-testcases geslaagd
CHK  | G02  | 22:00 | 15m  | 15m  | C06        | CHECKPOINT 2: Vrijgave productie           | Business-owner  | Vrijgavebericht naar organisatie
```

## Voorbeeld

Een regionale zorginstelling met 650 medewerkers migreert in een weekend het elektronisch cliëntendossier (ECD) en de gekoppelde roosterapplicatie naar een nieuwe private cloud. Het onderhoudsvenster loopt van vrijdag 19:00 tot zondag 18:00. De proefmigratie wees uit dat een volledige rollback 4 uur duurt en de ketentest 3 uur kost.

```text output
Cutover-tijdlijn zorginstelling (onderhoudsvenster vr 19:00 - zo 18:00):
- Vr 19:00 - 19:30 : Freeze ECD, lees-alleen noodomgeving actief voor nachtdienst
- Vr 19:30 - 20:30 : Finale database-export en cold snapshot op broncluster
- Vr 20:30 - Za 02:30 : Delta-import, herindexering en reconciliatie (6 uur, proef: 4u45m)
- Za 02:30 - Za 03:00 : CHECKPOINT 1 - Datavalidatie (Go/No-Go)
- Za 03:00 - Za 05:00 : Omschakelen SAML-SSO, HL7-koppelingen en firewallregels
- Za 05:00 - Za 09:00 : Technische smoke test en ketentest met 4 verpleegkundig key-users
- Za 10:00           : POINT OF NO RETURN (uiterste rollback-besluit: 4u rollback + 2u marge)
- Za 10:00 - Za 10:30 : CHECKPOINT 2 - Formele Go-Live door zorgdirecteur en IT-manager
- Za 10:30 - Zo 18:00 : Begeleide herstart zorgteams en 24/7 war-room monitoring

Uitkomst:
Door 1u15m buffer in de delta-import op te nemen en het PoNR op zaterdag 10:00 te leggen,
bleef er bij een vertraging van 40 minuten op de HL7-koppeling voldoende tijd over voor
herstel zonder dat de zondagsdienst in gevaar kwam.
```

## Veelvoorkomende fouten

- **Geen proefmigratie (dry run) uitvoeren**: tijdsschattingen op papier wijken in de praktijk vaak 50 tot 200 procent af, waardoor het draaiboek al in het eerste uur ontspoort.
- **Vergeten van verborgen koppelingen en batchjobs**: een nachtelijke SFTP-export of vergeten scheduled task kan tijdens de freeze alsnog data muteren en de aansluiting breken.
- **Geen vervangers of rustmomenten inplannen**: dezelfde engineer 20 uur achter elkaar laten doorwerken leidt tijdens de kritieke validatiefase tot vermijdbare typ- en configuratiefouten.
- **Onduidelijk mandaat bij No-Go**: als vooraf niet op naam is vastgelegd wie de stekker eruit mag trekken, ontstaat er bij problemen discussie terwijl de klok doorloopt.

## Controle achteraf

- Controleer of elke stap in het draaiboek een unieke eigenaar, een achtervang, een maximale doorlooptijd en een objectief verificatiecriterium heeft.
- Verifieer dat het Point of No Return rekenkundig klopt: `PoNR + rollback-duur + hervalidatietijd <= einde onderhoudsvenster`.
- Test het volledige draaiboek inclusief communicatiekanalen en toegangsrechten minimaal één keer tijdens een dress rehearsal op een acceptatieomgeving.
- Zorg dat het draaiboek offline beschikbaar is (bijvoorbeeld als PDF of geprint exemplaar) voor het geval het reguliere ticket- of wikiplatform tijdens de migratie onbereikbaar is.
---
id: ontwerp-parallel-run-shadow-traffic-validatie
title: Parallel draaien (Parallel Run) en shadow traffic ontwerpen
category: ontwerp
subcategory: Architectuur
description: Ontwerpkader voor het inrichten van een parallel run of shadow traffic om nieuwe systemen onder realistische productiebelasting te valideren vóór de definitieve omschakeling.
kind: concept
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, Migratie, Netwerkontwerp]
tags: [parallel-run, shadow-traffic, dark-launch, traffic-mirroring, validatie, cutover, datavergelijking, risicoreductie, api-gateway, proxy]
wp: [P2-K1-W1, P2-K2-W1]
related: [ontwerp-migratie-big-bang-vs-gefaseerd-risicos, ontwerp-cutover-draaiboek-migratieweekend, ontwerp-load-stress-soak-testing-ontwerp, ontwerp-data-migratie-etl-validatie-reconciliatie]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij bedrijfskritische systemen zoals salarisverwerking, betalingsverkeer of kern-API's is een directe big-bang-omschakeling vaak te risicovol. Met een **Parallel Run** of **Shadow Traffic** (ook wel traffic mirroring of dark launch genoemd) draait het nieuwe systeem gedurende een vaste periode naast het bestaande systeem op echte productiedata of echt productiegedrag. Zo bewijs je vooraf dat de uitkomsten, stabiliteit en prestaties kloppen zonder dat eindgebruikers hinder ondervinden.

## Ontwerpprincipes en afwegingen

Hoewel beide patronen risico's verlagen, verschillen ze sterk in opzet, kosten en toepasbaarheid. Bij een functionele Parallel Run verwerken oud en nieuw systeem dezelfde zakelijke invoer (bijvoorbeeld een loonrun of factuurbatch) waarna de uitkomsten geautomatiseerd worden vergeleken. Bij Shadow Traffic kopieert een reverse proxy, loadbalancer of service mesh live inkomende verzoeken asynchroon naar het nieuwe systeem, terwijl alleen het antwoord van het oude systeem teruggaat naar de gebruiker.

| Kenmerk | Functionele Parallel Run | Shadow Traffic (Traffic Mirroring) |
| --- | --- | --- |
| Typische toepassing | ERP, salarisadministratie, batch- en ketenprocessen | Webapplicaties, REST/GraphQL-API's, microservices |
| Koppelingsmethode | Dubbele invoer of geautomatiseerde data-replay | L7-proxy/loadbalancer kopieert live HTTP-requests |
| Risico op dubbele acties | Hoog (dubbele e-mails, facturen of betalingen) | Hoog bij schrijfverzoeken (POST/PUT/DELETE) |
| Belasting op gebruikers | Kan extra invoerwerk of controlewerk vergen | Nul (volledig transparant voor eindgebruikers) |
| Primair validatiedoel | Functionele juistheid en rekenkundige gelijkheid | Responstijd, foutpercentage, geheugenlekken en output-diff |

Een cruciaal ontwerppunt is **side-effect isolatie**. Het nieuwe systeem mag tijdens de parallelle fase nooit echte e-mails versturen, betaalopdrachten naar de bank sturen, SMS-berichten afvuren of mutaties wegschrijven naar gedeelde externe ketenpartners. Plaats daarom altijd stubs, sink-servers (zoals een mail-sink) of sandbox-koppelingen voor alle uitgaande integraties van de schaduwomgeving.

## Aanpak en sjabloon

Ontwerp de schaduw- of parallelopstelling in vier vaste lagen: opname/mirroring, isolatie van bijeffecten, geautomatiseerde vergelijking (diff-engine) en duidelijke exitcriteria. Leg vooraf vast welke verschillen acceptabel zijn (zoals tijdstempels, afgeronde centen of nieuwe velden) en welke verschillen een blokkade vormen.

```yaml
# Ontwerpsjabloon Shadow Traffic & Parallel Run validatiebeleid
validatie_ontwerp:
  modus: shadow-traffic          # opties: parallel-run | shadow-traffic
  duur_dagen: 14
  verkeer_percentage: 25         # start met 10%, opschalen naar 100%
  methodes_toegestaan:
    - GET                        # leesverzoeken direct veilig
    - POST                       # alleen toegestaan met geïsoleerde schaduw-DB
  isolatie_maatregelen:
    uitgaande_mail: smtp-sink.intern.local
    externe_apis: mock-gateway.intern.local
    schaduw_database: gescheiden instantie met nachtelijke refresh
  vergelijking_regels:
    negeer_velden: [timestamp, trace_id, request_uuid]
    max_foutpercentage_verschil: 0.05
    max_p95_latentie_toename_ms: 40
  exitcriteria_omschakeling:
    - "Minimaal 7 aaneengesloten dagen 100% verkeer zonder P1/P2-afwijkingen"
    - "Functionele output-diff 100% verklaard en geaccordeerd door domeineigenaar"
```

## Voorbeeld

Een Nederlandse gemeente vervangt de verouderde zaaksysteem-API die het burgerportaal en het klantcontactsysteem voedt. In plaats van direct over te schakelen, configureert het architectuurteam op de API-gateway een shadow-mirroring-regel voor 100 procent van de status- en dossieropvragingen (GET-requests) en voor gesimuleerde mutaties naar een aparte schaduwdatabase.

```text output
Resultaat 10 dagen Shadow Traffic (gemeentelijke zaaksysteem-API):
- Gemirrorde requests    : 1.420.000 (piek: 185 req/sec)
- Foutpercentage oud     : 0,04% (5xx)
- Foutpercentage nieuw   : 0,18% op dag 1 -> 0,01% op dag 6 na bugfix
- P95 responstijd oud    : 210 ms
- P95 responstijd nieuw  : 145 ms (verbetering van 31%)

Gevonden afwijkingen via geautomatiseerde response-diff:
1. Dag 2: 340 responses misten veld 'behandelaar_team' bij geanonimiseerde zaken (opgelost).
2. Dag 4: Tekensetfout bij trema's in straatnamen vanuit legacy-koppeling (opgelost).
3. Dag 7-10: 0 onverklaarde verschillen over 480.000 requests.

Besluit:
Op basis van objectieve meetdata verleent de product owner Go voor de definitieve cutover.
```

## Veelvoorkomende fouten

- **Uitgaande koppelingen niet afschermen**: het schaduwsysteem verstuurt per ongeluk dubbele aanmaningen, orderbevestigingen of API-webhooks naar klanten en leveranciers.
- **Shadow traffic synchroon afhandelen**: als de proxy wacht op antwoord van het schaduwsysteem voordat het originele antwoord teruggaat, vertraagt of breekt een storing in het nieuwe systeem direct de productieomgeving.
- **Geen geautomatiseerde vergelijking bouwen**: handmatig logbestanden of schermen vergelijken werkt niet bij duizenden transacties; afwijkingen worden gemist.
- **AVG-risico's negeren bij kopie van productiedata**: een schaduwomgeving die echte persoonsgegevens verwerkt, moet aan hetzelfde beveiligings- en autorisatieniveau voldoen als productie.

## Controle achteraf

- Verifieer dat een volledige uitval of time-out van het schaduwsysteem nul impact heeft op de responstijd en beschikbaarheid van het productiesysteem.
- Controleer via een expliciete netwerk- en firewalltest dat de schaduwomgeving geen verbinding kan maken met productie-SMTP, betaalproviders of externe ketenpartners.
- Bevestig dat de exitcriteria (looptijd, volume, foutmarge en acceptabele diffs) vóór de start zijn ondertekend door zowel IT als business.
- Leg vast hoe de schaduwdatabase en gespiegelde logs na de definitieve omschakeling veilig worden opgeruimd.
---
id: ontwerp-data-migratie-etl-validatie-reconciliatie
title: Datamigratie-ontwerp: opschonen, transformeren en reconciliatie
category: ontwerp
subcategory: Infrastructuurontwerp
description: Gestructureerde ontwerpaanpak voor ETL-datamigratie met datakwaliteitsregels, transformatiemapping, steekproeven en sluitende aansluitingscontrole (reconciliatie).
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Migratie, Data]
tags: [datamigratie, etl, reconciliatie, datakwaliteit, mapping, validatie, steekproef, opschonen, transformatie, cutover]
wp: [P2-K1-W1, P2-K2-W1]
related: [migratieplan-opstellen, ontwerp-cutover-draaiboek-migratieweekend, ontwerp-parallel-run-shadow-traffic-validatie, ontwerp-testdatamanagement-synthetisch-masking]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij een systeemvervanging is niet de software maar de data meestal de grootste bron van vertraging en fouten. Een goed datamigratie-ontwerp voorkomt dat vervuilde gegevens ("garbage in, garbage out") het nieuwe systeem binnendringen en levert na de migratie onomstotelijk bewijs dat geen enkel record verloren is gegaan of onbedoeld is gewijzigd. Dat sluitende bewijs heet **reconciliatie** (aansluitingscontrole).

## Ontwerpprincipes en afwegingen

Een betrouwbare datamigratie volgt het ETL-principe (**Extract, Transform, Load**), voorafgegaan door opschoning in het bronsysteem en afgesloten met geautomatiseerde reconciliatie op drie niveaus: kwantitatief (aantallen), financieel/aggregaat (totalen) en inhoudelijk (steekproeven en hashes).

Bepaal in de ontwerpfase scherp welke historische data echt mee moet naar het nieuwe systeem en welke data beter in een lees-alleen archief kan blijven. Het migreren van tien jaar oude, inconsistente historie verhoogt de complexiteit en cutover-tijd drastisch zonder veel zakelijke waarde.

| Validatieniveau | Wat wordt gecontroleerd | Voorbeeldcontrole | Wanneer uitgevoerd |
| --- | --- | --- | --- |
| Niveau 1: Aantallen | Volledigheid van records per tabel/entiteit | `Bron_actief - Uitgesloten = Doel_geladen` | Direct na elke Load |
| Niveau 2: Totalen & hashes | Integriteit van bedragen, saldi en kritieke velden | Som openstaande facturen bron == doel tot op de cent | Direct na elke Load |
| Niveau 3: Relaties & regels | Referentiële integriteit en bedrijfsregels | Elke order verwijst naar een bestaande klant-ID | Tijdens Transform & Load |
| Niveau 4: Functionele steekproef | Visuele en procesmatige juistheid in de UI | 30 dossiers (inclusief randgevallen) openen en controleren | Vóór Go-besluit |

## Aanpak en sjabloon

Werk met een vaste **mapping-specificatie** per doelveld en ontwerp de migratiescripts volledig herhaalbaar (idempotent). Zo kun je tijdens drie tot vier proefrondes telkens opnieuw opschonen, transformeren en laden totdat het uitvalpercentage op nul of een vooraf geaccordeerd uitzonderingsniveau ligt.

```text safe
Ontwerpsjabloon datamigratie-mapping en reconciliatiematrix

1. Scope & Opschoning (in bronsysteem vóór cutover):
   - Actieve klanten + historie laatste 5 jaar -> migreren
   - Gesloten dossiers ouder dan 7 jaar       -> exporteren naar PDF/A-archief
   - Verplichte opschoning: dubbele KvK-nummers, ontbrekende IBAN, ongeldige postcodes

2. Veldmapping (voorbeeld per entiteit):
   Bron.tabel.veld          | Transformatie                          | Doel.tabel.veld       | Foutafhandeling
   -------------------------+----------------------------------------+-----------------------+-------------------------
   KLANT.NAAM_1 + NAAM_2    | Trim + samenvoegen met spatie          | Account.DisplayName   | Afwijzen als leeg
   KLANT.STATUS ('A','I')   | 'A' -> 'Active', 'I' -> 'Inactive'     | Account.StatusCode    | Default blokkeren (log)
   FACTUUR.BEDRAG_EXCL      | Afronden op 2 decimalen (HALF_UP)      | Invoice.NetAmount     | Afwijzen als NULL of <0

3. Reconciliatieformule per entiteit:
   Bron_totaal - Gefilterd_archief - Geaccordeerde_uitval = Doel_geladen
   Afwijking moet exact 0 zijn; elk uitgevallen record krijgt een foutcode en actiehouder.
```

## Voorbeeld

Een middelgrote technische groothandel (MKB, 180 medewerkers) migreert 42.000 klantrecords, 95.000 artikelen en 18.500 openstaande facturen vanuit een verouderd on-premises ERP-pakket naar een nieuw cloud-ERP. Tijdens de tweede proefmigratie controleert de data-specialist de aansluiting met het reconciliatierapport.

```text output
Reconciliatierapport Proefmigratie #2 (MKB Groothandel)
Entiteit            | Bron    | Archief | Uitval | Doel    | Verschil | Status
--------------------+---------+---------+--------+---------+----------+--------
Klanten             |  42.000 |   8.410 |     12 |  33.578 |        0 | LET OP (12 uitval)
Artikelen           |  95.000 |  14.200 |      0 |  80.800 |        0 | OK
Openstaande facturen|  18.500 |       0 |      0 |  18.500 |        0 | OK

Financiële aansluiting (openstaande debiteuren):
- Som bronsysteem   : EUR 4.812.340,55
- Som doelsysteem   : EUR 4.812.340,55
- Verschil          : EUR 0,00 (OK)

Analyse uitval (12 klantrecords):
- 9 records met ongeldig BTW-nummer -> hersteld door financiële administratie in bron.
- 3 records met dubbele debiteurencode -> samengevoegd vóór proefmigratie #3.
Steekproef UI: 25 klanten + 15 facturen (incl. creditnota's en buitenlandse BTW) 100% akkoord.
```

## Veelvoorkomende fouten

- **Pas tijdens het migratieweekend data gaan opschonen**: dataverrijking en het oplossen van dubbele records kost weken van de business en hoort ruim vóór de cutover in het bronsysteem plaats te vinden.
- **Alleen rijaantallen vergelijken**: als 10.000 facturen zijn geladen maar de decimalen of valutacodes zijn verschoven, klopt het aantal rijen terwijl de boekhouding compleet fout is.
- **Handmatige aanpassingen in Excel tijdens de migratie**: niet-herhaalbare handmatige bewerkingen veroorzaken fouten bij de definitieve run en zijn niet auditbaar voor de accountant.
- **Geen aandacht voor tekensets en tijdzoneconversies**: UTF-8 versus Windows-1252 verminkt namen met accenten, en ontbrekende tijdzone-informatie verschuift geboortedata of factuurdata met een dag.

## Controle achteraf

- Controleer of het reconciliatierapport geautomatiseerd wordt gegenereerd en door zowel de migratieleider als de financieel of inhoudelijk eigenaar wordt getekend (audittrail).
- Verifieer dat de steekproef bewust randgevallen bevat: lege velden, maximale veldlengtes, speciale tekens, creditnota's, historische mutaties en inactieve relaties.
- Bevestig dat de ETL-scripts een volledige foutlog (error table) aanmaken waarin elk afgewezen record direct herleidbaar is naar het bronsysteem.
- Controleer of tussentijdse extractbestanden met persoons- of bedrijfsgegevens versleuteld worden opgeslagen en na afronding aantoonbaar worden vernietigd.
---
id: ontwerp-load-stress-soak-testing-ontwerp
title: Prestatietestplan ontwerpen: load, stress, spike en soak test
category: ontwerp
subcategory: Infrastructuurontwerp
description: Ontwerphandleiding om realistische prestatietests (load, stress, spike en soak) te specificeren met werkbelastingprofielen en meetbare acceptatiecriteria vóór livegang.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Monitoring, Testen]
tags: [load-test, stress-test, spike-test, soak-test, performance, prestatietest, latentie, throughput, p95, capaciteitsplanning]
wp: [P2-K1-W1, B1-K2-W2]
related: [acceptatietest-uat-fat-sat-checklist, ontwerp-parallel-run-shadow-traffic-validatie, ontwerp-testdatamanagement-synthetisch-masking, go-no-go-criteria-gefaseerde-uitrol]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een systeem dat functioneel foutloos werkt voor drie testers, kan op maandagochtend om 09:00 uur volledig vastlopen zodra honderden gebruikers tegelijk inloggen. Met een gestructureerd prestatietestplan ontwerp je vooraf de juiste combinatie van load-, stress-, spike- en soak-tests. Daarmee bewijs je niet alleen of het systeem de verwachte piek aankan, maar ontdek je ook waar het breekpunt ligt en of geheugenlekken pas na uren gebruik optreden.

## Ontwerpprincipes en afwegingen

Goed prestatietesten begint bij **niet-functionele eisen (NFE's)** uit het ontwerp, uitgedrukt in concrete percentielen (zoals P95 en P99) in plaats van gemiddelden. Een gemiddelde responstijd van 300 ms verbergt namelijk dat 5 procent van de gebruikers 8 seconden moet wachten.

| Testtype | Doel van de test | Belastingsprofiel | Typische fouten die aan het licht komen |
| --- | --- | --- | --- |
| Load test | Verifiëren van gedrag onder normale en verwachte piekbelasting | Geleidelijke opbouw tot 100% pieklast, 30-60 min vasthouden | Trage SQL-queries, ontbrekende indexen, te krappe connection pools |
| Stress test | Breekpunt en herstelgedrag (graceful degradation) bepalen | Stapsgewijs opvoeren naar 150% - 300% tot verzadiging | Thread-uitputting, cascading failures, systeem herstelt niet na piek |
| Spike test | Gedrag bij plotselinge extreme piek meten | Binnen seconden van 20% naar 250% en weer terug | Te trage auto-scaling, cold starts, rate-limiter blokkeert legitiem verkeer |
| Soak test (Endurance) | Stabiliteit op lange termijn toetsen | Constante belasting (70-80% piek) gedurende 8 tot 24 uur | Geheugenlekken (OOM), vollopen van schijven/logs, lekkende file handles |

Let op de representativiteit van de testomgeving. Als de acceptatieomgeving maar de helft van het aantal CPU-cores of databaseschijven van productie heeft, kun je resultaten niet lineair doorrekenen zonder rekening te houden met gedeelde bottlenecks zoals database-locks of netwerkbandbreedte.

## Aanpak en sjabloon

Vertaal eerst het verwachte gebruikersgedrag naar een realistisch **workload-profiel**: aantallen gelijktijdige gebruikers, denktijd (think time) tussen klikken en de verhouding tussen lezen en schrijven. Koppel elke testrun direct aan infrastructuur- en applicatiemonitoring (CPU, RAM, disk IOPS, database-locks, garbage collection en HTTP-foutcodes).

```yaml
# Sjabloon Prestatietestplan (Performance Test Specification)
prestatietest_plan:
  systeem: Studentenportaal en rooster-API
  testomgeving: ACC-PERF (1:1 gelijk aan productie-sizing)
  acceptatiecriteria:
    p95_responstijd_ms: 500
    p99_responstijd_ms: 1200
    max_foutpercentage: 0.1
    max_cpu_belasting_pct: 75
    geheugengroei_soak_pct_per_uur: 0.5
  workload_mix:
    - scenario: Inloggen + dashboard laden
      aandeel_pct: 40
      denktijd_sec: 8
    - scenario: Rooster en cijfers opvragen
      aandeel_pct: 45
      denktijd_sec: 12
    - scenario: Inschrijven tentamen (schrijftransactie)
      aandeel_pct: 15
      denktijd_sec: 20
  testruns:
    - naam: Load-Test-Piek
      virtuele_gebruikers: 1200
      duur_min: 60
    - naam: Spike-Test-Tentamenopening
      virtuele_gebruikers: "200 -> 3000 in 30s"
      duur_min: 20
    - naam: Soak-Test-Nacht
      virtuele_gebruikers: 800
      duur_min: 720
```

## Voorbeeld

Een hogeschool gaat een nieuw studentenportaal live zetten vlak voor de inschrijvingsweek van de tentamens. Historische webstatistieken tonen een normale piek van 1.200 gelijktijdige studenten, maar op het moment dat de inschrijving om 09:00 uur opengaat ontstaat een korte piek tot 2.800 gebruikers.

```text output
Samenvatting Prestatietestresultaten (Hogeschool Studentenportaal)
Testrun                  | P95 (eis <=500ms) | Fout% (<=0,1%) | Bottleneck / Bevinding
-------------------------+-------------------+----------------+--------------------------------------
Load-Test (1.200 VU)     | 310 ms (OK)       | 0,02% (OK)     | Geen; DB CPU op 48%, Web CPU op 55%
Spike-Test (2.800 VU)    | 2.450 ms (FAIL)   | 4,80% (FAIL)   | DB connection pool (max 100) vol;
                         |                   |                | auto-scaler startte pas na 3 minuten
Soak-Test (800 VU, 12u)  | 290 ms -> 840 ms  | 0,05% (OK)     | Geheugenlek in PDF-exportmodule
                         | (FAIL na uur 9)   |                | (JVM heap steeg van 45% naar 96%)

Herstelmaatregelen en hertest:
1. Connection pool verhoogd naar 250 + wachtrij (queueing) op inschrijf-endpoint ingesteld.
2. Scheduled pre-scaling ingesteld om 08:45 op inschrijfdagen.
3. Geheugenlek in PDF-bibliotheek gepatcht -> na hertest P95 stabiel op 340 ms (Spike) en 305 ms (Soak).
```

## Veelvoorkomende fouten

- **Testen zonder denktijd (think time = 0)**: honderd virtuele gebruikers die zonder pauze verzoeken afvuren simuleren een DDoS-aanval in plaats van realistisch gebruikersgedrag, wat tot verkeerde sizing leidt.
- **Testen met een lege of te kleine database**: een query over 500 testrijen is razendsnel, maar loopt in productie bij 5 miljoen rijen volledig vast op een full table scan.
- **Load-generator zelf als bottleneck**: als de testserver die het verkeer genereert zelf tegen CPU- of poortlimieten (ephemeral ports) aanloopt, meet je de traagheid van de testtool in plaats van het doelsysteem.
- **Vergeten van caching-effecten**: steeds hetzelfde record of dezelfde gebruiker opvragen geeft een kunstmatig hoge cache-hitrate en maskeert databaseproblemen.

## Controle achteraf

- Controleer of de database in de prestatietestomgeving qua volume en dataverdeling representatief is voor het verwachte productievolume over 1 tot 2 jaar.
- Verifieer dat alle vier de dimensies zijn beoordeeld: responstijd (P95/P99), doorvoer (requests/sec), foutpercentage en resourceverbruik op zowel applicatie- als databaselaag.
- Leg de meetresultaten en gebruikte testscripts vast als baseline, zodat regressie na toekomstige updates direct meetbaar is.
- Controleer of de monitoring- en alarmeringsdrempels tijdens de stress-test daadwerkelijk zijn afgegaan zoals ontworpen.
---
id: ontwerp-regressietest-smoke-test-na-wijziging
title: Smoke tests en regressietests ontwerpen na patches en wijzigingen
category: ontwerp
subcategory: Beheerprocessen
description: Ontwerpkader voor snelle smoke tests en risicogestuurde regressietests om na patches, firmware-updates of infrastructuurwijzigingen direct zekerheid over de werking te krijgen.
kind: template
platform: Platformonafhankelijk
difficulty: beginner
tech: [Architectuur, Beheerprocessen, Testen]
tags: [smoke-test, regressietest, patchmanagement, change-management, validatie, testset, automatisering, rollback, release, monitoring]
wp: [B1-K2-W2, P2-K2-W1]
related: [testcases-schrijven-voorbeelden, acceptatietest-uat-fat-sat-checklist, rollback-plan-triggers-tijdsbox, ontwerp-cutover-draaiboek-migratieweekend]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Veel storingen ontstaan niet door grote projecten, maar door reguliere maandelijkse patches, firewallwijzigingen of kleine applicatie-updates die onbedoeld een werkend proces breken. Door vooraf een compacte **smoke test** (snelle levensvatbaarheidscheck) en een risicogestuurde **regressietest** te ontwerpen, ontdek je fouten binnen minuten in het onderhoudsvenster in plaats van via een stortvloed aan servicedeskmeldingen de volgende ochtend.

## Ontwerpprincipes en afwegingen

Een effectieve teststrategie na wijzigingen gebruikt twee snelheden. De **smoke test** (ook wel sanity check) duurt maximaal 5 tot 15 minuten en toetst alleen de absolute levensfuncties: is de dienst bereikbaar, werkt authenticatie en slaagt één kerntransactie? Als de smoke test faalt, stop je direct met verder testen en start je analyse of rollback.

De **regressietest** gaat dieper en toetst of bestaande functionaliteit en koppelingen ongewijzigd blijven werken. Omdat volledige regressie na elke patch te veel tijd kost, ontwerp je een risicogestuurde selectie: kernprocessen altijd, plus specifieke testcases voor componenten die door de wijziging geraakt kunnen worden.

| Testtype | Doorlooptijd | Scope | Uitvoering | Besluit bij falen |
| --- | --- | --- | --- | --- |
| Smoke test | 5 - 15 min | Kritieke paden (login, kernfunctie, koppeling) | Geautomatiseerd of vaste beheerchecklist | Direct blokkeren / terugdraaien |
| Gerichte regressietest | 30 - 90 min | Geraakte modules, interfaces, rechten | Combinatie script + key-user | Beoordelen ernst; fix-forward of rollback |
| Volledige regressietest | 0,5 - 2 dagen | Alle bedrijfsprocessen en randgevallen | Vooral bij major upgrades / migraties | Uitstel release tot P1/P2 opgelost |

## Aanpak en sjabloon

Koppel testcases in het ontwerp aan **wijzigingstypen** (zoals OS-patch, database-update, certificaatvernieuwing of netwerkwijziging). Zo weet de dienstdoende beheerder direct welke set na een change moet worden gedraaid zonder telkens opnieuw te hoeven nadenken.

```text safe
Sjabloon Smoke- en Regressietestset na infrastructuur- of applicatiewijziging

[A] SMOKE TEST (verplicht na ELKE wijziging, max. 10 minuten)
ID   | Onderdeel        | Actie / Check                                      | Verwachte uitkomst
-----+------------------+----------------------------------------------------+------------------------------------
SM01 | Bereikbaarheid   | Open productie-URL en controleer TLS-certificaat   | HTTP 200, geldig certificaat >30d
SM02 | Authenticatie    | Login met dedicated testaccount via SSO + MFA      | Sessie actief binnen 3 seconden
SM03 | Kerntransactie   | Maak 1 testrecord aan, sla op en verwijder weer    | Opslag en verwijdering foutloos
SM04 | Achtergrondjobs  | Controleer queue-lengte en laatste run-status      | Geen vastgelopen jobs of 5xx-piek

[B] RISICOGESTUURDE REGRESSIEMATRIX (aanvullend per type wijziging)
Wijzigingstype            | Aanvullende regressietests
--------------------------+--------------------------------------------------------------------
OS-patch / reboot         | Service-autostart, backup-agent, monitoring-heartbeat, print/PDF
Database-update           | Rapportagequeries, nachtelijke ETL-job, lees/schrijfrechten rollen
Firewall / certificaat    | Alle uitgaande API-koppelingen, SFTP, e-mailrelay, VPN-tunnels
Applicatie minor release  | Kernprocessen per afdeling + rollen/rechten + exportformaten
```

## Voorbeeld

Een middelgroot accountantskantoor (120 medewerkers) voert elke derde donderdagavond van de maand Windows Server-patches en SQL Server-updates uit op de centrale applicatie- en documentserver. Voorheen controleerde de beheerder alleen of de servers weer oppingden, waardoor tweemaal per jaar de geautomatiseerde SBR-aangiftekoppeling pas op vrijdagochtend kapot bleek.

```text output
Uitvoering Smoke + Gerichte Regressietest (donderdag 21:30 - 22:05):
- 21:30 : Patchen en herstarten APP-01 en SQL-01 afgerond.
- 21:35 : SM01 (HTTPS/TLS) OK | SM02 (SSO-login) OK | SM03 (Dossier aanmaken) OK.
- 21:39 : SM04 (Achtergrondjobs) -> WAARSCHUWING: Service 'SBR-Connector' staat op Stopped.
- 21:42 : Oorzaak gevonden: .NET-update vereiste herstart met vertraagde afhankelijkheid op SQL.
- 21:46 : Service op 'Automatic (Delayed Start)' gezet en gestart; testbericht naar SBR-testbox OK.
- 21:55 : Regressiecheck PDF-generatie, back-upagent en rapportagequery: alle 4 OK.
- 22:05 : Change gesloten met 0 verstoringen op vrijdagochtend.
```

## Veelvoorkomende fouten

- **Alleen infrastructuur-uptime checken ("ping = goed")**: een server die reageert op ping kan nog steeds een gestopte applicatieservice, verlopen certificaat of kapotte databaseverbinding hebben.
- **Testen met een beheerdersaccount in plaats van een regulier gebruikersaccount**: een domain admin merkt niet dat NTFS-rechten of applicatierollen door een update zijn gewijzigd.
- **Testdata in productie laten rondslingeren**: als smoke-testrecords niet duidelijk gemarkeerd of opgeruimd worden, vervuilen ze rapportages en facturatie.
- **Testset nooit bijwerken**: na een jaar zijn nieuwe koppelingen toegevoegd die niet in de smoke test staan, waardoor het vangnet gaten vertoont.

## Controle achteraf

- Controleer of de smoke test binnen 15 minuten volledig kan worden uitgevoerd, bij voorkeur grotendeels geautomatiseerd vanuit de monitoring- of CI/CD-omgeving.
- Verifieer dat voor elke smoke test een speciaal, minimaal bevoegd testaccount (met MFA-oplossing of gecontroleerde uitzondering in testcontext) is ingericht en gedocumenteerd.
- Evalueer elk kwartaal of recente incidenten na wijzigingen zijn vertaald naar een nieuwe testcase in de smoke- of regressieset.
- Leg in het changeproces vast dat een wijziging pas als "Succesvol afgerond" mag worden gesloten als het testbewijs aan het changeticket is toegevoegd.
---
id: ontwerp-testdatamanagement-synthetisch-masking
title: Testdatamanagement ontwerpen: synthetische data, masking en subsetting
category: ontwerp
subcategory: Securityarchitectuur
description: Ontwerpkader voor veilig testdatamanagement met datamasking, subsetting en synthetische data zodat test- en acceptatieomgevingen AVG-compliant en realistisch blijven.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Security, Data, Testen]
tags: [testdatamanagement, tdm, datamasking, pseudonimisering, synthetische-data, subsetting, avg, privacy, testomgeving, compliance]
wp: [P2-K1-W1, B1-K2-W1]
related: [ontwerp-testomgeving-anonimiseren-testdata, ontwerp-data-migratie-etl-validatie-reconciliatie, ontwerp-load-stress-soak-testing-ontwerp, acceptatietest-uat-fat-sat-checklist]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een productiedatabase rechtstreeks kopiëren naar een ontwikkel- of acceptatieomgeving is een veelvoorkomende maar gevaarlijke praktijk: testomgevingen zijn vrijwel altijd minder streng beveiligd en toegankelijk voor ontwikkelaars, testers en externe leveranciers. Met gestructureerd **testdatamanagement (TDM)** ontwerp je een herhaalbare pijplijn die realistische, referentiële en AVG-conforme testdata oplevert zonder dat persoonsgegevens of bedrijfsgeheimen risico lopen.

## Ontwerpprincipes en afwegingen

Bij het ontwerpen van testdata kies je per omgeving (DEV, TEST, ACC, PERF) een passende combinatie van drie technieken: **datamasking** (anonimiseren of pseudonimiseren van bestaande data), **subsetting** (een referentiële deelverzameling maken om opslag en verversingstijd te beperken) en **synthetische data** (volledig kunstmatig gegenereerde records op basis van regels of statistische verdelingen).

| Techniek | Werkwijze | Voordelen | Aandachtspunten / Grenzen |
| --- | --- | --- | --- |
| Datamasking (in-place of on-the-fly) | Vervangt PII-velden door realistische fictieve waarden met behoud van formaat | Behoudt echte randgevallen en dataverdeling uit productie | Kans op heridentificatie via vrije tekstvelden of combinaties van velden |
| Subsetting | Selecteert een klein, samenhangend deel (bijv. 5% klanten incl. orders) | Kleine testdatabases, snelle refresh, lagere opslagkosten | Moet referentiële integriteit over alle gekoppelde tabellen bewaren |
| Synthetische data | Genereert data vanaf nul op basis van schema, regels en distributies | Nul echte persoonsgegevens (volledig buiten AVG-scope), ideaal voor edge cases | Kost tijd om op te zetten; mist soms onverwachte productievervuiling |

Een belangrijk ontwerpprincipe is **deterministische masking** bij gekoppelde systemen. Als een klant-ID of BSN in zowel het CRM als het facturatiesysteem voorkomt, moet dezelfde invoerwaarde via een geheime salt/mapping in beide systemen naar dezelfde fictieve waarde worden omgezet, anders breken ketentests direct.

## Aanpak en sjabloon

Richt testdatamanagement in als een geautomatiseerde pijplijn die draait in een geïsoleerde staging-zone, zodat ongemaskeerde productiedata nooit het netwerksegment van ontwikkel- of testomgevingen bereikt. Classificeer vooraf elk dataveld op gevoeligheid en koppel daar een vaste maskeerregel aan.

```yaml
# Ontwerpsjabloon Testdata-classificatie en Masking-pijplijn
tdm_beleid:
  bron: PROD-BACKUP (alleen-lezen in geïsoleerde staging-zone)
  doelomgevingen:
    DEV: synthetische_set (10.000 records, 0% productiedata)
    TEST: subset_5pct_gemaskeerd
    ACC: subset_25pct_gemaskeerd
    PERF: volledig_volume_gemaskeerd
  masking_regels:
    - veld: Persoon.BSN
      methode: deterministische_vervanging_11proef
      opmerking: Geldig 11-proef formaat maar niet bestaand
    - veld: Persoon.Achternaam
      methode: woordenboek_vervanging
    - veld: Persoon.Emailadres
      methode: patroon_vervanging
      patroon: "test.{id}@example.invalid"
    - veld: Klant.IBAN
      methode: geldige_test_iban_generator
    - veld: Dossier.VrijeNotitie
      methode: leegmaken_of_lorem_tekst
      opmerking: Vrije tekst bevat vaak ongestructureerde PII
  controle_voor_vrijgave:
    - "Geautomatiseerde PII-scan op doeldatabase: 0 echte e-mailadressen en 0 echte BSN's"
    - "Referentiële integriteitscheck: 0 verweesde foreign keys"
```

## Voorbeeld

Een regionale GGZ-zorginstelling wil een grote update van het cliëntportaal en de facturatiekoppeling testen in de acceptatieomgeving. Omdat het om bijzondere persoonsgegevens (medische dossiers) gaat, verbiedt de Functionaris Gegevensbescherming (FG) het gebruik van echte cliëntdata op acceptatie.

```text output
Uitvoering geautomatiseerde TDM-pijplijn (GGZ Acceptatieomgeving):
1. Extract & Subset (staging-VLAN):
   - 10% van de actieve cliënten (2.400 dossiers) + bijbehorende afspraken en declaraties.
2. Masking & Sanitization:
   - Namen, adressen, geboortedata (+/- 15 dagen verschoven) en BSN's deterministisch vervangen.
   - Alle e-mailadressen herschreven naar *@acc-sink.zorg.invalid (voorkomt echte patiëntmails).
   - Alle behandelnotities (vrije tekst) vervangen door gestandaardiseerde dummy-teksten.
3. Validatie vóór vrijgave aan ACC:
   - PII-scanner: 0 matches met productietabel BSN/telefoon/e-mail.
   - Integriteit: 2.400 cliënten, 18.920 afspraken, 4.110 declaraties -> 0 fouten.
   - Doorlooptijd volledige refresh: 22 minuten (voorheen 2 dagen handwerk).
```

## Veelvoorkomende fouten

- **Vrije tekstvelden en bijlagen (PDF/Word) vergeten**: namen, telefoonnummers en diagnoses staan vaak niet alleen in gestructureerde kolommen, maar juist in opmerkingenvelden en geüploade documenten.
- **Maskeren op de testomgeving zelf (in-place na kopiëren)**: zolang de ongemaskeerde back-up eerst op de testserver landt, zijn persoonsgegevens al op een lager beveiligd systeem aanwezig en mogelijk meegenomen in testback-ups.
- **Formaat- en validatieregels breken**: een IBAN of postcode vervangen door willekeurige tekst (`XXXX`) zorgt ervoor dat applicatievalidaties tijdens het testen onterecht falen.
- **Geen aandacht voor e-mailadressen en telefoonnummers**: als echte contactgegevens blijven staan, stuurt een testrun per ongeluk herinneringen of facturen naar echte klanten of patiënten.

## Controle achteraf

- Controleer of de Functionaris Gegevensbescherming (FG) of Security Officer het TDM-ontwerp en de veldenclassificatie formeel heeft goedgekeurd.
- Verifieer met een geautomatiseerde steekproef en PII-scan dat na elke verversing geen echte e-mailadressen, IBAN's, BSN's of vrije-tekstnotities in de testomgeving staan.
- Controleer of de gebruikte masking-sleutel (salt) strikt gescheiden wordt bewaard en alleen toegankelijk is voor de geautomatiseerde staging-pijplijn.
- Test of bij toevoeging van nieuwe databasetabellen of kolommen in een release de TDM-pijplijn automatisch waarschuwt voor ongeclassificeerde velden.
---
id: ontwerp-pilotgroep-early-adopters-feedback
title: Pilotgroep en Early Adopters-programma ontwerpen
category: ontwerp
subcategory: Governance en advies
description: Ontwerpaanpak voor het samenstellen van een representatieve pilotgroep, het inrichten van meetbare feedbackloops en het vaststellen van objectieve uitrolcriteria.
kind: template
platform: Platformonafhankelijk
difficulty: beginner
tech: [Architectuur, Beheerprocessen, Governance]
tags: [pilotgroep, early-adopters, gefaseerde-uitrol, feedback, adoptie, uitrolcriteria, werkplekmigratie, key-users, change-management, uat]
wp: [B1-K2-W2, B1-K3-W1]
related: [go-no-go-criteria-gefaseerde-uitrol, ontwerp-migratie-big-bang-vs-gefaseerd-risicos, ontwerp-user-acceptance-testing-uat-begeleiding, ontwerp-nazorg-floorwalking-hypercare-afsluiting]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een nieuwe werkplek, clouddienst of bedrijfsapplicatie in één keer uitrollen naar de hele organisatie vergroot de kans op grootschalige weerstand en overbelasting van de servicedesk. Met een goed ontworpen **pilotgroep** en **Early Adopters-programma** toets je de oplossing eerst in de dagelijkse praktijk bij een gecontroleerde, representatieve groep gebruikers. Zo verzamel je gestructureerde feedback, los je kinderziektes gericht op en onderbouw je het Go-besluit voor de brede uitrol met echte data.

## Ontwerpprincipes en afwegingen

De grootste valkuil bij een pilot is een groep samenstellen die uitsluitend bestaat uit IT-collega's en enthousiaste voorlopers. Die groep lost kleine haperingen zelf op en ziet problemen van minder digitaal vaardige collega's of specifieke vakapplicaties over het hoofd. Een sterke pilotgroep is daarom een **dwarsdoorsnede van de organisatie**: verschillende afdelingen, werkprofielen (kantoor, thuiswerker, mobiel), applicatiepakketten en niveaus van digitale vaardigheid.

Verdeel de aanloop vaak in twee ringen (Ring 0 en Ring 1) voordat de brede uitrol (Ring 2 en Ring 3) start.

| Uitrolring | Doelgroep | Omvang (richtlijn) | Primair doel van de ring |
| --- | --- | --- | --- |
| Ring 0 (Canary / IT) | IT-beheerders en projectteam | 1% - 3% (5-15 personen) | Technische werking, policies, monitoring en installatiescripts testen |
| Ring 1 (Pilot / Early Adopters) | Representatieve mix van afdelingen en profielen | 5% - 10% (20-80 personen) | Dagelijkse werkprocessen, randapparatuur, handleidingen en adoptie toetsen |
| Ring 2 (Eerste uitrolgolf) | Volledige afdelingen met gemiddelde complexiteit | 25% - 40% | Servicedeskbelasting, ondersteuning en schaalbaarheid bewijzen |
| Ring 3 (Brede uitrol) | Resterende organisatie en complexe uitzonderingen | 50% - 70% | Volledige overgang en uitfaseren oude oplossing |

## Aanpak en sjabloon

Definieer vóór de start van de pilot de looptijd (meestal 2 tot 4 weken), het laagdrempelige feedbackkanaal, de ondersteuningsafspraken (korte lijnen met het projectteam) en de **meetbare exitcriteria**. Zonder harde criteria verzandt een pilot in eindeloze discussies over persoonlijke voorkeuren in plaats van objectieve besluitvorming.

```text safe
Ontwerpsjabloon Pilot- en Early Adopters-programma

1. Samenstelling Pilotgroep (voorbeeld 40 deelnemers):
   - 60% reguliere gebruikers uit alle kernafdelingen (incl. 20% kritische/minder digitaal vaardige gebruikers)
   - 25% power-users / ambassadeurs (later inzetbaar als vraagbaak bij brede uitrol)
   - 15% bijzondere werkprofielen (thuiswerkers, flexplekken, specifieke randapparatuur/printers)

2. Feedbackmechanisme (vaste cadans):
   - Direct meldingen: speciaal pilot-portaal of Teams/chatkanaal met label [PILOT]
   - Wekelijkse pulsmeting (3 vragen, max. 2 min):
     1) Kon je deze week al je werk zonder omwegen uitvoeren? (Ja/Deels/Nee)
     2) Rapportcijfer gebruiksgemak en stabiliteit (1-10)
     3) Grootste knelpunt of gemiste functie (open tekst)
   - Eindevaluatie: 30-minuten sessie met pilot-ambassadeurs

3. Meetbare Exitcriteria voor vrijgave Ring 2:
   - 0 openstaande P1-incidenten (werkblokkerend) en <= 2 P2-incidenten met werkende workaround
   - Minimaal 85% van de deelnemers rondt de dagelijkse taken zelfstandig af
   - Gemiddelde tevredenheidsscore >= 7,5 over de laatste pilotweek
   - Alle bijgewerkte handleidingen en FAQ's overgedragen aan de servicedesk
```

## Voorbeeld

Een Nederlandse gemeente met 900 ambtenaren migreert van traditionele VDI-werkplekken naar moderne, via MDM beheerde Windows-laptops met Microsoft 365 en Zero Trust-toegang. Het projectteam richt een 3-weekse pilot in voor 55 medewerkers verspreid over Burgerzaken, Ruimtelijke Ordening, Sociaal Domein en Bedrijfsvoering.

```text output
Evaluatierapport Pilot Ring 1 (Gemeente, 55 deelnemers, 3 weken):
- Respons wekelijkse pulsmeting : 91% (50 van 55 deelnemers)
- Gemiddeld rapportcijfer       : Week 1: 6,8 -> Week 2: 7,4 -> Week 3: 8,1 (doel >= 7,5 OK)
- Aantal gelogde bevindingen    : 27 totaal (3x P1, 8x P2, 16x P3/wensen)

Opgeloste blokkades tijdens pilot:
1. P1: Kaartlezer voor paspoortscan bij Burgerzaken werd geblokkeerd door USB-beleid -> uitzondering op apparaat-ID ingesteld.
2. P1: GIS-kaartviewer bij Ruimtelijke Ordening liep traag over VPN -> split-tunneling en lokaal cachepad aangepast.
3. P1: Thuisprinters werkten niet met nieuwe beveiligingspolicy -> heldere werkinstructie en follow-me printen toegelicht.

Besluit stuurgroep:
Alle exitcriteria gehaald (0 P1, 1 P2 met workaround, score 8,1). Go voor Ring 2 (250 medewerkers).
12 enthousiaste pilotdeelnemers treden op als lokale ambassadeur tijdens de brede uitrol.
```

## Veelvoorkomende fouten

- **Alleen enthousiaste IT'ers in de pilot zetten**: hierdoor blijven echte knelpunten bij vakapplicaties, randapparatuur en gebruiksvriendelijkheid verborgen tot de brede uitrol.
- **Feedback niet zichtbaar terugkoppelen**: als pilotdeelnemers problemen melden maar niets meer horen, zakt de betrokkenheid binnen een week in en droogt de feedback op.
- **Geen duidelijke grens tussen fouten en wensen**: zonder triage lopen functionele fouten (bugs) en nieuwe gebruikerswensen (nice-to-haves) door elkaar en blokkeren wensen onnodig de livegang.
- **Te korte pilotduur**: een pilot van drie dagen mist maandafsluitingen, wekelijkse rapportages of thuiswerkdagen waarop juist andere netwerk- en procespaden worden gebruikt.

## Controle achteraf

- Controleer of alle kritieke afdelingen, werkplekprofielen en randapparatuur (scanners, labelprinters, softphones, VPN) aantoonbaar vertegenwoordigd zijn in de pilotgroep.
- Verifieer dat de tijd die pilotdeelnemers besteden aan testen en feedback geven formeel is afgestemd met hun leidinggevenden.
- Bevestig dat alle gevonden knelpunten zijn vertaald naar technische fixes, aangepaste werkinstructies of kennisbankartikelen voor de servicedesk vóórdat Ring 2 start.
- Leg het formele evaluatierapport inclusief behaalde exitcriteria vast als onderbouwing bij het Go/No-Go-besluit.
---
id: ontwerp-user-acceptance-testing-uat-begeleiding
title: User Acceptance Testing (UAT) organiseren en begeleiden
category: ontwerp
subcategory: Beheerprocessen
description: Gestructureerde opzet voor het organiseren van User Acceptance Testing met zakelijke testscripts, bevindingenbeheer en formele vrijgave door eindgebruikers.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Beheerprocessen, Testen]
tags: [uat, acceptatietest, eindgebruikers, testscripts, bevindingen, triage, vrijgave, key-users, acceptatiecriteria, kwaliteitsborging]
wp: [B1-K2-W2, B1-K3-W1]
related: [acceptatietest-uat-fat-sat-checklist, testcases-schrijven-voorbeelden, ontwerp-pilotgroep-early-adopters-feedback, go-no-go-criteria-gefaseerde-uitrol]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Technische tests (FAT en systeemtests) bewijzen dat software werkt volgens de specificatie van de bouwer, maar garanderen niet dat medewerkers er in de praktijk hun werk mee kunnen doen. **User Acceptance Testing (UAT)** is de formele toets waarin eindgebruikers (key-users) zelf realistische bedrijfsprocessen doorlopen op een acceptatieomgeving. Een goed georganiseerde UAT voorkomt verrassingen na livegang en levert een gedragen, aantoonbaar vrijgavebesluit van de business op.

## Ontwerpprincipes en afwegingen

Eindgebruikers zijn geen professionele testers; als je hen zonder structuur een inloglink stuurt met de vraag "kijk maar even of het werkt", klikken ze tien minuten rond en blijft het daarna stil. Succesvolle UAT vereist daarom drie bouwstenen: heldere **end-to-end testscripts** geschreven in bedrijfsterminologie, **actieve begeleiding** (kick-off, dagelijkse stand-up en directe hulp bij blokkades) en een strak **bevindingen- en triageproces**.

| Bevindingstype | Omschrijving | Impact op UAT-vrijgave | Verwachte afhandeling |
| --- | --- | --- | --- |
| P1 (Blokkerend) | Kernproces kan niet worden uitgevoerd, dataverlies of securitylek | Harde No-Go voor productie | Directe fix + verplichte hertest vóór vrijgave |
| P2 (Hoog) | Belangrijke functie werkt fout, maar tijdelijke workaround bestaat | Voorwaardelijke Go alleen met akkoord eigenaar | Fix vóór livegang of harde afspraak in eerste sprint |
| P3 (Middel/Laag) | Kleine cosmetische fout, typfout of onhandige schermvolgorde | Geen blokkade voor livegang | Opnemen op backlog / restpuntenlijst |
| Wens (Change Request) | Nieuwe functionaliteit buiten oorspronkelijke scope | Geen blokkade voor livegang | Parkeren voor fase 2 na beoordeling product owner |

## Aanpak en sjabloon

Plan de UAT als een afgebakend tijdvak (doorgaans 1 tot 2 weken) met vooraf gecontroleerde **instapcriteria (Entry Criteria)**: de FAT/systeemtest moet geslaagd zijn, de acceptatieomgeving moet gevuld zijn met kloppende testdata en alle testaccounts met de juiste rollen moeten zijn gecontroleerd. Zo voorkom je dat kostbare tijd van eindgebruikers opgaat aan inlogproblemen.

```text safe
Sjabloon UAT-testscript en bevindingenlog (eindgebruikersformaat)

[1] TESTSCRIPT (1 per bedrijfsproces)
Script-ID      : UAT-FIN-04
Procesnaam     : Inkoopfactuur matchen, goedkeuren en betaalbaar stellen
Rol / Account  : Budgethouder (acc_budget_01) + Crediteurenbeheer (acc_cred_01)
Voorwaarde     : Goedgekeurde inkooporder #PO-2026-104 staat klaar in ACC

Stap | Handeling in gebruikerstaal                         | Verwacht resultaat                           | Status
-----+-----------------------------------------------------+----------------------------------------------+--------
1    | Boek factuur met 5% afwijking op order #PO-2026-104 | Systeem markeert afwijking en blokkeert auto | OK/NOK
2    | Routeer factuur naar budgethouder ter beoordeling   | Budgethouder ziet taak in werkbak + melding  | OK/NOK
3    | Keur factuur goed als budgethouder                  | Status wijzigt naar 'Betaalbaar' + auditlog  | OK/NOK
4    | Controleer export naar betaalbatch (SEPA-XML)       | Bedrag en IBAN staan correct in testbatch    | OK/NOK

[2] UAT-VRIJGAVEVERKLARING (Exit Criteria)
- Uitvoeringsgraad: >= 95% van geplande scripts uitgevoerd (100% van alle P1-processen)
- Bevindingen     : 0 open P1-bevindingen; alle open P2-bevindingen schriftelijk geaccordeerd
- Ondertekening   : Proceseigenaar + Projectleider + Applicatiebeheerder (datum + akkoord)
```

## Voorbeeld

Een mbo-onderwijsinstelling vervangt het studentadministratie- en diplomeringssysteem. De UAT duurt 8 werkdagen met 14 key-users van Studentenadministratie, Examencommissie en Roostering. De testcoördinator organiseert elke ochtend om 09:15 een 15-minuten triage met ontwikkelaars en key-users.

```text output
Voortgangs- en vrijgaverapport UAT (MBO Onderwijsinstelling, dag 8):
- Totaal testscripts     : 64 (waarvan 22 kritieke P1-processen)
- Uitgevoerd en akkoord  : 62 (96,9%), waaronder 22/22 P1-processen
- Niet uitgevoerd        : 2 (beide P3-rapportages; geaccepteerd als restpunt)

Overzicht bevindingen:
- P1 gemeld: 4 -> Opgelost en hertest door key-users: 4 (Open: 0)
- P2 gemeld: 9 -> Opgelost: 7 | Open: 2 (beide met gedocumenteerde workaround, fix in release +2w)
- P3 / Wensen: 19 -> Overgezet naar productbacklog voor na livegang

Formeel besluit:
Examencommissie en Hoofd Studentenadministratie tekenen de UAT-vrijgaveverklaring onder
voorwaarde dat de 2 open P2-punten binnen 14 dagen na livegang worden opgelost.
```

## Veelvoorkomende fouten

- **UAT starten op een instabiele omgeving**: als de eerste twee dagen verloren gaan aan gecrashte diensten of missende rechten, verliezen key-users het vertrouwen en haken ze af.
- **Alleen het "happy path" testen**: foutafhandeling, annuleren, rechtenbeperkingen (mag een stagiair geen factuur goedkeuren?) en uitzonderingen worden vaak vergeten, terwijl daar in productie de meeste fouten zitten.
- **Ontwikkelaars zelf de hertest laten afvinken**: een opgeloste bevinding mag uitsluitend worden gesloten nadat de oorspronkelijke eindgebruiker de hertest succesvol heeft herhaald.
- **Geen vrijgavetijd regelen voor key-users**: medewerkers die UAT "er even bij moeten doen" naast hun reguliere werkdruk raffelen scripts af of schuiven het testen voor zich uit.

## Controle achteraf

- Controleer vóór de kick-off of alle instapcriteria (FAT geslaagd, testaccounts getest, testdata geladen, tijd van key-users geblokkeerd) aantoonbaar zijn afgevinkt.
- Verifieer dat elke afgekeurde stap is voorzien van reproduceerbare stappen, tijdstip, accountnaam en schermafbeelding in het bevindingenregister.
- Zorg dat alle openstaande P2- en P3-bevindingen met eigenaar en streefdatum worden overgenomen in het opleverdossier en de hypercare-restpuntenlijst.
- Bewaar de ondertekende UAT-vrijgaveverklaring centraal als onderdeel van de project- en auditdocumentatie.
---
id: ontwerp-overdracht-beheer-as-built-dossier
title: As-Built opleverdossier samenstellen voor overdracht naar beheer
category: ontwerp
subcategory: Documentatie
description: Praktische opzet en sjabloon voor een compleet As-Built opleverdossier met afwijkingen van het technisch ontwerp, configuratie-exports en beheerafspraken.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Documentatie, Beheerprocessen]
tags: [as-built, opleverdossier, overdracht, beheer, technisch-ontwerp, cmdb, configuratie, documentatie, service-transition, runbook]
wp: [P2-K1-W2, B1-K3-W1]
related: [opleverdocument-sjabloon, overdracht-project-naar-beheer-service-transition, ontwerp-nazorg-floorwalking-hypercare-afsluiting, ontwerp-regressietest-smoke-test-na-wijziging]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Tijdens de bouw en migratie van een IT-omgeving wordt vrijwel altijd afgeweken van het oorspronkelijke Technisch Ontwerp (TO): een IP-adres verandert, een firewallpoort komt erbij of een back-upschema wordt aangepast. Als het projectteam na livegang vertrekt zonder de werkelijk gebouwde situatie vast te leggen, staat de beheerorganisatie bij het eerste nachtelijke incident met lege handen. Een **As-Built opleverdossier** beschrijft de exacte werkelijkheid in productie en vormt de formele basis voor de overdracht naar beheer.

## Ontwerpprincipes en afwegingen

Een goed As-Built dossier is geen dik, statisch Word-document van 150 pagina's dat na oplevering nooit meer wordt bijgewerkt. Het bestaat uit een **compacte kernbeschrijving** (architectuur, afwijkingen t.o.v. het TO en beheerafspraken) aangevuld met **geautomatiseerde configuratie-exports** (zoals Infrastructure-as-Code, firewallregels, netwerkdiagrammen en CMDB-records) die direct uit de gebouwde omgeving komen.

| Onderdeel As-Built dossier | Wat staat erin | Waarom onmisbaar voor beheer |
| --- | --- | --- |
| Afwijkingenregister (Delta t.o.v. TO) | Elk verschil tussen ontwerp en realisatie inclusief reden en akkoord | Voorkomt verwarring bij audits, troubleshooting en vervolgprojecten |
| Technische inventaris & CMDB | Hostnames, IP's, VLAN's, certificaten, licenties, versies, afhankelijkheden | Basis voor patchmanagement, monitoring en impactanalyse bij changes |
| Configuratie-exports & IaC-verwijzing | Link naar Git-repo of geëxporteerde configs (zonder plaintext geheimen) | Maakt herbouw (disaster recovery) en configuratievergelijking mogelijk |
| Beheer- en herstelrunbooks | Start/stop-volgorde, monitoring-alerts, back-up/restore-stappen, escalatie | Stelt 1e/2e-lijns beheer in staat incidenten zelfstandig op te lossen |
| Toegangs- en geheimenoverzicht | Waar accounts, break-glass en API-keys in de wachtwoordkluis staan | Voorkomt "we hebben geen toegang" tijdens een storing |

## Aanpak en sjabloon

Begin niet pas in de laatste projectweek met het As-Built dossier, maar houd het **Delta-register** en de configuratie-exports al tijdens de bouw bij. Organiseer vóór de formele acceptatie een gezamenlijke **walkthrough-sessie** waarin de projectengineer het dossier en de runbooks doorloopt met het ontvangende beheerteam.

```text safe
Sjabloon Inhoudsopgave As-Built Opleverdossier

1. Management- en overdrachtsgegevens
   - Systeemnaam, versie, eigenaar (Business & IT), opleverdatum, contract/SLA-referentie
2. Architectuur & Netwerk (As-Built)
   - Actueel logisch en fysiek diagram, VLAN/subnet-tabel, firewallmatrix (bron/doel/poort/protocol)
3. Afwijkingenregister t.o.v. Technisch Ontwerp (TO)
   - ID | Onderwerp | Oorspronkelijk TO | As-Built realisatie | Reden | Geaccordeerd door
4. Componenten- en CMDB-overzicht
   - Servers/PaaS-resources, databases, koppelingen, SSL/TLS-certificaten + verloopdata
5. Beveiliging, Back-up en Continuïteit
   - Autorisatiemodel (RBAC), locatie geheimen in vault, back-upbeleid (RPO/RTO), bewezen restore-test
6. Monitoring, Logging en Runbooks
   - Bewaakte metrics & drempelwaarden, SIEM-logkoppeling, top-5 storingsscenario's + herstelstappen
7. Configuratie-exports & Bronverwijzingen
   - Git-tag / commit-hash van IaC-templates, geëxporteerde GPO/Intune/firewall-configs
8. Restpuntenlijst en Formele Ondertekening
   - Openstaande actiepunten met eigenaar/deadline + akkoord Projectleider & Teamleider Beheer
```

## Voorbeeld

Een middelgroot logistiek bedrijf (MKB, 240 medewerkers) heeft met een externe implementatiepartner een nieuw redundant firewall- en SD-WAN-platform uitgerold over het hoofdkantoor en drie distributiecentra. Bij de oplevering levert de partner het As-Built dossier aan de interne systeembeheerders.

```text output
Overzicht Afwijkingenregister in As-Built Dossier (Logistiek MKB - SD-WAN):
ID   | Onderwerp           | Gepland in TO            | As-Built realisatie       | Reden & Akkoord
-----+---------------------+--------------------------+---------------------------+-------------------------------
AFW1 | Mgmt-subnet DC-Oost | 10.40.99.0/24            | 10.40.199.0/24            | Overlap met oud camera-VLAN;
     |                     |                          |                           | akkoord IT-manager 14-10
AFW2 | Failover-timer WAN  | 15 seconden              | 8 seconden                | VoIP-gesprekken braken af in
     |                     |                          |                           | test; geoptimaliseerd in SAT
AFW3 | Syslog-transport    | UDP/514 naar SIEM        | TLS/6514 naar SIEM        | Aangescherpt op verzoek
     |                     |                          |                           | Security Officer

Beheercheck bij overdracht:
- CMDB bijgewerkt met 8 firewalls + serienummers + supportcontracten (verloopdatum 2029).
- Configuratie-export opgeslagen in interne Git-repo (tag v1.0-asbuilt); geheimen in centrale vault.
- Restore-test van firewallconfiguratie op reserve-unit succesvol gedemonstreerd aan beheer.
- Beheerteam tekent voor ontvangst; 2 restpunten (labelen patchkabels DC-Zuid) op restpuntenlijst.
```

## Veelvoorkomende fouten

- **Wachtwoorden, API-keys of privésleutels in het As-Built document zetten**: een opleverdossier in PDF of SharePoint is geen wachtwoordkluis; verwijs altijd uitsluitend naar de naam van het item in de centrale password vault.
- **Het Technisch Ontwerp kopiëren en "As-Built" op het voorblad zetten**: zonder werkelijke controle tegen productie bevat het document verouderde IP-adressen, foutieve firewallregels en verkeerde poortnummers.
- **Geen actuele monitoring- en back-upverificatie opnemen**: een systeem overdragen terwijl de nachtelijke back-up of SIEM-logging nog niet aantoonbaar werkt, leidt vrijwel direct tot blinde vlekken in beheer.
- **Documentatie niet in het eigen beheersysteem (wiki/CMDB) landen**: een losse PDF in een projectmap wordt na drie maanden nooit meer geüpdatet en is bij de eerste grote wijziging al waardeloos.

## Controle achteraf

- Controleer of een beheerder die niet bij het project betrokken was aan de hand van het As-Built dossier zelfstandig kan inloggen (via de vault), de status kan controleren en een geplande herstart kan uitvoeren.
- Verifieer dat alle afwijkingen ten opzichte van het Technisch Ontwerp expliciet zijn vastgelegd en geaccordeerd op security- en architectuurimpact.
- Controleer of alle configuratie-items (CI's), certificaten, licenties en leverancierscontracten met verloopdata in de CMDB en monitoring zijn geregistreerd.
- Laat het As-Built dossier formeel aftekenen door zowel de opleverende partij als de ontvangende beheerorganisatie voordat het project wordt afgesloten.
---
id: ontwerp-nazorg-floorwalking-hypercare-afsluiting
title: Overgang van Hypercare naar regulier beheer ontwerpen
category: ontwerp
subcategory: Beheerprocessen
description: Ontwerpkader voor het inrichten van floorwalking, hypercare-sturing, restpuntenbeheer en meetbare exitcriteria voor een soepele overgang naar regulier beheer.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Beheerprocessen, Governance]
tags: [hypercare, floorwalking, nazorg, service-transition, exitcriteria, restpuntenlijst, regulier-beheer, incidentmanagement, kpi, overdracht]
wp: [P2-K1-W2, B1-K3-W1]
related: [hypercare-periode-na-oplevering, overdracht-project-naar-beheer-service-transition, ontwerp-overdracht-beheer-as-built-dossier, ontwerp-pilotgroep-early-adopters-feedback]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De eerste weken na een grote livegang vormen de kwetsbaarste fase van elk IT-project: eindgebruikers moeten wennen aan nieuwe schermen, kinderziektes komen aan het licht en de reguliere servicedesk heeft nog weinig routine met het nieuwe systeem. Met een goed ontworpen **Hypercare-fase** (inclusief **floorwalking**) vang je deze piek georganiseerd op. Minstens zo belangrijk is het vooraf ontwerpen van de **afsluiting**: op basis van harde exitcriteria en een beheerste restpuntenlijst bepaal je objectief wanneer het projectteam mag afschalen en regulier beheer het volledig overneemt.

## Ontwerpprincipes en afwegingen

Hypercare mag geen eindeloze "verlengde projectfase" worden, maar mag ook niet blind op kalenderdatum stoppen terwijl het systeem nog instabiel is. Daarom ontwerp je Hypercare op basis van drie pijlers: **zichtbare ondersteuning op de werkvloer** (floorwalking voor snelle adoptie en ontlasting van de servicedesk), **korte escalatielijnen** (dagelijkse war-room of stand-up tussen project, leverancier en beheer) en **kwantitatieve exitcriteria** voor de overdracht.

| Aspect | Tijdens Hypercare (typisch 2 - 4 weken) | Na overgang naar Regulier Beheer (BAU) |
| --- | --- | --- |
| Eerstelijns opvang | Servicedesk + floorwalkers op locatie / speciaal kanaal | Uitsluitend reguliere servicedesk via standaard kanalen |
| Escalatielijn | Directe war-room met projectteam en leverancier | Standaard 1e -> 2e -> 3e lijn volgens SLA/OLA |
| Overlegcadans | Dagelijkse hypercare-standup (15 min) + weekrapportage | Wekelijks of maandelijks beheer- en change-overleg |
| Foutafhandeling | Versnelde triage en hotfixes met verkorte CAB-route | Regulier change- en releasemanagementproces |
| Kennisopbouw | Live meelopen en top-10 vragen direct in kennisbank zetten | Regulier kennisbeheer en kwartaalevaluatie |

## Aanpak en sjabloon

Leg de inrichting van floorwalking, ticketlabeling (zodat alle hypercare-meldingen meetbaar zijn) en de exacte exitcriteria al vóór de livegang vast. Spreek af dat bij het niet halen van de criteria de hypercare met vaste blokken van één week wordt verlengd op kosten of capaciteit van het project.

```text safe
Sjabloon Hypercare-exitcriteria en Restpuntenlijst (Service Transition Gate)

1. Kwantitatieve Exitcriteria (alle 5 moeten op GROEN staan):
   [ ] Stabiliteit     : 0 openstaande P1-incidenten; <= 2 openstaande P2-incidenten met workaround
   [ ] Tickettrend     : Dagelijks aantal incidenten 5 werkdagen op rij onder BAU-drempel (< 10/dag)
   [ ] Zelfredzaamheid : >= 80% van de meldingen wordt zonder projectteam door servicedesk opgelost
   [ ] Kennis & Dossier: As-Built dossier getekend + top-15 gebruikersvragen in kennisbank/FAQ
   [ ] Beheeroperatie  : Back-ups, monitoring, patching en eerste maandafsluiting foutloos gedraaid

2. Structuur Restpuntenlijst (overdracht naar regulier beheer / leverancier):
   ID   | Omschrijving restpunt                | Prio | Eigenaar          | Streefdatum | Budget/Bron
   -----+--------------------------------------+------+-------------------+-------------+--------------
   RP01 | Trage export jaaroverzicht (>45 sec) | P2   | Leverancier-dev   | +14 dagen   | Projectbudget
   RP02 | Aanvullen werkinstructie baliemedew. | P3   | Functioneel beheer| +7 dagen    | Regulier BAU

3. Formeel Sluitingsbesluit:
   - Goedkeuring door: Servicemanager Beheer + Business Owner + Projectleider
   - Datum decommissionering hypercare-kanaal en afbouw floorwalking gecommuniceerd aan gebruikers
```

## Voorbeeld

Een regionale ziekenhuisorganisatie zet een nieuw digitaal werkplek- en telefonieplatform live voor 1.400 medewerkers. Voor de eerste twee weken zijn 8 floorwalkers op de verpleegafdelingen en poliklinieken ingeroosterd en is een dagelijkse hypercare-triage om 16:00 uur ingericht. Aan het eind van week 2 toetst de servicemanager de exitcriteria.

```text output
Hypercare Exit-review Week 2 (Regionaal Ziekenhuis):
- Incidentvolume       : Week 1: 184 meldingen -> Week 2: 39 meldingen (doel < 50/week: OK)
- Open P1 / P2         : 0x P1, 3x P2 (doel <= 2 P2: NOG NIET GEHAALD)
  * Oorzaak 3e P2: DECT-handsets op afdeling Radiologie verliezen roaming bij liftkern.
- Zelfredzaamheid SD   : 86% direct opgelost via 18 nieuwe kennisbankartikelen (doel >= 80%: OK)
- As-Built & Back-up   : Afgerond en goedgekeurd (OK)

Besluit Hypercare-stuurgroep:
Geen algehele verlenging nodig: floorwalking op overige afdelingen stopt volgens planning.
Hypercare wordt voor uitsluitend het DECT-roamingprobleem op Radiologie met 1 week verlengd
(gerichte nazorg). Na vervanging van 2 access points op dag 17 zakt open P2 naar 1 en tekent
de servicemanager de definitieve overgang naar regulier beheer (BAU).
```

## Veelvoorkomende fouten

- **Hypercare afsluiten op datum in plaats van op criteria**: het projectteam vertrekt na precies twee weken terwijl de servicedesk nog overspoeld wordt met onopgeloste P2-incidenten.
- **Floorwalkers alles zelf laten oplossen zonder registratie**: gebruikers zijn direct geholpen, maar er worden geen tickets gelogd waardoor structurele fouten onzichtbaar blijven en de kennisbank leeg blijft.
- **Geen duidelijke eigenaar en financiering voor de restpuntenlijst**: openstaande punten blijven na projectsluiting maanden liggen omdat projectbudget is gesloten en regulier beheer geen capaciteit of opdracht heeft.
- **Projectteam en beheer naast elkaar laten werken in plaats van samen**: als projectengineers tijdens hypercare alle tickets zelf afhandelen zonder beheerders mee te nemen, heeft het beheerteam op de laatste dag nog steeds geen ervaring opgedaan.

## Controle achteraf

- Controleer of alle meldingen die tijdens floorwalking zijn opgelost alsnog (desnoods gegroepeerd) zijn geregistreerd om terugkerende patronen en kennishiaten bloot te leggen.
- Verifieer dat voor elk item op de restpuntenlijst een concrete naam, opleverdatum en budgetbron (project vs. regulier beheer) is vastgelegd.
- Communiceer het einde van de hypercare helder naar de hele organisatie, inclusief de reguliere route voor vragen en meldingen vanaf dat moment.
- Plan 4 tot 6 weken na de overgang naar regulier beheer een korte nazorgevaluatie (Post-Implementation Review) om te controleren of de beheerbelasting en restpunten daadwerkelijk op koers liggen.
