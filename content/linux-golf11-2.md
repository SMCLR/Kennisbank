---
id: linux-who-w-last-sessies
title: Ingelogde gebruikers en sessies bekijken met who, w, last en loginctl
category: linux
subcategory: Gebruikers en rechten
description: Met who, w, last en loginctl zie je wie er nu is aangemeld, wat die doet, wanneer er eerder is ingelogd en hoe je een sessie beëindigt.
kind: command
platform: Ubuntu Server 22.04/24.04 LTS; Debian 12; Rocky Linux / RHEL 9
difficulty: beginner
tech: [Linux, who, w, last, lastb, loginctl]
tags: [who, w, last, lastb, loginctl, wtmp, btmp, sessies, aanmeldgeschiedenis, terminate-session]
wp: [B1-K1-W1, B1-K2-W1]
status: general
source: util-linux | https://github.com/util-linux/util-linux | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je wilt snel weten wie er op een server is aangemeld, vanaf welk adres, wat die gebruiker op dit moment doet en wie er de afgelopen tijd is aangemeld en wanneer de server opnieuw is opgestart. Met de commando's `who`, `w`, `last` en `loginctl` krijg je dat overzicht zonder extra software.

## Wanneer gebruik je dit?

- Je moet controleren of een beheerder nog ingelogd is voordat je een herstart uitvoert.
- Er is een vermoeden van ongewenst gebruik en je wilt de aanmeldgeschiedenis bekijken.
- Een gebruiker meldt dat zijn sessie vastloopt en je wilt de sessie gericht afsluiten.

## Stappen

### Huidige aanmeldingen

```bash
who
who -b
w
```

`who` toont elke aangemelde gebruiker, de terminal en het tijdstip. `who -b` toont de laatste opstarttijd. `w` voegt de uptime, de belasting en de lopende taak per gebruiker toe, in de kolom WHAT.

### Aanmeldgeschiedenis

```bash
last -n 10
last reboot
sudo lastb -n 20
```

`last` leest `/var/log/wtmp` en toont de recente aanmeldingen. Met `last reboot` zie je de opstartgeschiedenis. `lastb` leest `/var/log/btmp` met mislukte aanmeldingen en vereist root-rechten.

### Sessies beheren met loginctl

```bash
loginctl list-sessions
loginctl show-session 42 -p Name -p State -p Remote
loginctl terminate-session 42
```

Vervang `42` door het sessie-ID uit de uitvoer van `list-sessions`. Met `terminate-session` beëindig je alle processen van die sessie. Wees voorzichtig: niet-opgeslagen werk van die gebruiker gaat verloren.

> [!LET OP] Het afsluiten van een sessie van een andere gebruiker vraagt root-rechten. Overleg vooraf met die gebruiker.

## Controle achteraf

Voer `loginctl list-sessions` opnieuw uit en controleer dat de beëindigde sessie niet meer voorkomt. Controleer met `who` dat alleen de verwachte beheerders zijn aangemeld. Noteer bij een beveiligingsincident de uitvoer van `last` en `lastb` met datum en tijd, zodat het overzicht later nog beschikbaar is.
---
id: linux-partitietabel-gpt-mbr-parted
title: Partitietabellen GPT en MBR: een schijf indelen met parted en fdisk
category: linux
subcategory: Opslag
description: Het verschil tussen GPT en MBR bepalen, een nieuwe partitietabel aanmaken en partities toevoegen met parted of fdisk, en de kernel laten herlezen met partprobe.
kind: procedure
platform: Ubuntu Server 22.04/24.04 LTS; Debian 12; Rocky Linux / RHEL 9
difficulty: gemiddeld
tech: [Linux, parted, fdisk, partprobe, lsblk]
tags: [GPT, MBR, partitietabel, parted, fdisk, partprobe, UEFI, mklabel, mkpart, lsblk]
wp: [B1-K2-W2, B1-K3-W1]
status: general
source: GNU Parted | https://www.gnu.org/software/parted/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Een nieuwe schijf of een extra volume moet worden ingedeeld in partities voordat je er een bestandssysteem op zet. De partitietabel bepaalt hoeveel partities mogelijk zijn en welke maximale schijfgrootte je kunt gebruiken. Deze procedure legt het verschil tussen GPT en MBR uit en laat zien hoe je een partitie aanmaakt.

