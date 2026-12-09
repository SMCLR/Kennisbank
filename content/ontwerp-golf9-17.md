---
id: ontwerp-cloud-kostenallocatie-showback-chargeback
title: Cloudkosten toerekenen met tagging, showback en chargeback
category: ontwerp
subcategory: Cloudontwerp
description: Ontwerpkader voor het transparant toerekenen van cloudkosten aan afdelingen en projecten via verplichte tags, showback-rapportages en chargeback-doorbelasting.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, FinOps, Cloud]
tags: [finops, kostenallocatie, showback, chargeback, tagging, kostenplaats, cloudgovernance, gedeelde-kosten]
wp: [P2-K1-W1, B1-K2-W2]
related: [cloudkosten-governance-tags-budgetten, ontwerp-cloud-finops-kostenbeheersing-reserveringen, ontwerp-finops-unit-economics-kosten-per-gebruiker, ontwerp-budgetbewaking-anomalie-alerts-cloud]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In veel organisaties belandt de maandelijkse cloudfactuur op één centrale IT-kostenplaats. Afdelingen die extra virtuele machines, opslag of AI-diensten afnemen merken financieel niets van hun verbruik, waardoor kosten onbeheerst groeien. Met een goed ontworpen kostenallocatiemodel koppel je verbruik via verplichte tags en accounts aan eigenaren, maak je uitgaven zichtbaar met showback en belast je kosten eventueel direct door met chargeback.

## Ontwerpprincipes en afwegingen

Kostenallocatie werkt het best in groeistappen. Begin met technische toewijzing via een strakke account- of subscriptiestructuur aangevuld met verplichte resource-tags. Pas daarna kies je tussen showback (inzicht zonder interne facturatie) en chargeback (daadwerkelijke interne doorbelasting). Voor gedeelde platformdiensten zoals centrale firewalls, DNS, SIEM en netwerkhubs leg je vooraf een vaste verdeelsleutel vast.

| Allocatiemodel | Werking | Voordeel | Nadeel en aandachtspunt |
| --- | --- | --- | --- |
| Centrale IT-pot | Alle cloudkosten op één IT-budget | Minimale administratie | Geen eigenaarschap bij afdelingen, snelle kostengroei |
| Showback | Maandelijkse rapportage per kostenplaats zonder doorbelasting | Creëert bewustzijn zonder weerstand | Minder harde prikkel om verspilling op te ruimen |
| Chargeback (direct) | Werkelijke doorbelasting naar afdelingsbudgetten | Sterk eigenaarschap en budgetdiscipline | Vereist hoge tag-kwaliteit en akkoord van Finance |
| Hybride (direct + verdeelsleutel) | Directe resources via tags, gedeelde infra naar rato | Eerlijk beeld van totale kosten | Verdeelsleutel moet jaarlijks worden herijkt |

## Aanpak en sjabloon

Leg het allocatiemodel gezamenlijk vast met IT, Finance en afdelingshoofden. Dwing verplichte tags af via beleid (zoals Azure Policy of AWS Tag Policies) zodat nieuwe resources zonder kostenplaats niet kunnen worden uitgerold. Spreek daarnaast af hoe niet-geclassificeerde kosten (untagged spend) worden afgehandeld, bijvoorbeeld door ze maandelijks op een escalatierapportage te zetten.

```text safe
Sjabloon kostenallocatie- en taggingbeleid (FinOps)
1. Verplichte tags op iedere resource of resourcegroep:
   - cost-center   : financiele kostenplaats uit ERP (bijv. KP-4120)
   - owner         : functioneel of technisch eigenaar (e-mail of teamnaam)
   - application   : applicatienaam volgens CMDB (bijv. ecd-portaal)
   - environment   : prod | acc | test | dev

2. Verdeelsleutel gedeelde platformkosten (hub-netwerk, firewall, SIEM, backup):
   - Optie A: Proportioneel op basis van direct cloudverbruik (% van totaal)
   - Optie B: Vast bedrag per afgenomen applicatie-omgeving of subscription
   - Optie C: Per actief gebruikersaccount (geschikt voor werkplekdiensten)

3. Invoeringsfasen:
   - Maand 1-3 : Tagging afdwingen + wekelijkse compliance-meting (doel >= 95%)
   - Maand 4-6 : Showback-rapportage per afdeling in maandelijks MT-overleg
   - Maand 7+  : Chargeback activeren na akkoord Finance en afdelingsmanagers
```

## Voorbeeld

Een Nederlandse gemeente met 650 medewerkers draait 42 applicaties in de public cloud met een maandelijkse factuur van 28.000 euro. Hiervan is 22.000 euro direct toewijsbaar aan domeinen (Sociaal Domein, Ruimte, Publiekszaken) en 6.000 euro betreft gedeelde landing-zone-infrastructuur (Azure Firewall, VPN-gateway, Sentinel-logging). De gemeente start met zes maanden showback en stapt in het nieuwe begrotingsjaar over op hybride chargeback.

```text output
Maandoverzicht kostenallocatie - Gemeente Voorbeeld (oktober)
Totale cloudfactuur         : EUR 28.000
Tag-compliance (direct)     : 97,4% (EUR 572 untagged -> toegewezen aan IT-ops)

Directe kosten per domein:
- Sociaal Domein (KP-2100)  : EUR 10.450 (47,5% van direct)
- Ruimte & GIS (KP-3200)    : EUR  7.150 (32,5% van direct)
- Publiekszaken (KP-1400)   : EUR  3.828 (17,4% van direct)
- Untagged / IT-ops (KP-900): EUR    572 ( 2,6% van direct)

Toerekening gedeelde platformkosten (EUR 6.000 naar rato van direct verbruik):
- Sociaal Domein            : EUR 2.850 -> Totaal: EUR 13.300
- Ruimte & GIS              : EUR 1.950 -> Totaal: EUR  9.100
- Publiekszaken             : EUR 1.044 -> Totaal: EUR  4.872
- IT-ops                    : EUR   156 -> Totaal: EUR    728
```

## Veelvoorkomende fouten

- **Direct starten met chargeback zonder datakwaliteit**: als 20 procent van de kosten niet goed getagd is, ontstaat discussie over de factuur en verliezen afdelingen het vertrouwen in het model.
- **Vrije tekst toestaan in tagwaarden**: spellingverschillen zoals `Prod`, `prod` en `productie` breken automatische rapportages en maken kostenplaatsen onvindbaar.
- **Gedeelde kosten vergeten mee te nemen**: centrale security- en netwerkvoorzieningen vormen vaak 15 tot 25 procent van de cloudfactuur; zonder verdeelsleutel blijft IT met een onverklaarbaar tekort zitten.
- **Kortingen uit reserveringen oneerlijk verdelen**: als één afdeling een Savings Plan koopt maar een andere afdeling de korting krijgt op de factuur, ontstaat interne frictie; gebruik daarom geamortiseerde kosten.

## Controle achteraf

- Controleer of minstens 95 procent van de directe cloudkosten automatisch gekoppeld is aan een geldige kostenplaats uit de financiële administratie.
- Verifieer dat cloudbeleid (Policy) het aanmaken van nieuwe resources zonder verplichte tags blokkeert of automatisch overerft van de resourcegroep.
- Stem met Finance af of de verdeelsleutel voor gedeelde infrastructuur en gereserveerde capaciteit (amortized costs) aantoonbaar aansluit op het grootboek.
- Plan een kwartaalreview met applicatie-eigenaren om opvallende kostenstijgingen uit het showback- of chargeback-overzicht te bespreken.
---
id: ontwerp-rightsizing-idle-resources-opschonen
title: Cloud- en VM-rightsizing ontwerpen en idle resources opruimen
category: ontwerp
subcategory: Cloudontwerp
description: Structureel ontwerpproces voor het bijstellen van te groot gedimensioneerde VM's en het geautomatiseerd opsporen en verwijderen van ongebruikte cloudresources.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, FinOps, Cloud]
tags: [rightsizing, idle-resources, zombie-schijven, finops, vm-optimalisatie, kostenbeheersing, autoscaling, capaciteit]
wp: [P2-K2-W1, B1-K2-W2]
related: [ontwerp-cloud-finops-kostenbeheersing-reserveringen, cloudkosten-governance-tags-budgetten, ontwerp-spot-instances-preemptible-workloads, ontwerp-budgetbewaking-anomalie-alerts-cloud]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Virtuele machines en clouddiensten worden bij migratie vaak overgedimensioneerd op basis van verouderde on-premises specificaties of incidentele pieken. Daarnaast blijven na projecten of testen vaak losgekoppelde schijven, ongebruikte publieke IP-adressen en vergeten snapshots achter. Met een structureel rightsizing- en opschoonproces verlaag je de maandelijkse infrastructuurkosten met 15 tot 35 procent zonder de prestaties of beschikbaarheid aan te tasten.

## Ontwerpprincipes en afwegingen

Rightsizing is geen eenmalige schoonmaakactie, maar een cyclisch ontwerpproces gebaseerd op meetdata over een representatieve periode (minimaal 14 tot 30 dagen, inclusief maandafsluiting). Beoordeel altijd CPU, geheugen (RAM), schijf-IOPS en netwerkdoorvoer in samenhang. Een VM met 5 procent CPU-belasting maar 85 procent geheugengebruik kun je niet zomaar naar een kleiner algemeen profiel zetten, maar wel naar een memory-optimized type.

