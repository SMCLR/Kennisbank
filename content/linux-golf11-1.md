---
id: linux-vim-nano-config-bewerken
title: Configuratiebestanden bewerken met nano en vim
category: linux
subcategory: Basis en shell
description: Openen, wijzigen, zoeken en veilig opslaan van configuratiebestanden in nano en vim.
kind: procedure
platform: Linux
difficulty: beginner
tech: [Linux, nano, Vim]
tags: [nano, vim, editor, configuratie, back-up]
wp: [B1-K1-W2]
status: general
source: GNU nano | https://www.nano-editor.org/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je past een configuratiebestand aan zonder inhoud te verliezen en kunt altijd terug naar de vorige versie.

## Eerst een back-up

Maak vóór elke wijziging een kopie met behoud van rechten en eigenaar. Een datum in de naam voorkomt dat je een oudere kopie overschrijft.

```bash
sudo cp -a /etc/ssh/sshd_config /etc/ssh/sshd_config.bak.$(date +%F)
sudoedit /etc/ssh/sshd_config
```

`sudoedit` bewerkt een tijdelijke kopie met jouw eigen editor en zet die daarna met beheerrechten terug. De editor zelf draait dus niet als root. Met de variabele `EDITOR` of `SUDO_EDITOR` kies je welke editor start.

## nano

Open met `nano bestand`. Onderin staan de sneltoetsen; `^` betekent Ctrl.

| Actie | Toets |
|---|---|
| Opslaan | Ctrl+O, daarna Enter |
| Afsluiten | Ctrl+X |
| Zonder opslaan afsluiten | Ctrl+X, daarna N |
| Zoeken | Ctrl+W |
| Zoeken en vervangen | Ctrl+\ |
| Regel knippen en plakken | Ctrl+K en Ctrl+U |

Met `nano -l bestand` zie je regelnummers, handig bij foutmeldingen die een regel noemen.

## vim

Vim start in de normal-modus: toetsen zijn dan opdrachten. Met `i` ga je naar de insert-modus om te typen en met Esc keer je terug. Met `:` open je de commandmodus.

| Actie | Opdracht |
|---|---|
| Opslaan | `:w` |
| Opslaan en afsluiten | `:wq` |
| Afsluiten zonder opslaan | `:q!` |
| Zoeken, volgende treffer | `/tekst`, dan `n` |
| Vervangen met bevestiging | `:%s/oud/nieuw/gc` |
| Regel verwijderen | `dd` |
| Ongedaan maken | `u` |
| Regelnummers tonen | `:set number` |

Zie je vreemde tekens verschijnen of doet typen onverwachte dingen, druk dan eerst op Esc.

## Controle achteraf

Bekijk precies wat je veranderde en test de syntaxis voordat je de dienst herlaadt.

```bash
sudo diff -u /etc/ssh/sshd_config.bak.$(date +%F) /etc/ssh/sshd_config
sudo sshd -t
```

Geeft `sshd -t` geen uitvoer, dan is de syntaxis in orde. Houd bij werken op afstand je huidige sessie open tot een nieuwe login gelukt is.

---
id: linux-hardlinks-symlinks-ln
title: Harde en symbolische koppelingen maken met ln
category: linux
subcategory: Bestanden en mappen
description: Het verschil tussen hard links en symlinks, hoe je ze maakt, herkent en wat er bij verwijderen gebeurt.
kind: command
platform: Linux
difficulty: beginner
tech: [Linux, coreutils]
tags: [ln, symlink, hardlink, inode, readlink]
wp: [B1-K1-W2]
status: general
source: Linux man-pages project ln | https://man7.org/linux/man-pages/man1/ln.1.html | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je kiest het juiste type koppeling en herkent een kapotte verwijzing voordat een applicatie erop vastloopt.

## Twee soorten

| Eigenschap | Hard link | Symbolische link |
|---|---|---|
| Verwijst naar | dezelfde inode | een pad (tekst) |
| Over bestandssystemen | nee | ja |
| Naar een map | nee | ja |
| Doel verwijderd | data blijft bestaan | link hangt in het niets |

