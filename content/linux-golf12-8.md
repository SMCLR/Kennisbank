---
id: lnx12-grub2-rescue-initramfs-herstellen
title: Niet-startende Linux-server herstellen vanuit GRUB2 rescue-modus
category: linux
subcategory: Boot & Recovery
description: Stap-voor-stap procedure om een Linux-server die stopt bij de GRUB2- of grub rescue-prompt weer op te starten en de bootloader permanent te herstellen.
kind: troubleshooting
platform: Linux (RHEL/Rocky/Debian/Ubuntu)
difficulty: gevorderd
tech: [Linux, GRUB2, UEFI, BIOS]
tags: [grub2, grub-rescue, boot, recovery, initramfs, uefi]
wp: [B1-K2-W2, P2-K2-W1]
related: [lnx12-dracut-mkinitramfs-kernel-modules, lnx12-chroot-recovery-live-iso-reparatie]
status: unverified
errorcodes: []
---

## Situatie

Na een kernel-update, schijfwijziging, verkeerde kloning of beschadigde `grub.cfg` start een Linux-server niet meer door en blijft hangen op een van deze prompts:

- `grub rescue>` — GRUB2 kan zijn eigen modules of `/boot/grub` (of `/boot/grub2`) niet vinden. Er zijn slechts enkele basiscommando's beschikbaar (`ls`, `set`, `unset`, `insmod`).
- `grub>` — GRUB2 heeft zijn modules wel geladen, maar de configuratie (`grub.cfg`) ontbreekt of bevat ongeldige verwijzingen.

> [!INFO] Controleer eerst welke prompt je ziet. Bij `grub rescue>` moet je eerst de juiste partitie en de `normal`-module laden voordat je een kernel kunt starten.

## Stap 1: Partities inspecteren in GRUB2

Gebruik `ls` om beschikbare schijven en partities te tonen. GRUB2 telt schijven vanaf 0 (`hd0`) en partities vanaf 1 (`gpt1` of `msdos1`).

```text safe
grub rescue> ls
```

Voorbeelduitvoer:

```output
(hd0) (hd0,gpt3) (hd0,gpt2) (hd0,gpt1)
```

Controleer op elke partitie waar `/boot` of de map `grub` / `grub2` staat (let op de afsluitende slash):

```text safe
grub rescue> ls (hd0,gpt2)/
grub rescue> ls (hd0,gpt2)/grub2/
```

Op een systeem met een aparte `/boot`-partitie zie je direct mappen zoals `grub/`, `grub2/`, `vmlinuz-...` en `initramfs-...` in de root van die partitie. Op een systeem zonder aparte `/boot`-partitie staan deze onder `/boot/`.

## Stap 2: Van `grub rescue>` naar normale GRUB-modus

Stel `root` en `prefix` in op de gevonden partitie en laad de `normal`-module. Vervang `(hd0,gpt2)` en het pad (`/grub2` of `/boot/grub`) door wat je in stap 1 hebt gevonden.

```text change
grub rescue> set root=(hd0,gpt2)
grub rescue> set prefix=(hd0,gpt2)/grub2
grub rescue> insmod normal
grub rescue> normal
```

Als `grub.cfg` nog intact is, verschijnt nu het normale GRUB-menu. Kom je terecht op `grub>`, ga dan door met stap 3.

> [!LET OP] Als `insmod normal` de melding `unknown filesystem` geeft, heb je de verkeerde partitie gekozen of staat `/boot` op een bestandssysteem/LVM-volume waarvoor de rescue-stage geen driver heeft. Gebruik in dat geval een live-ISO en `chroot`.

## Stap 3: Handmatig kernel en initramfs laden vanaf `grub>`

Op de `grub>`-prompt kun je de exacte bestandsnamen van de kernel en initramfs bekijken met `ls` (Tab-aanvulling werkt hier ook):

```text safe
grub> ls (hd0,gpt2)/
```

Laad vervolgens de kernel, geef het juiste root-bestandssysteem mee via `root=`, laad het bijbehorende initramfs-bestand en start op:

```text change
grub> set root=(hd0,gpt2)
grub> linux /vmlinuz-5.14.0-427.el9.x86_64 root=/dev/mapper/rl-root ro
grub> initrd /initramfs-5.14.0-427.el9.x86_64.img
grub> boot
```

Op Debian/Ubuntu met een enkele rootpartitie ziet dit er doorgaans zo uit:

```text change
grub> set root=(hd0,gpt2)
grub> linux /boot/vmlinuz-6.1.0-21-amd64 root=/dev/sda2 ro
grub> initrd /boot/initrd.img-6.1.0-21-amd64
grub> boot
```

> [!TIP] Weet je de exacte naam van het root-device niet meer, maar heb je wel een werkende `/boot`? Op UEFI-systemen met `linuxefi`/`initrdefi` (oudere RHEL 7/8-builds) gebruik je die varianten als `linux` een foutmelding geeft.

## Stap 4: GRUB2 permanent herstellen na het opstarten

Een handmatige boot vanuit GRUB is eenmalig. Zodra Linux draait, moet je de GRUB2-configuratie en eventueel de bootloader opnieuw installeren.

### Op Debian / Ubuntu

Controleer eerst of je in UEFI-modus bent opgestart (`[ -d /sys/firmware/efi ]`) en herstel daarna GRUB2:

```bash safe
test -d /sys/firmware/efi && echo "UEFI" || echo "BIOS"
```

Voor BIOS (vervang `/dev/sda` door de juiste schijf, geen partitie):

```bash change admin
sudo grub-install /dev/sda
sudo update-grub
```

Voor UEFI (met `/boot/efi` aangekoppeld):

```bash change admin
sudo grub-install --target=x86_64-efi --efi-directory=/boot/efi --bootloader-id=ubuntu
sudo update-grub
```

### Op RHEL / Rocky Linux / AlmaLinux

Genereer de GRUB2-configuratie opnieuw. Vanaf RHEL 9/Rocky 9 verwerkt `grub2-mkconfig` zowel BIOS als UEFI via `/boot/grub2/grub.cfg`:

```bash change admin
sudo grub2-mkconfig -o /boot/grub2/grub.cfg
```

Op BIOS-systemen installeer je indien nodig ook de bootsector opnieuw:

```bash change admin
sudo grub2-install /dev/sda
```

Op UEFI-systemen herinstalleer je op RHEL/Rocky de EFI-pakketten in plaats van `grub2-install` uit te voeren:

```bash change admin
sudo dnf reinstall -y grub2-efi-x64 shim-x64
```

## Controle

1. Controleer op UEFI-systemen de boot-volgorde met `efibootmgr`:

```bash safe admin
sudo efibootmgr -v
```

2. Controleer dat de nieuw gegenereerde `grub.cfg` kernel-entries bevat en herstart de server gecontroleerd om te testen of het bootmenu zonder handmatige tussenkomst werkt:

```bash safe admin
sudo grep -E "menuentry|linux" /boot/grub/grub.cfg 2>/dev/null || sudo ls -l /boot/loader/entries/
```

## Veelgemaakte fouten

- **Verkeerde schijf bij `grub-install`**: `grub-install /dev/sda1` installeren op een partitie in plaats van op de schijf `/dev/sda` (bij BIOS).
- **`grub2-install` draaien op RHEL/Rocky UEFI**: dit kan de ondertekende `shim`/Secure Boot-configuratie overschrijven; gebruik op RHEL/Rocky UEFI `dnf reinstall grub2-efi-x64 shim-x64`.
- **Vergeten `/boot/efi` aan te koppelen**: zonder gemounte EFI System Partition schrijft GRUB de bestanden naar de verkeerde map.
- **Verkeerde `root=`-parameter**: bij LVM moet je het volledige pad zoals `/dev/mapper/vg-lv` opgeven, anders belandt de server in de initramfs emergency shell.
---
id: lnx12-dracut-mkinitramfs-kernel-modules
title: Initramfs opnieuw opbouwen met dracut of update-initramfs na driver- of schijfwijziging
category: linux
subcategory: Boot & Recovery
description: Hoe je het initial RAM filesystem inspecteert, ontbrekende kernelmodules toevoegt en veilig opnieuw opbouwt met dracut of update-initramfs.
kind: procedure
platform: Linux (RHEL/Rocky/Debian/Ubuntu)
difficulty: gemiddeld
tech: [Linux, dracut, initramfs-tools, Kernel]
tags: [initramfs, dracut, update-initramfs, kernel-modules, boot, storage]
wp: [B1-K1-W2, B1-K2-W2]
related: [lnx12-grub2-rescue-initramfs-herstellen, lnx12-chroot-recovery-live-iso-reparatie]
status: unverified
errorcodes: []
---

