---
id: ontwerp-zero-downtime-patching-architectuur
title: Zero-downtime patching architectuur met clusters en load balancers
category: ontwerp
subcategory: Infrastructuurontwerp
description: Ontwerpprincipes en sjabloon voor het inrichten van drain-groepen, clusters en load balancers zodat beveiligingsupdates zonder dienstonderbreking worden uitgerold.
kind: reference
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, High Availability, Patchmanagement]
tags: [zero-downtime, patching, load-balancer, drain-groepen, clusters, rolling-update, health-check, beschikbaarheid]
wp: [P2-K1-W1, P2-K2-W1]
related: [ontwerp-patchstraat-testgroep-terugrolcriteria, patch-updatebeleid-ringen-ontwerpen, ontwerp-beheervensters-kalender-internationaal]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Kritieke applicaties en portalen kunnen vaak niet maandelijks offline voor besturingssysteem- en platformupdates. Een zero-downtime patching-architectuur maakt het mogelijk om nodes gefaseerd te patchen en te herstarten terwijl eindgebruikers zonder merkbare onderbreking blijven werken. Dit verlaagt de druk op nachtelijke onderhoudsvensters en versnelt het dichten van kritieke kwetsbaarheden.

## Ontwerpprincipes en afwegingen

Zero-downtime patching vereist dat geen enkele laag in de keten een Single Point of Failure (SPOF) vormt. De applicatielaag moet idealiter stateless zijn met gedeelde sessieopslag, en de load balancer moet via actieve health-checks verkeer gecontroleerd kunnen afbouwen (connection draining) voordat een server herstart. Bij databases en stateful clusters kies je voor een gecontroleerde failover naar een synchrone secundaire node.

| Componentlaag | Patchpatroon | Drain- en failovermechanisme | Minimaal vereiste redundantie |
| --- | --- | --- | --- |
| Web- en API-servers | Rolling update per drain-groep | Load balancer drain + HTTP health-check (`/healthz`) | N+1 (minimaal 2 nodes per zone) |
| Applicatieservers (stateful) | Sessie-drain naar gedeelde cache | Sticky session uitfaseren met grace period | N+1 + externe sessieopslag (bijv. Redis) |
| Relationele databases | Secundair eerst, daarna switchover | Synchrone replicatie (AG/Patroni) + geplande failover | Actief-passief of 3-node quorumcluster |
| Hypervisorhosts | Live-migratie per host | VM-evacuatie en onderhoudsmodus op cluster | N+1 hostcapaciteit (max. 70% benutting) |

## Aanpak en sjabloon

Verdeel elke serverlaag in minimaal twee gescheiden fout- en patchgroepen (Patchgroep A en Patchgroep B) die nooit tegelijk worden herstart. Koppel elke stap aan automatische gezondheidsmetingen: pas wanneer de gepatchte groep weer gezond is en verkeer verwerkt, start de volgende groep.

```text safe
Zero-downtime patching workflow (ontwerpsjabloon)
1. Pre-flight controle:
   - Controleer clusterquorum, replicatielag (< 1 sec) en beschikbare N+1 capaciteit
   - Verifieer dat recente back-up of snapshot geslaagd is
2. Groep A uit rotatie halen:
   - Zet health-check endpoint van Groep A op 'draining' (HTTP 503 op readiness probe)
   - Wacht drain-timeout af (standaard 60 tot 300 sec) tot actieve sessies afgerond zijn
3. Patchen en herstarten Groep A:
   - Installeer updates via patchtool en herstart nodes in Groep A
   - Voer smoke-test uit op lokale poort (applicatie, databaseconnectie, certificaat)
4. Groep A terug in rotatie:
   - Activeer readiness probe; verifieer 5 minuten stabiele foutmarge (< 0,1% 5xx)
5. Herhaal stap 2 t/m 4 voor Groep B (en bij databases: voer gecontroleerde switchover uit)
6. Stopcriterium:
   - Breek uitrol direct af als foutpercentage stijgt of failover langer duurt dan RTO-drempel
```

## Voorbeeld

Een Nederlandse zorginstelling met een 24/7 elektronisch cliëntendossier-portaal draait vier stateless webnodes achter twee load balancers en een 2-node SQL Always On cluster met file-share witness. Het patchproces draait overdag tijdens rustige uren met geautomatiseerde drain-groepen.

```text output
Omgeving: Zorgportaal Productie (24/7)
- Weblaag: WEB-01, WEB-02 (Groep A) | WEB-03, WEB-04 (Groep B)
- Load balancer drain-timeout: 120 seconden | Health-check interval: 5 seconden
- Databaselaag: SQL-01 (Primair), SQL-02 (Synchroon secundair)

Uitrolverloop maandelijkse beveiligingsupdate:
10:00 Pre-flight: Cluster gezond, replicatielag 0 ms, CPU-belasting weblaag 28%
10:02 Groep A (WEB-01/02) op drain -> 0 afgebroken sessies, verkeer volledig op Groep B
10:05 Patches en reboot Groep A voltooid -> smoke-test HTTP 200 OK
10:15 Groep A weer actief -> 5 min monitoring: 0,00% 5xx-fouten
10:20 Groep B (WEB-03/04) gepatcht en terug in rotatie (10:33 gereed)
10:35 SQL-02 gepatcht en herstart -> synchroon hersteld (10:48)
10:50 Geplande failover naar SQL-02 (onderbreking < 3 sec, opgevangen door retry-logica)
10:52 SQL-01 gepatcht en herstart -> proces voltooid om 11:08 met 0 gemelde verstoringen
```

## Veelvoorkomende fouten

- **Geen echte applicatie-health-check gebruiken**: alleen poort 443 controleren merkt niet op dat een achterliggende applicatiepool of databaseverbinding nog opstart, waardoor gebruikers foutmeldingen krijgen.
- **Lokale sessies op webservers bewaren**: zonder gedeelde sessieopslag worden ingelogde gebruikers tijdens het drainen alsnog uitgelogd of verliezen zij niet-opgeslagen formulieren.
- **Onvoldoende reservecapaciteit (geen N+1)**: als twee nodes samen al op 80 procent CPU draaien, raakt de overgebleven node tijdens het patchen van de andere node direct overbelast.
- **Alle nodes in één automatische patchring plaatsen**: een verkeerde planningsregel herstart alle clusterleden tegelijk en veroorzaakt alsnog volledige uitval.

## Controle achteraf

- Controleer of elke kritieke laag in minimaal twee gescheiden patchgroepen is ingedeeld en nooit tegelijk herstart.
- Verifieer met een gesimuleerde node-drain of actieve gebruikerssessies foutloos worden afgehandeld zonder HTTP 5xx-pieken.
- Test de database-switchover inclusief applicatie-retrygedrag tijdens een voorbereide proefrun in de acceptatieomgeving.
- Leg het automatische stopcriterium en de terugrolprocedure vast in het patchrunbook.
---
id: ontwerp-configuration-drift-remediation-beleid
title: Beleid voor configuratiedrift detectie en herstel ontwerpen
category: ontwerp
subcategory: Beheerprocessen
description: Ontwerpkader en beleidsmatrix om ongewenste configuratiedrift op servers, netwerkapparatuur en cloudomgevingen tijdig te detecteren en gecontroleerd te herstellen.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Automatisering, Configuratiebeheer]
tags: [configuration-drift, desired-state, iac, ansible, dsc, remediation, compliance, baseline]
wp: [P2-K1-W1, B1-K2-W2]
related: [configuratiebaseline-driftbeheer, ontwerp-server-hardening-baseline-cis-beheer, ontwerp-it-audit-interne-controleraamwerk]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Configuratiedrift ontstaat wanneer beheerders handmatige noodaanpassingen uitvoeren op servers, firewalls of cloudresources zonder deze vast te leggen in de centrale configuratiebron. Na verloop van tijd worden systemen onvoorspelbaar, falen automatische deployments en ontstaan beveiligingsgaten. Een expliciet driftbeleid bepaalt hoe afwijkingen worden gemeten, gerapporteerd en automatisch of handmatig hersteld.

## Ontwerpprincipes en afwegingen

De kern van driftbeheer is een enkelvoudige bron van waarheid (Single Source of Truth), zoals een Git-repository met Infrastructure as Code (Terraform, Ansible, PowerShell DSC of Intune-baselines). Niet elke afwijking mag echter blindelings automatisch worden teruggedraaid: op kritieke productiesystemen kan een automatische herstart of netwerkwijziging tijdens kantooruren een grotere verstoring veroorzaken dan de drift zelf. Daarom deel je configuratie-items in op risicoklasse en herstelmodus.

