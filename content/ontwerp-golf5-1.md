---
id: ontwerp-ip-adresplan-supernetting-groeiruimte
title: IP-adresplan ontwerpen met supernetting en groeiruimte
category: ontwerp
subcategory: Netwerkontwerp
description: Ontwerp een schaalbaar RFC 1918 IPv4-adresplan met hiërarchische supernetting en vaste groeiruimte per locatie en functie.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [IPv4, CIDR, VLSM, OSPF, BGP]
tags: [ip-adresplan, supernetting, route-summarization, cidr, vlsm, subnetting, groeiruimte, rfc1918, netwerkontwerp, routingtabel]
wp: [B1-K1-W2, P2-K1-W1]
related: [ip-adresplan-sjabloon, vlan-subnetplan-vlsm, netwerkontwerp-3-tier-collapsed-core, capaciteitsplanning]
status: practice
errorcodes: []
source: RFC 1918 Address Allocation for Private Internets | https://datatracker.ietf.org/doc/html/rfc1918 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit ontwerpmodel bij een nieuw bedrijfsnetwerk, een vestigingsuitbreiding of een samenvoeging van locaties. Een doordacht IP-adresplan voorkomt overlappende subnets bij VPN-koppelingen, houdt routingtabellen klein via route summarization (supernetting) en reserveert direct ruimte voor nieuwe VLAN's zonder hernummering.

## Hiërarchisch adresseringsmodel

Wijs adressen altijd van grof naar fijn toe op binaire grenzen (machten van 2). Kies bij voorkeur het `10.0.0.0/8`-bereik omdat het ruimte biedt voor een vaste structuur per regio, vestiging en functie.

| Niveau | Prefix | Voorbeeld | Doel | Groeireserve |
| :--- | :--- | :--- | :--- | :--- |
| Organisatie | `/8` | `10.0.0.0/8` | Volledig RFC 1918 privé-adresbereik | Meerdere regio's |
| Locatieblok | `/16` | `10.20.0.0/16` | Eén vestiging (bijv. vestiging 20) | 256 `/24`-netwerken |
| Functieblok (Supernet) | `/20` | `10.20.0.0/20` | Infrastructuur en servers | 16 `/24`-netwerken |
| Functieblok (Supernet) | `/20` | `10.20.16.0/20` | Werkplekken en wifi | 16 `/24`-netwerken |
| Functieblok (Supernet) | `/20` | `10.20.32.0/20` | IoT, OT en gebouwbeheer | 16 `/24`-netwerken |
| Transit / Loopbacks | `/22` | `10.20.252.0/22` | Point-to-point `/30` of `/31` en `/32` | Vast bovenaan blok |

Hanteer minimaal 30 tot 50 procent ongebruikte capaciteit per functieblok. Laat achter elk actief `/24`-subnet bij voorkeur het opvolgende `/24`-blok vrij als je verwacht dat een afdeling kan verdubbelen naar een `/23`.

### Ontwerpsjabloon voor vestiging 20 (`10.20.0.0/16`)

```text safe
# Supernet vestiging 20: 10.20.0.0/16 (geadverteerd naar WAN als één summary-route)
#
# Functieblok 1 - Beheer & Servers: 10.20.0.0/20 (10.20.0.0 - 10.20.15.255)
VLAN 10 | 10.20.10.0/24  | Servers productie (GW: 10.20.10.1)
VLAN 11 | 10.20.11.0/24  | Gereserveerd (groeiruimte servers -> uitbreidbaar naar /23)
VLAN 12 | 10.20.12.0/24  | Netwerkbeheer / Out-of-Band (GW: 10.20.12.1)
VLAN 14 | 10.20.14.0/24  | DMZ-services (GW: 10.20.14.1)

# Functieblok 2 - Gebruikers: 10.20.16.0/20 (10.20.16.0 - 10.20.31.255)
VLAN 20 | 10.20.16.0/23  | Werkplekken bekabeld (510 hosts, GW: 10.20.16.1)
VLAN 22 | 10.20.18.0/23  | Zakelijke wifi (510 hosts, GW: 10.20.18.1)
VLAN 24 | 10.20.20.0/23  | Gereserveerd (groeiruimte gebruikers)

# Transit & Loopbacks: 10.20.252.0/22
P2P     | 10.20.252.0/31 | Core-1 <-> Firewall-1
Loopb   | 10.20.255.1/32 | Core-1 Router-ID
```

> [!VERIFIEER] Controleer voor gebruik van `/31`-transitlinks (RFC 3021) of alle betrokken routers, firewalls en cloud-VPN-gateways `/31`-maskers ondersteunen; gebruik anders `/30`.

