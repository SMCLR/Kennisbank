---
id: ontwerp-zero-touch-deployment-windows-linux-fleet
title: Zero-touch deployment ontwerpen voor Windows- en Linux-werkstations
category: ontwerp
subcategory: Werkplek- en endpointontwerp
description: Ontwerprichtlijn en sjabloon voor geautomatiseerde uitrol van Windows- en Linux-endpoints zonder handmatige installatie.
kind: template
platform: Windows 11 / Linux (Ubuntu, RHEL)
difficulty: gevorderd
tech: [Windows Autopilot, Microsoft Intune, cloud-init, iPXE, Ansible]
tags: [zero-touch, autopilot, intune, cloud-init, kickstart, pxe, ipxe, endpoint-deployment, werkplekuitrol, provisioning, mdm, fleet-management]
wp: [B1-K1-W2, B1-K1-W3, P2-K1-W1]
related: [ontwerp-gebruikersbeheer-lifecycle-hr-koppeling, ontwerp-databescherming-encryptie-at-rest-in-transit, migratieplan-opstellen, runbook-standaardprocedure-sop-sjabloon]
status: practice
errorcodes: []
source: Microsoft Windows Autopilot & cloud-init documentatie | https://learn.microsoft.com/en-us/autopilot/overview | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit ontwerp wanneer je tientallen tot honderden Windows- en Linux-werkstations uniform wilt uitrollen zonder handmatige USB-installaties of dikke golden images. Een nieuwe laptop of desktop wordt direct vanuit de leverancier of via het netwerk automatisch ingericht met beleid, schijfversleuteling en standaardapplicaties.

## Architectuur per besturingssysteem

Een hybride vloot vraagt om twee gestandaardiseerde uitrolstraten die aansluiten op hetzelfde identiteits- en beveiligingsbeleid.

| Ontwerponderdeel | Windows-vloot (Autopilot + Intune) | Linux-vloot (iPXE + Autoinstall/cloud-init) | Doel |
| --- | --- | --- | --- |
| Hardware-registratie | Hardware Hash door leverancier uploaden naar Intune | MAC-adres of serienummer in DHCP/iPXE-inventaris | Apparaat koppelen aan organisatie |
| OS-installatie | Voorgeinstalleerde OEM Windows 11 Pro/Enterprise | Netwerkboot via iPXE met Ubuntu Autoinstall of Kickstart | Geen handmatige installatie |
| Identiteit en join | Automatische Microsoft Entra ID Join tijdens OOBE | SSSD/Realm join of Entra/LDAP-integratie via Ansible | Centraal inloggen |
| Configuratie en apps | Intune Configuration Profiles en Win32-apps | cloud-init gevolgd door Ansible Pull-playbook | Consistente baseline |
| Schijfversleuteling | BitLocker met automatische sleutelopslag in Entra ID | LUKS2 met TPM2-binding en escrow-sleutel | Bescherming bij verlies/diefstal |

## Voorbeeldconfiguratie

Voor bestaande Windows-testsystemen exporteer je de hardware hash voordat je het apparaat aan een Autopilot-profiel koppelt:

```powershell safe
Install-Script -Name Get-WindowsAutopilotInfo -Force
Get-WindowsAutopilotInfo.ps1 -OutputFile C:\Temp\autopilot-hashes.csv -GroupTag "WKS-Kantoor-NL"
```

Voor Linux-werkstations leg je de onbemande installatie vast in een `user-data`-bestand voor Ubuntu Autoinstall met een automatische Ansible-bootstrap:

```yaml change
#cloud-config
autoinstall:
  version: 1
  locale: nl_NL.UTF-8
  keyboard:
    layout: us
  identity:
    hostname: wks-lnx-template
    username: beheer
    password: "$6$VervangDoorSha512HashUitMkpasswd"
  storage:
    layout:
      name: lvm
      sizing-policy: all
      password: "VervangViaVaultInjection"
  ssh:
    install-server: true
    allow-pw: false
  packages:
    - ansible
    - curl
    - tpm2-tools
  late-commands:
    - curtin in-target -- ansible-pull -U https://git.contoso.local/it/linux-baseline.git site.yml
```

