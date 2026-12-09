---
id: ontwerp-well-architected-framework-vijf-pijlers
title: Cloudarchitectuur toetsen met de vijf pijlers van het Well-Architected Framework
category: ontwerp
subcategory: Cloudontwerp
description: Praktische toetsingsmethode om een cloudarchitectuur gestructureerd te beoordelen op betrouwbaarheid, beveiliging, kosten, beheer en prestaties.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Cloud]
tags: [well-architected, cloudarchitectuur, review, betrouwbaarheid, beveiliging, kostenoptimalisatie, prestaties, governance]
wp: [P2-K1-W1, P2-K2-W1]
related: [azure-landingzone-ontwerp, ontwerp-cloud-finops-kostenbeheersing-reserveringen, ontwerp-cloud-regio-availability-zones, ontwerp-cloud-shared-responsibility-matrix]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een cloudontwerp dat op papier functioneel werkt, kan in productie alsnog falen door hoge kosten, ontbrekende herstelbaarheid of onduidelijke beveiligingsgrenzen. Met de vijf pijlers van het Well-Architected Framework (zoals gehanteerd door Microsoft Azure en AWS) toets je een workload systematisch op technische en bedrijfskundige balans voordat je gaat bouwen of opleveren.

## Ontwerpprincipes en afwegingen

De vijf pijlers versterken elkaar, maar vragen vaak om bewuste afwegingen (trade-offs). Zo verhoogt actief-actief uitrollen over meerdere regio's de betrouwbaarheid, maar stijgen de kosten en de operationele complexiteit. Een goede architect maakt deze keuzes expliciet en toetst ze aan de gestelde RTO, RPO, compliance-eisen en het budget.

| Pijler | Kernvraag bij review | Belangrijkste ontwerpmaatregelen | Typische spanningsveld |
| --- | --- | --- | --- |
| Betrouwbaarheid (Reliability) | Blijft de dienst draaien bij uitval? | Availability Zones, back-ups, automatische failover, chaos-tests | Hogere infrastructuur- en licentiekosten |
| Beveiliging (Security) | Zijn data en identiteiten afdoende beschermd? | Zero Trust, MFA, Private Endpoints, encryptie, least privilege | Extra netwerkcomplexiteit en beheerstappen |
| Kostenoptimalisatie (Cost) | Betalen we alleen voor wat waarde levert? | Rightsizing, autoscaling, reserveringen, tags en budgetalerts | Kan ten koste gaan van ruime piekmarges |
| Operationele uitmuntendheid | Kunnen we snel, veilig en herhaalbaar beheren? | Infrastructure as Code, CI/CD, centrale monitoring, runbooks | Hogere initiele investering in automatisering |
| Prestatie-efficientie | Schaalt het systeem mee met de belasting? | Caching, CDN, horizontaal schalen, juiste opslaglaag (IOPS) | Risico op over-engineering bij lage belasting |

## Aanpak en sjabloon

Voer een Well-Architected Review uit in drie momenten: bij het voorlopig ontwerp (HLD), voor livegang (pre-productie) en jaarlijks tijdens beheer. Score elke pijler van 1 (onvoldoende) tot 5 (volwassen) en leg concrete verbeteracties vast met een eigenaar en deadline.

```text safe
Well-Architected Review Sjabloon (workload-toetsing)
1. Scope en context vastleggen:
   - Workloadnaam, bedrijfskritikaliteit (Tier 1/2/3), RTO/RPO, dataklassificatie
2. Per pijler 3 kernvragen beantwoorden (score 1-5):
   [Betrouwbaarheid] Zijn Single Points of Failure verwijderd en hersteltests ingepland?
   [Beveiliging]     Is beheer gescheiden, netwerkverkeer versleuteld en logging centraal?
   [Kosten]          Zijn kosten toegewezen via tags en afgestemd op werkelijke belasting?
   [Operatie]        Wordt infrastructuur via IaC uitgerold met geautomatiseerde alerts?
   [Prestaties]      Zijn piekbelastingen getest en knelpunten (DB/netwerk) inzichtelijk?
3. Trade-offs expliciet documenteren:
   - Bijv. "Geen multi-region actief-actief gekozen wegens budget; RPO 15 min via geo-backup."
4. Actielijst prioriteren:
   - Prio 1 (blokkerend voor livegang): beveiligingslekken, ontbrekende back-up
   - Prio 2 (binnen 30 dagen): rechten verfijnen, kostenalerts, dashboards
   - Prio 3 (kwartaaldoel): verdere automatisering en rechtenopschoning
```

## Voorbeeld

Een middelgrote gemeente migreert haar burgerportaal (Tier 1, persoonsgegevens) naar de cloud. Tijdens de pre-productie Well-Architected Review beoordeelt de architect het ontwerp samen met de beheerder en de CISO.

```text output
Well-Architected Review: Burgerportaal Gemeente (Tier 1)
- Betrouwbaarheid : 4/5 (2 Availability Zones, dagelijkse back-up; actie: failover-test uitvoeren)
- Beveiliging     : 3/5 (WAF en MFA aanwezig; blokkerend: database nog bereikbaar via publiek IP)
- Kosten          : 4/5 (Budgetalert op 80% ingesteld, dev-omgeving schakelt 's nachts uit)
- Operatie        : 3/5 (Terraform gebruikt; actie: runbook voor certificaatvernieuwing mist)
- Prestaties      : 4/5 (CDN voor statische bestanden, autoscaling getest tot 2000 sessies)

Besluit Architectuurboard:
- Livegang onder voorwaarde: Prio 1 actie (Private Endpoint op database) binnen 5 dagen oplossen.
- Trade-off geaccepteerd: Single-region met geo-redundante back-up (RTO 4 uur binnen BIO-norm).
```

## Veelvoorkomende fouten

- **Review pas uitvoeren na een groot incident**: achteraf een architectuur ombouwen naar zones, IaC of private netwerken kost vaak een veelvoud van een tijdige ontwerptoets.
- **Alle pijlers op score 5 willen krijgen**: voor een interne test- of rapportagetool is multi-region redundantie verspilling van budget en beheertijd.
- **Alleen technisch toetsen zonder bedrijfseigenaar**: zonder input van de business over aanvaardbare uitvaltijd en budget zijn trade-offs willekeurig.
- **Bevindingen niet omzetten in concrete acties**: een reviewrapport zonder eigenaar, prioriteit en einddatum belandt in een la zonder verbetering.

## Controle achteraf

- Zijn alle vijf de pijlers aantoonbaar gescoord en besproken met zowel beheer als opdrachtgever?
- Staan alle bewuste trade-offs (zoals kosten versus beschikbaarheid) vastgelegd in het architectuurbesluit (ADR)?
- Zijn blokkerende Prio 1-bevindingen op beveiliging en herstelbaarheid opgelost en opnieuw geverifieerd voor livegang?
- Is er een terugkerend moment (bijvoorbeeld halfjaarlijks) ingepland om de workload opnieuw te toetsen na wijzigingen?
---
id: ontwerp-cloud-regio-availability-zones
title: Cloudregio's, Availability Zones en geo-redundantie kiezen met oog op latentie en soevereiniteit
category: ontwerp
subcategory: Cloudontwerp
description: Besliskader voor het selecteren van cloudregio's, Availability Zones en geo-redundante replicatie op basis van beschikbaarheidseisen, netwerklatentie en EU-wetgeving.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Cloud, Continuiteit]
tags: [cloudregio, availability-zones, geo-redundantie, latentie, rto, rpo, disaster-recovery, soevereiniteit]
wp: [P2-K1-W1, P2-K2-W1]
related: [ontwerp-well-architected-framework-vijf-pijlers, ontwerp-sovereign-cloud-eu-data-residency, hybrid-cloud-netwerkontwerp-vpn-expressroute, ontwerp-cloud-autoscaling-elasticiteit-ontwerp]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

De keuze voor cloudregio's en redundantieniveaus bepaalt direct hoe goed een applicatie bestand is tegen stroomuitval, brand of glasvezelbreuk in een datacenter. Tegelijkertijd heeft deze keuze grote impact op de gebruikerservaring (latentie), de maandelijkse kosten en de naleving van Europese privacywetgeving (AVG).

## Ontwerpprincipes en afwegingen

