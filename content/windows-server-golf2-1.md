---
id: windows-server-ipam-ip-adresbeheer-concept
title: IPAM IP-adresbeheer concept en GPO-provisioning
category: windows-server
subcategory: Netwerkbeheer
description: Uitleg van Windows Server IPAM voor centraal beheer, ontdekking en auditing van IP-adressen, DHCP-scopes en DNS-zones in een Active Directory-domein.
kind: concept
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, IPAM, PowerShell, DHCP, DNS]
tags: [ipam, ip-adresbeheer, ip address management, dhcp, dns, subnetbeheer, adresruimte, gpo-provisioning, powershell, windows-server, auditing, netwerkbeheer]
wp: [B1-K1-W2, B1-K2-W1, P2-K1-W2]
related: [dhcp-scope-beheren, dns-server-zones-records, gpo-beheer-powershell, windows-server-nps-8021x-radius-policies]
status: general
errorcodes: []
source: Microsoft Learn - IP Address Management (IPAM) | https://learn.microsoft.com/en-us/windows-server/networking/technologies/ipam/ipam-top | unverified | niet live gecontroleerd (2026-12)
---

## Doel

IP Address Management (IPAM) biedt in Windows Server een centraal overzicht van alle IPv4- en IPv6-adresruimtes, DHCP-scopes en DNS-zones binnen een Active Directory-forest. Je gebruikt IPAM zodra Excel-overzichten niet meer volstaan en je automatisch wilt bijhouden welke subnets vol raken, welke DHCP-leases zijn uitgegeven en wie wijzigingen op DHCP- of DNS-servers heeft doorgevoerd.

## Architectuur en kerncomponenten

IPAM draait op een aparte member server (nooit op een Domain Controller) en verzamelt gegevens via geplande taken van ontdekte Domeincontrollers, DHCP-servers, DNS-servers en NPS-servers. De benodigde firewallregels en toegangsrechten op doelservers worden meestal automatisch uitgerold via GPO-provisioning.

| Component | Functie in IPAM | Praktische aandachtspunten |
| --- | --- | --- |
| IPAM-database | Opslag van subnets, leases, auditlogs en status | Standaard Windows Internal Database (WID); SQL Server voor grotere omgevingen |
| Server Discovery | Zoekt automatisch DC, DHCP en DNS in AD | Beperk de scope per domein of forest om overbelasting te voorkomen |
| GPO-provisioning | Maakt 3 GPO's aan (`IPAM_DC_NPS`, `IPAM_DHCP`, `IPAM_DNS`) | Koppel rechten automatisch zodra een server op `Managed` wordt gezet |
| IP Address Space | Beheer van IP-blokken, subnets en bezettingsgraad | Waarschuwt bij drempelwaarden (bijv. 80 procent bezetting) |
| Event Catalog | Centrale auditlog voor DHCP-leases en configuratiewijzigingen | Koppel IP-adres, MAC-adres en gebruikersnaam voor incidentonderzoek |

> [!VERIFIEER] Controleer voor grote omgevingen met meer dan 150 DHCP-servers of externe SQL Server-ondersteuning en database-limieten in jouw Windows Server-editie (2022 of 2025) nog identiek zijn aan de Microsoft Learn-richtlijnen.

## Installatie en GPO-provisioning via PowerShell

Installeer de IPAM-feature op een dedicated member server en richt de GPO-provisioning in met een herkenbare prefix voor het domein.

```powershell change admin
# Installeer IPAM en beheertools op een member server (bijv. SRV-IPAM01)
Install-WindowsFeature -Name IPAM -IncludeManagementTools

# Configureer IPAM met automatische GPO-provisioning en Windows Internal Database
Invoke-IpamGpoProvisioning -Domain contoso.local -GpoPrefixName IPAM1 -IpamServerFqdn SRV-IPAM01.contoso.local -Force

# Stel de provisioning-methode in op Automatic (GPO)
Set-IpamConfiguration -ProvisioningMethod Automatic -GpoPrefix IPAM1
```

Voeg daarna een ontdekkingsscope toe voor het domein en start de initiële serverontdekking en een IP-blokregistratie.

```powershell change admin
# Voeg domein toe aan IPAM Server Discovery
Add-IpamDiscoveryDomain -Name contoso.local -DiscoverDc $true -DiscoverDhcp $true -DiscoverDns $true

# Start direct de taak voor serverontdekking
Start-ScheduledTask -TaskPath "\Microsoft\Windows\IPAM\" -TaskName "ServerDiscovery"

# Registreer een nieuw IPv4-adresblok voor documentatie en capaciteitsbewaking
Add-IpamBlock -NetworkId 10.20.0.0/16 -StartIPAddress 10.20.0.1 -EndIPAddress 10.20.255.254 -Description "Hoofdkantoor Contoso"
```