| Resourcecategorie | Signaal voor verspilling | Aanbevolen ontwerpmaatregel | Risico bij uitvoering |
| --- | --- | --- | --- |
| Overgedimensioneerde VM | P95 CPU < 20% en P95 RAM < 40% over 30 dagen | Schaal één maat omlaag of kies andere VM-familie | Korte herstart nodig; plan in onderhoudsvenster |
| Test- en ontwikkel-VM's | Draaien 24/7 terwijl gebruik alleen ma-vr 08:00-18:00 is | Automatisch start/stop-schema (snoozing) | Batchjobs buiten kantoortijd kunnen missen |
| Zombie-schijven en snapshots | Unattached disks > 14 dagen, oude handmatige snapshots | Tag als `pending-delete`, na 14 dagen verwijderen | Verlies van bewijs- of hersteldata zonder check |
| Ongebruikte netwerkresources | Losse publieke IP's, lege Load Balancers, NAT Gateways | Geautomatiseerde signalering en maandelijkse opruiming | DNS-record kan nog verwijzen naar oud IP |

## Aanpak en sjabloon

Richt een veilige vierstapsprocedure in: meten, classificeren, notificeren en opschonen. Verwijder resources nooit direct zonder waarschuwing; gebruik een quarantaineperiode met een eigenaarscontrole zodat bedrijfskritische back-up- of uitwijkresources niet per ongeluk verdwijnen.

```text safe
Procedure structurele rightsizing en opschoning (maandcyclus)
1. Meetperiode en drempelwaarden:
   - Verzamel 30 dagen telemetrie (CPU P95, RAM P95, Disk IOPS P95)
   - Markeer VM als kandidaat bij: CPU P95 < 25% EN RAM P95 < 50%
   - Markeer opslag als zombie bij: status = Unattached > 14 dagen

2. Automatische snoozing voor non-productie (dev/test/acc):
   - Actief: maandag t/m vrijdag 07:30 - 18:30 (55 uur/week i.p.v. 168 uur)
   - Theoretische besparing op compute: circa 67%

3. Veilige opruimflow (quarantaine):
   - Dag 1  : Script plaatst tag `cleanup-status=flagged` en mailt `owner`
   - Dag 8  : Herinnering aan eigenaar; optie om uitzonderingstag `keep-until` te zetten
   - Dag 15 : Snapshot maken (indien data-disk) -> resource verwijderen -> loggen in CMDB

4. Volgorde met reserveringen:
   - Altijd EERST rightsizen en snoozen, PAS DAARNA Reserved Instances of Savings Plans kopen
```

## Voorbeeld

Een middelgrote zorginstelling met 110 cloud-VM's voert een maandelijkse rightsizing-ronde uit op haar Azure-omgeving. Uit 30 dagen Log Analytics-data blijkt dat 18 applicatieservers ruim overgedimensioneerd zijn, 14 testservers 24/7 draaien en er 23 losgekoppelde managed disks (totaal 6,4 TB Premium SSD) en 9 ongebruikte publieke IP-adressen staan.

```text output
Resultaat maandelijkse rightsizing-ronde - Zorginstelling Voorbeeld
Huidige maandkosten (compute + storage) : EUR 19.400

Geidentificeerde maatregelen:
1. Rightsizing 18 VM's (1 maat kleiner, bijv. D8s_v5 -> D4s_v5) : -EUR 2.160 / mnd
2. Start/stop-schema op 14 test/acc-VM's (55 uur/week)          : -EUR 1.480 / mnd
3. Opruimen 23 zombie-schijven (6,4 TB Premium SSD na 14d check): -EUR   890 / mnd
4. Verwijderen 9 ongebruikte publieke IP's + 2 lege LBs         : -EUR    95 / mnd

Totale gerealiseerde besparing          : EUR 4.625 / mnd (23,8%)
Jaarlijkse besparing                    : EUR 55.500
Incidenten door aanpassingen            : 0 (uitgevoerd in regulier onderhoudsvenster)
```

## Veelvoorkomende fouten

- **Alleen op gemiddelde CPU sturen**: gemiddelden maskeren korte pieken en negeren geheugengebruik; gebruik altijd het 95e of 99e percentiel (P95/P99) voor zowel CPU als RAM.
- **Reserveringen kopen vóór rightsizing**: als je eerst een 3-jarige reservering vastlegt op te grote VM's, zit je jarenlang vast aan onnodige capaciteit.
- **Direct verwijderen zonder eigenaarscheck**: een losgekoppelde schijf kan een bewuste koude kopie zijn voor een lopende audit of migratie; bouw altijd een quarantaineperiode in.
- **Licentie-impact vergeten bij VM-formaat**: database- en ERP-licenties (zoals SQL Server of Oracle) zijn vaak per vCPU geprijsd; rightsizing bespaart dan dubbel, maar soms is een constrained-vCPU-profiel nog gunstiger.

## Controle achteraf

- Controleer na elke rightsizing-actie gedurende ten minste 7 dagen de responstijden, CPU-ready/steal-tijd en geheugendruk van de aangepaste servers.
- Verifieer dat het start/stop-schema voor test- en ontwikkelomgevingen niet botst met nachtelijke back-ups of patchvensters.
- Check maandelijks het aantal losgekoppelde schijven en verouderde snapshots; het aandeel zombie-resources moet structureel onder 2 procent van de opslagkosten blijven.
- Leg goedgekeurde uitzonderingen vast met een vervaldatum (`keep-until`) zodat tijdelijke projectresources niet permanent blijven staan.
---
id: ontwerp-egress-dataverkeer-kosten-beheersen
title: Cloud-netwerkkosten (egress, NAT Gateway, cross-AZ) beheersen in het ontwerp
category: ontwerp
subcategory: Cloudontwerp
description: Architectuurrichtlijnen om verborgen cloud-netwerkkosten door uitgaand dataverkeer (egress), NAT Gateways en cross-AZ-replicatie vooraf te beperken.
kind: reference
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, Netwerkontwerp, FinOps]
tags: [egress, dataverkeer, nat-gateway, cross-az, vpc-endpoint, cdn, finops, cloudnetwerk]
wp: [P2-K1-W1, P2-K2-W1]
related: [ontwerp-cloud-finops-kostenbeheersing-reserveringen, ontwerp-cloud-kostenallocatie-showback-chargeback, ontwerp-storage-lifecycle-tiers-hot-cool-archive, ontwerp-budgetbewaking-anomalie-alerts-cloud]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij het begroten van cloudarchitecturen krijgen servers en opslag veel aandacht, maar netwerkkosten worden regelmatig onderschat. Uitgaand internetverkeer (egress), verkeer tussen beschikbaarheidszones (cross-AZ) en dataverwerking via NAT Gateways of firewalls kunnen ongemerkt 15 tot 30 procent van de totale cloudfactuur vormen. Door datastromen al in de ontwerpfase te modelleren, voorkom je onverwachte netwerkfacturen.

## Ontwerpprincipes en afwegingen

