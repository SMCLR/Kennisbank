---
id: cm-configuratiemanagement-cmdb-ontwerpen
title: Configuratiemanagement en CMDB-datamodel ontwerpen
category: ontwerp
subcategory: governance-beheer
description: Ontwerprichtlijnen en sjabloon voor het opzetten van een werkbare Configuration Management Database (CMDB) met CI-klassen, attributen en afhankelijkheden.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [CMDB, NetBox, Snipe-IT, ITIL]
tags: [cmdb, configuratiemanagement, configuration-item, ci-relaties, assetmanagement, netbox, snipe-it, itil, impactanalyse, baseline, ontwerp, eigenaarschap]
wp: [B1-K1-W1, B1-K2-W2, P2-K1-W1]
related: [wijzigingsbeheer-rfc-sjabloon, ip-adresplan-sjabloon, monitoring-alerting-ontwerp, technische-risicoanalyse]
status: practice
errorcodes: []
source: ITIL 4 Service Configuration Management Practice | https://www.axelos.com | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit ontwerp om een onderhoudbare Configuration Management Database (CMDB) in te richten voordat je servers, netwerkcomponenten of applicaties in beheer neemt. Een CMDB legt niet alleen vast welke middelen aanwezig zijn (assetmanagement), maar vooral hoe Configuration Items (CI's) onderling samenhangen voor impactanalyses bij storingen en wijzigingen (RFC's).

## Scope en CI-klassen bepalen

Een veelgemaakte ontwerpfout is het registreren van elk denkbaar detail (zoals losse patchkabels of muizen), waardoor de CMDB binnen enkele maanden veroudert. Hanteer als vuistregel: registreer alleen een CI als het zelfstandig onder wijzigingsbeheer valt of nodig is voor storingsanalyse.

| CI-klasse | Voorbeelden | Minimale verplichte attributen | Typische brontool |
| :--- | :--- | :--- | :--- |
| Bedrijfsdienst (Service) | ERP-portaal, E-mail, Bestandsdeling | Eigenaar, SLA-tier, kritikaliteit, onderhoudsvenster | ITSM-tool (TOPdesk, GLPI) |
| Applicatie / Instantie | PostgreSQL-cluster, IIS-site | Versie, poort, certificaatverloopdatum, back-upgroep | CMDB / Ansible inventory |
| Virtuele / Fysieke Server | `SRV-01`, `HV-NODE-01` | Hostname, FQDN, OS-versie, vCPU/RAM, IP-adres, status | Hypervisor / NetBox |
| Netwerkcomponent | Core-switch, Firewall, VLAN | Beheer-IP, serienummer, firmware, racklocatie, VLAN-ID | NetBox / SNMP-discovery |
| Opslag / Back-updoel | NAS-volume, S3-bucket | Capaciteit, RAID/redundantie, encryptiestatus, locatie | Storage-controller |

### Relatietypen standaardiseren

Beperk het aantal relatietypen tot een vaste set zodat ketenanalyses eenduidig blijven:

- `draait op` (`runs on`): Applicatie draait op Virtuele Server; VM draait op Hypervisor.
- `afhankelijk van` (`depends on`): Webserver is afhankelijk van Database en DNS-server.
- `verbonden met` (`connected to`): Server-NIC is verbonden met Switchpoort `Gi1/0/12`.
- `onderdeel van` (`member of`): Node maakt deel uit van Failover Cluster.

### Sjabloon voor een CI-definitie (YAML)

Gebruik een gestructureerd schema als blauwdruk voor import in tools zoals NetBox, iTop of Ansible:

