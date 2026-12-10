---
id: linux-diagnosepad-disk-full
title: Linux diagnosepad: schijf vol (No space left on device)
category: linux
subcategory: Troubleshooting
description: Stapsgewijs diagnosepad voor een volle Linux-schijf of partitie: onderscheid tussen blokruimte, inodes en verwijderde open bestanden, veilig opruimen en uitbreiden.
kind: troubleshooting
platform: Linux (Ubuntu/Debian/RHEL)
difficulty: gemiddeld
tech: [Linux, Bash, systemd, LVM]
tags: [disk full, schijf vol, no space left on device, df, du, inodes, lsof, deleted files, journalctl, vacuum, logrotate, var log, tmp, ncdu, troubleshooting, opslag vol, linux schijfruimte]
wp: [B1-K2-W1, B1-K3-W1, B1-K3-W2]
related: [linux-schijfbeheer-lsblk-df-du, linux-lvm-uitbreiden-lvextend-resize2fs, linux-systemctl-journalctl, linux-troubleshooting-logs, linux-mount-fstab, linux-zoeken-find-grep]
status: official
errorcodes: [ENOSPC, "No space left on device"]
source: GNU Coreutils - df and du | https://www.gnu.org/software/coreutils/manual/ | official | niet live gecontroleerd (2026-12)
source: Linux man-pages - lsof & journalctl | https://man7.org/linux/man-pages/ | official | niet live gecontroleerd (2026-12)
---
## Doel

Een Linux-server die meldt dat er geen schijfruimte meer is (`No space left on device` of foutcode `ENOSPC`) stopt vaak met loggen, kan geen databases meer schrijven en weigert soms zelfs nieuwe SSH- of web-sessies. Met dit diagnosepad achterhaal je gestructureerd of het probleem wordt veroorzaakt door echte dataruimte, uitgeputte inodes of verwijderde bestanden die nog door een proces worden vastgehouden, en los je het veilig op zonder blind bestanden te wissen.

## Symptomen

- Applicaties of services crashen met `No space left on device` of kunnen geen lock- of PID-bestand aanmaken.
- `apt`, `dnf` of database-transacties mislukken bij het wegschrijven naar `/var` of `/tmp`.
- Tab-completion in Bash of het opslaan van bestanden in `nano`/`vim` werkt niet meer.
- Het systeem geeft ruimteproblemen aan terwijl `df -h` nog vrije gigabytes lijkt te tonen (duidt vaak op volle inodes of gereserveerde root-ruimte).

## Stapsgewijs diagnosepad

### Stap 1: Controleer welk bestandssysteem vol is (ruimte en inodes)

Bekijk eerst zowel de schijfruimte (blokken) als het aantal gebruikte inodes (bestandsaantallen).

```bash safe
df -hT
df -i
```

**Beslismoment:**
- Staat `Use%` bij `df -hT` op `100%` (of `95%+` voor niet-root gebruikers, omdat ext4 standaard 5% reserveert voor `root`)? Ga naar **Stap 2**.
- Staat `Use%` bij `df -hT` ruim onder de 100%, maar staat `IUse%` bij `df -i` op `100%`? Dan zijn de **inodes** op (extreem veel kleine bestanden, zoals mailqueues, sessiebestanden of cache). Ga naar **Stap 4**.
- Lijken beide niet vol, controleer dan of het bestandssysteem alleen-lezen (`ro`) is gemount door een schijffout via `mount | grep ' ro,'` of `dmesg | tail -n 30`.

### Stap 2: Vind de grootste mappen en bestanden op het volle volume

Gebruik `-x` (`--one-file-system`) zodat `du` niet in andere mountpoints zoals `/proc`, `/sys` of externe schijven duikt.

```bash safe admin
sudo du -xhd 1 /var | sort -h
```

Vervang `/var` door het volle mountpoint uit stap 1 (bijvoorbeeld `/`, `/home` of `/srv`). Daal daarna stap voor stap dieper af in de grootste map, of zoek direct naar de grootste losse bestanden (bijvoorbeeld groter dan 100 MB):

```bash safe admin
sudo find /var -xdev -type f -size +100M -exec ls -lh {} + 2>/dev/null | sort -k5 -h
```

**Beslismoment:**
- Komt het totaal van `du -xhd 1` ongeveer overeen met het gebruikte volume in `df -h`? Dan heb je echte grote bestanden gevonden (vaak logs, back-ups, container-images of dumps). Ga naar **Stap 5**.
- Is het totaal van `du` veel **lager** dan wat `df -h` als gebruikt meldt (bijvoorbeeld tientallen GB verschil)? Dan houden draaiende processen waarschijnlijk al verwijderde bestanden vast, of er zitten bestanden verstopt onder een mountpoint. Ga naar **Stap 3**.

### Stap 3: Controleer verwijderde maar nog open bestanden

In Linux komt schijfruimte van een verwijderd bestand pas vrij zodra het laatste proces dat het bestand open heeft, het bestand sluit of herstart.

```bash safe admin
sudo lsof +L1
```

Of gefilterd op alleen verwijderde bestanden:

```bash safe admin
sudo lsof | grep -i deleted
```

**Beslismoment:**
- Zie je grote bestanden (kolom `SIZE/OFF`) met `(deleted)` bij een service zoals `nginx`, `apache2`, `rsyslogd` of `mysqld`? Herstart of herlaad die specifieke dienst (bijv. `sudo systemctl reload nginx` of `sudo systemctl restart rsyslog`) zodat de file descriptor wordt gesloten en de ruimte direct vrijkomt.
- Zie je niets verdachts in `lsof`, maar wijkt `df` nog steeds sterk af van `du`? Controleer of er bestanden onder een actief mountpoint liggen (bijv. eerder weggeschreven naar `/mnt/backup` toen de schijf niet was aangekoppeld).

### Stap 4: Inodes opsporen (veel kleine bestanden)

Als `df -i` 100% aangeeft, zoek je welke map de meeste bestanden bevat:

```bash safe admin
sudo find /var -xdev -printf '%h\n' | sort | uniq -c | sort -nr | head -n 15
```

Veelvoorkomende boosdoeners zijn `/var/spool/postfix/maildrop`, `/var/lib/php/sessions`, `/tmp` of applicatiecache-mappen. Los eerst de oorzaak op (bijv. een haperende cronjob die elke minuut mail stuurt) voordat je de bestanden opruimt.

### Stap 5: Veilig ruimte vrijmaken

Ruim altijd gericht en veilig op. Verwijder nooit zomaar actieve databasebestanden of logbestanden met `rm` zonder de dienst te kennen.

**Systemd-journal beperken:**

```bash safe admin
journalctl --disk-usage
```

```bash change admin
sudo journalctl --vacuum-size=200M
```

**Pakketcache van APT opruimen (Debian/Ubuntu):**

```bash change admin
sudo apt clean
sudo apt autoremove --purge
```

**Een enorm actief logbestand leegmaken zonder het bestand zelf te verwijderen** (zodat het proces blijft loggen en de ruimte direct vrijkomt):

```bash change admin
sudo truncate -s 0 /var/log/app-fout.log
```

> [!WAARSCHUWING] Gebruik `rm -rf` alleen als je het exacte pad en doel zeker weet. Bij een actief logbestand leidt `rm` er bovendien toe dat de schijfruimte pas vrijkomt na een herstart van de dienst; gebruik daarom liever `truncate -s 0` of `logrotate`.

### Stap 6: Oorzaak wegnemen of volume uitbreiden

Opruimen is vaak symptoombestrijding. Bepaal waarom de schijf vol liep:
- **Logs groeien ongecontroleerd:** Controleer `/etc/logrotate.conf` en `/etc/logrotate.d/`, en stel in `/etc/systemd/journald.conf` een limiet in zoals `SystemMaxUse=500M`.
- **Legitieme datagroei:** Breid de virtuele schijf en het LVM-volume uit (zie het artikel over `lvextend` en `resize2fs`).
- **Docker/containers:** Controleer gebruikte ruimte met `docker system df` en ruim ongebruikte images of build-cache op.

## Voorbeelduitvoer

Voorbeeld van `df -hT` en `lsof +L1` op een testserver `srv-web01`:

```text output
Filesystem                  Type  Size  Used Avail Use% Mounted on
/dev/mapper/vg0-lv_root     ext4   30G   29G     0 100% /
/dev/sda2                   ext4  976M  210M  699M  24% /boot
tmpfs                       tmpfs 1.9G     0  1.9G   0% /dev/shm
```

```text output
COMMAND   PID     USER   FD   TYPE DEVICE    SIZE/OFF NLINK   NODE NAME
nginx    1422 www-data    5w   REG  253,0 14829104128     0 786435 /var/log/nginx/access.log (deleted)
```

In dit voorbeeld houdt proces `nginx` (PID 1422) een reeds verwijderd bestand van bijna 14 GB vast. Een `sudo systemctl reload nginx` of `restart` geeft die ruimte direct vrij.