### Vaste host-conventies binnen elk subnet

Spreek uniforme offsets af zodat elke beheerder een adres direct herkent:

- `.1` t/m `.3`: Default gateway (HSRP/VRRP virtueel IP op `.1`, fysieke routers op `.2` en `.3`)
- `.4` t/m `.19`: Kerninfrastructuur (DNS, DHCP, AD, monitoring, bijvoorbeeld `10.20.10.5`)
- `.20` t/m `.49`: Overige vaste statische servers of netwerkapparatuur
- `.50` t/m `.239`: DHCP-scope voor dynamische clients
- `.240` t/m `.254`: Gereserveerd voor tijdelijke migraties en testen

## Voorbeeld

Hieronder controleert een beheerder of vier opeenvolgende `/24`-subnets netjes kunnen worden samengevat in één `/22`-supernet zonder overlap met het servernetwerk `10.20.10.0/24` waarop `SRV-01.contoso.local` (`10.20.10.5`) draait.

```text output
Supernet-analyse voor contoso.local (Vestiging 20)
--------------------------------------------------
Actief serverblok : 10.20.10.0/24 (host SRV-01 = 10.20.10.5)
Summary-blok      : 10.20.0.0/20  (bereik 10.20.0.0 - 10.20.15.255)
WAN-advertentie   : 10.20.0.0/16  (vervangt 14 losse /24-routes naar 1 route)
Overlap gevonden  : GEEN
Vrije capaciteit  : 68% binnen 10.20.0.0/20
```

## Veelvoorkomende fouten

- **Niet op binaire grenzen uitlijnen:** Een `/22`-supernet mag alleen starten op een veelvoud van 4 in het derde octet (`.0`, `.4`, `.8`, `.12`); een blok `10.20.2.0/22` is ongeldig en veroorzaakt route-lekkage.
- **VLAN-ID en derde octet loskoppelen zonder reden:** Wanneer VLAN 10 op `10.20.47.0/24` zit, kost troubleshooting onnodig veel tijd; koppel VLAN-nummering waar mogelijk aan het derde octet.
- **Geen aaneengesloten reservering voor groei:** Als alle `/24`-blokken direct achter elkaar volgeboekt worden, kun je een volgelopen subnet later niet zonder hernummering vergroten naar `/23`.
- **Standaard thuisbereiken hergebruiken:** `192.168.0.0/24` en `192.168.1.0/24` botsen vrijwel altijd met thuisrouters van medewerkers die via VPN verbinden.

## Controle achteraf

Valideer de berekende netwerkgrenzen en controleer op overlappende routes in de lokale routingtabel of IPAM-export met PowerShell.

```powershell safe
# Controleer huidige routingtabel op ontbrekende samenvatting (te veel losse /24-routes)
Get-NetRoute -AddressFamily IPv4 |
    Where-Object { $_.DestinationPrefix -like "10.20.*" } |
    Sort-Object DestinationPrefix |
    Format-Table DestinationPrefix, NextHop, RouteMetric -AutoSize
```

---
id: ontwerp-backup-immutability-airgap-ransomware-architectuur
title: Ransomware-bestendige back-uparchitectuur met immutability en air-gap
category: ontwerp
subcategory: Continuiteit en Back-up
description: Ontwerp een 3-2-1-1-0 back-uparchitectuur met onveranderlijke opslag (immutability) en air-gap om ransomware-versleuteling van back-ups te blokkeren.
kind: concept
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Back-up, S3 Object Lock, Linux Hardened Repository, WORM, Air-Gap]
tags: [backup, immutability, air-gap, ransomware, 3-2-1-1-0, worm, object-lock, hardened-repository, disaster-recovery, continuiteit]
wp: [B1-K1-W2, P2-K1-W1, P2-K2-W1]
related: [backup-herstelprocedure, disaster-recovery-plan-bcp-sjabloon, technische-risicoanalyse, high-availability-beschikbaarheid-sla-rekenen]
status: practice
errorcodes: []
source: NIST SP 800-209 Security Guidelines for Storage Infrastructure | https://csrc.nist.gov/publications | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze architectuur wanneer je back-ups moet beschermen tegen aanvallers die domeinbeheerrechten hebben verkregen. Traditionele netwerkshares of Windows-back-upservers in Active Directory worden bij een ransomware-aanval vaak als eerste gewist; immutability en air-gapping maken dat technisch onmogelijk.

## De 3-2-1-1-0 regel in lagen

