---
id: ontwerp-dora-verordening-financiele-sector
title: DORA vertalen naar ICT-risico- en leveranciersbeheer
category: ontwerp
subcategory: Governance en advies
description: Praktische aanpak om de vijf pijlers van de Europese DORA-verordening te vertalen naar ICT-risicobeheer, incidentmeldingen, weerbaarheidstesten en leveranciersgovernance.
kind: reference
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, Governance, Security]
tags: [dora, ict-risicobeheer, leveranciersbeheer, continuiteit, tlpt, incidentmelding, financiele-sector, compliance, exitstrategie]
wp: [P2-K1-W1, P2-K2-W1]
related: [ontwerp-ketenafhankelijkheden-derden-risico, ontwerp-risk-register-mitigatie-rest-risico, ontwerp-soc2-iso27001-verklaring-leverancier, ontwerp-business-risk-appetite-acceptatie]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De Digital Operational Resilience Act (DORA) verplicht Europese financiële instellingen én hun kritieke ICT-dienstverleners om aantoonbaar digitaal operationeel weerbaar te zijn. Dit artikel helpt IT-architecten en beheerders om de juridische DORA-verplichtingen direct te vertalen naar concrete ontwerpkeuzes voor risicobeheer, incidentregistratie, ketenafhankelijkheden en hersteltesten.

## De vijf DORA-pijlers en technische vertaling

DORA verschuift de focus van papieren beleid naar aantoonbare operationele weerbaarheid. Waar traditionele normen vaak volstaan met een jaarlijkse risicoanalyse, eist DORA aantoonbare beheersing van de volledige ICT-keten inclusief cloud- en SaaS-leveranciers, strakke meldtermijnen bij grote incidenten en periodieke testen van herstelscenario's.

| DORA-pijler | Wettelijke kernverplichting | Technische ontwerpvertaling |
| --- | --- | --- |
| ICT-risicobeheer | Integraal raamwerk met duidelijke verantwoordelijkheid van het bestuur | Actuele CMDB met koppeling naar bedrijfsprocessen, RTO/RPO en risicoregister |
| ICT-incidentbeheer | Classificatie en gefaseerde melding van ernstige incidenten aan toezichthouder | SIEM/SOAR-playbook met drempelwaarden voor impact, klantbereik en dataverlies |
| Weerbaarheidstesten | Periodieke kwetsbaarheidsscans, DR-testen en voor grote partijen TLPT | Geautomatiseerde failover-testen, pentests en red-teaming op productiesystemen |
| ICT-derdenrisico | Register of Information (RoI), concentratierisico-analyse en exitplannen | Volledig ketenoverzicht inclusief vierde partijen (sub-verwerkers) en migratiescenario's |
| Informatiedeling | Vrijwillige uitwisseling van cyberdreigingsinformatie binnen de sector | Gestandaardiseerde CTI-feeds (bijv. STIX/TAXII) gekoppeld aan detectieregels |

## Aanpak en sjabloon

Begin niet met losse documenten, maar richt eerst de mapping tussen kritieke of belangrijke functies (CIF) en onderliggende ICT-assets en leveranciers in. Bepaal daarna per kritieke leverancier het concentratierisico en werk een uitvoerbaar exitplan uit dat niet alleen op papier bestaat, maar ook technisch getest kan worden (bijvoorbeeld data-export, DNS-omzetting en alternatieve hosting).

```text safe
DORA Ontwerp- en Implementatiesjabloon (Register of Information & Weerbaarheid)
1. Kritieke of belangrijke functie (CIF):
   - Functienaam & proceseigenaar : <naam bedrijfsfunctie + eigenaar>
   - Maximaal toelaatbare uitval  : RTO <uren> / RPO <minuten>
2. Ondersteunende ICT-keten:
   - Primair systeem / applicatie : <CMDB-ID + omgeving>
   - Primaire ICT-leverancier     : <naam + LEI-code + contracttype>
   - Sub-leveranciers (4th party) : <cloudregio / datacenter / betaalverwerker>
3. Incidentclassificatie (DORA-drempels):
   - Initiële melding             : binnen 4 uur na classificatie (max. 24 uur na detectie)
   - Tussentijds rapport          : binnen 72 uur
   - Eindrapport + root cause     : binnen 1 maand
4. Exit- en vervangingsplan:
   - Exit-triggers                : faillissement, langdurige SLA-schending, toezichthouder-eis
   - Technische migratie-aanpak   : data-exportformaat, escrow, alternatieve leverancier
   - Testfrequentie               : jaarlijkse tabletop-oefening + technische hersteltest
```

## Voorbeeld

Een Nederlandse vermogensbeheerder met 85 medewerkers en een SaaS-portefeuillebeheersysteem brengt zijn DORA-compliance in kaart voor een audit door de AFM. De architect koppelt de kernfunctie "Orderuitvoering en klantrapportage" aan de SaaS-leverancier en de onderliggende Europese cloudregio, en stelt concrete detectie- en exitregels op.

```text output
DORA-ketenkaart: Orderuitvoering en klantrapportage (CIF-01)
- Proceseigenaar           : Directeur Operatie
- RTO / RPO                : 4 uur / 15 minuten
- Primaire leverancier     : FinPort SaaS B.V. (kritieke ICT-derde)
- Onderliggende 4th party  : Hyperscaler EU-West (primair) + EU-Central (DR)
- Concentratierisico       : Hoog (100% orderverwerking bij één SaaS-partij)

Beheersmaatregelen & testen:
- Incidentplaybook         : Automatische P1-escalatie bij >10% falende orders of >30 min uitval
- Contractaanvulling       : DORA-addendum met auditrecht, 24/7 incidentmelding en exit-assistentie
- Technische exitvoorbereiding: Dagelijkse geautomatiseerde export van portefeuilleposities (CSV/XML)
                             naar eigen onafhankelijke S3-opslag met kwartaalcontrole op leesbaarheid
- Laatste hersteltest      : Failover-oefening uitgevoerd (behaalde RTO: 2 uur 40 minuten)
```

## Veelvoorkomende fouten

- **Alleen focussen op eigen servers en SaaS-leveranciers vergeten**: onder DORA blijft de financiële instelling volledig eindverantwoordelijk voor uitbestede clouddiensten en hun sub-verwerkers.
- **Een papieren exitplan zonder data-exporttest**: als een leverancier failliet gaat of een contract stopt, blijkt een propriëtair databaseformaat vaak niet bruikbaar zonder vooraf geteste exportpipeline.
- **Te trage incidentclassificatie**: omdat de initiële meldklok al begint te lopen bij classificatie als ernstig incident, leidt onduidelijkheid tussen SOC en compliance-afdeling snel tot te late meldingen.
- **Geen koppeling tussen CMDB en bedrijfsfuncties**: zonder inzicht in welke server of API welke kritieke financiële dienst ondersteunt, is het Register of Information niet actueel te houden.

## Controle achteraf

- Controleer of elke kritieke of belangrijke functie in het Register of Information volledig is gekoppeld aan ICT-leveranciers, sub-verwerkers en contractuele DORA-clausules.
- Verifieer of het incidentresponse-team de DORA-classificatiecriteria en meldtermijnen (4 uur / 72 uur / 1 maand) aantoonbaar heeft geoefend.
- Controleer of de meest recente DR-test en data-exporttest zijn gedocumenteerd met gemeten RTO/RPO en openstaande verbeterpunten.
- Bevestig dat het bestuur formeel kennis heeft genomen van het concentratierisico en de jaarlijkse testresultaten.
---
id: ontwerp-nen7510-informatiebeveiliging-zorg
title: NEN 7510 en NEN 7513 vertalen naar zorginfrastructuur
category: ontwerp
subcategory: Securityarchitectuur
description: Ontwerprichtlijn om NEN 7510-informatiebeveiliging en NEN 7513-logging rondom patiëntgegevens technisch te borgen in zorgnetwerken en ECD/EPD-omgevingen.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Security, Logging]
tags: [nen7510, nen7513, zorg, epd, ecd, logging, toegangscontrole, siem, patiëntgegevens, compliance]
wp: [P2-K1-W1, B1-K2-W1]
related: [iso27001-bio-informatiebeveiliging-basis-ontwerp, ontwerp-privacy-dataminimalisatie-logging-retentie, ontwerp-audit-readiness-bewijsstukken-dossier, ontwerp-bewaartermijnen-automatische-verwijdering]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Zorginstellingen in Nederland zijn wettelijk verplicht te voldoen aan NEN 7510 (informatiebeveiliging in de zorg) en NEN 7513 (logging van toegang tot patiëntdossiers). Dit artikel vertaalt deze zorgspecifieke normen naar een robuust technisch ontwerp voor netwerksegmentatie, identiteitsbeheer, onweerlegbare auditlogging en gecontroleerde noodtoegang.

## Kernvereisten van NEN 7510 en NEN 7513