```yaml safe
ci_schema_version: "1.0"
configuration_item:
  ci_id: "CI-SRV-0014"
  name: "SRV-SQL-01"
  fqdn: "srv-sql-01.contoso.local"
  ci_class: "virtual_server"
  lifecycle_status: "production"   # planned | staging | production | retired
  environment: "productie"
  owner_team: "Infrastructuur Beheer"
  business_owner: "Financien"
  sla_tier: "goud"
  specs:
    os: "Windows Server 2022 Standard"
    ip_primary: "10.20.10.25/24"
    vlan_id: 20
  relationships:
    - type: "runs_on"
      target_ci: "CI-HV-0002"
    - type: "supports_service"
      target_ci: "CI-SVC-ERP"
    - type: "backed_up_by"
      target_ci: "CI-BKP-VEEAM01"
```

> [!VERIFIEER] Veldnamen, verplichte custom fields en REST-API-endpoints verschillen sterk per CMDB-pakket (bijvoorbeeld NetBox `dcim/virtualization`, TOPdesk Asset Management of GLPI). Stem de attribuutnamen af op het gekozen pakket voordat je bulk-imports bouwt.

### Geautomatiseerde discovery voorbereiden

Vul statische velden (eigenaar, SLA-tier, kostenplaats) handmatig bij aanschaf of uitrol, maar haal technische waarden (OS-build, RAM, IP-adres) geautomatiseerd op om drift te voorkomen:

```powershell safe
# Verzamel basis-CI-attributen op een Windows-server voor CMDB-verificatie
$os = Get-CimInstance -ClassName Win32_OperatingSystem
$cs = Get-CimInstance -ClassName Win32_ComputerSystem
$ip = (Get-NetIPAddress -AddressFamily IPv4 | Where-Object { $_.InterfaceAlias -notmatch 'Loopback' }).IPAddress
[PSCustomObject]@{
    Hostname  = $env:COMPUTERNAME
    Domain    = $cs.Domain
    OSCaption = $os.Caption
    OSBuild   = $os.BuildNumber
    MemoryGB  = [math]::Round($cs.TotalPhysicalMemory / 1GB, 1)
    IPv4      = ($ip -join ', ')
}
```

## Voorbeeld

Hieronder staat een impactketen-uitdraai voor `SRV-01.contoso.local` wanneer een beheerder onderhoud plant op hypervisor `HV-02`:

```text output
CMDB IMPACTANALYSE - Doelobject: CI-HV-0002 (hv-02.contoso.local / 10.20.1.12)
Status: Production | Locatie: Rack A2-U14 | Onderhoudsvenster: Zo 02:00-06:00

Direct geraakte CI's (runs_on):
  ├── CI-SRV-0011 | SRV-01.contoso.local (10.20.10.5)  | Rol: Webfrontend
  └── CI-SRV-0014 | SRV-SQL-01.contoso.local (10.20.10.25) | Rol: SQL-database

Afhankelijke bedrijfsdiensten (supports_service):
  └── CI-SVC-ERP  | Intern Klantportaal | SLA: Goud (max 4u uitval) | Eigenaar: Logistiek

Conclusie RFC: Live-migratie naar CI-HV-0001 vereist vóór start onderhoud.
```

## Veelvoorkomende fouten

- **Geen levenscyclusbeheer inrichten:** uitgefaseerde servers blijven op status `production` staan in plaats van `retired`, waardoor licentietellingen, monitoring en RFC-impactanalyses vervuilen.
- **Assetmanagement en CMDB verwarren:** alleen aanschafprijs en afschrijvingstermijn vastleggen zonder boven- en onderliggende afhankelijkheden (`runs_on`, `depends_on`), waardoor je bij een switch-uitval niet ziet welke dienst geraakt wordt.
- **Dubbele bronnen van waarheid (split-brain):** IP-adressen zowel in een los Excel-bestand als in de CMDB bijhouden zonder duidelijke primaire bron (Single Source of Truth).
- **Ontbrekend eigenaarschap per CI-klasse:** geen team of rol aanwijzen die bij een wijziging (RFC) verantwoordelijk is voor het bijwerken van het CMDB-record.

## Controle achteraf