## GPT of MBR

| Eigenschap | MBR (msdos) | GPT |
|---|---|---|
| Maximale schijfgrootte | 2 TiB | Vrijwel onbeperkt voor praktische doeleinden |
| Aantal primaire partities | 4 (of 3 plus een uitgebreide partitie) | Standaard 128 in de Linux-tools |
| Opstarten met UEFI | Mogelijk, maar firmware ondersteunt het niet altijd | De standaard en aanbevolen keuze |
| Herstelkopie van tabel | Nee | Ja, aan het eind van de schijf |

Gebruik GPT voor nieuwe schijven, tenzij je oudere hardware moet ondersteunen die alleen MBR begrijpt.

## Stappen

### Stap 1: schijf en huidige indeling controleren

```bash
lsblk
sudo fdisk -l /dev/sdb
```

Controleer de juiste schijf goed. Verkeerde keuze van het apparaat is de meest voorkomende oorzaak van dataverlies.

### Stap 2: nieuwe GPT-tabel en partitie aanmaken

```bash
sudo parted /dev/sdb --script mklabel gpt
sudo parted /dev/sdb --script mkpart primary ext4 1MiB 100%
```

Het commando `mklabel` wist de bestaande partitietabel van de schijf. Gebruik het alleen op een schijf zonder bruikbare gegevens.

### Stap 3: interactief werken met fdisk

Met `fdisk` kies je tussen MBR (`dos`) en GPT (`gpt`) in de interactieve modus:

```bash
sudo fdisk /dev/sdb
```

Typ `g` voor een nieuwe GPT-tabel of `o` voor een nieuwe MBR-tabel, `n` voor een nieuwe partitie en `w` om op te slaan. Met `q` sluit je zonder wijzigingen.

### Stap 4: kernel laten herlezen

```bash
sudo partprobe /dev/sdb
lsblk /dev/sdb
```

Met `partprobe` laat je de kernel de nieuwe indeling inlezen zonder herstart.

## Controle achteraf

Controleer met `sudo parted /dev/sdb print` of de labelsoort `gpt` is en de partitie de verwachte grootte heeft. Gebruik `lsblk` om te zien of `/dev/sdb1` zichtbaar is. Zet er daarna pas een bestandssysteem op.
---
id: linux-bestandssysteem-kiezen-ext4-xfs-btrfs
title: Bestandssysteem kiezen en aanmaken: ext4, XFS of Btrfs
category: linux
subcategory: Opslag
description: De eigenschappen van ext4, XFS en Btrfs vergelijken en een bestandssysteem met mkfs aanmaken, inclusief een label.
kind: reference
platform: Ubuntu Server 22.04/24.04 LTS; Debian 12; Rocky Linux / RHEL 9
difficulty: gemiddeld
tech: [Linux, mkfs, ext4, XFS, Btrfs, blkid]
tags: [ext4, XFS, Btrfs, mkfs, bestandssysteem, label, resize2fs, verkleinen, vergroten, snapshots]
wp: [B1-K2-W2, B1-K3-W2]
status: general
source: Linux kernel documentatie | https://www.kernel.org/doc/html/latest/filesystems/ext4/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Na het aanmaken van een partitie moet je kiezen welk bestandssysteem erop komt. Dat bepaalt of je later kunt vergroten of verkleinen, of je snapshots kunt maken en welke tools je nodig hebt. Dit artikel vergelijkt de drie meest gebruikte keuzes en laat zien hoe je er een aanmaakt.

## Vergelijking

| Eigenschap | ext4 | XFS | Btrfs |
|---|---|---|---|
| Standaard bij | Ubuntu en Debian | RHEL, Rocky Linux en AlmaLinux | openSUSE en Fedora Workstation |
| Vergroten online | Ja | Ja | Ja |
| Verkleinen | Alleen offline, met `resize2fs` | Niet mogelijk | Online, met `btrfs filesystem resize` |
| Snapshots | Nee | Nee | Ja, ingebouwd |
| Geschikt voor | Algemeen gebruik, kleinere servers | Grote bestanden en veel parallelle schrijfacties | Snapshots, subvolumes, compressie |