NEN 7510 bouwt voort op ISO 27001/27002 maar voegt zorgspecifieke eisen toe rondom beschikbaarheid van medische zorg, patiëntveiligheid en uitwisseling van gezondheidsgegevens. NEN 7513 stelt daarnaast strikte eisen aan het vastleggen van elke actie op een elektronisch patiëntendossier (EPD/ECD), zodat achteraf altijd aantoonbaar is wie wanneer en met welk doel een dossier heeft ingezien of gewijzigd.

| Normonderdeel | Zorgspecifieke eis | Technische ontwerpmaatregel |
| --- | --- | --- |
| NEN 7510 - Toegang | Alleen behandelrelatie geeft toegang tot patiëntgegevens | RBAC/ABAC gekoppeld aan HR- en roosterinformatie plus MFA (minimaal 2 factoren) |
| NEN 7510 - Medische apparatuur | Kwetsbare medische IoT-apparaten mogen kernnetwerk niet bedreigen | Strikte VLAN-segmentatie, NAC (802.1X) en stateful firewalling zonder direct internet |
| NEN 7513 - Auditlogging | Elke raadpleging, wijziging en export van dossiers vastleggen | Centrale WORM/immutable logopslag met NTP-tijdsynchronisatie en integriteitscheck |
| NEN 7513 - Noodtoegang | Break-the-glass toegang in levensbedreigende situaties | Verplichte motivatie-invoer bij noodtoegang + directe alert naar FG/CISO voor review |

## Aanpak en sjabloon

Richt de infrastructuur in vanuit het principe dat patiëntgegevens altijd geïsoleerd staan van reguliere kantoor- en gastnetwerken en dat loggegevens nooit door applicatie- of systeembeheerders zelf gewijzigd kunnen worden. Leg in het ontwerp precies vast welke logvelden NEN 7513 vereist en hoe lang deze bewaard blijven (standaard minimaal 5 jaar voor patiëntinzage-logging).

```yaml safe
# NEN 7513 Logspecificatie & Infrastructuurontwerp (sjabloon)
nen7513_logging_ontwerp:
  tijdsynchronisatie:
    protocol: NTPv4 met authenticatie (interne stratum-1/2 bron)
    max_afwijking: "< 1 seconde over alle applicatie- en logservers"
  verplichte_logvelden:
    - timestamp_utc          # Exact tijdstip van de actie (ISO 8601)
    - actor_id               # Unieke gebruikers-ID (geen gedeelde accounts)
    - actor_rol              # Functie/rol op het moment van toegang
    - patient_id             # Unieke patiëntidentificatie (intern ID, geen BSN in losse alerts)
    - actie_type             # READ, CREATE, UPDATE, DELETE, EXPORT, PRINT
    - aanleiding             # Reguliere behandelrelatie of break-the-glass motivatie
    - bron_systeem           # Applicatienaam, module en bron-IP/werkplek
  opslag_en_integriteit:
    retentie: "Minimaal 5 jaar (conform NEN 7513)"
    bescherming: "Write-Once-Read-Many (WORM) + cryptografische hash-keten"
    scheiding_van_taken: "Systeembeheerder EPD heeft geen schrijf-/verwijderrechten op logkluis"
  controle_en_monitoring:
    break_the_glass_review: "100% nacontrole binnen 5 werkdagen door Functionaris Gegevensbescherming"
    steekproef_regulier: "Maandelijkse controle op afwijkend inzagengedrag (bijv. VIP/collega-dossiers)"
```

## Voorbeeld

Een regionale thuiszorg- en verpleeghuisorganisatie met 650 medewerkers moderniseert haar netwerk en koppelt het cloud-ECD aan een centrale SIEM-omgeving voor de NEN 7510-hercertificering. De architect ontwerpt een gescheiden netwerk- en logarchitectuur die zowel reguliere zorgverlening als noodsituaties dekt.

```text output
Zorginfrastructuurontwerp: Stichting ZorgNet Midden
1. Netwerksegmentatie:
   - VLAN 10 (Zorgwerkplekken)   : Intune-beheerde laptops/tablets met FIDO2/MFA
   - VLAN 20 (Medische domotica) : Alarmering & slimme sensoren, geen internet, alleen naar gateway
   - VLAN 90 (Gast-WiFi)         : Volledig geïsoleerde internetuitgang, client isolation actief

2. NEN 7513 Logging-keten:
   - ECD-leverancier stuurt audit-events via TLS 1.3 (syslog/API) naar eigen SIEM-collector
   - Dagelijkse verzegeling (SHA-256 hash) en archivering naar immutable object storage (5 jaar retentie)
   - Automatische melding bij >25 dossierinzages per uur buiten geplande diensttijden

3. Resultaat voor patiëntinzage:
   - Bij een inzageverzoek van een cliënt genereert de FG binnen 10 minuten een leesbaar
     overzicht van alle betrokken medewerkers, tijdstippen en eventuele noodtoegangsmotivaties.
```

## Veelvoorkomende fouten

- **Gedeelde werkplek- of balieaccounts gebruiken**: hiermee is niet meer herleidbaar welke individuele medewerker een patiëntdossier heeft geopend, wat een directe non-conformiteit op NEN 7513 oplevert.
- **Alleen applicatielogging aanzetten zonder centrale opslag**: als logs lokaal op de applicatieserver blijven staan of na 30 dagen overschreven worden, vervalt de wettelijke bewijswaarde.
- **Medische apparatuur in het reguliere kantoor-VLAN plaatsen**: verouderde besturingssystemen op medische apparaten vormen zonder netwerkisolatie een direct risico voor het hele zorgnetwerk.
- **Break-the-glass zonder nacontrole inrichten**: noodtoegang aanbieden zonder verplichte reden en zonder periodieke audit door de FG maakt misbruik onzichtbaar.

## Controle achteraf

- Controleer of elke medewerker een uniek account met MFA gebruikt en of gedeelde accounts technisch geblokkeerd zijn op het EPD/ECD.
- Verifieer met een testactie (inclusief noodtoegang) of alle verplichte NEN 7513-velden binnen enkele minuten ongewijzigd in de centrale logkluis verschijnen.
- Controleer of de logretentie aantoonbaar op minimaal 5 jaar staat en of beheerders van het bronsysteem geen logs kunnen verwijderen.
- Toets of medische apparatuur en gastnetwerken via firewallregels volledig zijn afgeschermd van de zorgapplicaties.
---
id: ontwerp-verwerkersregister-datastroomkaart
title: Verwerkingsregister en datastroomkaart opzetten voor AVG
category: ontwerp
subcategory: Documentatie
description: Methode om het wettelijk verplichte AVG-verwerkingsregister technisch te onderbouwen met een actuele datastroomkaart (data lineage) van bron tot archief.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Privacy, Data]
tags: [avg, verwerkingsregister, datastroomkaart, data-lineage, privacy, verwerker, subverwerker, doorgifte, compliance]
wp: [P2-K1-W1, B1-K3-W1]
related: [avg-gdpr-privacy-voor-it-beheer, dpia-gegevensbeschermingseffectbeoordeling-it, data-classificatie-retentieplan, ontwerp-privacy-verzoeken-inzage-vergetelheid]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Artikel 30 van de AVG verplicht organisaties om een actueel register van verwerkingsactiviteiten bij te houden. In de praktijk blijft dit register vaak een statisch spreadsheet dat niet aansluit op de werkelijke IT-systemen. Door het verwerkingsregister direct te koppelen aan een technische datastroomkaart (data lineage) ontstaat een levend ontwerpdocument dat zowel juristen als architecten en beheerders gebruiken.

## Koppeling tussen juridisch register en technische datastroom

Een verwerkingsregister beschrijft *waarom* en *op welke grondslag* persoonsgegevens worden verwerkt. Een datastroomkaart laat zien *waar* die gegevens technisch binnenkomen, door welke API's, queues en databases ze stromen, welke externe verwerkers ze ontvangen en waar back-ups of exports belanden. Pas door beide lagen te verbinden kun je datalekken snel inperken en AVG-verzoeken volledig uitvoeren.

| Onderdeel | Juridische laag (AVG art. 30) | Technische laag (Datastroomkaart) |
| --- | --- | --- |
| Doel en grondslag | Bijv. uitvoering arbeidsovereenkomst of wettelijke plicht | Koppeling aan specifieke applicatiemodule en dataset-ID |
| Categorieën gegevens | NAW, BSN, salarisgegevens, bijzondere persoonsgegevens | Databasetabellen, JSON-velden, bestandsopslag en classificatielabel |
| Ontvangers & doorgifte | Verwerkers, externe partijen, doorgifte buiten EER | API-endpoints, SFTP-koppelingen, SaaS-regio's en verwerkersovereenkomsten |
| Bewaartermijn & beveiliging | Wettelijke retentie en passende maatregelen | Retentiebeleid per tabel/bucket, encryptie in transit en at rest |

## Aanpak en sjabloon

Inventariseer eerst per bedrijfsproces de hoofdverwerking (bijvoorbeeld "Klantacceptatie" of "Salarisadministratie") en volg vervolgens de data fysiek door het applicatielandschap. Vergeet daarbij niet de "schaduwstromen" zoals BI-datawarehouses, logging, testomgevingen, e-mailbijlagen en handmatige CSV-exports.