Voer maandelijks een steekproef (audit) uit tussen de werkelijke hypervisor-/netwerkstatus en de CMDB. Vergelijk bijvoorbeeld alle actieve VM's op de hypervisor met de geregistreerde CI's: elke actieve VM moet een geldig `ci_id`, een `owner_team` en een status `production` of `staging` hebben.
---
id: backup-retentieschema-gfs-ontwerpen
title: Back-upretentieschema (GFS en 3-2-1-1-0) ontwerpen
category: ontwerp
subcategory: governance-beheer
description: Ontwerp van een back-upbeleid en Grandfather-Father-Son (GFS) retentieschema op basis van RPO, RTO, opslagcapaciteit en ransomwarebescherming.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Veeam, Proxmox Backup Server, Windows Server Backup, S3]
tags: [backup, retentieschema, gfs, grandfather-father-son, 3-2-1-1-0, rpo, rto, immutability, ransomware, veeam, bewaartermijn, opslagberekening]
wp: [B1-K1-W1, B1-K2-W1, P2-K1-W1]
related: [backup-herstelprocedure, disaster-recovery-plan-bcp-sjabloon, capaciteitsplanning, avg-gdpr-privacy-voor-it-beheer]
status: practice
errorcodes: []
source: NIST SP 800-34 Contingency Planning Guide | https://csrc.nist.gov | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit ontwerp om vooraf vast te leggen hoe vaak back-ups draaien, hoe lang herstelpunten bewaard blijven en hoeveel opslagruimte daarvoor nodig is. Door de **3-2-1-1-0-regel** te combineren met een **Grandfather-Father-Son (GFS)** retentieschema voldoe je aan hersteldoelen (RPO/RTO) en voorkom je dat opslag onbeheersbaar volloopt of dat ransomware alle back-ups versleutelt.

## Kernbegrippen: 3-2-1-1-0 en GFS

De moderne standaard voor bedrijfskritische systemen is **3-2-1-1-0**:
- **3** kopieën van de data (1 productiedata + 2 back-ups).
- **2** verschillende opslagmedia of foutdomeinen (bijvoorbeeld lokale NAS-opslag en object-storage).
- **1** kopie buiten de primaire locatie (off-site datacenter of cloudregio).
- **1** kopie onveranderbaar (*immutable* / WORM) of fysiek losgekoppeld (*air-gapped*).
- **0** onopgeloste fouten tijdens automatische herstelverificatie.

Met **GFS** bewaar je recente herstelpunten fijnmazig en oudere punten grofmazig:
- **Son (Dagelijks):** incrementele punten voor snel herstel van recente gebruikersfouten (bijv. 7 of 14 dagen).
- **Father (Wekelijks):** volledige of synthetische weekback-up, meestal in het weekend (bijv. 4 of 5 weken).
- **Grandfather (Maandelijks / Jaarlijks):** archiefpunt voor langetermijnherstel en boekhoudplicht (bijv. 12 maanden en 7 jaar).

### Ontwerptabel per kritikaliteitsklasse

| Klasse | Voorbeeld workloads | RPO (max dataverlies) | RTO (max hersteltijd) | GFS-retentie (D / W / M / J) | Immutability-eis |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Tier 1 - Kritiek | SQL-databases, AD DC's, ERP | 1 tot 4 uur | Binnen 2 uur | 14d / 4w / 12m / 7j | Verplicht (min. 14 dagen) |
| Tier 2 - Belangrijk | Bestandsservers, applicatieservers | 24 uur | Binnen 8 uur | 14d / 4w / 6m / 1j | Verplicht (min. 14 dagen) |
| Tier 3 - Standaard | Beheerservers, printservers, test | 24 tot 48 uur | Binnen 24 uur | 7d / 2w / 1m / 0j | Aanbevolen (min. 7 dagen) |

> [!VERIFIEER] Synthetische full back-ups en block-cloning (zoals ReFS op Windows of XFS met reflink op Linux) besparen veel fysieke schijfruimte bij GFS-punten. Controleer in de documentatie van je back-upsoftware (zoals Veeam of Proxmox Backup Server) welk bestandssysteem ondersteund wordt voor fast-clone/deduplicatie.