## Voorbeeld

Controleer na de ontdekking en het op `Managed` zetten van `SRV-DHCP01.contoso.local` de status van de beheerde servers en de IP-blokken.

```powershell safe
Get-IpamServerInventory | Select-Object Name, ServerType, ManageabilityStatus, ServerAccessStatus
Get-IpamBlock -AddressFamily IPv4 | Select-Object NetworkId, UtilizedAddresses, PercentageUtilized
```

```text output
Name                      ServerType     ManageabilityStatus ServerAccessStatus
----                      ----------     ------------------- ------------------
DC-01.contoso.local       DC, DNS        Managed             Unblocked
SRV-DHCP01.contoso.local  DHCP           Managed             Unblocked

NetworkId    UtilizedAddresses PercentageUtilized
---------    ----------------- ------------------
10.20.0.0/16               412               0.63
```

## Veelvoorkomende fouten

- **IPAM installeren op een Domain Controller**: Microsoft ondersteunt IPAM niet op een DC; GPO-provisioning en rechtenconflicten zorgen dan voor verbroken toegang.
- **Status blijft op `Blocked` staan**: De beheerde DHCP- of DNS-server heeft de nieuwe IPAM-GPO nog niet toegepast. Voer `gpupdate /force` uit op de doelserver en wacht tot de taak `ServerAvailability` opnieuw draait.
- **Vergeten van de groep `IPAMUG` of DHCP-toegang**: Na het zetten van een server op `Managed` moet het computeraccount van de IPAM-server lid worden van de juiste beveiligingsgroepen via de GPO en eventueel een herstart van de DHCP-service krijgen.
- **Ontbrekende scheduled tasks na mislukte provisioning**: Controleer in Task Scheduler onder `\Microsoft\Windows\IPAM\` of taken als `AddressUtilization` en `ServerConfiguration` foutloos draaien.

## Controle achteraf

Verifieer met onderstaande opdrachten of de IPAM-configuratie actief is, alle beheerde servers de status `Unblocked` hebben en de laatste synchronisatie is geslaagd.

```powershell safe
Get-IpamConfiguration
Get-IpamServerInventory | Where-Object { $_.ServerAccessStatus -ne "Unblocked" }
Get-ScheduledTask -TaskPath "\Microsoft\Windows\IPAM\" | Get-ScheduledTaskInfo | Select-Object TaskName, LastRunTime, LastTaskResult
```
---
id: windows-server-nps-8021x-radius-policies
title: NPS configureren voor 802.1X en RADIUS-policies
category: windows-server
subcategory: Netwerkbeveiliging
description: Stapsgewijze configuratie van Windows Server Network Policy Server (NPS) met RADIUS-clients, Connection Request Policies en Network Policies voor 802.1X-netwerktoegang.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, NPS, RADIUS, 802.1X, PowerShell]
tags: [nps, radius, 802.1x, netwerktoegang, nac, network policy, connection request policy, eap-tls, peap, vlan-toewijzing, windows-server, netwerkbeveiliging]
wp: [B1-K1-W2, B1-K2-W2, P2-K1-W2]
related: [adcs-enterprise-ca-concept-installatie, windows-server-ipam-ip-adresbeheer-concept, gpo-beheer-powershell, ad-gebruikers-groepen-powershell]
status: practice
errorcodes: []
source: Microsoft Learn - Network Policy Server (NPS) | https://learn.microsoft.com/en-us/windows-server/networking/technologies/nps/nps-top | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Network Policy Server (NPS) fungeert als RADIUS-server binnen Windows Server om gebruikers en apparaten centraal te authenticeren voordat zij toegang krijgen tot bekabelde switches of zakelijke Wi-Fi (WPA2/WPA3-Enterprise via 802.1X). Met deze procedure richt je een betrouwbare basisconfiguratie in, inclusief AD-registratie, RADIUS-clients en beleidsregels met dynamische VLAN-toewijzing.

## Opbouw van RADIUS-verwerking in NPS

Wanneer een switch of access point (de RADIUS-client) een 802.1X-aanvraag doorstuurt naar NPS op UDP-poort 1812 (authenticatie) of 1813 (accounting), doorloopt NPS de beleidsregels strikt van boven naar beneden.

| NPS-onderdeel | Rol in de keten | Belangrijkste instellingen |
| --- | --- | --- |
| RADIUS Clients | Vertrouwde switches, WLC's en access points | IP-adres, vriendelijke naam en sterke Shared Secret |
| Connection Request Policy (CRP) | Bepaalt of NPS lokaal authenticeert of proxiet | NAS Port Type (Ethernet of Wireless - IEEE 802.11) |
| Network Policy (NP) | Bepaalt wie toegang krijgt en met welke rechten | AD-groep, EAP-methode (bijv. PEAP of EAP-TLS), VLAN-attributen |
| AD-registratie | Geeft NPS leesrechten op `dial-in`-eigenschappen | Computeraccount van NPS-server lid van `RAS and IAS Servers` |

> [!VERIFIEER] Voor EAP-TLS en PEAP op Windows Server 2022/2025 en Windows 11-clients gelden strengere TLS 1.2/1.3-eisen en Credential Guard-beperkingen (MS-CHAPv2 wordt geblokkeerd bij Credential Guard). Gebruik in nieuwe omgevingen bij voorkeur certificaatgebaseerde EAP-TLS.

## Installatie en basisconfiguratie

Installeer de NPS-rol, registreer de server in Active Directory en voeg een switch of Wi-Fi-controller toe als RADIUS-client.

```powershell change admin
# Installeer Network Policy and Access Services met beheerconsole
Install-WindowsFeature -Name NPAS -IncludeManagementTools

