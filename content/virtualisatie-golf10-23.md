---
id: virt-sec-hypervisor-management-isolatie
title: Hypervisor-beheernetwerken volledig isoleren van productieverkeer
category: virtualisatie
subcategory: Beveiliging
description: Uitleg en configuratie om managementinterfaces van ESXi, Proxmox VE, Hyper-V en BMC/iLO strikt te scheiden van VM- en productienetwerken.
kind: procedure
platform: VMware vSphere 8 / Proxmox VE 8 / Hyper-V
difficulty: gemiddeld
tech: [VMware ESXi, Proxmox VE, Hyper-V, VLAN]
tags: [management-netwerk, isolatie, out-of-band, ilo, idrac, vlan, jump-host, hardening, segmentatie, esxi]
wp: [B1-K2-W1, P2-K1-W2]
related: [esxi-hardening-checklist, esxi-host-firewall-esxcli, virtualisatie-proxmox-firewall-datacenter-vm-regels, virt-sec-rbac-scheiding-hypervisor-beheer]
status: practice
errorcodes: []
source: VMware vSphere Security Configuration Guide | https://core.vmware.com/security-configuration-guide | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voorkomen dat gecompromitteerde werkstations of productieservers rechtstreeks toegang krijgen tot de beheerinterfaces van hypervisors (vCenter, ESXi, Proxmox VE, Hyper-V) en out-of-band hardwarebeheer (iLO, iDRAC, IPMI). Als een aanvaller het hypervisor-beheernetwerk bereikt, kan één inbraak het volledige virtuele landschap uitschakelen of versleutelen.

## Architectuur en kernbegrippen

Een veilige virtualisatie-architectuur scheidt netwerkverkeer op laag 2 en laag 3 in strikt gescheiden domeinen. Beheerders verbinden nooit rechtstreeks vanaf hun standaard kantoor-VLAN, maar uitsluitend via een geharde *Privileged Access Workstation* (PAW) of bastion/jump-host met MFA en strikte firewallregels.

| Netwerkzone | Doel en aangesloten componenten | Fysieke / logische scheiding | Toegestane bronnen |
| --- | --- | --- | --- |
| Out-of-Band (OOB / BMC) | iLO, iDRAC, IPMI, switch-console | Aparte fysieke poort en dedicated OOB-VLAN | Alleen jump-host / bastion via HTTPS/SSH |
| Hypervisor Management | ESXi `vmk0`, Proxmox `vmbr0`, Hyper-V host-vNIC | Eigen VLAN (niet routeerbaar vanaf client-LAN) | vCenter, beheer-jump-host, monitoring, NTP/Syslog |
| Cluster / vMotion / Corosync | Live migratie, HA-heartbeats, Ceph/vSAN | Dedicated fysieke NIC's en niet-routeerbaar VLAN | Uitsluitend onderlinge hypervisor-nodes |
| Productie / VM-verkeer | Guest-VM's, applicaties, gebruikersverkeer | Gescheiden vSwitch/uplinks met VLAN-tagging | Volgens applicatie-firewallbeleid |

## Configuratie en commando's

Controleer eerst op ESXi welke VMkernel-interfaces actief zijn en welke diensten (zoals Management of vMotion) erop staan ingeschakeld:

```bash safe
esxcli network ip interface list
esxcli network ip interface tag get -i vmk0
esxcli network firewall ruleset allowedip list
```

Beperk op ESXi de host-firewall voor de beheerpoorten (zoals `vSphereClient` en `sshServer`) tot uitsluitend het beheer-subnet van de jump-hosts en vCenter:

```bash change admin
esxcli network firewall ruleset set --allowed-all false --ruleset-id=vSphereClient
esxcli network firewall ruleset allowedip add --ip-address=10.250.10.0/24 --ruleset-id=vSphereClient
esxcli network firewall ruleset set --allowed-all false --ruleset-id=sshServer
esxcli network firewall ruleset allowedip add --ip-address=10.250.10.20/32 --ruleset-id=sshServer
```

Op Hyper-V voorkom je dat het host-OS een externe VM-switch deelt met productieverkeer door `-AllowManagementOS $false` af te dwingen op de VM-switch en een aparte management-NIC te gebruiken:

```powershell change admin
Set-VMSwitch -Name "vSwitch-Prod" -AllowManagementOS $false
Get-VMNetworkAdapter -ManagementOS | Select-Object Name, SwitchName, MacAddress
```

Op Proxmox VE controleer je in `/etc/network/interfaces` dat het beheer-IP alleen op het management-VLAN (bijv. `vmbr0.100`) staat en beperk je toegang tot poort 8006 via de datacenter-firewall.

## Voorbeeld

Uitvoer van `esxcli network firewall ruleset allowedip list` na het beperken van beheertoegang tot het dedicated management-subnet:

```text output
Ruleset        Allowed IP Addresses
-------------  --------------------
sshServer      10.250.10.20/32
vSphereClient  10.250.10.0/24
ntpClient      10.250.10.5/32
syslog         10.250.10.30/32
```

## Veelvoorkomende fouten

- **BMC/iLO delen op de eerste host-NIC (LOM shared port)**: Wanneer iLO of iDRAC via een gedeelde productiepoort loopt, kan verkeer bij een verkeerde VLAN-configuratie lekken naar het VM-netwerk. Gebruik altijd de dedicated BMC-poort op een apart OOB-VLAN.
- **Management-VLAN ook als trunk op VM-portgroups aanbieden**: Als een VM-portgroup VLAN 4095 (VGT) of een trunk krijgt waar het management-VLAN in zit, kan een gecompromitteerde VM zelf een VLAN-interface aanmaken in het beheernetwerk.
- **vMotion- of Corosync-verkeer onversleuteld over gedeelde switches sturen**: Zonder netwerkisolatie kan geheugeninhoud van VM's tijdens live migratie worden afgeluisterd of gemanipuleerd.
- **Jezelf buitensluiten bij het aanscherpen van firewallregels**: Pas op ESXi of Proxmox altijd eerst de toegestane IP-reeks toe voordat je `--allowed-all false` inschakelt, en test via een tweede sessie terwijl de eerste open blijft.

## Controle achteraf

- Test vanaf een werkstation in het productienetwerk of poort `443` (ESXi/vCenter), `8006` (Proxmox) en `443` (iLO/iDRAC) een time-out of geweigerde verbinding geven.
- Bevestig dat `Get-VMSwitch` op Hyper-V `AllowManagementOS : False` toont op alle switches die VM-verkeer afhandelen.
- Controleer op de fysieke switchpoorten voor VM-uplinks dat het management-VLAN en het OOB-VLAN niet zijn opgenomen in de toegestane VLAN-lijst (`allowed vlan`).

---
id: virt-sec-vm-escape-risicos-patching
title: VM-escape en hypervisor-kwetsbaarheden beperken met host-patching
category: virtualisatie
subcategory: Beveiliging
description: Hoe VM-escape ontstaat en hoe je het risico minimaliseert via snelle host-patching, CPU-mitigaties en het verkleinen van het aanvalsoppervlak.
kind: concept
platform: VMware vSphere 8 / Proxmox VE 8 / Linux KVM
difficulty: gevorderd
tech: [VMware ESXi, KVM, Proxmox VE, Microcode]
tags: [vm-escape, hypervisor-patching, cve, aanvalsoppervlak, side-channel, microcode, virtio, hardening, lifecycle-manager]
wp: [B1-K2-W2, P2-K1-W2]
related: [esxi-hardening-checklist, virt-sec-hypervisor-management-isolatie, virt-sec-airgapped-offline-hypervisor-patching, virt-sec-vmware-esxi-ransomware-bescherming]
status: practice
errorcodes: []
source: Proxmox VE Admin Guide | https://pve.proxmox.com/pve-docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen hoe *VM-escape* en *side-channel*-aanvallen de isolatiegrens tussen gast-VM en hypervisor kunnen doorbreken, en een praktisch beleid opzetten om hypervisors snel te patchen en het geëmuleerde aanvalsoppervlak zo klein mogelijk te houden.

## Architectuur en kernbegrippen