Binnen vrijwel elke public cloud is inkomend verkeer (ingress) gratis, terwijl uitgaand verkeer (egress) en verkeer over zone- of regiogrenzen heen per gigabyte wordt afgerekend. Hoge beschikbaarheid over meerdere Availability Zones (AZ's) verhoogt de veerkracht, maar veroorzaakt bij chatty applicaties of synchrone datareplicatie aanzienlijke cross-AZ-kosten. De kunst is om netwerkpaden kort te houden en dataverkeer lokaal af te handelen waar dat kan.

| Kostenbron | Typisch prijsmechanisme | Ontwerpmaatregel ter besparing | Aandachtspunt |
| --- | --- | --- | --- |
| Internet egress | Per GB naar internet (vaak EUR 0,05 - 0,09/GB) | Plaats een CDN of cache voor statische content en downloads | Cache-headers en invalidatie goed instellen |
| NAT Gateway | Vast uurtarief + per GB verwerkte data | Gebruik VPC/Private Endpoints voor verkeer naar eigen opslag of PaaS | Route tables per subnet juist configureren |
| Cross-AZ-verkeer | Per GB tussen zones (vaak EUR 0,01 - 0,02/GB per richting) | Gebruik zone-aware routing (topology-aware load balancing) | Failover naar andere AZ moet wel werken bij uitval |
| Cross-region / hybride | Per GB tussen regio's of via VPN/ExpressRoute | Comprimeer back-ups, repliceer alleen delta's, houd compute bij data | Let op RTO/RPO-eisen voor disaster recovery |

## Aanpak en sjabloon

Breng in het architectuurontwerp alle grote datastromen in kaart voordat je de netwerktopologie vastlegt. Bereken het verwachte maandvolume (in TB) per stroom en controleer of verkeer onnodig via een betaalde hop zoals een NAT Gateway, centrale firewall of internet-egress loopt.

```text safe
Checklist en rekenmodel cloud-netwerkkosten
1. Inventariseer top-5 datastromen (in TB per maand):
   - Applicatie -> Object Storage / Container Registry
   - Microservices / Kubernetes pods onderling (cross-AZ)
   - Logging / SIEM / Monitoring-agents -> centrale collector
   - Back-up en database-replicatie -> uitwijkregio
   - Eindgebruikers / partners -> API's en downloads (egress)

2. Pas de 4 ontwerpregels toe:
   - Data gravity  : Plaats compute en analytics in dezelfde regio als de data
   - Private paden : Routeer storage- en PaaS-verkeer via Gateway/Private Endpoints
   - Zone-affiniteit: Laat load balancers en pods bij voorkeur binnen eigen AZ praten
   - Edge-caching  : Serveer media, PDF's en updates via CDN met compressie (Brotli/Gzip)

3. Maandraming formule:
   Kosten_netwerk = (GB_egress x tarief_egress)
                  + (GB_nat x tarief_nat + uren_nat x uurtarief)
                  + (GB_cross_az x tarief_az)
                  + (GB_cross_region x tarief_regio)
```

## Voorbeeld

Een onderwijsinstelling draait een digitaal leer- en videoportaal in de cloud. Na een druk tentamenkwartaal stijgen de netwerkkosten onverwacht naar 4.350 euro per maand. Analyse van flow-logs toont twee oorzaken: Kubernetes-nodes halen container-images en 35 TB aan log- en mediabestanden uit object storage op via de NAT Gateway, en studenten downloaden 28 TB aan lesmateriaal rechtstreeks vanuit de cloudregio zonder CDN.

```text output
Kostenanalyse netwerkoptimalisatie - Onderwijsinstelling Voorbeeld

Situatie VOOR herontwerp (per maand):
- NAT Gateway data processing (35.000 GB x EUR 0,045) : EUR 1.575
- Internet egress lesmateriaal (28.000 GB x EUR 0,085): EUR 2.380
- Cross-AZ verkeer database/pods (20.000 GB x EUR 0,02): EUR   400
Totaal netwerkkosten vooraf                           : EUR 4.355 / mnd

Situatie NA herontwerp (per maand):
- Storage via Gateway/VPC Endpoint (0 EUR data-fee)   : EUR     0
- CDN met 85% cache-hitratio + compressie             : EUR   690
- Zone-aware routing (cross-AZ omlaag met 70%)        : EUR   120
- Resterend NAT-verkeer (externe API's, 1.500 GB)     : EUR    68
Totaal netwerkkosten achteraf                         : EUR   878 / mnd

Netto besparing: EUR 3.477 / mnd (79,8% reductie op netwerkkosten)
```

## Veelvoorkomende fouten

- **Object storage en container registries via NAT Gateway benaderen**: hierdoor betaal je per gigabyte voor dataverkeer dat eigenlijk binnen hetzelfde cloudnetwerk blijft en via een gratis of goedkoop endpoint kan lopen.
- **Centrale firewall-inspectie op bulk-back-ups zetten**: als terabytes aan versleuteld back-upverkeer door een centrale virtuele firewall worden gerouteerd, exploderen zowel de doorvoerkosten als de firewall-licentiekosten.
- **Geen egress-raming maken bij multi-cloud of hybride koppelingen**: data dagelijks van cloud A naar een datawarehouse in cloud B kopiëren levert structureel hoge uitgaande verkeerskosten op.
- **Ongecomprimeerde logs versturen naar externe SIEM-platformen**: verbose firewall- en DNS-logs kunnen ongemerkt tientallen gigabytes per dag aan egress genereren.

## Controle achteraf

- Controleer in de route tables of verkeer naar object storage, databases en container registries daadwerkelijk via Private of Gateway Endpoints loopt en niet via de NAT Gateway.
- Activeer VPC/VNet Flow Logs op representatieve subnets om de top-5 grootste datastromen periodiek te verifiëren.
- Toets of CDN-caching en compressie actief zijn voor statische downloads en controleer de cache-hitratio na livegang.
- Neem een aparte post voor egress en cross-AZ-verkeer op in elke cloud-TCO-berekening en architectuurreview.
---
id: ontwerp-software-asset-management-sam-proces
title: Software Asset Management (SAM) ontwerpen tegen over- en onderlicentiëring
category: ontwerp
subcategory: Governance en advies
description: Praktisch ontwerp van een Software Asset Management (SAM)-proces om licentiekosten te optimaliseren, schaduw-IT te beperken en boetes bij audits te voorkomen.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Governance, FinOps]
tags: [sam, software-asset-management, licentiebeheer, compliance, true-up, software-audit, kostenbeheersing, saas-beheer]
wp: [B1-K2-W2, B1-K3-W1]
related: [ontwerp-licentie-compliance-auditvoorbereiding, asset-lifecycle-aanschaf-tot-afvoer, tco-kostenraming-hardware-cloud-advies, kosten-batenanalyse-businesscase-it-investering]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Software en SaaS-abonnementen vormen vaak het grootste aandeel van het jaarlijkse IT-budget. Zonder centraal overzicht ontstaan twee dure problemen: overlicentiëring (betalen voor ongebruikte seats en te zware pakketten) en onderlicentiëring (onbedoeld meer gebruiken dan contractueel is toegestaan, met risico op hoge naheffingen bij een leveranciersaudit). Een goed ontworpen Software Asset Management (SAM)-proces brengt inkoop, gebruik en contractrechten continu met elkaar in balans.

## Ontwerpprincipes en afwegingen

De kern van SAM is het periodiek opstellen van een Effective License Position (ELP): het vergelijken van gekochte rechten (entitlements) met het werkelijke verbruik (deployments en actieve gebruikers). Koppel dit proces direct aan de in-, door- en uitstroom van medewerkers (Joiner-Mover-Leaver) en aan wijzigingen op servers zoals het bijplaatsen van CPU-cores op virtualisatiehosts.

| Licentierisico | Oorzaak in de praktijk | Financiële en juridische impact | Beheersmaatregel in SAM |
| --- | --- | --- | --- |
| Overlicentiëring (shelfware) | Licenties niet ingetrokken na uitdiensttreding of rolwissel | 15% tot 30% onnodige jaarlijkse SaaS- en softwarekosten | Automatische reclamation na 60-90 dagen inactiviteit |
| Onderlicentiëring (non-compliance) | Extra VM's, cores of gebruikers zonder bijbehorend contract | Hoge naheffing (true-up) en verlies van korting bij audit | Change-poort op serverwijzigingen en periodieke ELP |
| Verkeerde licentie-tier | Iedere medewerker krijgt standaard de duurste suite (bijv. E5) | Structureel te hoge kosten per werkplek | Rolgebaseerde licentieprofielen (RBAC-profielen) |
| Schaduw-IT (SaaS-sprawl) | Afdelingen kopen losse tools op creditcard | Dubbele functionaliteit, datalekken en geen volumekorting | Centrale softwarecatalogus + SSO/financiële detectie |

## Aanpak en sjabloon

Ontwerp SAM rond drie pijlers: centrale registratie van contracten, geautomatiseerde inventarisatie van geïnstalleerde en gebruikte software, en vaste beslisregels voor toekenning en intrekking (harvesting). Focus eerst op de top-5 leveranciers die samen 80 procent van de uitgaven en het auditrisico bepalen.

```text safe
SAM-ontwerpsjabloon: levenscyclus en reclamation-beleid
1. Centrale bronnen koppelen:
   - Inkoop & contractregister -> rechten (aantal, metrische eenheid, einddatum)
   - Endpoint/Server-discovery -> installaties, vCPU/cores, hosts, clusters
   - Identity Provider (SSO)   -> actieve SaaS-gebruikers en laatste aanmelddatum

2. Licentie-reclamation (automatisch terugvorderen):
   - 30 dagen niet gebruikt : Melding aan gebruiker ("Gebruik je pakket X nog?")
   - 60 dagen niet gebruikt : Melding aan manager + automatische downgrade naar goedkopere tier
   - 90 dagen niet gebruikt : Licentie intrekken en terugplaatsen in centrale pool

3. Wijzigingsbeheer (Change Advisory Board):
   - Verplichte licentiecheck bij: toevoegen CPU-cores, migratie naar cloud (BYOL),
     en activeren van nieuwe modules in ERP/database-software.

4. Kwartaalritme:
   - Opstellen interne ELP voor top-5 leveranciers (90 dagen voor contractverlenging)
```

## Voorbeeld

Een Nederlandse productie- en handelsonderneming met 320 medewerkers bereidt de jaarlijkse Microsoft- en Adobe-verlenging voor. Door het nieuwe SAM-proces vergelijkt IT de facturen met aanmelddata uit Entra ID en de CMDB. Uit de analyse blijkt dat 48 medewerkers een dure premium-licentie hebben terwijl ze alleen e-mail en basisapps gebruiken, en dat 27 uitdienstgetreden medewerkers nog actieve SaaS-licenties bezetten. Tegelijk wordt ontdekt dat een SQL-cluster 8 cores te weinig gelicentieerd heeft.

```text output
Interne ELP-samenvatting - Handelsonderneming Voorbeeld (Q3)

Gevonden besparingen (overlicentiering):
- 27 uitdienst-accounts opschonen (M365 + ERP + Adobe)   : -EUR 14.580 / jaar
- 48 gebruikers downgraden van premium naar basisprofiel : -EUR 11.520 / jaar
- 19 ongebruikte Visio/Project/PDF-pro licenties terug   : -EUR  6.840 / jaar
Subtotaal besparing                                      : -EUR 32.940 / jaar

Gevonden compliance-risico (onderlicentiering):
- SQL Server op virtualisatiecluster (+8 cores tekort)   : +EUR 14.200 eenmalig
  (voorkomt geschatte auditboete en lijstprijs-naheffing :  EUR 28.000+)

Netto begrotingseffect jaar 1 : EUR 18.740 besparing + volledig audit-compliant
Structureel effect vanaf jaar 2: EUR 32.940 per jaar besparing
```

## Veelvoorkomende fouten