> [!VERIFIEER] Controleer vooraf of de juiste Microsoft Intune- en Entra ID P1-licenties aanwezig zijn voor automatische inschrijving en of de Ubuntu Autoinstall-syntaxis exact aansluit op de gebruikte LTS-release (22.04 versus 24.04).

## Voorbeeld

Onderstaande uitvoer toont een gesimuleerde uitrolstatus op provisioning-server `SRV-01.contoso.local` (`10.20.10.5`) voor twee werkstations in de pilotring:

```text output
[2026-12-02 09:14:02] Provisioning-controller SRV-01.contoso.local (10.20.10.5)
[OK] WKS-WIN-014 | Autopilot-profiel: WKS-Kantoor-NL | EntraJoin: Geslaagd | BitLocker: Actief | Duur: 14m22s
[OK] WKS-LNX-021 | iPXE Ubuntu 24.04 LTS | LUKS2+TPM2: Actief | Ansible baseline: 18/18 ok | Duur: 09m47s
Samenvatting pilotring: 2/2 endpoints compliant en gereed voor overdracht.
```

## Veelvoorkomende fouten

- **TPM 2.0 of Secure Boot uitgeschakeld in BIOS/UEFI**: hierdoor falen Autopilot self-deploying modus, BitLocker en LUKS2-TPM-binding.
- **Uitgaande firewall-URL's geblokkeerd op het uitrol-VLAN**: Intune-endpoints of interne Linux-mirrors zijn onbereikbaar tijdens de eerste start.
- **Wachtwoorden in platte tekst in `user-data`**: gebruik altijd gehashte wachtwoorden, SSH-sleutels of een geheime kluis tijdens provisioning.
- **Uitrollen zonder pilotring**: een foutief driverpakket of beveiligingsprofiel raakt direct alle nieuwe werkplekken in plaats van eerst 5 testtoestellen.

## Controle achteraf

Verifieer direct na de eerste aanmelding op een Windows- en Linux-pilotwerkstation dat registratie en provisioning zonder fouten zijn afgerond:

```powershell safe
dsregcmd /status | Select-String "AzureAdJoined|TenantName|MDMUrl"
```

```bash safe
cloud-init status --long
```
---
id: ontwerp-netwerk-redundantie-dual-isp-dual-firewall
title: Netwerkredundantie ontwerpen met dual-ISP en dual-firewall
category: ontwerp
subcategory: Netwerkarchitectuur
description: Ontwerpmodel voor een hoogbeschikbare internetrand met twee onafhankelijke ISP-lijnen en een actief-passief firewallcluster.
kind: reference
platform: Platformonafhankelijk (FortiGate, pfSense, Palo Alto, Cisco)
difficulty: gevorderd
tech: [BGP, SD-WAN, HA-Cluster, VRRP/CARP, LACP]
tags: [dual-isp, dual-firewall, high-availability, failover, bgp, sd-wan, ha-cluster, vrrp, netwerkredundantie, spof, wan-failover, uptime]
wp: [B1-K1-W2, P2-K1-W1, P2-K1-W2]
related: [netwerkontwerp-3-tier-collapsed-core, high-availability-beschikbaarheid-sla-rekenen, ip-adresplan-sjabloon, monitoring-alerting-ontwerp]
status: practice
errorcodes: []
source: RFC 5798 VRRP & Enterprise WAN Edge Design | https://www.rfc-editor.org/rfc/rfc5798 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit ontwerp om Single Points of Failure (SPOF) aan de internetrand weg te nemen voor locaties waar uitval van internet, VPN of clouddiensten direct tot bedrijfsstilstand leidt. Zowel een lijnstoring bij een provider als hardware-uitval van een firewall wordt automatisch opgevangen.

## Ontwerplagen en faalscenario's

Elke laag tussen de straatbekabeling en het interne core-netwerk moet redundant zijn uitgevoerd en gescheiden worden gevoed.