| Herstelmodus | Gedrag bij detectie | Geschikt voor | Risico bij verkeerd gebruik |
| --- | --- | --- | --- |
| Audit-only (Detect & Alert) | Rapporteert afwijking in dashboard en ITSM-ticket | Databases, core-firewalls, legacy-systemen | Drift stapelt zich op als tickets niet worden opgepakt |
| Auto-remediate (niet-destructief) | Herstelt instelling direct zonder herstart | Lokale admins, auditbeleid, NTP, agent-status, tags | Kan een tijdelijke noodoplossing van een beheerder overschrijven |
| Auto-remediate in onderhoudsvenster | Plant herstel in eerstvolgend goedgekeurd venster | TLS-ciphers, kernelparameters, IIS/Nginx-configuratie | Korte periode van non-compliance tot aan het venster |
| Immutable replace | Vervangt afwijkende instance door nieuw image | Stateless webnodes, containers, cloud-VMs | Dataverlies als lokale status niet extern is opgeslagen |

## Aanpak en sjabloon

Definier per systeemtype de gewenste configuratie (Desired State), de scanfrequentie en de escalatie naar wijzigingsbeheer. Maak onderscheid tussen legitieme noodwijzigingen (die binnen 48 uur in code moeten worden verwerkt) en ongeautoriseerde wijzigingen (die direct worden teruggedraaid en onderzocht).

```yaml
# Ontwerpsjabloon: Drift Remediation Policy
drift_policy:
  source_of_truth: "git://infra/baselines-prod"
  scan_intervals:
    security_controls: "15m"
    os_baseline: "4h"
    cloud_iac_plan: "24h"
  rules:
    - scope: "tier1-identity-and-security"
      controls: ["local-admin-group", "edr-agent", "firewall-profile", "audit-policy"]
      mode: "auto-remediate-immediate"
      notify_itsm: true
      severity: "high"
    - scope: "production-app-and-db"
      controls: ["service-config", "tls-settings", "routing-tables"]
      mode: "audit-only-with-ticket"
      sla_remediation_hours: 24
      require_change_record: true
    - scope: "stateless-cloud-workloads"
      controls: ["vm-sku", "nsg-rules", "storage-public-access"]
      mode: "auto-remediate-window"
      window: "daily-02:00-utc"
  exception_handling:
    max_temporary_waiver_days: 14
    approver_role: "Security Architect / Systeemeigenaar"
```

## Voorbeeld

Een Nederlandse gemeente beheert 140 Windows- en Linux-servers plus een Azure Landing Zone. Na een incident bleek een tijdelijk toegevoegd lokaal beheeraccount op drie applicatieservers maandenlang actief te zijn gebleven. Met het nieuwe driftbeleid worden beveiligingsinstellingen elke 15 minuten gecontroleerd en cloud-IaC-plannen dagelijks vergeleken.

```text output
Dagelijks Drift-rapport (Gemeente Infrastructuur - 07:00 CET)
- Totaal gecontroleerde CI's: 140 servers, 68 Azure-resources
- Compliance-score: 97,6% (drempelwaarde >= 95%)

Gedetecteerde afwijkingen afgelopen 24 uur:
1. [AUTO-HERSTELD] APP-ZAAK-02: Gebruiker 'beheer_temp' uit lokale Administrators verwijderd
   -> Actie: Automatisch teruggedraaid door DSC binnen 15 min | Incident INC-4821 aangemaakt
2. [TICKET OPEN]   DB-BURGER-01: Max-memory instelling week af na nachtelijk incident
   -> Actie: Audit-only | Wijziging CHG-1904 aangemaakt om waarde binnen 24 uur in Git te borgen
3. [GEPLAND]       AZ-RG-PORTAAL: Storage account mist verplichte kostencodetag
   -> Actie: Automatisch herstel ingepland in onderhoudsvenster 02:00 UTC
```

## Veelvoorkomende fouten

- **Auto-remediation inschakelen op ongeteste baselines**: een foutieve regel kan in één keer honderden servers onbereikbaar maken door bijvoorbeeld een verkeerde firewallregel toe te passen.
- **Handmatige noodwijzigingen niet terugkoppelen naar Git**: de automatisering draait een noodoplossing midden in een storing terug, waardoor het incident opnieuw optreedt (flapping).
- **Alleen rapporteren zonder eigenaar of SLA**: een driftdashboard met honderden rode meldingen zonder ticketkoppeling wordt binnen enkele weken genegeerd.
- **Geen uitzonderingsproces inrichten**: beheerders schakelen de drift-agent lokaal uit wanneer een specifieke applicatie legitiem afwijkt van de standaard.

## Controle achteraf

- Verifieer dat voor elk configuratie-item een duidelijke bron van waarheid en herstelmodus (audit, direct herstel of venster) is vastgelegd.
- Controleer of kritieke driftmeldingen automatisch een ticket met eigenaar en SLA aanmaken in het ITSM-systeem.
- Test met een gecontroleerde afwijking op een acceptatieserver of detectie, rapportage en herstel binnen de afgesproken tijd werken.
- Evalueer maandelijks de lijst met tijdelijke uitzonderingen en verwijder verlopen vrijstellingen.
---
id: ontwerp-server-hardening-baseline-cis-beheer
title: CIS Benchmarks vertalen naar beheerbare server-baselines
category: ontwerp
subcategory: Securityarchitectuur
description: Ontwerpmethode om CIS Benchmarks te vertalen naar gelaagde, beheerbare server-baselines met gedocumenteerde afwijkingen en periodieke herbeoordeling.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Security, Linux, Windows Server]
tags: [cis-benchmark, hardening, server-baseline, afwijkingen, waiver, compliance, gpo, ansible]
wp: [P2-K1-W1, P2-K2-W1]
related: [ontwerp-configuration-drift-remediation-beleid, configuratiebaseline-driftbeheer, ontwerp-audit-readiness-bewijsstukken-dossier]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

CIS Benchmarks bieden uitgebreide richtlijnen voor het verharden van Windows- en Linux-servers, maar een blinde 100%-toepassing breekt in de praktijk vaak applicaties, monitoring of beheertools. Door CIS-aanbevelingen te vertalen naar een eigen, gelaagde server-baseline met een formeel afwijkingsregister ontstaat een hoog beveiligingsniveau dat duurzaam beheerbaar en aantoonbaar compliant blijft.

## Ontwerpprincipes en afwegingen

Een effectieve hardening-baseline bestaat uit modulaire lagen in plaats van één monolithisch beleid. Zo blijft de basis gelijk voor alle servers, terwijl rol-specifieke eisen (zoals domeincontrollers, webservers of databases) gericht worden toegevoegd. Maak daarnaast expliciet onderscheid tussen CIS Level 1 (praktische basisbeveiliging zonder grote functionele impact) en CIS Level 2 (strenge dieptebeveiliging voor hoog-risicosystemen).

| Baseline-laag | CIS-niveau | Toepassingsgebied | Voorbeelden van maatregelen |
| --- | --- | --- | --- |
| Laag 0: Kernbaseline | CIS Level 1 (verplicht) | Alle servers (Windows & Linux) | SMBv1/TLS 1.0 uit, wachtwoordbeleid, firewall aan, minimale auditlogging |
| Laag 1: Rolbaseline | CIS Level 1 + rolregels | Web, database, file, AD | IIS/Nginx headers, SSH-sleutelbeperking, SQL-poortbeperking |
| Laag 2: Hoog-risico | CIS Level 2 (selectief) | DMZ, IAM, jump-hosts, Tier-0 | AppLocker/SELinux enforcing, Credential Guard, strikte kernelparameters |
| Laag 3: Afwijkingslaag | Gedocumenteerde uitzondering | Specifieke applicatieservers | Tijdelijke uitzondering met compenserende maatregel en einddatum |

## Aanpak en sjabloon

Selecteer eerst de exacte CIS-benchmarkversie per besturingssysteem. Classificeer elke controle als `Toepassen`, `Aanpassen` of `Afwijken` en leg de uitkomst vast in versiebeheer. Voer elke nieuwe baseline eerst uit in auditmodus op een testgroep voordat handhaving (enforcement) op productie wordt geactiveerd.

```text safe
Sjabloon: CIS Hardening Baseline & Afwijkingsregister
1. Baseline-identificatie:
   - Naam: BASELINE-WIN2022-MS-L1 / BASELINE-RHEL9-SRV-L1
   - Bron: CIS Benchmark vX.Y | Versie intern: 2.1 | Eigenaar: Platformteam
2. Uitrolfasering:
   - Fase 1 (Week 1): Audit-scan op Acceptatie -> inventariseer foutmeldingen
   - Fase 2 (Week 2): Enforcement op Pilot-ring -> functionele regressietest
   - Fase 3 (Week 3): Gefaseerde uitrol Productie via GPO / Ansible
3. Sjabloon voor elke gedocumenteerde afwijking (Waiver):
   - CIS-ID        : bijv. 2.3.11.4 (NTLM beperken)
   - Systeemgroep  : Applicatieservers ERP-koppeling
   - Reden         : Legacy-printerservice ondersteunt alleen NTLMv2
   - Risiconiveau  : Gemiddeld
   - Compenserend  : Firewall beperkt poort 445 tot enkel print-VLAN; logging verhoogd
   - Goedgekeurd   : CISO + Applicatie-eigenaar | Vervaldatum: +6 maanden
```