## Waarom initramfs herbouwen?

Het **initramfs** (initial RAM filesystem) is een gecomprimeerd archief dat de kernel direct bij het opstarten in het geheugen laadt om de juiste drivers beschikbaar te maken voordat het echte root-bestandssysteem kan worden aangekoppeld. Je moet het initramfs opnieuw opbouwen na bijvoorbeeld:

- Migratie van een VM tussen hypervisors (bijv. van VMware `vmw_pvscsi` naar KVM `virtio_blk` of `virtio_scsi`).
- Wijzigingen aan NVMe-, RAID- (`mdadm`), LVM- of LUKS-schijfversleuteling.
- Toevoegen of blacklisten van kernelmodules die vroeg in het bootproces laden.

> [!WAARSCHUWING] Controleer altijd eerst of `/boot` voldoende vrije ruimte heeft met `df -h /boot`. Een vol `/boot`-bestandssysteem levert een half geschreven, onbruikbaar initramfs-image op.

## Stap 1: Huidig initramfs inspecteren en back-uppen

Controleer eerst welke kernel actief is en maak een reservekopie van het huidige initramfs voordat je het overschrijft.

```bash safe
uname -r
df -h /boot
```

### Inhoud inspecteren

Op RHEL, Rocky Linux en Fedora gebruik je `lsinitrd`:

```bash safe admin
sudo lsinitrd /boot/initramfs-$(uname -r).img | grep -E "virtio|nvme|dm-mod"
```

Op Debian en Ubuntu gebruik je `lsinitramfs`:

```bash safe admin
sudo lsinitramfs /boot/initrd.img-$(uname -r) | grep -E "virtio|nvme|dm-mod"
```

### Reservekopie maken

```bash change admin
sudo cp -a /boot/initramfs-$(uname -r).img /boot/initramfs-$(uname -r).img.bak
```

(Gebruik op Debian/Ubuntu `/boot/initrd.img-$(uname -r)`.)

## Stap 2A: Initramfs herbouwen met `dracut` (RHEL / Rocky / Fedora)

### Specifieke drivers blijvend toevoegen

Maak een eigen drop-in configuratiebestand aan in `/etc/dracut.conf.d/`. Let op de verplichte spaties aan het begin en eind binnen de aanhalingstekens bij `add_drivers+=`.

```conf change admin
# /etc/dracut.conf.d/10-storage-drivers.conf
add_drivers+=" virtio_blk virtio_scsi virtio_pci virtio_net "
```

Bouw het initramfs opnieuw op voor de actieve kernel:

```bash change admin
sudo dracut --force --verbose
```

Of voor alle geïnstalleerde kernels:

```bash change admin
sudo dracut --regenerate-all --force
```

### Generiek initramfs voor hardware- of hypervisormigratie

Standaard bouwt `dracut` een *hostonly*-image met alleen drivers voor de huidige hardware. Ga je een server migreren naar andere hardware of een andere hypervisor, bouw dan tijdelijk een generiek image met `--no-hostonly`:

```bash change admin
sudo dracut --no-hostonly --force /boot/initramfs-$(uname -r).img $(uname -r)
```

## Stap 2B: Initramfs herbouwen met `update-initramfs` (Debian / Ubuntu)

### Modules toevoegen

Voeg ontbrekende modules regel voor regel toe aan `/etc/initramfs-tools/modules`:

```conf change admin
# /etc/initramfs-tools/modules
virtio_blk
virtio_scsi
virtio_pci
```

Controleer eventueel `/etc/initramfs-tools/initramfs.conf` als je van `MODULES=dep` naar `MODULES=most` wilt wisselen voor een bredere hardware-ondersteuning.

### Opnieuw genereren

Bouw het initramfs opnieuw op voor de actieve kernel (`-k $(uname -r)`) of voor alle kernels (`-k all`):

```bash change admin
sudo update-initramfs -u -k $(uname -r)
```

Voor alle geïnstalleerde kernels:

```bash change admin
sudo update-initramfs -u -k all
```

## Stap 3: Controleren

1. Controleer de bestandsgrootte en tijdstempel van het nieuw gebouwde image:

```bash safe
ls -lh /boot/init*
```

2. Verifieer dat de toegevoegde modules daadwerkelijk in het archief zitten:

```bash safe admin
# RHEL / Rocky
sudo lsinitrd /boot/initramfs-$(uname -r).img | grep virtio_blk

# Debian / Ubuntu
sudo lsinitramfs /boot/initrd.img-$(uname -r) | grep virtio_blk
```

3. Start de server gecontroleerd opnieuw op en verwijder de `.bak`-kopie pas nadat de boot succesvol is verlopen, zodat `/boot` niet onnodig vol raakt.

## Veelgemaakte fouten

- **Ontbrekende spaties in `dracut.conf.d`**: schrijven van `add_drivers+="virtio_blk"` zonder voor- en naspatie kan bij samenvoegen van configuratieregels leiden tot ongeldige modulenamen.
- **Vergeten `--no-hostonly` bij VM-migratie**: een VM start op de nieuwe hypervisor niet op en meldt `dracut-initqueue timeout - starting timeout scripts`.
- **Oude `.bak`-bestanden in `/boot` laten staan**: bij volgende kernel-updates loopt `/boot` vol en falen pakketupdates.
---
id: lnx12-chroot-recovery-live-iso-reparatie
title: Beschadigd Linux-systeem repareren via live-ISO en chroot
category: linux
subcategory: Boot & Recovery
description: Praktische herstelprocedure om een niet-startend Linux-systeem vanaf een live-ISO te mounten, via chroot binnen te treden en configuratie of bootloader te repareren.
kind: procedure
platform: Linux (RHEL/Rocky/Debian/Ubuntu)
difficulty: gevorderd
tech: [Linux, chroot, LVM, LUKS, systemd]
tags: [chroot, recovery, live-iso, fstab, lvm, luks, rescue]
wp: [B1-K2-W2, P2-K2-W1]
related: [lnx12-grub2-rescue-initramfs-herstellen, lnx12-dracut-mkinitramfs-kernel-modules]
status: unverified
errorcodes: []
---

## Wanneer gebruik je een chroot-herstel?

Als een Linux-server niet meer opstart door een fout in `/etc/fstab`, een beschadigde bootloader, een mislukte pakketupdate, een ongeldig `sudoers`-bestand of een vergeten root-wachtwoord, biedt een live-ISO met `chroot` een volledige herstelomgeving. Met `chroot` verplaats je de rootmap (`/`) tijdelijk naar het geïnstalleerde systeem op schijf, zodat commando's zoals `apt`, `dnf`, `passwd`, `grub-install` en `dracut` direct op het beschadigde systeem werken.

## Stap 1: Schijven, LVM en LUKS identificeren

Start de server op vanaf een passende live-ISO (gebruik bij voorkeur dezelfde architectuur en bij UEFI ook in UEFI-modus opstarten). Open een root-shell en bekijk de schijfindeling:

```bash safe admin
lsblk -f
```

Voorbeelduitvoer:

```output
NAME          FSTYPE      LABEL UUID                                 MOUNTPOINTS
sda
├─sda1        vfat              4A1B-9C2D
├─sda2        xfs               8f3e...
└─sda3        LVM2_member       c19a...
  ├─rl-root   xfs               5a21...
  └─rl-swap   swap              9d04...
```