### Beleidsdefinitie en opslagraming

Leg het schema vast als configuratieprofiel (bijvoorbeeld voor Proxmox Backup Server `prune-schedule` of Veeam GFS-policy):

```bash change admin
# Voorbeeld Proxmox Backup Server: configureer GFS-retentie en dagelijkse garbage collection
proxmox-backup-manager datastore update bkp-store-01 \
  --keep-daily 14 \
  --keep-weekly 4 \
  --keep-monthly 12 \
  --keep-yearly 3 \
  --gc-schedule "daily"
```

Reken vóór aanschaf van opslag de benodigde capaciteit door (zonder deduplicatie als veilige bovengrens, of met conservatieve factor):

```powershell safe
# Conservatieve opslagberekening voor Forever-Forward Incremental + GFS (zonder block-cloning)
$sourceTB = 4.0            # Netto brondata in TB
$dailyChangeRate = 0.03    # 3% dagelijkse mutatie
$dailyKeep = 14
$gfsFullPoints = 6         # Bijv. 4 week + 2 maand op lokale snelle tier (met ReFS/XFS veel lager!)
$compressionFactor = 0.65  # 35% besparing door compressie

$rawTB = ($sourceTB * (1 + $gfsFullPoints)) + ($sourceTB * $dailyChangeRate * $dailyKeep)
$usableNeededTB = [math]::Round(($rawTB * $compressionFactor) * 1.20, 2) # +20% vrije werkruimte
Write-Output "Minimale bruikbare opslagcapaciteit (incl. 20% marge): $usableNeededTB TB"
```

## Voorbeeld

Hieronder zie je het resulterende retentieoverzicht voor bestandsserver `SRV-01` (`10.20.10.5` in `contoso.local`) op een XFS-hardened repository:

```text output
Backup Policy: POL-TIER2-FILESERVERS | Bron: SRV-01.contoso.local (10.20.10.5)
Primaire repo : repo-lnx-01.contoso.local (/mnt/xfs-bkp01) [Immutable: 14 dagen]
Off-site kopie: s3-eu-central-bkp01 (Object Lock Compliance Mode: 30 dagen)

Actieve herstelpunten op 2026-12-01:
  [Son - Dagelijks]    14 ketenpunten (2026-11-18 t/m 2026-12-01, 22:00)
  [Father - Wekelijks]  4 zondagpunten (W45, W46, W47, W48 - XFS reflink)
  [Grandfather - Mnd]   6 maandpunten  (jun 2026 t/m nov 2026)
  [Laatste SureBackup] 2026-12-01 04:15 - Status: GESLAAGD (0 fouten)
```

## Veelvoorkomende fouten

- **AVG-bewaarplicht negeren bij lange GFS-archieven:** jaarback-ups 7 jaar bewaren waarin ook persoonsgegevens zitten die wettelijk na 1 of 2 jaar verwijderd hadden moeten zijn; splits financiële databases en algemene gebruikersdata in aparte back-uptaken.
- **Immutability korter instellen dan de ketenlengte of zonder marge:** of de back-upserver in het reguliere Active Directory-domein hangen, waardoor een gecompromitteerde Domain Admin alsnog de retentie kan verkorten of de server kan wissen.
- **Geen vrije werkruimte reserveren voor merge/compact-taken:** een datastore tot boven 90% vullen, waardoor synthetische full-taken en garbage collection vastlopen.
- **Replicatie aanzien voor back-up:** synchrone storage-replicatie of RAID beschermt tegen hardware-uitval, maar kopieert corrupties en ransomware direct mee naar de tweede locatie.

## Controle achteraf