# Registreer de NPS-server in Active Directory (voegt toe aan RAS and IAS Servers)
netsh nps add registeredserver

# Voeg een beheerde switch toe als RADIUS-client met een gedeeld geheim
New-NpsRadiusClient -Name "SW-ACC-01" -Address "10.20.10.25" -SharedSecret "Str0ng!Rad1usSecret#2026" -VendorName "RADIUS Standard"
```

Exporteer na het configureren van de Network Policies in `nps.msc` (bijv. voorwaarden op AD-groep `GG-WiFi-Medewerkers`, authenticatie `PEAP` of `EAP-TLS` en RADIUS-attributen `Tunnel-Type=VLAN`, `Tunnel-Medium-Type=802`, `Tunnel-Pvt-Group-ID=20`) altijd een XML-back-up voor replicatie naar een secundaire NPS-server.

```powershell change admin
# Maak een back-up van de volledige NPS-configuratie voor versiebeheer of failover
Export-NpsConfiguration -Path "C:\Backup\NPS-Config-SRV-NPS01.xml"
```

## Voorbeeld

Controleer de geconfigureerde RADIUS-clients en de actieve firewallregels op `SRV-NPS01.contoso.local`, en inspecteer een geslaagde 802.1X-aanmelding in het Security-eventlog (Event ID 6272).

```powershell safe
Get-NpsRadiusClient | Select-Object Name, Address, Enabled
Get-WinEvent -FilterHashtable @{LogName="Security"; Id=6272} -MaxEvents 1 | Select-Object TimeCreated, Id, Message
```

```text output
Name      Address     Enabled
----      -------     -------
SW-ACC-01 10.20.10.25    True

TimeCreated         Id Message
-----------         -- -------
02-12-2026 10:14:22 6272 Network Policy Server granted access to a user.
                         User: CONTOSO\j.devries
                         NAS IPv4 Address: 10.20.10.25
                         Connection Request Policy Name: Corporate 802.1X
                         Network Policy Name: WiFi-Medewerkers-VLAN20
                         Authentication Type: EAP