Breid de klassieke 3-2-1-regel uit met één onveranderlijke of offline kopie (`1`) en nul herstelfouten (`0`, aangetoond door geautomatiseerde hersteltests).

| Laag | Media / Technologie | Beschermingstype | RPO / RTO-rol | Beheeridentiteit |
| :--- | :--- | :--- | :--- | :--- |
| Productie | Hypervisor / Storage snapshots | Snelle rollback (niet ransomware-veilig) | Minuten | Productie-AD |
| Kopie 1 (On-site) | Linux Hardened Repository (XFS) | Immutability via `chattr +i` en uitgeschakelde SSH | Primair snel herstel | Losse lokale accounts (geen AD) |
| Kopie 2 (Off-site) | S3-compatibele Object Storage | WORM via S3 Object Lock (Compliance Mode) | Rampenherstel | Apart cloudaccount met hardware-MFA |
| Kopie 3 (Air-gap) | Offline tape (LTO) of logisch gescheiden kluis | Fysieke of tijdsgebonden netwerkscheiding | Laatste redmiddel | Fysieke sleutel / vier-ogenprincipe |

### Principes voor identiteits- en netwerkscheiding

1. **Geen Active Directory-lidmaatschap:** Plaats de back-upserver en opslagnodes in een eigen werkgroep of gescheiden beheer-VLAN met een aparte firewall-policy.
2. **Pull in plaats van push bij air-gap:** Laat de beveiligde opslagkluis data ophalen tijdens een kort tijdvenster en sluit daarna de netwerkpoort automatisch.
3. **Compliance Mode boven Governance Mode:** Kies bij S3 Object Lock voor Compliance Mode zodat zelfs de root-gebruiker van de cloudtenant een retentieperiode niet kan verkorten.

```yaml safe
# Voorbeeld ontwerpbeleid voor 3-2-1-1-0 retentie en immutability
backup_architectuur:
  domein_koppeling: geen_active_directory
  management_vlan: 10.20.12.0/24
  tiers:
    - naam: lokaal_hardened_repo
      technologie: Linux_XFS_Reflink
      retentie_dagen: 14
      immutability_dagen: 14
      ssh_toegang: uitgeschakeld_na_inrichting
    - naam: offsite_object_lock
      technologie: S3_Object_Lock_Compliance
      retentie_dagen: 30
      immutability_dagen: 30
      mfa_verplicht: true
    - naam: maandelijkse_airgap
      technologie: LTO9_Offline_Kluis
      retentie_maanden: 12
      test_herstel: maandelijks_geisoleerde_sandbox
```

> [!VERIFIEER] Exacte benamingen zoals Hardened Repository, Compliance Mode en ondersteunde retentieduur verschillen per back-upleverancier en S3-provider; controleer de actuele documentatie van jouw back-upsoftware.

### Controle op onveranderlijkheidsattribuut (Linux-repository)

Op een Linux Hardened Repository zet de back-upagent het immutable-attribuut op back-upbestanden. Onderstaand commando toont hoe een beheerder via de lokale console controleert of het `i`-attribuut actief is (wijzig dit nooit op actieve back-ups).

```bash safe
# Controleer of het immutable-attribuut (i) op back-upbestanden staat
lsattr /mnt/backup-repo/contoso-prod/
```

## Voorbeeld

Tijdens een hersteltest en audit op de back-upinfrastructuur van `contoso.local` wordt gecontroleerd of de back-up van `SRV-01` (`10.20.10.5`) daadwerkelijk vergrendeld is tegen verwijdering.

```text output
Audit back-upkluis - contoso.local (doelserver: SRV-01 / 10.20.10.5)
--------------------------------------------------------------------
Lokaal repo-attribuut : ----i---------e------- /mnt/backup-repo/SRV-01_2026-12-01.vbk
Verwijderpoging root  : rm: cannot remove 'SRV-01_2026-12-01.vbk': Operation not permitted
S3 Object Lock status : COMPLIANCE | RetainUntilDate: 2027-01-01T00:00:00Z
Hersteltest sandbox   : GESLAAGD (boot + SQL-integriteitscheck in 18 min)
```

## Veelvoorkomende fouten

