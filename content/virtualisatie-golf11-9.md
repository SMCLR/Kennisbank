---
id: virtualisatie-windows-server-licenties-virtualisatie
title: Windows Server-licenties in virtuele omgevingen: Standard versus Datacenter
category: virtualisatie
subcategory: beheer en beleid
description: Legt uit hoe corelicenties en virtualisatierechten per editie werken.
kind: concept
platform: Windows Server
difficulty: gemiddeld
tech: [Windows Server, Hyper-V, Licenties]
tags: [licenties, corelicentie, standard, datacenter, virtualisatierechten, hyper-v, cores, vm]
wp: [B1-K1-W2, B1-K2-W2]
status: general
source: Microsoft Windows Server licensing | https://www.microsoft.com/windows-server | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je leert hoe Windows Server wordt gelicentieerd als het op een hypervisor draait, en hoe je kiest tussen Standard en Datacenter. Prijzen en voorwaarden wijzigen: controleer altijd de actuele licentievoorwaarden bij je leverancier.

## Basisregels

Windows Server wordt gelicentieerd per fysieke core van de host, ongeacht hoeveel cores je aan een VM geeft.

- Elke fysieke processor telt voor minimaal 8 cores.
- Elke server telt voor minimaal 16 cores.
- Alle fysieke cores van de host moeten gelicentieerd zijn.
- Extra cores worden in pakketten van 2 cores gekocht.

| Onderdeel | Standard | Datacenter |
| --- | --- | --- |
| Virtuele machines met Windows Server | 2 per volledig gelicentieerde host | onbeperkt |
| Hyper-V-hostrol | ja | ja |
| Typisch gebruik | kleine hosts met weinig VM's | hosts met veel VM's |

Bij Standard kun je meer VM's draaien door de hele host opnieuw te licentiëren. Elke extra set cores geeft rechten voor twee extra VM's.

## Rekenvoorbeeld

Een host met 2 processors van 12 cores heeft 24 fysieke cores. Je hebt dan 24 cores aan licenties nodig.

- 4 VM's met Standard: 2 keer 24 cores.
- 20 VM's met Standard: 10 keer 24 cores, vaak duurder dan Datacenter.

Hoe meer VM's per host, hoe sneller Datacenter voordeliger wordt. Reken dit per situatie uit.

## Aantal cores vaststellen

```powershell
Get-CimInstance Win32_Processor | Select-Object Name, NumberOfCores, NumberOfLogicalProcessors
```

Tel `NumberOfCores` op over alle processors. Hyperthreading-threads tellen niet mee.

## Verplaatsen van VM's

Als VM's tussen hosts bewegen, moet elke host waarop ze kunnen draaien voldoende gelicentieerd zijn. Licenties mogen slechts beperkt vaak naar een andere server worden toegewezen. Plan dit voordat je een cluster met live migration inricht.

## Aandachtspunten