- **Virtualisatie- en clusterregels onderschatten**: bij leveranciers zoals Oracle, VMware of Microsoft SQL geldt licentiëring vaak voor alle fysieke cores in het hele cluster, tenzij harde segmentatie (host affinity) contractueel is toegestaan.
- **Alleen bij uitdiensttreding opruimen**: medewerkers die intern van functie wisselen houden vaak oude dure CAD-, BI- of ontwikkeltools jarenlang op hun naam staan.
- **Geen opzegtermijnen bewaken**: veel SaaS-contracten hebben een automatische verlenging met 60 of 90 dagen opzegtermijn; zonder contractkalender betaal je een heel jaar te veel.
- **SAM volledig handmatig in spreadsheets bijhouden**: handmatige lijsten zijn binnen enkele weken verouderd; koppel SAM altijd aan geautomatiseerde inventarisatie en identiteitsbeheer.

## Controle achteraf

- Controleer of voor de top-5 softwareleveranciers een actuele Effective License Position (ELP) beschikbaar is met nul ongedekte tekorten.
- Verifieer dat uitdiensttreding in het HR-systeem binnen 24 uur leidt tot het intrekken en vrijgeven van gekoppelde SaaS-licenties.
- Toets of alle contractverlengingen minstens 120 dagen voor afloopdatum op de planning van inkoop en IT staan.
- Controleer of wijzigingen op virtualisatiehosts en cloud-databases een verplichte licentietoets doorlopen in het changeproces.
---
id: ontwerp-hardware-refresh-lease-vs-koop
title: Hardware aanschafmodel vergelijken: kopen (CAPEX), leasen of DaaS
category: ontwerp
subcategory: Governance en advies
description: Besliskader en rekenmodel om werkplek- en serverhardware objectief te vergelijken op basis van kopen (CAPEX), financieel/operationeel leasen en Device-as-a-Service (DaaS).
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, FinOps, Governance]
tags: [capex, opex, lease, daas, hardware-refresh, tco, werkplekbeheer, aanschafmodel]
wp: [P2-K1-W1, B1-K3-W1]
related: [tco-kostenraming-hardware-cloud-advies, kosten-batenanalyse-terugverdientijd-npv, asset-lifecycle-aanschaf-tot-afvoer, ontwerp-duurzame-it-green-it-levensduur]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij het vervangen van laptops, werkstations of servers staat een organisatie voor een strategische en financiële keuze: zelf kopen uit investeringsbudget (CAPEX), leasen via een maandbedrag (OPEX) of afnemen als Device-as-a-Service (DaaS) inclusief beheer en vervanging. Een objectieve vergelijking voorkomt dat de keuze alleen op aanschafprijs wordt gebaseerd terwijl verborgen kosten voor beheer, garanties, kapitaalbeslag en afvoer het totaalbeeld bepalen.

## Ontwerpprincipes en afwegingen

Kopen is over een lange gebruiksduur van vijf jaar vaak het goedkoopst op kale hardwarekosten, maar vraagt direct liquiditeit en eigen beheercapaciteit. Operationeel leasen spreidt de uitgaven en verlaagt het restwaarderisico, maar bevat financieringskosten en strenge retourvoorwaarden. DaaS gaat een stap verder door hardware, zero-touch uitrol, swap-service bij defecten en gecertificeerde datavernietiging te bundelen in één vast bedrag per medewerker per maand.

| Criterium | Kopen (CAPEX) | Operationeel leasen | Device-as-a-Service (DaaS) |
| --- | --- | --- | --- |
| Kostenstructuur | Eenmalige investering + afschrijving | Vast maandbedrag (OPEX) | Vast maandbedrag inclusief diensten |
| Kasstroom en balans | Hoog initieel kapitaalbeslag | Voorspelbare kasstroom | Voorspelbare kasstroom, schaalbaar |
| Beheer en vervanging | Volledig intern (eigen voorraad nodig) | Hardware via lessor, beheer intern | Leverancier regelt uitrol, swap en afvoer |
| Flexibiliteit (krimp/groei) | Beperkt; overcapaciteit blijft staan | Contractueel vast voor 36-48 maanden | Vaak bandbreedte (+/- 10%) voor op-/afschalen |
| Restwaarde en afvoer | Eigen opbrengst en eigen afvoerrisico | Inleveren conform schadecriteria | Circulaire afvoer en datavernietiging inbegrepen |

## Aanpak en sjabloon

Vergelijk de drie modellen altijd over dezelfde volledige levensduur (bijvoorbeeld 48 maanden) op basis van Total Cost of Ownership (TCO). Neem bij kopen en leasen expliciet de interne beheeruren, reservevoorraad (spare pool van 3 tot 5 procent), schade-uitval en afvoerkosten mee; anders oogt DaaS kunstmatig duur.

```text safe
TCO-vergelijkingsmodel werkplek-refresh (looptijd 48 maanden)
1. Kopen (CAPEX):
   TCO_koop = (Aanschafprijs + 4 jr garantie + uitrol/installatie)
            + (Spare pool 4% van vloot)
            + (Interne uren beheer, reparatie-afhandeling en afvoer)
            + (Financieringskosten / gewogen kapitaalkosten)
            - (Verwachte restwaarde na 48 maanden)

2. Operationeel leasen:
   TCO_lease = (48 x maandbedrag lease)
             + (Interne uren uitrol, beheer en swap-afhandeling)
             + (Risico-opslag einde-contract schade/inlevering, vaak 3-5%)

3. Device-as-a-Service (DaaS):
   TCO_daas  = (48 x maandbedrag DaaS incl. Autopilot, swap-pool en afvoer)
             + (Beperkte interne regie-uren voor contractbeheer)

4. Beslisregel:
   Kies niet alleen op laagste TCO, maar weeg ook:
   - Beschikbare IT-beheercapaciteit (FTE-schaarste)
   - Liquiditeitspositie (CAPEX-ruimte vs. OPEX-budget)
   - Verwachte personeelsgroei of -krimp in de komende 4 jaar
```

## Voorbeeld

Een regionale GGZ-instelling met 250 medewerkers vervangt alle zakelijke laptops voor een periode van 48 maanden. De organisatie heeft een kleine servicedesk van 3 FTE die overbelast is door hardwarestoringen en onboarding. Finance en IT stellen een 4-jaars TCO-vergelijking op voor 250 laptops.

```text output
4-jaars TCO-vergelijking 250 laptops - GGZ-instelling Voorbeeld

1. Kopen (CAPEX):
   - 250 laptops + 10 spare (EUR 1.150 incl. 4 jr garantie) : EUR 299.000
   - Intern beheer, uitrol, swap & afvoer (0,35 FTE x 4 jr) : EUR  98.000
   - Restwaarde na 48 maanden (EUR 140 per werkend toestel) : -EUR  32.200
   Totaal Kopen (48 maanden)                                : EUR 364.800 (EUR 30,40/mnd/laptop)

2. Operationeel leasen (48 maanden):
   - Lease 250 laptops (EUR 28,50/mnd) + 8 spare gekocht    : EUR 351.200
   - Intern beheer, uitrol & retourcontrole (0,30 FTE)      : EUR  84.000
   - Inschatting herstelkosten bij retour (4%)              : EUR  11.500
   Totaal Leasen (48 maanden)                               : EUR 446.700 (EUR 37,23/mnd/laptop)

3. Device-as-a-Service (DaaS, 48 maanden):
   - DaaS all-in (EUR 33,00/mnd incl. Autopilot, swap, WEEE): EUR 396.000
   - Interne regie & contractbeheer (0,05 FTE x 4 jr)       : EUR  14.000
   Totaal DaaS (48 maanden)                                 : EUR 410.000 (EUR 34,17/mnd/laptop)

Advies: Kopen is EUR 45.200 goedkoper dan DaaS, maar DaaS bespaart 0,30 FTE op de
overbelaste servicedesk en voorkomt EUR 299.000 piekinvestering -> keuze voor DaaS.
```

## Veelvoorkomende fouten

- **Alleen de kale aanschafprijs vergelijken met het DaaS-maandbedrag**: zonder eigen beheeruren, voorraadkosten en garantie-uitbreiding lijkt kopen altijd veel goedkoper dan het werkelijk is.
- **Boetes en retourvoorwaarden bij lease niet lezen**: ontbrekende opladers, lichte behuizingsschade of te laat inleveren leiden bij leasecontracten vaak tot hoge eindafrekeningen.
- **Automatische contractverlenging bij lease missen**: als apparatuur na 48 maanden niet op tijd wordt ingeleverd, loopt het maandbedrag stilzwijgend door terwijl de hardware al volledig is afbetaald.
- **Datavernietiging buiten het contract laten**: bij lease en DaaS moet contractueel vastliggen dat schijven volgens erkende normen worden gewist en dat een certificaat van datavernietiging wordt geleverd.

## Controle achteraf