- **Back-upserver in Active Directory plaatsen:** Zodra een aanvaller Domain Admin wordt, kan deze via GPO of WinRM de hele back-upomgeving uitschakelen of configuraties wissen.
- **SSH of iLO/iDRAC open laten staan:** Een Linux Hardened Repository is niet veilig als een aanvaller via de out-of-band managementinterface (iDRAC/iLO) de hele RAID-array kan formatteren; scherm OOB-netwerken strikt af met aparte MFA.
- **Alleen Governance Mode gebruiken:** In S3 Governance Mode kan een gecompromitteerd beheeraccount met specifieke IAM-rechten de vergrendeling toch omzeilen.
- **Nooit een geïsoleerde hersteltest uitvoeren:** Een onveranderlijke maar corrupte back-up geeft schijnveiligheid; test herstel minimaal maandelijks in een gescheiden netwerksegment.

## Controle achteraf

Verifieer dat de beheerpoorten naar de back-uprepository uitsluitend bereikbaar zijn vanaf de back-upproxy en test een geplande sandbox-restore.

```bash safe
# Controleer dat SSH-daemon op de hardened repository uitgeschakeld is
systemctl is-enabled sshd && systemctl is-active sshd
```

---
id: ontwerp-monitoring-drempelwaarden-alertfatigue-voorkomen
title: Monitoring-drempelwaarden ontwerpen en alert fatigue voorkomen
category: ontwerp
subcategory: Monitoring en Beheer
description: Stel zinvolle drempelwaarden, hysterese en escalatieregels op zodat beheerders alleen uitvoerbare meldingen ontvangen zonder alert fatigue.
kind: procedure
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Prometheus, Zabbix, Alertmanager, SNMP, SLA]
tags: [monitoring, alerting, drempelwaarden, thresholds, alert-fatigue, hysterese, escalatie, zabbix, prometheus, slo]
wp: [B1-K1-W2, B1-K3-W1, P2-K1-W1]
related: [monitoring-alerting-ontwerp, high-availability-beschikbaarheid-sla-rekenen, capaciteitsplanning, runbook-standaardprocedure-sop-sjabloon]
status: practice
errorcodes: []
source: Google SRE Workbook Alerting on SLOs | https://sre.google/workbook/alerting-on-slos/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze ontwerpprocedure bij het inrichten of opschonen van een monitoringsysteem zoals Zabbix, Prometheus of PRTG. Wanneer beheerders honderden valse of niet-urgente waarschuwingen per dag krijgen (alert fatigue), worden echte kritieke storingen gemist.

## Principes voor ruisarme drempelwaarden

1. **Alarmeer op symptomen, niet alleen op oorzaken:** Een gebruiker merkt een trage applicatie of onbereikbare database direct; een korte CPU-piek van 95 procent tijdens een back-up is geen incident.
2. **Elke alert moet uitvoerbaar zijn:** Koppel elke waarschuwing aan een concreet runbook. Als een beheerder er niets mee hoeft te doen, maak er een grafiek of logregel van in plaats van een alert.
3. **Gebruik duurtijd en hysterese:** Eis dat een drempelwaarde gedurende een minimale tijd overschreden blijft (`for: 10m`) en schakel de melding pas uit wanneer de waarde ruim onder de grens zakt (bijvoorbeeld alarm bij 85 procent, herstel onder 75 procent).

| Ernstniveau | Voorbeeldcriterium | Minimale duur | Kanaal | Verwachte actie |
| :--- | :--- | :--- | :--- | :--- |
| Info | Certificaat verloopt binnen 30 dagen | Eenmalig per dag | Ticket / Dashboard | Plannen in regulier onderhoud |
| Warning | Schijfruimte boven 80 procent en stijgend | 15 minuten | Chat / E-mail tijdens kantoortijd | Onderzoek dezelfde werkdag |
| Critical | Dienst onbereikbaar of schijf boven 92 procent | 3 tot 5 minuten | SMS / Pager / Telefoon | Direct oppakken via runbook |
| Dependency / Inhibit | Core-switch of hypervisor down | 1 minuut | Onderdrukt onderliggende VM-alerts | Voorkomt alertstorm |

## Configuratievoorbeeld met duurtijd en onderdrukking

Onderstaand ontwerpvoorbeeld voor Prometheus en Alertmanager voorkomt flapping via `for`, groepeert meldingen per host en onderdrukt waarschuwingen wanneer een kritieke storing op dezelfde server al actief is.