```

## Veelvoorkomende fouten

- **NPS niet geregistreerd in Active Directory**: Authenticatie faalt met Event ID 6273 en foutmelding over ontbrekende leesrechten op gebruikersobjecten. Controleer het lidmaatschap van `RAS and IAS Servers` en herstart de NPS-service (`Restart-Service IAS`).
- **Verkeerde volgorde van Network Policies**: De eerste policy waarvan alle voorwaarden matchen wint direct. Als een generieke `Deny`- of gastregel boven een specifieke medewerkerregel staat, worden gebruikers onterecht geweigerd.
- **Ontbrekend of ongeldig servercertificaat voor EAP**: Voor PEAP en EAP-TLS heeft de NPS-server een vertrouwd servercertificaat nodig met `Server Authentication` EKU; een verlopen of niet-vertrouwd certificaat breekt de TLS-handshake af.
- **Mismatch in Shared Secret of firewallblokkade**: Bij een afwijkend Shared Secret tussen switch en NPS negeert NPS het verzoek stilzwijgend (Event ID 13 in System-log). Controleer ook UDP 1812/1813 in de Windows Firewall.

## Controle achteraf

Controleer of de `IAS`-service draait, of NPS luistert op UDP-poorten 1812 en 1813 en of Event ID 6272 (toegang verleend) of 6273 (toegang geweigerd met exacte `Reason Code`) netjes wordt gelogd bij een testaanmelding.

```powershell safe
Get-Service -Name IAS
Get-NetUDPEndpoint -LocalPort 1812,1813 | Select-Object LocalAddress, LocalPort, OwningProcess
Get-WinEvent -FilterHashtable @{LogName="Security"; Id=6272,6273} -MaxEvents 5 | Select-Object TimeCreated, Id
```
---
id: windows-server-wds-pxe-boot-troubleshooting
title: WDS en PXE-boot storingen systematisch oplossen
category: windows-server
subcategory: OS Deployment
description: Praktische diagnose en probleemoplossing voor Windows Deployment Services (WDS) bij PXE-boot fouten, DHCP-conflicten, UEFI-mismatch en TFTP-timeouts.
kind: troubleshooting
platform: Windows Server 2022/2025
difficulty: gemiddeld
tech: [Windows Server, WDS, PXE, DHCP, PowerShell]
tags: [wds, pxe-boot, dhcp, ip-helper, tftp, uefi, bios, os-deployment, troubleshooting, boot-image, windows-server, netwerkboot]
wp: [B1-K1-W3, B1-K3-W1, B1-K3-W2]
related: [dhcp-scope-beheren, dns-server-zones-records, windows-server-ipam-ip-adresbeheer-concept, wsus-installeren-configureren]
status: practice
errorcodes: []
source: Microsoft Learn - Windows Deployment Services | https://learn.microsoft.com/en-us/windows/win32/wds/windows-deployment-services-portal | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Wanneer werkstations tijdens een netwerkinstallatie niet kunnen opstarten via PXE (`PXE-E53`, `PXE-E32` of vastlopen bij het ophalen van het boot-image), ligt de oorzaak vaak in het samenspel tussen DHCP, VLAN-routing (IP Helper), UEFI/BIOS-bootbestanden en de WDS-service. Dit artikel geeft een snelle, gestructureerde foutanalyse om PXE-boot op Windows Server weer werkend te krijgen.

## Diagnosematrix voor PXE-boot fouten

Loop het PXE-proces stap voor stap langs: eerst IP-toewijzing via DHCP, daarna PXE-verwijzing naar WDS en tot slot het ophalen van de `boot.wim` via TFTP.

| Symptoom of foutcode | Meest waarschijnlijke oorzaak | Eerste controle |
| --- | --- | --- |
| `PXE-E53: No boot filename received` | Client bereikt WDS niet in ander VLAN of WDS luistert niet op poort 67/4011 | Controleer `ip helper-address` op router/L3-switch richting WDS-server |
| `PXE-E32: TFTP open timeout` | Firewall blokkeert UDP 69 of dynamische TFTP-poorten, of MTU-probleem | Test firewallregels en verlaag TFTP Maximum Block Size naar 1456 |
| `PXE-E51: No DHCP or proxyDHCP offers` | DHCP-scope vol, verkeerd VLAN of poort staat nog in STP-blocking | Schakel Spanning Tree `PortFast` in op clientpoort en check DHCP-leases |
| UEFI-client start niet op, Legacy BIOS wel | Hardcoded DHCP-optie 66/67 verwijst naar `wdsnbp.com` in plaats van UEFI | Verwijder DHCP-optie 66/67 en gebruik IP Helpers of DHCP-policies per architectuur |
| `0xc0000001` of ontbrekende netwerkkaart in WinPE | Netwerk- of opslagdriver ontbreekt in `boot.wim` | Injecteer actuele NIC- en NVMe-drivers in het WDS Boot Image |

> [!VERIFIEER] Microsoft heeft de officiële ondersteuning voor WDS-deployment van recente Windows 11- en Windows Server-builds deels afgebouwd ten gunste van MDT/ConfigMgr of Windows Autopilot. Controleer per OS-versie of PXE-boot via WDS zonder aanvullende tooling ondersteund is.

## Diagnosestappen via PowerShell en WDSUtil

Controleer op de WDS-server (`SRV-WDS01`) de servicestatus, de poortbinding (vooral wanneer DHCP en WDS op dezelfde server draaien) en de actieve boot-images.

```powershell safe
# Controleer de status van de WDS-service en DHCP-co-locatie
Get-Service -Name WDSServer, DHCPServer -ErrorAction SilentlyContinue

# Inspecteer de WDS-serverinstellingen (DHCP-poort 67 en optie 60)
wdsutil /Get-Server /Show:Config