Bij twijfel kies je ext4 voor een eenvoudige dataschijf. Kies XFS als je niet hoeft te verkleinen en veel grote bestanden verwacht. Kies Btrfs als je snapshots nodig hebt.

## Stappen

### Stap 1: partitie controleren

```bash
lsblk -f /dev/sdb
```

Controleer of de partitie leeg is. Het commando `mkfs` wist de bestaande inhoud.

### Stap 2: bestandssysteem aanmaken

Kies er één en voer alleen die regel uit:

```bash
sudo mkfs.ext4 -L data /dev/sdb1     # ext4
sudo mkfs.xfs -L data /dev/sdb1      # XFS
sudo mkfs.btrfs -L data /dev/sdb1    # Btrfs
```

Voer het blok niet in zijn geheel uit. Het label `data` helpt bij het herkennen in `/etc/fstab`.

### Stap 3: UUID en type opvragen

```bash
sudo blkid /dev/sdb1
```

Noteer de UUID en het type (`ext4`, `xfs` of `btrfs`). Die gebruik je in `/etc/fstab`, zodat de juiste schijf altijd op het juiste pad wordt gekoppeld.

### Stap 4: mounten

```bash
sudo mkdir -p /srv/data
sudo mount /dev/sdb1 /srv/data
df -hT /srv/data
```

De kolom `Type` in `df -hT` toont het gekozen bestandssysteem.

> [!LET OP] Vergeet niet om na het testen een regel in `/etc/fstab` op te nemen met de UUID, anders is de schijf na een herstart niet meer gekoppeld. De volledige fstab-procedure staat in het artikel over schijven mounten en vastleggen in `/etc/fstab`.

## Controle achteraf

Controleer met `lsblk -f /dev/sdb1` of het label en het type kloppen. Controleer met `df -hT` of het volume op `/srv/data` de verwachte grootte en het verwachte type heeft. Herstart de server pas nadat je de `/etc/fstab`-regel hebt gecontroleerd met `sudo findmnt --verify`.
---
id: linux-btrfs-subvolumes-snapshots
title: Btrfs-subvolumes en snapshots beheren
category: linux
subcategory: Opslag
description: Subvolumes aanmaken en mounten, read-only snapshots maken en terugzetten met btrfs subvolume, en uitleg over de automatische snapshots van Snapper rond pakketupdates.
kind: procedure
platform: openSUSE Leap 15.6 / Tumbleweed; Fedora Workstation (Btrfs); Ubuntu Server 24.04 LTS (optioneel Btrfs-root)
difficulty: gevorderd
tech: [Linux, btrfs, snapper, mount]
tags: [btrfs subvolume, snapshot, read-only, terugzetten, subvolume list, Snapper, snapper create, pre-post snapshot, rollback, subvolid]
wp: [B1-K3-W2, P2-K2-W1]
status: general
source: Btrfs project | https://btrfs.readthedocs.io/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Met subvolumes deel je een Btrfs-volume op in logische onderdelen die je afzonderlijk kunt snapshotten. Een snapshot is een moment-opname die je later kunt raadplegen of terugzetten. Dit artikel laat zien hoe je subvolumes en snapshots maakt, en hoe Snapper dit automatiseert.

## Wanneer gebruik je dit?

- Je wilt gegevens van een applicatie apart snapshotten, bijvoorbeeld `/srv/data` los van het systeem.
- Je wilt vóór een grote wijziging een herstelpunt maken.
- Je distributie gebruikt Btrfs voor de systeempartitie en wilt weten hoe de automatische snapshots werken.

## Stappen

### Stap 1: volume en subvolumes bekijken

Veronderstel dat het Btrfs-volume op `/srv/btrfs` is gemount met de top-level subvolume (ID 5):