Een hard link is een tweede naam voor hetzelfde bestand. Er is geen origineel en kopie: beide namen zijn gelijkwaardig en delen inhoud, rechten en eigenaar. De data verdwijnt pas als de laatste naam weg is en geen proces het bestand nog open heeft.

## Aanmaken

```bash
echo "versie 1" > rapport.txt
ln rapport.txt rapport-hard.txt
ln -s rapport.txt rapport-soft.txt
```

De eerste parameter is het doel, de tweede de nieuwe naam. Een relatief doel bij `ln -s` wordt gelezen vanaf de map waarin de link staat, niet vanaf de map waarin jij stond.

## Herkennen

```bash
ls -li
readlink rapport-soft.txt
readlink -f rapport-soft.txt
```

In `ls -li` staat vooraan het inodenummer. Hard links hebben hetzelfde nummer en het koppelingsaantal na de rechten is hoger dan 1. Een symlink begint met `l` en toont `naam -> doel`. `readlink` geeft de opgeslagen tekst, `readlink -f` het volledige uiteindelijke pad.

## Doel verwijderen

Na `rm rapport.txt` blijft `rapport-hard.txt` gewoon leesbaar. `cat rapport-soft.txt` geeft dan "No such file or directory": een dangling link. Zet je later een bestand met dezelfde naam terug, dan werkt de symlink weer.

Zoek kapotte links en alle namen van een bestand zo:

```bash
find /etc -xtype l
find . -samefile rapport-hard.txt
```

## Een link omzetten

Voor versiemappen vervang je een bestaande link met:

```bash
ln -sfn /opt/app/releases/2.1 /opt/app/current
```

De optie `-n` voorkomt dat `ln` de oude link volgt en de nieuwe link binnen de doelmap plaatst.

## Controle achteraf

Controleer met `ls -l` dat de link naar het bedoelde pad wijst en met `test -e linknaam && echo ok` dat het doel bestaat. Test ook als de gebruiker van de applicatie: de rechten op het doel en op de bovenliggende mappen bepalen de toegang, niet de rechten die bij de symlink getoond worden.

---
id: linux-fhs-mappenstructuur
title: De Linux-mappenstructuur (FHS): wat staat waar
category: linux
subcategory: Bestanden en mappen
description: Overzicht van de Filesystem Hierarchy Standard en waar je configuratie, logs en data verwacht.
kind: reference
platform: Linux
difficulty: beginner
tech: [Linux, FHS]
tags: [fhs, mappenstructuur, etc, var, usr]
wp: [B1-K1-W1]
status: general
source: Linux man-pages project hier | https://man7.org/linux/man-pages/man7/hier.7.html | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je weet waar je op een onbekende server moet zoeken en waar je zelf bestanden hoort te plaatsen.

## Overzicht

Alles begint bij `/`, de root van de boom. De Filesystem Hierarchy Standard (FHS) beschrijft de bedoeling van de hoofdmappen. Distributies volgen die grotendeels, met kleine verschillen.

| Map | Inhoud |
|---|---|
| `/etc` | systeemconfiguratie, meestal tekstbestanden |
| `/var` | veranderlijke data: logs, wachtrijen, caches, databases |
| `/usr` | geïnstalleerde programma's, bibliotheken en documentatie |
| `/opt` | losse pakketten van derden, elk in een eigen map |
| `/home` | persoonlijke mappen van gewone gebruikers |
| `/root` | persoonlijke map van de beheerder root |
| `/tmp` | tijdelijke bestanden, voor iedereen schrijfbaar |
| `/srv` | data die de server aanbiedt, bijvoorbeeld websites |
| `/boot` | kernel, initramfs en bootloaderbestanden |
| `/dev` | apparaatbestanden, zoals `/dev/sda` en `/dev/null` |
| `/run` | gegevens van draaiende processen sinds de laatste start |

Op veel moderne distributies zijn `/bin`, `/sbin` en `/lib` symlinks naar de mappen onder `/usr`.

## Waar zoek je als beheerder

- Configuratie: `/etc`, bijvoorbeeld `/etc/ssh/sshd_config` of `/etc/fstab`.
- Logbestanden: `/var/log`, naast de journal van systemd.
- Applicatiestatus: `/var/lib`, bijvoorbeeld databasebestanden.
- Wachtrijen: `/var/spool`.
- Zelf gecompileerde of eigen scripts: `/usr/local/bin` en `/usr/local/sbin`.