## Veelvoorkomende fouten

- **`rm` uitvoeren op een open logbestand en denken dat het niet hielp:** `df -h` blijft 100% tonen tot het proces de file descriptor sluit. Gebruik `lsof +L1` om dit te herkennen.
- **Alleen naar `df -h` kijken en `df -i` vergeten:** Bij een volle inodetabel staat er nog voldoende GB vrij, maar kan geen enkel nieuw bestand worden aangemaakt.
- **Gereserveerde root-ruimte over het hoofd zien:** Op ext4 ziet een gewone gebruiker `Avail: 0` bij `95%` gebruik, terwijl `root` nog wel kan schrijven.
- **`du` draaien op `/` zonder `-x`:** Dan telt `du` virtuele bestandssystemen (`/proc`) of aparte datapartities mee, waardoor je de verkeerde map verdenkt.

## Controle achteraf

1. Controleer opnieuw `df -hT` en `df -i`: zowel `Use%` als `IUse%` moeten ruim onder de 85% liggen.
2. Controleer of eerder gestopte of falende services weer draaien met `systemctl --failed` en `systemctl status <dienst>`.
3. Controleer de laatste logregels via `journalctl -p err -n 20` om te bevestigen dat er geen nieuwe `No space left on device`-meldingen meer binnenkomen.
4. Stel monitoring of een waarschuwingsdrempel in (bijv. alarm bij 80% en kritiek bij 90%) zodat het probleem voortijdig wordt gesignaleerd.

***

---
id: ha-dr-p2v-v2v-concept
title: High Availability (HA), Disaster Recovery (DR), P2V en V2V uitgelegd
category: virtualisatie
subcategory: Concepten en continuiteit
description: Overzicht van de begrippen High Availability (HA), Disaster Recovery (DR), RPO, RTO, Fault Tolerance en servermigraties via P2V en V2V.
kind: concept
platform: Platformonafhankelijk (Hyper-V, VMware, Proxmox)
difficulty: gemiddeld
tech: [Virtualisatie, Hyper-V, VMware vSphere, Proxmox VE]
tags: [high availability, ha, disaster recovery, dr, continuiteit, failover, cluster, rpo, rto, p2v, v2v, migratie, physical to virtual, virtual to virtual, fault tolerance, active-active, active-passive, beschikbaarheid, uptime]
wp: [P2-K1-W1, P2-K1-W2, B1-K3-W1]
related: [backup-herstelprocedure, vsphere-concepten-esxi-vcenter, capaciteitsplanning, migratieplan-opstellen, iscsi-nas-san-concepten, database-replicatie-ha-concept]
status: general
errorcodes: []
source: Microsoft Learn - Failover Clustering Overview | https://learn.microsoft.com/en-us/windows-server/failover-clustering/failover-clustering-overview | official | niet live gecontroleerd (2026-12)
source: Broadcom / VMware vSphere Documentation | https://docs.vmware.com/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Bij het ontwerpen en beheren van een virtualisatieomgeving kom je vier kernbegrippen steeds opnieuw tegen: **High Availability (HA)**, **Disaster Recovery (DR)**, **P2V** en **V2V**. Dit artikel legt helder uit wat het verschil is tussen deze concepten, welke eisen ze stellen aan infrastructuur en wanneer je welke oplossing kiest.

## High Availability (HA) versus Disaster Recovery (DR)

HA en DR worden vaak door elkaar gehaald, maar lossen een ander probleem op.

- **High Availability (HA)** voorkomt of minimaliseert uitval binnen een locatie (bijvoorbeeld als één fysieke hypervisor-host of netwerkkaart uitvalt). Het doel is zo hoog mogelijke beschikbaarheid door redundantie en automatische **failover**.
- **Disaster Recovery (DR)** zorgt ervoor dat een organisatie kan herstellen na een grote ramp waarbij een volledige serverruimte, datacenter of alle data op locatie verloren gaat (brand, overstroming, ransomware). DR draait om uitwijk naar een andere locatie en herstel vanuit back-ups of gerepliceerde data.

| Kenmerk | High Availability (HA) | Disaster Recovery (DR) |
| --- | --- | --- |
| Doel | Uitval van één component opvangen | Herstellen na uitval van een hele site of ramp |
| Scope | Meestal binnen één datacenter of cluster | Tussen twee geografisch gescheiden locaties (of cloud) |
| Omschakeling | Automatisch (seconden tot enkele minuten) | Vaak handmatig of georkestreerd (minuten tot uren) |
| Vereisten | Cluster, gedeelde opslag (SAN/NAS/vSAN/Ceph), redundante voeding en netwerk | Off-site back-ups, replicatie, uitwijkplan (DRP), periodieke hersteltests |
| Beschermt tegen ransomware? | Nee (versleuteling wordt direct op het gedeelde volume weggeschreven) | Ja, mits er offline/immutable back-ups zijn |

> [!LET OP] High Availability is **geen back-up**. Als iemand per ongeluk een database verwijdert of ransomware bestanden versleutelt, gebeurt dat in een HA-cluster direct en probleemloos op alle actieve nodes.

### Beschikbaarheid en de "negens"

Beschikbaarheid wordt vaak uitgedrukt in percentages per jaar:

| Beschikbaarheid | Maximale downtime per jaar (circa) |
| --- | --- |
| 99% ("two nines") | 3 dagen en 15 uur |
| 99,9% ("three nines") | 8 uur en 45 minuten |
| 99,99% ("four nines") | 52 minuten |
| 99,999% ("five nines") | 5 minuten en 15 seconden |

### Belangrijke HA- en DR-termen

- **Single Point of Failure (SPOF):** Een enkel onderdeel waarvan uitval de hele dienst platlegt (bijv. één switch, één voeding of één gedeelde NAS zonder redundantie).
- **Active-Passive (failover):** Eén node verwerkt het verkeer; de tweede neemt over zodra de eerste uitvalt.
- **Active-Active (load balancing):** Meerdere nodes verwerken tegelijkertijd verkeer; valt er één uit, dan vangen de overige de belasting op.
- **Fault Tolerance (FT):** Twee kopieën van een VM draaien synchroon op twee hosts. Bij uitval van één host is er vrijwel nul seconden onderbreking (hoge kosten in CPU en netwerkbandbreedte).
- **RPO (Recovery Point Objective):** Maximaal aanvaardbaar dataverlies uitgedrukt in tijd (bijv. RPO = 15 minuten betekent dat je hooguit 15 minuten aan wijzigingen mag verliezen).
- **RTO (Recovery Time Objective):** Maximale tijd waarbinnen de dienst weer moet werken na een incident.
- **Warm, Cold en Hot site:**
  - *Cold site:* Lege ruimte of basisinfrastructuur; hardware en back-ups moeten nog worden opgebouwd (lage kosten, hoge RTO).
  - *Warm site:* Hardware staat klaar en data wordt periodiek gerepliceerd (gemiddelde kosten en RTO).
  - *Hot site:* Volledige kopie draait live mee en kan bijna direct overnemen (hoge kosten, zeer lage RTO/RPO).

## P2V en V2V: migratievormen

Wanneer je servers wilt moderniseren, consolideren of overstappen naar een andere hypervisor, gebruik je **P2V** of **V2V**.

### P2V (Physical to Virtual)

Bij een **P2V-migratie** zet je een bestaande fysieke server (inclusief besturingssysteem, applicaties en data) om naar een virtuele machine op een hypervisor zoals Hyper-V, VMware ESXi of Proxmox VE.

- **Wanneer gebruiken:** Verouderde fysieke hardware uitfaseren terwijl een legacy-applicatie moeilijk opnieuw te installeren is.
- **Voorbeelden van tools:** Sysinternals `Disk2vhd` (voor Hyper-V), Clonezilla, of conversietools van de hypervisor- of back-upleverancier.
- **Aandachtspunten:**
  - Verwijder na migratie oude hardware-specifieke drivers en beheertools (zoals fysieke RAID-agents) en installeer de integratietools van de hypervisor (VMware Tools, Hyper-V Integration Services of `qemu-guest-agent`).
  - Controleer Windows-licenties (OEM-licenties zijn gebonden aan fysieke hardware en mogen niet zomaar naar een VM worden verplaatst).
  - Overweeg altijd of een **schone installatie** (herbouwen van de server en alleen data migreren) beter is dan P2V: bij P2V neem je ook oude vervuiling en configuratiefouten mee.

### V2V (Virtual to Virtual)

Bij een **V2V-migratie** verplaats en converteer je een bestaande virtuele machine van het ene virtualisatieplatform naar het andere (bijvoorbeeld van VMware ESXi naar Proxmox VE of Hyper-V, of omgekeerd).