| Component | Primaire uitvoering | Secundaire uitvoering | Failover-mechanisme | Streefwaarde schakeltijd |
| --- | --- | --- | --- | --- |
| WAN-verbinding | ISP-1 zakelijk glasvezel (hoofdinvoer) | ISP-2 glasvezel of 5G via gescheiden trace | SD-WAN SLA-probe of BGP | 5 tot 15 seconden |
| WAN-distributie | WAN-SW-01 (VLAN ISP-1 en ISP-2) | WAN-SW-02 of directe dubbele poorten op CPE | Gescheiden patchpaden | Direct via firewall-link |
| Firewall-laag | FW-01 (Active / Primary) | FW-02 (Passive / Secondary) | HA-heartbeat met stateful session sync | 1 tot 3 seconden |
| LAN-uplink | LACP-trunk naar CORE-SW-01 | LACP-trunk naar CORE-SW-02 (MC-LAG/Stack) | Link-aggregatie en STP/MCLAG | Onder 1 seconde |
| Stroomvoorziening | UPS-A / voedingsgroep A | UPS-B / voedingsgroep B | Dual PSU en gescheiden noodstroom | 0 seconden |

## Topologie en SLA-beleid

Zorg dat beide firewalls beide ISP-lijnen kunnen bereiken, anders kan `FW-02` bij een failover geen gebruik maken van `ISP-1`:

```text safe
  [ISP-1 Glasvezel]             [ISP-2 Gescheiden trace]
          |                                |
    [WAN-SW-01] ===================== [WAN-SW-02]
      |       \                       /       |
      |        \                     /        |
   [FW-01 Active] === HA Sync === [FW-02 Passive]
      |        \                     /        |
   [CORE-SW-01] ==== MC-LAG ==== [CORE-SW-02]
```

Leg de drempelwaarden voor automatische WAN-failover expliciet vast in het SD-WAN-profiel:

```yaml change
sdwan_sla_policy:
  name: "SLA-Zakelijk-Internet"
  probe_protocol: "ICMP-en-DNS"
  probe_targets:
    - "1.1.1.1"
    - "9.9.9.9"
  interval_ms: 1000
  fail_after_missed: 3
  recover_after_success: 5
  thresholds:
    max_latency_ms: 60
    max_jitter_ms: 15
    max_packet_loss_pct: 2
  failover_action: "Schakel naar ISP-2 en heronderhandel IPsec-tunnels"
```

> [!VERIFIEER] Controleer per firewall-leverancier of voor de passieve HA-node een aparte support- en UTM-licentie vereist is en of voor inkomend verkeer eigen PI-adresruimte met BGP nodig is of dat dual-NAT met failover-DNS volstaat.

## Voorbeeld

Statusoverzicht op beheerhost `SRV-01.contoso.local` (`10.20.10.5`) tijdens een geplande failover-test van het cluster:

```text output
Clusterstatus contoso.local (beheer-IP 10.20.10.5 -> FW-cluster 10.20.10.1):
HA-modus      : Active-Passive (Stateful Sync: In-Sync, Heartbeat: OK)
Primary       : FW-01 (uptime 94d, CPU 18%, sessies 4120)
Secondary     : FW-02 (uptime 94d, CPU 4%, sessies gesynchroniseerd 4120)
WAN1 (ISP-1)  : DOWN (3/3 SLA-probes gemist op 1.1.1.1)
WAN2 (ISP-2)  : UP   (latency 11 ms, loss 0.0%, actief voor standaardroute)
Failover-tijd : 3.4 seconden; actieve VPN-tunnel hersteld binnen 9 seconden.
```

## Veelvoorkomende fouten

- **Beide ISP-lijnen via dezelfde straatkast of invoerbuis**: graafschade legt alsnog beide verbindingen tegelijk plat.
- **Stateful session sync vergeten of over het reguliere LAN laten lopen**: lopende sessies breken af bij failover of synchronisatieverkeer raakt overbelast.
- **ISP-modems op hetzelfde stekkerblok aansluiten**: uitval van een enkele UPS maakt beide WAN-lijnen onbereikbaar.
- **Failover nooit fysiek testen**: een vergeten statische route, NAT-regel of firewall-ACL op `ISP-2` komt pas aan het licht tijdens een echte storing.