Zet eigen bestanden niet in `/usr/bin`: de pakketbeheerder mag die map aanpassen. Bewaar niets blijvends in `/tmp`, want de inhoud kan bij een herstart of door een opruimtaak verdwijnen.

## Rondkijken

```bash
ls -l /
man hier
du -xh --max-depth=1 /var 2>/dev/null | sort -h
findmnt
```

`findmnt` laat zien welke mappen op een apart bestandssysteem staan. Een volle `/var` of `/boot` merk je vaak eerder dan een volle `/`.

## Back-up

Neem in een back-upplan in elk geval `/etc`, `/home`, `/root`, `/srv`, `/opt`, `/usr/local` en de relevante delen van `/var` op. `/proc`, `/sys`, `/dev` en `/run` bevatten geen blijvende data en sla je over.

## Controle achteraf

Kies een geïnstalleerde dienst en benoem de configuratiemap, de logbron en de datamap. Controleer met de pakketbeheerder welke bestanden bij het pakket horen: `dpkg -L pakket` op Debian en Ubuntu of `rpm -ql pakket` op Red Hat-achtige systemen.

---
id: linux-proc-sys-pseudobestandssystemen
title: /proc en /sys verkennen: systeeminformatie uit pseudobestandssystemen
category: linux
subcategory: Systeeminformatie
description: Wat /proc en /sys zijn en welke bestanden daarin nuttige informatie over processen en hardware geven.
kind: concept
platform: Linux
difficulty: gemiddeld
tech: [Linux, procfs, sysfs]
tags: [proc, sys, kernel, processen, hardware]
wp: [B1-K1-W1]
status: general
source: Linux man-pages project proc | https://man7.org/linux/man-pages/man5/proc.5.html | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je leest rechtstreeks bij de kernel uit wat hulpprogramma's zoals `free`, `ps` en `ip` je samengevat tonen.

## Geen echte bestanden

`/proc` en `/sys` zijn pseudobestandssystemen. De inhoud staat niet op schijf: de kernel maakt de tekst op het moment dat je het bestand leest. Daarom meldt `ls -l` vaak een grootte van 0 terwijl `cat` toch uitvoer geeft. Na een herstart begint alles opnieuw.

```bash
findmnt -t proc,sysfs
```

`/proc` gaat vooral over processen en kernelstatus. `/sys` toont apparaten, drivers en hun eigenschappen in een geordende boom.

## Nuttige bestanden

| Pad | Informatie |
|---|---|
| `/proc/cpuinfo` | processoren en CPU-vlaggen |
| `/proc/meminfo` | geheugen, met onder andere `MemAvailable` |
| `/proc/uptime` | seconden sinds de start |
| `/proc/loadavg` | gemiddelde belasting |
| `/proc/mounts` | actieve koppelingen |
| `/sys/class/net/` | een map per netwerkinterface |
| `/sys/class/block/` | schijven en partities |

```bash
grep -E 'MemTotal|MemAvailable' /proc/meminfo
cat /sys/class/net/eth0/operstate
cat /sys/class/net/eth0/address
```

Vervang `eth0` door een naam uit `ls /sys/class/net`.

## Per proces

Elk proces heeft een map `/proc/PID`. `$$` is het PID van je huidige shell.

```bash
cat /proc/$$/status
tr '\0' ' ' < /proc/$$/cmdline; echo
ls -l /proc/$$/cwd /proc/$$/exe
sudo ls -l /proc/1234/fd
```

In `fd` zie je welke bestanden en sockets een proces open heeft. Dat helpt als een verwijderd logbestand nog schijfruimte bezet: de verwijzing eindigt dan op `(deleted)`. Voor processen van anderen heb je meestal beheerrechten nodig.

## Schrijven

Sommige bestanden zijn instelbaar, vooral onder `/proc/sys`. Gebruik daarvoor `sysctl`, bijvoorbeeld `sysctl net.ipv4.ip_forward` om te lezen. Een directe wijziging is na een herstart verdwenen; blijvende waarden horen in `/etc/sysctl.d/`. Schrijf niet zomaar in `/sys`: sommige bestanden sturen hardware direct aan.