### Indien LUKS-versleuteling aanwezig is

Ontsleutel eerst de versleutelde partitie (vervang `/dev/sda3`):

```bash change admin
cryptsetup open /dev/sda3 cryptroot
```

### Indien LVM aanwezig is

Activeer de volumegroepen zodat de logische volumes onder `/dev/mapper/` verschijnen:

```bash change admin
vgscan
vgchange -ay
```

## Stap 2: Bestandssystemen aankoppelen onder `/mnt`

Koppel eerst het root-bestandssysteem aan en daarna pas eventuele aparte sub-bestandssystemen (`/boot`, `/boot/efi`, `/var`):

```bash change admin
mount /dev/mapper/rl-root /mnt
mount /dev/sda2 /mnt/boot
mount /dev/sda1 /mnt/boot/efi
```

> [!LET OP] De volgorde is essentieel: mount altijd eerst `/` op `/mnt`, daarna `/boot` op `/mnt/boot` en als laatste `/boot/efi` op `/mnt/boot/efi`.

## Stap 3: Pseudo-bestandssystemen en DNS bind-mounten

Voor bijna alle herstelcommando's (zoals `grub-install`, `efibootmgr`, `dracut`, `apt`/`dnf`) heeft de chroot-omgeving toegang nodig tot de kernel- en apparaatinterfaces van de live-omgeving:

```bash change admin
mount --bind /dev /mnt/dev
mount --bind /dev/pts /mnt/dev/pts
mount --bind /proc /mnt/proc
mount --bind /sys /mnt/sys
mount --bind /run /mnt/run
```

Op UEFI-systemen moet ook `efivarfs` beschikbaar zijn als je boot-entries wilt aanpassen:

```bash change admin
mount --bind /sys/firmware/efi/efivars /mnt/sys/firmware/efi/efivars
```

Heb je netwerk/DNS nodig in de chroot (bijv. om pakketten te herinstalleren), kopieer dan tijdelijk `/etc/resolv.conf`:

```bash change admin
cp -L /etc/resolv.conf /mnt/etc/resolv.conf
```

## Stap 4: De chroot-omgeving binnentreden en repareren

Stap over naar het geïnstalleerde systeem:

```bash change admin
chroot /mnt /bin/bash
export PS1="(chroot) $PS1"
```

Nu kun je gericht reparaties uitvoeren, bijvoorbeeld:

- **Fout in `/etc/fstab` herstellen**: bewerk `/etc/fstab` en test met `mount -a`.
- **Root-wachtwoord resetten**: voer `passwd root` uit. Op systemen met SELinux (RHEL/Rocky) moet je na het resetten van wachtwoorden of bewerken van `/etc/shadow` een relabel afdwingen:

```bash change admin
touch /.autorelabel
```

- **Afgebroken pakketinstallatie afronden**:

```bash change admin
# Debian / Ubuntu
dpkg --configure -a
apt -f install

# RHEL / Rocky
dnf check
```

- **Bootloader of initramfs opnieuw opbouwen**: gebruik `grub-install` / `update-grub` / `grub2-mkconfig` of `dracut --force` / `update-initramfs -u -k all`.

## Stap 5: Netjes afsluiten en herstarten

Verlaat de chroot, koppel alle bestandssystemen recursief los en herstart de server:

```bash change admin
exit
umount -R /mnt
reboot
```

> [!WAARSCHUWING] Verwijder de live-ISO of kies de interne schijf in het bootmenu zodat de server niet opnieuw in de live-omgeving start.

## Controle

1. Controleer vóór `reboot` of `umount -R /mnt` zonder foutmeldingen slaagt (zo niet, staat er nog een proces of shell in `/mnt`).
2. Verifieer na de herstart met `systemctl --failed` en `journalctl -p err -b` of het systeem schoon is opgestart.

## Veelgemaakte fouten

- **Live-ISO in BIOS-modus gestart voor een UEFI-systeem**: `efibootmgr` en UEFI GRUB-installatie falen omdat `/sys/firmware/efi` niet bestaat.
- **Vergeten `/.autorelabel` op RHEL/Rocky na `passwd`**: SELinux kan na reboot elke login blokkeren omdat de security context van `/etc/shadow` niet meer klopt.
- **Vergeten `/dev`, `/proc` en `/sys` te bind-mounten**: commando's zoals `grub-install` en `lsblk` zien geen schijven in de chroot.
---
id: lnx12-chrony-ntp-tijdsynchronisatie-beheer
title: Nauwkeurige tijdsynchronisatie configureren en controleren met chrony
category: linux
subcategory: Tijd & Systeemdiensten
description: Tijdsynchronisatie op Linux-servers inrichten met chrony, zowel als NTP-client als interne tijdserver, inclusief diagnostiek met chronyc.
kind: procedure
platform: Linux (RHEL/Rocky/Debian/Ubuntu)
difficulty: beginner
tech: [Linux, chrony, NTP, systemd]
tags: [chrony, ntp, tijd, timedatectl, kerberos, synchronisatie]
wp: [B1-K1-W2, B1-K2-W1]
related: [lnx12-sssd-realmd-ad-domein-koppeling, lnx12-freeipa-client-enroll-centrale-login, lnx12-rsyslog-centrale-logserver-tls]
status: unverified
errorcodes: []
---

## Waarom nauwkeurige tijd onmisbaar is

Op Linux-servers is een betrouwbare systeemklok geen detail, maar een harde voorwaarde voor:

- **Kerberos / Active Directory / FreeIPA**: authenticatie faalt standaard zodra het tijdsverschil groter is dan 5 minuten (clock skew).
- **TLS-certificaten**: geldigheidsperiodes worden geweigerd bij een afwijkende klok.
- **Centrale logging en monitoring**: correlatie van incidenten over meerdere servers vereist gesynchroniseerde timestamps.

`chrony` is de standaard NTP-implementatie op moderne RHEL/Rocky-systemen en aanbevolen op Debian/Ubuntu-servers vanwege snelle convergentie en goede werking op VM's.

## Stap 1: `chrony` installeren en inschakelen

### Op RHEL / Rocky Linux / AlmaLinux

```bash change admin
sudo dnf install -y chrony
sudo systemctl enable --now chronyd
```

### Op Debian / Ubuntu

```bash change admin
sudo apt update
sudo apt install -y chrony
sudo systemctl enable --now chrony
```

> [!INFO] Op Debian/Ubuntu heet de systemd-service `chrony` en het configuratiebestand `/etc/chrony/chrony.conf`. Op RHEL/Rocky heet de service `chronyd` en het configuratiebestand `/etc/chrony.conf`.

## Stap 2: Tijdzone en NTP-bronnen configureren

Stel eerst de gewenste tijdzone in (op servers vaak `UTC` of `Europe/Amsterdam`):

```bash change admin
sudo timedatectl set-timezone Europe/Amsterdam
```

Bewerk het configuratiebestand (`/etc/chrony.conf` of `/etc/chrony/chrony.conf`). Gebruik bij voorkeur interne NTP-servers (zoals je domeincontrollers) of de Nederlandse NTP-pool met `iburst` voor snelle initiële synchronisatie:

```conf change admin
# Tijdbronnen
pool nl.pool.ntp.org iburst
# Of specifieke interne NTP-servers:
# server ntp1.intern.local iburst
# server ntp2.intern.local iburst

# Bewaar drift-informatie van de systeemklok
driftfile /var/lib/chrony/drift

# Sta een directe tijdsprong toe bij afwijking > 1 sec tijdens de eerste 3 metingen
makestep 1.0 3

# Synchroniseer de hardwareklok (RTC) met de systeemklok
rtcsync
```

### Optioneel: server als interne NTP-server aanbieden

Wil je dat andere Linux-servers in subnet `10.20.0.0/24` hun tijd bij deze server mogen ophalen, voeg dan een `allow`-regel toe en open UDP-poort 123 in de firewall:

```conf change admin
allow 10.20.0.0/24
```

Firewall openen:

```bash change admin
# RHEL / Rocky (firewalld)
sudo firewall-cmd --permanent --add-service=ntp
sudo firewall-cmd --reload

# Debian / Ubuntu (ufw)
sudo ufw allow 123/udp
```

Herstart daarna de service:

```bash change admin
sudo systemctl restart chronyd 2>/dev/null || sudo systemctl restart chrony
```

## Stap 3: Synchronisatie controleren

Bekijk de algemene status via `timedatectl` en de gedetailleerde NTP-status via `chronyc`:

```bash safe
timedatectl status
chronyc tracking
chronyc sources -v
```

Voorbeelduitvoer van `chronyc tracking`:

```output
Reference ID    : C1434EA0 (ntp1.voorbeeld.nl)
Stratum         : 3
Ref time (UTC)  : Tue Dec 15 09:15:10 2026
System time     : 0.000142819 seconds fast of NTP time
Last offset     : +0.000018412 seconds
RMS offset      : 0.000215901 seconds
Frequency       : 12.345 ppm slow
Leap status     : Normal
```

Let bij `chronyc sources -v` op de statuskolom `S`:

| Symbool | Betekenis |
|---|---|
| `^*` | Huidige geselecteerde tijdbron (gesynchroniseerd) |
| `^+` | Geaccepteerde aanvullende bron |
| `^-` | Niet geselecteerd door het algoritme |
| `^?` | Onbereikbaar of nog niet betrouwbaar (controleer DNS/firewall) |

### Handmatig een directe tijdsprong afdwingen

Als de klok door een storing ver achterloopt en je niet wilt wachten op geleidelijk bijstellen (*slewing*), kun je direct stappen met:

```bash change admin
sudo chronyc makestep
```

> [!WAARSCHUWING] Een grote achterwaartse tijdsprong kan lopende databases of clustering-software verstoren. Gebruik `chronyc makestep` op productieservers bij voorkeur tijdens een onderhoudsvenster.

## Veelgemaakte fouten

- **Conflict met `systemd-timesyncd`**: als `systemd-timesyncd` naast `chrony` actief blijft, kunnen beide diensten de klok tegenwerken. Schakel `systemd-timesyncd` uit (`systemctl disable --now systemd-timesyncd`).
- **UDP 123 geblokkeerd**: alle bronnen blijven op `^?` staan met `Reach = 0`. Controleer uitgaande firewallregels naar UDP-poort 123.
- **VMware/Hyper-V host time sync conflict**: op virtuele machines kan host-tijdsynchronisatie botsen met `chrony`; kies één gezaghebbende tijdbron per VM.
---
id: lnx12-sssd-realmd-ad-domein-koppeling
title: Linux-server opnemen in Active Directory met realmd en SSSD
category: linux
subcategory: Identity & Authenticatie
description: Linux-servers koppelen aan een Active Directory-domein met realmd en SSSD, inclusief automatische home-directories, toegangsbeperking en sudo-rechten voor AD-groepen.
kind: procedure
platform: Linux (RHEL/Rocky/Debian/Ubuntu)
difficulty: gemiddeld
tech: [Linux, SSSD, realmd, Active Directory, Kerberos]
tags: [sssd, realmd, active-directory, kerberos, ad-join, sudo]
wp: [B1-K1-W2, P2-K1-W2]
related: [lnx12-chrony-ntp-tijdsynchronisatie-beheer, lnx12-samba-ad-fileshare-winbind-rechten, lnx12-freeipa-client-enroll-centrale-login]
status: unverified
errorcodes: []
---

## Voorwaarden vóór de domeinkoppeling

Een Active Directory-join via `realmd` en SSSD leunt zwaar op DNS en Kerberos. Controleer vooraf deze drie punten:

1. **DNS**: de Linux-server gebruikt de Active Directory DNS-servers, zodat SRV-records zoals `_ldap._tcp.ad.voorbeeld.nl` en `_kerberos._tcp.ad.voorbeeld.nl` opgelost worden.
2. **Tijd**: de systeemklok is via `chrony` gesynchroniseerd met het AD-domein (afwijking < 5 minuten).
3. **FQDN-hostname**: stel een volledige hostname binnen het domein in:

```bash change admin
sudo hostnamectl set-hostname srv-app01.ad.voorbeeld.nl
```

Controleer DNS-resolutie van het domein:

```bash safe
dig +short SRV _ldap._tcp.ad.voorbeeld.nl
```

## Stap 1: Benodigde pakketten installeren

### Op RHEL / Rocky Linux / AlmaLinux

```bash change admin
sudo dnf install -y realmd sssd sssd-tools adcli oddjob oddjob-mkhomedir samba-common-tools krb5-workstation
```

### Op Debian / Ubuntu

```bash change admin
sudo apt update
sudo apt install -y realmd sssd sssd-tools libnss-sss libpam-sss adcli samba-common-bin packagekit krb5-user
```

## Stap 2: Domein ontdekken en joinen

Test eerst of `realmd` het AD-domein kan vinden:

```bash safe admin
sudo realm discover ad.voorbeeld.nl
```

Koppel de server daarna aan het domein met een AD-account dat rechten heeft om computerobjecten aan te maken (optioneel met `--computer-ou` voor een specifieke OU):

```bash change admin
sudo realm join -U Administrator ad.voorbeeld.nl
```

Controleer direct of de koppeling actief is:

```bash safe
realm list
```

## Stap 3: Automatische home-directories inschakelen

Op RHEL/Rocky zorgt `oddjob-mkhomedir` (via `authselect` / `realmd`) hier meestal automatisch voor. Controleer of `oddjobd` draait:

```bash safe
systemctl is-active oddjobd
```

Op Debian/Ubuntu activeer je `pam_mkhomedir` met:

```bash change admin
sudo pam-auth-update --enable mkhomedir
```

## Stap 4: SSSD afstellen en toegang beperken

Standaard kunnen alle AD-gebruikers inloggen en moeten ze hun volledige naam (`gebruiker@ad.voorbeeld.nl`) opgeven. Pas `/etc/sssd/sssd.conf` aan als je korte gebruikersnamen wilt toestaan en een nette home-directory-structuur wilt gebruiken:

```ini change admin
# /etc/sssd/sssd.conf (fragment binnen [domain/ad.voorbeeld.nl])
use_fully_qualified_names = False
fallback_homedir = /home/%u@%d
default_shell = /bin/bash
```

> [!LET OP] `/etc/sssd/sssd.conf` moet eigendom zijn van `root:root` met rechten `0600`, anders weigert SSSD te starten.

Herstart SSSD na elke wijziging:

```bash change admin
sudo chmod 600 /etc/sssd/sssd.conf
sudo systemctl restart sssd
```

Beperk wie mag inloggen op deze server tot specifieke AD-groepen (bijvoorbeeld `linux-admins`):

```bash change admin
sudo realm deny --all
sudo realm permit -g "linux-admins@ad.voorbeeld.nl"
```

## Stap 5: Sudo-rechten geven aan een AD-groep

Maak een drop-in bestand aan met `visudo` zodat syntaxis automatisch wordt gecontroleerd:

```bash change admin
sudo visudo -f /etc/sudoers.d/ad-linux-admins
```

Voeg deze regel toe (vervang spaties in groepsnamen door `\ `):

```conf change admin
%linux-admins@ad.voorbeeld.nl ALL=(ALL) ALL
```

## Controle

1. Controleer of AD-gebruikers en -groepen door NSS worden herkend:

```bash safe
id j.jansen
getent group linux-admins
```

2. Test Kerberos-authenticatie:

```bash safe
kinit j.jansen@AD.VOORBEELD.NL
klist
```

3. Test een volledige SSH-login met een lid van `linux-admins` en controleer dat de home-directory wordt aangemaakt en `sudo -l` werkt.

## Veelgemaakte fouten

