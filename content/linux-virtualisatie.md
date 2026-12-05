---
id: linux-bash-navigatie-bestanden
title: Bash: navigeren en bestanden beheren (ls, cd, cp, mv, rm)
category: linux
subcategory: Bash basis
description: Door het bestandssysteem navigeren en bestanden en mappen bekijken, kopieren, verplaatsen en verwijderen met de basiscommando's van Bash.
kind: command
platform: Ubuntu Server 22.04/24.04 LTS
version: Ubuntu Server 22.04 LTS en 24.04 LTS; GNU coreutils, gedrag per release vrijwel gelijk
difficulty: beginner
tech: [Linux, Bash, coreutils]
tags: [ls, cd, pwd, cp, mv, rm, mkdir, rmdir, map, folder, directory, bestand, file, kopieren, copy, verplaatsen, move, hernoemen, rename, verwijderen, delete, navigeren, terminal, shell]
wp: [B1-K1-W3, B1-K2-W2]
related: [linux-zoeken-find-grep, linux-permissies-chmod-chown, linux-schijfbeheer-lsblk-df-du]
rights: Geen verhoogde rechten nodig in je eigen home-map; sudo voor systeemmappen
status: official
errorcodes: [Permission denied, No such file or directory, Is a directory]
source: ls(1) coreutils | https://manpages.debian.org/bookworm/coreutils/ls.1.en.html | official | Debian 12 man-pagina's
source: cp(1) coreutils | https://manpages.debian.org/bookworm/coreutils/cp.1.en.html | official | Debian 12 man-pagina's
source: rm(1) coreutils | https://manpages.debian.org/bookworm/coreutils/rm.1.en.html | official | Debian 12 man-pagina's
---

## Doel

Je bewegt je op een Ubuntu Server alleen via de opdrachtregel. Met een handvol commando's kijk je waar je bent, wat er staat en hoe je bestanden verplaatst of opruimt.

## Wanneer gebruik je dit?

- Je logt in via SSH en wilt weten in welke map je zit.
- Je moet een configuratiebestand veiligstellen voordat je het aanpast.
- Je ruimt oude bestanden op of organiseert een projectmap.

## Commando's

Kijken en navigeren (alleen lezen):

```bash safe
pwd
ls -lah
ls -lah /etc/ssh
cd /var/log
cd ~
cd -
```

Aanmaken, kopieren en verplaatsen (wijzigt iets):

```bash change
mkdir -p ~/projecten/website
cp -a /etc/ssh/sshd_config ~/sshd_config.bak
cp -r ~/projecten/website ~/projecten/website-kopie
mv ~/sshd_config.bak ~/projecten/sshd_config.2025-01-15
mv oud.txt nieuw.txt
```

Verwijderen (destructief, geen prullenbak):

```bash danger
rm ~/projecten/oud.txt
rm -i ~/projecten/*.tmp
rm -r ~/projecten/website-kopie
rmdir ~/projecten/lege-map
```

## Parameters

| Optie | Betekenis |
|---|---|
| `ls -l` | Lange weergave met rechten, eigenaar, grootte en datum |
| `ls -a` | Toon ook verborgen bestanden (beginnen met een punt) |
| `ls -h` | Groottes leesbaar (K, M, G), samen met `-l` |
| `cd -` | Terug naar de vorige map |
| `cp -a` | Kopieer inclusief rechten, eigenaar en tijdstempels |
| `cp -r` | Kopieer mappen recursief |
| `mv` | Verplaatst of hernoemt; overschrijft zonder vragen tenzij je `-i` gebruikt |
| `rm -i` | Vraag bevestiging per bestand |
| `rm -r` | Verwijder een map met inhoud |

## Voorbeeld

Je wilt `sshd_config` aanpassen en eerst een kopie met datum maken.

```bash change
cp -a /etc/ssh/sshd_config ~/sshd_config.2025-01-15
ls -l ~/sshd_config.2025-01-15
```

## Verwachte uitvoer

```text output
-rw-r--r-- 1 jan jan 3265 Jan 15 09:12 /home/jan/sshd_config.2025-01-15
```

## Veelvoorkomende fouten

- `No such file or directory`: pad verkeerd getypt of hoofdletterverschil; Linux is hoofdlettergevoelig. Gebruik Tab voor aanvulling.
- `Permission denied`: je hebt geen rechten op die map of dat bestand. Controleer met `ls -l` of gebruik `sudo` als het systeembestanden zijn.
- `cp: -r not specified; omitting directory`: je kopieert een map zonder `-r` of `-a`.
- `rm: cannot remove ...: Is a directory`: gebruik `rmdir` voor een lege map of `rm -r` voor een gevulde map.

## Controle achteraf

Controleer met `ls -l` of het bestand op de nieuwe plek staat en bij `cp` ook nog op de oude plek.

## Waarschuwingen

> [!WAARSCHUWING] `rm` verwijdert direct en definitief; er is geen prullenbak. Gebruik nooit `rm -rf` met een variabele of jokerteken zonder eerst met `ls` te controleren wat er geraakt wordt. Oefen in een testmap, bijvoorbeeld `~/oefening`.

> [!TIP] Met `ls` en dezelfde jokertekens als bij `rm` zie je vooraf precies welke bestanden geraakt worden.

---
id: linux-zoeken-find-grep
title: Bestanden en tekst zoeken met find en grep
category: linux
subcategory: Bash basis
description: Bestanden vinden op naam, datum of grootte met find en tekst in bestanden en logs opsporen met grep.
kind: command
platform: Ubuntu Server 22.04/24.04 LTS
version: Ubuntu Server 22.04 LTS en 24.04 LTS; GNU findutils en GNU grep
difficulty: beginner
tech: [Linux, Bash, find, grep]
tags: [find, grep, zoeken, search, bestand zoeken, tekst zoeken, log doorzoeken, regex, mtime, size, filter, egrep, recursief]
wp: [B1-K1-W1, B1-K2-W2]
related: [linux-bash-navigatie-bestanden, linux-troubleshooting-logs, linux-schijfbeheer-lsblk-df-du]
rights: Geen verhoogde rechten nodig; voor systeemmappen en logs is sudo nodig
status: official
errorcodes: [Permission denied, No such file or directory]
source: find(1) findutils | https://manpages.debian.org/bookworm/findutils/find.1.en.html | official | Debian 12 man-pagina's
source: grep(1) | https://manpages.debian.org/bookworm/grep/grep.1.en.html | official | Debian 12 man-pagina's
---

## Doel

`find` zoekt bestanden op eigenschappen (naam, type, leeftijd, grootte). `grep` zoekt tekst in de inhoud van bestanden of in de uitvoer van een ander commando.

## Wanneer gebruik je dit?

- Je weet niet waar een configuratiebestand staat.
- Je zoekt in een log naar een foutmelding of IP-adres.
- Je wilt weten welke grote of oude bestanden ruimte innemen.

## Commando's

Alleen lezen:

```bash safe
find /etc -type f -name "*.conf"
find /var/log -type f -name "*.log" -mtime -1
find /home -type f -size +100M
grep -n "Port" /etc/ssh/sshd_config
grep -rin "failed" /var/log/auth.log
grep -rl --include="*.conf" "listen" /etc/nginx
journalctl -u ssh --no-pager | grep -i "invalid user"
grep -c "error" /var/log/syslog
```

Wijzigend (voer eerst de zoekopdracht zonder actie uit):

```bash danger
find /tmp -type f -name "*.tmp" -mtime +7 -print
find /tmp -type f -name "*.tmp" -mtime +7 -delete
```

## Parameters

| Optie | Betekenis |
|---|---|
| `find -type f` / `-type d` | Alleen bestanden of alleen mappen |
| `find -name` | Naam, hoofdlettergevoelig; `-iname` negeert hoofdletters |
| `find -mtime -1` | Gewijzigd in de laatste 24 uur; `+7` is ouder dan 7 dagen |
| `find -size +100M` | Groter dan 100 MiB |
| `find -delete` | Verwijdert gevonden items, direct |
| `grep -i` | Hoofdletterongevoelig |
| `grep -r` | Recursief door een map |
| `grep -n` | Toon regelnummers |
| `grep -v` | Keer om: toon regels die niet matchen |
| `grep -l` | Toon alleen bestandsnamen |
| `grep -c` | Toon alleen het aantal matchende regels |
| `grep -E` | Uitgebreide reguliere expressies, met alternatieven in één patroon |
| `grep -C 3` | Toon 3 regels context rondom elke match |

## Voorbeeld

Welke instelling bepaalt de SSH-poort, en staat die niet uitgecommentarieerd?

```bash safe
grep -n "^Port\|^#Port" /etc/ssh/sshd_config
```

## Verwachte uitvoer

```text output
15:#Port 22
```

Het teken `#` betekent dat de regel in commentaar staat; de standaardwaarde 22 geldt.

## Veelvoorkomende fouten

- `Permission denied` bij `find /` of `grep -r /var/log`: voeg `sudo` toe of verberg de ruis met `2>/dev/null`.
- `find` zonder aanhalingstekens rond `*.log`: de shell vult het patroon zelf in en je krijgt `paths must precede expression`. Zet het patroon tussen aanhalingstekens.
- `grep` geeft niets terug: controleer hoofdletters (`-i`) en of je in het juiste bestand zoekt.

## Controle achteraf

Voer bij een `-delete` altijd eerst dezelfde opdracht met `-print` uit en vergelijk de lijst.

## Waarschuwingen

> [!WAARSCHUWING] `find ... -delete` en `-exec rm` verwijderen zonder bevestiging. Test op een oefenmap en controleer het pad en de filters.

> [!TIP] Combineer `grep` met een pipe, bijvoorbeeld `dmesg | grep -i error`, om uitvoer van andere commando's te filteren.

---
id: linux-permissies-chmod-chown
title: Bestandsrechten instellen met chmod en chown
category: linux
subcategory: Rechten
description: Linux-bestandsrechten lezen en wijzigen met ls -l, chmod en chown, inclusief octale en symbolische notatie.
kind: command
platform: Ubuntu Server 22.04/24.04 LTS
version: Ubuntu Server 22.04 LTS en 24.04 LTS; GNU coreutils
difficulty: beginner
tech: [Linux, Bash, chmod, chown]
tags: [chmod, chown, chgrp, permissions, rechten, permissies, eigenaar, owner, groep, group, rwx, octaal, 755, 644, umask, toegang geweigerd, uitvoerbaar, executable]
wp: [B1-K1-W3, P2-K2-W1]
related: [linux-gebruikers-groepen-sudo, linux-bash-navigatie-bestanden, linux-webserver-apache-nginx, ntfs-rechten-icacls]
rights: Eigen bestanden wijzigen kan als gewone gebruiker; chown naar een andere eigenaar vereist sudo
status: official
errorcodes: [Permission denied, Operation not permitted]
source: chmod(1) coreutils | https://manpages.debian.org/bookworm/coreutils/chmod.1.en.html | official | Debian 12 man-pagina's
source: chown(1) coreutils | https://manpages.debian.org/bookworm/coreutils/chown.1.en.html | official | Debian 12 man-pagina's
---

## Doel

Elk bestand heeft een eigenaar, een groep en drie rechtensets (eigenaar, groep, anderen) met lees (r), schrijf (w) en uitvoer (x). Met `chmod` pas je de rechten aan, met `chown` de eigenaar en groep.

## Wanneer gebruik je dit?

- Een script geeft `Permission denied` bij starten: het mist het uitvoerbit.
- Een webserver mag een map niet lezen.
- Je wilt een bestand met wachtwoorden afschermen.

## Commando's

Rechten bekijken:

```bash safe
ls -l /etc/ssh/sshd_config
ls -ld /var/www/html
stat -c '%a %U:%G %n' /etc/passwd /etc/shadow
umask
```

Rechten wijzigen:

```bash change
chmod 644 notities.txt
chmod 755 backup.sh
chmod u+x backup.sh
chmod go-rwx geheim.txt
sudo chown jan:www-data /var/www/html/index.html
sudo chown -R www-data:www-data /var/www/html
```

## Parameters

| Octaal | Symbolisch | Gebruik |
|---|---|---|
| 600 | `rw-------` | Privebestand, bijvoorbeeld een privesleutel |
| 644 | `rw-r--r--` | Gewoon bestand, leesbaar voor iedereen |
| 700 | `rwx------` | Privemap of script |
| 755 | `rwxr-xr-x` | Map of programma dat iedereen mag uitvoeren |

Waarden: r = 4, w = 2, x = 1. Optelsom per groep: eigenaar, groep, anderen. Symbolisch: `u` eigenaar, `g` groep, `o` anderen, `a` allen; `+` voegt toe, `-` haalt weg, `=` zet exact.

## Voorbeeld

Een script `backup.sh` moet door de eigenaar uit te voeren zijn en door niemand anders te wijzigen.

```bash change
chmod 750 backup.sh
ls -l backup.sh
```

## Verwachte uitvoer

```text output
-rwxr-x--- 1 jan beheer 214 Jan 15 09:30 backup.sh
```

## Veelvoorkomende fouten

- `Operation not permitted`: je bent niet de eigenaar. Gebruik `sudo`, of laat de eigenaar de rechten wijzigen.
- Webserver geeft `403 Forbidden`: ook elke bovenliggende map heeft het `x`-recht nodig voor de gebruiker van de webserver.
- Een map zonder `x` kun je niet openen met `cd`, ook al heeft hij `r`.