```bash
sudo mkdir -p /srv/btrfs
sudo mount -o subvolid=5 /dev/sdb1 /srv/btrfs
sudo btrfs subvolume list /srv/btrfs
```

### Stap 2: subvolume aanmaken en gebruiken

```bash
sudo btrfs subvolume create /srv/btrfs/@data
```

Een subvolume koppel je los met de mountoptie `subvol=`, bijvoorbeeld `sudo mount -o subvol=@data /dev/sdb1 /srv/data` of een `/etc/fstab`-regel waarin `subvol=@data` staat.

### Stap 3: read-only snapshot maken

```bash
sudo btrfs subvolume snapshot -r /srv/btrfs/@data /srv/btrfs/@data-snap-2026-12-10
sudo btrfs subvolume list /srv/btrfs
```

Met `-r` is de snapshot alleen-lezen en kun je er niet per ongeluk in schrijven. Een snapshot neemt in het begin nauwelijks extra ruimte in, maar groeit naarmate de bronbestanden veranderen.

### Stap 4: gegevens terugzetten

Herstel bestanden door ze uit de snapshot te kopiëren:

```bash
sudo cp -a /srv/btrfs/@data-snap-2026-12-10/bestand.txt /srv/btrfs/@data/
```

Voor een volledig herstel maak je eerst een schrijfbare snapshot van de read-only versie:

```bash
sudo umount /srv/data
sudo mv /srv/btrfs/@data /srv/btrfs/@data-oud
sudo btrfs subvolume snapshot /srv/btrfs/@data-snap-2026-12-10 /srv/btrfs/@data
sudo mount /srv/data
```

Stop eerst de applicaties die `/srv/data` gebruiken. Werkt alles weer, verwijder dan het oude subvolume met `sudo btrfs subvolume delete /srv/btrfs/@data-oud`. Koppel je in `/etc/fstab` op naam (`subvol=@data`) en niet op `subvolid`, dan wijst de mount na het hernoemen automatisch naar het herstelde subvolume.

### Stap 5: Snapper gebruiken

Snapper beheert snapshots volgens een configuratie per subvolume. Op openSUSE bestaat de configuratie `root` al na de installatie; controleer dat eerst en maak er alleen een aan als die ontbreekt. Het pad moet een Btrfs-subvolume zijn.

```bash
sudo snapper list-configs
sudo snapper -c root create-config /      # alleen als 'root' nog niet bestaat
sudo snapper -c root create --description "voor kernelupdate"
sudo snapper -c root list
```

Automatische pre- en post-snapshots rond pakketupdates maakt openSUSE standaard via een zypper-plugin. Op Fedora heb je daarvoor een aparte DNF-plugin voor Snapper nodig; op Ubuntu gebeurt het niet vanzelf.

## Controle achteraf

Controleer met `sudo btrfs subvolume list /srv/btrfs` of de snapshot in de lijst staat. Controleer met `sudo snapper -c root list` of de automatische snapshots aanwezig zijn, en test het herstel eerst op een kopie van een bestand.
---
id: linux-cockpit-webconsole
title: Linux-servers beheren via de webconsole Cockpit
category: linux
subcategory: Beheertools
description: Cockpit installeren en openen op poort 9090, de beheeropties ervan gebruiken en de toegang beperken tot een beheernetwerk met de firewall.
kind: procedure
platform: Ubuntu Server 22.04/24.04 LTS; Debian 12; Rocky Linux / RHEL 9
difficulty: beginner
tech: [Linux, Cockpit, systemd, firewalld, ufw]
tags: [Cockpit, webconsole, poort 9090, cockpit.socket, firewalld, ufw, beheernetwerk, systemd, logs, opslag]
wp: [B1-K1-W2, B1-K2-W2]
status: general
source: Cockpit Project | https://cockpit-project.org/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Cockpit is een webinterface waarmee je een Linux-server beheert vanuit een browser. Je ziet services, logs, opslag, netwerkinstellingen en updates op één plek, en je kunt een terminal openen. Dit artikel laat zien hoe je Cockpit installeert, hoe je het bereikt en hoe je de toegang beperkt tot het beheernetwerk.