Bij een VM-escape misbruikt code binnen een gast-VM een kwetsbaarheid in de hypervisor, meestal in geëmuleerde virtuele hardware (zoals USB-controllers, 3D-grafische adapters, floppy- of legacy-netwerkkaarten) of via hardware-lekken in de CPU (*Speculative Execution* zoals Spectre, Meltdown, MDS of Downfall).

| Aanvalsvector | Kwetsbare laag | Voorbeeld in de praktijk | Mitigatie |
| --- | --- | --- | --- |
| Geëmuleerde legacy-hardware | QEMU / VMX-proces | USB-controller, e1000-NIC, SVGA 3D-acceleratie | Verwijder onnodige apparaten; gebruik paravirtueel (`virtio`, `vmxnet3`, `pvscsi`) |
| Hypervisor-kernel & daemon | ESXi VMkernel / Linux KVM | Memory corruption bij hypercalls of VMCI | Strak patchbeleid (vLCM / `apt`), automatische security-alerts |
| CPU side-channel | Fysieke processor | Geheugen uitlezen tussen naastgelegen VM's | BIOS/UEFI-microcode-updates + kernel-mitigaties (bijv. SMT/SCAv2) |
| Gedeelde gast-integraties | Guest Tools / Clipboard | Copy-paste, drag-and-drop, host-guest file sharing | Uitschakelen op productie-VM's via VMX-parameters |

## Configuratie en commando's

Controleer op een Linux/Proxmox KVM-host de actuele status van CPU-kwetsbaarheden, microcode-versie en beschikbare security-updates:

```bash safe
grep . /sys/devices/system/cpu/vulnerabilities/*
grep -m 1 microcode /proc/cpuinfo
pveversion -v
apt list --upgradable
```

Verwijder op Proxmox VE onnodige geëmuleerde apparaten zoals een virtuele USB-tablet of geluidskaart, en gebruik paravirtuele drivers (`virtio-scsi-single`, `virtio` NIC):

```bash change admin
qm set 101 --tablet 0
qm set 101 --delete audio0
qm config 101
```

Controleer op een ESXi-host de huidige build-versie, het actieve beveiligingsprofiel voor side-channel-mitigaties en geef een overzicht van geïnstalleerde VIB-pakketten:

```bash safe
vmware -vl
esxcli system settings kernel list -o hyperthreadingMitigation
esxcli software vib list | head -n 20
```

## Voorbeeld

Uitvoer van `/sys/devices/system/cpu/vulnerabilities/*` op een gepatchte Linux/Proxmox-host met actuele CPU-microcode:

```text output
/sys/devices/system/cpu/vulnerabilities/meltdown:Not affected
/sys/devices/system/cpu/vulnerabilities/mds:Not affected
/sys/devices/system/cpu/vulnerabilities/retbleed:Mitigation: Enhanced IBRS
/sys/devices/system/cpu/vulnerabilities/spectre_v1:Mitigation: usercopy/swapgs barriers and __user pointer sanitization
/sys/devices/system/cpu/vulnerabilities/spectre_v2:Mitigation: Enhanced / Automatic IBRS; IBPB: conditional; RSB filling
/sys/devices/system/cpu/vulnerabilities/srbds:Not affected
```

## Veelvoorkomende fouten

- **Alleen gast-VM's patchen en hypervisors vergeten**: Beheerders updaten Windows- en Linux-VM's maandelijks, maar laten ESXi of Proxmox maanden op een verouderde build staan uit angst voor herstarts. Met HA en live migratie kun je hosts zonder VM-downtime één voor één patchen.
- **BIOS/UEFI en CPU-microcode overslaan**: Software-updates in ESXi of de Linux-kernel kunnen hardware-kwetsbaarheden niet volledig dichten zonder actuele microcode-pakketten (`intel-microcode` of `amd64-microcode`) en server-firmware.
- **3D-acceleratie en USB-passthrough standaard aanlaten**: Ongebruikte virtuele randapparatuur vergroot de hoeveelheid complexe emulatiecode die direct vanuit een onbetrouwbare gast-VM bereikbaar is.
- **Onbetrouwbare en zeer gevoelige VM's op dezelfde host plaatsen zonder beleid**: Voor internet-facing DMZ-workloads en kritieke domeincontrollers bieden aparte clusters of host-affiniteitsregels een extra verdedigingslaag.

## Controle achteraf

- Verifieer dat `vmware -vl` of `pveversion -v` overeenkomt met de laatst vrijgegeven security-release van de leverancier.
- Controleer in `/sys/devices/system/cpu/vulnerabilities/*` dat geen enkele relevante kwetsbaarheid de status `Vulnerable` meldt.
- Inspecteer VM-sjablonen (*templates*) om zeker te weten dat nieuwe VM's standaard zonder 3D-grafische acceleratie, zonder virtuele diskette/cd-rom en met paravirtuele NIC/SCSI-controllers worden uitgerold.

---
id: virt-sec-virtual-firewall-opnsense-pfsense-vm
title: Virtuele firewall (OPNsense of pfSense) veilig als VM draaien
category: virtualisatie
subcategory: Netwerk en segmentatie
description: Richtlijnen voor netwerkopzet, NIC-koppeling, hardware-offloading en risicobeheersing bij het draaien van OPNsense of pfSense als VM op Proxmox of ESXi.
kind: procedure
platform: Proxmox VE 8 / VMware vSphere 8
difficulty: gevorderd
tech: [OPNsense, pfSense, Proxmox VE, VMware ESXi]
tags: [virtuele-firewall, opnsense, pfsense, wan-isolatie, bridge, vswitch, pci-passthrough, virtio, hardware-offloading, segmentatie]
wp: [B1-K2-W1, P2-K1-W2]
related: [virt-sec-hypervisor-management-isolatie, virtualisatie-vmware-vswitch-promiscuous-mac-forged-transmits, virt-sec-mac-spoofing-dhcp-guard-hypervisors, virtualisatie-proxmox-firewall-datacenter-vm-regels]
status: practice
errorcodes: []
source: OPNsense Documentation | https://docs.opnsense.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een virtuele firewall (zoals OPNsense of pfSense op FreeBSD) veilig inrichten als VM op Proxmox VE of VMware ESXi, zonder dat WAN-verkeer de hypervisor blootstelt en zonder kip-of-ei-problemen bij herstarts of onderhoud.

## Architectuur en kernbegrippen

Wanneer je een randfirewall virtualiseert, stroomt onbetrouwbaar internetverkeer (WAN) rechtstreeks over een fysieke netwerkkaart van de hypervisor. De hypervisor zelf mag **nooit** een IP-adres op de WAN-bridge of WAN-vSwitch bezitten. Daarnaast moet je rekening houden met netwerkafhankelijkheden: als vCenter of DNS achter de virtuele firewall zit, moet je bij een stroomuitval de firewall-VM als eerste automatisch laten starten.

| Ontwerpkeuze | Voordeel | Risico / aandachtspunt | Aanbeveling |
| --- | --- | --- | --- |
| Dedicated WAN-bridge zonder host-IP | Eenvoudig, live migratie blijft mogelijk | Hypervisor-NIC verwerkt ruwe WAN-frames | Geen IP op WAN-bridge; mac-spoofing uit |
| PCIe NIC-passthrough (VFIO / DirectPath) | Volledige hardware-isolatie voor WAN | Geen live migratie, geen VM-snapshots | Alleen bij enkelvoudige host of zeer strenge isolatie-eis |
| `virtio` / `vmxnet3` met offloading uit | Hoge doorvoer met lage CPU-belasting | FreeBSD checksum-offloading geeft pakketverlies | Hardware CRC/TSO/LRO uitschakelen in OPNsense/pfSense |
| HA-paar (CARP) over 2 fysieke hosts | Onderhoud op één host zonder internetuitval | Vereist promiscuous mode / MAC-wijziging op LAN/WAN | Anti-affiniteitsregel op 2 hosts; beperkte vSwitch-uitzondering |

## Configuratie en commando's

Maak op Proxmox VE een aparte WAN-bridge (`vmbr1`) zonder IP-adres op de host en zonder gateway, gekoppeld aan een dedicated fysieke NIC (`eno2`):