```yaml safe
# Gekoppeld sjabloon: Verwerkingsregister + Datastroomkaart
verwerking_id: VERW-2026-014
naam_verwerking: "Online klantregistratie en facturatie"
verwerkingsverantwoordelijke: "Organisatie B.V."
proceseigenaar: "Manager Klantadministratie"
grondslag_avg: "Uitvoering overeenkomst (art. 6 lid 1 sub b)"
persoonsgegevens:
  regulier: [naam, adres, e-mailadres, telefoonnummer, iban]
  bijzonder: []
datastroom:
  invoer:
    - bron: "Klantportaal (HTTPS/TLS 1.3)"
      doel: "CRM-database (PostgreSQL, regio EU-West)"
  verwerking_en_koppelingen:
    - van: "CRM-database"
      naar: "ERP-facturatiesysteem via REST API (OAuth2)"
    - van: "ERP-facturatiesysteem"
      naar: "Boekhoudpakket SaaS (Verwerker: BoekCloud NL, regio NL)"
  afgeleide_opslag:
    - locatie: "BI-datawarehouse (gepseudonimiseerd op klantnummer)"
    - locatie: "Dagelijkse encrypted back-up (retentie 30 dagen, regio EU-Central)"
doorgifte_buiten_eer: "Nee (contractueel vastgelegd op EU-regio's)"
bewaartermijn: "7 jaar na laatste factuur (fiscale bewaarplicht)"
verwerkersovereenkomst_id: "DPA-2025-008"
dpia_vereist: false
```

## Voorbeeld

Een middelgrote onderwijsinstelling brengt voor een interne privacy-audit de verwerking "Studentinschrijving" in kaart. Tijdens het opstellen van de datastroomkaart ontdekt de architect dat inschrijfgegevens naast het studentinformatiesysteem ook onbedoeld via een nachtelijke batch in een onbeveiligde rapportagemap op een fileserver terechtkwamen.

```text output
Datastroom-overzicht: Studentinschrijving (VERW-OND-03)
[Studielink API] --(TLS 1.3)--> [SIS-applicatie (EU-NL)]
                                    |--(API)--> [LMS / Leeromgeving (EU-West)]
                                    |--(SFTP)-> [Incassopartner (NL, DPA actief)]
                                    |--(SQL)--> [BI-rapportage (alleen geaggregeerd)]
                                    `--[GEVONDEN LEK] Nachtelijke CSV naar \\filesrv\export\

Herstelactie uit datastroomanalyse:
- Nachtelijke CSV-export uitgefaseerd en vervangen door rolgebaseerde BI-view
- Verwerkersovereenkomst met LMS uitgebreid met actuele sub-verwerkerslijst
- Retentieregel (2 jaar na uitschrijving) vastgelegd in zowel SIS als LMS
```

## Veelvoorkomende fouten

- **Het register alleen door juristen laten invullen**: zonder input van architecten en beheerders ontbreken API-koppelingen, logbestanden, back-ups en externe SaaS-regio's.
- **Shadow IT en handmatige exports negeren**: een losse Excel-export of een niet-goedgekeurde SaaS-tool vormt vaak het grootste datalekrisico.
- **Geen veranderingstrigger in het wijzigingsproces**: als nieuwe koppelingen of SaaS-pakketten niet via een change- of architectuurpoort het register bijwerken, is het overzicht binnen een half jaar verouderd.
- **Doorgifte buiten de EER over het hoofd zien**: ook wanneer primaire data in Europa staat, kan een supportdesk buiten de EER (bijv. in de VS of India) juridisch gelden als doorgifte.

## Controle achteraf

- Controleer of elke actieve koppeling (API, SFTP, database-sync) met persoonsgegevens terug te vinden is in zowel de datastroomkaart als het verwerkingsregister.
- Verifieer of voor elke externe partij in de datastroom een geldige verwerkersovereenkomst (DPA) en gecontroleerde opslagregio zijn vastgelegd.
- Controleer of het bijwerken van het verwerkingsregister een verplicht onderdeel is van het CAB/wijzigingsproces en projectstartarchitecturen (PSA).
- Voer jaarlijks een steekproef uit op één kernproces door de data fysiek van invoer tot back-up na te lopen.
---
id: ontwerp-privacy-verzoeken-inzage-vergetelheid
title: Technische architectuur voor AVG-rechten van betrokkenen
category: ontwerp
subcategory: Architectuur
description: Ontwerppatroon voor het gestructureerd, veilig en binnen de wettelijke termijn uitvoeren van AVG-verzoeken zoals inzage, dataportabiliteit en recht op vergetelheid.
kind: reference
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, Privacy, API]
tags: [avg, dsar, inzageverzoek, recht-op-vergetelheid, dataportabiliteit, crypto-shredding, pseudonimisering, privacy-by-design]
wp: [P2-K1-W1, P2-K2-W1]
related: [ontwerp-verwerkersregister-datastroomkaart, ontwerp-bewaartermijnen-automatische-verwijdering, avg-gdpr-privacy-voor-it-beheer, ontwerp-privacy-dataminimalisatie-logging-retentie]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Onder de AVG hebben betrokkenen recht op inzage, rectificatie, dataportabiliteit en verwijdering van hun persoonsgegevens (Data Subject Access Requests, DSAR), standaard binnen één maand. Zonder vooraf ontworpen technische architectuur leidt elk verzoek tot foutgevoelig handwerk in tientallen databases en het risico dat gegevens na een back-upherstel toch weer terugkomen.

## Patronen voor inzage, export en verwijdering

Een schaalbare DSAR-architectuur scheidt de *orkestratie* (het verzoek, de identiteitscontrole en de statusbewaking) van de *uitvoering* in bronsystemen. Voor verwijdering is het cruciaal om onderscheid te maken tussen gegevens die weg moeten en gegevens waarop een wettelijke bewaarplicht rust (zoals facturen).

| AVG-recht | Technische uitdaging | Aanbevolen ontwerppatroon |
| --- | --- | --- |
| Recht op inzage (art. 15) | Gegevens verspreid over CRM, tickets, e-mail en SaaS | Centrale DSAR-orkestrator die via gestandaardiseerde read-API's of exporttaken data verzamelt |
| Dataportabiliteit (art. 20) | Machineleesbaar en gestructureerd formaat vereist | Export in JSON of CSV met duidelijk schema, versleuteld aangeboden via beveiligd portaal |
| Recht op vergetelheid (art. 17) | Referentiële integriteit en onveranderbare back-ups | Anonimisering van verplichte historie + verwijderlijst (suppression list) voor back-upherstel |
| Rectificatie (art. 16) | Consistente doorvoer naar gekoppelde systemen | Master Data Management (MDM) met event-driven synchronisatie naar afnemers |

## Aanpak en sjabloon

Richt een centraal verzoekproces in met een unieke verzoek-ID en een vaste checklist voor identiteitsverificatie (zodat je geen gegevens verstrekt aan een onbevoegde). Ontwerp verwijdering bij voorkeur met *crypto-shredding* (per gebruiker of record een eigen encryptiesleutel vernietigen) of gecontroleerde anonimisering waarbij sleutelvelden (naam, e-mail, telefoon, adres) worden overschreven terwijl geaggregeerde boekhoudtotalen intact blijven.

```text safe
DSAR-orkestratieflow (ontwerpsjabloon voor AVG-verzoeken)
1. Intake & verificatie (Dag 0-3):
   - Registreer verzoek in DSAR-portaal met unieke zaak-ID en deadline (+30 kalenderdagen)
   - Verifieer identiteit van aanvrager (bijv. ingelogde MFA-sessie of veilige ID-check)
   - Beoordeel juridische uitzonderingen (fiscale bewaarplicht, lopende claims)
2. Technische verzameling / uitvoering (Dag 4-20):
   - Raadpleeg datastroomkaart voor alle betrokken bronsystemen en verwerkers
   - Voer per systeem gestandaardiseerde API-call of ticket-actie uit:
     * Inzage/Export : genereer machineleesbaar pakket (JSON/PDF), filter gegevens van derden
     * Verwijdering  : verwijder profiel, anonimiseer historische orders, stuur webhook naar SaaS
3. Back-upbescherming (bij verwijdering):
   - Plaats gehashte klant-ID op een aparte "Re-delete / Suppression List"
   - Bij een toekomstige back-up restore past het herstelscript deze lijst automatisch opnieuw toe
4. Levering & bewijsvoering (Dag 21-28):
   - Lever export via tijdelijke, MFA-beveiligde downloadlink (geldig 7 dagen)
   - Bewaar alleen minimale audittrail (zaak-ID, datum, type actie, uitvoerder; geen kopie van persoonsdata)
```

## Voorbeeld

Een Nederlandse webwinkel met 120.000 actieve klanten ontvangt een verzoek tot verwijdering van een oud-klant die acht maanden geleden nog een bestelling heeft geplaatst. De architect heeft een event-driven DSAR-workflow ingericht die zowel de AVG als de fiscale bewaarplicht respecteert.

```text output
Uitvoering DSAR-verzoek: DSAR-2026-0419 (Recht op vergetelheid)
- Klant-ID                 : CUST-88412 (identiteit geverifieerd via ingelogd account)
- CRM & Nieuwsbrief (SaaS) : Profiel, voorkeuren en marketinghistorie volledig verwijderd
- Support-ticketsysteem    : Ticketinhoud en bijlagen verwijderd; geanonimiseerde teller behouden
- ERP / Facturatie         : Orderregels en factuurbedrag behouden (7 jaar fiscale plicht),
                             maar klantaccount losgekoppeld en niet meer actief voor marketing