Een cloudregio is een geografisch gebied (zoals West-Europa in Nederland of Duitsland-West-Centraal). Binnen een regio liggen vaak drie fysiek gescheiden Availability Zones (AZ's), elk met eigen stroomvoorziening, koeling en netwerkverbinding, maar verbonden via snelle glasvezel (< 2 ms round-trip latentie). Voor uitval van een complete regio heb je geo-redundantie nodig naar een gekoppelde of secundaire regio binnen de EU.

| Redundantieniveau | Beschermt tegen | Typische latentie | Kostenimpact | Geschikt voor |
| --- | --- | --- | --- | --- |
| Lokaal redundant (1 AZ) | Disk- of rackstoring in een hal | < 1 ms | Laag (1x) | Ontwikkel-, test- en niet-kritieke systemen |
| Zone-redundant (2-3 AZ's) | Uitval van een compleet datacenter | 1 tot 2 ms | Gemiddeld (1,2x - 1,5x) | Standaard productie-applicaties en databases |
| Geo-redundant (Actief-Passief) | Uitval van een volledige cloudregio | Asynchroon (RPO min-uren) | Hoog (1,5x - 2x) | Kritieke kernapplicaties met strenge RTO/RPO |
| Multi-region (Actief-Actief) | Regio-uitval met vrijwel nul uitvaltijd | Synchroon/lokaal per regio | Zeer hoog (2x+) | Internationaal 24/7 platform met globale gebruikers |

## Aanpak en sjabloon

Start altijd vanuit de bedrijfseisen: waar zitten de gebruikers, welke wetgeving geldt voor de data en welke RTO/RPO is contractueel vereist? Controleer daarna of alle benodigde clouddiensten (zoals specifieke GPU-VM's of nieuwe PaaS-functies) daadwerkelijk beschikbaar zijn in de gekozen primaire en secundaire regio.

```text safe
Keuzematrix Regio en Redundantie (ontwerpsjabloon)
1. Compliance en dataresidency bepalen:
   - Toegestane landen/regio's: bijv. uitsluitend EER (Nederland + Ierland of Duitsland)
   - Uitsluiten: regio's buiten EU voor back-ups, logging en ondersteuningsdata
2. Latentiebudget toetsen:
   - Gebruikers in NL -> primaire regio Nederland/West-Europa (< 15 ms vanaf kantoor)
   - On-premises koppeling -> regio dicht bij VPN/ExpressRoute-koppelpunt
3. Redundantietier koppelen aan workload:
   - Tier 3 (Dev/Test): 1 AZ, lokale back-up
   - Tier 2 (Standaard productie): Zone-redundant over 3 AZ's + geo-redundante back-up
   - Tier 1 (Bedrijfskritiek): Zone-redundant + warme stand-by in secundaire EU-regio
4. Netwerk- en dataverkeer doorrekenen:
   - Cross-AZ verkeer en cross-region replicatie (egress) opnemen in kostenraming
```

## Voorbeeld

Een Nederlandse zorginstelling ontwerpt de cloudomgeving voor haar Elektronisch Clientendossier (ECD) en ondersteunende intranetportalen. De gebruikers werken verspreid over heel Nederland en alle patientgegevens moeten aantoonbaar binnen de Europese Unie blijven.

```text output
Regio- en redundantiekeuze Zorginstelling:
- Primaire regio   : West-Europa (Nederland) -> gemeten latentie vanaf locaties 9 ms
- Secundaire regio : Noord-Europa (Ierland)  -> beide binnen EU/EER, afstand > 700 km

Indeling per workload:
1. ECD-applicatie en database (Tier 1, RTO 2 uur, RPO 15 min):
   - Primair: Zone-redundant over 3 AZ's in West-Europa
   - DR: Asynchrone database-replicatie + geo-redundante back-up naar Noord-Europa
2. Intranet en rapportages (Tier 2, RTO 8 uur, RPO 24 uur):
   - Primair: Zone-redundant over 2 AZ's in West-Europa
   - DR: Dagelijkse versleutelde back-up gerepliceerd naar Noord-Europa
3. Ontwikkel- en acceptatieomgeving (Tier 3, RTO 48 uur):
   - Primair: Enkele AZ in West-Europa, geen geo-replicatie (besparing 35% opslagkosten)
```

## Veelvoorkomende fouten

- **Denken dat zone-redundantie automatisch actief is**: veel VM's, load balancers en opslagaccounts worden standaard in een enkele zone uitgerold tenzij je expliciet zone-redundantie configureert.
- **Vergeten dat back-ups of logging buiten de EU belanden**: sommige standaard geo-paren of SaaS-monitoringdiensten repliceren zonder beleid naar regio's buiten de EER.
- **Cross-AZ datakosten en latentie onderschatten**: intensief databaseverkeer tussen applicatieservers in AZ 1 en een database in AZ 2 zorgt voor extra milliseconden vertraging en doorbelaste netwerkkosten.
- **Geen regionale failover oefenen**: een secundaire regio inrichten zonder DNS-omschakeling, firewallregels en capaciteit te testen leidt tijdens een echte storing alsnog tot langdurige uitval.

## Controle achteraf

- Is via cloud-beleidsregels (zoals Azure Policy of AWS SCP) technisch afgedwongen dat resources alleen in goedgekeurde EU-regio's aangemaakt kunnen worden?
- Zijn alle componenten van een Tier 1/2-keten (inclusief load balancer, NAT-gateway en database) over meerdere Availability Zones verdeeld?
- Zijn de verwachte cross-AZ en cross-region datatransferkosten meegenomen in de maandelijkse TCO-berekening?
- Staat in het disaster-recoveryplan beschreven hoe en binnen welke tijd de omschakeling naar de secundaire regio wordt getest?
---
id: ontwerp-private-endpoints-vs-service-endpoints
title: Privéconnectiviteit naar PaaS-diensten ontwerpen: Private Endpoints versus Service Endpoints
category: ontwerp
subcategory: Securityarchitectuur
description: Ontwerpafweging tussen Private Endpoints en Service Endpoints om cloud-PaaS-diensten veilig en zonder publiek internetverkeer te ontsluiten.
kind: reference
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, Cloud, Netwerk, Security]
tags: [private-endpoint, service-endpoint, privatelink, paas, dns, netwerkbeveiliging, data-exfiltratie, hub-spoke]
wp: [P2-K1-W1, P2-K2-W1]
related: [ontwerp-cloud-landingzone-netwerk-hub-spoke, azure-landingzone-ontwerp, hybrid-cloud-netwerkontwerp-vpn-expressroute, ontwerp-well-architected-framework-vijf-pijlers]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

PaaS-diensten zoals managed databases, objectopslag en key vaults hebben van huis uit een publiek IP-adres. Voor bedrijfs- en overheidsomgevingen is directe bereikbaarheid vanaf het internet ongewenst. Met een bewuste keuze tussen Private Endpoints (PrivateLink) en Service Endpoints sluit je publieke toegang uit en bescherm je tegen data-exfiltratie.

## Ontwerpprincipes en afwegingen

Een Service Endpoint optimaliseert de route vanuit een virtueel netwerk (VNet/VPC) naar het publieke IP-adres van de PaaS-dienst over de cloud-backbone, waarbij de PaaS-firewall alleen verkeer uit dat specifieke subnet toelaat. Een Private Endpoint plaatst daarentegen een echte netwerkkaart met een privaat RFC1918 IP-adres direct in jouw subnet, gekoppeld aan een specifieke PaaS-instantie.

| Criterium | Service Endpoint | Private Endpoint (PrivateLink) |
| --- | --- | --- |
| IP-adres van PaaS-dienst | Blijft het publieke IP van de cloudprovider | Privaat IP-adres binnen jouw eigen VNet/subnet |
| Bereikbaar vanaf on-premises (VPN/ER) | Nee, alleen vanuit het gekoppelde cloudsubnet | Ja, direct routeerbaar via VPN of ExpressRoute |
| Bescherming tegen data-exfiltratie | Beperkt (toegang tot alle accounts in de dienst tenzij extra policy) | Hoog (koppeling aan exact een specifieke resource-instantie) |
| DNS-complexiteit | Laag (standaard publieke DNS blijft werken) | Hoog (Private DNS Zones en DNS-forwarders vereist) |
| Directe kosten | Meestal gratis | Kosten per endpoint per uur en per verwerkte GB |

## Aanpak en sjabloon

Gebruik Private Endpoints als standaard voor productie-PaaS-diensten met vertrouwelijke data of hybride on-premises toegang. Zet bij elke PaaS-dienst de instelling "Public network access" expliciet op uitgeschakeld. Richt DNS vanaf dag een centraal in binnen de hub van je landing zone, zodat zowel cloud-VM's als on-premises werkplekken de private IP-adressen juist resolven.

```text safe
Ontwerppatroon Private Endpoints in Hub-and-Spoke
1. Netwerkindeling:
   - Reserveer per Spoke-VNet een eigen subnet voor endpoints (bijv. snet-pe, /26)
   - Schakel netwerkbeleid op PE-subnet in als NSG/UDR-inspectie via Hub-firewall vereist is
2. Centrale DNS-architectuur (Hub):
   - Maak Private DNS Zones aan per dienst (bijv. privatelink.database.windows.net)
   - Koppel alle Private DNS Zones aan het Hub-VNet (en Spoke-VNets indien nodig)
   - Plaats een Private DNS Resolver in de Hub voor conditional forwarding vanaf on-premises AD DNS
3. Beveiligingsregels:
   - Schakel "Public Network Access" volledig uit op Storage, SQL, Key Vault en Container Registry
   - Automatiseer DNS-registratie via cloud-beleid (DeployIfNotExists) bij aanmaak van een Private Endpoint
4. Uitzondering voor Service Endpoints:
   - Alleen toegestaan bij tijdelijke bulk-datastromen zonder on-premises behoefte om GB-kosten te sparen
```

## Voorbeeld

Een regionale woningcorporatie draait een datawarehouse op cloud-SQL en Azure Storage. Rapportage-analisten op kantoor moeten via de bestaande site-to-site VPN veilig verbinding maken met de database, terwijl publieke internettoegang strikt verboden is volgens het informatiebeveiligingsbeleid.

```text output
Architectuurkeuze Woningcorporatie:
- Dienst 1: Managed SQL Database (klant- en huurdata)
  Keuze: Private Endpoint in Spoke-Data (10.20.4.10)
  Reden: Direct bereikbaar voor on-premises BI-servers via VPN; publiek IP uitgeschakeld.
  DNS:   sql-corp.database.windows.net -> CNAME -> sql-corp.privatelink.database.windows.net -> 10.20.4.10

- Dienst 2: Tijdelijke staging-opslag voor interne batch-VM's (15 TB/maand lokaal verkeer)
  Keuze: Service Endpoint op batch-subnet + IP-restrictie
  Reden: Geen on-premises toegang nodig; bespaart ca. EUR 150/maand aan PrivateLink dataverwerking.

- Controle: NSLOOKUP vanaf kantoornetwerk op sql-corp.database.windows.net levert 10.20.4.10 op.
```

## Veelvoorkomende fouten

- **Private DNS vergeten in hybride netwerken**: zonder conditional forwarder op de on-premises DNS-server blijven werkplekken het publieke IP-adres opvragen, waarna de verbinding wordt geblokkeerd.
- **Publieke toegang aan laten staan naast het Private Endpoint**: de PaaS-dienst blijft dan alsnog aanvalbaar vanaf het internet, waardoor het voornaamste veiligheidsvoordeel vervalt.
- **Te kleine subnetten kiezen voor endpoints**: elk Private Endpoint (en soms elk sub-resource zoals blob, file en table) verbruikt een eigen IP-adres; een /28 subnet raakt snel vol.
- **Onverwachte netwerkkosten bij grote datastromen**: het verplaatsen van tientallen terabytes via Private Endpoints kan ongemerkt oplopen als data-intensieve interne workloads niet worden doorgerekend.

## Controle achteraf

- Bevestig via een externe verbinding (buiten het bedrijfsnetwerk) dat de PaaS-dienst geen publieke toegang meer toestaat (HTTP 403 of connection refused).
- Test DNS-resolutie vanaf zowel een Spoke-VM als een on-premises werkplek en controleer dat het private RFC1918 IP-adres wordt teruggegeven.
- Controleer of de centrale Private DNS Zones automatisch worden bijgewerkt bij uitrol via Infrastructure as Code.
- Verifieer in de firewall- en NSG-logs dat verkeer naar het Private Endpoint het beoogde pad volgt.
---
id: ontwerp-cloud-migratie-6r-strategie
title: Applicatieportfolio indelen met de 6R-migratiestrategie (Rehost, Replatform, Refactor, Replace, Retain, Retire)
category: ontwerp
subcategory: Cloudontwerp
description: Gestructureerde aanpak om applicaties in een migratieportfolio te beoordelen en per systeem de juiste 6R-cloudmigratiestrategie te kiezen.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Cloud, Governance]
tags: [cloudmigratie, 6r-strategie, rehost, replatform, refactor, replace, retain, retire, applicatieportfolio]
wp: [P2-K1-W1, P2-K1-W2]
related: [cloud-versus-on-premises-afweging-beslismatrix, cloudmodellen-iaas-paas-saas-hybride, ontwerp-serverless-vs-containers-vs-vms, ontwerp-cloud-finops-kostenbeheersing-reserveringen]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een succesvolle cloudmigratie begint niet bij het verplaatsen van virtuele machines, maar bij het analyseren van het applicatieportfolio. Zonder duidelijke strategie verplaats je verouderde problemen naar een duurdere omgeving. De 6R-migratiestrategie biedt een eenduidig kader om voor elke applicatie de meest realistische en kosteneffectieve route te bepalen.

## Ontwerpprincipes en afwegingen

Elke van de zes R's kent een eigen balans tussen migratiesnelheid, investeringskosten en toekomstige cloudvoordelen (zoals schaalbaarheid en lagere beheerlast). In de praktijk bestaat een migratieplan zelden uit een enkele strategie, maar uit een gefaseerde mix over het gehele landschap.

| Strategie | Betekenis | Snelheid | Inspanning en kosten | Cloudvoordeel |
| --- | --- | --- | --- | --- |
| Rehost (Lift & Shift) | 1-op-1 verplaatsen naar cloud-VM's | Hoog | Laag | Laag (hoge maandlasten zonder optimalisatie) |
| Replatform (Lift & Reshape) | Kleine aanpassingen, bijv. naar managed DB/PaaS | Gemiddeld | Gemiddeld | Gemiddeld (minder OS-beheer, betere SLA) |
| Refactor (Re-architect) | Herbouwen naar cloud-native (containers/serverless) | Laag | Hoog | Hoog (maximale elasticiteit en innovatie) |
| Replace (Repurchase) | Overstappen op een standaard SaaS-alternatief | Gemiddeld | Gemiddeld (dataconversie) | Hoog (geen eigen infrastructuurbeheer) |
| Retain (Revisit) | Voorlopig on-premises laten draaien | N.v.t. | Geen migratie | Geen (bewust uitgesteld wegens hardware/wetgeving) |
| Retire | Uitfaseren en definitief uitschakelen | Hoog | Laag | Directe kosten- en risicobesparing |

## Aanpak en sjabloon

Inventariseer eerst alle applicaties inclusief eigenaar, onderlinge afhankelijkheden, licentiemodel en restlevensduur. Beoordeel daarna in workshops met functioneel beheer en de business elke applicatie aan de hand van vaste beslisvragen, en groepeer ze in migratiegolven (waves).

```text safe
Beslisboom en Portfolio-sjabloon 6R-classificatie
1. Wordt de applicatie nog actief gebruikt of is er overlap met andere systemen?
   -> Nee: kies RETIRE (archiveren en uitschakelen).
2. Verbiedt hardwarekoppeling (OT/medisch), licentie of contract verplaatsing binnen 2 jaar?
   -> Ja: kies RETAIN (documenteer herbeoordelingsdatum).
3. Bestaat er een volwassen, betaalbare SaaS-oplossing met gelijke functionaliteit?
   -> Ja: kies REPLACE (plan datamigratie en SSO-koppeling).
4. Is er een harde deadline (bijv. aflopend datacentercontract binnen 6 maanden)?
   -> Ja: kies REHOST voor snelheid, plan optimalisatie in fase 2.
5. Kan de applicatie met beperkte aanpassing op PaaS (App Service / Managed SQL) draaien?
   -> Ja: kies REPLATFORM (voorkeursoptie voor veel maatwerk- en standaardpakketten).
6. Is de applicatie bedrijfskritiek met hoge groeiverwachting en eigen ontwikkelteam?
   -> Ja: kies REFACTOR naar cloud-native architectuur.
```

## Voorbeeld

Een middelgroot logistiek bedrijf met 450 medewerkers wil binnen 12 maanden zijn gehuurde colocatierack opzeggen. De architect deelt het applicatieportfolio van 32 systemen in met het 6R-model.

```text output
Resultaat 6R-indeling Logistiek Bedrijf (32 applicaties):
- Retire     (5 apps) : Oude rapportagetools en dubbele urenregistratie -> direct uitfaseren.
- Replace    (7 apps) : On-premises Exchange, CRM en HR-pakket -> migratie naar Microsoft 365 & SaaS.
- Replatform (9 apps) : Klantportaal en EDI-koppelingen -> naar PaaS Web Apps + Managed SQL.
- Rehost     (6 apps) : Legacy WMS-modules zonder leveranciersondersteuning voor PaaS -> cloud-VM's.
- Refactor   (2 apps) : Eigen track-and-trace platform -> herbouw naar containers voor piekbelasting.
- Retain     (3 apps) : Lokale weegbrug- en scannercontrollers -> blijven op edge-servers in magazijn.

Migratiegolven:
- Wave 1 (maand 1-3): Retire + Replace (snelle winst en minder migratieomvang)
- Wave 2 (maand 4-8): Rehost + Replatform (tijdig leegmaken colocatierack)
- Wave 3 (maand 9-12): Refactor + kostenoptimalisatie op Wave 2 VM's
```

## Veelvoorkomende fouten

- **Blind kiezen voor Rehost voor het hele landschap**: verouderde VM's 1-op-1 in de cloud zetten zonder rightsizing leidt vrijwel altijd tot een veel hogere maandfactuur dan on-premises.
- **Refactor onderschatten in doorlooptijd**: een applicatie herbouwen kost vaak 6 tot 18 maanden en vertraagt een urgente datacenter-exit als het niet losgekoppeld wordt.
- **Afhankelijkheden tussen applicaties over het hoofd zien**: een gerehoste applicatie in de cloud die intensief praat met een behouden (Retain) database on-premises loopt vast op netwerklatentie.
- **Retire overslaan**: gemiddeld blijkt 10 tot 20 procent van de servers in oude omgevingen niet meer nodig; deze meeverhuizen verspilt migratiebudget en beheertijd.

## Controle achteraf

- Heeft elke applicatie in het portfolio een expliciete 6R-classificatie, een eigenaar en een onderbouwing op kosten en risico's?
- Zijn de onderlinge netwerk- en data-afhankelijkheden in kaart gebracht zodat gekoppelde systemen in dezelfde migratiegolf meegaan?
- Zijn de licentievoorwaarden (zoals BYOL of SaaS-opzegtermijnen) gecontroleerd voor alle Rehost-, Replatform- en Replace-systemen?
- Is er voor Rehost-workloads een vervolgplan vastgelegd voor kostenoptimalisatie of modernisering na livegang?
---
id: ontwerp-multi-cloud-vs-single-cloud-afweging
title: Multi-cloud versus single-cloud strategie afwegen op kosten, complexiteit en portabiliteit
category: ontwerp
subcategory: Governance en advies
description: Besliskader om voor een organisatie objectief af te wegen of een single-cloud, hybride of multi-cloud strategie de beste keuze is.
kind: concept
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, Cloud, Governance]
tags: [multi-cloud, single-cloud, vendor-lock-in, portabiliteit, complexiteit, cloudstrategie, governance, finops]
wp: [P2-K1-W1, B1-K3-W1]
related: [cloudexit-portabiliteit-ontwerp, leveranciers-exitstrategie-vendor-lock-in, ontwerp-well-architected-framework-vijf-pijlers, ontwerp-sovereign-cloud-eu-data-residency]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Veel organisaties overwegen een multi-cloud strategie om afhankelijkheid van een enkele leverancier (vendor lock-in) te verkleinen of om per workload de beste clouddienst te kiezen. In de praktijk verhoogt multi-cloud echter de beheercomplexiteit, de beveiligingsrisico's en de kosten aanzienlijk. Dit artikel helpt om een nuchtere, onderbouwde strategische keuze te maken.