## Controle achteraf

Voer een gecontroleerde uitvaltest uit buiten kantoortijd door eerst de WAN1-poort en daarna de stroom van `FW-01` te onderbreken, en controleer de actieve route vanaf een werkstation of beheerserver:

```bash safe
traceroute -n -m 5 1.1.1.1
```
---
id: ontwerp-databescherming-encryptie-at-rest-in-transit
title: Databescherming ontwerpen met encryptie at-rest en in-transit
category: ontwerp
subcategory: Informatiebeveiliging en privacy
description: Ontwerpkader voor versleuteling van opgeslagen gegevens en netwerkverkeer inclusief sleutelbeheer en AVG-borging.
kind: reference
platform: Platformonafhankelijk (Windows, Linux, Databases, Web)
difficulty: gemiddeld
tech: [TLS 1.3, BitLocker, LUKS2, AES-256, KMS]
tags: [encryptie, at-rest, in-transit, tls, bitlocker, luks, aes-256, sleutelbeheer, kms, avg, gdpr, databescherming, pki]
wp: [B1-K1-W2, B1-K2-W2, P2-K1-W1]
related: [avg-gdpr-privacy-voor-it-beheer, technische-risicoanalyse, ontwerp-capaciteitsmodel-storage-groei-retentie, backup-herstelprocedure]
status: general
errorcodes: []
source: NCSC ICT-beveiligingsrichtlijnen voor TLS | https://www.ncsc.nl/documenten/publicaties/2021/januari/19/ict-beveiligingsrichtlijnen-voor-transport-layer-security-2.1 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit ontwerpkader om persoonsgegevens en vertrouwelijke bedrijfsinformatie aantoonbaar te beschermen tegen afluisteren op het netwerk (in-transit) en diefstal van schijven, laptops of backups (at-rest). Hiermee geef je concreet invulling aan passende technische maatregelen volgens AVG artikel 32.

## Encryptiematrix per infrastructuurlaag

Een sluitend ontwerp versleutelt data over de volledige levenscyclus en scheidt de opslag van sleutels van de versleutelde gegevens.

| Laag | Type | Aanbevolen standaard | Sleutelbeheer | Herstelvoorwaarde |
| --- | --- | --- | --- | --- |
| Werkstations | At-rest | BitLocker (XTS-AES-256) of LUKS2 | TPM 2.0 met escrow in Entra ID / AD / Vault | Herstelsleutel opvraagbaar door beheer |
| Servers en SAN | At-rest | SED / Storage-encryptie (AES-256) | Extern KMS (KMIP) buiten de array | KMIP-cluster redundant en geback-upt |
| Databases | At-rest | TDE of versleuteld bestandssysteem | Gescheiden Master Key in KMS/HSM | Master Key geborgd voor DR-herstel |
| Backups | At-rest | Client-side AES-256 + immutability | Wachtwoordzin in fysieke kluis + password vault | Hersteltest op losse server zonder productie-KMS |
| Netwerk extern en intern | In-transit | TLS 1.3 (minimaal TLS 1.2 met AEAD), IPsec/WireGuard | Interne PKI of ACME met korte looptijd | Automatische vernieuwing en vervaldatum-alerts |

## Beleidsbaseline voor encryptie en sleutelrotatie

Leg toegestane protocollen, sleutellengtes en rotatietermijnen eenduidig vast zodat applicatie- en infrastructuurteams dezelfde norm hanteren:

```yaml change
encryption_baseline:
  in_transit:
    minimum_tls: "1.2"
    preferred_tls: "1.3"
    disallowed_protocols: ["SSLv3", "TLSv1.0", "TLSv1.1", "HTTP-plain", "SMB1"]
    internal_east_west_tls: true
    certificate_max_days: 397
    renewal_alert_days: 30
  at_rest:
    cipher: "AES-256-GCM of XTS-AES-256"
    key_storage: "Gescheiden KMS of Entra ID escrow"
    key_rotation_months: 12
    backup_encryption: "Verplicht voor on-site en off-site kopieen"
```