- Controleer met Finance of de gekozen variant aansluit bij de balans- en boekhoudregels (zoals IFRS 16 voor leaseverplichtingen) en het beschikbare CAPEX- of OPEX-budget.
- Verifieer dat SLA's voor vervanging bij defecten (bijvoorbeeld next-business-day swap) en schadecriteria expliciet in het contract staan.
- Check of het contract een duidelijke uitstapregeling en gecertificeerde datavernietiging (WEEE-afvoer en wipe-certificaat) bevat.
- Evalueer halverwege de looptijd (na 24 maanden) of de werkelijke uitval, levensduur en gebruikerservaring overeenkomen met de businesscase.
---
id: ontwerp-finops-unit-economics-kosten-per-gebruiker
title: FinOps unit economics: IT-kosten uitdrukken per gebruiker, werkplek of transactie
category: ontwerp
subcategory: Governance en advies
description: Ontwerpmethode om totale IT- en cloudkosten te vertalen naar kengetallen per gebruiker, werkplek of transactie voor gerichte managementsturing.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, FinOps, Governance]
tags: [unit-economics, finops, kosten-per-gebruiker, kpi, managementsturing, tco, schaalbaarheid, kostenmodel]
wp: [P2-K1-W1, B1-K3-W1]
related: [ontwerp-cloud-kostenallocatie-showback-chargeback, kosten-batenanalyse-businesscase-it-investering, tco-kostenraming-hardware-cloud-advies, ontwerp-cloud-finops-kostenbeheersing-reserveringen]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een totale cloudfactuur die met 18 procent stijgt zegt op zichzelf weinig. Als het aantal verwerkte orders, leerlingen of patiënten in dezelfde periode met 30 procent groeide, is de IT-omgeving juist efficiënter geworden. Met FinOps unit economics koppel je IT- en cloudkosten aan een herkenbare bedrijfseenheid, zoals kosten per actieve werkplek, per student of per verwerkte transactie, zodat directie en architecten scherp kunnen sturen op waarde in plaats van alleen op totaaluitgaven.

## Ontwerpprincipes en afwegingen

Een goede unit metric combineert betrouwbare kostendata (uit cloudbilling, SaaS-facturen en gedeelde infrastructuur) met een stabiele bedrijfseenheid uit de primaire bedrijfsvoering. Maak daarnaast onderscheid tussen vaste basiskosten (zoals een centrale firewall of basiscluster) en variabele kosten die meegroeien met het gebruik. Zo zie je direct of kosten per eenheid dalen bij schaalvergroting (schaalvoordeel) of juist stijgen door inefficiënt ontwerp.

| Type organisatie of dienst | Geschikte unit metric | Databron voor teller (kosten) | Databron voor noemer (volume) |
| --- | --- | --- | --- |
| Kantoor- en werkplek-IT | Kosten per actieve werkplek per maand | Hardware, M365, MDM, netwerk, servicedesk | Actieve gebruikers in Identity Provider |
| Webshop of portaal | Cloudkosten per 1.000 orders of API-calls | Compute, database, CDN, egress, logging | Orderdatabase of API-gateway-statistieken |
| Zorginstelling | IT-kosten per cliënt of per zorg-FTE | ECD-licenties, cloudhosting, werkplekken, security | HR-systeem of cliëntregistratie |
| Onderwijsinstelling | Kosten per ingeschreven student per jaar | LMS, Wi-Fi, identiteitsbeheer, cloudlabs | Studentinformatiesysteem (SIS) |

## Aanpak en sjabloon

Kies per domein maximaal één tot twee kernmetrieken die zowel het management als het engineeringteam direct begrijpen. Leg de definitie van de formule ondubbelzinnig vast zodat cijfers per kwartaal vergelijkbaar blijven, ook wanneer een systeem van on-premises naar SaaS of public cloud verhuist.

```text safe
Ontwerpsjabloon FinOps unit economics
1. Definieer de eenheid (Unit):
   - Koppeling met omzet, dienstverlening of gebruikersaantal
   - Voorbeeld: "Volledig belaste cloudkosten per 1.000 verwerkte facturen"

2. Bereken de totale kosten (Teller - geamortiseerd per maand):
   Totale_kosten = Directe_cloudkosten (op basis van tags)
                 + Aandeel_gedeelde_platformkosten
                 + Directe_SaaS_en_licentiekosten

3. Splits vast vs. variabel (marginaal kosteninzicht):
   - Unit_cost          = Totale_kosten / Aantal_eenheden
   - Marginale_cost     = Delta(Totale_kosten) / Delta(Aantal_eenheden)

4. Stel streefbandbreedte in (KPI):
   - Streefwaarde       : <= EUR X,XX per eenheid
   - Signalering        : > 10% stijging t.o.v. 3-maands gemiddelde -> architectuurreview
```

## Voorbeeld

Een Nederlandse logistieke MKB-dienstverlener verwerkt verzendlabels en track-and-trace-events via een cloudplatform. De maandelijkse cloudrekening stijgt van 12.600 euro in Q1 naar 15.100 euro in Q2 (+19,8%). De directie vreest kostenoverschrijding, maar de unit-economics-rapportage laat zien wat er werkelijk gebeurt.

```text output
Kwartaalrapportage Unit Economics - Logistiek MKB Voorbeeld

Periode Q1 (maandgemiddelde):
- Totale platformkosten (cloud + database + API) : EUR 12.600
- Verwerkte zendingen                            : 420.000 zendingen
- Unit cost                                      : EUR 0,0300 per zending (EUR 30,00 / 1.000)

Periode Q2 (maandgemiddelde):
- Totale platformkosten (cloud + database + API) : EUR 15.100 (+19,8%)
- Verwerkte zendingen                            : 580.000 zendingen (+38,1%)
- Unit cost                                      : EUR 0,0260 per zending (EUR 26,00 / 1.000)

Conclusie voor MT en architectuur:
- Kosten per eenheid daalden met 13,3% dankzij schaalvoordeel op vaste basisinfra.
- Marginale kosten per extra zending: (2.500 / 160.000) = EUR 0,0156 per zending.
- Businesscase voor nieuwe grote klant (+150.000 zendingen/mnd):
  Verwachte extra cloudkosten = circa EUR 2.340/mnd -> direct mee te nemen in offerte.
```

## Veelvoorkomende fouten

- **Een onduidelijke of manipuleerbare eenheid kiezen**: kosten per "aangemaakte VM" of per "gigabyte opslag" zeggen niets over bedrijfswaarde en kunnen zelfs verspilling belonen.
- **Vaste kosten en opstartinvesteringen niet scheiden**: bij een nieuw platform met nog weinig gebruikers lijken de kosten per eenheid extreem hoog; toon daarom zowel totale als marginale kosten.
- **Factuurpieken door vooruitbetaling niet amortiseren**: als je in januari een jaarcontract of 1-jarige reservering ineens meeneemt, klopt de unit cost in januari niet meer; verdeel kosten altijd over de gebruiksmaanden.
- **Alleen op IT-kosten sturen zonder kwaliteits-KPI**: kosten per transactie verlagen door redundantie of logging uit te schakelen levert schijnwinst op als de beschikbaarheid daalt.

## Controle achteraf

- Controleer of zowel Finance als het product- of afdelingsmanagement de gekozen eenheid herkent en gebruikt in begrotingen en businesscases.
- Verifieer dat de teller (kosten) en noemer (volume) automatisch uit betrouwbare bronsystemen worden ingelezen zonder handmatige correcties.
- Toets of vooruitbetaalde licenties en cloudreserveringen geamortiseerd worden meegenomen in het maandcijfer.
- Combineer de unit-cost-KPI op het dashboard met minimaal één kwaliteits- of beschikbaarheidsmetriek (zoals responstijd of uptime).
---
id: ontwerp-storage-lifecycle-tiers-hot-cool-archive
title: Geautomatiseerde opslag-lifecycle (Hot, Cool, Cold, Archive) ontwerpen
category: ontwerp
subcategory: Cloudontwerp
description: Ontwerprichtlijnen en beleidssjabloon voor het automatisch verplaatsen van objectopslag tussen Hot-, Cool-, Cold- en Archive-tiers op basis van toegangspatronen en bewaartermijnen.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Opslag, FinOps]
tags: [storage-lifecycle, hot-tier, cool-tier, cold-tier, archive, object-storage, retentie, kostenreductie]
wp: [P2-K1-W1, P2-K2-W1]
related: [ontwerp-archiveringsbeleid-koude-opslag-kosten, ontwerp-cloud-finops-kostenbeheersing-reserveringen, ontwerp-egress-dataverkeer-kosten-beheersen, ontwerp-rightsizing-idle-resources-opschonen]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In vrijwel elke organisatie groeit de hoeveelheid ongestructureerde data (documenten, back-ups, logbestanden, medische beelden of camerabeelden) exponentieel, terwijl meer dan 70 procent van die data na 30 tot 90 dagen zelden nog wordt geopend. Als alle data standaard in de duurste Hot-opslaglaag blijft staan, betaal je structureel te veel. Met geautomatiseerd storage-lifecyclebeheer verplaats je objecten op basis van leeftijd of laatste toegang naar goedkopere lagen zonder handmatig beheer.

## Ontwerpprincipes en afwegingen

Koudere opslaglagen hebben een veel lagere prijs per gigabyte per maand, maar hogere kosten voor leesacties (transacties en retrieval) én een minimale bewaarduur (minimum storage duration). Verwijder of verplaats je een bestand eerder dan die minimumduur, dan rekent de cloudprovider een early-deletion-boete. Daarnaast zijn bestanden in de Archive-laag niet direct leesbaar maar moeten ze eerst worden teruggehaald (rehydration), wat enkele uren kan duren.

