---
id: virtualisatie-proxmox-zfs-arc-geheugenbeheer
title: Proxmox VE ZFS ARC-geheugenbeheer configureren
category: virtualisatie
subcategory: Proxmox VE
description: Legt uit hoe de ZFS Adaptive Replacement Cache (ARC) werkt in Proxmox VE en hoe je het maximale RAM-gebruik veilig begrenst.
kind: procedure
platform: Proxmox VE 8 / Debian Linux
difficulty: gemiddeld
tech: [Proxmox VE, ZFS, Linux, systemd]
tags: [proxmox, zfs, arc, geheugenbeheer, ram, zfs_arc_max, arc_summary, oom-killer, memory, tuning, initramfs, storage]
wp: [B1-K1-W2, B1-K2-W1, P2-K1-W2]
related: [proxmox-storage-netwerk-cluster, proxmox-ve-basis-qm-pct, virtualisatie-proxmox-firewall-datacenter-vm-regels, raid-niveaus-0-1-5-6-10-vergelijking]
status: practice
errorcodes: []
source: Proxmox VE Administration Guide - ZFS on Linux | https://pve.proxmox.com/pve-docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik deze procedure wanneer een Proxmox VE-host met ZFS-opslag veel RAM verbruikt voor read-caching en je wilt voorkomen dat virtuele machines traag worden of door de Linux OOM-killer worden afgesloten.

## Werking van ZFS ARC

ZFS gebruikt de Adaptive Replacement Cache (ARC) in het werkgeheugen van de host om veelgelezen datablokken en metadata razendsnel aan te bieden. In principe geeft ZFS geheugen weer vrij zodra een VM RAM opvraagt, maar bij plotselinge pieken of strak ingedeelde hosts gaat dat vrijgeven soms te langzaam.

> [!VERIFIEER] Bij een verse installatie van Proxmox VE 8.1 of nieuwer begrenst het installatieprogramma de ZFS ARC standaard op 10 procent van het fysieke RAM met een maximum van 16 GiB via `/etc/modprobe.d/zfs.conf`. Oudere installaties of upgrades gebruiken standaard tot 50 procent van het RAM. Controleer altijd eerst de actuele waarde op jouw host.

| Parameter | Eenheid | Richtwaarde op hypervisor | Betekenis |
| :--- | :--- | :--- | :--- |
| `zfs_arc_min` | Bytes | 1 tot 2 GiB (optioneel) | Ondergrens waar ARC niet onder krimpt |
| `zfs_arc_max` | Bytes | 2 GiB basis + 1 GiB per TB opslag | Bovengrens voor totaal ARC-geheugen |
| `zfs_arc_meta_limit_percent` | Procent | 75 (standaard) | Maximaal deel van ARC voor ZFS-metadata |

## ARC-limiet permanent instellen

Bereken eerst de gewenste limiet in bytes. Voor een bovengrens van 8 GiB reken je `8 * 1024 * 1024 * 1024 = 8589934592`. Plaats de optie in `/etc/modprobe.d/zfs.conf` en werk daarna de initramfs bij zodat de kernelmodule de limiet al tijdens het opstarten overneemt.

```bash change admin
# Limiet van 8 GiB instellen voor ZFS ARC
echo "options zfs zfs_arc_max=8589934592" > /etc/modprobe.d/zfs.conf

# Initramfs bijwerken (verplicht bij ZFS-root)
update-initramfs -u -k all
```

Wil je de bovengrens direct zonder herstart verlagen op een draaiende host, pas dan tijdelijk de runtime-parameter aan via `/sys`. ZFS krimpt de cache daarna geleidelijk.

```bash change admin
# Directe aanpassing tot de volgende reboot (8 GiB)
echo 8589934592 > /sys/module/zfs/parameters/zfs_arc_max
```

## Voorbeeld

Op host `PVE-01` (`10.20.10.5`) met 64 GiB RAM en een ZFS-mirror voor de VM-schijven van `contoso.local` is de limiet ingesteld op 8 GiB. De beheerder controleert de actieve waarde en het huidige ARC-gebruik.

```bash safe
cat /sys/module/zfs/parameters/zfs_arc_max
arc_summary -s arc | head -n 14
```

