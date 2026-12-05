---
id: linux-lvm-basis-oefenen
title: LVM: PV, VG en LV aanmaken (veilig oefenen met loopdevices)
category: linux
subcategory: Opslag
description: De LVM-lagen (PV, VG, LV) begrijpen en een logisch volume aanmaken, formatteren en mounten, geoefend op loopdevices zodat er geen echte schijf geraakt wordt.
kind: procedure
platform: Ubuntu Server 22.04/24.04 LTS; Debian
version: Ubuntu Server 22.04 LTS en 24.04 LTS (pakket lvm2); Debian 12 vergelijkbaar
difficulty: gevorderd
tech: [Linux, LVM, lvm2, ext4]
tags: [lvm, lvm2, pvcreate, vgcreate, lvcreate, pv, vg, lv, physical volume, volume group, logical volume, loopdevice, losetup, schijf, disk, opslag, storage, mkfs, ext4, volumebeheer]
wp: [B1-K2-W1, B1-K2-W2]
related: [linux-lvm-uitbreiden-lvextend-resize2fs, linux-schijfbeheer-lsblk-df-du, linux-mount-fstab, linux-mdadm-software-raid]
rights: sudo/root nodig voor alle LVM-commando's
status: general
errorcodes: [Device excluded by a filter, Volume group not found, Insufficient free space]
source: lvm(8) en lvcreate(8) man-pagina's | https://manpages.debian.org/bookworm/lvm2/lvm.8.en.html | general | niet live gecontroleerd
---

## Doel

LVM (Logical Volume Manager) legt een flexibele laag tussen fysieke schijven en bestandssystemen. Je groepeert schijven in een pool en snijdt daar volumes uit die je later kunt vergroten. Dit artikel laat de opbouw zien op loopdevices (bestanden die als schijf dienen), zodat je zonder risico oefent.

## Concept: drie lagen

| Laag | Afkorting | Betekenis | Commando's |
|---|---|---|---|
| Physical Volume | PV | Een schijf of partitie die LVM mag gebruiken | `pvcreate`, `pvs`, `pvdisplay` |
| Volume Group | VG | Pool opgebouwd uit een of meer PV's | `vgcreate`, `vgs`, `vgextend` |
| Logical Volume | LV | Een volume uit de pool, hierop komt het bestandssysteem | `lvcreate`, `lvs`, `lvextend` |

Een LV verschijnt als `/dev/<vg>/<lv>` en ook als `/dev/mapper/<vg>-<lv>`.

## Wanneer gebruik je dit?

- Je wilt een volume later kunnen vergroten zonder herpartitioneren.
- Je wilt meerdere schijven als een pool beheren.
- Je wilt eerst de werking begrijpen voordat je een productieserver aanpast.

## Commando's

Oefenschijven maken (wijzigt iets, geen echte schijf geraakt):

```bash change admin
truncate -s 1G /tmp/lvmtest1.img
truncate -s 1G /tmp/lvmtest2.img
losetup --find --show /tmp/lvmtest1.img
losetup --find --show /tmp/lvmtest2.img
```

Gebruik de loopdevices die `losetup` teruggeeft (hieronder als `/dev/loop10` en `/dev/loop11`; jouw nummers kunnen anders zijn).

LVM opbouwen (wijzigt iets op de loopdevices):

```bash change admin
pvcreate /dev/loop10 /dev/loop11
vgcreate vg_test /dev/loop10 /dev/loop11
lvcreate -n lv_data -L 1G vg_test
mkfs.ext4 /dev/vg_test/lv_data
mkdir -p /mnt/lvdata
mount /dev/vg_test/lv_data /mnt/lvdata
```

Controleren (alleen lezen):

```bash safe admin
pvs
vgs
lvs
lsblk
df -h /mnt/lvdata
```

Opruimen van de oefenomgeving (destructief voor de testdata):

```bash danger admin
umount /mnt/lvdata
lvremove /dev/vg_test/lv_data
vgremove vg_test
pvremove /dev/loop10 /dev/loop11
losetup -d /dev/loop10
losetup -d /dev/loop11
rm /tmp/lvmtest1.img /tmp/lvmtest2.img
```

## Parameters

| Optie | Betekenis |
|---|---|
| `lvcreate -n` | Naam van het logische volume |
| `lvcreate -L 1G` | Grootte in vaste eenheid |
| `lvcreate -l 100%FREE` | Grootte als percentage of aantal extents; hier alle vrije ruimte |
| `losetup --find --show` | Zoek een vrij loopdevice en toon de naam |
| `pvs` / `vgs` / `lvs` | Compacte overzichten |

## Voorbeeld

Na het opbouwen toont `lvs` het volume. Voorbeelduitvoer (waarden verschillen per systeem):

```text output
  LV      VG      Attr       LSize
  lv_data vg_test -wi-ao---- 1.00g
```

## Veelvoorkomende fouten

- `Device excluded by a filter`: het device bevat al een bestandssysteem of partitietabel, of wordt door een filter in `lvm.conf` genegeerd. Controleer met `lsblk -f`.
- `Volume group "..." not found`: verkeerde VG-naam; controleer met `vgs`.
- `Insufficient free space`: de VG heeft minder vrije extents dan je vraagt; kijk naar `VFree` in `vgs`.
- Een LV is aangemaakt maar niet te mounten: er staat nog geen bestandssysteem op; voer eerst `mkfs.ext4` uit.

## Controle achteraf

`lvs` toont het volume, `df -h /mnt/lvdata` toont het gemounte bestandssysteem. Wil je dat de mount permanent is op een echte server, voeg dan een regel toe in `/etc/fstab` en test met `mount -a` (zie het fstab-artikel).

## Waarschuwingen

> [!GEVAAR] `pvcreate` op een schijf of partitie met data maakt die data onbereikbaar. Controleer altijd eerst met `lsblk -f` dat het doeldevice leeg is en het juiste device is.

> [!TIP] Oefen in een VM of met loopdevices zoals hierboven. Neem bij een VM eerst een snapshot.

---
id: linux-lvm-uitbreiden-lvextend-resize2fs
title: LVM-volume uitbreiden met lvextend en resize2fs
category: linux
subcategory: Opslag
description: Een logisch volume vergroten wanneer de schijf vol raakt, met vgextend, lvextend en het bestandssysteem meegroeien via resize2fs of xfs_growfs.
kind: procedure
platform: Ubuntu Server 22.04/24.04 LTS; Debian
version: Ubuntu Server 22.04 LTS en 24.04 LTS (lvm2, e2fsprogs)
difficulty: gevorderd
tech: [Linux, LVM, ext4, resize2fs, xfs]
tags: [lvextend, vgextend, resize2fs, xfs_growfs, lvm uitbreiden, schijf vol, disk full, ubuntu-vg, ubuntu-lv, vergroten, grow, extend, resize, filesystem, bestandssysteem, 100%FREE]
wp: [B1-K2-W1, B1-K2-W2]
related: [linux-lvm-basis-oefenen, linux-schijfbeheer-lsblk-df-du, linux-diagnosepad-disk-full, backup-herstelprocedure]
rights: sudo/root nodig
status: general
errorcodes: [Insufficient free space, resize2fs: Bad magic number, Filesystem at ... is already N blocks long]
source: lvextend(8) man-pagina | https://manpages.debian.org/bookworm/lvm2/lvextend.8.en.html | general | niet live gecontroleerd
source: resize2fs(8) man-pagina | https://manpages.debian.org/bookworm/e2fsprogs/resize2fs.8.en.html | general | niet live gecontroleerd
---

## Doel

Een volume dat vol raakt vergroot je met LVM zonder downtime (bij ext4 en xfs kan dit online). Je breidt eerst de LV uit en daarna het bestandssysteem erop.

## Wanneer gebruik je dit?

- `df -h` toont een volle `/` of `/var` op een LVM-server.
- Je hebt een extra schijf toegevoegd aan de VM en wilt die ruimte gebruiken.
- Een Ubuntu Server-installatie met LVM heeft ruimte in de VG die nog niet aan de LV is toegewezen.

## Commando's

Eerst kijken hoeveel ruimte er vrij is (alleen lezen):

```bash safe admin
df -h /
vgs
lvs
lsblk -f
```

Staat er vrije ruimte in de VG (kolom `VFree`), dan kun je de LV direct vergroten. Dit wijzigt iets:

```bash change admin
lvextend -L +5G /dev/vg_test/lv_data
resize2fs /dev/vg_test/lv_data
```

Alles in een stap, inclusief het bestandssysteem (`-r` doet de resize):

```bash change admin
lvextend -r -L +5G /dev/vg_test/lv_data
lvextend -r -l +100%FREE /dev/ubuntu-vg/ubuntu-lv
```

Is er geen vrije ruimte, voeg dan een nieuwe schijf of partitie toe aan de VG (wijzigt iets; controleer eerst het juiste device):

```bash change admin
pvcreate /dev/sdc
vgextend vg_test /dev/sdc
```

Voor een xfs-bestandssysteem gebruik je `xfs_growfs` op het mountpunt:

```bash change admin
xfs_growfs /mnt/data
```

## Parameters

| Optie | Betekenis |
|---|---|
| `-L +5G` | Voeg 5 GiB toe aan de huidige grootte |
| `-L 20G` | Maak de LV precies 20 GiB (zonder plus) |
| `-l +100%FREE` | Gebruik alle vrije extents van de VG |
| `-r` / `--resizefs` | Laat het bestandssysteem direct meegroeien |
| `resize2fs` | Vergroot ext2/3/4; werkt online bij vergroten |

## Voorbeeld

Een Ubuntu Server met `/dev/ubuntu-vg/ubuntu-lv` die kleiner is dan de VG. Controle voor en na:

```bash safe admin
vgs
df -h /
```

```text output
  VG        #PV #LV #SN Attr   VSize   VFree
  ubuntu-vg   1   1   0 wz--n- <48.00g 24.00g
```

Voorbeelduitvoer (waarden verschillen per systeem). Na `lvextend -r -l +100%FREE /dev/ubuntu-vg/ubuntu-lv` is `VFree` 0 en is `df -h /` groter.

## Veelvoorkomende fouten

- `Insufficient free space`: de VG heeft te weinig vrije extents; voeg een PV toe met `vgextend` of vraag minder.
- `resize2fs: Bad magic number in super-block`: het bestandssysteem is geen ext2/3/4 (bijvoorbeeld xfs). Controleer met `lsblk -f` en gebruik `xfs_growfs`.
- `df` toont geen extra ruimte: je hebt de LV vergroot maar het bestandssysteem nog niet; voer `resize2fs` uit of gebruik `-r`.
- Een VM-schijf is groter gemaakt maar LVM ziet het niet: de partitie en de PV moeten eerst mee vergroot worden (partitie uitbreiden, daarna `pvresize`). Dit is een aparte stap; controleer je situatie met `lsblk` voordat je iets wijzigt.

## Controle achteraf

`lvs` toont de nieuwe LV-grootte en `df -h` de nieuwe bestandssysteemgrootte. Draai `dmesg | tail` als er I/O-fouten verschijnen.

## Waarschuwingen

> [!WAARSCHUWING] Vergroten is relatief veilig; verkleinen niet. Een ext4-volume verkleinen (unmounten, `e2fsck -f`, `resize2fs` kleiner, daarna `lvreduce`) gaat mis als je de volgorde omdraait en dan verlies je data. xfs kan helemaal niet verkleind worden. Maak eerst een back-up.

> [!LET OP] Maak voor elke structurele wijziging een back-up of VM-snapshot.