## Voorbeeld

Een middelgrote onderwijsinstelling ontwerpt een uniforme Linux-baseline op basis van CIS Level 1 voor 60 Ubuntu-servers die studentenportalen en onderzoeksapplicaties draaien. Via Ansible wordt de baseline uitgerold en maandelijks gescand.

```text output
Baseline-overzicht: BASELINE-UBUNTU24-L1 (Versie 1.4)
- Totaal CIS Level 1 controles : 184
- Direct overgenomen           : 169 (91,8%)
- Aangepast aan omgeving       : 11  (bijv. eigen interne NTP- en syslog-servers)
- Gedocumenteerde afwijkingen  : 4   (met goedgekeurde waiver)

Voorbeeld vastgelegde afwijking:
- CIS 5.2.15 (SSH AllowTcpForwarding = no)
  -> Afwijking voor 4 beheer-bastions (jump-hosts) gebruikt voor beveiligde DB-tunnels
  -> Compenserende maatregel: MFA op SSH, sessie-opname actief, alleen vanaf beheer-VLAN
  -> Reviewdatum: 1 oktober (halfjaarlijkse herbeoordeling verplicht)

Resultaat compliance-scan na uitrol:
- Gemiddelde score vloot: 96,2% (100% compliant ten opzichte van goedgekeurde interne baseline)
```

## Veelvoorkomende fouten

- **Een CIS-script ongetest op productie uitvoeren**: strenge instellingen rond SSH, WinRM, Kerberos of bestandsrechten kunnen beheertoegang en applicaties direct blokkeren.
- **Afwijkingen mondeling of in losse e-mails goedkeuren**: tijdens een audit of overdracht is niet meer aantoonbaar waarom een controle uitstaat en welk risico is geaccepteerd.
- **Baselines nooit bijwerken na OS-updates**: nieuwe besturingssysteemversies en CIS-releases introduceren nieuwe controles en verouderde registersleutels.
- **Geen onderscheid maken tussen serverrollen**: dezelfde strenge DMZ-regels opleggen aan interne applicatieservers leidt tot onnodig veel uitzonderingen en beheerlast.

## Controle achteraf

- Controleer of de interne baseline herleidbaar is naar een specifieke CIS-benchmarkversie en onder versiebeheer staat.
- Verifieer dat elke afwijking een onderbouwing, compenserende maatregel, goedkeurder en einddatum heeft.
- Bevestig dat een geautomatiseerde compliance-scan (zoals OpenSCAP, Lynis of Microsoft Defender/Intune) periodiek meet tegen de goedgekeurde baseline.
- Plan een halfjaarlijkse review in om verlopen waivers te sluiten en de baseline te actualiseren.
---
id: ontwerp-backup-strategie-endpoints-servers-cloud
title: Integrale back-upmatrix voor endpoints, servers en cloud ontwerpen
category: ontwerp
subcategory: Continuiteit
description: Ontwerpkader en back-upmatrix om RPO, RTO, retentie en immutability consistent in te richten over endpoints, on-premises servers, databases en cloudworkloads.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Continuiteit, Cloud, Storage]
tags: [backup-strategie, backup-matrix, rpo, rto, retentie, immutability, saas-backup, ransomware]
wp: [P2-K1-W1, P2-K2-W1]
related: [ontwerp-back-up-3-2-1-1-0-regel-toepassen, ontwerp-it-audit-interne-controleraamwerk, ontwerp-hardware-garantie-spare-parts-beleid]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

In veel organisaties zijn back-ups historisch gegroeid per eiland: on-premises servers hebben een eigen back-uptool, databases vertrouwen op lokale dumps, en SaaS-data of laptops worden nauwelijks geback-upt. Een integrale back-upmatrix brengt alle workloads samen in één ontwerp op basis van bedrijfskritikaliteit, zodat dataverlies, ransomware en menselijke fouten voorspelbaar binnen de gewenste RPO en RTO worden hersteld.

## Ontwerpprincipes en afwegingen

Ontwerp back-ups altijd vanuit herstelbehoefte (RPO en RTO) en dreigingsmodel (inclusief ransomware en gecompromitteerde beheeraccounts). Hanteer de 3-2-1-1-0 regel: drie kopieën, op twee verschillende media, waarvan één offsite, één immutable of air-gapped, en nul herstelfouten bij periodieke testen. Vergeet niet dat SaaS-leveranciers (zoals Microsoft 365 of Google Workspace) volgens het Shared Responsibility Model wel de beschikbaarheid van het platform borgen, maar niet beschermen tegen langdurige verwijdering of kwaadwillige versleuteling van klantdata.

| Workloadcategorie | Typische RPO | Typische RTO | Back-upmethode | Immutability en isolatie |
| --- | --- | --- | --- | --- |
| Endpoints (laptops/werkplekken) | 1 dag | 4 uur | Cloud-sync (OneDrive/Known Folder Move) + MDM-profiel | Versiebeheer + prullenbakretentie; geen lokale serverdata |
| On-premises VMs & fileservers | 4 tot 24 uur | 2 tot 8 uur | Image-based back-up (incremental forever) | Hardened repository / Object Lock (min. 30 dagen) |
| Kritieke databases (SQL/PostgreSQL) | 15 minuten | 1 tot 2 uur | Volledige back-up + transactielog-back-up (PITR) | Offsite kopie met gescheiden IAM-beheeraccount |
| SaaS & Cloud (M365, PaaS, IaC) | 8 tot 24 uur | 4 tot 24 uur | Externe cloud-to-cloud back-up + IaC-export | Gescheiden tenant/cloudprovider met Object Lock |

## Aanpak en sjabloon

Classificeer eerst alle systemen in Gold, Silver en Bronze op basis van de Business Impact Analysis (BIA). Koppel aan elke klasse vaste parameters voor frequentie, retentie (GFS: dagelijks, wekelijks, maandelijks, jaarlijks), opslaglocatie en hersteltestfrequentie. Scheid het beheer van de back-upomgeving strikt van het productie-Active Directory of Entra ID.

```text safe
Integrale Back-upmatrix (ontwerpsjabloon per klasse)
Klasse GOLD (Kritieke databases, ERP, IAM):
- RPO / RTO      : 15 min / 2 uur
- Schema         : Log-backup elke 15 min, VM-snapshot elke 4 uur, dagelijks offsite
- Retentie (GFS) : 30 dagen dagelijks, 12 weken wekelijks, 12 maanden maandelijks
- Bescherming    : Immutable opslag (30 dagen Object Lock), gescheiden beheer + MFA
- Hersteltest    : Maandelijks geautomatiseerd + halfjaarlijks volledige DR-proef

Klasse SILVER (Standaard applicatieservers, fileservers, M365):
- RPO / RTO      : 24 uur / 8 uur
- Schema         : Dagelijks incrementeel + wekelijkse synthetische full
- Retentie (GFS) : 30 dagen dagelijks, 8 weken wekelijks, 12 maanden maandelijks
- Bescherming    : Offsite immutable kopie in andere regio/datacentrum
- Hersteltest    : Kwartaal-steekproef op herstel van bestanden en mailboxen

Klasse BRONZE (Test/Acceptatie, tijdelijke servers, endpoints):
- RPO / RTO      : 24 tot 72 uur / 24 uur (of herinstallatie via IaC/Intune)
- Schema         : Configuratie in Git + gebruikersdata via cloud-sync
- Hersteltest    : Jaarlijkse verificatie van rebuild-procedure
```

## Voorbeeld

Een Nederlandse MKB-productiebedrijf met 180 medewerkers draait een ERP-database on-premises, gebruikt Microsoft 365 voor mail en SharePoint en heeft 180 laptops in beheer via Intune. De back-upstrategie wordt samengebracht in één matrix met gescheiden beheer.

```text output
Overzicht Back-uparchitectuur (MKB Productiebedrijf)
1. Endpoints (180 laptops):
   - Beleid: Known Folder Move naar OneDrive; lokale mappen uitgesloten van herstelgarantie
   - Vervanging bij defect: Autopilot-herinstallatie binnen 2 uur
2. On-premises VM's & ERP-SQL (22 servers):
   - Lokaal: Hardened Linux Repository (XFS immutability: 14 dagen)
   - Offsite: S3-compatibele Object Storage in NL-regio (Object Lock: 35 dagen)
   - ERP SQL-logs: elke 15 min geback-upt voor Point-in-Time Recovery
3. Microsoft 365 (Exchange, SharePoint, Teams, Entra ID-config):
   - Externe cloud-to-cloud back-up bij onafhankelijke aanbieder (retentie 1 jaar)
4. Identiteitsscheiding:
   - Back-upserver geen lid van AD-domein; toegang alleen via dedicated beheer-VLAN + MFA
```

## Veelvoorkomende fouten

