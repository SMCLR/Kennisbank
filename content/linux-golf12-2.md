---
id: lnx12-lvm-thin-provisioning-pool-beheer
title: LVM Thin Provisioning pool aanmaken, monitoren en uitbreiden
category: linux
subcategory: Opslag & LVM
description: Maak een LVM thin pool aan, deel flexibel volumes uit met overprovisioning en voorkom uitval door tijdige monitoring en autoextend.
kind: procedure
platform: Linux (RHEL / Rocky / Ubuntu / Debian)
difficulty: gevorderd
tech: [Linux, LVM2, Device Mapper]
tags: [lvm, thin-provisioning, storage, lvcreate, lvextend, dmeventd]
wp: [B1-K1-W2, P2-K1-W2]
related: [lnx12-lvm-snapshot-herstel-merge, lnx12-xfs-xfs-growfs-online-vergroten, lnx12-fstrim-discard-ssd-onderhoud]
status: unverified
errorcodes: []
---

Met **LVM Thin Provisioning** wijs je virtuele schijfruimte toe aan logical volumes zonder die ruimte direct fysiek te reserveren. Blokken worden pas vanuit een gedeelde *thin pool* toegekend op het moment dat een applicatie daadwerkelijk data wegschrijft. Dit is vooral handig voor virtualisatiehosts, containers en snelle snapshots, maar vereist actieve bewaking van zowel de data- als de metadatapool.

> [!WAARSCHUWING] Wanneer een thin pool of de bijbehorende metadatapool 100% vol raakt, gaan alle thin volumes in die pool op read-only of hangen I/O-operaties. Zorg altijd voor monitoring en `dmeventd` autoextend.

## Benodigde pakketten controleren

Voor thin provisioning gebruikt LVM2 de kernelmodule `dm-thin-pool` en de `thin-provisioning-tools` (onder andere `thin_check` en `thin_repair`).

```bash safe
# Debian / Ubuntu
dpkg -l lvm2 thin-provisioning-tools

# RHEL / Rocky / AlmaLinux
rpm -q lvm2 device-mapper-persistent-data
```

## Thin pool en thin volumes aanmaken

In dit voorbeeld bestaat volume group `vg_data` al met voldoende vrije ruimte (`vgs`). Je maakt eerst de thin pool aan en daarna een of meer thin volumes met een virtuele grootte (`-V`).

```bash change admin
# Maak een thin pool van 100 GiB aan (LVM kiest automatisch een passende metadatagrootte)
sudo lvcreate --type thin-pool -L 100G -n tp_apps vg_data

# Maak twee thin volumes van elk 80 GiB virtueel (samen 160 GiB: overprovisioning)
sudo lvcreate -V 80G -T vg_data/tp_apps -n lv_web
sudo lvcreate -V 80G -T vg_data/tp_apps -n lv_db
```

Formatteer en mount de volumes zoals bij reguliere LVM-volumes:

```bash change admin
sudo mkfs.xfs /dev/vg_data/lv_web
sudo mkdir -p /srv/web
sudo mount /dev/vg_data/lv_web /srv/web
```

## Bezetting van data en metadata monitoren

Controleer periodiek zowel `Data%` als `Meta%` met `lvs`. Een volle metadatapool veroorzaakt net zo goed uitval als een volle datapool, ook al is er nog fysieke dataruimte vrij.

```bash safe admin
sudo lvs -a -o lv_name,vg_name,lv_attr,lv_size,pool_lv,data_percent,metadata_percent vg_data
```

```output
  LV              VG      Attr       LSize   Pool    Data%  Meta%
  lv_db           vg_data Vwi-a-tz--  80.00g tp_apps 12.40
  lv_web          vg_data Vwi-a-tz--  80.00g tp_apps 34.85
  tp_apps         vg_data twi-aotz-- 100.00g         37.80  14.22
  [tp_apps_tdata] vg_data Twi-ao---- 100.00g
  [tp_apps_tmeta] vg_data ewi-ao---- 104.00m
```

## Automatisch uitbreiden instellen met dmeventd

LVM kan een thin pool automatisch uitbreiden zodra een drempelwaarde wordt bereikt, zolang er vrije extents in de volume group zijn. Controleer eerst of `lvm2-monitor` actief is:

```bash safe admin
sudo systemctl status lvm2-monitor.service
```

Pas vervolgens in `/etc/lvm/lvm.conf` onder de sectie `activation` de drempelwaarde en het groeipercentage aan:

```conf
activation {
    thin_pool_autoextend_threshold = 80
    thin_pool_autoextend_percent = 20
}
```

Met deze instelling breidt `dmeventd` de thin pool automatisch met 20% uit zodra de data- of metadatabezetting 80% bereikt. Controleer of monitoring op het volume actief is:

```bash safe admin
sudo lvs -o lv_name,seg_monitor vg_data/tp_apps
```

## Thin pool en metadata handmatig uitbreiden

Wil je vooraf meer fysieke ruimte of extra metadata toevoegen zonder op de drempelwaarde te wachten, gebruik dan `lvextend`:

```bash change admin
# Datapool met 50 GiB uitbreiden
sudo lvextend -L +50G vg_data/tp_apps

# Alleen de metadatapool met 128 MiB uitbreiden
sudo lvextend --poolmetadatasize +128M vg_data/tp_apps
```

> [!TIP] Verwijderde bestanden binnen een thin volume geven blokken pas terug aan de thin pool wanneer `fstrim` wordt uitgevoerd. Combineer thin provisioning daarom altijd met een actieve `fstrim.timer`.

## Veelgemaakte fouten

- **Alleen op `df -h` letten:** `df` toont de virtuele grootte van het thin volume, niet hoeveel fysieke ruimte nog vrij is in de onderliggende thin pool.
- **Geen vrije ruimte in de VG overlaten:** Als je 100% van de volume group direct aan de thin pool toekent, heeft `thin_pool_autoextend` geen extents meer om te groeien. Houd altijd reserve-extents vrij of voeg tijdig een nieuwe PV toe.
- **`lvm2-monitor` vergeten:** Zonder actieve `dmeventd` doet de `thin_pool_autoextend_*` configuratie niets.

---
id: lnx12-lvm-snapshot-herstel-merge
title: LVM-snapshot maken voor updates en terugrollen met lvconvert --merge
category: linux
subcategory: Opslag & LVM
description: Maak voor risicovolle updates een LVM-snapshot van een volume en rol wijzigingen betrouwbaar terug met lvconvert --merge.
kind: procedure
platform: Linux (RHEL / Rocky / Ubuntu / Debian)
difficulty: gemiddeld
tech: [Linux, LVM2]
tags: [lvm, snapshot, rollback, lvcreate, lvconvert, onderhoud]
wp: [B1-K1-W2, P2-K1-W2]
related: [lnx12-lvm-thin-provisioning-pool-beheer, lnx12-btrfs-subvolumes-snapshots-beheer, lnx12-zfs-zpool-scrub-dataset-snapshots]
status: unverified
errorcodes: []
---