Controleer na inrichting of de retentie- en immutability-vlaggen daadwerkelijk actief zijn door met een beheeraccount handmatig te proberen een recent testback-upbestand te verwijderen (dit moet geweigerd worden met `Operation not permitted` of een S3 Object Lock-melding) en plan een periodieke hersteltest volgens de herstelprocedure.
---
id: logging-retentie-audittrail-ontwerp
title: Centraal logging-, retentie- en audittrail-ontwerp
category: ontwerp
subcategory: governance-beheer
description: Architectuur en richtlijnen voor centrale logverzameling, tijdsynchronisatie, bewaartermijnen en fraudebestendige audittrails op servers en netwerkapparatuur.
kind: concept
platform: Windows Server 2022/2025 / Linux
difficulty: gemiddeld
tech: [Syslog, Graylog, Windows Event Forwarding, SIEM]
tags: [logging, audittrail, logretentie, syslog, siem, graylog, event-log, ntp, bewijslast, avg, nis2, integriteit]
wp: [B1-K1-W1, B1-K3-W1, P2-K2-W1]
related: [monitoring-alerting-ontwerp, avg-gdpr-privacy-voor-it-beheer, technische-risicoanalyse, capaciteitsplanning]
status: practice
errorcodes: []
source: NIST SP 800-92 Guide to Computer Security Log Management | https://csrc.nist.gov | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit ontwerp om beveiligings- en systeemlogs centraal, tijdsynchroon en manipulatiebestendig op te slaan. Lokale logs op een server zijn bij een inbraak of schijfcrash onbetrouwbaar omdat een aanvaller met beheerdersrechten de lokale eventlogs direct kan wissen; een centrale logserver (zoals Graylog, Wazuh, Elastic of Windows Event Collector) borgt forensisch bewijs en naleving van kaders zoals NIS2, ISO 27001 en de AVG.

## Wat log je en hoe lang bewaar je het?

Te weinig loggen maakt incidentonderzoek onmogelijk; alles onbeperkt op `DEBUG`-niveau loggen overspoelt de opslag en legt mogelijk wachtwoorden of persoonsgegevens bloot. Hanteer een gelaagd retentiebeleid (**hot** voor snelle zoekacties, **cold/archive** voor gecomprimeerde bewijslast):

| Logbron | Kritieke gebeurtenissen (voorbeelden) | Hot-retentie (index) | Cold-archief | Privacy-/beveiligingsletpunt |
| :--- | :--- | :--- | :--- | :--- |
| Active Directory / IdP | Aanmeldingen (4624/4625), groepswijzigingen (4728/4732), account-lockouts (4740) | 30 tot 90 dagen | 12 maanden | Log geen wachtwoorden in command-line auditing |
| Firewall & VPN | Geweigerde verbindingen op kritieke VLAN's, VPN-sessies, admin-logins | 30 dagen | 6 tot 12 maanden | Hoog volume (EPS); filter ruis zoals broadcast-drops |
| Linux- & Windows-servers | `sudo`-gebruik, SSH-authenticatie, nieuwe services (4697/7045), log-clearing (1102) | 30 tot 60 dagen | 6 tot 12 maanden | Stuur Event ID `1102` en `104` direct door als hoog alarm |
| Databases & Applicaties | Schemawijzigingen, rechtenmutaties, bulk-exports van klanttabellen | 60 tot 90 dagen | 12 maanden | Maskeer BSN, gezondheidsdata of sessietokens in queries |

### Randvoorwaarden voor een geldige audittrail

1. **Eenduidige tijdsynchronisatie (NTP):** alle bronnen moeten synchroniseren met dezelfde betrouwbare NTP-hiërarchie (bijv. de PDC Emulator in AD of interne stratum-2 NTP-servers). Log bij voorkeur in **UTC** of ISO-8601 met expliciete tijdzone-offset (`+01:00`).
2. **Versleuteld transport:** gebruik Syslog over TLS (TCP poort `6514`) of HTTPS/WEF met Kerberos/certificaten in plaats van onversleuteld UDP poort `514`, zodat pakketten onderweg niet kwijtraken of meegeluisterd worden.
3. **Scheiding van rechten (Segregation of Duties):** systeembeheerders mogen logs op de centrale logserver wél kunnen lezen, maar **niet** kunnen wijzigen of wissen.