> [!VERIFIEER] Controleer per databaseserver of Transparent Data Encryption (TDE) binnen de huidige licentie valt (bijvoorbeeld SQL Server Standard versus Enterprise) en toets bij verouderde interne applicaties of TLS 1.3 volledig wordt ondersteund voordat TLS 1.2 wordt uitgefaseerd.

## Voorbeeld

Verificatie-uitvoer op applicatieserver `SRV-01.contoso.local` (`10.20.10.5`) waarbij zowel de TLS-verbinding als de LUKS2-schijfversleuteling wordt gecontroleerd:

```text output
--- TLS-controle https://app.contoso.local (10.20.10.5:443) ---
Protocol  : TLSv1.3
Cipher    : TLS_AES_256_GCM_SHA384
Certificaat geldig tot: 2027-06-15 (resterend: 195 dagen)

--- Schijfversleuteling /dev/nvme0n1p3 op SRV-01.contoso.local ---
Version   : 2 (LUKS2)
Cipher    : aes-xts-plain64 (Key size: 512 bits -> XTS-AES-256)
Keyslots  : 0: luks2 (escrow-key), 1: systemd-tpm2 (actief)
```

## Veelvoorkomende fouten

- **Encryptiesleutels op dezelfde schijf of in dezelfde backup opslaan als de data**: een aanvaller die de backup steelt kan de data direct ontsleutelen.
- **BitLocker inschakelen zonder centrale escrow**: bij een moederbordvervanging of BIOS-update is de schijf onleesbaar en gaat data verloren.
- **Intern netwerkverkeer onversleuteld laten**: wachtwoorden en databasetabellen tussen web- en databaseserver zijn dan met packet capture op het LAN uit te lezen.
- **Vergeten om certificaatvervaldata te monitoren**: een verlopen TLS-certificaat veroorzaakt plotselinge uitval van applicaties en API-koppelingen.

## Controle achteraf

Controleer op Linux-servers de actieve TLS-onderhandeling en op Windows-endpoints de BitLocker-beveiligingsstatus:

```bash safe
openssl s_client -connect 10.20.10.5:443 -servername app.contoso.local -brief </dev/null
```

```powershell safe
manage-bde -status C:
```
---
id: ontwerp-gebruikersbeheer-lifecycle-hr-koppeling
title: Gebruikersbeheer en identity lifecycle ontwerpen met HR-koppeling
category: ontwerp
subcategory: Identity en Access Management
description: Ontwerp van het Joiner-Mover-Leaver-proces met automatische koppeling tussen het HR-systeem, Active Directory en cloud-identiteiten.
kind: procedure
platform: Windows Server AD / Microsoft Entra ID / HR-API
difficulty: gemiddeld
tech: [Active Directory, Microsoft Entra ID, RBAC, SCIM, PowerShell]
tags: [iam, jml, joiner-mover-leaver, hr-koppeling, provisioning, deprovisioning, rbac, active-directory, entra-id, lifecycle, audit, gebruikersbeheer]
wp: [B1-K1-W2, B1-K2-W2, P2-K1-W2]
related: [ontwerp-zero-touch-deployment-windows-linux-fleet, avg-gdpr-privacy-voor-it-beheer, technische-risicoanalyse, wijzigingsbeheer-rfc-sjabloon]
status: practice
errorcodes: []
source: Microsoft Entra ID HR-driven provisioning documentatie | https://learn.microsoft.com/en-us/entra/identity/app-provisioning/plan-cloud-hr-provision | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit ontwerp om handmatige accountaanvragen, achtergebleven spookaccounts en opgestapelde rechten (privilege creep) te voorkomen. Het HR-systeem fungeert als enige bron van waarheid (Single Source of Truth) en stuurt automatisch het aanmaken, wijzigen en blokkeren van gebruikersaccounts aan.

## Joiner-Mover-Leaver (JML) ontwerptabel

Elke personeelsmutatie in HR leidt tot een voorspelbare, herhaalbare actie in Active Directory en Microsoft Entra ID op basis van functierollen (RBAC).