Een klassieke **LVM-snapshot** legt op basis van *Copy-on-Write (CoW)* de status van een logical volume vast op een specifiek tijdstip. Voor grote pakketupdates, database-migraties of configuratiewijzigingen kun je hiermee snel terug naar de uitgangssituatie zonder een volledige backup terug te zetten.

> [!LET OP] Een LVM-snapshot is geen vervanging voor een externe backup. De snapshot staat in dezelfde volume group als het bronvolume en gaat verloren als de onderliggende schijf uitvalt.

## Vrije ruimte in de volume group controleren

Een klassieke snapshot vereist vrije extents in dezelfde volume group als het bronvolume. De grootte moet voldoende zijn voor alle blokken die tijdens het onderhoud worden overschreven.

```bash safe admin
sudo vgs
```

```output
  VG   #PV #LV #SN Attr   VSize   VFree
  vg0    1   2   0 wz--n- 100.00g 15.00g
```

## Snapshot aanmaken voor de wijziging

Maak een snapshot van bijvoorbeeld `/dev/vg0/lv_app` met `-s` (`--snapshot`). Kies een ruime grootte (`-L`), bijvoorbeeld 5 GiB:

```bash change admin
sudo lvcreate -s -n lv_app_snap -L 5G /dev/vg0/lv_app
```

Controleer de status en het gebruikte percentage (`Snap%`):

```bash safe admin
sudo lvs -o lv_name,vg_name,lv_attr,lv_size,origin,snap_percent vg0
```

```output
  LV          VG  Attr       LSize  Origin Snap%
  lv_app      vg0 owi-aos--- 40.00g
  lv_app_snap vg0 swi-a-s---  5.00g lv_app 0.12
```

> [!WAARSCHUWING] Als `Snap%` 100% bereikt, wordt de snapshot direct als `Invalid` gemarkeerd en is deze onbruikbaar. Houd het percentage in de gaten en vergroot de snapshot indien nodig met `sudo lvextend -L +5G /dev/vg0/lv_app_snap`.

## Scenario A: Update geslaagd — snapshot opruimen

Laat klassieke LVM-snapshots nooit onnodig lang staan: elke schrijfoperatie naar het bronvolume veroorzaakt extra CoW-overhead. Verwijder de snapshot zodra de update succesvol is getest:

```bash danger admin
sudo lvremove /dev/vg0/lv_app_snap
```

## Scenario B: Update mislukt — terugrollen met lvconvert --merge

Wanneer je wilt terugkeren naar de staat van de snapshot, gebruik je `lvconvert --merge`. De aanpak verschilt tussen een datavolume dat je kunt unmounten en het actieve root-bestandssysteem (`/`).

### Datavolume (unmount mogelijk)

Unmount het bronvolume eerst, start de merge en mount daarna opnieuw:

```bash danger admin
sudo umount /srv/app
sudo lvconvert --merge /dev/vg0/lv_app_snap
```

Na het commando worden de opgeslagen blokken teruggeschreven naar `lv_app` en verdwijnt `lv_app_snap` automatisch. Controleer de voortgang met `lvs` en mount het volume daarna weer:

```bash safe admin
sudo lvs vg0
```

```bash change admin
sudo mount /dev/vg0/lv_app /srv/app
```

### Root-volume (unmount niet mogelijk)

Bij een actief gemount volume zoals `/` kan LVM de merge niet direct uitvoeren. LVM plant de merge dan in voor de volgende activatie van het volume:

```bash danger admin
sudo lvconvert --merge /dev/vg0/lv_root_snap
```

```output
  Delaying merge since origin is open.
  Merging of snapshot vg0/lv_root_snap will occur on next activation of vg0/lv_root.
```

Herstart de server om de rollback daadwerkelijk te starten:

```bash danger admin
sudo systemctl reboot
```

Direct na de herstart draait het systeem op de herstelde toestand terwijl de blokken op de achtergrond worden samengevoegd. Controleer na de reboot met `sudo lvs` of de snapshot volledig is verdwenen.

## Veelgemaakte fouten

- **Te kleine snapshot kiezen:** Bij een grote dist-upgrade of database-reïndexering loopt een snapshot van 1 GiB snel vol.
- **Snapshot vergeten te verwijderen:** Na dagen of weken kan een vergeten snapshot alsnog vollopen en onnodig schrijfprestaties kosten.
- **Database niet stilzetten of flushen:** Voor een consistente database-snapshot is het verstandig de database kort te pauzeren of een `FLUSH TABLES WITH READ LOCK` / checkpoint uit te voeren voor je `lvcreate -s` draait.

---
id: lnx12-lvm-cache-ssd-versnellen
title: Trage HDD-volumes versnellen met een SSD als LVM-cache
category: linux
subcategory: Opslag & LVM
description: Koppel een snelle SSD of NVMe als dm-cache aan een bestaand HDD logical volume om lees- en schrijfprestaties te verbeteren.
kind: procedure
platform: Linux (RHEL / Rocky / Ubuntu / Debian)
difficulty: gevorderd
tech: [Linux, LVM2, dm-cache]
tags: [lvm, lvmcache, ssd, performance, lvconvert, storage]
wp: [B1-K1-W2, P2-K1-W2]
related: [lnx12-lvm-thin-provisioning-pool-beheer, lnx12-fstrim-discard-ssd-onderhoud, lnx12-mdadm-raid-degraded-schijf-vervangen]
status: unverified
errorcodes: []
---

Met **LVM Cache** (`dm-cache`) gebruik je een relatief kleine, snelle SSD of NVMe als cachelaag voor een groot, trager HDD-volume. Veelgevraagde blokken (*hot data*) worden automatisch op de SSD gehouden, terwijl het bestaande bestandssysteem en de data op het HDD-volume behouden blijven.

## Cache-modus kiezen: writethrough versus writeback

| Modus | Werking | Veiligheid bij SSD-uitval | Prestaties |
|---|---|---|---|
| `writethrough` | Schrijfacties gaan eerst naar zowel SSD als HDD voordat ze bevestigd worden | Hoog: geen dataverlies als de SSD uitvalt | Vooral winst bij lezen |
| `writeback` | Schrijfacties worden direct op de SSD bevestigd en later naar de HDD geschreven | Risico op dataverlies als een enkele niet-redundante SSD uitvalt | Winst bij zowel lezen als schrijven |