```text output
8589934592
------------------------------------------------------------------------
ZFS Subsystem Report                            Wed Dec 02 10:15:12 2026
Linux 6.8.12-4-pve                              2.2.6-pve1
Machine: PVE-01 (x86_64)                        10.20.10.5

ARC status:                                                      HEALTHY
        Memory throttle count:                                         0

ARC size (current):                                    84.2 %    6.7 GiB
        Target size (adaptive):                        91.5 %    7.3 GiB
        Min size (hard limit):                          6.2 %  512.0 MiB
        Max size (high water):                           16:1    8.0 GiB
        Most Frequently Used (MFU) cache size:         68.4 %    4.6 GiB
        Most Recently Used (MRU) cache size:           31.6 %    2.1 GiB
```

## Veelvoorkomende fouten

- **`update-initramfs -u -k all` vergeten:** Zonder nieuwe initramfs laadt een Proxmox-host met ZFS-root na een reboot nog steeds de oude ARC-waarde.
- **Waarde invullen in MiB of GiB in plaats van bytes:** Een invoer zoals `zfs_arc_max=8192` wordt gelezen als 8192 bytes, wat leidt tot extreme traagheid of een terugval op de minimumwaarde.
- **ARC te laag instellen op drukke pools:** Bij minder dan 2 GiB ARC daalt de cache-hitratio sterk, waardoor schijfbewerkingen van VM's merkbaar vertragen.
- **RAM overcommitten naast een grote ARC:** Houd altijd rekening met `host-OS + zfs_arc_max + som van VM-geheugen` zodat de host nooit hoeft te swappen.

## Controle achteraf

Herstart de host tijdens een onderhoudsvenster en controleer of zowel de configuratie als de actuele ARC-grootte kloppen.

```bash safe
cat /sys/module/zfs/parameters/zfs_arc_max
free -h
arcstat 1 3
```
---
id: virtualisatie-proxmox-firewall-datacenter-vm-regels
title: Proxmox VE Firewall op datacenter-, node- en VM-niveau
category: virtualisatie
subcategory: Proxmox VE
description: Beschrijft de drielaagse firewallarchitectuur van Proxmox VE en hoe je veilig regels op datacenter-, host- en VM-niveau instelt.
kind: procedure
platform: Proxmox VE 8 / Debian Linux
difficulty: gemiddeld
tech: [Proxmox VE, pve-firewall, nftables, iptables]
tags: [proxmox, firewall, datacenter, vm-regels, security-groups, pve-firewall, netwerkbeveiliging, rules, ipset, alias, nftables, beveiliging]
wp: [B1-K1-W2, P2-K1-W1, P2-K1-W2]
related: [proxmox-ve-basis-qm-pct, proxmox-storage-netwerk-cluster, virtualisatie-proxmox-zfs-arc-geheugenbeheer, kvm-libvirt-virsh-basis]
status: practice
errorcodes: []
source: Proxmox VE Administration Guide - Firewall | https://pve.proxmox.com/pve-docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik de ingebouwde Proxmox VE Firewall om netwerkverkeer naar je hypervisors, virtuele machines en containers centraal te filteren zonder per gastbesturingssysteem aparte pakketfilters te hoeven beheren.

## Drielaagse opbouw van de firewall

De Proxmox-firewall werkt hiërarchisch op drie niveaus. Pas wanneer de firewall op Datacenter-niveau aan staat, worden de onderliggende node- en VM-regels verwerkt.

> [!VERIFIEER] Vanaf Proxmox VE 8.2 is een optionele op `nftables` gebaseerde firewall (`proxmox-firewall`) beschikbaar naast de klassieke `pve-firewall` op basis van `iptables`. Controleer per clusterversie welke daemon actief is voordat je directe kernelregels inspecteert.

| Niveau | Configuratiebestand | Scope | Belangrijkste toepassing |
| :--- | :--- | :--- | :--- |
| Datacenter | `/etc/pve/firewall/cluster.fw` | Hele cluster | Standaardbeleid, IP Sets, Aliases en Security Groups |
| Node (Host) | `/etc/pve/nodes/<node>/host.fw` | Eén PVE-host | Beheertoegang (SSH 22, Web UI 8006, clusterverkeer) |
| VM / Container | `/etc/pve/firewall/<vmid>.fw` | Eén VM of CT | Applicatiepoorten per server (bijv. HTTPS 443, RDP 3389) |

