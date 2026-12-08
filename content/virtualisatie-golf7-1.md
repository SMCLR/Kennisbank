---
id: virtualisatie-proxmox-backup-verificatie-restore-test
title: Proxmox VE back-ups verifiëren en restore-test uitvoeren
category: virtualisatie
subcategory: Proxmox VE
description: Back-ups van VM's en containers in Proxmox VE aantoonbaar verifiëren en veilig testen met een geïsoleerde restore.
kind: procedure
platform: Proxmox VE 8
difficulty: gemiddeld
tech: [Proxmox VE, Linux]
tags: [proxmox, pve, backup, restore, verificatie, pbs, vzdump, qmrestore, disaster-recovery, test-restore, integriteit, checksum]
wp: [B1-K2-W2, P2-K1-W1]
related: [proxmox-backup-vzdump-pbs, proxmox-ve-basis-qm-pct, proxmox-storage-netwerk-cluster, virtualisatie-proxmox-ha-quorum-qdevice-twee-nodes]
status: practice
errorcodes: []
source: Proxmox VE Admin Guide | https://pve.proxmox.com/pve-docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een back-up biedt pas echte zekerheid wanneer de integriteit is geverifieerd en een herstelactie aantoonbaar slaagt. Met deze procedure controleer je back-uparchieven op Proxmox VE en voer je een geïsoleerde restore-test uit zonder de lopende productie-VM te verstoren.

## Verificatie en restore-stappen

Een goede restore-test toetst zowel de technische leesbaarheid van het archief als het daadwerkelijk opstarten van het besturingssysteem en de applicatiedata. Maak onderscheid tussen archiefverificatie en een volledige hersteltest op een apart VMID.

| Controlelaag | Commando of middel | Wat wordt getoetst | Impact op productie |
| :--- | :--- | :--- | :--- |
| Back-upinventaris | `pvesm list` | Aanwezigheid, grootte en datum van archieven | Geen (alleen lezen) |
| Integriteitscontrole | `proxmox-backup-manager verify` of `zstd -t` | Chunks, checksums en leesbaarheid archief | Laag (schijf-I/O op backup-storage) |
| Geïsoleerde restore | `qmrestore` naar vrij test-VMID | Schijfherstel en VM-configuratie | Geen mits netwerk losgekoppeld |
| Opstarttest | `qm start` + consolecontrole | OS-boot, services en databereikbaarheid | Geen op geïsoleerde bridge |

Controleer eerst welke back-ups beschikbaar zijn op de back-upstorage en of er voldoende vrije ruimte op de doelstorage is.

```bash safe
pvesm status
pvesm list pbs-backup --content backup
qm list
```

Herstel daarna het gekozen archief naar een vrij test-VMID (bijvoorbeeld `9101`). Gebruik `--unique 1` zodat nieuwe MAC-adressen worden gegenereerd en koppel de netwerkkaart direct los vóór het opstarten om IP-conflicten op het productienetwerk te voorkomen.

```bash admin change
qmrestore pbs-backup:backup/vm/101/2026-12-01T02:00:05Z 9101 --storage local-lvm --unique 1
qm set 9101 --net0 virtio,bridge=vmbr0,link_down=1
qm start 9101
```

> [!VERIFIEER] Controleer voor jouw Proxmox VE 8.x- en PBS-versie de exacte opties van `qmrestore` (zoals `--live-restore` en `--unique`) en stel periodieke verify-jobs in op de Proxmox Backup Server via de webinterface of `proxmox-backup-manager verify-job`.

Start de test-VM op, open de console in de Proxmox webinterface en controleer of het besturingssysteem zonder fouten doorstart en kritieke services en bestanden aanwezig zijn.

```bash safe
qm status 9101
qm guest cmd 9101 ping
```

Ruim de tijdelijke test-VM na het documenteren van de testresultaten weer netjes op zodat storage en geheugen vrijkomen.