> [!WAARSCHUWING] Gebruik `writeback` alleen wanneer de SSD-cache zelf redundant is (bijvoorbeeld RAID 1). Kies bij een enkele SSD altijd voor `writethrough`.

## SSD toevoegen aan de bestaande volume group

Stel dat `vg_data` het HDD-volume `lv_archive` bevat (op `/dev/sdb`) en je een nieuwe SSD-partitie `/dev/nvme0n1p1` wilt inzetten als cache. Voeg de SSD eerst als physical volume toe aan dezelfde volume group:

```bash change admin
sudo pvcreate /dev/nvme0n1p1
sudo vgextend vg_data /dev/nvme0n1p1
sudo pvs
```

## Cache-volume aanmaken en koppelen

Sinds moderne LVM2-versies kun je direct een enkel cache-volume (`--cachevol`) aanmaken op de SSD en dit met één commando koppelen aan het bronvolume. LVM beheert de metadata dan intern.

```bash change admin
# Maak een 50 GiB LV aan op uitsluitend de NVMe-schijf
sudo lvcreate -L 50G -n lv_cache vg_data /dev/nvme0n1p1

# Koppel de cache in writethrough-modus aan het bestaande HDD-volume
sudo lvconvert --type cache --cachevol lv_cache --cachemode writethrough vg_data/lv_archive
```

> [!INFO] Het bronvolume (`lv_archive`) hoeft hiervoor niet geformatteerd te worden; de bestaande data blijft intact. Voer de omzetting bij voorkeur uit op een rustig moment of nadat het volume tijdelijk is ge-unmount.

## Cache-status en hitrate controleren

Inspecteer met `lvs` of het volume daadwerkelijk `cache` gebruikt en hoe effectief de cache is:

```bash safe admin
sudo lvs -a -o lv_name,lv_attr,lv_size,cache_mode,cache_used_blocks,cache_dirty_blocks,cache_read_hits,cache_read_misses vg_data
```

```output
  LV              Attr       LSize   CacheMode    CacheUsedBlocks CacheDirtyBlocks CacheReadHits CacheReadMisses
  lv_archive      Cwi-aoC---   2.00t writethrough 42.15%          0.00%            184210        29412
  [lv_cache_cvol] Cwi-aoC---  50.00g
```

Een hoge verhouding `CacheReadHits` ten opzichte van `CacheReadMisses` geeft aan dat de werkbelasting goed profiteert van de SSD.

## Cache veilig loskoppelen en verwijderen

Wil je de SSD vervangen of verwijderen uit de volume group? Koppel de cache dan altijd netjes los met `--uncache` (verwijdert het cache-volume direct) of `--splitcache` (behoudt het cache-volume als losse LV). Bij `writeback` spoelt LVM eerst alle vuile blokken (*dirty blocks*) terug naar de HDD.

```bash change admin
sudo lvconvert --uncache vg_data/lv_archive
```

Controleer daarna met `lvs` of het attribuut `C` verdwenen is voordat je de SSD uit de volume group haalt met `sudo vgreduce vg_data /dev/nvme0n1p1`.

## Veelgemaakte fouten

- **Device-pad vergeten bij `lvcreate`:** Als je `/dev/nvme0n1p1` weglaat aan het eind van `lvcreate`, kan LVM de cache per ongeluk op de trage HDD plaatsen.
- **SSD fysiek lostrekken zonder `--uncache`:** Ook bij `writethrough` verwacht LVM de cache-metadata bij het activeren van het volume; een ontbrekende cache-PV blokkeert de normale activatie.

---
id: lnx12-mdadm-raid-degraded-schijf-vervangen
title: Defecte schijf in een Linux mdadm software-RAID veilig vervangen en herbouwen
category: linux
subcategory: Opslag & RAID
description: Herken een degraded mdadm RAID-array, verwijder de defecte schijf veilig, kopieer de partitietabel en herbouw de array zonder dataverlies.
kind: troubleshooting
platform: Linux (RHEL / Rocky / Ubuntu / Debian)
difficulty: gemiddeld
tech: [Linux, mdadm, Software RAID]
tags: [mdadm, raid, degraded, rebuild, storage, troubleshooting]
wp: [B1-K1-W3, P2-K1-W3]
related: [lnx12-lvm-cache-ssd-versnellen, lnx12-xfs-xfs-growfs-online-vergroten, lnx12-multipathd-iscsi-storage-paden]
status: unverified
errorcodes: []
---

Wanneer een harde schijf in een Linux `mdadm` software-RAID uitvalt, draait de array (bij RAID 1, 5, 6 of 10) verder in de status **degraded**. De data is nog bereikbaar, maar de redundantie is verminderd of verdwenen. Een gestructureerde vervanging voorkomt dat je per ongeluk de nog gezonde schijf verwijdert.

## Stap 1: Array-status en defecte schijf vaststellen

Controleer eerst `/proc/mdstat` en vraag details op van de getroffen array (in dit voorbeeld `/dev/md0`, een RAID 1 op `/dev/sda1` en `/dev/sdb1`):

```bash safe
cat /proc/mdstat
```

```output
Personalities : [raid1]
md0 : active raid1 sda1[0] sdb1[1](F)
      976630336 blocks super 1.2 [2/1] [U_]
```

De notatie `[2/1] [U_]` en `(F)` bij `sdb1` geeft aan dat één van de twee schijven is uitgevallen. Vraag het detailoverzicht op:

```bash safe admin
sudo mdadm --detail /dev/md0
```

Noteer het **serienummer** van zowel de defecte schijf als de gezonde schijf voordat je de server opent of een hot-swap schijf trekt:

```bash safe admin
lsblk -o NAME,SIZE,MODEL,SERIAL,FSTYPE
```

> [!GEVAAR] Vertrouw bij het fysiek vervangen nooit alleen op `/dev/sdb` — schijfletters kunnen na een reboot verschuiven. Controleer altijd het fysieke serienummer op het label van de schijf tegen de uitvoer van `lsblk` of `smartctl -i /dev/sdb`.

## Stap 2: Schijf als faulty markeren en uit de array halen

Als de schijf nog niet automatisch als `faulty` is gemarkeerd (bijvoorbeeld bij preventieve vervanging vanwege SMART-fouten), markeer je hem eerst als defect en verwijder je hem daarna uit elke RAID-array waar de schijf deel van uitmaakt:

```bash change admin
sudo mdadm --manage /dev/md0 --fail /dev/sdb1
sudo mdadm --manage /dev/md0 --remove /dev/sdb1
```