## Controle achteraf

Vergelijk de gelezen waarde met een gewoon hulpmiddel, zoals `free -h` naast `/proc/meminfo` of `ip link` naast `/sys/class/net`. Wijken eenheden af, controleer dan de documentatie: `/proc/meminfo` rekent in kB.

---
id: linux-jobcontrol-bg-fg-nohup
title: Opdrachten op de achtergrond draaien: &, jobs, bg, fg, nohup en disown
category: linux
subcategory: Basis en shell
description: Job control in de shell en processen laten doorlopen nadat je bent uitgelogd.
kind: command
platform: Linux
difficulty: gemiddeld
tech: [Linux, Bash]
tags: [jobcontrol, achtergrond, nohup, disown, shell]
wp: [B1-K1-W2]
status: general
source: GNU Bash Reference Manual job control | https://www.gnu.org/software/bash/manual/html_node/Job-Control.html | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je houdt je terminal bruikbaar tijdens langlopend werk en weet waar de uitvoer blijft.

## Starten, pauzeren en wisselen

Zet `&` achter een opdracht om die direct op de achtergrond te starten. De shell toont een jobnummer tussen haken en het PID. Een programma dat al op de voorgrond draait pauzeer je met Ctrl+Z.

| Opdracht | Werking |
|---|---|
| `jobs -l` | jobs van deze shell, met PID |
| `bg %1` | gepauzeerde job 1 laten doorlopen op de achtergrond |
| `fg %1` | job 1 naar de voorgrond |
| `kill %1` | job 1 beëindigen |

```bash
sleep 600 &
jobs -l
fg %1
# druk Ctrl+Z
bg %1
```

Ctrl+Z pauzeert alleen; Ctrl+C breekt af. Een achtergrondjob die invoer van de terminal wil lezen, wordt gestopt tot je hem met `fg` terughaalt.

## Doorlopen na uitloggen

Sluit je de terminal of valt een SSH-verbinding weg, dan kan de shell het signaal SIGHUP naar jobs sturen. Twee manieren voorkomen dat.

Vooraf, met `nohup`:

```bash
nohup ./kopieer.sh > kopie.log 2>&1 &
```

Achteraf, voor een job die al loopt:

```bash
disown -h %1
```

Met `disown -h` blijft de job in de lijst maar krijgt hij geen SIGHUP van de shell. `disown %1` haalt hem helemaal uit de lijst.

## Waar gaat de uitvoer heen

Zonder omleiding schrijft `nohup` naar `nohup.out` in de huidige map, of in je homemap als dat niet kan. `disown` verandert niets aan de uitvoer: die wijst nog naar de oude terminal en schrijven kan na het sluiten mislukken. Leid uitvoer daarom bij de start om naar een logbestand.

Op sommige systemen beëindigt systemd-logind bij uitloggen alle processen van de gebruiker (instelling `KillUserProcesses`). Dan helpen `nohup` en `disown` niet. Gebruik voor blijvend werk een systemd-service; voor interactief werk dat je later wilt hervatten is `tmux` handig.

## Controle achteraf

Log uit en weer in en controleer met `pgrep -af kopieer.sh` of het proces nog draait. `jobs` toont het niet meer, want een nieuwe shell kent de oude jobs niet. Bekijk met `tail kopie.log` of de uitvoer is bijgeschreven en of er foutmeldingen in staan.

---
id: linux-at-eenmalige-taken
title: Eenmalige taken plannen met at en batch
category: linux
subcategory: Taakplanning
description: Een opdracht één keer op een gekozen moment of bij lage belasting laten uitvoeren.
kind: command
platform: Linux
difficulty: beginner
tech: [Linux, at, atd]
tags: [at, batch, atq, atrm, taakplanning]
wp: [B1-K1-W2]
status: general
source: Linux man-pages project at | https://man7.org/linux/man-pages/man1/at.1p.html | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je plant een enkele actie, zoals een herstart van een dienst vanavond, zonder een herhalende cron-regel die je later vergeet op te ruimen.

## Voorbereiding