- **Back-upservers lid maken van het productiedomein**: bij een ransomware-aanval met domeinbeheerrechten worden ook de back-ups en opslagrepositories direct gewist.
- **Geen back-up maken van SaaS-data en identiteitsconfiguratie**: standaard prullenbakken en retentiebeleid beschermen niet tegen langdurige verwijdering of een gekaapte tenantbeheerder.
- **Alleen op een groen vinkje in de back-upconsole vertrouwen**: een geslaagde back-upjob bewijst niet dat een database consistent opstart of dat de daadwerkelijke hersteltijd binnen de RTO blijft.
- **Vergeten dat back-ups ook persoonsgegevens bevatten**: onbeperkte retentie van 10 jaar zonder grondslag botst met AVG-bewaartermijnen en verhoogt opslagkosten onnodig.

## Controle achteraf

- Controleer of elke workloadcategorie (endpoints, servers, databases, SaaS en IaC) expliciet in de back-upmatrix is opgenomen.
- Verifieer dat de immutable kopie niet door een reguliere infrastructuur- of cloudbeheerder kan worden verwijderd of verkort.
- Controleer de uitkomst van de meest recente hersteltest en vergelijk de gemeten hersteltijd met de afgesproken RTO.
- Bevestig dat de retentietermijnen zijn afgestemd op zowel wettelijke bewaarplichten als AVG-beperkingen.
---
id: ontwerp-logging-architectuur-tijdzones-formaten
title: Standaard logformaat, logniveaus en correlatie-ID's ontwerpen
category: ontwerp
subcategory: Architectuur
description: Ontwerprichtlijnen voor gestandaardiseerde logformaten (JSON, CEF, Syslog), eenduidige logniveaus, UTC-tijdstempels en correlatie-ID's over alle systemen.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Monitoring, Security, Observability]
tags: [logging, json, cef, syslog, correlatie-id, utc, siem, logniveaus]
wp: [P2-K1-W1, B1-K2-W2]
related: [ontwerp-logging-correlatie-tijdsynchronisatie-utc, ontwerp-servicemanagement-tooling-cmdb-integratie, ontwerp-it-audit-interne-controleraamwerk]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer applicaties, firewalls, servers en cloudservices allemaal een eigen logformaat en lokale tijdzone gebruiken, kost incidentonderzoek onnodig veel tijd en werken SIEM-detectieregels onbetrouwbaar. Een standaard logging-architectuur definieert uniforme formaten, tijdnotaties, logniveaus en correlatie-ID's zodat meldingen over de hele keten direct doorzoekbaar en koppelbaar zijn.

## Ontwerpprincipes en afwegingen

Kies voor gestructureerde logging (bij voorkeur JSON volgens een vast schema zoals Elastic Common Schema of OpenTelemetry) voor alle eigen applicaties en moderne diensten. Gebruik voor netwerkapparatuur en beveiligingstoepassingen gestandaardiseerde protocollen zoals RFC 5424 Syslog of CEF (Common Event Format). Leg altijd tijdstempels vast in UTC (ISO-8601 met milliseconden) om verwarring rond zomer- en wintertijd of internationale locaties uit te sluiten.

| Logformaat | Sterke punten | Aandachtspunten | Primaire toepassing |
| --- | --- | --- | --- |
| Gestructureerde JSON | Makkelijk te parsen, rijke velden, schemavalidatie | Groter datavolume bij onnodige debug-velden | Webapplicaties, API's, microservices, cloud-functies |
| RFC 5424 Syslog | Breed ondersteund, bevat versie, UTC-tijd en structured data | Oudere apparatuur stuurt soms nog RFC 3164 zonder jaartal | Linux-servers, switches, routers, storage |
| CEF / LEEF | Gestandaardiseerde security-velden (src, dst, act) | Minder flexibel voor diepe applicatiedata | Firewalls, IDS/IPS, proxy's, WAF |
| Windows Event Log (EVTX/XML) | Rijk ecosysteem aan Event ID's voor AD en OS | Vereist forwarder (WEF/Agent) naar JSON/SIEM | Domeincontrollers, Windows-servers, werkplekken |

## Aanpak en sjabloon

Leg in de logstandaard verplicht vast welke velden elk logevent moet bevatten, hoe logniveaus worden gebruikt (`ERROR`, `WARN`, `INFO`, `DEBUG`) en hoe een `correlation_id` (of `trace_id`) via HTTP-headers (zoals `traceparent` of `X-Correlation-ID`) door de hele keten wordt doorgegeven. Stel tegelijk strenge regels op om persoonsgegevens, wachtwoorden en sessietokens uit logs te weren.

```json
{
  "timestamp": "2026-11-14T09:42:18.412Z",
  "log.level": "ERROR",
  "service.name": "facturatie-api",
  "service.environment": "production",
  "host.name": "app-fact-02.intern.local",
  "trace.id": "4bf92f3577b34da6a3ce929d0e0e4736",
  "event.action": "invoice.export",
  "event.outcome": "failure",
  "user.id": "emp-10482",
  "source.ip": "10.24.12.55",
  "error.code": "DB_CONN_TIMEOUT",
  "message": "Databaseverbinding verlopen na 5000 ms bij exporteren factuurbatch"
}
```

## Voorbeeld

Een Nederlandse zorgverzekeraar met een hybride omgeving (on-premises firewalls, Kubernetes-clusters en Azure-diensten) harmoniseert zijn logging richting een centraal SIEM- en observability-platform. Alle componenten schakelen over op UTC en een verplicht basisschema.

```text output
Standaard Logbeleid (Zorgverzekeraar Platform)
- Tijdzone opslag & transport : Altijd UTC (ISO-8601); weergave in UI naar CET/CEST
- Productie logniveau         : Standaard INFO; DEBUG alleen tijdelijk (< 2 uur) via feature flag
- Correlatieketen             : API Gateway genereert W3C traceparent -> doorgegeven aan alle backend-calls
- PII-filtering               : BSN, IBAN, wachtwoorden en Authorization-headers gemaskeerd op collector-laag

Effect tijdens incidentonderzoek (trage declaratie-afhandeling):
- Voor standaardisatie: 3,5 uur handmatig zoeken in losse tekstlogs met 1 uur tijdsverschil (CET vs UTC)
- Na standaardisatie  : 1 zoekopdracht op trace.id toont binnen 2 minuten exacte vertraging tussen
                        WAF (12 ms) -> API Gateway (18 ms) -> Declaratie-API (4820 ms timeout op DB-02)
```

## Veelvoorkomende fouten

- **Lokale tijdzone in logregels opslaan**: tijdens de overgang naar zomer- of wintertijd ontstaan dubbele of ontbrekende tijdstempels, waardoor tijdlijnen in een SIEM onbetrouwbaar worden.
- **DEBUG-logging permanent aan laten in productie**: dit vult schijven en SIEM-licenties razendsnel, vertraagt applicaties en lekt vaak gevoelige payload-gegevens.
- **Gevoelige data ongefilterd wegschrijven**: wachtwoorden, sessiecookies of burgerservicenummers in plain-text logs creëren een ernstig datalekrisico voor iedereen met leesrechten op het logplatform.
- **Vrije tekst zonder vaste velden loggen**: elke wijziging in een foutmelding breekt reguliere expressies in parsers en laat SIEM-alerts ongemerkt falen.

## Controle achteraf

- Controleer of alle systemen via NTP gesynchroniseerd zijn en tijdstempels consequent in UTC met tijdzone-aanduiding (`Z`) versturen.
- Verifieer met een proefverzoek of het correlatie-ID zichtbaar blijft van reverse proxy tot backend-applicatie en database-auditlog.
- Test de ingest-pipeline op filtering van gevoelige velden (zoals wachtwoorden en identiteitsnummers) voordat data wordt opgeslagen.
- Bevestig dat logretentie en opslagkosten per logcategorie (security vs. applicatie-debug) zijn afgestemd op beleid en budget.
---
id: ontwerp-servicemanagement-tooling-cmdb-integratie
title: ITSM-tooling integreren met monitoring, CMDB, HR en IAM
category: ontwerp
subcategory: Beheerprocessen
description: Integratie-architectuur voor het koppelen van een ITSM-platform (zoals TOPdesk of ServiceNow) aan monitoring, CMDB, HR-systemen en identiteitsbeheer.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, ITSM, CMDB, IAM]
tags: [itsm, topdesk, servicenow, cmdb, monitoring, hr-koppeling, iam, automatisering]
wp: [P2-K1-W1, B1-K2-W1]
related: [cmdb-ci-attributen-relaties-datakwaliteit, ontwerp-configuration-drift-remediation-beleid, ontwerp-logging-architectuur-tijdzones-formaten]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een ITSM-platform dat losstaat van de rest van het IT-landschap leidt tot handmatig overtypen, verouderde registraties en trage incidentafhandeling. Door ITSM gericht te integreren met HR, IAM, monitoring en de CMDB ontstaan geautomatiseerde ketens voor in- en uitdiensttreding, directe incidentcreatie bij storingen en actuele impactanalyses bij wijzigingen.