Heb je meerdere arrays op dezelfde schijf (bijvoorbeeld `/dev/md0` op `sdb1` en `/dev/md1` op `sdb2`), herhaal deze twee commando's dan voor iedere array.

## Stap 3: Fysieke schijf vervangen en partitietabel kopiëren

Plaats de nieuwe schijf (minimaal even groot als de overgebleven schijf). Controleer met `lsblk` welke apparaatnaam de nieuwe schijf heeft gekregen (hier opnieuw `/dev/sdb`).

Kopieer daarna de partitietabel exact van de gezonde schijf (`/dev/sda`) naar de nieuwe schijf (`/dev/sdb`):

```bash change admin
# Voor GPT-schijven (aanbevolen, vereist gdisk):
# Let op de volgorde: eerst doel (/dev/sdb), daarna bron (/dev/sda)
sudo sgdisk -R /dev/sdb /dev/sda
sudo sgdisk -G /dev/sdb

# Alternatief voor MBR-schijven met sfdisk:
# sudo sfdisk -d /dev/sda | sudo sfdisk /dev/sdb
```

> [!WAARSCHUWING] Bij `sgdisk -R /dev/sdb /dev/sda` staat het **doel** eerst en de **bron** als tweede. Draai dit nooit om, anders overschrijf je de partitietabel van de enige gezonde schijf! Met `sgdisk -G` geef je de nieuwe schijf unieke GUID's.

Laat de kernel de nieuwe partitietabel inlezen:

```bash change admin
sudo partprobe /dev/sdb
```

## Stap 4: Nieuwe partitie toevoegen en rebuild volgen

Voeg `/dev/sdb1` toe aan de array; `mdadm` start direct automatisch met de synchronisatie (*recovery*):

```bash change admin
sudo mdadm --manage /dev/md0 --add /dev/sdb1
```

Volg de voortgang tot de status weer `[UU]` toont:

```bash safe
watch -n 2 cat /proc/mdstat
```

```output
md0 : active raid1 sdb1[2] sda1[0]
      976630336 blocks super 1.2 [2/1] [U_]
      [==>..................]  recovery = 12.4% (121425920/976630336) finish=41.2min speed=345120K/sec
```

## Stap 5: Bootloader en configuratie controleren

Als de vervangen schijf ook een bootschijf is (MBR of EFI), installeer dan GRUB of synchroniseer de EFI System Partition zodat de server ook kan opstarten als `/dev/sda` later uitvalt. Controleer na voltooiing van de rebuild de status:

```bash safe admin
sudo mdadm --detail /dev/md0 | grep -E "State :|Active Devices|Failed Devices"
```

## Veelgemaakte fouten

- **Nieuwe schijf is net iets kleiner:** Een "1 TB" schijf van een ander merk kan enkele sectoren kleiner zijn dan de oorspronkelijke schijf, waardoor `--add` faalt met `not large enough to join array`.
- **Vergeten de UUID/GUID te randomizen:** Zonder `sgdisk -G` hebben beide GPT-schijven identieke partitie-UUID's, wat problemen geeft bij `fstab` of `blkid`.

---
id: lnx12-xfs-xfs-growfs-online-vergroten
title: XFS-bestandssysteem online vergroten na schijf- of LVM-uitbreiding
category: linux
subcategory: Bestandssystemen
description: Vergroot een actief gemount XFS-bestandssysteem zonder downtime nadat de onderliggende virtuele schijf, partitie of LVM-volume is uitgebreid.
kind: procedure
platform: Linux (RHEL / Rocky / Ubuntu / Debian)
difficulty: beginner
tech: [Linux, XFS, LVM2]
tags: [xfs, xfs_growfs, lvextend, growpart, storage, online-resize]
wp: [B1-K1-W2, P2-K1-W2]
related: [lnx12-lvm-thin-provisioning-pool-beheer, lnx12-ext4-tune2fs-reserved-blocks-fsck, lnx12-mdadm-raid-degraded-schijf-vervangen]
status: unverified
errorcodes: []
---

**XFS** is het standaard bestandssysteem op RHEL, Rocky Linux en AlmaLinux en wordt veel gebruikt op grote datapartities. Een belangrijk kenmerk van XFS is dat het bestandssysteem **online kan worden vergroot** (terwijl het gemount is), maar **niet kan worden verkleind**.

> [!LET OP] XFS ondersteunt geen `shrink`. Wil je een XFS-volume kleiner maken, dan moet je een backup maken, het volume opnieuw aanmaken op het kleinere formaat en de data terugzetten.

## Huidige indeling controleren

Controleer eerst of het bestandssysteem op een directe partitie of op een LVM logical volume staat, en noteer het mountpoint:

```bash safe
df -hT /srv/data
lsblk -f
```

```output
Filesystem              Type  Size  Used Avail Use% Mounted on
/dev/mapper/vg0-lv_data xfs    50G   46G  4.0G  92% /srv/data
```

## Scenario 1: Virtuele schijf vergroot — kernel laten herscannen

Wanneer je in VMware, Proxmox of een cloudomgeving een bestaande schijf (bijvoorbeeld `/dev/sdb`) vergroot zonder te herstarten, ziet Linux de nieuwe grootte pas na een rescan:

```bash change admin
echo 1 | sudo tee /sys/class/block/sdb/device/rescan
lsblk /dev/sdb
```

Staat het bestandssysteem of de LVM PV op een partitie (zoals `/dev/sdb1`), breid dan eerst die partitie uit met `growpart` (uit pakket `cloud-guest-utils` of `cloud-utils-growpart`):

```bash change admin
sudo growpart /dev/sdb 1
```

## Scenario 2: LVM-laag uitbreiden

Gebruik je LVM op die partitie of schijf, vergroot dan eerst het physical volume en daarna het logical volume:

```bash change admin
# Nieuwe ruimte zichtbaar maken voor LVM
sudo pvresize /dev/sdb1

# Logical volume met alle vrije ruimte uitbreiden
sudo lvextend -l +100%FREE /dev/vg0/lv_data
```

> [!TIP] Met de vlag `-r` (`--resizefs`) roept `lvextend` direct het juiste bestandssysteem-commando (`xfs_growfs` of `resize2fs`) aan: `sudo lvextend -r -l +100%FREE /dev/vg0/lv_data`.

## XFS-bestandssysteem online vergroten

Zodra de onderliggende partitie of LV groter is, laat je XFS de extra ruimte overnemen. Geef aan `xfs_growfs` altijd het **mountpoint** mee (niet het device-pad):

```bash change admin
sudo xfs_growfs /srv/data
```

```output
meta-data=/dev/mapper/vg0-lv_data isize=512    agcount=4, agsize=3276800 blks
         =                       sectsz=512   attr=2, projid32bit=1
data     =                       bsize=4096   blocks=13107200, imaxpct=25
         =                       sunit=0      swidth=0 blks
data blocks changed from 13107200 to 26214400
```