> [!VERIFIEER] Voor geavanceerde Windows-auditing (zoals `Audit Process Creation` met command-line argumenten via Event ID `4688`) moeten specifieke Group Policy-subcategorieën onder *Advanced Audit Policy Configuration* ingeschakeld zijn; standaard logt Windows Server niet alle subcategorieën.

### Voorbeeldconfiguratie: veilig doorsturen via rsyslog (TLS)

```bash change admin
# /etc/rsyslog.d/60-central-audit.conf - Stuur auth- en systeemlogs versleuteld + met disk-queue door
action(
  type="omfwd"
  Target="log-01.contoso.local"
  Port="6514"
  Protocol="tcp"
  StreamDriver="gtls"
  StreamDriverMode="1"
  StreamDriverAuthMode="x509/name"
  StreamDriverPermittedPeers="log-01.contoso.local"
  queue.type="LinkedList"
  queue.filename="fwd_audit_q"
  queue.saveonshutdown="on"
  action.resumeRetryCount="-1"
)
```

Controleer op Windows Server het actieve auditbeleid voordat je forwarding inschakelt:

```powershell safe
# Controleer welke geavanceerde auditcategorieën actief zijn op de lokale server
auditpol /get /category:"Logon/Logoff","Account Management","System"
```

## Voorbeeld

Hieronder staat een genormaliseerde audittrail-regel op logcollector `LOG-01` (`10.20.30.15`) na een rechtenwijziging op `DC-01.contoso.local`:

```text output
Timestamp (UTC)      : 2026-12-01T21:14:08.412Z
Source Host          : dc-01.contoso.local (10.20.10.2)
Event ID / Facility  : 4728 (Security / Microsoft-Windows-Security-Auditing)
Actor (Subject)      : CONTOSO\adm-jansen (SID: S-1-5-21-3849201-1104)
Action               : Member added to security-enabled global group
Target Group         : CONTOSO\Domain Admins
Added Member         : CONTOSO\svc-backup-test
Integrity Hash       : sha256:9f84c2e1b0a7... (Index: sec-win-2026-12 [WORM-locked])
```

## Veelvoorkomende fouten

- **Alleen UDP/514 zonder lokale buffer gebruiken:** wanneer de centrale logserver kort herstart of het netwerk druk is, verdwijnen UDP-logregels ongemerkt zonder foutmelding; configureer altijd TCP/TLS met een lokale disk-backed queue.
- **Tijdsverschil (clock drift) tussen firewall en servers:** als een firewall 4 minuten achterloopt op Active Directory, kun je bij een incident de netwerksessie niet betrouwbaar koppelen aan de inlogpoging.
- **Gevoelige geheimen mee-loggen:** volledige HTTP-bodies, API-headers (`Authorization: Bearer ...`) of wachtwoordresets in platte tekst naar de logserver schrijven, waardoor de logserver zelf een datalekrisico wordt.
- **Geen AVG-doelbinding vastleggen:** medewerkersgedrag monitoren in de logs zonder vastgelegd beveiligingsbeleid of maximale bewaartermijn; leg vast dat logs uitsluitend voor foutopsporing en informatiebeveiliging dienen.

## Controle achteraf

