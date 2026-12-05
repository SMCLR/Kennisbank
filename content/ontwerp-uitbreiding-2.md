---
id: high-availability-beschikbaarheid-sla-rekenen
title: High Availability, beschikbaarheid en SLA rekenen (negens, serie en parallel)
category: ontwerp
subcategory: Continuiteit
description: Beschikbaarheid en toegestane uitvaltijd (negens) berekenen, ketenbeschikbaarheid in serie en parallel doorrekenen, SPOF's herkennen en MTBF/MTTR koppelen aan een HA-ontwerp.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [High Availability, SLA, Redundantie, PowerShell, Python]
tags: [high availability, ha, beschikbaarheid, availability, sla, sla rekenen, negens, nines, 99.9, 99.99, 99.999, uptime, downtime, uitvaltijd, spof, single point of failure, serie, parallel, ketenbeschikbaarheid, composite sla, mtbf, mttr, redundantie, n+1, 2n, active-active, active-passive, failover, cluster]
wp: [P2-K1-W1, B1-K2-W2]
related: [sla-kpi-afspraken, ha-dr-p2v-v2v-concept, database-replicatie-ha-concept, disaster-recovery-plan-bcp-sjabloon, fhrp-hsrp-vrrp-gateway-redundantie, reverse-proxy-load-balancing-concept]
status: general
errorcodes: []
source: Microsoft Learn - Azure Well-Architected Framework: Reliability | https://learn.microsoft.com/en-us/azure/well-architected/reliability/ | official | niet live gecontroleerd (2026-12)
source: Microsoft - Service Level Agreements (SLA) Summary for Online Services | https://www.microsoft.com/licensing/docs/view/Service-Level-Agreements-SLA-for-Online-Services | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een opdrachtgever vraagt om "99,9% beschikbaarheid" of "een systeem dat niet mag uitvallen", moet je als ontwerper of beheerder die eis kunnen doorrekenen. Een klein verschil in beschikbaarheidspercentage heeft grote gevolgen voor de toegestane uitvaltijd, het aantal redundante componenten en de kosten. In dit artikel leer je beschikbaarheid berekenen vanuit MTBF en MTTR, de "negens"-tabel gebruiken, ketenbeschikbaarheid in serie en parallel doorrekenen (Composite SLA) en verborgen Single Points of Failure (SPOF's) herkennen.

## Wanneer gebruik je dit?

- Bij het opstellen van een technisch ontwerp waarin een SLA-eis uit de requirements moet worden vertaald naar redundantie.
- Bij het beoordelen of een bestaande infrastructuur of cloudarchitectuur de beloofde beschikbaarheid daadwerkelijk kan halen.
- Bij het onderbouwen van de meerkosten van een cluster, dubbele firewall of redundante internetlijn tegenover het management.

## Kernformules: beschikbaarheid, MTBF en MTTR

De theoretische beschikbaarheid van een enkel component hangt af van twee grootheden: hoe lang het gemiddeld storingsvrij draait (**MTBF**, Mean Time Between Failures) en hoe snel het gemiddeld hersteld wordt (**MTTR**, Mean Time To Repair/Recover).

```text safe
Beschikbaarheid (A) = MTBF / (MTBF + MTTR)

Gemeten beschikbaarheid (%) = ((Afgesproken tijd - Ongeplande uitvaltijd) / Afgesproken tijd) * 100
```

Voorbeeld: een server heeft een gemiddelde MTBF van 718 uur en een MTTR van 2 uur. Dan is de beschikbaarheid `718 / (718 + 2) = 0,99722`, oftewel **99,72%**. Verkort je de MTTR naar 1 uur (bijvoorbeeld met betere monitoring en een duidelijk runbook), dan stijgt de beschikbaarheid naar `718 / 719 = 99,86%`. Snellere detectie en herstel verbeteren de beschikbaarheid dus direct, ook zonder nieuwe hardware.

## De "negens"-tabel: toegestane uitvaltijd

Beschikbaarheid op 24×7-basis (365 dagen = 525.600 minuten per jaar; 30 dagen = 43.200 minuten per maand; 7 dagen = 10.080 minuten per week) wordt vaak uitgedrukt in "negens".

| Beschikbaarheid | Uitval per jaar (365 d) | Uitval per maand (30 d) | Uitval per week (7 d) | Typische architectuur |
|---|---|---|---|---|
| **99%** ("twee negens") | 3 d, 15 u, 36 m | 7 u, 12 m | 1 u, 40 m, 48 s | Enkele server met goede back-up (geen HA) |
| **99,5%** | 1 d, 19 u, 48 m | 3 u, 36 m | 50 m, 24 s | Enkele server met snelle herstelprocedure of basis-cloud-VM |
| **99,9%** ("drie negens") | 8 u, 45 m, 36 s | 43 m, 12 s | 10 m, 5 s | Redundante componenten (N+1), geautomatiseerde herstart/failover |
| **99,95%** | 4 u, 22 m, 48 s | 21 m, 36 s | 5 m, 2 s | Cluster over meerdere hosts of Availability Zones |
| **99,99%** ("vier negens") | 52 m, 34 s | 4 m, 19 s | 1 m, 1 s | Volledige HA op elke laag (netwerk, compute, opslag, DB) zonder SPOF |
| **99,999%** ("vijf negens") | 5 m, 15 s | 26 s | 6 s | Multi-region active-active met geautomatiseerde failover en zero-downtime uitrol |

> [!LET OP] Spreek altijd vooraf af of gepland onderhoud (patching, herstarts) buiten de SLA-berekening valt en of de SLA geldt voor 24×7 of alleen kantoortijden (bijvoorbeeld 5×9). Een herstart van 15 minuten kost op een 24×7-SLA van 99,99% al ruim een kwart van het gehele jaarbudget aan uitvaltijd.

## Ketenbeschikbaarheid: serie versus parallel

Een IT-dienst bestaat bijna nooit uit een enkel systeem, maar uit een keten: firewall, switch, load balancer, webservers, database en DNS. De totale beschikbaarheid (**Composite SLA**) bereken je op twee manieren.

### 1. Componenten in serie (afhankelijk van elkaar)

Als elke schakel moet werken om de dienst te leveren, vermenigvuldig je de beschikbaarheden (als decimaal getal tussen 0 en 1):

```text safe
A_serie = A1 * A2 * A3 * ... * An
```

De keten is altijd **lager** dan de zwakste schakel. Heb je drie losse componenten in serie van elk 99,9% (`0,999`), dan is het totaal `0,999 * 0,999 * 0,999 = 0,997003`, oftewel **99,70%** (ruim 26 uur uitval per jaar). Eén enkel component zonder reserve is een **Single Point of Failure (SPOF)**.

### 2. Componenten parallel (redundant)

Als twee onafhankelijke componenten dezelfde taak kunnen overnemen, valt de dienst pas uit wanneer **beide** tegelijk defect zijn. De kans op uitval van een component is `(1 - A)`. De gecombineerde beschikbaarheid is:

```text safe
A_parallel = 1 - ((1 - A1) * (1 - A2))
```

Twee onafhankelijke webservers van elk 99,9% (`0,999`) leveren theoretisch `1 - (0,001 * 0,001) = 0,999999` (**99,9999%**).

> [!WAARSCHUWING] De parallelformule gaat uit van **onafhankelijke uitval**. Draaien twee "redundante" VM's op dezelfde fysieke hypervisor, delen ze dezelfde stroomgroep of wijst een foutieve configuratie-update beide servers tegelijk uit (common-mode failure), dan geldt de hoge parallelwaarde in de praktijk niet.

## Redundantiemodellen en HA-patronen

| Model | Uitleg | Voorbeeld | Aandachtspunt |
|---|---|---|---|
| **N** | Exact genoeg capaciteit voor normale belasting; geen reserve | 1 firewall, 1 database | Elke storing of herstart veroorzaakt uitval (SPOF) |
| **N+1** | Benodigde capaciteit plus een reservecomponent | 3 hosts waar er 2 nodig zijn; dubbele voeding (PSU) | Tijdens uitval van een node mag geen tweede node uitvallen |
| **2N (Active-Passive)** | Volledige dubbele uitvoering; de tweede staat stand-by | Primair/secundair firewallpaar of failover-cluster | Test de failover regelmatig; passieve node kan ongemerkt verouderen |
| **2N (Active-Active)** | Volledige dubbele uitvoering; beide verwerken verkeer | Load-balanced webservers over twee zones | Elke zijde moet piekbelasting aankunnen als de andere helft wegvalt (max. 50% benutting) |

> [!VERIFIEER] Exacte SLA-percentages, uitzonderingen (zoals gepland onderhoud of regio-uitval) en vergoedingsregelingen verschillen per cloud- en internetleverancier en veranderen periodiek. Controleer voor een formeel ontwerp altijd de actuele SLA-documentatie van de gekozen diensten.

## Rekenhulpmiddel in PowerShell

Met onderstaand script reken je snel een keten van seriële en parallelle lagen door en zet je het resultaat om naar verwachte uitvaltijd per jaar en maand.

```powershell safe
function Get-ParallelAvailability {
    param([double[]]$Nodes)
    $failProb = 1.0
    foreach ($a in $Nodes) { $failProb *= (1.0 - $a) }
    return (1.0 - $failProb)
}

function Get-CompositeAvailability {
    param([double[]]$Layers)
    $total = 1.0
    foreach ($a in $Layers) { $total *= $a }
    return $total
}

function Format-Downtime {
    param([double]$Availability, [int]$Days = 365)
    $downtimeMin = (1.0 - $Availability) * $Days * 24 * 60
    $ts = [TimeSpan]::FromMinutes($downtimeMin)
    return "{0}d {1}u {2}m {3}s" -f $ts.Days, $ts.Hours, $ts.Minutes, $ts.Seconds
}

# Scenario A: enkele load balancer, 2 webservers parallel, enkele database
$webLaag = Get-ParallelAvailability -Nodes @(0.999, 0.999)
$ketenA  = Get-CompositeAvailability -Layers @(0.9995, $webLaag, 0.999)

# Scenario B: redundante load balancer, 2 webservers, HA-databasecluster (99,95%)
$lbLaag  = Get-ParallelAvailability -Nodes @(0.9995, 0.9995)
$ketenB  = Get-CompositeAvailability -Layers @($lbLaag, $webLaag, 0.9995)

Write-Output ("Scenario A (met SPOF): {0:P4} | Uitval/jaar: {1}" -f $ketenA, (Format-Downtime $ketenA 365))
Write-Output ("Scenario B (HA-keten): {0:P4} | Uitval/jaar: {1}" -f $ketenB, (Format-Downtime $ketenB 365))
```

Belangrijkste onderdelen:
- `Get-ParallelAvailability` vermenigvuldigt de faalkansen `(1 - A)` van redundante nodes in dezelfde laag.
- `Get-CompositeAvailability` vermenigvuldigt de resulterende beschikbaarheden van alle lagen in serie.
- `Format-Downtime` vertaalt het uitvalpercentage naar dagen, uren, minuten en seconden voor 365 dagen (of 30 dagen voor een maandoverzicht).

## Voorbeelduitvoer

Uitvoer van het script voor een fictieve webapplicatie van `contoso.local` (doel-SLA: 99,9%, maximaal 8 uur 45 minuten uitval per jaar):

```text output
Scenario A (met SPOF): 99,8500% | Uitval/jaar: 0d 13u 8m 39s
Scenario B (HA-keten): 99,9499% | Uitval/jaar: 0d 4u 23m 27s
```

In Scenario A halen de dubbele webservers het resultaat niet op: de enkele load balancer (`LB-01`) en enkele database (`SRV-SQL01`) trekken de hele keten omlaag naar 99,85%, waarmee de doel-SLA van 99,9% wordt gemist. Na het toevoegen van redundantie op beide SPOF's daalt de theoretische uitval naar 4 uur en 23 minuten per jaar.

## Veelvoorkomende fouten

- **Alleen de SLA van het sterkste onderdeel noemen.** Een applicatie achter een 99,99%-load balancer met een enkelvoudige 99,9%-database haalt nooit 99,99%.
- **Verborgen SPOF's over het hoofd zien.** Denk aan gedeelde stroomvoorziening, een enkele core-switch, interne DNS/Active Directory, verlopen TLS-certificaten of een enkele internetverbinding.
- **Twee "redundante" VM's op dezelfde host zetten.** Zonder anti-affinity-regels in Hyper-V, vSphere of Proxmox kunnen beide nodes op dezelfde fysieke server belanden.
- **High Availability verwarren met back-up.** HA beschermt tegen hardware- of node-uitval, niet tegen verwijderde tabellen of ransomware (die direct worden gerepliceerd naar de tweede node).
- **Infrastructuur-SLA verwarren met applicatiebeschikbaarheid.** Foutieve deployments, geheugenlekken en vergeten herstarts kosten vaak meer downtime dan hardwarestoringen.

## Controle achteraf

1. Zijn alle schakels in de keten (WAN, firewall, switch, DNS/AD, load balancer, applicatie, database, opslag, stroom) meegenomen in de Composite SLA-berekening?
2. Is voor elke laag vastgesteld of er een SPOF bestaat en of dat risico past bij de gevraagde SLA?
3. Zijn redundante componenten fysiek en logisch gescheiden (anti-affinity, gescheiden stroomgroepen of Availability Zones)?
4. Sluiten het serviceraam (bijvoorbeeld 24×7 of 5×9) en geplande onderhoudsvensters aan op de contractuele SLA?