# Controleer beschikbare Boot Images en hun architectuur (x64 voor UEFI)
Get-WdsBootImage | Select-Object ImageName, Architecture, Status, FileName
```

Als DHCP en WDS op dezelfde server staan, moet WDS stoppen met luisteren op UDP-poort 67 en DHCP-optie 60 (`PXEClient`) configureren. Pas bij TFTP-timeouts tevens de TFTP-blokgrootte aan en herstart de service.

```powershell change admin
# Alleen uitvoeren als DHCP en WDS op dezelfde server draaien
wdsutil /Set-Server /UseDhcpPorts:No /DhcpOption60:Yes

# Verlaag TFTP-blokgrootte bij packet loss of VPN/MTU-issues en schakel Variable Window uit
wdsutil /Set-Server /Transport /Tftp /MaximumBlockSize:1456 /VariableWindowExtension:No

# Herstart de WDS-service om wijzigingen direct toe te passen
Restart-Service -Name WDSServer
```

## Voorbeeld

Diagnose op `SRV-WDS01.contoso.local` waarbij een nieuw UEFI-werkstation in VLAN 30 bleef hangen met een TFTP-timeout en controle van de actieve boot-images en poorten.

```powershell safe
Get-WdsBootImage | Select-Object ImageName, Architecture, Status
Get-NetUDPEndpoint -LocalPort 67,69,4011 -ErrorAction SilentlyContinue | Select-Object LocalAddress, LocalPort, OwningProcess
```

```text output
ImageName                  Architecture Status
---------                  ------------ ------
Windows 11 24H2 Boot (x64)          x64 Enabled

LocalAddress LocalPort OwningProcess
------------ --------- -------------
0.0.0.0             69          3480
0.0.0.0           4011          3480
10.20.10.12         67          1924
```

In deze uitvoer luistert DHCP (`PID 1924`) netjes op poort 67 en WDS (`PID 3480`) op TFTP-poort 69 en PXE-poort 4011 zonder poortconflict.

## Veelvoorkomende fouten

- **DHCP-optie 66 en 67 gebruiken in een gemengde BIOS/UEFI-omgeving**: Optie 67 kan slechts een bootbestand opgeven, waardoor ofwel UEFI ofwel Legacy BIOS faalt. Gebruik liever `ip helper-address` op de router richting zowel DHCP als WDS.
- **Spanning Tree vertraagt de switchpoort**: Zonder `PortFast` (of `edge-port`) duurt het te lang voordat de poort verkeer doorlaat, waardoor de PXE-ROM al een timeout geeft voordat DHCP bereikt wordt.
- **WDS en DHCP op een server zonder optie 60**: Beide services claimen dan UDP-poort 67, waardoor WDS-PXE-aanvragen niet worden afgehandeld.
- **TFTP Variable Window Extension actief op strenge netwerkapparatuur**: Bepaalde switches of firewalls verwerken grote TFTP-vensters slecht; uitschakelen en een blokgrootte van `1456` bytes lost veel vastlopers bij 10 tot 20 procent op.

## Controle achteraf

Controleer na het aanpassen of de WDS-service zonder fouten is gestart, of er geen recente fouten in het WDS-logboek staan en start een testclient via PXE op tot in het WinPE-menu.

```powershell safe
Get-Service -Name WDSServer
Get-WinEvent -LogName "Microsoft-Windows-Deployment-Services-Diagnostics/Admin" -MaxEvents 5 | Select-Object TimeCreated, Id, Message
```
---
id: windows-server-hyper-v-set-qos-netwerk
title: Hyper-V Switch Embedded Teaming (SET) en QoS configureren
category: windows-server
subcategory: Virtualisatie
description: Configureren van Switch Embedded Teaming (SET) en Quality of Service (QoS) op een Hyper-V Virtual Switch voor redundante en voorspelbare netwerkprestaties.
kind: procedure
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, Hyper-V, SET, QoS, PowerShell]
tags: [hyper-v, set, switch-embedded-teaming, qos, vmswitch, netwerk-teaming, live-migration, vlan, bandbreedtebeheer, powershell, windows-server, virtualisatie]
wp: [B1-K1-W2, B1-K2-W1, P2-K1-W2]
related: [windows-server-storage-replica-synchroon-asynchroon, windows-server-ipam-ip-adresbeheer-concept, windows-server-nps-8021x-radius-policies, azure-basisbegrippen-resourcegroepen-vm]
status: practice
errorcodes: []
source: Microsoft Learn - Hyper-V Virtual Switch and SET | https://learn.microsoft.com/en-us/windows-server/virtualization/hyper-v-virtual-switch/hyper-v-virtual-switch | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Op een Hyper-V-host deel je fysieke 10GbE- of 25GbE-netwerkadapters vaak tussen VM-verkeer, beheer, Live Migration en opslagverkeer. Met Switch Embedded Teaming (SET) bundel je tot 8 identieke fysieke NIC's direct in de Hyper-V Virtual Switch voor hoge beschikbaarheid, en met Quality of Service (QoS) garandeer je dat kritiek verkeer zoals cluster- of opslagverkeer nooit weggedrukt wordt door drukke VM's.

## SET-vereisten en aanbevolen bandbreedteverdeling

SET ondersteunt uitsluitend `SwitchIndependent`-modus (geen LACP op de switch vereist) en vereist identieke netwerkadapters (zelfde fabrikant, model, firmware en snelheid).

| Verkeerstype (vNIC) | Aanbevolen VLAN-scheiding | MinimumBandwidthWeight (voorbeeld) | Functie |
| --- | --- | --- | --- |
| Management | Beheer-VLAN (bijv. VLAN 10) | 10 | RDP, PowerShell, AD-verkeer en monitoring |
| LiveMigration | Migratie-VLAN (bijv. VLAN 30) | 20 | Verplaatsen van draaiende VM's tussen hosts |
| Storage / SMB | Opslag-VLAN (bijv. VLAN 40) | 40 | Hyper-V opslag, CSV en Storage Replica |
| VM-verkeer (default) | Trunk naar gast-VLAN's | 30 (default flow) | Productieverkeer van alle virtuele machines |

> [!VERIFIEER] Sinds Windows Server 2022 is het koppelen van een klassieke LBFO-team (`New-NetLbfoTeam`) aan een Hyper-V Virtual Switch uitgefaseerd en niet langer ondersteund. Gebruik altijd SET (`-EnableEmbeddedTeaming $true`).

## SET-switch, host-vNIC's en QoS inrichten

Maak de SET-switch aan met `Weight`-gebaseerde QoS, voeg gescheiden host-vNIC's toe en wijs VLAN's en bandbreedtegewichten toe.

```powershell change admin
# Controleer eerst de fysieke adapters op gelijke snelheid en status
Get-NetAdapter | Where-Object { $_.Status -eq "Up" } | Select-Object Name, InterfaceDescription, LinkSpeed