```bash admin change
qm stop 9101
qm destroy 9101 --purge
```

## Voorbeeld

```text output
root@pve01:~# qmrestore pbs-backup:backup/vm/101/2026-12-01T02:00:05Z 9101 --storage local-lvm --unique 1
restore vma archive: vma extract -v -r /var/tmp/vzdumptmp14208.fifo - /var/tmp/vzdumptmp14208
new volume ID is 'local-lvm:vm-9101-disk-0'
progress 100% (read 34359738368 bytes, duration 48 sec)
total bytes read 34359738368, sparse bytes 21894225920 (63.7%)
rescan volumes...
VM 9101 successfully restored

root@pve01:~# qm status 9101
status: running
```

## Veelvoorkomende fouten

- **IP-conflict op het productienetwerk:** De test-VM wordt gestart met actieve netwerkkaart terwijl de productie-VM nog draait. Zet altijd `link_down=1` of koppel een geïsoleerde test-bridge.
- **Productie-VM overschrijven:** Het per ongeluk opgeven van een bestaand VMID met `--force` overschrijft de actieve VM. Gebruik vaste test-ranges zoals `9100` tot `9199`.
- **Onvoldoende vrije doelstorage:** Een gecomprimeerde back-up pakt groter uit dan de bestandsgrootte op de back-upstorage. Controleer vooraf `pvesm status`.
- **Test-VM vergeten op te ruimen:** Achtergebleven test-VM's verbruiken opslag en kunnen in nachtelijke back-upjobs worden meegenomen.

## Controle achteraf

- Controleer met `qm list` dat de tijdelijke test-VM `9101` is verwijderd en de productie-VM `101` ongestoord draait.
- Leg in het beheerlogboek de datum, het geteste archief, de herstelduur (vergeleken met de afgesproken RTO) en eventuele bevindingen vast.
- Controleer op de back-upstorage of de geplande automatische verificatietaak zonder waarschuwingen is afgerond.
---
id: virtualisatie-proxmox-ha-quorum-qdevice-twee-nodes
title: Proxmox VE High Availability en quorum met QDevice op twee nodes
category: virtualisatie
subcategory: Proxmox VE
description: Split-brain voorkomen en automatische failover mogelijk maken in een Proxmox VE-cluster met twee nodes via een externe Corosync QDevice.
kind: procedure
platform: Proxmox VE 8
difficulty: gevorderd
tech: [Proxmox VE, Linux]
tags: [proxmox, ha, high-availability, quorum, qdevice, corosync, split-brain, cluster, twee-nodes, failover, fencing, watchdog]
wp: [B1-K2-W1, B1-K2-W2, P2-K1-W1]
related: [proxmox-storage-netwerk-cluster, proxmox-ve-basis-qm-pct, proxmox-backup-vzdump-pbs, virtualisatie-proxmox-backup-verificatie-restore-test]
status: practice
errorcodes: []
source: Proxmox VE Admin Guide | https://pve.proxmox.com/pve-docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een Proxmox VE-cluster met precies twee nodes verliest bij uitval van één node direct zijn quorum, waardoor beheer en High Availability (HA) stilvallen. Met een externe Corosync QDevice voeg je een derde stem toe zodat automatische failover veilig werkt zonder een derde volledige hypervisor aan te schaffen.

## Quorum en rol van de QDevice

Corosync vereist een strikte meerderheid van stemmen voor quorum. Met twee nodes zijn er twee stemmen en is de vereiste meerderheid twee; valt één node weg, dan gaat `/etc/pve` op alleen-lezen om split-brain te voorkomen. De QDevice-daemon (`corosync-qnetd`) draait op een lichte, externe Linux-host buiten het cluster en levert de beslissende derde stem.