- De host zelf mag bij Standard alleen als beheeromgeving voor de VM's dienen, niet voor andere rollen.
- Gasten met Windows Server, SQL Server of Remote Desktop-toegang hebben eigen licenties nodig (CAL's).
- Linux-gasten vallen buiten deze Windows-licentie.

## Controle achteraf

- Je hebt per host het aantal fysieke cores vastgesteld.
- Het aantal licenties dekt alle cores, met de minimums van 8 en 16.
- Het aantal VM's per host past binnen de rechten van de gekozen editie.
- De licentievoorwaarden zijn bij de leverancier gecontroleerd.

---
id: virtualisatie-esxi-ransomware-bescherming
title: ESXi als ransomwaredoelwit: aanvalspatroon en beschermende maatregelen
category: virtualisatie
subcategory: beveiliging
description: Beschrijft hoe aanvallers hypervisors versleutelen en welke maatregelen dat beperken.
kind: reference
platform: VMware ESXi
difficulty: gevorderd
tech: [VMware ESXi, esxcli, SSH]
tags: [ransomware, esxi, hardening, ssh, lockdown, execinstalledonly, back-up, beheernetwerk]
wp: [B1-K3-W1, B1-K3-W2]
status: general
source: Broadcom VMware ESXi | https://www.vmware.com/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Ransomwaregroepen richten zich op hypervisors, omdat één aanval tientallen VM's tegelijk onbereikbaar maakt. Dit artikel beschrijft het patroon en praktische maatregelen op de host.

## Typisch aanvalspatroon

1. Aanvaller krijgt beheerdersrechten, bijvoorbeeld via gestolen domeinaccounts of een niet-gepatchte kwetsbaarheid.
2. SSH of de ESXi Shell wordt ingeschakeld.
3. VM's worden hard uitgezet, zodat bestanden niet meer in gebruik zijn.
4. Bestanden zoals `.vmdk`, `.vmx` en `.vmsd` worden versleuteld.
5. Back-ups op bereikbare opslag worden verwijderd.

## Maatregelen

| Maatregel | Effect |
| --- | --- |
| Beheernetwerk isoleren | Alleen beheerstations bereiken ESXi en vCenter |
| SSH en Shell standaard uit | Minder aanvalsoppervlak |
| Time-outs voor Shell | Vergeten sessies sluiten vanzelf |
| Alleen geïnstalleerde binaries uitvoeren | Onbekende programma's starten niet |
| Patchen | Bekende kwetsbaarheden verdwijnen |
| Onveranderbare back-ups buiten het domein | Herstel blijft mogelijk |

## Commando's

Huidige instelling van execInstalledOnly bekijken.

```bash
esxcli system settings kernel list -o execInstalledOnly
```

Alleen geïnstalleerde binaries toestaan.

```bash
esxcli system settings kernel set -s execInstalledOnly -v TRUE
```

Time-outs voor de Shell instellen (in seconden).

```bash
esxcli system settings advanced set -o /UserVars/ESXiShellTimeOut -i 600
esxcli system settings advanced set -o /UserVars/ESXiShellInteractiveTimeOut -i 600
```

Firewallregels van de host nalopen.

```bash
esxcli network firewall ruleset list
```

> Test execInstalledOnly eerst op één host. Het kan beheertools of agents van derden blokkeren.

## Overige aandachtspunten

- Gebruik aparte beheeraccounts met meervoudige authenticatie op vCenter.
- Laat ESXi-hosts niet onnodig in het domein meedraaien met brede groepsrechten.
- Stuur logs naar een externe syslog-server.
- Bewaar minstens één back-upkopie offline of onveranderbaar.

## Controle achteraf

- SSH staat uit en de Shell-time-outs zijn ingesteld.
- Het beheernetwerk is vanaf gewone werkplekken niet bereikbaar.
- Een testherstel uit back-up is geslaagd.
- De hosts draaien een actuele patchversie.

---
id: virtualisatie-backup-transportmodi-hotadd-nbd-san
title: Back-uptransportmodi voor VM's: hot-add, NBD(SSL) en direct SAN
category: virtualisatie
subcategory: back-up en herstel
description: Vergelijkt hoe back-upsoftware VM-schijven leest en welke modus wanneer past.
kind: concept
platform: VMware vSphere
difficulty: gevorderd
tech: [VMware vSphere, VDDK, Back-up]
tags: [transportmodus, hot-add, nbd, nbdssl, direct san, vddk, back-upproxy, snapshot]
wp: [B1-K2-W1, B1-K2-W2]
status: general
source: Broadcom VMware VDDK | https://developer.broadcom.com/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Back-upsoftware voor vSphere leest VM-schijven via de VMware Virtual Disk Development Kit (VDDK). Daarbij kiest ze een transportmodus. De modus bepaalt snelheid, belasting en netwerkverkeer.

## De drie modi

| Modus | Hoe het werkt | Voordeel | Nadeel |
| --- | --- | --- | --- |
| Direct SAN | Proxy leest rechtstreeks van de LUN via fibre channel of iSCSI | Snel, geen belasting op ESXi-netwerk | Alleen met VMFS op gedeelde SAN en fysieke proxy |
| Hot-add | Proxy is zelf een VM en koppelt de schijf van de gesnapshotte VM tijdelijk aan zichzelf | Snel, geen SAN-koppeling nodig | Proxy-VM moet op een host met toegang tot de datastore staan |
| NBD / NBDSSL | Data gaat via het ESXi-managementnetwerk | Werkt altijd, eenvoudig | Langzaamst; NBDSSL versleutelt extra en is trager |

De software probeert meestal automatisch de beste beschikbare modus, bijvoorbeeld Direct SAN, dan hot-add, dan NBD.

## Wanneer kies je wat?

- Kleine omgeving zonder SAN-toegang: hot-add of NBD.
- Grote omgeving met fibre channel: Direct SAN voor de grootste VM's.
- Beheernetwerk is gescheiden en traag: vermijd NBD voor grote volumes.

## Netwerkcontrole voor NBD

NBD gebruikt TCP-poort 902 naar de ESXi-host en poort 443 naar vCenter.

```powershell
Test-NetConnection -ComputerName esxi01.lab.local -Port 902
Test-NetConnection -ComputerName vcenter.lab.local -Port 443
```

## Veelvoorkomende problemen

- Een snapshot blijft staan na een mislukte back-up en laat de VM langzaam draaien.
- Hot-add valt terug op NBD als de proxy op een andere cluster of datastore staat.
- Bij Direct SAN mag de proxy de LUN nooit initialiseren of formatteren.

> Zet de LUN op de back-upproxy in Windows Schijfbeheer op offline en schakel automatisch aankoppelen uit. Anders kan Windows de VMFS-schijf proberen te initialiseren en gaat data verloren.

## Controle achteraf

- Het back-upjob-log vermeldt welke transportmodus is gebruikt.
- Er blijven geen snapshots achter op de gebackupte VM's.
- De back-up van een grote VM duurt niet langer dan het venster.
- Een testherstel is geslaagd.

---
id: virtualisatie-instant-vm-recovery-concept
title: Instant VM Recovery: een VM direct vanaf de back-uprepository starten
category: virtualisatie
subcategory: back-up en herstel
description: Legt uit hoe snel herstel werkt en hoe je daarna naar productieopslag migreert.
kind: concept
platform: Hyper-V, VMware vSphere
difficulty: gemiddeld
tech: [Back-up, Hyper-V, VMware vSphere]
tags: [instant recovery, herstel, rto, back-uprepository, datastore, storage vmotion, nfs]
wp: [B1-K2-W2, B1-K3-W2]
status: general
source: Veeam Software | https://www.veeam.com/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Bij een klassiek herstel kopieer je eerst alle VM-data terug naar productieopslag voordat de VM start. Bij Instant VM Recovery start de VM meteen vanaf de back-uprepository. De uitvaltijd daalt van uren naar minuten. De naam en details verschillen per product; Veeam Backup & Replication gebruikt de naam Instant VM Recovery.

## Hoe het werkt

1. De back-upsoftware maakt de back-upbestanden beschikbaar als virtuele datastore, bij VMware vaak als NFS-datastore.
2. De hypervisor registreert de VM en start hem vanaf die datastore.
3. Wijzigingen die de VM schrijft komen in een tijdelijk bestand, niet in de back-up zelf.
4. Je migreert de VM daarna op de achtergrond naar echte productieopslag.

## Klassiek of instant

| Eigenschap | Klassiek herstel | Instant herstel |
| --- | --- | --- |
| Tijd tot VM beschikbaar | afhankelijk van grootte | enkele minuten |
| Prestaties tijdens herstel | normaal | beperkt door repository |
| Extra stap | geen | migratie naar productie |

## Stappenplan

1. Kies het herstelpunt en de doelhost.
2. Geef de herstelde VM een andere naam, of koppel het netwerk los als het origineel nog draait.
3. Start de VM en test de applicatie.
4. Migreer naar productieopslag, bijvoorbeeld met Storage vMotion (VMware) of Storage Migration (Hyper-V).
5. Zet de voorlopige koppeling met de repository uit.

Storage Migration op Hyper-V kan ook met PowerShell.

```powershell
Move-VMStorage -VMName "app01" -DestinationStoragePath "D:\Hyper-V\app01"
```

## Aandachtspunten

- Schijven van de repository zijn vaak trager dan productieopslag. Gebruik de modus dus tijdelijk.
- Verbreek nooit de verbinding met de repository voor de migratie klaar is.
- Zet het netwerk uit of gebruik een geïsoleerd VLAN als het origineel nog online is. Anders ontstaan dubbele IP-adressen.
- Eventuele wijzigingen die tijdens de tijdelijke fase zijn geschreven, ga je niet kwijt als je de migratie afrondt.

## Controle achteraf

- De VM draait op productieopslag en niet meer op de repository.
- De virtuele datastore van de back-upsoftware is ontkoppeld.
- Netwerk, IP-adres en DNS zijn gecontroleerd.
- De applicatie is door een gebruiker getest.

---
id: virtualisatie-p2v-disk2vhd-converter
title: P2V in de praktijk: Disk2vhd en VMware vCenter Converter gebruiken
category: virtualisatie
subcategory: migratie
description: Stappenplan om een fysieke server om te zetten naar een virtuele machine.
kind: procedure
platform: Windows Server, Hyper-V
difficulty: gemiddeld
tech: [Disk2vhd, Hyper-V, vCenter Converter]
tags: [p2v, disk2vhd, vhdx, converter, migratie, hyper-v, fysieke server, sysinternals]
wp: [B1-K2-W1, B1-K2-W2]
status: general
source: Microsoft Sysinternals Disk2vhd | https://learn.microsoft.com/en-us/sysinternals/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

P2V (physical to virtual) zet een draaiende fysieke server om in een VM. Je behoudt de installatie en data. Disk2vhd leest de schijven online en schrijft een VHD of VHDX. VMware vCenter Converter Standalone doet hetzelfde voor VMware-omgevingen.

## Voorbereiding

- Controleer of de server MBR of GPT gebruikt: MBR past meestal bij een generatie 1-VM, UEFI met GPT bij generatie 2.
- Zorg voor genoeg vrije ruimte op de doellocatie.
- Maak vooraf een back-up.
- Noteer IP-instellingen en vendor-software voor hardware, zoals RAID-beheertools.

## Disk2vhd gebruiken

1. Download Disk2vhd van Sysinternals en start het op de bronserver.
2. Kies de volumes, inclusief de systeemreservering.
3. Laat de optie voor VHDX aan staan en gebruik Volume Shadow Copy.
4. Kies een doelpad op een andere schijf of netwerkshare.

Commandoregelversie.

```text
disk2vhd * D:\export\server01.vhdx
```

## VM aanmaken op Hyper-V

```powershell
New-VM -Name "server01" -MemoryStartupBytes 4GB -Generation 1 -VHDPath "D:\Hyper-V\server01.vhdx" -SwitchName "LAN"
```

Start de VM in een apart testnetwerk, zodat hij niet met de fysieke server om het IP-adres concurreert.

## Na de conversie

- Verwijder RAID-, netwerkkaart- en fabrikantagents die hardware aanspreken.
- Installeer de integratiecomponenten of VMware Tools.
- Stel het IP-adres opnieuw in op de nieuwe virtuele netwerkkaart.
- Zet de fysieke server uit voor de VM in productie gaat.

## Vergelijking

| Hulpmiddel | Bron | Doel |
| --- | --- | --- |
| Disk2vhd | Windows, online | VHD of VHDX voor Hyper-V |
| vCenter Converter Standalone | Windows of Linux | VMware-VM of ESXi |

## Controle achteraf

- De VM start zonder blauw scherm.
- Alle volumes zijn aanwezig en gezond.
- Netwerk en DNS werken met het juiste adres.
- De fysieke server staat uit en is bewaard tot de acceptatie klaar is.

---
id: virtualisatie-virt-v2v-vmware-naar-kvm
title: VM's van VMware naar KVM converteren met virt-v2v
category: virtualisatie
subcategory: migratie
description: Beschrijft hoe virt-v2v schijven en drivers aanpast voor een KVM-omgeving.
kind: procedure
platform: Linux, KVM
difficulty: gevorderd
tech: [virt-v2v, KVM, libvirt]
tags: [virt-v2v, vmware, kvm, qcow2, virtio, migratie, libvirt, conversie]
wp: [B1-K2-W1, B1-K2-W2]
status: general
source: libguestfs virt-v2v | https://libguestfs.org/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

`virt-v2v` converteert een VM van een andere hypervisor naar KVM. Het kopieert de schijven en past de gast aan: het installeert virtio-drivers, past de bootconfiguratie aan en verwijdert VMware-specifieke onderdelen.

## Voorbereiding

- Gebruik een Linux-host met `virt-v2v` en genoeg vrije ruimte.
- Zet de bron-VM uit en maak er een back-up of snapshot van.
- Voor Windows-gasten moet het pakket met virtio-drivers (virtio-win) op de conversiehost staan.

## Invoerbronnen

| Invoer | Voorbeeld |
| --- | --- |
| Een .vmx-bestand | `-i vmx /pad/vm.vmx` |
| Een OVA | `-i ova /pad/vm.ova` |
| vCenter | `-ic vpx://...` met VM-naam |

## Commando's

Een VM uit een vmx-bestand omzetten naar lokale bestanden.

```bash
virt-v2v -i vmx /data/import/web01/web01.vmx -o local -os /var/lib/libvirt/images -of qcow2
```

Direct een libvirt-domein aanmaken.

```bash
virt-v2v -i ova /data/import/web01.ova -o libvirt -os default -of qcow2
```

Het resultaat bestaat uit schijfbestanden en een domein-XML. Voor `-o local` krijg je een `.xml`-bestand, dat je met `virsh define` kunt registreren.

```bash
virsh define /var/lib/libvirt/images/web01.xml
virsh start web01
```

## Wat virt-v2v wijzigt

- Het laadt virtio-drivers voor schijf en netwerk.
- Het past de bootloader en initramfs aan.
- Het verwijdert VMware Tools.
- Het zet de netwerkkaart om naar virtio.

## Mogelijke problemen

- Windows-VM's starten niet als virtio-drivers ontbreken.
- Netwerkinstellingen kunnen veranderen omdat de NIC-naam wijzigt.
- Schijven met een snapshotketen moeten eerst worden samengevoegd.

## Controle achteraf

- De VM start in libvirt zonder fouten.
- Netwerk, IP-adres en de applicatie werken.
- De schijf draait op virtio en niet op IDE of SATA.
- De bron-VM blijft uit en staat nog als terugvaloptie.

---
id: virtualisatie-vm-consoles-vnc-spice-serieel
title: VM-consoles: VNC, SPICE, noVNC en seriële console
category: virtualisatie
subcategory: beheer en beleid
description: Vergelijkt consoleprotocollen voor VM-toegang en wanneer je een seriële console gebruikt.
kind: reference
platform: Linux, KVM, Proxmox VE
difficulty: gemiddeld
tech: [KVM, libvirt, Proxmox VE]
tags: [console, vnc, spice, novnc, seriële console, virsh, getty, remote beheer]
wp: [B1-K1-W2, B1-K2-W1]
status: general
source: libvirt | https://libvirt.org/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Een VM heeft geen eigen scherm. De hypervisor biedt daarom een virtuele console aan. Welke je kiest, hangt af van grafische toegang, bandbreedte en toegankelijkheid zonder netwerk.

## Vergelijking

| Protocol | Type | Sterk | Zwak |
| --- | --- | --- | --- |
| VNC | grafisch | werkt overal | geen versleuteling standaard |
| SPICE | grafisch | klembord, USB, beter geluid | minder clients |
| noVNC | grafisch in browser | geen client nodig | afhankelijk van webinterface |
| Seriële console | tekst | zeer licht, werkt bij netwerkproblemen | alleen tekst |

## VNC en SPICE op libvirt

Poort van de VNC-console opvragen.

```bash
virsh vncdisplay web01
virsh domdisplay web01
```

VNC-poorten beginnen op 5900. Bind de console bij voorkeur aan `127.0.0.1` en gebruik een SSH-tunnel.

```bash
ssh -L 5901:127.0.0.1:5901 beheerder@kvmhost
```

## Seriële console

Een seriële console is handig voor headless servers. De gast moet er wel op luisteren.

```bash
sudo systemctl enable --now serial-getty@ttyS0.service
```

Voeg op de kernelregel `console=ttyS0,115200` toe als je ook bootberichten wilt zien. Verbind daarna vanaf de host.

```bash
virsh console web01
```

Verlaat de sessie met `Ctrl+]`.

## Proxmox VE

Proxmox biedt noVNC en SPICE in de webinterface. Voor een seriële console:

```bash
qm set 100 -serial0 socket
qm terminal 100
```

## Hyper-V en VMware

Hyper-V gebruikt Virtual Machine Connection (`vmconnect.exe`). VMware biedt een webconsole en een remote console via vCenter.

## Controle achteraf

- De console is alleen bereikbaar via beheerde toegang, niet openbaar.
- De seriële console toont een inlogprompt.
- Na een herstart van de VM werkt de console nog.
- Consolepoorten staan niet open op het internet.

---
id: virtualisatie-vm-pxe-netwerkboot
title: Een VM via PXE laten opstarten: virtuele NIC, firmware en bootvolgorde
category: virtualisatie
subcategory: virtuele hardware
description: Laat zien welke VM-instellingen nodig zijn om via het netwerk te installeren.
kind: procedure
platform: Hyper-V, KVM
difficulty: gemiddeld
tech: [Hyper-V, KVM, PXE]
tags: [pxe, netwerkboot, uefi, bios, bootvolgorde, nic, installatie, dhcp]
wp: [B1-K2-W1, B1-K2-W2]
status: general
source: Microsoft Hyper-V | https://learn.microsoft.com/en-us/windows-server/virtualization/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Een VM die via PXE opstart, haalt een bootimage van een server op het netwerk. Dat gebruik je voor geautomatiseerde installatie. Het werkt alleen als de virtuele hardware PXE ondersteunt en de bootvolgorde klopt.

## Voorwaarden

- Een DHCP-server die een PXE-bootbestand aanbiedt, en een TFTP- of HTTP-server.
- De VM staat op hetzelfde netwerk, of er is een DHCP-relay.
- De firmwaretype van de VM past bij het bootbestand: BIOS en UEFI vragen verschillende bestanden.

## Hyper-V

| Generatie | Firmware | NIC voor PXE |
| --- | --- | --- |
| 1 | BIOS | verouderde (legacy) netwerkadapter |
| 2 | UEFI | gewone netwerkadapter |

Generatie 1: voeg een legacy-adapter toe.

```powershell
Add-VMNetworkAdapter -VMName "lab01" -IsLegacy $true -SwitchName "LAN"
```

Generatie 2: zet de netwerkadapter als eerste bootapparaat.

```powershell
$nic = Get-VMNetworkAdapter -VMName "lab01"
Set-VMFirmware -VMName "lab01" -FirstBootDevice $nic
```

Bij Secure Boot kan een niet-ondertekende bootloader worden geweigerd. Pas de Secure Boot-instelling dan aan voor de VM of gebruik een ondertekende loader.

## KVM met libvirt

```bash
virt-install --name lab02 --memory 2048 --vcpus 2 --disk size=20 --network network=default --pxe --osinfo detect=on,require=off
```

De optie `--pxe` zorgt dat de VM via het netwerk start.

## VMware

Kies in de VM-instellingen bij Boot Options de firmware (BIOS of EFI) en zet de netwerkadapter in de bootvolgorde. Een adapter van het type E1000E is de veiligste keuze voor PXE.

## Controle achteraf

- De console toont een DHCP-aanvraag en het laden van het bootbestand.
- De VM start de installer of een menu.
- Na de installatie staat de harde schijf weer bovenaan de bootvolgorde.
- De legacy-adapter is verwijderd als hij niet meer nodig is.

---
id: virtualisatie-virtuele-firewall-vm-wan-lan
title: Een firewall als VM draaien: WAN- en LAN-netwerken scheiden op de hypervisor
category: virtualisatie
subcategory: virtuele netwerken
description: Beschrijft het netwerkontwerp en de valkuilen van een gevirtualiseerde firewall.
kind: concept
platform: Hyper-V, Proxmox VE, VMware
difficulty: gevorderd
tech: [Hyper-V, Proxmox VE, vSwitch]
tags: [firewall, wan, lan, virtuele switch, bridge, netwerkontwerp, opnsense, pfsense]
wp: [B1-K1-W2, B1-K3-W1]
status: general
source: Microsoft Hyper-V | https://learn.microsoft.com/en-us/windows-server/virtualization/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Een firewall-VM verbindt twee netwerken: een WAN naar de buitenwereld en een LAN voor de andere VM's. De hypervisor moet die twee netwerken strikt gescheiden houden. Anders loopt verkeer langs de firewall heen.

## Ontwerp

| Netwerk | Virtuele switch | Aangesloten op |
| --- | --- | --- |
| WAN | extern, gekoppeld aan fysieke NIC | uplink naar router of modem en WAN-poort van de firewall |
| LAN | intern of privé, zonder fysieke NIC | LAN-poort van de firewall en alle gast-VM's |

Gast-VM's mogen alleen op de LAN-switch zitten. De firewall is de enige VM met beide poorten.

## Hyper-V

```powershell
New-VMSwitch -Name "WAN" -NetAdapterName "Ethernet" -AllowManagementOS $false
New-VMSwitch -Name "LAN" -SwitchType Private
```

Met `-AllowManagementOS $false` gebruikt de host de WAN-switch niet zelf. Zorg dan voor een ander beheerpad.

## Proxmox VE

In `/etc/network/interfaces` maak je twee bridges.

```text
auto vmbr0
iface vmbr0 inet manual
    bridge-ports eno1
    bridge-stp off
    bridge-fd 0

auto vmbr1
iface vmbr1 inet manual
    bridge-ports none
    bridge-stp off
    bridge-fd 0
```

`vmbr0` is de WAN-bridge en `vmbr1` het interne LAN zonder fysieke poort.

## Valkuilen

- Als de firewall-VM uit staat, hebben alle andere VM's geen netwerk. Laat hem automatisch starten en eerst opstarten.
- Beheer van de hypervisor via dezelfde WAN-bridge maakt de host bereikbaar vanaf buiten. Gebruik een apart beheerinterface.
- Schakel hardware-offloading in de firewall uit als er netwerkproblemen zijn.
- Houd de back-up van de firewallconfiguratie buiten de VM.

## Controle achteraf

- Een gast-VM kan het internet alleen via de firewall bereiken.
- Een gast-VM bereikt het fysieke WAN-netwerk niet rechtstreeks.
- De firewall start automatisch na een herstart van de host.
- Het beheer van de host is niet via het WAN bereikbaar.

---
id: virtualisatie-homelab-hardware-kiezen
title: Hardware kiezen voor een virtualisatie-homelab: CPU, RAM, opslag en netwerk
category: virtualisatie
subcategory: lab en leren
description: Geeft richtlijnen voor betaalbare hardware die geschikt is voor hypervisor-oefening.
kind: reference
platform: Windows, Linux
difficulty: beginner
tech: [Hyper-V, Proxmox VE, KVM]
tags: [homelab, hardware, cpu, ram, nvme, nic, virtualisatie, iommu]
wp: [B1-K1-W1, B1-K2-W1]
status: general
source: Intel Virtualization Technology | https://www.intel.com/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Een homelab hoeft niet duur te zijn. Dit artikel geeft richtlijnen om hardware te kiezen waarmee je hypervisors zoals Hyper-V, Proxmox VE of KVM kunt oefenen.

## Richtlijnen

| Onderdeel | Minimum | Beter | Let op |
| --- | --- | --- | --- |
| CPU | 4 cores met VT-x of AMD-V | 8 cores of meer | Voor geneste virtualisatie en PCI-doorgifte ook VT-d of AMD-Vi |
| RAM | 16 GB | 32 GB of meer | RAM is meestal het eerste tekort |
| Systeemschijf | SSD | NVMe | Hypervisor niet op een USB-stick bij langdurig gebruik |
| VM-opslag | SSD | NVMe, eventueel aparte schijf | Harde schijven zijn traag voor veel VM's |
| Netwerk | 1 Gbit | 2,5 Gbit of meerdere poorten | Intel-netwerkkaarten hebben de beste driverondersteuning |

## Gebruikte hardware

Tweedehands zakelijke mini-pc's en kleine servers zijn betaalbaar, zuinig en stil. Controleer of de BIOS virtualisatie ondersteunt en of RAM uitbreidbaar is. Oudere hardware kan door een hypervisor-versie niet meer ondersteund worden. Lees de compatibiliteitslijst van de hypervisor die je wilt gebruiken.

## Virtualisatie controleren

Op Windows:

```powershell
Get-CimInstance Win32_Processor | Select-Object Name, VirtualizationFirmwareEnabled
```

Op Linux:

```bash
lscpu | grep -i virtualization
grep -E -c '(vmx|svm)' /proc/cpuinfo
```

Een waarde hoger dan 0 betekent dat de processor hardwarevirtualisatie aanbiedt. Staat het uit in de BIOS, schakel het dan daar in.

## Aandachtspunten

- Plan 2 tot 4 GB RAM per kleine VM, en meer voor een domeincontroller of database.
- Een aparte netwerkpoort voor beheer maakt latere uitbreiding eenvoudiger.
- Let op stroomverbruik en geluid als de machine permanent aanstaat.
- Maak een back-up van je VM's op een aparte schijf.

## Controle achteraf

- De BIOS meldt dat hardwarevirtualisatie aanstaat.
- De hypervisor start en maakt een testvm aan.
- Alle VM's passen in het beschikbare RAM zonder swap.
- De netwerkkaart wordt zonder extra drivers herkend.