Wil je niet alle beschikbare ruimte gebruiken, geef dan met `-D` een specifiek aantal datablokken op (berekenbaar via `bsize` uit `xfs_info /srv/data`).

## Resultaat verifiëren

Controleer of de nieuwe grootte direct beschikbaar is:

```bash safe
df -hT /srv/data
```

```output
Filesystem              Type  Size  Used Avail Use% Mounted on
/dev/mapper/vg0-lv_data xfs   100G   46G   54G  46% /srv/data
```

## Veelgemaakte fouten

- **`resize2fs` gebruiken op XFS:** `resize2fs` werkt uitsluitend op ext2/ext3/ext4 en geeft op XFS de fout `Bad magic number in super-block`.
- **Device-pad in plaats van mountpoint doorgeven:** Op moderne `xfsprogs`-versies faalt `xfs_growfs /dev/vg0/lv_data` met de melding dat het opgegeven pad geen gemount XFS-bestandssysteem is. Gebruik altijd het mountpoint (`/srv/data`).
- **Vergeten de partitie uit te breiden:** Na een VM-diskuitbreiding ziet `pvresize` niets nieuws zolang de partitie zelf (bijv. `/dev/sdb1`) nog de oude grootte heeft.

---
id: lnx12-ext4-tune2fs-reserved-blocks-fsck
title: Ext4-instellingen tunen met tune2fs: gereserveerde blokken en fsck-interval
category: linux
subcategory: Bestandssystemen
description: Inspecteer en optimaliseer ext4-parameters met tune2fs, zoals gereserveerde blokken voor root en periodieke fsck-controles.
kind: command
platform: Linux (RHEL / Rocky / Ubuntu / Debian)
difficulty: gemiddeld
tech: [Linux, ext4, e2fsprogs]
tags: [ext4, tune2fs, fsck, e2fsck, reserved-blocks, storage]
wp: [B1-K1-W2, P2-K1-W2]
related: [lnx12-xfs-xfs-growfs-online-vergroten, lnx12-fstrim-discard-ssd-onderhoud, lnx12-btrfs-subvolumes-snapshots-beheer]
status: unverified
errorcodes: []
---

Bij het aanmaken van een **ext4**-bestandssysteem reserveert `mkfs.ext4` standaard **5%** van alle blokken voor de `root`-gebruiker en systeemprocessen. Op het root-bestandssysteem (`/`) is dat nuttig zodat logs en beheerprocessen blijven werken als een gewone gebruiker de schijf volschrijft. Op een grote datadisk van bijvoorbeeld 4 TB betekent 5% echter 200 GB ongebruikte ruimte. Met `tune2fs` pas je deze en andere eigenschappen veilig aan.

## Huidige ext4-parameters uitlezen

Bekijk het superblock van het bestandssysteem met `tune2fs -l` (dit is alleen-lezen en mag op een gemount volume):

```bash safe admin
sudo tune2fs -l /dev/vg_data/lv_files | grep -E "Block count|Reserved block count|Mount count|Maximum mount count|Check interval|Last checked"
```

```output
Block count:              524288000
Reserved block count:     26214400
Mount count:              14
Maximum mount count:      -1
Last checked:             Mon Jan 12 09:14:22 2026
Check interval:           0 (<none>)
```

## Gereserveerde blokken aanpassen

Verlaag op een pure datapartitie het gereserveerde percentage naar 1% (of 0% als alleen specifieke applicaties of backups erop schrijven). Deze aanpassing mag online worden uitgevoerd:

```bash change admin
# Verlaag gereserveerde ruimte naar 1%
sudo tune2fs -m 1 /dev/vg_data/lv_files

# Of zet op 0% voor een pure backup- of mediadisk
sudo tune2fs -m 0 /dev/vg_data/lv_files
```

Controleer direct met `df -h` hoeveel extra beschikbare ruimte (`Avail`) er is vrijgekomen.

> [!WAARSCHUWING] Zet gereserveerde blokken op `/` of `/var` nooit op `0%`. Als een applicatie of logfile het bestandssysteem volledig vult, kunnen systeemdaemons en root-sessies vastlopen en neemt fragmentatie toe.

## Fsck-interval en mount-count instellen

Standaard schakelen moderne distributies automatische periodieke `fsck`-controles op basis van tijd of aantal mounts uit (`-1` en `0`). Wil je op een server toch periodiek een controle afdwingen bij een herstart, stel dan `-c` (aantal mounts) en/of `-i` (tijdsinterval) in:

```bash change admin
# Forceer fsck na elke 30 mounts of na 180 dagen
sudo tune2fs -c 30 -i 180d /dev/vg_data/lv_files

# Periodieke controle weer uitschakelen
sudo tune2fs -c 0 -i 0 /dev/vg_data/lv_files
```

## Volume-label instellen

Een duidelijk label maakt `/etc/fstab` en beheeroverzichten (`lsblk -f`) leesbaarder (maximaal 16 tekens voor ext4):

```bash change admin
sudo tune2fs -L DATA_FILES /dev/vg_data/lv_files
```

## Handmatige bestandssysteemcontrole uitvoeren

Moet je een volledige integriteitscontrole uitvoeren met `e2fsck`, unmount het bestandssysteem dan altijd eerst:

```bash danger admin
sudo umount /srv/files
sudo e2fsck -f -y /dev/vg_data/lv_files
sudo mount /srv/files
```

> [!GEVAAR] Voer `e2fsck` nooit uit op een read-write gemount bestandssysteem. Dit kan ernstige datacorruptie veroorzaken.

## Veelgemaakte fouten

- **Verwachten dat `df` en `du` altijd gelijk zijn:** Verschillen tussen `Size` en `Used + Avail` in `df -h` worden bij ext4 bijna altijd verklaard door de gereserveerde blokken voor root.
- **Te streng `fsck`-interval op grote volumes:** Een geforceerde `fsck` bij boot op een multi-terabyte schijf kan de herstarttijd van een productieserver met tientallen minuten vertragen.

---
id: lnx12-btrfs-subvolumes-snapshots-beheer
title: Btrfs subvolumes en read-only snapshots beheren en herstellen
category: linux
subcategory: Bestandssystemen
description: Werk met Btrfs subvolumes, maak directe read-only snapshots voor backups of onderhoud en herstel bestanden of een compleet subvolume.
kind: procedure
platform: Linux (Fedora / openSUSE / Ubuntu / Debian)
difficulty: gemiddeld
tech: [Linux, Btrfs]
tags: [btrfs, subvolume, snapshot, rollback, send-receive, storage]
wp: [B1-K1-W2, P2-K1-W2]
related: [lnx12-lvm-snapshot-herstel-merge, lnx12-zfs-zpool-scrub-dataset-snapshots, lnx12-ext4-tune2fs-reserved-blocks-fsck]
status: unverified
errorcodes: []
---