| Scenario in 2-node + QDevice cluster | Beschikbare stemmen | Quorum actief | Gevolg voor HA-VM's |
| :--- | :--- | :--- | :--- |
| Beide nodes en QDevice online | 3 van 3 | Ja | Normale werking |
| Eén Proxmox-node valt uit | 2 van 3 | Ja | HA herstart VM's op overgebleven node |
| Alleen QDevice valt uit | 2 van 3 | Ja | Cluster blijft draaien; herstel QDevice snel |
| Netwerkscheiding tussen beide nodes | 1 of 2 van 3 | Alleen zijde met QDevice | Geïsoleerde node wordt gefenced (watchdog-reset) |

Controleer eerst de huidige clusterstatus en quorumverdeling op één van de Proxmox-nodes.

```bash safe
pvecm status
pvecm nodes
```

Installeer `corosync-qnetd` op de externe arbiter-host (bijvoorbeeld een aparte Debian-server of Raspberry Pi op een ander systeem) en installeer `corosync-qdevice` op beide Proxmox VE-nodes.

```bash admin change
# Op de externe arbiter-host (Debian/Ubuntu)
apt update
apt install -y corosync-qnetd
```

```bash admin change
# Op beide Proxmox VE-nodes (pve01 en pve02)
apt update
apt install -y corosync-qdevice
```

Koppel de QDevice vanaf één Proxmox-node aan het cluster en voeg daarna een VM met gedeelde opslag of ZFS-replicatie toe aan High Availability.

```bash admin change
pvecm qdevice setup 192.168.10.50
ha-manager add vm:101 --state started --max_restart 2 --max_relocate 2
```

> [!VERIFIEER] Controleer dat TCP-poort `5403` tussen beide Proxmox-nodes en de QDevice-host openstaat en dat tijdelijke SSH-roottoegang naar de QDevice-host werkt tijdens `pvecm qdevice setup`. Verifieer in Proxmox VE 8.x of gedeelde storage (NFS, iSCSI, Ceph) of geplande ZFS-replicatie (`pvesr`) aanwezig is voordat je HA inschakelt.

## Voorbeeld

```text output
root@pve01:~# pvecm status
Cluster information
-------------------
Name:             lab-cluster
Config Version:   4
Transport:        knet
Secure auth:      on

Quorum information
------------------
Date:             Tue Dec  8 14:12:09 2026
Quorum provider:  corosync_votequorum
Nodes:            2
Node ID:          0x00000001
Ring ID:          1.28
Quorate:          Yes

Votequorum information
----------------------
Expected votes:   3
Highest expected: 3
Total votes:      3
Quorum:           2
Flags:            Quorate Qdevice

Membership information
----------------------
    Nodeid      Votes    Qdevice Name
0x00000001          1    A,V,NMW pve01 (local)
0x00000002          1    A,V,NMW pve02
0x00000000          1            Qdevice
```

## Veelvoorkomende fouten

- **QDevice als VM binnen het eigen cluster draaien:** Wanneer de node met de QDevice-VM uitvalt, verliest het cluster alsnog twee stemmen tegelijk. Plaats `corosync-qnetd` altijd op onafhankelijke hardware.
- **Geen gedeelde opslag of replicatie:** HA start een VM op de andere node alleen als de virtuele schijven daar beschikbaar zijn. Zonder gedeelde storage of ZFS-replicatie faalt de failover.
- **Firewall blokkeert poort 5403:** De setup of hartslag naar `corosync-qnetd` faalt als TCP `5403` op de arbiter of tussenliggende firewall is gesloten.
- **Noodcommando `pvecm expected 1` permanent laten staan:** Het handmatig verlagen van stemmen heft de split-brain-bescherming op en mag nooit als vaste oplossing dienen.

## Controle achteraf