## Veilig inschakelen en regels configureren

Voeg altijd eerst beheerregels toe op datacenter- of hostniveau voordat je `enable: 1` activeert, zodat je jezelf niet buitensluit van poort `8006` en `22`. Hieronder staat een compact voorbeeld voor `/etc/pve/firewall/cluster.fw` met een IP Set voor het beheernetwerk en een herbruikbare Security Group voor webservers.

```text safe
[OPTIONS]
enable: 1
policy_in: DROP
policy_out: ACCEPT

[IPSET management]
10.20.10.0/24 # Beheernetwerk contoso.local

[RULES]
IN ACCEPT -source +management -p tcp -dport 8006 -log nolog # Proxmox Web UI
IN ACCEPT -source +management -p tcp -dport 22 -log nolog # SSH beheer

[group webservers]
IN ACCEPT -p tcp -dport 443 -log nolog # HTTPS publiek
IN ACCEPT -source +management -p tcp -dport 22 -log nolog # SSH beheer
```

Activeer daarna de firewall op de netwerkinterface van VM `101` en koppel de Security Group in `/etc/pve/firewall/101.fw`.

```bash change admin
# Firewall-vlag aanzetten op net0 van VM 101 (behoud bestaande bridge/MAC)
qm set 101 --net0 virtio=BC:24:11:AA:10:01,bridge=vmbr0,firewall=1

# Basisconfiguratie voor VM 101 aanmaken
cat << 'EOF' > /etc/pve/firewall/101.fw
[OPTIONS]
enable: 1
policy_in: DROP
policy_out: ACCEPT

[RULES]
GROUP webservers
EOF
```

## Voorbeeld

Op node `PVE-01` (`10.20.10.5`) wordt de firewallstatus gecontroleerd en bekijkt de beheerder of de gegenereerde regels voor VM `101` (`SRV-01.contoso.local`) zonder syntaxisfouten zijn gecompileerd.

```bash safe
pve-firewall status
pve-firewall compile | grep -E "tap101i0|GROUP-webservers" | head -n 6
```

```text output
Status: enabled/running
tap101i0-IN -> PVEFW-Drop
-A tap101i0-IN -j GROUP-webservers-IN
-A GROUP-webservers-IN -p tcp -m tcp --dport 443 -j ACCEPT
-A GROUP-webservers-IN -m set --match-set PVEFW-0-management-v4 src -p tcp -m tcp --dport 22 -j ACCEPT
```

## Veelvoorkomende fouten

- **Firewall op VM-niveau aanzetten maar NIC-vlag vergeten:** Zonder `firewall=1` op de virtuele netwerkkaart (`net0`) worden regels in `/etc/pve/firewall/101.fw` volledig genegeerd.
- **Jezelf buitensluiten bij activering:** Standaard blokkeert `policy_in: DROP` al het verkeer dat niet expliciet is toegestaan; het eigen clusternetwerk blijft vaak bereikbaar, maar externe beheer-VLAN's niet zonder expliciete regel.
- **Verkeerde richting (`IN` versus `OUT`) kiezen:** Vanuit een VM gezien is inkomend verkeer naar de VM `IN` en verkeer dat de VM verlaat `OUT`.
- **Dubbele firewalling vergeten te testen:** Een toegestane poort in Proxmox blijft alsnog geblokkeerd als `ufw`, `firewalld` of Windows Defender Firewall binnen het gast-OS de poort dichthoudt.

## Controle achteraf

Controleer dat de daemon foutloos draait, test de beheerverbinding vanaf een beheerstation in `10.20.10.0/24` en verifieer dat een niet-toegestane poort op `SRV-01` daadwerkelijk wordt geblokkeerd.