```ini
# Fragment uit /etc/network/interfaces op Proxmox VE
auto eno2
iface eno2 inet manual

auto vmbr1
iface vmbr1 inet manual
    bridge-ports eno2
    bridge-stp off
    bridge-fd 0
    # Opzettelijk geen address of gateway: host mag niet op WAN bereikbaar zijn
```

Pas de netwerkconfiguratie toe en configureer de firewall-VM (bijvoorbeeld VMID `200`) met automatische opstartprioriteit (`order=1`) en `virtio`-adapters met multiqueue:

```bash change admin
ifreload -a
qm set 200 --onboot 1 --startup order=1,up=30
qm set 200 --net0 virtio,bridge=vmbr1,firewall=0
qm set 200 --net1 virtio,bridge=vmbr0,tag=10,firewall=0
```

Controleer in de FreeBSD-console van OPNsense of pfSense de toegewezen interfaces en of hardware checksum offloading is uitgeschakeld (in de GUI via *Interfaces > Settings*):

```bash safe
ifconfig -u
sysctl net.inet.tcp.tso
```

## Voorbeeld

Uitvoer van `qm config 200` voor een correct geïsoleerde OPNsense-VM met opstartvolgorde en gescheiden WAN/LAN-bridges:

```text output
boot: order=scsi0
cores: 4
cpu: host
memory: 4096
net0: virtio=BC:24:11:4A:10:01,bridge=vmbr1,firewall=0
net1: virtio=BC:24:11:4A:10:02,bridge=vmbr0,firewall=0,tag=10
onboot: 1
ostype: l26
scsi0: local-zfs:vm-200-disk-0,discard=on,iothread=1,size=32G
startup: order=1,up=30
```

## Veelvoorkomende fouten

- **Host-IP of Proxmox-firewall op de WAN-bridge laten staan**: Een IP-adres op `vmbr1` stelt de Proxmox-host direct bloot aan internet. Ook dubbele stateful inspectie (Proxmox host-firewall én OPNsense) veroorzaakt vaak verbroken sessies.
- **Hardware CRC/TSO/LRO offloading aanlaten op `virtio`-interfaces**: Bij FreeBSD-gasten op KVM/Proxmox leidt ingeschakelde hardware checksum offloading tot kapotte TCP-checksums en extreem traag of wegvallend verkeer.
- **Geen lokale noodtoegang zonder werkende firewall-VM**: Als je alleen via VPN op de virtuele firewall bij het hypervisor-beheernetwerk kunt komen, kun je bij een mislukte firewall-update de hypervisor niet meer bereiken. Zorg altijd voor een lokaal beheer-VLAN of out-of-band console.
- **Twee CARP-firewalls op dezelfde fysieke host laten landen**: Zonder anti-affiniteitsregel verlies je bij één host-crash of host-patchronde alsnog de volledige netwerkverbinding.

## Controle achteraf

- Controleer met `ip addr show dev vmbr1` op de hypervisor dat de WAN-bridge geen IPv4- of IPv6-adres heeft (`inet` ontbreekt).
- Herstart de hypervisor (in een testvenster) en verifieer dat de firewall-VM als eerste automatisch start en routering herstelt zonder handmatige tussenkomst.
- Meet de doorvoer over WAN-LAN met `iperf3` om te bevestigen dat offloading-instellingen geen pakketverlies of vertraging veroorzaken.

---
id: virt-sec-backup-isolatie-ransomware-hypervisor
title: Back-upserver isoleren van Active Directory en productieclusters
category: virtualisatie
subcategory: Opslag
description: Waarom je back-upserver (Veeam of Proxmox Backup Server) fysiek, logisch en qua identiteit volledig moet scheiden van productie-hypervisors en Active Directory.
kind: concept
platform: VMware vSphere 8 / Proxmox VE 8 / Veeam / PBS
difficulty: gemiddeld
tech: [Veeam, Proxmox Backup Server, Active Directory, Immutability]
tags: [backup-isolatie, ransomware, immutability, hardened-repository, pbs, active-directory, 3-2-1-1-0, disaster-recovery, scheiding]
wp: [B1-K2-W2, P2-K2-W1]
related: [virt-sec-vmware-esxi-ransomware-bescherming, virt-sec-hypervisor-management-isolatie, virt-sec-rbac-scheiding-hypervisor-beheer, virt-sec-vm-encryptie-sleutelbeheer-risicos]
status: practice
errorcodes: []
source: Proxmox Backup Server Documentation | https://pbs.proxmox.com/docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen waarom aanvallers bij ransomware-incidenten eerst de back-upinfrastructuur vernietigen en hoe je met strikte isolatie (geen domeinlidmaatschap, aparte hardware en *immutability*) voorkomt dat herstel onmogelijk wordt.

## Architectuur en kernbegrippen

Ransomware-groepen richten zich direct op Active Directory (*Domain Admin*) en hypervisor-beheer (vCenter/Proxmox). Als je Veeam Backup & Replication-server lid is van hetzelfde AD-domein of als VM draait op hetzelfde ESXi/Proxmox-cluster dat hij back-upt, kan een aanvaller met één gecompromitteerd account alle VM's én alle back-ups tegelijk verwijderen of versleutelen.

| Risicofactor | Foute opzet | Geïsoleerde opzet (Best Practice) | Beschermingseffect |
| --- | --- | --- | --- |
| Identiteit / authenticatie | Back-upserver is lid van productie-AD | Standalone werkgroep of apart management-domein met lokale MFA | Domain Admin kan niet inloggen op de back-upserver |
| Rekenlaag (Compute) | Back-upserver draait als VM op productiecluster | Aparte fysieke server of losstaande beheer-node | Vernietigen van productiecluster raakt back-upserver niet |
| Opslag & retentie | Windows SMB-share met schrijfrechten vanaf AD | Linux Hardened Repository (XFS + immutable) of PBS met sync-pull | Bestanden kunnen niet worden gewist binnen retentieperiode |
| Netwerkrichting | Productie-host pusht met root-rechten naar back-up | Pull-model (PBS sync) of minimaal recht (`DatastoreBackup`) zonder delete | Gecompromitteerde hypervisor kan oude back-ups niet wissen |

## Configuratie en commando's

Controleer op een Proxmox Backup Server (PBS) de gebruikers, API-tokens en machtigingen zodat productie-nodes uitsluitend mogen schrijven (`DatastoreBackup`) en nooit mogen verwijderen (`DatastoreAdmin` of `DatastorePowerUser` met prune-rechten):

```bash safe
proxmox-backup-manager user list
proxmox-backup-manager acl list
```

Maak op PBS een aparte gebruiker en API-token aan die alleen nieuwe back-ups mag wegschrijven naar `datastore1`, terwijl opschonen (*prune* en *garbage collection*) uitsluitend lokaal op PBS zelf plaatsvindt:

```bash change admin
proxmox-backup-manager user create pve-backup@pbs
proxmox-backup-manager user generate-token pve-backup@pbs cluster-prod
proxmox-backup-manager acl update /datastore/datastore1 DatastoreBackup --auth-id 'pve-backup@pbs!cluster-prod'
```

Op een Linux Hardened Repository (bijvoorbeeld voor Veeam met XFS-immutability) controleer je met `lsattr` of het immutable-attribuut (`i`) daadwerkelijk op de back-upbestanden staat:

```bash safe
lsattr /mnt/backup-repo/Productie-Job/*.vbk
```

## Voorbeeld

Uitvoer van `proxmox-backup-manager acl list` waarbij het productiecluster alleen `DatastoreBackup`-rechten heeft en geen back-ups mag verwijderen:

```text output
┌────────────────────────────────┬─────────────────────────┬───────────┬─────────────────┐
│ ugid                           │ path                    │ propagate │ roleid          │
╞════════════════════════════════╪═════════════════════════╪═══════════╪═════════════════╡
│ pve-backup@pbs!cluster-prod    │ /datastore/datastore1   │         1 │ DatastoreBackup │
├────────────────────────────────┼─────────────────────────┼───────────┼─────────────────┤
│ backup-admin@pbs               │ /datastore/datastore1   │         1 │ DatastoreAdmin  │
└────────────────────────────────┴─────────────────────────┴───────────┴─────────────────┘
```

## Veelvoorkomende fouten