- Controleer met `pvecm status` dat `Expected votes` op `3` staat, `Quorum` op `2` en de vlag `Qdevice` actief is.
- Controleer met `ha-manager status` dat zowel `lrm` op beide nodes als `crm` de status `active` tonen.
- Voer een gecontroleerde onderhoudstest uit (bijvoorbeeld een node herstarten buiten kantoortijd) om te verifiëren dat de HA-VM automatisch migreert of herstart.
---
id: virtualisatie-proxmox-cloud-init-template-ubuntu-bouwen
title: Ubuntu Cloud-Init VM-template bouwen in Proxmox VE
category: virtualisatie
subcategory: Proxmox VE
description: Een herbruikbaar Ubuntu Cloud-Init template maken in Proxmox VE om nieuwe Linux-VM's snel en consistent uit te rollen.
kind: procedure
platform: Proxmox VE 8
difficulty: gemiddeld
tech: [Proxmox VE, Linux]
tags: [proxmox, cloud-init, template, ubuntu, cloud-image, qm, clone, automatisering, ssh-key, linux, provisioning, virtio]
wp: [B1-K2-W1, B1-K2-W2]
related: [proxmox-ve-basis-qm-pct, proxmox-storage-netwerk-cluster, virtualisatie-proxmox-backup-verificatie-restore-test, virtualisatie-proxmox-ha-quorum-qdevice-twee-nodes]
status: practice
errorcodes: []
source: Proxmox VE Admin Guide | https://pve.proxmox.com/pve-docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met een Cloud-Init template rol je in enkele seconden gestandaardiseerde Ubuntu-VM's uit zonder telkens een ISO-installatie te doorlopen. Hostnaam, netwerkinstellingen, gebruikersaccount en SSH-sleutels worden bij de eerste start automatisch geconfigureerd.

## Opbouw van een Cloud-Init template

Officiële Ubuntu cloud images zijn voorgeïnstalleerde minimale schijfimages met `cloud-init` aan boord. Proxmox koppelt tijdens het starten een virtuele Cloud-Init schijf met de gewenste metadata aan de gekloonde VM.

| Onderdeel | Proxmox-instelling | Functie |
| :--- | :--- | :--- |
| Schijfcontroller | `--scsihw virtio-scsi-single` | Snelle paravirtuele SCSI-controller met discard-ondersteuning |
| Geïmporteerde schijf | `qm disk import` naar `scsi0` | Het basis-OS uit de Ubuntu cloud image |
| Cloud-Init schijf | `--ide2 local-lvm:cloudinit` | Geeft gebruiker, SSH-key en IP-configuratie door aan de gast |
| Seriële console | `--serial0 socket --vga serial0` | Vereist voor console-uitvoer van veel cloud images |
| Guest Agent | `--agent enabled=1` | Rapporteert IP-adressen en ondersteunt nette shutdown |

Controleer eerst welke storage beschikbaar is voor VM-schijven en kies een vrij template-ID zoals `9000`.

```bash safe
pvesm status --content images
qm list
```

Download een officiële Ubuntu LTS cloud image (controleer de SHA256-checksum), maak de basis-VM aan, importeer de schijf en zet de VM om naar een template. Start de template-VM vóór de conversie niet op, zodat unieke host keys pas bij gekloonde VM's ontstaan.

```bash admin change
wget -O /tmp/ubuntu-24.04-cloudimg.img https://cloud-images.ubuntu.com/noble/current/noble-server-cloudimg-amd64.img
qm create 9000 --name ubuntu-2404-template --memory 2048 --cores 2 --net0 virtio,bridge=vmbr0
qm disk import 9000 /tmp/ubuntu-24.04-cloudimg.img local-lvm
qm set 9000 --scsihw virtio-scsi-single --scsi0 local-lvm:vm-9000-disk-0,discard=on
qm set 9000 --ide2 local-lvm:cloudinit
qm set 9000 --boot order=scsi0 --serial0 socket --vga serial0 --agent enabled=1
qm template 9000
```

> [!VERIFIEER] In Proxmox VE 8 is `qm disk import` de actuele syntaxis (voorheen `qm importdisk`). Controleer op `cloud-images.ubuntu.com` de actuele LTS-bestandsnaam en bedenk dat `qemu-guest-agent` niet altijd standaard in de minimale cloud image staat; installeer die desgewenst vooraf met `virt-customize` of via een Cloud-Init snippet.