## Wanneer gebruik je dit?

- Je wilt op een server zonder grafische omgeving snel services herstarten of logs lezen.
- Beheerders die de terminal minder gebruiken, willen dezelfde server toch beheren.
- Je wilt een overzicht van schijfgebruik en netwerkinterfaces zonder losse commando's.

## Stappen

### Stap 1: installeren

Op Ubuntu of Debian:

```bash
sudo apt update
sudo apt install cockpit
```

Op Rocky Linux of RHEL:

```bash
sudo dnf install cockpit
sudo systemctl enable --now cockpit.socket
```

Controleer of de socket actief is met `systemctl status cockpit.socket`. Staat hij uit, start hem dan met `sudo systemctl enable --now cockpit.socket`.

### Stap 2: poort controleren

Cockpit luistert standaard op poort 9090. Open in een browser `https://servernaam:9090` en accepteer het certificaat. Standaard is dat een zelfondertekend certificaat, dus de browser geeft een waarschuwing.

### Stap 3: toegang beperken met de firewall

Op Rocky Linux of RHEL met firewalld, alleen vanaf het beheernetwerk `10.10.0.0/24`:

```bash
sudo firewall-cmd --permanent --remove-service=cockpit
sudo firewall-cmd --permanent --add-rich-rule='rule family="ipv4" source address="10.10.0.0/24" port port="9090" protocol="tcp" accept'
sudo firewall-cmd --reload
```

De eerste regel is nodig omdat de standaardzone op RHEL en Rocky Linux de dienst `cockpit` al voor iedereen toestaat. Zonder die regel heeft de rich rule geen beperkend effect.

Op Ubuntu met ufw:

```bash
sudo ufw allow from 10.10.0.0/24 to any port 9090 proto tcp
sudo ufw status
```

> [!LET OP] Open poort 9090 niet voor het hele netwerk of het internet. Cockpit is een krachtig beheerpaneel met root-achtige mogelijkheden.

### Stap 4: aanmelden

Meld je aan met een beheerdersaccount op de server. Accounts zonder sudo-rechten kunnen de meeste beheerfuncties niet gebruiken.

## Controle achteraf

Controleer vanaf een beheerwerkstation dat de pagina op `https://servernaam:9090` opent. Test vanaf een werkstation buiten het beheernetwerk dat de verbinding wordt geweigerd. Controleer met `sudo firewall-cmd --list-all` of `sudo ufw status` dat alleen de beheerbron is toegestaan.
---
id: linux-cups-printserver
title: Printers beheren op Linux met CUPS
category: linux
subcategory: Diensten
description: CUPS installeren, printers toevoegen via de webinterface of lpadmin, afdrukwachtrijen bekijken en legen met lpstat en cancel, en een printer delen in het netwerk.
kind: procedure
platform: Ubuntu Server 22.04/24.04 LTS; Debian 12; Rocky Linux / RHEL 9
difficulty: gemiddeld
tech: [Linux, CUPS, lpadmin, lpstat, cancel, lpoptions]
tags: [CUPS, lpadmin, lpstat, cancel, printserver, IPP, wachtrij, printer delen, cupsctl, IPP Everywhere]
wp: [B1-K2-W2, B1-K3-W1]
status: general
source: OpenPrinting CUPS | https://www.cups.org/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Met CUPS (Common UNIX Printing System) beheer je printers op Linux en deel je ze met andere computers in het netwerk. Een printserver ontvangt afdruktaken, zet ze in een wachtrij en stuurt ze naar de printer. Dit artikel laat zien hoe je CUPS instelt, een printer toevoegt en de wachtrij beheert.

## Wanneer gebruik je dit?

- Je wilt een netwerkprinter centraal beschikbaar maken voor Windows-, macOS- en Linux-clients.
- Een afdrukwachtrij blokkeert en je wilt de taken zien en wissen.
- Je wilt een printer toevoegen zonder grafische omgeving.

## Stappen

### Stap 1: CUPS installeren en starten

```bash
sudo apt install cups
sudo systemctl enable --now cups
```