```bash safe
pve-firewall status
systemctl status pve-firewall --no-pager
```
---
id: virtualisatie-hyperv-generation-1-vs-generation-2
title: Hyper-V Generation 1 versus Generation 2 virtuele machines
category: virtualisatie
subcategory: Hyper-V
description: Vergelijkt Hyper-V Generation 1 en Generation 2 VM's op architectuur, beveiliging en ondersteuning zodat je de juiste keuze maakt.
kind: reference
platform: Windows Server 2022/2025
difficulty: beginner
tech: [Hyper-V, Windows Server, UEFI, PowerShell]
tags: [hyper-v, generation-1, generation-2, uefi, bios, secure-boot, vhdx, scsi, pxe, virtualisatie, vm-keuze, powershell]
wp: [B1-K1-W1, B1-K1-W2, P2-K1-W1]
related: [hyperv-vm-aanmaken-powershell, hyperv-virtual-switches, virtualisatie-hyperv-shielded-vms-vtpm, vsphere-concepten-esxi-vcenter]
status: general
errorcodes: []
source: Microsoft Learn - Should I create a generation 1 or 2 virtual machine in Hyper-V | https://learn.microsoft.com/en-us/windows-server/virtualization/hyper-v/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit referentieoverzicht wanneer je een nieuwe virtuele machine aanmaakt op Hyper-V en moet kiezen tussen Generation 1 en Generation 2. Omdat de generatie na het aanmaken niet direct kan worden omgezet, is een juiste keuze vooraf cruciaal.

## Vergelijking Generation 1 en Generation 2

Generation 2 is de standaardkeuze voor moderne 64-bits Windows- en Linux-systemen. Generation 2 verwijdert verouderde geëmuleerde hardware zoals IDE-controllers en Legacy Network Adapters, wat zorgt voor snellere opstarttijden en betere beveiliging. Generation 1 gebruik je alleen nog voor 32-bits besturingssystemen of oudere gastsystemen zonder UEFI-ondersteuning.

> [!VERIFIEER] Voor Linux-distributies op Generation 2 met Secure Boot moet je de Secure Boot-template wijzigen naar `MicrosoftUEFICertificateAuthority` (in plaats van `MicrosoftWindows`). In Windows Server 2025 is Generation 2 bovendien de standaardkeuze in nieuwe wizards.

| Kenmerk | Generation 1 | Generation 2 |
| :--- | :--- | :--- |
| Firmware | Legacy BIOS | UEFI 2.3.1 |
| Secure Boot | Niet ondersteund | Ondersteund (Windows en Linux) |
| Virtuele TPM (vTPM) / Shielded VM | Niet ondersteund | Ondersteund |
| Opstartcontroller | IDE (verplicht voor boot) | SCSI (VHDX en virtuele DVD) |
| Schijfformaat | VHD en VHDX | Alleen VHDX |
| PXE-boot | Alleen via Legacy Network Adapter | Via standaard synthetische NIC |
| Gast-OS architectuur | 32-bits en 64-bits | Alleen 64-bits met UEFI |
| Online vergroten/verkleinen bootschijf | Niet ondersteund (IDE) | Ondersteund (SCSI) |

## Generation 2 VM aanmaken en firmware instellen

Met PowerShell kies je expliciet `-Generation 2` en stel je direct de juiste Secure Boot-template in.

```powershell change admin
# Generation 2 VM aanmaken voor een moderne 64-bits server
New-VM -Name "SRV-01" `
    -Generation 2 `
    -MemoryStartupBytes 4GB `
    -NewVHDPath "D:\Hyper-V\VHD\SRV-01.vhdx" `
    -NewVHDSizeBytes 60GB `
    -SwitchName "vSwitch-LAN"

# Secure Boot inschakelen voor Windows Server (gebruik MicrosoftUEFICertificateAuthority voor Linux)
Set-VMFirmware -VMName "SRV-01" -EnableSecureBoot On -SecureBootTemplate "MicrosoftWindows"
```

## Voorbeeld

Op Hyper-V-host `HV-01.contoso.local` (`10.20.10.5`) controleert de beheerder welke generatie en Secure Boot-instellingen actief zijn voor twee VM's.

```powershell safe
Get-VM | Select-Object Name, Generation, State
Get-VMFirmware -VMName "SRV-01" | Select-Object VMName, SecureBoot, SecureBootTemplate
```

```text output
Name       Generation State
----       ---------- -----
SRV-01              2 Running
SRV-LEGACY          1 Running