Kloon daarna het template naar een nieuwe VM (`105`), vergroot de schijf, stel gebruiker, SSH-key en IP-adres in en start de VM.

```bash admin change
qm clone 9000 105 --name srv-web01 --full 1
qm disk resize 105 scsi0 +16G
qm set 105 --ciuser beheerder --sshkeys /root/.ssh/authorized_keys
qm set 105 --ipconfig0 ip=192.168.10.105/24,gw=192.168.10.1 --nameserver 192.168.10.1
qm start 105
```

## Voorbeeld

```text output
root@pve01:~# qm config 9000
agent: 1
boot: order=scsi0
cores: 2
ide2: local-lvm:vm-9000-cloudinit,media=cdrom
memory: 2048
meta: creation-qemu=9.0.2,ctime=1765114200
name: ubuntu-2404-template
net0: virtio=BC:24:11:4A:91:0C,bridge=vmbr0
scsi0: local-lvm:base-9000-disk-0,discard=on,size=3584M
scsihw: virtio-scsi-single
serial0: socket
template: 1
vga: serial0
```

## Veelvoorkomende fouten

- **Bootvolgorde niet op `scsi0` gezet:** De VM probeert via PXE of cd-rom te booten en blijft hangen met `No bootable device`. Stel altijd `--boot order=scsi0` in.
- **Template eerst opgestart vóór `qm template`:** Hierdoor worden `/etc/machine-id` en SSH-hostsleutels al vastgelegd, waardoor gekloonde VM's identieke DHCP-ID's kunnen krijgen.
- **Geen seriële console geconfigureerd:** Veel cloud images sturen bootmeldingen naar `ttyS0`. Zonder `--serial0 socket --vga serial0` lijkt het consolescherm leeg.
- **Vergeten een gebruiker of SSH-sleutel in te stellen:** Wachtwoordlogin via SSH is in cloud images standaard uitgeschakeld. Voeg altijd `--ciuser` en `--sshkeys` toe.

## Controle achteraf

- Log via SSH in op de gekloonde test-VM (`ssh beheerder@192.168.10.105`) en controleer of sleutelauthenticatie werkt.
- Voer op de nieuwe VM `cloud-init status --wait` en `df -h` uit om te verifiëren dat Cloud-Init foutloos is afgerond en de schijf automatisch is uitgebreid.
- Verwijder het tijdelijke imagebestand `/tmp/ubuntu-24.04-cloudimg.img` van de Proxmox-host om schijfruimte op de rootpartitie te besparen.
---
id: virtualisatie-hyperv-nested-virtualization-lab-opzetten
title: Nested Virtualization lab opzetten in Hyper-V
category: virtualisatie
subcategory: Hyper-V
description: Nested Virtualization inschakelen op een Hyper-V VM om veilig een virtuele hypervisor- of containerlabomgeving op één host te draaien.
kind: procedure
platform: Windows Server / Hyper-V
difficulty: gevorderd
tech: [Hyper-V, Windows Server, PowerShell]
tags: [hyper-v, nested-virtualization, genest, lab, powershell, set-vmprocessor, mac-spoofing, dynamic-memory, vm, windows-server, hypervisor]
wp: [B1-K2-W1, B1-K2-W2]
related: [hyperv-vm-aanmaken-powershell, hyperv-virtual-switches, virtualisatie-hyperv-enhanced-session-mode-gebruiken, proxmox-ve-basis-qm-pct]
status: practice
errorcodes: []
source: Microsoft Learn Hyper-V | https://learn.microsoft.com/en-us/virtualization/hyper-v-on-windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met Nested Virtualization draai je Hyper-V (of een andere hypervisor) binnen een virtuele machine. Dit is ideaal voor het bouwen van test- en examenlabs waarin je clusters, virtual switches of containers wilt oefenen zonder extra fysieke servers.