Het programma `at` heeft de achtergronddienst `atd` nodig. Is het niet geïnstalleerd, installeer dan het pakket `at` via de pakketbeheerder.

```bash
systemctl status atd
sudo systemctl enable --now atd
```

Wie `at` mag gebruiken, wordt bepaald door `/etc/at.allow` en `/etc/at.deny`.

## Een taak plannen

Typ `at` met een tijdstip, voer de opdrachten in en sluit af met Ctrl+D. Je kunt de opdracht ook via een pipe of bestand aanleveren.

```bash
at 23:00
echo "systemctl restart nginx" | sudo at 02:30 tomorrow
at -f /home/beheer/opschonen.sh now + 2 hours
```

| Tijdaanduiding | Betekenis |
|---|---|
| `23:00` | eerstvolgende keer dat het 23:00 is |
| `now + 30 minutes` | over een half uur |
| `14:00 tomorrow` | morgenmiddag om twee uur |
| `midnight` | middernacht |

De taak wordt uitgevoerd door `/bin/sh`, met de werkmap, umask en grotendeels de omgeving van het moment van plannen. Schrijf toch volledige paden. Uitvoer wordt per mail aan de gebruiker gestuurd als er een lokale mailvoorziening is; leid anders om naar een logbestand.

## Wachtrij beheren

```bash
atq
at -c 4
atrm 4
```

`atq` toont jobnummer, tijdstip, wachtrij en gebruiker. Met `at -c` bekijk je het volledige script van een job; de eigen opdrachten staan onderaan. `atrm` verwijdert de taak. Als gewone gebruiker zie je alleen je eigen jobs, met `sudo atq` die van iedereen.

## batch

`batch` heeft geen tijdstip. De opdracht start zodra de systeembelasting onder een drempel komt (standaard een load average van 1,5, instelbaar op `atd`).

```bash
echo "tar -czf /var/tmp/archief.tar.gz /srv/data" | batch
```

Dat is geschikt voor zwaar werk dat geen vaste deadline heeft.

## Controle achteraf

Controleer direct na het plannen met `atq` of datum en tijd kloppen met je bedoeling, en let op de tijdzone van de server (`timedatectl`). Na het geplande moment moet de job uit `atq` verdwenen zijn. Bekijk dan het logbestand en `journalctl -u atd`, en test of de bedoelde wijziging echt is uitgevoerd.

---
id: linux-passwd-shadow-group-opbouw
title: Opbouw van /etc/passwd, /etc/shadow en /etc/group uitgelegd
category: linux
subcategory: Gebruikers en rechten
description: De velden van de drie accountbestanden, wachtwoordhashes herkennen en veilig bewerken.
kind: reference
platform: Linux
difficulty: gemiddeld
tech: [Linux, shadow-utils]
tags: [passwd, shadow, group, accounts, vipw]
wp: [B1-K1-W2]
status: general
source: Linux man-pages project shadow | https://man7.org/linux/man-pages/man5/shadow.5.html | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je leest een accountregel en ziet of iemand kan inloggen, zonder de bestanden te beschadigen.

## /etc/passwd

Leesbaar voor iedereen, zeven velden gescheiden door `:`.

`jdevries:x:1001:1001:Jan de Vries:/home/jdevries:/bin/bash`

| Nr | Veld |
|---|---|
| 1 | loginnaam |
| 2 | `x`: hash staat in shadow |
| 3 | UID (0 is root) |
| 4 | GID van de primaire groep |
| 5 | commentaar (GECOS) |
| 6 | homemap |
| 7 | loginshell, bij dienstaccounts vaak `nologin` |

## /etc/shadow

Alleen voor beheerders leesbaar, negen velden:

1. loginnaam
2. wachtwoordhash
3. dag van laatste wijziging, in dagen sinds 1-1-1970
4. minimum aantal dagen tussen wijzigingen
5. maximale geldigheid in dagen
6. waarschuwingsdagen vooraf
7. inactieve dagen na verlopen
8. vervaldatum van het account
9. gereserveerd

## Hash en vergrendeling