---
id: linux-mdadm-software-raid
title: Software-RAID met mdadm (concept en basiscommando's)
category: linux
subcategory: Opslag
description: RAID-niveaus kort uitgelegd en een software-RAID1 aanmaken, controleren en na schijfuitval herstellen met mdadm.
kind: procedure
platform: Ubuntu Server 22.04/24.04 LTS; Debian
version: Ubuntu Server 22.04 LTS en 24.04 LTS (pakket mdadm)
difficulty: gevorderd
tech: [Linux, mdadm, RAID, ext4]
tags: [mdadm, raid, raid1, raid5, raid0, raid10, software raid, md0, mdstat, mirror, spiegel, schijfuitval, degraded, rebuild, array, /proc/mdstat, schijf vervangen]
wp: [B1-K2-W1, B1-K2-W2]
related: [linux-lvm-basis-oefenen, linux-schijfbeheer-lsblk-df-du, linux-mount-fstab, backup-herstelprocedure]
rights: sudo/root nodig
status: general
errorcodes: [mdadm: cannot open device, device or resource busy, degraded]
source: mdadm(8) man-pagina | https://manpages.debian.org/bookworm/mdadm/mdadm.8.en.html | general | niet live gecontroleerd
---

## Doel

Met mdadm combineer je meerdere schijven tot een array voor extra snelheid of redundantie. Dit artikel richt zich op RAID1 (spiegel) en de beheeropdrachten.

## Concept

| Niveau | Minimum schijven | Eigenschap |
|---|---|---|
| RAID0 | 2 | Striping, sneller, geen redundantie; een schijf kwijt is alles kwijt |
| RAID1 | 2 | Spiegel; een schijf mag uitvallen |
| RAID5 | 3 | Striping met pariteit; een schijf mag uitvallen |
| RAID10 | 4 | Spiegels gecombineerd met striping |

RAID is geen back-up: een verwijderd bestand is op alle schijven verwijderd.

## Wanneer gebruik je dit?

- Je wilt dat een server een schijfuitval overleeft zonder hardware-RAID-controller.
- Je moet een bestaande md-array controleren of een defecte schijf vervangen.

## Commando's

Status bekijken (alleen lezen):

```bash safe admin
cat /proc/mdstat
mdadm --detail /dev/md0
lsblk
```

Een RAID1 aanmaken op twee lege schijven (destructief voor de bestaande inhoud van die schijven):

```bash danger admin
mdadm --create /dev/md0 --level=1 --raid-devices=2 /dev/sdb /dev/sdc
mkfs.ext4 /dev/md0
mkdir -p /mnt/raid
mount /dev/md0 /mnt/raid
```

De configuratie vastleggen zodat de array bij het opstarten herkend wordt (wijzigt iets):

```bash change admin
mdadm --detail --scan >> /etc/mdadm/mdadm.conf
update-initramfs -u
```

Een defecte schijf vervangen (wijzigt iets):

```bash change admin
mdadm /dev/md0 --fail /dev/sdb
mdadm /dev/md0 --remove /dev/sdb
mdadm /dev/md0 --add /dev/sdd
```

## Voorbeeld

Een gezonde RAID1 in `/proc/mdstat`. Voorbeelduitvoer (waarden verschillen per systeem):

```text output
md0 : active raid1 sdc[1] sdb[0]
      1046528 blocks super 1.2 [2/2] [UU]
```

`[UU]` betekent dat beide schijven in orde zijn. Bij een uitgevallen schijf staat er `[U_]`.

## Veelvoorkomende fouten

- `device or resource busy`: de schijf is nog gemount of in gebruik door iets anders; controleer met `lsblk` en `mount`.
- Array staat als `degraded`: een schijf ontbreekt of is uitgevallen; vervang die en volg de rebuild in `/proc/mdstat`.
- Na reboot heet de array `md127`: de config in `mdadm.conf` ontbreekt of is niet in de initramfs geladen; voer de configstap uit.
- Per ongeluk de verkeerde schijf in `--create` gezet: data op die schijf is weg. Controleer altijd met `lsblk -f`.

## Controle achteraf

`cat /proc/mdstat` toont `[UU]`, `mdadm --detail /dev/md0` toont `State : clean`. Test het herstelproces in een VM, niet voor het eerst op een productieserver.

## Waarschuwingen

> [!GEVAAR] `mdadm --create` overschrijft metadata en maakt de oude inhoud van de schijven onbruikbaar. Gebruik het nooit op schijven waar data op staat die je nodig hebt.

> [!VERIFIEER] Controleer de exacte stappen voor het vervangen van een bootschijf (bootloader op beide schijven) in de documentatie van je versie voordat je dit op een bootarray doet.

---
id: linux-nfs-server-client
title: NFS-share delen en mounten (server en client)
category: linux
subcategory: Bestandsdeling
description: Een map delen via NFS met nfs-kernel-server en /etc/exports, en op de client mounten, inclusief permanente mount en veelvoorkomende fouten.
kind: procedure
platform: Ubuntu Server 22.04/24.04 LTS; Debian
version: Ubuntu Server 22.04 LTS en 24.04 LTS; NFS-server pakket nfs-kernel-server, client nfs-common
difficulty: gemiddeld
tech: [Linux, NFS, nfs-kernel-server, nfs-common, exportfs]
tags: [nfs, nfs-kernel-server, nfs-common, exports, exportfs, showmount, share, delen, netwerkschijf, mount, fstab, no_root_squash, rw, ro, sync, subnet]
wp: [B1-K2-W1, B1-K3-W1]
related: [linux-mount-fstab, linux-samba-share-windows, linux-ufw-firewall, linux-netwerk-ip-ss-netplan]
rights: sudo/root nodig op server en client
status: general
errorcodes: [access denied by server while mounting, mount.nfs: Connection timed out, Stale file handle]
source: exports(5) man-pagina | https://manpages.debian.org/bookworm/nfs-kernel-server/exports.5.en.html | general | niet live gecontroleerd
source: nfs(5) man-pagina | https://manpages.debian.org/bookworm/nfs-common/nfs.5.en.html | general | niet live gecontroleerd
---

## Doel

NFS deelt mappen tussen Linux/Unix-systemen over het netwerk. De server exporteert een map, de client mount die als lokale map.

## Wanneer gebruik je dit?

- Meerdere Linux-servers hebben dezelfde gedeelde data nodig (bijvoorbeeld back-ups of mediabestanden).
- Je koppelt een Linux-client aan een Linux-fileserver. Voor Windows-clients gebruik je Samba.

## Commando's

Server: pakket installeren en map delen (wijzigt iets):

```bash change admin
apt update
apt install nfs-kernel-server
mkdir -p /srv/nfs/gedeeld
chown nobody:nogroup /srv/nfs/gedeeld
chmod 755 /srv/nfs/gedeeld
```

Voeg in `/etc/exports` een regel toe (bewerk met een editor, bijvoorbeeld `sudo nano /etc/exports`):

```text
/srv/nfs/gedeeld 192.168.10.0/24(rw,sync,no_subtree_check)
```

Export activeren en controleren:

```bash change admin
exportfs -ra
systemctl restart nfs-kernel-server
```

```bash safe admin
exportfs -v
systemctl status nfs-kernel-server --no-pager
```

Client: pakket installeren, bekijken en mounten:

```bash change admin
apt install nfs-common
mkdir -p /mnt/gedeeld
mount -t nfs 192.168.10.5:/srv/nfs/gedeeld /mnt/gedeeld
```

```bash safe
showmount -e 192.168.10.5
df -h /mnt/gedeeld
```

Permanent via `/etc/fstab` (voorbeeldregel, wijzig met een editor):

```text
192.168.10.5:/srv/nfs/gedeeld  /mnt/gedeeld  nfs  defaults,_netdev  0  0
```

## Parameters

| Optie | Betekenis |
|---|---|
| `rw` / `ro` | Lezen en schrijven of alleen lezen |
| `sync` | Server bevestigt pas na schrijven naar schijf; veiliger |
| `no_subtree_check` | Voorkomt problemen bij hernoemen van bestanden |
| `no_root_squash` | Root van de client is ook root op de share; vermijd dit tenzij nodig |
| `_netdev` | Mount pas als het netwerk beschikbaar is |

## Voorbeeld

Voorbeelduitvoer (waarden verschillen per systeem) van `showmount -e`:

```text output
Export list for 192.168.10.5:
/srv/nfs/gedeeld 192.168.10.0/24
```

## Veelvoorkomende fouten

- `access denied by server while mounting`: het IP van de client valt niet binnen het subnet in `/etc/exports`.
- `Connection timed out`: firewall blokkeert NFS (tcp/2049) of de server draait niet. Controleer `ufw status` en `systemctl status`.
- `Stale file handle`: de export is op de server gewijzigd of verwijderd; unmount en mount opnieuw.
- Bestandsrechten kloppen niet: NFS (standaard) werkt met UID's en GID's; die moeten op client en server overeenkomen.
- Een foute regel in `/etc/fstab` kan het opstarten vertragen; gebruik `_netdev` en test met `mount -a`.

## Controle achteraf

Maak op de client een testbestand in de share en kijk of het op de server verschijnt. Controleer met `mount | grep nfs`.

## Waarschuwingen

> [!WAARSCHUWING] Exporteer nooit naar `*` (iedereen) op een netwerk dat je niet vertrouwt, en gebruik `no_root_squash` alleen als het echt nodig is. NFSv3 heeft standaard geen versleuteling of sterke authenticatie.

> [!VERIFIEER] Welke poorten nodig zijn verschilt tussen NFSv3 en NFSv4. Voor NFSv4 is tcp/2049 de basis; controleer dit voor jouw versie.

---
id: linux-samba-share-windows
title: Samba-share maken en koppelen vanuit Windows
category: linux
subcategory: Bestandsdeling
description: Een map delen met Samba (smb.conf), een Samba-gebruiker aanmaken en de share vanuit Windows koppelen, inclusief controle met testparm.
kind: procedure
platform: Ubuntu Server 22.04/24.04 LTS; Debian; Windows 10/11 client
version: Ubuntu Server 22.04 LTS en 24.04 LTS (pakket samba)
difficulty: gemiddeld
tech: [Linux, Samba, SMB, smbpasswd, testparm]
tags: [samba, smb, cifs, smb.conf, testparm, smbpasswd, smbclient, share, netwerkschijf, windows koppelen, net use, fileserver, delen, workgroup, smbd, nmbd]
wp: [B1-K2-W1, B1-K3-W1]
related: [linux-nfs-server-client, fileserver-agdlp-smbshare, net-use-systeemfouten-5-53-67-1219-1326, linux-ufw-firewall, linux-gebruikers-groepen-sudo]
rights: sudo/root nodig op de server
status: general
errorcodes: [NT_STATUS_ACCESS_DENIED, NT_STATUS_LOGON_FAILURE, System error 53, System error 1219]
source: Samba documentatie | https://www.samba.org/samba/docs/ | general | niet live gecontroleerd
---

## Doel

Samba laat een Linux-server meedoen als SMB-fileserver, zodat Windows-clients de map gewoon als netwerkschijf zien.

## Wanneer gebruik je dit?

- Windows-clients moeten bestanden opslaan op een Linux-server.
- Je wilt een kleine fileserver zonder Windows Server.

## Commando's

Installeren en map voorbereiden (wijzigt iets):

```bash change admin
apt update
apt install samba
mkdir -p /srv/samba/team
chgrp teamgroep /srv/samba/team
chmod 2770 /srv/samba/team
```

Een Samba-gebruiker aanmaken. De gebruiker moet al als Linux-account bestaan; het Samba-wachtwoord is apart:

```bash change admin
smbpasswd -a jan
smbpasswd -e jan
```

Voeg onderaan `/etc/samba/smb.conf` een sectie toe:

```ini
[team]
   path = /srv/samba/team
   browseable = yes
   read only = no
   valid users = @teamgroep
   create mask = 0660
   directory mask = 2770
```

Configuratie testen en herladen:

```bash safe
testparm -s
```

```bash change admin
systemctl restart smbd
```

Vanaf Windows koppelen (CMD of PowerShell):

```cmd
net use Z: \\192.168.10.5\team /user:jan
```

Vanaf Linux testen:

```bash safe
smbclient -L //192.168.10.5 -U jan
```

## Parameters

| Optie in smb.conf | Betekenis |
|---|---|
| `path` | Map die gedeeld wordt |
| `valid users` | Wie toegang heeft; `@groep` voor een groep |
| `read only = no` | Schrijven toegestaan |
| `create mask` / `directory mask` | Rechten op nieuwe bestanden en mappen |

## Voorbeeld

`smbclient -L` toont de shares. Voorbeelduitvoer (waarden verschillen per systeem):

```text output
	Sharename       Type      Comment
	---------       ----      -------
	team            Disk
	IPC$            IPC       IPC Service
```

## Veelvoorkomende fouten

- `NT_STATUS_LOGON_FAILURE`: Samba-wachtwoord niet ingesteld of verkeerd. Dit is een ander wachtwoord dan het Linux-wachtwoord; zet het opnieuw met `smbpasswd`.
- `NT_STATUS_ACCESS_DENIED` of schrijven mislukt: controleer zowel de Samba-instellingen als de Linux-bestandsrechten; beide moeten kloppen.
- Windows meldt `System error 53`: de servernaam of het IP is niet bereikbaar; controleer netwerk en firewall (tcp/445).
- Windows meldt `System error 1219`: er is al een verbinding met dezelfde server onder andere credentials; verwijder die eerst met `net use /delete`.
- `testparm` meldt fouten in `smb.conf`: los die op voordat je herstart.

## Controle achteraf

`testparm -s` geeft geen fouten, `systemctl status smbd` is actief, en vanaf Windows kun je een bestand aanmaken dat op de server verschijnt met de juiste eigenaar en groep.

## Waarschuwingen

> [!WAARSCHUWING] Gebruik geen `guest ok = yes` op shares met bedrijfsdata. Open alleen tcp/445 naar de netwerken die het nodig hebben.

> [!TIP] Voor domeinintegratie met Active Directory is meer configuratie nodig (winbind/realm). Dat valt buiten dit artikel.

---
id: linux-systemd-timers-naast-cron
title: systemd timers als alternatief voor cron
category: linux
subcategory: Services
description: Een geplande taak maken met een systemd service en timer, OnCalendar-schema's testen en timers controleren naast cron.
kind: procedure
platform: Ubuntu Server 22.04/24.04 LTS; Debian
version: systemd op Ubuntu 22.04/24.04 en Debian 12
difficulty: gemiddeld
tech: [Linux, systemd, timers, cron]
tags: [systemd timer, timer unit, oncalendar, cron alternatief, geplande taak, scheduled task, persistent, randomizeddelaysec, systemd-analyze calendar, list-timers, oneshot, back-up planning]
wp: [B1-K2-W2, P2-K1-W2]
related: [linux-systemd-unit-aanmaken, linux-cron-crontab, linux-systemctl-journalctl]
rights: sudo/root nodig voor system-brede units
status: general
errorcodes: []
source: systemd.timer(5) en systemd.time(7) man-pagina's | https://www.freedesktop.org/software/systemd/man/ | general | niet live gecontroleerd
---

## Doel

Een systemd timer start een service op een tijdstip of interval. Voordelen boven cron: uitvoer en status staan in de journal, `Persistent=` haalt gemiste runs in na een uitzetting, en je kunt afhankelijkheden en resourcelimieten gebruiken.

## Opbouw: twee bestanden

Een timer `X.timer` start standaard de service `X.service` met dezelfde naam.

```ini
# /etc/systemd/system/backup-demo.service
[Unit]
Description=Demo back-up

[Service]
Type=oneshot
ExecStart=/usr/local/bin/backup-demo.sh
```

```ini
# /etc/systemd/system/backup-demo.timer
[Unit]
Description=Dagelijkse demo back-up

[Timer]
OnCalendar=*-*-* 02:30:00
Persistent=true
RandomizedDelaySec=5min

[Install]
WantedBy=timers.target
```

De service heeft geen `[Install]`-sectie nodig; je schakelt de timer in, niet de service.

## Activeren

```bash change admin
sudo systemctl daemon-reload
sudo systemctl enable --now backup-demo.timer
```

## Schema's testen

```bash safe
systemd-analyze calendar "*-*-* 02:30:00"
systemd-analyze calendar "Mon..Fri 08:00"
systemd-analyze calendar weekly
```

De uitvoer toont onder meer `Normalized form` en `Next elapse`, zodat je ziet wanneer de timer afgaat. Andere vormen: `OnBootSec=10min` (na boot) en `OnUnitActiveSec=1h` (interval na de vorige run).

## Controleren

```bash safe
systemctl list-timers --all
systemctl status backup-demo.timer
journalctl -u backup-demo.service -n 20 --no-pager
```

Een service handmatig testen zonder te wachten:

```bash change admin
sudo systemctl start backup-demo.service
```

## Cron versus timer

| Onderwerp | cron | systemd timer |
|---|---|---|
| Gemiste run na uitstaan | Nee (anacron apart) | `Persistent=true` |
| Logging | Mail of eigen omleiding | Journal |
| Afhankelijkheden | Nee | Ja (`After=`, `Requires=`) |
| Eenvoud | Een regel | Twee bestanden |

## Veelvoorkomende fouten

- Timer gemaakt maar niet `enable --now`: staat niet in `list-timers`.
- Script zonder uitvoerrechten of zonder shebang: de service faalt; zie `journalctl -u`.
- `daemon-reload` vergeten na wijziging van een unitbestand.
- Tijdzone verwacht: `OnCalendar` gebruikt de lokale tijdzone van het systeem; controleer met `timedatectl`.

## Controle achteraf

`list-timers` toont een `NEXT`-tijd, en na de eerste run staat in de journal de uitvoer van de service met een geslaagde afloop.

---
id: linux-scp-sftp-bestanden-overzetten
title: Bestanden overzetten met scp en sftp
category: linux
subcategory: SSH
description: Bestanden veilig kopieren tussen systemen met scp en sftp, met poortopties, mappen en jump-hosts, en wanneer rsync beter is.
kind: command
platform: Ubuntu Server 22.04/24.04 LTS; Debian; OpenSSH
version: OpenSSH-client en -server
difficulty: beginner
tech: [Linux, OpenSSH, scp, sftp]
tags: [scp, sftp, ssh, bestanden kopieren, file transfer, upload, download, put, get, secure copy, rsync, port, -P, -r, bestandsoverdracht]
wp: [B1-K2-W2, B1-K1-W2]
related: [linux-ssh-sleutels, linux-ssh-config-jumphost, linux-tar-gzip-rsync-archiveren]
rights: SSH-toegang tot de doelhost
status: general
errorcodes: [Permission denied, No such file or directory, Connection refused]
source: scp(1) en sftp(1) man-pagina's | https://manpages.debian.org/ | general | niet live gecontroleerd
---

## Doel

`scp` en `sftp` gebruiken SSH voor versleutelde bestandsoverdracht. Je hebt geen extra dienst nodig als SSH al werkt.

## scp

```bash change
# lokaal -> remote
scp rapport.pdf gebruiker@192.168.10.20:/home/gebruiker/
# remote -> lokaal (punt = huidige map)
scp gebruiker@192.168.10.20:/var/log/syslog .
# hele map
scp -r ./site gebruiker@192.168.10.20:/var/www/
# andere poort (let op: hoofdletter P)
scp -P 2222 rapport.pdf gebruiker@192.168.10.20:/tmp/
# via een jump-host
scp -J jump@bastion.example.com rapport.pdf gebruiker@10.0.0.5:/tmp/
```

Een bestaand bestand met dezelfde naam op de bestemming wordt zonder waarschuwing overschreven.

> [!LET OP] Bij `scp` is de poortoptie `-P` (hoofdletter); bij `ssh` is het `-p`.

## sftp

Sftp is interactief en handig om te bladeren.

```bash safe
sftp gebruiker@192.168.10.20
```

Binnen de sftp-sessie:

| Commando | Doel |
|---|---|
| `ls`, `cd`, `pwd` | Op de remote kant |
| `lls`, `lcd`, `lpwd` | Op de lokale kant |
| `get bestand` | Downloaden |
| `put bestand` | Uploaden |
| `mget *.log` / `mput *.txt` | Meerdere bestanden |
| `bye` of `exit` | Afsluiten |

## Wanneer rsync?

Voor grote mappen, hervatten en alleen verschillen overzetten is `rsync -av` over SSH beter dan `scp`. Zie het artikel over tar, gzip en rsync.

## Veelvoorkomende fouten

- `Permission denied (publickey,password)`: verkeerde gebruiker, sleutel of wachtwoord; zie het SSH-sleutelsartikel.
- `Permission denied` bij schrijven: de doelmap is niet schrijfbaar voor die gebruiker; kopieer naar de eigen homemap en verplaats met sudo.
- `No such file or directory`: pad klopt niet. Bij `scp` met `:` zonder pad wordt de homemap gebruikt.
- `Connection refused`: SSH luistert niet op die poort of firewall blokkeert.

## Controle achteraf

Controleer grootte en eventueel hash aan beide kanten:

```bash safe
sha256sum rapport.pdf
ssh gebruiker@192.168.10.20 sha256sum /home/gebruiker/rapport.pdf
```

De hashes moeten gelijk zijn.

---
id: linux-ssh-config-jumphost
title: SSH-config en jump-hosts (ProxyJump)
category: linux
subcategory: SSH
description: Verbindingen vastleggen in ~/.ssh/config met aliassen, sleutels en een jump-host (bastion) via ProxyJump of ssh -J.
kind: reference
platform: Ubuntu Server 22.04/24.04 LTS; Debian; OpenSSH
version: OpenSSH-client (ProxyJump vanaf OpenSSH 7.3)
difficulty: gemiddeld
tech: [Linux, OpenSSH, ssh_config]
tags: [ssh config, ~/.ssh/config, proxyjump, jump host, jumphost, bastion, ssh -J, alias, identityfile, host, hostname, port, bastion host, multi-hop]
wp: [B1-K2-W2, P2-K2-W1]
related: [linux-ssh-sleutels, linux-scp-sftp-bestanden-overzetten, linux-ssh-tunnels-poortdoorsturing]
rights: Geen; werkt per gebruiker
status: general
errorcodes: [Bad owner or permissions, Permission denied (publickey), Could not resolve hostname]
source: ssh_config(5) en ssh(1) man-pagina's | https://manpages.debian.org/ | general | niet live gecontroleerd
---

## Doel

Met `~/.ssh/config` typ je `ssh web1` in plaats van een lang commando met gebruiker, poort en sleutel. Met `ProxyJump` bereik je servers die alleen via een bastion bereikbaar zijn.

## Voorbeeldbestand

```text
# ~/.ssh/config
Host bastion
    HostName bastion.example.com
    User jump
    Port 22
    IdentityFile ~/.ssh/id_ed25519

Host web1
    HostName 10.0.0.5
    User gebruiker
    IdentityFile ~/.ssh/id_ed25519
    ProxyJump bastion

Host *
    ServerAliveInterval 60
```

Het bestand moet van jou zijn en niet door anderen schrijfbaar:

```bash change
chmod 600 ~/.ssh/config
```

## Gebruiken

```bash safe
ssh web1
scp rapport.pdf web1:/tmp/
```

Zonder configbestand kan het ook eenmalig met `-J`:

```bash safe
ssh -J jump@bastion.example.com gebruiker@10.0.0.5
```

Meerdere hops scheid je met een komma: `-J hop1,hop2`.

## Handige opties

| Optie | Betekenis |
|---|---|
| `HostName` | Echte naam of IP |
| `User`, `Port` | Gebruiker en poort |
| `IdentityFile` | Privésleutel voor deze host |
| `IdentitiesOnly yes` | Alleen die sleutel aanbieden (voorkomt te veel sleutelpogingen) |
| `ProxyJump` | Eerst via een andere host |
| `ServerAliveInterval` | Houdt een verbinding open met keepalives |

## Debuggen

```bash safe
ssh -v web1
ssh -G web1
```

`ssh -G` toont de uiteindelijk toegepaste configuratie voor die host zonder te verbinden.

## Veelvoorkomende fouten

- `Bad owner or permissions on ~/.ssh/config`: pas eigenaar en modus aan (`chmod 600`).
- `Could not resolve hostname`: `HostName` fout of DNS ontbreekt.
- `Permission denied (publickey)`: sleutel staat niet in `authorized_keys` van de doelhost of er wordt een andere sleutel aangeboden.
- Eerste match wint: bij meerdere `Host`-blokken telt per optie de eerste gevonden waarde; zet specifieke hosts boven `Host *`.

## Controle achteraf

`ssh -G web1` toont `proxyjump bastion` en `ssh web1` brengt je op de doelhost zonder handmatig twee keer in te loggen.

> [!TIP] Een bastion is een belangrijk beveiligingspunt: beperk wie erop mag, gebruik sleutels en log de toegang.

---
id: linux-dnsmasq-dns-cache-server
title: Lokale DNS-server en cache met dnsmasq
category: linux
subcategory: Netwerkdiensten
description: Een lichte DNS-forwarder met cache en eigen hostnamen opzetten met dnsmasq, inclusief het poort 53-conflict met systemd-resolved en controle met dig.
kind: procedure
platform: Ubuntu Server 22.04/24.04 LTS; Debian
version: Pakket dnsmasq uit de Ubuntu/Debian-repositories
difficulty: gemiddeld
tech: [Linux, dnsmasq, DNS, systemd-resolved]
tags: [dns, dnsmasq, dns-server, dns cache, forwarder, nameserver, port 53, poort 53, hostnaam, lokale dns, split dns, dig, resolver, bind9 alternatief, address=, local domain]
wp: [B1-K2-W1, B1-K2-W2]
related: [linux-systemd-resolved-dns-hosts, linux-ss-lsof-poortcontrole, linux-netplan-voorbeelden]
rights: sudo/root nodig
status: general
errorcodes: [failed to create listening socket for port 53 Address already in use, NXDOMAIN, SERVFAIL, REFUSED]
source: dnsmasq man-pagina en documentatie | https://thekelleys.org.uk/dnsmasq/doc.html | general | niet live gecontroleerd
---

## Doel

`dnsmasq` is een kleine DNS-forwarder met cache. Handig voor een klein netwerk of lab: clients vragen aan jouw server, de server stuurt onbekende vragen door naar een upstream-resolver en onthoudt de antwoorden. Je kunt er ook eigen namen mee aanmaken. Voor een volwaardige autoritatieve DNS-server met zones is `bind9` de gebruikelijke keuze; dat valt buiten dit artikel.

## Installeren

```bash change admin
sudo apt update
sudo apt install dnsmasq
```

Op Ubuntu draait al `systemd-resolved` met een stub-listener op `127.0.0.53:53`. Dnsmasq kan dan niet op alle adressen luisteren. De nette oplossing is dnsmasq aan een specifiek IP-adres binden.

## Configuratie

Maak een eigen bestand in `/etc/dnsmasq.d/` in plaats van het hoofdbestand te wijzigen.

```ini
# /etc/dnsmasq.d/lab.conf
listen-address=192.168.10.2
bind-interfaces
domain-needed
bogus-priv
no-resolv
server=1.1.1.1
server=9.9.9.9
cache-size=1000
local=/lab.lan/
domain=lab.lan
address=/app.lab.lan/192.168.10.20
```

| Optie | Betekenis |
|---|---|
| `listen-address` + `bind-interfaces` | Alleen op dit IP luisteren; voorkomt conflict met de stub op 127.0.0.53 |
| `domain-needed` | Geen vragen zonder punt (kale hostnamen) doorsturen naar upstream |
| `bogus-priv` | Reverse-lookups voor privé-ranges niet doorsturen |
| `no-resolv` | Niet `/etc/resolv.conf` als upstream gebruiken; alleen de `server=`-regels |
| `local=/lab.lan/` | Dit domein wordt alleen lokaal beantwoord |
| `address=/naam/ip` | Vaste naam naar IP, ook voor subdomeinen van die naam |

Controleer de syntaxis voor je herstart:

```bash safe
dnsmasq --test
```

```text output
dnsmasq: syntax check OK.
```

```bash change admin
sudo systemctl restart dnsmasq
sudo systemctl enable dnsmasq
```

## Testen

```bash safe
dig @192.168.10.2 app.lab.lan +short
dig @192.168.10.2 example.com
```

Voorbeeld van een verwacht antwoord (IP is voorbeeldwaarde):

```text output
192.168.10.20
```

Een tweede `dig` direct na de eerste toont een lagere `Query time` wanneer het antwoord uit de cache komt.

## Veelvoorkomende fouten

- `failed to create listening socket for port 53: Address already in use`: een andere dienst (vaak `systemd-resolved`) bezet de poort. Gebruik `listen-address` plus `bind-interfaces`, en controleer met `ss -lntup`.
- `NXDOMAIN` voor een eigen naam: de `address=`-regel staat niet in een geladen bestand of dnsmasq is niet herstart.
- `SERVFAIL`/time-outs naar buiten: de upstream-servers zijn niet bereikbaar vanaf de server.
- Clients gebruiken nog de oude DNS-server: pas DHCP-opties of netplan aan zodat clients jouw IP krijgen.

## Controle achteraf

- `systemctl status dnsmasq` is actief en `ss -lntup | grep :53` toont dnsmasq op jouw IP.
- `dig @<server-ip>` geeft antwoord voor een eigen en een externe naam.
- Open poort 53 (udp en tcp) alleen naar het eigen netwerk; een open resolver op internet is een risico.

> [!WAARSCHUWING] Zet een DNS-server met cache nooit open voor het internet. Beperk toegang met een firewall.

> [!VERIFIEER] Controleer na installatie op jouw Ubuntu-versie of het poortconflict met systemd-resolved optreedt; het gedrag hangt af van de versie en de configuratie.

---
id: linux-dhcp-server-isc
title: DHCP-server met isc-dhcp-server (scope, reserveringen en leases)
category: linux
subcategory: Netwerkdiensten
description: Een IPv4 DHCP-server met isc-dhcp-server opzetten met een scope, vaste reserveringen en controle van leases, met aandacht voor de einde-levensduur van ISC DHCP.
kind: procedure
platform: Ubuntu Server 22.04/24.04 LTS; Debian
version: Pakket isc-dhcp-server; beschikbaarheid per release controleren
difficulty: gemiddeld
tech: [Linux, DHCP, isc-dhcp-server, dhcpd]
tags: [dhcp, dhcpd, isc-dhcp-server, scope, lease, reservering, reservation, fixed-address, range, router option, dns option, ip toewijzen, kea, dnsmasq, bootp]
wp: [B1-K2-W1, B1-K2-W2]
related: [linux-netplan-voorbeelden, linux-ss-lsof-poortcontrole]
rights: sudo/root nodig; server heeft een vast IP in het te bedienen subnet
status: unverified
errorcodes: [No subnet declaration for, Not configured to listen on any interfaces]
source: dhcpd.conf(5) man-pagina | https://manpages.debian.org/ | unverified | niet live gecontroleerd
---

## Doel

Een DHCP-server deelt IP-adressen en opties (gateway, DNS, domein) uit. Dit artikel gebruikt `isc-dhcp-server`. ISC heeft dit pakket als end-of-life aangemerkt en Kea als opvolger genoemd. Voor een lab of bestaande omgeving werkt het nog; voor nieuwe productie-installaties kijk je naar Kea of naar `dnsmasq` (zie het DNS-artikel).

> [!LET OP] Twee DHCP-servers in hetzelfde netwerk geven conflicten. Oefen in een apart, geïsoleerd netwerk of VM-netwerk, niet op het kantoornetwerk.

## Voorwaarden

- De server heeft een statisch IP op de interface die bediend wordt (bijvoorbeeld `192.168.10.2/24` op `ens18`).
- Je weet welk bereik vrij is voor dynamische uitgifte.

## Installeren en interface kiezen

```bash change admin
sudo apt update
sudo apt install isc-dhcp-server
```

Zet in `/etc/default/isc-dhcp-server` de interface:

```ini
INTERFACESv4="ens18"
INTERFACESv6=""
```

## Configuratie

```text
# /etc/dhcp/dhcpd.conf
default-lease-time 3600;
max-lease-time 7200;
authoritative;

subnet 192.168.10.0 netmask 255.255.255.0 {
  range 192.168.10.100 192.168.10.200;
  option routers 192.168.10.1;
  option domain-name-servers 192.168.10.2;
  option domain-name "lab.lan";
}

host printer1 {
  hardware ethernet 00:11:22:33:44:55;
  fixed-address 192.168.10.50;
}
```

Houd reserveringen (`fixed-address`) buiten de `range`. Controleer de syntaxis:

```bash safe admin
sudo dhcpd -t -cf /etc/dhcp/dhcpd.conf
```

Start de dienst:

```bash change admin
sudo systemctl restart isc-dhcp-server
sudo systemctl enable isc-dhcp-server
```

## Leases bekijken

```bash safe admin
sudo tail -n 30 /var/lib/dhcp/dhcpd.leases
sudo journalctl -u isc-dhcp-server -n 30 --no-pager
```

In het logboek zie je regels met DHCPDISCOVER, DHCPOFFER, DHCPREQUEST en DHCPACK wanneer een client een adres krijgt.

## Veelvoorkomende fouten

- `No subnet declaration for ens18 (192.168.10.2)`: de server heeft geen IP in het subnet dat in `dhcpd.conf` staat; controleer interface en subnetdefinitie.
- `Not configured to listen on any interfaces`: `INTERFACESv4` is leeg of fout.
- Clients krijgen niets: firewall blokkeert udp 67, of de client zit in een ander VLAN zonder DHCP-relay.
- Dubbele adressen: reserveringen liggen binnen de `range` of een tweede DHCP-server is actief.

## Controle achteraf

- `systemctl status isc-dhcp-server` actief.
- Een testclient krijgt een adres uit de range, de juiste gateway en DNS (`ip -4 addr`, `resolvectl status`).
- De reservering levert altijd hetzelfde adres aan het opgegeven MAC-adres.

> [!VERIFIEER] Controleer of `isc-dhcp-server` beschikbaar is op jouw release (`apt policy isc-dhcp-server`) en wat de ondersteuningsstatus is. Voor Kea gelden andere bestanden (JSON-configuratie); die staan hier niet beschreven.

---
id: linux-logrotate-logbeheer
title: Logbestanden roteren met logrotate
category: linux
subcategory: Logging
description: Logrotate configureren voor eigen applicatielogs met rotatie, compressie en bewaartermijn, en testen met een droge run.
kind: procedure
platform: Ubuntu Server 22.04/24.04 LTS; Debian
version: Pakket logrotate (standaard geinstalleerd)
difficulty: gemiddeld
tech: [Linux, logrotate, logs]
tags: [logrotate, log rotatie, logs, compress, rotate, daily, weekly, postrotate, copytruncate, schijf vol, /var/log, logbeheer, bewaartermijn, retention]
wp: [B1-K2-W2, B1-K3-W2]
related: [linux-diagnosepad-disk-full, linux-systemd-journal-opslagbeheer, linux-systemd-timers-naast-cron, linux-tail-less-logs-volgen]
rights: sudo/root nodig voor configuratie onder /etc
status: general
errorcodes: [error: skipping because parent directory has insecure permissions]
source: logrotate(8) man-pagina | https://manpages.debian.org/ | general | niet live gecontroleerd
---

## Doel

Logbestanden groeien en vullen op den duur de schijf. `logrotate` hernoemt, comprimeert en verwijdert oude logs volgens regels. Pakketten leveren zelf een bestand in `/etc/logrotate.d/`; voor eigen applicaties maak je er een.

## Hoe het draait

Logrotate draait normaal eens per dag, op moderne Ubuntu via een systemd timer (en op oudere opzetten via cron). Globale defaults staan in `/etc/logrotate.conf`, per applicatie in `/etc/logrotate.d/`.

```bash safe
systemctl list-timers logrotate.timer
cat /etc/logrotate.conf
```

## Voorbeeld voor een eigen applicatie

```text
# /etc/logrotate.d/myapp
/var/log/myapp/*.log {
    daily
    rotate 14
    compress
    delaycompress
    missingok
    notifempty
    create 0640 myapp adm
    postrotate
        systemctl kill -s HUP myapp.service >/dev/null 2>&1 || true
    endscript
}
```

| Regel | Betekenis |
|---|---|
| `daily` / `weekly` | Rotatie-interval |
| `rotate 14` | Houd 14 oude logs |
| `compress` / `delaycompress` | Comprimeren; de nieuwste oude log pas bij de volgende ronde |
| `missingok` | Geen fout als het log ontbreekt |
| `notifempty` | Niet roteren als het bestand leeg is |
| `create mode user group` | Nieuw leeg logbestand met deze rechten |
| `copytruncate` | Kopieer en knip het origineel af; voor apps die hun logbestand niet opnieuw openen (kan regels kosten) |
| `postrotate` ... `endscript` | Commando na rotatie, bijvoorbeeld de app laten heropenen |

## Testen

Een droge run toont wat er zou gebeuren zonder iets te wijzigen:

```bash safe admin
sudo logrotate -d /etc/logrotate.d/myapp
```

Daadwerkelijk forceren (wijzigt logbestanden):

```bash change admin
sudo logrotate -f /etc/logrotate.d/myapp
ls -l /var/log/myapp/
```

Logrotate onthoudt de laatste rotatie in een statusbestand, op Debian/Ubuntu `/var/lib/logrotate/status`.

## Veelvoorkomende fouten

- `error: skipping because parent directory has insecure permissions`: de map is schrijfbaar voor anderen. Pas rechten aan of gebruik de `su`-directive.
- Logs roteren maar de applicatie schrijft in het oude bestand: gebruik `postrotate` met een reload/HUP, of `copytruncate`.
- Er gebeurt niets: patroon klopt niet, of `notifempty` bij een leeg bestand.
- Syntaxfout in een bestand: `-d` meldt dit; los het op, anders kan de rotatie voor die regel falen.

## Controle achteraf

Er bestaan gecomprimeerde oudere logs (`.gz`), het actieve log groeit door en het aantal bewaarde bestanden is gelijk aan `rotate`.

> [!TIP] Journaldata in systemd wordt niet door logrotate beheerd; zie het artikel over journal-opslagbeheer.

---
id: linux-ssh-tunnels-poortdoorsturing
title: SSH-tunnels: -L, -R en -D (poortdoorsturing)
category: linux
subcategory: SSH
description: Verkeer veilig doorsturen via SSH met lokale (-L), remote (-R) en dynamische (-D) tunnels, bijvoorbeeld om een database of webinterface bereikbaar te maken zonder poort open te zetten.
kind: procedure
platform: Ubuntu Server 22.04/24.04 LTS; Debian; OpenSSH
version: OpenSSH-client en -server
difficulty: gevorderd
tech: [Linux, OpenSSH, tunneling, port forwarding]
tags: [ssh tunnel, ssh -L, ssh -R, ssh -D, port forwarding, poortdoorsturing, local forward, remote forward, socks proxy, tunnel, bastion, database bereiken, ssh -N, AllowTcpForwarding, LocalForward]
wp: [B1-K2-W1, P2-K2-W1]
related: [linux-ssh-config-jumphost, linux-ssh-sleutels, linux-ss-lsof-poortcontrole]
rights: SSH-toegang; poorten onder 1024 lokaal vereisen root
status: general
errorcodes: [bind: Address already in use, channel open failed: administratively prohibited, Connection refused]
source: ssh(1) en sshd_config(5) man-pagina's | https://manpages.debian.org/ | general | niet live gecontroleerd
---

## Doel

Een SSH-tunnel stuurt een TCP-poort door via een bestaande, versleutelde SSH-verbinding. Zo bereik je een dienst die alleen op `localhost` van een server luistert (bijvoorbeeld een databasebeheerpoort) zonder die poort naar het netwerk open te zetten.

## Lokale forward (-L)

Poort lokaal openen die naar een bestemming achter de SSH-server leidt.

```bash change
ssh -N -L 5433:127.0.0.1:5432 gebruiker@db.example.com
```

Betekenis: `-L lokale_poort:doelhost:doelpoort`. Het doel wordt vanuit de SSH-server gezien, dus `127.0.0.1` betekent hier de databaseserver zelf. Daarna verbind je lokaal met `127.0.0.1:5433`. `-N` voert geen commando uit; de sessie blijft alleen tunnelen.

```bash safe
psql -h 127.0.0.1 -p 5433 -U appuser appdb
```

## Remote forward (-R)

Een poort op de server openen die naar jouw machine leidt, bijvoorbeeld om tijdelijk een lokale dienst bereikbaar te maken.

```bash change
ssh -N -R 8080:127.0.0.1:3000 gebruiker@server.example.com
```

Standaard bindt de server de poort alleen op zijn loopback-adres. Verbreed dat alleen bewust (`GatewayPorts` in `sshd_config`), want dan wordt jouw lokale dienst breder zichtbaar.

## Dynamische forward (-D)

Een lokale SOCKS-proxy die al het verkeer van een applicatie door de tunnel stuurt.

```bash change
ssh -N -D 1080 gebruiker@server.example.com
```

Stel in een browser of tool een SOCKS5-proxy `127.0.0.1:1080` in.

## Tunnels in de config en op de achtergrond

```text
# ~/.ssh/config
Host dbtunnel
    HostName db.example.com
    User gebruiker
    LocalForward 5433 127.0.0.1:5432
```

```bash change
ssh -f -N dbtunnel
```

`-f` zet ssh na de authenticatie op de achtergrond. Beeindig de tunnel door het proces te stoppen (zoek het pid met `ps` of `pgrep -af "ssh -f -N"`).

## Controleren

```bash safe
ss -lntp | grep 5433
```

Je ziet een luisterende socket op `127.0.0.1:5433` met het proces `ssh`.

## Veelvoorkomende fouten

- `bind: Address already in use`: de lokale poort is bezet; kies een andere poort of stop het oude ssh-proces.
- `channel open failed: administratively prohibited`: de server staat forwarding niet toe (`AllowTcpForwarding` in `sshd_config`) of een `PermitOpen`-beperking blokkeert het doel.
- `Connection refused` bij gebruik: de dienst luistert niet op het doel (vanuit de SSH-server gezien) of verkeerde poort.
- Tunnel valt weg bij inactiviteit: gebruik `ServerAliveInterval 60` in de config.

## Controle achteraf

De lokale poort luistert, de applicatie verbindt via `127.0.0.1:<lokale poort>` en de oorspronkelijke poort is niet extern geopend.

> [!WAARSCHUWING] Tunnels kunnen firewallregels omzeilen. Gebruik ze alleen voor toegestaan beheer en beperk forwarding op servers waar dat niet nodig is.

---
id: linux-ss-lsof-poortcontrole
title: Poorten en verbindingen controleren met ss en lsof
category: linux
subcategory: Netwerk
description: Zien welke processen op welke poorten luisteren en welke verbindingen open staan met ss en lsof, inclusief geopende en verwijderde bestanden per proces.
kind: command
platform: Ubuntu Server 22.04/24.04 LTS; Debian
version: iproute2 (ss), lsof
difficulty: gemiddeld
tech: [Linux, ss, lsof, iproute2]
tags: [ss, lsof, netstat vervanger, poort, listening, luisteren, tcp, udp, verbinding, established, proces bij poort, port in use, open files, deleted files, ss -tulpn, lsof -i, poort bezet]
wp: [B1-K2-W2, B1-K1-W1]
related: [linux-netwerk-ip-ss-netplan, linux-processen-ps-top-kill, linux-open-file-limieten-troubleshooting, linux-ufw-firewall]
rights: Voor de procesnaam van andermans processen is sudo nodig
status: general
errorcodes: [Address already in use]
source: ss(8) en lsof(8) man-pagina's | https://manpages.debian.org/ | general | niet live gecontroleerd
---

## Doel

Bij "poort in gebruik", "dienst niet bereikbaar" of "schijf vol terwijl `du` niets vindt" wil je weten welk proces wat doet. `ss` toont sockets, `lsof` toont geopende bestanden (ook sockets).

## ss: luisterende poorten

```bash safe
sudo ss -tulpn
```

| Optie | Betekenis |
|---|---|
| `-t` / `-u` | TCP / UDP |
| `-l` | Alleen luisterend |
| `-p` | Toon proces (root nodig voor alle processen) |
| `-n` | Geen naamomzetting; toon poortnummers |

Voorbeeld van uitvoer (waarden verschillen per systeem):

```text output
Netid State  Recv-Q Send-Q Local Address:Port  Peer Address:Port Process
tcp   LISTEN 0      128          0.0.0.0:22         0.0.0.0:*     users:(("sshd",pid=812,fd=3))
tcp   LISTEN 0      511          0.0.0.0:80         0.0.0.0:*     users:(("nginx",pid=1021,fd=6))
```

Let op het luisteradres: `0.0.0.0` of `[::]` betekent alle interfaces, `127.0.0.1` alleen lokaal. Een dienst op `127.0.0.1` is niet van buiten bereikbaar.

## ss: verbindingen en filters

```bash safe
ss -tn state established
ss -tn dst 192.168.10.20
sudo ss -lntp 'sport = :443'
ss -s
```

`ss -s` geeft een samenvatting van het aantal sockets per status.

## lsof: wie gebruikt deze poort of dit bestand

```bash safe admin
sudo lsof -i :80
sudo lsof -i tcp -sTCP:LISTEN -P -n
sudo lsof -p 1021
sudo lsof -u gebruiker
```

`-P` voorkomt omzetting naar servicenamen, `-n` voorkomt DNS-opzoekingen.

## Verwijderde maar nog open bestanden

Een groot logbestand dat is verwijderd terwijl een proces het nog open heeft, blijft schijfruimte bezetten.

```bash safe admin
sudo lsof +L1
```

`+L1` toont open bestanden met minder dan 1 link, dus verwijderde bestanden. Herstart of herlaad het betreffende proces om de ruimte vrij te geven (herstarten is een wijziging; doe het gecontroleerd).

## Veelvoorkomende fouten

- Geen procesnaam zichtbaar: zonder `sudo` zie je alleen eigen processen.
- Verwarring tussen `0.0.0.0` en `127.0.0.1`: controleer het luisteradres voordat je de firewall verdenkt.
- `Address already in use` bij starten van een dienst: zoek met `ss -lntp` of `lsof -i :<poort>` het bezettende proces.
- Poort luistert, maar client komt er niet bij: kijk naar firewall (`ufw status`) en routering.

## Controle achteraf

Na een wijziging luistert het juiste proces op het verwachte adres en de verwachte poort, en een test vanaf een andere host (`nc -vz host poort` of `curl`) slaagt.

---
id: linux-netplan-voorbeelden
title: Netplan-voorbeelden: statisch, DHCP, VLAN en bridge
category: linux
subcategory: Netwerk
description: Werkende netplan-configuraties voor een statisch IP, DHCP, een VLAN-interface en een bridge, met veilig testen via netplan try.
kind: template
platform: Ubuntu Server 22.04/24.04 LTS
version: netplan met renderer networkd
difficulty: gemiddeld
tech: [Linux, netplan, systemd-networkd, YAML]
tags: [netplan, netwerkconfiguratie, statisch ip, static ip, dhcp, vlan, bridge, br0, netplan try, netplan apply, yaml, routes, nameservers, gateway, ethernets, renderer networkd, /etc/netplan]
wp: [B1-K2-W1, B1-K2-W2]
related: [linux-netwerk-ip-ss-netplan, linux-systemd-resolved-dns-hosts, linux-diagnosepad-geen-netwerk]
rights: sudo/root nodig; test bij voorkeur met console-toegang
status: general
errorcodes: [Invalid YAML, Permissions for are too open]
source: Netplan documentatie | https://netplan.readthedocs.io/ | general | niet live gecontroleerd
---

## Doel

Netplan beschrijft netwerkinstellingen in YAML onder `/etc/netplan/` en genereert de configuratie voor `systemd-networkd` of NetworkManager. Dit artikel geeft kant-en-klare voorbeelden.

> [!WAARSCHUWING] Een fout in de netwerkconfiguratie op afstand kan je buitensluiten. Gebruik `netplan try` en houd console- of hypervisortoegang achter de hand.

## Interfacenaam en bestaande config

```bash safe
ip -br link
ls /etc/netplan/
sudo cat /etc/netplan/*.yaml
```

De interfacenaam (hier `ens18`) verschilt per systeem. YAML is gevoelig voor inspringing: gebruik spaties, geen tabs.

## DHCP

```yaml
network:
  version: 2
  renderer: networkd
  ethernets:
    ens18:
      dhcp4: true
```

## Statisch IPv4

```yaml
network:
  version: 2
  renderer: networkd
  ethernets:
    ens18:
      dhcp4: false
      addresses:
        - 192.168.10.20/24
      routes:
        - to: default
          via: 192.168.10.1
      nameservers:
        addresses: [192.168.10.2, 1.1.1.1]
        search: [lab.lan]
```

Oudere voorbeelden gebruiken `gateway4:`; dat is verouderd ten gunste van `routes:` met `to: default`.

## VLAN-interface

```yaml
network:
  version: 2
  renderer: networkd
  ethernets:
    ens18: {}
  vlans:
    vlan20:
      id: 20
      link: ens18
      addresses:
        - 192.168.20.5/24
```

De switchpoort moet VLAN 20 taggen (trunk) naar deze server.

## Bridge (bijvoorbeeld voor VM's)

```yaml
network:
  version: 2
  renderer: networkd
  ethernets:
    ens18: {}
  bridges:
    br0:
      interfaces: [ens18]
      addresses:
        - 192.168.10.20/24
      routes:
        - to: default
          via: 192.168.10.1
      nameservers:
        addresses: [192.168.10.2]
```

Het IP-adres staat op de bridge, niet meer op de fysieke interface.

## Toepassen

Zet de bestandsrechten goed (nieuwere netplan-versies waarschuwen bij te ruime rechten) en test met een terugdraaitimer:

```bash change admin
sudo chmod 600 /etc/netplan/01-netcfg.yaml
sudo netplan try
```

`netplan try` past toe en draait automatisch terug als je niet binnen de timeout bevestigt. Bevestig met Enter. Definitief toepassen zonder timer:

```bash change admin
sudo netplan apply
```

## Veelvoorkomende fouten

- `Invalid YAML` of fout op een regelnummer: inspringing of tab in plaats van spaties.
- `Permissions for /etc/netplan/... are too open`: zet `chmod 600`.
- Twee bestanden in `/etc/netplan/` die dezelfde interface instellen: ze worden samengevoegd in bestandsvolgorde, wat tot onverwacht gedrag leidt; houd een bestand per interface of een duidelijke volgorde.
- Geen DNS na statische config: `nameservers` ontbreekt.

## Controle achteraf

```bash safe
ip -br addr
ip route
resolvectl status
ping -c 3 192.168.10.1
```

Het IP staat op de juiste interface, de default route wijst naar de gateway en DNS-servers zijn zichtbaar.

> [!VERIFIEER] Controleer de exacte bestandsnaam in `/etc/netplan/` op jouw systeem; cloud-init kan een eigen bestand (bijvoorbeeld `50-cloud-init.yaml`) beheren dat bij herstart overschreven wordt.

---
id: linux-tail-less-logs-volgen
title: Logs lezen en volgen met tail en less
category: linux
subcategory: Logging
description: Logbestanden live volgen met tail -f en rustig doorzoeken met less, inclusief zoeken, filteren en omgaan met geroteerde logs.
kind: command
platform: Ubuntu Server 22.04/24.04 LTS; Debian
version: coreutils (tail), less
difficulty: beginner
tech: [Linux, tail, less, logs]
tags: [tail, tail -f, less, logs volgen, follow, logbestand lezen, /var/log, syslog, auth.log, zoeken in log, less +F, tail -F, geroteerde logs, zcat, zless]
wp: [B1-K1-W1, B1-K2-W2]
related: [linux-troubleshooting-logs, linux-journalctl-filters, linux-zoeken-find-grep]
rights: Lezen van sommige logs vereist sudo of groeplidmaatschap (adm)
status: general
errorcodes: [Permission denied]
source: tail(1) en less(1) man-pagina's | https://manpages.debian.org/ | general | niet live gecontroleerd
---

## Doel

Bij een storing wil je de laatste regels van een log zien of live meekijken terwijl je het probleem reproduceert.

## tail

```bash safe
tail -n 50 /var/log/syslog
tail -f /var/log/nginx/error.log
tail -F /var/log/nginx/access.log
sudo tail -f /var/log/auth.log
```

| Optie | Betekenis |
|---|---|
| `-n N` | Laatste N regels |
| `-f` | Volg het bestand; stop met Ctrl+C |
| `-F` | Volg op naam, ook na rotatie of heraanmaak van het bestand |

Gebruik `-F` voor logs die door logrotate vervangen worden; `-f` blijft dan op het oude, hernoemde bestand kijken.

## Combineren met grep

```bash safe
tail -f /var/log/nginx/access.log | grep --line-buffered " 500 "
```

`--line-buffered` zorgt dat grep regels direct doorgeeft in plaats van te bufferen.

## less

`less` opent een bestand zonder het in zijn geheel te laden.

```bash safe
less /var/log/syslog
less +F /var/log/syslog
```

| Toets | Doel |
|---|---|
| Spatie / `b` | Pagina vooruit / terug |
| `G` / `g` | Einde / begin van het bestand |
| `/tekst` | Zoek vooruit; `n` volgende, `N` vorige |
| `?tekst` | Zoek achteruit |
| `F` | Volgen zoals `tail -f` (Ctrl+C om terug te keren) |
| `&tekst` | Toon alleen regels met die tekst; `&` leeg om te herstellen |
| `-S` | Lange regels niet afbreken, schakelt om |
| `q` | Afsluiten |

## Geroteerde en gecomprimeerde logs

```bash safe
ls -l /var/log/syslog*
zcat /var/log/syslog.2.gz | grep -i error
zless /var/log/syslog.2.gz
```

## Veelvoorkomende fouten

- `Permission denied`: gebruik `sudo` of word lid van de groep `adm` voor lezen van veel systeemlogs.
- `tail -f` toont niets meer na rotatie: gebruik `tail -F`.
- Pipe naar grep toont niets: buffering; gebruik `--line-buffered`.
- Verwachte logbestand bestaat niet: moderne systemen loggen veel in de journal; gebruik `journalctl` (zie het artikel over journalctl-filters).

## Controle achteraf

Je ziet nieuwe regels verschijnen op het moment dat je de handeling uitvoert die je onderzoekt, met een tijdstip dat bij jouw actie past.

---
id: linux-journalctl-filters
title: journalctl-filters: eenheid, tijd, prioriteit en boot
category: linux
subcategory: Logging
description: De systemd-journal gericht doorzoeken op service, tijdvak, prioriteit, boot en tekst, met voorbeelden voor snelle storingsanalyse.
kind: command
platform: Ubuntu Server 22.04/24.04 LTS; Debian
version: systemd journalctl
difficulty: gemiddeld
tech: [Linux, systemd, journalctl]
tags: [journalctl, journal, systemd logs, filter, -u, --since, --until, -p, prioriteit, -b, boot, -k, kernel, -f, follow, -g, grep, json, logs per service, persistent journal]
wp: [B1-K1-W1, B1-K2-W2]
related: [linux-systemctl-journalctl, linux-systemd-journal-opslagbeheer, linux-tail-less-logs-volgen, linux-dmesg-kernelmeldingen]
rights: Lezen van de volledige journal vereist sudo of lidmaatschap van groep systemd-journal of adm
status: general
errorcodes: []
source: journalctl(1) man-pagina | https://www.freedesktop.org/software/systemd/man/journalctl.html | general | niet live gecontroleerd
---

## Doel

Met de juiste filters vind je in seconden de relevante regels in plaats van door duizenden regels te scrollen.

## Per service en aantal regels

```bash safe
journalctl -u nginx.service -n 50 --no-pager
journalctl -u nginx.service -f
journalctl -u ssh.service -u nginx.service --since today
```

Op Debian en Ubuntu heet de SSH-service `ssh.service` (alias `sshd`); controleer met `systemctl status ssh`.

## Tijdvak

```bash safe
journalctl --since "1 hour ago"
journalctl --since "2026-12-01 08:00" --until "2026-12-01 09:30"
journalctl --since yesterday --until today
```

Tijden worden in de lokale tijdzone van het systeem gelezen; controleer die met `timedatectl`.

## Prioriteit

```bash safe
journalctl -p err -b
journalctl -p warning..alert --since today
```

Prioriteiten van hoog naar laag: `emerg`, `alert`, `crit`, `err`, `warning`, `notice`, `info`, `debug`. `-p err` toont `err` en ernstiger.

## Per boot

```bash safe
journalctl --list-boots
journalctl -b
journalctl -b -1
```

`-b -1` is de vorige boot, handig na een crash of onverwachte herstart. Dit werkt alleen over meerdere boots als de journal persistent is opgeslagen (map `/var/log/journal` bestaat).

## Tekst zoeken en kernel

```bash safe
journalctl -g "timeout|refused" -u myapp.service
journalctl -k
```

`-g` filtert op een patroon (regex) in het bericht; `-k` toont alleen kernelberichten.

## Uitvoerformaat

```bash safe
journalctl -u nginx.service -n 5 -o json-pretty --no-pager
journalctl -u nginx.service -r -n 20
```

`-r` draait de volgorde om (nieuwste eerst).

## Grootte van de journal

```bash safe
journalctl --disk-usage
```

Opruimen wijzigt data: zie het artikel over journal-opslagbeheer.

## Veelvoorkomende fouten

- Weinig of geen regels als gewone gebruiker: je mist rechten; gebruik `sudo` of voeg de gebruiker toe aan `systemd-journal`.
- `-b -1` geeft niets: journal is niet persistent; maak `/var/log/journal` aan en herstart `systemd-journald` (wijziging, zie opslagartikel).
- Verkeerde unitnaam: zoek met `systemctl list-units --type=service`.
- Tijden kloppen niet met verwachting: tijdzone- of UTC-verwarring.

## Controle achteraf

De gefilterde uitvoer bevat de gebeurtenis rond het tijdstip van de storing en laat de eerste foutregel zien (zoek de oudste fout, niet alleen de laatste).

---
id: linux-dmesg-kernelmeldingen
title: Kernelmeldingen lezen met dmesg
category: linux
subcategory: Logging
description: Met dmesg hardware-, driver- en schijffouten, OOM-kills en netwerkmeldingen van de kernel vinden en tijdstempels begrijpen.
kind: command
platform: Ubuntu Server 22.04/24.04 LTS; Debian
version: util-linux dmesg
difficulty: gemiddeld
tech: [Linux, dmesg, kernel]
tags: [dmesg, kernel log, kernelbericht, ring buffer, oom killer, out of memory, i/o error, disk error, usb, driver, hardware fout, dmesg -T, dmesg -w, kernel.dmesg_restrict, journalctl -k]
wp: [B1-K1-W1, B1-K2-W2]
related: [linux-journalctl-filters, linux-smartctl-schijfgezondheid-diagnose, linux-swap-geheugen-oom, linux-troubleshooting-logs]
rights: Op veel systemen is sudo nodig (kernel.dmesg_restrict)
status: general
errorcodes: []
source: dmesg(1) man-pagina | https://manpages.debian.org/ | general | niet live gecontroleerd
---

## Doel

`dmesg` toont de kernel-ringbuffer: meldingen over hardware, drivers, bestandssystemen, netwerkkaarten en de OOM-killer. Het is de eerste plek voor "schijf gooit I/O-fouten", "USB-apparaat niet herkend" of "proces plotseling gestopt".

## Basis

```bash safe
sudo dmesg | tail -n 50
sudo dmesg -T | tail -n 50
sudo dmesg --level=err,warn
sudo dmesg -w
```

| Optie | Betekenis |
|---|---|
| `-T` | Leesbare tijdstempels |
| `--level=err,warn` | Filter op ernst |
| `-w` | Live meekijken (wait) |
| `-H` | Leesbare opmaak met pager (waar ondersteund) |

> [!LET OP] De tijden van `-T` zijn omgerekend vanaf de opstarttijd en kunnen na slaapstand of suspend afwijken. Gebruik ze als indicatie, niet als bewijs van exacte tijd. Voor exacte tijden is `journalctl -k` betrouwbaarder.

## Zoeken naar bekende problemen

```bash safe
sudo dmesg -T | grep -iE "error|fail|i/o|oom|killed process"
sudo dmesg -T | grep -i "out of memory"
sudo dmesg -T | grep -iE "ext4|xfs|nvme|sd[a-z]"
```

Wat je kunt vinden:

| Zoekterm | Mogelijke betekenis |
|---|---|
| `Out of memory: Killed process` | De OOM-killer heeft een proces beëindigd door geheugentekort |
| `I/O error` met apparaatnaam | Schijf- of kabelprobleem; ga door met SMART-controle |
| `EXT4-fs error` | Bestandssysteemfout; plan een controle in onderhoudsvenster |
| `link is not ready` / `Link Down` | Netwerkkabel of poort valt weg |

## Journal als alternatief

```bash safe
journalctl -k -b
journalctl -k -b -1
```

Dit werkt ook na herstart, mits de journal persistent is.

## Veelvoorkomende fouten

- `dmesg: read kernel buffer failed: Operation not permitted`: gebruik `sudo`.
- Oude meldingen zijn al uit de buffer geroteerd: gebruik `journalctl -k`.
- Foutmelding geïnterpreteerd zonder context: kijk ook naar meldingen vlak ervoor en erna.

## Controle achteraf

Na een fix (kabel vervangen, driver bijgewerkt, geheugen toegevoegd) verschijnen de foutmeldingen niet meer bij een herhaalde test en `dmesg -w` blijft rustig.

---
id: linux-strace-basis
title: strace: systeemaanroepen van een proces volgen
category: linux
subcategory: Troubleshooting
description: Met strace zien waarom een programma hangt of faalt (ontbrekend bestand, rechten, netwerk) door zijn systeemaanroepen te volgen.
kind: command
platform: Ubuntu Server 22.04/24.04 LTS; Debian
version: Pakket strace
difficulty: gevorderd
tech: [Linux, strace, ptrace]
tags: [strace, system calls, systeemaanroepen, debuggen, proces hangt, openat, ENOENT, EACCES, strace -p, strace -f, strace -c, trace, ptrace, programma faalt, bestand niet gevonden]
wp: [B1-K2-W2, B1-K3-W2]
related: [linux-ss-lsof-poortcontrole, linux-processen-ps-top-kill, linux-diagnosepad-service-start-niet, linux-open-file-limieten-troubleshooting]
rights: Voor een bestaand proces van een andere gebruiker is sudo nodig
status: general
errorcodes: [ENOENT, EACCES, EPERM, ECONNREFUSED]
source: strace(1) man-pagina | https://manpages.debian.org/ | general | niet live gecontroleerd
---

## Doel

`strace` toont welke systeemaanroepen een proces doet en met welk resultaat. Handig als een programma zonder duidelijke foutmelding stopt: je ziet welk bestand het niet kan openen of waar het op wacht.

```bash change admin
sudo apt install strace
```

## Een commando traceren

```bash safe
strace -o /tmp/trace.txt ls /bestaat-niet
grep -E "ENOENT|EACCES" /tmp/trace.txt | tail
```

Voorbeeldregel in de uitvoer (de exacte regel verschilt per systeem):

```text output
openat(AT_FDCWD, "/bestaat-niet", O_RDONLY|O_NONBLOCK|O_CLOEXEC|O_DIRECTORY) = -1 ENOENT (No such file or directory)
```

`= -1 ENOENT` betekent dat het bestand of pad niet bestaat. `EACCES` betekent geen toegang.

## Nuttige opties

| Optie | Betekenis |
|---|---|
| `-o bestand` | Schrijf naar bestand i.p.v. scherm |
| `-f` | Volg ook kindprocessen |
| `-e trace=openat` | Alleen bepaalde aanroepen; `-e trace=file`, `-e trace=network` zijn groepen |
| `-tt` | Tijdstempel met microseconden |
| `-T` | Duur per aanroep |
| `-c` | Samenvatting: aantal aanroepen en tijd per type |
| `-p PID` | Koppel aan een draaiend proces |

## Een draaiend proces volgen

```bash safe admin
sudo strace -p 1234 -f -tt -e trace=network
```

Stop met Ctrl+C; het proces blijft doorlopen. Tracen vertraagt het proces merkbaar; doe het op een productiesysteem kort en gericht.

## Voorbeeld: waarom start de service niet?

```bash safe admin
sudo strace -f -e trace=file -o /tmp/svc.txt /usr/local/bin/mijnapp
grep -E "ENOENT|EACCES" /tmp/svc.txt | tail -n 20
```

Vaak zie je dan het configuratiebestand of de socket waar het programma naar zoekt.

## Veelvoorkomende fouten

- `ptrace: Operation not permitted`: je mag het proces niet tracen; gebruik `sudo`. Containers en hardening (ptrace-restricties) kunnen dit blokkeren.
- Zeer veel uitvoer: beperk met `-e trace=` en schrijf naar een bestand.
- ENOENT-regels zijn niet allemaal een probleem: programma's proberen vaak meerdere paden; zoek de laatste relevante mislukking vlak voor het einde.
- Gevoelige data: een trace kan wachtwoorden en tokens bevatten (read/write-aanroepen); bewaar of deel het bestand niet zonder te filteren.

## Controle achteraf

Je hebt de concrete mislukte aanroep gevonden (pad of adres met foutcode), de oorzaak aangepast (rechten, pad, configuratie) en de trace daarna toont geen fout meer op die plek.

---
id: linux-prestaties-vmstat-iostat-load
title: Prestaties meten: uptime, load average, free, vmstat en iostat
category: linux
subcategory: Prestaties
description: Load average, geheugen, CPU-wachttijd en schijfbelasting lezen met uptime, free, vmstat en iostat en bepalen of een server CPU-, geheugen- of I/O-bound is.
kind: reference
platform: Ubuntu Server 22.04/24.04 LTS; Debian
version: procps (uptime, free, vmstat), sysstat (iostat)
difficulty: gemiddeld
tech: [Linux, vmstat, iostat, free, uptime, sysstat]
tags: [load average, uptime, free, vmstat, iostat, sysstat, cpu, geheugen, swap, iowait, wa, %util, await, prestaties, performance, trage server, run queue, top, nproc, buffers cache]
wp: [B1-K2-W2]
related: [linux-processen-ps-top-kill, linux-swap-geheugen-oom, linux-diagnosepad-hoge-load, linux-smartctl-schijfgezondheid-diagnose]
rights: Geen voor de meeste commando's; sysstat installeren vereist sudo
status: general
errorcodes: []
source: uptime(1), free(1), vmstat(8) en iostat(1) man-pagina's | https://manpages.debian.org/ | general | niet live gecontroleerd
---

## Doel

Een server is "traag". Met een paar commando's bepaal je of het aan CPU, geheugen of schijf ligt.

## uptime en load average

```bash safe
uptime
nproc
```

```text output
 11:44:02 up 12 days,  3:10,  2 users,  load average: 0.52, 0.80, 1.10
```

De drie getallen zijn de gemiddelde load over 1, 5 en 15 minuten. Vergelijk ze met het aantal CPU-kernen (`nproc`):

- Load ruim onder het aantal kernen: ruimte over.
- Load rond het aantal kernen: vol.
- Load duidelijk erboven: processen wachten.

Op Linux telt load ook processen mee die wachten op schijf-I/O (ononderbreekbare slaap). Een hoge load met lage CPU-use wijst dus vaak op een I/O-probleem. Daalt de 1-minuutwaarde ten opzichte van de 15-minuutwaarde, dan loopt het probleem af.

## free

```bash safe
free -h
```

Kijk naar de kolom `available`: dat is een schatting van het geheugen dat beschikbaar is zonder te swappen. Een lage `free` met veel `buff/cache` is normaal: Linux gebruikt vrij geheugen als cache. Hoog swapgebruik (`Swap used`) met actieve swap-in/out wijst op geheugentekort.

## vmstat

```bash safe
vmstat 1 5
```

| Kolom | Betekenis |
|---|---|
| `r` | Processen die willen draaien (run queue); structureel boven aantal kernen = CPU-tekort |
| `b` | Processen in ononderbreekbare slaap (vaak I/O) |
| `si` / `so` | Swap in / uit; blijvend > 0 = geheugentekort |
| `bi` / `bo` | Blokken in/uit van schijf |
| `us` / `sy` | CPU gebruiker / kernel |
| `id` | Idle |
| `wa` | CPU wacht op I/O; hoog = schijf bottleneck |
| `st` | Gestolen door hypervisor (VM) |

De eerste regel van `vmstat` toont gemiddelden sinds opstarten; lees de volgende regels.

## iostat

```bash change admin
sudo apt install sysstat
```

```bash safe
iostat -x 1 3
```

Let op `%util` (hoe bezet het apparaat is) en de wachttijden (`await`-kolommen; de exacte kolomnamen verschillen per sysstat-versie). Een apparaat dat bijna 100 procent bezet is met hoge wachttijden is de bottleneck.

## Beslisregel

| Symptoom | Waarschijnlijke oorzaak |
|---|---|
| Hoge `us`/`sy`, hoge `r` | CPU-bound: zoek het proces met `top` of `ps` |
| Hoge `wa`, hoge `%util`, hoge `b` | I/O-bound: schijf of storage |
| Actieve `si`/`so`, lage `available` | Geheugentekort |
| Hoge `st` | De hypervisor geeft te weinig CPU aan de VM |

## Veelvoorkomende fouten

- Alleen naar `free` kijken en schrikken van lage vrije RAM: gebruik `available`.
- Eerste `vmstat`-regel als actueel lezen.
- Conclusie trekken uit een korte piek: meet over meerdere minuten en vergelijk met een normale baseline.

## Controle achteraf

Na de maatregel (proces stoppen, geheugen toevoegen, schijf vervangen) dalen load, `wa` of swap-activiteit en blijft dat stabiel over meerdere metingen.

---
id: linux-tmux-screen-sessies
title: Sessies behouden met tmux en screen
category: linux
subcategory: Shell
description: Langlopende taken laten doorlopen na het verbreken van SSH met tmux of screen, met de belangrijkste sneltoetsen om te detachen, terug te keren en te splitsen.
kind: command
platform: Ubuntu Server 22.04/24.04 LTS; Debian
version: Pakketten tmux en screen
difficulty: beginner
tech: [Linux, tmux, screen]
tags: [tmux, screen, terminal multiplexer, sessie, detach, attach, ssh verbinding weg, langlopende taak, nohup alternatief, splitsen, panes, windows, sessie hervatten, ctrl+b, ctrl+a]
wp: [B1-K2-W2, B1-K1-W2]
related: [linux-ssh-sleutels, linux-bash-sneltoetsen, linux-processen-ps-top-kill]
rights: Geen
status: general
errorcodes: [no sessions, sessions should be nested with care]
source: tmux(1) en screen(1) man-pagina's | https://manpages.debian.org/ | general | niet live gecontroleerd
---

## Doel

Als je SSH-verbinding wegvalt, stopt een lopend commando meestal mee. In `tmux` of `screen` draait de sessie op de server door en pak je hem later weer op. Ideaal voor updates, grote kopieeracties en back-ups.

## Installeren

```bash change admin
sudo apt install tmux screen
```

## tmux

```bash change
tmux new -s onderhoud
```

Je zit nu in een sessie. Alle tmux-sneltoetsen beginnen met het prefix `Ctrl+b`, gevolgd door een toets.

| Toets na `Ctrl+b` | Actie |
|---|---|
| `d` | Detach: sessie blijft draaien op de achtergrond |
| `c` | Nieuw venster |
| `n` / `p` | Volgend / vorig venster |
| `%` | Paneel splitsen links/rechts |
| `"` | Paneel splitsen boven/onder |
| pijltjes | Wisselen tussen panelen |
| `[` | Scrollen en kopieermodus; `q` om te stoppen |
| `x` | Huidig paneel sluiten (vraagt bevestiging) |

Sessies beheren vanaf de shell:

```bash safe
tmux ls
tmux attach -t onderhoud
```

Een sessie beëindigen (stopt alles daarin):

```bash danger
tmux kill-session -t onderhoud
```

## screen

```bash change
screen -S onderhoud
```

Het prefix is `Ctrl+a`.

| Handeling | Actie |
|---|---|
| `Ctrl+a` dan `d` | Detach |
| `screen -ls` | Sessies tonen |
| `screen -r onderhoud` | Weer verbinden |
| `Ctrl+a` dan `c` | Nieuw venster |
| `Ctrl+a` dan `n` | Volgend venster |

## Voorbeeld: update veilig uitvoeren

1. `tmux new -s update` en start daar `sudo apt upgrade`.
2. Valt de verbinding weg, log opnieuw in en voer `tmux attach -t update` uit.
3. Controleer de uitvoer en sluit de sessie met `exit`.

## Veelvoorkomende fouten

- `no sessions`: de sessie is al beëindigd of draait onder een andere gebruiker (ook `sudo tmux` is een andere gebruiker dan jij).
- `sessions should be nested with care, unset $TMUX to force`: je start tmux binnen tmux; gebruik `tmux attach` of ga eerst eruit.
- Taak stopte toch: je hebt `exit` gegeven of de server is herstart; sessies overleven geen reboot.
- Sneltoetsen reageren niet: je typt `Ctrl+b` en de volgende toets te snel of tegelijk; laat `Ctrl+b` los voor de volgende toets.

## Controle achteraf

`tmux ls` toont de sessie als `(attached)` of draaiend na een detach, en het proces in de sessie is nog actief na het verbreken van SSH.

---
id: linux-pipes-redirects-voorbeelden
title: Pipes en redirects: |, >, >>, 2>, tee en /dev/null
category: linux
subcategory: Shell
description: Uitvoer doorsturen en omleiden in bash met pipes en redirects, inclusief stderr, tee, here-strings en de veelgemaakte fouten met sudo en volgorde.
kind: reference
platform: Ubuntu Server 22.04/24.04 LTS; Debian; bash
version: bash 5.x
difficulty: beginner
tech: [Linux, bash]
tags: [pipe, redirect, omleiden, stdout, stderr, stdin, 2>&1, tee, /dev/null, >>, append, here string, here document, heredoc, xargs, bash, uitvoer naar bestand, file descriptor]
wp: [B1-K2-W2, P2-K1-W2]
related: [linux-tekstverwerking-awk-sed-cut-sort, linux-grep-regex-basis, linux-bash-navigatie-bestanden]
rights: Geen
status: general
errorcodes: [Permission denied, ambiguous redirect]
source: Bash Reference Manual, Redirections | https://www.gnu.org/software/bash/manual/ | general | niet live gecontroleerd
---

## Doel

Commando's combineren en uitvoer opslaan, filteren of weggooien. Dit zijn de basis voor scripts en logonderzoek.

## Drie datastromen

| Stroom | Nummer | Standaard |
|---|---|---|
| stdin | 0 | Toetsenbord |
| stdout | 1 | Scherm |
| stderr | 2 | Scherm (foutmeldingen) |

## Redirects

```bash change
ls -l /etc > lijst.txt        # stdout naar bestand (overschrijft!)
ls -l /var >> lijst.txt       # stdout toevoegen
ls /bestaat-niet 2> fouten.txt   # alleen stderr
ls /etc /bestaat-niet > uit.txt 2> fouten.txt
ls /etc /bestaat-niet > alles.txt 2>&1   # beide in een bestand
ls /etc /bestaat-niet &> alles.txt       # korte vorm in bash
```

> [!LET OP] `>` overschrijft een bestaand bestand zonder waarschuwing. Gebruik `>>` om toe te voegen.

De volgorde bij `2>&1` telt: `commando > bestand 2>&1` stuurt beide naar het bestand; `commando 2>&1 > bestand` stuurt stderr nog naar het scherm.

## Weggooien

```bash safe
find / -name "*.conf" 2>/dev/null | head
```

`/dev/null` slokt alles op. Gebruik het om "Permission denied"-ruis te verbergen, maar let op dat je echte fouten dan ook niet ziet.

## Invoer

```bash safe
sort < namen.txt
grep "fout" <<< "dit is een fout"
```

`<` leest stdin uit een bestand; `<<<` geeft een string als invoer (here-string).

## Pipes

Een pipe stuurt stdout van het ene commando naar stdin van het volgende.

```bash safe
ps aux | grep nginx
journalctl -u ssh --no-pager | tail -n 20
cat /var/log/auth.log | grep "Failed" | wc -l
```

Een pipe geeft standaard alleen stdout door; wil je ook stderr meenemen, gebruik `2>&1 |` of `|&`.

## tee: scherm en bestand tegelijk

```bash change
sudo apt update | tee update.log
echo "regel" | sudo tee /etc/mijnbestand.conf
echo "nog een regel" | sudo tee -a /etc/mijnbestand.conf
```

`tee -a` voegt toe. Het `sudo tee` patroon lost de klassieke fout op dat `sudo echo ... > /etc/bestand` faalt: de redirect wordt door je eigen shell uitgevoerd, niet door sudo.

## Here-document

```bash change
cat > /tmp/voorbeeld.conf <<'EOF'
server=1.1.1.1
cache=1000
EOF
```

Met quotes om `EOF` worden variabelen in de tekst niet uitgebreid.

## xargs

```bash safe
cat hosts.txt | xargs -n1 ping -c1
find . -name "*.log" -print0 | xargs -0 ls -l
```

## Veelvoorkomende fouten

- `Permission denied` bij `sudo echo x > /etc/bestand`: gebruik `echo x | sudo tee /etc/bestand`.
- Per ongeluk een bestand overschreven met `>`: gebruik `set -o noclobber` in je shell om dat te voorkomen of werk met `>>`.
- `ambiguous redirect`: een variabele in de bestandsnaam is leeg of bevat spaties; zet de variabele tussen aanhalingstekens.
- Bestand wordt leeg bij `sort bestand > bestand`: de shell leegt het bestand voordat `sort` leest; schrijf naar een tijdelijk bestand of gebruik `sort -o`.

## Controle achteraf

Controleer het resultaat met `cat`, `wc -l` of `ls -l` op het bestand en zorg dat foutmeldingen niet onbedoeld verdwenen zijn.

---
id: linux-tekstverwerking-awk-sed-cut-sort
title: Tekstverwerking met cut, sort, uniq, awk, sed en xargs (recepten)
category: linux
subcategory: Shell
description: Praktische recepten om kolommen te knippen, te sorteren, te tellen, te vervangen en regels te verwerken met cut, sort, uniq, awk, sed en xargs, vooral voor logs en lijsten.
kind: reference
platform: Ubuntu Server 22.04/24.04 LTS; Debian; bash
version: GNU coreutils, gawk of mawk, GNU sed
difficulty: gemiddeld
tech: [Linux, awk, sed, cut, sort, uniq, xargs]
tags: [awk, sed, cut, sort, uniq, xargs, wc, tr, head, tail, kolommen, log analyse, tellen, top ip-adressen, zoeken en vervangen, sed -i, awk -F, uniq -c, sort -nr, tekstbewerking, one-liners]
wp: [B1-K2-W2, P2-K1-W2]
related: [linux-pipes-redirects-voorbeelden, linux-grep-regex-basis, linux-zoeken-find-grep, linux-tail-less-logs-volgen]
rights: Geen; sed -i wijzigt bestanden
status: general
errorcodes: []
source: GNU coreutils-handleiding en gawk-/sed-handleidingen | https://www.gnu.org/software/coreutils/manual/ | general | niet live gecontroleerd
---

## Doel

Met kleine, combineerbare tools haal je uit logs en lijsten snel een overzicht. Alle voorbeelden gebruiken eenvoudige invoer; pas bestandsnamen aan.

## cut: kolommen knippen

```bash safe
cut -d: -f1 /etc/passwd          # gebruikersnamen
cut -d: -f1,7 /etc/passwd        # naam en shell
cut -c1-10 bestand.txt           # eerste 10 tekens
```

`-d` is het scheidingsteken, `-f` de veldnummers.

## sort en uniq: tellen

```bash safe
sort namen.txt
sort -u namen.txt                # unieke regels
sort -n getallen.txt             # numeriek
sort -nr getallen.txt            # numeriek, aflopend
sort -k2 -t, data.csv            # op tweede kolom, komma als scheiding
```

`uniq` verwijdert alleen opeenvolgende dubbelen, dus eerst sorteren.

```bash safe
sort namen.txt | uniq -c | sort -nr | head
```

Dit geeft per waarde het aantal voorkomens, hoogste eerst.

## awk: velden en berekeningen

Awk splitst elke regel standaard op witruimte; `$1` is het eerste veld, `$NF` het laatste.

```bash safe
awk '{print $1}' access.log
awk -F: '{print $1, $3}' /etc/passwd
awk -F: '$3 >= 1000 {print $1}' /etc/passwd
awk '{sum += $5} END {print sum}' data.txt
awk 'length($0) > 80' bestand.txt
```

Voorbeeld uit een webserverlog: top 5 IP-adressen (aangenomen dat het IP het eerste veld is, zoals in het standaard Nginx-/Apache-logformaat):

```bash safe
awk '{print $1}' /var/log/nginx/access.log | sort | uniq -c | sort -nr | head -5
```

## sed: zoeken en vervangen

```bash safe
sed 's/oud/nieuw/' bestand.txt          # eerste per regel
sed 's/oud/nieuw/g' bestand.txt         # alle per regel
sed -n '5,10p' bestand.txt              # regels 5 t/m 10
sed '/^#/d' config.conf                 # commentaarregels weglaten
sed '/^$/d' config.conf                 # lege regels weglaten
```

Zonder `-i` verandert `sed` het bestand niet; het schrijft naar het scherm. Met `-i` pas je het bestand ter plekke aan:

```bash change
sed -i.bak 's/oud/nieuw/g' bestand.conf
```

`-i.bak` bewaart eerst een back-up als `bestand.conf.bak`.

> [!WAARSCHUWING] `sed -i` zonder back-up op een configuratiebestand is moeilijk terug te draaien. Test eerst zonder `-i` en gebruik `-i.bak`.

## xargs: uitvoer als argumenten

```bash safe
cat hosts.txt | xargs -I{} ping -c1 {}
find . -name "*.tmp" -print0 | xargs -0 ls -l
```

`-print0` samen met `xargs -0` werkt veilig met spaties in bestandsnamen. Vervang `ls -l` pas door een verwijdercommando nadat je de lijst hebt gecontroleerd.

## Overige hulpjes

```bash safe
wc -l bestand.txt                 # aantal regels
head -n 5 bestand.txt
tail -n 5 bestand.txt
tr 'a-z' 'A-Z' < bestand.txt      # hoofdletters
```

## Veelvoorkomende fouten

- `uniq -c` zonder eerst `sort`: tellingen kloppen niet.
- Verkeerd veldscheidingsteken: log gebruikt tabs of meerdere spaties; kies `-F` bewust of gebruik de awk-standaard.
- `sed` met een `/` in het zoekpatroon: kies een ander scheidingsteken, bijvoorbeeld `sed 's|/oud|/nieuw|g'`.
- Spatie in bestandsnamen bij `xargs`: gebruik `-print0` en `-0`.

## Controle achteraf

Vergelijk steekproefsgewijs een paar regels uit het resultaat met de bron, en controleer dat het aantal regels (`wc -l`) logisch is.

---
id: linux-grep-regex-basis
title: grep en reguliere expressies: basis
category: linux
subcategory: Shell
description: Zoeken in bestanden en uitvoer met grep, met de belangrijkste opties en een korte uitleg van reguliere expressies (ankers, klassen, herhalingen) voor logs en configuratie.
kind: reference
platform: Ubuntu Server 22.04/24.04 LTS; Debian; GNU grep
version: GNU grep
difficulty: beginner
tech: [Linux, grep, regex]
tags: [grep, regex, reguliere expressies, regular expressions, egrep, grep -E, grep -r, grep -i, grep -v, patroon, zoeken in logs, ankers, tekenklassen, alternatie, grep -o, grep -c, grep -A, grep -B, grep -C]
wp: [B1-K2-W2, P2-K1-W2]
related: [linux-zoeken-find-grep, linux-tekstverwerking-awk-sed-cut-sort, linux-tail-less-logs-volgen, linux-find-recepten]
rights: Geen; sommige bestanden vragen sudo
status: general
errorcodes: [Permission denied, Binary file matches]
source: GNU grep handleiding | https://www.gnu.org/software/grep/manual/ | general | niet live gecontroleerd
---

## Doel

`grep` filtert regels die een patroon bevatten. Met reguliere expressies (regex) beschrijf je patronen in plaats van vaste tekst.

## Veelgebruikte opties

```bash safe
grep "fout" bestand.log
grep -i "fout" bestand.log          # hoofdletterongevoelig
grep -n "fout" bestand.log          # met regelnummers
grep -v "debug" bestand.log         # regels zonder 'debug'
grep -c "fout" bestand.log          # alleen het aantal regels
grep -w "root" /etc/passwd          # alleen heel woord
grep -o "[0-9]\+\.[0-9]\+\.[0-9]\+\.[0-9]\+" bestand.log   # alleen de match
grep -l "listen" /etc/nginx/conf.d/*   # alleen bestandsnamen
grep -r "password" /etc/myapp/      # recursief in een map
grep -A2 -B2 "fout" bestand.log     # 2 regels context erna en ervoor
grep -C3 "fout" bestand.log         # 3 regels context rondom
```

## Tekst versus patroon

| Optie | Betekenis |
|---|---|
| `-F` | Vaste tekst, geen regex (veilig bij speciale tekens) |
| (standaard) | Basic regex (BRE) |
| `-E` | Extended regex (ERE); handiger voor `+`, `?`, `|`, `()` |
| `-P` | Perl-regex waar beschikbaar in jouw grep-build; niet overal aanwezig |

## Regex-bouwstenen (ERE met `-E`)

| Patroon | Betekenis |
|---|---|
| `.` | Elk enkel teken |
| `*` | 0 of meer van het vorige |
| `+` | 1 of meer |
| `?` | 0 of 1 |
| `^` / `$` | Begin / einde van de regel |
| `[abc]` | Een van deze tekens |
| `[0-9]` | Een cijfer |
| `[^0-9]` | Niet een cijfer |
| `a|b` | a of b |
| `(ab)+` | Groep, een of meer keer |
| `{3}` | Precies 3 keer (bij `-E`) |
| `\.` | Een letterlijke punt |

## Voorbeelden

```bash safe
grep -E "^(ERROR|WARN)" app.log
grep -E "^[0-9]{1,3}(\.[0-9]{1,3}){3} " access.log
grep -E "Failed password for (invalid user )?[a-z]+" /var/log/auth.log
grep -vE "^\s*(#|$)" /etc/ssh/sshd_config
```

Het laatste voorbeeld toont de actieve configuratie zonder commentaar en lege regels.

## Combineren met andere tools

```bash safe
journalctl -u ssh --no-pager | grep -i "failed" | tail
ps aux | grep [n]ginx
```

De vorm `[n]ginx` voorkomt dat grep zijn eigen proces vindt.

## Veelvoorkomende fouten

- Punt als letterlijke punt bedoeld: escape met `\.`, anders matcht het elk teken.
- `+`, `?` of `|` werken niet in basic regex zoals verwacht: gebruik `grep -E`.
- Patroon met `$` of spaties zonder aanhalingstekens: de shell interpreteert het; gebruik aanhalingstekens.
- `Binary file matches`: gebruik `-a` om het toch als tekst te lezen, of `-I` om binaire bestanden over te slaan.
- Zoeken in grote mappen met `-r` is traag of toont veel ruis: beperk met `--include="*.conf"`.

## Controle achteraf

Controleer met `-c` het aantal treffers en bekijk een paar resultaten met `-n` om te zien dat het patroon niet te breed of te smal is.

---
id: linux-find-recepten
title: find-recepten: bestanden zoeken op naam, grootte, leeftijd en eigenaar
category: linux
subcategory: Shell
description: Praktische find-opdrachten om grote of oude bestanden, bestanden van een eigenaar of met bepaalde rechten te vinden en er veilig iets mee te doen met -exec en -delete.
kind: reference
platform: Ubuntu Server 22.04/24.04 LTS; Debian; GNU findutils
version: GNU findutils
difficulty: gemiddeld
tech: [Linux, find, findutils]
tags: [find, find -name, find -mtime, find -size, find -exec, find -delete, find -perm, find -user, oude bestanden, grote bestanden, schijf vol, opschonen, -print0, xargs, bestanden zoeken, find -type]
wp: [B1-K2-W2, P2-K1-W2]
related: [linux-zoeken-find-grep, linux-diagnosepad-disk-full, linux-grep-regex-basis, linux-tekstverwerking-awk-sed-cut-sort]
rights: Root nodig om alle mappen te doorzoeken
status: general
errorcodes: [Permission denied]
source: GNU findutils handleiding | https://www.gnu.org/software/findutils/manual/ | general | niet live gecontroleerd
---

## Doel

`find` doorzoekt een mapstructuur op eigenschappen. Dit artikel geeft recepten voor beheerwerk en benadrukt het veilig gebruik van `-exec` en `-delete`.

## Basis

```bash safe
find /etc -name "*.conf"
find /var/log -iname "*.LOG"
find /home -type d -name "backup*"
find /etc -maxdepth 1 -type f
```

`-type f` bestanden, `-type d` mappen, `-iname` is hoofdletterongevoelig, `-maxdepth` beperkt de diepte.

## Op grootte

```bash safe
find / -xdev -type f -size +100M 2>/dev/null
find /var -xdev -type f -size +50M -exec ls -lh {} \; 2>/dev/null
```

`-xdev` blijft op hetzelfde bestandssysteem, handig bij een volle schijf. `+100M` betekent groter dan 100 MiB.

## Op leeftijd

```bash safe
find /var/log -type f -mtime +30       # langer dan 30 dagen geleden gewijzigd
find /tmp -type f -mmin -60            # in het laatste uur gewijzigd
find /data -type f -newer referentie.txt
```

## Op eigenaar en rechten

```bash safe
find /srv -user www-data
find /home -nouser 2>/dev/null         # bestanden zonder geldige eigenaar
find / -xdev -type f -perm -4000 2>/dev/null   # setuid-bestanden
find /var/www -type f -perm /o+w       # bestanden schrijfbaar door 'other'
```

De setuid-lijst is een nuttige controle bij hardening; zie het artikel over special permissions.

## Acties: -exec en -delete

```bash change
find /var/backups -type f -name "*.tar.gz" -mtime +90 -exec ls -l {} \;
find /var/www -type f -name "*.php" -exec chmod 644 {} +
```

`-exec ... {} \;` voert het commando per bestand uit; `-exec ... {} +` bundelt bestanden en is sneller.

Verwijderen:

```bash danger
find /var/backups -type f -name "*.tar.gz" -mtime +90 -delete
```

> [!GEVAAR] Controleer eerst met hetzelfde commando zonder `-delete` (of met `-print`) wat er geselecteerd wordt. De volgorde van opties telt: `-delete` vooraan zou ook alles binnen het pad verwijderen. Zet `-delete` altijd als laatste actie.

## Met xargs en spaties in namen

```bash safe
find . -type f -name "*.log" -print0 | xargs -0 grep -l "fout"
```

## Veelvoorkomende fouten

- `Permission denied`-ruis: stuur stderr naar `/dev/null` of gebruik `sudo`.
- Aanhalingstekens vergeten bij `-name "*.log"`: de shell vervangt het patroon vooraf.
- `-mtime +30` betekent meer dan 30 volle perioden van 24 uur; `-mtime 30` is exact die waarde.
- `-delete` in het verkeerde pad of met een te breed patroon.

## Controle achteraf

Voer de zoekopdracht opnieuw uit: de verwachte bestanden zijn weg of aangepast, en `df -h` laat bij een opruimactie meer vrije ruimte zien.

---
id: linux-docker-basis-installatie-run
title: Docker-basis op Ubuntu: installeren, run, ps, logs en opruimen
category: linux
subcategory: Containers
description: Docker installeren op Ubuntu Server, een container starten met poortmapping, beheren met ps, logs en exec, en veilig opruimen.
kind: procedure
platform: Ubuntu Server 22.04/24.04 LTS; Debian
version: Pakket docker.io uit de Ubuntu-repository (of de officiele Docker-repository)
difficulty: beginner
tech: [Linux, Docker, containers]
tags: [docker, container, docker run, docker ps, docker logs, docker exec, docker stop, docker rm, images, docker pull, poortmapping, -p, docker.io, docker group, prune, containerbeheer, nginx container]
wp: [B1-K3-W1, B1-K3-W2]
related: [linux-docker-compose-volumes-networks, containers-versus-vms, linux-ufw-firewall, linux-ss-lsof-poortcontrole]
rights: sudo/root nodig; lidmaatschap van groep docker geeft effectief root-rechten
status: general
errorcodes: [permission denied while trying to connect to the Docker daemon socket, port is already allocated, No such container]
source: Docker documentatie | https://docs.docker.com/ | general | niet live gecontroleerd
---

## Doel

Een eerste werkende container op Ubuntu Server: installeren, starten, controleren, logs lezen en netjes opruimen.

## Installeren

Het eenvoudigste pad is het pakket uit de Ubuntu-repository. De officiele Docker-repository levert nieuwere versies (`docker-ce`); volg daarvoor de installatiehandleiding op docs.docker.com.

```bash change admin
sudo apt update
sudo apt install docker.io
sudo systemctl enable --now docker
```

Test:

```bash safe admin
sudo docker version
sudo docker run --rm hello-world
```

> [!WAARSCHUWING] Een gebruiker in de groep `docker` kan effectief root worden op de host (een container kan de hele host mounten). Voeg alleen vertrouwde beheerders toe, en gebruik anders `sudo docker`.

```bash change admin
sudo usermod -aG docker gebruiker
```

De gebruiker moet opnieuw inloggen om de groep te krijgen.

## Container starten

```bash change
docker run -d --name web -p 8080:80 nginx
```

| Onderdeel | Betekenis |
|---|---|
| `-d` | Op de achtergrond (detached) |
| `--name web` | Eigen naam |
| `-p 8080:80` | Hostpoort 8080 naar containerpoort 80 |
| `nginx` | Image; wordt gedownload als het ontbreekt |

Test vanaf de server:

```bash safe
curl -I http://localhost:8080
```

## Beheren

```bash safe
docker ps
docker ps -a
docker logs --tail 50 web
docker logs -f web
docker images
docker inspect web
```

Binnenin een container kijken:

```bash change
docker exec -it web sh
```

Stoppen en starten:

```bash change
docker stop web
docker start web
docker restart web
```

## Opruimen

```bash danger
docker rm -f web
docker rmi nginx
```

`docker rm -f` stopt en verwijdert de container; data in de containerlaag zonder volume gaat verloren. Voor het opruimen van alle ongebruikte items:

```bash danger
docker system prune
```

> [!GEVAAR] `docker system prune` verwijdert gestopte containers, ongebruikte netwerken en images zonder tag. Met `--volumes` verdwijnen ook ongebruikte volumes, dus mogelijk databasedata. Lees de bevestigingsvraag en gebruik `--volumes` niet zonder back-up.

## Veelvoorkomende fouten

- `permission denied while trying to connect to the Docker daemon socket`: gebruik `sudo` of zorg voor groepslidmaatschap en log opnieuw in.
- `port is already allocated` of `address already in use`: de hostpoort is bezet; kies een andere poort of zoek met `ss -lntp`.
- Container stopt direct: bekijk `docker logs <naam>`; het hoofdproces eindigde of kreeg een fout.
- Poort bereikbaar lokaal maar niet extern: controleer de firewall. Docker past eigen firewallregels aan en kan `ufw`-regels omzeilen voor gepubliceerde poorten.

## Controle achteraf

`docker ps` toont de container als `Up`, `curl` geeft een antwoord, en na opruimen staat de container niet meer in `docker ps -a`.

---
id: linux-docker-compose-volumes-networks
title: Docker Compose, volumes en netwerken
category: linux
subcategory: Containers
description: Meerdere containers beschrijven in een compose-bestand, data bewaren met volumes en containers laten praten via een eigen netwerk.
kind: procedure
platform: Ubuntu Server 22.04/24.04 LTS; Debian
version: Docker Compose v2 (docker compose)
difficulty: gemiddeld
tech: [Linux, Docker, Docker Compose, YAML]
tags: [docker compose, compose.yaml, docker-compose.yml, volumes, named volume, bind mount, docker network, bridge, services, depends_on, environment, persistente data, docker compose up, docker compose down, stack]
wp: [B1-K3-W1, B1-K3-W2, P2-K1-W2]
related: [linux-docker-basis-installatie-run, linux-postgresql-installatie-ubuntu, containers-versus-vms]
rights: Rechten om Docker te gebruiken (groep docker of sudo)
status: general
errorcodes: [yaml: line, network not found, service refers to undefined volume]
source: Docker Compose documentatie | https://docs.docker.com/compose/ | general | niet live gecontroleerd
---

## Doel

Met Compose beschrijf je een set containers, volumes en netwerken in een YAML-bestand en start je alles met een commando.

## Compose beschikbaar maken

Compose v2 is een Docker-plugin (`docker compose`, met een spatie). Op Ubuntu is het beschikbaar via de officiele Docker-repository (pakket `docker-compose-plugin`) of via een distributiepakket; controleer met:

```bash safe
docker compose version
```

> [!VERIFIEER] De naam van het distributiepakket voor Compose verschilt per release. Controleer met `apt search compose` of gebruik de officiele Docker-repository.

## Voorbeeld: web en database

Maak een map en een bestand `compose.yaml`:

```yaml
services:
  db:
    image: postgres:16
    environment:
      POSTGRES_PASSWORD: ${DB_PASSWORD}
      POSTGRES_DB: appdb
    volumes:
      - dbdata:/var/lib/postgresql/data
    networks:
      - backend

  web:
    image: nginx:stable
    ports:
      - "8080:80"
    volumes:
      - ./site:/usr/share/nginx/html:ro
    networks:
      - backend
    depends_on:
      - db

volumes:
  dbdata:

networks:
  backend:
```

Zet het wachtwoord niet in het bestand, maar in een `.env`-bestand naast `compose.yaml` (en houd dat uit versiebeheer):

```text
DB_PASSWORD=kies-een-sterk-wachtwoord
```

## Starten en beheren

```bash change
docker compose up -d
docker compose ps
docker compose logs -f web
docker compose stop
docker compose start
```

Valideren zonder te starten:

```bash safe
docker compose config
```

## Volumes

| Soort | Syntax | Gebruik |
|---|---|---|
| Named volume | `dbdata:/var/lib/...` | Door Docker beheerd; voor databasedata |
| Bind mount | `./site:/usr/share/...` | Map van de host; voor configuratie en code |

```bash safe
docker volume ls
docker volume inspect <projectnaam>_dbdata
```

## Netwerken

Containers in hetzelfde door Compose gemaakte netwerk bereiken elkaar met de servicenaam als hostnaam (`db`). Je hoeft de databasepoort niet naar de host te publiceren als alleen andere containers erbij moeten.

```bash safe
docker network ls
docker network inspect <projectnaam>_backend
```

## Opruimen

```bash change
docker compose down
```

Dit verwijdert containers en netwerken maar laat volumes staan.

```bash danger
docker compose down -v
```

> [!GEVAAR] `docker compose down -v` verwijdert ook de named volumes, dus de databasedata. Maak eerst een back-up.

## Veelvoorkomende fouten

- `yaml: line N`: inspringing of tab in het bestand.
- Variabele leeg (waarschuwing `variable is not set`): `.env` ontbreekt of staat in de verkeerde map.
- Database nog niet klaar als de web-app start: `depends_on` wacht niet op gereedheid; gebruik een healthcheck of herstartlogica in de applicatie.
- Wijziging in image niet zichtbaar: `docker compose pull` en `docker compose up -d` opnieuw.

## Controle achteraf

`docker compose ps` toont alle services als `running`, de web-pagina antwoordt op poort 8080 en na `down` en `up` is de databasedata nog aanwezig dankzij het volume.

---
id: linux-git-basis-workflow
title: Git-basis: clone, commit, branch en push
category: linux
subcategory: Versiebeheer
description: De dagelijkse Git-werkstroom op Linux: repository klonen, wijzigingen vastleggen, branches gebruiken, synchroniseren met een remote en veelgemaakte fouten herstellen.
kind: procedure
platform: Ubuntu Server 22.04/24.04 LTS; Debian
version: Pakket git
difficulty: beginner
tech: [Linux, Git]
tags: [git, clone, commit, push, pull, branch, merge, status, add, log, diff, remote, origin, stash, gitignore, versiebeheer, switch, checkout, restore, version control]
wp: [P2-K1-W2, B1-K3-W2]
related: [linux-ssh-sleutels, linux-python-venv-pip, linux-bash-navigatie-bestanden]
rights: Geen; schrijfrechten op de remote vereist voor push
status: general
errorcodes: [Permission denied (publickey), non-fast-forward, merge conflict, detached HEAD]
source: Pro Git en Git documentatie | https://git-scm.com/doc | general | niet live gecontroleerd
---

## Doel

Git legt de geschiedenis van bestanden vast, ideaal voor scripts en configuratie. Dit artikel dekt de dagelijkse basis.

## Installeren en instellen

```bash change admin
sudo apt install git
```

```bash change
git config --global user.name "Voornaam Achternaam"
git config --global user.email "naam@example.com"
git config --global init.defaultBranch main
git config --list
```

## Repository ophalen of maken

```bash change
git clone https://git.example.com/team/project.git
git clone git@git.example.com:team/project.git
git init mijnproject
```

SSH-URL's gebruiken je SSH-sleutel; zie het artikel over SSH-sleutels.

## Wijzigen vastleggen

```bash safe
git status
git diff
git log --oneline -n 10
```

```bash change
git add script.sh
git add .
git commit -m "Voeg back-upscript toe"
```

De werkstroom is: werkmap, `git add` (staging), `git commit` (lokaal vastgelegd).

## Synchroniseren

```bash change
git remote -v
git fetch
git pull
git push -u origin main
```

`git push -u` koppelt de lokale branch eenmalig aan de remote branch; daarna volstaat `git push`.

## Branches

```bash change
git switch -c fix-logrotate
# ... wijzigingen en commits ...
git switch main
git merge fix-logrotate
git branch
```

Branches houden werk gescheiden; merge naar `main` zodra het klaar is.

## .gitignore

Houd geheimen en tijdelijke bestanden buiten Git:

```text
.env
*.log
__pycache__/
.venv/
```

## Veilig terugdraaien

```bash change
git restore bestand.txt            # niet-gecommitte wijzigingen in dat bestand weggooien
git restore --staged bestand.txt   # uit staging halen
git stash                          # wijzigingen tijdelijk opzij zetten
git stash pop
```

`git restore bestand.txt` gooit je lokale wijzigingen in dat bestand weg.

Destructieve commando's:

```bash danger
git reset --hard
git clean -fd
git push --force
```

> [!GEVAAR] `git reset --hard` gooit alle niet-gecommitte wijzigingen weg, `git clean -fd` verwijdert niet-gevolgde bestanden en `git push --force` overschrijft de geschiedenis op de remote voor iedereen. Gebruik ze alleen als je precies weet wat ze doen en overleg bij gedeelde branches.

## Veelvoorkomende fouten

- `Permission denied (publickey)`: SSH-sleutel niet bekend bij de remote.
- `rejected ... non-fast-forward`: de remote heeft nieuwere commits; doe eerst `git pull` en los conflicten op.
- Merge-conflict: open de bestanden met `<<<<<<<`-markeringen, kies de juiste inhoud, `git add` en commit.
- Geheimen gecommit: verwijder ze niet alleen in een nieuwe commit; draai het wachtwoord of de sleutel om, want het staat in de geschiedenis.
- `detached HEAD`: je staat op een commit, niet op een branch; maak een branch met `git switch -c naam`.

## Controle achteraf

`git status` meldt een schone werkmap, `git log --oneline` toont je commit en `git status` na een push meldt dat de branch gelijk is aan `origin/main`.

---
id: linux-python-venv-pip
title: Python-virtualenv en pip op Ubuntu
category: linux
subcategory: Scripting
description: Een geisoleerde Python-omgeving maken met venv, pakketten installeren met pip, afhankelijkheden vastleggen en de fout externally-managed-environment begrijpen.
kind: procedure
platform: Ubuntu Server 22.04/24.04 LTS; Debian
version: python3 met pakketten python3-venv en python3-pip
difficulty: beginner
tech: [Linux, Python, pip, venv]
tags: [python, venv, virtualenv, pip, requirements.txt, externally-managed-environment, pep 668, python3-venv, activate, pip freeze, afhankelijkheden, dependencies, python script, omgeving, pipx]
wp: [P2-K1-W2, B1-K3-W2]
related: [linux-git-basis-workflow, linux-apt-pakketbeheer, linux-systemd-unit-aanmaken]
rights: Geen voor gebruik; sudo voor het installeren van pakketten via apt
status: general
errorcodes: [externally-managed-environment, ensurepip is not available, No module named venv]
source: Python documentatie, venv | https://docs.python.org/3/library/venv.html | general | niet live gecontroleerd
---

## Doel

Installeer Python-bibliotheken per project in een eigen omgeving, zodat je het systeem-Python niet verstoort en projecten niet met elkaar in conflict komen.

## Voorbereiding

```bash change admin
sudo apt update
sudo apt install python3 python3-venv python3-pip
python3 --version
```

## Omgeving maken en activeren

```bash change
mkdir mijnscript && cd mijnscript
python3 -m venv .venv
source .venv/bin/activate
```

De prompt toont nu `(.venv)`. Controleer dat je de juiste Python gebruikt:

```bash safe
which python
python --version
```

`which python` hoort naar `.venv/bin/python` te wijzen.

## Pakketten installeren

```bash change
pip install requests
pip list
pip freeze > requirements.txt
```

Een omgeving elders reproduceren:

```bash change
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

## Verlaten en opruimen

```bash change
deactivate
```

Een omgeving is slechts een map; verwijderen betekent de map `.venv` verwijderen. Doe dit pas als je zeker bent:

```bash danger
rm -r .venv
```

## Script als service of cron

Roep in cron of een systemd-unit rechtstreeks de Python uit de omgeving aan, zonder activeren:

```text
ExecStart=/opt/mijnscript/.venv/bin/python /opt/mijnscript/script.py
```

## Veelvoorkomende fouten

- `error: externally-managed-environment`: op nieuwere Debian/Ubuntu (zoals 24.04) staat het systeem-Python onder beheer van apt en weigert `pip install` buiten een omgeving. Gebruik een venv, `pipx` voor losse tools, of een apt-pakket (`python3-<naam>`). Gebruik niet `--break-system-packages` tenzij je de gevolgen kent.
- `No module named venv` of `ensurepip is not available`: installeer `python3-venv`.
- `pip: command not found`: installeer `python3-pip` of gebruik `python3 -m pip` binnen de venv.
- Pakket geinstalleerd maar `import` faalt: de omgeving is niet geactiveerd of het script draait met een ander Python.
- `.venv` gecommit in Git: zet het in `.gitignore`.

## Controle achteraf

`which python` wijst naar `.venv`, `pip list` toont je pakketten en het script draait zonder importfouten.

---
id: linux-mariadb-installatie-ubuntu
title: MariaDB installeren op Ubuntu en afschermen met mysql_secure_installation
category: linux
subcategory: Databases
description: MariaDB server installeren, de standaard beveiligingsstappen doorlopen, een database en gebruiker aanmaken met beperkte rechten en de verbinding controleren.
kind: procedure
platform: Ubuntu Server 22.04/24.04 LTS; Debian
version: Pakket mariadb-server uit de Ubuntu/Debian-repository
difficulty: gemiddeld
tech: [Linux, MariaDB, MySQL, SQL]
tags: [mariadb, mysql, mysql_secure_installation, database server, create database, create user, grant, root unix_socket, bind-address, 3306, mariadb-server, sql gebruiker, rechten, flush privileges]
wp: [P2-K1-W3, B1-K3-W1]
related: [linux-postgresql-installatie-ubuntu, linux-ufw-firewall, linux-ss-lsof-poortcontrole]
rights: sudo/root nodig voor installatie en eerste beheer
status: general
errorcodes: [ERROR 1045 (28000) Access denied for user, ERROR 2002 Can't connect to local MySQL server through socket, ERROR 1698]
source: MariaDB Knowledge Base | https://mariadb.com/kb/en/ | general | niet live gecontroleerd
---

## Doel

Een MariaDB-server draaiend krijgen, basaal beveiligen en een eigen database met een eigen gebruiker aanmaken. MariaDB is een MySQL-compatibele server en staat in de Ubuntu- en Debian-repositories.

## Installeren

```bash change admin
sudo apt update
sudo apt install mariadb-server
sudo systemctl status mariadb
```

Standaard luistert de server alleen op `127.0.0.1` (poort 3306). Controleer dat zo:

```bash safe
ss -lntp | grep 3306
```

## Beveiligingsscript

```bash change admin
sudo mysql_secure_installation
```

Het script stelt vragen. Lees elke vraag zorgvuldig; de exacte vragen en standaardantwoorden verschillen per versie. Gebruikelijk zijn:

| Onderwerp | Doel | Aanbeveling |
|---|---|---|
| Root-authenticatie | Wachtwoord of unix_socket voor root | Laat root via unix_socket (`sudo mariadb`) inloggen waar mogelijk |
| Anonieme gebruikers verwijderen | Geen inlog zonder naam | Ja |
| Root op afstand niet toestaan | Root alleen lokaal | Ja |
| Testdatabase verwijderen | Opruimen | Ja |
| Privileges herladen | Wijzigingen actief maken | Ja |

> [!VERIFIEER] De vragen van `mysql_secure_installation` en de standaardinstelling voor root-authenticatie verschillen per MariaDB-versie. Lees het scherm en controleer het resultaat met de query hieronder.

## Inloggen en database maken

```bash change admin
sudo mariadb
```

Binnen de SQL-prompt (gebruik een eigen sterk wachtwoord in plaats van het voorbeeld):

```sql
CREATE DATABASE appdb CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'appuser'@'localhost' IDENTIFIED BY 'VervangDitWachtwoord';
GRANT ALL PRIVILEGES ON appdb.* TO 'appuser'@'localhost';
FLUSH PRIVILEGES;
```

Geef de gebruiker alleen rechten op de eigen database, niet `*.*`. Controleer:

```sql
SHOW DATABASES;
SELECT user, host FROM mysql.user;
SHOW GRANTS FOR 'appuser'@'localhost';
```

## Verbinding testen

```bash safe
mariadb -u appuser -p appdb -e "SELECT 1;"
```

## Toegang van buiten (alleen als nodig)

Standaard is dit uit, en dat is veiliger. Wil je extern verbinden, pas dan `bind-address` aan in het configuratiebestand onder `/etc/mysql/` (de naam verschilt per versie), maak een gebruiker met een beperkte host (`'appuser'@'192.168.10.%'`) en open poort 3306 alleen voor die bron in de firewall. Overweeg een SSH-tunnel als alternatief.

## Veelvoorkomende fouten

- `ERROR 1045 (28000): Access denied`: verkeerd wachtwoord of gebruiker/host-combinatie bestaat niet. Gebruikers zijn per host (`'user'@'host'`).
- `ERROR 2002 ... through socket`: de server draait niet; `systemctl status mariadb` en journal bekijken.
- Root kan niet inloggen met wachtwoord: root gebruikt unix_socket; gebruik `sudo mariadb`.
- Wachtwoord met speciale tekens in een shell-commando: gebruik `-p` en typ het in de prompt.

## Controle achteraf

De service is actief, `appuser` kan alleen op `appdb` werken, anonieme gebruikers en de testdatabase bestaan niet meer en poort 3306 luistert alleen op `127.0.0.1` tenzij bewust anders ingesteld.

---
id: linux-postgresql-installatie-ubuntu
title: PostgreSQL installeren op Ubuntu: rol, database en toegang
category: linux
subcategory: Databases
description: PostgreSQL installeren, een rol en database aanmaken, inloggen met psql en toegang regelen met listen_addresses en pg_hba.conf.
kind: procedure
platform: Ubuntu Server 22.04/24.04 LTS; Debian
version: Pakket postgresql uit de Ubuntu/Debian-repository (versie hangt af van de release)
difficulty: gemiddeld
tech: [Linux, PostgreSQL, psql, SQL]
tags: [postgresql, postgres, psql, pg_hba.conf, postgresql.conf, listen_addresses, create role, create database, 5432, pg_lsclusters, peer authentication, scram-sha-256, database server, rol, owner]
wp: [P2-K1-W3, B1-K3-W1]
related: [linux-mariadb-installatie-ubuntu, linux-docker-compose-volumes-networks, linux-ufw-firewall]
rights: sudo/root nodig; beheer via het systeemaccount postgres
status: general
errorcodes: [FATAL Peer authentication failed for user, FATAL no pg_hba.conf entry for host, could not connect to server]
source: PostgreSQL documentatie | https://www.postgresql.org/docs/ | general | niet live gecontroleerd
---

## Doel

Een PostgreSQL-server installeren en een database met een eigen rol aanmaken. Ubuntu en Debian installeren een cluster met een standaardversie die per release verschilt.

## Installeren

```bash change admin
sudo apt update
sudo apt install postgresql
```

```bash safe
pg_lsclusters
systemctl status postgresql
```

`pg_lsclusters` toont versie, clusternaam (`main`), poort (standaard 5432), status en de data- en logmappen.

## Rol en database aanmaken

Het beheeraccount is de systeemgebruiker `postgres`.

```bash change admin
sudo -u postgres psql
```

Binnen psql (kies een eigen sterk wachtwoord):

```sql
CREATE ROLE appuser WITH LOGIN PASSWORD 'VervangDitWachtwoord';
CREATE DATABASE appdb OWNER appuser;
```

Handige psql-commando's:

| Commando | Doel |
|---|---|
| `\l` | Databases tonen |
| `\du` | Rollen tonen |
| `\c appdb` | Verbinden met database |
| `\dt` | Tabellen tonen |
| `\q` | Afsluiten |

## Verbinden

```bash safe
psql -h localhost -U appuser -d appdb
```

Met `-h localhost` loopt de verbinding via TCP en wordt wachtwoordverificatie gebruikt. Zonder `-h` probeert psql de lokale socket, waar standaard peer-authenticatie geldt (de systeemgebruikersnaam moet gelijk zijn aan de rol).

## Toegang van buiten (alleen als nodig)

Standaard luistert PostgreSQL alleen lokaal. Twee bestanden bepalen externe toegang, in `/etc/postgresql/<versie>/main/`:

- `postgresql.conf`: `listen_addresses` (bijvoorbeeld `'localhost,192.168.10.20'`).
- `pg_hba.conf`: wie vanaf welk adres met welke methode mag inloggen, bijvoorbeeld een regel voor `192.168.10.0/24` met methode `scram-sha-256`.

Een wijziging in `pg_hba.conf` laad je zonder herstart:

```bash change admin
sudo systemctl reload postgresql
```

Een wijziging van `listen_addresses` vraagt een herstart (`systemctl restart postgresql`). Open poort 5432 alleen voor het nodige netwerk.

> [!LET OP] Zet nooit `0.0.0.0/0` met een zwakke methode in `pg_hba.conf`. Beperk bronnen en gebruik `scram-sha-256` of TLS.

## Veelvoorkomende fouten

- `FATAL: Peer authentication failed for user "appuser"`: je verbindt via de socket zonder `-h`; gebruik `-h localhost` of pas `pg_hba.conf` aan.
- `FATAL: no pg_hba.conf entry for host ...`: er is geen regel voor jouw bron, gebruiker of database.
- `could not connect to server: Connection refused`: de service draait niet of luistert niet op dat adres of die poort.
- Rol bestaat al: `\du` bekijken en `ALTER ROLE` gebruiken om het wachtwoord te wijzigen.

## Controle achteraf

`pg_lsclusters` toont `online`, `psql -h localhost -U appuser -d appdb -c "SELECT 1;"` slaagt en `ss -lntp | grep 5432` toont alleen de bedoelde luisteradressen.

---
id: linux-nginx-virtual-hosts-server-blocks
title: Nginx virtual hosts (server blocks) en reverse proxy-basis
category: linux
subcategory: Webservers
description: Meerdere websites op een Nginx-server draaien met server blocks, sites-available en sites-enabled, en een eenvoudige proxy_pass naar een applicatie, met testen en veelgemaakte fouten.
kind: procedure
platform: Ubuntu Server 22.04/24.04 LTS; Debian
version: Pakket nginx uit de Ubuntu/Debian-repository
difficulty: gemiddeld
tech: [Linux, Nginx, HTTP]
tags: [nginx, virtual host, server block, server_name, sites-available, sites-enabled, proxy_pass, reverse proxy, nginx -t, root, location, try_files, 502 bad gateway, meerdere websites, vhost, listen 80]
wp: [B1-K3-W1, B1-K3-W2]
related: [linux-webserver-apache-nginx, linux-reverse-proxy-nginx-certbot, linux-certbot-letsencrypt-certificaten, linux-ss-lsof-poortcontrole]
rights: sudo/root nodig
status: general
errorcodes: [502 Bad Gateway, 403 Forbidden, 404 Not Found, conflicting server name, bind() to 0.0.0.0:80 failed]
source: Nginx documentatie | https://nginx.org/en/docs/ | general | niet live gecontroleerd
---

## Doel

Een Nginx-server kan meerdere sites bedienen op hetzelfde IP en dezelfde poort. Nginx kiest het juiste `server`-blok op basis van de hostnaam in het verzoek (`server_name`). Dit artikel toont de Debian/Ubuntu-indeling.

## Indeling

| Pad | Doel |
|---|---|
| `/etc/nginx/nginx.conf` | Hoofdconfiguratie |
| `/etc/nginx/sites-available/` | Alle beschikbare sitebestanden |
| `/etc/nginx/sites-enabled/` | Symlinks naar actieve sites |
| `/var/log/nginx/` | `access.log` en `error.log` |

## Statische site

```bash change admin
sudo apt install nginx
sudo mkdir -p /var/www/voorbeeld
echo "<h1>Voorbeeld</h1>" | sudo tee /var/www/voorbeeld/index.html
```

```text
# /etc/nginx/sites-available/voorbeeld.conf
server {
    listen 80;
    server_name voorbeeld.example.com www.voorbeeld.example.com;

    root /var/www/voorbeeld;
    index index.html;

    access_log /var/log/nginx/voorbeeld.access.log;
    error_log  /var/log/nginx/voorbeeld.error.log;

    location / {
        try_files $uri $uri/ =404;
    }
}
```

Activeren, testen en herladen:

```bash change admin
sudo ln -s /etc/nginx/sites-available/voorbeeld.conf /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

`nginx -t` controleert de syntaxis voor je herlaadt. Een `reload` is veiliger dan `restart`: lopende verbindingen blijven werken en bij een fout blijft de oude configuratie actief.

## Reverse proxy naar een applicatie

```text
server {
    listen 80;
    server_name app.example.com;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

De applicatie luistert dan alleen op `127.0.0.1:3000` en is alleen via Nginx bereikbaar. Voor HTTPS zie het certbot-artikel.

## Testen zonder DNS

```bash safe
curl -I -H "Host: voorbeeld.example.com" http://127.0.0.1/
```

Zo test je een specifiek server block zonder dat de DNS-naam al bestaat.

## Standaardsite

De meegeleverde `default`-site vangt verzoeken op met een onbekende hostnaam. Wil je die uitschakelen, verwijder alleen de symlink (het bronbestand blijft staan):

```bash change admin
sudo rm /etc/nginx/sites-enabled/default
sudo nginx -t && sudo systemctl reload nginx
```

## Veelvoorkomende fouten

- `502 Bad Gateway`: de applicatie achter `proxy_pass` draait niet of luistert op een andere poort; controleer met `ss -lntp` en `error.log`.
- `403 Forbidden`: rechten op de map of ontbrekend indexbestand; de Nginx-gebruiker (meestal `www-data`) moet de map kunnen lezen.
- `404 Not Found`: `root` of `location` wijst naar het verkeerde pad.
- `conflicting server name ... ignored`: twee blokken met dezelfde `server_name` en poort.
- `bind() to 0.0.0.0:80 failed (98: Address already in use)`: een andere dienst (bijvoorbeeld Apache) gebruikt poort 80.
- Site activeren zonder `nginx -t`: een syntaxfout laat de reload mislukken.

## Controle achteraf

`nginx -t` meldt dat de syntaxis klopt, `curl -I` met de juiste hostnaam geeft `200` of het verwachte statuscode, en `error.log` toont geen nieuwe fouten.

---
id: linux-certbot-letsencrypt-certificaten
title: Let's Encrypt-certificaten met certbot (concept en commando's)
category: linux
subcategory: Webservers
description: Hoe Let's Encrypt en certbot werken (HTTP-01 en DNS-01), een certificaat aanvragen voor Nginx, vernieuwing testen en de bestanden en problemen begrijpen.
kind: procedure
platform: Ubuntu Server 22.04/24.04 LTS; Debian
version: certbot via snap of via apt, afhankelijk van de beschikbare versie
difficulty: gemiddeld
tech: [Linux, certbot, Let's Encrypt, TLS, Nginx]
tags: [certbot, let's encrypt, letsencrypt, ssl, tls, https, certificaat, acme, http-01, dns-01, wildcard, renew, vernieuwen, fullchain.pem, privkey.pem, certbot --nginx, certbot renew, webroot, 90 dagen]
wp: [B1-K3-W1, P2-K2-W1]
related: [linux-nginx-virtual-hosts-server-blocks, linux-reverse-proxy-nginx-certbot, linux-ufw-firewall, linux-systemd-timers-naast-cron]
rights: sudo/root nodig; domeinnaam moet publiek naar de server wijzen voor HTTP-01
status: general
errorcodes: [Timeout during connect, Connection refused, too many certificates already issued, Invalid response]
source: Certbot en Let's Encrypt documentatie | https://certbot.eff.org/ | general | niet live gecontroleerd
---

## Doel

Let's Encrypt geeft gratis TLS-certificaten uit via het ACME-protocol. `certbot` vraagt ze aan, plaatst ze en vernieuwt ze. Certificaten zijn kort geldig (ongeveer 90 dagen), dus automatische vernieuwing is essentieel.

## Hoe het werkt

| Methode | Principe | Vereisten |
|---|---|---|
| HTTP-01 | Let's Encrypt haalt een bestand op via poort 80 op jouw domein | Publieke DNS-naam wijst naar de server, poort 80 bereikbaar vanaf internet |
| DNS-01 | Je plaatst een TXT-record onder `_acme-challenge` | Toegang tot DNS (handmatig of via plugin); nodig voor wildcard-certificaten |

Voor een server die alleen intern bereikbaar is (geen publieke poort 80) is DNS-01 of een interne CA een optie.

## Installeren

Certbot adviseert de snap-versie; sommige distributies hebben ook een apt-pakket.

```bash change admin
sudo snap install --classic certbot
sudo ln -s /snap/bin/certbot /usr/bin/certbot
```

> [!VERIFIEER] Controleer de actuele installatie-instructies op certbot.eff.org voor jouw OS en webserver; de aanbevolen methode kan wijzigen.

## Aanvragen voor Nginx

Voorwaarden: de DNS-naam wijst naar de server, poort 80 en 443 staan open en er bestaat een `server_name` voor die naam.

```bash change admin
sudo certbot --nginx -d voorbeeld.example.com -d www.voorbeeld.example.com
```

Certbot stelt vragen (e-mailadres voor meldingen, voorwaarden) en past de Nginx-configuratie aan voor HTTPS. Bekijk het resultaat daarna in het sitebestand.

Alleen een certificaat halen zonder wijziging van de webserverconfig, via een webroot:

```bash change admin
sudo certbot certonly --webroot -w /var/www/voorbeeld -d voorbeeld.example.com
```

## Waar staan de bestanden

| Bestand | Inhoud |
|---|---|
| `/etc/letsencrypt/live/<naam>/fullchain.pem` | Certificaat plus tussencertificaten |
| `/etc/letsencrypt/live/<naam>/privkey.pem` | Privésleutel (geheim houden) |

Verwijs in Nginx naar `fullchain.pem` en `privkey.pem` via `ssl_certificate` en `ssl_certificate_key`.

## Vernieuwing

Certbot vernieuwt automatisch via een timer. Controleer dat en test het proces zonder echt aan te vragen:

```bash safe admin
systemctl list-timers | grep -i certbot
sudo certbot certificates
sudo certbot renew --dry-run
```

`certbot certificates` toont de naam, de domeinen en de vervaldatum.

## Veelvoorkomende fouten

- `Timeout during connect` of `Connection refused`: poort 80 is niet vanaf internet bereikbaar (firewall, NAT, verkeerd IP).
- `Invalid response` of 404 op de challenge: een andere site of redirect vangt het verzoek op; controleer `server_name` en de standaardsite.
- Wildcard-certificaat (`*.example.com`) vraagt DNS-01; HTTP-01 werkt daarvoor niet.
- `too many certificates already issued`: de rate limits van Let's Encrypt zijn bereikt; test met `--dry-run` of de staging-omgeving (`--staging`) om limieten te sparen.
- Vernieuwing mislukt na een firewall- of DNS-wijziging: draai `certbot renew --dry-run` na elke relevante wijziging.

## Controle achteraf

`certbot renew --dry-run` slaagt, een browser of `curl -vI https://voorbeeld.example.com` toont een geldig certificaat met de verwachte vervaldatum en `systemctl list-timers` bevat de vernieuwingstimer.

> [!WAARSCHUWING] Bewaar `privkey.pem` geheim en neem de map `/etc/letsencrypt/` op in je back-up, anders moet je na een herinstallatie opnieuw aanvragen.

---
id: linux-unattended-upgrades-beveiligingsupdates
title: Automatische beveiligingsupdates met unattended-upgrades
category: linux
subcategory: Onderhoud
description: Automatische installatie van beveiligingsupdates instellen met unattended-upgrades, inclusief herstartbeleid, testen met een droge run en logs lezen.
kind: procedure
platform: Ubuntu Server 22.04/24.04 LTS; Debian
version: Pakket unattended-upgrades
difficulty: gemiddeld
tech: [Linux, apt, unattended-upgrades]
tags: [unattended-upgrades, automatische updates, beveiligingsupdates, security updates, apt, patching, 20auto-upgrades, 50unattended-upgrades, automatic reboot, reboot-required, dry-run, patchbeheer, update beleid]
wp: [B1-K2-W2, P2-K2-W1]
related: [linux-apt-pakketbeheer, linux-systemd-timers-naast-cron, linux-journalctl-filters]
rights: sudo/root nodig
status: general
errorcodes: []
source: Ubuntu Server documentatie, automatic updates | https://documentation.ubuntu.com/server/ | general | niet live gecontroleerd
---

## Doel

Beveiligingsupdates snel installeren zonder handmatig ingrijpen. Op Ubuntu Server staat `unattended-upgrades` vaak al aan; dit artikel laat zien hoe je het controleert en afstelt.

## Installeren en inschakelen

```bash change admin
sudo apt install unattended-upgrades
sudo dpkg-reconfigure --priority=low unattended-upgrades
```

De tweede opdracht vraagt of automatische updates aan moeten staan en schrijft het bestand `/etc/apt/apt.conf.d/20auto-upgrades`:

```text
APT::Periodic::Update-Package-Lists "1";
APT::Periodic::Unattended-Upgrade "1";
```

## Bepalen wat er geinstalleerd wordt

De belangrijkste instellingen staan in `/etc/apt/apt.conf.d/50unattended-upgrades`. Standaard zijn alleen beveiligingsrepositories actief:

```text
Unattended-Upgrade::Allowed-Origins {
    "${distro_id}:${distro_codename}";
    "${distro_id}:${distro_codename}-security";
};
```

Controleer in jouw bestand welke regels actief (niet uitgecommentarieerd) zijn; de lijst verschilt per release. Regels met `//` zijn uitgeschakeld.

## Herstartbeleid

Sommige updates (bijvoorbeeld de kernel) vragen een herstart. Standaard herstart het systeem niet vanzelf.

```text
Unattended-Upgrade::Automatic-Reboot "false";
Unattended-Upgrade::Automatic-Reboot-Time "03:00";
```

Zet `Automatic-Reboot` alleen op `"true"` als een onverwachte herstart in dat tijdvenster acceptabel is. Of een herstart nodig is, zie je aan dit bestand:

```bash safe
ls /var/run/reboot-required
cat /var/run/reboot-required.pkgs
```

## Testen

```bash safe admin
sudo unattended-upgrade --dry-run --debug
```

De droge run toont welke pakketten in aanmerking komen zonder te installeren.

## Logs

```bash safe
ls /var/log/unattended-upgrades/
sudo tail -n 40 /var/log/unattended-upgrades/unattended-upgrades.log
```

## Wel of niet automatisch

| Situatie | Advies |
|---|---|
| Kleine of testserver | Automatisch aan, herstart handmatig in een vast venster |
| Productie met uptime-eisen | Eerst testen op een testsysteem; kies bewust herstartmomenten en meldingen |
| Server met strikte wijzigingsbeheer | Patchen volgens een vast proces, niet ongemerkt automatisch |

## Veelvoorkomende fouten

- Updates draaien niet: `20auto-upgrades` ontbreekt of staat op `"0"`.
- Een pakket blijft achter: het zit niet in `Allowed-Origins` of er is een blokkade (conflict, ontbrekende afhankelijkheid); lees het logbestand.
- Verrassende herstart: `Automatic-Reboot` staat op `"true"`.
- Kernel niet actief na update: een herstart is nog niet gedaan; `uname -r` vergelijken met de nieuwste geinstalleerde kernel.

## Controle achteraf

De droge run meldt geen fouten, het log toont recente runs en na een geplande herstart draait de server op de nieuwste kernel (`uname -r`).

---
id: linux-hostnamectl-timedatectl
title: Hostnaam, tijd en tijdzone beheren met hostnamectl en timedatectl
category: linux
subcategory: Basisbeheer
description: De hostnaam wijzigen en de systeemtijd, tijdzone en NTP-synchronisatie controleren en instellen met hostnamectl en timedatectl.
kind: command
platform: Ubuntu Server 22.04/24.04 LTS; Debian
version: systemd hostnamectl en timedatectl
difficulty: beginner
tech: [Linux, systemd, hostnamectl, timedatectl, NTP]
tags: [hostnamectl, timedatectl, hostnaam, hostname, tijdzone, timezone, ntp, systemd-timesyncd, chrony, /etc/hosts, set-hostname, set-timezone, set-ntp, tijd synchronisatie, Europe/Amsterdam, rtc]
wp: [B1-K2-W1, B1-K2-W2]
related: [linux-chrony-tijdssynchronisatie-diagnose, linux-systemd-resolved-dns-hosts, linux-netplan-voorbeelden]
rights: sudo/root nodig voor wijzigen
status: general
errorcodes: [System clock synchronized: no, NTP service: inactive]
source: hostnamectl(1) en timedatectl(1) man-pagina's | https://www.freedesktop.org/software/systemd/man/ | general | niet live gecontroleerd
---

## Doel

Een server moet een duidelijke naam, de juiste tijdzone en een correcte tijd hebben. Kloppende tijd is nodig voor logs, certificaten, Kerberos en back-ups.

## Hostnaam

```bash safe
hostnamectl
hostname
```

```bash change admin
sudo hostnamectl set-hostname srv-web01
```

De naam moet voldoen aan hostnaamregels: letters, cijfers en streepjes, zonder spaties. Controleer en pas zo nodig `/etc/hosts` aan, waar de eigen naam vaak op `127.0.1.1` staat:

```bash safe
cat /etc/hosts
```

Op cloud-images kan cloud-init de hostnaam bij herstart terugzetten; stel dan `preserve_hostname` in de cloud-init-configuratie in. Zie de documentatie van jouw omgeving.

## Tijd en tijdzone

```bash safe
timedatectl
timedatectl list-timezones | grep Amsterdam
```

```text output
               Local time: Tue 2026-12-01 11:44:02 CET
           Universal time: Tue 2026-12-01 10:44:02 UTC
                 RTC time: Tue 2026-12-01 10:44:02
                Time zone: Europe/Amsterdam (CET, +0100)
System clock synchronized: yes
              NTP service: active
          RTC in local TZ: no
```

De uitvoer is een voorbeeld; de waarden verschillen per systeem.

```bash change admin
sudo timedatectl set-timezone Europe/Amsterdam
sudo timedatectl set-ntp true
```

`RTC in local TZ: no` is de gewenste instelling op Linux (hardwareklok in UTC).

## NTP-service

Ubuntu Server gebruikt standaard `systemd-timesyncd` als eenvoudige tijdclient. Voor nauwkeuriger of serverrol-gebonden tijd is `chrony` gebruikelijk; zie het chrony-artikel.

```bash safe
systemctl status systemd-timesyncd
timedatectl timesync-status
```

> [!LET OP] Zet de tijd niet handmatig met `timedatectl set-time` terwijl NTP actief is; dat werkt niet en veroorzaakt verwarring. Los een afwijking op via de synchronisatie.

## Veelvoorkomende fouten

- `System clock synchronized: no`: geen netwerk naar de tijdserver, firewall blokkeert udp 123 of de NTP-service draait niet.
- Verkeerde tijdzone: logs lijken uren te verschillen; controleer `Time zone`.
- Hostnaam niet in `/etc/hosts`: sommige programma's (bijvoorbeeld `sudo`) melden dat ze de hostnaam niet kunnen oplossen.
- Twee NTP-diensten tegelijk (`timesyncd` en `chrony`): bij installatie van chrony wordt timesyncd normaal vervangen; controleer dat er maar een actief is.

## Controle achteraf

`hostnamectl` toont de nieuwe naam, `timedatectl` meldt `System clock synchronized: yes` en de juiste tijdzone en een nieuwe SSH-sessie toont de nieuwe hostnaam in de prompt.

---
id: linux-boot-proces-grub-herstel
title: Linux-bootproces en GRUB-herstel (concept)
category: linux
subcategory: Opstarten
description: De opstartvolgorde van firmware tot systemd begrijpen, opstartproblemen analyseren met systemd-analyze en de principes van GRUB-herstel via rescue-modus en chroot.
kind: concept
platform: Ubuntu Server 22.04/24.04 LTS; Debian
version: GRUB 2, systemd
difficulty: gevorderd
tech: [Linux, GRUB, systemd, UEFI, initramfs]
tags: [boot, bootproces, grub, grub2, update-grub, grub-install, uefi, bios, initramfs, kernel, systemd, rescue.target, emergency.target, recovery mode, chroot, live iso, systemd-analyze, boot herstellen, kernel panic, fstab fout]
wp: [B1-K2-W2, B1-K1-W1]
related: [linux-mount-fstab, linux-systemctl-journalctl, linux-schijfbeheer-lsblk-df-du, linux-journalctl-filters]
rights: sudo/root nodig; herstel vraagt console- of live-media-toegang
status: unverified
errorcodes: [grub rescue, Kernel panic, Gave up waiting for root file system device, You are in emergency mode]
source: GNU GRUB handleiding | https://www.gnu.org/software/grub/manual/grub/ | unverified | niet live gecontroleerd
---

## Doel

Weten wat er gebeurt tussen aanzetten en inloggen helpt bij het bepalen waar een opstartprobleem zit. Dit artikel is een conceptueel overzicht met veilige analysecommando's en de hoofdlijnen van herstel. Herstelhandelingen verschillen per systeem; test ze eerst in een VM.

## De volgorde

| Stap | Wat gebeurt er | Typische storing |
|---|---|---|
| 1. Firmware (UEFI of BIOS) | Hardware initialiseren, opstartapparaat kiezen | Geen opstartapparaat gevonden |
| 2. Bootloader (GRUB) | Menu tonen, kernel en initramfs laden | `grub rescue>`-prompt |
| 3. Kernel + initramfs | Kernel start, initramfs vindt en mount de root | Kernel panic, root-bestandssysteem niet gevonden |
| 4. systemd (PID 1) | Services en mounts starten tot het doeltarget | Emergency mode door fstab-fout of mislukte mount |
| 5. Login | Getty of SSH | Services die niet starten |

## Analyseren op een draaiend systeem

```bash safe
systemd-analyze
systemd-analyze blame | head -n 15
systemd-analyze critical-chain
systemctl get-default
journalctl -b -p err
journalctl -b -1 -p err
```

`blame` toont welke units het langst duurden; `critical-chain` toont de keten die de opstart bepaalde. `journalctl -b -1` is de vorige opstart en toont vaak de oorzaak van een crash.

## GRUB-instellingen

De GRUB-configuratie wordt niet rechtstreeks bewerkt. Je wijzigt `/etc/default/grub` en genereert opnieuw:

```bash change admin
sudo cp /etc/default/grub /etc/default/grub.bak
sudoedit /etc/default/grub
sudo update-grub
```

Veelgebruikte instellingen zijn `GRUB_TIMEOUT` en `GRUB_CMDLINE_LINUX_DEFAULT`. Een fout in die regels kan opstarten verhinderen; houd een back-up en console-toegang.

## Eenmalig anders opstarten

In het GRUB-menu kies je met `e` de regel van een item om tijdelijk te bewerken. Een bekende aanpak voor onderhoud is op de kernelregel een systemd-doel opgeven, zoals `systemd.unit=rescue.target` (enkelvoudige gebruiker met root-shell) of `systemd.unit=emergency.target` (minimaal). De wijziging geldt alleen voor die ene start. Het menu verschijnt op sommige systemen pas na het ingedrukt houden van een toets (BIOS: vaak Shift; UEFI: vaak Esc), afhankelijk van `GRUB_TIMEOUT_STYLE`.

> [!VERIFIEER] De exacte toets voor het GRUB-menu, de beschikbare menu-items (bijvoorbeeld "Advanced options" en recovery mode) en de kernelparameters verschillen per release en per installatie. Controleer op een testsysteem.

## Emergency mode door fstab

Na een foute regel in `/etc/fstab` kan een systeem in emergency mode terechtkomen. In de shell:

```bash safe admin
journalctl -xb
systemctl --failed
findmnt --verify
```

Herstel de regel (of voeg `nofail` toe voor niet-kritieke schijven), mount opnieuw en herstart. Zie het artikel over mount en fstab.

## GRUB opnieuw installeren (herstel via live-systeem)

Alleen nodig als de bootloader zelf beschadigd of verwijderd is. Het principe: start vanaf een live-ISO, mount het geïnstalleerde systeem, ga erin met `chroot` en installeer GRUB opnieuw. Concreet is het gevoelig voor de juiste schijf en het type firmware.

```bash danger admin
# Voorbeeld, alleen op de juiste schijf en na het mounten van het systeem onder /mnt
sudo grub-install /dev/sda
sudo update-grub
```

> [!GEVAAR] `grub-install` schrijft naar het opstartgedeelte van een schijf. Op een UEFI-systeem is de aanpak anders (EFI-systeempartitie gemount, opties voor het doelplatform). Een verkeerde schijf of aanpak maakt het systeem onbootbaar. Maak eerst een back-up of snapshot, bevestig de schijfnamen met `lsblk` en volg de documentatie voor jouw situatie.

## Veelvoorkomende fouten

- `grub rescue>`: GRUB vindt zijn bestanden niet (verplaatste of herstelde partitie); herstel via live-media.
- `Gave up waiting for root file system device`: verkeerde root-UUID of ontbrekende driver in initramfs; controleer UUID's met `blkid`.
- Kernel panic na een kernelupdate: kies een oudere kernel in "Advanced options" en onderzoek daarna.
- Wijziging aan `/boot/grub/grub.cfg` verdwijnt: dat bestand wordt gegenereerd; wijzig `/etc/default/grub` en draai `update-grub`.

## Controle achteraf

Het systeem start zonder hulp op naar het gewenste target (`systemctl get-default`), `systemctl --failed` is leeg en `journalctl -b -p err` toont geen opstartfouten die er eerder niet waren.

---
id: linux-diagnosepad-geen-netwerk
title: Diagnosepad: Linux-server heeft geen netwerk
category: linux
subcategory: Troubleshooting
description: Stapsgewijs bepalen waar netwerkverkeer stukloopt op een Linux-server, van link en IP tot gateway, DNS en firewall, met een beslismoment per stap.
kind: troubleshooting
platform: Ubuntu Server 22.04/24.04 LTS; Debian
version: iproute2, systemd-networkd, systemd-resolved
difficulty: gemiddeld
tech: [Linux, iproute2, netplan, DNS]
tags: [geen netwerk, geen internet, netwerk troubleshooting, ip addr, ip route, ping, dns, gateway, link down, networkctl, resolvectl, diagnose, no network, cannot resolve, network unreachable, firewall]
wp: [B1-K1-W1, B1-K2-W2]
related: [linux-netwerk-ip-ss-netplan, linux-netplan-voorbeelden, linux-systemd-resolved-dns-hosts, linux-ufw-firewall]
rights: Lezen kan als gebruiker; wijzigen vraagt sudo
status: general
errorcodes: [Network is unreachable, Temporary failure in name resolution, Destination Host Unreachable, Connection timed out]
source: iproute2 en systemd-networkd documentatie | https://www.freedesktop.org/software/systemd/man/ | general | niet live gecontroleerd
---

## Doel

Werk van onder naar boven: eerst de fysieke verbinding, dan IP, route, gateway, DNS en pas daarna firewall en applicatie. Bij elke stap bepaal je of je verder gaat of de oorzaak gevonden is.

## Stap 1: is de link omhoog?

```bash safe
ip -br link
networkctl status
```

| Zie je | Betekenis | Actie |
|---|---|---|
| `UP` en `LOWER_UP` | Link is actief | Ga naar stap 2 |
| `NO-CARRIER` of `DOWN` | Geen kabel, switchpoort uit, of VM-netwerkadapter niet verbonden | Kabel, switchpoort en hypervisor-instellingen controleren |

## Stap 2: heeft de interface een IP-adres?

```bash safe
ip -br addr
```

Geen IPv4-adres: bij DHCP draait de DHCP-server niet of de client krijgt niets; bij statisch is de netplan-config niet toegepast. Een adres uit `169.254.x.x` betekent dat DHCP niet antwoordde.

```bash safe admin
sudo netplan get
journalctl -u systemd-networkd -n 40 --no-pager
```

## Stap 3: is er een default route?

```bash safe
ip route
```

Er moet een regel `default via <gateway> dev <interface>` zijn. Ontbreekt die, dan geeft `ping` buiten het lokale netwerk `Network is unreachable`.

## Stap 4: bereik je de gateway?

```bash safe
ping -c 3 192.168.10.1
ip neigh
```

Geen antwoord: verkeerd subnet, VLAN of IP-conflict. `ip neigh` met `FAILED` bij de gateway wijst op een L2-probleem (ARP).

## Stap 5: bereik je het internet op IP?

```bash safe
ping -c 3 1.1.1.1
```

Lukt dit niet maar de gateway wel: probleem voorbij de gateway (router, NAT, ISP) of een firewall die ICMP blokkeert. Test dan ook met `curl -I https://example.com`.

## Stap 6: werkt DNS?

```bash safe
resolvectl status
resolvectl query example.com
getent hosts example.com
```

Als ping op IP werkt, maar namen niet (`Temporary failure in name resolution`): DNS-servers ontbreken, zijn onbereikbaar of `systemd-resolved` draait niet. Controleer `nameservers` in netplan.

## Stap 7: firewall en dienst

Als de server zelf naar buiten kan maar een dienst niet van buiten bereikbaar is:

```bash safe admin
sudo ufw status verbose
ss -lntp
```

Luistert de dienst en staat de poort open? Test vanaf een andere host met `nc -vz <ip> <poort>`.

## Herstellen na een configuratiefout

Pas netplan aan en test veilig:

```bash change admin
sudo netplan try
```

Bij problemen kan een herstart van de netwerkdienst helpen, maar dat verbreekt tijdelijk de verbinding:

```bash change admin
sudo systemctl restart systemd-networkd
```

## Veelvoorkomende oorzaken

- Verkeerde interfacenaam na hardware- of VM-wijziging (`ens18` is nu `ens19`).
- Verkeerd subnet of gateway in een statische configuratie.
- DHCP-server of relay onbereikbaar.
- DNS wijst naar een server die niet meer bestaat.
- Firewall of security group blokkeert verkeer.

## Controle achteraf

De link is `UP`, het IP en de default route zijn aanwezig, de gateway en `1.1.1.1` antwoorden op ping, een naam wordt opgelost en de oorspronkelijke dienst werkt. Noteer de oorzaak in het ticket.

---
id: linux-diagnosepad-hoge-load
title: Diagnosepad: Linux-server is traag of heeft hoge load
category: linux
subcategory: Troubleshooting
description: Systematisch uitzoeken of een trage Linux-server een CPU-, geheugen-, schijf- of netwerkprobleem heeft en welk proces de oorzaak is.
kind: troubleshooting
platform: Ubuntu Server 22.04/24.04 LTS; Debian
version: procps, sysstat
difficulty: gemiddeld
tech: [Linux, top, vmstat, iostat, ps]
tags: [hoge load, trage server, cpu hoog, geheugen vol, iowait, load average, top, htop, ps, vmstat, iostat, performance troubleshooting, oom, swap, proces zoeken, diagnose, server traag]
wp: [B1-K1-W1, B1-K2-W2]
related: [linux-prestaties-vmstat-iostat-load, linux-processen-ps-top-kill, linux-swap-geheugen-oom, linux-dmesg-kernelmeldingen]
rights: Lezen als gebruiker; processen stoppen vraagt sudo voor andermans processen
status: general
errorcodes: []
source: procps en sysstat man-pagina's | https://manpages.debian.org/ | general | niet live gecontroleerd
---

## Doel

Bepaal in een vaste volgorde waar de vertraging zit en welk proces of welke dienst de oorzaak is, zonder ondoordacht processen te stoppen.

## Stap 1: hoe erg en sinds wanneer?

```bash safe
uptime
nproc
```

Vergelijk load average met het aantal kernen. Is de 1-minuutwaarde veel hoger dan de 15-minuutwaarde, dan is het probleem recent. Vraag ook: sinds wanneer, wat is er veranderd (update, deploy, piek in gebruik)?

## Stap 2: CPU, geheugen of I/O?

```bash safe
vmstat 1 5
```

| Zie je | Oorzaak |
|---|---|
| `us`/`sy` hoog, `id` laag, `r` hoger dan kernen | CPU-bound |
| `wa` hoog, `b` hoger dan 0 | Schijf-I/O-bound |
| `si`/`so` boven 0, weinig `free`/`available` | Geheugentekort |
| `st` hoog (VM) | Hypervisor geeft te weinig CPU |

## Stap 3: welk proces?

```bash safe
top -b -n 1 | head -n 15
ps aux --sort=-%cpu | head -n 10
ps aux --sort=-%mem | head -n 10
```

In `top` is `P` sorteren op CPU en `M` op geheugen. Let op een proces in toestand `D` (wacht op I/O): dat wijst op een schijf- of NFS-probleem.

## Stap 4: schijf

```bash safe
df -h
df -i
iostat -x 1 3
```

Een volle schijf of inodes (`df -i`) geeft vreemde fouten en vertraging. `iostat` laat zien welk apparaat bezet is. Zoek met `lsof +L1` naar verwijderde maar open bestanden die ruimte vasthouden.

## Stap 5: geheugen en OOM

```bash safe
free -h
sudo dmesg -T | grep -i "out of memory"
```

Heeft de OOM-killer toegeslagen? Dan heb je meldingen `Killed process`. Los het geheugentekort op of beperk de applicatie.

## Stap 6: logs rond het tijdstip

```bash safe
journalctl --since "30 min ago" -p warning --no-pager | tail -n 50
```

Zoek herstartende services, time-outs of foutstormen.

## Stap 7: actie

| Oorzaak | Mogelijke actie |
|---|---|
| Een uitzonderlijk proces | Eerst begrijpen waarom (taak, lus, aanval); dan netjes stoppen via de service (`systemctl stop`) en pas als laatste `kill` |
| Te weinig geheugen | Geheugen toevoegen, applicatielimieten, swap bekijken |
| Schijf te traag of vol | Opruimen, logrotate, snellere opslag |
| Piek in verkeer | Schalen of beperken |

```bash change admin
sudo systemctl restart nginx
```

> [!LET OP] Een herstart verbergt vaak de oorzaak. Verzamel eerst gegevens (`top`, `vmstat`, logs) zodat je de oorzaak kunt vinden en herhaling voorkomt.

## Controle achteraf

Load average daalt en blijft laag, `vmstat` toont normale waarden, de applicatie reageert snel en een herhaalmeting na enkele uren bevestigt dat het probleem niet terugkomt.

---
id: linux-quota-limits-ulimit
title: Quota en limieten: schijfquota, ulimit en limits.conf (concept)
category: linux
subcategory: Beheer
description: Het verschil tussen schijfquota per gebruiker en procesgrenzen (ulimit, limits.conf, systemd), met de basisstappen om gebruikersquota in te schakelen op ext4 en limieten te controleren.
kind: concept
platform: Ubuntu Server 22.04/24.04 LTS; Debian
version: quota-tools, PAM limits, systemd
difficulty: gevorderd
tech: [Linux, quota, ulimit, limits.conf, systemd]
tags: [quota, schijfquota, disk quota, usrquota, grpquota, edquota, repquota, quotacheck, quotaon, ulimit, limits.conf, limits.d, nofile, nproc, LimitNOFILE, open files, procesgrenzen, resource limits]
wp: [B1-K2-W2, B1-K2-W1]
related: [linux-open-file-limieten-troubleshooting, linux-mount-fstab, linux-gebruikers-groepen-sudo, linux-schijfbeheer-lsblk-df-du]
rights: sudo/root nodig
status: unverified
errorcodes: [quotactl: Quota format not supported, Disk quota exceeded]
source: quota(1), edquota(8) en limits.conf(5) man-pagina's | https://manpages.debian.org/ | unverified | niet live gecontroleerd
---

## Doel

Twee verschillende dingen heten "limieten": schijfquota beperken hoeveel opslag een gebruiker of groep mag gebruiken; resource limits (ulimit) beperken wat een proces mag doen (open bestanden, aantal processen). Dit artikel legt beide uit.

## Resource limits (ulimit)

```bash safe
ulimit -a
ulimit -n
ulimit -Hn
```

`-n` is het aantal open bestanden, `-S` en `-H` tonen de soft- en hard-limiet. Een gebruiker kan zijn soft-limiet tot de hard-limiet verhogen; alleen root verhoogt de hard-limiet.

Permanente limieten voor inlogsessies via PAM:

```text
# /etc/security/limits.d/90-mijnapp.conf
mijnapp  soft  nofile  65536
mijnapp  hard  nofile  65536
```

Voor services die door systemd gestart worden, gelden de limieten van de unit, niet `limits.conf`:

```text
# in de [Service]-sectie (via: sudo systemctl edit mijnapp.service)
LimitNOFILE=65536
```

```bash change admin
sudo systemctl daemon-reload
sudo systemctl restart mijnapp.service
```

Controleer de actieve limiet van een draaiend proces:

```bash safe
cat /proc/<pid>/limits
```

Zie ook het artikel over open-bestandlimieten voor troubleshooting.

## Schijfquota (concept)

Quota werken per bestandssysteem, per gebruiker en/of groep. Er zijn zachte en harde limieten voor blokken (ruimte) en inodes (aantal bestanden), plus een kruimeltijd (grace period) waarin je boven de zachte limiet mag blijven.

Basisstappen op ext4 (oefen eerst op een testsysteem):

```bash change admin
sudo apt install quota
```

1. Voeg `usrquota` en/of `grpquota` toe aan de mountopties in `/etc/fstab` van het betreffende bestandssysteem en mount opnieuw (`sudo mount -o remount /data`).
2. Maak de quotabestanden aan en schakel quota in:

```bash change admin
sudo quotacheck -cug /data
sudo quotaon -v /data
```

3. Stel limieten in en bekijk ze:

```bash change admin
sudo edquota -u gebruiker
```

```bash safe admin
sudo repquota -s /data
quota -s
```

`edquota` opent een editor met de limieten voor die gebruiker.

> [!VERIFIEER] De precieze stappen en ondersteuning verschillen per bestandssysteem (ext4, xfs gebruikt eigen tools) en kernelversie, en nieuwere kernels kennen ook ingebouwde quotafuncties voor ext4. Controleer de man-pagina's en test in een VM voordat je dit in productie gebruikt.

## Veelvoorkomende fouten

- `Disk quota exceeded`: de gebruiker zit boven de harde limiet of de kruimeltijd is verlopen; ruim op of verhoog de limiet bewust.
- Quota ingesteld maar niet actief: bestandssysteem niet opnieuw gemount met `usrquota`, of `quotaon` niet uitgevoerd.
- `ulimit -n` in je shell verhoogd maar de service heeft nog de oude limiet: gebruik `LimitNOFILE` in de unit.
- Wijziging in `limits.conf` doet niets voor een service: PAM-limieten gelden voor sessies, niet voor systemd-services.

## Controle achteraf

`repquota` toont de verwachte limieten per gebruiker en `cat /proc/<pid>/limits` toont de ingestelde limiet voor het proces.

---
id: linux-setuid-setgid-sticky-bit
title: setuid, setgid en sticky bit uitgelegd
category: linux
subcategory: Rechten
description: De speciale permissiebits setuid, setgid en sticky begrijpen, zetten en controleren, met voorbeelden zoals /tmp en gedeelde groepsmappen en de beveiligingsrisico's.
kind: concept
platform: Ubuntu Server 22.04/24.04 LTS; Debian
version: coreutils chmod, ls, find
difficulty: gemiddeld
tech: [Linux, chmod, permissions]
tags: [setuid, setgid, sticky bit, suid, sgid, chmod 4755, chmod 2775, chmod 1777, speciale rechten, special permissions, /tmp, passwd, rwsr, rws, T, S, gedeelde map, privilege escalation, find -perm]
wp: [B1-K2-W2, P2-K2-W1]
related: [linux-permissies-chmod-chown, linux-acl-setfacl-getfacl, linux-find-recepten, hardening-checklist-windows-linux]
rights: sudo/root nodig om te wijzigen op bestanden van anderen
status: general
errorcodes: []
source: chmod(1) en credentials(7) man-pagina's | https://manpages.debian.org/ | general | niet live gecontroleerd
---

## Doel

Naast `rwx` kent Linux drie speciale bits. Je ziet ze in `ls -l` en moet ze kennen voor gedeelde mappen en voor beveiligingscontroles.

## Overzicht

| Bit | Octaal | Op een bestand | Op een map |
|---|---|---|---|
| setuid | 4000 | Programma draait met de rechten van de eigenaar | Geen effect (in Linux) |
| setgid | 2000 | Programma draait met de rechten van de groep | Nieuwe bestanden erven de groep van de map |
| sticky | 1000 | Geen effect (in moderne systemen) | Alleen eigenaar van een bestand (of de maphoudster) mag het verwijderen of hernoemen |

## Herkennen in ls

```bash safe
ls -l /usr/bin/passwd
ls -ld /tmp
```

```text output
-rwsr-xr-x 1 root root 59976 ... /usr/bin/passwd
drwxrwxrwt 15 root root  4096 ... /tmp
```

De uitvoer is een voorbeeld; grootte en datum verschillen. De `s` op de plaats van de eigenaar-`x` is setuid (`passwd` moet `/etc/shadow` kunnen schrijven). De `t` aan het einde is de sticky bit op `/tmp`: iedereen mag erin schrijven maar alleen de eigenaar verwijdert eigen bestanden.

Een hoofdletter (`S` of `T`) betekent dat het speciale bit aanstaat zonder onderliggend uitvoerrecht (`x`), wat meestal een instelfout is.

## Instellen

```bash change admin
sudo chmod u+s /pad/naar/programma      # setuid
sudo chmod g+s /srv/gedeeld             # setgid op map
sudo chmod +t /srv/uploads              # sticky op map
sudo chmod 2775 /srv/gedeeld            # octaal: setgid + rwxrwxr-x
sudo chmod 1777 /srv/uploads            # octaal: sticky + rwxrwxrwx
```

## Praktijk: gedeelde projectmap

```bash change admin
sudo mkdir /srv/project
sudo chgrp team /srv/project
sudo chmod 2775 /srv/project
```

Met setgid krijgt elk nieuw bestand in `/srv/project` de groep `team`, zodat collega's kunnen samenwerken. De `umask` van de gebruikers bepaalt of de groep ook mag schrijven (bijvoorbeeld `umask 002`). Voor fijnmaziger rechten zijn ACL's een alternatief.

## Beveiliging: setuid-bestanden controleren

```bash safe
find / -xdev -type f -perm -4000 2>/dev/null
find / -xdev -type f -perm -2000 2>/dev/null
```

Vergelijk de lijst met wat je verwacht (bijvoorbeeld `sudo`, `passwd`, `mount`). Onverwachte setuid-bestanden, zeker eigendom van root in een schrijfbare map, zijn een risico.

> [!WAARSCHUWING] Een setuid-root programma met een kwetsbaarheid, of een setuid-script, kan leiden tot privilege escalation. Zet nooit zomaar `chmod u+s` op een shell, editor of interpreter. Linux negeert setuid op scripts met een shebang.

## Veelvoorkomende fouten

- `chmod 777` gebruiken waar een groep met setgid volstaat.
- `T` of `S` in hoofdletters: het onderliggende `x`-bit ontbreekt; corrigeer de rechten.
- Sticky bit vergeten op een openbare uploadmap: gebruikers kunnen elkaars bestanden verwijderen.
- Setgid werkt niet op bestanden die al bestonden: alleen nieuwe bestanden erven de groep; pas bestaande aan met `chgrp -R`.

## Controle achteraf

`ls -ld /srv/project` toont `drwxrwsr-x`, een nieuw bestand krijgt de groep `team`, en `find ... -perm -4000` toont alleen verwachte bestanden.

---
id: linux-bash-sneltoetsen
title: Bash-sneltoetsen en geschiedenis die tijd besparen
category: linux
subcategory: Shell
description: De belangrijkste sneltoetsen voor regelbewerking, geschiedenis en procesbeheer in bash, plus handige geschiedenisuitbreidingen als !! en !$.
kind: reference
platform: Ubuntu Server 22.04/24.04 LTS; Debian; bash
version: bash 5.x (readline)
difficulty: beginner
tech: [Linux, bash, readline]
tags: [bash, sneltoetsen, shortcuts, ctrl+r, ctrl+a, ctrl+e, ctrl+u, ctrl+k, ctrl+w, ctrl+c, ctrl+d, ctrl+z, history, !!, !$, sudo !!, tab completion, readline, terminal, efficient werken]
wp: [B1-K1-W2, B1-K2-W2]
related: [linux-bash-navigatie-bestanden, linux-tmux-screen-sessies, linux-man-pages-gebruiken]
rights: Geen
status: general
errorcodes: []
source: Bash Reference Manual, Readline | https://www.gnu.org/software/bash/manual/ | general | niet live gecontroleerd
---

## Doel

Wie veel in de terminal werkt, wint tijd met een handvol sneltoetsen. Alle toetsen gelden in bash (readline) in de standaard Emacs-modus.

## Cursor en bewerken

| Toets | Actie |
|---|---|
| `Ctrl+A` | Begin van de regel |
| `Ctrl+E` | Einde van de regel |
| `Alt+B` / `Alt+F` | Een woord terug / vooruit |
| `Ctrl+U` | Verwijder alles links van de cursor |
| `Ctrl+K` | Verwijder alles rechts van de cursor |
| `Ctrl+W` | Verwijder het woord links van de cursor |
| `Ctrl+Y` | Plak het laatst verwijderde |
| `Ctrl+L` | Scherm leegmaken |

## Geschiedenis

| Toets | Actie |
|---|---|
| Pijl omhoog/omlaag | Eerdere commando's |
| `Ctrl+R` | Zoek terug in de geschiedenis (typ een deel; nogmaals `Ctrl+R` voor de volgende) |
| `Alt+.` | Laatste argument van het vorige commando |
| `Tab` | Aanvullen; twee keer `Tab` toont opties |

```bash safe
history | tail -n 20
history | grep ssh
```

## Geschiedenisuitbreiding

```bash change admin
sudo !!
```

`!!` herhaalt het vorige commando; `sudo !!` voert het opnieuw uit met sudo (handig na `Permission denied`).

```bash safe
mkdir /srv/data
cd !$
```

`!$` is het laatste woord van het vorige commando. Gebruik het bij commando's die je kent; lees wat er staat voordat je op Enter drukt.

> [!LET OP] Geschiedenisuitbreidingen voeren uit wat ze uitbreiden. Met `sudo !!` na een destructief commando voer je dat commando opnieuw uit met rootrechten. Controleer eerst met `!!:p` (toont zonder uit te voeren).

## Processen en sessie

| Toets | Actie |
|---|---|
| `Ctrl+C` | Onderbreek het lopende commando |
| `Ctrl+Z` | Zet op pauze en naar de achtergrond (`fg` om terug te halen, `bg` om te laten doorlopen) |
| `Ctrl+D` | Einde van invoer; sluit de shell als de regel leeg is |
| `Ctrl+S` / `Ctrl+Q` | Uitvoer bevriezen / hervatten (als je scherm lijkt vast te staan) |

## Wat niet in de geschiedenis moet

Een commando met een spatie ervoor komt op sommige configuraties niet in de geschiedenis (afhankelijk van `HISTCONTROL=ignorespace` of `ignoreboth`; dat is op veel distributies standaard, maar controleer het). Typ wachtwoorden niet als argument: ze komen in de geschiedenis en de procslijst terecht.

```bash safe
echo $HISTCONTROL
```

## Veelvoorkomende fouten

- Scherm lijkt vast: per ongeluk `Ctrl+S`; druk `Ctrl+Q`.
- `Ctrl+Z` gebruikt in plaats van `Ctrl+C`: het proces staat op pauze, niet beeindigd; zie `jobs` en `fg`.
- `!!` te snel gebruikt met een risicovol commando.
- Geschiedenis verloren na een afgesloten sessie: bash schrijft de geschiedenis bij het afsluiten van de shell; meerdere sessies kunnen elkaar overschrijven.

## Controle achteraf

Je kunt een eerder commando met `Ctrl+R` terugvinden en aanpassen zonder opnieuw te typen, en `history` toont de verwachte regels.

---
id: linux-man-pages-gebruiken
title: man-pages en help gebruiken
category: linux
subcategory: Shell
description: Zelf antwoorden vinden in Linux met man, de secties, zoeken met apropos, --help, info en tips om een man-pagina snel te lezen.
kind: reference
platform: Ubuntu Server 22.04/24.04 LTS; Debian
version: man-db, util-linux
difficulty: beginner
tech: [Linux, man, man-db]
tags: [man, man pages, manpagina, apropos, whatis, man -k, --help, info, tldr, documentatie, secties, man 5, man 8, hulp, help, handleiding, zoeken in man, linux help]
wp: [B1-K1-W2, B1-K2-W2]
related: [linux-bash-sneltoetsen, linux-bash-navigatie-bestanden, linux-grep-regex-basis]
rights: Geen
status: general
errorcodes: [No manual entry for]
source: man(1) man-pagina | https://manpages.debian.org/ | general | niet live gecontroleerd
---

## Doel

Bijna elk commando heeft een handleiding op het systeem zelf. Die is offline beschikbaar, past bij de geinstalleerde versie en is vaak de betrouwbaarste bron.

## man openen

```bash safe
man ls
man 5 passwd
man 8 useradd
```

`man` opent de pagina in `less`, dus de `less`-toetsen werken: spatie voor volgende pagina, `b` terug, `/tekst` zoeken, `n` volgende treffer, `q` sluiten.

## Secties

| Sectie | Inhoud |
|---|---|
| 1 | Gebruikerscommando's |
| 2 | Systeemaanroepen |
| 3 | Bibliotheekfuncties |
| 4 | Apparaten en speciale bestanden |
| 5 | Bestandsformaten en configuratie |
| 7 | Overzichten en conventies |
| 8 | Beheercommando's |

Dezelfde naam kan in meerdere secties staan, zoals `passwd` (commando in sectie 1) en `passwd` (bestandsformaat in sectie 5). Kies met `man 1 passwd` of `man 5 passwd`.

## Zoeken als je de naam niet weet

```bash safe
man -k "network"
apropos "disk usage"
whatis ls
man -f passwd
```

`man -k` en `apropos` zoeken in de korte beschrijvingen. Als de zoekindex leeg is, ontbreekt de man-database; werk die bij met `sudo mandb`.

```bash change admin
sudo mandb
```

## Een pagina snel lezen

- Lees eerst NAME en SYNOPSIS: wat het doet en hoe je het aanroept.
- Zoek naar een optie met `/` gevolgd door bijvoorbeeld `-r` of een woord.
- Blokhaken `[ ]` in SYNOPSIS betekenen optioneel; `|` betekent of; onderstreepte of cursieve termen vervang je door je eigen waarde.
- Vaak staan onderaan EXAMPLES en SEE ALSO.

## Andere hulp

```bash safe
ls --help | less
type cd
help cd
info coreutils
```

`--help` geeft een korte samenvatting. Voor ingebouwde bash-commando's zoals `cd` is er `help` in plaats van `man`.

## Uitvoer opslaan of als tekst gebruiken

```bash safe
man ls | col -b > ls-man.txt
```

## Veelvoorkomende fouten

- `No manual entry for ...`: het pakket met de man-pagina is niet geinstalleerd (bijvoorbeeld in minimale images), de naam klopt niet of je hebt de verkeerde sectie. Probeer `apropos` of installeer het pakket `man-db` en `manpages`.
- Gedrag wijkt af van het voorbeeld uit een forum: de versie of distributie verschilt; de lokale man-pagina geldt voor jouw systeem.
- Een shell-ingebouwde functie via `man` zoeken: gebruik `help <naam>` of `man bash`.

## Controle achteraf

Je hebt de gezochte optie in de man-pagina gevonden en gecontroleerd dat het commando met die optie werkt op jouw systeem (bijvoorbeeld met een proefrun).