## Architectuur en vereisten

Bij Nested Virtualization onderscheid je drie lagen: de fysieke host (`L0`), de gast-VM die zelf als hypervisor fungeert (`L1`) en de geneste VM's binnen die gast (`L2`). Om `L1` toegang te geven tot hardwarevirtualisatie moeten specifieke instellingen op `L0` worden aangepast terwijl de `L1`-VM uitstaat.

| Instelling op L0-host | Vereiste waarde | Reden |
| :--- | :--- | :--- |
| `ExposeVirtualizationExtensions` | `$true` | Geeft CPU-virtualisatie-extensies door aan de L1-VM |
| `DynamicMemoryEnabled` | `$false` | Voorkomt geheugenconflicten tussen L0- en L1-hypervisor |
| `MacAddressSpoofing` | `On` | Nodig zodat netwerkverkeer van L2-VM's via de L1-vSwitch wordt doorgelaten |
| VM-status tijdens wijzigen | `Off` | Processor-extensies kunnen niet live worden geactiveerd |
| RAM en vCPU-toewijzing | Ruim bemeten (bijv. 8+ GB, 4 vCPU) | L1 moet zowel eigen OS als L2-VM's kunnen draaien |

Controleer eerst op de fysieke `L0`-host de huidige status, configuratieversie en instellingen van de `L1`-VM.

```powershell safe
Get-VM -Name "HV-Lab-L1" | Select-Object Name, State, Version, ProcessorCount, MemoryStartup
Get-VMProcessor -VMName "HV-Lab-L1" | Select-Object VMName, Count, ExposeVirtualizationExtensions
Get-VMNetworkAdapter -VMName "HV-Lab-L1" | Select-Object Name, SwitchName, MacAddressSpoofing
```

Schakel de `L1`-VM uit (indien nog actief), activeer hardwarevirtualisatie, schakel Dynamic Memory uit met een vaste geheugenwaarde en zet MAC Address Spoofing aan.

```powershell admin change
Stop-VM -Name "HV-Lab-L1" -Force
Set-VMProcessor -VMName "HV-Lab-L1" -ExposeVirtualizationExtensions $true -Count 4
Set-VMMemory -VMName "HV-Lab-L1" -DynamicMemoryEnabled $false -StartupBytes 8GB
Get-VMNetworkAdapter -VMName "HV-Lab-L1" | Set-VMNetworkAdapter -MacAddressSpoofing On
Start-VM -Name "HV-Lab-L1"
```

> [!VERIFIEER] Nested Virtualization op AMD-processors (Ryzen/EPYC) vereist Windows Server 2022 of Windows 11 (of nieuwer) en een compatibele VM-configuratieversie; op oudere versies werd alleen Intel VT-x ondersteund. Controleer daarnaast of Live Migration en checkpoints op geneste VM's beperkingen kennen in jouw Windows Server-versie.

Installeer vervolgens binnen de gestarte `L1`-VM (Windows Server) de Hyper-V rol en herstart de `L1`-VM.

```powershell admin change
# Uitvoeren binnen de L1 gast-VM
Install-WindowsFeature -Name Hyper-V -IncludeManagementTools -Restart
```

## Voorbeeld

```text output
PS C:\> Get-VMProcessor -VMName "HV-Lab-L1" | Select-Object VMName, Count, ExposeVirtualizationExtensions

VMName    Count ExposeVirtualizationExtensions
------    ----- ------------------------------
HV-Lab-L1     4                           True

PS C:\> Get-VMMemory -VMName "HV-Lab-L1" | Select-Object VMName, DynamicMemoryEnabled, Startup

VMName    DynamicMemoryEnabled    Startup
------    --------------------    -------
HV-Lab-L1                False 8589934592

PS C:\> Get-VMNetworkAdapter -VMName "HV-Lab-L1" | Select-Object VMName, SwitchName, MacAddressSpoofing

VMName    SwitchName MacAddressSpoofing
------    ---------- ------------------
HV-Lab-L1 vSwitchExt                 On
```