- **Back-upserver toch lid maken van Active Directory voor gemak**: Zodra een server in hetzelfde AD-domein zit, erft deze GPO's en kunnen Domain Admins via WinRM, RDP of PsExec de back-updiensten stoppen en schijven wissen.
- **SSH of iLO/iDRAC van de immutable repository open laten staan vanaf productie**: Zelfs met Linux *immutability* kan een aanvaller via iLO/iDRAC de fysieke server herstarten in een live-omgeving of de RAID-array wissen als het OOB-netwerk niet strikt geïsoleerd is.
- **Prune-rechten geven aan de back-upclient op Proxmox**: Als de Proxmox-cluster-token `DatastorePowerUser` of `DatastoreAdmin` heeft, kan een aanvaller op de Proxmox-host alsnog alle opgeslagen snapshots op PBS verwijderen.
- **Geen hersteltest uitvoeren buiten het productiecluster**: Een geïsoleerde back-up biedt pas zekerheid als je periodiek test of je ook daadwerkelijk een schone VM kunt terugzetten zonder werkende AD of vCenter.

## Controle achteraf

- Controleer of de back-upserver geen lid is van het productie-AD-domein (`(Get-CimInstance Win32_ComputerSystem).PartOfDomain` geeft `False` op Windows).
- Test met het gebruikte back-upaccount vanaf een hypervisor of het verwijderen van een bestaande snapshot op PBS of de Veeam-repository expliciet wordt geweigerd.
- Verifieer dat de 3-2-1-1-0 regel klopt: minimaal één kopie staat offline of onveranderlijk (*immutable*) en hersteltests zijn foutloos verlopen.

---
id: virt-sec-vmware-esxi-ransomware-bescherming
title: VMware ESXi-hosts beschermen tegen ransomware-aanvallen
category: virtualisatie
subcategory: VMware vSphere
description: Concrete hardening-maatregelen voor ESXi en vCenter tegen ESXi-ransomware, waaronder SSH uitschakelen, execInstalledOnly, Lockdown Mode en MFA.
kind: procedure
platform: VMware vSphere 8
difficulty: gevorderd
tech: [VMware ESXi, vCenter Server, Active Directory, MFA]
tags: [esxi, ransomware, execinstalledonly, lockdown-mode, ssh, mfa, hardening, vcenter, tpm, secure-boot]
wp: [B1-K2-W2, P2-K1-W2]
related: [esxi-hardening-checklist, esxi-ssh-shell-inschakelen-risicos, esxi-host-firewall-esxcli, virt-sec-backup-isolatie-ransomware-hypervisor]
status: practice
errorcodes: []
source: Broadcom VMware Security Advisories & Hardening Guide | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voorkomen dat ESXi-gerichte ransomware (zoals ESXiArgs, BlackCat of LockBit-varianten voor Linux/ESXi) ongeautoriseerde binaries op de ESXi-host uitvoert, VM's uitschakelt en `.vmdk`-bestanden op datastores versleutelt.

## Architectuur en kernbegrippen

Ransomware voor ESXi maakt vrijwel altijd gebruik van dezelfde aanvalsketen: via gestolen beheergegevens of een ongepatchte kwetsbaarheid krijgt de aanvaller SSH-toegang tot de ESXi-shell, uploadt een eigen ELF-binary naar `/tmp`, stopt draaiende VM's met `esxcli vm process kill` en versleutelt alle schijfbestanden op `/vmfs/volumes/`. Door zowel toegang als code-uitvoering te blokkeren, doorbreek je deze keten op meerdere lagen.

| Maatregel | Doel | Werking op ESXi / vCenter | Impact op beheer |
| --- | --- | --- | --- |
| `execInstalledOnly` | Blokkeren van vreemde binaries | Alleen gesigneerde VIB-code mag draaien; scripts/binaries in `/tmp` falen | Vereist TPM 2.0 + UEFI Secure Boot voor handhaving |
| SSH & ESXi Shell uit | Verwijderen directe shell-toegang | Services staan standaard op `stopped` met automatische time-out | Alleen tijdelijk inschakelen bij incidenten |
| Lockdown Mode (Normal/Strict) | Directe host-login blokkeren | Alleen vCenter mag de host beheren; lokale DCUI/root geblokkeerd | Noodtoegang via Exception Users of DCUI (bij Normal) |
| vCenter Identity Federation + MFA | Phishing & wachtwoorddiefstal stoppen | Authenticatie via Entra ID / ADFS / Okta met verplichte MFA | Voorkomt laterale beweging vanaf AD naar vCenter |

## Configuratie en commando's

Controleer eerst op de ESXi-host de status van Secure Boot, `execInstalledOnly`, SSH en de ingestelde shell-time-outs:

```bash safe
/usr/lib/vmware/secureboot/bin/secureBoot.py -s
esxcli system settings encryption get
esxcli system settings kernel list -o execInstalledOnly
chkconfig --list TSM-SSH
```

Schakel `execInstalledOnly` in (zodat niet-geïnstalleerde binaries niet kunnen starten), stel een automatische time-out in voor SSH en de ESXi Shell, en stop de diensten:

```bash change admin
esxcli system settings kernel set -s execInstalledOnly -v TRUE
esxcli system settings advanced set -o /UserVars/ESXiShellTimeOut -i 900
esxcli system settings advanced set -o /UserVars/ESXiShellInteractiveTimeOut -i 900
/etc/init.d/TSM-SSH stop
chkconfig TSM-SSH off
```

Controleer daarnaast via PowerCLI op vCenter welke hosts nog niet in Lockdown Mode staan en schakel *Normal Lockdown Mode* in:

```powershell change admin
Get-VMHost | Select-Object Name, @{N="Lockdown";E={$_.ExtensionData.Config.LockdownMode}}
(Get-VMHost -Name "esxi01.lab.local").ExtensionData.EnterLockdownMode()
```

## Voorbeeld

Uitvoer van `esxcli system settings kernel list -o execInstalledOnly` en `esxcli system settings encryption get` op een geharde ESXi 8-host met TPM 2.0:

```text output
Name               Type  Configured  Runtime  Default  Description
-----------------  ----  ----------  -------  -------  -----------
execInstalledOnly  Bool  TRUE        TRUE     FALSE    Only execute binaries installed via VIB

   Mode: TPM
   Require Executables Only From Installed VIBs: true
   Require Secure Boot: true
```

## Veelvoorkomende fouten

- **`execInstalledOnly` aanzetten zonder herstart of TPM-handhaving**: Zonder herstart blijft de *Runtime*-waarde op `FALSE` staan, en zonder TPM-modus (`esxcli system settings encryption set --require-exec-installed-only=true`) kan een aanvaller met root-rechten de parameter weer uitschakelen.
- **ESXi-hosts koppelen aan hetzelfde Active Directory-domein**: Directe AD-integratie op individuele ESXi-hosts vergroot het risico bij AD-compromittering. Gebruik liever lokale unieke root-wachtwoorden in een kluis en beheer via vCenter met MFA.
- **SSH aanzetten voor een korte storing en vergeten uit te zetten**: Zonder `ESXiShellTimeOut` blijft SSH wekenlang openstaan op het netwerk.
- **Geen aparte *Exception Users* of DCUI-toegang testen bij Lockdown Mode**: Als vCenter uitvalt en je hebt *Strict Lockdown Mode* aangezet, kun je de host niet meer via de lokale console bereiken en moet je herinstalleren.

## Controle achteraf

- Controleer in `esxcli system settings kernel list -o execInstalledOnly` dat zowel `Configured` als `Runtime` op `TRUE` staat.
- Verifieer dat `chkconfig --list TSM-SSH` en `chkconfig --list TSM` beide op `off` staan.
- Bevestig in vCenter dat elke ESXi-host in *Normal Lockdown Mode* staat en dat inloggen op vCenter uitsluitend lukt met MFA.