```yaml change
# alert-rules.yml - Voorbeeld met duurtijd en duidelijke runbook-verwijzing
groups:
  - name: infrastructuur-basis
    rules:
      - alert: SchijfBijnaVolWarning
        expr: (1 - (node_filesystem_avail_bytes / node_filesystem_size_bytes)) * 100 > 82
        for: 15m
        labels:
          severity: warning
        annotations:
          summary: "Schijfgebruik boven 82% op {{ $labels.instance }}"
          runbook: "SOP-DISK-01: Controleer logrotatie en oude temp-bestanden"

      - alert: SchijfKritiekVol
        expr: (1 - (node_filesystem_avail_bytes / node_filesystem_size_bytes)) * 100 > 92
        for: 5m
        labels:
          severity: critical
        annotations:
          summary: "Kritiek schijfgebruik boven 92% op {{ $labels.instance }}"
          runbook: "SOP-DISK-02: Maak direct ruimte vrij of vergroot volume"
```

```yaml change
# alertmanager.yml - Groepering en inhibitie om alertstormen te voorkomen
route:
  group_by: ['alertname', 'cluster', 'instance']
  group_wait: 30s
  group_interval: 5m
  repeat_interval: 4h
  receiver: 'beheer-team'

inhibit_rules:
  - source_matchers:
      - severity="critical"
    target_matchers:
      - severity="warning"
    equal: ['instance', 'mountpoint']
```

> [!VERIFIEER] In Zabbix stel je hysterese in met een aparte Recovery-expressie en onderdrukking via Trigger Dependencies; in Prometheus gebruik je `for` en `inhibit_rules` in Alertmanager.

## Voorbeeld

Na het invoeren van duurtijd, onderhoudsvensters en afhankelijkheidsregels op de omgeving `contoso.local` (inclusief `SRV-01` op `10.20.10.5`) daalt het aantal meldingen scherp.

```text output
Maandrapport alert-kwaliteit - contoso.local
--------------------------------------------
Periode vóór tuning  : 1.420 meldingen/week (78% zelfherstellend binnen 3 min)
Periode ná tuning    : 34 meldingen/week (91% leidde tot concrete beheeractie)
Voorbeeld onderdrukt : SRV-01 (10.20.10.5) Warning-alert onderdrukt door Critical-alert
Top-oorzaak opgelost : CPU-pieken tijdens nachtelijke back-up (02:00-03:00) in onderhoudsvenster
```

## Veelvoorkomende fouten

- **Standaardtemplates ongewijzigd aanzetten:** Standaard Sjabloondrempels (zoals CPU boven 70 procent direct melden) veroorzaken direct tientallen valse meldingen per dag.
- **Geen onderhoudsvensters voor patch- en back-upmomenten:** Geplande herstarts tijdens patchbeheer wekken onnodig de consignatiedienst als ze niet automatisch gesilenced worden.
- **Geen topologie-afhankelijkheden instellen:** Wanneer een router of hypervisor uitvalt, ontvangt het team 60 losse servermeldingen in plaats van één duidelijke root-cause-melding.
- **Alerts sturen naar een gedeelde mailbox zonder eigenaar:** Meldingen in een algemene e-mailmap verdwijnen vaak in een regel naar een submap en worden niet opgevolgd.

## Controle achteraf

Valideer de syntaxis van alertregels en beoordeel maandelijks de top 5 meest voorkomende meldingen om ruis direct bij te stellen.

```bash safe
# Valideer Prometheus-alertregels en Alertmanager-configuratie voor uitrol
promtool check rules /etc/prometheus/alert-rules.yml
amtool check-config /etc/alertmanager/alertmanager.yml
```

---
id: ontwerp-werkplek-levenscyclus-vervanging-afvoer-wipe
title: Werkplek-levenscyclus ontwerpen voor inkoop, vervanging en veilige afvoer
category: ontwerp
subcategory: Werkplekbeheer
description: Richt een volledige werkplek-levenscyclus in van standaardisatie en CMDB-registratie tot datavernietiging volgens NIST 800-88 en AVG-verantwoording.
kind: template
platform: Windows 11 / Platformonafhankelijk
difficulty: beginner
tech: [CMDB, Intune, BitLocker, NIST 800-88, ITAD]
tags: [werkplekbeheer, lifecycle, levenscyclus, afvoer, data-wipe, nist-800-88, cmdb, vervanging, avg, itad]
wp: [B1-K1-W2, B1-K1-W3, P2-K2-W1]
related: [avg-gdpr-privacy-voor-it-beheer, capaciteitsplanning, wijzigingsbeheer-rfc-sjabloon, runbook-standaardprocedure-sop-sjabloon]
status: practice
errorcodes: []
source: NIST SP 800-88 Guidelines for Media Sanitization | https://csrc.nist.gov/publications | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit levenscyclusontwerp om werkplekken (laptops, desktops en mobiele apparaten) beheersbaar, betaalbaar en veilig te houden van aanschaf tot afvoer. Een strak proces voorkomt verouderde hardware zonder garantie, zoekgeraakte laptops en datalekken bij doorverkoop of recycling.