## Ontwerpprincipes en afwegingen

Onderscheid twee vormen van multi-cloud: *functionele multi-cloud* (verschillende workloads op verschillende clouds, bijvoorbeeld Microsoft 365/Azure voor kantoorautomatisering en AWS voor een specifiek dataplatform) en *portabele/actief-actief multi-cloud* (eenzelfde applicatie gelijktijdig draaien op twee clouds). De eerste vorm is vaak beheersbaar; de tweede is kostbaar en alleen zinvol bij extreme beschikbaarheids- of toezichtseisen.

| Aspect | Single-cloud (primaire cloud) | Functionele multi-cloud | Actief-actief multi-cloud |
| --- | --- | --- | --- |
| Benodigde teamkennis | Diepgaande kennis van 1 platform | Gescheiden teams of bredere opleiding | Zeer schaarse specialistische kennis |
| Beveiliging en IAM | Een centraal IAM- en beleidskader | Federatie en dubbel beleidsbeheer | Hoge kans op configuratiefouten en gaten |
| Korting en FinOps | Maximale volumekorting en reserveringen | Versnipperde spend over providers | Dubbele capaciteit + hoge egress-kosten |
| Snelheid van innovatie | Hoog (volledig benutten van PaaS) | Gemiddeld tot hoog per domein | Laag (beperkt tot kleinste gemene deler) |
| Exit- en continuiteitsrisico | Hoger (ondervangen via exitplan) | Gemiddeld (risico gespreid per domein) | Laagst voor platformuitval, hoog voor beheerfouten |