Op Rocky Linux of RHEL installeer je het pakket met `sudo dnf install cups`, daarna start je de dienst op dezelfde manier.

### Stap 2: printer toevoegen

Via de webinterface op `http://localhost:631` kies je Administration en daarna Add Printer. Vanaf de terminal kan het ook met `lpadmin`. Voor een printer met IPP-ondersteuning zonder specifiek stuurprogramma:

```bash
sudo lpadmin -p Kantoor -E -v ipp://192.168.1.50/ipp/print -m everywhere
sudo lpadmin -d Kantoor
```

`-E` schakelt de printer in en accepteert taken. `-m everywhere` gebruikt het driverloze IPP Everywhere-model. `lpadmin -d` maakt de printer de standaard voor het hele systeem; `lpoptions -d` doet dat alleen voor je eigen account.

### Stap 3: wachtrij bekijken

```bash
lpstat -p -d
lpstat -o
```

Met `lpstat -p -d` zie je de status van de printers en de standaardprinter. Met `lpstat -o` zie je de wachtende taken met hun taaknummer.

### Stap 4: wachtrij leegmaken

```bash
cancel 42
cancel -a Kantoor
```

Met `cancel 42` verwijder je één taak. Met `cancel -a Kantoor` verwijder je alle taken van die printer.

### Stap 5: printer delen

```bash
sudo cupsctl --share-printers
sudo lpadmin -p Kantoor -o printer-is-shared=true
```

Controleer daarna of de firewall het verkeer op poort 631 toestaat voor het lokale netwerk.

## Controle achteraf

Controleer met `lpstat -p -d` of de printer de status *idle* heeft en de juiste standaard is. Druk een testpagina af vanuit de webinterface of met een klein tekstbestand via `lp`. Controleer met `lpstat -o` dat de taak uit de wachtrij verdwijnt.
---
id: linux-ad-koppelen-realmd-sssd
title: Linux-server aan Active Directory koppelen met realmd en SSSD
category: linux
subcategory: Identiteit en authenticatie
description: Een Active Directory-domein ontdekken en joinen met realm join, SSSD gebruiken voor aanmelden met AD-accounts, homedirectories automatisch aanmaken en aanmelden beperken tot bepaalde AD-groepen.
kind: procedure
platform: Ubuntu Server 22.04/24.04 LTS; Debian 12; Rocky Linux / RHEL 9
difficulty: gevorderd
tech: [Linux, realmd, SSSD, Active Directory, adcli, pam-auth-update]
tags: [realmd, SSSD, Active Directory, realm join, realm permit, sssd.conf, mkhomedir, AD-groepen, Kerberos, domeinaccount]
wp: [B1-K2-W1, P2-K1-W1, P2-K2-W1]
status: general
source: SSSD Project | https://sssd.io/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Met realmd en SSSD koppel je een Linux-server aan een Active Directory-domein. Gebruikers kunnen dan met hun AD-account aanmelden en hoeven geen lokaal account te hebben. Dit artikel beschrijft het koppelen, het aanmaken van homedirectories en het beperken van aanmelden tot een AD-groep.

## Voorbereiding

- Het domein is bekend, bijvoorbeeld `contoso.local`.
- De server heeft een DNS-server die het domein kan oplossen.
- Je hebt een AD-account met het recht om computers aan het domein toe te voegen.

## Stappen

### Stap 1: pakketten installeren

Op Ubuntu of Debian:

```bash
sudo apt install realmd sssd sssd-tools libnss-sss libpam-sss adcli samba-common-bin packagekit
```

Op Rocky Linux of RHEL:

```bash
sudo dnf install realmd sssd oddjob oddjob-mkhomedir adcli
```

### Stap 2: domein ontdekken en joinen

```bash
sudo realm discover contoso.local
sudo realm join -U beheerder contoso.local
realm list
```

`realm join` vraagt om het wachtwoord van het beheeraccount. Typ dat zelf in; sla het niet op in een script. Het commando maakt de SSSD-configuratie aan in `/etc/sssd/sssd.conf`.