# Maak een Hyper-V Virtual Switch met SET en Weight-based QoS
New-VMSwitch -Name "SET-Switch01" -NetAdapterName "NIC-10G-1","NIC-10G-2" -EnableEmbeddedTeaming $true -MinimumBandwidthMode Weight -AllowManagementOS $false

# Voeg aparte host-vNIC's toe voor beheer en Live Migration
Add-VMNetworkAdapter -ManagementOS -Name "vNIC-Mgmt" -SwitchName "SET-Switch01"
Add-VMNetworkAdapter -ManagementOS -Name "vNIC-LiveMig" -SwitchName "SET-Switch01"

# Koppel VLAN-ID's aan de host-vNIC's (switchpoorten staan in trunk-modus)
Set-VMNetworkAdapterVlan -ManagementOS -VMNetworkAdapterName "vNIC-Mgmt" -Access -VlanId 10
Set-VMNetworkAdapterVlan -ManagementOS -VMNetworkAdapterName "vNIC-LiveMig" -Access -VlanId 30

# Stel QoS-gewichten in (som van gewichten verdeelt beschikbare capaciteit bij congestie)
Set-VMNetworkAdapter -ManagementOS -Name "vNIC-Mgmt" -MinimumBandwidthWeight 10
Set-VMNetworkAdapter -ManagementOS -Name "vNIC-LiveMig" -MinimumBandwidthWeight 20
Set-VMSwitch -Name "SET-Switch01" -DefaultFlowMinimumBandwidthWeight 30
```

Stel voor het load-balancing algoritme op de SET-switch `Dynamic` of `HyperVPort` in (gebruik `Dynamic` voor de beste spreiding van uitgaand verkeer).

```powershell change admin
Set-VMSwitchTeam -Name "SET-Switch01" -LoadBalancingAlgorithm Dynamic
```

## Voorbeeld

Verificatie van de geconfigureerde SET-switch en QoS-instellingen op Hyper-V-host `SRV-HV01.contoso.local`.

```powershell safe
Get-VMSwitch -Name "SET-Switch01" | Select-Object Name, SwitchType, EmbeddedTeamingEnabled, BandwidthReservationMode
Get-VMSwitchTeam -Name "SET-Switch01" | Select-Object Name, TeamingMode, LoadBalancingAlgorithm, NetAdapterInterfaceDescription
Get-VMNetworkAdapter -ManagementOS | Select-Object Name, SwitchName, BandwidthSetting
```

```text output
Name         SwitchType EmbeddedTeamingEnabled BandwidthReservationMode
----         ---------- ---------------------- ------------------------
SET-Switch01   External                   True                   Weight