## Aanpak en sjabloon

Kies als uitgangspunt "Single-cloud tenzij..." en eis een harde zakelijke, wettelijke of technische aanleiding voordat je een tweede hyperscaler toevoegt. Beperk vendor lock-in liever via open standaarden (containers, Terraform, open-source databases) en een geteste exitstrategie dan door direct twee clouds parallel te beheren.

```text safe
Beslismatrix Single-cloud vs. Multi-cloud (weegfactoren 1-5)
1. Organisatieschaal en teamgrootte:
   - Minder dan 10 cloud-engineers -> Single-cloud sterk aanbevolen
   - Gescheiden productteams met eigen DevOps -> Functionele multi-cloud mogelijk
2. Wettelijke of toezichthouderseisen (bijv. DORA, NIS2):
   - Eis tot uitwijkplan/exitbaarheid -> Single-cloud + aantoonbaar cloud-exitplan volstaat vaak
   - Harde eis tot onafhankelijke tweede provider -> Multi-cloud of hybride uitwijk nodig
3. Functionele noodzaak:
   - Unieke dienst nodig (bijv. specifieke AI/analytics-stack) die primaire cloud mist?
   - Zo ja: isoleer die workload als functionele multi-cloud met centrale SSO en SIEM-logging.
4. Kosten- en risicocheck:
   - Bereken extra opleidingskosten, dubbele landing zones, netwerkkoppelingen en egress-verkeer.
```

## Voorbeeld

Een Nederlandse onderwijsstichting met 600 medewerkers en een IT-team van 8 beheerders overweegt om naast Microsoft Azure ook AWS en Google Cloud in te zetten om "niet afhankelijk te zijn van Microsoft". De architect werkt het advies uit voor het college van bestuur.

```text output
Adviesrapport Cloudstrategie Onderwijsstichting:
- Huidige situatie: Microsoft 365 + Entra ID + 15 workloads in Azure; 2 gecertificeerde cloudbeheerders.
- Analyse Multi-cloud:
  * Extra jaarlijkse kosten dubbele landing zone, training en tooling: ca. EUR 95.000/jaar.
  * Risico: versnippering van security-monitoring en verlies van diepgaande platformkennis.
- Gekozen strategie: "Single-cloud primair (Azure) + gecontroleerde portabiliteit"
  * Maatwerk-webapplicaties draaien in standaard Docker-containers met PostgreSQL.
  * Infrastructuur volledig vastgelegd in Terraform (IaC).
  * Jaarlijks geteste back-upexport naar een onafhankelijke Europese object-storageprovider.
- Conclusie: Vendor-risico beheerst zonder de hoge beheerlast van een volledige tweede hyperscaler.
```

## Veelvoorkomende fouten

- **Multi-cloud verwarren met hoge beschikbaarheid**: een storing ontstaat vaker door een foutieve configuratie of deployment in een te complexe multi-cloudomgeving dan door uitval van een complete hyperscaler.
- **Alleen naar de laagste gemeenschappelijke deler bouwen**: door alle PaaS-diensten te mijden uit angst voor lock-in verlies je precies de productiviteit en beveiliging waarvoor je naar de cloud ging.
- **Egress-kosten en netwerkvertraging vergeten**: data heen en weer sturen tussen twee cloudproviders is traag en wordt per gigabyte fors doorbelast.
- **Geen centrale governance over beide clouds**: als teams zelfstandig een tweede cloud afnemen zonder centrale IAM, logging en kostenbewaking ontstaat schaduw-IT.

## Controle achteraf