| Opslaglaag | Relatieve opslagprijs | Toegangstijd | Minimale bewaarduur | Geschikt voor |
| --- | --- | --- | --- | --- |
| Hot | Hoog (100% referentie) | Direct (milliseconden) | Geen | Actieve applicatiedata, dagelijks gewijzigde bestanden |
| Cool / Infrequent Access | Circa 50% van Hot | Direct (milliseconden) | 30 dagen | Maandrapportages, recente back-ups, gedeelde dossiers |
| Cold | Circa 20% - 25% van Hot | Direct (milliseconden) | 90 dagen | Oudere projectdossiers, kwartaal- en jaarback-ups |
| Archive / Glacier | Circa 5% - 10% van Hot | Uren (rehydration nodig) | 180 dagen | Wettelijke bewaarplicht (7-10 jaar), audit- en fiscale archieven |

## Aanpak en sjabloon

Deel opslagbuckets of containers in per dataclassificatie (bijvoorbeeld actieve documenten, auditlogs en back-ups) met een eigen lifecycle-regelset. Vergeet niet om ook regels op te nemen voor het opschonen van oude objectversies (versioning) en afgebroken multipart-uploads, omdat deze vaak onzichtbaar veel opslagruimte innemen.

```yaml
# Voorbeeld storage-lifecycle beleid (platformonafhankelijk sjabloon)
lifecycle_policies:
  - name: "applicatie-logs-en-audits"
    prefix: "logs/"
    rules:
      - move_to_cool_after_days: 30
      - move_to_cold_after_days: 90
      - move_to_archive_after_days: 365
      - delete_after_days: 2555 # 7 jaar wettelijke bewaartermijn

  - name: "gebruikersdocumenten-projecten"
    prefix: "dossiers/"
    rules:
      - move_to_cool_if_not_accessed_days: 60
      - move_to_cold_if_not_accessed_days: 180
      - delete_noncurrent_versions_after_days: 90

  - name: "opslag-hygiene"
    prefix: "*"
    rules:
      - abort_incomplete_multipart_upload_days: 7
      - delete_expired_delete_markers: true
```

## Voorbeeld

Een regionale ziekenhuis- en diagnostiekorganisatie bewaart 180 TB aan diagnostische exports, systeemlogs en PDF-dossiers in cloud object storage. Alles staat momenteel in de Hot-tier (circa 0,020 euro/GB/maand), wat neerkomt op 3.600 euro per maand. Uit toegangsanalyse blijkt dat 20 TB actief is (< 30 dagen), 40 TB incidenteel wordt geraadpleegd (30-180 dagen), 50 TB oudere dossiers betreft (180-365 dagen) en 70 TB puur wordt bewaard voor wettelijke retentie (> 1 jaar).

```text output
Kostenvergelijking storage-lifecycle - Diagnostiekorganisatie Voorbeeld (180 TB)

Huidige situatie (alles in Hot-tier):
- 180.000 GB x EUR 0,0200 = EUR 3.600 / maand (EUR 43.200 / jaar)

Na invoering geautomatiseerde lifecycle-regels:
- Hot     ( 20 TB x EUR 0,0200) = EUR   400 / maand
- Cool    ( 40 TB x EUR 0,0100) = EUR   400 / maand
- Cold    ( 50 TB x EUR 0,0040) = EUR   200 / maand
- Archive ( 70 TB x EUR 0,0015) = EUR   105 / maand
- Geschatte transitie- en leesfees = EUR  65 / maand
Nieuw totaal                    = EUR 1.170 / maand (EUR 14.040 / jaar)

Netto besparing: EUR 2.430 / maand (67,5% reductie) = EUR 29.160 / jaar
```

## Veelvoorkomende fouten

- **Miljoenen zeer kleine bestanden naar Cold of Archive verplaatsen**: de transactiekosten per 10.000 objecten en minimale objectgrootte (vaak 128 KB) kunnen de verplaatsing duurder maken dan de besparing; bundel kleine logs eerst in archiefbestanden (tar/parquet).
- **Early-deletion-kosten veroorzaken bij korte retentie**: bestanden met een levensduur van 45 dagen naar een Cold-tier (90 dagen minimum) verplaatsen levert boetes op bij verwijdering.
- **Archive-tier gebruiken voor data die direct beschikbaar moet zijn**: als een applicatie of eindgebruiker direct een bestand opvraagt uit Archive, faalt het verzoek zolang rehydration niet is uitgevoerd.
- **Versioning aanzetten zonder opschoonregel**: bij dagelijkse overschrijvingen groeit de verborgen hoeveelheid oude versies snel tot een veelvoud van de zichtbare data.

## Controle achteraf

- Controleer of de lifecycle-regels exact aansluiten op de juridische en AVG-bewaartermijnen (niet te vroeg verwijderen, maar ook niet onnodig lang bewaren).
- Verifieer dat voor objecten met een grootte onder 128 KB een filter of voorafgaande bundeling is ingericht voordat ze naar Cool/Cold/Archive gaan.
- Test een gecontroleerde herstelactie (rehydration) uit de Archive-laag en leg de daadwerkelijke doorlooptijd vast in het beheerhandboek.
- Monitor de maandelijkse factuur op transactie-, retrieval- en early-deletion-regels om onbedoelde toegangspatronen snel te corrigeren.
---
id: ontwerp-spot-instances-preemptible-workloads
title: Fault-tolerante batch- en testworkloads ontwerpen voor Spot- en Preemptible-instanties
category: ontwerp
subcategory: Cloudontwerp
description: Architectuurprincipes voor het benutten van sterk afgeprijsde Spot- en Preemptible-compute zonder beschikbaarheidsrisico via checkpointing, wachtrijen en automatische fallback.
kind: reference
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, Cloud, FinOps]
tags: [spot-instances, preemptible, batchverwerking, fault-tolerance, checkpointing, autoscaling, finops, ci-cd]
wp: [P2-K1-W1, P2-K2-W1]
related: [ontwerp-cloud-finops-kostenbeheersing-reserveringen, ontwerp-rightsizing-idle-resources-opschonen, ontwerp-cloud-kostenallocatie-showback-chargeback, ontwerp-green-finops-co2-voetafdruk-it]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Cloudproviders bieden ongebruikte rekencapaciteit aan met kortingen van 60 tot 90 procent via Spot- of Preemptible-instanties. Het nadeel is dat de provider deze capaciteit op elk moment met een korte waarschuwing (meestal 30 tot 120 seconden) kan terugvorderen. Door geschikte workloads zoals CI/CD-runners, data-analyse, mediaverwerking en nachtelijke batchjobs bewust fault-tolerant te ontwerpen, benut je maximale kostenreductie zonder dat een onderbreking tot dataverlies of uitval leidt.

## Ontwerpprincipes en afwegingen

Spot-instanties zijn uitsluitend geschikt voor stateless of hervatbare workloads. De applicatie of orchestrator moet een onderbrekingssignaal (eviction notice) kunnen afvangen, lopende taken netjes terugplaatsen in een wachtrij of opslaan via een checkpoint, en automatisch vervangende capaciteit opstarten. Diversificatie over meerdere VM-families en beschikbaarheidszones verlaagt de kans op gelijktijdige uitval drastisch.

| Workloadtype | Geschikt voor Spot? | Vereiste ontwerpmaatregel | Verwachte besparing |
| --- | --- | --- | --- |
| CI/CD build-agents en test-runners | Zeer geschikt | Kortlopende jobs (< 15 min) met automatische retry | 65% tot 80% |
| Batch- en ETL-dataverwerking | Zeer geschikt | Opdelen in kleine taken via wachtrij + checkpointing | 60% tot 85% |
| Stateless web/API-workers (extra schaal) | Geschikt (hybride) | Basis op On-Demand/RI, piekcapaciteit op Spot | 40% tot 60% op piek |
| Relationele databases en stateful cores | Ongeschikt | Gebruik On-Demand met Reserved Instances of Savings Plans | N.v.t. (te hoog risico) |

## Aanpak en sjabloon

Ontwerp een gemengde (hybride) compute-pool: een stabiele basislaag op reguliere of gereserveerde instanties aangevuld met een flexibele Spot-pool over minimaal drie verschillende VM-types en meerdere zones. Zorg dat de workload volledig idempotent is, zodat het opnieuw uitvoeren van een afgebroken taak nooit tot dubbele boekingen of corrupte bestanden leidt.

```text safe
Architectuurpatroon Spot-bestendige batchverwerking
1. Ontkoppeling via wachtrij (Queue-based load leveling):
   - Producer plaatst kleine, onafhankelijke taken (max 5-10 min) in Message Queue
   - Worker leest taak met visibility timeout; bij uitval wordt taak automatisch vrijgegeven

2. Afhandeling onderbrekingssignaal (30-120 seconden):
   - Metadata-endpoint monitoren op eviction/preemption notice
   - Direct stoppen met ophalen van nieuwe taken (graceful drain)
   - Tussenresultaat wegschrijven naar gedeelde object storage (checkpoint)
   - Huidige taak netjes terugzetten in wachtrij als afronden niet meer lukt

3. Capaciteitsdiversificatie en fallback:
   - Definieer minimaal 3 tot 5 equivalente VM-types (bijv. D4s_v5, D4as_v5, E4s_v5)
   - Spreid over meerdere Availability Zones met strategie "lowest eviction rate"
   - Stel automatische fallback naar On-Demand in als Spot-capaciteit tijdelijk op is
```

## Voorbeeld