## Controle achteraf

Voer `ls -l` of `stat -c '%a %U:%G %n'` uit op het bestand en test daarna met de gebruiker die toegang nodig heeft.

## Waarschuwingen

> [!WAARSCHUWING] Gebruik nooit `chmod 777` als oplossing: iedereen mag dan schrijven. Een recursieve `chown -R` of `chmod -R` op een verkeerd pad (bijvoorbeeld `/` of `/etc`) kan het systeem onbruikbaar maken. Controleer het pad twee keer en oefen op een testmap.

---
id: linux-gebruikers-groepen-sudo
title: Gebruikers, groepen en sudo beheren
category: linux
subcategory: Gebruikersbeheer
description: Gebruikers aanmaken, wachtwoord instellen, aan groepen toevoegen en sudo-rechten veilig toekennen met useradd, usermod, passwd en visudo.
kind: procedure
platform: Ubuntu Server 22.04/24.04 LTS
version: Ubuntu Server 22.04 LTS en 24.04 LTS; groep sudo geeft standaard beheerrechten
difficulty: gemiddeld
tech: [Linux, Bash, sudo, useradd]
tags: [useradd, adduser, usermod, userdel, passwd, groupadd, groups, id, sudo, visudo, sudoers, gebruiker aanmaken, user, account, groep, group, beheerder, root, wachtwoord]
wp: [B1-K1-W3, B1-K2-W2, P2-K2-W1]
related: [linux-permissies-chmod-chown, linux-ssh-sleutels, linux-troubleshooting-logs]
rights: Root of sudo
status: official
errorcodes: [user already exists, is not in the sudoers file, parse error in /etc/sudoers]
source: useradd(8) | https://manpages.debian.org/bookworm/passwd/useradd.8.en.html | official | Debian 12 man-pagina's
source: usermod(8) | https://manpages.debian.org/bookworm/passwd/usermod.8.en.html | official | Debian 12 man-pagina's
source: sudoers(5) | https://manpages.debian.org/bookworm/sudo/sudoers.5.en.html | official | Debian 12 man-pagina's
---

## Doel

Een nieuwe beheerder of servicegebruiker aanmaken met precies de rechten die nodig zijn, en sudo-rechten veilig toekennen.

## Wanneer gebruik je dit?

- Een nieuwe collega krijgt toegang tot de server.
- Je wilt niet als root werken, maar sudo gebruiken.
- Een gebruiker moet beperkt één commando met verhoogde rechten mogen uitvoeren.

## Procedure

1. Controleer of de gebruiker al bestaat.
2. Maak de gebruiker aan met home-map en shell.
3. Stel een wachtwoord in.
4. Voeg de gebruiker toe aan de groep `sudo` als beheerrechten nodig zijn.
5. Controleer groepslidmaatschap en test sudo.

```bash safe
getent passwd sanne
id sanne
groups sanne
```

```bash change admin
sudo useradd -m -s /bin/bash -c "Sanne de Vries" sanne
sudo passwd sanne
sudo usermod -aG sudo sanne
sudo passwd -l oudgebruiker
```

Beperkte sudo-rechten via een apart bestand (altijd met `visudo`, nooit met een gewone editor):

```bash change admin
sudo visudo -f /etc/sudoers.d/90-webbeheer
```

Inhoud van het bestand:

```text
sanne ALL=(root) /usr/bin/systemctl restart nginx, /usr/bin/systemctl status nginx
```

Verwijderen (destructief):

```bash danger admin
sudo userdel sanne
sudo userdel -r sanne
```

## Parameters

| Optie | Betekenis |
|---|---|
| `useradd -m` | Maak een home-map aan |
| `useradd -s` | Login-shell instellen |
| `useradd -c` | Commentaar, meestal de volledige naam |
| `usermod -aG sudo` | Voeg toe aan groep `sudo`; zonder `-a` worden andere groepen vervangen |
| `passwd -l` | Vergrendel het wachtwoord van een account |
| `userdel -r` | Verwijder ook de home-map en mailspool |

## Voorbeeld

Sanne moet beheerder worden en daarna controleren dat sudo werkt.

```bash change admin
sudo useradd -m -s /bin/bash sanne
sudo passwd sanne
sudo usermod -aG sudo sanne
id sanne
```

## Verwachte uitvoer

```text output
uid=1002(sanne) gid=1002(sanne) groups=1002(sanne),27(sudo)
```

Sanne moet opnieuw inloggen voordat het nieuwe groepslidmaatschap actief is. Daarna toont `sudo whoami` de uitvoer `root`.

## Veelvoorkomende fouten

- `sanne is not in the sudoers file`: de gebruiker zit niet in de groep `sudo`, of is nog niet opnieuw ingelogd.
- `usermod -G sudo sanne` zonder `-a` haalt Sanne uit al haar andere groepen. Gebruik `-aG`.
- `parse error in /etc/sudoers`: een syntaxfout. Daarom altijd `visudo`; die controleert het bestand voor het opslaat.
- Op Ubuntu bestaat ook de vriendelijkere wrapper `adduser`, die interactief vraagt om wachtwoord en naam. `useradd` is het laagniveau-commando.

## Controle achteraf

Gebruik `id sanne`, `getent passwd sanne` en laat de gebruiker `sudo -l` uitvoeren om de toegekende rechten te zien.

## Waarschuwingen

> [!WAARSCHUWING] Een fout in `/etc/sudoers` kan sudo onbruikbaar maken. Houd een tweede rootsessie of console open tijdens het bewerken en gebruik uitsluitend `visudo`. Geef `NOPASSWD` alleen voor specifieke commando's met volledig pad en liever nooit voor `ALL`.

> [!TIP] Oefen eerst op een testgebruiker in een VM voordat je op een productieserver gebruikers verwijdert.

---
id: linux-apt-pakketbeheer
title: Software beheren met apt
category: linux
subcategory: Pakketbeheer
description: Pakketten zoeken, installeren, bijwerken en verwijderen met apt op Ubuntu Server, inclusief veelvoorkomende foutmeldingen.
kind: command
platform: Ubuntu Server 22.04/24.04 LTS
version: Ubuntu Server 22.04 LTS en 24.04 LTS; apt 2.4 en nieuwer
difficulty: beginner
tech: [Linux, apt, dpkg]
tags: [apt, apt-get, dpkg, update, upgrade, install, remove, purge, autoremove, pakket, package, software installeren, repository, ppa, bijwerken, patch, hold, unattended-upgrades]
wp: [B1-K3-W1, B1-K3-W2, B1-K2-W2]
related: [linux-webserver-apache-nginx, linux-troubleshooting-logs, linux-systemctl-journalctl, patchmanagement-procedure]
rights: Root of sudo voor wijzigen; zoeken en tonen kan zonder
status: official
errorcodes: [E: Unable to locate package, E: Could not get lock, Temporary failure resolving]
source: apt(8) | https://manpages.debian.org/bookworm/apt/apt.8.en.html | official | Debian 12 man-pagina's
source: Ubuntu Server documentatie | https://ubuntu.com/server/docs | official | Ubuntu 22.04/24.04, niet live gecontroleerd (2026-12)
---

## Doel

`apt` is de pakketbeheerder van Ubuntu en Debian. Je installeert, werkt bij en verwijdert software en haalt afhankelijkheden automatisch binnen.

## Wanneer gebruik je dit?

- Je installeert een dienst zoals nginx, ufw of curl.
- Je past beveiligingsupdates toe.
- Je zoekt uit welke versie van een pakket geinstalleerd is.

## Commando's

Alleen lezen:

```bash safe
apt search nginx
apt show nginx
apt policy nginx
apt list --installed | grep -i openssh
apt list --upgradable
dpkg -l | grep nginx
```

Wijzigend:

```bash change admin
sudo apt update
sudo apt upgrade
sudo apt install nginx
sudo apt install --only-upgrade openssh-server
sudo apt remove nginx
sudo apt purge nginx
sudo apt autoremove
sudo apt-mark hold linux-image-generic
```

## Parameters

| Commando | Betekenis |
|---|---|
| `apt update` | Ververs alleen de pakketlijsten; installeert niets |
| `apt upgrade` | Installeer nieuwe versies van geinstalleerde pakketten, zonder pakketten te verwijderen |
| `apt full-upgrade` | Zoals upgrade, maar mag pakketten verwijderen als afhankelijkheden dat vereisen |
| `apt remove` | Verwijder het pakket, laat configuratie staan |
| `apt purge` | Verwijder het pakket en de configuratiebestanden |
| `apt autoremove` | Verwijder automatisch geinstalleerde afhankelijkheden die niet meer nodig zijn |
| `apt-mark hold` | Houd een pakket op de huidige versie |

## Voorbeeld

Eerst lijsten verversen, dan installeren, dan versie controleren.

```bash change admin
sudo apt update
sudo apt install curl
apt policy curl
```

## Verwachte uitvoer

```text output
curl:
  Installed: (versie)
  Candidate: (versie)
  Version table:
```

De exacte versienummers verschillen per Ubuntu-release.

## Veelvoorkomende fouten

- `E: Unable to locate package ...`: voer eerst `sudo apt update` uit, controleer de spelling en of het juiste repository-component (main, universe) actief is.
- `E: Could not get lock /var/lib/dpkg/lock-frontend`: een ander apt-proces (bijvoorbeeld automatische updates) draait. Wacht af; verwijder lockbestanden niet handmatig.
- `Temporary failure resolving 'archive.ubuntu.com'`: DNS of netwerk werkt niet. Zie het troubleshootingartikel.
- `apt` zonder `sudo` geeft `Permission denied`.

## Controle achteraf

Controleer met `apt policy <pakket>` of `dpkg -l <pakket>` dat het pakket geinstalleerd is, en met `systemctl status` of de bijbehorende dienst draait.

## Waarschuwingen

> [!WAARSCHUWING] Gebruik `-y` pas als je zeker weet wat er geinstalleerd of verwijderd wordt; lees eerst het overzicht. `purge` verwijdert ook configuratie; maak een kopie van wat je wilt bewaren. Voer grote upgrades eerst uit op een testmachine of na een snapshot.

> [!INFO] `apt` is bedoeld voor interactief gebruik. In scripts wordt vaak `apt-get` gebruikt, omdat de uitvoer daarvan stabieler is.

---
id: linux-systemctl-journalctl
title: Diensten beheren met systemctl en logs lezen met journalctl
category: linux
subcategory: Systemd
description: Services starten, stoppen, activeren bij opstarten en hun status en logboek bekijken met systemctl en journalctl.
kind: command
platform: Ubuntu Server 22.04/24.04 LTS
version: Ubuntu Server 22.04 LTS en 24.04 LTS; systemd
difficulty: gemiddeld
tech: [Linux, systemd, systemctl, journalctl]
tags: [systemctl, journalctl, systemd, service, dienst, daemon, start, stop, restart, reload, enable, disable, status, failed, logs, log, journal, boot, unit, mask]
wp: [B1-K2-W2, B1-K3-W2, B1-K1-W1]
related: [linux-troubleshooting-logs, linux-webserver-apache-nginx, linux-processen-ps-top-kill]
rights: Status en logs lezen kan vaak zonder rechten; starten, stoppen en enable vereisen sudo
status: official
errorcodes: [Failed to start, Unit not found, Job for service failed, code=exited]
source: systemctl(1) | https://www.freedesktop.org/software/systemd/man/latest/systemctl.html | official | latest
source: journalctl(1) | https://www.freedesktop.org/software/systemd/man/latest/journalctl.html | official | latest
---

## Doel

Op Ubuntu worden diensten (services) beheerd door systemd. Met `systemctl` bepaal je of een dienst draait en of hij bij het opstarten start; met `journalctl` lees je zijn logboek.

## Wanneer gebruik je dit?

- Een dienst reageert niet en je wilt zijn toestand weten.
- Na configuratiewijziging moet de dienst herladen worden.
- Een dienst start niet en je zoekt de foutmelding.

## Commando's

Alleen lezen:

```bash safe
systemctl status nginx
systemctl is-active nginx
systemctl is-enabled nginx
systemctl --failed
systemctl list-units --type=service --state=running
journalctl -u nginx -n 50 --no-pager
journalctl -u nginx --since "1 hour ago"
journalctl -p err -b
journalctl -k -n 30
journalctl -u nginx -f
```

Wijzigend:

```bash change admin
sudo systemctl start nginx
sudo systemctl stop nginx
sudo systemctl restart nginx
sudo systemctl reload nginx
sudo systemctl enable --now nginx
sudo systemctl disable nginx
sudo systemctl daemon-reload
```

## Parameters

| Optie | Betekenis |
|---|---|
| `restart` | Stop en start de dienst; verbindingen worden verbroken |
| `reload` | Laad de configuratie opnieuw zonder stop (alleen als de dienst dat ondersteunt) |
| `enable --now` | Start nu en ook bij elke boot |
| `journalctl -u` | Filter op een unit |
| `journalctl -n 50` | Laatste 50 regels |
| `journalctl -f` | Volg live nieuwe regels |
| `journalctl -b` | Alleen sinds de laatste boot |
| `journalctl -p err` | Alleen prioriteit error en hoger |
| `journalctl -k` | Alleen kernelberichten |
| `journalctl --no-pager` | Geen pager, handig voor kopieren |

## Voorbeeld