## Veelvoorkomende fouten

- **Commando uitvoeren op een draaiende VM:** `Set-VMProcessor -ExposeVirtualizationExtensions $true` mislukt wanneer de VM de status `Running` of `Saved` heeft. Schakel de VM volledig uit met `Stop-VM`.
- **Dynamic Memory ingeschakeld laten:** L2-VM's kunnen weigeren te starten of onstabiel worden omdat de L0-host geheugen terugvordert dat L1 aan L2 heeft toegewezen.
- **MAC Address Spoofing vergeten:** De L1-VM heeft wel netwerk, maar L2-VM's krijgen geen DHCP-adres of kunnen niet pingen buiten L1 omdat de L0-vSwitch onbekende MAC-adressen blokkeert.
- **L0-host overbelasten:** Te veel statisch geheugen toewijzen aan meerdere L1-labs brengt de fysieke host in geheugennood. Houd altijd minimaal 4 GB vrij voor L0.

## Controle achteraf

- Controleer binnen `L1` met `Get-WindowsFeature Hyper-V` en `Get-VMHost` dat de Hyper-V hypervisor actief is.
- Maak een kleine `L2`-test-VM aan binnen `L1` (bijvoorbeeld met 1 GB RAM en een interne of externe vSwitch) en controleer of deze opstart en netwerkverkeer kan uitwisselen.
- Documenteer de toegewezen geheugen- en netwerkinstellingen zodat het lab eenvoudig reproduceerbaar blijft.
---
id: virtualisatie-hyperv-enhanced-session-mode-gebruiken
title: Enhanced Session Mode configureren en gebruiken in Hyper-V
category: virtualisatie
subcategory: Hyper-V
description: Enhanced Session Mode inschakelen op Hyper-V host en VM's voor klemborddeling, schaalbare resolutie en lokale bronnen via VMBus.
kind: procedure
platform: Windows Server / Hyper-V
difficulty: gemiddeld
tech: [Hyper-V, Windows Server, PowerShell]
tags: [hyper-v, enhanced-session-mode, vmconnect, rdp, vmbus, clipboard, schermresolutie, powershell, windows-server, vm-beheer, console]
wp: [B1-K2-W1, B1-K2-W2]
related: [hyperv-vm-aanmaken-powershell, hyperv-virtual-switches, virtualisatie-hyperv-nested-virtualization-lab-opzetten, proxmox-ve-basis-qm-pct]
status: practice
errorcodes: []
source: Microsoft Learn Hyper-V | https://learn.microsoft.com/en-us/virtualization/hyper-v-on-windows/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met Enhanced Session Mode verbindt de Hyper-V console (`vmconnect.exe`) via het Remote Desktop Protocol over de lokale `VMBus` in plaats van het netwerk. Daardoor profiteer je van klemborddeling, automatische schermresolutie en lokale schijftoegang, zelfs wanneer de VM geen actief netwerk heeft.

## Werking en verschil met Basic Session

Een Basic Session toont alleen het virtuele videosignaal, toetsenbord en muis. Enhanced Session Mode start binnen het gastbesturingssysteem een lokale RDP-sessie over `VMBus`, zonder dat TCP-poort `3389` op het netwerk open hoeft te staan.

| Eigenschap | Basic Session | Enhanced Session Mode |
| :--- | :--- | :--- |
| Transportkanaal | Virtuele console (VGA/toetsenbord) | RDP over lokale `VMBus` (geen IP nodig) |
| Klembord kopiëren en plakken | Alleen beperkte tekstinvoer | Volledig gedeeld klembord (tekst en bestanden) |
| Schermresolutie | Vast of handmatig in gast-OS | Schaalbaar en multi-monitor ondersteuning |
| Lokale schijven en USB-printers | Niet beschikbaar | Optioneel om te leiden bij verbinden |
| Beveiligingsrisico | Minimaal (geen bronnen gedeeld) | Let op onbedoeld delen van hostschijven met test-VM |