Een Nederlandse ingenieurs- en GIS-organisatie verwerkt maandelijks satelliet- en hoogtekaarten via een Kubernetes-batchcluster. De berekeningen draaien circa 14.000 vCPU-uren per maand op reguliere On-Demand-nodes tegen 6.300 euro per maand. Het team splitst de kaarttegels op in onafhankelijke taken van 4 minuten in een wachtrij, voegt checkpointing naar object storage toe en verplaatst de worker-nodepool naar een gediversifieerde Spot-pool met 2 reguliere basisnodes.

```text output
Kosten- en betrouwbaarheidsresultaat - GIS-organisatie Voorbeeld

Situatie VOOR (100% On-Demand worker-pool):
- 14.000 vCPU-uren x EUR 0,45 / uur          = EUR 6.300 / maand
- Gemiddelde doorlooptijd maandbatch         = 14 uur

Situatie NA (2 On-Demand basisnodes + gediversifieerde Spot-pool):
- Basisnodes (orchestratie + monitoring)     = EUR   520 / maand
- Spot-capaciteit (75% gemiddelde korting)   = EUR 1.445 / maand
- Extra overhead door retries (4% evictions) = EUR    58 / maand
Nieuw totaal                                 = EUR 2.023 / maand

Netto besparing                              = EUR 4.277 / maand (67,9%)
Succespercentage batchjobs                   = 100% (automatisch hervat bij eviction)
```

## Veelvoorkomende fouten

- **Slechts één VM-type en één zone selecteren**: als juist dat type schaars wordt in die zone, vallen alle Spot-nodes tegelijk uit en ligt de hele verwerking stil.
- **Geen idempotente verwerking ontwerpen**: als een afgebroken taak opnieuw start en halverwege al records in een database heeft geschreven, ontstaan dubbele of inconsistente gegevens.
- **Langlopende monolithische taken zonder checkpointing**: een berekening van 6 uur die na 5 uur wordt onderbroken begint anders helemaal opnieuw, waardoor de besparing volledig verdampt.
- **Vergeten dat ook testomgevingen een fallback nodig hebben**: als tijdens een kritieke release alle Spot-capaciteit tijdelijk bezet is, moet de CI/CD-pipeline automatisch kunnen uitwijken naar On-Demand.

## Controle achteraf

- Simuleer een gecontroleerde Spot-onderbreking (chaos-test) om te verifiëren dat de applicatie het eviction-signaal binnen 5 seconden detecteert en taken netjes overdraagt.
- Controleer of de autoscaling-configuratie minimaal drie verschillende VM-families en meerdere beschikbaarheidszones bevat.
- Verifieer dat de automatische fallback naar On-Demand werkt en dat een kostenalert afgaat als het aandeel On-Demand-fallback onverwacht hoog oploopt.
- Bevestig dat taken idempotent zijn door dezelfde taak tweemaal achter elkaar uit te voeren en te controleren op identieke, foutloze uitvoer.
---
id: ontwerp-green-finops-co2-voetafdruk-it
title: Green FinOps: CO2-uitstoot en energie-efficiëntie meenemen in IT-ontwerpkeuzes
category: ontwerp
subcategory: Governance en advies
description: Ontwerpkader om energieverbruik, datacenter-PUE, koolstofarme cloudregio's en hardwarelevensduur naast euro's mee te wegen in IT-architectuurbeslissingen.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, FinOps, Duurzaamheid]
tags: [green-finops, co2-voetafdruk, pue, duurzaamheid, koolstofarme-regio, energie-efficientie, esg, csrd]
wp: [P2-K1-W1, B1-K3-W1]
related: [ontwerp-duurzame-it-green-it-levensduur, duurzaamheid-it-energie-overwegingen, ontwerp-rightsizing-idle-resources-opschonen, ontwerp-spot-instances-preemptible-workloads]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Kostenbeheersing en duurzaamheid versterken elkaar binnen IT-architectuur: elke ongebruikte server, inefficiënte databasequery of overbodige terabyte opslag kost zowel euro's als elektriciteit en CO2-uitstoot. Tegelijk stellen Europese rapportageregels zoals CSRD en interne klimaatdoelen steeds hogere eisen aan aantoonbare duurzaamheid. Met Green FinOps neem je energie-efficiëntie en CO2-equivalenten (CO2e) als vaste ontwerpcriteria op naast kosten, prestaties en veiligheid.

## Ontwerpprincipes en afwegingen