Na een wijziging in de nginx-configuratie controleer je de dienst en lees je de laatste meldingen.

```bash safe
systemctl status nginx --no-pager
journalctl -u nginx -n 20 --no-pager
```

## Verwachte uitvoer

```text output
● nginx.service - A high performance web server and a reverse proxy server
     Loaded: loaded (/lib/systemd/system/nginx.service; enabled; preset: enabled)
     Active: active (running) since Wed 2025-01-15 09:40:12 UTC; 5min ago
```

Het veld `Active:` toont `active (running)` bij een draaiende dienst en `failed` bij een mislukte start. De exacte tekst van `Loaded:` verschilt per release.

## Veelvoorkomende fouten

- `Unit nginx.service could not be found`: het pakket is niet geinstalleerd of de unitnaam klopt niet. Op Ubuntu heet de SSH-dienst `ssh`, niet `sshd`.
- `Job for nginx.service failed because the control process exited with error code`: kijk met `journalctl -xeu nginx` naar de oorzaak; vaak een syntaxfout in de configuratie of een poort die al bezet is.
- Na het wijzigen van een unitbestand lijkt niets te gebeuren: voer `sudo systemctl daemon-reload` uit.

## Controle achteraf

Controleer met `systemctl is-active` en `systemctl is-enabled` en test de dienst zelf (bijvoorbeeld met `curl` of een client).

## Waarschuwingen

> [!WAARSCHUWING] Stop of herstart nooit de SSH-dienst op een externe server zonder een tweede sessie open te houden; een foutieve configuratie sluit je buiten. Gebruik `reload` waar mogelijk.

> [!TIP] Gebruik `systemctl --failed` direct na het opstarten om mislukte diensten te vinden.

---
id: linux-ssh-sleutels
title: SSH-sleutels aanmaken en installeren (ssh-keygen, ssh-copy-id)
category: linux
subcategory: SSH
description: Een SSH-sleutelpaar genereren, de publieke sleutel op een Ubuntu-server zetten en inloggen zonder wachtwoord.
kind: procedure
platform: Ubuntu Server 22.04/24.04 LTS
version: Ubuntu Server 22.04 LTS en 24.04 LTS; OpenSSH; ook geldig vanaf Windows 10/11 met de ingebouwde OpenSSH-client
difficulty: gemiddeld
tech: [Linux, SSH, OpenSSH, Bash]
tags: [ssh, ssh-keygen, ssh-copy-id, ssh-agent, ssh-add, sleutel, key, publickey, authorized_keys, ed25519, inloggen zonder wachtwoord, passwordless, openssh, sshd_config, remote, op afstand, putty]
wp: [B1-K2-W1, B1-K2-W2, P2-K2-W1]
related: [linux-gebruikers-groepen-sudo, linux-ufw-firewall, linux-netwerk-ip-ss-netplan, linux-troubleshooting-logs, ssh-hardening]
rights: Geen verhoogde rechten nodig voor de client; sudo voor wijzigen van sshd_config
status: official
errorcodes: [Permission denied (publickey), Connection refused, Connection timed out, REMOTE HOST IDENTIFICATION HAS CHANGED]
source: ssh-keygen(1) | https://manpages.debian.org/bookworm/openssh-client/ssh-keygen.1.en.html | official | Debian 12 man-pagina's
source: ssh-copy-id(1) | https://manpages.debian.org/bookworm/openssh-client/ssh-copy-id.1.en.html | official | Debian 12 man-pagina's
source: sshd_config(5) | https://manpages.debian.org/bookworm/openssh-server/sshd_config.5.en.html | official | Debian 12 man-pagina's
---

## Doel

Met een sleutelpaar bewijs je wie je bent zonder wachtwoord over het netwerk te sturen. De privesleutel blijft op jouw computer; de publieke sleutel komt in `~/.ssh/authorized_keys` op de server.

## Wanneer gebruik je dit?

- Je beheert servers en wilt veiliger en sneller inloggen.
- Je wilt wachtwoordlogin uitschakelen.
- Scripts moeten zonder wachtwoordprompt verbinden.

## Procedure

1. Controleer dat de server bereikbaar is op poort 22.
2. Genereer op je client een sleutelpaar, bij voorkeur met een wachtwoordzin.
3. Kopieer de publieke sleutel naar de server.
4. Test de login met de sleutel.
5. Pas daarna eventueel wachtwoordlogin aan en test dat in een tweede sessie.

```bash change
ssh-keygen -t ed25519 -C "jan@laptop-2025"
ssh-copy-id -i ~/.ssh/id_ed25519.pub jan@192.168.1.50
ssh jan@192.168.1.50
```

Sleutel in een agent laden:

```bash change
eval "$(ssh-agent -s)"
ssh-add ~/.ssh/id_ed25519
```

Configuratie vereenvoudigen; plaats dit blok in `~/.ssh/config`, daarna volstaat `ssh ubuntu-web`:

```ini
Host ubuntu-web
    HostName 192.168.1.50
    User jan
    IdentityFile ~/.ssh/id_ed25519
```

Alleen na een geslaagde sleutellogin op de server: controleer de serverconfiguratie en laad die opnieuw (wijzigt de beveiliging als je er iets aan veranderd hebt):

```bash change admin
sudo sshd -t
sudo grep -n "PasswordAuthentication" /etc/ssh/sshd_config
sudo systemctl reload ssh
```

## Parameters

| Optie | Betekenis |
|---|---|
| `ssh-keygen -t ed25519` | Sleuteltype Ed25519 |
| `-C` | Commentaar in de publieke sleutel, bijvoorbeeld gebruiker en apparaat |
| `-f` | Eigen bestandsnaam voor de sleutel |
| `ssh-copy-id -i` | Welke publieke sleutel gekopieerd wordt |
| `ssh -v` | Uitgebreide uitvoer voor foutopsporing (tot `-vvv`) |
| `sshd -t` | Test de serverconfiguratie op syntaxfouten |

## Voorbeeld

Verbinden met 192.168.1.50 als `jan` nadat de sleutel is gekopieerd.

## Verwachte uitvoer

```text output
Number of key(s) added: 1

Now try logging into the machine, with:   "ssh 'jan@192.168.1.50'"
and check to make sure that only the key(s) you wanted were added.
```

Daarna logt `ssh jan@192.168.1.50` in zonder wachtwoord (of vraagt alleen de wachtwoordzin van de sleutel).

## Veelvoorkomende fouten

- `Permission denied (publickey)`: de publieke sleutel staat niet in `authorized_keys`, of de rechten kloppen niet. Op de server hoort `~/.ssh` rechten 700 te hebben en `authorized_keys` rechten 600 en eigendom van de gebruiker. Gebruik `ssh -v` om te zien welke sleutel geprobeerd wordt.
- `Connection refused`: de SSH-server draait niet of luistert op een andere poort. Controleer met `systemctl status ssh` en `ss -tlnp`.
- `Connection timed out`: een firewall of verkeerd IP-adres. Controleer `ufw status`.
- `WARNING: REMOTE HOST IDENTIFICATION HAS CHANGED!`: de hostsleutel wijkt af, bijvoorbeeld na herinstallatie. Controleer of dat verwacht is voordat je de oude regel uit `~/.ssh/known_hosts` verwijdert.
- `ssh-copy-id` vraagt het wachtwoord: dat is normaal, de eerste keer logt het nog met wachtwoord in.

## Controle achteraf

Open een nieuwe sessie met de sleutel voordat je de eerste sessie sluit. Controleer de gebruikte methode met `ssh -v jan@192.168.1.50` en zoek op `Authenticated`.

## Waarschuwingen

> [!WAARSCHUWING] Deel nooit je privesleutel (bestand zonder `.pub`) en bewaar hem niet in mappen die gesynchroniseerd of gedeeld worden. Schakel wachtwoordlogin pas uit nadat sleutellogin bewezen werkt en je een tweede sessie open hebt; anders sluit je jezelf buiten.

> [!VERIFIEER] Op nieuwere Ubuntu-releases kan SSH via socketactivatie starten (`ssh.socket`). Controleer bij het wijzigen van de poort in de documentatie van jouw release of ook de socket aangepast moet worden.

---
id: linux-netwerk-ip-ss-netplan
title: Netwerk bekijken en instellen met ip, ss en netplan
category: linux
subcategory: Netwerk
description: IP-adres, route en luisterende poorten controleren met ip en ss, en een vast IP-adres instellen met een netplan-bestand.
kind: procedure
platform: Ubuntu Server 22.04/24.04 LTS
version: Ubuntu Server 22.04 LTS en 24.04 LTS; netplan met systemd-networkd of NetworkManager als renderer
difficulty: gemiddeld
tech: [Linux, netplan, iproute2, DNS, TCP/IP]
tags: [ip a, ip addr, ip r, ip route, ss, netstat, netplan, ip-adres, static ip, vast ip-adres, gateway, dns, poort, luisteren, listening, interface, ens33, nic, yaml, resolvectl, dhcp]
wp: [B1-K2-W1, B1-K2-W2, B1-K1-W1]
related: [linux-ufw-firewall, linux-troubleshooting-logs, linux-ssh-sleutels, linux-webserver-apache-nginx, arp-route-ip-neigh, netstat-ss, ip-adresplan-sjabloon]
rights: Lezen zonder rechten; netplan-bestand wijzigen en toepassen vereist sudo
status: official
errorcodes: [Network is unreachable, Temporary failure in name resolution, Permissions for netplan are too open]
source: ip(8) | https://man7.org/linux/man-pages/man8/ip.8.html | official | man7.org
source: ss(8) | https://man7.org/linux/man-pages/man8/ss.8.html | official | man7.org
source: Netplan documentatie | https://netplan.readthedocs.io/en/stable/ | official | stable
---

## Doel

Weten welk IP-adres, welke gateway en welke DNS-server een server gebruikt, en welke poorten openstaan. Daarna een vast IP-adres configureren met netplan.

## Wanneer gebruik je dit?

- Een server is niet bereikbaar en je wilt zijn netwerkinstellingen zien.
- Je wilt controleren of een dienst naar een poort luistert.
- Een server moet een vast adres krijgen in plaats van DHCP.

## Procedure

Diagnose (alleen lezen):

```bash safe
ip a
ip -br a
ip -br link
ip r
ip neigh
ss -tuln
sudo ss -tulpn
resolvectl status
ping -c 4 192.168.1.1
ping -c 4 ubuntu.com
```

Vast IP-adres instellen:

1. Zoek de interfacenaam met `ip -br link` (bijvoorbeeld `ens33` of `enp0s3`).
2. Bekijk de bestaande bestanden in `/etc/netplan/`.
3. Maak een kopie en pas het bestand aan.
4. Test met `netplan try`; bevestig binnen de timeout.
5. Controleer het resultaat.

```bash change admin
ls /etc/netplan/
sudo cp /etc/netplan/00-installer-config.yaml /root/netplan-backup.yaml
sudo nano /etc/netplan/00-installer-config.yaml
sudo netplan try
sudo netplan apply
```

Voorbeeld van de inhoud (aan te passen: interfacenaam, adres, gateway, DNS):

```yaml
network:
  version: 2
  renderer: networkd
  ethernets:
    ens33:
      dhcp4: false
      addresses:
        - 192.168.1.50/24
      routes:
        - to: default
          via: 192.168.1.1
      nameservers:
        addresses:
          - 192.168.1.1
          - 9.9.9.9
```

## Parameters

| Onderdeel | Betekenis |
|---|---|
| `ip -br a` | Beknopt overzicht van interfaces en adressen |
| `ip r` | Routeringstabel; de regel met `default` is de gateway |
| `ss -t -u -l -n` | TCP en UDP, alleen luisterend, numerieke poorten |
| `ss -p` | Toon het proces; vereist sudo voor alle processen |
| `netplan try` | Past toe en rolt automatisch terug als je niet bevestigt |
| `addresses` | Adres met prefixlengte, bijvoorbeeld `/24` |
| `routes: to: default` | Standaardgateway; vervangt het verouderde `gateway4` |

## Voorbeeld

De server heeft een vast adres nodig in het subnet 192.168.1.0/24.

## Verwachte uitvoer

```text output
lo               UNKNOWN        127.0.0.1/8 ::1/128
ens33            UP             192.168.1.50/24 fe80::20c:29ff:fe12:3456/64
```

```text output
default via 192.168.1.1 dev ens33 proto static
192.168.1.0/24 dev ens33 proto kernel scope link src 192.168.1.50
```

## Veelvoorkomende fouten

- YAML-fouten: gebruik alleen spaties (geen tabs) en consistente inspringing. Een verkeerde interfacenaam laat netplan zonder fout niets configureren.
- Waarschuwing dat een netplan-bestand te ruime rechten heeft: zet `sudo chmod 600` op het bestand.
- `Network is unreachable`: er is geen route of default gateway. Controleer `ip r`.
- `Temporary failure in name resolution`: IP werkt maar DNS niet. Test `ping 9.9.9.9` en vergelijk met `ping ubuntu.com`, en controleer `resolvectl status`.
- Bestandsnaam wijkt af op jouw systeem (bijvoorbeeld `50-cloud-init.yaml`); gebruik het bestaande bestand en voorkom dubbele definities.

## Controle achteraf

Voer `ip -br a`, `ip r`, `ping` naar de gateway en naar een externe naam uit. Controleer vanaf een andere machine of de server bereikbaar is op het nieuwe adres.