---
id: virt-sec-rbac-scheiding-hypervisor-beheer
title: Functiescheiding en RBAC op vCenter, Proxmox VE en Hyper-V
category: virtualisatie
subcategory: Beveiliging
description: Ontwerp en implementatie van Role-Based Access Control (RBAC) met aparte rollen voor servicedesk, back-up en infrastructuurbeheer op hypervisors.
kind: procedure
platform: VMware vSphere 8 / Proxmox VE 8 / Hyper-V
difficulty: gemiddeld
tech: [vCenter Server, Proxmox VE, Hyper-V, RBAC]
tags: [rbac, functiescheiding, least-privilege, rollen, servicedesk, api-token, compliance, audit, vcenter, proxmox]
wp: [B1-K2-W2, P2-K1-W2]
related: [vsphere-rechten-ontwerp-rollen, virtualisatie-proxmox-api-tokens-rollen-beheer, virt-sec-hypervisor-management-isolatie, virt-sec-audit-logging-hypervisor-siem]
status: practice
errorcodes: []
source: Proxmox VE Admin Guide | https://pve.proxmox.com/pve-docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Toepassen van het *least-privilege*-principe en functiescheiding (*Separation of Duties*) op het virtualisatieplatform. Door servicedesk, applicatiebeheerders, back-upaccounts en infrastructuurbeheerders strikt gescheiden rollen te geven, beperk je de schade van menselijke fouten en gestolen accounts.

## Architectuur en kernbegrippen

In veel omgevingen delen beheerders één `root@pam` of `administrator@vsphere.local`-account. Dat maakt herleiden wie een wijziging deed (*non-repudiation*) onmogelijk en geeft elke gebruiker onbeperkte rechten om clusters of datastores te wissen. Met RBAC koppel je rechten altijd aan groepen of specifieke service-tokens op een beperkte scope (zoals één VM-folder of resource pool).

| Rol / doelgroep | Typische toegestane acties | Uitdrukkelijk verboden | Scope |
| --- | --- | --- | --- |
| Servicedesk / L1-beheer | VM-console openen, herstarten, ISO koppelen | VM verwijderen, netwerk/storage wijzigen, hostbeheer | Alleen specifieke VM-map / pool |
| Back-up service-account | Snapshots maken/verwijderen, schijven lezen | VM's aanmaken, RBAC wijzigen, host-shell openen | Alleen back-updoel-VM's / datastores |
| Monitoring (Read-Only) | Status, metrics en logs uitlezen | Alle wijzigingsrechten en console-toegang | Datacenter / cluster (alleen-lezen) |
| Infra-beheer (Tier 0) | Host-patching, storage, netwerk, clusterbeheer | Dagelijks werk vanaf standaard gebruikersaccount | Volledig cluster via apart admin-account + MFA |

## Configuratie en commando's

Maak op Proxmox VE een op maat gemaakte servicedesk-rol aan die alleen console- en stroombeheer toestaat op een specifieke resource pool (`pool-servicedesk`), zonder verwijderrechten:

```bash change admin
pveum role add Servicedesk-VM -privs "VM.Audit VM.Console VM.PowerMgmt"
pveum group add servicedesk
pveum pool add pool-servicedesk --comment "VM's beheerd door servicedesk"
pveum acl modify /pool/pool-servicedesk -group servicedesk -role Servicedesk-VM
```

Controleer op Proxmox VE de ingerichte rollen en ACL's en maak voor monitoring een API-token aan met `privsep=1` (zodat het token nooit meer rechten erft dan expliciet toegewezen):

```bash change admin
pveum user add monitoring@pve
pveum user token add monitoring@pve metrics --privsep 1
pveum acl modify / -user monitoring@pve -role PVEAuditor
pveum acl modify / -token 'monitoring@pve!metrics' -role PVEAuditor
```

Controleer op vCenter via PowerCLI welke accounts de krachtige rol `Admin` hebben toegewezen op root-niveau, zodat je overbodige administrator-rechten kunt opschonen:

```powershell safe
Get-VIPermission | Where-Object { $_.Role -eq "Admin" } | Select-Object Entity, Principal, Role, Propagate
```

Op Hyper-V (zonder SCVMM) scheid je basisbeheer van lokale `Administrators` door beheerders alleen toe te voegen aan de lokale groep `Hyper-V Administrators`:

```powershell change admin
Add-LocalGroupMember -Group "Hyper-V Administrators" -Member "LAB\GG-HyperV-Operators"
Get-LocalGroupMember -Group "Hyper-V Administrators"
```

## Voorbeeld

Uitvoer van `pveum acl list` na het inrichten van gescheiden rollen voor servicedesk en monitoring:

```text output
┌─────────────────────────┬───────────────────────────┬───────────┬────────────────┐
│ path                    │ ugid                      │ propagate │ roleid         │
╞═════════════════════════╪═══════════════════════════╪═══════════╪════════════════╡
│ /                       │ monitoring@pve            │         1 │ PVEAuditor     │
├─────────────────────────┼───────────────────────────┼───────────┼────────────────┤
│ /                       │ monitoring@pve!metrics    │         1 │ PVEAuditor     │
├─────────────────────────┼───────────────────────────┼───────────┼────────────────┤
│ /pool/pool-servicedesk  │ @servicedesk              │         1 │ Servicedesk-VM │
└─────────────────────────┴───────────────────────────┴───────────┴────────────────┘
```

## Veelvoorkomende fouten

- **Gedeelde `root`- of `administrator@vsphere.local`-accounts gebruiken voor dagelijks werk**: Bij een incident of compliance-audit (ISO 27001 / NIS2) is niet te zien welke persoon een VM heeft verwijderd of een regel heeft aangepast.
- **`privsep=0` gebruiken op Proxmox API-tokens**: Wanneer *Privilege Separation* uitstaat, erft het API-token automatisch alle rechten van de bovenliggende gebruiker, vaak onbedoeld volledige `Administrator`-rechten.
- **Rechten op datacenter-niveau met `Propagate` aan toekennen aan servicedesk**: Hierdoor krijgt de servicedesk onbedoeld toegang tot domeincontrollers, firewall-VM's en beheer-appliances.
- **Oude service-accounts en API-tokens niet roteren of intrekken**: Bij het uitfaseren van een back-up- of monitoringtool blijven ongebruikte tokens met hoge rechten vaak jarenlang actief.

## Controle achteraf

- Log in met een testaccount uit de groep `servicedesk` en controleer dat het openen van de VM-console werkt, maar dat de optie om een VM te verwijderen of de hardware te wijzigen is uitgeschakeld.
- Controleer met `pveum acl list` of `Get-VIPermission` dat geen enkel dagelijks gebruikersaccount onnodig `Administrator`/`Admin` heeft op het hoogste niveau.
- Verifieer dat `root@pam` en `administrator@vsphere.local` uitsluitend als *break-glass*-account met MFA en kluisbeheer worden bewaard.

---
id: virt-sec-mac-spoofing-dhcp-guard-hypervisors
title: L2-aanvallen tussen VM's blokkeren op vSwitch, Hyper-V en Proxmox
category: virtualisatie
subcategory: Netwerk en segmentatie
description: Hoe je ARP-spoofing, DHCP-spoofing, MAC-spoofing en promiscuous sniffing tussen VM's voorkomt op VMware vSphere, Hyper-V en Proxmox VE.
kind: procedure
platform: VMware vSphere 8 / Hyper-V / Proxmox VE 8
difficulty: gemiddeld
tech: [VMware vSwitch, Hyper-V, Proxmox Firewall, Layer 2]
tags: [l2-beveiliging, mac-spoofing, dhcp-guard, arp-spoofing, forged-transmits, promiscuous-mode, vswitch, hyper-v, proxmox-firewall, segmentatie]
wp: [B1-K2-W1, P2-K1-W2]
related: [virtualisatie-vmware-vswitch-promiscuous-mac-forged-transmits, virtualisatie-proxmox-firewall-datacenter-vm-regels, virt-sec-virtual-firewall-opnsense-pfsense-vm, virt-sec-hypervisor-management-isolatie]
status: practice
errorcodes: []
source: Microsoft Learn Hyper-V Virtual Switch Security | https://learn.microsoft.com/en-us/windows-server/virtualization/hyper-v/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Voorkomen dat een gecompromitteerde VM op laag 2 (Ethernet) het netwerkverkeer van andere VM's op dezelfde virtuele switch kan afluisteren, omleiden of verstoren via MAC-spoofing, *rogue* DHCP-servers of ARP-poisoning.

## Architectuur en kernbegrippen