| Begin veld 2 | Betekenis |
|---|---|
| `$y$` | yescrypt |
| `$6$` | SHA-512 |
| `$5$` | SHA-256 |
| `$1$` | MD5, verouderd |
| `!` voor een hash | vergrendeld, bijvoorbeeld met `usermod -L` |
| `*` of `!` zonder hash | geen inloggen met wachtwoord |
| leeg | geen wachtwoord nodig, direct herstellen |

Een vergrendeld wachtwoord blokkeert niet automatisch inloggen met een SSH-sleutel. Wil je het hele account uitschakelen, zet dan ook de vervaldatum: `sudo usermod -e 1 jdevries`.

## /etc/group

Vier velden: groepsnaam, wachtwoordveld, GID en een kommalijst van leden. Gebruikers die de groep als primaire groep hebben, staan meestal niet in die lijst. Gebruik daarom `id jdevries` voor het volledige beeld.

## Veilig wijzigen

Bewerk bij voorkeur met `usermod`, `groupmod`, `chage` en `passwd`. Moet het met de hand, gebruik dan `vipw` of `vigr` (met `-s` voor shadow en gshadow). Die vergrendelen het bestand, zodat een ander programma niet tegelijk schrijft. Een typfout in een gewone editor kan inloggen onmogelijk maken.

```bash
getent passwd jdevries
sudo passwd -S jdevries
sudo vipw -s
```

`getent` toont ook accounts uit centrale bronnen zoals LDAP, die niet in `/etc/passwd` staan.

## Controle achteraf

Draai `sudo pwck -r` en `sudo grpck -r`: beide controleren alleen en wijzigen niets. Test het inloggen in een tweede sessie voordat je de beheersessie sluit.

---
id: linux-skel-useradd-defaults
title: Standaardomgeving voor nieuwe gebruikers met /etc/skel en useradd-defaults
category: linux
subcategory: Gebruikers en rechten
description: Startbestanden en standaardwaarden voor nieuwe accounts instellen en testen.
kind: procedure
platform: Linux
difficulty: gemiddeld
tech: [Linux, useradd, adduser]
tags: [skel, useradd, adduser, login.defs, homemap]
wp: [B1-K1-W2]
status: general
source: Linux man-pages project useradd | https://man7.org/linux/man-pages/man8/useradd.8.html | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Elk nieuw account begint met dezelfde bestanden, shell en instellingen, zodat je niet per gebruiker hoeft na te werken.

## /etc/skel

Bij het aanmaken van een homemap wordt de inhoud van `/etc/skel` ernaartoe gekopieerd, inclusief verborgen bestanden. De nieuwe gebruiker wordt eigenaar.

```bash
ls -la /etc/skel
sudo mkdir -m 700 /etc/skel/.ssh
echo "Vragen? Meld ze bij de servicedesk." | sudo tee /etc/skel/LEESMIJ.txt
```

Wijzigingen gelden alleen voor accounts die je daarna maakt. Bestaande homemappen veranderen niet. Zet nooit wachtwoorden of privésleutels in `skel`.

## Standaardwaarden

`/etc/default/useradd` bevat onder andere `SHELL`, `HOME` (basismap), `SKEL`, `INACTIVE` en `EXPIRE`.

```bash
sudo useradd -D
sudo useradd -D -s /bin/bash
```

De eerste opdracht toont de waarden, de tweede wijzigt de standaardshell.

`/etc/login.defs` regelt onder meer:

| Sleutel | Betekenis |
|---|---|
| `UID_MIN` en `UID_MAX` | bereik voor gewone gebruikers |
| `GID_MIN` en `GID_MAX` | bereik voor gewone groepen |
| `CREATE_HOME` | standaard een homemap maken |
| `UMASK` of `HOME_MODE` | rechten van de homemap |
| `PASS_MAX_DAYS` | maximale geldigheid van het wachtwoord |

## useradd of adduser

`useradd` is het basisprogramma en vraagt niets. Geef opties zelf mee:

```bash
sudo useradd -m -s /bin/bash -c "Test Gebruiker" testgebruiker
sudo passwd testgebruiker
```