## Waarschuwingen

> [!WAARSCHUWING] Wijzig netwerkinstellingen via SSH alleen met `netplan try`. Met `netplan apply` kun je jezelf buitensluiten en moet je naar de console. Doe dit bij voorkeur eerst in een VM.

> [!INFO] Met `ip addr add` kun je tijdelijk een adres toevoegen; dat verdwijnt bij een herstart en is geen vervanging voor netplan.

---
id: linux-schijfbeheer-lsblk-df-du
title: Schijven en ruimte bekijken met lsblk, df en du
category: linux
subcategory: Schijfbeheer
description: Overzicht van schijven, partities, koppelpunten en gebruikte ruimte met veilige alleen-lezen commando's.
kind: command
platform: Ubuntu Server 22.04/24.04 LTS
version: Ubuntu Server 22.04 LTS en 24.04 LTS
difficulty: beginner
tech: [Linux, Bash, lsblk, df, du]
tags: [lsblk, df, du, blkid, findmnt, schijf, disk, partitie, partition, schijfruimte, disk space, vol, disk full, inodes, ncdu, opslag, storage, mount point]
wp: [B1-K2-W2, B1-K1-W1]
related: [linux-mount-fstab, linux-troubleshooting-logs, linux-zoeken-find-grep]
rights: Geen verhoogde rechten voor lsblk, df en du in eigen mappen; sudo voor du op systeemmappen
status: official
errorcodes: [No space left on device, Permission denied]
source: lsblk(8) | https://manpages.debian.org/bookworm/util-linux/lsblk.8.en.html | official | Debian 12 man-pagina's
source: df(1) coreutils | https://manpages.debian.org/bookworm/coreutils/df.1.en.html | official | Debian 12 man-pagina's
source: du(1) coreutils | https://manpages.debian.org/bookworm/coreutils/du.1.en.html | official | Debian 12 man-pagina's
---

## Doel

Beantwoorden: welke schijven heeft de server, hoe zijn ze verdeeld, waar zijn ze gekoppeld, en wat neemt de ruimte in?

## Wanneer gebruik je dit?

- Een dienst meldt `No space left on device`.
- Je hebt een extra virtuele schijf toegevoegd en wilt zien of hij zichtbaar is.
- Je zoekt de map die de meeste ruimte gebruikt.

## Commando's

Alles hieronder is alleen lezen.

```bash safe
lsblk
lsblk -f
df -h
df -hT
df -i
du -sh /var/log
sudo du -h --max-depth=1 /var | sort -h
findmnt
sudo blkid
```

## Parameters

| Optie | Betekenis |
|---|---|
| `lsblk -f` | Toon bestandssysteem, label en UUID |
| `df -h` | Gebruikte en vrije ruimte per bestandssysteem, leesbaar |
| `df -T` | Toon het type bestandssysteem |
| `df -i` | Toon inodes; een volle inode-tabel geeft dezelfde fout als een volle schijf |
| `du -s` | Alleen het totaal per argument |
| `du --max-depth=1` | Eén niveau diep per map |
| `sort -h` | Sorteer op leesbare groottes |

## Voorbeeld

Je zoekt wat de root-schijf vult.

```bash safe
df -h /
sudo du -h --max-depth=1 /var | sort -h | tail -n 5
```

## Verwachte uitvoer

```text output
Filesystem      Size  Used Avail Use% Mounted on
/dev/sda2        20G   18G  1.2G  94% /
```

```text output
NAME   MAJ:MIN RM  SIZE RO TYPE MOUNTPOINTS
sda      8:0    0   20G  0 disk
├─sda1   8:1    0    1M  0 part
└─sda2   8:2    0   20G  0 part /
sdb      8:16   0   10G  0 disk
```

In dit voorbeeld is `sdb` een nieuwe lege schijf zonder koppelpunt.

## Veelvoorkomende fouten

- `df` toont `100%` maar `du` telt minder: een verwijderd bestand wordt nog door een proces vastgehouden. Herstart de dienst of controleer met `sudo lsof +L1` (indien geinstalleerd).
- `No space left on device` terwijl `df -h` ruimte toont: controleer `df -i` op inodes.
- `du: cannot read directory ...: Permission denied`: gebruik `sudo`.
- Schijfnaam verschilt per systeem: `sda`, `vda` (virtio) of `nvme0n1`.

## Controle achteraf

Voer na opruimen `df -h` opnieuw uit en bevestig dat het gebruik gedaald is.

## Waarschuwingen

> [!TIP] Verwijder logbestanden niet blind. Laat `journalctl --vacuum-time` of logrotate het werk doen, of controleer eerst welk proces de bestanden gebruikt.

---
id: linux-mount-fstab
title: Schijf toevoegen, mounten en vastleggen in /etc/fstab
category: linux
subcategory: Schijfbeheer
description: Een nieuwe schijf partitioneren, formatteren, koppelen en permanent maken met een fstab-regel, met een veilige testprocedure.
kind: procedure
platform: Ubuntu Server 22.04/24.04 LTS
version: Ubuntu Server 22.04 LTS en 24.04 LTS; voorbeeld met ext4
difficulty: gevorderd
tech: [Linux, mount, fstab, ext4, parted]
tags: [mount, umount, fstab, mkfs, mkfs.ext4, parted, fdisk, uuid, blkid, nieuwe schijf, extra schijf, koppelen, partitie maken, formatteren, nofail, emergency mode, findmnt]
wp: [B1-K2-W1, B1-K2-W2]
related: [linux-schijfbeheer-lsblk-df-du, linux-troubleshooting-logs, linux-bash-navigatie-bestanden]
rights: Root of sudo
status: practice
errorcodes: [wrong fs type, bad option, bad superblock, special device does not exist, emergency mode]
source: mount(8) | https://manpages.debian.org/bookworm/mount/mount.8.en.html | practice | Debian 12 man-pagina's
source: Debian man-pagina's (fstab(5) en mkfs.ext4) | https://manpages.debian.org/ | practice | algemene documentatie, diep-link niet gecontroleerd
---

## Doel

Een extra schijf gebruiksklaar maken en bij elke herstart automatisch koppelen.

## Wanneer gebruik je dit?

- Je hebt een tweede virtuele of fysieke schijf toegevoegd voor data of back-ups.
- Een netwerkshare of schijf moet vast gekoppeld zijn.

## Procedure

1. Identificeer de nieuwe, lege schijf met `lsblk`; neem de juiste naam, bijvoorbeeld `sdb`.
2. Maak een partitietabel en partitie.
3. Maak een bestandssysteem.
4. Maak een koppelpunt en mount tijdelijk.
5. Zoek de UUID en voeg een fstab-regel toe.
6. Test de fstab zonder te herstarten.

```bash safe
lsblk
sudo blkid /dev/sdb1
findmnt /mnt/data
```

Partitioneren en formatteren (wist alle gegevens op de gekozen schijf):

```bash danger admin
sudo parted /dev/sdb --script mklabel gpt mkpart primary ext4 0% 100%
sudo mkfs.ext4 -L data /dev/sdb1
```

Koppelen, fstab voorbereiden en testen:

```bash change admin
sudo mkdir -p /mnt/data
sudo mount /dev/sdb1 /mnt/data
sudo cp /etc/fstab /etc/fstab.bak
echo 'UUID=<UUID-uit-blkid> /mnt/data ext4 defaults,nofail 0 2' | sudo tee -a /etc/fstab
sudo umount /mnt/data
sudo mount -a
findmnt /mnt/data
```

## Parameters

| fstab-veld | Betekenis |
|---|---|
| 1 | Apparaat, bij voorkeur `UUID=...` omdat `/dev/sdX` kan wisselen |
| 2 | Koppelpunt |
| 3 | Bestandssysteem, bijvoorbeeld `ext4` |
| 4 | Opties; `defaults` en `nofail` (boot gaat door als de schijf ontbreekt) |
| 5 | Dump, meestal `0` |
| 6 | fsck-volgorde: `1` voor root, `2` voor overige, `0` voor geen controle |

## Voorbeeld

Een tweede virtuele schijf van 10 GB wordt `/mnt/data`. Vervang `<UUID-uit-blkid>` door de UUID die `sudo blkid /dev/sdb1` toont.

## Verwachte uitvoer

```text output
TARGET    SOURCE    FSTYPE OPTIONS
/mnt/data /dev/sdb1 ext4   rw,relatime
```

## Veelvoorkomende fouten

- `wrong fs type, bad option, bad superblock`: er staat geen bestandssysteem op het apparaat, of het type klopt niet.
- `special device UUID=... does not exist`: UUID verkeerd overgenomen. Controleer met `blkid`.
- Server start in emergency mode na een foute fstab-regel: herstel via de console en corrigeer of herstel `/etc/fstab.bak`. De optie `nofail` verkleint dit risico.
- Gebruik je `mount` zonder `sudo`, dan krijg je een rechtenfout.

## Controle achteraf

Voer `sudo mount -a` uit zonder fout, controleer `findmnt /mnt/data` en `df -h /mnt/data`. Herstart bij voorkeur eenmaal in een testomgeving.

## Waarschuwingen

> [!WAARSCHUWING] `parted` en `mkfs` wissen data zonder bevestiging. Controleer het apparaat met `lsblk` en oefen op een nieuwe lege virtuele schijf in een VM. Een foute regel in `/etc/fstab` kan het opstarten blokkeren; maak altijd eerst een kopie en test met `mount -a` voor je herstart.

---
id: linux-processen-ps-top-kill
title: Processen bekijken en beheren met ps, top en kill
category: linux
subcategory: Processen
description: Draaiende processen en resourcegebruik inzien en processen netjes of geforceerd beeindigen met ps, top en kill.
kind: command
platform: Ubuntu Server 22.04/24.04 LTS
version: Ubuntu Server 22.04 LTS en 24.04 LTS; procps
difficulty: gemiddeld
tech: [Linux, Bash, procps]
tags: [ps, top, htop, kill, pkill, pgrep, killall, proces, process, pid, signal, sigterm, sigkill, cpu, geheugen, memory, vastgelopen, hang, zombie, load, uptime, free]
wp: [B1-K2-W2, B1-K1-W1]
related: [linux-systemctl-journalctl, linux-troubleshooting-logs, linux-schijfbeheer-lsblk-df-du]
rights: Eigen processen beheren kan zonder sudo; processen van anderen vereisen sudo
status: official
errorcodes: [Operation not permitted, No such process]
source: ps(1) procps | https://manpages.debian.org/bookworm/procps/ps.1.en.html | official | Debian 12 man-pagina's
source: top(1) procps | https://manpages.debian.org/bookworm/procps/top.1.en.html | official | Debian 12 man-pagina's
source: signal(7) | https://man7.org/linux/man-pages/man7/signal.7.html | official | man7.org
---

## Doel

Zien welk proces CPU of geheugen gebruikt en een vastgelopen proces stoppen, bij voorkeur met een signaal dat het proces de kans geeft op te ruimen.

## Wanneer gebruik je dit?

- De server is traag en je zoekt de oorzaak.
- Een toepassing reageert niet meer.
- Je wilt de PID van een dienst weten.

## Commando's

Alleen lezen:

```bash safe
ps aux
ps -ef
ps aux --sort=-%mem | head -n 6
ps aux --sort=-%cpu | head -n 6
pgrep -a nginx
top
uptime
free -h
kill -l
```

Wijzigend:

```bash change
kill 4321
kill -HUP 4321
pkill -f backup.sh
```

Geforceerd (laatste redmiddel):

```bash danger
kill -9 4321
```

## Parameters

| Onderdeel | Betekenis |
|---|---|
| `ps aux` | Alle processen met gebruiker, CPU, geheugen en commando |
| `ps -ef` | Alternatieve weergave met parent-PID |
| `pgrep -a` | Zoek op naam en toon PID met commando |
| `kill PID` | Stuurt SIGTERM (15): vraagt het proces netjes af te sluiten |
| `kill -HUP` | SIGHUP (1): veel diensten lezen daarop hun configuratie opnieuw |
| `kill -9` | SIGKILL: stopt direct, het proces kan niet opruimen |
| `top`: toets `q` | Afsluiten |
| `top`: toets `M` of `P` | Sorteren op geheugen of CPU |
| `top`: toets `1` | Per-CPU-kern weergave |

## Voorbeeld

Een script `backup.sh` hangt. Zoek de PID en stop het.

```bash safe
pgrep -a backup.sh
```

```bash change
kill 4321
```

## Verwachte uitvoer

```text output
4321 /bin/bash /usr/local/bin/backup.sh
```

Gebruik `ps -p 4321` om te controleren of het proces weg is.

## Veelvoorkomende fouten

- `kill: (4321) - Operation not permitted`: het proces is van een andere gebruiker; gebruik `sudo`.
- `No such process`: PID bestaat niet meer of is verkeerd overgenomen.
- Het proces blijft na `kill 4321` bestaan: wacht even, probeer daarna pas `kill -9`. Een proces in toestand `D` (wacht op I/O) laat zich niet stoppen.
- Een dienst die door systemd beheerd wordt, start na `kill` mogelijk automatisch opnieuw; gebruik `systemctl stop`.

## Controle achteraf

Controleer met `pgrep` of `ps -p <PID>` dat het proces verdwenen is en dat de load daalt (`uptime`).

## Waarschuwingen