- Back-up suppression list : SHA-256 hash van CUST-88412 toegevoegd aan restore-playbook
- Doorlooptijd             : 6 werkdagen (ruim binnen wettelijke termijn van 1 maand)
- Bevestiging aan klant    : Verzonden met uitleg welke data is gewist en welke fiscaal bewaard blijft
```

## Veelvoorkomende fouten

- **Gegevens zonder identiteitscontrole opsturen**: een aanvaller die zich voordoet als een klant kan via een inzageverzoek een compleet profiel buitmaken (social engineering datalek).
- **Verwijderde gebruikers terugzetten bij een back-upherstel**: zonder suppression list of crypto-shredding komen eerder gewiste personen na een calamiteitenherstel ongemerkt weer terug in productie.
- **Persoonsgegevens van derden meeleveren in een inzage-export**: bijvoorbeeld namen van andere klanten of interne opmerkingen van medewerkers die niet tot de betrokkene behoren.
- **Alleen de hoofddatabase opschonen en SaaS-koppelingen vergeten**: marketingtools, analytics-platformen en supportportalen bevatten vaak volledige kopieën van klantgegevens.

## Controle achteraf

- Test minimaal één keer per jaar end-to-end een gesimuleerd inzage- en verwijderverzoek over alle gekoppelde systemen uit de datastroomkaart.
- Controleer of de verwijderactie niet leidt tot kapotte foreign keys of falende financiële rapportages.
- Verifieer of het disaster-recovery-script de suppression list automatisch toepast na een back-upherstel.
- Controleer of het DSAR-auditlog zelf geen overbodige persoonsgegevens van het afgehandelde verzoek bewaart.
---
id: ontwerp-bewaartermijnen-automatische-verwijdering
title: Bewaartermijnen technisch afdwingen met automatische opschoning
category: ontwerp
subcategory: Beheerprocessen
description: Ontwerpaanpak om wettelijke en zakelijke bewaartermijnen te vertalen naar lifecycle-beleid, automatische verwijdering en legal hold in opslag- en databasesystemen.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Data, Privacy]
tags: [bewaartermijnen, retentie, lifecycle, verwijdering, legal-hold, avg, archivering, opschoning, dataminimalisatie]
wp: [P2-K1-W1, B1-K2-W2]
related: [data-classificatie-retentieplan, ontwerp-privacy-dataminimalisatie-logging-retentie, ontwerp-privacy-verzoeken-inzage-vergetelheid, ontwerp-fysieke-archivering-elektronische-handtekening]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Het langer bewaren van gegevens dan noodzakelijk is in strijd met de AVG (opslagbeperking), vergroot de impact van een datalek en drijft opslagkosten op. Tegelijkertijd leidt te vroeg verwijderen tot schending van fiscale, medische of bestuursrechtelijke bewaarplichten. Dit artikel beschrijft hoe je bewaartermijnen niet alleen op papier vastlegt, maar technisch en automatisch afdwingt.

## Retentiematrix en uitzonderingen (Legal Hold)

Elke datacategorie heeft een eigen trigger (het moment waarop de klok begint te lopen), een minimumtermijn (wettelijke bewaarplicht) en een maximumtermijn (AVG-opslagbeperking). Daarnaast moet elk opschoonontwerp een *Legal Hold*-mechanisme bevatten: een tijdelijke blokkade op automatische verwijdering zodra een juridisch geschil, fraudeonderzoek of audit loopt.

| Datacategorie | Startmoment (trigger) | Richtlijn bewaartermijn | Technische opschoonmethode |
| --- | --- | --- | --- |
| Sollicitatiegegevens | Einde sollicitatieprocedure | 4 weken (of 1 jaar met toestemming) | Geautomatiseerde purge-job op HR-systeem + mailboxregel |
| Fiscale facturen & grootboek | Einde boekjaar | 7 jaar (Nederlandse fiscale plicht) | Immutable archieftier + automatische vernietiging na 7 jaar |
| Beveiligings- en toegangslogs | Aanmaakdatum logregel | 6 tot 12 maanden (of 5 jaar bij NEN 7513) | SIEM Index Lifecycle Management (hot -> cold -> delete) |
| Inactieve klantaccounts | Laatste activiteit of contracteinde | 2 jaar (tenzij wettelijke uitzondering) | Soft-delete (30 dagen) gevolgd door definitieve anonimisering |

## Aanpak en sjabloon

Bouw automatische verwijdering altijd op in drie fasen: classificatie (elk object of record krijgt een retentielabel), soft-delete of quarantaine (een veiligheidsmarge waarin fouten nog herstelbaar zijn) en definitieve vernietiging met een vernietigingslog (zonder de verwijderde data zelf op te slaan).

```yaml safe
# Technisch Retentie- en Opschoonbeleid (Lifecycle-sjabloon)
retentiebeleid:
  - beleid_id: RET-SOL-01
    categorie: "Sollicitatiegegevens afgewezen kandidaten"
    trigger_veld: "procedure_gesloten_datum"
    retentie_dagen: 28
    uitzondering_veld: "toestemming_bewaren_1jaar"
    actie_na_verloop: "hard_delete"
    legal_hold_check: true
    doelsystemen: [ATS-database, Documentopslag-CVs, Recruitment-mailbox]

  - beleid_id: RET-LOG-02
    categorie: "Firewall en authenticatielogs"
    trigger_veld: "event_timestamp"
    hot_storage_dagen: 30
    cold_storage_dagen: 335
    totale_retentie_dagen: 365
    actie_na_verloop: "index_drop"
    legal_hold_check: false

  - beleid_id: RET-FIN-03
    categorie: "Verkoopfacturen en betaalbewijzen"
    trigger_veld: "boekjaar_einddatum"
    retentie_jaren: 7
    opslagbescherming: "WORM / Retention Lock"
    actie_na_verloop: "gecontroleerde_vernietiging_met_bewijs"
    legal_hold_check: true
```

## Voorbeeld

Een Nederlandse gemeente richt automatisch retentiebeheer in voor haar zaaksysteem en documentmanagementsysteem (DMS) om zowel aan de Archiefwet als aan de AVG te voldoen. De architect koppelt zaaktyperingen aan vaste vernietigingstermijnen en bouwt een controleworkflow in voordat definitieve vernietiging plaatsvindt.

```text output
Maandelijkse retentie-run: Zaaksysteem & DMS (run-2026-11)
- Gecontroleerde dossiers            : 18.420
- Vervallen conform selectielijst    :    614 dossiers
- Geblokkeerd door Legal Hold        :      7 dossiers (lopend bezwaar/beroep)
- Verplaatst naar quarantaine (30d)  :    607 dossiers
- Definitief vernietigd uit vorige run:   532 dossiers