**Btrfs** is een modern Copy-on-Write (CoW) bestandssysteem met ingebouwde ondersteuning voor subvolumes, snapshots, compressie en checksums. Een Btrfs-subvolume gedraagt zich als een afzonderlijk mountbare directoryboom binnen dezelfde opslagpool en kan binnen een seconde worden vastgelegd in een snapshot zonder direct extra schijfruimte te gebruiken.

## Bestaande subvolumes bekijken en aanmaken

Stel dat een Btrfs-bestandssysteem is gemount op `/mnt/btrfs`. Maak subvolumes aan voor data en een aparte map voor snapshots:

```bash change admin
sudo btrfs subvolume create /mnt/btrfs/@data
sudo btrfs subvolume create /mnt/btrfs/@snapshots
```

Bekijk alle aanwezige subvolumes en hun ID:

```bash safe admin
sudo btrfs subvolume list /mnt/btrfs
```

```output
ID 256 gen 18 top level 5 path @data
ID 257 gen 19 top level 5 path @snapshots
```

## Read-only snapshot maken

Voor backups, replicatie en betrouwbare herstelpunten maak je snapshots bij voorkeur **read-only** (`-r`), zodat de momentopname niet per ongeluk kan worden gewijzigd:

```bash change admin
sudo btrfs subvolume snapshot -r /mnt/btrfs/@data /mnt/btrfs/@snapshots/data-2026-03-01
```

## Enkele bestanden of compleet subvolume herstellen

Omdat een snapshot een gewone directorystructuur toont, herstel je losse bestanden eenvoudig door ze terug te kopiëren (met `--reflink=auto` kost dat nauwelijks extra ruimte):

```bash change admin
sudo cp -a --reflink=auto /mnt/btrfs/@snapshots/data-2026-03-01/config.yml /mnt/btrfs/@data/config.yml
```

Wil je het **volledige subvolume** terugrollen naar de snapshot? Hernoem dan het beschadigde subvolume en maak een nieuwe schrijfbare (*writable*) snapshot vanuit de read-only snapshot:

```bash danger admin
# Zorg eerst dat applicaties niet meer schrijven naar @data
sudo mv /mnt/btrfs/@data /mnt/btrfs/@data-broken
sudo btrfs subvolume snapshot /mnt/btrfs/@snapshots/data-2026-03-01 /mnt/btrfs/@data
```

Na controle dat alles werkt, verwijder je het oude subvolume:

```bash danger admin
sudo btrfs subvolume delete /mnt/btrfs/@data-broken
```

## Snapshot kopiëren naar een andere Btrfs-schijf

Read-only snapshots kun je efficiënt naar een tweede Btrfs-bestandssysteem (lokaal of via SSH) sturen met `btrfs send` en `btrfs receive`:

```bash change admin
# Eerste volledige overdracht
sudo btrfs send /mnt/btrfs/@snapshots/data-2026-03-01 | sudo btrfs receive /mnt/backup/

# Incrementele overdracht op basis van de vorige snapshot
sudo btrfs send -p /mnt/btrfs/@snapshots/data-2026-03-01 /mnt/btrfs/@snapshots/data-2026-03-02 | sudo btrfs receive /mnt/backup/
```

## Schijfruimte controleren en snapshots opruimen

Gebruik op Btrfs liever `btrfs filesystem usage` dan alleen `df -h`, omdat Btrfs data en metadata apart alloceert:

```bash safe admin
sudo btrfs filesystem usage /mnt/btrfs
```

Verwijder oude snapshots altijd met `btrfs subvolume delete` (niet met `rm -rf` op een read-only snapshot):

```bash change admin
sudo btrfs subvolume delete /mnt/btrfs/@snapshots/data-2026-03-01
```

## Veelgemaakte fouten

- **Snapshots in hetzelfde subvolume plaatsen:** Plaats snapshots in een apart subvolume (`@snapshots`), anders worden snapshots genest en onoverzichtelijk bij herstel.
- **`btrfs send` gebruiken op een writable snapshot:** `btrfs send` vereist altijd een read-only snapshot (`-r`).
- **Vergeten dat snapshots ruimte vasthouden:** Zolang een snapshot bestaat, worden gewijzigde of verwijderde blokken uit `@data` niet vrijgegeven.

---
id: lnx12-zfs-zpool-scrub-dataset-snapshots
title: OpenZFS zpool controleren met scrub en datasets beschermen met snapshots
category: linux
subcategory: Bestandssystemen
description: Detecteer en herstel stille datacorruptie op OpenZFS met zpool scrub en beheer veilige herstelpunten met ZFS dataset-snapshots.
kind: procedure
platform: Linux (Ubuntu / Debian / Proxmox / RHEL met OpenZFS)
difficulty: gevorderd
tech: [Linux, OpenZFS, ZFS]
tags: [zfs, zpool, scrub, snapshot, rollback, storage]
wp: [B1-K1-W2, P2-K1-W3]
related: [lnx12-btrfs-subvolumes-snapshots-beheer, lnx12-lvm-snapshot-herstel-merge, lnx12-fstrim-discard-ssd-onderhoud]
status: unverified
errorcodes: []
---

**OpenZFS** combineert volume management en bestandssysteem in één laag en bewaart voor elk datablok een cryptografische checksum. Door regelmatig een **scrub** uit te voeren spoor je *silent data corruption* (bit rot) vroegtijdig op en herstelt ZFS beschadigde blokken automatisch vanuit een mirror of RAIDZ-pariteit.

## Status van zpools controleren

Begin altijd met het controleren van de algemene gezondheid en capaciteit van je pools:

```bash safe
zpool list
zpool status -v
```

```output
  pool: tank
 state: ONLINE
  scan: scrub repaired 0B in 00:18:42 with 0 errors on Sun Feb 15 02:18:42 2026
config:

        NAME        STATE     READ WRITE CKSUM
        tank        ONLINE       0     0     0
          mirror-0  ONLINE       0     0     0
            sda     ONLINE       0     0     0
            sdb     ONLINE       0     0     0

errors: No known data errors
```

Let op de kolommen `READ`, `WRITE` en `CKSUM`: oplopende `CKSUM`-fouten wijzen op corrupte blokken, een slechte SATA/SAS-kabel of een achteruitgaande schijf.

## Periodieke scrub uitvoeren en bewaken