VMName SecureBoot SecureBootTemplate
------ ---------- ------------------
SRV-01 On         MicrosoftWindows
```

## Veelvoorkomende fouten

- **Verwachten dat je Generation 1 kunt upgraden naar Generation 2:** Hyper-V biedt geen in-place conversie. Je moet een nieuwe Generation 2 VM maken en het besturingssysteem migreren of de schijf omzetten van MBR naar GPT (`mbr2gpt`).
- **Verkeerde Secure Boot-template bij Linux:** Laat je bij Ubuntu of Debian de template op `MicrosoftWindows` staan, dan weigert de VM op te starten met een UEFI-beveiligingsfout.
- **Een oud `.vhd`-bestand willen koppelen aan Generation 2:** Generation 2 accepteert uitsluitend `.vhdx`; converteer een oud schijfbestand eerst met `Convert-VHD`.
- **Legacy Network Adapter zoeken in Generation 2:** Deze bestaat niet meer omdat de standaard netwerkkaart direct PXE-boot ondersteunt.

## Controle achteraf

Controleer na het aanmaken de generatie, schijfcontroller (SCSI) en opstartvolgorde van de VM.

```powershell safe
Get-VM -Name "SRV-01" | Format-List Name, Generation, Version
Get-VMHardDiskDrive -VMName "SRV-01" | Select-Object ControllerType, ControllerNumber, Path
Get-VMFirmware -VMName "SRV-01" | Select-Object -ExpandProperty BootOrder
```
---
id: virtualisatie-hyperv-shielded-vms-vtpm
title: Hyper-V Shielded VMs en virtuele TPM (vTPM) configureren
category: virtualisatie
subcategory: Hyper-V
description: Legt uit hoe vTPM, Encryption-Supported VMs en Shielded VMs werken in Hyper-V en hoe je vTPM veilig activeert.
kind: concept
platform: Windows Server 2022/2025
difficulty: gevorderd
tech: [Hyper-V, vTPM, BitLocker, Host Guardian Service, PowerShell]
tags: [hyper-v, shielded-vm, vtpm, tpm, bitlocker, hgs, host-guardian-service, security, versleuteling, secure-boot, generation-2, powershell]
wp: [B1-K1-W2, P2-K1-W1, P2-K1-W2]
related: [virtualisatie-hyperv-generation-1-vs-generation-2, hyperv-vm-aanmaken-powershell, hyperv-virtual-switches, virtualisatie-proxmox-firewall-datacenter-vm-regels]
status: general
errorcodes: []
source: Microsoft Learn - Guarded fabric and shielded VMs | https://learn.microsoft.com/en-us/windows-server/security/guarded-fabric-shielded-vm/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik dit concept- en configuratieartikel wanneer je gevoelige workloads in Hyper-V wilt beschermen met schijfversleuteling (BitLocker) via een virtuele TPM, of zelfs wilt afschermen tegen gecompromitteerde fabric- en hypervisorbeheerders met Shielded VMs.

## Drie beveiligingsniveaus in Hyper-V

Een virtuele TPM (vTPM) is een gesimuleerde TPM 2.0-chip voor Generation 2 VM's. Daarmee kun je in het gastbesturingssysteem functies zoals BitLocker, Credential Guard en Windows 11 gebruiken. Wil je naast gastversleuteling ook de hypervisorbeheerder uitsluiten van VM-console en geheugendumps, dan bouw je een Guarded Fabric met een Host Guardian Service (HGS) voor Shielded VMs.

> [!VERIFIEER] Volledige Shielded VMs met een Host Guardian Service vereisen Windows Server Datacenter-licenties voor de guarded hosts. Controleer voor nieuwe architecturen op Windows Server 2025 ook de actuele Microsoft-ondersteuningsstatus van HGS en moderne alternatieven zoals confidential VMs.

| Kenmerk | Generation 2 met lokale vTPM | Encryption-Supported VM | Shielded VM |
| :--- | :--- | :--- | :--- |
| Vereiste infrastructuur | Standalone Hyper-V host | HGS (Guarded Fabric) | HGS (Guarded Fabric) |
| BitLocker in gast-OS | Ja | Ja | Ja (verplicht) |
| Versleuteling VM-status en live migratie | Optioneel | Ja | Ja (verplicht) |
| Toegang via VMConnect / PowerShell Direct | Toegestaan | Toegestaan | Geblokkeerd |
| Bescherming tegen fabric-beheerder | Nee | Beperkt | Ja |

## Lokale Key Protector en vTPM activeren

Voor een standalone host (zonder HGS) koppel je een lokale Key Protector aan de uitgeschakelde Generation 2 VM en schakel je daarna de vTPM en statusversleuteling in.

```powershell change admin
# Controleer dat de VM uit staat en Secure Boot aan staat
Set-VMFirmware -VMName "SRV-01" -EnableSecureBoot On