- **Verouderde SSSD-cache na groepswijziging in AD**: nieuwe groepslidmaatschappen zijn niet direct zichtbaar. Leeg de cache met `sudo sss_cache -E` of laat de gebruiker opnieuw inloggen.
- **`Insufficient permissions to join the domain`**: het gebruikte AD-account mag geen computeraccounts aanmaken in de doel-OU, of het computerobject bestaat al met een ander eigenaar.
- **DNS wijst naar publieke resolver (bijv. 8.8.8.8)**: `realm discover` kan de AD SRV-records niet vinden en meldt `No such realm found`.
---
id: lnx12-freeipa-client-enroll-centrale-login
title: Linux-clients centraal beheren met FreeIPA-authenticatie en sudo-regels
category: linux
subcategory: Identity & Authenticatie
description: Linux-clients aanmelden bij een FreeIPA-domein voor centrale gebruikersauthenticatie, Kerberos SSO, SSH-sleutels en centraal beheerde sudo-regels.
kind: procedure
platform: Linux (RHEL/Rocky/Debian/Ubuntu)
difficulty: gemiddeld
tech: [Linux, FreeIPA, SSSD, Kerberos, LDAP]
tags: [freeipa, idm, sssd, kerberos, sudo, hbac, identity]
wp: [B1-K1-W2, P2-K1-W2]
related: [lnx12-chrony-ntp-tijdsynchronisatie-beheer, lnx12-sssd-realmd-ad-domein-koppeling, lnx12-nfs-v4-exports-kerberos-beveiliging]
status: unverified
errorcodes: []
---

## Wat doet FreeIPA voor Linux-beheer?

FreeIPA (in Red Hat-omgevingen: Red Hat Identity Management / IdM) bundelt LDAP (389 Directory Server), Kerberos, een interne CA en optioneel DNS in één centraal platform. Een aangemelde Linux-client profiteert direct van:

- Centrale accounts, wachtwoordbeleid en Kerberos Single Sign-On.
- Automatische distributie van SSH-publieke sleutels via SSSD.
- **HBAC** (Host-Based Access Control): centraal bepalen wie op welke server via welke service mag inloggen.
- **Centrale sudo-regels**: geen handmatig beheer meer van `/etc/sudoers.d/` op tientallen servers.

## Stap 1: Voorwaarden en pakketinstallatie

Zorg dat de client:
1. Een geldige FQDN heeft (`hostnamectl set-hostname web01.ipa.voorbeeld.nl`).
2. DNS-resolutie heeft richting de FreeIPA-server (zowel forward A/AAAA als bij voorkeur reverse PTR).
3. Gesynchroniseerde tijd heeft via `chrony`.

### Pakket installeren

Op RHEL / Rocky Linux / AlmaLinux:

```bash change admin
sudo dnf install -y ipa-client
```

Op Debian / Ubuntu:

```bash change admin
sudo apt update
sudo apt install -y freeipa-client
```

## Stap 2: Client aanmelden bij FreeIPA

Voer `ipa-client-install` uit. Met `--mkhomedir` worden home-directories bij de eerste login aangemaakt; met `--enable-dns-updates` werkt de client zijn eigen DNS-record bij als FreeIPA DNS beheert:

```bash change admin
sudo ipa-client-install --mkhomedir --enable-dns-updates
```

Tijdens de wizard worden onder andere het domein (`ipa.voorbeeld.nl`), de FreeIPA-server en een beheeraccount (`admin`) gevraagd. Voor geautomatiseerde uitrol kun je deze opties ook direct als parameters meegeven (`--domain`, `--server`, `--realm`, `--principal`).

> [!TIP] Op Ubuntu/Debian kan `ipa-client-install` soms een waarschuwing geven over `nisdomainname` of `pam_mkhomedir`. Controleer na de enroll met `pam-auth-update` dat *Create home directory on login* actief is.

## Stap 3: Centrale sudo-regels aanmaken in FreeIPA

Sudo-regels beheer je vanaf de FreeIPA-server of elke client waar je een Kerberos-ticket van `admin` hebt.

1. Haal een beheerticket op:

```bash safe
kinit admin
```

2. Maak een sudo-commando, een sudo-regel en koppel gebruikers/groepen en hosts:

```bash change
ipa sudocmd-add /usr/bin/systemctl
ipa sudorule-add web-beheer-sudo --desc="Systemctl beheer op webservers"
ipa sudorule-add-allow-command web-beheer-sudo --sudocmds=/usr/bin/systemctl
ipa sudorule-add-user web-beheer-sudo --groups=webadmins
ipa sudorule-add-host web-beheer-sudo --hosts=web01.ipa.voorbeeld.nl
```

Controleer de aangemaakte regel:

```bash safe
ipa sudorule-show web-beheer-sudo
```

## Stap 4: Verifiëren op de Linux-client

1. Controleer of `sudoers` via `sss` wordt opgevraagd in `/etc/nsswitch.conf`:

```bash safe
grep -E "^(passwd|group|sudoers):" /etc/nsswitch.conf
```

Verwachte uitvoer (vergelijkbaar):

```output
passwd:     files sss
group:      files sss
sudoers:    files sss
```

2. Leeg desgewenst de SSSD-cache om nieuwe sudo- of HBAC-regels direct te laden en test als een gebruiker uit `webadmins`:

```bash change admin
sudo sss_cache -E
```

```bash safe
id p.devries
kinit p.devries
klist
sudo -l
```

## Client netjes afmelden (indien nodig)

Moet een server uit productie of opnieuw ge-enrolled worden, meld deze dan schoon af:

```bash danger admin
sudo ipa-client-install --uninstall
```

## Veelgemaakte fouten

- **`127.0.1.1` met de FQDN in `/etc/hosts`**: op Debian/Ubuntu staat de eigen hostname soms gekoppeld aan `127.0.1.1`. Dit veroorzaakt DNS- en Kerberos-problemen bij `ipa-client-install`; gebruik het echte IP-adres of laat DNS het oplossen.
- **`sudo -l` toont geen FreeIPA-regels**: controleer of `sudoers: files sss` in `/etc/nsswitch.conf` staat en of de `sudo`-service actief is in `/etc/sssd/sssd.conf` (`services = nss, pam, ssh, sudo`).
- **Standaard `allow_all` HBAC-regel uitgeschakeld zonder nieuwe regel**: zodra je `allow_all` uitschakelt, kan niemand meer inloggen tot je expliciete HBAC-regels voor gebruikers en hosts hebt aangemaakt.
---
id: lnx12-nfs-v4-exports-kerberos-beveiliging
title: NFSv4-shares configureren, mounten en beveiligen op Linux-servers
category: linux
subcategory: Bestandsdeling & Netwerk
description: Een NFSv4-bestandsserver opzetten met pseudo-root, firewallregels, Kerberos-authenticatie (sec=krb5p) en persistente client-mounts.
kind: procedure
platform: Linux (RHEL/Rocky/Debian/Ubuntu)
difficulty: gevorderd
tech: [Linux, NFSv4, Kerberos, systemd]
tags: [nfs, nfsv4, exports, kerberos, krb5p, fstab, fileshare]
wp: [B1-K1-W2, P2-K1-W2]
related: [lnx12-freeipa-client-enroll-centrale-login, lnx12-samba-ad-fileshare-winbind-rechten, lnx12-chrony-ntp-tijdsynchronisatie-beheer]
status: unverified
errorcodes: []
---

## Waarom NFSv4 (met Kerberos)?

In tegenstelling tot NFSv3 werkt **NFSv4** volledig over één enkele poort (**TCP 2049**), gebruikt het een overzichtelijke pseudo-root (`fsid=0`) en ondersteunt het sterke authenticatie en versleuteling via Kerberos:

- `sec=sys`: standaard zonder sterke authenticatie (vertrouwt op UID/GID van de client, alleen geschikt in strikt geïsoleerde netwerken).
- `sec=krb5`: Kerberos-authenticatie van gebruiker en host.
- `sec=krb5i`: authenticatie plus integriteitscontrole van pakketten.
- `sec=krb5p`: authenticatie, integriteit én volledige versleuteling van het netwerkverkeer.

## Stap 1: NFS-server installeren en pseudo-root voorbereiden

### Pakketten installeren

Op RHEL / Rocky Linux / AlmaLinux:

```bash change admin
sudo dnf install -y nfs-utils
sudo systemctl enable --now nfs-server
```

Op Debian / Ubuntu:

```bash change admin
sudo apt update
sudo apt install -y nfs-kernel-server
sudo systemctl enable --now nfs-server
```

### Pseudo-root en bind-mount inrichten

Maak een NFSv4-exportroot `/srv/nfs4` en koppel de echte datamap (`/srv/data/projecten`) via een bind-mount:

```bash change admin
sudo mkdir -p /srv/data/projecten /srv/nfs4/projecten
sudo mount --bind /srv/data/projecten /srv/nfs4/projecten
```

Maak de bind-mount blijvend in `/etc/fstab`:

```conf change admin
/srv/data/projecten  /srv/nfs4/projecten  none  bind  0  0
```

## Stap 2: `/etc/exports` configureren

Definieer de pseudo-root met `fsid=0` en de gedeelde map daaronder. Vervang `10.20.0.0/24` door jouw subnet. Voor Kerberos-beveiliging gebruik je `sec=krb5p` (of `sec=krb5p:krb5i` om beide toe te staan):

```conf change admin
# /etc/exports
/srv/nfs4            10.20.0.0/24(ro,sync,fsid=0,crossmnt,root_squash,sec=krb5p)
/srv/nfs4/projecten  10.20.0.0/24(rw,sync,no_subtree_check,root_squash,sec=krb5p)
```

Pas de exports toe en controleer ze:

```bash change admin
sudo exportfs -rav
```

```bash safe admin
sudo exportfs -v
```

### Firewall openen (alleen TCP 2049 voor NFSv4)

```bash change admin
# RHEL / Rocky (firewalld)
sudo firewall-cmd --permanent --add-service=nfs
sudo firewall-cmd --reload

# Debian / Ubuntu (ufw)
sudo ufw allow from 10.20.0.0/24 to any port 2049 proto tcp
```

## Stap 3: Kerberos-principals en ID-mapping voorbereiden

Voor `sec=krb5*` hebben zowel server als client een Kerberos-keytab nodig (`/etc/krb5.keytab`). In een FreeIPA-domein voeg je de NFS-serviceprincipal als volgt toe en haal je de keytab op op de NFS-server:

```bash change admin
# Op de NFS-server (na kinit admin)
ipa service-add nfs/nfs01.ipa.voorbeeld.nl
sudo ipa-getkeytab -p nfs/nfs01.ipa.voorbeeld.nl -k /etc/krb5.keytab
```

Controleer of het domein in `/etc/idmapd.conf` op server en client identiek staat ingesteld, zodat gebruikersnamen correct worden gemapt:

```ini change admin
# /etc/idmapd.conf
[General]
Domain = ipa.voorbeeld.nl
```

Zorg dat `rpc-gssd` (op client en server) actief is na aanwezigheid van `/etc/krb5.keytab`:

```bash change admin
sudo systemctl restart nfs-server
```

## Stap 4: Mounten op de Linux-client

Installeer de client-tools (`nfs-utils` op RHEL/Rocky of `nfs-common` op Debian/Ubuntu). Omdat `/srv/nfs4` de pseudo-root (`fsid=0`) is, mount je relatief vanaf `/projecten`:

```bash change admin
sudo mkdir -p /mnt/projecten
sudo mount -t nfs4 -o sec=krb5p nfs01.ipa.voorbeeld.nl:/projecten /mnt/projecten
```

Maak de mount persistent in `/etc/fstab` met `_netdev` (wacht op het netwerk) en eventueel `x-systemd.automount` om boot-vertragingen te voorkomen:

```conf change admin
nfs01.ipa.voorbeeld.nl:/projecten  /mnt/projecten  nfs4  sec=krb5p,_netdev,x-systemd.automount  0  0
```

## Controle

1. Controleer op de client de actieve mountopties en versie:

```bash safe
findmnt -t nfs4
nfsstat -m
```

2. Test schrijfrechten als een gebruiker met een geldig Kerberos-ticket (`kinit`) en controleer of eigenaar en groep correct worden weergegeven (`ls -l /mnt/projecten`) in plaats van `nobody:nogroup`.

## Veelgemaakte fouten

- **Bestanden tonen `nobody:nogroup`**: het `Domain` in `/etc/idmapd.conf` verschilt tussen server en client, of de gebruiker bestaat niet op beide systemen.
- **`mount.nfs4: access denied by server`**: bij `sec=krb5p` ontbreekt de `nfs/<server>`-principal in `/etc/krb5.keytab`, of de client heeft geen geldige machine-keytab / `rpc-gssd` draait niet.
- **Volledig pad `/srv/nfs4/projecten` gebruikt in plaats van `/projecten`**: bij een gedefinieerde `fsid=0` pseudo-root verwacht NFSv4 het relatieve pad.
---
id: lnx12-samba-ad-fileshare-winbind-rechten
title: Linux Samba-bestandsserver integreren met Windows-rechten via Winbind
category: linux
subcategory: Bestandsdeling & Netwerk
description: Een Linux Samba-bestandsserver als Active Directory Domain Member configureren met Winbind en volledige Windows NTFS ACL-ondersteuning.
kind: procedure
platform: Linux (RHEL/Rocky/Debian/Ubuntu)
difficulty: gevorderd
tech: [Linux, Samba, Winbind, Active Directory, ACL]
tags: [samba, smb, winbind, active-directory, acl, fileshare, windows]
wp: [B1-K1-W2, P2-K1-W2]
related: [lnx12-sssd-realmd-ad-domein-koppeling, lnx12-nfs-v4-exports-kerberos-beveiliging, lnx12-chrony-ntp-tijdsynchronisatie-beheer]
status: unverified
errorcodes: []
---

## Waarom Samba met Winbind?

Wanneer een Linux-bestandsserver SMB-shares aanbiedt binnen een Active Directory-domein en beheerders rechten willen beheren vanuit Windows Verkenner (tabblad *Beveiliging*), is **Samba + Winbind** de aanbevolen combinatie. Winbind vertaalt AD-SID's consistent naar Linux UID/GID's en werkt rechtstreeks samen met `smbd` en de VFS-module `acl_xattr`.

> [!LET OP] Draai op een Samba Domain Member bij voorkeur **Winbind óf SSSD**, niet beide tegelijk voor hetzelfde AD-domein zonder strikte scheiding, om conflicterende UID/GID-mappings te voorkomen.

## Stap 1: Pakketten installeren

Zorg vooraf dat DNS naar de AD-domeincontroller wijst en de tijd via `chrony` gesynchroniseerd is.

### Op Debian / Ubuntu

```bash change admin
sudo apt update
sudo apt install -y samba winbind libpam-winbind libnss-winbind krb5-user acl attr
```

### Op RHEL / Rocky Linux / AlmaLinux

```bash change admin
sudo dnf install -y samba samba-winbind samba-winbind-clients samba-winbind-krb5-locator krb5-workstation acl
```

## Stap 2: `/etc/samba/smb.conf` configureren

Configureer de server als `security = ads` Domain Member met niet-overlappende `idmap`-bereiken (hier met de `rid`-backend, zodat alle servers dezelfde UID/GID uit de AD-SID berekenen) en `vfs objects = acl_xattr` voor Windows-ACL's:

```ini change admin
# /etc/samba/smb.conf
[global]
   workgroup = VOORBEELD
   realm = AD.VOORBEELD.NL
   security = ads

   winbind refresh tickets = yes
   winbind use default domain = yes
   winbind offline logon = no

   # Standaard domein (*) voor ingebouwde SID's
   idmap config * : backend = tdb
   idmap config * : range = 3000-7999

   # AD-domein met consistente RID-mapping
   idmap config VOORBEELD : backend = rid
   idmap config VOORBEELD : range = 10000-999999

   # Ondersteuning voor Windows NTFS ACL's via extended attributes
   vfs objects = acl_xattr
   map acl inherit = yes
   store dos attributes = yes

   template shell = /bin/false
   template homedir = /home/%U

[afdelingen]
   path = /srv/samba/afdelingen
   read only = no
```