### Stap 3: aanmelden met AD-accounts

Standaard log je in met `jan@contoso.local` en krijgt de homemap de naam `/home/jan@contoso.local`. Wil je korte namen, pas dan in de domeinsectie van `/etc/sssd/sssd.conf` aan:

```text
use_fully_qualified_names = False
fallback_homedir = /home/%u
```

```bash
sudo systemctl restart sssd
id jan
```

### Stap 4: homedirectory automatisch aanmaken

Op Debian en Ubuntu activeer je de PAM-module voor het aanmaken van homedirectories:

```bash
sudo pam-auth-update --enable mkhomedir
```

Op Rocky Linux of RHEL is de functie via `oddjob-mkhomedir` beschikbaar; activeer die met:

```bash
sudo authselect select sssd with-mkhomedir --force
sudo systemctl enable --now oddjobd
```

### Stap 5: aanmelden beperken tot een groep

```bash
sudo realm deny --all
sudo realm permit -g "Linux-Beheer"
```

Met `realm deny --all` blokkeer je alle domeinaccounts en met `realm permit -g` geef je alleen de opgegeven groep toegang.

## Controle achteraf

Controleer met `realm list` dat het domein en de login-formaten kloppen. Meld je aan via SSH met een account uit de toegestane groep en met een account buiten die groep. Het eerste moet lukken, het tweede niet. Controleer de homedirectory met `ls -ld /home/jan` (of `/home/jan@contoso.local` als je de korte namen niet hebt ingesteld).
---
id: linux-initramfs-opnieuw-bouwen
title: initramfs opnieuw bouwen met update-initramfs en dracut
category: linux
subcategory: Opstarten en kernel
description: Uitleggen wat de initramfs doet bij het opstarten, wanneer je hem opnieuw moet genereren en hoe dat gaat op Debian en Ubuntu met update-initramfs en op de RHEL-familie met dracut.
kind: procedure
platform: Ubuntu Server 22.04/24.04 LTS; Debian 12; Rocky Linux / RHEL 9
difficulty: gevorderd
tech: [Linux, initramfs, update-initramfs, dracut, lsinitramfs, lsinitrd]
tags: [initramfs, initrd, update-initramfs, dracut, LUKS, RAID, crypttab, kernelmodule, opstarten, lsinitrd]
wp: [B1-K3-W2, P2-K2-W2]
status: general
source: Debian Wiki initramfs | https://wiki.debian.org/initramfs | unverified | niet live gecontroleerd (2026-12)
---
## Doel

De initramfs is een klein tijdelijk bestandssysteem die de kernel laadt voordat de echte systeemschijf beschikbaar is. Daarin staan de drivers en configuratie die nodig zijn om de root-partitie te openen, bijvoorbeeld voor RAID, LVM of versleuteling met LUKS. Na een wijziging in die onderdelen moet je de initramfs opnieuw bouwen, anders start het systeem niet goed op.

## Wanneer gebruik je dit?

- Je hebt een kernelmodule of driver toegevoegd die al tijdens het opstarten nodig is.
- Je hebt `/etc/crypttab` of de RAID-configuratie gewijzigd.
- Na een kernelupdate moet de initramfs voor de nieuwe kernel bestaan.

## Stappen

### Debian en Ubuntu: update-initramfs

Bouw de initramfs opnieuw voor alle geïnstalleerde kernels:

```bash
sudo update-initramfs -u -k all
```

Alleen de image van de draaiende kernel bijwerken:

```bash
sudo update-initramfs -u -k "$(uname -r)"
```

Gebruik `-c` alleen als er voor die kernelversie nog geen image bestaat.

Het configuratiepad is `/etc/initramfs-tools/`. Modules die altijd moeten worden meegenomen, zet je in `/etc/initramfs-tools/modules`.

### RHEL, Rocky Linux en AlmaLinux: dracut

Met dracut bouw je de image voor de actieve kernel opnieuw:

```bash
sudo dracut --force
```

Voor alle geïnstalleerde kernels:

```bash
sudo dracut --regenerate-all --force
```