> [!WAARSCHUWING] `kill -9` kan data verliezen of bestanden onvolledig achterlaten. Stop nooit een proces zonder te weten wat het doet, en richt je nooit op PID 1. Test op een zelf gestarte proef, bijvoorbeeld `sleep 600` in een tweede terminal.

---
id: linux-cron-crontab
title: Taken plannen met cron en crontab
category: linux
subcategory: Automatisering
description: Terugkerende taken plannen met crontab, de vijf tijdvelden begrijpen en controleren of een taak daadwerkelijk draaide.
kind: procedure
platform: Ubuntu Server 22.04/24.04 LTS
version: Ubuntu Server 22.04 LTS en 24.04 LTS; cron
difficulty: gemiddeld
tech: [Linux, cron, Bash]
tags: [cron, crontab, cronjob, plannen, schedule, geplande taak, scheduled task, timer, elke nacht, dagelijks, backup plannen, anacron, systemd timer, reboot]
wp: [B1-K2-W2, P2-K1-W2]
related: [linux-systemctl-journalctl, linux-troubleshooting-logs, linux-permissies-chmod-chown, bash-backup-cron, geplande-taak-powershell]
rights: Eigen crontab zonder sudo; systeembrede taken in /etc/cron.d vereisen sudo
status: official
errorcodes: [command not found, Permission denied]
source: crontab(5) | https://manpages.debian.org/bookworm/cron/crontab.5.en.html | official | Debian 12 man-pagina's
source: crontab(1) | https://manpages.debian.org/bookworm/cron/crontab.1.en.html | official | Debian 12 man-pagina's
---

## Doel

Scripts of commando's op vaste tijden automatisch laten draaien.

## Wanneer gebruik je dit?

- Een back-upscript moet elke nacht draaien.
- Je ruimt wekelijks oude bestanden op.
- Je controleert elk kwartier een dienst.

## Procedure

1. Test het script eerst handmatig en maak het uitvoerbaar.
2. Open de crontab met `crontab -e`.
3. Voeg een regel toe met tijdvelden en het volledige pad.
4. Leid uitvoer om naar een logbestand.
5. Controleer na het geplande tijdstip of de taak draaide.

```bash safe
crontab -l
sudo systemctl status cron --no-pager
journalctl -u cron --since "1 hour ago" --no-pager
```

```bash change
chmod 750 /usr/local/bin/backup.sh
crontab -e
```

Voorbeelden van regels in de crontab:

```text
30 2 * * * /usr/local/bin/backup.sh >> /var/log/backup-cron.log 2>&1
*/15 * * * * /usr/local/bin/check-disk.sh
0 6 * * 1 /usr/local/bin/weekrapport.sh
@reboot /usr/local/bin/start-monitor.sh
```

Alle crontab-regels van de gebruiker wissen (destructief):

```bash danger
crontab -r
```

## Parameters

| Veld | Betekenis | Bereik |
|---|---|---|
| 1 | Minuut | 0-59 |
| 2 | Uur | 0-23 |
| 3 | Dag van de maand | 1-31 |
| 4 | Maand | 1-12 |
| 5 | Dag van de week | 0-7 (0 en 7 zijn zondag) |

`*` betekent elke waarde, `*/15` elke 15, `1-5` een bereik, `1,15` een lijst.

## Voorbeeld

Elke nacht om 02:30 draait `backup.sh`; uitvoer en fouten gaan naar `/var/log/backup-cron.log`. Zorg dat de gebruiker in de crontab schrijfrechten heeft op dat logbestand, of kies een pad in de eigen home-map.

## Verwachte uitvoer

```text output
Jan 15 02:30:01 srv01 CRON[5120]: (jan) CMD (/usr/local/bin/backup.sh >> /var/log/backup-cron.log 2>&1)
```

## Veelvoorkomende fouten

- De taak werkt handmatig maar niet via cron: cron heeft een kaal `PATH`. Gebruik volledige paden naar programma's en bestanden.
- `command not found` in het logbestand: zelfde oorzaak.
- Een `%`-teken in een commando heeft in crontab een speciale betekenis; escape het met `\`.
- Geen logregel te vinden: controleer of de cron-dienst draait en of de crontab van de juiste gebruiker is bewerkt.
- Bestanden in `/etc/cron.d` hebben een extra zesde veld met de gebruikersnaam.

## Controle achteraf

Controleer `journalctl -u cron` voor de starttijd en het resultaat van het script in zijn eigen logbestand.

## Waarschuwingen

> [!WAARSCHUWING] `crontab -r` verwijdert de volledige crontab zonder bevestiging; typ je het per ongeluk (de toets `r` ligt naast `e`), dan is alles weg. Bewaar een kopie met `crontab -l > crontab.bak`.

> [!INFO] Systemd-timers zijn een alternatief voor cron met geintegreerde logging via journalctl.

---
id: linux-ufw-firewall
title: Firewall instellen met ufw
category: linux
subcategory: Firewall
description: De Uncomplicated Firewall inschakelen, poorten openen en regels beheren zonder jezelf buiten te sluiten.
kind: procedure
platform: Ubuntu Server 22.04/24.04 LTS
version: Ubuntu Server 22.04 LTS en 24.04 LTS; ufw als frontend voor het kernelfilter
difficulty: gemiddeld
tech: [Linux, ufw, Firewall, TCP/IP]
tags: [ufw, firewall, iptables, nftables, poort openen, port, allow, deny, SSH toestaan, regels, rules, status, enable, default deny, app list, geblokkeerd, blocked]
wp: [B1-K2-W1, B1-K2-W2, P2-K2-W1]
related: [linux-ssh-sleutels, linux-webserver-apache-nginx, linux-netwerk-ip-ss-netplan, linux-troubleshooting-logs, ssh-hardening, hardening-checklist-windows-linux, windows-firewall-regels]
rights: Root of sudo
status: official
errorcodes: [Connection timed out, Connection refused, Could not load logging rules]
source: ufw(8) | https://manpages.debian.org/bookworm/ufw/ufw.8.en.html | official | Debian 12 man-pagina's
source: Ubuntu Server documentatie, firewall | https://ubuntu.com/server/docs | official | Ubuntu 22.04/24.04, niet live gecontroleerd (2026-12)
---

## Doel

Inkomend verkeer beperken tot de poorten die je echt nodig hebt. `ufw` is op Ubuntu standaard aanwezig maar uitgeschakeld.

## Wanneer gebruik je dit?

- Een nieuwe server mag alleen SSH en een webserver bereiken.
- Je wilt SSH beperken tot het beheernetwerk.
- Een dienst is niet bereikbaar en je vermoedt een firewallregel.

## Procedure

1. Controleer de huidige status.
2. Stel de standaardregels in: inkomend weigeren, uitgaand toestaan.
3. Sta eerst SSH toe.
4. Schakel de firewall in.
5. Open daarna de overige benodigde poorten.
6. Controleer de regels en test van buiten.

```bash safe
sudo ufw status verbose
sudo ufw status numbered
sudo ufw app list
```

```bash change admin
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow 22/tcp
sudo ufw allow from 192.168.1.0/24 to any port 22 proto tcp
sudo ufw enable
sudo ufw allow 80/tcp
sudo ufw allow 'Nginx Full'
sudo ufw delete allow 80/tcp
```

Uit- en terugzetten:

```bash danger admin
sudo ufw disable
sudo ufw reset
```

## Parameters

| Onderdeel | Betekenis |
|---|---|
| `default deny incoming` | Alles wat niet expliciet is toegestaan wordt geblokkeerd |
| `allow 22/tcp` | Toestaan van TCP-poort 22 vanaf overal |
| `allow from <subnet> to any port 22` | Alleen toestaan vanaf een bepaald netwerk |
| `allow 'Nginx Full'` | Applicatieprofiel dat poort 80 en 443 opent; profielnamen zie je met `ufw app list` |
| `status numbered` | Toon regels met nummer; `delete <nummer>` verwijdert er één |
| `ufw reset` | Wist alle regels en zet ufw uit |

## Voorbeeld

Webserver met SSH alleen vanuit het beheernetwerk 192.168.1.0/24, en HTTP voor iedereen.

```bash change admin
sudo ufw default deny incoming
sudo ufw allow from 192.168.1.0/24 to any port 22 proto tcp
sudo ufw allow 80/tcp
sudo ufw enable
sudo ufw status verbose
```

## Verwachte uitvoer

```text output
Status: active

To                         Action      From
--                         ------      ----
22/tcp                     ALLOW       192.168.1.0/24
80/tcp                     ALLOW       Anywhere
```

Bij `ufw enable` verschijnt de vraag of je door wilt gaan omdat de bewerking bestaande SSH-verbindingen kan verstoren.

## Veelvoorkomende fouten

- Direct na `enable` is SSH weg: er was geen SSH-regel. Herstel via de console met `sudo ufw allow 22/tcp`.
- Een dienst is niet bereikbaar terwijl hij draait: controleer met `ss -tlnp` of hij luistert en met `ufw status` of de poort is toegestaan.
- Een toegestane poort werkt niet vanaf buiten: controleer ook een eventuele netwerkfirewall of cloud-securitygroup.
- Regelvolgorde: de eerst passende regel geldt. Controleer met `status numbered`.

## Controle achteraf

Test vanaf een andere machine met bijvoorbeeld `ssh` of `curl http://<server>` en controleer `sudo ufw status verbose`.

## Waarschuwingen

> [!WAARSCHUWING] Schakel `ufw` nooit in op een externe machine voordat de SSH-regel bestaat, en houd een tweede sessie of consoletoegang open. Test regelwijzigingen eerst in een VM.

---
id: linux-webserver-apache-nginx
title: Webserver installeren en testen (nginx of Apache)
category: linux
subcategory: Webserver
description: nginx of Apache installeren op Ubuntu Server, de dienst starten, de poort openen en testen met curl en de browser.
kind: procedure
platform: Ubuntu Server 22.04/24.04 LTS
version: Ubuntu Server 22.04 LTS en 24.04 LTS; pakketversies van nginx en apache2 verschillen per release
difficulty: gemiddeld
tech: [Linux, nginx, Apache, HTTP, apt]
tags: [nginx, apache, apache2, webserver, web server, httpd, installeren, install, curl, index.html, var/www, poort 80, http, a2ensite, apachectl, nginx -t, 403, 502, virtualhost, server block]
wp: [B1-K3-W1, B1-K3-W2, B1-K2-W1]
related: [linux-apt-pakketbeheer, linux-systemctl-journalctl, linux-ufw-firewall, linux-troubleshooting-logs, linux-permissies-chmod-chown, tls-certificaten-openssl]
rights: Sudo voor installeren en configureren
status: official
errorcodes: [Address already in use, 403 Forbidden, 404 Not Found, 502 Bad Gateway, Syntax OK]
source: nginx beginners guide | https://nginx.org/en/docs/beginners_guide.html | official | actuele documentatie
source: Apache HTTP Server 2.4 documentatie | https://httpd.apache.org/docs/2.4/ | official | versie 2.4
---

## Doel

Een webserver draaiend krijgen, bereikbaar maken en testen. Kies één van de twee: nginx of Apache; ze willen allebei poort 80.

## Wanneer gebruik je dit?

- Je bouwt een testomgeving voor een website of reverse proxy.
- Je leert HTTP, poorten en logbestanden kennen.

## Procedure

1. Werk de pakketlijsten bij en installeer de webserver.
2. Controleer of de dienst draait en luistert op poort 80.
3. Open poort 80 in ufw als de firewall actief is.
4. Test lokaal met curl en daarna vanaf een andere machine met een browser.
5. Pas de testpagina aan en controleer de logs.

Variant nginx:

```bash change admin
sudo apt update
sudo apt install nginx
sudo systemctl enable --now nginx
sudo ufw allow 'Nginx HTTP'
echo '<h1>Testpagina nginx</h1>' | sudo tee /var/www/html/index.html
sudo nginx -t
sudo systemctl reload nginx
```

Variant Apache:

```bash change admin
sudo apt update
sudo apt install apache2
sudo systemctl enable --now apache2
sudo ufw allow 'Apache'
echo '<h1>Testpagina Apache</h1>' | sudo tee /var/www/html/index.html
sudo apachectl configtest
sudo systemctl reload apache2
```

Testen (alleen lezen):

```bash safe
systemctl status nginx --no-pager
sudo ss -tlnp | grep ':80'
curl -I http://localhost
curl http://localhost
sudo tail -n 20 /var/log/nginx/error.log
sudo tail -n 20 /var/log/apache2/error.log
```

## Parameters

| Onderdeel | Betekenis |
|---|---|
| `/var/www/html` | Standaard documentmap van beide servers op Ubuntu |
| `nginx -t` | Controleert de nginx-configuratie |
| `apachectl configtest` | Controleert de Apache-configuratie; verwacht `Syntax OK` |
| `curl -I` | Toont alleen de responsheaders |
| `ufw allow 'Nginx HTTP'` | Applicatieprofiel voor poort 80; kijk met `ufw app list` welke profielen bestaan |
| `/etc/nginx/sites-available/` | Serverblokken van nginx |
| `/etc/apache2/sites-available/` | Virtuele hosts van Apache; activeren met `a2ensite` |

## Voorbeeld

Controleren dat de pagina uit `/var/www/html` geleverd wordt.

## Verwachte uitvoer

```text output
HTTP/1.1 200 OK
Server: nginx/<versie> (Ubuntu)
Content-Type: text/html
```