| Fase | HR-trigger | Actie in AD en Entra ID | Rechten en licenties | Audit en nazorg |
| --- | --- | --- | --- | --- |
| Joiner | Nieuw contract (7 dagen voor startdatum) | Account aanmaken in juiste OU, standaard uitgeschakeld tot startdag | Functiegroep (RBAC) en basislicentie toewijzen | Welkomstmail naar manager met activatiestap |
| Mover | Wijziging afdeling of functietitel | Attributen bijwerken en account verplaatsen naar nieuwe OU | Oude functiegroepen intrekken, nieuwe groepen toekennen | Logboekregel voor hercertificering rechten |
| Leaver | Einddatum contract (17:00 laatste werkdag) | Account uitschakelen, sessies en tokens intrekken, naar `OU=UitDienst` | Alle beveiligingsgroepen en licenties vrijgeven | Mailbox omzetten naar gedeeld, verwijderen na 90 dagen |
| Extern / Stagiair | Einddatum inhuurregistratie | Account voorzien van harde `AccountExpirationDate` | Alleen minimale projectgroep (least privilege) | Manager ontvangt melding 14 dagen voor verloop |

## Attributenmapping en deprovisioning-script

Definieer de veldkoppeling tussen HR en de directory voordat je de synchronisatie activeert:

```yaml safe
hr_to_ad_mapping:
  EmployeeID: "employeeNumber"
  FirstName: "givenName"
  LastName: "sn"
  Department: "department"
  JobTitle: "title"
  ManagerID: "manager"
  EndDate: "AccountExpirationDate"
  RoleRule: "GRP-RBAC-{Department}-{JobTitle}"
```

Wanneer een Leaver-gebeurtenis wordt verwerkt op beheerserver `SRV-01.contoso.local`, zorgt een idempotent PowerShell-script voor directe blokkade en opschoning:

```powershell change admin
$SamAccountName = "j.devries"
$UitDienstOU = "OU=UitDienst,DC=contoso,DC=local"

Disable-ADAccount -Identity $SamAccountName
Set-ADUser -Identity $SamAccountName -Description "Uit dienst per 2026-12-02 via HR-sync"
$Groepen = (Get-ADUser $SamAccountName -Properties MemberOf).MemberOf
foreach ($Groep in $Groepen) {
    Remove-ADGroupMember -Identity $Groep -Members $SamAccountName -Confirm:$false
}
Get-ADUser $SamAccountName | Move-ADObject -TargetPath $UitDienstOU
```

> [!VERIFIEER] Controleer welk koppelingstype jouw HR-pakket ondersteunt (native Entra ID-connector zoals Workday/SuccessFactors, Inbound Provisioning API of een beveiligde SCIM/REST-middleware) en of Entra ID P1/P2- of Governance-licenties vereist zijn.

## Voorbeeld

Uitvoer van een gesimuleerde nachtelijke HR-synchronisatie (dry-run en uitvoering) op `SRV-01.contoso.local` (`10.20.10.5`):

```text output
[2026-12-02 02:00:05] HR-IAM Sync gestart op SRV-01.contoso.local (10.20.10.5)
[JOINER] EMP-10482 (s.bakker)   -> Aangemaakt in OU=Verkoop | Groep: GRP-RBAC-Verkoop-Adviseur | Start: 2026-12-09
[MOVER]  EMP-10219 (m.jansen)   -> Verwijderd: GRP-RBAC-Support | Toegevoegd: GRP-RBAC-Systeembeheer
[LEAVER] EMP-10094 (j.devries)  -> Uitgeschakeld | 6 groepen ingetrokken | Verplaatst naar OU=UitDienst
Samenvatting: 3 mutaties verwerkt, 0 fouten, auditlog opgeslagen in C:\Logs\iam-sync-20261202.csv
```

## Veelvoorkomende fouten