# Lokale Key Protector genereren en koppelen
Set-VMKeyProtector -VMName "SRV-01" -NewLocalKeyProtector

# Virtuele TPM activeren op de VM
Enable-VMTPM -VMName "SRV-01"

# Optioneel: ook opgeslagen status en live migratieverkeer versleutelen
Set-VMSecurityPolicy -VMName "SRV-01" -Shielded $false -EncryptStateAndVmMigrationTraffic $true
```

## Voorbeeld

Op host `HV-01.contoso.local` (`10.20.10.5`) is de vTPM ingeschakeld voor domeincontroller `SRV-01`. De beheerder controleert de beveiligingseigenschappen op de host en bevestigt dat TPM actief is.

```powershell safe
Get-VMSecurity -VMName "SRV-01" | Format-List TpmEnabled, EncryptStateAndVmMigrationTraffic, Shielded, BindToHostTpm
```

```text output
TpmEnabled                        : True
EncryptStateAndVmMigrationTraffic : True
Shielded                          : False
BindToHostTpm                     : False
```

## Veelvoorkomende fouten

- **vTPM proberen aan te zetten op een Generation 1 VM:** Een virtuele TPM vereist verplicht Generation 2 met UEFI en ingeschakelde Secure Boot.
- **Lokale Key Protector-certificaten niet back-uppen:** Bij gebruik van `NewLocalKeyProtector` staan de sleutelcertificaten in de lokale certificaatopslag van `HV-01` (`Cert:\LocalMachine\Shielded VM Local Certificates`). Zonder export en import op een tweede host start de VM na migratie niet meer op.
- **Consoletoegang verwachten bij een Shielded VM:** Op een volledig Shielded VM werken VMConnect, PowerShell Direct en foutopsporing bewust niet; beheer verloopt uitsluitend via het netwerk (zoals RDP, WinRM of SSH).
- **Host-isolatie vergeten bij HGS:** De Host Guardian Service moet op aparte fysieke servers draaien buiten het reguliere beheerdomein van de Hyper-V-hosts.

## Controle achteraf

Start `SRV-01` op en verifieer zowel op de Hyper-V-host als binnen het gastbesturingssysteem dat de virtuele TPM 2.0 gereed is voor BitLocker.

```powershell safe
# Op de Hyper-V-host
Get-VMSecurity -VMName "SRV-01"

