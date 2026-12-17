---
id: virt-vsphere-tpm2-secure-boot-esxi-host
title: ESXi hostbeveiliging met UEFI Secure Boot, TPM 2.0 en execInstalledOnly activeren
category: virtualisatie
subcategory: VMware vSphere
description: Stappenplan om UEFI Secure Boot, TPM 2.0-attestatie en execInstalledOnly veilig te activeren op een VMware ESXi 8-host.
kind: procedure
platform: VMware vSphere 8
difficulty: gevorderd
tech: [VMware vSphere, ESXi, TPM 2.0]
tags: [esxi, secure-boot, tpm2, execinstalledonly, hardening, host-attestation, vib, uefi]
wp: [P2-K1-W1, P2-K2-W1]
related: [esxi-hardening-checklist, virt-vsphere-native-key-provider-vtpm, virt-vsphere-esxi-root-wachtwoord-verlopen]
status: practice
errorcodes: []
source: VMware vSphere Security Documentation | https://docs.vmware.com/en/VMware-vSphere/8.0/vsphere-security/index.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een ESXi-host beschermen tegen manipulatie tijdens het opstarten, ongeautoriseerde VIB-pakketten en het uitvoeren van niet-gesigneerde binaries. Door UEFI Secure Boot, TPM 2.0 en `execInstalledOnly` te combineren ontstaat een cryptografische vertrouwensketen van serverfirmware tot hypervisorkernel.

## Architectuur en kernbegrippen

In ESXi 8 vormen drie beveiligingslagen samen de basis voor *Host Attestation* in vCenter Server. Wanneer een ESXi-host met TPM 2.0 opstart, slaat de TPM cryptografische metingen (PCR-waarden) op en versleutelt ESXi zijn eigen configuratiebestand (`/bootbank/encryption.info`) met een sleutel die in de TPM is verzegeld.

| Beveiligingslaag | Functie | Vereiste | Risico bij foutieve configuratie |
| --- | --- | --- | --- |
| UEFI Secure Boot | Controleert digitale handtekeningen van bootloader, kernel en VIB-pakketten | Server in UEFI-modus, geen unsigned VIB's | ESXi start niet op als een community/unsigned VIB aanwezig is |
| TPM 2.0 (SHA-256) | Verzorgt hardwarematige host-attestatie en verzegeling van hostconfiguratie | TPM 2.0-chip met SHA-256 PCR-bank in BIOS | Zonder recovery-sleutel verlies je toegang tot de hostconfiguratie na moederbordvervanging |
| `execInstalledOnly` | Blokkeert uitvoering van binaries die niet uit een gevalideerde VIB komen | Alle scripts/agents als geldige VIB installeren | Losse binaries in `/tmp` of `/vmfs/volumes` worden geweigerd |
| Config Encryption Mode | Bindt de ESXi-configuratie aan de lokale TPM (`TPM`) in plaats van geen encryptie | TPM 2.0 actief vóór inschakelen | Waarschuwingen of bootfouten bij defecte TPM-module |

## Configuratie en commando's

Controleer eerst via SSH op de ESXi-host of alle geïnstalleerde VIB's compatibel zijn met Secure Boot en bekijk de huidige encryptie- en kernelinstellingen:

```bash safe
/usr/lib/vmware/secureboot/bin/secureBoot.py -c
esxcli system settings encryption get
esxcli system settings kernel list -o execinstalledonly
```

Zet de host in *Maintenance Mode* en controleer of UEFI Secure Boot en TPM 2.0 (met SHA-256 en TXT/Intel Boot Guard indien ondersteund) in de server-BIOS/iLO/iDRAC zijn ingeschakeld. Activeer daarna de afdwinging op ESXi-niveau en sla de recovery-sleutel direct veilig op:

```bash change admin
esxcli system settings encryption set --mode=TPM
esxcli system settings encryption set --require-secure-boot=true
esxcli system settings encryption set --require-exec-installed-only=true
esxcli system settings kernel set -s execInstalledOnly -v TRUE
esxcli system settings encryption recovery list
```

Herstart de ESXi-host na deze wijzigingen zodat de nieuwe kernelparameter en TPM-verzegeling actief worden.

## Voorbeeld

Uitvoer van de statuscontrole op een volledig gehardende ESXi 8-host:

```text output
[root@esxi01:~] /usr/lib/vmware/secureboot/bin/secureBoot.py -c
Secure boot CAN be enabled: All vib signatures verified. All tardisks validated. All acceptance levels validated

[root@esxi01:~] esxcli system settings encryption get
   Mode: TPM
   Require Executables Only From Installed VIBs: true
   Require Secure Boot: true

[root@esxi01:~] esxcli system settings encryption recovery list
Recovery ID                               Key
----------------------------------------  ----------------------------------------------------------------
{3c8a1f20-9b44-4d1a-8e21-7a90f3c2d11b}    591248-304912-881204-119402-662019-440128-918273-550192
```

## Veelvoorkomende fouten

- **Secure Boot activeren terwijl een unsigned VIB aanwezig is**: ESXi weigert door te starten met een *Signature Verification Error*. Draai altijd eerst `secureBoot.py -c` en verwijder niet-gesigneerde VIB's met `esxcli software vib remove`.
- **TPM 2.0 op SHA-1 in plaats van SHA-256 in BIOS**: ESXi 8 ondersteunt alleen TPM 2.0 met de SHA-256 PCR-bank. Schakel SHA-1 uit en activeer SHA-256 in de firmware-instellingen van de server.
- **Geen back-up van de TPM recovery-sleutel bewaren**: Bij vervanging van het moederbord kan ESXi zijn versleutelde configuratie niet meer ontsleutelen. Sla de uitvoer van `esxcli system settings encryption recovery list` altijd op in een beveiligde wachtwoordkluis.
- **Beheerscripts direct uitvoeren als binary met `execInstalledOnly=TRUE`**: Zelfgecompileerde tools werken niet meer; gebruik alleen standaard ESXi-tools of ondersteunde VIB-pakketten.

## Controle achteraf

- In de vSphere Client toont het tabblad **Monitor > Security** van het cluster de hoststatus als **Passed** bij *Attestation*.
- `esxcli system settings encryption get` toont `Mode: TPM`, `Require Secure Boot: true` en `Require Executables Only From Installed VIBs: true`.
- `esxcli system settings kernel list -o execinstalledonly` toont `Configured: TRUE` en `Runtime: TRUE`.

---
id: virt-vsphere-native-key-provider-vtpm
title: vSphere Native Key Provider (NKP) configureren voor vTPM en VM-encryptie zonder externe KMS
category: virtualisatie
subcategory: VMware vSphere
description: Handleiding voor het inrichten en back-uppen van een vSphere Native Key Provider (NKP) voor Windows 11/Server vTPM en VM-encryptie zonder externe KMS-infrastructuur.
kind: procedure
platform: VMware vSphere 8
difficulty: gemiddeld
tech: [VMware vSphere, vCenter, PowerCLI]
tags: [nkp, native-key-provider, vtpm, kms, encryptie, windows-11, security, backup]
wp: [P2-K1-W1, P2-K2-W1]
related: [vsphere-key-provider-continuiteit, virt-vsphere-tpm2-secure-boot-esxi-host, virt-vsphere-vm-encryption-storage-policy]
status: practice
errorcodes: []
source: VMware vSphere Security Documentation | https://docs.vmware.com/en/VMware-vSphere/8.0/vsphere-security/index.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een ingebouwde sleutelbeheerder (*vSphere Native Key Provider*) activeren in vCenter Server zodat je virtuele TPM-apparaten (vTPM) voor Windows 11 of Windows Server 2022/2025 en VM-encryptie kunt gebruiken zonder aparte externe KMIP-servers aan te schaffen.

## Architectuur en kernbegrippen