Gegenereerd vernietigingsbewijs:
- Batch-ID      : VERN-2026-11-01
- Goedgekeurd   : Recordmanager + proceseigenaar
- Bewijsinhoud  : Alleen zaaknummers, zaaktype, wettelijke grondslag en datum vernietiging
- Opslagwinst   : 41,8 GB vrijgemaakt in primaire database en documentkluis
```

## Veelvoorkomende fouten

- **Alleen op aanmaakdatum verwijderen in plaats van op de juiste trigger**: een lopend contract van 10 jaar oud mag niet automatisch na 7 jaar worden gewist; de klok start pas na beëindiging van het contract of het boekjaar.
- **Geen quarantaine- of dry-run-fase gebruiken**: een verkeerd ingestelde filterregel in een opschoonscript kan ongemerkt actieve productiedata vernietigen.
- **Ongestructureerde opslag vergeten**: de database wordt netjes opgeschoond, maar PDF-exports, bijlagen in SharePoint/Teams en oude mailboxen blijven jarenlang staan.
- **Geen Legal Hold inbouwen**: als bewijsmateriaal tijdens een juridisch conflict automatisch wordt gewist, kan dat ernstige juridische gevolgen hebben.

## Controle achteraf

- Draai elk nieuw opschoonbeleid eerst in *dry-run*-modus en laat de proceseigenaar de lijst met te verwijderen records controleren.
- Controleer via monitoring of de geplande opschoonjobs daadwerkelijk slagen en alerts genereren bij foutmeldingen.
- Test het Legal Hold-mechanisme met een proefdossier om te bewijzen dat de opschoonjob dit dossier overslaat.
- Verifieer of er een bondig vernietigingsregister wordt bijgehouden waarmee bij audits aantoonbaar is dat data tijdig is verwijderd.
---
id: ontwerp-soc2-iso27001-verklaring-leverancier
title: Assurance-rapporten van cloudleveranciers beoordelen
category: ontwerp
subcategory: Cloudontwerp
description: Praktische beoordelingsmethode om ISO 27001-certificaten, SOC 2 Type II-rapporten en ISAE 3402-verklaringen van cloud- en SaaS-leveranciers inhoudelijk te toetsen.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Cloud, Governance]
tags: [soc2, iso27001, isae3402, assurance, leveranciersbeoordeling, cloud, cuec, scope, audit, compliance]
wp: [P2-K1-W1, P2-K2-W1]
related: [ontwerp-ketenafhankelijkheden-derden-risico, ontwerp-audit-readiness-bewijsstukken-dossier, ontwerp-dora-verordening-financiele-sector, iso27001-bio-informatiebeveiliging-basis-ontwerp]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Cloud- en SaaS-leveranciers schermen vaak met logo's van ISO 27001 of SOC 2, maar een certificaat op de website bewijst op zichzelf niet dat jouw specifieke dienst en data veilig zijn. Dit artikel biedt IT-architecten en risk officers een gestructureerde methode om assurance-rapporten inhoudelijk te beoordelen op scope, periode, uitzonderingen en eigen klantverantwoordelijkheden (CUEC's).

## Vergelijking van veelgebruikte assurance-rapporten

Elk rapporttype heeft een ander doel, een andere diepgang en een andere bewijskracht. Vooral het verschil tussen **Type I** (momentopname van het ontwerp) en **Type II** (aantoonbare werking over een periode van meestal 6 tot 12 maanden) is doorslaggevend bij het beoordelen van kritieke leveranciers.

| Rapport / Norm | Primaire focus | Bewijskracht | Waar let je als architect direct op? |
| --- | --- | --- | --- |
| ISO/IEC 27001 certificaat | Informatiebeveiligingsmanagementsysteem (ISMS) | Hoog voor proces & governance | Exacte scope op het certificaat + Verklaring van Toepasselijkheid (SoA) |
| SOC 2 Type I | Ontwerp van maatregelen op één peildatum | Beperkt (geen werking getest) | Alleen geschikt als eerste stap bij nieuwe diensten; vraag planning voor Type II |
| SOC 2 Type II | Ontwerp én werking over een auditperiode (6-12 mnd) | Hoog voor SaaS en cloudsecurity | Trust Services Criteria (Security, Availability, Confidentiality), exceptions en CUEC's |
| ISAE 3402 Type II | Interne beheersing met financiële impact | Hoog voor financiële/uitbestede diensten | Carve-out vs. inclusive subservice-organisaties en brugbrief (bridge letter) |

## Aanpak en sjabloon

Beoordeel een assurance-rapport nooit alleen op de voorpagina. Loop systematisch vijf vaste onderdelen na: (1) de verklaring van de auditor (goedkeurend of met beperking), (2) de exacte scope en datacenterregio's, (3) de auditperiode en eventuele brugbrief, (4) de geconstateerde afwijkingen (*exceptions*) inclusief herstelacties, en (5) de *Complementary User Entity Controls* (CUEC's) die jij als afnemer zelf moet inrichten.

```text safe
Beoordelingschecklist Assurance-rapport Leverancier
1. Basisgegevens & Geldigheid:
   - Leverancier & afgenomen dienst : <naam + specifieke productnaam>
   - Rapporttype & auditor          : <SOC 2 Type II / ISAE 3402 / ISO 27001 + geaccrediteerde auditor>
   - Auditperiode & brugbrief       : <start- tot einddatum; brugbrief aanwezig als >3 mnd oud?>
2. Scope & Sub-leveranciers:
   - Valt onze exacte SaaS-module en EU-regio binnen de scope? (Ja / Nee)
   - Hoe zijn subservice-organisaties (bijv. AWS/Azure) behandeld? (Carve-out / Inclusive)
   - Indien carve-out: zijn de rapporten van de onderliggende cloudprovider geverifieerd?
3. Bevindingen (Exceptions / Non-conformities):
   - Aantal afwijkingen in testresultaten : <aantal>
   - Impact op onze omgeving              : <Laag / Midden / Hoog + toelichting>
   - Managementreactie & herstelbewijs    : <concreet opgelost of openstaand risico?>
4. Klantverantwoordelijkheden (CUEC / CSOC):
   - Lijst van verplichte maatregelen aan onze zijde (bijv. SSO/MFA, RBAC, logreview, back-up)
   - Mapping naar eigen beheerorganisatie : <eigenaar + status geïmplementeerd>
5. Eindoordeel:
   - [ ] Akkoord  [ ] Akkoord met aanvullende maatregelen  [ ] Niet akkoord (escalatie)
```

## Voorbeeld

Een middelgrote zorg- en welzijnsorganisatie wil een nieuw HR- en salarispakket (SaaS) afnemen. De leverancier stuurt een ISO 27001-certificaat en een SOC 2 Type II-rapport mee. Tijdens de inhoudelijke beoordeling ontdekt de architect twee belangrijke punten die anders over het hoofd waren gezien.

```text output
Assurance-beoordeling: SalarisCloud SaaS (Auditperiode: okt 2025 - sep 2026)
- Oordeel auditor          : Goedkeurend (Unqualified opinion), Big-4 kantoor
- Scope-check              : Salarismodule & EU-datacenter volledig in scope; mobiele app NIET in scope
- Subservice-organisatie   : Cloud-IaaS is 'carve-out' -> onderliggend SOC 2 rapport apart geverifieerd
- Exceptions gevonden      : 2 bevindingen
    1) 3 van 25 beëindigde leveranciersmedewerkers te laat ingetrokken (>48 uur) -> opgelost via HR-koppeling
    2) Kwartaal-access-review Q2 met 2 weken vertraging uitgevoerd -> acceptabel, monitoring aangescherpt
- Kritieke CUEC's voor ons :
    * Klant moet zelf SAML-SSO met MFA afdwingen
    * Klant is zelf verantwoordelijk voor periodieke controle van loonexport-rechten

Besluit:
- Akkoord met voorwaarden: mobiele app wordt uitgeschakeld tot deze in scope is opgenomen;
  eigen CUEC's (SSO/MFA en kwartaalreview) zijn opgenomen in de interne beheerchecklist.
```

## Veelvoorkomende fouten

- **Een ISO 27001-certificaat accepteren zonder de scope te lezen**: soms geldt het certificaat alleen voor het hoofdkantoor of de ontwikkelafdeling, terwijl de daadwerkelijke SaaS-hosting buiten de scope valt.
- **De CUEC-lijst (klantverantwoordelijkheden) overslaan**: veel cloudincidenten ontstaan precies in het gedeelte van het shared responsibility model dat de leverancier expliciet bij de klant legt.
- **Verouderde rapporten zonder brugbrief accepteren**: een SOC 2-rapport dat anderhalf jaar geleden eindigde zegt niets over de huidige beheersing na recente reorganisaties of migraties.
- **Carve-out subservice-organisaties niet meenemen**: als de SaaS-leverancier de onderliggende cloudinfrastructuur buiten de audit laat (*carve-out*), moet je het rapport van die cloudprovider apart controleren.

## Controle achteraf

- Controleer of de exacte dienstnaam, versie en geografische regio van jouw afname letterlijk in de scope van het rapport staan.
- Leg alle relevante CUEC's vast als concrete taken bij je eigen systeem- of applicatiebeheerders en controleer de uitvoering.
- Plan een jaarlijkse herinnering in om het nieuwe assurance-rapport en een eventuele brugbrief tijdig bij de leverancier op te vragen.
- Documenteer het eindoordeel en eventuele openstaande leveranciersrisico's in het centrale risicoregister.
---
id: ontwerp-ai-act-governance-organisatie
title: EU AI Act en verantwoord AI-gebruik vertalen naar IT-architectuur
category: ontwerp
subcategory: Governance en advies
description: Ontwerpkader om de risicoklassen van de Europese AI Act te vertalen naar AI-register, datagovernance, modelbeheer, menselijk toezicht en veilige integratie.
kind: concept
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, Governance, Data]
tags: [ai-act, ai-governance, datagovernance, risicoklassen, llm, menselijk-toezicht, privacy, compliance, modelbeheer]
wp: [P2-K1-W1, P2-K2-W1]
related: [dpia-gegevensbeschermingseffectbeoordeling-it, ontwerp-verwerkersregister-datastroomkaart, ontwerp-risk-register-mitigatie-rest-risico, ontwerp-business-risk-appetite-acceptatie]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De Europese AI Act reguleert AI-systemen op basis van het risico dat zij vormen voor veiligheid, grondrechten en maatschappij. Zowel organisaties die zelf AI ontwikkelen (*aanbieders*) als organisaties die AI-tools en LLM's inzetten (*gebruiksverantwoordelijken*) krijgen te maken met strikte eisen. Dit artikel vertaalt die verplichtingen naar een praktisch architectuur- en governancekader.

## Risicoklassen en architectuurconsequenties

Niet elk AI-systeem vereist dezelfde zwaarte aan maatregelen. De kern van AI-architectuur onder de AI Act is om elk gebruik vroeg te classificeren, verboden toepassingen uit te sluiten en voor hoog-risico en generatieve AI (GPAI/LLM) technische waarborgen zoals logging, datakwaliteitscontrole en menselijk toezicht in te bouwen.

| AI Act risicoklasse | Voorbeelden in organisaties | Verplichte architectuur- en governance-eisen |
| --- | --- | --- |
| Onaanvaardbaar (Verboden) | Emotieherkenning op werkplek/onderwijs, social scoring | Blokkeren in inkoop-, architectuur- en shadow-AI-beleid |
| Hoog risico | AI voor CV-selectie, kredietbeoordeling, medische triage | Volledig risicobeheer, datakwaliteit/bias-checks, logging, menselijk toezicht, FRIA/DPIA |
| Beperkt risico (Transparantie) | Klantenservice-chatbots, AI-gegenereerde tekst/audio | Verplichte transparantiemelding voor gebruiker en herkenbare markering van AI-output |
| Minimaal risico | Spamfilters, spellingscontrole, interne zoekoptimalisatie | Vrijwillige gedragscode, reguliere informatiebeveiliging en dataminimalisatie |

## Aanpak en sjabloon

Richt een centraal **AI-register** in (vergelijkbaar met het AVG-verwerkingsregister) en maak gebruik van een centrale **AI-gateway** voor alle interne LLM-koppelingen. Via zo'n gateway dwing je centraal authenticatie, PII-maskering (geen persoonsgegevens of bedrijfsgeheimen naar publieke modellen), logging en kostenlimieten af.

```yaml safe
# AI-systeemkaart & Governance-sjabloon (EU AI Act)
ai_systeem_id: AI-2026-004
naam: "Interne kennisbank-assistent (RAG)"
rol_organisatie: "Gebruiksverantwoordelijke (Deployer)"
ai_act_risicoklasse: "Beperkt risico (transparantieplicht)"
doelstelling: "Ondersteunen van servicedeskmedewerkers bij het vinden van interne werkinstructies"
technische_architectuur:
  model_leverancier: "Azure OpenAI (EU-regio, zero-data-retention contract)"
  integratie: "Via interne AI-gateway met DLP/PII-filter op prompts"
  kennisbron: "Alleen geautoriseerde interne documentatie (RBAC-gefilterd)"
  training_op_klantdata: false