Een scrub leest alle gealloceerde blokken in de pool en controleert ze tegen hun checksum. Start handmatig een scrub op pool `tank`:

```bash change admin
sudo zpool scrub tank
```

Volg de voortgang met `zpool status tank`. Moet je de scrub tijdens piekbelasting tijdelijk pauzeren of stoppen?

```bash change admin
# Pauzeren (hervatten met opnieuw 'zpool scrub tank')
sudo zpool scrub -p tank

# Volledig annuleren
sudo zpool scrub -s tank
```

> [!TIP] Op Ubuntu en Debian installeert `zfsutils-linux` standaard een maandelijkse cronjob (`/etc/cron.d/zfsutils-linux`) die op de tweede zondag van de maand een scrub start. Controleer of deze actief is voor jouw pools.

## Dataset aanmaken met compressie

In ZFS organiseer je applicaties en shares bij voorkeur in aparte **datasets**, zodat je per toepassing compressie, quota en snapshots kunt instellen:

```bash change admin
sudo zfs create -o compression=lz4 -o atime=off tank/app
zfs get compression,atime,mountpoint tank/app
```

## Snapshots aanmaken, bekijken en terugrollen

Maak voor een update of migratie direct een snapshot van de dataset (met `-r` ook recursief voor onderliggende datasets):

```bash change admin
sudo zfs snapshot tank/app@voor-update-20260301
```

Bekijk alle snapshots en hoeveel unieke ruimte (`USED`) ze innemen:

```bash safe
zfs list -t snapshot -o name,used,refer,creation
```

```output
NAME                           USED  REFER  CREATION
tank/app@voor-update-20260301  128K  14.2G  Sun Mar  1 10:05 2026
```

Wil je losse bestanden terughalen? Elk ZFS-snapshot is standaard leesbaar via de verborgen map `.zfs/snapshot/<naam>/` binnen het mountpoint van de dataset.

Wil je de hele dataset terugzetten naar het snapshot-moment, gebruik dan `zfs rollback`:

```bash danger admin
sudo zfs rollback tank/app@voor-update-20260301
```

> [!WAARSCHUWING] `zfs rollback` verwijdert alle wijzigingen die na het gekozen snapshot zijn gedaan. Als er nieuwere snapshots bestaan, weigert ZFS de rollback tenzij je `-r` meegeeft (waarmee ook die nieuwere snapshots permanent worden verwijderd).

## Oude snapshots opruimen

Verwijder snapshots die niet meer nodig zijn om blokken vrij te geven:

```bash change admin
sudo zfs destroy tank/app@voor-update-20260301
```

## Veelgemaakte fouten

- **Pool boven 80–85% vullen:** Bij een bijna volle ZFS-pool nemen fragmentatie en schrijflatentie sterk toe; houd idealiter minimaal 15–20% vrij.
- **Nooit scrubben:** Zonder periodieke scrub worden leesfouten op zelden geraadpleegde bestanden pas ontdekt wanneer een tweede schijf uitvalt.

---
id: lnx12-fstrim-discard-ssd-onderhoud
title: Periodieke fstrim.timer en SSD-onderhoud op Linux-servers
category: linux
subcategory: Opslag & Prestaties
description: Controleer TRIM/UNMAP-ondersteuning op SSD's en VM-disks en richt wekelijkse fstrim.timer in voor blijvende schrijfprestaties en ruimteherwinning.
kind: procedure
platform: Linux (RHEL / Rocky / Ubuntu / Debian)
difficulty: beginner
tech: [Linux, systemd, SSD, NVMe]
tags: [fstrim, trim, discard, ssd, nvme, systemd-timer]
wp: [B1-K1-W2, P2-K1-W2]
related: [lnx12-lvm-thin-provisioning-pool-beheer, lnx12-lvm-cache-ssd-versnellen, lnx12-ext4-tune2fs-reserved-blocks-fsck]
status: unverified
errorcodes: []
---

Wanneer je een bestand verwijdert op een Linux-bestandssysteem, worden de blokken alleen in de bestandssysteem-metadata als vrij gemarkeerd. Een SSD, NVMe-schijf of thin-provisioned virtuele schijf weet pas dat die blokken echt leeg zijn wanneer Linux een **TRIM**- (SATA) of **UNMAP/Deallocate**-commando (SCSI/NVMe) stuurt. Zonder periodieke TRIM lopen schrijfprestaties op SSD's terug en groeit het fysieke ruimtegebruik op thin-provisioned hypervisors onnodig door.

## Discard-ondersteuning controleren

Controleer met `lsblk --discard` welke schijven en partities TRIM/discard ondersteunen:

```bash safe
lsblk --discard
```

```output
NAME        DISC-ALN DISC-GRAN DISC-MAX DISC-ZERO
nvme0n1            0      512B       2T         0
├─nvme0n1p1        0      512B       2T         0
└─nvme0n1p2        0      512B       2T         0
```

Zijn `DISC-GRAN` en `DISC-MAX` groter dan `0B`, dan ondersteunt de volledige opslagketen voor dat apparaat TRIM/UNMAP. Staan beide op `0B`, dan blokkeert een tussenlaag (bijvoorbeeld een virtualisatiecontroller zonder discard-optie, RAID-controller of LUKS-configuratie) het signaal.

## Periodieke fstrim.timer inschakelen (aanbevolen)

Op de meeste Linux-servers is een wekelijkse `fstrim.timer` beter dan de continue mount-optie `discard` in `/etc/fstab`. Continu `discard` kan bij veel kleine verwijderacties extra I/O-vertraging geven, terwijl `fstrim.timer` de vrije blokken in één rustige batch vrijgeeft.

Schakel de timer in en controleer wanneer de volgende run gepland staat:

```bash change admin
sudo systemctl enable --now fstrim.timer
```

```bash safe
systemctl status fstrim.timer
systemctl list-timers fstrim.timer
```

## Handmatig TRIM uitvoeren en testen

Voer `fstrim -av` handmatig uit om direct alle gemounte bestandssystemen die discard ondersteunen te trimmen en het aantal vrijgegeven bytes te zien:

```bash change admin
sudo fstrim -av
```

```output
/boot/efi: 505.2 MiB (529735680 bytes) trimmed on /dev/nvme0n1p1
/: 18.4 GiB (19756849152 bytes) trimmed on /dev/mapper/vg0-lv_root
```

## Aandachtspunten bij LVM, LUKS en VM's