## Fasen van de werkplek-levenscyclus

Standaardiseer op maximaal twee tot drie hardwareprofielen (bijvoorbeeld kantoor, power-user en mobiel) en leg voor elke fase een eigenaar en CMDB-status vast.

| Fase | Looptijd / Moment | Kernactiviteiten | CMDB-status | Borging / Bewijs |
| :--- | :--- | :--- | :--- | :--- |
| 1. Inkoop & Registratie | Dag 0 | Hardware-hash aanleveren door leverancier, serienummer in CMDB | `Besteld` -> `Op voorraad` | Factuur en pakbon |
| 2. Uitgifte (Zero-Touch) | Dag 1 | Autopilot/MDM-enrollment, BitLocker-versleuteling, gebruikersoverdracht | `In gebruik` | Digitaal uitleenbewijs |
| 3. Beheer & Onderhoud | Jaar 1 t/m 4 | OS-updates, garantieafhandeling, accucapaciteit monitoren | `In gebruik` / `In reparatie` | MDM compliance-rapport |
| 4. Vervanging (Refresh) | Na 3 tot 5 jaar | Proactieve vervanging via gebruikersprofiel-sync (OneDrive/Cloud) | `Vervanging gepland` | Nieuwe koppeling in CMDB |
| 5. Wipe & Afvoer (ITAD) | Einde levensduur | Ontkoppelen uit MDM/AD, NIST 800-88 wipe of fysieke vernietiging | `Afgevoerd` | Vernietigingscertificaat op serienummer |

### Datavernietiging volgens NIST SP 800-88

Kies de juiste saneringsmethode op basis van opslagtype en hergebruik:

- **Clear:** Logisch overschrijven of MDM-factory reset bij interne heruitgifte binnen dezelfde organisatie.
- **Purge:** Cryptographic Erase (verwijderen van de BitLocker/SED-sleutel gecombineerd met SSD Secure Erase) voor moderne NVMe/SSD's die worden doorverkocht via een gecertificeerde ITAD-partner.
- **Destroy:** Fysiek versnipperen of doorboren van defecte SSD's die niet meer benaderbaar zijn voor softwarematige sanering.

### Sjabloon afvoer- en wipe-checklist

```text safe
# AFVOERFORMULIER WERKPLEK (Bewaartermijn: 5 jaar voor AVG-audit)
Asset-tag / Hostnaam : WKS-042
Serienummer          : PF3K92X1
Gebruiker / Afdeling : Financiën (contoso.local)
BitLocker vooraf     : Actief (XTS-AES 256)
Ontkoppeld uit       : [x] Entra ID / AD  [x] Intune / Autopilot  [x] EDR-console
Saneringsmethode     : NIST 800-88 Purge (NVMe Cryptographic Erase + verificatie)
Uitgevoerd door      : Beheerder IT (datum: 2026-12-02)
ITAD-certificaatnr.  : ITAD-2026-08412 (opgeslagen in CMDB)
```

> [!VERIFIEER] Bij verkoop of afvoer van apparaten die via Windows Autopilot of Apple Business Manager zijn geregistreerd, moet je de hardware-hash altijd eerst vrijgeven uit de tenant; anders blijft het apparaat vergrendeld voor de volgende eigenaar.

## Voorbeeld

Voor de kwartaalvervanging binnen `contoso.local` draait een beheerder een inventarisatie vanaf beheerstation `SRV-01` (`10.20.10.5`) om af te voeren laptops te controleren op BitLocker-status en leeftijd.

```text output
Werkplek-lifecycle controle - contoso.local (bron: SRV-01 / 10.20.10.5)
----------------------------------------------------------------------
Hostnaam | Serienummer | Aanschaf   | Leeftijd | BitLocker | Actie
WKS-041  | PF3K91A0    | 2022-09-14 | 4,2 jaar | Actief    | Vervangen in Q1
WKS-042  | PF3K92X1    | 2022-10-03 | 4,1 jaar | Actief    | Wipe + ITAD-afvoer
WKS-089  | PF4M10B8    | 2025-03-11 | 1,7 jaar | Actief    | Geen actie
```

## Veelvoorkomende fouten