waarborgen:
  menselijk_toezicht: "Medewerker controleert altijd bronverwijzing vóór verzending aan gebruiker"
  transparantie: "Duidelijke melding in interface dat antwoord AI-ondersteund is"
  logging: "Prompts, gebruikte bron-ID's en feedback 90 dagen gelogd voor kwaliteitscontrole"
  bias_en_hallucinatie: "Kwartaalreview op steekproef van 50 antwoorden; fallback naar handmatige zoekfunctie"
compliance_koppelingen:
  dpia_nummer: "DPIA-2026-011"
  ai_geletterdheid: "Verplichte e-learning voor alle servicedeskmedewerkers afgerond"
```

## Voorbeeld

Een Nederlandse onderwijs- en trainingsorganisatie wil een AI-tool inzetten die zowel studenten helpt met studievragen als docenten ondersteunt bij het nakijken van open tentamenvragen. De architect toetst beide functies apart aan de AI Act en splitst het ontwerp om hoog-risico-eisen goed te beheersen.

```text output
AI Act Architectuurtoets: StudieAssistent Platform
1. Module A - Studievragen-chatbot (Beperkt risico):
   - Vrijgegeven via interne AI-gateway in EU-regio
   - Transparantiebanner actief ("Je spreekt met een AI-assistent")
   - PII-filter blokkeert BSN en studentnummers in prompts

2. Module B - Ondersteuning bij tentamenbeoordeling (Hoog risico - Onderwijs):
   - Directe geautomatiseerde cijfertoekenning geblokkeerd in ontwerp
   - Alleen toegestaan als concept-feedback voor de docent (Human-in-the-Loop)
   - Verplichte DPIA en Grundrechten-effectbeoordeling (FRIA) uitgevoerd
   - Volledige auditlog van AI-suggestie versus definitief docentoordeel (2 jaar retentie)
   - Periodieke bias-controle op verschillende studentgroepen ingericht
```

## Veelvoorkomende fouten

- **Publieke AI-tools ongereguleerd toestaan (Shadow AI)**: medewerkers plakken vertrouwelijke klantgegevens, broncode of contracten in gratis webinterfaces die data gebruiken voor modeltraining.
- **AI-systemen niet apart classificeren per toepassing**: hetzelfde taalmodel kan laag-risico zijn voor een samenvatting, maar hoog-risico zodra het wordt gebruikt om sollicitanten te rangschikken.
- **Menselijk toezicht inrichten als loze formaliteit (*automation bias*)**: als medewerkers honderden AI-besluiten per uur blind moeten goedkeuren zonder uitleg of bronverwijzing, werkt het toezicht in de praktijk niet.
- **AI-geletterdheid vergeten**: de AI Act vereist dat medewerkers die met AI-systemen werken aantoonbaar voldoende kennis hebben van de werking, risico's en beperkingen.

## Controle achteraf

- Controleer of alle interne en ingekochte AI-toepassingen (inclusief AI-functies binnen bestaande SaaS-pakketten) zijn opgenomen in het centrale AI-register.
- Verifieer technisch of vertrouwelijke data via DLP/PII-filters en contractuele *zero-data-retention* is afgeschermd van modeltraining door leveranciers.
- Controleer bij hoog-risico toepassingen of de DPIA/FRIA, logging, bias-testen en echte menselijke interventiemogelijkheden aantoonbaar werken.
- Toets of medewerkers aantoonbaar getraind zijn in verantwoord AI-gebruik en het herkennen van hallucinaties.
---
id: ontwerp-open-source-licentie-compliance
title: Open-source licentiebeleid opstellen voor software en infrastructuur
category: ontwerp
subcategory: Governance en advies
description: Praktische richtlijn om open-source licenties (MIT, Apache 2.0, GPL, AGPL) te beoordelen, risico's via SBOM en CI/CD te beheersen en licentie-inbreuk te voorkomen.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, DevOps, Governance]
tags: [open-source, licenties, mit, apache, gpl, agpl, sbom, ci-cd, compliance, software-supply-chain]
wp: [P2-K1-W1, P2-K1-W2]
related: [ontwerp-licentie-compliance-auditvoorbereiding, ontwerp-audit-readiness-bewijsstukken-dossier, ontwerp-ketenafhankelijkheden-derden-risico, ontwerp-risk-register-mitigatie-rest-risico]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Moderne software en infrastructuur (containers, libraries, Terraform-modules, CI/CD-plugins) bestaan vaak voor 70 tot 90 procent uit open-source componenten. Hoewel open-source software kosteloos gebruikt kan worden, gelden er juridisch bindende licentievoorwaarden. Zonder beleid riskeert een organisatie dat eigen commerciële broncode verplicht openbaar moet worden gemaakt of dat een overname-audit (due diligence) vastloopt.

## Licentietypen en risicoprofielen

Open-source licenties vallen grofweg uiteen in *permissieve* licenties (weinig verplichtingen) en *copyleft*-licenties (verplichting om afgeleide werken onder dezelfde licentie te delen). Voor SaaS-aanbieders is vooral **AGPL** kritisch, omdat het aanbieden via een netwerk al geldt als distributie.

| Licentie | Type | Kernverplichting | Risico voor eigen gesloten software |
| --- | --- | --- | --- |
| MIT / BSD | Permissief | Copyright- en licentietekst behouden bij distributie | Laag (standaard toegestaan) |
| Apache 2.0 | Permissief + patentclausule | Licentie + NOTICE-bestand behouden; wijzigingen vermelden | Laag (zeer geschikt voor zakelijk gebruik) |
| LGPL (v2.1 / v3) | Zwakke copyleft | Dynamisch linken toegestaan; wijzigingen aan library zelf delen | Gemiddeld (let op statisch linken en containers) |
| GPL (v2 / v3) | Sterke copyleft | Afgeleide of gekoppelde software bij distributie ook onder GPL | Hoog bij gedistribueerde software; lager bij puur intern gebruik |
| AGPL v3 | Netwerk-copyleft | Ook bij aanbieden als SaaS/webdienst moet broncode gedeeld worden | Zeer hoog voor commerciële SaaS-producten |

## Aanpak en sjabloon

Leg een helder stoplichtbeleid (groen/oranje/rood) vast en dwing dit automatisch af in de CI/CD-pipeline met Software Composition Analysis (SCA) en een **SBOM** (Software Bill of Materials, in CycloneDX- of SPDX-formaat). Zo worden problematische dependencies al tijdens een pull request gedetecteerd in plaats van pas vlak voor een release of overname.

```yaml safe
# Open-Source Licentiebeleid voor CI/CD & Architectuur (sjabloon)
oss_licentie_beleid:
  versie: "2026.1"
  scope: "Eigen applicaties, container-images en Infrastructure-as-Code"
  categorieen:
    groen_automatisch_toegestaan:
      - MIT
      - BSD-2-Clause
      - BSD-3-Clause
      - Apache-2.0
      - ISC
    oranje_review_vereist:
      - LGPL-2.1-only
      - LGPL-3.0-only
      - MPL-2.0
      - EPL-2.0
      actie: "Architectuur- en juridische beoordeling op dynamische koppeling/isolatie"
    rood_geblokkeerd_in_pipeline:
      - GPL-2.0-only
      - GPL-3.0-only
      - AGPL-3.0-only
      - SSPL-1.0
      - NOASSERTION # Onbekende of ontbrekende licentie
      actie: "Build faalt; uitzondering alleen met schriftelijke goedkeuring Legal + Architect"
  verplichte_artefacten_per_release:
    - "Automatisch gegenereerde SBOM (CycloneDX JSON)"
    - "Gegenereerd THIRD-PARTY-NOTICES.txt bestand met alle attributies"