Bij Apache toont de `Server`-regel `Apache/<versie> (Ubuntu)`.

## Veelvoorkomende fouten

- `bind() to 0.0.0.0:80 failed (98: Address already in use)` of een Apache-startfout: de andere webserver of een ander proces gebruikt al poort 80. Zoek met `sudo ss -tlnp | grep ':80'` en stop of herconfigureer één van beide.
- Browser kan niet verbinden maar `curl localhost` werkt: firewall (ufw) of netwerkpad. Zie het firewallartikel.
- `403 Forbidden`: bestands- of maprechten kloppen niet voor de gebruiker van de webserver (`www-data`).
- `404 Not Found`: bestand staat niet in de documentmap, of verkeerd `root`-pad.
- `502 Bad Gateway` (nginx als reverse proxy): de achterliggende dienst luistert niet of is niet bereikbaar.

## Controle achteraf

Open `http://<server-ip>` in een browser op een andere machine en controleer de toegangslogs in `/var/log/nginx/access.log` of `/var/log/apache2/access.log`.

## Waarschuwingen

> [!WAARSCHUWING] De voorbeeldopdracht met `tee` overschrijft `index.html`; gebruik hem alleen op een testserver. Test configuratiewijzigingen altijd met `nginx -t` of `apachectl configtest` voordat je herlaadt, en zet geen productiegegevens in de standaard documentmap.

> [!TIP] Voor HTTPS heb je een certificaat nodig; dat valt buiten dit artikel.

---
id: linux-troubleshooting-logs
title: Linux troubleshooting met logs: server of dienst werkt niet
category: linux
subcategory: Troubleshooting
description: Genummerd diagnosepad om bij een onbereikbare server of falende dienst stap voor stap oorzaak te vinden met netwerk-, dienst-, schijf- en logcontroles.
kind: troubleshooting
platform: Ubuntu Server 22.04/24.04 LTS
version: Ubuntu Server 22.04 LTS en 24.04 LTS
difficulty: gemiddeld
tech: [Linux, journalctl, systemd, SSH]
tags: [troubleshooting, storing, probleem, error, fout, werkt niet, not working, logs, syslog, auth.log, dmesg, journalctl, disk full, out of memory, oom, service failed, kan niet inloggen, server bereikbaar, diagnose]
wp: [B1-K1-W1, B1-K2-W2, B1-K3-W2]
related: [linux-systemctl-journalctl, linux-netwerk-ip-ss-netplan, linux-schijfbeheer-lsblk-df-du, linux-processen-ps-top-kill, linux-ufw-firewall, linux-ssh-sleutels, logs-verzamelen-interpreteren, netwerk-geen-verbinding-troubleshooting]
rights: Geen verhoogde rechten voor de basisdiagnose; sudo voor een deel van de logs
status: practice
errorcodes: [Connection refused, Connection timed out, No space left on device, Permission denied, Out of memory]
source: journalctl(1) | https://www.freedesktop.org/software/systemd/man/latest/journalctl.html | official | latest
source: Ubuntu Server documentatie | https://ubuntu.com/server/docs | practice | Ubuntu 22.04/24.04, niet live gecontroleerd (2026-12)
---

## Doel

Systematisch vinden waarom een Linux-server of dienst niet werkt, in plaats van te gokken.

## Wanneer gebruik je dit?

- Gebruikers kunnen een dienst of de server niet bereiken.
- Een dienst staat op `failed`.
- De server is traag of loopt vol.

## Procedure

Doorloop de stappen in volgorde. Alle controles zijn alleen lezen.

1. Kun je de server pingen? Ja: ga naar stap 3. Nee: ga naar stap 2.
2. Controleer netwerk en machine: staat de server aan, klopt het IP-adres, is de kabel of virtuele netwerkkaart verbonden? Gebruik de console. Draai `ip -br a` en `ip r`. Is er geen adres of default gateway, los dat op via het netwerkartikel en ga terug naar stap 1.
3. Kun je inloggen via SSH? Ja: ga naar stap 5. Nee: ga naar stap 4.
4. Controleer via de console of `ssh` draait: `systemctl status ssh`, en `sudo ufw status`. Bij `Connection refused` luistert er niets op poort 22; bij `Connection timed out` blokkeert iets onderweg. Lukt inloggen daarna, ga naar stap 5.
5. Draait de betreffende dienst? Voer `systemctl status <dienst>` uit. `active (running)`: ga naar stap 7. `failed` of `inactive`: ga naar stap 6.
6. Lees de reden: `journalctl -u <dienst> -n 50 --no-pager`. Zoek naar de eerste foutregel, niet de laatste. Veelvoorkomend: syntaxfout in configuratie, poort bezet, ontbrekend bestand, rechten. Herstel en start de dienst opnieuw.
7. Is de schijf vol? Voer `df -h` en `df -i` uit. Bij 100% gebruik: zoek met `du` de grootste map. Daarna terug naar stap 5.
8. Is het geheugen op? Voer `free -h` uit en zoek `Out of memory` in `journalctl -k`. Zie het processenartikel.
9. Luistert de dienst en laat de firewall verkeer door? `sudo ss -tlnp` en `sudo ufw status`. Test lokaal met `curl` of `nc` en daarna van buiten.
10. Is er een naamprobleem? Test een IP-adres tegen een hostnaam, bijvoorbeeld `ping 9.9.9.9` en `ping ubuntu.com`; bij een verschil: `resolvectl status`.

```bash safe
ip -br a
ip r
systemctl status ssh --no-pager
systemctl --failed
journalctl -p err -b --no-pager | tail -n 30
journalctl -u nginx -n 50 --no-pager
df -h
df -i
free -h
sudo ss -tlnp
sudo ufw status
sudo dmesg -T | tail -n 30
sudo tail -n 30 /var/log/auth.log
last -n 10
```

## Parameters

| Logbron | Inhoud |
|---|---|
| `journalctl -u <dienst>` | Logs van één dienst |
| `journalctl -b` | Sinds de laatste boot |
| `journalctl -p err` | Alleen fouten en erger |
| `/var/log/syslog` | Algemene systeemberichten |
| `/var/log/auth.log` | Aanmeldingen, sudo en SSH |
| `dmesg` | Kernelberichten, bijvoorbeeld schijf- of geheugenproblemen |
| `/var/log/<dienst>/` | Eigen logs van nginx, apache2 en andere diensten |

## Voorbeeld

Webserver geeft geen pagina. `systemctl status nginx` toont `failed`; `journalctl -u nginx -n 50` toont dat poort 80 al bezet is. Een andere dienst gebruikt de poort: stop die of verander de poort en start nginx opnieuw.

## Verwachte uitvoer

```text output
nginx.service - A high performance web server and a reverse proxy server
     Active: failed (Result: exit-code)
```

## Veelvoorkomende fouten

- Alleen de laatste logregel lezen: de eerste foutmelding is vaak de oorzaak.
- Een configuratiewijziging aanpassen zonder te testen met `nginx -t`, `apachectl configtest` of `sshd -t`.
- De oorzaak is een volle schijf maar de aandacht gaat naar de dienst.
- Rechten: logs onder `/var/log` vereisen vaak `sudo`.

## Controle achteraf

Controleer na een oplossing de dienststatus, test de functie van buiten en noteer oorzaak, oplossing en verificatie in het ticket.

## Waarschuwingen

> [!WAARSCHUWING] Verwijder logbestanden of systeemmappen niet als snelle oplossing voor een volle schijf. Gebruik `journalctl --vacuum-time=2weeks` of logrotate en controleer eerst wat de ruimte inneemt.

> [!TIP] Wissel steeds één variabele per stap en noteer wat je veranderde.

---
id: hyperv-vm-aanmaken-powershell
title: Hyper-V: virtuele machine aanmaken met PowerShell
category: virtualisatie
subcategory: Hyper-V
description: Een generatie 2 VM aanmaken, processor en geheugen instellen, een ISO koppelen en de VM starten met de Hyper-V PowerShell-module.
kind: procedure
platform: Windows 10/11 Pro, Enterprise en Education; Windows Server met Hyper-V-rol
version: Windows 10/11 Pro met Hyper-V ingeschakeld; Windows Server 2019 en nieuwer; cmdlets uit de Hyper-V-module
difficulty: gemiddeld
tech: [Hyper-V, PowerShell, Windows]
tags: [hyper-v, new-vm, set-vmprocessor, set-vmmemory, vm aanmaken, create vm, virtuele machine, generation 2, vhdx, iso, dynamic memory, start-vm, add-vmdvddrive, set-vmfirmware, secure boot, new-vhd]
wp: [B1-K2-W1, B1-K2-W2]
related: [hyperv-virtual-switches, hyperv-checkpoints, vm-troubleshooting, containers-versus-vms]
rights: Administrator of lid van de groep Hyper-V Administrators
status: official
errorcodes: [0x80070005, Access denied, switch not found]
source: New-VM | https://learn.microsoft.com/en-us/powershell/module/hyper-v/new-vm | official | Hyper-V module, actuele documentatie
source: Set-VMProcessor | https://learn.microsoft.com/en-us/powershell/module/hyper-v/set-vmprocessor | official | Hyper-V module, actuele documentatie
source: Set-VMMemory | https://learn.microsoft.com/en-us/powershell/module/hyper-v/set-vmmemory | official | Hyper-V module, actuele documentatie
---

## Doel

Een virtuele machine reproduceerbaar aanmaken met een script in plaats van met de wizard.

## Wanneer gebruik je dit?

- Je bouwt meerdere testmachines met dezelfde instellingen.
- Je wilt de configuratie vastleggen en documenteren.
- De grafische Hyper-V Manager is niet beschikbaar (bijvoorbeeld Server Core).

## Procedure

1. Controleer dat de Hyper-V-module beschikbaar is en welke switches bestaan.
2. Maak de VM met een nieuwe virtuele schijf.
3. Stel aantal processors en geheugen in.
4. Koppel een ISO en zet de opstartvolgorde.
5. Start de VM en open de console.

```powershell safe admin
Get-Module -ListAvailable Hyper-V
Get-VMSwitch
Get-VM
```

```powershell change admin
New-VM -Name "SRV-TEST01" -Generation 2 -MemoryStartupBytes 2GB -NewVHDPath "D:\Hyper-V\VHDs\SRV-TEST01.vhdx" -NewVHDSizeBytes 60GB -SwitchName "vSwitch-Extern" -Path "D:\Hyper-V\VMs"
Set-VMProcessor -VMName "SRV-TEST01" -Count 2
Set-VMMemory -VMName "SRV-TEST01" -DynamicMemoryEnabled $true -StartupBytes 2GB -MinimumBytes 1GB -MaximumBytes 4GB
Add-VMDvdDrive -VMName "SRV-TEST01" -Path "D:\ISO\ubuntu-24.04-live-server-amd64.iso"
Set-VMFirmware -VMName "SRV-TEST01" -FirstBootDevice (Get-VMDvdDrive -VMName "SRV-TEST01")
Start-VM -Name "SRV-TEST01"
vmconnect.exe localhost "SRV-TEST01"
```

Voor een Linux-gast op generatie 2 moet Secure Boot een ander sjabloon gebruiken:

```powershell change admin
Set-VMFirmware -VMName "SRV-TEST01" -SecureBootTemplate "MicrosoftUEFICertificateAuthority"
```

## Parameters

| Parameter | Betekenis |
|---|---|
| `-Generation 2` | UEFI-VM, aanbevolen voor moderne gasten; generatie 1 gebruikt BIOS |
| `-MemoryStartupBytes` | Geheugen bij het starten |
| `-NewVHDPath` / `-NewVHDSizeBytes` | Pad en maximale grootte van de nieuwe virtuele schijf (dynamisch uitbreidend) |
| `-SwitchName` | Naam van een bestaande virtuele switch |
| `Set-VMProcessor -Count` | Aantal virtuele processoren |
| `Set-VMMemory -DynamicMemoryEnabled` | Dynamisch geheugen aan, met minimum en maximum |
| `-SecureBootTemplate` | Sjabloon voor Secure Boot; Linux heeft meestal `MicrosoftUEFICertificateAuthority` nodig |

## Voorbeeld

Een Ubuntu-testserver met 2 vCPU's, 2 tot 4 GB geheugen en 60 GB schijf, aangesloten op de externe switch.

## Verwachte uitvoer

```text output
Name       State CPUUsage(%) MemoryAssigned(M) Uptime   Status
----       ----- ----------- ----------------- ------   ------
SRV-TEST01 Running 0           2048              00:00:12 Operating normally
```

## Veelvoorkomende fouten

- Een foutmelding dat de switch niet gevonden wordt: controleer de naam met `Get-VMSwitch` of maak eerst een switch.
- Toegang geweigerd: voer PowerShell uit als administrator of voeg je account toe aan Hyper-V Administrators.
- De Linux-ISO start niet en Secure Boot is de oorzaak: gebruik het hierboven genoemde sjabloon of schakel Secure Boot uit voor de test.
- `Set-VMMemory` wijzigt instellingen zoals startgeheugen alleen als de VM uit staat.
- Pad bestaat niet: maak de map voor de VHDX eerst aan.

## Controle achteraf

Controleer met `Get-VM -Name SRV-TEST01 | Format-List *` de instellingen, en met `Get-VMProcessor` en `Get-VMMemory`.

## Waarschuwingen