Bij een vSphere Native Key Provider genereert vCenter Server de *Key Derivation Key* (KDK) en distribueert deze rechtstreeks naar alle ESXi-hosts in het cluster. Elke ESXi-host bewaart de sleutel veilig in geheugen (en verzegeld in de fysieke TPM 2.0 indien aanwezig), zodat VM's zelfs blijven opstarten wanneer vCenter tijdelijk onbereikbaar is.

| Eigenschap | vSphere Native Key Provider (NKP) | Externe KMS (KMIP) |
| --- | --- | --- |
| Extra infrastructuur nodig | Nee, ingebouwd in vCenter Server | Ja, minimaal 2 externe KMS-appliances |
| Sleutelopslag | In vCenter-database en verzegeld op ESXi-hosts | Centraal op externe HSM/KMS-cluster |
| Beschikbaarheid bij vCenter-uitval | Hoog, hosts behouden lokale sleutelkopie | Afhankelijk van bereikbaarheid KMS-cluster |
| Activatievereiste | Back-up (`.p12`) is verplicht vóór ingebruikname | Vertrouwensrelatie (certificaten) met KMS |
| Optie `Recommended` (TPM-eis) | Beperkt sleuteldistributie tot hosts met fysieke TPM 2.0 | Niet van toepassing op NKP-niveau |

## Configuratie en commando's

Controleer eerst via PowerCLI of er al een Key Provider actief is en welke hosts beschikken over een actieve TPM 2.0-module:

```powershell safe
Connect-VIServer -Server "vcenter01.corp.local"
Get-KeyProvider
Get-VMHost | Select-Object Name, ConnectionState, Version
```

Maak daarna een nieuwe Native Key Provider aan. Gebruik `-Recommended` alleen als alle ESXi-hosts een fysieke TPM 2.0 hebben; laat deze parameter weg in omgevingen zonder fysieke TPM. Een NKP blijft in de status *Not backed up* totdat je het versleutelde PKCS#12-herstelbestand hebt geëxporteerd:

```powershell change admin
New-KeyProvider -Name "NKP-Prod-01"
$pass = Read-Host -Prompt "Voer sterk wachtwoord in voor NKP-backup" -AsSecureString
Export-KeyProvider -KeyProvider "NKP-Prod-01" -FilePath "C:\SecureBackup\NKP-Prod-01.p12" -Password $pass
Set-KeyProvider -KeyProvider "NKP-Prod-01" -IsDefault $true
```

Na het exporteren van de back-up wordt de NKP direct actief in vCenter. In de vSphere Client kun je nu via **Edit Settings > Add New Device > Trusted Platform Module** een vTPM toevoegen aan een UEFI-VM (hardwareversie 14 of hoger).

## Voorbeeld

Uitvoer van `Get-KeyProvider` na het aanmaken, back-uppen en instellen als standaard Key Provider:

```text output
Name         Type     IsDefault  IsBackedUp  Status
----         ----     ---------  ----------  ------
NKP-Prod-01  Native   True       True        Active
```

## Veelvoorkomende fouten

- **Vergeten de NKP-back-up te exporteren**: Zolang `IsBackedUp` op `False` staat, weigert vCenter de Key Provider te gebruiken voor nieuwe vTPM's of VM-encryptie.
- **De optie *Use key provider only with TPM protected ESXi hosts* aanzetten op hosts zonder TPM**: Hosts zonder fysieke TPM 2.0 ontvangen de sleutels niet, waardoor VM's met vTPM niet kunnen starten of migreren naar die hosts.
- **De `.p12`-back-up op dezelfde vCenter-datastore opslaan**: Bij verlies van het cluster of vCenter zijn zowel de NKP als het herstelbestand weg. Bewaar het `.p12`-bestand en het wachtwoord altijd off-site in een beveiligde kluis.
- **vTPM proberen toe te voegen aan een BIOS-VM**: Een virtuele TPM vereist dat de VM is geconfigureerd met **UEFI-firmware** (geen legacy BIOS).

## Controle achteraf

- `Get-KeyProvider` toont `IsBackedUp: True`, `IsDefault: True` en `Status: Active`.
- In de vSphere Client onder **vCenter > Configure > Security > Key Providers** staat de NKP zonder waarschuwingsicoon.
- Een test-VM met UEFI en toegevoegde vTPM start foutloos op en toont in Windows `tpm.msc` een gereed TPM 2.0-apparaat.

---
id: virt-vsphere-vds-netflow-port-mirroring
title: NetFlow/IPFIX en Distributed Port Mirroring configureren op een vSphere Distributed Switch
category: virtualisatie
subcategory: VMware vSphere
description: Uitleg en configuratie van NetFlow/IPFIX-verkeersanalyse en Distributed Port Mirroring op een vSphere Distributed Switch voor netwerkdiagnose en securitymonitoring.
kind: procedure
platform: VMware vSphere 8
difficulty: gemiddeld
tech: [VMware vSphere, VDS, NetFlow]
tags: [vds, netflow, ipfix, port-mirroring, rspan, erspan, netwerkmonitoring, troubleshooting]
wp: [B1-K2-W2, P2-K1-W2]
related: [vsphere-distributed-switch-host-migratie, virt-vsphere-vds-private-vlan-pvlan, esxi-hardening-checklist]
status: practice
errorcodes: []
source: VMware vSphere Networking Documentation | https://docs.vmware.com/en/VMware-vSphere/8.0/vsphere-networking/index.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Netwerkverkeer tussen VM's zichtbaar maken voor capaciteitsplanning, securitymonitoring (SIEM/NDR) of diepgaande pakketanalyse. Met NetFlow/IPFIX verzamel je flow-metadata op schaal, terwijl Distributed Port Mirroring volledige pakketten kopieert naar een analysetool.

## Architectuur en kernbegrippen

Een vSphere Distributed Switch (VDS) ondersteunt zowel passieve flow-export (IPFIX, RFC 5101) als actieve pakketspiegeling op poort- en VLAN-niveau. Kies het juiste mechanisme op basis van of je metadata (wie praat met wie) of volledige payload-inspectie (pcap) nodig hebt.

| Functie / Sessietype | Werking | Bestemming | Typisch gebruik |
| --- | --- | --- | --- |
| NetFlow / IPFIX | Exporteert flow-records (IP, poort, bytes, protocol) via UDP | Centrale collector (bijv. UDP 2055 of 4739) | Doorlopende zichtbaarheid en anomaliedetectie |
| Distributed Port Mirroring | Kopieert pakketten tussen virtuele poorten op dezelfde host/VDS | VM op dezelfde VDS | Lokale pakketanalyse met Wireshark/IDS-VM |
| Remote Mirroring Source (RSPAN) | Stuurt gespiegelde pakketten via een dedicated RSPAN-VLAN naar fysieke switch | Fysieke analyzer op netwerkswitch | Centrale fysieke IDS/probe in het datacenter |
| Encapsulated Remote Mirroring (L3 ERSPAN) | Kapselt gespiegelde pakketten in GRE over L3-IP in | IP-adres van externe collector in ander subnet | Analyse over L3-grenzen heen zonder RSPAN-VLAN |

## Configuratie en commando's

Controleer via PowerCLI de aanwezige VDS'en en bijbehorende portgroups voordat je NetFlow of Port Mirroring inschakelt:

```powershell safe
Connect-VIServer -Server "vcenter01.corp.local"
Get-VDSwitch | Select-Object Name, Version, NumPorts, Mtu
Get-VDPortgroup -VDSwitch "VDS-Prod-01" | Select-Object Name, VlanConfiguration
```

In de vSphere Client configureer je NetFlow op twee niveaus:
1. Ga naar **Networking > VDS-Prod-01 > Configure > Settings > NetFlow** en stel het **Collector IP address**, de **Collector port** (bijv. `2055`) en het **Switch IP address** (uniek IP om de VDS te identificeren in de collector) in.
2. Zet **Process internal flows only** op `Disabled` als je ook noord-zuidverkeer wilt meten, en schakel daarna NetFlow in op de gewenste **Distributed Port Group** onder **Edit Settings > Monitoring > NetFlow: Enabled**.