Verifieer de keten end-to-end door op een aangesloten server (`SRV-01`) een gecontroleerde testgebeurtenis te genereren (zoals `logger -p authpriv.notice "AUDIT-TEST vanaf SRV-01"` op Linux of een bewuste test-event via `Write-EventLog` op Windows), controleer of het bericht binnen enkele seconden met de juiste UTC-tijdstempel in de centrale logserver verschijnt, en verifieer dat `w32tm /query /status` of `timedatectl status` een afwijking onder 1 seconde toont.
---
id: patch-updatebeleid-ringen-ontwerpen
title: Patch- en updatebeleid met uitrolringen ontwerpen
category: ontwerp
subcategory: governance-beheer
description: Stappenplan en normenkader voor het ontwerpen van een gestructureerd patchbeleid met deployment-ringen, CVSS-doorlooptijden, onderhoudsvensters en terugvalplan.
kind: procedure
platform: Windows Server 2022/2025 / Linux
difficulty: gemiddeld
tech: [Windows Update for Business, WSUS, Unattended-Upgrades, Intune]
tags: [patchmanagement, updatebeleid, deployment-rings, ringenmodel, wsus, intune, unattended-upgrades, cve, cvss, onderhoudsvenster, rollback, kwetsbaarheden]
wp: [B1-K2-W1, B1-K2-W2, P2-K1-W1]
related: [wijzigingsbeheer-rfc-sjabloon, otap-straat-ontwikkel-test-acceptatie-productie, backup-herstelprocedure, runbook-standaardprocedure-sop-sjabloon]
status: practice
errorcodes: []
source: CISA Enterprise Patch Management Best Practices | https://www.cisa.gov | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit ontwerp om beveiligingsupdates voor besturingssystemen, hypervisors, netwerkfirmware en applicaties voorspelbaar uit te rollen. Zonder ringenmodel loop je twee uitersten tegen het lijf: óf updates worden wekenlang uitgesteld waardoor kwetsbaarheden (CVE's) misbruikt worden, óf alle productieservers installeren gelijktijdig een foutieve update waardoor de hele omgeving uitvalt.

## Uitrolringen (Deployment Rings) en doorlooptijden

Verdeel werkstations en servers in minimaal vier uitrolringen zodat regressiefouten vroeg aan het licht komen voordat bedrijfskritische systemen geraakt worden:

| Ring | Doelgroep (representatieve mix) | Startmoment na release | Goedkeuring / Bake-time | Terugvalmethode (Rollback) |
| :--- | :--- | :--- | :--- | :--- |
| **Ring 0 - Canary / Test** | IT-beheertoestellen, test-VM's in OTAP | Dag 0 tot Dag 1 | Automatisch; 48 uur monitoren | VM-snapshot / image-reset |
| **Ring 1 - Pilot** | ~10% eindgebruikers (1 per afdeling) + acceptatieservers | Dag 3 | Geen P1/P2-tickets na Ring 0 | Pakket-de-installatie / snapshot |
| **Ring 2 - Breed Productie** | Overige werkstations en standaard productieservers (lid 1 van clusters) | Dag 7 tot Dag 10 | Automatisch binnen onderhoudsvenster | Cluster-failover + herstel uit back-up |
| **Ring 3 - Kritiek / Speciaal** | Primaire databases, domeincontrollers, OT/medische apparatuur | Dag 14 | Handmatige RFC-vrijgave na Ring 2 | Volledige pre-patch back-up + draaiboek |

### Maximale doorlooptijd op basis van ernst (SLA)

Koppel een aparte spoedprocedure (*Emergency Patch / Out-of-Band*) aan kritieke kwetsbaarheden:
- **Actief misbruikt (KEV / Zero-day, CVSS 9.0 - 10.0):** binnen **48 tot 72 uur** patchen of mitigeren (verkorte test op 1 systeem, direct gevolgd door uitrol via spoed-RFC).
- **Kritiek / Hoog (CVSS 7.0 - 8.9):** binnen **14 dagen** volledig door alle ringen heen.
- **Gemiddeld / Reguliere maandelijkse cyclus:** binnen **30 dagen** afgerond.

> [!VERIFIEER] In Windows Intune / Windows Update for Business stel je kwaliteitsupdate-uitstel (*Quality update deferral period*) per ring in dagen in (0 tot 30 dagen). Controleer of groepsbeleid (GPO) voor klassieke WSUS niet tegelijk actief is op dezelfde clients, want gecombineerde WSUS- en WUfB-sleutels veroorzaken updateblokkades (*Dual Scan*-conflicten).

### Configuratievoorbeelden voor geautomatiseerde ringen