Op Debian en Ubuntu is `adduser` een apart, vriendelijker script dat om wachtwoord en gegevens vraagt en de homemap maakt. Het leest `/etc/adduser.conf` (bijvoorbeeld `DSHELL`, `DHOME` en `DIR_MODE`). Op Red Hat-achtige systemen is `adduser` meestal een koppeling naar `useradd`. Controleer met `ls -l "$(command -v adduser)"` wat je hebt.

Gebruik in scripts `useradd` met expliciete opties, dan is het gedrag het best voorspelbaar over distributies heen.

## Controle achteraf

Maak een testaccount en controleer het resultaat:

```bash
getent passwd testgebruiker
sudo ls -la /home/testgebruiker
sudo stat -c '%a %U:%G' /home/testgebruiker
```

Verwacht de bestanden uit `skel`, de juiste shell en eigenaar, en geen leesrechten voor anderen als je beleid dat vraagt. Verwijder het testaccount daarna met `sudo userdel -r testgebruiker`; `-r` wist ook de homemap, dus controleer de naam goed.

---
id: linux-su-sudo-loginshell-verschil
title: su, su -, sudo -i en sudo -s: verschillen in omgeving en rechten
category: linux
subcategory: Gebruikers en rechten
description: Welke omgeving, homemap, PATH, wachtwoordvraag en logging elke manier om root te worden geeft.
kind: concept
platform: Linux
difficulty: gemiddeld
tech: [Linux, su, sudo]
tags: [su, sudo, root, loginshell, path]
wp: [B1-K1-W2]
status: general
source: sudo manual | https://www.sudo.ws/docs/man/sudo.man/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je kiest bewust hoe je beheerrechten krijgt en begrijpt waarom een opdracht in de ene shell wel en in de andere niet gevonden wordt.

## Vergelijking

| Variant | Login-shell | Werkmap | Wachtwoord |
|---|---|---|---|
| `su` | nee | blijft gelijk | van root |
| `su -` | ja | `/root` | van root |
| `sudo -i` | ja | `/root` | meestal je eigen |
| `sudo -s` | nee | blijft gelijk | meestal je eigen |

## Omgeving

- `su` neemt een groot deel van je omgeving mee. `HOME` en `SHELL` worden die van root, maar `PATH` kan van de oude gebruiker blijven. Dan meldt de shell soms "command not found" voor programma's in `/usr/sbin`.
- `su -` begint met een schone omgeving en leest de profielbestanden van root, alsof root zelf inlogt.
- `sudo -i` start de loginshell van root; sudo bouwt de omgeving op volgens `sudoers` en de profielbestanden worden gelezen.
- `sudo -s` start een shell zonder login. Of `HOME` naar `/root` wijst, hangt af van de sudo-instellingen van de distributie. Controleer dat voordat je bestanden in `~` schrijft.

Meet het zelf in elke variant:

```bash
id -un; echo "$HOME"; pwd; echo "$PATH"
```

## Rechten en logging

Alle vier geven met root als doel dezelfde rechten; het verschil zit in omgeving en verantwoording. `su` vraagt het rootwachtwoord, dat je dan met meerdere mensen deelt. Op Ubuntu is het rootaccount standaard vergrendeld, waardoor `su` zonder `sudo` niet lukt.

`sudo` controleert per gebruiker in `sudoers` wat mag en logt wie welke opdracht startte. Open je een rootshell, dan zie je in het standaardlog alleen het starten van die shell, niet elke opdracht daarbinnen.

```bash
sudo journalctl _COMM=sudo --since today
sudo journalctl _COMM=su --since today
```

Afhankelijk van de distributie staat dit ook in `/var/log/auth.log` of `/var/log/secure`.

## Wat kies je

Gebruik voor losse taken `sudo opdracht`: kort, gericht en goed herleidbaar. Heb je veel opeenvolgende beheeropdrachten, gebruik dan `sudo -i` voor een voorspelbare rootomgeving. Gebruik `sudo -s` alleen als je bewust in de huidige map wilt blijven. Kies `su -` boven `su` waar sudo niet beschikbaar is.

## Controle achteraf

Sluit de rootshell met `exit` zodra je klaar bent en controleer met `id -un` dat je weer jezelf bent. Kijk of bestanden die je in je eigen mappen maakte niet per ongeluk eigendom van root zijn geworden (`ls -l`).