Op een virtuele switch zitten vaak tientallen VM's in hetzelfde broadcast-domein. Zonder L2-beveiliging op de virtuele netwerkpoort kan een kwaadwillende gast-VM zichzelf als DHCP-server voordoen (*DHCP spoofing*), het MAC-adres van de gateway overnemen (*MAC/ARP spoofing*) of alle frames op de portgroup meelezen (*Promiscuous Mode*).

| L2-dreiging | VMware vSphere (vSwitch / VDS) | Microsoft Hyper-V | Proxmox VE (pve-firewall) |
| --- | --- | --- | --- |
| Verkeer afluisteren (sniffing) | `Promiscuous Mode = Reject` | Port Mirroring standaard uit | Bridge zonder promiscuous bridge-poort |
| MAC-adres vervalsen | `MAC Address Changes = Reject` & `Forged Transmits = Reject` | `MacAddressSpoofing = Off` (standaard) | `macfilter: 1` (standaard aan bij VM-firewall) |
| Rogue DHCP-server | Portgroup-filter / NSX / DHCP snooping op switch | `DhcpGuard = On` per VM-NIC | VM-firewallregel die uitgaande UDP 67 blokkeert |
| IP/ARP-spoofing | NSX SpoofGuard / statische IP-binding | `RouterGuard = On` (voor IPv6 RA) | `ipfilter: 1` met `ipfilter-net0` IPSet |

## Configuratie en commando's

Schakel op Hyper-V per VM-netwerkadapter `DhcpGuard` en `RouterGuard` in en bevestig dat `MacAddressSpoofing` op `Off` staat:

```powershell change admin
Set-VMNetworkAdapter -VMName "APP-WEB-01" -DhcpGuard On -RouterGuard On -MacAddressSpoofing Off
Get-VMNetworkAdapter -VMName "APP-WEB-01" | Select-Object VMName, Name, MacAddressSpoofing, DhcpGuard, RouterGuard
```

Controleer en handhaaf op VMware ESXi (Standard vSwitch) dat het beveiligingsbeleid op de vSwitch en portgroups alle drie de opties op `false` (*Reject*) heeft staan:

```bash change admin
esxcli network vswitch standard policy security set --vswitch-name=vSwitch0 --allow-promiscuous=false --allow-mac-change=false --allow-forged-transmits=false
esxcli network vswitch standard policy security get --vswitch-name=vSwitch0
```

Activeer op Proxmox VE het MAC- en IP-filter in de firewallconfiguratie van een VM (`/etc/pve/firewall/105.fw`), zodat de VM uitsluitend pakketten mag versturen vanaf het toegewezen MAC- en IP-adres:

```ini
# /etc/pve/firewall/105.fw
[OPTIONS]
enable: 1
macfilter: 1
ipfilter: 1
dhcp: 1

[IPSET ipfilter-net0]
10.20.30.105
```

## Voorbeeld

Uitvoer van `Get-VMNetworkAdapter` op Hyper-V na het inschakelen van L2-beveiliging:

```text output
VMName     Name            MacAddressSpoofing DhcpGuard RouterGuard
------     ----            ------------------ --------- -----------
APP-WEB-01 Network Adapter Off                On        On
```

## Veelvoorkomende fouten

- **`Forged Transmits` of `MacAddressSpoofing` breed aanzetten op de hele vSwitch**: Soms is dit nodig voor een specifieke VM (zoals een geneste hypervisor, CARP-firewall of NLB-cluster). Zet de uitzondering dan uitsluitend op een aparte portgroup of individuele VM-NIC, nooit op de hele productieswitch.
- **`ipfilter: 1` aanzetten in Proxmox zonder de bijbehorende `ipfilter-net0` IPSet te vullen**: Zonder toegestaan IP-adres in de IPSet blokkeert Proxmox al het uitgaande netwerkverkeer van de VM (tenzij cloud-init het IP automatisch vult).
- **`DhcpGuard` inschakelen op een legitieme DHCP-server-VM**: Als je `DhcpGuard On` per ongeluk via een bulk-script op alle VM's toepast, stopt de echte DHCP-server direct met het uitgeven van IP-adressen.
- **L2-beveiliging alleen op de fysieke switch instellen**: Verkeer tussen twee VM's op dezelfde hypervisor verlaat de fysieke host nooit en passeert dus de fysieke switch niet. L2-bescherming moet daarom altijd op de virtuele switch zelf actief zijn.

## Controle achteraf

- Controleer op ESXi met `esxcli network vswitch standard policy security get -v vSwitch0` dat alle drie de waarden op `false` staan.
- Verifieer op Hyper-V met `Get-VMNetworkAdapter * | Where-Object { $_.MacAddressSpoofing -eq "On" }` welke VM's een uitzondering hebben en of die gedocumenteerd zijn.
- Test op Proxmox VE met `pve-firewall status` dat de firewall actief is en dat de VM na het inschakelen van `macfilter` en `ipfilter` normaal bereikbaar blijft.

---
id: virt-sec-airgapped-offline-hypervisor-patching
title: Hypervisors en containers veilig patchen in een air-gapped netwerk
category: virtualisatie
subcategory: Beveiliging
description: Stappenplan om ESXi, Proxmox VE en container-images gecontroleerd en met integriteitscontrole te updaten in een geïsoleerde omgeving zonder internet.
kind: procedure
platform: VMware vSphere 8 / Proxmox VE 8 / Docker
difficulty: gevorderd
tech: [VMware ESXi, Proxmox VE, POM, Docker]
tags: [air-gapped, offline-patching, offline-mirror, sha256, esxi-depot, proxmox-offline-mirror, registry, compliance, ot-netwerk, supply-chain]
wp: [B1-K2-W2, P2-K2-W1]
related: [virt-sec-vm-escape-risicos-patching, virt-sec-hypervisor-management-isolatie, virt-sec-vmware-esxi-ransomware-bescherming, virt-sec-audit-logging-hypervisor-siem]
status: practice
errorcodes: []
source: Proxmox Offline Mirror Documentation | https://pom.proxmox.com/docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Beveiligingsupdates voor hypervisors (ESXi, Proxmox VE) en container-images veilig overbrengen en installeren in een streng geïsoleerd (*air-gapped*) netwerk zonder directe internetverbinding, met behoud van cryptografische integriteit.

## Architectuur en kernbegrippen

Een air-gapped omgeving (zoals OT-netwerken, overheids- of defensieclusters) mag nooit tijdelijk aan internet worden gekoppeld om even te updaten. In plaats daarvan gebruik je een gecontroleerde *staging*-zone met internettoegang om ondertekende pakketbundels te downloaden, hashes en GPG-handtekeningen te verifiëren, malware te scannen en het medium via een strikte overdrachtsprocedure naar een interne mirror of registry over te zetten.

| Platform | Offline updatemechanisme | Integriteitscontrole | Interne distributie |
| --- | --- | --- | --- |
| VMware ESXi | Offline Depot (`.zip`) via vLCM of `esxcli` | SHA-256 checksum + VMware VIB-signatuur | vCenter Lifecycle Manager (UMDS) of lokale datastore |
| Proxmox VE | `proxmox-offline-mirror` (POM) | APT GPG-sleutels (`Release.gpg`) + SHA-256 | Interne HTTP-mirror of verwisselbaar medium |
| Docker / Kubernetes | `docker save` / `skopeo sync` naar `.tar` | Image digest (`@sha256:...`) + Cosign-signatuur | Interne private registry (Harbor / Registry v2) |

## Configuratie en commando's

Controleer bij een VMware ESXi Offline Depot eerst de SHA-256 hash op de staging-host en daarna op de ESXi-host voordat je de update in *Maintenance Mode* installeert:

```bash safe
sha256sum /vmfs/volumes/datastore1/patches/VMware-ESXi-8.0U3-depot.zip
esxcli software sources profile list -d /vmfs/volumes/datastore1/patches/VMware-ESXi-8.0U3-depot.zip
```

Zet de ESXi-host in onderhoudsmodus en pas het juiste update-profiel toe (gebruik `update`, zodat bestaande derde-partij drivers behouden blijven tenzij een volledige vervanging gewenst is):