- **HR voert een einddatum pas achteraf in**: het account blijft dagen of weken actief na vertrek; maak tijdige registratie onderdeel van de HR-SLA.
- **Bij een Mover alleen nieuwe rechten toevoegen**: de medewerker behoudt toegang tot oude afdelingsmappen en applicaties, wat leidt tot ongeoorloofde toegang.
- **Accounts direct definitief verwijderen bij uitdiensttreding**: auditsporen, gedeelde mailboxen en OneDrive-overdracht gaan verloren; kies voor eerst blokkeren en pas na 90 dagen verwijderen.
- **Externen en stagiairs buiten de koppeling houden**: maak een verplichte registratiestroom met maximale geldigheid van 6 maanden en een interne eigenaar.

## Controle achteraf

Draai wekelijks een controle op actieve accounts waarvan de einddatum is verstreken of die meer dan 90 dagen niet hebben aangemeld:

```powershell safe
Search-ADAccount -AccountInactive -TimeSpan 90.00:00:00 -UsersOnly |
    Where-Object { $_.Enabled -eq $true } |
    Select-Object SamAccountName, LastLogonDate, DistinguishedName
```
---
id: ontwerp-capaciteitsmodel-storage-groei-retentie
title: Capaciteitsmodel opstellen voor storage, datagroei en retentie
category: ontwerp
subcategory: Capaciteits- en infrastructuurplanning
description: Rekenmodel en ontwerpsjabloon om benodigde opslagcapaciteit, RAID-overhead, jaarlijkse groei en backupretentie te onderbouwen.
kind: template
platform: Platformonafhankelijk (SAN, NAS, Hypervisor, Backup)
difficulty: gemiddeld
tech: [RAID, ZFS, Veeam, Storage-sizing, GFS-retentie]
tags: [capaciteitsmodel, storage-sizing, datagroei, retentie, gfs, raid-overhead, backup-capaciteit, iops, capaciteitsplanning, opslagontwerp, tco, headroom]
wp: [B1-K1-W1, B1-K1-W2, P2-K1-W1]
related: [capaciteitsplanning, backup-herstelprocedure, disaster-recovery-plan-bcp-sjabloon, ontwerp-databescherming-encryptie-at-rest-in-transit]
status: practice
errorcodes: []
source: Veeam Capacity Planning & Storage Sizing Guidelines | https://bp.veeam.com/vbr/2_Design_Structures/D_Veeam_Components/D_backup_repositories/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit capaciteitsmodel om een investeringsvoorstel voor primaire storage (SAN, NAS of hypervisorcluster) en backup-opslag cijfermatig te onderbouwen voor een afschrijftermijn van 3 tot 5 jaar. Zo voorkom je tussentijdse capaciteitstekorten zonder onnodig veel opslag in te kopen.

## Invoerparameters van het rekenmodel

Verzamel eerst betrouwbare uitgangswaarden uit monitoring en de eisen van de opdrachtgever voordat je schijven of repositories dimensioneert.

| Parameter | Symbool | Richtwaarde MKB/Enterprise | Toelichting |
| --- | --- | --- | --- |
| Huidige gebruikte data | `D0` | Actuele meting in TiB | Werkelijk verbruik inclusief VM-disks en databases |
| Jaarlijkse datagroei | `g` | 15% tot 25% per jaar | Gebaseerd op historisch verbruik en geplande projecten |
| Afschrijftermijn | `n` | 3 tot 5 jaar | Standaard levensduur van opslaghardware |
| Veiligheidsmarge (headroom) | `h` | 20% tot 25% | Ruimte voor snapshots, thin provisioning en prestatiebehoud |
| RAID-efficientie | `r` | Bijv. 0,80 (RAID 6 met 10 schijven) | Fractie netto ruimte na parity of mirroring (RAID 10 = 0,50) |
| Dagelijkse wijzigingsgraad | `c` | 3% tot 7% per dag | Aandeel gewijzigde blokken voor incrementele backups |
| Compressie- en dedupfactor | `k` | 1,3 tot 1,8 (conservatief) | Afhankelijk van bestandstype; laag voor video en versleutelde data |

## Rekenformules en sizing-script

Hanteer onderstaande formules voor zowel primaire opslag als een GFS-backuprepository (Grandfather-Father-Son):