```

## Voorbeeld

Een Nederlands softwarebedrijf ontwikkelt een commercieel SaaS-platform voor logistieke planning. Tijdens de invoering van een geautomatiseerde licentiescan in de CI/CD-pipeline blokkeert de build op een recent toegevoegde PDF-bibliotheek onder AGPL-3.0.

```text output
CI/CD License Gate Rapport: repo/logistiek-api (PR #418)
- Gescande directe + transitieve dependencies : 312 pakketten
- Groen (MIT / Apache-2.0 / BSD)              : 309 pakketten
- Oranje (MPL-2.0, goedgekeurd)               :   2 pakketten
- Rood (BLOKKADE)                             :   1 pakket
    * Pakket   : pdf-render-fast@2.4.1 (transitieve dependency)
    * Licentie : AGPL-3.0-only
    * Reden    : Netwerk-copyleft niet toegestaan in commerciële SaaS-omgeving

Oplossing door ontwikkelteam:
- Vervangen door alternatieve bibliotheek onder Apache-2.0 licentie
- SBOM (CycloneDX) en THIRD-PARTY-NOTICES.txt automatisch bijgewerkt bij merge
- Commerciële licentie-aankoop of openbaarmaking van eigen broncode voorkomen
```

## Veelvoorkomende fouten

- **Alleen directe dependencies controleren**: het grootste risico zit vaak diep verborgen in transitieve dependencies (pakketten die door jouw gekozen bibliotheken worden meegetrokken).
- **Denken dat "open source" betekent dat er geen regels zijn**: zelfs bij MIT en Apache 2.0 moet je copyright- en NOTICE-vermeldingen meeleveren bij distributie van software of apps.
- **AGPL over het hoofd zien bij SaaS-diensten**: waar GPL pas triggert bij distributie van binaries, verplicht AGPL broncode-openbaarmaking zodra externe gebruikers via een browser of API met de dienst werken.
- **Container-base-images vergeten**: een Docker-image bevat naast eigen applicatiecode ook tientallen OS-pakketten met eigen licenties die meegeleverd worden als je het image distribueert.

## Controle achteraf

- Controleer of elke build-pipeline automatisch een SBOM genereert en faalt op geblokkeerde of onbekende (`NOASSERTION`) licenties.
- Verifieer of bij gedistribueerde applicaties en mobiele apps het actuele `THIRD-PARTY-NOTICES`-overzicht wordt meegeleverd.
- Controleer of het uitzonderingsproces (oranje/rood) duidelijk belegd is bij een architect en juridisch adviseur.
- Beoordeel jaarlijks de lijst met toegestane licenties opnieuw, zeker wanneer leveranciers van open-source tools overstappen naar *source-available* licenties (zoals BSL of SSPL).
---
id: ontwerp-fysieke-archivering-elektronische-handtekening
title: Rechtsgeldige archivering, eIDAS en tijdstempels ontwerpen
category: ontwerp
subcategory: Architectuur
description: Ontwerprichtlijn om digitale documenten langdurig rechtsgeldig en onweerlegbaar te archiveren met eIDAS-handtekeningen, gekwalificeerde tijdstempels en LTV-validatie.
kind: reference
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, Security, PKI]
tags: [eidas, elektronische-handtekening, timestamping, archivering, pki, pades, ltv, integriteit, worm, compliance]
wp: [P2-K1-W1, P2-K2-W1]
related: [ontwerp-bewaartermijnen-automatische-verwijdering, ontwerp-audit-readiness-bewijsstukken-dossier, data-classificatie-retentieplan, ontwerp-nen7510-informatiebeveiliging-zorg]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Steeds meer organisaties vervangen papieren dossiers, contracten en akten volledig door digitale archieven. Een gewone PDF op een fileserver biedt echter onvoldoende bewijskracht als er jaren later een geschil ontstaat over de echtheid of het tijdstip van ondertekening. Dit artikel beschrijft hoe je eIDAS-handtekeningen, gekwalificeerde tijdstempels (*timestamping*) en langdurige validatie (LTV) meeneemt in het applicatieontwerp.

## eIDAS-niveaus en langdurige bewijskracht

De Europese eIDAS-verordening onderscheidt drie betrouwbaarheidsniveaus voor elektronische handtekeningen. Voor langdurige archivering (bijvoorbeeld 7, 20 of 50 jaar) is een handtekening alleen niet genoeg: certificaten verlopen na enkele jaren en cryptografische algoritmen verouderen. Daarom zijn gekwalificeerde tijdstempels (RFC 3161 via een Qualified Trust Service Provider, QTSP) en **Long-Term Validation (LTV)** onmisbaar.

| eIDAS-niveau | Kenmerken | Juridische bewijskracht | Typisch toepassingsgebied |
| --- | --- | --- | --- |
| Gewoon (SES) | Gescande krabbel, vinkje of e-mailbevestiging | Basis (bewijslast ligt bij degene die echtheid claimt) | Interne akkoorden, lage-risico formulieren |
| Geavanceerd (AES) | Uniek gekoppeld aan ondertekenaar + detecteert elke wijziging | Hoog (sterke technische integriteit en herleidbaarheid) | Arbeidscontracten, reguliere leveranciersovereenkomsten |
| Gekwalificeerd (QES) | AES + gekwalificeerd certificaat (QTSP) + veilig tekenmiddel | Juridisch gelijkwaardig aan natte handtekening in hele EU | Notariële/wettelijke akten, zware financiële of medische contracten |

## Aanpak en sjabloon

Ontwerp digitale archivering rond open, duurzame bestandsformaten (zoals **PDF/A-2b** voor documenten en **PAdES-LTA** voor ondertekening). Sla bij het zetten van de handtekening direct de geldigheidsinformatie (OCSP/CRL-status) én een gekwalificeerd tijdstempel in het document op. Plan voor zeer lange bewaartermijnen periodiek *re-timestamping* (herverzegeling) in voordat het gebruikte hash-algoritme of het tijdstempelcertificaat verloopt.

```text safe
Ontwerpsjabloon: Rechtsgeldige Onderteken- en Archiefketen (PAdES-LTA)
1. Documentcreatie & conversie:
   - Converteer brondocument naar archiefwaardig formaat: PDF/A-2b (alle fonts ingesloten, geen scripts)
   - Bereken SHA-256 (of SHA-384) digest voor interne registratie
2. Ondertekening (eIDAS):
   - Kies niveau o.b.v. risicoanalyse (AES of QES via erkende EU Trust Service Provider)
   - Voeg OCSP/CRL-bewijs van geldigheid op tekentijdstip in (LTV-informatie)
3. Tijdstempel (RFC 3161 Timestamp Authority):
   - Vraag gekwalificeerd tijdstempel (QTSA) aan en sluit deze in als PAdES-LTA
   - Bewijst onweerlegbaar dat document en handtekening op tijdstip T bestonden
4. Opslag & Langdurig Beheer:
   - Sla op in WORM / Immutable Storage gekoppeld aan retentiebeleid
   - Bewaar aparte audittrail van tekenproces (IP, MFA-methode, tijdstippen, e-mailverificatie)
   - Voer periodiek (bijv. elke 5-8 jaar) automatische archief-re-timestamping uit bij lange retentie
```

## Voorbeeld

Een Nederlandse woningcorporatie digitaliseert al haar huurcontracten en opleverrapporten (bewaartermijn: looptijd huurcontract plus 7 jaar, vaak meer dan 25 jaar). De architect ontwerpt een onderteken- en archiefstraat die voorkomt dat handtekeningen na 3 jaar "ongeldig" tonen in PDF-readers.

```text output
Archiefarchitectuur: Woningcorporatie Noord-Zuid (Huurcontracten)
- Formaat           : PDF/A-2b met PAdES-B-LTA handtekening
- Ondertekenniveau  : Geavanceerd (AES) met iDIN-identificatie voor huurders;
                      eSeal (gekwalificeerd elektronisch zegel) namens de corporatie
- Tijdstempelbron   : Gekwalificeerde EU-QTSP (RFC 3161)
- Opslag            : Cloud Object Storage met Object Lock (Compliance mode) + geo-redundante kopie

Verificatie na 5 jaar (simulatie met verlopen tekencertificaat):
- PDF-validatie     : GELDIG (LTV-bewijs en QTSA-tijdstempel tonen geldigheid op tekendatum aan)
- Integriteitscheck : Ongewijzigd sinds ondertekening; nul bit-rot geconstateerd
- Herverzegeling    : Automatische batch gepland 12 maanden vóór verloop van QTSA-rootcertificaat
```

## Veelvoorkomende fouten

- **Alleen een afbeelding van een handtekening op een PDF plakken**: dit biedt geen enkele cryptografische integriteit; elke wijziging achteraf blijft onzichtbaar.
- **LTV en tijdstempels weglaten bij lange bewaartermijnen**: zodra het gebruikte tekencertificaat na 2 of 3 jaar verloopt, kan zonder ingesloten OCSP-bewijs en tijdstempel niet meer worden bewezen dat het certificaat op de tekendatum geldig was.
- **Geen PDF/A of open archiefformaat gebruiken**: propriëtaire bestandsformaten of PDF's met externe verwijzingen en niet-ingesloten lettertypen zijn over 15 jaar mogelijk niet meer identiek weer te geven.
- **De onderteken-audittrail bij de SaaS-aanbieder laten staan**: als je overstapt naar een andere ondertekenleverancier zonder het volledige bewijsdossier (signing log + document) naar je eigen archief te halen, verlies je de bewijskracht.

## Controle achteraf

- Open een vers ondertekend document in een onafhankelijke eIDAS-validator (zoals de EU DSS-validator) en controleer of het niveau (PAdES-LTA), de LTV-status en het tijdstempel groen zijn.
- Controleer of de documentopslag aantoonbaar beschermd is tegen wijziging en voortijdige verwijdering (WORM/Object Lock).
- Verifieer of het ondertekenproces de volledige audittrail automatisch mee-archiveert in het eigen documentmanagementsysteem.
- Plan een jaarlijkse cryptografische gezondheidscheck om te bepalen of archieven met een retentie >10 jaar opnieuw getimestampt moeten worden.
---
id: ontwerp-business-risk-appetite-acceptatie
title: Risicoacceptatieproces en Risk Appetite Statement opstellen
category: ontwerp
subcategory: Governance en advies
description: Gestructureerd sjabloon en beslisproces om de risicobereidheid van het management (Risk Appetite Statement) te vertalen naar formele, tijdelijke risicoacceptatie bij IT-besluiten.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Governance, Risicomanagement]
tags: [risk-appetite, risicoacceptatie, governance, managementbesluit, restrisico, escalatie, risicomatrix, compliance, architectuur]
wp: [P2-K1-W1, P2-K2-W1]
related: [ontwerp-risk-register-mitigatie-rest-risico, technische-risicoanalyse, ontwerp-dora-verordening-financiele-sector, ontwerp-audit-readiness-bewijsstukken-dossier]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In elk IT-landschap ontstaan situaties waarin een kwetsbaarheid, verouderde applicatie of afwijking van de architectuurstandaard niet direct kan worden opgelost. Zonder heldere *Risk Appetite* (risicobereidheid) en een formeel risicoacceptatieproces blijven risico's onzichtbaar hangen bij beheerders die juridisch noch financieel bevoegd zijn om ze te dragen. Dit artikel geeft een praktisch kader om risicobesluiten transparant en op het juiste managementniveau te beleggen.

## Risk Appetite vertalen naar mandaatgrenzen

Een Risk Appetite Statement (RAS) mag geen vage beleidstekst zijn ("wij streven naar maximale veiligheid"), maar moet per risicodomein concrete drempels en tekenbevoegdheden vastleggen. Hoe hoger het restrisico (kans x impact na compenserende maatregelen), hoe hoger het vereiste mandaatniveau en hoe korter de geldigheidsduur van een tijdelijke acceptatie.

| Risiconiveau (Restrisico) | Drempelvoorbeeld (impact / uitval) | Bevoegd voor acceptatie | Maximale geldigheidsduur |
| --- | --- | --- | --- |
| Laag (1-4) | Beperkte interne hinder, schade < € 10.000 | IT-manager of Teamlead | 12 maanden |
| Gemiddeld (5-9) | Uitval niet-kritiek proces >4 uur, schade € 10k - € 50k | Proceseigenaar + CISO/Architect advies | 6 maanden |
| Hoog (10-15) | Datalekrisico, uitval kernproces, schade € 50k - € 250k | Directie / MT (na advies CISO/FG) | 3 maanden (verplicht herstelplan) |
| Kritiek (16-25) | Wettelijke overtreding, ernstige patiënt-/klantschade | Niet acceptabel (directe mitigatie of uitfaseren) | 0 dagen (alleen noodstop/tijdelijke compensatie) |

## Aanpak en sjabloon

Scheid bij elk risicoacceptatiebesluit drie rollen: de **adviseur** (IT-architect of CISO die het risico objectief inschat), de **risico-eigenaar** (het businessmanagement dat het risico daadwerkelijk accepteert en het budget beheert) en de **uitvoerder** (het beheerteam dat compenserende maatregelen inricht). Een risicoacceptatie is altijd *tijdelijk* en bevat een einddatum waarop het besluit automatisch vervalt.

```text safe
Formulier Tijdelijke Risicoacceptatie (ontwerpsjabloon)
1. Identificatie:
   - Risico-ID & datum            : <RISK-2026-XXX>
   - Betrokken systeem / proces   : <applicatie + CMDB-ID + proceseigenaar>
2. Omschrijving & Oorzaak:
   - Wat is de afwijking/kwetsbaarheid? : <heldere, niet-jargon uitleg voor management>
   - Waarom niet direct oplosbaar?      : <technische, financiële of leveranciersreden>
3. Risicobeoordeling:
   - Bruto risico (Kans x Impact)       : <score + toelichting op bedrijfsimpact>
   - Compenserende maatregelen          : <bijv. netwerkisolatie, extra SIEM-alert, MFA>
   - Restrisico (Kans x Impact)         : <score na compenserende maatregelen>
4. Herstelplan & Vervaldatum:
   - Definitieve oplossing & planning   : <project/migratie + streefdatum>
   - Vervaldatum acceptatie             : <max. 3 tot 12 maanden; automatische herbeoordeling>
5. Formele Ondertekening (Mandaatcheck):
   - Advies IT-Architect / CISO         : <akkoord met compensatie / bezwaar + naam>
   - Formele acceptatie Risico-eigenaar : <naam + functie conform RAS-mandaattabel + datum>
```

## Voorbeeld

Een Nederlandse logistieke MKB-onderneming (220 medewerkers) draait nog één legacy warehouse-module op een besturingssysteem waarvan de leveranciersondersteuning over twee maanden afloopt. De vervangende cloudmigratie is pas over vier maanden gereed. In plaats van het probleem stilzwijgend te laten doorlopen, doorloopt de architect het risicoacceptatieproces.

```text output
Risicoacceptatiebesluit: RISK-2026-082 (Legacy WMS-server)
- Bruto risico             : Kritiek (Kans 4 x Impact 4 = 16) - geen beveiligingsupdates meer
- Compenserende maatregelen:
    1) Server verplaatst naar geïsoleerd legacy-VLAN zonder internettoegang
    2) Alleen toegang via jump-host met MFA en applicatie-allowlisting
    3) Verhoogde SIEM-monitoring op afwijkend netwerkverkeer