- Is de keuze voor single-cloud of multi-cloud onderbouwd met een totale kostenberekening (inclusief training, beheer en dubbele security-tooling)?
- Zijn identiteitsbeheer (SSO/MFA) en security-logging (SIEM) gecentraliseerd als er meerdere cloudproviders worden gebruikt?
- Is er bij een single-cloud keuze een concreet, periodiek getoetst exit- en portabiliteitsplan aanwezig?
- Sluit de gekozen strategie realistisch aan bij de omvang en het kennisniveau van het eigen beheerteam?
---
id: ontwerp-cloud-autoscaling-elasticiteit-ontwerp
title: Horizontaal en verticaal autoscalen ontwerpen met drempelwaarden, cooldowns en kostenplafonds
category: ontwerp
subcategory: Cloudontwerp
description: Ontwerprichtlijnen voor het veilig inrichten van autoscaling met realistische schaalregels, cooldown-periodes en harde kostenbegrenzing.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Cloud, Prestaties]
tags: [autoscaling, elasticiteit, horizontaal-schalen, verticaal-schalen, cooldown, kostenplafond, belastingstest, stateless]
wp: [P2-K1-W1, P2-K2-W1]
related: [ontwerp-serverless-vs-containers-vs-vms, ontwerp-cloud-finops-kostenbeheersing-reserveringen, ontwerp-well-architected-framework-vijf-pijlers, cloudkosten-governance-tags-budgetten]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Autoscaling zorgt ervoor dat een cloudapplicatie automatisch extra capaciteit bijplaatst bij drukte en weer afschaalt wanneer het rustig is. Zonder goed ontwerp leidt autoscaling echter tot instabiel "flapping"-gedrag, trage reactie tijdens pieken of onverwacht hoge rekeningen door een DDoS-aanval of softwarefout.

## Ontwerpprincipes en afwegingen

Maak eerst onderscheid tussen verticaal schalen (scale-up: zwaardere VM met meer CPU/RAM) en horizontaal schalen (scale-out: extra instanties achter een load balancer). Verticaal schalen veroorzaakt meestal een herstart en kent een fysiek plafond. Horizontaal schalen heeft de voorkeur voor elastische cloudworkloads, maar vereist dat de applicatie *stateless* is (sessies en bestanden staan extern in Redis of objectopslag).

| Schaalstrategie | Werking | Reactietijd | Geschikt voor | Aandachtspunt |
| --- | --- | --- | --- | --- |
| Reactief (metriek-gestuurd) | Schaalt op CPU, geheugen, HTTP-wachtrij of queue-lengte | 1 tot 5 minuten | Onvoorspelbare variatie in gebruikersverkeer | Te late reactie bij plotselinge flash-pieken |
| Gepland (scheduled) | Schaalt op vaste tijdstippen vooraf op en af | Direct (proactief) | Voorspelbare patronen (kantooruren, maandafsluiting) | Vangt onverwachte pieken buiten schema niet op |
| Voorspellend (predictive) | Gebruikt historische trends om vooraf bij te schalen | Proactief | Stabiele seizoens- en weekpatronen | Vereist voldoende historische meetdata |
| Verticaal (scale-up) | Verhoogt CPU/RAM of database-tier | Herstart (minuten) | Legacy applicaties en relationele databases | Beperkt maximum en korte onderbreking |

## Aanpak en sjabloon

Stel elke schaalregel asymmetrisch in: schaal relatief snel op om traagheid te voorkomen, maar schaal langzamer en met een bredere marge weer af om klapperen (flapping) te vermijden. Stel altijd een hard minimum (voor redundantie over zones) en een hard maximum (kostenplafond) in.

```yaml
# Ontwerpsjabloon Autoscaling-profiel (horizontaal)
workload: web-frontend-prod
architectuur: stateless-containers
instanties:
  minimum: 2          # Altijd verdeeld over minimaal 2 Availability Zones
  standaard: 2
  maximum: 10         # Hard kostenplafond (max ca. EUR 900/maand bij 100% piek)
schaalregels:
  scale_out:
    metriek: avg_cpu_percent
    drempel: ">= 70% gedurende 3 minuten"
    actie: "+2 instanties"
    cooldown: "3 minuten"
  scale_in:
    metriek: avg_cpu_percent
    drempel: "<= 35% gedurende 10 minuten"
    actie: "-1 instantie"
    cooldown: "10 minuten"
gepland_profiel:
  werkdagen_08_00: "minimum verhogen naar 4 voor ochtendpiek"
  werkdagen_19_00: "minimum verlagen naar 2 voor avond/nacht"
beveiliging:
  budget_alert: "80% en 100% van maandbudget naar FinOps en Beheer"
```

## Voorbeeld

Een Nederlandse webshop in tuinartikelen (MKB) krijgt tijdens zonnige lenteweekenden en nieuwsbriefacties binnen tien minuten vijf keer zoveel bezoekers. De webapplicatie draait stateless op container-instanties met Redis voor winkelwagens en een managed PostgreSQL-database.

```text output
Autoscaling-ontwerp Webshop (lenteactie):
- Basisbezetting (nacht/rustig): 2 instanties verdeeld over AZ1 en AZ2 (ca. 400 gelijktijdige gebruikers)
- Geplande schaling nieuwsbrief (vrijdag 09:45): minimum vooraf naar 5 instanties
- Reactieve schaalregel:
  * Scale-out: bij > 65% CPU of > 40 wachtende HTTP-verzoeken per instantie (2 min) -> +2 instanties
  * Scale-in:  bij < 30% CPU (10 min) -> -1 instantie
  * Maximum:   12 instanties (berekend op max 350 database-connecties via PgBouncer connection pooler)
- Resultaat belastingstest: responstijd blijft onder 350 ms bij 2500 bezoekers; na actie schaalt
  omgeving binnen 25 minuten terug naar 2 instanties (48% kostenbesparing t.o.v. vaste piekcapaciteit).
```

## Veelvoorkomende fouten

- **Te nauwe marge tussen scale-out en scale-in**: opschalen bij 70% CPU en afschalen bij 65% CPU veroorzaakt continu starten en stoppen van instanties (flapping).
- **Geen rekening houden met downstream-knelpunten**: twintig extra webservers starten heeft geen zin als de achterliggende database vastloopt op het maximum aantal connecties.
- **Stateful sessies op de lokale schijf bewaren**: zodra een instantie wordt afgeschaald verliezen gebruikers hun inlogsessie of winkelwagen.
- **Geen hard maximum of budgetalarm instellen**: een oneindige lus in de code of een ongefilterde aanval kan de omgeving onbeperkt opschalen met hoge kosten als gevolg.

## Controle achteraf

- Is de applicatie volledig stateless getest door tijdens actieve sessies handmatig een instantie uit te schakelen?
- Zijn de opstarttijd (warm-up) van een nieuwe instantie en de gekozen cooldown-tijd op elkaar afgestemd?
- Is het maximaal aantal instanties getoetst tegen zowel het maandbudget als de limieten van de database en externe API's?
- Zijn de schaalregels aantoonbaar gevalideerd met een geautomatiseerde belastingstest voor livegang?
---
id: ontwerp-serverless-vs-containers-vs-vms
title: Compute-model kiezen in de cloud: VM's, containers (PaaS/K8s) of serverless functions
category: ontwerp
subcategory: Cloudontwerp
description: Besliskader om voor elke cloudworkload het best passende compute-model te kiezen op basis van beheerlast, schaalgedrag, kosten en portabiliteit.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Cloud]
tags: [compute, serverless, containers, kubernetes, virtual-machines, paas, iaas, architectuurkeuze]
wp: [P2-K1-W1, P2-K2-W1]
related: [cloudmodellen-iaas-paas-saas-hybride, ontwerp-cloud-migratie-6r-strategie, ontwerp-cloud-autoscaling-elasticiteit-ontwerp, ontwerp-cloud-shared-responsibility-matrix]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In de cloud kun je applicaties draaien op virtuele machines (IaaS), containerplatformen (zoals managed Kubernetes of Container Apps) of serverless functions (FaaS). Een verkeerde keuze leidt tot onnodige beheerlast bij VM's, over-engineering met Kubernetes voor een eenvoudige website, of hoge kosten en time-outs bij serverless. Dit artikel biedt een praktisch keuzemodel.

## Ontwerpprincipes en afwegingen

De keuze voor een compute-model is een afweging tussen controle en beheerlast. Hoe hoger je in de abstractielaag komt (van VM naar container naar serverless), hoe meer de cloudprovider overneemt (patching, schalen, redundantie), maar hoe strikter ook de technische randvoorwaarden voor je applicatie worden.