# Binnen het Windows-gastbesturingssysteem
Get-Tpm | Select-Object TpmPresent, TpmReady, TpmEnabled
```
---
id: virtualisatie-docker-healthcheck-restart-policies
title: Docker Healthchecks en Restart Policies configureren
category: virtualisatie
subcategory: Docker & Containers
description: Legt uit hoe je met Docker restart policies en HEALTHCHECK-controles de beschikbaarheid en zelfherstellend vermogen van containers verbetert.
kind: procedure
platform: Docker Engine / Linux
difficulty: gemiddeld
tech: [Docker, Docker Compose, Dockerfile, Linux]
tags: [docker, healthcheck, restart-policy, compose, dockerfile, containers, beschikbaarheid, monitoring, unhealthy, unless-stopped, always, troubleshooting]
wp: [B1-K1-W2, B1-K2-W2, P2-K1-W2]
related: [docker-netwerken-volumes-persistentie, kubernetes-basisbegrippen-pods-services, proxmox-ve-basis-qm-pct, virtualisatie-proxmox-firewall-datacenter-vm-regels]
status: practice
errorcodes: []
source: Docker Docs - Start containers automatically | https://docs.docker.com/engine/containers/start-containers-automatically/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Gebruik restart policies en `HEALTHCHECK`-definities om ervoor te zorgen dat containers automatisch herstellen na een crash of host-reboot, en dat Docker actief detecteert wanneer een applicatie binnen een draaiende container vastloopt.

## Verschil tussen Restart Policy en Healthcheck

Een **restart policy** kijkt uitsluitend naar het stoppen van het hoofdproces (PID 1) in de container en de bijbehorende exitcode. Een **healthcheck** voert periodiek een testcommando uit in de container om te controleren of de dienst zelf (bijvoorbeeld een HTTP-endpoint of databasepoort) echt reageert.

> [!VERIFIEER] Standalone Docker Engine en Docker Compose herstarten een container met de status `unhealthy` niet automatisch; hiervoor heb je een orchestrator zoals Docker Swarm of Kubernetes nodig (of een externe watchdog). De Compose-optie `start_interval` vereist bovendien Docker Engine 25.0+ en een actuele Compose-versie.

| Restart Policy | Gedrag bij crash (exit ongelijk 0) | Gedrag bij handmatige `docker stop` | Gedrag na reboot van Docker-host |
| :--- | :--- | :--- | :--- |
| `no` (standaard) | Herstart niet | Herstart niet | Start niet |
| `on-failure:5` | Herstart maximaal 5 keer | Herstart niet | Alleen als gestopt met foutcode |
| `always` | Herstart altijd | Herstart niet tot daemon-restart | Start altijd (ook als eerder gestopt) |
| `unless-stopped` | Herstart altijd | Herstart niet | Start alleen als niet handmatig gestopt |

## Configuratie in Dockerfile en Docker Compose

Neem een basiscontrole op in je `Dockerfile` of definieer zowel `restart` als `healthcheck` centraal in `compose.yaml`. Met `depends_on` en `condition: service_healthy` wacht een webapplicatie netjes tot de database echt bereikbaar is.

```dockerfile change
FROM nginx:1.27-alpine
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1/health || exit 1
```

```yaml change
services:
  db:
    image: postgres:16-alpine
    restart: unless-stopped
    environment:
      POSTGRES_PASSWORD: change-me-in-env
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres"]
      interval: 15s
      timeout: 5s
      retries: 5
      start_period: 20s

  webapp:
    image: registry.contoso.local/portal:1.4
    restart: unless-stopped
    ports:
      - "8080:80"
    depends_on:
      db:
        condition: service_healthy
```

## Voorbeeld

Op Docker-host `SRV-01` (`10.20.10.5`) zijn de containers gestart met `docker compose up -d`. De beheerder bekijkt de gezondheidstatus en de laatste healthcheck-log van de databasecontainer.

```bash safe
docker ps --format "table {{.Names}}\t{{.Status}}"
docker inspect --format '{{json .State.Health}}' app-db-1
```

```text output
NAMES          STATUS
app-webapp-1   Up 4 minutes (healthy)
app-db-1       Up 5 minutes (healthy)
{"Status":"healthy","FailingStreak":0,"Log":[{"Start":"2026-12-02T10:20:01Z","End":"2026-12-02T10:20:01Z","ExitCode":0,"Output":"/var/run/postgresql:5432 - accepting connections\n"}]}
```

## Veelvoorkomende fouten

- **Denken dat `unhealthy` automatisch een herstart triggert:** Op een losse Docker-host verandert alleen de status naar `unhealthy`; het proces blijft draaien tot je zelf ingrijpt of een orchestrator gebruikt.
- **Ontbrekende testtools in minimale images:** In `alpine`- of `distroless`-images is `curl` vaak niet geïnstalleerd, waardoor elke healthcheck faalt met exitcode `127`. Gebruik een aanwezig hulpmiddel zoals `wget`, `pg_isready` of een ingebouwde binary.
- **Te korte `start_period` bij trage applicaties:** Java- of databasecontainers die 30 seconden opstarttijd nodig hebben worden voortijdig als `unhealthy` gemarkeerd als `start_period` te krap staat.
- **`restart: always` op eenmalige taken zetten:** Een migratie- of backupcontainer die normaal stopt met exitcode `0` blijft bij `always` oneindig herstarten; gebruik daar `no` of `on-failure`.

## Controle achteraf

Verifieer na uitrol zowel de ingestelde restart policy als de live healthcheck-status van elke container.

```bash safe
docker inspect --format '{{.Name}} | restart={{.HostConfig.RestartPolicy.Name}} | health={{if .State.Health}}{{.State.Health.Status}}{{else}}none{{end}}' app-db-1 app-webapp-1
```