Controleer eerst op de Hyper-V host of Enhanced Session Mode op hostniveau actief is en welk transporttype een specifieke VM gebruikt.

```powershell safe
Get-VMHost | Select-Object Name, EnableEnhancedSessionMode
Get-VM -Name "SRV-APP01" | Select-Object Name, Generation, EnhancedSessionTransportType
Get-VMIntegrationService -VMName "SRV-APP01" | Select-Object Name, Enabled, PrimaryStatusDescription
```

Schakel het hostbeleid voor Enhanced Session Mode in via PowerShell. Gebruik voor Linux-VM's die `xrdp` via Hyper-V sockets ondersteunen het transporttype `HvSocket` op de betreffende VM.

```powershell admin change
Set-VMHost -EnableEnhancedSessionMode $true
# Optioneel voor Linux-gast met xrdp-ondersteuning:
Set-VM -Name "LNX-UBU01" -EnhancedSessionTransportType HvSocket
```

> [!VERIFIEER] Controleer of het gastbesturingssysteem Remote Desktop Services ondersteunt (Windows 10/11 Pro/Enterprise of Windows Server; Windows Home-edities ondersteunen geen Enhanced Session Mode). Voor Linux-gasten is extra configuratie met `xrdp` en de `hv_sock`-module vereist, waarvan de exacte pakketten per distributie verschillen.

Open daarna de VM-console met `vmconnect.exe` (of via Hyper-V Manager) en pas indien nodig de weergave- en broninstellingen aan. Met `/edit` open je het instellingenvenster opnieuw als de keuze eerder is opgeslagen.

```powershell safe
vmconnect.exe localhost "SRV-APP01"
vmconnect.exe localhost "SRV-APP01" /edit
```

## Voorbeeld

```text output
PS C:\> Get-VMHost | Select-Object Name, EnableEnhancedSessionMode

Name   EnableEnhancedSessionMode
----   -------------------------
HV01                        True

PS C:\> Get-VM -Name "SRV-APP01", "LNX-UBU01" | Select-Object Name, Generation, EnhancedSessionTransportType

Name      Generation EnhancedSessionTransportType
----      ---------- ----------------------------
SRV-APP01          2                        VMBus
LNX-UBU01          2                     HvSocket
```

## Veelvoorkomende fouten

- **Optie blijft grijs in Hyper-V Manager:** Het hostbeleid staat aan, maar de gebruikersinstelling *Use enhanced session mode* onder Hyper-V Settings staat nog uit, of het gast-OS ondersteunt geen RDP-sessies (zoals Windows Home of Server Core tijdens eerste setup).
- **Verbinding schakelt niet over na inloggen:** De Remote Desktop Services-dienst (`TermService`) draait niet in de Windows-gast of de VM is nog bezig met opstarten in de pre-boot/UEFI-fase.
- **Geen instellingenscherm meer bij openen:** De optie *Save my settings for future connections* is eerder aangevinkt. Start `vmconnect.exe localhost "<VM-naam>" /edit` om de keuze te wijzigen.
- **Onveilig delen van lokale hostschijven:** Schakel schijfomleiding (*Drives*) niet standaard in bij onbetrouwbare of met malware geteste VM's om besmetting van de host te voorkomen.

## Controle achteraf

- Controleer met `Get-VMHost` dat `EnableEnhancedSessionMode` op `True` staat.
- Open de VM via Hyper-V Manager en verifieer in het menu *View* dat *Enhanced session* aangevinkt is en het scherm meeschaalt.
- Controleer dat onder *Show Options* -> *Local Resources* alleen noodzakelijke bronnen (zoals klembord) zijn gedeeld en overbodige hostschijven uitgevinkt blijven.