| Criterium | Virtuele Machines (IaaS) | Containers (PaaS / K8s) | Serverless Functions (FaaS) |
| --- | --- | --- | --- |
| Beheerlast OS en runtime | Hoog (zelf patchen en harden) | Laag tot gemiddeld (image-beheer) | Zeer laag (provider beheert runtime) |
| Schaalgedrag | Minuten (horizontaal/verticaal) | Seconden (zeer flexibel) | Milliseconden tot seconden (tot nul) |
| Kostenmodel | Vast per uur (ook bij stilstand) | Per gereserveerde vCPU/RAM of pod | Per uitvoering en milliseconde |
| Portabiliteit | Gemiddeld (image-conversie nodig) | Hoog (standaard OCI-containers) | Laag (specifieke triggers en SDK's) |
| Typische toepassing | Legacy COTS, Windows-apps, eigen DB | Microservices, API's, moderne webapps | Event-driven taken, webhooks, integraties |

## Aanpak en sjabloon

Kies het eenvoudigste compute-model dat aan de functionele en niet-functionele eisen voldoet. Begin niet automatisch met een eigen Kubernetes-cluster als een managed container-PaaS (zoals Azure Container Apps of AWS ECS Fargate) volstaat; Kubernetes vraagt structureel specialistisch beheer voor upgrades, netwerkbeleid en security.

```text safe
Beslisboom Compute-keuze (ontwerpsjabloon)
1. Betreft het een standaardpakket (COTS) dat volledige OS-toegang of Windows-services vereist?
   -> Kies VIRTUELE MACHINES (IaaS) met geautomatiseerde patching en back-up.
2. Is de workload kortdurend (< 5-10 min), event-driven en vaak inactief (spiky traffic)?
   -> Kies SERVERLESS FUNCTIONS (let op cold starts en time-outlimieten).
3. Is het een moderne webapplicatie of API zonder complexe cluster-eisen?
   -> Kies MANAGED PAAS / CONTAINER APPS (hoge productiviteit, lage beheerlast).
4. Heb je tientallen microservices, strikte portabiliteitseisen en een ervaren platformteam?
   -> Kies MANAGED KUBERNETES (AKS/EKS/GKE) met centrale ingress en GitOps.
5. Controleer altijd:
   - Zijn cold starts acceptabel voor de gebruiker? (Zo niet: gebruik pre-warmed/containers)
   - Is 24/7 hoge belasting aanwezig? (Dan zijn containers/VM's vaak goedkoper dan serverless)
```

## Voorbeeld

Een middelgroot accountantskantoor bouwt een nieuw klantportaal voor het aanleveren en verwerken van jaarrekeningen, naast een bestaand financieel legacy-pakket. Het IT-team bestaat uit vier beheerders en twee externe ontwikkelaars.

```text output
Compute-architectuur Accountantskantoor:
1. Bestaand financieel pakket (Windows Server + lokaal COM-component):
   - Keuze: Virtuele Machine (IaaS) met gereserveerde instantie (3 jaar).
   - Reden: Leverancier ondersteunt uitsluitend Windows Server OS.

2. Klantportaal en REST-API (24/7 bereikbaar, voorspelbare kantooruren):
   - Keuze: Managed Container PaaS (geen eigen Kubernetes-cluster).
   - Reden: Snelle CI/CD-uitrol en schaling zonder complex K8s-clusterbeheer voor klein team.

3. Automatische PDF-factuurherkenning na upload (alleen actief bij bestandsupload):
   - Keuze: Serverless Function getriggerd door Object Storage-event.
   - Reden: Verwerkt 15.000 bestanden/maand voor minder dan EUR 15/maand; schaalt terug naar nul.
```

## Veelvoorkomende fouten

- **Kubernetes inzetten voor drie eenvoudige applicaties**: het beheren van K8s-upgrades, ingress, RBAC en netwerkpolicies kost vaak meer tijd dan het bouwen van de applicaties zelf.
- **Serverless gebruiken voor langlopende 24/7 batchprocessen**: naast time-outproblemen betaal je bij continu hoog verbruik vaak fors meer dan voor een kleine container of VM.
- **Cold starts negeren bij interactieve applicaties**: een serverless functie die na inactiviteit 3 seconden moet opstarten geeft een merkbaar trage gebruikerservaring op een klantportaal.
- **Container-images niet patchen**: hoewel de cloudprovider de onderliggende host beheert, blijft jouw team verantwoordelijk voor kwetsbaarheden in de basis-image en applicatiebibliotheken.

## Controle achteraf

- Sluit de beheercomplexiteit van het gekozen compute-model aan bij de huidige kennis en capaciteit van het beheerteam?
- Zijn de maandkosten bij zowel rustig gebruik als piekbelasting doorgerekend voor de twee beste alternatieven?
- Is voor elke gekozen laag duidelijk wie verantwoordelijk is voor OS-patching, runtime-updates en image-scanning?
- Zijn limieten zoals maximale uitvoeringstijd, geheugengrenzen en cold-startgedrag getoetst tegen de applicatie-eisen?
---
id: ontwerp-cdn-waf-edge-caching-architectuur
title: Edge-architectuur ontwerpen met CDN, WAF en DDoS-bescherming voor publieke webapplicaties
category: ontwerp
subcategory: Securityarchitectuur
description: Ontwerppatroon om publieke webapplicaties snel en weerbaar te maken met een combinatie van Content Delivery Network, Web Application Firewall en DDoS-mitigatie.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Cloud, Security, Netwerk]
tags: [cdn, waf, ddos, edge-caching, tls, owasp, webbeveiliging, origin-bescherming]
wp: [P2-K1-W1, P2-K2-W1]
related: [ontwerp-private-endpoints-vs-service-endpoints, ontwerp-cloud-autoscaling-elasticiteit-ontwerp, ontwerp-well-architected-framework-vijf-pijlers, ontwerp-sovereign-cloud-eu-data-residency]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Publieke webapplicaties en API's staan direct bloot aan volumetrische DDoS-aanvallen, geautomatiseerde bots en applicatieaanvallen (OWASP Top 10). Door een edge-laag met Content Delivery Network (CDN), Web Application Firewall (WAF) en DDoS-bescherming voor je applicatie te plaatsen, vang je schadelijk verkeer ver van je eigen servers af en verbeter je tegelijkertijd de laadtijd voor eindgebruikers.

## Ontwerpprincipes en afwegingen