---
id: cloudmodellen-iaas-paas-saas-hybride
title: Cloudmodellen: IaaS, PaaS, SaaS en deploymentmodellen (public, private, hybride)
category: ontwerp
subcategory: Cloud en architectuur
description: Overzicht van IaaS, PaaS en SaaS met het Shared Responsibility Model, deploymentmodellen (on-premises, private, public, hybride, multi-cloud) en een keuzematrix voor IT-ontwerp.
kind: concept
platform: Platformonafhankelijk (Azure, AWS, Microsoft 365, on-premises)
difficulty: beginner
tech: [Cloud, IaaS, PaaS, SaaS, Microsoft Azure, Microsoft 365]
tags: [cloud, cloudmodellen, cloud computing, iaas, paas, saas, on-premises, public cloud, private cloud, hybride cloud, hybrid cloud, multi-cloud, shared responsibility model, gedeelde verantwoordelijkheid, nist, azure, aws, microsoft 365, vendor lock-in, schaalbaarheid, elasticiteit, architectuur, ontwerp, keuzematrix]
wp: [P2-K1-W1, B1-K3-W1, P2-K2-W1]
related: [azure-basisbegrippen-resourcegroepen-vm, tco-kostenraming-hardware-cloud-advies, avg-gdpr-privacy-voor-it-beheer, requirements-verzamelen, containers-versus-vms, migratieplan-opstellen]
status: general
errorcodes: []
source: NIST SP 800-145 - The NIST Definition of Cloud Computing | https://csrc.nist.gov/pubs/sp/800/145/final | official | niet live gecontroleerd (2026-12)
source: Microsoft Learn - Shared responsibility in the cloud | https://learn.microsoft.com/en-us/azure/security/fundamentals/shared-responsibility | official | niet live gecontroleerd (2026-12)
---

## Doel

Bij vrijwel elk modern IT-ontwerp of applicatieadvies komt dezelfde vraag terug: draaien we deze dienst lokaal (on-premises) of in de cloud, en kiezen we dan voor IaaS, PaaS of SaaS? Een verkeerde keuze leidt tot onnodig hoge beheerlast, oplopende maandkosten of onduidelijkheid over beveiliging. Dit artikel legt de service- en deploymentmodellen helder uit volgens de NIST-definitie en het Shared Responsibility Model, zodat je een onderbouwde keuze kunt maken.

## Wanneer gebruik je dit?

- Bij het adviseren over een nieuwe applicatie of het vervangen van verouderde on-premises servers.
- Bij het bepalen wie verantwoordelijk is voor patching, back-ups, MFA, firewalls en databeveiliging in een cloudomgeving.
- Bij het opstellen van een cloud- of hybride architectuur voor een klant of stagebedrijf.

## Servicemodellen: On-premises, IaaS, PaaS en SaaS

Het verschil tussen de modellen zit in **hoeveel lagen je zelf beheert** en hoeveel je uitbesteedt aan de cloudleverancier.

| Model | Volledige naam | Wat regel je zelf? | Wat regelt de leverancier? | Praktijkvoorbeelden |
|---|---|---|---|---|
| **On-premises** | Eigen infrastructuur | Alles: gebouw, stroom, hardware, netwerk, hypervisor, OS, applicatie en data | Niets (hooguit hardwaregarantie of colocatie) | Eigen Hyper-V/vSphere-cluster in serverruimte |
| **IaaS** | Infrastructure as a Service | OS, patches, middleware, applicaties, firewallregels (NSG), back-ups, rechten en data | Fysiek datacenter, servers, opslaghardware, netwerk en hypervisor | Azure Virtual Machines, AWS EC2, cloud-VPS |
| **PaaS** | Platform as a Service | Applicatiecode, configuratie, database-inhoud, toegangsbeheer en data | Hardware, virtualisatie, OS-patching en onderliggende runtime/database-engine | Azure App Service, Azure SQL Database, AWS RDS |
| **SaaS** | Software as a Service | Gebruikersbeheer, rollen/rechten, MFA, functionele inrichting en eigen data | De volledige softwarestack, infrastructuur, updates en beschikbaarheid van het platform | Microsoft 365, Google Workspace, TOPdesk SaaS, AFAS |

Vuistregel voor ontwerp: kies zo hoog mogelijk in de stapel (**SaaS > PaaS > IaaS**) zolang de dienst voldoet aan de functionele, beveiligings- en budgeteisen. Hoe hoger het model, hoe minder technisch routinebeheer (zoals OS-patching en hardwarevervanging) je zelf hoeft uit te voeren, maar hoe minder diepe controle je hebt over het onderliggende systeem.

## Shared Responsibility Model (gedeelde verantwoordelijkheid)

Overstappen naar de cloud betekent **niet** dat de leverancier alle beveiliging overneemt. Onderstaande matrix laat zien waar de grens ligt.

| Beheerlaag | On-premises | IaaS | PaaS | SaaS |
|---|---|---|---|---|
| **Gegevens, classificatie en back-up van data** | Klant | Klant | Klant | Klant |
| **Eindapparaten (laptops, telefoons)** | Klant | Klant | Klant | Klant |
| **Accounts, identiteiten, MFA en rechten (RBAC)** | Klant | Klant | Klant | Klant |
| **Identiteits- en directory-infrastructuur** | Klant | Klant | Gedeeld | Gedeeld |
| **Applicaties en configuratie** | Klant | Klant | Gedeeld | Leverancier |
| **Netwerkcontroles (firewalls, segmentatie)** | Klant | Klant | Gedeeld | Leverancier |
| **Besturingssysteem (OS) en patching** | Klant | Klant | Leverancier | Leverancier |
| **Fysieke hosts, virtualisatie en fysiek netwerk** | Klant | Leverancier | Leverancier | Leverancier |
| **Fysiek datacenter (stroom, koeling, toegang)** | Klant | Leverancier | Leverancier | Leverancier |

> [!WAARSCHUWING] Databeveiliging, gebruikersrechten en MFA blijven in **elk** model jouw verantwoordelijkheid. Ook bij SaaS (zoals Microsoft 365) ben je zelf verantwoordelijk voor sterke authenticatie, het tijdig blokkeren van vertrokken medewerkers en het maken van een onafhankelijke back-up als de ingebouwde prullenbak of retentie niet volstaat voor jouw RPO.

## Deploymentmodellen: Public, Private, Hybride en Multi-cloud

Naast het servicemodel kies je **waar** en **voor wie** de omgeving draait:

| Deploymentmodel | Kenmerken | Voordelen | Risico's / aandachtspunten |
|---|---|---|---|
| **Public cloud** | Gedeelde fysieke infrastructuur van een externe aanbieder, logisch gescheiden per klant (multi-tenant) | Snel schaalbaar (elasticiteit), geen hardware-investering, breed aanbod PaaS/SaaS | Variabele kosten, mogelijke vendor lock-in, controleer datalocatie (EU/EER) |
| **Private cloud** | Exclusieve cloudinfrastructuur voor een organisatie (in eigen datacenter of gehost) | Maximale controle over hardware, netwerk en compliance | Hoge aanschaf- en beheerkosten, minder snel schaalbaar |
| **Hybride cloud** | Combinatie van on-premises/private en public cloud, gekoppeld via VPN/ExpressRoute en identiteitssynchronisatie | Legacy-applicaties blijven lokaal terwijl mail/web/back-up naar de cloud gaan; geleidelijke migratie mogelijk | Complexer netwerk- en identiteitsbeheer (bijv. AD + Entra ID), dubbele kennis vereist |
| **Multi-cloud** | Gelijktijdig gebruik van meerdere public clouds (bijvoorbeeld Microsoft 365 + AWS voor webapplicaties) | Beste dienst per leverancier kiezen, spreiding van afhankelijkheid | Hogere complexiteit in IAM, monitoring, netwerk en facturatie; data-overdrachtskosten (egress) |

## Keuzestappenplan voor een IT-ontwerp

Doorloop per applicatie of workload vijf vaste stappen voordat je een model adviseert:

1. **Breng eisen en wetgeving in kaart**: verwerkt de dienst gevoelige persoonsgegevens (AVG)? Zijn er eisen voor datalocatie binnen de EU/EER of specifieke certificeringen?
2. **Controleer geschiktheid voor SaaS of PaaS**: bestaat er een volwassen SaaS-dienst (bijvoorbeeld voor e-mail, boekhouding of tickets) of kan een eigen applicatie op PaaS draaien zonder losse VM's te beheren?
3. **Beoordeel integraties en netwerklatency**: praat de applicatie intensief met lokale machines, CAD-bestanden of een oude on-premises database? Dan is lokaal of hybride vaak verstandiger dan blind verhuizen.
4. **Toets kennis en beheercapaciteit**: heeft het team ervaring met Linux/Windows-servers patchen (IaaS) of cloud-IAM en kostenbeheer?
5. **Bereken TCO en exitstrategie**: vergelijk de totale 3- tot 5-jaarskosten (CapEx en OpEx) en leg vast hoe je data kunt exporteren als je ooit van leverancier wisselt.

> [!VERIFIEER] Controleer bij specifieke sectoren (zoals zorg met NEN 7510 of overheid met BIO) altijd de actuele compliance-verklaringen, dataverwerkingslocaties en verwerkersovereenkomsten in het Trust Center van de betreffende cloudleverancier.

## Inventarisatiesjabloon voor workloadclassificatie

Gebruik onderstaand YAML-sjabloon om per applicatie een onderbouwde modelkeuze vast te leggen voor je ontwerpdocument:

```yaml safe
workload:
  naam: "Klantportaal Contoso"
  eigenaar: "Afdeling Sales"
  kritiek_niveau: "Hoog (SLA 99,9%)"
  gegevensclassificatie: "Vertrouwelijk (AVG-persoonsgegevens)"
  huidig_model: "On-premises (SRV-WEB01 + SRV-SQL01)"
  doel_model: "PaaS (Managed Web App + Managed SQL)"
  deployment: "Hybride (gekoppeld met Entra ID)"
  verantwoordelijkheden_klant:
    - "MFA en Conditional Access op beheeraccounts"
    - "Applicatie-updates en afhankelijkheden"
    - "Dagelijkse restore-test en retentiebeleid"
  exit_strategie: "Database-export (SQL-dump) en code in eigen Git-repository"
```

## Voorbeeld: Cloudkeuzematrix voor een fictief MKB-bedrijf

Onderstaand voorbeeld toont een typische hybride uitkomst voor het fictieve bedrijf `Contoso B.V.` (85 medewerkers):

```text output
=== CLOUDKEUZEMATRIX CONTOSO B.V. (HYBRIDE ARCHITECTUUR) ===

Workload            | Huidig          | Advies       | Motivatie
--------------------+-----------------+--------------+--------------------------------------------
E-mail & bestanden  | Exchange lokaal | SaaS (M365)  | Geen eigen mailserver patchen; mobiel werken
Klantportaal (web)  | VM on-premises  | PaaS (Azure) | Schaalbaar zonder OS-beheer; SQL managed
Productie-ERP v4    | Fysieke server  | On-premises  | Praat direct met lokale magazijnscanners
Identiteitsbeheer   | AD DS (SRV-DC01)| Hybride      | Lokale AD gesynchroniseerd naar Entra ID
Offsite back-up     | Externe schijf  | Public Cloud | Immutable cloudopslag als 3-2-1-1-0 kopie

Resultaat: hybride omgeving met minder hardwarebeheer, zonder risico voor
           de latency-gevoelige magazijnkoppeling.
```

## Veelvoorkomende fouten

- **Denken dat de cloudleverancier alles beveiligt en back-upt.** Bij IaaS blijf je zelf verantwoordelijk voor OS-patches, firewallregels en antivirus; bij SaaS voor rechten, MFA en aanvullende back-up.
- **On-premises VM's een-op-een verhuizen naar IaaS (blinde lift-and-shift).** Zwaar overgedimensioneerde lokale servers 24×7 in IaaS draaien is vaak duurder dan lokaal en benut de voordelen van PaaS of schaalbaarheid niet.
- **Geen exitstrategie opnemen.** Zonder afspraken over data-export in open formaten ontstaat zware vendor lock-in bij prijsverhogingen.
- **Netwerk- en dataverkeerskosten (egress) vergeten.** Grote hoeveelheden data uit een public cloud terug naar on-premises halen kost bandbreedte en geld.
- **Hybride complexiteit onderschatten.** Een hybride model combineert voordelen, maar vereist beheer van zowel de lokale omgeving als de cloud en de koppeling ertussen.

## Controle achteraf

1. Is voor elke workload een bewuste keuze gemaakt tussen on-premises, IaaS, PaaS en SaaS (niet alles automatisch op een hoop)?
2. Is op basis van het Shared Responsibility Model vastgelegd wie verantwoordelijk is voor patching, back-up, monitoring, firewall en identiteitsbeheer?
3. Zijn datalocatie (EU/EER), verwerkersovereenkomst en exitstrategie gecontroleerd voordat een public cloud- of SaaS-dienst wordt gekozen?
4. Past het gekozen deploymentmodel bij de netwerklatency en integraties van bestaande systemen?

---
id: acceptatietest-uat-fat-sat-checklist
title: Acceptatietest (UAT, FAT, SAT en PAT): opzet, checklist en opleveringsprotocol
category: ontwerp
subcategory: Oplevering
description: Verschil tussen FAT, SAT, UAT/GAT en PAT/BAT, classificatie van testbevindingen, Go/No-Go-criteria, een praktische acceptatiechecklist en een sjabloon voor het acceptatieprotocol.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Acceptatietest, UAT, FAT, SAT, ITSM]
tags: [acceptatietest, uat, user acceptance testing, gat, gebruikersacceptatietest, fat, factory acceptance test, sat, site acceptance test, pat, productieacceptatietest, bat, beheeracceptatietest, acceptatiecriteria, go no-go, oplevering, opleveringsprotocol, bevindingen, blokkerend, restpunten, checklist, sjabloon, tekenblad]
wp: [P2-K1-W1, B1-K2-W1, B1-K3-W1]
related: [implementatie-testplan-sjabloon, otap-straat-ontwikkel-test-acceptatie-productie, requirements-verzamelen, beheerhandleiding-overdracht-checklist, migratieplan-opstellen, wijzigingsbeheer-rfc-sjabloon]
status: general
errorcodes: []
source: ISTQB - Foundation Level Acceptance Testing Concepts | https://www.istqb.org/ | unverified | niet live gecontroleerd (2026-12)
source: TMap - Quality for DevOps Teams (Acceptance Testing) | https://www.tmap.net/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voordat een nieuwe server, netwerkomgeving of applicatie in productie gaat, moet formeel worden vastgesteld dat de oplossing voldoet aan de vooraf afgesproken eisen. Zonder gestructureerde acceptatietest komen rechtenfouten, ontbrekende monitoring of niet-werkende bedrijfsprocessen pas op de eerste werkdag naar boven. Dit artikel legt het verschil uit tussen **FAT**, **SAT**, **UAT (GAT)** en **PAT (BAT)** en biedt een directe checklist en sjabloon voor de Go/No-Go-beslissing en formele oplevering.