> [!WAARSCHUWING] Kies paden en namen bewust; er is geen undo voor een per ongeluk overschreven VHDX. Maak de VM eerst in een testomgeving. Plan geheugen zo dat de host zelf genoeg overhoudt.

---
id: hyperv-virtual-switches
title: Hyper-V virtual switches: External, Internal en Private
category: virtualisatie
subcategory: Hyper-V
description: Het verschil tussen een externe, interne en private Hyper-V-switch en hoe je ze aanmaakt met New-VMSwitch.
kind: reference
platform: Windows 10/11 Pro, Enterprise en Education; Windows Server met Hyper-V-rol
version: Windows 10/11 en Windows Server 2019 en nieuwer; Hyper-V module
difficulty: gemiddeld
tech: [Hyper-V, PowerShell, Netwerk, vSwitch]
tags: [hyper-v, vswitch, virtual switch, new-vmswitch, external, internal, private, default switch, netwerk vm, nat, bridge, get-vmswitch, connect-vmnetworkadapter, new-netnat]
wp: [B1-K2-W1, B1-K2-W2]
related: [hyperv-vm-aanmaken-powershell, vmware-workstation-netwerkmodi, vm-troubleshooting, vlan-trunking-cisco-ios]
rights: Administrator
status: official
errorcodes: [switch not found, 0x80070005]
source: New-VMSwitch | https://learn.microsoft.com/en-us/powershell/module/hyper-v/new-vmswitch | official | Hyper-V module, actuele documentatie
source: Get-VMSwitch | https://learn.microsoft.com/en-us/powershell/module/hyper-v/get-vmswitch | official | Hyper-V module, actuele documentatie
source: Connect-VMNetworkAdapter | https://learn.microsoft.com/en-us/powershell/module/hyper-v/connect-vmnetworkadapter | official | Hyper-V module, actuele documentatie
---

## Doel

Een virtuele switch bepaalt met wie een VM kan praten. Hyper-V kent drie typen.

## Wanneer gebruik je dit?

- Een VM moet het fysieke netwerk of internet bereiken.
- Je wilt een afgeschermd testnetwerk bouwen.
- Een VM krijgt geen netwerk en je wilt de switch controleren.

## Commando's

Alleen lezen:

```powershell safe admin
Get-VMSwitch
Get-NetAdapter
Get-VMNetworkAdapter -VMName "SRV-TEST01"
```

Aanmaken en verbinden (wijzigt iets):

```powershell change admin
New-VMSwitch -Name "vSwitch-Extern" -NetAdapterName "Ethernet" -AllowManagementOS $true
New-VMSwitch -Name "vSwitch-Intern" -SwitchType Internal
New-VMSwitch -Name "vSwitch-Prive" -SwitchType Private
Connect-VMNetworkAdapter -VMName "SRV-TEST01" -SwitchName "vSwitch-Intern"
```

## Parameters

| Type | Wie kan communiceren | Typisch gebruik |
|---|---|---|
| External | VM's, de host en het fysieke netwerk | VM met toegang tot LAN en internet |
| Internal | VM's onderling en met de host, niet met het fysieke netwerk | Testnetwerk met hosttoegang |
| Private | Alleen VM's onderling | Volledig geisoleerd lab |

| Parameter | Betekenis |
|---|---|
| `-NetAdapterName` | Fysieke netwerkkaart waaraan de externe switch wordt gebonden; zie `Get-NetAdapter` |
| `-AllowManagementOS $true` | Host blijft de fysieke kaart via de switch gebruiken |
| `-SwitchType` | `Internal` of `Private` |

## Voorbeeld

Een intern lab met een domeincontroller en een client die elkaar moeten kunnen bereiken zonder internet: maak een Private switch en sluit beide VM's erop aan. Wil je ook beheer vanaf de host, kies dan Internal. Een internal switch maakt op de host een netwerkadapter met de naam `vEthernet (vSwitch-Intern)` aan.

## Verwachte uitvoer

```text output
Name           SwitchType NetAdapterInterfaceDescription
----           ---------- ------------------------------
vSwitch-Extern External   Intel(R) Ethernet Connection
vSwitch-Intern Internal
vSwitch-Prive  Private
```

## Veelvoorkomende fouten

- Bij het aanmaken van een externe switch wordt het netwerk van de host kort onderbroken; doe dit niet via een externe sessie op diezelfde adapter.
- Een Wi-Fi-adapter kan als externe switch problemen geven; gebruik waar mogelijk een bekabelde adapter, of een internal switch met NAT.
- Een internal switch heeft geen DHCP of internet; geef de VM's een IP-adres in een eigen subnet en configureer eventueel NAT op de host.
- VM zonder switch: `Connect-VMNetworkAdapter` is vergeten.

## Controle achteraf

Controleer met `Get-VMNetworkAdapter -VMName <naam>` of de VM aan de juiste switch hangt en test in de gast met `ping`.

## Waarschuwingen

> [!WAARSCHUWING] Het aanmaken of verwijderen van een externe switch kan het netwerk van de host tijdelijk verbreken. Doe dit niet via een remote sessie die dezelfde adapter gebruikt.

> [!INFO] De ingebouwde switch `Default Switch` (op Windows 10/11 aanwezig) biedt NAT en DHCP aan VM's.

---
id: hyperv-checkpoints
title: Hyper-V checkpoints maken, terugzetten en verwijderen
category: virtualisatie
subcategory: Hyper-V
description: Checkpoints (momentopnamen) van een Hyper-V VM beheren, het verschil tussen standaard en productie begrijpen en veilig terugzetten.
kind: procedure
platform: Windows 10/11 Pro, Enterprise en Education; Windows Server met Hyper-V-rol
version: Windows 10/11 en Windows Server 2016 en nieuwer; productiecheckpoints sinds Windows Server 2016
difficulty: gemiddeld
tech: [Hyper-V, PowerShell, Checkpoint]
tags: [hyper-v, checkpoint, snapshot, momentopname, checkpoint-vm, restore-vmsnapshot, remove-vmsnapshot, get-vmsnapshot, terugzetten, rollback, production checkpoint, standard checkpoint, avhdx]
wp: [B1-K2-W2, B1-K2-W1]
related: [hyperv-vm-aanmaken-powershell, vmware-vmrun-commando, vm-troubleshooting, backup-herstelprocedure]
rights: Administrator of lid van de groep Hyper-V Administrators
status: official
errorcodes: [0x80070005, merge in progress]
source: Checkpoint-VM | https://learn.microsoft.com/en-us/powershell/module/hyper-v/checkpoint-vm | official | Hyper-V module, actuele documentatie
source: Restore-VMSnapshot | https://learn.microsoft.com/en-us/powershell/module/hyper-v/restore-vmsnapshot | official | Hyper-V module, actuele documentatie
source: Set-VM | https://learn.microsoft.com/en-us/powershell/module/hyper-v/set-vm | official | Hyper-V module, actuele documentatie
---

## Doel

Een checkpoint legt de toestand van een VM vast zodat je na een risicovolle wijziging kunt terugkeren.

## Wanneer gebruik je dit?

- Je test een update of configuratie in een lab.
- Je wilt een uitgangspunt bewaren voor een oefening.

## Procedure

1. Kies het type checkpoint.
2. Maak een checkpoint met een duidelijke naam.
3. Voer de wijziging uit.
4. Zet terug of verwijder het checkpoint als de test klaar is.

```powershell safe admin
Get-VM -Name "SRV-TEST01" | Select-Object Name, CheckpointType
Get-VMSnapshot -VMName "SRV-TEST01"
```

```powershell change admin
Set-VM -Name "SRV-TEST01" -CheckpointType Production
Checkpoint-VM -Name "SRV-TEST01" -SnapshotName "Voor-update-2025-01-15"
```

Terugzetten (wijzigt de VM; wat na het checkpoint is gedaan, gaat verloren):

```powershell danger admin
Restore-VMSnapshot -VMName "SRV-TEST01" -Name "Voor-update-2025-01-15"
```

Verwijderen van het checkpoint (de gegevens van de VM blijven bestaan; de schijven worden samengevoegd):

```powershell change admin
Remove-VMSnapshot -VMName "SRV-TEST01" -Name "Voor-update-2025-01-15"
```

## Parameters

| Onderdeel | Betekenis |
|---|---|
| `Standard` | Legt schijf en geheugentoestand vast; terugzetten brengt de VM exact terug |
| `Production` | Gebruikt back-uptechnologie in de gast (zoals VSS bij Windows); herstelt zonder geheugentoestand, met een normale start |
| `ProductionOnly` | Zoals Production, maar geen terugval op een standaardcheckpoint |
| `Disabled` | Checkpoints uitgeschakeld voor deze VM |
| `-SnapshotName` | Naam van het checkpoint |

## Voorbeeld

Voor het installeren van een update maak je `Voor-update-2025-01-15`. Gaat het mis, dan zet je terug naar dat checkpoint.

## Verwachte uitvoer

```text output
VMName     Name                    SnapshotType CreationTime
------     ----                    ------------ ------------
SRV-TEST01 Voor-update-2025-01-15  Production   15-1-2025 09:50:12
```

## Veelvoorkomende fouten

- Een grote hoeveelheid checkpoints vertraagt de VM en vult de schijf (differentiele `.avhdx`-bestanden).
- Na verwijderen van een checkpoint draait een samenvoegproces op de achtergrond; wacht tot het klaar is voordat je de VM verplaatst.
- Een standaardcheckpoint bij een database of domeincontroller kan tot inconsistenties leiden.

## Controle achteraf

Controleer met `Get-VMSnapshot` of het checkpoint bestaat en test de VM na terugzetten.

## Waarschuwingen

> [!WAARSCHUWING] Gebruik geen checkpoints als vervanging voor een back-up en zet nooit een domeincontroller terug naar een checkpoint zonder te weten wat dat betekent: dat kan Active Directory-replicatie ernstig verstoren. Oefen terugzetten eerst op een wegwerp-VM.

---
id: vmware-workstation-netwerkmodi
title: VMware Workstation netwerkmodi: Bridged, NAT, Host-only en LAN Segment
category: virtualisatie
subcategory: VMware Workstation
description: Overzicht van de netwerkmodi van VMware Workstation en wanneer je welke gebruikt voor een lab.
kind: reference
platform: VMware Workstation Pro/Player op Windows en Linux
version: Algemene uitleg; menu's en beschikbaarheid per Workstation-versie kunnen verschillen
difficulty: gemiddeld
tech: [VMware, Netwerk, Virtualisatie]
tags: [vmware, workstation, bridged, nat, host-only, lan segment, vmnet0, vmnet1, vmnet8, virtual network editor, netwerkmodus, netwerk vm, custom, internet in vm, geisoleerd lab, dhcp]
wp: [B1-K2-W1, B1-K2-W2]
related: [hyperv-virtual-switches, vmware-vmrun-commando, vm-troubleshooting, containers-versus-vms]
rights: Beheerder voor het Virtual Network Editor-dialoogvenster op de host
status: unverified
errorcodes: []
source: VMware Workstation documentatie (Broadcom) | https://techdocs.broadcom.com/ | unverified | hoofd-URL; diep-links en exacte versie niet gecontroleerd
---

## Doel

Kiezen welke netwerkmodus past bij je VM, zodat de VM precies de juiste verbindingen krijgt.

## Wanneer gebruik je dit?

- Een VM moet internet hebben of juist niet.
- Je bouwt een lab waarin VM's elkaar zien maar niet het LAN.
- Je moet een VM bereikbaar maken vanaf je fysieke netwerk.

## Commando's

Dit artikel is een overzicht; de modus kies je in de VM-instellingen onder Network Adapter. De virtuele netwerken beheer je met de Virtual Network Editor.

## Parameters

| Modus | Wat gebeurt er | Typisch gebruik |
|---|---|---|
| Bridged | De VM krijgt een adres op het fysieke netwerk, als een eigen apparaat | Server bereikbaar voor anderen op het LAN |
| NAT | De VM deelt het IP-adres van de host; VMware levert DHCP | Internettoegang met minimale configuratie |
| Host-only | Alleen verkeer tussen VM's en de host; geen buitenwereld | Geisoleerd lab met hosttoegang |
| LAN Segment | Privenetwerk dat alleen tussen gekozen VM's gedeeld wordt, zonder host | Volledig afgeschermd netwerk, bijvoorbeeld voor een firewallopstelling |
| Custom (VMnetX) | Koppeling aan een zelfgekozen virtueel netwerk | Meerdere gescheiden netwerken |

Standaard hoort bij Bridged meestal `VMnet0`, bij Host-only `VMnet1` en bij NAT `VMnet8`; die nummering kan op jouw installatie afwijken.

## Voorbeeld

Je bouwt een lab met een Ubuntu-server en een Windows-client: zet beide in Host-only als ze het internet niet mogen bereiken, of in NAT als updates nodig zijn. Voor een server die collega's moeten bereiken kies je Bridged.

## Verwachte uitvoer

Controleer in de VM het ontvangen adres, bijvoorbeeld met `ip -br a` (Linux) of `ipconfig` (Windows). Bij NAT en Host-only ligt het adres in een door VMware gekozen subnet; bij Bridged in het subnet van je LAN.

## Veelvoorkomende fouten