Een goede edge-architectuur werkt volgens het principe van gelaagde verdediging (defense-in-depth). Statische inhoud wordt direct vanaf wereldwijde of Europese edge-locaties (PoP's) geleverd, terwijl dynamisch verkeer eerst door de WAF wordt geïnspecteerd voordat het de origin-server bereikt. Cruciaal hierbij is *origin shielding*: de achterliggende server mag geen verkeer rechtstreeks vanaf het internet accepteren, maar uitsluitend vanaf de edge-laag.

| Component | Primaire functie | Beschermt tegen | Belangrijk ontwerpcriterium |
| --- | --- | --- | --- |
| DDoS-bescherming (L3/L4) | Absorberen van massaal netwerkverkeer | SYN-floods, UDP-amplificatie | Automatische detectie en voldoende netwerkcapaciteit |
| CDN (Edge Caching) | Cachen van statische content dicht bij gebruiker | Overbelasting van origin bij pieken | Cache-Control headers juist instellen (nooit PII cachen) |
| WAF (Laag 7) | Inspecteren van HTTP/HTTPS-verzoeken | SQL-injectie, XSS, bots, credential stuffing | Eerst in detectiemodus (logging) testen voor blokkeren |
| TLS-terminatie & Origin Lock | Versleuteling (TLS 1.2/1.3) en origin-afscherming | Afluisteren en direct omzeilen van de WAF | Origin afschermen via Private Link, mTLS of IP-allowlist |

## Aanpak en sjabloon

Richt de edge-laag stapsgewijs in zodat legitieme gebruikers niet worden geblokkeerd. Scherm het echte IP-adres van de origin-server volledig af en controleer welke gegevens in de cache mogen worden opgeslagen.

```text safe
Ontwerpchecklist Edge-architectuur (CDN + WAF + DDoS)
1. Verkeerspad en TLS:
   - Publieke DNS wijst uitsluitend naar het Anycast-adres van de CDN/WAF-edge
   - Forceer HTTPS (HSTS) en TLS 1.2/1.3 op zowel edge als verbinding edge -> origin (end-to-end)
2. Origin-bescherming (voorkom WAF-bypass):
   - Voorkeur: koppeling van Edge naar Origin via Private Endpoint / Private Link
   - Alternatief: firewall op origin laat alleen edge-IP-ranges + geheime custom header of mTLS toe
3. WAF-beleid inrichten:
   - Activeer beheerde OWASP-regelset + rate limiting (bijv. max 100 req/min op /login)
   - Fase 1 (2 weken): Prevention uit, Detection aan -> false positives analyseren en tunen
   - Fase 2 (productie): Prevention aan + centrale logging naar SIEM
4. Caching-beleid:
   - Cache alleen publieke statische assets (/static/*, afbeeldingen, CSS/JS) met duidelijke TTL
   - Stuur "Cache-Control: no-store, private" op alle gepersonaliseerde en ingelogde pagina's
```

## Voorbeeld

Een Nederlands ziekenhuis vernieuwt zijn publieke website en het gekoppelde patiëntenportaal. Tijdens vaccinatiecampagnes en landelijke nieuwsberichten ontstaan plotselinge bezoekerspieken, terwijl het portaal strikt beveiligd moet zijn tegen aanvallen en datalekken.

```text output
Edge-ontwerp Ziekenhuisportaal:
- Domein 1 (www.ziekenhuis.nl - publieke informatie):
  * CDN-caching actief op statische pagina's en media (cache hit ratio: 88%, 8x minder origin-load).
  * WAF in Prevention-modus met OWASP Core Rule Set en bot-mitigatie.

- Domein 2 (mijn.ziekenhuis.nl - ingelogd patiëntenportaal):
  * Caching volledig uitgeschakeld (Cache-Control: no-store) ter voorkoming van sessielekken.
  * WAF actief met strikte rate limiting op inlog- en DigiD-callback-endpoints.
  * Origin-koppeling uitsluitend via Private Endpoint naar de interne applicatie-gateway.

- Compliance: Edge-logging geanonimiseerd (IP-maskering) en opgeslagen binnen EU-regio.
```

## Veelvoorkomende fouten

- **Origin-server publiek bereikbaar laten**: aanvallers vinden het oorspronkelijke IP-adres via oude DNS-records of certificaatlogs en omzeilen zo de volledige WAF en DDoS-bescherming.
- **Gepersonaliseerde pagina's per ongeluk cachen**: zonder correcte `Cache-Control: private, no-store` headers kan gebruiker B een gecachte pagina met gegevens van gebruiker A te zien krijgen.
- **WAF direct in blokkeermodus zetten zonder testfase**: legitieme formulieren, PDF-uploads of API-koppelingen worden geblokkeerd door false positives, wat leidt tot storingen.
- **Vergeten dat de edge-laag ook onder AVG valt**: bij TLS-terminatie ziet de CDN/WAF-provider het onversleutelde webverkeer; een verwerkersovereenkomst en EU-verwerking zijn dus noodzakelijk.

## Controle achteraf

- Test of directe verbindingen naar het oorspronkelijke IP-adres of de interne hostnaam van de origin-server worden geweigerd.
- Controleer met browser-devtools of `curl -I` dat statische assets een `HIT`-header geven en ingelogde pagina's `no-store` en `MISS`/`BYPASS` tonen.
- Verifieer of WAF-blokkades en rate-limit-events binnen enkele minuten zichtbaar zijn in de centrale SIEM-monitoring.
- Controleer of de TLS-configuratie op de publieke edge minimaal scoort op moderne richtlijnen (TLS 1.2/1.3, geen zwakke ciphers).
---
id: ontwerp-cloud-shared-responsibility-matrix
title: Shared Responsibility Model vertalen naar concrete beheertaken voor IaaS, PaaS en SaaS
category: ontwerp
subcategory: Beheerprocessen
description: Praktische vertaling van het Shared Responsibility Model naar een concrete RACI- en beheermatrix voor IaaS-, PaaS- en SaaS-diensten.
kind: template
platform: Platformonafhankelijk
difficulty: beginner
tech: [Architectuur, Cloud, Governance, Security]
tags: [shared-responsibility, iaas, paas, saas, raci, cloudbeheer, beveiliging, compliance]
wp: [P2-K1-W1, B1-K2-W2]
related: [cloudmodellen-iaas-paas-saas-hybride, ontwerp-well-architected-framework-vijf-pijlers, ontwerp-sovereign-cloud-eu-data-residency, avg-gdpr-privacy-voor-it-beheer]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een van de grootste risico's bij cloudadoptie is de aanname dat de cloudprovider "alles wel regelt" op het gebied van beveiliging en back-ups. Het Shared Responsibility Model maakt duidelijk waar de verantwoordelijkheid van de leverancier stopt en die van de klant begint. Door dit model per clouddienst te vertalen naar concrete beheertaken voorkom je blinde vlekken tussen interne teams en externe leveranciers.

## Ontwerpprincipes en afwegingen

De scheidslijn verschuift per servicemodel (IaaS, PaaS, SaaS). De fysieke beveiliging van het datacenter ligt altijd bij de cloudprovider, terwijl de verantwoordelijkheid voor data, classificatie, identiteiten en toegangsbeheer (wie mag waarbij?) altijd bij de afnemende organisatie blijft — ook bij volledige SaaS-oplossingen.

| Beheerdomein | On-premises | IaaS (bijv. VM's) | PaaS (bijv. Managed DB) | SaaS (bijv. M365/CRM) |
| --- | --- | --- | --- | --- |
| Datacenter, stroom en hardware | Klant | Provider | Provider | Provider |
| Hypervisor en fysiek netwerk | Klant | Provider | Provider | Provider |
| Besturingssysteem en OS-patching | Klant | Klant | Provider | Provider |
| Netwerk- en firewallconfiguratie | Klant | Klant | Gedeeld (Klant: regels/PE) | Provider (Klant: IP/CA) |
| Applicatieconfiguratie en back-up | Klant | Klant | Klant (retentie/hersteltest) | Klant (retentie/export) |
| Identiteiten, MFA en rechten (IAM) | Klant | Klant | Klant | Klant |
| Data, eigenaarschap en AVG | Klant | Klant | Klant | Klant |

## Aanpak en sjabloon

Gebruik het algemene model alleen als startpunt en maak per afgenomen clouddienst een concrete verantwoordelijkheidsmatrix (RACI). Betrek hierbij ook eventuele managed service providers (MSP's), omdat de rol van "Klant" in de praktijk vaak verdeeld is over interne IT, functioneel beheer en een externe beheerpartner.

```text safe
Sjabloon Beheermatrix per Clouddienst (invulformat)
Dienstnaam: <bijv. Microsoft 365 / Managed PostgreSQL>
Model:      <IaaS | PaaS | SaaS>
Rollen:     P = Cloudprovider | I = Interne IT | F = Functioneel Beheer | M = MSP

Taak                                    | Uitvoerend (R) | Eindverantw. (A) | Controlefrequentie
----------------------------------------+----------------+------------------+-------------------
Fysieke beveiliging en hardware-herstel | P              | P (via SOC2/ISO) | Jaarlijkse audit
OS-updates en kwetsbaarheidsbeheer      | I of M (IaaS)  | I                | Maandelijks
Aanmaken/intrekken gebruikers en MFA    | F / I          | I                | Continu + kwartaal
Back-upconfiguratie en hersteltest      | I of M         | I                | Kwartaaltest
Beheer Conditional Access / firewall    | I              | I                | Bij elke wijziging
Monitoring auditlogs en security-alerts | M / SOC        | I                | Dagelijks / 24x7
```

## Voorbeeld

Een Nederlands waterschap neemt een nieuw SaaS-zaaksysteem af naast een bestaande IaaS-omgeving voor GIS-kaartenservers. Voor livegang stelt de architect samen met de CISO en de leverancier de concrete takenverdeling op.

```text output
Vastgestelde Takenverdeling Waterschap:
1. SaaS-Zaaksysteem:
   - Provider: beschikbaarheid platform (99,9%), OS/applicatie-patching, platform-back-up (alleen DR).
   - Waterschap (IT): SSO-koppeling met Entra ID, afdwingen MFA, export/archivering voor Archiefwet,
     kwartaalcontrole op beheerdersrechten en jaarlijkse beoordeling van de ISAE 3402-verklaring.
   - Afspraak bij gebruikersfout: Waterschap gebruikt eigen dagelijkse SaaS-export voor herstel op recordniveau.

2. IaaS GIS-servers:
   - Provider: onderliggende hosts, fysieke opslag en netwerkhardware.
   - MSP (in opdracht van Waterschap): Windows-patching, EDR-agent, NSG-regels en VM-back-ups.
   - Waterschap (IT): eindverantwoordelijk (Accountable) voor naleving BIO en maandelijkse patchrapportage.
```

## Veelvoorkomende fouten

- **Aannemen dat SaaS automatisch langetermijn-back-ups biedt**: de meeste SaaS-leveranciers bieden alleen platformherstel bij eigen storingen, geen herstel na ransomware of per ongeluk verwijderde gegevens door een gebruiker.
- **Compliance uitbesteden aan de cloudprovider**: een ISO 27001-certificaat van de leverancier betekent niet dat jouw inrichting automatisch voldoet aan de AVG, BIO of NIS2.
- **Gedeelde verantwoordelijkheid niet splitsen bij inzet van een MSP**: als niet is vastgelegd of de klant of de MSP de firewallregels en MFA-uitzonderingen beheert, doet niemand het.
- **Verouderde matrix na uitbreiding van diensten**: wanneer een organisatie naast IaaS nieuwe PaaS- of AI-diensten activeert, schuiven verantwoordelijkheden zonder dat de beheerprocessen meegroeien.

## Controle achteraf

- Is voor elke bedrijfskritieke IaaS-, PaaS- en SaaS-dienst een getekende verantwoordelijkheidsmatrix opgenomen in het beheerdossier (DAP)?
- Is expliciet vastgelegd wie verantwoordelijk is voor back-up en herstel bij gebruikersfouten of ransomware binnen SaaS-omgevingen?
- Worden de onafhankelijke auditrapporten (zoals SOC 2 Type II of ISO 27001) van de cloudprovider jaarlijks opgevraagd en beoordeeld?
- Zijn alle beheertaken van de klantzijde (MFA, logging, toegangsreview) belegd bij een concrete interne rol of gecontracteerde MSP?
---
id: ontwerp-sovereign-cloud-eu-data-residency
title: Datasoevereiniteit, EU-dataresidency en klantbeheerde sleutels (CMK/BYOK) in cloudontwerp
category: ontwerp
subcategory: Securityarchitectuur
description: Ontwerpkader om datasoevereiniteit en EU-dataresidency technisch en juridisch te borgen met regiobeleid, klantbeheerde encryptiesleutels en exitvoorbereiding.
kind: reference
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, Cloud, Security, Governance]
tags: [datasoevereiniteit, data-residency, cmk, byok, hyok, encryptie, avg, cloud-act]
wp: [P2-K1-W1, B1-K3-W1]
related: [ontwerp-cloud-regio-availability-zones, avg-gdpr-privacy-voor-it-beheer, cloudexit-portabiliteit-ontwerp, leveranciers-exitstrategie-vendor-lock-in]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voor Nederlandse overheden, zorginstellingen en kritieke sectoren is het niet genoeg om data "ergens in de cloud" op te slaan. Wetgeving zoals de AVG, BIO en NIS2 en zorgen over buitenlandse toegang (zoals de Amerikaanse CLOUD Act) vragen om aantoonbare controle over waar data staat, wie erbij kan en hoe snel de organisatie onafhankelijk kan bewegen.

## Ontwerpprincipes en afwegingen

Onderscheid drie lagen van soevereiniteit: *dataresidency* (de fysieke opslaglocatie binnen de EU/EER), *operationele soevereiniteit* (wie het platform beheert en support levert) en *technische/juridische soevereiniteit* (bescherming tegen ongeautoriseerde toegang door derden via eigen sleutelbeheer en open standaarden). Hoe zwaarder het encryptiemodel, hoe sterker de technische bescherming, maar ook hoe groter het risico dat je bij sleutelverlies zelf niet meer bij je data kunt.

| Encryptiemodel | Waar staat de sleutel? | Bescherming tegen provider-inzage | Beheercomplexiteit | Aandachtspunt |
| --- | --- | --- | --- | --- |
| PMK (Provider-Managed Key) | Bij de cloudprovider | Laag (provider kan ontsleutelen) | Zeer laag | Standaardinstelling; voldoende voor publieke data |
| CMK / BYOK (Customer-Managed) | In HSM/Key Vault onder klantbeheer | Gemiddeld (klant kan sleutel intrekken) | Gemiddeld | Sleutel leeft nog in cloud-HSM tijdens gebruik |
| HYOK (Hold Your Own Key) | In eigen on-premises/EU-HSM | Hoog (provider bezit sleutel nooit) | Hoog | Beperkte ondersteuning in PaaS/SaaS; latentie |
| Confidential Computing | Versleuteld in gebruik (hardware-enclave) | Zeer hoog (ook bescherming in geheugen) | Hoog | Hogere compute-kosten en specifieke VM-types |

## Aanpak en sjabloon

Classificeer eerst welke datasets daadwerkelijk hoge soevereiniteitseisen hebben (zoals bijzondere persoonsgegevens of staatsgeheimen), zodat je zware maatregelen gericht inzet. Combineer altijd juridische afspraken (verwerkersovereenkomst, EU Data Boundary) met technische maatregelen (regiobeleid, CMK/HYOK en logging van supporttoegang).

```text safe
Ontwerpchecklist Datasoevereiniteit (EU & Sleutelbeheer)
1. Dataresidency technisch afdwingen:
   - Beleidsregel (Policy/SCP): alleen uitrol toestaan in goedgekeurde EU-regio's
   - Controleer ook secundaire stromen: back-ups, diagnostische logs, supporttickets en AI-prompts
2. Sleutelbeheer inrichten (CMK / BYOK):
   - Genereer hoofdsleutel op eigen FIPS 140-2/3 HSM en importeer veilig (BYOK)
   - Stel soft-delete en purge-protection verplicht in op de Key Vault/KMS
   - Definieer jaarlijkse sleutelrotatie en een offline noodkopie van de sleutel in een kluis
3. Operationele controle:
   - Activeer Customer Lockbox (expliciete goedkeuring vereist voordat cloud-support data ziet)
   - Log alle sleuteltoegang (Key Vault auditlogs) richting het eigen SIEM
4. Juridische en exit-borging:
   - Voer een Data Transfer Impact Assessment (DTIA) en DPIA uit
   - Borg dat data in open formaten (SQL-dump, Parquet, JSON) exporteerbaar blijft voor exit
```

## Voorbeeld

Een Nederlandse zorgkoepel slaat medische dossiers en onderzoeksdata op in de cloud. De Functionaris Gegevensbescherming (FG) eist dat alle patiëntgegevens binnen de EU blijven, dat de zorgkoepel zelf de encryptiesleutels beheert en dat cloud-supportmedewerkers nooit zonder expliciete toestemming toegang krijgen.

```text output
Soevereiniteitsontwerp Zorgkoepel:
- Regiobeleid    : Uitsluitend West-Europa (NL) en Duitsland-West-Centraal toegestaan via Policy.
- Data-in-rust   : Versleuteld met CMK (BYOK) gegenereerd op eigen on-premises HSM; sleutelrotatie
                   elke 12 maanden; purge-protection actief om per ongeluk wissen te voorkomen.
- Supporttoegang : Customer Lockbox geactiveerd -> elk supportverzoek vereist goedkeuring door
                   CISO-team met maximale geldigheid van 4 uur.
- Logging        : Alle toegang tot de Key Vault en opslagaccounts wordt direct doorgestuurd naar
                   het Europese SIEM van het SOC.
- Evaluatie      : DPIA en DTIA goedgekeurd door FG; jaarlijkse test van sleutelherstel ingepland.
```

## Veelvoorkomende fouten

- **CMK activeren zonder back-up of purge-protection**: als een beheerder de klantbeheerde sleutel per ongeluk verwijdert zonder herstelkopie, is alle versleutelde data definitief onleesbaar.
- **Alleen naar database-opslag kijken en metadata vergeten**: diagnostische logs, crashdumps, facturatiegegevens en supportbijlagen kunnen ongemerkt buiten de EU worden verwerkt.
- **Denken dat EU-dataresidency buitenlandse wetgeving volledig uitsluit**: een Amerikaanse cloudprovider blijft onder buitenlandse wetgeving vallen; aanvullende encryptie (HYOK/client-side) of een Europese sovereign cloud kan bij zeer gevoelige data nodig zijn.
- **Sleutelbeheer niet testen op herstel**: een offline opgeslagen BYOK-sleutel die nooit in een testomgeving is teruggezet, biedt schijnveiligheid.

## Controle achteraf

- Is via cloud-policy technisch geblokkeerd dat resources of back-ups buiten goedgekeurde EU-regio's worden aangemaakt?
- Zijn soft-delete, purge-protection en een geteste offline herstelprocedure ingericht voor alle klantbeheerde sleutels (CMK/BYOK)?
- Is gecontroleerd of ook logging, monitoring en eventuele AI-koppelingen binnen de gestelde EU-grenzen blijven?
- Zijn de DPIA, DTIA en de verwerkersovereenkomst goedgekeurd door de jurist of Functionaris Gegevensbescherming voor livegang?