Op Debian/Ubuntu-servers in **Ring 1/2** beperk je automatische updates tot beveiligingspatches met automatische herstart binnen het vaste onderhoudsvenster:

```bash change admin
# Controleer en test de unattended-upgrades configuratie op een Linux-server (dry-run)
unattended-upgrade --dry-run --debug

# Relevante regels in /etc/apt/apt.conf.d/50unattended-upgrades:
# Unattended-Upgrade::Automatic-Reboot "true";
# Unattended-Upgrade::Automatic-Reboot-Time "03:30";
```

Controleer op Windows Server via PowerShell wanneer de laatste kwaliteitsupdates zijn geïnstalleerd en of een herstart openstaat:

```powershell safe
# Controleer recente hotfixes en eventuele openstaande reboot-vlaggen op Windows Server
$lastPatch = Get-HotFix | Sort-Object InstalledOn -Descending | Select-Object -First 3 HotFixID, Description, InstalledOn
$pendingReboot = Test-Path "HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Component Based Servicing\RebootPending"
$lastPatch | Format-Table -AutoSize
Write-Output "Reboot in afwachting (CBS): $pendingReboot"
```

## Voorbeeld

Hieronder zie je het maandelijkse uitrolschema na Microsoft Patch Tuesday voor de serveromgeving van `contoso.local`:

```text output
Patchcyclus: 2026-12 (Release: di 2026-12-08) | Norm: Regulier (geen actieve zero-day)

[Ring 0 - Test]     wo 2026-12-09 20:00 | SRV-TST-01.contoso.local (10.20.40.5)   -> OK (geen fouten)
[Ring 1 - Acc]      za 2026-12-12 02:00 | SRV-ACC-01.contoso.local (10.20.30.5)   -> OK (app-check groen)
[Ring 2 - Prod A]   zo 2026-12-13 02:00 | SRV-01.contoso.local (10.20.10.5)       -> Gepland (venster 02:00-05:00)
[Ring 3 - Kritiek]  zo 2026-12-20 02:00 | DC-01 (10.20.10.2), SRV-SQL-01          -> Wacht op RFC-2026-089

Compliance-status vorige cyclus (2026-11): 47/48 servers op peil (97,9%) | 1 uitzondering (legacy-PLC, geïsoleerd VLAN)
```

## Veelvoorkomende fouten

- **Alle clusterleden in dezelfde ring plaatsen:** beide Domain Controllers (`DC-01` en `DC-02`) of alle hypervisornodes in hetzelfde onderhoudsvenster tegelijk laten herstarten, waardoor high-availability teniet wordt gedaan.
- **Alleen het OS patchen en third-party software/firmware vergeten:** Windows en Linux netjes bijwerken, maar randapparatuur zoals VPN-firewalls, hypervisors (ESXi/Proxmox), Java-runtimes en browsers op servers buiten het beleid laten.
- **Snapshots op productiedatabases als langdurige rollback laten staan:** een hypervisor-snapshot vóór het patchen aanmaken en vergeten te verwijderen, waardoor delta-disks groeien en prestaties na enkele dagen instorten (verwijder snapshots uiterlijk na 24-72 uur én gebruik voor AD/SQL altijd applicatiebewuste back-ups).
- **Uitzonderingen niet isoleren of tijdsgebonden vastleggen:** een verouderde server die niet meer gepatcht kan worden stilzwijgend uit de patchgroep halen zonder compenserende maatregelen (zoals netwerksegmentatie/microsegmentatie en een gedocumenteerd uitfaseringsplan).

## Controle achteraf

Draai 48 uur na het laatste onderhoudsvenster een onafhankelijke compliance- en kwetsbaarhedenscan (bijvoorbeeld via Intune/WSUS-rapportage, Ansible-factcheck of een vulnerability scanner zoals OpenVAS/Nessus) om te verifiëren dat ten minste het afgesproken percentage (bijv. 95%+) daadwerkelijk herstart is en op het verwachte build-/kernelniveau draait.