```text safe
1. Data na n jaar           : Dn     = D0 * (1 + g)^n
2. Benodigde netto opslag   : Netto  = Dn / (1 - h)
3. Benodigde bruto TiB      : Bruto  = Netto / r
4. Omrekening TiB naar TB   : BrutoTB = Bruto * 1.0995  (leveranciers verkopen in decimale TB)
5. Backup GFS (vereenvoudigd):
   RepoTiB = ((AantalFulls * Dn) + (AantalInc * Dn * c)) / k / (1 - h)
```

Met onderstaand PowerShell-script reken je scenario's reproduceerbaar door voor het ontwerpdocument:

```powershell safe
$D0 = 12.0       # Huidige data in TiB
$g  = 0.20       # 20% jaarlijkse groei
$n  = 4          # Looptijd 4 jaar
$h  = 0.20       # 20% headroom
$r  = 0.80       # RAID 6 (8 data + 2 parity)
$c  = 0.05       # 5% dagelijkse change rate
$k  = 1.50       # Conservatieve compressie/dedup

$Dn      = $D0 * [math]::Pow((1 + $g), $n)
$Netto   = $Dn / (1 - $h)
$BrutoTiB = $Netto / $r
$BrutoTB  = $BrutoTiB * 1.0995

# GFS: 14 dagen inc, 4 week-fulls, 12 maand-fulls (met fast clone telt full deels mee; conservatief 4 volle kopieen)
$RepoTiB = ((4 * $Dn) + (30 * $Dn * $c)) / $k / (1 - $h)

[PSCustomObject]@{
    DataNaJaarTiB = [math]::Round($Dn, 2)
    NettoTiB      = [math]::Round($Netto, 2)
    BrutoTiB      = [math]::Round($BrutoTiB, 2)
    BrutoTB       = [math]::Round($BrutoTB, 2)
    BackupRepoTiB = [math]::Round($RepoTiB, 2)
}
```

> [!VERIFIEER] Controleer bij het gekozen backup- en bestandssysteem (zoals ReFS of XFS met Fast Clone / block cloning) hoeveel ruimte synthetische GFS-fulls daadwerkelijk innemen en houd rekening met verplichte hot spares die buiten de bruikbare RAID-capaciteit vallen.

## Voorbeeld

Uitvoer van het capaciteitsmodel voor opslagserver `SRV-01.contoso.local` (`10.20.10.5`) bij 12 TiB startdata, 20% groei over 4 jaar, 20% headroom en RAID 6:

```text output
Capaciteitsberekening SRV-01.contoso.local (10.20.10.5) - horizon 4 jaar
------------------------------------------------------------------------
DataNaJaarTiB : 24.88 TiB
NettoTiB      : 31.10 TiB   (inclusief 20% headroom voor snapshots en pieken)
BrutoTiB      : 38.88 TiB   (bij RAID 6, 80% efficientie)
BrutoTB       : 42.75 TB    (minimaal benodigde bruto schijfcapaciteit excl. hot spare)
BackupRepoTiB : 114.05 TiB  (GFS-retentie met 5% change rate en factor 1.5 compressie)
```

## Veelvoorkomende fouten

- **TB (decimaal) en TiB (binair) door elkaar halen**: een schijf van 10 TB levert circa 9,09 TiB op, wat bij grote arrays al snel tot 10% tekort leidt.
- **Opslag tot 100% volplannen**: bestandssystemen zoals ZFS en VMFS verliezen sterk aan schrijfprestaties boven 80% bezetting en laten dan geen snapshots meer toe.
- **Te hoge deduplicatieratio aannemen**: voor versleutelde databases, PDF's, foto's en video ligt de werkelijke besparing vaak rond 1,0 tot 1,2.
- **Alleen gigabytes rekenen en IOPS vergeten**: een array met grote HDD's kan genoeg ruimte hebben maar vastlopen op willekeurige lees- en schrijfoperaties tijdens backupvensters.

## Controle achteraf

Vergelijk elk kwartaal het werkelijke schijfverbruik met de prognose uit het capaciteitsmodel en stel waarschuwingen in bij 75% en 85% bezetting:

```bash safe
df -h --output=source,size,used,avail,pcent /srv/data /srv/backup
```