```bash change admin
esxcli system maintenanceMode set --enable true
esxcli software profile update -d /vmfs/volumes/datastore1/patches/VMware-ESXi-8.0U3-depot.zip -p ESXi-8.0U3-standard
```

Voor Proxmox VE maak je met `proxmox-offline-mirror` op een staging-machine een gesynchroniseerde snapshot van de Debian- en Proxmox-repositories en schrijf je deze weg naar een transfer-medium:

```bash change admin
proxmox-offline-mirror mirror snapshot create pve-no-subscription
proxmox-offline-mirror medium sync usb-transfer
```

Voor container-workloads exporteer je op de staging-host een specifiek op digest vastgezet image en laad je dit in de interne air-gapped registry:

```bash change admin
docker pull nginx@sha256:0000000000000000000000000000000000000000000000000000000000000000
docker save -o nginx-verified.tar nginx@sha256:0000000000000000000000000000000000000000000000000000000000000000
# Na overdracht en hash-controle in het air-gapped netwerk:
docker load -i nginx-verified.tar
```

## Voorbeeld

Uitvoer van `esxcli software sources profile list` om het exacte profiel uit een offline ESXi-depot te kiezen:

```text output
Name                      Vendor        Acceptance Level  Creation Time        Modification Time
------------------------  ------------  ----------------  -------------------  -------------------
ESXi-8.0U3-standard       VMware, Inc.  PartnerSupported  2026-09-14T10:15:00  2026-09-14T10:15:00
ESXi-8.0U3-no-tools       VMware, Inc.  PartnerSupported  2026-09-14T10:15:00  2026-09-14T10:15:00
```

## Veelvoorkomende fouten