## Wanneer gebruik je dit?

- Aan het einde van een bouw-, inrichtings- of migratieproject voordat het systeem wordt vrijgegeven voor productie.
- Bij oplevering van nieuwe netwerk- of serverhardware door een externe leverancier.
- Wanneer je als MBO-4 IT-beheerder of projectmedewerker een opleverings- en acceptatieprotocol moet laten ondertekenen door opdrachtgever en beheerorganisatie.

## Typen acceptatietesten (FAT, SAT, UAT en PAT)

In de praktijk worden acceptatietesten opgesplitst naar perspectief en moment in het project:

| Testtype | Volledige naam | Wie voert uit? | Moment en omgeving | Focus en praktijkvoorbeeld |
|---|---|---|---|---|
| **FAT** | Factory Acceptance Test | Leverancier + technisch vertegenwoordiger klant | Vóór levering, in lab of bij leverancier | Controleren of hardware/software volgens specificatie is gebouwd (bijv. voorgeconfigureerde firewall of serverrack testen voor verzending) |
| **SAT** | Site Acceptance Test | Leverancier + infrastructuurbeheerder | Na installatie op de eigen locatie / netwerk | Controleren of de oplossing in het echte netwerk werkt (bekabeling, VLAN's, routing, stroomredundantie, poorten) |
| **UAT / GAT** | User Acceptance Test (Gebruikersacceptatietest) | Kerngebruikers (key users) en proceseigenaar | Op de Acceptatie-omgeving (A) voor livegang | Controleren of echte werkprocessen met gewone gebruikersrechten kloppen (bijv. factuur aanmaken, inloggen via SSO) |
| **PAT / BAT** | Productie- of Beheeracceptatietest | Beheerteam (systeem-, netwerk-, securitybeheer) | Voor overdracht naar regulier beheer | Controleren van beheerbaarheid: monitoring, alerts, back-up, restore-test, logging, autorisaties en documentatie |

> [!TIP] Een technisch geslaagde SAT betekent nog niet dat een systeem klaar is voor productie. Pas wanneer zowel gebruikers (**UAT**) als beheer (**PAT/BAT**) akkoord zijn, heb je een betrouwbare basis voor livegang.

## Bevindingen classificeren en Go/No-Go-criteria

Niet elke gevonden fout hoeft de livegang tegen te houden, mits je vooraf duidelijke spelregels vastlegt.

| Prioriteit | Omschrijving | Voorbeeld | Regel voor Go/No-Go |
|---|---|---|---|
| **P1 - Blokkerend** | Kernproces werkt niet, ernstig beveiligingslek of dataverlies mogelijk | Gebruikers kunnen niet inloggen; gastnetwerk bereikt interne servers | **No-Go**: altijd eerst oplossen en volledig hertesten |
| **P2 - Ernstig** | Belangrijke functie werkt fout, maar er is een tijdelijke workaround | Automatische PDF-export faalt, handmatig opslaan werkt wel | Alleen **Voorwaardelijke Go** met goedgekeurde workaround en vaste hersteldatum |
| **P3 - Gemiddeld** | Beperkte hinder voor een deelgroep of beheerder | Verkeerde sorteermodus in overzicht; ontbrekende waarschuwingsdrempel in dashboard | Mag als restpunt op de nazorglijst met afgesproken deadline |
| **P4 - Laag / Cosmetisch** | Tekstfout of kleine visuele afwijking zonder functionele impact | Spelfout in meldingstekst of knopuitlijning | Vastleggen voor volgende reguliere update |

De drie mogelijke besluiten na de acceptatietest:
1. **Go (Geaccepteerd)**: alle verplichte (Must-have) testgevallen zijn geslaagd en er zijn geen openstaande P1/P2-bevindingen.
2. **Voorwaardelijke Go**: geen open P1-bevindingen; een klein aantal bekende P2/P3-punten staat op een formele restpuntenlijst met eigenaar en deadline.
3. **No-Go (Afgewezen)**: een of meer P1-bevindingen of te veel P2-bevindingen; het systeem gaat niet live en volgt een herstel- en hertestronde.

## Stappenplan voor het uitvoeren van een acceptatietest

1. **Controleer de ingangscriteria (Entry Criteria)**: is de testomgeving compleet ingericht, zijn voorafgaande systeemtests geslaagd en zijn representatieve (geanonimiseerde) testdata en testaccounts beschikbaar?
2. **Verdeel testgevallen op basis van requirements**: koppel elk testgeval direct aan een eis uit het ontwerp (traceerbaarheid) en wijs per geval een uitvoerder met de juiste gebruikersrol aan.
3. **Voer positieve én negatieve tests uit**: test niet alleen wat wél moet werken, maar ook wat expliciet **niet** mag (bijvoorbeeld een standaardgebruiker die een beheerpagina of andere afdelingsmap opent).
4. **Leg bewijs vast**: noteer bij elk testgeval datum, uitvoerder, gebruikte accountrol, status (Geslaagd / Mislukt / Geblokkeerd) en bewijsmateriaal (screenshot of logregel).
5. **Triage en hertest**: bespreek mislukte testen, los blokkerende fouten op en voer na herstel naast de hertest ook een korte regressietest uit op aanpalende functies.
6. **Neem het Go/No-Go-besluit**: leg het resultaat en eventuele restpunten vast in het acceptatieprotocol en laat opdrachtgever en beheervertegenwoordiger tekenen.

## Checklist voor technische en beheeracceptatie

Gebruik onderstaande korte controlelijst naast de functionele UAT-testscripts:

```text safe
[ ] SAT - Infrastructuur & netwerk
    [ ] Hostnaam, IP-adres, VLAN, DNS (A/PTR) en NTP-tijdsynchronisatie kloppen
    [ ] Alleen vereiste firewallpoorten staan open (negatieve poorttest uitgevoerd)
    [ ] Redundantie/failover getest (bijv. een pad of node uitschakelen)
[ ] UAT - Functioneel & gebruikersrollen
    [ ] Alle Must-have requirements getest met echte standaardgebruikersaccounts
    [ ] Negatieve rechtentest uitgevoerd (geen toegang tot ongeautoriseerde data)
    [ ] Prestaties en responstijd zijn acceptabel bij representatief gebruik
[ ] PAT/BAT - Beheer & continuiteit
    [ ] Monitoring, drempelwaarden en alerting getest (minstens een testalert gezien)
    [ ] Back-up geconfigureerd én succesvolle restore-test uitgevoerd binnen RTO
    [ ] Logging en audittrail actief (centraal doorgezonden indien vereist)
    [ ] Beheerhandleiding, runbooks en netwerkdiagram bijgewerkt en overgedragen
```

## Sjabloon: Acceptatieprotocol en Go/No-Go-verklaring

```text safe
=== ACCEPTATIEPROTOCOL ===
Project / Wijziging: [Naam en RFC-nummer]
Systeem / Omgeving:  [Hostnamen / URL / Versie]
Testperiode:         [Begindatum t/m einddatum]
Testcoördinator:     [Naam]

1. Samenvatting testresultaten
   - Totaal geplande testgevallen:   [N]
   - Geslaagd:                       [N]
   - Mislukt (P1 / P2 / P3 / P4):    [0 / 0 / 0 / 0]
   - Niet uitgevoerd / geblokkeerd:  [N + reden]

2. Openstaande restpunten (alleen bij Voorwaardelijke Go)
   ID    | Prio | Omschrijving                 | Workaround     | Eigenaar | Deadline
   ------+------+------------------------------+----------------+----------+-----------
   BEV-1 | P3   | [Korte omschrijving]         | [Workaround]   | [Naam]   | JJJJ-MM-DD

3. Besluit
   [ ] Go (Volledig geaccepteerd voor productie)
   [ ] Voorwaardelijke Go (Geaccepteerd met bovenstaande restpunten)
   [ ] No-Go (Niet geaccepteerd; hertest vereist)

4. Ondertekening
   Opdrachtgever / Proceseigenaar: [Naam]  Handtekening: _________  Datum: JJJJ-MM-DD
   Beheerorganisatie (PAT/BAT):    [Naam]  Handtekening: _________  Datum: JJJJ-MM-DD
   Leverancier / Projectleider:    [Naam]  Handtekening: _________  Datum: JJJJ-MM-DD
```

## Voorbeeld: Ingevuld acceptatieverslag (Voorwaardelijke Go)

```text output
=== ACCEPTATIEPROTOCOL (VOORBEELD CONTOSO.LOCAL) ===
Project / Wijziging: Migratie Fileserver SRV-FS02 (RFC-2026-0114)
Omgeving:            Acceptatie (SRV-FS02-A.contoso.local, VLAN 20)
Testperiode:         2026-11-26 t/m 2026-11-28

Test-ID | Type | Omschrijving                               | Account      | Uitkomst
--------+------+--------------------------------------------+--------------+---------
SAT-01  | SAT  | DNS A/PTR en SMB 445 bereikbaar (VLAN 10)  | t.beheer     | Geslaagd
SAT-02  | SAT  | SMB 445 geblokkeerd vanaf gast-VLAN 40     | t.beheer     | Geslaagd
UAT-01  | UAT  | Afdeling Financien opent/bewerkt K:\Fin    | u.fin_test   | Geslaagd
UAT-02  | UAT  | Medewerker Sales krijgt Access Denied Fin  | u.sales_test | Geslaagd
BAT-01  | PAT  | Restore-test van 10 GB map (doel RTO 2 u)  | t.beheer     | Geslaagd (28 min)
BAT-02  | PAT  | Schijfruimte-alert bij >85% in Zabbix      | t.beheer     | Mislukt (P3)

Bevinding BEV-01 (P3): E-mailnotificatie uit Zabbix ging naar oud teamadres;
                       dashboard-alert werkt wel. Actie: Team Beheer, gereed 2026-12-03.

Besluit: VOORWAARDELIJKE GO (0x P1, 0x P2, 1x P3 met deadline voor livegang).
```

## Veelvoorkomende fouten

- **Testen met een Domain Admin- of root-account.** Daarmee verberg je rechtenfouten op NTFS-shares, databases en GPO's die gewone gebruikers direct raken.
- **Alleen positieve paden testen.** Zonder negatieve tests ontdek je niet dat een gastnetwerk of verkeerde gebruikersgroep toch bij gevoelige data kan.
- **Ongeanonimiseerde productiedata gebruiken in de testomgeving.** Dit veroorzaakt onnodige privacyrisico's (AVG) en kan leiden tot testmails naar echte klanten.
- **De beheeracceptatie (PAT/BAT) overslaan.** Het systeem werkt functioneel voor gebruikers, maar niemand merkt een volle schijf of falende back-up op omdat monitoring en runbooks niet zijn getest.
- **Mondelinge goedkeuring zonder vastlegging.** Zonder getekend protocol en bewijsmateriaal ontstaat achteraf discussie over wat wel en niet is opgeleverd.

## Controle achteraf

1. Is elk Must-have requirement gekoppeld aan minstens een uitgevoerd testgeval met bewijs?
2. Zijn zowel positieve als negatieve tests uitgevoerd met representatieve gebruikersrollen?
3. Zijn alle P1-bevindingen opgelost en gehertest, en hebben eventuele P2/P3-restpunten een eigenaar en deadline?
4. Is het acceptatieprotocol ondertekend door opdrachtgever en beheer voordat de productiewijziging (RFC) wordt uitgevoerd?

---
id: runbook-standaardprocedure-sop-sjabloon
title: Runbook en standaardprocedure (SOP): opbouw, sjabloon en praktijkvoorbeeld
category: ontwerp
subcategory: Documentatie
description: Verschil tussen SOP, runbook, playbook en KB-artikel, de 5 kenmerken van een goed runbook, verplichte onderdelen met pre-checks, rollback en escalatie, plus sjabloon en praktijkvoorbeeld.
kind: template
platform: Platformonafhankelijk (Windows, Linux, netwerken)
difficulty: beginner
tech: [Runbook, SOP, ITSM, Markdown, Git]
tags: [runbook, sop, standard operating procedure, standaardprocedure, werkinstructie, draaiboek, playbook, beheerdocumentatie, documentatie, sjabloon, template, pre-checks, post-checks, rollback, terugvalplan, escalatie, onderhoud, patching, incidentafhandeling, versiebeheer, review]
wp: [B1-K2-W2, B1-K1-W1, P2-K1-W1]
related: [beheerhandleiding-overdracht-checklist, kennisartikel-schrijven-kb, disaster-recovery-plan-bcp-sjabloon, wijzigingsbeheer-rfc-sjabloon, migratieplan-opstellen, git-basis-versiebeheer-scripts]
status: general
errorcodes: []
source: Google SRE Book - Operational Practices | https://sre.google/sre-book/table-of-contents/ | general | niet live gecontroleerd (2026-12)
source: Microsoft Learn - Cloud Adoption Framework: Manage | https://learn.microsoft.com/en-us/azure/cloud-adoption-framework/manage/ | official | niet live gecontroleerd (2026-12)
---

## Doel

In veel IT-teams zit kritieke kennis in het hoofd van een enkele senior beheerder: hoe herstart je de koppeling met het magazijnsysteem zonder dataverlies, hoe vervang je een verlopen TLS-certificaat op de reverse proxy, of hoe voer je het maandelijkse onderhoud uit? Zodra die collega op vakantie is of een storing om 03:00 uur optreedt, leidt dat tot vertraging en fouten. Een goed **runbook** of **SOP** (Standard Operating Procedure) maakt terugkerende en kritieke taken overdraagbaar, herhaalbaar en foutarm voor elke beheerder.

## Wanneer gebruik je dit?

- Voor terugkerende beheertaken (patching, certificaatvernieuwing, gebruikers-onboarding, back-upcontrole).
- Als directe reactie-instructie gekoppeld aan een specifiek monitoring-alert (bijvoorbeeld "HTTP 503 op webcluster" of "Schijf bijna vol op databasehost").
- Bij het overdragen van een nieuw gebouwd systeem van een projectteam naar het beheerteam.

## Verschil tussen SOP, runbook, playbook en KB-artikel

Deze termen worden vaak door elkaar gebruikt, maar hebben elk een eigen rol in de beheerdocumentatie:

| Documenttype | Focus en doel | Typische gebruiker | Voorbeeld |
|---|---|---|---|
| **SOP (Standaardprocedure)** | Brede, vastgestelde werkwijze inclusief rollen, beleid en uitzonderingen | Hele IT-afdeling / auditors | Standaardprocedure voor maandelijks patchmanagement of offboarding |
| **Runbook** | Concreet, technisch stappenplan met exacte commando's, pre-checks en rollback voor een taak of alert | 2e/3e lijn systeem- en netwerkbeheer | Runbook: nginx reverse proxy veilig herladen na certificaatvernieuwing |
| **Playbook** | Beslisboom en coördinatie over meerdere stappen en teams (vaak bij security/crisis) | SOC / Incident Response Team | Playbook voor het afhandelen van een ransomware- of phishingincident |
| **Kennisartikel (KB)** | Symptoom-oorzaak-oplossing voor veelvoorkomende gebruikers- en incidentmeldingen | 1e lijn servicedesk / selfservice | KB-artikel: Outlook vraagt steeds opnieuw om wachtwoord |

## De vijf eigenschappen van een goed runbook (5 A's)

1. **Actionable (uitvoerbaar)**: geen vage zinnen als "controleer de server", maar exacte hostnamen, commando's, menupaden en verwachte uitvoer.
2. **Accessible (toegankelijk)**: snel vindbaar vanuit het monitoring-alert of ticketsysteem, én beschikbaar als het betreffende systeem zelf down is.
3. **Accurate (actueel)**: voorzien van eigenaar, versienummer en een periodieke test- of reviewdatum.
4. **Authoritative (eenduidig)**: één centrale bron van waarheid (bijvoorbeeld in een Git-repository of centrale wiki), geen losse verouderde Word-kopieën op bureaubladen.
5. **Adaptable (automatiseerbaar)**: zodra een handmatig runbook vaak voorkomt en stabiel is, vormt het direct de specificatie voor een PowerShell-, Bash- of Ansible-script.

## Verplichte onderdelen van een runbook

| Onderdeel | Wat leg je vast? | Waarom onmisbaar? |
|---|---|---|
| **Metadata** | ID, titel, versie, eigenaar, systeem/omgeving, laatst getest op | Maakt duidelijk of het document nog actueel en betrouwbaar is |
| **Trigger & doel** | Welk alert, tickettype of onderhoudsschema start dit runbook? | Voorkomt toepassing in het verkeerde scenario |
| **Vereisten & rechten** | Benodigde rol (sudo/admin), VPN/jumpbox, kluisverwijzing (geen wachtwoord!), RFC nodig? | Voorkomt halverwege vastlopen door ontbrekende toegang |
| **Pre-checks** | Alleen-lezen controles vóórdat je iets wijzigt | Bevestigt de beginsituatie en voorkomt schade bij een ander onderliggend probleem |
| **Uitvoerstappen** | Genummerde stappen met exacte commando's en verwachte uitvoer | Iedere beheerder voert exact dezelfde handeling uit |
| **Post-checks (verificatie)** | Meetbare controles om succes aan te tonen | Bewijst dat de dienst daadwerkelijk hersteld is |
| **Rollback (terugvalplan)** | Exacte stappen om terug te keren als een stap faalt | Beperkt de duur en impact van een mislukte wijziging |
| **Escalatiepad** | Wanneer stoppen en wie (team/leverancier/piketdienst) inschakelen? | Voorkomt eindeloos doorproberen tijdens een P1-storing |

## Sjabloon: Technisch runbook (Markdown)

Kopieer onderstaand sjabloon als vaste basis in je wiki of Git-documentatiemap:

```text safe
# RB-XXXX: [Korte actiegerichte titel]

- **Versie:** 1.0
- **Eigenaar:** [Team / Naam]
- **Systeem / Omgeving:** [Bijv. SRV-WEB01.contoso.local - Productie]
- **Trigger:** [Bijv. Zabbix-alert "Service nginx down" of RFC-onderhoud]
- **Laatst getest:** JJJJ-MM-DD (door [Naam])
- **Reviewdatum:** JJJJ-MM-DD

## 1. Doel en impact
- Korte beschrijving van wat dit runbook oplost of uitvoert.
- Verwachte gebruikersimpact: [Geen / korte onderbreking van X seconden].
- Wijziging (RFC) vereist: [Ja / Nee / Standaardwijziging].

## 2. Vereisten en toegang
- Jumpbox / beheerwerkplek: [Bijv. JUMPHOST-01]
- Benodigde rechten: [Bijv. sudo op SRV-WEB01]
- Credentials: zie wachtwoordkluis item `[Kluis-ID]` (zet nooit wachtwoorden hier!)

## 3. Pre-checks (alleen lezen)
1. Controleer huidige status en recente logregels:
   - Commando: ...
   - Stop en escaleer als: [Bijv. schijf /var is 100% vol]

## 4. Uitvoering (wijzigt iets)
1. [Stap 1 met exact commando]
   - Verwacht resultaat: ...
2. [Stap 2 met exact commando]
   - Verwacht resultaat: ...

## 5. Verificatie (post-checks)
- [ ] Dienststatus is actief/running
- [ ] Functionele test (bijv. HTTP 200 of poorttest) geslaagd
- [ ] Monitoring-alert is op groen gesprongen

## 6. Rollback (als uitvoering faalt)
1. [Exacte terugvalstappen, bijv. configuratie-backup terugzetten]

## 7. Escalatie
- Lost stap 4 het probleem binnen [15 minuten] niet op?
- Escaleer naar: [2e/3e lijn Team Infra / Piketdienst + contactmethode]
- Lever mee: uitvoer van pre-checks, logregels en tijdstip van uitvoering.
```

## Praktische verificatiecommando's in een runbook

Een sterk runbook bevat altijd concrete pre- en post-checks in plaats van "kijk of de site het doet". Bijvoorbeeld op een Linux-webserver (alleen lezen):

```bash safe
systemctl status nginx --no-pager
journalctl -u nginx -n 30 --no-pager
df -h /var/log
curl -fsS -o /dev/null -w "HTTP %{http_code} (%{time_total}s)\n" https://portaal.contoso.local/health
```

Of op een Windows-applicatieserver met PowerShell (alleen lezen):

```powershell safe
Get-Service -Name W3SVC | Select-Object Name, Status, StartType
Test-NetConnection -ComputerName srv-web01.contoso.local -Port 443
Invoke-WebRequest -Uri "https://portaal.contoso.local/health" -UseBasicParsing | Select-Object StatusCode
```

Uitleg van de gebruikte opties:
- `--no-pager`: voorkomt dat `systemctl` of `journalctl` wacht op toetsinvoer, zodat uitvoer direct in een ticket of log kan worden geplakt.
- `curl -fsS`: faalt stil bij HTTP-fouten (`-f`), verbergt de voortgangsbalk (`-s`), maar toont foutmeldingen wel (`-S`).
- `Select-Object StatusCode`: geeft een eenduidige controlewaarde (`200`) voor de post-check.

## Voorbeeld: Ingevuld runbook voor herstart vastgelopen webdienst

Onderstaand voorbeeld toont een beknopt ingevuld runbook voor een fictief incident op `SRV-WEB01.contoso.local`:

```text output
=== RB-0042: NGINX REVERSE PROXY HERSTELLEN BIJ HTTP 503 ===
Versie: 1.2 | Eigenaar: Team Linux | Laatst getest: 2026-11-15 | Impact: ~5 sec onderbreking
Trigger: Zabbix-alert "Portaal HTTP-check != 200 (SRV-WEB01)"

[Pre-checks]
1. Controleer service en laatste 30 logregels:
   $ systemctl status nginx --no-pager
   $ journalctl -u nginx -n 30 --no-pager
2. Controleer vrije schijfruimte op / en /var/log (df -h).
   -> BESLISPUNT: Schijf > 95% vol? Voer eerst RB-0018 (Disk Full) uit.
3. Valideer configuratiesyntaxis voordat je herstart:
   $ sudo nginx -t
   -> BESLISPUNT: Syntaxis-fout? Herstel laatste geldige backup uit /etc/nginx/backup/
      en escaleer (zoek uit wie zonder RFC wijzigde).

[Uitvoering]
4. Herstart service gecontroleerd:
   $ sudo systemctl restart nginx

[Post-checks]
5. Verifieer status en health-endpoint:
   $ systemctl is-active nginx                 -> verwacht: active
   $ curl -fsS https://portaal.contoso.local/health -> verwacht: HTTP 200 OK
6. Controleer in Zabbix of alert binnen 2 minuten op OK staat.

[Rollback & Escalatie]
- Komt service niet op of keert 503 binnen 5 min terug?
  Verzamel journalctl-uitvoer en bel Piketdienst Infra (Team Linux 3e lijn).
```

## Veelvoorkomende fouten

- **Het runbook alleen opslaan op het systeem dat kapot kan gaan.** Als je runbook voor herstel van de fileserver of wiki op diezelfde server staat, kun je er tijdens een storing niet bij. Zorg voor een onafhankelijke of offline kopie van kritieke noodrunbooks.
- **Wachtwoorden of API-sleutels in het runbook zetten.** Documentatie wordt vaak breder gedeeld dan bedoeld. Verwijs altijd naar het juiste item in de wachtwoordkluis.
- **Te vage stappen schrijven.** Zinnen als "zet de instelling goed" of "herstart de juiste service" leiden onder tijdsdruk tot vergissingen. Vermeld altijd exacte servicenamen, paden en vlaggen.
- **Geen pre-checks of rollback opnemen.** Zonder `nginx -t` of configuratiecheck herstart je een dienst met kapotte configuratie en maak je een deelstoring erger.
- **Een runbook schrijven en nooit testen.** Na een OS-upgrade of applicatiewijziging veranderen paden en servicenamen; zonder periodieke test veroudert elk runbook.

## Controle achteraf

1. Kan een collega die het systeem niet zelf heeft gebouwd het runbook foutloos uitvoeren op een testomgeving?
2. Bevatten alle wijzigende stappen een duidelijke pre-check, verwachte uitvoer, post-check en rollback?
3. Staan er geen wachtwoorden, tokens of productiegeheimen in het document?
4. Zijn eigenaar, reviewdatum en escalatiepad ingevuld en is het runbook direct gelinkt vanuit het bijbehorende monitoring-alert?

---
id: avg-gdpr-privacy-voor-it-beheer
title: AVG (GDPR) en privacy voor IT-beheer: grondslagen, datalek, verwerkersovereenkomst en beveiliging
category: ontwerp
subcategory: Compliance en privacy
description: Praktische vertaling van de AVG (GDPR) naar dagelijks IT-beheer en systeemontwerp: persoonsgegevens, rollen, privacy by design/default, logging, testdata, bewaartermijnen en meldplicht datalekken.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [AVG, GDPR, Privacy, Security, Compliance]
tags: [avg, gdpr, privacy, persoonsgegevens, bijzondere persoonsgegevens, bsn, verwerkingsverantwoordelijke, verwerker, verwerkersovereenkomst, dpa, dpia, fg, dpo, functionaris gegevensbescherming, datalek, meldplicht datalekken, 72 uur, autoriteit persoonsgegevens, privacy by design, privacy by default, dataminimalisatie, bewaartermijn, retentie, pseudonimisering, anonimisering, testdata, logging, encryptie, least privilege, compliance]
wp: [P2-K1-W1, P2-K2-W1, P2-K2-W2, B1-K2-W2]
related: [cia-triad-least-privilege, incidentrespons-fasen, technische-risicoanalyse, cloudmodellen-iaas-paas-saas-hybride, otap-straat-ontwikkel-test-acceptatie-productie, backup-herstelprocedure]
status: general
errorcodes: []
source: Autoriteit Persoonsgegevens - Algemene verordening gegevensbescherming (AVG) | https://www.autoriteitpersoonsgegevens.nl/ | official | niet live gecontroleerd (2026-12)
source: EUR-Lex - Verordening (EU) 2016/679 (AVG / GDPR) | https://eur-lex.europa.eu/eli/reg/2016/679/oj | official | niet live gecontroleerd (2026-12)
---

## Doel

De Algemene verordening gegevensbescherming (**AVG**, internationaal **GDPR**) lijkt op het eerste gezicht een juridisch onderwerp, maar de uitvoering ervan rust voor een groot deel op systeembeheerders en IT-ontwerpers. Elke keer dat je gebruikersrechten toekent, een laptop uitgeeft, logbestanden bewaart, een cloudapplicatie kiest of een testomgeving vult, raak je direct aan privacyregels. Dit artikel vertaalt de belangrijkste AVG-begrippen naar concrete technische maatregelen en handelingsperspectieven voor de werkplek en het ontwerp.

## Wanneer gebruik je dit?

- Bij het ontwerpen of selecteren van nieuwe IT-systemen, SaaS-tools of clouddiensten die gegevens van medewerkers, klanten of leerlingen verwerken.
- Bij het inrichten van toegangsrechten, logging, back-upretentie, laptopbeveiliging en testomgevingen (OTAP).
- Wanneer een mogelijk beveiligingsincident of datalek (verloren laptop, verkeerd gedeelde map, phishing, ransomware) optreedt.

## Wat zijn persoonsgegevens in IT-systemen?

Een **persoonsgegeven** is alle informatie over een geïdentificeerde of identificeerbare natuurlijke persoon. Voor IT-beheerders is dat breder dan alleen een naam en adres:

| Categorie | Voorbeelden in IT-systemen | Aandachtspunt voor beheer |
|---|---|---|
| **Gewone persoonsgegevens** | Naam, zakelijk e-mailadres (`j.jansen@contoso.local`), telefoonnummer, personeelsnummer, **IP-adres**, MAC-adres of werkplek-ID herleidbaar tot een persoon, inlog- en auditlogs | Vereist een wettelijke grondslag, doelbinding, dataminimalisatie en passende beveiliging |
| **Bijzondere persoonsgegevens** | Gezondheidsgegevens (verzuim, medische dossiers), biometrische gegevens voor unieke identificatie, religie, etniciteit, politieke voorkeur | In principe verboden te verwerken, tenzij een strikte wettelijke uitzondering geldt; extra strenge beveiliging en toegangscontrole vereist |
| **Wettelijke identificatienummers (BSN)** | Burgerservicenummer in HR-, zorg- of onderwijsadministratie | Mag in Nederland alleen verwerkt worden als de wet dat uitdrukkelijk toestaat; nooit in vrije tekstvelden, e-mail of ticketsystemen opslaan |

## Belangrijke rollen en documenten

| Begrip | Betekenis | Praktijkvoorbeeld |
|---|---|---|
| **Verwerkingsverantwoordelijke** (Controller) | Organisatie die het doel en de middelen van de gegevensverwerking bepaalt | Het bedrijf of de school die beslist welke klant- of leerlinggegevens worden vastgelegd |
| **Verwerker** (Processor) | Externe partij die uitsluitend in opdracht van de verantwoordelijke persoonsgegevens verwerkt | De cloudhostingpartij, SaaS-leverancier of externe IT-beheerder met toegang tot klantdata |
| **Verwerkersovereenkomst (DPA)** | Verplicht contract tussen verantwoordelijke en verwerker over doel, beveiliging, subverwerkers, datalocatie en datalekmelding | Moet geregeld zijn vóórdat persoonsgegevens in een nieuwe SaaS- of cloudomgeving worden gezet |
| **Verwerkingsregister** | Overzicht van alle verwerkingen binnen de organisatie, inclusief doelen, systemen, bewaartermijnen en beveiligingsmaatregelen | IT levert de systeemlijst, opslaglocaties en technische maatregelen aan |
| **DPIA** (Data Protection Impact Assessment) | Risicoanalyse vooraf bij verwerkingen met een waarschijnlijk hoog privacyrisico | Bijv. bij invoering van nieuwe monitoringsoftware, cameratoezicht of grootschalige verwerking van bijzondere gegevens |
| **FG / DPO** (Functionaris Gegevensbescherming) | Interne of externe toezichthouder die adviseert over AVG en het eerste aanspreekpunt is bij datalekken | Betrek de FG vroeg bij nieuwe ontwerpen en direct bij een vermoedelijk datalek |

> [!VERIFIEER] De juridische beoordeling van verwerkingsgrondslagen, sectorspecifieke bewaartermijnen, doorgifte buiten de EER (zoals aanvullende waarborgen bij niet-Europese cloudleveranciers) en de meldingsplicht bij de Autoriteit Persoonsgegevens ligt altijd bij de Functionaris Gegevensbescherming (FG) of jurist. Controleer actuele beleidsregels op autoriteitpersoonsgegevens.nl.

## Vertaalslag naar technisch IT-ontwerp en beheer

De AVG verplicht tot **privacy by design** (privacy vanaf het begin meenemen in het ontwerp), **privacy by default** (standaard de meest privacyvriendelijke instelling) en **passende technische en organisatorische maatregelen (TOM's)**.

| AVG-principe | Concrete technische invulling voor IT-beheer |
|---|---|
| **Dataminimalisatie** | Sla niet meer velden of logs op dan nodig; zet overbodige telemetrie uit; vraag geen gevoelige gegevens uit in servicedesktickets |
| **Opslagbeperking (bewaartermijn)** | Configureer automatische logrotatie en retentiebeleid; verwijder of blokkeer accounts en mailboxen volgens het offboardingproces; leg back-upretentie vast |
| **Integriteit en vertrouwelijkheid** | Versleuteling op schijf (BitLocker / LUKS) en in transit (TLS 1.2/1.3), MFA, Role-Based Access Control (RBAC / least privilege), tijdige security-updates |
| **Privacy by default** | Nieuwe mappen, SharePoint-sites en cloudopslag zijn standaard privé (niet "Iedereen met de link"); nieuwe accounts starten met minimale groepslidmaatschappen |
| **Pseudonimisering vs. anonimisering** | **Pseudonimisering** vervangt directe namen door een sleutel/code (blijft persoonsgegeven onder de AVG, maar verkleint risico); **anonimisering** maakt herleiding onomkeerbaar onmogelijk (valt buiten de AVG) |
| **Veilige testdata (OTAP)** | Kopieer nooit ongeanonimiseerde productiedatabases naar Ontwikkel- of Testomgevingen; gebruik synthetische of aantoonbaar geanonimiseerde testdata |

## Datalek herkennen en handelen (72-uursregel)

Een **datalek** is elke inbreuk op de beveiliging waarbij persoonsgegevens onbedoeld of onrechtmatig worden vernietigd, verloren gaan, gewijzigd worden of toegankelijk zijn voor onbevoegden. Het gaat dus **niet alleen om een hack**:

- Verloren of gestolen laptop of USB-stick (wel of niet versleuteld maakt enorm verschil voor het risico!).
- Een e-mail met persoonsgegevens verzonden naar een verkeerde ontvanger (of alle adressen in Aan/CC in plaats van BCC).
- Een verkeerd ingestelde NTFS- of SharePoint-machtiging waardoor een hele organisatie HR-documenten kan lezen.
- Ransomware die bestanden versleutelt (inbreuk op beschikbaarheid, en vaak ook vertrouwelijkheid bij data-exfiltratie).

### Stappenplan voor IT bij een vermoedelijk datalek

1. **Beperk directe schade**: blokkeer gecompromitteerde accounts, trek sessies/tokens in, wis een verloren apparaat op afstand (remote wipe via MDM/Intune) of sluit een te ruim gedeelde share direct af.
2. **Stel feiten en logs veilig**: verwijder geen logbestanden; leg tijdstip, betrokken systemen, accountnamen en een schatting van geraakte bestanden vast.
3. **Meld direct intern bij Security / FG**: wacht niet tot je alles 100% hebt uitgezocht! De wettelijke termijn van **72 uur** voor een eventuele melding door de organisatie bij de Autoriteit Persoonsgegevens begint te lopen zodra de organisatie kennisneemt van het incident.
4. **Ondersteun de risicobeoordeling**: lever technische feiten aan (was BitLocker actief met sterke pincode/TPM? Laat de auditlog zien of iemand het bestand daadwerkelijk heeft geopend of gedownload?).
5. **Voer verbetermaatregelen door**: neem structurele maatregelen (bijvoorbeeld DLP, strengere rechten, verplichte encryptie) op in het wijzigingsbeheer om herhaling te voorkomen.

> [!WAARSCHUWING] Verzwijg of "poets" een fout (zoals een verkeerd gedeelde map of verloren USB-stick) nooit weg. Een tijdige interne melding stelt de FG in staat het risico correct te beoordelen en wettelijke boetes of reputatieschade te voorkomen.

## Checklist: Privacy- en AVG-check bij een nieuw systeem

Gebruik onderstaande checklist tijdens de ontwerpfase of bij een nieuwe software-aanvraag:

```text safe
=== AVG-ONTWERPCHECKLIST IT ===
Systeem / Dienst: [Naam] | Eigenaar: [Naam] | Datum: JJJJ-MM-DD

1. Gegevens & noodzaak
   [ ] Welke persoonsgegevens worden verwerkt (gewoon / bijzonder / BSN)?
   [ ] Is het doel vastgelegd en worden geen overbodige gegevens verzameld?
2. Leverancier & locatie
   [ ] Waar staan data en back-ups opgeslagen (EU/EER of daarbuiten)?
   [ ] Is een verwerkersovereenkomst (DPA) getekend en DPIA getoetst door FG?
3. Technische beveiliging (TOM's)
   [ ] Toegang volgens least privilege / RBAC (geen gedeelde accounts)
   [ ] MFA verplicht voor alle beheeraccounts en externe toegang
   [ ] Versleuteling in transit (TLS) en at rest (schijf-/database-encryptie)
   [ ] Logging van toegang en wijzigingen met vastgestelde bewaartermijn
4. Levenscyclus & beheer
   [ ] Bewaartermijn en automatische opschoning/verwijdering ingericht
   [ ] Export- en verwijderverzoek (inzage/vergetelheid) technisch uitvoerbaar
   [ ] Test- en acceptatieomgeving bevat geen echte productiedata
```

## Voorbeeld: Interne datalekmelding vanuit IT-beheer

```text output
=== INTERNE DATALEKMELDING (AAN FG / SECURITY) ===
Incidentnummer: INC-2026-0891
Gemeld door:    M. Bakker (Servicedesk / Werkplekbeheer)
Ontdekt op:     2026-12-01 08:40  |  Intern gemeld op: 2026-12-01 08:55

1. Wat is er gebeurd?
   Werkpleklaptop LT-FIN-014 van medewerker afdeling Financien is gisteravond
   gestolen uit een afgesloten auto.

2. Betrokken gegevens (inschatting)
   Mogelijk lokaal gecachete e-mails (Outlook) en factuuroverzichten in OneDrive-cache
   met naam-, adres- en IBAN-gegevens van circa 120 klanten.

3. Reeds genomen technische maatregelen
   - 08:45: Entra ID-account geblokkeerd en actieve sessies ingetrokken (Revoke).
   - 08:48: Remote Wipe-opdracht klaargezet in Microsoft Intune.

4. Beveiligingsstatus van het apparaat (relevant voor risicobeoordeling)
   - BitLocker schijfversleuteling (XTS-AES 256 met TPM): ACTIEF (gecontroleerd in Intune).
   - Windows Hello / sterk wachtwoord met schermvergrendeling na 5 min: ACTIEF.
   - Herstelsleutel uitsluitend opgeslagen in Entra ID (niet op sticker of tas).

5. Vervolgactie
   Overgedragen aan FG voor formele beoordeling meldplicht AP en registratie in datalekregister.
```

Dit voorbeeld laat direct zien waarom technische basismaatregelen zoals BitLocker en MDM zo belangrijk zijn: aantoonbare sterke schijfversleuteling verkleint het risico op inzage door onbevoegden drastisch.

## Veelvoorkomende fouten

- **Een kopie van de productiedatabase op Test of Ontwikkel zetten.** Beheerders en ontwikkelaars zien dan echte klant- of personeelsgegevens in een minder streng beveiligde omgeving.
- **Logs en oude accounts onbeperkt bewaren.** "Voor de zekerheid alles vijf jaar bewaren" botst met het principe van opslagbeperking en vergroot de schade bij een inbraak.
- **Wachtwoorden of lijsten met persoonsgegevens onversleuteld per e-mail of chat versturen.** Gebruik beveiligde deellinks met verloopdatum en toegangsbeperking.
- **Een "handige gratis cloudtool" inzetten zonder goedkeuring (Shadow IT).** Zonder verwerkersovereenkomst en controle op datalocatie mag je geen persoonsgegevens uploaden.
- **Vergeten dat back-ups ook persoonsgegevens bevatten.** Back-ups moeten net zo streng versleuteld en beveiligd zijn als productie en een duidelijke bewaartermijn hebben.

## Controle achteraf

1. Is bij nieuwe systemen vooraf met de eigenaar en FG getoetst welke persoonsgegevens worden verwerkt en of een DPA/DPIA nodig is?
2. Zijn encryptie (BitLocker/TLS), MFA, RBAC en privacyvriendelijke standaardinstellingen aantoonbaar actief?
3. Zijn logretentie, back-upretentie en offboarding-opschoning gedocumenteerd en ingeregeld?
4. Weet iedereen in het IT-team hoe en bij wie een mogelijk datalek direct (binnen uren, ruim binnen de 72-uursgrens) intern gemeld moet worden?

---
id: tco-kostenraming-hardware-cloud-advies
title: TCO en kostenraming: hardware versus cloud vergelijken voor een IT-advies
category: ontwerp
subcategory: Advies en kosten
description: Total Cost of Ownership (TCO) berekenen over 3 tot 5 jaar: CapEx versus OpEx, zichtbare en verborgen kosten van on-premises hardware en cloud, FinOps-tips en rekenvoorbeeld voor adviesrapporten.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [TCO, CapEx, OpEx, FinOps, PowerShell]
tags: [tco, total cost of ownership, kostenraming, begroting, businesscase, roi, capex, opex, investering, operationele kosten, afschrijving, hardware, cloud, on-premises, licenties, stroomkosten, kwh, pue, koeling, egress, beheeruren, finops, reserved instances, it-advies, ontwerp, kostenvergelijking]
wp: [P2-K1-W1, B1-K3-W1]
related: [cloudmodellen-iaas-paas-saas-hybride, capaciteitsplanning, requirements-verzamelen, licentiebeheer-software-inventaris, high-availability-beschikbaarheid-sla-rekenen, serverinventarisatie-sjabloon]
status: general
errorcodes: []
source: Microsoft Azure - Pricing Calculator | https://azure.microsoft.com/en-us/pricing/calculator/ | official | niet live gecontroleerd (2026-12)
source: FinOps Foundation - FinOps Framework | https://www.finops.org/framework/ | general | niet live gecontroleerd (2026-12)
---

## Doel

Een fysieke server kopen voor een paar duizend euro lijkt op papier vaak veel goedkoper dan elke maand een cloudrekening betalen. Toch geeft de kale aanschafprijs een vertekend beeld: stroom, koeling, licenties, hardwaregarantie, back-upopslag en beheeruren maken vaak het grootste deel van de werkelijke kosten uit. Met een **TCO-berekening** (Total Cost of Ownership) breng je alle directe en indirecte kosten over de volledige gebruiksduur (meestal 3 of 5 jaar) eerlijk in kaart als onderbouwing voor een IT-advies.

## Wanneer gebruik je dit?

- Bij het schrijven van een adviesrapport of businesscase voor vervanging van on-premises hardware of een migratie naar de cloud.
- Bij het vergelijken van meerdere oplossingsrichtingen (bijvoorbeeld eigen server, colocatie, cloud IaaS of cloud PaaS/SaaS).
- Bij het opstellen van een meerjarenbegroting voor IT-beheer.

## CapEx versus OpEx

Financieel zit er een groot verschil tussen het kopen van eigen infrastructuur en het afnemen van clouddiensten:

| Kenmerk | CapEx (Capital Expenditure) | OpEx (Operational Expenditure) |
|---|---|---|
| **Betekenis** | Eenmalige investering in vaste bedrijfsmiddelen met meerjarige waarde | Doorlopende operationele kosten per maand of per jaar |
| **Boekhoudkundig** | Wordt op de balans gezet en over 3 tot 5 jaar **afgeschreven** | Direct als kostenpost in het lopende boekjaar verwerkt |
| **Typische IT-voorbeelden** | Servers, switches, SAN-opslag, UPS, eenmalige eeuwigdurende softwarelicenties | Cloud-VM's, SaaS-abonnementen (M365), internetlijnen, stroom, supportcontracten, beheeruren |
| **Gevolg voor advies** | Hoge uitgave in jaar 1, daarna lagere maandlasten; capaciteit zit voor jaren vast | Geen grote startinvestering, flexibel schaalbaar, maar maandlasten lopen door zolang de dienst draait |

## Alle kostenposten in een eerlijke TCO-vergelijking

Vergeet geen verborgen kostenposten. Onderstaande tabel helpt je om appels met appels te vergelijken over exact dezelfde looptijd (bijvoorbeeld 36 of 60 maanden):

| Kostenpost | On-premises (eigen hardware) | Public Cloud (IaaS / PaaS) |
|---|---|---|
| **Compute & opslag** | Server, CPU/RAM, RAID-schijven, netwerkkaarten, UPS/rackruimte | Maandtarief VM/PaaS-instanties, managed disks, opslagtiers (Hot/Cool/Archive) |
| **Licenties & support** | OS-licenties (bijv. Windows Server per core), CAL's, hypervisor, 3–5 jaar NBD-hardwaregarantie | Vaak inbegrepen bij VM/PaaS of via BYOL/Hybrid Benefit; optioneel cloud-supportplan |
| **Energie & koeling** | Stroomverbruik server × **PUE** (Power Usage Effectiveness voor koeling/UPS, vaak 1,3–1,6) | Inbegrepen in het cloudtarief |
| **Netwerk & dataverkeer** | Lokale switches, firewall, zakelijke internetlijn | VPN-gateway, publieke IP-adressen, load balancer en **egress-kosten** (uitgaand dataverkeer) |
| **Back-up & DR** | Tweede NAS/tape/offsite opslag, back-uplicenties | Cloud back-upkluis, snapshots, geo-redundante opslag |
| **Implementatie & migratie** | Uren voor plaatsing, installatie, configuratie en testen | Uren voor landing zone, migratie, netwerk- en IAM-inrichting |
| **Beheeruren (intern/extern)** | Patching, monitoring, firmware-updates, schijven/hardware vervangen | Patching (bij IaaS), IAM, monitoring, kostenbewaking (FinOps) |
| **Einde levensduur / Exit** | Vervanging na 3–5 jaar, gecertificeerde datavernietiging en afvoer | Eventuele migratie- en datatransferkosten bij overstap |

## Formule voor stroom- en koelingskosten

Vergeet bij on-premises servers het jaarlijkse energieverbruik niet. Gebruik het gemiddelde opgenomen vermogen in Watt (niet het maximale voedingsvermogen op het typeplaatje) vermenigvuldigd met de PUE-factor van de serverruimte:

```text safe
Jaarverbruik (kWh) = (Gemiddeld_Watt / 1000) * 24 * 365 * PUE
Jaarkosten (EUR)   = Jaarverbruik (kWh) * Tarief_per_kWh
```

Voorbeeld: een server verbruikt gemiddeld `250 W` met een `PUE` van `1,4` (40% extra voor airco en UPS-verlies). Dat is `0,25 * 24 * 365 * 1,4 = 3.066 kWh` per jaar. Bij een fictief tarief van EUR 0,30/kWh kost alleen de stroom en koeling al EUR 919,80 per jaar (EUR 2.759,40 over 3 jaar).

> [!VERIFIEER] Alle bedragen, uurtarieven, elektriciteitsprijzen, licentieregels (zoals minimale core-aantallen voor Windows Server of gewijzigde hypervisor-abonnementen) en cloudkortingen in dit artikel zijn uitsluitend fictieve rekenvoorbeelden. Gebruik voor een echt klantadvies altijd actuele leveranciersoffertes en officiële prijscalculators (zoals Azure Pricing Calculator of AWS Pricing Calculator).

## Rekenhulpmiddel in PowerShell (3-jaars TCO)

Met onderstaand script reken je de 3-jaars TCO van drie varianten reproduceerbaar door voor een applicatieserver (`SRV-APP01`, 8 vCPU, 32 GB RAM, 1 TB SSD, 24×7, alle bedragen fictief en excl. btw):

```powershell safe
$maanden     = 36
$jaren       = 3
$uurtarief   = 85

# Optie A: On-premises fysieke server (fictieve voorbeeldprijzen excl. btw)
$onPremHardware  = 5400   # Server, dual PSU, RAID-10 SSD, 3 jr NBD-support
$onPremLicenties = 1800   # OS + vereiste licenties
$onPremSetup     = 16 * $uurtarief
$stroomPerJaar   = (250 / 1000) * 24 * 365 * 1.4 * 0.30
$onPremStroom    = $stroomPerJaar * $jaren
$onPremBackup    = 40 * $maanden
$onPremBeheer    = 4 * $uurtarief * $maanden
$tcoOnPrem       = $onPremHardware + $onPremLicenties + $onPremSetup + $onPremStroom + $onPremBackup + $onPremBeheer

# Optie B1: Public Cloud IaaS - Pay-as-you-go (24x7)
$cloudPaygCompute = 310 * $maanden
$cloudStorage     = 90 * $maanden
$cloudNetBackup   = 75 * $maanden
$cloudSetup       = 12 * $uurtarief
$cloudBeheer      = 2.5 * $uurtarief * $maanden
$tcoCloudPayg     = $cloudPaygCompute + $cloudStorage + $cloudNetBackup + $cloudSetup + $cloudBeheer

# Optie B2: Public Cloud IaaS - 3-jaars Reserved Instance (lagere compute-prijs)
$cloudRiCompute   = 200 * $maanden
$tcoCloudRi       = $cloudRiCompute + $cloudStorage + $cloudNetBackup + $cloudSetup + $cloudBeheer

@(
    [PSCustomObject]@{ Optie = 'A: On-premises (3 jr)';        TCO_EUR = [math]::Round($tcoOnPrem, 2);    PerMaand_EUR = [math]::Round($tcoOnPrem / $maanden, 2) }
    [PSCustomObject]@{ Optie = 'B1: Cloud IaaS Pay-as-you-go'; TCO_EUR = [math]::Round($tcoCloudPayg, 2); PerMaand_EUR = [math]::Round($tcoCloudPayg / $maanden, 2) }
    [PSCustomObject]@{ Optie = 'B2: Cloud IaaS 3jr Reserved';  TCO_EUR = [math]::Round($tcoCloudRi, 2);   PerMaand_EUR = [math]::Round($tcoCloudRi / $maanden, 2) }
) | Format-Table -AutoSize
```

## Voorbeelduitvoer: 3-jaars TCO-vergelijking

```text output
Optie                        TCO_EUR PerMaand_EUR
-----                        ------- ------------
A: On-premises (3 jr)        24999,4       694,43
B1: Cloud IaaS Pay-as-you-go   25770       715,83
B2: Cloud IaaS 3jr Reserved    21810       605,83
```

*(De weergave van het decimaalteken volgt de taalinstelling van het besturingssysteem.)*

Opvallende inzichten uit dit fictieve voorbeeld die je direct in een adviesrapport kunt benoemen:
- De aanschafprijs van de fysieke server (EUR 5.400) is minder dan een kwart van de echte 3-jaars TCO (EUR 24.999,40); vooral beheeruren en energie wegen zwaar mee.
- Een 24×7 cloud-VM op Pay-as-you-go (Optie B1) kan **duurder** uitvallen dan on-premises.
- Met een 3-jaars reservering (Optie B2) dalen de cloudkosten in dit rekenvoorbeeld met bijna EUR 4.000, terwijl de organisatie geen grote CapEx-investering vooraf doet.

## Basis FinOps-maatregelen om cloudkosten te beheersen

Adviseer je cloud, neem dan direct beheersmaatregelen op in je ontwerp:
- **Rightsizing**: kies een VM-grootte op basis van gemeten CPU/RAM-gebruik (niet op basis van ruime on-premises schattingen).
- **Auto-shutdown**: zet ontwikkel- en testservers automatisch uit buiten kantoortijd (kan het aantal draaiuren met ruim 60% verlagen).
- **Commitments (Reserved Instances / Savings Plans)**: gebruik 1- of 3-jaars reserveringen voor stabiele 24×7-productieworkloads.
- **Budgetalerts en tags**: stel een maandelijks budgetalert in (bijv. bij 80% en 100%) en label resources met kostenplaats en eigenaar.
- **Opruimen van weesresources**: controleer periodiek op losgekoppelde disks, oude snapshots en ongebruikte publieke IP-adressen.

## Veelvoorkomende fouten

- **Alleen de aanschafprijs van hardware vergelijken met cloud-maandkosten.** Zonder stroom, koeling, CAL's, supportcontract, back-up en beheeruren klopt de vergelijking niet.
- **Verschillende looptijden of btw-grondslagen door elkaar halen.** Vermeld altijd expliciet de looptijd (bijv. 36 of 60 maanden) en of alle bedragen **excl. btw** zijn.
- **Cloud-VM's niet optimaliseren.** Een 24×7 on-demand IaaS-prijs gebruiken voor een systeem dat ook als PaaS of met een reservering kan draaien geeft een vertekend advies.
- **Egress-, back-up- en migratiekosten vergeten.** Bij grote datasets kunnen uitgaand netwerkverkeer, opslagtransacties en migratie-uren de businesscase flink beïnvloeden.
- **Alleen op euro's beslissen.** Neem in je eindadvies naast de TCO altijd ook niet-financiële criteria mee: beschikbaarheid (SLA), schaalbaarheid, veiligheid (AVG) en beschikbare kennis in het beheerteam.

## Controle achteraf

1. Worden alle alternatieven vergeleken over exact dezelfde looptijd (bijv. 3 of 5 jaar) en allemaal excl. btw?
2. Zijn zowel CapEx (hardware, licenties, migratie) als OpEx (stroom/PUE, support, back-up, cloudverbruik, beheeruren) meegenomen?
3. Staan alle aannames (uurtarief, kWh-prijs, PUE, groeiraming, gebruikte calculatordatum) transparant vermeld in het adviesrapport?
4. Is bij een cloudadvies ook een korte kostenbeheersingsparagraaf (budgetalerts, auto-shutdown, rightsizing) toegevoegd?

---
id: otap-straat-ontwikkel-test-acceptatie-productie
title: OTAP-straat: Ontwikkel, Test, Acceptatie en Productie inrichten en beheren
category: ontwerp
subcategory: Beheerprocessen
description: Opbouw en doel van een OTAP-straat (DTAP), kenmerken per omgeving, varianten voor kleinere omgevingen (OTP/TAP), omgevingsscheiding, configuratiebeheer en kwaliteitspoorten tussen fases.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [OTAP, DTAP, CI/CD, Git, DevOps]
tags: [otap, dtap, otap-straat, ontwikkel, test, acceptatie, productie, development, testing, acceptance, production, dev, acc, prod, staging, omgevingen, release management, deployment, promotie, scheiding, omgevingsvariabelen, configuratie, configuratiedrift, testdata, anonimiseren, rollback, wijzigingsbeheer, ci/cd]
wp: [P2-K1-W1, B1-K3-W1, B1-K3-W2, B1-K2-W2]
related: [acceptatietest-uat-fat-sat-checklist, wijzigingsbeheer-rfc-sjabloon, avg-gdpr-privacy-voor-it-beheer, ci-cd-github-actions-basis, git-basis-versiebeheer-scripts, implementatie-testplan-sjabloon]
status: general
errorcodes: []
source: Microsoft Learn - Deliver and Release Environments | https://learn.microsoft.com/en-us/devops/deliver/ | official | niet live gecontroleerd (2026-12)
source: The Twelve-Factor App - Config and Dev/Prod Parity | https://12factor.net/ | general | niet live gecontroleerd (2026-12)
---

## Doel

Een nieuwe versie van een applicatie, een aangepaste GPO, een PowerShell-automatiseringsscript of een database-update rechtstreeks op de productieomgeving uitproberen is een van de snelste manieren om een grote storing te veroorzaken. Met een **OTAP-straat** (Engels: **DTAP**, Development, Testing, Acceptance, Production) scheid je het bouwen, testen, accepteren en gebruiken van IT-diensten in vier gecontroleerde omgevingen. Daardoor vang je fouten vroeg op, blijven gebruikers ongestoord werken en worden releases voorspelbaar.

## Wanneer gebruik je dit?

- Bij het ontwerpen van een applicatielandschap, webportaal, database-omgeving of infrastructuur-automatisering.
- Bij het vastleggen van release-, patch- en wijzigingsafspraken (RFC) tussen ontwikkelaars, testers, kerngebruikers en beheerders.
- Bij het voorkomen van incidenten door ongecontroleerde aanpassingen op productieservers.

## De vier omgevingen vergeleken (O, T, A, P)

| Fase | Volledige naam | Doel | Wie heeft toegang? | Type data | Gelijkwaardigheid aan P | Beschikbaarheid |
|---|---|---|---|---|---|---|
| **O** | Ontwikkel (Dev) | Bouwen, programmeren, scripts en configuraties uitproberen | Ontwikkelaars / bouwers | Fictieve of synthetische data | Laag (vaak kleiner of lokaal in VM/container) | Best-effort (mag vaak herstarten) |
| **T** | Test | Technische systeem-, integratie- en securitytesten uitvoeren | Testers en beheerders | Synthetische of geanonimiseerde testdata | Gemiddeld (zelfde OS/runtime en koppelingen naar test-API's) | Kantoortijden |
| **A** | Acceptatie (Staging / Pre-prod) | Gebruikersacceptatietest (UAT), beheeracceptatie (PAT) en droogoefening van de uitrol | Kerngebruikers en beheerteam | Representatieve, geanonimiseerde set (qua omvang en structuur vergelijkbaar met P) | **Hoog**: zelfde OS-versie, patchniveau, firewallregels en uitrolmethode als P | Hoog tijdens testperiodes |
| **P** | Productie (Prod) | De live-omgeving waarmee de organisatie dagelijks werkt | Eindgebruikers (functioneel); beheer strikt via RFC en least privilege | Echte bedrijfs- en persoonsgegevens | De norm (100%) | Volgens SLA (bijv. 99,9%) |

## Praktische varianten voor MKB en infrastructuur

Niet elke organisatie heeft budget of noodzaak voor vier volledig gescheiden serverclusters. Kies een variant die past bij het risico en de schaal:

- **Volledige OTAP**: nodig bij eigen softwareontwikkeling, bedrijfskritieke ketens of strikte compliance-eisen.
- **TAP (zonder eigen O)**: gebruikelijk bij standaardpakketten (COTS) of SaaS-applicaties die je zelf niet programmeert, maar wel configureert en updatet.
- **OTP (O en T gecombineerd)**: vaak gebruikt bij kleinere teams met geautomatiseerde tests in een CI/CD-pijplijn.
- **T + P (of Pilotgroep + Productie)**: veelgebruikt bij puur infrastructuurbeheer zoals Windows-patching (WSUS-testgroep), GPO-wijzigingen of firmware-updates op een testswitch voordat productie volgt.

## Vijf gouden regels voor omgevingsscheiding en promotie

1. **Scheid netwerken, accounts en secrets volledig**: plaats O/T, A en P in aparte VLAN's of cloud-subscriptions, met eigen service-accounts, eigen TLS-certificaten en eigen wachtwoorden/API-sleutels. Een gelekte sleutel op Ontwikkel mag nooit toegang geven tot Productie.
2. **Eén build-artifact, aparte configuratie**: bouw een applicatiepakket of script eenmalig en verplaats exact dezelfde versie van O -> T -> A -> P. Alleen de omgevingsspecifieke instellingen (zoals databasenaam, endpoint-URL en logniveau) komen uit omgevingsvariabelen of een configuratiebestand buiten de code.
3. **Gebruik vaste kwaliteitspoorten (Quality Gates)**: een release gaat pas door naar de volgende fase als alle controles zijn geslaagd (O -> T: versie in Git en geautomatiseerde checks groen; T -> A: systeem- en integratietest geslaagd; A -> P: getekende UAT/PAT, goedgekeurde RFC en geverifieerde back-up).
4. **Blokkeer externe productie-koppelingen op O/T/A**: zorg dat e-mailverzending (SMTP), betaalproviders, SMS-gateways of externe klant-API's op O, T en A naar een mailcatcher of sandbox wijzen, zodat een testrun nooit echte facturen of testmails naar klanten stuurt.
5. **Voorkom configuratiedrift**: een snelle noodaanpassing rechtstreeks op Productie zonder diezelfde wijziging terug te brengen in Git en O/T/A zorgt ervoor dat de eerstvolgende release de fix overschrijft of stukloopt.

> [!WAARSCHUWING] Kopieer nooit zonder meer een back-up van de productiedatabase naar O, T of A. Echte klant- of personeelsgegevens in een minder streng beveiligde testomgeving vormen een direct AVG-risico. Anonimiseer persoonsgegevens eerst of genereer synthetische testdata.

## Configuratievoorbeeld: scheiding per omgeving (YAML)

Onderstaand voorbeeld laat zien hoe dezelfde applicatie per omgeving een ander configuratiebestand krijgt, zonder wachtwoorden hard te coderen (die komen uit omgevingsvariabelen of een secret manager):

```yaml safe
# Voorbeeld omgevingsconfiguratie voor Portaal (contoso.local)
omgevingen:
  ontwikkel:
    app_url: "https://portaal-o.contoso.local"
    db_host: "srv-sql-o01.contoso.local"
    smtp_host: "mailcatcher.otap.contoso.local"
    log_level: "DEBUG"
    secret_ref: "env:PORTAAL_DB_PASS_O"

  acceptatie:
    app_url: "https://portaal-a.contoso.local"
    db_host: "srv-sql-a01.contoso.local"
    smtp_host: "mailcatcher.otap.contoso.local"
    log_level: "INFO"
    secret_ref: "vault://kv-contoso-acc/portaal-db-pass"

  productie:
    app_url: "https://portaal.contoso.local"
    db_host: "srv-sql-p01.contoso.local"
    smtp_host: "smtp.contoso.local"
    log_level: "WARNING"
    secret_ref: "vault://kv-contoso-prod/portaal-db-pass"
```

Let op de drie duidelijke scheidingen in deze opzet:
- Aparte databasehosts en aparte secret-kluizen (`kv-contoso-acc` versus `kv-contoso-prod`).
- E-mail op O en A loopt naar een lokale `mailcatcher`, zodat er geen testberichten extern worden afgeleverd.
- Meer detail in de logging op O (`DEBUG`) en beknoptere productie-logging (`WARNING`) om schijfruimte en privacy te beschermen.

## Promotie-checklist en omgaan met noodfixes (hotfixes)

Gebruik onderstaande beslismomenten bij elke overgang tussen omgevingen én bij spoedreparaties:

1. **Promotie O -> T**: staat de code of configuratie onder een vaste versie-tag in Git en zijn syntaxchecks en unit-tests geslaagd?
2. **Promotie T -> A**: werken alle koppelingen in de keten (database, authenticatie, firewallpoorten) en zijn security- en regressietesten groen?
3. **Promotie A -> P**: is de UAT door kerngebruikers én de beheeracceptatie (monitoring, back-up, rollback-test) afgetekend en is de RFC goedgekeurd door het CAB?
4. **Beslismoment bij een kritieke P1-storing (Hotfix)**:
   - *Kan de fix nog binnen 30 minuten via A getest worden?* Voer de noodwijziging dan eerst uit op A en rol daarna via een Emergency Change uit op P.
   - *Moet de fix direct op P om zware schade te stoppen?* Documenteer exact wat op P is aangepast en **merge de wijziging uiterlijk dezelfde werkdag terug** in Git, O, T en A om configuratiedrift te voorkomen.

Controleer met een klein script vóór een release of omgevingsvariabelen op de doelserver echt bij de beoogde fase horen (alleen lezen):

```bash safe
echo "Host: $(hostname -f)"
echo "Omgeving: ${APP_ENV:-NIET_INGESTELD}"
echo "DB-host:  ${APP_DB_HOST:-NIET_INGESTELD}"
echo "SMTP:     ${APP_SMTP_HOST:-NIET_INGESTELD}"
```

Zie je op `SRV-APP-A01` een productiedatabase of externe productiemailserver terugkomen? Stop de uitrol dan direct en corrigeer eerst de omgevingsconfiguratie.

## Voorbeeld: Promotieketen en uitrolmatrix

Onderstaand voorbeeld toont een gecontroleerde release van fictieve versie `v2.4.1` door de volledige OTAP-straat van `contoso.local`:

```text output
=== RELEASE-OVERZICHT: PORTAAL v2.4.1 (GIT TAG: v2.4.1) ===

Fase | Server(s)                  | VLAN    | Kwaliteitspoort (Gate)              | Status
-----+----------------------------+---------+-------------------------------------+----------
O    | SRV-APP-O01 (10.10.51.10)  | VLAN 51 | Code review + unit tests in Git     | Geslaagd
T    | SRV-APP-T01 (10.10.52.10)  | VLAN 52 | Integratietest + securityscan       | Geslaagd
A    | SRV-APP-A01 (10.10.53.10)  | VLAN 53 | UAT kerngebruikers + BAT + rollback | Go (28/11)
P    | SRV-APP-P01/P02 (VLAN 20)  | VLAN 20 | RFC-2026-0119 goedgekeurd + back-up | Gepland

Uitrolvenster P: Dinsdag 2026-12-01 20:00 - 21:00
Terugvaloptie:   Vorige release v2.4.0 herplaatsen + pre-release DB-snapshot herstellen
```

## Veelvoorkomende fouten

- **Acceptatie lijkt niet op Productie.** Als A een oudere OS-versie gebruikt, geen firewallregels heeft of zonder load balancer draait, ontdek je productieproblemen pas na livegang.
- **Rechtstreeks patchen op Productie ("even snel fixen").** Hierdoor ontstaat configuratiedrift tussen A en P en raak je het overzicht kwijt bij toekomstige updates.
- **Ontwikkelaars permanente beheerrechten op Productie geven.** Scheiding van functies (Segregation of Duties) voorkomt onbedoelde wijzigingen en beperkt schade bij een gecompromitteerd account.
- **Vergeten een visueel omgevingslabel te tonen.** Een duidelijke kleurbanner of prompt (bijv. `[TEST]` of `[ACCEPTATIE]`) voorkomt dat beheerders of gebruikers per ongeluk een wijziging op Productie uitvoeren terwijl ze dachten op Test te zitten.
- **Testomgevingen 24×7 laten draaien in de cloud zonder noodzaak.** O- en T-servers kunnen vaak buiten kantoortijd automatisch uitgeschakeld worden om kosten te besparen.

## Controle achteraf

1. Zijn netwerken, service-accounts, certificaten en secrets strikt gescheiden tussen O/T, A en P?
2. Komt de technische inrichting van Acceptatie (OS, patchniveau, firewall, uitrolscript) overeen met Productie?
3. Wijzen e-mail- en externe koppelingen op O, T en A aantoonbaar naar test- of sandbox-eindpunten?
4. Bevat O, T of A geen ongeanonimiseerde productiepersoonsgegevens?
5. Is voor promotie van A naar P een formeel Go-besluit en een goedgekeurde RFC vastgelegd?

---
id: disaster-recovery-plan-bcp-sjabloon
title: Disaster Recovery Plan (DRP) en Business Continuity Plan (BCP): opbouw en sjabloon
category: ontwerp
subcategory: Continuiteit
description: Samenhang tussen BIA, BCP en DRP, vergelijking van uitwijkstrategieën (cold, warm, hot site), herstelvolgorde in dependency tiers, failover en failback, testvormen en compleet DRP-sjabloon.
kind: template
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [DRP, BCP, BIA, Continuiteit, Back-up]
tags: [drp, disaster recovery plan, disaster recovery, bcp, business continuity plan, bedrijfscontinuiteit, bia, business impact analysis, rto, rpo, mtpd, wrt, cold site, warm site, hot site, pilot light, uitwijk, uitwijklocatie, calamiteitenplan, crisisteam, herstelvolgorde, dependency tiers, boot order, failover, failback, tabletop, dr-test, sjabloon, template]
wp: [P2-K1-W1, P2-K2-W2, B1-K2-W2]
related: [backup-herstelprocedure, ha-dr-p2v-v2v-concept, high-availability-beschikbaarheid-sla-rekenen, backup-testen-hersteltest-draaiboek, incidentrespons-fasen, runbook-standaardprocedure-sop-sjabloon]
status: general
errorcodes: []
source: NIST SP 800-34 Rev. 1 - Contingency Planning Guide for Federal Information Systems | https://csrc.nist.gov/pubs/sp/800/34/r1/upd1/final | official | niet live gecontroleerd (2026-12)
source: ISO 22301 - Business Continuity Management Systems (Overview) | https://www.iso.org/standard/75106.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

High Availability en reguliere back-ups zijn vaak genoeg voor een defecte schijf of een enkele serverstoring. Maar wat doe je bij een echte calamiteit: brand of waterschade in de serverruimte, langdurige stroomuitval, een grote ransomware-aanval op het gehele netwerk of het uitvallen van een volledige cloudregio? Met een **Business Continuity Plan (BCP)** en een technisch **Disaster Recovery Plan (DRP)** leg je vooraf vast hoe de organisatie blijft draaien, in welke volgorde IT-systemen worden hersteld en wie welk besluit neemt onder hoge druk.

## Wanneer gebruik je dit?

- Bij het ontwerpen of verbeteren van de bedrijfscontinuïteit (BCM) van een organisatie of kritieke infrastructuur.
- Bij het vertalen van bedrijfsrisico's (BIA) naar concrete IT-uitwijkstrategieën en herstelvolgorde.
- Bij het voorbereiden en documenteren van een periodieke DR-oefening (tabletop of technische uitwijktest).

## Samenhang tussen BIA, BCP en DRP

Deze drie documenten bouwen op elkaar voort en hebben elk een eigen scope:

| Document | Volledige naam | Centrale vraag | Eigenaar |
|---|---|---|---|
| **BIA** | Business Impact Analysis | Welke bedrijfsprocessen zijn kritiek, wat kost uitval per uur en wat zijn de maximale uitval- en dataverliesgrenzen? | Directie / proceseigenaren met IT |
| **BCP** | Business Continuity Plan | Hoe blijft de **hele organisatie** functioneren tijdens een calamiteit (noodwerkplekken, telefonie, handmatige noodprocedures, klantcommunicatie)? | Crisismanagement / organisatiebreed |
| **DRP** | Disaster Recovery Plan | Hoe herstellen we de **IT-infrastructuur, netwerken, data en applicaties** technisch binnen RTO en RPO en keren we daarna veilig terug? | IT-beheer / infrastructuur- en securityteam |

### Vier kernbegrippen uit de BIA

- **MTPD** (Maximum Tolerable Period of Disruption): maximale duur dat een bedrijfsproces mag stilliggen voordat de schade onaanvaardbaar wordt.
- **RTO** (Recovery Time Objective): maximale tijd om het IT-systeem weer technisch operationeel te krijgen.
- **WRT** (Work Recovery Time): tijd na technisch herstel om data te controleren, achterstallig werk in te voeren en het proces echt te hervatten. Voor een haalbaar plan geldt altijd: `RTO + WRT <= MTPD`.
- **RPO** (Recovery Point Objective): maximale hoeveelheid aanvaardbaar dataverlies terug in de tijd (bepaalt back-up- of replicatiefrequentie).

## Uitwijkstrategieën vergelijken

De gekozen uitwijkstrategie is altijd een afweging tussen de geëiste RTO/RPO en het beschikbare budget:

| Strategie | Beschrijving | Typische RTO | Typische RPO | Kosten |
|---|---|---|---|---|
| **Backup & Restore** | Geen vaste uitwijklocatie; nieuwe hardware/VM's uitrollen en offsite back-ups inlezen | Uren tot dagen | Uren tot 24 uur | Laag |
| **Cold Site** | Lege ruimte met stroom, koeling en netwerk; hardware en data moeten nog worden geplaatst en hersteld | Dagen | Uren tot 24 uur | Laag–gemiddeld |
| **Pilot Light (Cloud DR)** | Minimale kern (bijv. netwerk, AD/replica of database-replicatie) draait continu; applicatieservers worden bij calamiteit opgestart | Enkele uren | Minuten tot uren | Gemiddeld |
| **Warm Site** | Voorgeïnstalleerde basisinfrastructuur met periodieke replicatie; laatste wijzigingen synchroniseren en verkeer omzetten | Enkele minuten tot enkele uren | Minuten tot uur | Hoog |
| **Hot Site (Active-Active)** | Volledig actieve, synchroon gerepliceerde tweede locatie/regio die direct verkeer overneemt | Seconden tot minuten | Vrijwel 0 (synchroon) | Zeer hoog |

## Herstelvolgorde: Dependency Tiers (afhankelijkheden)

Een van de belangrijkste onderdelen van een DRP is de **opstart- en herstelvolgorde**. Je kunt geen ERP-server of fileserver herstellen zolang het netwerk, DNS en Active Directory nog niet draaien. Deel systemen daarom in vaste lagen in:

1. **Tier 0 - Fundament & toegang**: stroom/UPS, internet/WAN, firewall, VPN/out-of-band beheer, hypervisor of cloud-landing-zone en toegang tot de offline/externe back-upkluis en wachtwoordkluis.
2. **Tier 1 - Kerninfrastructuur**: Identity & Access (Active Directory Domain Controllers / Entra ID-koppeling), DNS, DHCP, NTP-tijdbron, interne PKI/certificaten.
3. **Tier 2 - Bedrijfskritieke applicaties**: primaire databases (SQL/PostgreSQL), ERP/klantportaal, e-mail, kritieke bestandsshares (volgorde op basis van kortste RTO).
4. **Tier 3 - Ondersteunende systemen**: intranet, rapportageservers, printservers, archief- en O/T-omgevingen (worden pas hersteld zodra Tier 0 t/m 2 stabiel draaien).

> [!WAARSCHUWING] Bij een ransomware-incident mag je **nooit** blind een back-up herstellen op een besmet netwerk. Eerst moet zeker zijn dat de aanval is ingedamd (containment) en dat de gekozen herstelpunten schoon zijn (schoon geïsoleerd herstelnetwerk / clean room).

## Rollen, activering, failover en failback

Leg vooraf eenduidig vast wie wat doet tijdens een crisis:
- **Crisismanager (Directie / IT-manager)**: besluit formeel om het DRP te activeren (gaat over op uitwijk) en bewaakt de communicatie naar directie, klanten en toezichthouders.
- **DR-coördinator (Lead Beheer)**: stuurt de technische herstelvolgorde aan, houdt het tijdlogboek bij en controleert of RTO-doelen gehaald worden.
- **Herstelspecialisten**: aparte aanspreekpunten voor netwerk/firewall, identity/AD, virtualisatie/cloud, databases en security/forensisch onderzoek.
- **Business-acceptant**: verifieert per hersteld systeem of de data klopt voordat gebruikers weer worden toegelaten.

Vergeet de **failback** niet: nadat de uitwijk (failover) succesvol draait en de primaire locatie weer veilig en opgebouwd is, moet de data die tijdens de calamiteit op de uitwijklocatie is aangemaakt gecontroleerd worden teruggesynchroniseerd zonder nieuw dataverlies. Plan failback altijd als een gecontroleerde wijziging (RFC) tijdens een gepland onderhoudsvenster.

## Testvormen voor het DRP

Een ongetest DRP geeft schijnzekerheid. Bouw testen stapsgewijs op van laag naar hoog risico:

| Testvorm | Wat doe je? | Impact op productie | Frequentie (richtlijn) |
|---|---|---|---|
| **Checklist-review** | Contactgegevens, belboom, systeemlijst en herstelvolgorde doorlopen en actualiseren | Geen | Per kwartaal / na grote wijziging |
| **Tabletop-oefening** | Crisisteam en beheerders spelen een realistisch scenario (bijv. ransomware of brand) op papier stap voor stap door | Geen | Halfjaarlijks of jaarlijks |
| **Technische deeltest (geïsoleerd)** | Een of meer kritieke servers (bijv. DC + SQL) echt herstellen in een geïsoleerd testnetwerk en RTO meten | Geen | Per kwartaal (roulerend per systeem) |
| **Volledige uitwijktest (Parallel / Cutover)** | Volledige omgeving op uitwijklocatie opstarten en functioneel testen (parallel) of tijdelijk echt overschakelen (cutover) | Laag (parallel) tot hoog (cutover) | Jaarlijks (afhankelijk van organisatiegrootte) |

## Sjabloon: Disaster Recovery Plan (DRP)

```text safe
=== DISASTER RECOVERY PLAN (DRP) ===
Organisatie:     [Naam organisatie]
Documentversie:  [1.0] | Datum: [JJJJ-MM-DD] | Eigenaar: [Naam / Team]
Offline kopie:   [Locatie geprinte noodmap + onafhankelijke versleutelde USB/cloud]

1. Activeringscriteria (Triggers)
   - Wanneer wordt het DRP geactiveerd? (Bijv. verwachte uitval primaire locatie > 4 uur,
     fysieke schade aan serverruimte of grootschalige ransomware-besmetting.)
   - Beslissingsbevoegdheid: [Primair: IT-manager | Vervanger: Directielid]

2. Crisisteam & belboom (buiten reguliere IT-systemen bereikbaar!)
   Rol               | Primair (Naam + 06)  | Vervanger (Naam + 06)
   ------------------+----------------------+----------------------
   Crisismanager     | [Naam + mobiel]      | [Naam + mobiel]
   DR-coördinator    | [Naam + mobiel]      | [Naam + mobiel]
   Netwerk & Security| [Naam + mobiel]      | [Naam + mobiel]
   Infra & Back-up   | [Naam + mobiel]      | [Naam + mobiel]
   Externe ISP / MSP | [Contractnr + 24/7]  | [Escalatiecontact]

3. Noodtoegang & communicatiekanaal
   - Alternatief communicatiekanaal (als mail/Teams down is): [Bijv. beveiligde noodgroep / SMS]
   - Break-glass accounts & back-upkluis: [Verwijzing naar fysieke kluis / verzegelde envelop]

4. Prioriteitenlijst en herstelvolgorde
   Tier | Systeem        | RTO   | RPO   | Herstelmethode / Runbook-ID
   -----+----------------+-------+-------+-----------------------------
   T0   | Firewall / VPN | 1 u   | 24 u  | Config-restore op standby (RB-0101)
   T1   | AD / DNS       | 2 u   | 4 u   | Clean restore uit immutable backup (RB-0102)
   T2   | Database + ERP | 4 u   | 1 u   | Transactielog + VM-restore (RB-0105)
   T3   | Intranet / Print| 24 u | 24 u  | Herstel na stabilisatie Tier 0-2

5. Stappenplan herstel en vrijgave
   1. Beoordeel schade / containment (bij cyberincident eerst isoleren!)
   2. Activeer uitwijk volgens Tier 0 -> Tier 1 -> Tier 2 -> Tier 3
   3. Verifieer data-integriteit en laat business-acceptant akkoord geven
   4. Zet DNS / VPN / gebruikersverkeer om naar herstelde omgeving

6. Failback (terugkeer naar primaire omgeving)
   - Alleen na volledige opbouw/opschoning primaire locatie, via goedgekeurde RFC
     en met geverifieerde terugsynchronisatie van alle wijzigingen.

7. Evaluatie- en testlogboek
   Datum      | Testvorm  | Scenario               | Gemeten RTO | Verbeterpunten
   -----------+-----------+------------------------+-------------+----------------
   JJJJ-MM-DD | Tabletop  | Uitval serverruimte    | n.v.t.      | [Actiepunt]
```

## Voorbeeld: Uitgevoerde DR-hersteltest en bevindingen

Onderstaand voorbeeld toont het verslag van een fictieve geïsoleerde DR-test bij `Contoso B.V.` (scenario: verlies primaire serverruimte, herstel naar cloud-uitwijk):

```text output
=== DR-TESTVERSLAG CONTOSO B.V. (2026-11-20) ===
Scenario:   Volledige uitval serverruimte (herstel in geïsoleerd uitwijk-VLAN 90)
Deelnemers: DR-coördinator, Netwerkbeheer, Systeembeheer, Key User Financien

Tier | Systeem   | Doel-RTO | Gemeten RTO | Doel-RPO | Gemeten RPO | Resultaat
-----+-----------+----------+-------------+----------+-------------+----------
T0   | FW-DR-01  | 1u 00m   | 0u 35m      | 24u      | 12u         | Geslaagd
T1   | SRV-DC01  | 2u 00m   | 1u 15m      | 4u       | 2u          | Geslaagd
T2   | SRV-SQL01 | 4u 00m   | 2u 40m      | 1u       | 0u 45m      | Geslaagd
T2   | SRV-ERP01 | 4u 00m   | 4u 35m      | 1u       | 0u 45m      | Te traag (+35m)

Gevonden knelpunten en verbeteracties:
1. SRV-ERP01 overschreed de RTO van 4 uur omdat de oude licentiesleutel handmatig bij
   de leverancier moest worden opgevraagd. Actie: noodlicentie vooraf vastleggen in DRP.
2. Een mobiel nummer in de belboom was verouderd. Actie: kwartaalcheck opnemen in agenda.
```

## Veelvoorkomende fouten

- **Het DRP en de wachtwoordkluis alleen op het eigen netwerk bewaren.** Als de fileserver of SharePoint-omgeving is versleuteld of onbereikbaar, kun je het plan en de telefoonnummers niet openen. Bewaar een versleutelde kopie op een onafhankelijke plek én een actuele geprinte noodmap op een veilige fysieke locatie.
- **Afhankelijkheden (Tier 0/1) vergeten.** Een applicatieserver herstellen zonder werkende DNS, AD, juiste systeemtijd (NTP) of certificaten loopt direct vast.
- **Geen vervangers in de belboom opnemen.** Een calamiteit houdt geen rekening met vakanties of ziekte; elke sleutelrol heeft minimaal één aangewezen plaatsvervanger nodig.
- **Alleen focussen op failover en failback vergeten.** Zonder terugkeerplan blijft een organisatie wekenlang op een dure of onvolledige noodomgeving draaien.
- **Het DRP opstellen voor een audit en nooit testen.** Zonder periodieke tabletop- en technische restore-tests merk je verouderde runbooks, verlopen noodlicenties en te lange hersteltijden pas tijdens een echte ramp.

## Controle achteraf

1. Sluiten de RTO- en RPO-doelen in het DRP aantoonbaar aan op de BIA en het back-up- en replicatieontwerp?
2. Is er een onafhankelijke en offline toegankelijke kopie van het DRP, de belboom en break-glass-instructies beschikbaar?
3. Zijn alle kritieke systemen ingedeeld in duidelijke hersteltiers (Tier 0 t/m 3) en gekoppeld aan concrete runbooks?
4. Is in het afgelopen jaar minstens een tabletop-oefening en een technische hersteltest uitgevoerd en zijn de verbeterpunten opgevolgd?