- **LVM2:** Controleer in `/etc/lvm/lvm.conf` de optie `issue_discards = 1` als je wilt dat LVM ook bij het verwijderen of verkleinen van logical volumes direct TRIM doorgeeft aan de onderliggende SSD.
- **LUKS-encryptie:** Standaard blokkeert `dm-crypt` discard-commando's vanwege een klein theoretisch beveiligingsrisico (zichtbaarheid van lege blokken). Wil je TRIM toch doorlaten op een versleutelde schijf, voeg dan `discard` toe in `/etc/crypttab` en genereer de initramfs opnieuw.
- **Virtuele machines:** Zet in Proxmox/KVM de optie *Discard* aan op de virtuele schijf (met `VirtIO SCSI`), zodat `fstrim` binnen de gast-VM ruimte teruggeeft op de host-storage.

## Veelgemaakte fouten

- **Zowel `mount -o discard` als `fstrim.timer` gebruiken:** Kies bij voorkeur één methode; op bijna alle servers volstaat `fstrim.timer`.
- **`fstrim` geeft geen output:** Dat betekent meestal dat er geen gemounte bestandssystemen met discard-ondersteuning zijn gevonden, of dat een schijf al net getrimd is (0 bytes). Controleer dan eerst `lsblk --discard`.

---
id: lnx12-multipathd-iscsi-storage-paden
title: Redundante iSCSI-opslagpaden configureren en controleren met multipathd
category: linux
subcategory: Opslag & SAN
description: Combineer meerdere fysieke iSCSI-paden naar dezelfde SAN-LUN met Device Mapper Multipath zodat uitval van één netwerkpad automatisch wordt opgevangen.
kind: procedure
platform: Linux (RHEL / Rocky / Ubuntu / Debian)
difficulty: gevorderd
tech: [Linux, Device Mapper Multipath, iSCSI]
tags: [multipath, multipathd, iscsi, san, failover, storage]
wp: [B1-K1-W2, P2-K1-W3]
related: [lnx12-mdadm-raid-degraded-schijf-vervangen, lnx12-xfs-xfs-growfs-online-vergroten, lnx12-lvm-thin-provisioning-pool-beheer]
status: unverified
errorcodes: []
---

Wanneer een Linux-server via twee gescheiden netwerkinterfaces en switches verbinding maakt met dezelfde iSCSI-LUN op een SAN, ziet de kernel die ene schijf als twee (of meer) afzonderlijke blockdevices, bijvoorbeeld `/dev/sdb` en `/dev/sdc`. **Device Mapper Multipath (`multipathd`)** bundelt deze paden tot één enkel virtueel apparaat onder `/dev/mapper/`, zorgt voor automatische failover bij kabel- of switchuitval en kan I/O over meerdere paden verdelen.

> [!GEVAAR] Mount, formatteer of gebruik nooit rechtstreeks `/dev/sdb` of `/dev/sdc` wanneer een schijf via meerdere paden bereikbaar is. Gebruik altijd uitsluitend het multipath-apparaat onder `/dev/mapper/`.

## Benodigde pakketten installeren

```bash change admin
# Debian / Ubuntu
sudo apt update
sudo apt install -y open-iscsi multipath-tools

# RHEL / Rocky / AlmaLinux
sudo dnf install -y iscsi-initiator-utils device-mapper-multipath
```

## iSCSI-paden aanmelden en WWID ophalen

Ontdek en log in op de iSCSI-target via beide SAN-portals (in dit voorbeeld `10.10.20.10` en `10.10.21.10`):

```bash change admin
sudo iscsiadm -m discovery -t sendtargets -p 10.10.20.10:3260
sudo iscsiadm -m discovery -t sendtargets -p 10.10.21.10:3260
sudo iscsiadm -m node --login
```

Controleer de actieve iSCSI-sessies en haal de unieke **WWID** (*World Wide Identifier*) van de LUN op. Beide paden (`/dev/sdb` en `/dev/sdc`) moeten exact dezelfde WWID teruggeven:

```bash safe admin
sudo iscsiadm -m session
sudo /lib/udev/scsi_id --whitelisted --device=/dev/sdb
sudo /lib/udev/scsi_id --whitelisted --device=/dev/sdc
```

```output
36001405a1b2c3d4e5f60000000000001
36001405a1b2c3d4e5f60000000000001
```

## /etc/multipath.conf configureren

Maak of bewerk `/etc/multipath.conf`. Met `find_multipaths yes` worden alleen schijven met meerdere paden (of expliciete vermeldingen) door `multipathd` beheerd, en met een `alias` krijg je een vaste, herkenbare apparaatnaam onder `/dev/mapper/`:

```conf
defaults {
    user_friendly_names yes
    find_multipaths yes
}

blacklist {
    devnode "^(ram|raw|loop|fd|md|dm-|sr|scd|st)[0-9]*"
    devnode "^nvme[0-9]"
}

multipaths {
    multipath {
        wwid 36001405a1b2c3d4e5f60000000000001
        alias san_lun01
    }
}
```

Start en activeer `multipathd` (of herlaad na een wijziging):

```bash change admin
sudo systemctl enable --now multipathd
sudo systemctl reload multipathd
```

## Paden en failover-status controleren

Inspecteer de actieve topologie met `multipath -ll`:

```bash safe admin
sudo multipath -ll
```

```output
san_lun01 (36001405a1b2c3d4e5f60000000000001) dm-2 LIO-ORG,lun01
size=500G features='0' hwhandler='1 alua' wp=rw
|-+- policy='service-time 0' prio=50 status=active
| `- 3:0:0:0 sdb 8:16 active ready running
`-+- policy='service-time 0' prio=10 status=enabled
  `- 4:0:0:0 sdc 8:32 active ready running
```

Controleer op de statuswoorden:
- **`active ready running`**: het pad is gezond en beschikbaar voor I/O.
- **`failed faulty running`**: dit pad is verbroken; `multipathd` stuurt het verkeer automatisch via het overgebleven pad.

Gebruik vervolgens uitsluitend `/dev/mapper/san_lun01` voor LVM (`pvcreate /dev/mapper/san_lun01`), partitionering of het aanmaken van een bestandssysteem.

## Veelgemaakte fouten

- **Lokale OS-schijf niet uitgesloten:** Zonder passende `blacklist` of `find_multipaths yes` kan `multipathd` proberen een lokale schijf te claimen.
- **LVM scant onderliggende `/dev/sdX` paden:** Controleer bij gebruik van LVM bovenop multipath of `multipath_component_detection = 1` in `/etc/lvm/lvm.conf` aanstaat (standaard op moderne distributies), zodat LVM geen dubbele PV-waarschuwingen geeft.
- **Geen failover-test uitvoeren:** Test voor ingebruikname altijd één uitgevallen pad (bijvoorbeeld een switchpoort of NIC kort down zetten) terwijl `multipath -ll` en een schrijfopdracht draaien.