| Bronplatform | Typisch schijfformaat | Doelplatform | Typisch schijfformaat |
| --- | --- | --- | --- |
| VMware ESXi / Workstation | `.vmdk` | Hyper-V | `.vhdx` |
| VMware ESXi | `.vmdk` | Proxmox VE (KVM) | `.qcow2` of raw (LVM/ZFS) |
| Hyper-V | `.vhdx` | Proxmox VE (KVM) | `.qcow2` of raw |
| Universele uitwisseling | `.ova` / `.ovf` | Meerdere hypervisors | Geïmporteerd naar doelformaat |

### Globale stappen bij een P2V- of V2V-migratie

1. **Inventarisatie:** Documenteer CPU, RAM, schijfindeling (BIOS/UEFI, MBR/GPT), IP-configuratie, services en afhankelijkheden.
2. **Voorbereiding:** Maak een volledige back-up, verwijder oude snapshots en verwijder (bij V2V) zo mogelijk specifieke gasttools of bereid de nieuwe drivers voor (zoals VirtIO-drivers voor Windows op Proxmox/KVM).
3. **Conversie en import:** Converteer de virtuele schijf (bijv. met `qemu-img convert`, `qm importdisk`, of een migratietool) of gebruik een export/import via OVF/OVA.
4. **Boot- en netwerkcontrole:** Start de VM in een geïsoleerd test-VLAN (zodat er geen IP-conflict ontstaat met het origineel), controleer of het besturingssysteem opstart en stel het juiste IP-adres in op de nieuwe virtuele NIC.
5. **Cutover en nazorg:** Stop de oude server definitief, zet de nieuwe VM in productie en verwijder pas na een overeengekomen proefperiode de oude bronmachine.

## Veelvoorkomende fouten

- **HA inrichten met lokale opslag op elke host:** Zonder gedeelde opslag of synchrone opslagreplicatie kan een tweede host de VM-schijven niet overnemen als de eerste host uitvalt.
- **DR-plan nooit testen:** Een uitwijk- of back-upplan dat nooit is getest met een echte restore-oefening biedt geen zekerheid over de werkelijke RTO.
- **Verkeerde bootmodus na P2V/V2V:** Een systeem dat op BIOS/MBR draaide wordt op de doel-hypervisor als UEFI aangemaakt (of andersom), waardoor de VM niet opstart.
- **Ontbrekende storage-drivers bij Windows V2V:** Een Windows-VM die naar KVM/Proxmox wordt gemigreerd met een VirtIO-controller krijgt zonder vooraf geïnstalleerde VirtIO-drivers een `INACCESSIBLE_BOOT_DEVICE` blauw scherm. Start de eerste keer tijdelijk vanaf SATA/IDE, installeer de drivers en schakel daarna om.
- **Beide servers tegelijk online op hetzelfde netwerk:** Na een P2V of V2V ontstaan direct IP- en Active Directory-conflicten als de oude server niet eerst wordt losgekoppeld.

## Controle achteraf

1. **Voor HA:** Test een gecontroleerde failover (bijv. een host in onderhoudsmodus zetten of live-migratie testen) en meet de werkelijke onderbreking.
2. **Voor DR:** Voer periodiek een hersteltest uit naar een testomgeving en toets of RPO en RTO worden gehaald.
3. **Voor P2V/V2V:** Controleer Apparaatbeheer of `lspci`/`lsblk` op ontbrekende drivers, verifieer netwerkconnectiviteit, controleer logboeken op nieuwe fouten en bevestig dat de oude machine is uitgeschakeld.

***

---
id: iscsi-nas-san-concepten
title: Storage-concepten: DAS, NAS, SAN, iSCSI en multipathing
category: virtualisatie
subcategory: Opslag
description: Uitleg en vergelijking van DAS, NAS (SMB/NFS) en SAN (Fibre Channel/iSCSI), inclusief iSCSI-termen zoals initiator, target, IQN, LUN en MPIO.
kind: concept
platform: Platformonafhankelijk (Windows Server, Linux, Hyper-V, ESXi, Proxmox)
difficulty: gemiddeld
tech: [Storage, iSCSI, NAS, SAN, SMB, NFS]
tags: [storage, opslag, das, nas, san, iscsi, fibre channel, fc, block storage, file storage, lun, iqn, initiator, target, mpio, multipathing, jumbo frames, mtu 9000, datastore, smb, nfs, shared storage]
wp: [P2-K1-W1, P2-K1-W2, B1-K1-W1]
related: [ha-dr-p2v-v2v-concept, linux-nfs-server-client, linux-samba-share-windows, vsphere-concepten-esxi-vcenter, capaciteitsplanning, linux-lvm-basis-oefenen]
status: general
errorcodes: []
source: Microsoft Learn - iSCSI Target Server Overview | https://learn.microsoft.com/en-us/windows-server/storage/iscsi/iscsi-target-server | official | niet live gecontroleerd (2026-12)
source: RFC 7143 - Internet Small Computer System Interface (iSCSI) Protocol | https://datatracker.ietf.org/doc/html/rfc7143 | official | niet live gecontroleerd (2026-12)
---
## Doel

In een server- of virtualisatieomgeving bepaalt de opslagarchitectuur direct de prestaties, schaalbaarheid en mogelijkheden voor High Availability. Dit artikel legt het verschil uit tussen **DAS**, **NAS** en **SAN**, tussen bestands- en blokopslag, en behandelt de werking van **iSCSI** en **multipathing (MPIO)**.

## DAS, NAS en SAN vergeleken

Opslag in IT-infrastructuren valt grofweg uiteen in drie modellen:

- **DAS (Direct-Attached Storage):** Schijven die rechtstreeks in of aan één server zitten (SATA, SAS, NVMe). Simpel en snel, maar niet zonder meer gedeeld tussen meerdere hosts.
- **NAS (Network-Attached Storage):** Een opslagapparaat op het netwerk dat opslag aanbiedt op **bestandsniveau** (file-level storage) via protocollen als **SMB/CIFS** (Windows) of **NFS** (Linux/VMware/Proxmox). De NAS beheert zelf het bestandssysteem.
- **SAN (Storage Area Network):** Een (meestal gescheiden) netwerk dat opslag aanbiedt op **blokniveau** (block-level storage) via **iSCSI** (over Ethernet/TCP-IP) of **Fibre Channel (FC)**. De aangesloten server ziet het opslagvolume als een lokale harde schijf en formatteert dit zelf (bijv. NTFS, ext4, VMFS).

| Kenmerk | DAS | NAS | SAN |
| --- | --- | --- | --- |
| Toegangsniveau | Blok (lokaal) | Bestand (file-level) | Blok (block-level) |
| Protocollen | SATA, SAS, NVMe | SMB, NFS | iSCSI, Fibre Channel, NVMe-oF |
| Bestandssysteem beheerd door | De server zelf | De NAS | De aangesloten server of cluster-FS |
| Gedeeld tussen hosts? | Nee (één server) | Ja (meerdere clients tegelijk) | Ja (via cluster-bestandssysteem zoals VMFS/CSV) |
| Typisch gebruik | Enkele server, lokale cache, hyperconverged (vSAN/Ceph) | Gedeelde mappen, back-ups, NFS-datastores | VM-clusters, databases met hoge IOPS |
| Kosten en complexiteit | Laag | Laag tot gemiddeld | Gemiddeld tot hoog |

> [!WAARSCHUWING] Koppel nooit een gewoon NTFS- of ext4-volume op een iSCSI-LUN tegelijkertijd lees/schrijf aan twee verschillende servers zonder cluster-bestandssysteem (zoals Windows Cluster Shared Volumes of VMware VMFS). Beide servers weten dan niet van elkaars schrijfoperaties, wat direct leidt tot bestandssysteemcorruptie.

## Hoe werkt iSCSI?

**iSCSI** (Internet Small Computer System Interface) verpakt SCSI-opslagcommando's in TCP/IP-pakketten (standaard TCP-poort **3260**). Daardoor kun je een SAN bouwen over bestaand Ethernet in plaats van dure Fibre Channel-switches en HBA's.

### Belangrijkste iSCSI-begrippen

| Begrip | Betekenis |
| --- | --- |
| **iSCSI Target** | De server of storage-array die de schijfruimte *aanbiedt* op het netwerk. |
| **iSCSI Initiator** | De client of hypervisor die *verbinding maakt* met de target (software-initiator in Windows/Linux/ESXi of hardware-HBA). |
| **LUN (Logical Unit Number)** | Een logische virtuele schijf die door de target aan een initiator wordt gepresenteerd. |
| **IQN (iSCSI Qualified Name)** | Unieke naam van een initiator of target, bijvoorbeeld `iqn.2026-01.local.contoso:srv-hv01`. |
| **Portal** | Het IP-adres en poortnummer (standaard 3260) waarop de target luistert. |
| **CHAP** | Optionele authenticatie (Challenge-Handshake Authentication Protocol) zodat alleen geautoriseerde initiators mogen verbinden. |