De milieu-impact van IT bestaat uit twee delen: operationele uitstoot (elektriciteitsverbruik tijdens gebruik, Scope 2/3) en belichaamde uitstoot (embodied carbon door productie en afvoer van hardware, Scope 3). Bij cloudontwerp stuur je op drie knoppen: minder verspilling (rightsizing en uitschakelen), efficiëntere datacenters (lage Power Usage Effectiveness, PUE) en locatie-/tijdkeuze (regio's met een hoog aandeel hernieuwbare energie zoals waterkracht en wind).

| Ontwerpknop | Impact op CO2-uitstoot | Impact op kosten (euro's) | Praktisch aandachtspunt |
| --- | --- | --- | --- |
| Regiokeuze (koolstofarme regio) | Zeer hoog (tot 5x lagere gCO2/kWh) | Neutraal tot licht lager | Controleer AVG-dataverblijf (EU/EER) en netwerklatentie |
| Rightsizing & snoozing | Hoog (direct minder kWh en minder servers) | Hoog (15% - 35% besparing) | Eenvoudigste stap met direct dubbel voordeel |
| Moderne / ARM-processoren | Gemiddeld tot hoog (meer werk per Watt) | 15% - 25% lagere compute-prijs | Controleer softwarecompatibiliteit voor ARM64 |
| Time-shifting van batchjobs | Gemiddeld (draaien bij overschot zon/wind) | Vaak lager (combinatie met Spot) | Alleen geschikt voor niet-tijdkritische verwerking |
| Levensduurverlenging werkplekken | Hoog (minder productie-uitstoot laptops) | Lager jaarlijks vervangingsbudget | Bewaak beveiligingsupdates en reparatiekosten |

## Aanpak en sjabloon

Breid het standaard architectuurbesluit (ADR) en de businesscase uit met een eenvoudige duurzaamheidsparagraaf. Gebruik de emissierapportages van cloudproviders (zoals Emissions Impact Dashboard of Customer Carbon Footprint Tool) in combinatie met het eigen datacenter-energieverbruik en de PUE-waarde.

```text safe
Green FinOps beslissjabloon voor architectuurkeuzes
1. Bereken energie- en CO2-indicatie voor on-premises vs. cloud:
   - Energie_totaal (kWh) = IT_vermogen (kW) x Uren x PUE
     (Richtwaarden PUE: oud eigen serverhok 1,8-2,2 | modern colo 1,3 | hyperscaler 1,1-1,2)
   - Uitstoot_operationeel (kg CO2e) = Energie_totaal (kWh) x Regio_emissiefactor (kg/kWh)

2. Check de 4 Green FinOps ontwerpregels:
   [ ] Staan niet-latente workloads in een koolstofarme EU-regio (bijv. Zweden/Noorwegen)?
   [ ] Zijn test/dev-omgevingen uitgeschakeld buiten kantoortijd?
   [ ] Wordt opslag automatisch opgeschoond via lifecycle-regels?
   [ ] Is ARM/energiezuinige compute overwogen voor stateless workloads?

3. Rapporteer in businesscase altijd twee kolommen naast elkaar:
   - Financieel: EUR per maand / per eenheid
   - Ecologisch: kg CO2e per maand / per eenheid (SCI - Software Carbon Intensity)
```

## Voorbeeld

Een Nederlandse onderwijskoepel onderzoekt de migratie van een lokaal verouderd serverpark (18 fysieke servers, gemiddeld 9,5 kW IT-last, PUE 1,95) naar een moderne cloudomgeving. Voor de niet-latente onderzoeks- en archiefworkloads vergelijkt de architect een standaard West-Europese regio met een koolstofarme Noord-Europese EU-regio (Zweden, hoog aandeel water- en windkracht), gecombineerd met rightsizing en snoozing.

```text output
Green FinOps vergelijking (per jaar) - Onderwijskoepel Voorbeeld

1. Huidig eigen datacenter (PUE 1,95, gemiddelde NL stroommix 0,32 kg CO2/kWh):
   - Energieverbruik: 9,5 kW x 8.760 uur x 1,95 = 162.279 kWh / jaar
   - Operationele CO2-uitstoot                  =  51.929 kg CO2e / jaar
   - Geschatte stroom- en koelkosten            =  EUR 42.190 / jaar

2. Cloud West-Europa + rightsizing/snoozing (PUE 1,18, ~35% minder compute):
   - Geschat energieverbruik (incl. PUE)        =  63.800 kWh / jaar
   - Operationele CO2-uitstoot (markt/locatie)  =  14.674 kg CO2e / jaar (-71,7%)

3. Hybride keuze: interactief in West-Europa, batch/archief in Zweden (EU):
   - Geschat energieverbruik (incl. PUE)        =  63.800 kWh / jaar
   - Operationele CO2-uitstoot                  =   4.980 kg CO2e / jaar (-90,4%)
   - Extra netwerklatentie voor batch/archief   =  +22 ms (niet merkbaar voor gebruiker)
   - Financiële impact t.o.v. alleen West-EU    =  -EUR 3.100 / jaar (lagere regio-tarieven)
```

## Veelvoorkomende fouten

- **Alleen op CO2 sturen en AVG/dataverblijf negeren**: een regio buiten de EER kan goedkoop en groen zijn, maar schendt mogelijk wettelijke eisen voor persoonsgegevens.
- **Alleen operationele stroom meten en hardwareproductie vergeten**: werkplekken en laptops veroorzaken 70 tot 80 procent van hun levenslange CO2-uitstoot tijdens productie; een jaar langer gebruiken bespaart vaak meer dan kleine stroombesparingen.
- **Groene stroomcertificaten verwarren met daadwerkelijke reductie**: een datacenter kan op papier 100 procent gecompenseerd zijn, terwijl onnodige idle servers nog steeds schaarse netcapaciteit en grondstoffen verbruiken.
- **Latentiegevoelige applicaties ver van gebruikers plaatsen**: een interactieve VDI- of database-applicatie naar een verre regio verplaatsen verslechtert de gebruikerservaring en kan extra egress-kosten veroorzaken.

## Controle achteraf

- Controleer of elke nieuwe architectuurkeuze en businesscase naast de TCO in euro's ook een onderbouwde inschatting van energieverbruik en CO2e bevat.
- Verifieer dat gekozen koolstofarme cloudregio's binnen de toegestane juridische grenzen (EU/EER) vallen en voldoen aan de maximale latentie-eis.
- Controleer periodiek de CO2- en gebruiksrapportages van de cloudprovider en neem deze cijfers op in de jaarlijkse ESG- of duurzaamheidsrapportage.
- Beoordeel bij elke hardware-refresh of levensduurverlenging (bijvoorbeeld van 3 naar 4 of 5 jaar) en circulaire herinzet technisch en veilig haalbaar zijn.
---
id: ontwerp-budgetbewaking-anomalie-alerts-cloud
title: Geautomatiseerde budgetdrempels en kostenanomalie-alerts ontwerpen voor cloudsubscriptions
category: ontwerp
subcategory: Beheerprocessen
description: Praktisch ontwerp voor proactieve budgetalerts, forecast-drempels en geautomatiseerde anomaliedetectie om onverwachte cloudkosten binnen uren te stoppen.
kind: procedure
platform: Platformonafhankelijk
difficulty: beginner
tech: [Architectuur, FinOps, Cloud]
tags: [budgetbewaking, anomalie-detectie, alerts, finops, cloudkosten, escalatie, forecast, kostenbeheersing]
wp: [B1-K2-W1, B1-K2-W2]
related: [cloudkosten-governance-tags-budgetten, ontwerp-cloud-kostenallocatie-showback-chargeback, ontwerp-rightsizing-idle-resources-opschonen, ontwerp-egress-dataverkeer-kosten-beheersen]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In een pay-as-you-go cloudomgeving kan een verkeerde autoscaling-regel, een oneindige serverless-lus of een gecompromitteerd account (cryptomining) binnen één weekend duizenden euro's aan onvoorziene kosten veroorzaken. Wie pas aan het einde van de maand naar de factuur kijkt, is altijd te laat. Met een gelaagd ontwerp van budgetdrempels, forecast-waarschuwingen en automatische anomaliedetectie signaleer en begrens je afwijkingen binnen enkele uren.

## Ontwerpprincipes en afwegingen

Een enkel budget op organisatieniveau reageert veel te traag: een kleine testomgeving die plotseling 500 euro per dag uitgeeft valt weg in een totaalbudget van 50.000 euro. Richt budgetbewaking daarom hiërarchisch in per subscription, account of kostenplaats, en combineer vaste drempels (actual én forecasted) met machine-learning anomaliedetectie op dagelijks verbruik. Koppel alerts aan een duidelijke escalatieroute en bepaal vooraf waar automatische ingrepen wel of juist niet zijn toegestaan.

| Alerttype | Wanneer triggert deze? | Doelgroep / kanaal | Automatische actie aanbevolen? |
| --- | --- | --- | --- |
| Actual budget 50% / 80% | Werkelijke maanduitgaven passeren drempel | Applicatie-eigenaar (e-mail / Teams) | Nee, informatief en check op koers |
| Forecasted budget 100% | Verwachte eindstand maand overschrijdt budget | Eigenaar + IT-manager + FinOps | Nee, wel verplicht actieplan binnen 24 uur |
| Kostenanomalie (dagbasis) | Dagkosten wijken > 25% én > EUR 100 af van normaal | On-call / CloudOps + Security | Ja, ticket aanmaken; check op misconfiguratie of misbruik |
| Harde cap / stop-actie | Budget > 120% in sandbox- of trainingsomgeving | Beheerder + cursist/ontwikkelaar | Ja, alleen op non-productie/sandbox (nooit op productie) |

## Aanpak en sjabloon

Leg het budget- en escalatiebeleid als code vast (Infrastructure as Code), zodat elke nieuwe cloudsubscription of sandbox automatisch met drempels en ontvangers wordt opgeleverd. Maak daarnaast een kort draaiboek (runbook) voor wanneer een anomalie-alert afgaat, inclusief een beveiligingscontrole op ongeautoriseerde resources.

```text safe
Sjabloon budgetbewaking en anomalie-escalatie (per subscription/account)
1. Gelaagde budgetdrempels:
   - Niveau 1 (50% actual)     : E-mail naar owner (statuscontrole)
   - Niveau 2 (80% actual)     : Teams/Slack-melding naar team + owner
   - Niveau 3 (100% forecast)  : E-mail + ticket naar owner & IT-manager (actie binnen 1 werkdag)
   - Niveau 4 (110% actual)    : Escalatie naar FinOps-lead + directie/budgethouder

2. Dagelijkse anomaliedetectie:
   - Monitor per dienst (Compute, Storage, Network, AI/API) en per account
   - Drempel: afwijking >= 25% t.o.v. rollend 14-daags gemiddelde EN >= EUR 75 per dag
   - Voorkom alert-moeheid: geen alerts op kleine absolute verschillen (< EUR 25)

3. Runbook bij anomalie-alert (binnen 4 uur uitvoeren):
   Stap A: Identificeer top-3 kostenstijgers (resource, regio, SKU, initiator in auditlog)
   Stap B: Controleer op security-incident (onbekende regio, GPU-VM's, gelekte API-key)
   Stap C: Bij bug/loop -> schaal direct terug of zet rate-limit/quota aan
   Stap D: Documenteer oorzaak en pas limiet/policy aan om herhaling te voorkomen
```

## Voorbeeld

Een Nederlandse MKB-softwareleverancier heeft een ontwikkel- en demo-subscription met een maandbudget van 1.800 euro. Op vrijdagavond veroorzaakt een foutieve webhook een oneindige lus in een serverless-functie die elke seconde grote AI-API-aanroepen en logregels genereert. Dankzij de ingerichte anomaliedetectie en forecast-alert wordt de afwijking zaterdagochtend om 09:15 uur direct opgemerkt.

```text output
Alertlog incidentafhandeling - MKB Softwareleverancier Voorbeeld

Zaterdag 09:15 - Anomalie-alert ontvangen (Teams #cloud-alerts + Pager/Ticket):
- Subscription   : sub-dev-demo (maandbudget EUR 1.800)
- Normaal/dag    : EUR 58 / dag
- Gemeten (24u)  : EUR 412 / dag (+610% boven baseline)
- Forecast maand : EUR 4.950 (275% van budget)
- Hoofdoorzaak   : Function App 'fn-doc-sync' + Log Analytics ingestion

Zaterdag 09:40 - Uitvoering runbook door dienstdoend beheerder:
- Auditlog gecontroleerd -> geen inbraak, oorzaak is deployment van vrijdag 16:45
- Function App gepauzeerd en webhook-retry-limiet ingesteld op max 3 pogingen
- Dagelijkse ingestion-cap (5 GB/dag) geactiveerd op dev Log Analytics workspace

Financiële impact:
- Werkelijke meerkosten door incident : EUR 354
- Voorkomen schade (zonder alert tot maandafsluiting): circa EUR 3.150+
```

## Veelvoorkomende fouten

- **Automatische shutdown instellen op productie-subscriptions**: als een productieomgeving door een drukke verkoopdag over het budget heen gaat en automatisch stopt, is de bedrijfsschade vele malen groter dan de extra cloudfactuur.
- **Alerts sturen naar één persoonlijk e-mailadres**: als die medewerker op vakantie is of uit dienst gaat, ziet niemand de waarschuwing; stuur alerts altijd naar een gedeelde teammailbox, Teams/Slack-kanaal of ITSM-ticketsysteem.
- **Alleen drempels op 100 procent instellen**: wanneer je pas bij 100 procent een signaal krijgt, is het budget al op voordat het team tijd heeft om in te grijpen; gebruik altijd 80 procent actual én 100 procent forecast.
- **Geen minimumbedrag instellen bij anomaliedetectie**: een stijging van 2 euro naar 4 euro is 100 procent afwijking, maar veroorzaakt alleen ruis waardoor teams echte alerts gaan negeren.

## Controle achteraf

- Controleer of elke actieve subscription, account en sandbox-omgeving aantoonbaar is voorzien van budgetdrempels (actual en forecast) en dagelijkse anomaliedetectie.
- Test de alertketen door tijdelijk een lage testdrempel in te stellen en te verifiëren dat de melding daadwerkelijk aankomt in het teamkanaal en ticketsysteem.
- Verifieer dat voor niet-productieomgevingen harde quota's (zoals maximaal aantal GPU-cores of log-ingestion-caps) actief zijn.
- Evalueer elk kwartaal of de ingestelde budgetten nog passen bij de actuele groei en pas drempels aan om alert-moeheid te voorkomen.