## Ontwerpprincipes en afwegingen

Het belangrijkste principe bij ITSM-integraties is eigenaarschap per attribuut (System of Record): elk gegeven heeft precies één bron waar het wordt gewijzigd. HR is de bron voor persoons- en dienstverbandgegevens, discovery/MDM is de bron voor technische kenmerken van apparaten, en ITSM/CMDB voegt organisatorische context toe (eigenaar, SLA, bedrijfskritikaliteit). Voorkom bidirectionele synchronisaties op hetzelfde veld, omdat dit tot conflicten en dataverlies leidt.

| Gekoppeld systeem | Richting & rol | Primaire integratie-use-case | Voorkom deze valkuil |
| --- | --- | --- | --- |
| HR-systeem (bijv. AFAS/Workday) | HR -> IAM & ITSM | Automatische onboarding, functiewijziging en offboarding | Handmatige persoonsaanmaak in ITSM toestaan |
| IAM (Entra ID / AD) | IAM <-> ITSM | SSO-inlog, geautomatiseerde rechtenaanvragen na goedkeuring | Rechten toekennen zonder gekoppeld wijzigings- of aanvraagnummer |
| Monitoring (Zabbix / Azure Monitor) | Monitoring -> ITSM | Automatisch incident aanmaken en sluiten bij herstel | Alert-stormen zonder deduplicatie of onderhoudsonderdrukking |
| Discovery / MDM (Intune / Lansweeper) | Discovery -> CMDB | Actuele CI-attributen (OS, serienummer, gebruiker, patchstatus) | Miljoenen vluchtige cloud-events of tijdelijke containers in CMDB laden |

## Aanpak en sjabloon

Teken vooraf het datastroommodel en leg per koppeling vast: bronsysteem, unieke sleutel (zoals personeelsnummer of serienummer), synchronisatiefrequentie, foutafhandeling en terugvalscenario. Gebruik bij voorkeur webhooks of REST API's met een integratielaag (iPaaS of message queue) zodat een tijdelijke storing in één tool geen dataverlies veroorzaakt.

```text safe
ITSM-integratiearchitectuur (ontwerpsjabloon)
1. Koppeling HR -> IAM -> ITSM (Joiner/Mover/Leaver):
   - Unieke sleutel : Personeelsnummer (immutable)
   - Trigger        : Nieuw contract (T-14 dagen) -> ITSM maakt onboarding-set aan
   - Uitdienst      : Einddatum bereikt -> IAM blokkeert account -> ITSM maakt innametaak laptop
2. Koppeling Discovery/MDM -> CMDB:
   - Unieke sleutel : Serienummer / Cloud Resource ID
   - Regel          : Discovery overschrijft alleen technische velden (OS, IP, CPU, last_seen)
   - CMDB-eigendom  : Systeemeigenaar, kostenplaats, kritikaliteit en relaties blijven in CMDB
3. Koppeling Monitoring -> ITSM (Event Management):
   - Deduplicatie   : Zelfde CI + zelfde alert-key update bestaand incident i.p.v. nieuw ticket
   - Onderdrukking  : CI met actief goedgekeurd wijzigingsvenster onderdrukt automatische incidenten
   - Auto-resolve   : Herstelmelding zet incident op 'Opgelost' (of wacht 15 min tegen flapping)
```

## Voorbeeld

Een Nederlandse onderwijsinstelling met 900 medewerkers koppelt TOPdesk aan AFAS (HR), Microsoft Entra ID/Intune en Zabbix-monitoring. Hierdoor daalt de doorlooptijd van een nieuwe medewerker van vijf werkdagen naar een geautomatiseerde workflow zonder handmatige e-mails.

```text output
Integratieketen in productie (Onderwijsinstelling)
1. Onboarding docent (AFAS -> Entra ID -> TOPdesk):
   - T-14 dagen: AFAS exporteert nieuw dienstverband -> Entra ID maakt account + basisgroepen
   - T-14 dagen: TOPdesk opent standaardwijziging met subtaken: Laptop uitgeven (ICT) & Pas aanmaken (Facilitair)
   - T-0 dagen : Intune koppelt serienummer aan gebruiker -> CMDB-relatie automatisch bijgewerkt
2. Storingsketen (Zabbix -> TOPdesk):
   - Alert: 'SQL-01 schijfruimte < 5%' -> deduplicatie op host+trigger -> 1 P2-incident aangemaakt
   - CMDB verrijkt ticket direct met: Dienst 'Studentenportaal', Eigenaar 'Team Platform', SLA '4 uur'
   - Na opruimen schijf: Zabbix stuurt OK-event -> na 10 min stabiel wordt incident automatisch gemeld als hersteld
```

## Veelvoorkomende fouten

- **Monitoring direct en ongefilterd tickets laten aanmaken**: een kortstondige netwerkstoring genereert honderden losse incidenten en maakt de servicedesk onwerkbaar.
- **Geen unieke sleutel afspreken tussen systemen**: koppelen op voor- en achternaam of hostname breekt zodra iemand trouwt of een server hernoemd wordt.
- **De CMDB overladen met onbeheerbare detaildata**: elk tijdelijk proces of vluchtige container opnemen vervuilt de database en vertraagt impactanalyses.
- **Geen foutmonitoring op de koppelingen zelf inrichten**: als de nachtelijke HR-import stilvalt, blijven accounts van uitdienstgetreden medewerkers ongemerkt actief.

## Controle achteraf

- Controleer of voor elk gedeeld veld in een datamatrix exact één bronsysteem (System of Record) is vastgelegd.
- Test de event-deduplicatie en onderhoudsonderdrukking door een geplande teststoring te simuleren tijdens een actief wijzigingsvenster.
- Verifieer dat mislukte API-calls of synchronisatiejobs automatisch een melding sturen naar het beheerteam.
- Controleer na 30 dagen de datakwaliteit van de CMDB op dubbele CI's en weesrecords.
---
id: ontwerp-hardware-garantie-spare-parts-beleid
title: Hardware-supportniveaus en lokale cold-spare strategie ontwerpen
category: ontwerp
subcategory: Continuiteit
description: Ontwerpkader en rekenmodel voor het kiezen tussen fabrikantgarantie (NBD, 4-uur 24x7) en lokale cold-spare voorraad voor bedrijfskritieke hardware.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Continuiteit, Hardware]
tags: [hardware-garantie, nbd, 4-uur-sla, cold-spare, rto, lifecycle, voorraadbeheer, continuiteit]
wp: [P2-K1-W1, P2-K2-W1]
related: [it-platform-lifecycle-eol, ontwerp-backup-strategie-endpoints-servers-cloud, ontwerp-zero-downtime-patching-architectuur]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een defecte netwerkswitch, voeding of hypervisorhost kan een complete vestiging of productieomgeving stilleggen als vervangende onderdelen te laat arriveren. Met een doordacht hardware-garantie- en spare-partsbeleid stem je supportcontracten (zoals Next Business Day of 4-uur 24x7) en lokale reserveonderdelen af op de gewenste RTO en de aanwezige redundantie, zonder onnodig hoge onderhoudskosten te betalen.

## Ontwerpprincipes en afwegingen

Kijk bij het bepalen van het supportniveau altijd naar twee factoren samen: de bedrijfs-RTO en de architecturale redundantie. Een enkele firewall zonder failover heeft bij een RTO van 2 uur niets aan een Next Business Day (NBD) contract, terwijl een 4-node hypervisorcluster met N+1 capaciteit prima met NBD afkan zolang een enkel defect geen directe uitval veroorzaakt. Voor gestandaardiseerde, relatief goedkope componenten zoals access-switches, SFP-modules en schijven is een eigen lokale cold-spare vaak goedkoper én sneller dan dure 24x7 4-uurs contracten op elk individueel apparaat.

| Supportmodel | Typische hersteltijd | Kostenprofiel | Meest geschikt voor |
| --- | --- | --- | --- |
| Basisgarantie / Carry-in | 3 tot 10 werkdagen | Laag | Niet-kritieke randapparatuur, vervangbare werkplekken |
| Next Business Day (NBD) on-site | Volgende werkdag | Gemiddeld | Redundante servers (N+1 clusters), redundante core-switches |
| 4-uur 24x7 on-site (Mission Critical) | Binnen 4 uur geleverd/geplaatst | Hoog | Kritieke storage-arrays, enkelvoudige core-componenten, 24/7 zorg/industrie |
| Lokale Cold-Spare (+ NBD aanvulling) | 15 tot 60 minuten (eigen beheer) | Eenmalige aanschaf | Gestandaardiseerde access-switches, firewalls, SFP's, voedingen, HDD/SSD |

## Aanpak en sjabloon