Name         TeamingMode       LoadBalancingAlgorithm NetAdapterInterfaceDescription
----         -----------       ---------------------- ------------------------------
SET-Switch01 SwitchIndependent                Dynamic {Intel E810-XXVDA2 #1, Intel E810-XXVDA2 #2}

Name         SwitchName   BandwidthSetting
----         ----------   ----------------
vNIC-Mgmt    SET-Switch01 MinimumBandwidthWeight: 10
vNIC-LiveMig SET-Switch01 MinimumBandwidthWeight: 20
```

## Veelvoorkomende fouten

- **LACP op de fysieke switchpoorten geactiveerd**: SET werkt alleen met `SwitchIndependent`. Als de fysieke switchpoorten in een LACP port-channel staan, ontstaan packet loss en verbroken verbindingen.
- **Ongelijke netwerkadapters in een SET-team**: Adapters van verschillende merken of met ongelijke drivers en firmware worden geweigerd of veroorzaken instabiliteit bij failover.
- **Vergeten van `-AllowManagementOS $false` bij eigen vNIC's**: Anders blijft een standaard beheeradapter bestaan die mogelijk zonder VLAN-tag het verkeerde netwerk op gaat, waardoor je RDP-sessie wegvalt.
- **QoS-modus niet vooraf gekozen**: De `MinimumBandwidthMode` (zoals `Weight` of `Absolute`) kan alleen bij het aanmaken van de `VMSwitch` worden gezet; wijzigen achteraf vereist het opnieuw aanmaken van de switch.

## Controle achteraf

Test de redundantie door een van de twee fysieke switchpoorten tijdelijk uit te schakelen terwijl je een continue ping naar de gateway (`10.20.10.1`) laat lopen, en verifieer de VLAN- en adapterstatus met PowerShell.

```powershell safe
Get-VMNetworkAdapterVlan -ManagementOS | Select-Object ParentAdapterName, OperationMode, AccessVlanId
Get-NetAdapter -Name "NIC-10G-1","NIC-10G-2" | Select-Object Name, Status, LinkSpeed
```
---
id: windows-server-storage-replica-synchroon-asynchroon
title: Storage Replica synchrone en asynchrone replicatie
category: windows-server
subcategory: Opslag en Beschikbaarheid
description: Overzicht van Windows Server Storage Replica met de verschillen tussen synchrone en asynchrone blokreplicatie, vereisten, topologieen en PowerShell-beheer.
kind: concept
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Windows Server, Storage Replica, PowerShell, ReFS, SMB3]
tags: [storage-replica, disaster-recovery, replicatie, synchroon, asynchroon, rpo, rto, refs, smb3, failover, windows-server, opslagbeheer]
wp: [B1-K2-W1, B1-K2-W2, P2-K1-W3]
related: [windows-server-hyper-v-set-qos-netwerk, dfs-namespaces-en-replicatie, windows-server-backup-wbadmin, fileserver-agdlp-smbshare]
status: general
errorcodes: []
source: Microsoft Learn - Storage Replica overview | https://learn.microsoft.com/en-us/windows-server/storage/storage-replica/storage-replica-overview | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Storage Replica (SR) in Windows Server biedt hardware-onafhankelijke, blokniveau replicatie van volumes tussen servers of clusters voor disaster recovery. In tegenstelling tot DFS Replication (dat op bestandsniveau werkt en open bestanden overslaat) repliceert Storage Replica elke schrijfactie op blokniveau via SMB 3.0, inclusief open databases en VM-schijven, met keuze uit nul dataverlies (synchroon) of grote afstanden (asynchroon).

## Synchroon versus asynchroon repliceren

De keuze tussen synchrone en asynchrone replicatie hangt vooral af van de netwerklatency (Round-Trip Time) tussen beide locaties en de gewenste Recovery Point Objective (RPO).

| Kenmerk | Synchrone replicatie | Asynchrone replicatie |
| --- | --- | --- |
| RPO (dataverlies bij uitval) | Nul (RPO = 0) | Beperkt verlies mogelijk (seconden tot minuten) |
| Maximale netwerklatency | Minder dan 5 ms RTT (aanbevolen) | Hoger dan 5 ms RTT (WAN en verre locaties) |
| Schrijfbevestiging aan applicatie | Pas na bevestiging van log op doellocatie | Direct na wegschrijven naar lokaal logvolume |
| Invloed op schrijfprestaties | Afhankelijk van WAN-latency en log-IOPS | Minimaal effect op lokale schrijfsnelheid |
| Typisch scenario | Stretch Cluster tussen twee datacenters in regio | Server-to-Server DR naar externe uitwijklocatie |

> [!VERIFIEER] Controleer de licentiebeperkingen per Windows Server-editie: Windows Server Standard ondersteunt doorgaans slechts een enkel volume tot 2 TB en een enkel partnerschap, terwijl Windows Server Datacenter onbeperkte volumes, groottes en Stretch Clusters ondersteunt.

## Vereisten en server-to-server configuratie

Elke Storage Replica-partner heeft twee aparte volumes op GPT-schijven nodig: een **datavolume** (NTFS of ReFS) en een snel **logvolume** (bij voorkeur NVMe/SSD, minimaal 8 GB) met identieke sectorgrootte op bron en doel. Het doelvolume blijft tijdens replicatie offline (niet direct benaderbaar) om datacorruptie te voorkomen.

```powershell change admin
# Installeer Storage Replica op beide servers (SRV-SR01 en SRV-SR02) en herstart indien vereist
Install-WindowsFeature -Name Storage-Replica, FS-FileServer -IncludeManagementTools -Restart
```

Voer voor het aanmaken van het partnerschap altijd een validatietest uit om latency, bandbreedte en schijfconfiguratie te controleren, en start daarna de replicatie.

```powershell safe
# Test of netwerk, firewall, AD en volumes voldoen voor replicatie (minimaal 1 minuut testduur)
Test-SRTopology -SourceComputerName "SRV-SR01" -SourceVolumeName "E:" -SourceLogVolumeName "L:" `
  -DestinationComputerName "SRV-SR02" -DestinationVolumeName "E:" -DestinationLogVolumeName "L:" `
  -DurationInMinutes 5 -ResultPath "C:\Temp\SR-Report"
```

```powershell change admin
# Maak een asynchroon server-to-server replicatiepartnerschap aan (gebruik Synchronous voor RPO = 0)
New-SRPartnership -SourceComputerName "SRV-SR01" -SourceRGName "RG-Data01" -SourceVolumeName "E:" -SourceLogVolumeName "L:" `
  -DestinationComputerName "SRV-SR02" -DestinationRGName "RG-Data02" -DestinationVolumeName "E:" -DestinationLogVolumeName "L:" `
  -ReplicationMode Asynchronous -LogSizeInBytes 16GB
```

## Voorbeeld

Controleer na het inrichten de voortgang van de initiële synchronisatie en de replicatiestatus tussen `SRV-SR01.contoso.local` en `SRV-SR02.contoso.local`.

```powershell safe
Get-SRGroup | Select-Object Name, ReplicationMode, ReplicationStatus, NumberOfBytesRemaining
Get-SRPartnership | Select-Object SourceComputerName, DestinationComputerName, ReplicationMode
```

```text output
Name      ReplicationMode ReplicationStatus       NumberOfBytesRemaining
----      --------------- -----------------       ----------------------
RG-Data01    Asynchronous ContinuouslyReplicating                      0

SourceComputerName DestinationComputerName ReplicationMode
------------------ ----------------------- ---------------
SRV-SR01           SRV-SR02                Asynchronous
```

## Veelvoorkomende fouten

- **Te traag of te klein logvolume**: Alle schrijfacties gaan eerst door het logvolume. Een langzame HDD als logschijf of een te klein logvolume veroorzaakt zware vertraging of laat de replicatie terugvallen naar een volledige hersynchronisatie.
- **Synchrone replicatie over een lijn met hoge latency**: Zodra de RTT boven 5 ms stijgt, lopen schrijftijden op de bronserver sterk op en kunnen applicaties en VM's timeouts geven.
- **Ongelijke volumegrootte of sectorgrootte**: Het doeldatavolume moet exact even groot zijn (of groter) en dezelfde fysieke/logische sectorgrootte hebben als het bronvolume, anders weigert `New-SRPartnership`.
- **Verwarring tussen Storage Replica en back-up**: Storage Replica repliceert ook verwijderingen en ransomware-versleuteling direct mee naar de doellocatie; combineer SR daarom altijd met offline of onveranderlijke back-ups.

## Controle achteraf

Verifieer of de replicatiestatus op `ContinuouslyReplicating` staat, `NumberOfBytesRemaining` op `0` uitkomt en er geen kritieke fouten in het Storage Replica-eventlog verschijnen.

```powershell safe
Get-SRGroup | Select-Object Name, ReplicationStatus, CurrentLogSizeInBytes, NumberOfBytesRemaining
Get-WinEvent -LogName "Microsoft-Windows-StorageReplica/Operational" -MaxEvents 5 | Select-Object TimeCreated, Id, Message
```