- Bridged op een Wi-Fi-adapter werkt niet altijd of niet bij elk netwerk; kies de juiste fysieke adapter in de Virtual Network Editor.
- VM krijgt geen adres: controleer of de netwerkadapter van de VM verbonden is (Connected) en of de DHCP-dienst van VMware op de host draait.
- Twee virtualisatieproducten naast elkaar (Hyper-V en VMware) kunnen op een Windows-host conflicteren of prestaties beperken.

## Controle achteraf

Test vanuit de VM de gateway, een intern adres en bij NAT of Bridged een extern adres met `ping`.

## Waarschuwingen

> [!VERIFIEER] Of een modus beschikbaar is en hoe het menu heet, hangt af van product en versie (Workstation Pro, Player, Fusion). Controleer in de documentatie van jouw versie. Deze pagina verwijst bewust alleen naar de hoofd-URL.

> [!WAARSCHUWING] Bridged brengt een VM direct op het LAN. Doe dat niet met een onveilige of ongepatchte VM op een productienetwerk.

---
id: vmware-vmrun-commando
title: VMware vmrun: VM starten, stoppen en snapshots beheren
category: virtualisatie
subcategory: VMware Workstation
description: Basiscommando's van vmrun voor het starten, stoppen en beheren van snapshots van VMware-VM's vanaf de opdrachtregel.
kind: command
platform: VMware Workstation Pro op Windows (vmrun.exe)
version: Exacte syntax en opties per Workstation-versie nog te verifieren
difficulty: gevorderd
tech: [VMware, vmrun, PowerShell, CLI]
tags: [vmrun, vmware, start, stop, snapshot, revertToSnapshot, listSnapshots, deleteSnapshot, list, nogui, vmx, automatisering, cli, command line, vm starten, vm stoppen]
wp: [B1-K2-W2, P2-K1-W2]
related: [vmware-workstation-netwerkmodi, hyperv-checkpoints, vm-troubleshooting]
rights: Gewone gebruiker met toegang tot de VM-bestanden
status: unverified
errorcodes: []
source: VMware Workstation documentatie (Broadcom) | https://techdocs.broadcom.com/ | unverified | hoofd-URL; diep-links en versie niet gecontroleerd
---

## Doel

VMware-VM's zonder grafische interface bedienen, bijvoorbeeld in scripts.

## Wanneer gebruik je dit?

- Je wilt labmachines met een script starten en stoppen.
- Je wilt voor een test een snapshot maken en daarna terugzetten.

## Commando's

> [!VERIFIEER] De hieronder getoonde syntax is de algemene vorm van vmrun. Controleer exacte opties en ondersteunde subcommando's in de documentatie van jouw Workstation-versie, voor je ze in scripts gebruikt.

Overzicht (alleen lezen):

```powershell safe
& "C:\Program Files (x86)\VMware\VMware Workstation\vmrun.exe" list
& "C:\Program Files (x86)\VMware\VMware Workstation\vmrun.exe" -T ws listSnapshots "D:\VMs\ubuntu01\ubuntu01.vmx"
```

Wijzigend:

```powershell change
& "C:\Program Files (x86)\VMware\VMware Workstation\vmrun.exe" -T ws start "D:\VMs\ubuntu01\ubuntu01.vmx" nogui
& "C:\Program Files (x86)\VMware\VMware Workstation\vmrun.exe" -T ws stop "D:\VMs\ubuntu01\ubuntu01.vmx" soft
& "C:\Program Files (x86)\VMware\VMware Workstation\vmrun.exe" -T ws snapshot "D:\VMs\ubuntu01\ubuntu01.vmx" "Voor-test"
```

Terugzetten (gegevens sinds de snapshot gaan verloren):

```powershell danger
& "C:\Program Files (x86)\VMware\VMware Workstation\vmrun.exe" -T ws revertToSnapshot "D:\VMs\ubuntu01\ubuntu01.vmx" "Voor-test"
```

## Parameters

| Onderdeel | Betekenis |
|---|---|
| `-T ws` | Producttype Workstation |
| `start <vmx> nogui` | Start de VM, zonder venster |
| `stop <vmx> soft` | Netjes afsluiten via de gast; `hard` is een geforceerde stop |
| `snapshot <vmx> <naam>` | Maak een snapshot |
| `revertToSnapshot` | Zet de VM terug naar de genoemde snapshot |
| `listSnapshots` | Toon snapshots van een VM |
| `list` | Toon draaiende VM's |

## Voorbeeld

Een labmachine starten, een snapshot maken en na de test terugzetten.

## Verwachte uitvoer

```text output
Total running VMs: 1
D:\VMs\ubuntu01\ubuntu01.vmx
```

## Veelvoorkomende fouten

- Het pad naar `vmrun.exe` of het `.vmx`-bestand klopt niet; zet het pad tussen aanhalingstekens.
- De VM staat open in de grafische interface met een vergrendeling; sluit hem of wacht op de lock.
- Opties verschillen per versie en per producttype.

## Controle achteraf

Controleer met `vmrun list` of de VM draait of juist niet, en met `listSnapshots` of de snapshot bestaat.

## Waarschuwingen

> [!WAARSCHUWING] `revertToSnapshot` en `stop hard` kunnen gegevens kosten. Test eerst op een wegwerp-VM.

---
id: containers-versus-vms
title: Containers versus virtuele machines
category: virtualisatie
subcategory: Concepten
description: Het verschil tussen containers en virtuele machines in isolatie, resources, opstarttijd en gebruiksdoel.
kind: concept
platform: Platformonafhankelijk
version: Algemene uitleg, geen productspecifieke versie
difficulty: beginner
tech: [Virtualisatie, Containers, Docker, Hyper-V, VMware]
tags: [container, vm, virtuele machine, docker, hypervisor, namespaces, cgroups, kernel, isolatie, image, verschil, vergelijking, container vs vm, lichtgewicht, microservices]
wp: [B1-K2-W1, P2-K1-W1]
related: [hyperv-vm-aanmaken-powershell, vmware-workstation-netwerkmodi, vm-troubleshooting]
rights: Geen
status: general
errorcodes: []
source: Docker documentatie | https://docs.docker.com/ | general | hoofd-URL, algemene achtergrond
---

## Doel

Begrijpen wat het verschil is en wanneer je welke technologie kiest.

## Wanneer gebruik je dit?

- Je moet kiezen hoe je een toepassing of lab opzet.
- Je legt uit waarom een container sneller start dan een VM.

## Uitleg

Een **virtuele machine** draait een compleet eigen besturingssysteem bovenop een hypervisor. Elke VM heeft een eigen kernel en virtuele hardware. Een **container** deelt de kernel van het hostsysteem en isoleert alleen processen, bestandssysteem en netwerk (op Linux met mechanismen als namespaces en cgroups).

| Eigenschap | Virtuele machine | Container |
|---|---|---|
| Kernel | Eigen kernel per VM | Gedeelde hostkernel |
| Opstarttijd | Meestal seconden tot minuten | Meestal seconden of minder |
| Grootte | Gigabytes | Meestal veel kleiner |
| Isolatie | Sterk, op hardwareniveau | Lichter; een kernelprobleem raakt alle containers |
| Ander besturingssysteem | Ja, bijvoorbeeld Windows op een Linux-host | Beperkt tot het kerneltype van de host |
| Typisch gebruik | Volledige servers, lab, oudere applicaties | Microservices, snelle ontwikkel- en testomgevingen |

## Voorbeeld

Een lab met een Windows Server-domein vraagt VM's. Een eenvoudige webtoepassing met een database kan prima in containers draaien.

## Veelvoorkomende fouten

- Aannemen dat een container net zo sterk geisoleerd is als een VM.
- Een container gebruiken als vervanging voor een volledige beheeromgeving.
- Gegevens in een container bewaren zonder persistente opslag.

## Controle achteraf

Controleer of de gekozen techniek de benodigde isolatie, het besturingssysteem en de beheerbaarheid levert.

## Waarschuwingen

> [!INFO] In de praktijk worden beide gecombineerd: containers draaien vaak binnen een VM.

---
id: vm-troubleshooting
title: VM-troubleshooting: geen netwerk, bootproblemen en traagheid
category: virtualisatie
subcategory: Troubleshooting
description: Diagnosepad met beslismomenten voor een virtuele machine zonder netwerk, die niet opstart of traag is, voor Hyper-V en VMware.
kind: troubleshooting
platform: Hyper-V en VMware Workstation, Windows-host
version: Algemeen diagnosepad; opties en menunamen per productversie kunnen verschillen
difficulty: gemiddeld
tech: [Hyper-V, VMware, Netwerk, Troubleshooting]
tags: [vm geen netwerk, vm start niet, vm traag, boot, bootprobleem, no network, slow vm, secure boot, geheugen, cpu, switch, vlan, integration services, vmware tools, snapshot te groot, schijf vol, black screen, zwart scherm, troubleshooting]
wp: [B1-K1-W1, B1-K2-W2]
related: [hyperv-vm-aanmaken-powershell, hyperv-virtual-switches, hyperv-checkpoints, vmware-workstation-netwerkmodi, vmware-vmrun-commando, containers-versus-vms, netwerk-geen-verbinding-troubleshooting]
rights: Administrator op de host
status: practice
errorcodes: []
source: Hyper-V documentatie | https://learn.microsoft.com/en-us/windows-server/virtualization/hyper-v/hyper-v-on-windows-server | official | actuele documentatie
source: VMware Workstation documentatie (Broadcom) | https://techdocs.broadcom.com/ | unverified | hoofd-URL, geen diep-link
---

## Doel

Systematisch de oorzaak van een VM-probleem vinden: geen netwerk, geen boot of trage prestaties.

## Wanneer gebruik je dit?

- Een VM heeft geen verbinding of geen IP-adres.
- Een VM start niet of blijft hangen.
- Een VM voelt traag, terwijl de host normaal werkt.

## Procedure

Kies het symptoom.

Geen netwerk:

1. Staat de VM aan en is de netwerkadapter verbonden? Nee: verbind hem. Ja: ga naar stap 2.
2. Heeft de gast een IP-adres (`ipconfig` of `ip -br a`)? Nee: ga naar stap 3. Ja: ga naar stap 4.
3. Hangt de VM aan de goede switch of netwerkmodus? Controleer in Hyper-V met `Get-VMNetworkAdapter`, in VMware de netwerkmodus. Voor een Internal of Host-only netwerk is er mogelijk geen DHCP; geef een vast adres.
4. Lukt `ping` naar de gateway? Nee: controleer subnet en gateway. Ja: ga naar stap 5.
5. Lukt `ping` naar een extern IP-adres maar niet naar een naam? Dan is DNS het probleem; controleer de DNS-instellingen in de gast.
6. Werkt het bij Bridged of External niet op Wi-Fi? Probeer een bekabelde adapter of NAT.

Boot:

1. Meldt de VM direct een fout over Secure Boot of geen opstartapparaat? Controleer opstartvolgorde en ISO-koppeling. Linux op een generatie 2 Hyper-V-VM heeft een ander Secure Boot-sjabloon nodig.
2. Is de schijf van de VM bereikbaar? Controleer of het VHDX-bestand of VMDK-bestand bestaat en of de hostschijf niet vol is.
3. Staat er te weinig geheugen ingesteld? Verhoog het en probeer opnieuw.
4. Laat een recent checkpoint of snapshot problemen zien? Zet een bekende goede toestand terug na een testkopie.

Traag:

1. Gebruikt de host zelf bijna al het geheugen of CPU (Taakbeheer)? Verminder het aantal draaiende VM's.
2. Heeft de VM te weinig vCPU's of RAM? Verhoog beperkt.
3. Staan er veel checkpoints of snapshots? Verwijder overbodige exemplaren.
4. Staat de VM op een trage of volle schijf? Verplaats naar snellere opslag.
5. Zijn de gasttools (integration services of VMware Tools) geinstalleerd en actueel?

```powershell safe admin
Get-VM
Get-VMNetworkAdapter -VMName "SRV-TEST01"
Get-VMSnapshot -VMName "SRV-TEST01"
Get-VMProcessor -VMName "SRV-TEST01"
Get-VMMemory -VMName "SRV-TEST01"
Get-PSDrive -PSProvider FileSystem
```

## Parameters

| Controle | Waar |
|---|---|
| Netwerkadapter verbonden | Hyper-V Manager of `Get-VMNetworkAdapter` |
| IP-adres in de gast | `ipconfig` (Windows) of `ip -br a` (Linux) |
| Resourcegebruik | Taakbeheer op de host, `top` in een Linux-gast |
| Vrije hostschijfruimte | `Get-PSDrive` |

## Voorbeeld

Een Ubuntu-VM op een internal switch heeft geen internet: dat is verwacht. Verbind de VM met een externe switch of de `Default Switch`.

## Verwachte uitvoer

```text output
Name       IsLegacy Status SwitchName
----       -------- ------ ----------
Network Adapter False  Ok  vSwitch-Intern
```

## Veelvoorkomende fouten

- Veronderstellen dat een Internal- of Host-only-netwerk internet biedt.
- Een volle hostschijf door groeiende checkpoints niet opmerken.
- Te veel VM's tegelijk draaien voor het beschikbare geheugen.

## Controle achteraf

Controleer de oplossing door `ping`, een herstart van de VM en de resourcegrafieken op de host.

## Waarschuwingen

> [!WAARSCHUWING] Maak voor ingrijpende reparaties eerst een kopie of back-up van de VM-bestanden; het terugzetten van checkpoints kan gegevens kosten.