Voor een tijdelijke pakketanalyse maak je onder **VDS-Prod-01 > Configure > Settings > Port Mirroring** een sessie aan (bijvoorbeeld *Distributed Port Mirroring* of *Encapsulated Remote Mirroring (L3)*), wijs je de bronpoorten (VM-vNIC's) en het doel toe, en activeer je de sessie.

Controleer op een ESXi-host via SSH of de NetFlow- en Port Mirroring-configuratie correct naar de host is gepusht:

```bash safe
esxcli network vswitch dvs vmware list
net-dvs -l | grep -E "com.vmware.common.netflow|com.vmware.etherswitch.portmirror" -A 4
```

## Voorbeeld

Uitvoer van `net-dvs -l` op een ESXi-host waarop NetFlow/IPFIX naar een collector is geactiveerd:

```text output
  com.vmware.common.netflow.config:
      collectorIP = 10.20.50.15
      collectorPort = 2055
      activeFlowTimeout = 60
      idleFlowTimeout = 15
      samplingRate = 0
      internalFlowsOnly = false
```

## Veelvoorkomende fouten

- **NetFlow wel op de VDS instellen maar niet op de portgroup inschakelen**: De collector blijft leeg omdat elke Distributed Port Group NetFlow standaard op `Disabled` heeft staan.
- **Geen Switch IP-adres invullen bij NetFlow**: Zonder ingesteld Switch IP-adres stuurt de ESXi-host geen IPFIX-pakketten naar de collector.
- **Port Mirroring permanent aan laten staan op drukke portgroups**: Volledige pakketspiegeling verdubbelt de interne switch-belasting en kan CPU-gebruik of pakketverlies op de uplink veroorzaken. Stel bij twijfel een *Sampling rate* of *Mirrored packet length* in en schakel de sessie na onderzoek weer uit.
- **Firewall blokkeert UDP-poort naar de collector**: Zorg dat de ESXi-management-VMkernel (vmk0) via UDP 2055/4739 de collector mag bereiken.

## Controle achteraf

- De NetFlow-collector ontvangt binnen 60 seconden (*Active flow timeout*) actuele flow-records vanaf het geconfigureerde Switch IP-adres.
- Bij Port Mirroring verschijnen de gespiegelde frames op de doel-VM of collector (te verifiëren met `tcpdump -i eth1 -n` op de analyzer-VM).
- De ESXi-uplinks vertonen geen stijging in dropped packets via `esxcli network nic stats get -n vmnic0`.

---
id: virt-vsphere-vds-private-vlan-pvlan
title: Private VLANs (PVLAN: Promiscuous, Isolated, Community) inrichten op een vSphere Distributed Switch
category: virtualisatie
subcategory: VMware vSphere
description: Stappenplan om Private VLANs (PVLAN) met Promiscuous-, Isolated- en Community-poorten in te richten op een vSphere Distributed Switch voor microsegmentatie op laag 2.
kind: procedure
platform: VMware vSphere 8
difficulty: gevorderd
tech: [VMware vSphere, VDS, PowerCLI]
tags: [vds, pvlan, private-vlan, promiscuous, isolated, community, dmz, microsegmentatie]
wp: [P2-K1-W2, P2-K2-W1]
related: [vsphere-distributed-switch-host-migratie, virt-vsphere-vds-netflow-port-mirroring, esxi-hardening-checklist]
status: practice
errorcodes: []
source: VMware vSphere Networking Documentation | https://docs.vmware.com/en/VMware-vSphere/8.0/vsphere-networking/index.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

VM's binnen hetzelfde IP-subnet op laag 2 van elkaar isoleren zonder voor elke VM een apart VLAN en subnet aan te maken. Private VLANs (PVLAN) worden veel gebruikt in DMZ-omgevingen, multi-tenant clusters of quarantainenetwerken.

## Architectuur en kernbegrippen

Een Private VLAN splitst één *Primary VLAN* op in een of meer *Secondary VLANs*. De communicatieregels hangen af van het gekozen PVLAN-type. Omdat PVLAN op laag 2 werkt, moet ook de aangesloten fysieke top-of-rack switch PVLAN ondersteunen (of in trunk-modus alle primaire en secundaire VLAN-ID's doorlaten naar een PVLAN-aware router/firewall).

| PVLAN-type | Mag communiceren met | Typische toepassing |
| --- | --- | --- |
| Promiscuous | Alle poorten binnen hetzelfde Primary VLAN (Promiscuous, Isolated en Community) | Default gateway, firewall-interface, centrale monitoring |
| Isolated | Alleen Promiscuous-poorten (niet met andere Isolated- of Community-poorten) | Publieke DMZ-webservers of geïsoleerde tenant-VM's |
| Community | Andere poorten in hetzelfde Community-VLAN én Promiscuous-poorten | Cluster van samenwerkende applicatieservers binnen één tenant |

## Configuratie en commando's

Controleer eerst via PowerCLI de huidige PVLAN-toewijzingen op de vSphere Distributed Switch:

```powershell safe
Connect-VIServer -Server "vcenter01.corp.local"
Get-VDSwitchPrivateVlan -VDSwitch "VDS-DMZ-01"
```

Definieer vervolgens het Primary VLAN (bijvoorbeeld `200`) met bijbehorende Secondary VLANs (`200` Promiscuous, `201` Isolated en `202` Community) en koppel ze aan nieuwe Distributed Port Groups:

```powershell change admin
New-VDSwitchPrivateVlan -VDSwitch "VDS-DMZ-01" -PrimaryVlanId 200 -SecondaryVlanId 200 -PrivateVlanType Promiscuous
New-VDSwitchPrivateVlan -VDSwitch "VDS-DMZ-01" -PrimaryVlanId 200 -SecondaryVlanId 201 -PrivateVlanType Isolated
New-VDSwitchPrivateVlan -VDSwitch "VDS-DMZ-01" -PrimaryVlanId 200 -SecondaryVlanId 202 -PrivateVlanType Community

New-VDPortgroup -VDSwitch "VDS-DMZ-01" -Name "PG-DMZ-Promiscuous-200" -NumPorts 16
Set-VDPortgroup -VDPortgroup "PG-DMZ-Promiscuous-200" -VlanPrivateVlanId 200

New-VDPortgroup -VDSwitch "VDS-DMZ-01" -Name "PG-DMZ-Isolated-201" -NumPorts 64
Set-VDPortgroup -VDPortgroup "PG-DMZ-Isolated-201" -VlanPrivateVlanId 201

New-VDPortgroup -VDSwitch "VDS-DMZ-01" -Name "PG-DMZ-Community-202" -NumPorts 32
Set-VDPortgroup -VDPortgroup "PG-DMZ-Community-202" -VlanPrivateVlanId 202
```

Vergeet niet op de fysieke switchpoorten richting de ESXi-uplinks de VLAN's `200, 201, 202` op de trunk toe te staan én de PVLAN-koppeling op de fysieke switch te configureren als het verkeer de ESXi-host verlaat.

## Voorbeeld

Uitvoer van `Get-VDSwitchPrivateVlan -VDSwitch "VDS-DMZ-01"` na succesvolle configuratie:

```text output
PrimaryVlanId  SecondaryVlanId  PrivateVlanType  VDSwitch
-------------  ---------------  ---------------  --------
200            200              Promiscuous      VDS-DMZ-01
200            201              Isolated         VDS-DMZ-01
200            202              Community        VDS-DMZ-01
```

## Veelvoorkomende fouten

- **Fysieke switch niet configureren voor de secundaire VLAN's**: Verkeer tussen een Isolated-VM op ESXi-host 1 en de gateway op de fysieke router wordt gedropt als de fysieke trunk alleen Primary VLAN `200` toestaat en niet Secondary VLAN `201`.
- **Verwachten dat twee Isolated-VM's via de default gateway niet met elkaar kunnen praten**: PVLAN blokkeert alleen direct laag-2-verkeer. Als op de router *Proxy ARP* of een ruime L3-firewallregel aanstaat, kan verkeer alsnog via de router heen en terug lopen.
- **PVLAN proberen in te stellen op een vSphere Standard Switch (VSS)**: Private VLANs zijn uitsluitend beschikbaar op een vSphere Distributed Switch (VDS).
- **Verkeerde VLAN-ID in de portgroup**: Koppel altijd het Secondary VLAN ID (bijv. `201`) aan de portgroup, niet het algemene VLAN-type `VLAN`.

## Controle achteraf

- Twee VM's in `PG-DMZ-Isolated-201` (op dezelfde én op verschillende ESXi-hosts) kunnen de default gateway in `PG-DMZ-Promiscuous-200` pingen, maar elkaar niet bereiken (ARP/ICMP faalt).
- Twee VM's in `PG-DMZ-Community-202` kunnen zowel elkaar als de gateway bereiken, maar niet de VM's in `PG-DMZ-Isolated-201`.
- `Get-VDPortgroup -VDSwitch "VDS-DMZ-01" | Select-Object Name, VlanConfiguration` toont voor elke portgroup het juiste `PrivateVlanId`.

---
id: virt-vsphere-vm-encryption-storage-policy
title: VM-encryptie toepassen via VM Storage Policies (SPBM) in vSphere
category: virtualisatie
subcategory: VMware vSphere
description: Handleiding om virtuele machines en VMDK-schijven transparant te versleutelen met vSphere VM Encryption via Storage Policy-Based Management (SPBM).
kind: procedure
platform: VMware vSphere 8
difficulty: gevorderd
tech: [VMware vSphere, SPBM, PowerCLI]
tags: [vm-encryption, spbm, storage-policy, vmdk, vmotion-encryption, kms, nkp, security]
wp: [P2-K1-W1, P2-K2-W1]
related: [virt-vsphere-native-key-provider-vtpm, vsphere-key-provider-continuiteit, virt-vsphere-tpm2-secure-boot-esxi-host]
status: practice
errorcodes: []
source: VMware vSphere Security Documentation | https://docs.vmware.com/en/VMware-vSphere/8.0/vsphere-security/index.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gevoelige workloads op hypervisorniveau versleutelen zonder software in het gastbesturingssysteem te installeren. Met *VM Encryption* via *Storage Policy-Based Management* (SPBM) zijn zowel de VM-configuratiebestanden (VM Home) als de virtuele schijven (VMDK) op opslagniveau beschermd tegen ongeautoriseerde toegang.

## Architectuur en kernbegrippen

vSphere VM Encryption gebruikt een tweelaags sleutelmodel (XTS-AES-256). Elke versleutelde VM heeft eigen interne *Data Encryption Keys* (DEK's) voor VM Home en VMDK's, die worden versleuteld door een *Key Encryption Key* (KEK) uit de gekoppelde Key Provider (NKP of externe KMS). Omdat encryptie in de ESXi I/O-filterlaag plaatsvindt, werkt het onafhankelijk van het type datastore (VMFS, NFS, vSAN).

| Component | Beschrijving | Aandachtspunt |
| --- | --- | --- |
| VM Home-encryptie | Versleutelt `.vmx`, `.nvram`, `.vmsd` en swap/suspend-bestanden | Verplicht bij het versleutelen van een VM |
| Hard Disk-encryptie | Versleutelt individuele `.vmdk`-bestanden | Kan per schijf worden toegepast of uitgesloten |
| Encrypted vMotion | Beveiligt geheugenverkeer tijdens live migratie (`Opportunistic` of `Required`) | Voor versleutelde VM's staat dit standaard op `Required` |
| Shallow vs. Deep Recrypt | Shallow vervangt alleen de KEK (snel); Deep herversleutelt alle data met nieuwe DEK | Deep Recrypt vereist dat de VM uitstaat en geen snapshots heeft |

## Configuratie en commando's

Controleer eerst via PowerCLI of de standaard `VM Encryption Policy` aanwezig is en of de doel-VM geen actieve snapshots heeft:

```powershell safe
Connect-VIServer -Server "vcenter01.corp.local"
Get-SpbmStoragePolicy -Name "VM Encryption Policy"
Get-VM -Name "APP-FIN-01" | Get-Snapshot
Get-VM -Name "APP-FIN-01" | Get-SpbmEntityConfiguration
```

Een bestaande VM versleutelen vereist dat de VM is uitgeschakeld (*Powered Off*) en geen snapshots bevat. Pas daarna de storage policy toe op zowel de VM Home als alle gekoppelde harde schijven:

```powershell change admin
$policy = Get-SpbmStoragePolicy -Name "VM Encryption Policy"
$vm = Get-VM -Name "APP-FIN-01"

Stop-VMGuest -VM $vm -Confirm:$false
# Wacht tot PowerState gelijk is aan PoweredOff
Set-SpbmEntityConfiguration -Configuration (Get-SpbmEntityConfiguration -VM $vm) -StoragePolicy $policy
Get-HardDisk -VM $vm | ForEach-Object {
    Set-SpbmEntityConfiguration -Configuration (Get-SpbmEntityConfiguration -HardDisk $_) -StoragePolicy $policy
}
Start-VM -VM $vm
```

## Voorbeeld

Uitvoer van `Get-SpbmEntityConfiguration` nadat de encryptie-policy succesvol op VM Home en de eerste schijf is toegepast:

```text output
Entity                   Storage Policy        Status
------                   --------------        ------
APP-FIN-01               VM Encryption Policy  compliant
Hard disk 1              VM Encryption Policy  compliant
```

## Veelvoorkomende fouten

- **Proberen een ingeschakelde VM of VM met snapshots te versleutelen**: vCenter weigert het wijzigen van de encryptiestatus zolang de VM aanstaat of snapshots bevat. Verwijder eerst alle snapshots en zet de VM uit.
- **Ontbrekende `Cryptographic Operations`-rechten**: Zelfs met standaard VM-beheerrechten faalt encryptie als de gebruiker geen rol met *Cryptographic Operations* (zoals `Administrator` of `No Cryptography Administrator`-uitzondering) heeft.
- **Data-deduplicatie en compressie op externe SAN-arrays verliezen effectiviteit**: Versleutelde VMDK-blokken zijn niet meer te dedupliceren op het onderliggende storage-array. Houd rekening met extra opslagcapaciteit.
- **Back-upsoftware niet voorbereid op versleutelde VM's**: Controleer of het back-upaccount over de juiste cryptografische VADP-rechten beschikt, anders mislukken back-ups van versleutelde VM's.

## Controle achteraf

- `Get-VM -Name "APP-FIN-01" | Get-SpbmEntityConfiguration` toont de status `compliant` voor zowel de VM als alle versleutelde schijven.
- In de vSphere Client onder **VM > Summary > VM Storage Policies** staat *Encryption: Encrypted*.
- Een live vMotion van de VM naar een andere ESXi-host slaagt zonder foutmeldingen (waarmee ook Encrypted vMotion is geverifieerd).

---
id: virt-vsphere-esxi-custom-iso-vendor-addon
title: Leverancierspecifieke ESXi-images (HPE, Dell, Lenovo) beheren met vLCM Vendor Addons
category: virtualisatie
subcategory: VMware vSphere
description: Stappenplan voor het samenstellen en beheren van uniforme cluster-images met vSphere Lifecycle Manager (vLCM) Base Images en Vendor Addons voor HPE, Dell en Lenovo.
kind: procedure
platform: VMware vSphere 8
difficulty: gemiddeld
tech: [VMware vSphere, vLCM, ESXi]
tags: [vlcm, vendor-addon, custom-iso, hpe, dell, lenovo, lifecycle-manager, esxi-image]
wp: [B1-K2-W1, P2-K1-W1]
related: [vsphere-vlcm-host-update-remediatie, vsphere-upgrade-volgorde-patchplanning, virt-vsphere-tpm2-secure-boot-esxi-host]
status: practice
errorcodes: []
source: VMware vSphere Lifecycle Manager Documentation | https://docs.vmware.com/en/VMware-vSphere/8.0/vsphere-lifecycle-manager/index.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

ESXi-hosts binnen een cluster voorzien van exact dezelfde combinatie van ESXi-versie, leveranciersdrivers en firmware-integratie zonder handmatig losse Custom ISO's te hoeven downloaden en onderhouden. Met vSphere Lifecycle Manager (vLCM) *Single Image* beheer je dit declaratief op clusterniveau.

## Architectuur en kernbegrippen

In plaats van traditionele baselines en handmatige vendor-ISO's bouwt vLCM een gewenst cluster-image (*Desired State*) op uit losse bouwstenen. Wanneer een nieuwe ESXi-patch verschijnt, vervang je alleen de Base Image terwijl de Vendor Addon en eventuele losse componenten behouden blijven.

| vLCM-bouwsteen | Inhoud | Bron |
| --- | --- | --- |
| ESXi Base Image | Standaard VMware ESXi-release en beveiligingspatches | VMware Online Depot of offline depot-ZIP |
| Vendor Addon | Leverancierspecifieke drivers, CIM-providers en beheertools (bijv. HPE, Dell, Lenovo) | Vendor Online Depot of offline addon-ZIP |
| Firmware and Drivers Addon | Integratie met Hardware Support Manager (HSM), zoals HPE OneView, Dell OMIVV/OMEVV of Lenovo LXCI | Geregistreerde HSM-appliance |
| Independent Components | Losse extra VIB's of drivers (bijv. specifieke HBA- of NIC-driver, NSX-componenten) | Los geüploade component-ZIP |

## Configuratie en commando's

Controleer op een bestaande ESXi-host welk image profile en welke vendor-VIB's momenteel actief zijn:

```bash safe
esxcli hardware platform get
esxcli software profile get
esxcli software vib list | grep -iE "hpe|dell|lenovo|ams|ism"
```

Via PowerCLI kun je vanuit een lokaal of gedownload offline depot-ZIP snel controleren welke Base Images en Vendor Addons beschikbaar zijn voordat je ze in vLCM importeert:

```powershell safe
Get-DepotBaseImage -Depot "C:\Depots\VMware-ESXi-8.0U3-depot.zip"
Get-DepotAddOn -Depot "C:\Depots\HPE-803.0.0.11.8.0.5-Addon-depot.zip"
Get-DepotComponent -Depot "C:\Depots\HPE-803.0.0.11.8.0.5-Addon-depot.zip" | Select-Object Name, Version, Vendor -First 10
```

In de vSphere Client configureer je het cluster-image via:
1. Ga naar **Lifecycle Manager > Image Depot** en controleer of de online depots (of geïmporteerde offline ZIP-bundels) zijn gesynchroniseerd.
2. Selecteer het cluster en open **Updates > Image > Setup Image**.
3. Kies de gewenste **ESXi Version** (Base Image), selecteer de bijpassende **Vendor Addon** (bijv. *Dell PowerEdge Addon* of *HPE Customization*) en sla het image op.
4. Klik op **Check Compliance** om afwijkingen per host te zien en start **Remediate All** om de hosts één voor één automatisch via *Maintenance Mode* bij te werken.

## Voorbeeld

Uitvoer van `esxcli software profile get` op een host die via vLCM met een Vendor Addon is bijgewerkt:

```text output
(Updated) ESXi-8.0U3b-24280767-standard
   Name: (Updated) ESXi-8.0U3b-24280767-standard
   Vendor: VMware, Inc.
   Creation Time: 2026-10-14T11:22:09
   Modification Time: 2026-10-14T11:24:41
   Acceptance Level: PartnerSupported
```

## Veelvoorkomende fouten

- **Verschillende servermerken in één vLCM-cluster mengen**: Een vLCM-cluster kan maar één Vendor Addon tegelijk gebruiken. Plaats HPE- en Dell-servers in afzonderlijke clusters.
- **Verouderde Vendor Addon combineren met een nieuwe ESXi-update**: Sommige leveranciersdrivers zijn alleen gevalideerd voor een specifieke Update-release (bijv. 8.0 U3). Controleer altijd de Broadcom/VMware Compatibility Guide (VCG) voordat je de Base Image verhoogt.
- **Vergeten een Custom ISO-installatie om te zetten naar vLCM Image**: Als je op een nieuwe host eerst een Custom ISO installeert met oudere VIB's dan de Vendor Addon, rapporteert vLCM een *Non-Compliant* status totdat de host is geremedieerd.
- **Geen Hardware Support Manager gekoppeld bij firmware-eisen**: Een Vendor Addon werkt alleen ESXi-drivers en -tools bij, niet de BIOS-, NIC- of RAID-firmware. Voor firmware-updates is een HSM-integratie vereist.

## Controle achteraf

- Onder **Cluster > Updates > Image** tonen alle ESXi-hosts de status **Compliant** en geen *Hardware Compatibility* waarschuwingen.
- `esxcli software vib list` op elke host toont identieke driver- en vendor-toolversies.
- Alle hosts zijn uit *Maintenance Mode* en vSphere HA/DRS rapporteren een gezonde clusterstatus.

---
id: virt-vsphere-vcenter-sso-ad-ldaps-federation
title: vCenter Single Sign-On koppelen aan Active Directory via LDAPS of Microsoft Entra ID Federation
category: virtualisatie
subcategory: VMware vSphere
description: Configuratiegids voor het veilig koppelen van vCenter Single Sign-On (SSO) aan Active Directory over LDAPS of moderne OIDC-federatie met Microsoft Entra ID.
kind: procedure
platform: VMware vSphere 8
difficulty: gemiddeld
tech: [VMware vSphere, vCenter, Active Directory, Entra ID]
tags: [vcenter, sso, ldaps, entra-id, federation, oidc, active-directory, mfa]
wp: [P2-K1-W1, P2-K2-W1]
related: [vsphere-sso-rollen-permissies-beheer, esxi-hardening-checklist, virt-vsphere-vcenter-backup-scheduler-sftp]
status: practice
errorcodes: []
source: VMware vSphere Authentication Documentation | https://docs.vmware.com/en/VMware-vSphere/8.0/vsphere-authentication/index.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Centrale authenticatie en toegangscontrole voor vCenter Server inrichten zonder het verouderde *Integrated Windows Authentication* (IWA). Met Active Directory over LDAPS versleutel je directory-verkeer, terwijl Identity Federation met Microsoft Entra ID (OIDC) moderne MFA en Conditional Access afdwingt.

## Architectuur en kernbegrippen

vCenter Server 8 ondersteunt meerdere identiteitsbronnen binnen het SSO-domein (standaard `vsphere.local`). IWA is uitgefaseerd; gebruik voor on-premises AD altijd **Active Directory over LDAP met TLS (LDAPS, TCP 636)** en voor cloud-identiteiten **Identity Federation (OIDC/OAuth 2.0)**.

| Koppelingsmethode | Protocol & Poort | Ondersteuning voor MFA | Belangrijkste voordeel |
| --- | --- | --- | --- |
| AD over LDAPS | LDAPS (TCP 636) of Global Catalog SSL (TCP 3269) | Beperkt (via externe RADIUS/smartcard) | Eenvoudige on-premises koppeling zonder domeinlidmaatschap van VCSA |
| Identity Federation (Entra ID / Okta / ADFS) | OIDC / OAuth 2.0 over HTTPS (TCP 443) | Volledig (Entra ID MFA, FIDO2, Conditional Access) | Wachtwoorden passeren vCenter niet; volledige ondersteuning voor Zero Trust |
| Lokale SSO (`vsphere.local`) | Intern in VCSA | Nee | Noodtoegang (*break-glass* `administrator@vsphere.local`) bij IdP-storing |

## Configuratie en commando's

Controleer eerst vanuit de VCSA-shell of de domeincontroller bereikbaar is op LDAPS (poort 636) en haal het CA-certificaat op om de vertrouwensketen te verifiëren:

```bash safe
openssl s_client -connect dc01.corp.local:636 -showcerts </dev/null
/usr/lib/vmware-vmafd/bin/vecs-cli entry list --store TRUSTED_ROOTS --text | grep -E "Subject:|Not After"
service-control --status vmware-sts-idmd
```

Voor **Active Directory over LDAPS** configureer je in de vSphere Client:
1. Ga naar **Administration > Single Sign On > Configuration > Identity Provider > Identity Sources > Add**.
2. Kies **Active Directory over LDAP**, vul de Base DN voor gebruikers en groepen in, en geef een dedicated service-account op met leesrechten in AD.
3. Vul als Primary en Secondary URL `ldaps://dc01.corp.local:636` en `ldaps://dc02.corp.local:636` in en upload het **Root/Issuing CA-certificaat** (`.cer` in Base-64 PEM-formaat).

Voor **Microsoft Entra ID Federation**:
1. Kies onder **Identity Provider > Change Identity Provider** voor **Microsoft Entra ID** (of ADFS/Okta).
2. Registreer een Enterprise Application / App Registration in Entra ID met de Redirect URI van vCenter, kopieer de **Client ID**, **Client Secret** en **OpenID Configuration URL**, en stel de SCIM/directory-synchronisatie in.

Controleer na het koppelen via PowerCLI of AD-groepen correct aan vSphere-rollen zijn toegewezen:

```powershell safe
Connect-VIServer -Server "vcenter01.corp.local"
Get-VIPermission | Select-Object Entity, Principal, Role, Propagate
```

## Voorbeeld

Uitvoer van `openssl s_client` die bevestigt dat de domeincontroller een geldig TLS-certificaat op poort 636 aanbiedt:

```text output
CONNECTED(00000003)
depth=1 DC = local, DC = corp, CN = CORP-Issuing-CA01
verify return:1
depth=0 CN = dc01.corp.local
verify return:1
SSL-Session:
    Protocol  : TLSv1.3
    Cipher    : TLS_AES_256_GCM_SHA384
```

## Veelvoorkomende fouten

- **Alleen het domeincontroller-certificaat uploaden in plaats van het CA-certificaat**: Bij certificaatvernieuwing op de DC breekt LDAPS direct. Upload altijd de interne Root CA (en eventuele Intermediate CA).
- **Koppelen op een losse DC zonder secundaire URL**: Als die ene domeincontroller opnieuw opstart tijdens Windows Updates, kan niemand meer inloggen op vCenter. Geef altijd een secundaire LDAPS-URL op.
- **Break-glass account uitschakelen na activeren van Entra ID Federation**: Bij een internet- of IdP-storing kun je nog steeds inloggen met `administrator@vsphere.local` via de directe vCenter-URL. Bewaar dit wachtwoord veilig en test toegang periodiek.
- **Geen rechten toekennen aan AD-groepen maar aan losse gebruikers**: Beheer toegang via beveiligingsgroepen (bijv. `GRP-vSphere-Admins`) zodat bij functiewijziging rechten automatisch meeveranderen.

## Controle achteraf

- Een testgebruiker uit de gekoppelde AD- of Entra ID-groep kan inloggen op `https://vcenter01.corp.local/ui` en ziet alleen de objecten waarvoor de toegewezen rol rechten geeft.
- Bij Entra ID Federation wordt de MFA-prompt uit Conditional Access daadwerkelijk afgedwongen.
- In `/var/log/vmware/sso/vmware-identity-sts.log` staan geen TLS- of bind-fouten meer.

---
id: virt-vsphere-vm-tools-automatic-upgrade
title: VMware Tools op schaal bijwerken zonder onverwachte herstarts
category: virtualisatie
subcategory: VMware vSphere
description: Praktische aanpak om VMware Tools op Windows- en Linux-VM's gecontroleerd en op schaal bij te werken zonder ongeplande herstarts van productieservers.
kind: procedure
platform: VMware vSphere 8
difficulty: gemiddeld
tech: [VMware vSphere, VMware Tools, PowerCLI]
tags: [vmware-tools, open-vm-tools, powercli, upgrade, noreboot, productlocker, lifecycle]
wp: [B1-K2-W1, B1-K2-W2]
related: [vsphere-vmware-tools-in-vsphere, vsphere-upgrade-volgorde-patchplanning, vsphere-vlcm-host-update-remediatie]
status: practice
errorcodes: []
source: VMware Tools Administration Guide | https://docs.vmware.com/en/VMware-Tools/12.4.0/com.vmware.vsphere.vmwaretools.doc/GUID-08BB9465-D40A-4E16-9E15-8C016CC8166F.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

VMware Tools in een volledige vSphere-omgeving actueel houden voor optimale netwerk- en opslagprestaties (`vmxnet3`, `PVSCSI`) en tijdige beveiligingspatches, zonder dat productieservers midden op de dag onverwacht herstarten.

## Architectuur en kernbegrippen

Hoe je VMware Tools bijwerkt hangt sterk af van het gastbesturingssysteem en de gekozen upgrademethode. Op moderne Linux-distributies beheer je `open-vm-tools` via de OS-pakketbeheerder (`apt` of `dnf`) en niet via vCenter. Op Windows-VM's kun je veilig updaten via PowerCLI met `-NoReboot` of via het beleid *Check and upgrade VMware Tools before each power on* (`upgradeAtPowerCycle`).

| Methode | Geschikt voor | Herstartgedrag | Beheervoordeel |
| --- | --- | --- | --- |
| PowerCLI `Update-Tools -NoReboot` | Windows-VM's | Geen automatische herstart (eventuele reboot uitstellen tot onderhoudsvenster) | Volledige controle over batchgrootte en timing |
| `upgradeAtPowerCycle` (VM-optie) | Windows-VM's | Upgrade start pas bij volgende reguliere reboot/power-on | Volledig geautomatiseerd tijdens reguliere OS-patchrondes |
| Centrale `ProductLockerLocation` | Alle ESXi-hosts in cluster | Niet van toepassing | Eén gedeelde datastore-map voor de nieuwste VMware Tools-versie |
| OS Package Manager (`open-vm-tools`) | Linux-VM's (RHEL, Ubuntu, Debian, SLES) | Geen herstart vereist (alleen `vmtoolsd`-herstart) | Ondersteund door Linux-leverancier en geïntegreerd in OS-patching |

## Configuratie en commando's

Inventariseer eerst via PowerCLI welke ingeschakelde VM's verouderde VMware Tools draaien en maak onderscheid tussen Windows en Linux:

```powershell safe
Connect-VIServer -Server "vcenter01.corp.local"
Get-VM | Where-Object { $_.PowerState -eq 'PoweredOn' } | Select-Object Name,
    @{N='OS';E={$_.ExtensionData.Guest.GuestFullName}},
    @{N='ToolsStatus';E={$_.ExtensionData.Guest.ToolsStatus}},
    @{N='ToolsVersionStatus';E={$_.ExtensionData.Guest.ToolsVersionStatus2}},
    @{N='ToolsVersion';E={$_.ExtensionData.Guest.ToolsVersion}} |
    Where-Object { $_.ToolsVersionStatus -eq 'guestToolsNeedUpgrade' } |
    Format-Table -AutoSize
```

Werk een geselecteerde batch Windows-VM's bij zonder directe herstart (de MSI-parameter `/s /v"/qn REBOOT=R"` wordt door `-NoReboot` afgedwongen):

```powershell change admin
$targets = Get-Cluster -Name "CL-Prod-01" | Get-VM | Where-Object {
    $_.PowerState -eq 'PoweredOn' -and
    $_.ExtensionData.Guest.GuestFamily -eq 'windowsGuest' -and
    $_.ExtensionData.Guest.ToolsVersionStatus2 -eq 'guestToolsNeedUpgrade'
}

foreach ($vm in $targets) {
    Write-Host "Start VMware Tools upgrade zonder reboot op $($vm.Name)"
    Update-Tools -VM $vm -NoReboot -RunAsync | Out-Null
}
```

Controleer op een Linux-VM de status van `open-vm-tools` rechtstreeks in het gast-OS:

```bash safe
vmware-toolbox-cmd -v
systemctl status vmtoolsd --no-pager
```

## Voorbeeld

Uitvoer van het PowerCLI-inventarisatiescript vóór het starten van de upgradebatch:

```text output
Name        OS                                    ToolsStatus ToolsVersionStatus    ToolsVersion
----        --                                    ----------- ------------------    ------------
APP-WEB-01  Microsoft Windows Server 2022 (64-bit) toolsOld   guestToolsNeedUpgrade 12352
SQL-PRD-02  Microsoft Windows Server 2022 (64-bit) toolsOld   guestToolsNeedUpgrade 12352
```

## Veelvoorkomende fouten

- **`Update-Tools` uitvoeren zonder `-NoReboot`**: Zonder deze parameter kan de Windows-installer na het vervangen van `vmxnet3`- of `PVSCSI`-stuurprogramma's direct een herstart initiëren tijdens kantooruren.
- **vSphere-upgrade starten op een Linux-VM met `open-vm-tools`**: vSphere meldt de status als *Guest Managed* (`guestToolsUnmanaged` / `guestToolsCurrent`). Probeer geen ISO-upgrade te forceren op Linux-VM's; update `open-vm-tools` via `dnf update` of `apt upgrade`.
- **Verouderde VMware Tools-versie op ESXi-hosts**: Als de ESXi-hosts niet recent zijn gepatcht, bevat het lokale `/productLocker` een oude versie. Configureer een centrale `UserVars.ProductLockerLocation` op een gedeelde datastore om sneller nieuwe Tools-versies uit te rollen zonder ESXi-reboots.
- **Te veel gelijktijdige upgrades in één cluster**: Het massaal starten van tientallen MSI-installaties tegelijk veroorzaakt hoge CPU- en I/O-pieken op de datastore. Werk in batches van 5 tot 10 VM's.

## Controle achteraf

- Het inventarisatiescript toont `ToolsVersionStatus: guestToolsCurrent` en het verwachte versienummer voor alle bijgewerkte Windows-VM's.
- In de Windows Event Log (`Application`) staat *VMware Tools -- Configuration completed successfully* zonder foutmeldingen.
- Plan bij Windows-VM's waar een *Pending Reboot* nodig was voor driververvanging een reguliere herstart in het eerstvolgende onderhoudsvenster.

---
id: virt-vsphere-vcenter-backup-scheduler-sftp
title: Geautomatiseerde VCSA file-based back-up naar SFTP/SMB plannen en retentie testen
category: virtualisatie
subcategory: VMware vSphere
description: Stappenplan om de ingebouwde file-based back-up van vCenter Server Appliance (VCSA) via SFTP of SMB te automatiseren, te versleutelen en op herstelbaarheid te verifiëren.
kind: procedure
platform: VMware vSphere 8
difficulty: gemiddeld
tech: [VMware vSphere, VCSA, SFTP]
tags: [vcsa, vcenter, backup, sftp, smb, vami, retentie, disaster-recovery]
wp: [B1-K2-W2, P2-K1-W1]
related: [vcenter-filebackup-herstelprocedure, vsphere-key-provider-continuiteit, vsphere-upgrade-volgorde-patchplanning]
status: practice
errorcodes: []
source: VMware vCenter Server Installation and Setup | https://docs.vmware.com/en/VMware-vSphere/8.0/vsphere-vcenter-installation/index.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een betrouwbare, ondersteunde en geautomatiseerde dagelijkse back-up van vCenter Server Appliance (VCSA) inrichten. De ingebouwde *File-Based Backup* in VAMI zorgt voor een applicatie-consistente export van de vPostgres-database, SSO-configuratie en certificaten zonder afhankelijkheid van VM-snapshots.

## Architectuur en kernbegrippen

vCenter Server ondersteunt file-based back-ups naar SFTP, FTPS, HTTPS, NFS en SMB. Tijdens een back-up pauzeert de *Appliance Management Service* (`applmgmt`) schrijfacties waar nodig, maakt een consistente dump van de database en configuratie, en streamt deze (optioneel versleuteld) naar de externe locatie.

| Instelling in VAMI | Aanbevolen waarde | Toelichting |
| --- | --- | --- |
| Protocol | `sftp://` of `smb://` | SFTP (TCP 22) voorkomt SMB-signing/versieproblemen en werkt betrouwbaar over VLAN's |
| Backup location | `sftp://backup01.corp.local:22/vcsa-backups` | Gebruik een dedicated map per vCenter-instantie |
| Schedule | Dagelijks buiten piekuren (bijv. `02:00`) | Voorkomt overlap met reguliere VM-back-ups |
| Encrypt backup | Ingeschakeld met sterk wachtwoord | Verplicht als vCenter een Native Key Provider of gevoelige SSO-data bevat |
| Number of backups to retain | Minimaal `14` tot `30` | VCSA verwijdert oudere back-upmappen automatisch op basis van retentie |
| Data | *Common* + *Stats, Events, and Tasks* (optioneel) | Zonder historische data blijft de back-up compact en snel herstelbaar |

## Configuratie en commando's

Controleer eerst vanuit de VCSA Bash-shell of de `applmgmt`-service draait en of de SFTP-server vanaf de VCSA bereikbaar is:

```bash safe
service-control --status applmgmt
nc -zv backup01.corp.local 22
tail -n 30 /var/log/vmware/applmgmt/backup.log
```

Configureer het back-upschema via de VCSA Management Interface (**VAMI** op `https://vcenter01.corp.local:5480`):
1. Log in als `root` en ga naar **Backup > Configure**.
2. Vul de **Backup location** in (bijv. `sftp://backup01.corp.local:22/vcsa-backups`) met gebruikersnaam en wachtwoord van het dedicated back-upaccount.
3. Kies een dagelijks schema, stel **Number of backups to retain** in op `14`, en schakel **Encrypt backup** in met een wachtwoord uit de wachtwoordkluis.
4. Klik op **Create** en start direct een handmatige testrun via **Backup Now**.

Je kunt de status van geplande en voltooide back-ups ook uitlezen via de VCSA REST API (bijvoorbeeld vanuit monitoring):

```bash safe
curl -sk -X POST -u 'administrator@vsphere.local' \
  https://vcenter01.corp.local/api/session

curl -sk -H "vmware-api-session-id: <SESSION_ID>" \
  https://vcenter01.corp.local/api/appliance/recovery/backup/schedules
```

## Voorbeeld

Uitvoer van de VCSA back-uplog (`backup.log`) bij een geslaagde geautomatiseerde SFTP-back-up:

```text output
2026-12-09T02:00:04.112 [20261209-020002-18492011] [MainProcess:PID-18422] [BackupManager::main] INFO: Starting backup to sftp://backup01.corp.local:22/vcsa-backups/vCenter/sn_vcenter01.corp.local/S_8.0.3.00400_20261209-020002_
2026-12-09T02:04:19.448 [20261209-020002-18492011] [MainProcess:PID-18422] [BackupManager::main] INFO: Backup job completed successfully.
2026-12-09T02:04:20.015 [20261209-020002-18492011] [MainProcess:PID-18422] [RetentionManager::cleanup] INFO: Retained 14 backups, deleted 1 expired backup.
```

## Veelvoorkomende fouten

- **De back-updoelmap op een datastore binnen dezelfde vCenter-omgeving zetten**: Als het cluster of de storage uitvalt, kun je niet bij de VCSA-back-up. Sla back-ups altijd op een onafhankelijke back-upserver of off-cluster NAS op.
- **Geen encryptiewachtwoord documenteren**: Zonder het bijbehorende encryptiewachtwoord weigert de VCSA Restore-wizard de back-up terug te zetten. Bewaar het wachtwoord in een kluis buiten vCenter.
- **SMB-foutmelding door verouderde SMBv1 of ontbrekende schrijfrechten**: VCSA 8 ondersteunt SMBv2/v3. Controleer bij SMB-fouten zowel de share-rechten als de NTFS-rechten, of schakel over op SFTP.
- **Alleen vertrouwen op VM-level snapshots van vCenter**: Image-based back-ups van vCenter zonder VAMI file-based back-up worden door VMware niet ondersteund voor complexe SSO/Enhanced Linked Mode-herstelscenario's.

## Controle achteraf

- In VAMI onder **Backup > Activity** staat de laatste run op **Succeeded** met een realistische bestandsgrootte.
- Op de SFTP/SMB-server bevat de nieuwste submap het bestand `backup-metadata.json` en de gecomprimeerde archiefbestanden.
- Na het bereiken van de retentiegrens (bijv. 14 dagen) wordt de oudste map daadwerkelijk opgeruimd en blijft voldoende schijfruimte beschikbaar.

---
id: virt-vsphere-esxi-root-wachtwoord-verlopen
title: Verlopen ESXi root-wachtwoord en account-lockout (faillock) voorkomen en via Host Profile of DCUI herstellen
category: virtualisatie
subcategory: VMware vSphere
description: Troubleshooting- en herstelprocedure voor vergrendelde of verlopen ESXi root-accounts, inclusief het afstellen van AccountLockFailures en herstel via Host Profile of DCUI.
kind: troubleshooting
platform: VMware vSphere 8
difficulty: gemiddeld
tech: [VMware vSphere, ESXi, Host Profiles]
tags: [esxi, root-wachtwoord, lockout, pam-tally2, dcui, host-profile, troubleshooting, security]
wp: [B1-K2-W2, P2-K2-W1]
related: [esxi-dcui-host-client-beheernetwerk, esxi-hardening-checklist, virt-vsphere-tpm2-secure-boot-esxi-host]
status: practice
errorcodes: []
source: VMware vSphere Security Documentation | https://docs.vmware.com/en/VMware-vSphere/8.0/vsphere-security/index.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voorkomen dat beheerders worden buitengesloten van een ESXi-host door een verlopen `root`-wachtwoord of herhaalde mislukte aanmeldpogingen (account-lockout), en weten hoe je de toegang op een ondersteunde manier herstelt via DCUI, ESXi Shell of een vSphere Host Profile.

## Architectuur en kernbegrippen

Standaard blokkeert ESXi 8 het `root`-account na **5 mislukte aanmeldpogingen** gedurende **900 seconden (15 minuten)** voor remote toegang (SSH, ESXi Host Client, API). Directe toegang via de **DCUI** (fysieke console of iLO/iDRAC) wordt niet geblokkeerd door deze account-lockout, maar een verlopen wachtwoord moet wel worden gewijzigd. VMware ondersteunt bewust geen wachtwoordreset via GRUB of single-user mode.

| Parameter / Mechanisme | Standaardwaarde (ESXi 8) | Betekenis |
| --- | --- | --- |
| `Security.AccountLockFailures` | `5` | Aantal mislukte pogingen vóór tijdelijke blokkade (`0` schakelt lockout uit) |
| `Security.AccountUnlockTime` | `900` (seconden) | Duur van de blokkade na het bereiken van de limiet |
| `Security.PasswordMaxDays` | `99999` (of aangepast via hardening) | Maximale geldigheid van wachtwoorden in dagen |
| `pam_tally2` | Systeemtool in ESXi Shell | Toont en reset het aantal mislukte aanmeldpogingen per account |
| Host Profile wachtwoordherstel | vCenter-functie (Enterprise Plus) | Stelt een nieuw `root`-wachtwoord in zonder het oude wachtwoord te kennen, mits host verbonden is met vCenter |

## Configuratie en commando's

Controleer via de ESXi Shell (via DCUI **F2 > Troubleshooting Options > Enable ESXi Shell**, daarna `Alt+F1`) of `root` is vergrendeld en bekijk de huidige beveiligingsparameters:

```bash safe
pam_tally2 --user=root
esxcli system settings advanced list -o /Security/AccountLockFailures
esxcli system settings advanced list -o /Security/AccountUnlockTime
esxcli system settings advanced list -o /Security/PasswordMaxDays
```

Reset de lockout-teller direct en pas desgewenst het lockout-beleid of het wachtwoord aan:

```bash change admin
pam_tally2 --user=root --reset
esxcli system settings advanced set -o /Security/AccountLockFailures -i 5
esxcli system settings advanced set -o /Security/AccountUnlockTime -i 900
passwd root
```

Wanneer het `root`-wachtwoord volledig onbekend is maar de ESXi-host nog steeds verbonden is met vCenter Server, herstel je het wachtwoord zonder downtime of herinstallatie via een **Host Profile**:
1. Ga in vCenter naar **Policies and Profiles > Host Profiles** en kies **Extract Host Profile** vanaf de betreffende host.
2. Bewerk het profiel onder **Security and Services > Security Settings > Security > User Configuration > root** en kies **Fixed password configuration** met een nieuw sterk wachtwoord.
3. Koppel het profiel aan de host, zet de host in *Maintenance Mode* en voer **Remediate** uit.

Is de host een standalone ESXi-host zonder vCenter-verbinding en is het `root`-wachtwoord kwijt? Dan is een herinstallatie van ESXi met de optie **Install ESXi, preserve VMFS datastore** de enige door VMware ondersteunde herstelmethode.

## Voorbeeld

Uitvoer van `pam_tally2` op een ESXi-host waar een monitoringtool met een oud wachtwoord het `root`-account heeft vergrendeld:

```text output
[root@esxi02:~] pam_tally2 --user=root
Login           Failures Latest failure     From
root                7    12/10/26 09:14:22  10.20.10.45

[root@esxi02:~] pam_tally2 --user=root --reset
Login           Failures Latest failure     From
root                7    12/10/26 09:14:22  10.20.10.45
```

## Veelvoorkomende fouten

- **De bron van de lockout niet opsporen**: Als een verouderd monitoring-, back-up- of automatiseringsscript (zie het `From`-IP in `pam_tally2`) elke minuut blijft inloggen met een oud wachtwoord, raakt `root` direct na een reset opnieuw vergrendeld.
- **ESXi Shell en SSH na herstel open laten staan**: Schakel na het oplossen van de lockout zowel ESXi Shell als SSH weer uit via DCUI of vCenter om aan de hardening-richtlijnen te voldoen.
- **Strenge `PasswordMaxDays` instellen zonder wachtwoordrotatieproces**: Als het `root`-wachtwoord ongemerkt verloopt, falen scripts en noodtoegang op het moment dat vCenter onbereikbaar is. Gebruik een PAM-kluis of documenteer periodieke rotatie.
- **Verkeerde optie kiezen bij ESXi-herinstallatie**: Kies bij een nood-herinstallatie altijd expliciet voor **Preserve VMFS datastore** om verlies van lokale VM-schijven te voorkomen.

## Controle achteraf

- `pam_tally2 --user=root` toont `0` mislukte pogingen en blijft na 10 minuten nog steeds op `0` staan.
- Aanmelden op de ESXi Host Client (`https://esxi02.corp.local/ui`) met het vernieuwde `root`-wachtwoord slaagt direct.
- In `/var/log/auth.log` verschijnen geen herhaalde `Failed password for root`-meldingen meer.