- **Alleen een snelle Windows-format uitvoeren op SSD's:** Door wear-leveling blijven gegevensblokken op flashgeheugen leesbaar; gebruik altijd een hardwarematige Secure Erase of Cryptographic Erase op een vooraf versleutelde schijf.
- **Vergeten het apparaat uit Autopilot of MDM te verwijderen:** Een gerecyclede laptop meldt zich dan bij de koper opnieuw aan op het bedrijfsportaal, wat direct een privacy- en supportprobleem oplevert.
- **Geen registratie van defecte afgevoerde hardware:** Defecte laptops die maanden in een kast liggen zonder CMDB-status `Afgevoerd` vormen een groot risico bij diefstal of AVG-audits.
- **Vervanging ad-hoc pas bij uitval uitvoeren:** Reactief vervangen zorgt voor productiviteitsverlies, hogere spoedkosten en een onvoorspelbaar IT-budget.

## Controle achteraf

Controleer vóór de daadwerkelijke wipe of schijfversleuteling actief is (essentieel voor Cryptographic Erase) en leg het serienummer vast in het afvoerdossier.

```powershell safe
# Verzamel serienummer, model en BitLocker-status voor het CMDB-afvoerdossier
$bios = Get-CimInstance -ClassName Win32_BIOS
$cs   = Get-CimInstance -ClassName Win32_ComputerSystem
$bl   = Get-BitLockerVolume -MountPoint "C:"
[PSCustomObject]@{
    Hostnaam        = $env:COMPUTERNAME
    Model           = $cs.Model
    Serienummer     = $bios.SerialNumber
    BitLockerStatus = $bl.ProtectionStatus
    Versleuteling   = $bl.EncryptionMethod
}
```

---
id: ontwerp-netwerk-nac-segmentatie-gasten-iot-byod
title: Netwerksegmentatie en NAC ontwerpen voor gasten, IoT en BYOD
category: ontwerp
subcategory: Netwerkbeveiliging
description: Ontwerp een veilige toegangscontrole met IEEE 802.1X, RADIUS, MAB en dynamische VLAN-toewijzing voor beheerde werkplekken, BYOD, IoT en gasten.
kind: reference
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [802.1X, RADIUS, MAB, VLAN, NAC]
tags: [nac, 802.1x, radius, mab, segmentatie, vlan, gastennetwerk, iot, byod, zero-trust]
wp: [B1-K1-W2, P2-K1-W1, P2-K1-W2]
related: [vlan-subnetplan-vlsm, ontwerp-ip-adresplan-supernetting-groeiruimte, netwerkontwerp-3-tier-collapsed-core, technische-risicoanalyse]
status: practice
errorcodes: []
source: IEEE 802.1X Port-Based Network Access Control | https://standards.ieee.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit ontwerp wanneer verschillende apparaattypen hetzelfde fysieke netwerk of wifi-platform delen. Met Network Access Control (NAC) en strikte VLAN-segmentatie voorkom je dat een onbeheerde privételefoon, bezoeker of kwetsbare printer toegang krijgt tot kritieke bedrijfsservers.

## Segmentatie- en authenticatiematrix

Bepaal per apparaatcategorie de authenticatiemethode, het toegewezen VLAN en de toegestane verkeersstromen op de firewall.