- Restrisico               : Hoog (Kans 2 x Impact 4 = 8 -> geclassificeerd als Hoog door EoL-status)
- Herstelplan              : Volledige overgang naar nieuw WMS-SaaS op 15 maart 2027
- Geldigheidsduur          : 4 maanden (vervalt automatisch op 31 maart 2027)
- Besluit & Ondertekening  : Geadviseerd door CISO; formeel geaccepteerd door Operationeel Directeur
```

## Veelvoorkomende fouten

- **IT-beheerders of architecten risico's laten accepteren**: IT mag adviseren en compenseren, maar alleen de business/directie kan bedrijfs- en reputatierisico's formeel accepteren.
- **Risicoacceptaties zonder einddatum afgeven**: een "eenmalige uitzondering" zonder vervaldatum verandert ongemerkt in permanente technische schuld en onbeheersbare veiligheidslekken.
- **Wettelijke verplichtingen "wegaccepteren"**: een bestuurder kan een eigen bedrijfsrisico accepteren, maar een intern formulier heft nooit een wettelijke verplichting (zoals de AVG, NIS2 of DORA) op.
- **Geen compenserende maatregelen eisen**: tijdelijke acceptatie betekent niet niets doen; het vereist altijd tijdelijke isolatie, monitoring of toegangsbeperking om het restrisico te verlagen.

## Controle achteraf

- Controleer of de mandaattabel in het Risk Appetite Statement formeel door de directie is vastgesteld en jaarlijks wordt herijkt.
- Verifieer of alle openstaande risicoacceptaties met hun vervaldatum centraal zichtbaar zijn in het risicoregister met automatische herinneringen (30 dagen voor verloop).
- Controleer tijdens een steekproef of de beloofde compenserende maatregelen bij geaccepteerde risico's ook daadwerkelijk technisch actief zijn.
- Bevestig dat verlopen risicoacceptaties automatisch escaleren naar het eerstvolgende hogere managementniveau.