Standaardiseer eerst de hardwaretypes per laag zodat één reserve-eenheid meerdere productiesystemen kan afdekken. Bereken vervolgens per systeemgroep of een 4-uur 24x7 contract over 5 jaar voordeliger is dan een NBD-contract aangevuld met één of twee lokale cold-spares. Neem ook de tijd voor configuratieherstel, firmware-gelijkheid en verzendtijd naar nevenvestigingen mee in de totale hersteltijd.

```text safe
Beslis- en beheersjabloon: Hardware Support & Cold-Spare
1. Classificatie per hardwaregroep:
   - Is component redundant (N+1 of 2N)?
     -> Ja: kies standaard NBD on-site (tenzij uitval 2e component onacceptabel risico geeft)
     -> Nee: kies 4-uur 24x7 OF lokale cold-spare met max. 60 min vervangtijd
2. Dimensionering lokale cold-spare voorraad:
   - Standaard regel: 1 cold-spare per 10 tot 20 identieke productie-eenheden (minimaal 1 per regio)
   - Kritieke onderdelen op plank: SFP+ transceivers (2x per type), patchkabels, 1x voeding, 2x schijven
3. Beheerregels voor cold-spares:
   - Firmware elk half jaar gelijk trekken met productie-baseline
   - Configuratieback-ups automatisch en offline beschikbaar op beheerstation
   - Vervangende eenheid na inzet binnen 5 werkdagen aanvullen via RMA/NBD
   - Contracteinddatum en End-of-Support (EoS) registreren in CMDB met melding 12 maanden vooraf
```

## Voorbeeld

Een Nederlandse MKB-logistiekorganisatie met een 24/7 distributiecentrum en 28 identieke access-switches (voor scanners en laadperrons), 2 core-switches in stack, 1 SAN-storagearray met dubbele controllers en 3 hypervisorhosts ontwerpt een kostenefficiënt garantiebeleid voor 5 jaar.

```text output
Hardware Support- en Spare-matrix (Logistiek 24/7)
1. SAN Storage-array (centraal, dubbele controllers):
   - Contract : 4-uur 24x7 on-site + Keep Your Hard Drive (vanwege dataclassificatie)
   - Reden    : Kritieke centrale laag; specialistische onderdelen niet zinvol als eigen voorraad
2. 3x Hypervisorhosts (N+1 cluster, piekbelasting 55%):
   - Contract : NBD on-site (5 jaar)
   - Reden    : Uitval van 1 host wordt direct opgevangen door overige 2 hosts
3. 28x Access-switches (identiek model, niet redundant per laadperron):
   - Contract : Basis/NBD RMA + 2 lokale cold-spares op voorraad in serverruimte
   - Besparing: EUR 18.400 goedkoper over 5 jaar dan 28x 4-uur 24x7 contracten
   - Hersteltijd: < 30 min door vooraf geteste firmware en actuele config-back-up in Git
4. 2x Firewalls (HA actief-passief):
   - Contract : NBD Advance Replacement (vervanging defecte unit terwijl secundaire doordraait)
```

## Veelvoorkomende fouten

- **Een cold-spare jarenlang ongeopend in een doos laten liggen**: bij een echte storing blijkt de firmware sterk verouderd, de licentie niet overdraagbaar of de unit DOA (Dead on Arrival).
- **4-uur response verwarren met 4-uur herstel**: veel 4-uurscontracten garanderen alleen de levering van het onderdeel of aankomst van een monteur, niet dat de dienst binnen 4 uur weer online is.
- **Vergeten dat schijven bij RMA worden meegenomen**: zonder een *Keep Your Hard Drive* (KYHD) clausule verlaten defecte schijven met gevoelige bedrijfsdata het pand.
- **Te veel verschillende hardwaremodellen inkopen**: zonder standaardisatie heb je voor elk afwijkend type een aparte reserve-eenheid nodig, waardoor een cold-spare strategie onbetaalbaar wordt.

## Controle achteraf

- Controleer in de CMDB of alle bedrijfskritieke hardware een geldig supportcontract, serienummer en End-of-Support-datum heeft.
- Verifieer of lokale cold-spares fysiek gelabeld zijn, op de juiste firmware draaien en jaarlijks kort zijn getest op werking.
- Bevestig dat de overdracht van licenties en configuratieherstel voor reserve-firewalls en switches is gedocumenteerd en getest.
- Controleer of *Keep Your Hard Drive* is opgenomen in de contracten voor opslagsystemen met vertrouwelijke data.
---
id: ontwerp-legacy-isolatie-compensating-controls
title: Compenserende maatregelen ontwerpen voor end-of-life legacy-systemen
category: ontwerp
subcategory: Securityarchitectuur
description: Ontwerpkader voor het veilig isoleren van onvervangbare end-of-life legacy-systemen met netwerksegmentatie, toegangscontrole en verscherpte monitoring.
kind: reference
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, Security, Netwerkbeveiliging]
tags: [legacy, end-of-life, compensating-controls, microsegmentatie, isolatie, risicomanagement, ot, security]
wp: [P2-K1-W1, P2-K2-W1]
related: [it-platform-lifecycle-eol, decommissioning-uitfaseren-systemen-checklist, ontwerp-server-hardening-baseline-cis-beheer]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Sommige bedrijfskritieke systemen — zoals medische apparatuur, industriële besturingssystemen of verouderde maatwerkapplicaties — kunnen niet tijdig worden geüpgraded voordat het besturingssysteem End-of-Life (EoL) raakt. Omdat de leverancier geen beveiligingsupdates meer levert, stijgt het aanvalsrisico sterk. Met een gestructureerd ontwerp van isolatie en compenserende maatregelen verklein je het aanvalsoppervlak totdat vervanging of uitfasering is afgerond.

## Ontwerpprincipes en afwegingen

Compenserende maatregelen zijn altijd een tijdelijke risicobeperkende brug, nooit een excuus om een EoL-systeem onbeperkt in bedrijf te houden. Het ontwerp volgt het principe van *Defense in Depth* rondom het kwetsbare systeem: je verplaatst de beveiliging van het besturingssysteem zelf naar de omliggende netwerk-, identiteits- en monitoringlagen. Elk verkeer van en naar het legacy-systeem wordt standaard geblokkeerd (default deny) en alleen expliciet toegestaan per poort, protocol en bronadres.

| Beveiligingslaag | Compenserende maatregel | Doel van de maatregel | Beperking / aandachtspunt |
| --- | --- | --- | --- |
| Netwerk | Dedicated quarantaine-VLAN + stateful firewall (L7) | Blokkeert laterale verplaatsing en internettoegang | Vereist exact inzicht in benodigde poorten |
| Toegang | Jump-host / bastion met MFA en sessie-opname | Voorkomt directe toegang vanaf werkplekken | Gebruikers moeten werken via tussenstap |
| Applicatie/OS | Application allowlisting + virtuele patching (IPS/WAF) | Blokkeert onbekende executables en bekende exploits | Werkt niet tegen alle zero-day- of logische fouten |
| Monitoring | Verhoogde netwerk- en firewalllogging naar SIEM | Detecteert afwijkend verkeer of scanpogingen direct | Genereert alleen waarde met actieve opvolging |

## Aanpak en sjabloon

Start altijd met een formele risicoacceptatie waarin de systeemeigenaar en CISO een harde einddatum en migratieplan vastleggen. Breng daarna alle legitieme datastromen van het systeem in kaart via netwerkmonitoring, plaats het systeem in een geïsoleerde zone en schakel alle onnodige services, USB-poorten en domeinvertrouwensrelaties uit.

```text safe
Ontwerpsjabloon: Legacy Isolatie & Compensating Controls
1. Bestuurlijke borging:
   - Systeem-ID & EoL-datum : [Naam + verlopen OS/platform]
   - Risico-eigenaar        : [Directie / Domeineigenaar]
   - Tijdelijke vrijstelling: Maximaal 12 maanden (halfjaarlijkse hertoetsing)
   - Uitfaseringspad        : [Concrete vervangingsdatum en projectcode]
2. Netwerkisolatie:
   - Eigen VLAN (bijv. VLAN-LEGACY-ISOLATED) zonder standaard internetroute
   - Firewallbeleid: Default Deny inkomend én uitgaand; alleen expliciete IP:poort-regels
   - Verbied SMB (445), RDP (3389) en WinRM vanaf reguliere kantoor-VLAN's
3. Toegang en identiteit:
   - Verwijder uit regulier AD-domein indien mogelijk, of gebruik gescheiden lokale accounts
   - Beheer en gebruik uitsluitend via geharde jump-host met MFA
   - Schakel USB-opslag, lokale browsers en e-mailclients op het systeem uit
4. Detectie en herstel:
   - Plaats IPS/IDS-inspectie op de firewallzone (virtuele patching)
   - Log alle geblokkeerde en toegestane verbindingen naar centraal SIEM (alert op nieuw uitgaand verkeer)
   - Maak dagelijks een offline/immutable image-back-up voor snelle heropbouw
```

## Voorbeeld