- **Tijdelijk een proxy-regel of dual-homed NIC openzetten naar internet**: Een tijdelijk gat in een air-gapped netwerk wordt vaak vergeten en maakt het hele isolatieconcept ongeldig bij een audit.
- **`esxcli software profile install` gebruiken in plaats van `update`**: Het commando `install` overschrijft bestaande OEM-drivers (zoals RAID- of NIC-VIB's), waardoor een server na herstart zijn netwerk of opslag kan verliezen.
- **Container-images op `:latest`-tag overzetten in plaats van SHA-256 digest**: Hierdoor is niet reproduceerbaar welke exacte versie in het geïsoleerde netwerk is beland en kan het image tussentijds gewijzigd zijn.
- **Vergeten de USB-drager of overdrachtsschijf vooraf te wissen en te scannen**: Een hergebruikte USB-stick zonder strikte scan-kiosk is een klassieke besmettingsroute naar air-gapped omgevingen.

## Controle achteraf

- Vergelijk na overdracht altijd de `sha256sum` op het bron- en doelsysteem en leg de uitkomst vast in het wijzigingslogboek.
- Controleer op ESXi met `vmware -vl` of op Proxmox met `pveversion -v` dat de verwachte build-versie actief is en haal de host daarna uit Maintenance Mode.
- Test na het herstarten van de eerste host of alle VM's, netwerkverbindingen en opslagpaden gezond zijn voordat je de volgende node patcht.

---
id: virt-sec-vm-encryptie-sleutelbeheer-risicos
title: Risico's en herstelplan bij VM-encryptie en sleutelbeheer
category: virtualisatie
subcategory: Beveiliging
description: Hoe VM-encryptie via vSphere Native Key Provider, externe KMS of Hyper-V vTPM/BitLocker werkt en hoe je voorkomt dat je jezelf permanent buitensluit.
kind: concept
platform: VMware vSphere 8 / Windows Server / Hyper-V
difficulty: gevorderd
tech: [vSphere NKP, KMS, vTPM, BitLocker]
tags: [vm-encryptie, sleutelbeheer, kms, native-key-provider, vtpm, bitlocker, disaster-recovery, deadlock, continuiteit, compliance]
wp: [B1-K2-W2, P2-K2-W1]
related: [vsphere-key-provider-continuiteit, virtualisatie-hyperv-shielded-vms-vtpm, virt-sec-backup-isolatie-ransomware-hypervisor, virt-sec-vmware-esxi-ransomware-bescherming]
status: practice
errorcodes: []
source: Broadcom VMware vSphere Encryption Documentation | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Inzicht krijgen in de continuïteitsrisico's van VM-encryptie (zoals vSphere VM Encryption, vSAN-encryptie en Hyper-V vTPM/BitLocker) en een betrouwbaar herstelplan opstellen zodat je na een stroomuitval of vCenter-crash nooit permanent de toegang tot je VM's verliest.

## Architectuur en kernbegrippen

Bij VM-encryptie wordt de schijfdata versleuteld met een *Data Encryption Key* (DEK), die op zijn beurt wordt beschermd door een *Key Encryption Key* (KEK) uit een Key Provider (zoals vSphere *Native Key Provider* (NKP) of een externe KMIP-server). De grootste valkuil is een **circulaire afhankelijkheid (deadlock)**: als je KMS-server zelf als versleutelde VM op hetzelfde cluster draait, kan na een volledige stroomuitval geen enkele VM meer opstarten omdat de KMS zelf niet ontsleuteld kan worden.

| Encryptievorm | Sleutelbeheer | Grootste continuïteitsrisico | Verplichte voorzorgsmaatregel |
| --- | --- | --- | --- |
| vSphere Native Key Provider (NKP) | vCenter + TPM/geheugen op ESXi-hosts | Verlies van vCenter zonder NKP-back-up (`.p12`) | NKP-sleutel direct exporteren met sterk wachtwoord in offline kluis |
| Externe KMS (KMIP) | Dedicated KMS-cluster (min. 2-3 nodes) | KMS versleuteld op eigen cluster (deadlock) | KMS fysiek buiten cluster of expliciet onversleuteld draaien |
| Hyper-V vTPM + BitLocker | Lokale/Host Guardian Service (HGS) + AD | Migratie naar andere host zonder sleutel/certificaat | BitLocker-herstelsleutels in AD/kluis + Host Guardian-certificaten back-uppen |
| ZFS / LUKS op hypervisor | Wachtwoordzin of sleutelbestand bij boot | Host wacht na herstart op console-invoer | OOB-console (iLO/iDRAC) of netwerk-gebonden Tang/Clevis-ontgrendeling |

## Configuratie en commando's

Controleer op een ESXi-host of de encryptiestatus gezond is en of de sleutels lokaal zijn gecachet (essentieel bij NKP wanneer vCenter tijdelijk onbereikbaar is):

```bash safe
esxcli system settings encryption get
vim-cmd hostsvc/hostsummary | grep -i crypto
```

Controleer via PowerCLI op vCenter welke Key Providers zijn geconfigureerd en welke VM's momenteel versleuteld zijn:

```powershell safe
Get-KeyProvider
Get-VM | Where-Object { $_.ExtensionData.Config.KeyId -ne $null } | Select-Object Name, PowerState
```

Controleer op een Hyper-V-host welke VM's een vTPM actief hebben en controleer binnen een Windows-gast-VM of de BitLocker-herstelsleutel veilig aanwezig is:

```powershell safe
Get-VM | ForEach-Object { Get-VMSecurity -VMName $_.Name } | Select-Object VMName, TpmEnabled, EncryptStateAndVmMigrationTraffic
Get-BitLockerVolume | Select-Object MountPoint, ProtectionStatus, EncryptionPercentage
```

## Voorbeeld

Uitvoer van `Get-VMSecurity` op Hyper-V met overzicht van vTPM en versleuteld migratieverkeer per VM:

```text output
VMName      TpmEnabled EncryptStateAndVmMigrationTraffic
------      ---------- ---------------------------------
DC-CORE-01        True                              True
SQL-FIN-01        True                              True
APP-WEB-01       False                             False
```

## Veelvoorkomende fouten

- **De vSphere Native Key Provider aanmaken en niet direct back-uppen**: Zolang je geen back-up (`.p12`-bestand) hebt gemaakt, waarschuwt vCenter terecht. Als vCenter crasht en je herstelt een oudere vCenter-back-up zonder NKP-sleutel, blijven versleutelde VM's na een host-herstart onleesbaar.
- **vCenter en de externe KMS-server zelf versleutelen op hetzelfde cluster**: Na een datacentrum-stroomuitval ontstaat een volledige deadlock waarbij vCenter de KMS nodig heeft en de KMS op vCenter wacht.
- **Vergeten dat back-upsoftware speciale rechten of ontsleuteling nodig heeft**: Sommige back-upmethoden lezen ruwe blokken op datastore-niveau; zonder correcte NKP/KMS-integratie zijn gemaakte back-ups onbruikbaar bij herstel op een nieuw cluster.
- **vTPM-certificaten op Hyper-V niet meenemen naar een tweede host**: Bij het verplaatsen van een VM met vTPM naar een losstaande Hyper-V-host zonder bijbehorende *Untrusted Guardian*-certificaten start de VM niet op of vraagt Windows om de BitLocker-herstelsleutel.

## Controle achteraf

- Controleer of de NKP-export (`.p12`), het bijbehorende wachtwoord en de BitLocker-herstelsleutels op minimaal twee gescheiden, offline locaties (zoals een fysieke kluis en een offline password vault) staan opgeslagen.
- Simuleer in een testomgeving een volledige herstart van een host (zonder draaiende vCenter) en verifieer dat kritieke infrastructurele VM's (AD, DNS, KMS, vCenter) zelfstandig kunnen opstarten.
- Documenteer de exacte herstelvolgorde (*cold-boot sequence*) in het calamiteitenplan.

---
id: virt-sec-audit-logging-hypervisor-siem
title: Hypervisor- en container-auditlogs centraal verzamelen in SIEM
category: virtualisatie
subcategory: Beveiliging
description: Hoe je beveiligings- en auditlogs van ESXi, vCenter, Proxmox VE, Docker en Kubernetes centraal doorstuurt naar een SIEM voor detectie en compliance.
kind: procedure
platform: VMware vSphere 8 / Proxmox VE 8 / Linux / Kubernetes
difficulty: gemiddeld
tech: [Syslog, journald, SIEM, Kubernetes]
tags: [audit-logging, siem, syslog, journald, vcenter, esxi, proxmox, kubernetes-audit, compliance, nis2]
wp: [B1-K2-W2, P2-K2-W1]
related: [virt-sec-rbac-scheiding-hypervisor-beheer, virt-sec-vmware-esxi-ransomware-bescherming, virt-sec-hypervisor-management-isolatie, esxi-host-firewall-esxcli]
status: practice
errorcodes: []
source: VMware vSphere Logging Documentation | https://techdocs.broadcom.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Alle relevante beheer- en beveiligingsgebeurtenissen van hypervisors en containerplatformen in real-time doorsturen naar een centrale SIEM- of logserver. Omdat lokale logs op ESXi (vaak in RAM-disk) of op een gecompromitteerde host kunnen worden gewist of overschreven, is centrale, niet-wijzigbare logopslag onmisbaar voor incidentonderzoek en compliance (ISO 27001, NIS2).

## Architectuur en kernbegrippen

Effectieve monitoring logt niet alleen foutmeldingen, maar vooral identiteits- en wijzigingsgebeurtenissen: mislukte inlogpogingen, het inschakelen van SSH, rolwijzigingen, het verwijderen van VM's of snapshots en het starten van geprivilegieerde containers (`privileged: true`). Gebruik bij voorkeur TLS-versleuteld syslog (TCP poort `6514`) en zorg voor gesynchroniseerde tijd (NTP) op alle nodes.

| Platform | Belangrijkste logbronnen | Te detecteren beveiligingsgebeurtenissen | Transport naar SIEM |
| --- | --- | --- | --- |
| VMware ESXi & vCenter | `auth.log`, `shell.log`, `hostd.log`, vCenter Events | SSH aangezet, mislukte root-login, Lockdown Mode uit, VM verwijderd | Remote Syslog over TLS (`ssl://siem:6514`) |
| Proxmox VE | `systemd-journald`, `/var/log/pveproxy/access.log`, `pve-audit` | API-token aangemaakt, ACL-wijziging, `qm destroy`, shell-login | `rsyslog` of Wazuh/Fluent Bit agent |
| Docker / containerd | `auditd` op `/var/run/docker.sock`, daemon-logs | Privileged container gestart, host-mount op `/etc` of `/` | `auditd` + log-shipper (Filebeat / Fluent Bit) |
| Kubernetes | `kube-apiserver` Audit Log (`--audit-policy-file`) | Secret gelezen, `ClusterRoleBinding` gewijzigd, `kubectl exec` in pod | JSON-auditlog via DaemonSet naar SIEM |

## Configuratie en commando's

Configureer op een ESXi-host een externe syslog-server over TLS (poort `6514`), open de uitgaande syslog-firewallregel en herlaad de syslog-daemon:

```bash change admin
esxcli system syslog config set --loghost='ssl://siem.mgmt.local:6514'
esxcli network firewall ruleset set --ruleset-id=syslog --enabled=true
esxcli system syslog reload
esxcli system syslog config get
```

Stuur op een Proxmox VE-node logs vanuit `rsyslog` door naar de centrale SIEM-server via een aparte configuratiefile `/etc/rsyslog.d/90-siem-forward.conf`:

```ini
# /etc/rsyslog.d/90-siem-forward.conf
# Stuur authenticatie-, kernel- en daemon-logs via TCP naar de centrale SIEM-collector
auth,authpriv.* @@10.250.10.30:514
daemon.notice   @@10.250.10.30:514
```

Herstart `rsyslog` op Proxmox VE en genereer direct een testmelding om de ontvangst in de SIEM te verifiëren:

```bash change admin
systemctl restart rsyslog
logger -p auth.notice "SIEM-TEST: Proxmox audit-forwarding gecontroleerd op $(hostname)"
```

Controleer op een Linux Docker-host met `auditctl` of gevoelige Docker-bestanden en de socket worden gemonitord via `auditd`:

```bash safe
auditctl -l | grep -E "docker.sock|/usr/bin/dockerd"
journalctl -u pveproxy -n 20 --no-pager
```

## Voorbeeld

Uitvoer van `esxcli system syslog config get` op een ESXi-host die correct doorstuurt naar de centrale SIEM-server over TLS:

```text output
   Default Network Retry Timeout: 180
   Dropped Log File Rotation Size: 100
   Dropped Log File Rotations: 10
   Enforce SSL Certificates: true
   Local Log Output: /scratch/log
   Local Log Output Is Configured: true
   Local Logging Default Rotation Size: 1024
   Local Logging Default Rotations: 8
   Log To Unique Subdirectory: false
   Message Queue Drop Mark: 90
   Remote Host: ssl://siem.mgmt.local:6514
```

## Veelvoorkomende fouten

- **Tijdsynchronisatie (NTP) op hypervisors en SIEM niet gelijk hebben**: Een tijdsverschil van enkele minuten maakt het correleren van een aanvalsketen over vCenter, AD en firewall-logs vrijwel onmogelijk.
- **Syslog over onversleuteld UDP (poort 514) versturen**: UDP biedt geen aflevergarantie bij piekbelasting (precies tijdens een incident) en verstuurt gebruikersnamen en commando's onversleuteld over het netwerk.
- **Alleen logs verzamelen zonder concrete detectieregels (alerts)**: Miljoenen opgeslagen logregels helpen pas bij ransomware-detectie als er directe alerts afgaan bij `SSH enabled`, `Lockdown Mode disabled` of massale VM-verwijderingen.
- **ESXi zonder persistent `/scratch/log` draaien**: Als een ESXi-host vanaf SD-kaart of USB draait zonder lokale scratch-partitie en de SIEM-verbinding kort wegvalt, gaan lokale logs bij een herstart volledig verloren.

## Controle achteraf

- Controleer in de SIEM-interface of de testmelding van `logger` (Proxmox) en een test-login op ESXi/vCenter binnen enkele seconden met het juiste tijdstempel binnenkomen.
- Verifieer met `timedatectl status` (Proxmox/Linux) en `esxcli system ntp get` (ESXi) dat alle hosts dezelfde betrouwbare NTP-bron gebruiken.
- Test minimaal één kritieke SIEM-detectieregel (zoals het kort inschakelen van SSH op een test-host) om te bevestigen dat de alarmering bij het SOC of beheerteam werkt.