### Basiscommando's om iSCSI te bekijken

Op **Windows Server** (PowerShell, met de iSCSI-initiator-service actief):

```powershell safe
Get-IscsiTargetPortal
Get-IscsiTarget
Get-IscsiSession
```

Op **Linux** (met `open-iscsi`):

```bash safe admin
sudo iscsiadm -m session
lsblk -o NAME,SIZE,TYPE,TRAN,MOUNTPOINT
```

### Voorbeelduitvoer

Voorbeeld van actieve iSCSI-sessies op een Windows-hypervisor `srv-hv01` die via twee paden is verbonden met een storage-array:

```text output
SessionIdentifier             : ffffe0012a4b0010-4000013700000001
InitiatorNodeAddress          : iqn.1991-05.com.microsoft:srv-hv01.contoso.local
TargetNodeAddress             : iqn.2026-01.local.contoso:san01-lun01
IsConnected                   : True
IsPersistent                  : True
NumberOfConnections           : 2
```

## Netwerkontwerp en Multipathing (MPIO)

Omdat opslagverkeer zeer gevoelig is voor vertraging (latency) en pakketverlies, gelden voor iSCSI-netwerken vaste best practices:

1. **Gescheiden storage-netwerk (apart VLAN of fysieke switches):** Meng iSCSI-verkeer niet met regulier gebruikers- of managementverkeer en routeer iSCSI-verkeer niet via een firewall/router; houd initiator en target in hetzelfde L2-subnet.
2. **Multipathing (MPIO):** Gebruik minimaal twee netwerkkaarten (NIC's) en twee switches tussen de server en de storage-array. MPIO zorgt zowel voor **failover** (als een kabel of switch uitvalt blijft de opslag bereikbaar) als voor **load balancing** (bijv. Round Robin over beide paden).
3. **Geen gewone NIC-teaming (LACP) voor iSCSI:** Gebruik voor iSCSI bij voorkeur twee aparte IP-subnetten op aparte NIC's met MPIO, in plaats van standaard LACP-teaming. MPIO schakelt sneller om en benut meerdere paden betrouwbaarder per TCP-sessie.
4. **Jumbo frames (MTU 9000):** Kan de CPU-belasting iets verlagen, maar werkt **alleen** als elk onderdeel in het pad (NIC, switchpoorten, vSwitch, storage-target) exact op MTU 9000 staat. Bij twijfel of gemengde hardware is standaard MTU 1500 veiliger.

## Veelvoorkomende fouten

- **Storage-verkeer over een router of firewall sturen:** Extra hops en stateful inspection veroorzaken hoge latency en vastlopende VM's.
- **MTU-mismatch bij jumbo frames:** Eén switchpoort op MTU 1500 terwijl de rest op 9000 staat zorgt ervoor dat kleine pings werken maar grote schijfschrijfacties vastlopen. Test altijd met `ping -f -l 8972 <target-ip>` (Windows) of `ping -M do -s 8972 <target-ip>` (Linux).
- **Vergeten een iSCSI-sessie persistent te maken:** Na een herstart van de server komt de schijf niet meer terug als `IsPersistent` (of `node.startup = automatic` in Linux) niet is ingesteld.
- **Geen toegangscontrole op LUN's (LUN-masking):** Zonder IQN-beperking of CHAP kan elke machine in het storage-VLAN de LUN aankoppelen en data overschrijven.

## Controle achteraf

1. Controleer dat alle geplande paden actief zijn in MPIO (`mpclaim -s -d` op Windows of `multipath -ll` op Linux).
2. Test een failover door één storage-pad (kabel of poort) tijdelijk uit te schakelen en controleer dat de schijf bereikbaar blijft.
3. Herstart de server (buiten productie) om te verifiëren dat de iSCSI-verbinding automatisch herstelt en de schijf correct wordt gemount.

***

---
id: vm-template-sysprep-cloud-init
title: VM-templates maken met Sysprep (Windows) en cloud-init (Linux)
category: virtualisatie
subcategory: Uitrol en sjablonen
description: Waarom je een VM nooit zomaar kloont, hoe je een herbruikbare Windows-template maakt met Sysprep en hoe je Linux-templates automatiseert met cloud-init.
kind: procedure
platform: Windows Server, Linux (Ubuntu/Debian/RHEL), Hyper-V, VMware, Proxmox
difficulty: gemiddeld
tech: [Sysprep, cloud-init, Virtualisatie, PowerShell, Bash]
tags: [vm template, sjabloon, golden image, sysprep, generalize, oobe, sid, machine-id, cloud-init, unattend, klonen, clone, deployment, provisioning, windows template, linux template]
wp: [B1-K1-W2, B1-K1-W3, B1-K3-W2]
related: [hyperv-vm-aanmaken-powershell, vmware-snapshots-clones-ovftool, proxmox-ve-basis-qm-pct, ad-ds-forest-installeren, linux-ssh-sleutels]
status: official
errorcodes: []
source: Microsoft Learn - Sysprep (System Preparation) Overview | https://learn.microsoft.com/en-us/windows-hardware/manufacture/desktop/sysprep--system-preparation--overview | official | niet live gecontroleerd (2026-12)
source: cloud-init Documentation | https://cloudinit.readthedocs.io/en/latest/ | official | niet live gecontroleerd (2026-12)
---
## Doel

Een **VM-template** (of *golden image*) is een volledig voorbereide en bijgewerkte virtuele machine die je als sjabloon gebruikt om binnen enkele minuten nieuwe, identieke servers uit te rollen. Als je echter een draaiende VM zonder voorbereiding kloont, krijgen alle klonen dezelfde unieke systeem-ID's (zoals Windows SID, WSUS-client-ID, Linux `/etc/machine-id` en SSH-hostsleutels). Dit veroorzaakt lastige conflicten in Active Directory, DHCP, WSUS en monitoring. Met **Sysprep** (Windows) en **cloud-init** (Linux) maak je schone, herbruikbare templates.

## Wanneer gebruik je dit?

- Je wilt meerdere Windows- of Linux-servers met dezelfde basisconfiguratie (updates, monitoring-agent, taalinstellingen, integratietools) snel en foutloos uitrollen.
- Je richt een testlab of productiecluster in op Hyper-V, VMware vSphere of Proxmox VE.

## Deel 1: Windows-template voorbereiden met Sysprep

**Sysprep** (`C:\Windows\System32\Sysprep\sysprep.exe`) verwijdert machine-specifieke gegevens zoals de SID (Security Identifier), computernaam en gebeurtenislogboeken (**generalize**) en zorgt dat de VM bij de volgende keer opstarten de eerste configuratie (**OOBE**, Out-Of-Box Experience) doorloopt.

### Stappen voor Windows

1. Installeer Windows Server in een nieuwe VM (bij voorkeur met actuele updates, hypervisor-integratietools zoals VMware Tools / VirtIO-drivers, en zonder domeinlidmaatschap).
2. Sluit de VM **niet** aan op Active Directory voordat je Sysprep draait.
3. Voer Sysprep uit als Administrator om de machine te generaliseren en direct uit te schakelen:

```cmd change admin
C:\Windows\System32\Sysprep\sysprep.exe /generalize /oobe /shutdown
```

> [!WAARSCHUWING] Start de VM na `/shutdown` **niet** opnieuw op! Zodra je de bron-VM weer aanzet, doorloopt Windows opnieuw OOBE en is het image niet langer gegeneraliseerd. Zet de uitgeschakelde VM direct om naar een template (in VMware/Proxmox) of exporteer/kopieer de `.vhdx`-schijf als alleen-lezen basisschijf (in Hyper-V).

> [!TIP] Wil je dat nieuwe klonen automatisch taal, tijdzone en lokaal wachtwoord instellen zonder vragen tijdens OOBE? Voeg een `unattend.xml`-antwoordbestand toe met `/unattend:C:\Windows\Panther\unattend.xml`.

## Deel 2: Linux-template voorbereiden met cloud-init

Op Linux is **cloud-init** de standaard voor het automatisch configureren van nieuwe VM's bij de eerste start: hostnaam, gebruikersaccount, SSH-sleutels, statisch IP-adres of DHCP en pakketten.

### Optie A: Officieel cloud-image gebruiken (aanbevolen)

Distributies zoals Ubuntu en Debian bieden kant-en-klare cloud-images (`.img` of `.qcow2`) waarop `cloud-init` al schoon is voorbereid. Je importeert deze direct in je hypervisor (bijv. Proxmox VE met een Cloud-Init-drive) en hoeft het OS niet handmatig te installeren.

### Optie B: Zelf een geïnstalleerde Linux-VM opschonen tot template

Heb je zelf een Linux-VM geïnstalleerd en ingericht (inclusief `qemu-guest-agent` of `open-vm-tools` en `cloud-init`), schoon dan voor het uitschakelen alle machine-specifieke sporen op:

```bash change admin
sudo apt update && sudo apt install -y cloud-init qemu-guest-agent
sudo cloud-init clean --logs
sudo truncate -s 0 /etc/machine-id
sudo rm -f /var/lib/dbus/machine-id
sudo ln -s /etc/machine-id /var/lib/dbus/machine-id
sudo rm -f /etc/ssh/ssh_host_*
sudo poweroff
```

> [!LET OP] Leeg `/etc/machine-id` met `truncate -s 0` in plaats van het bestand te verwijderen. `systemd` herkent een leeg bestand en genereert bij de volgende boot automatisch een nieuwe unieke ID (waardoor o.a. DHCP een uniek IP-adres uitgeeft).

### Voorbeeld van cloud-init `user-data` (YAML)

Hypervisors zoals Proxmox, VMware of NoCloud-ISO's geven configuratie mee in YAML-formaat:

```yaml safe
#cloud-config
hostname: srv-app01
manage_etc_hosts: true
users:
  - name: beheer
    groups: sudo
    shell: /bin/bash
    sudo: ALL=(ALL) NOPASSWD:ALL
    ssh_authorized_keys:
      - ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIVoorbeeldPubliekeSleutelNietEcht beheer@contoso.local
package_update: true
packages:
  - curl
  - htop
```

## Voorbeelduitvoer

Controle van de cloud-init-status op een nieuw uitgerolde Linux-VM `srv-app01`:

```bash safe
cloud-init status --long
```

```text output
status: done
boot_status_code: enabled-by-generator
last_update: Tue, 01 Dec 2026 09:14:22 +0000
detail: DataSourceNoCloud [seed=/dev/sr0]
```

## Vergelijking: Sysprep vs. cloud-init

| Onderdeel | Sysprep (Windows) | cloud-init (Linux) |
| --- | --- | --- |
| Doel | Unieke SID, computernaam en OOBE forceren | Unieke machine-id, SSH-sleutels, netwerk en gebruikers configureren |
| Configuratiebestand | `unattend.xml` (XML) | `user-data` / `network-config` (YAML) |
| Loglocatie bij fouten | `C:\Windows\System32\Sysprep\Panther\setuperr.log` | `/var/log/cloud-init.log` en `/var/log/cloud-init-output.log` |
| Veelgebruikte bron | Zelf geïnstalleerde golden image | Officieel cloud-image of zelf opgeschoonde VM |

## Veelvoorkomende fouten

- **Sysprep faalt op Windows 10/11 door Microsoft Store-apps (Appx):** Een Store-app die voor één gebruiker is bijgewerkt maar niet voor alle gebruikers is geprovisioneerd blokkeert Sysprep. Controleer `C:\Windows\System32\Sysprep\Panther\setuperr.log` om te zien welk pakket de oorzaak is.
- **Vergeten `/etc/machine-id` leeg te maken op Ubuntu/Debian:** Netplan/systemd-networkd gebruikt de `machine-id` als DHCP-client-ID, waardoor alle klonen exact hetzelfde IP-adres krijgen van de DHCP-server.
- **Bron-VM per ongeluk aangezet na Sysprep:** De template is dan niet meer gegeneraliseerd en moet opnieuw worden gesysprept.
- **Wachtwoorden of privésleutels laten staan in de template:** Vergeet niet bash-history (`~/.bash_history`), tijdelijke installatiebestanden en persoonlijke SSH-sleutels te verwijderen voordat je de VM omzet in een template.

## Controle achteraf

1. Rol een test-VM uit vanuit de nieuwe template en start deze op.
2. **Windows:** Controleer dat OOBE (of `unattend.xml`) netjes draait, geef een nieuwe computernaam en controleer met `whoami /user` of de SID verschilt van een tweede kloon.
3. **Linux:** Controleer `cat /etc/machine-id`, `hostname`, `ip a` en `cloud-init status` en verifieer dat je kunt inloggen met de geconfigureerde SSH-sleutel.
4. Controleer dat beide testklonen verschillende IP-adressen en unieke SSH-hostsleutels hebben.

***

---
id: windows-update-hotfix-wusa
title: Windows Updates en hotfixes beheren met Get-HotFix, wusa en DISM
category: windows
subcategory: Updatebeheer
description: Geïnstalleerde Windows-updates en KB-nummers opvragen met Get-HotFix en DISM, handmatig .msu-updates installeren of verwijderen met wusa.exe en de Windows Update-cache herstellen.
kind: procedure
platform: Windows 10/11, Windows Server 2019/2022
difficulty: gemiddeld
tech: [Windows, PowerShell, CMD, wusa, DISM]
tags: [windows update, hotfix, kb, wusa, wusa.exe, msu, cab, Get-HotFix, dism, patch, patchen, update verwijderen, uninstall update, SoftwareDistribution, Get-WindowsUpdateLog, 3010, 0x80240017]
wp: [B1-K2-W1, B1-K2-W2, B1-K3-W2]
related: [wsus-installeren-configureren, wsus-groepen-goedkeuringen-gpo, patchmanagement-procedure, wsrv-troubleshoot-sfc-dism-component-store, event-viewer-get-winevent-wevtutil, windows-foutcodes-hresult-win32]
status: official
errorcodes: ["3010", "0x80240017", "0x80070005", "0x80070002"]
source: Microsoft Learn - Get-HotFix (PowerShell) | https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.management/get-hotfix | official | niet live gecontroleerd (2026-12)
source: Microsoft Support - Windows Update Standalone Installer (wusa.exe) | https://support.microsoft.com/en-us/topic/description-of-the-windows-update-standalone-installer-in-windows-799ba3df-ec7e-b05e-ee13-1cdae8f23b19 | official | niet live gecontroleerd (2026-12)
---
## Doel

In beheeromgevingen (bijvoorbeeld bij offline servers, spoedpatches uit de Microsoft Update Catalog of het terugdraaien van een problematische update) wil je Windows-updates direct vanaf de commandoregel kunnen inspecteren, installeren of verwijderen. Dit artikel behandelt het opvragen van updates met `Get-HotFix` en `DISM`, het installeren/verwijderen van `.msu`-pakketten met `wusa.exe`, en het opschonen van een vastgelopen Windows Update-cache.

## Wanneer gebruik je dit?

- Je wilt snel controleren of een specifieke beveiligingsupdate (KB-nummer) op een client of server aanwezig is.
- Je moet een gedownload `.msu`-bestand uit de Microsoft Update Catalog stil (zonder vensters) installeren.
- Een recent geïnstalleerde update veroorzaakt een storing op een werkstation of server en moet worden teruggedraaid.
- Windows Update blijft hangen of geeft foutcodes door een beschadigde downloadcache.

## Geïnstalleerde updates opvragen

### Met PowerShell (`Get-HotFix`)

Lijst met geïnstalleerde Windows-hotfixes opvragen, gesorteerd op installatiedatum:

```powershell safe
Get-HotFix | Sort-Object InstalledOn -Descending | Format-Table HotFixID, Description, InstalledOn -AutoSize
```

Controleren of een specifiek KB-nummer aanwezig is:

```powershell safe
Get-HotFix -Id KB5034441 -ErrorAction SilentlyContinue
```

> [!INFO] `Get-HotFix` toont alleen besturingssysteem-hotfixes (QFE/Security Updates) die via Win32_QuickFixEngineering zijn geregistreerd. Updates voor Office, .NET-componenten of drivers zie je daar vaak niet in terug; gebruik daarvoor `DISM` of de Windows Update-geschiedenis.

### Met DISM (alle pakketten, inclusief Servicing Stack en cumulatieve updates)

```cmd safe admin
dism /online /get-packages /format:table
```

## Updates installeren en verwijderen met wusa.exe

`wusa.exe` (Windows Update Standalone Installer) verwerkt `.msu`-pakketten.

### Een `.msu`-update stil installeren

```cmd change admin
wusa.exe C:\Temp\windows11.0-kb5034123-x64.msu /quiet /norestart
```

Veelgebruikte schakelaars van `wusa.exe`:

| Schakelaar | Betekenis |
| --- | --- |
| `/quiet` | Stille modus zonder gebruikersinteractie |
| `/norestart` | Herstart de computer niet automatisch na afloop (combineer met `/quiet`) |
| `/uninstall` | Verwijdert de opgegeven update |
| `/kb:<nummer>` | Specificeert het KB-nummer zonder de letters `KB` (bijv. `/kb:5034123`) |
| `/log:<pad>` | Schrijft een gebeurtenislogbestand (`.evtx`) voor analyse |

### Een update verwijderen

```cmd change admin
wusa.exe /uninstall /kb:5034123 /norestart
```

> [!LET OP] Niet elke update kan worden verwijderd (Servicing Stack Updates en sommige gecombineerde beveiligingsupdates zijn permanent). Ook wordt de optie `/quiet` in combinatie met `/uninstall` op sommige Windows-versies geblokkeerd; verwijder de update dan interactief of via `dism /online /remove-package /packagename:<pakketnaam>`.

### Een `.cab`-pakket installeren met DISM

Als je een los `.cab`-updatebestand hebt in plaats van `.msu`:

```cmd change admin
dism /online /add-package /packagepath:C:\Temp\update.cab /norestart
```

## Windows Update-logs uitlezen en cache resetten

### Leesbaar logbestand genereren (Windows 10/11 en Server 2016+)

Windows slaat updatelogs op in binaire `.etl`-bestanden. Met PowerShell zet je deze om naar een leesbaar tekstbestand op het bureaublad:

```powershell safe
Get-WindowsUpdateLog -LogPath C:\Temp\WindowsUpdate.log
```

### Windows Update-cache veilig resetten

Als updates blijven hangen op downloaden of foutcodes zoals `0x80070002` geven, hernoem je de mappen `SoftwareDistribution` en `catroot2` nadat je de services stopt:

```cmd change admin
net stop wuauserv
net stop bits
net stop cryptsvc
ren C:\Windows\SoftwareDistribution SoftwareDistribution.old
ren C:\Windows\System32\catroot2 catroot2.old
net start cryptsvc
net start bits
net start wuauserv
```

Windows maakt bij de volgende controle automatisch schone mappen aan. Als alles weer werkt, kun je de `.old`-mappen verwijderen.

## Voorbeelduitvoer

Voorbeeld van `Get-HotFix` op een Windows Server `srv-app01`:

```text output
HotFixID  Description     InstalledOn
--------  -----------     -----------
KB5034768 Security Update 14-2-2026 00:00:00
KB5034439 Update          10-1-2026 00:00:00
KB5032189 Security Update 15-11-2025 00:00:00
```

## Veelvoorkomende fouten

- **Exitcode `3010` interpreteren als fout:** Exitcode `3010` (`ERROR_SUCCESS_REBOOT_REQUIRED`) betekent dat de update **geslaagd** is, maar een herstart nodig heeft om af te ronden.
- **Fout `0x80240017` (`WU_E_NOT_APPLICABLE`):** Het gedownloade `.msu`-bestand hoort niet bij deze Windows-versie, build of architectuur (bijv. x64 vs. ARM64), of een vereiste Servicing Stack Update ontbreekt.
- **Fout `0x80070005` (`E_ACCESSDENIED`):** Het commando is niet uitgevoerd vanuit een verhoogde (Administrator) prompt, of beveiligingssoftware blokkeert toegang tot systeembestanden.
- **`/kb:KB5034123` typen bij `wusa`:** Gebruik alleen de cijfers achter `/kb:` (dus `/kb:5034123`, zonder de letters `KB`).

## Controle achteraf

1. Herstart het systeem als exitcode `3010` is teruggegeven (of buiten kantooruren volgens het onderhoudsvenster).
2. Controleer na de herstart opnieuw met `Get-HotFix` of de update is toegevoegd (of juist verdwenen na een uninstall).
3. Controleer in Event Viewer onder **Windows Logs > Setup** of de installatie zonder foutmeldingen is afgerond.

***

---
id: ad-replicatie-repadmin-dcdiag
title: Active Directory-replicatie controleren en troubleshooten met repadmin en dcdiag
category: windows-server
subcategory: Active Directory
description: Diagnosepad voor Active Directory-replicatieproblemen tussen domeincontrollers met repadmin, dcdiag, DNS-controles, tijdssynchronisatie en veelvoorkomende foutcodes.
kind: troubleshooting
platform: Windows Server 2016/2019/2022
difficulty: gevorderd
tech: [Active Directory, Windows Server, DNS, repadmin, dcdiag]
tags: [active directory, ad replicatie, replication, repadmin, replsummary, showrepl, syncall, dcdiag, domeincontroller, dc, fsmo, sysvol, dfsr, kerberos, w32tm, tijdssynchronisatie, 1722, 8453, 8614, tombstone]
wp: [B1-K2-W1, B1-K3-W1, B1-K3-W2]
related: [ad-ds-forest-installeren, dns-server-zones-records, aanmelden-domeinverbinding-diagnosepad, event-viewer-get-winevent-wevtutil, dfs-namespaces-en-replicatie]
status: official
errorcodes: ["1722", "8453", "8614", "1396"]
source: Microsoft Learn - Repadmin | https://learn.microsoft.com/en-us/previous-versions/windows/it-pro/windows-server-2012-r2-and-2012/cc770963(v=ws.11) | official | niet live gecontroleerd (2026-12)
source: Microsoft Learn - Dcdiag | https://learn.microsoft.com/en-us/previous-versions/windows/it-pro/windows-server-2012-r2-and-2012/cc731968(v=ws.11) | official | niet live gecontroleerd (2026-12)
---
## Doel

In een omgeving met twee of meer domeincontrollers (DC's) moeten wijzigingen aan gebruikers, wachtwoorden, groepen en GPO's betrouwbaar tussen alle DC's worden gerepliceerd. Als AD-replicatie hapert, ontstaan vreemde problemen: een gewijzigd wachtwoord werkt op de ene pc wel en op de andere niet, of een nieuwe GPO wordt niet overal toegepast. Met dit diagnosepad controleer je de gezondheid van alle DC's met `repadmin` en `dcdiag` en spoor je de oorzaak systematisch op.

## Symptomen

- Nieuwe gebruikers, wachtwoordwijzigingen of groepslidmaatschappen zijn niet zichtbaar op alle domeincontrollers.
- GPO-wijzigingen werken inconsistent op werkstations.
- Event Viewer op een DC toont fouten in **Directory Service** of **DFS Replication**.
- `repadmin /replsummary` meldt fouten (`fails`) of een hoge vertraging (`largest delta`).

## Stapsgewijs diagnosepad

### Stap 1: Snel overzicht van alle domeincontrollers opvragen

Start een verhoogde PowerShell- of CMD-sessie op een domeincontroller (of beheerwerkstation met RSAT) en draai het replicatieoverzicht:

```cmd safe admin
repadmin /replsummary
```

**Beslismoment:**
- Staat bij elke DC `fails: 0` en is `largest delta` laag (meestal onder 1 uur binnen één site)? Dan is de AD-databasereplicatie gezond. Controleer bij GPO-problemen dan nog wel SYSVOL-replicatie (DFSR) in **Stap 4**.
- Zie je `fails > 0`, een foutcode of een onbereikbare DC? Ga naar **Stap 2**.

### Stap 2: Specifieke foutmelding en partitie achterhalen

Vraag de gedetailleerde replicatiestatus per naamgevingscontext (partitie) op voor een specifieke DC (of `*` voor alle DC's):

```cmd safe admin
repadmin /showrepl srv-dc02.contoso.local
```

Bekijk ook of er nog replicatietaken in de wachtrij staan:

```cmd safe admin
repadmin /queue
```

Noteer het exacte foutnummer (bijv. `1722`, `8453`, `8614`) en welke bron-DC niet bereikbaar is.

### Stap 3: Basistests uitvoeren met `dcdiag`

`dcdiag` controleert DNS, services, netwerkconnectiviteit, SYSVOL, advertising en replicatie in één keer. Draai eerst de belangrijkste gerichte tests:

```cmd safe admin
dcdiag /test:Replications /test:Services /test:Advertising /test:DNS /v
```

Of controleer de volledige gezondheid van alle DC's in het domein (geeft veel uitvoer; stuur desgewenst naar een bestand):

```cmd safe admin
dcdiag /e /q
```

De schakelaar `/q` toont alleen foutmeldingen en waarschuwingen, wat het overzicht sterk verbetert.

### Stap 4: Netwerk, DNS, tijd en FSMO-rollen controleren

De meeste AD-replicatiefouten komen door vier basisoorzaken. Controleer ze in deze volgorde:

1. **DNS-resolutie:** Elke DC moet de CNAME-records (GUID-records onder `_msdcs.<domein>`) van andere DC's kunnen resolven. Controleer of de NIC van de DC naar interne AD-DNS-servers verwijst en niet naar een publieke DNS (zoals `8.8.8.8`).
2. **Tijdssynchronisatie (Kerberos):** Als de klok tussen twee DC's meer dan **5 minuten** afwijkt, faalt Kerberos-authenticatie en stopt replicatie. Controleer de tijdbron:

```cmd safe admin
w32tm /query /status
```

3. **FSMO-rollen:** Controleer of de PDC Emulator (de tijdbron van het domein) en de overige FSMO-houders bereikbaar zijn:

```cmd safe admin
netdom query fsmo
```

4. **Firewall en services:** Controleer of essentiële services (`NTDS`, `DNS`, `DFSR`, `Netlogon`, `Kdc`, `W32Time`) draaien en of vereiste poorten open staan (o.a. TCP/UDP 53, 88, 135, 389, TCP 445, 636 en de dynamische RPC-poortrange 49152-65535).

### Stap 5: Replicatie handmatig forceren na herstel

Zodra de onderliggende oorzaak (DNS, firewall, tijd of gestopte service) is opgelost, forceer je een volledige synchronisatie over alle partities:

```cmd change admin
repadmin /syncall /AdeP
```

Verklaring van de vlaggen:
- `/A`: alle partities (Domain, Configuration, Schema).
- `/d`: toon servers op basis van Distinguished Name in plaats van GUID.
- `/e`: enterprise — neem ook DC's in andere AD-sites mee.
- `/P`: push-replicatie vanuit de bron-DC naar partners.

## Voorbeelduitvoer

Gezonde uitvoer van `repadmin /replsummary` in een omgeving met twee DC's (`SRV-DC01` en `SRV-DC02`):

```text output
Replication Summary Start Time: 2026-12-01 10:15:02

Beginning data collection for replication summary, this may take awhile:
  .....

Source DSA          largest delta    fails/total %%   error
 SRV-DC01                  32m:14s    0 /   5    0
 SRV-DC02                  31m:58s    0 /   5    0

Destination DSA     largest delta    fails/total %%   error
 SRV-DC01                  31m:58s    0 /   5    0
 SRV-DC02                  32m:14s    0 /   5    0
```

## Veelvoorkomende fouten en foutcodes

| Foutcode | Betekenis | Veelvoorkomende oorzaak en eerste actie |
| --- | --- | --- |
| `1722` | `RPC_S_SERVER_UNAVAILABLE` | Firewall blokkeert RPC (TCP 135 + dynamische poorten), DNS-record ontbreekt of doel-DC is offline. |
| `8453` | `ERROR_DS_DRA_ACCESS_DENIED` | Ontbrekende rechten op de partitie of verbroken vertrouwensrelatie (secure channel) van het DC-machineaccount. |
| `8614` | Tombstone lifetime overschreden | Een DC is langer offline geweest dan de tombstone lifetime (standaard 180 dagen). Replicatie is bewust geblokkeerd om verwijderde objecten niet terug te brengen; herstel de DC niet zomaar, maar demoteer/verwijder de metadata en bouw opnieuw op. |
| `1396` | Logon Failure (Target Account Name Incorrect) | Vaak een foutief of ontbrekend SPN, of een klokverschil > 5 minuten waardoor Kerberos faalt. |

> [!GEVAAR] Zet nooit een oude snapshot/checkpoint terug van een domeincontroller zonder de gevolgen voor USN-rollbacks te kennen. Een onjuiste snapshot-restore kan de hele Active Directory-replicatie in het domein beschadigen. Gebruik voor DC-herstel ondersteunde back-ups (zoals System State Backup via `wbadmin`).

## Controle achteraf

1. Draai opnieuw `repadmin /replsummary` en controleer dat `fails` op `0` staat voor zowel Source DSA als Destination DSA.
2. Draai `dcdiag /e /q` en bevestig dat er geen foutmeldingen meer verschijnen.
3. Maak een onschuldige testwijziging (bijv. het veld *Description* van een testgebruiker aanpassen op `SRV-DC01`) en controleer of deze binnen enkele seconden/minuten zichtbaar is op `SRV-DC02`.
4. Controleer de logboeken **Directory Service** en **DFS Replication** op eventuele resterende waarschuwingen.

***

---
id: proxmox-ve-basis-qm-pct
title: Proxmox VE basisbeheer via de CLI met qm en pct
category: virtualisatie
subcategory: Proxmox VE
description: Praktische naslag voor het beheren van KVM-virtuele machines (qm), LXC-containers (pct), snapshots, klonen en opslag op een Proxmox VE-host vanaf de commandoregel.
kind: reference
platform: Proxmox VE (Debian Linux)
difficulty: gemiddeld
tech: [Proxmox VE, KVM, LXC, Linux, Bash]
tags: [proxmox, pve, qm, pct, kvm, qemu, lxc, container, vm, snapshot, rollback, clone, pvesm, pvecm, qemu-guest-agent, virtualisatie, cli, poort 8006]
wp: [B1-K1-W2, B1-K2-W1, B1-K3-W2]
related: [containers-versus-vms, vm-template-sysprep-cloud-init, ha-dr-p2v-v2v-concept, iscsi-nas-san-concepten, vm-troubleshooting, esxi-cli-esxcli-vim-cmd]
status: official
errorcodes: []
source: Proxmox VE Administration Guide | https://pve.proxmox.com/pve-docs/pve-admin-guide.html | official | niet live gecontroleerd (2026-12)
source: Proxmox VE Manual Pages (qm & pct) | https://pve.proxmox.com/pve-docs/ | official | niet live gecontroleerd (2026-12)
---
## Doel

**Proxmox Virtual Environment (Proxmox VE)** is een open-source virtualisatieplatform op basis van Debian Linux. Het ondersteunt zowel volledige virtuele machines (**KVM/QEMU**) als lichtgewicht Linux-containers (**LXC**). Hoewel het dagelijks beheer vaak via de webinterface (`https://<host-ip>:8006`) gebeurt, zijn de CLI-commando's `qm` (voor VM's) en `pct` (voor LXC-containers) onmisbaar voor troubleshooting, scripting en herstel wanneer de webinterface niet reageert.

## Overzicht: `qm` versus `pct`

| Aspect | `qm` (KVM/QEMU) | `pct` (LXC) |
| --- | --- | --- |
| Type workload | Volledige virtuele machine (eigen kernel) | Linux-container (deelt kernel met de Proxmox-host) |
| Ondersteunde OS'en | Windows, Linux, BSD, netwerkappliances | Alleen Linux-distributies |
| Configuratiebestand | `/etc/pve/qemu-server/<vmid>.conf` | `/etc/pve/lxc/<ctid>.conf` |
| Directe shell vanaf host | Via console/SSH (of `qm terminal` bij serial) | `pct enter <ctid>` |

## Basiscommando's voor VM's (`qm`)

### Status en configuratie bekijken

```bash safe admin
qm list
qm status 101
qm config 101
```

### Starten, netjes afsluiten en hard stoppen

```bash change admin
qm start 101
qm shutdown 101
qm reboot 101
```

Alleen als een VM volledig is vastgelopen (vergelijkbaar met de stekker eruit trekken):

```bash danger admin
qm stop 101
```

### Snapshots en klonen beheren

```bash change admin
qm snapshot 101 voor-update --description "Voor OS-patches"
qm listsnapshot 101
qm clone 101 102 --name srv-app02 --full 1
```

Een snapshot terugzetten of verwijderen (let op: bij `rollback` verlies je alle wijzigingen na het snapshot-moment):

```bash danger admin
qm rollback 101 voor-update
qm delsnapshot 101 voor-update
```

Een VM definitief verwijderen (inclusief gekoppelde schijven met `--purge`):

```bash danger admin
qm destroy 102 --purge
```

### Communiceren met de QEMU Guest Agent

Als `qemu-guest-agent` in de VM is geïnstalleerd en ingeschakeld, kun je de status en IP-adressen opvragen:

```bash safe admin
qm agent 101 ping
qm agent 101 network-get-interfaces
```

## Basiscommando's voor LXC-containers (`pct`)

### Overzicht en levenscyclus

```bash safe admin
pct list
pct status 201
pct config 201
```

```bash change admin
pct start 201
pct shutdown 201
```

### Direct een shell of enkel commando in de container uitvoeren

```bash change admin
pct enter 201
pct exec 201 -- df -h
```

### Snapshots en verwijderen van containers

```bash change admin
pct snapshot 201 voor-config
pct listsnapshot 201
```

```bash danger admin
pct rollback 201 voor-config
pct destroy 201 --purge
```

## Opslag en cluster controleren

Naast `qm` en `pct` zijn deze twee hostcommando's handig bij diagnose:

```bash safe admin
pvesm status
pvecm status
```

- `pvesm status` toont alle gekoppelde storage-pools (lokaal, LVM-thin, ZFS, NFS, iSCSI, Ceph) en het vrije percentage.
- `pvecm status` toont de clusterstatus en het quorum (alleen relevant bij een cluster met meerdere nodes).

## Voorbeelduitvoer

Voorbeeld van `qm list` en `pct list` op host `pve-01`:

```text output
      VMID NAME                 STATUS     MEM(MB)    BOOTDISK(GB) PID
       100 tmpl-ubuntu24        stopped    2048              20.00 0
       101 srv-dc01             running    4096              60.00 2841
       102 srv-app01            running    8192              80.00 3109
```

```text output
VMID       Status     Lock         Name
201        running                 ct-dns01
202        stopped                 ct-proxy01
```

## Veelvoorkomende fouten

- **VM of container is vergrendeld (`Lock: backup` of `Lock: migrate`):** Na een afgebroken back-up of snapshot weigert `qm` acties. Controleer eerst of er echt geen back-uptaak meer loopt (`ps aux | grep vzdump`) en verwijder de lock pas daarna met `qm unlock <vmid>` of `pct unlock <ctid>`.
- **`qm shutdown` werkt niet en loopt vast in een timeout:** De `qemu-guest-agent` ontbreekt in de VM of ACPI-shutdown is geblokkeerd. Installeer de guest-agent in het gast-OS en schakel deze in bij de VM-opties.
- **Snapshots gebruiken als permanente back-up:** Snapshots leven op dezelfde schijf/storage als de VM en groeien door. Gebruik snapshots alleen kortstondig (bijv. voor een update) en maak echte back-ups met `vzdump` of Proxmox Backup Server (PBS).
- **Webinterface onbereikbaar op poort 8006:** Controleer op de host of `pveproxy` en `pvedaemon` draaien met `systemctl status pveproxy pvedaemon`.

## Controle achteraf

1. Controleer met `qm list` of `pct list` dat de gewenste VM's en containers de status `running` hebben en geen openstaande `Lock` tonen.
2. Controleer met `pvesm status` of geen enkele storage-pool bijna vol zit (zeker bij LVM-thin of ZFS).
3. Verwijder tijdelijke snapshots zodra een update of wijziging succesvol is getest.

***

---
id: windows-admin-center-concept
title: Windows Admin Center (WAC): concept, architectuur en beheer
category: windows-server
subcategory: Serverbeheer
description: Uitleg over Windows Admin Center (WAC): wat het is, hoe de agentloze architectuur over WinRM en PowerShell werkt, vergelijking met Server Manager en RDP, en beveiligingstips.
kind: concept
platform: Windows Server 2016/2019/2022/2025, Windows 10/11
difficulty: beginner
tech: [Windows Admin Center, Windows Server, WinRM, PowerShell]
tags: [windows admin center, wac, serverbeheer, remote management, winrm, powershell remoting, server core, server manager, rsat, mmc, gateway, https, rbac, hybrid, azure]
wp: [B1-K1-W2, B1-K3-W1, B1-K3-W2, P2-K1-W2]
related: [windows-server-rollen-installeren, powershell-remoting-invoke-command, remote-desktop-inschakelen-gebruiken, server-prestaties-get-counter-perfmon, windows-firewall-regels]
status: official
errorcodes: []
source: Microsoft Learn - Windows Admin Center Overview | https://learn.microsoft.com/en-us/windows-server/manage/windows-admin-center/overview | official | niet live gecontroleerd (2026-12)
---
## Doel

**Windows Admin Center (WAC)** is Microsofts moderne, browsergebaseerde beheeromgeving voor Windows Server, Windows-clients, Hyper-V en Failover Clusters. Het vervangt geen Active Directory-beheertools op grote schaal, maar bundelt vrijwel alle lokale serverbeheertools (zoals Server Manager, Computer Management, Event Viewer, Disk Management en Performance Monitor) op één centrale plek, zonder dat je via RDP op elke server hoeft in te loggen.

## Hoe werkt de architectuur?

Windows Admin Center werkt **agentloos** op de beheerde servers en bestaat uit twee lagen:

1. **WAC-gateway (webservice):** Geïnstalleerd op een centrale beheerserver (Windows Server) of lokaal op een beheerwerkstation (Windows 10/11). Beheerders openen de webinterface met een moderne browser (Edge/Chrome) over **HTTPS**.
2. **Beheerverbinding naar doelservers:** De WAC-gateway communiceert op de achtergrond via **Remote PowerShell en WMI/CIM over WinRM** (standaard TCP-poort **5985** voor HTTP met Kerberos-encryptie of **5986** voor HTTPS) met de beheerde servers.

Omdat elke klik in de webinterface onder water een PowerShell-commando uitvoert, kun je in veel schermen van WAC zelfs het bijbehorende PowerShell-script bekijken en kopiëren voor eigen automatisering.

> [!VERIFIEER] Microsoft heeft Windows Admin Center doorontwikkeld (o.a. de gemoderniseerde gateway-architectuur / v2). Controleer de actuele systeemvereisten, ondersteunde OS-versies en installatie-opties op Microsoft Learn voordat je WAC in productie uitrolt.

## Vergelijking: WAC versus Server Manager, RSAT en RDP

| Beheermethode | Sterke punten | Nadelen / beperkingen |
| --- | --- | --- |
| **Windows Admin Center (WAC)** | Centrale webinterface, werkt uitstekend met **Server Core**, geen agent op doelservers, directe koppeling met Azure-diensten | Vereist WinRM-configuratie en goed certificaatbeheer op de gateway |
| **Server Manager / RSAT (MMC)** | Bekende Windows-consoles, sterk voor AD-beheer (ADUC, GPMC, DNS, DHCP) | Versnipperd over veel losse vensters; vereist RSAT op beheerwerkstation |
| **Remote Desktop (RDP)** | Volledige grafische desktop van de server | Hoog aanvalsvlak, belast servergeheugen, werkt niet prettig op Server Core, slecht schaalbaar bij veel servers |
| **PowerShell Remoting (CLI)** | Snelst, volledig automatiseerbaar, ideaal voor bulkacties | Geen visuele grafieken of klik-interface voor ad-hoc inspectie |

## Installatiemodellen

- **Lokale installatie (Windows 10/11):** Snel voor een individuele beheerder in een lab of klein netwerk. De browser verbindt met `https://localhost:<poort>`.
- **Gateway-server (Windows Server):** Aanbevolen voor teams. Eén toegewijde beheerserver verzorgt de webinterface voor alle beheerders (bijv. `https://wac.contoso.local`).
- **High Availability Gateway:** WAC op een Windows Failover Cluster voor omgevingen waar de beheerinterface zelf ook redundant moet zijn.

## Voorbereiding op beheerde servers (WinRM)

Op moderne Windows Server-versies staat WinRM standaard aan, maar bij problemen of Windows-clients controleer en activeer je WinRM via PowerShell:

```powershell safe admin
Test-WSMan -ComputerName srv-app01.contoso.local
```

```powershell change admin
Enable-PSRemoting -Force
```

Voorbeeld van een geslaagde `Test-WSMan`-controle:

```text output
wsmid           : http://schemas.dmtf.org/wbem/wsman/identity/1/wsmanidentity.xsd
ProtocolVersion : http://schemas.dmtf.org/wbem/wsman/dmtf/wsman/1.0
ProductVendor   : Microsoft Corporation
ProductVersion  : OS: 0.0.0 SP: 0.0 Stack: 3.0
```

## Beveiligingsaandachtspunten

1. **Gebruik een vertrouwd TLS-certificaat:** Kies bij installatie op een gateway-server niet voor het standaard zelfondertekende certificaat (dat verloopt snel en geeft browserwaarschuwingen), maar gebruik een certificaat van je eigen interne CA (AD CS).
2. **Beperk firewalltoegang:** Sta HTTPS-toegang tot de WAC-gateway alleen toe vanuit het beheernetwerk (management-VLAN), en sta WinRM (5985/5986) op doelservers alleen toe vanaf het IP-adres van de WAC-gateway.
3. **Gebruik het juiste account en RBAC:** Laat beheerders inloggen met hun eigen beheeraccount (geen gedeelde Administrator) zodat acties traceerbaar zijn in de logboeken.
4. **Gebruik Kerberos in een AD-domein:** Verbind servers via hun FQDN (bijv. `srv-app01.contoso.local`) in plaats van IP-adres, zodat Kerberos-authenticatie werkt zonder dat je onveilige `TrustedHosts`-uitzonderingen hoeft toe te voegen.

## Veelvoorkomende fouten

- **Verbinden op IP-adres in plaats van FQDN:** Kerberos werkt alleen met hostnamen/FQDN's. Verbinding via IP-adres mislukt met een WinRM-authenticatie- of TrustedHosts-fout.
- **WinRM geblokkeerd door Windows Firewall:** Vooral als het netwerkprofiel op de doelserver per ongeluk op *Public* staat in plaats van *Domain* of *Private*, blokkeert de firewall WinRM.
- **WAC installeren op een domeincontroller:** Microsoft raadt dit af om het aanvalsvlak van de DC klein te houden; gebruik een aparte member server als gateway.
- **Verouderde browser of geblokkeerde WebSockets:** WAC gebruikt WebSockets voor live grafieken en de ingebouwde PowerShell/RDP-weergave; een reverse proxy die WebSockets niet doorgeeft breekt deze functies.

## Controle achteraf

1. Open de WAC-webinterface via de FQDN (`https://wac.contoso.local`) en controleer dat het browsercertificaat geldig en vertrouwd is.
2. Voeg een testserver toe op FQDN en open **Overview**, **Services** en **Event Viewer** om te verifiëren dat WinRM en de rechten correct werken.
3. Controleer dat een gebruiker zonder beheerrechten geen toegang krijgt tot de WAC-gateway of de gekoppelde servers.