Een Nederlands ziekenhuis heeft een gespecialiseerde laboratorium-aansturingsserver op een verouderd Windows-platform dat pas over 14 maanden kan worden vervangen tijdens de aanbesteding van nieuwe labapparatuur. Het systeem wordt geïsoleerd in een apart medisch-legacy VLAN.

```text output
Isolatieontwerp: LAB-ANALYSE-01 (EoL Windows-server)
- Segmentatie  : Verplaatst naar VLAN 240 (Medisch-Legacy); geen toegang tot internet of DNS extern
- Firewall     : Alleen HL7-verkeer (TCP 2575) toegestaan naar 1 integratieserver (10.40.8.12)
                 Geen SMB/RDP vanaf kantoornetwerk; geen uitgaande HTTP/HTTPS
- Toegang      : Leveranciersonderhoud alleen via PAM-portaal met MFA, tijdslot en goedkeuring
- OS-beperking : USB-poorten fysiek en via beleid geblokkeerd; geen browser; alleen labsoftware toegestaan
- Detectie     : Firewall IPS-profiel actief; SIEM-alert (P1) bij elke geblokkeerde uitgaande verbindingspoging
- Governance   : Risicoacceptatie getekend door Raad van Bestuur; harde uitfaseringsdatum Q1 volgend jaar
```

## Veelvoorkomende fouten

- **Het legacy-systeem in het standaard server-VLAN laten staan**: één besmette werkplek of gecompromitteerde server kan het onbeschermde EoL-systeem direct overnemen als springplank.
- **Uitgaand verkeer vanaf het legacy-systeem open laten**: als het systeem toch besmet raakt, kan malware vrijuit command-and-control-verbindingen opzetten of data exfiltreren.
- **Geen vervaldatum koppelen aan de compenserende maatregelen**: tijdelijke isolatie verandert stilzwijgend in een permanente toestand die jarenlang blijft bestaan.
- **Vergeten dat back-ups en monitoring ook poorten gebruiken**: als beheeragents onbeveiligde brede poorten openzetten richting het legacy-VLAN, ontstaat alsnog een zijdeur.

## Controle achteraf

- Controleer met een interne poortscan vanuit het kantoor- en server-VLAN of het geïsoleerde systeem volledig onbereikbaar is op niet-toegestane poorten.
- Verifieer dat uitgaand internetverkeer vanuit het legacy-VLAN aantoonbaar wordt geblokkeerd en direct een SIEM-melding oplevert.
- Controleer of de risicoacceptatie inclusief vervangingsdatum en halfjaarlijkse reviewdatum formeel is ondertekend.
- Test of een offline image-herstel van het legacy-systeem daadwerkelijk lukt op beschikbare reservehardware of een geïsoleerde hypervisor.
---
id: ontwerp-beheervensters-kalender-internationaal
title: Onderhoudsvensters ontwerpen voor 24/7 en internationale tijdzones
category: ontwerp
subcategory: Beheerprocessen
description: Ontwerpkader en kalendermodel voor het plannen van onderhoudsvensters bij 24/7-diensten en organisaties met vestigingen in meerdere tijdzones.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Architectuur, Beheerprocessen, High Availability]
tags: [onderhoudsvensters, change-calendar, tijdzones, utc, 24x7, freeze-periodes, patchkalender, sla]
wp: [P2-K1-W1, P2-K2-W1]
related: [onderhoudsvenster-patchplanning-sjabloon, ontwerp-zero-downtime-patching-architectuur, patch-updatebeleid-ringen-ontwerpen]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer een organisatie 24/7 opereert of vestigingen heeft in Europa, Amerika en Azië, bestaat er geen enkel moment meer waarop "niemand aan het werk is". Zonder een strak ontworpen onderhoudskalender ontstaan conflicten tussen lokale piekuren, miscommunicatie over tijdzones en uitgestelde beveiligingsupdates. Een gestructureerd vensterontwerp combineert vaste UTC-vensters, regionale opsplitsing en heldere freeze-periodes.

## Ontwerpprincipes en afwegingen

Communiceer en plan alle internationale onderhoudsvensters altijd in **UTC** als primaire referentie, aangevuld met de lokale tijd van de getroffen regio's. Zo voorkom je fouten rondom verschillende data voor zomer- en wintertijd tussen Europa, de VS en Azië. Maak daarnaast onderscheid tussen diensten die zonder downtime kunnen worden onderhouden (rolling/zero-downtime) en diensten die echt een geplande onderbreking vereisen (disruptive window).

| Type onderhoudsvenster | Frequentie | Impactniveau | Toepassingsgebied |
| --- | --- | --- | --- |
| Non-disruptive (Rolling) | Wekelijks / op afroep | Geen merkbare uitval | Redundante weblagen, clusters, cloud-microservices |
| Regionaal standaardvenster | Maandelijks per regio | Beperkte lokale uitval | Lokale kantoornetwerken, regionale fileservers, werkplekken |
| Globaal standaardvenster | Maandelijks / per kwartaal | Korte wereldwijde impact | Centrale ERP-kern, globale IAM-wijzigingen, database-upgrades |
| Noodvenster (Emergency) | Ad-hoc (binnen 24-72 uur) | Variabel (risicogestuurd) | Kritieke zero-day kwetsbaarheden (CVSS >= 9.0 / actief misbruikt) |

## Aanpak en sjabloon

Analyseer eerst het werkelijke gebruikspatroon per dienst over 7 dagen en 24 uur op basis van monitoringdata (aantal actieve sessies en transacties), in plaats van op aannames. Koppel de onderhoudskalender direct aan de bedrijfskalender zodat belangrijke piekperiodes (zoals maandafsluiting, tentamenweken of Black Friday) als *Change Freeze* worden gemarkeerd.

```text safe
Internationale Onderhoudskalender (ontwerpsjabloon in UTC)
1. Tijdzone- en communicatieregel:
   - Primaire planning altijd in UTC (bijv. 2026-11-22 02:00 - 06:00 UTC)
   - Aankondiging aan business: minimaal 10 werkdagen vooraf (Emergency: zodra goedgekeurd)
   - Go/No-Go moment: 24 uur vooraf + verplichte terugrol-deadline op 65% van het venster
2. Regionale vensters (Follow-the-Moon):
   - APAC (Singapore/Tokio): Zaterdag 14:00 - 18:00 UTC (22:00 - 02:00 SGT)
   - EMEA (Nederland/VK)   : Zondag   00:00 - 04:00 UTC (01:00 - 05:00 CET)
   - AMER (VS Oost/West)   : Zondag   06:00 - 10:00 UTC (01:00 - 05:00 EST)
3. Globaal laag-verkeervenster (voor gedeelde kernsystemen):
   - Elke 3e zondag van de maand: 03:00 - 06:00 UTC (laagste gecombineerde transactievolume)
4. Change Freeze periodes:
   - Financiële maandafsluiting: laatste 2 werkdagen + 1e werkdag van de maand
   - Jaarafsluiting / piekseizoen: 15 december t/m 3 januari (alleen P1-noodwijzigingen)
```

## Voorbeeld

Een Nederlands productie- en handelsbedrijf met hoofdkantoor in Eindhoven en vestigingen in Chicago (VS) en Singapore richt een jaarlijkse onderhoudskalender in voor 24/7-orderverwerking en maandelijkse patchcycli.

```text output
Jaarkalender Onderhoud (Hoofdkantoor NL + VS + Singapore)
- Patch Tuesday + 2 dagen (donderdag): Uitrol naar Test/Acceptatie (geen venster nodig)
- Patch Tuesday + 5 dagen (zaterdag) :
  * 14:00 - 17:00 UTC -> Regio APAC (lokale switches, printservers, werkplekken)
- Patch Tuesday + 6 dagen (zondag)   :
  * 01:00 - 04:00 UTC -> Regio EMEA (NL-kantoor, lokale servers)
  * 03:00 - 05:00 UTC -> Globaal ERP-venster (alleen bij kwartaalupgrades; maandelijks via zero-downtime)
  * 07:00 - 10:00 UTC -> Regio AMER (Chicago magazijn & netwerk)

Terugrolregel (Point of No Return):
- Bij een 4-uurs venster (01:00 - 05:00 UTC) ligt de beslissing 'Doorgaan of Terugrollen' uiterlijk om 03:30 UTC,
  zodat de dienst gegarandeerd vóór 05:00 UTC weer volledig beschikbaar is.
```

## Veelvoorkomende fouten

- **Onderhoudsvensters plannen in lokale Nederlandse tijd zonder UTC**: wanneer Europa en de VS op verschillende datums naar zomertijd schakelen, start onderhoud een uur te vroeg tijdens lokale kantooruren.
- **Geen terugrol-deadline (Point of No Return) opnemen**: beheerders blijven tot de laatste minuut debuggen, waardoor het venster uitloopt in de ochtendspits.
- **Alleen IT-gemak als uitgangspunt nemen**: een venster op zondagochtend werkt goed voor kantoren, maar kan precies het piekmoment zijn voor een e-commerceplatform of ziekenhuis.
- **Change Freeze gebruiken om kritieke beveiligingsupdates oneindig uit te stellen**: zonder expliciete uitzonderingsroute voor noodpatches blijft een organisatie wekenlang kwetsbaar tijdens piekperiodes.