Valideer de syntaxis altijd met `testparm`:

```bash safe
testparm -s
```

## Stap 3: Domein joinen en NSS instellen

Koppel de server aan Active Directory:

```bash change admin
sudo net ads join -U Administrator
```

Voeg `winbind` toe aan `passwd` en `group` in `/etc/nsswitch.conf`:

```conf change admin
passwd:         files winbind
group:          files winbind
```

Start en activeer de diensten:

```bash change admin
# RHEL / Rocky
sudo systemctl enable --now smb winbind

# Debian / Ubuntu
sudo systemctl enable --now smbd winbind
```

Open SMB (TCP 445) in de firewall:

```bash change admin
# RHEL / Rocky
sudo firewall-cmd --permanent --add-service=samba
sudo firewall-cmd --reload

# Debian / Ubuntu
sudo ufw allow 445/tcp
```

## Stap 4: Share-map aanmaken en Windows ACL-beheer activeren

1. Maak de map aan en zet de basisrechten zodat `Domain Admins` de rechten vanuit Windows kunnen beheren:

```bash change admin
sudo mkdir -p /srv/samba/afdelingen
sudo chown root:"Domain Admins" /srv/samba/afdelingen
sudo chmod 0770 /srv/samba/afdelingen
```

2. Geef `Domain Admins` het `SeDiskOperatorPrivilege`, zodat zij share- en NTFS-rechten via Windows Computerbeheer en Verkenner mogen aanpassen:

```bash change admin
sudo net rpc rights grant "VOORBEELD\Domain Admins" SeDiskOperatorPrivilege -U "VOORBEELD\Administrator"
```

## Controle

1. Controleer de Winbind-koppeling en NSS-resolutie:

```bash safe
wbinfo --ping-dc
wbinfo -u | head -n 5
getent group "Domain Admins"
```

2. Controleer toegekende privileges en SMB-shares:

```bash safe admin
sudo net rpc rights list privileges SeDiskOperatorPrivilege -U "VOORBEELD\Administrator"
```

3. Test vanaf een Windows-client of met `smbclient` (na `kinit`) of de share bereikbaar is en pas via Windows Verkenner de NTFS-rechten op `\\srv-file01\afdelingen` aan. Controleer op Linux met `getfacl /srv/samba/afdelingen`.

## Veelgemaakte fouten

- **Overlappende `idmap config`-bereiken**: als het bereik van `*` en het AD-domein overlappen, weigert Winbind gebruikers en groepen te mappen.
- **Geen `SeDiskOperatorPrivilege` toegekend**: `Domain Admins` krijgen *Toegang geweigerd* bij het aanpassen van machtigingen vanuit Windows Verkenner.
- **SELinux blokkeert de share op RHEL/Rocky**: zet de juiste context op de map met `sudo semanage fcontext -a -t samba_share_t "/srv/samba(/.*)?"` en `sudo restorecon -Rv /srv/samba`.
---
id: lnx12-rsyslog-centrale-logserver-tls
title: Centrale Linux syslog-server opzetten met rsyslog over TLS
category: linux
subcategory: Logging & Monitoring
description: Een centrale Linux-logserver inrichten met rsyslog over versleutelde TLS-verbindingen (TCP 6514), inclusief client-buffering en logrotatie.
kind: procedure
platform: Linux (RHEL/Rocky/Debian/Ubuntu)
difficulty: gevorderd
tech: [Linux, rsyslog, TLS, GnuTLS, logrotate]
tags: [rsyslog, syslog, tls, logging, centraal, gnutls, logrotate]
wp: [B1-K1-W2, B1-K2-W1, P2-K1-W2]
related: [lnx12-chrony-ntp-tijdsynchronisatie-beheer, lnx12-cockpit-webconsole-linux-beheer]
status: unverified
errorcodes: []
---

## Waarom centrale logging over TLS?

Standaard syslog over UDP/514 verstuurt logregels onversleuteld en zonder aflevergarantie. Met **rsyslog over TLS (TCP 6514)** bereik je drie dingen:

- Logbestanden blijven behouden, zelfs als een bronserver wordt gecompromitteerd of uitvalt.
- Netwerkverkeer is versleuteld en wederzijds geauthenticeerd met X.509-certificaten.
- Door een *disk-assisted queue* op de client gaan logs niet verloren tijdens een korte netwerkstoring.

## Stap 1: Pakketten installeren (server én client)

Installeer `rsyslog` en de GnuTLS-module op zowel de centrale logserver als de clients:

### Op RHEL / Rocky Linux / AlmaLinux

```bash change admin
sudo dnf install -y rsyslog rsyslog-gnutls
```

### Op Debian / Ubuntu

```bash change admin
sudo apt update
sudo apt install -y rsyslog rsyslog-gnutls
```

## Stap 2: Certificaten plaatsen

Plaats de certificaten uitgegeven door je interne CA in `/etc/rsyslog.d/certs/` (of `/etc/pki/rsyslog/`):

- **Logserver**: `ca.crt`, `logserver.crt`, `logserver.key`
- **Client**: `ca.crt`, `client.crt`, `client.key`

Zorg voor strikte rechten op de privésleutel en controleer onder welke gebruiker `rsyslogd` draait (`root` op RHEL/Rocky, `syslog` op Ubuntu):

```bash change admin
sudo chmod 600 /etc/rsyslog.d/certs/*.key
# Op Ubuntu (waar rsyslog als gebruiker syslog draait):
# sudo chown syslog:adm /etc/rsyslog.d/certs/*.key
```

> [!INFO] Zorg dat de CN of Subject Alternative Name (SAN) in de certificaten overeenkomt met de FQDN van de server/client, zodat `x509/name`-validatie slaagt.

## Stap 3: Centrale logserver configureren

Maak `/etc/rsyslog.d/10-tls-server.conf` aan. Deze configuratie luistert op TCP 6514 met GnuTLS en schrijft logs automatisch weg per bronhost en programma:

```conf change admin
# /etc/rsyslog.d/10-tls-server.conf
global(
    DefaultNetstreamDriver="gtls"
    DefaultNetstreamDriverCAFile="/etc/rsyslog.d/certs/ca.crt"
    DefaultNetstreamDriverCertFile="/etc/rsyslog.d/certs/logserver.crt"
    DefaultNetstreamDriverKeyFile="/etc/rsyslog.d/certs/logserver.key"
)

module(
    load="imtcp"
    StreamDriver.Name="gtls"
    StreamDriver.Mode="1"
    StreamDriver.AuthMode="x509/name"
    PermittedPeer=["*.intern.voorbeeld.nl"]
)

template(name="RemoteHostLogs" type="string"
         string="/var/log/remote/%HOSTNAME%/%PROGRAMNAME%.log")

ruleset(name="remote_tls") {
    action(type="omfile" dynaFile="RemoteHostLogs")
}

input(type="imtcp" port="6514" ruleset="remote_tls")
```

Maak de doelmap aan, valideer de configuratie en open TCP-poort 6514:

```bash change admin
sudo mkdir -p /var/log/remote
sudo rsyslogd -N1
sudo systemctl restart rsyslog
```

Firewall openen:

```bash change admin
# RHEL / Rocky
sudo firewall-cmd --permanent --add-port=6514/tcp
sudo firewall-cmd --reload

# Debian / Ubuntu
sudo ufw allow 6514/tcp
```

### Logrotatie instellen

Voorkom dat `/var/log/remote` de schijf vult met een `logrotate`-configuratie in `/etc/logrotate.d/remote-rsyslog`:

```conf change admin
/var/log/remote/*/*.log {
    daily
    rotate 30
    missingok
    notifempty
    compress
    delaycompress
    sharedscripts
    postrotate
        /usr/bin/systemctl kill -s HUP rsyslog.service >/dev/null 2>&1 || true
    endscript
}
```

## Stap 4: Linux-client configureren met buffering

Maak `/etc/rsyslog.d/60-remote-tls.conf` op elke client aan:

```conf change admin
# /etc/rsyslog.d/60-remote-tls.conf
global(
    DefaultNetstreamDriver="gtls"
    DefaultNetstreamDriverCAFile="/etc/rsyslog.d/certs/ca.crt"
    DefaultNetstreamDriverCertFile="/etc/rsyslog.d/certs/client.crt"
    DefaultNetstreamDriverKeyFile="/etc/rsyslog.d/certs/client.key"
)

*.* action(
    type="omfwd"
    target="log01.intern.voorbeeld.nl"
    port="6514"
    protocol="tcp"
    StreamDriver="gtls"
    StreamDriverMode="1"
    StreamDriverAuthMode="x509/name"
    StreamDriverPermittedPeers="log01.intern.voorbeeld.nl"
    queue.type="LinkedList"
    queue.filename="fwd_log01"
    queue.maxdiskspace="500m"
    queue.saveonshutdown="on"
    action.resumeRetryCount="-1"
)
```

Test de syntaxis en herstart `rsyslog` op de client:

```bash change admin
sudo rsyslogd -N1
sudo systemctl restart rsyslog
```

## Controle

1. Controleer op de logserver of poort 6514 luistert:

```bash safe admin
sudo ss -tlnp | grep 6514
```

2. Verstuur vanaf de client een testbericht:

```bash change
logger -t rsyslog-test "TLS-verbinding vanaf $(hostname) werkt"
```

3. Controleer op de logserver of het bestand direct is aangemaakt:

```bash safe admin
sudo ls -la /var/log/remote/
sudo tail -n 5 /var/log/remote/*/rsyslog-test.log
```

## Veelgemaakte fouten

- **`rsyslog-gnutls` niet geïnstalleerd**: `rsyslog` logt `could not load module 'lmnsd_gtls'` en start geen TLS-listener.
- **PermittedPeer-mismatch**: als de hostname niet overeenkomt met de CN/SAN in het certificaat, weigert GnuTLS de handshake (controleer `journalctl -u rsyslog`).
- **Bestandsrechten op Ubuntu**: `rsyslog` dropt privileges naar gebruiker `syslog`; als de `.key` of `/var/log/remote` alleen voor `root` toegankelijk is, faalt TLS of het wegschrijven.
---
id: lnx12-cockpit-webconsole-linux-beheer
title: Linux-servers beheren en monitoren via de Cockpit webconsole
category: linux
subcategory: Beheer & Monitoring
description: De Cockpit webconsole installeren, beveiligen met een eigen TLS-certificaat, uitbreiden met beheermodules en gebruiken voor centraal serverbeheer.
kind: procedure
platform: Linux (RHEL/Rocky/Debian/Ubuntu)
difficulty: beginner
tech: [Linux, Cockpit, systemd, TLS]
tags: [cockpit, webconsole, monitoring, beheer, systemd, tls]
wp: [B1-K1-W2, B1-K2-W1]
related: [lnx12-rsyslog-centrale-logserver-tls, lnx12-chrony-ntp-tijdsynchronisatie-beheer, lnx12-sssd-realmd-ad-domein-koppeling]
status: unverified
errorcodes: []
---

## Wat is Cockpit?

**Cockpit** is een lichtgewicht, interactieve webconsole voor Linux-servers op **TCP-poort 9090**. Cockpit werkt via **socket-activatie** (`cockpit.socket`): zolang niemand is ingelogd, verbruikt Cockpit geen geheugen of CPU. Zodra een beheerder inlogt (met normale PAM/Linux- of AD/FreeIPA-inloggegevens), praat Cockpit rechtstreeks met `systemd`, `journald`, `NetworkManager` en opslaglagen zonder eigen schaduwconfiguratie.

## Stap 1: Cockpit en modules installeren

### Op RHEL / Rocky Linux / AlmaLinux

```bash change admin
sudo dnf install -y cockpit cockpit-storaged cockpit-networkmanager cockpit-pcp
```

### Op Debian / Ubuntu

```bash change admin
sudo apt update
sudo apt install -y cockpit cockpit-storaged cockpit-networkmanager cockpit-pcp
```

Optioneel kun je extra modules installeren afhankelijk van de serverrol:
- `cockpit-podman` voor containerbeheer met Podman.
- `cockpit-machines` voor KVM/libvirt virtuele machines.

## Stap 2: Socket inschakelen en firewall configureren

Activeer de systemd-socket (niet direct `cockpit.service`):

```bash change admin
sudo systemctl enable --now cockpit.socket
```

Open poort 9090 bij voorkeur alleen voor het beheernetwerk:

```bash change admin
# RHEL / Rocky (firewalld)
sudo firewall-cmd --permanent --add-service=cockpit
sudo firewall-cmd --reload

# Debian / Ubuntu (ufw, beperkt tot beheersubnet)
sudo ufw allow from 10.20.99.0/24 to any port 9090 proto tcp
```

> [!WAARSCHUWING] Stel poort 9090 nooit open voor het publieke internet. Beperk toegang altijd tot een beheer-VLAN, VPN of SSH-tunnel.

## Stap 3: Eigen TLS-certificaat installeren

Standaard genereert Cockpit een self-signed certificaat. Om browserwaarschuwingen te voorkomen plaats je een certificaat van je eigen CA in `/etc/cockpit/ws-certs.d/`. Cockpit kiest alfabetisch het laatste `.cert`-bestand in deze map.

Combineer het servercertificaat en de intermediate CA-keten in één `.cert`-bestand en plaats de privésleutel in het bijbehorende `.key`-bestand:

```bash change admin
sudo cp server-fullchain.pem /etc/cockpit/ws-certs.d/50-server.cert
sudo cp server.key /etc/cockpit/ws-certs.d/50-server.key
sudo chown root:cockpit-ws /etc/cockpit/ws-certs.d/50-server.cert /etc/cockpit/ws-certs.d/50-server.key
sudo chmod 640 /etc/cockpit/ws-certs.d/50-server.key
```

Controleer welk certificaat Cockpit gebruikt en herstart de webservice:

```bash safe admin
sudo remotectl certificate
```

```bash change admin
sudo systemctl restart cockpit.socket
```

## Stap 4: Toegang en multi-host beheer

1. **Inloggen**: open `https://<server-fqdn>:9090` in een browser en log in met een gebruiker die `sudo`-rechten heeft. Klik bovenin op **Turn on administrative access** om wijzigingen te mogen uitvoeren.
2. **Gebruikers blokkeren**: root-login via Cockpit is op moderne distributies standaard geblokkeerd via `/etc/cockpit/disallowed-users`. Voeg daar eventueel extra accounts aan toe.
3. **Meerdere servers vanuit één Cockpit beheren**: klik linksboven op de huidige hostnaam en kies **Add new host**. Cockpit gebruikt SSH naar de doelserver (waar `cockpit-bridge` geïnstalleerd moet zijn).

## Controle

1. Controleer dat `cockpit.socket` luistert op poort 9090:

```bash safe admin
sudo systemctl status cockpit.socket --no-pager
sudo ss -tlnp | grep 9090
```

2. Verifieer in de browser dat:
   - Het juiste TLS-certificaat zonder waarschuwing wordt getoond.
   - Systeemoverzicht, Services, Logs (`journalctl`) en Terminal werken.
   - Met `cockpit-pcp` ook historische CPU-, geheugen- en schijfstatistieken zichtbaar zijn.

## Veelgemaakte fouten

- **Inloggen als `root` lukt niet**: controleer `/etc/cockpit/disallowed-users`. Het is veiliger om met een normale beheerder in te loggen en via `sudo` te escaleren.
- **Certificaat wordt niet geladen**: de bestandsnaam in `/etc/cockpit/ws-certs.d/` moet eindigen op `.cert` (met bijbehorende `.key`) en alfabetisch ná `0-self-signed.cert` komen; bovendien moet de groep `cockpit-ws` leesrechten hebben op de `.key`.
- **Geen historische grafieken zichtbaar**: installeer `cockpit-pcp` en schakel `pmlogger` in (`sudo systemctl enable --now pmlogger`).