Extra drivers voeg je toe via een bestand in `/etc/dracut.conf.d/` met de regel `add_drivers+=" moduleNaam "`.

### Controleren wat in de image zit

```bash
lsinitramfs /boot/initrd.img-$(uname -r) | grep -i crypt
lsinitrd /boot/initramfs-$(uname -r).img | grep -i crypt
```

Het eerste commando geldt voor Debian en Ubuntu, het tweede voor de RHEL-familie. De bestandsnamen verschillen per distributie.

> [!LET OP] Bouw de initramfs niet opnieuw zonder de wijziging te kunnen terugdraaien. Maak vóór de wijziging een back-up van `/boot` en houd de vorige kernel in het opstartmenu.

## Controle achteraf

Controleer met `ls -l /boot` dat de nieuwe image een recente tijdstempel heeft. Controleer met `lsinitramfs` of `lsinitrd` dat de benodigde module erin zit. Herstart pas als de vorige kernel beschikbaar is om terug te vallen.
---
id: linux-dmidecode-hardwaregegevens
title: Serienummer, BIOS-versie en geheugenbanken uitlezen met dmidecode en lshw
category: linux
subcategory: Systeeminformatie
description: Hardwaregegevens uit de SMBIOS-tabel opvragen met dmidecode, zoals fabrikant, model, serienummer, BIOS en bezette RAM-slots, en met lshw een totaaloverzicht maken voor inventarisatie.
kind: command
platform: Ubuntu Server 22.04/24.04 LTS; Debian 12; Rocky Linux / RHEL 9
difficulty: beginner
tech: [Linux, dmidecode, lshw, SMBIOS]
tags: [dmidecode, lshw, serienummer, BIOS-versie, SMBIOS, geheugenbanken, inventarisatie, garantie, hardware, JSON]
wp: [B1-K1-W2, B1-K2-W1]
status: general
source: dmidecode | https://www.nongnu.org/dmidecode/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Voor inventarisatie of een garantieaanvraag heb je het serienummer, de BIOS-versie en het aantal bezette geheugenslots van een server nodig. Die gegevens staan in de SMBIOS-tabel van de firmware. Met `dmidecode` lees je die tabel uit, en met `lshw` maak je een compleet overzicht van alle hardware.

## Wanneer gebruik je dit?

- Je vult een inventarislijst of CMDB in en hebt het serienummer per server nodig.
- De fabrikant vraagt om het serienummer en de BIOS-versie bij een supportcall.
- Je wilt weten welke geheugenslots bezet zijn voordat je RAM bijplaatst.

## Stappen

### Stap 1: basisgegevens opvragen

`dmidecode` vereist root-rechten:

```bash
sudo dmidecode -s system-manufacturer
sudo dmidecode -s system-product-name
sudo dmidecode -s system-serial-number
sudo dmidecode -s bios-version
```

Met `-s` krijg je alleen de waarde zonder extra tekst. Veel fabrikanten vullen het serienummer niet of met een placeholder in, dus controleer de uitvoer.

### Stap 2: geheugenbanken uitlezen

```bash
sudo dmidecode -t memory
sudo dmidecode -t 17 | grep -E "Locator|Size|Speed"
```

Type 17 is een *Memory Device* per slot. Een leeg slot toont `No Module Installed`. Zo zie je in één oogopslag welke slots bezet zijn.

### Stap 3: totaaloverzicht met lshw

```bash
sudo lshw -short
sudo lshw -class memory -short
sudo lshw -json | sudo tee /root/hardware-srv-app01.json > /dev/null
```

`lshw -short` geeft een beknopte lijst van alle onderdelen. Met `-json` maak je een bestand dat je in een inventarissysteem kunt importeren. Bewaar zo'n bestand in een beveiligde map, omdat het details over de hardware bevat.

## Controle achteraf

Vergelijk het serienummer uit `dmidecode -s system-serial-number` met de sticker op de behuizing. Controleer het aantal banken uit `dmidecode -t 17` tegen de handleiding van het moederbord. Controleer met `lshw -class memory -short` dat het totale geheugen klopt met `free -h`.