## Controle achteraf

- Controleer of de onderhoudskalender voor het volledige jaar in UTC is vastgelegd en is goedgekeurd door alle regionale bedrijfsonderdelen.
- Verifieer dat de kalender is gekoppeld aan de monitoringtool zodat geplande vensters geen valse P1-alarmen veroorzaken.
- Controleer of elk disruptief venster een expliciete terugrol-deadline en bereikbaarheidslijst (escalatie) bevat.
- Evalueer elk kwartaal of de geplande vensters daadwerkelijk binnen de afgesproken tijd zijn afgerond.
---
id: ontwerp-it-audit-interne-controleraamwerk
title: Intern IT-controleraamwerk (ITGC) voor toegang, wijzigingen en back-ups
category: ontwerp
subcategory: Governance en advies
description: Ontwerpkader voor IT General Controls (ITGC) met beheersmaatregelen, bewijslast en periodieke toetsing voor toegangsbeheer, wijzigingsbeheer en back-ups.
kind: template
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Architectuur, Governance, Compliance, Security]
tags: [itgc, it-audit, interne-controle, toegangsbeheer, wijzigingsbeheer, backup-controle, functiescheiding, bewijslast]
wp: [B1-K2-W1, B1-K3-W1]
related: [ontwerp-audit-readiness-bewijsstukken-dossier, ontwerp-backup-strategie-endpoints-servers-cloud, ontwerp-configuration-drift-remediation-beleid]
status: general
errorcodes: []
source: NCSC-NL en algemene infrastructuurontwerprichtlijnen | https://www.ncsc.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Externe accountants, toezichthouders en certificeringsauditors (zoals ISO 27001, NEN 7510, BIO of jaarrekeningcontroles) beoordelen of IT-systemen betrouwbaar worden beheerd. Een intern IT-controleraamwerk (IT General Controls, ITGC) borgt continu dat toegang, wijzigingen en back-ups aantoonbaar werken — niet pas in de week voor de audit, maar het hele jaar door als vast onderdeel van de bedrijfsvoering.

## Ontwerpprincipes en afwegingen

Een sterk ITGC-raamwerk bestaat uit een beperkte set kerncontroles (Key Controls) die helder zijn toegewezen aan een controle-eigenaar en een vaste uitvoeringsfrequentie hebben. Maak onderscheid tussen **opzet** (is de maatregel goed beschreven?), **bestaan** (is de maatregel ingericht in het systeem?) en **werking** (is aantoonbaar dat de maatregel het hele jaar consequent is uitgevoerd?). Automatiseer de bewijsverzameling zoveel mogelijk vanuit ITSM, IAM en back-upsystemen om handmatige fouten en auditstress te minimaliseren.

| ITGC-domein | Kerncontrole (Key Control) | Frequentie | Benodigde bewijslast (Audit Trail) |
| --- | --- | --- | --- |
| Toegangsbeheer | Formele goedkeuring bij toekenning en tijdige intrekking bij uitdienst | Per gebeurtenis + kwartaalreview | ITSM-aanvraag, HR-uitdienstlijst vs. IAM-export, getekende toegangsreview |
| Privileged Access | Beheeraccounts gescheiden, MFA verplicht en functiescheiding (SoD) | Continu + maandelijks | Lijst met beheergroepen, Conditional Access-beleid, PAM-logs |
| Wijzigingsbeheer | Vierogenprincipe (ontwikkelaar != goedkeurder != deployer) + testbewijs | Per wijziging | Goedgekeurd wijzigingsticket, testresultaat, Git-merge en deploylog |
| Back-up & Continuïteit | Dagelijkse monitoring back-upjobs + periodieke hersteltest | Dagelijks + per kwartaal | Back-uprapportage met incidentopvolging + ondertekend hersteltestverslag |

## Aanpak en sjabloon

Richt per ITGC-domein een controlematrix in met unieke controle-ID's, gekoppeld aan de relevante normen (bijv. ISO 27001 of BIO). Definieer voor elke controle de exacte drempelwaarde voor afwijking en de verplichte herstelactie. Sla bewijsstukken gestructureerd en onveranderlijk op per kwartaal in een centraal auditdossier.

```text safe
ITGC Controlematrix (ontwerpsjabloon)
1. Controle-ID: ITGC-ACC-01 (Uitdiensttreding & toegangsintrekking)
   - Doel        : Accounts van uitdienstgetreden medewerkers binnen 24 uur geblokkeerd
   - Eigenaar    : Team IAM | Frequentie: Maandelijkse steekproef + automatische HR-koppeling
   - Bewijslast  : HR-uitdienstlijst vergeleken met Entra ID 'AccountEnabled=false' tijdstempel
   - Afwijking   : Elk account > 24 uur actief na einddatum -> direct blokkeren + root-cause analyse

2. Controle-ID: ITGC-CHG-02 (Functiescheiding bij productiewijzigingen)
   - Doel        : Geen enkele medewerker mag eigen wijziging zonder review naar productie brengen
   - Eigenaar    : Change Manager | Frequentie: Per wijziging (afgedwongen in CI/CD & ITSM)
   - Bewijslast  : Branch protection logs (min. 1 reviewer) + gekoppeld goedgekeurd CHG-nummer
   - Afwijking   : Noodwijziging zonder voorafgaande goedkeuring -> achteraf review binnen 48 uur

3. Controle-ID: ITGC-BKP-03 (Aantoonbaar herstelvermogen)
   - Doel        : Kritieke systemen aantoonbaar herstelbaar binnen afgesproken RTO/RPO
   - Eigenaar    : Infrastructuurbeheer | Frequentie: Kwartaal-hersteltest
   - Bewijslast  : Hersteltestrapport met starttijd, eindtijd, dataconsistentiecheck en handtekening
```

## Voorbeeld

Een Nederlandse zorgorganisatie (NEN 7510-plichtig) bereidt zich voor op de jaarlijkse accountantscontrole op het financiële ERP-systeem en het elektronisch patiëntendossier. In plaats van achteraf screenshots te verzamelen, draait elk kwartaal een interne ITGC-toetsing.

```text output
Kwartaalrapportage Interne ITGC-toetsing (Q3 - Zorgorganisatie)
Scope: ERP-Financiën, EPD-Productie, Entra ID, Centrale Back-upomgeving

1. ITGC-ACC-01 (Uitdiensttreders Q3: 42 medewerkers)
   - Resultaat: 41/42 binnen 24 uur geblokkeerd | 1 extern account 3 dagen te laat (handmatige aanvraag)
   - Actie    : Externe inhuur opgenomen in geautomatiseerde HR-uitdienstkoppeling (deadline Q4)
2. ITGC-ACC-02 (Kwartaalreview beheerrechten: 18 privileged accounts)
   - Resultaat: 100% beoordeeld door systeemeigenaren; 2 overbodige rechten ingetrokken
3. ITGC-CHG-02 (Steekproef 25 productiewijzigingen)
   - Resultaat: 25/25 voorzien van testbewijs, goedkeuring en functiescheiding (100% compliant)
4. ITGC-BKP-03 (Kwartaal-hersteltest ERP-database)
   - Resultaat: Herstel geslaagd in 1 uur 18 min (RTO-doel: 2 uur); balanscontrole door Finance akkoord
```

## Veelvoorkomende fouten

- **Bewijsstukken zonder tijdstempel of bronvermelding opslaan**: een losse screenshot zonder datum, systeemnaam en filtercriteria wordt door een externe auditor afgekeurd als onbetrouwbaar bewijs.
- **Alleen controleren bij uitdiensttreding van vaste medewerkers**: externen, stagiairs en leveranciersaccounts worden vaak vergeten en blijven maandenlang actief.
- **Noodwijzigingen (Emergency Changes) buiten het proces laten vallen**: juist bij spoedwijzigingen ontstaan de grootste risico's; zonder verplichte beoordeling achteraf ontstaat een blind gat in de audittrail.
- **Dezelfde persoon een controle laten uitvoeren én beoordelen**: zonder onafhankelijke tweede lijn of vierogenprincipe heeft een interne controle onvoldoende bewijskracht.

## Controle achteraf

- Controleer of elke kerncontrole een expliciete eigenaar, uitvoeringsfrequentie, normkoppeling en aantoonbare bewijslast heeft.
- Verifieer of geautomatiseerde bewijsverzameling (zoals IAM-rapporten en CI/CD-logs) volledig is en niet achteraf kan worden gemanipuleerd.
- Voer minimaal tweemaal per jaar een interne proefaudit uit op een steekproef van wijzigingen, toegangsrechten en hersteltests.
- Volg elke geconstateerde afwijking op met een formeel verbeterplan inclusief einddatum en hertest.