| Zone / Type | Authenticatie (NAC) | Dynamisch VLAN | Toegestane communicatie | Isolatie |
| :--- | :--- | :--- | :--- | :--- |
| Beheerde werkplek | 802.1X met EAP-TLS (machine- en gebruikerscertificaat) | VLAN 20 (`10.20.16.0/23`) | Interne applicaties, AD, internet via proxy | Standaard ACL |
| BYOD (Privé-apparaten) | 802.1X PEAP of gescheiden SSID met gebruikerslogin | VLAN 30 (`10.20.24.0/23`) | Alleen internet + SaaS (geen toegang tot LAN/AD) | Client isolation aan |
| IoT (Printers, camera's, badges) | MAB (MAC Authentication Bypass) + device profiling | VLAN 40 (`10.20.32.0/24`) | Alleen specifieke print- of VMS-server (whitelisting) | Geen onderling IoT-verkeer |
| Gasten | Captive portal / voucher of PPSK | VLAN 50 (`10.20.40.0/23`) | Alleen HTTP/HTTPS/DNS naar internet | Client isolation + eigen NAT-IP |
| Quarantaine / Fallback | Mislukte authenticatie of non-compliant apparaat | VLAN 99 (`10.20.99.0/24`) | Alleen remediëringsportaal of geen verkeer | Volledig geblokkeerd |

### Gefaseerde uitrol van 802.1X (Monitor Mode eerst)

Schakel 802.1X nooit direct in afdwingende modus (`closed mode`) in op een productienetwerk. Doorloop drie vaste fasen:

1. **Monitor Mode (Open):** Switch stuurt authenticatieverzoeken naar de RADIUS-server, maar laat al het verkeer door. Gebruik de logs om onbekende IoT-apparaten te inventariseren.
2. **Low-Impact Mode:** Pas vooraf gedefinieerde pre-auth ACL's toe (alleen DHCP, DNS en domeinlogin) en schakel dynamische VLAN-toewijzing in voor geverifieerde groepen.
3. **Closed Mode (Enforcement):** Alleen succesvol geauthenticeerde apparaten krijgen toegang; onbekende apparaten belanden automatisch in het quarantaine-VLAN of krijgen geen netwerkverbinding.

```yaml safe
# Voorbeeld NAC-beleidsregels (RADIUS / ClearPass / ISE conceptueel ontwerp)
nac_policies:
  radius_server: 10.20.10.5
  rules:
    - naam: Beheerde_Windows_Werkplek
      voorwaarde: "EAP-TLS geldig AND apparaat in Entra/AD-groep Beheerde-Clients"
      actie: "Accept -> Tunnel-Private-Group-ID = VLAN 20"
    - naam: Goedgekeurde_IoT_Printer
      voorwaarde: "MAB-adres in CMDB-whitelist AND profiel = Netwerkprinter"
      actie: "Accept -> Tunnel-Private-Group-ID = VLAN 40 + dACL Printer-Only"
    - naam: Onbekend_Apparaat_Fallback
      voorwaarde: "Geen 802.1X-respons EN onbekend MAC-adres"
      actie: "Accept -> Tunnel-Private-Group-ID = VLAN 99 (Quarantaine)"
```

> [!VERIFIEER] Exacte switch-CLI voor 802.1X/MAB en ondersteuning voor Downloadable ACL's (dACL) verschillen per leverancier (Cisco IOS-XE, ArubaOS-CX, Juniper Junos); controleer de leveranciersdocumentatie voor poortconfiguratie.

## Voorbeeld

Een authenticatietest tegen de RADIUS-server `SRV-01.contoso.local` (`10.20.10.5`) laat zien hoe een geauthenticeerde werkplek en een onbekend apparaat in verschillende VLAN's worden geplaatst.

```text output
RADIUS NAC-log - SRV-01.contoso.local (10.20.10.5)
--------------------------------------------------
[10:14:02] Port Gi1/0/12 | User: host/WKS-041.contoso.local | Method: EAP-TLS
           Result: Access-Accept | Assigned-VLAN: 20 (Werkplekken)
[10:15:18] Port Gi1/0/19 | MAC: 00:1b:44:11:3a:b7 | Method: MAB | Profile: Printer
           Result: Access-Accept | Assigned-VLAN: 40 (IoT) | dACL: ACL-IOT-PRINT
[10:16:44] Port Gi1/0/24 | MAC: aa:bb:cc:dd:ee:ff | Method: MAB | Profile: Unknown
           Result: Access-Accept | Assigned-VLAN: 99 (Quarantaine)
```

## Veelvoorkomende fouten

- **Vertrouwen op MAB zonder device profiling en strikte ACL:** Een MAC-adres is eenvoudig te spoofen; combineer MAB altijd met apparaatprofilering en een firewallregel die alleen de strikt noodzakelijke serverpoorten toestaat.
- **Gastenverkeer via het zakelijke publieke IP-adres routeren:** Als een gast misbruik pleegt, komt het primaire zakelijke IP-adres op een blacklist; gebruik een apart publiek NAT-IP of gescheiden internetlijn voor het gastennetwerk.
- **Geen fallback-strategie bij uitval van de RADIUS-server:** Zonder tweede redundante RADIUS-server en een doordachte `critical VLAN`-instelling op switches valt het hele kantoor stil tijdens onderhoud aan de NAC-server.
- **IoT-apparaten onderling laten communiceren:** Eén gehackte slimme thermostaat kan zonder client isolation of microsegmentatie direct andere apparaten in hetzelfde VLAN scannen en overnemen.

## Controle achteraf

Test de bereikbaarheid en beleidsuitkomst van de RADIUS-server met een testverzoek en verifieer op de firewall dat verkeer vanuit gast-, BYOD- en IoT-VLAN's richting het servernetwerk `10.20.10.0/24` wordt geblokkeerd.

```bash safe
# Test RADIUS-authenticatie en controleer geretourneerde VLAN-attributen (FreeRADIUS radtest)
radtest test-byod "TijdelijkWachtwoord" 10.20.10.5 1812 "SharedSecretTest"
```
