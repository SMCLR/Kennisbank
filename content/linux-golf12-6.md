---
id: lnx12-apt-pinning-prioriteiten-beheren
title: Pakketversies en repository-prioriteiten sturen met APT pinning
category: linux
subcategory: Pakketbeheer
description: Configureer APT pinning in /etc/apt/preferences.d om pakketversies en repository-prioriteiten op Debian en Ubuntu gecontroleerd vast te leggen.
kind: procedure
platform: Debian / Ubuntu
difficulty: gevorderd
tech: [Linux, APT, Debian, Ubuntu]
tags: [apt, pinning, preferences, repositories, backports, pakketbeheer]
wp: [B1-K1-W2, P2-K1-W1]
related: [lnx12-unattended-upgrades-ubuntu-automatisch, lnx12-dpkg-reconfigure-broken-dependencies, lnx12-apt-cacher-ng-lokale-mirror-proxy]
status: unverified
---

# Pakketversies en repository-prioriteiten sturen met APT pinning

Wanneer je op een Debian- of Ubuntu-server meerdere repositories gebruikt — zoals backports, een externe vendor-repository of een test-repo — kiest APT standaard de hoogste beschikbare pakketversie. Met **APT pinning** geef je specifieke pakketten of volledige repositories een eigen prioriteit. Zo voorkom je dat een externe repository onbedoeld kritieke systeempakketten overschrijft, of zorg je ervoor dat één specifiek pakket altijd uit backports wordt bijgewerkt.

## Hoe prioriteiten in APT werken

APT kent aan elke pakketversie uit elke repository een numerieke prioriteit (`Pin-Priority`) toe. De hoogste prioriteit wint; bij gelijke prioriteit wint het hoogste versienummer.

| Prioriteitsbereik | Gedrag van APT |
|---|---|
| `P >= 1000` | Installeert deze versie altijd, zelfs als dat een **downgrade** van het huidige pakket betekent. |
| `990 <= P < 1000` | Installeert deze versie, tenzij de geïnstalleerde versie nieuwer is (standaard voor `APT::Default-Release`). |
| `500 <= P < 990` | Installeert deze versie, tenzij een versie uit de target release beschikbaar is of een nieuwere versie al is geïnstalleerd. Standaardwaarde voor reguliere repositories is `500`. |
| `100 <= P < 500` | Installeert deze versie alleen als er geen andere versie beschikbaar is of als deze nieuwer is dan de geïnstalleerde versie. Geïnstalleerde pakketten hebben standaard prioriteit `100`. |
| `0 < P < 100` | Installeert deze versie alleen als het pakket nog **niet** is geïnstalleerd (standaard voor `NotAutomatic: yes` repositories zoals backports). |
| `P < 0` | Blokkeert installatie van deze versie volledig. |

## Huidige prioriteiten inspecteren

Voordat je een pin-regel schrijft, controleer je welke repositories en labels een pakket aanbieden met `apt-cache policy`.

```bash safe
apt-cache policy nginx
```

Voorbeelduitvoer:

```output
nginx:
  Installed: 1.22.1-9
  Candidate: 1.22.1-9
  Version table:
     1.26.2-1~bookworm 100
        100 http://deb.debian.org/debian bookworm-backports/main amd64 Packages
 *** 1.22.1-9 500
        500 http://deb.debian.org/debian bookworm/main amd64 Packages
        100 /var/lib/dpkg/status
```

Zonder pakketnaam toont `apt-cache policy` alle geconfigureerde repositories inclusief hun release-attributen (`o=` Origin, `a=` Archive/Suite, `n=` Codename, `l=` Label, `c=` Component). Deze waarden heb je nodig voor `Pin: release`.

```bash safe
apt-cache policy
```

## Pin-regels aanmaken in /etc/apt/preferences.d/

Plaats eigen pinning-regels altijd als losse bestanden in `/etc/apt/preferences.d/` in plaats van het hoofd-bestand `/etc/apt/preferences` te bewerken. Bestandsnamen mogen alleen letters, cijfers, koppeltekens (`-`), underscores (`_`) en punten (`.`) bevatten — zonder extensie zoals `.conf` of `.pref` als je aan de strikte APT-naamgeving vasthoudt, hoewel `.pref` in moderne versies ook werkt. Gebruik bij voorkeur een duidelijk voorvoegsel zoals `10-nginx-backports`.

### Voorbeeld 1: Eén pakket uit backports verkiezen

Om `nginx` automatisch uit `bookworm-backports` bij te werken zonder andere backports-pakketten mee te trekken, maak je een bestand aan met prioriteit `600` (hoger dan de standaard `500`):

```bash change admin
sudo tee /etc/apt/preferences.d/10-nginx-backports <<'EOF'
Package: nginx nginx-common
Pin: release a=bookworm-backports
Pin-Priority: 600
EOF
```

### Voorbeeld 2: Externe repository standaard laag prioriteren

Voeg je een third-party repository toe waarvan je alleen `docker-ce` wilt gebruiken, geef dan eerst alle pakketten van die origin een lage prioriteit en verhoog daarna alleen het gewenste pakket:

```conf
Package: *
Pin: origin download.docker.com
Pin-Priority: 100

Package: docker-ce docker-ce-cli containerd.io
Pin: origin download.docker.com
Pin-Priority: 500
```

### Voorbeeld 3: Specifieke pakketversie of blokkade

Je kunt ook pinnen op een exact versienummer (inclusief wildcard `*`) of een pakket volledig blokkeren met een negatieve prioriteit:

```conf
Package: postgresql-16
Pin: version 16.4-*
Pin-Priority: 1000

Package: snapd
Pin: release *
Pin-Priority: -10
```

> [!WAARSCHUWING] Gebruik `Pin-Priority: 1001` (of hoger) alleen wanneer je bewust een downgrade wilt forceren. Laat deze regel daarna niet onbeheerd staan, omdat het toekomstige beveiligingsupdates kan tegenhouden.

## Pinning testen en simuleren

Ververs na het aanmaken van de configuratie de pakketlijsten (niet strikt nodig voor lokale pin-regels, maar wel als je een nieuwe repo hebt toegevoegd) en controleer de kandidaatversie met `apt-cache policy` en een droge run (`-s`).

```bash safe
apt-cache policy nginx
apt-get install -s nginx
```

In de uitvoer van `apt-cache policy nginx` zie je nu dat `Candidate:` is gewijzigd naar de versie met de hoogste prioriteit. De simulatie met `-s` toont welke afhankelijkheden zouden worden bijgewerkt zonder wijzigingen door te voeren.

## APT pinning versus apt-mark hold

Voor het simpelweg bevriezen van één geïnstalleerd pakket op de huidige versie is `apt-mark hold` vaak sneller dan een pin-bestand:

```bash change admin
sudo apt-mark hold nginx
sudo apt-mark showhold
sudo apt-mark unhold nginx
```

Gebruik `apt-mark hold` voor tijdelijke bevriezing tijdens een incident of onderhoudsvenster. Gebruik **APT pinning** wanneer je blijvend en reproduceerbaar repository-beleid wilt vastleggen (bijvoorbeeld via Ansible of Puppet).

## Veelgemaakte fouten

- **Typfout in sleutelwoorden of attributen**: APT geeft meestal geen foutmelding bij een onbekende `a=` of `o=` waarde; de regel wordt simpelweg niet gematcht. Controleer altijd met `apt-cache policy <pakket>` of de nieuwe prioriteit daadwerkelijk verschijnt.
- **Vergeten afhankelijkheden**: Als een gepind pakket een nieuwere bibliotheek vereist die nog op prioriteit `100` staat, kan `apt upgrade` het pakket tegenhouden (`kept back`). Controleer met `apt-get install -s <pakket>` of extra pakketten nodig zijn.
- **Onbedoelde bestandsnaam**: Bestanden in `/etc/apt/preferences.d/` met ongeldige tekens of een tilde (`~`, zoals editor-backups) worden door APT genegeerd.

> [!TIP] Documenteer bovenin elk bestand in `/etc/apt/preferences.d/` met `#`-commentaar waarom de pin bestaat en wanneer deze weer kan worden verwijderd.

---
id: lnx12-unattended-upgrades-ubuntu-automatisch
title: Automatische beveiligingsupdates inrichten met unattended-upgrades op Ubuntu
category: linux
subcategory: Pakketbeheer
description: Configureer en test unattended-upgrades op Ubuntu-servers voor geautomatiseerde beveiligingsupdates, gecontroleerde herstarts en logging.
kind: procedure
platform: Ubuntu / Debian
difficulty: gemiddeld
tech: [Linux, Ubuntu, APT, systemd]
tags: [unattended-upgrades, patching, security, ubuntu, automatisering]
wp: [B1-K1-W2, P2-K1-W1]
related: [lnx12-apt-pinning-prioriteiten-beheren, lnx12-needrestart-herstart-nodig-detecteren, lnx12-livepatch-kernel-updates-zonder-reboot]
status: unverified
---

# Automatische beveiligingsupdates inrichten met unattended-upgrades op Ubuntu

Het handmatig bijhouden van beveiligingsupdates op tientallen Ubuntu-servers kost veel tijd en vergroot het risico dat kwetsbaarheden te lang openstaan. Met `unattended-upgrades` installeert Ubuntu automatisch beveiligingspatches via de ingebouwde systemd-timers van APT, met volledige controle over welke pakketten, meldingen en herstarts zijn toegestaan.

## Installatie en basisactivering

Op veel Ubuntu Server-installaties is het pakket al aanwezig, maar niet altijd volledig geconfigureerd. Installeer en activeer het met:

```bash change admin
sudo apt update
sudo apt install -y unattended-upgrades update-notifier-common
sudo dpkg-reconfigure -plow unattended-upgrades
```

Het commando `dpkg-reconfigure` maakt `/etc/apt/apt.conf.d/20auto-upgrades` aan. Controleer de inhoud van dit bestand:

```bash safe
cat /etc/apt/apt.conf.d/20auto-upgrades
```

Verwachte uitvoer:

```output
APT::Periodic::Update-Package-Lists "1";
APT::Periodic::Unattended-Upgrade "1";
```

De waarde `"1"` betekent dat de taak elke dag mag draaien. Je kunt optioneel `APT::Periodic::AutocleanInterval "7";` toevoegen om oude `.deb`-bestanden wekelijks op te ruimen.

## Gedrag configureren in 50unattended-upgrades

De inhoudelijke regels staan in `/etc/apt/apt.conf.d/50unattended-upgrades`. Pas dit bestand aan of maak een eigen override-bestand aan met een hoger nummer (bijvoorbeeld `52unattended-upgrades-local`) zodat pakketupgrades je instellingen niet overschrijven.

Belangrijke instellingen in `/etc/apt/apt.conf.d/52unattended-upgrades-local`:

```conf
Unattended-Upgrade::Allowed-Origins {
    "${distro_id}:${distro_codename}";
    "${distro_id}:${distro_codename}-security";
    "${distro_id}ESMApps:${distro_codename}-apps-security";
    "${distro_id}ESM:${distro_codename}-infra-security";
};

// Pakketten uitsluiten die handmatig getest moeten worden (regex)
Unattended-Upgrade::Package-Blacklist {
    "postgresql-.*";
    "nginx";
};

// Oude kernels en ongebruikte afhankelijkheden opruimen
Unattended-Upgrade::Remove-Unused-Kernel-Packages "true";
Unattended-Upgrade::Remove-Unused-Dependencies "true";

// Automatische herstart alleen in een vast onderhoudsvenster
Unattended-Upgrade::Automatic-Reboot "true";
Unattended-Upgrade::Automatic-Reboot-WithUsers "false";
Unattended-Upgrade::Automatic-Reboot-Time "03:30";

// E-mailrapportage (vereist werkende MTA zoals postfix of msmtp)
Unattended-Upgrade::Mail "beheer@voorbeeld.nl";
Unattended-Upgrade::MailReport "on-change";
```

> [!LET OP] Laat `-updates` en `-backports` op productieservers standaard uitgeschakeld in `Allowed-Origins` tenzij je bewust ook feature- en bugfix-updates zonder testfase wilt uitrollen. Beveiligingsupdates zitten in `-security` (en ESM).

## Configuratie testen met een dry-run

Voer altijd een droge run uit met debug-uitvoer om te controleren of de syntaxis geldig is en welke pakketten zouden worden bijgewerkt:

```bash safe admin
sudo unattended-upgrades --dry-run --debug
```

Controleer in de uitvoer vooral de regels rond `Allowed origins are:` en `Packages that will be upgraded:`. Syntaxis- of puntkommafouten in de `.conf`-bestanden worden hier direct zichtbaar.

## Systemd-timers en logging controleren

`unattended-upgrades` wordt aangestuurd door twee systemd-timers: `apt-daily.timer` (haalt pakketlijsten op) en `apt-daily-upgrade.timer` (installeert de updates).

```bash safe
systemctl list-timers apt-daily.timer apt-daily-upgrade.timer
```

Voorbeelduitvoer:

```output
NEXT                        LEFT          LAST                        PASSED       UNIT                    ACTIVATES
Tue 2026-03-10 18:14:22 CET 4h 12min left Tue 2026-03-10 06:11:05 CET 7h ago       apt-daily.timer         apt-daily.service
Wed 2026-03-11 06:42:10 CET 16h left      Tue 2026-03-10 06:38:19 CET 7h ago       apt-daily-upgrade.timer apt-daily-upgrade.service
```

De historische resultaten vind je terug in `/var/log/unattended-upgrades/`:

```bash safe
cat /var/log/unattended-upgrades/unattended-upgrades.log
```

## Veelgemaakte fouten

- **Vergeten puntkomma**: APT-configuratiebestanden gebruiken C-achtige syntaxis. Een ontbrekende `;` aan het eind van een regel of blok laat `unattended-upgrades` direct falen.
- **Geen herstart door `Automatic-Reboot-WithUsers "false"`**: Als een beheerder een open `tmux`- of SSH-sessie laat staan, wordt de geplande herstart uitgesteld. Controleer `/var/run/reboot-required` via monitoring.
- **Volle `/boot`-partitie**: Zonder `Remove-Unused-Kernel-Packages "true"` stapelen oude kernel-images zich op totdat een update faalt door ruimtegebrek.

> [!TIP] Combineer `unattended-upgrades` met een controle op openstaande herstarts via `/var/run/reboot-required` of `needrestart`, zodat je weet welke diensten of kernels nog niet opnieuw zijn geladen.

---
id: lnx12-dnf-automatic-rhel-rocky-patching
title: Automatisch patchen en melden instellen met dnf-automatic op RHEL en Rocky Linux
category: linux
subcategory: Pakketbeheer
description: Richt dnf-automatic in op RHEL, Rocky Linux en AlmaLinux om beveiligingsupdates automatisch te downloaden, installeren of rapporteren via systemd-timers.
kind: procedure
platform: RHEL / Rocky Linux / AlmaLinux
difficulty: gemiddeld
tech: [Linux, DNF, RHEL, Rocky Linux, systemd]
tags: [dnf-automatic, patching, security, rhel, rocky, automatisering]
wp: [B1-K1-W2, P2-K1-W1]
related: [lnx12-dnf-history-rollback-transactie, lnx12-rpm-verify-pakketintegriteit-controle, lnx12-needrestart-herstart-nodig-detecteren]
status: unverified
---

# Automatisch patchen en melden instellen met dnf-automatic op RHEL en Rocky Linux

Op Red Hat Enterprise Linux (RHEL), Rocky Linux en AlmaLinux is `dnf-automatic` de standaardmethode om pakketupdates periodiek te controleren, te downloaden of direct te installeren. In plaats van losse cronjobs werkt `dnf-automatic` met overzichtelijke systemd-timers en één centraal configuratiebestand.

## Installatie

Installeer het pakket via `dnf`:

```bash change admin
sudo dnf install -y dnf-automatic
```

## Configuratie van /etc/dnf/automatic.conf

Open `/etc/dnf/automatic.conf` en stel het gewenste patchbeleid in. Hieronder staat een praktijkvoorbeeld dat alleen beveiligingsupdates downloadt, direct installeert en een melding naar `stdio` (dus `journald`) en `motd` stuurt:

```ini
[commands]
# Keuzes: default, security
upgrade_type = security
random_sleep = 300
network_online_timeout = 60
download_updates = yes
apply_updates = yes

# Optioneel op RHEL 9 / Rocky 9: never, when-changed, when-needed
reboot = never

[emitters]
system_name = web01.intern.voorbeeld.nl
emit_via = stdio,motd

[email]
email_from = root@web01.intern.voorbeeld.nl
email_to = beheer@voorbeeld.nl
email_host = smtp.intern.voorbeeld.nl
```

> [!INFO] De optie `upgrade_type = security` werkt alleen betrouwbaar wanneer je repositories ook `updateinfo`-metadata meeleveren. Voor officiële RHEL-, Rocky Linux- en AlmaLinux-repositories is dat standaard het geval, maar bij sommige third-party repos niet.

## De juiste systemd-timer kiezen en inschakelen

`dnf-automatic` levert vier verschillende timers mee. Gebruik **slechts één** van deze timers, afhankelijk van je strategie:

| Timer-unit | Werking |
|---|---|
| `dnf-automatic.timer` | Volgt exact de instellingen in `/etc/dnf/automatic.conf`. |
| `dnf-automatic-notifyonly.timer` | Meldt alleen beschikbare updates (overschrijft `download_updates` en `apply_updates` naar `no`). |
| `dnf-automatic-download.timer` | Downloadt updates maar installeert ze nog niet. |
| `dnf-automatic-install.timer` | Downloadt en installeert updates altijd. |

Schakel de standaardtimer in wanneer je alles via `/etc/dnf/automatic.conf` wilt beheren:

```bash change admin
sudo systemctl enable --now dnf-automatic.timer
```

Wil je het tijdstip van de timer aanpassen (bijvoorbeeld elke nacht om 02:00 uur), maak dan een systemd drop-in aan in plaats van het unit-bestand in `/usr/lib/systemd/system/` te wijzigen:

```bash change admin
sudo systemctl edit dnf-automatic.timer
```

Voeg in de editor toe:

```ini
[Timer]
OnCalendar=
OnCalendar=*-*-* 02:00:00
RandomizedDelaySec=15m
```

## Testen en controleren

Controleer of de timer actief is en wanneer de volgende uitvoering gepland staat:

```bash safe
systemctl list-timers dnf-automatic*
```

Je kunt de service eenmalig handmatig starten om de configuratie en eventuele e-mailmeldingen direct te testen:

```bash change admin
sudo systemctl start dnf-automatic.service
sudo journalctl -u dnf-automatic.service -n 50 --no-pager
```

Controleer na het patchen of een herstart van het systeem of van specifieke services vereist is (onderdeel van `dnf-utils`):

```bash safe
dnf needs-restarting -r
dnf needs-restarting -s
```

Exitcode `1` bij `dnf needs-restarting -r` betekent dat een herstart nodig is (bijvoorbeeld na een kernel-, `glibc`- of `systemd`-update); exitcode `0` betekent dat geen reboot vereist is.

## Veelgemaakte fouten

- **Meerdere timers tegelijk inschakelen**: Als zowel `dnf-automatic.timer` als `dnf-automatic-install.timer` actief zijn, draaien ze dubbel en kunnen ze lock-conflicten veroorzaken.
- **Verkeerde `emit_via`-instelling voor e-mail**: Alleen `[email]` invullen is niet genoeg; `email` moet ook genoemd worden in `emit_via = stdio,email`.
- **Verwachten dat `reboot = when-needed` op oudere RHEL 8-versies werkt**: Controleer altijd met `man dnf-automatic` of jouw geïnstalleerde versie de `reboot`-optie ondersteunt.

> [!TIP] Op kritieke servers kun je `dnf-automatic-download.timer` overdag gebruiken en tijdens je onderhoudsvenster handmatig `dnf upgrade --cacheonly` draaien, zodat de downloads al klaarstaan.

---
id: lnx12-dnf-history-rollback-transactie
title: Mislukte pakketupdates terugdraaien met dnf history undo en rollback
category: linux
subcategory: Pakketbeheer
description: Inspecteer DNF-transacties en draai problematische pakketupdates gecontroleerd terug met dnf history undo, rollback of dnf downgrade.
kind: troubleshooting
platform: RHEL / Rocky Linux / AlmaLinux / Fedora
difficulty: gemiddeld
tech: [Linux, DNF, RPM, RHEL, Rocky Linux]
tags: [dnf, rollback, undo, troubleshooting, patching]
wp: [B1-K1-W3, B1-K2-W2]
related: [lnx12-dnf-automatic-rhel-rocky-patching, lnx12-rpm-verify-pakketintegriteit-controle, lnx12-dpkg-reconfigure-broken-dependencies]
status: unverified
---

# Mislukte pakketupdates terugdraaien met dnf history undo en rollback

Wanneer een applicatie of service na een pakketupdate op RHEL, Rocky Linux of Fedora niet meer goed functioneert, legt DNF elke transactie vast in zijn geschiedenisdatabase. Met `dnf history` kun je exact achterhalen welke pakketten zijn gewijzigd en deze waar mogelijk terugdraaien.

## Transactiegeschiedenis bekijken

Begin met het opvragen van de recente transacties:

```bash safe
dnf history list
```

Voorbeelduitvoer:

```output
ID     | Command line             | Date and time    | Action(s)      | Altered
-------------------------------------------------------------------------------
    42 | upgrade nginx            | 2026-03-10 09:14 | Upgrade        |    3
    41 | install htop             | 2026-03-08 14:22 | Install        |    1
    40 | upgrade -y               | 2026-03-01 03:05 | I, U           |   28
```

Inspecteer vervolgens de details van een specifieke transactie om alle oude en nieuwe pakketversies te zien:

```bash safe
dnf history info 42
```

In deze uitvoer zie je precies welke pakketten zijn geïnstalleerd (`Install`), bijgewerkt (`Upgrade`) of verwijderd (`Removed`), plus de returncode en eventuele scriptlet-uitvoer.

## Verschil tussen undo en rollback

Het onderscheid tussen `undo` en `rollback` is belangrijk om onbedoelde terugdraaiingen te voorkomen:

- `dnf history undo <ID>`: draait **alleen transactie `<ID>`** terug. Latere transacties blijven intact, tenzij afhankelijkheden conflicteren.
- `dnf history rollback <ID>`: draait **alle transacties ná `<ID>`** terug, zodat het systeem terugkeert naar de pakketstatus direct na transactie `<ID>`.

### Eén transactie terugdraaien (undo)

Om alleen transactie `42` (de update van `nginx`) ongedaan te maken:

```bash change admin
sudo dnf history undo 42
```

DNF toont eerst het transactieoverzicht en vraagt om bevestiging (`Is this ok [y/N]:`). Controleer deze lijst altijd zorgvuldig voordat je akkoord geeft.

### Terugkeren naar een eerder tijdstip (rollback)

Wil je terug naar de situatie direct na transactie `40` (dus zowel `42` als `41` ongedaan maken):

```bash danger admin
sudo dnf history rollback 40
```

> [!WAARSCHUWING] `dnf history rollback` kan een groot aantal pakketten downgraden of verwijderen, inclusief tussentijdse beveiligingspatches. Gebruik nooit `-y` zonder eerst het transactieoverzicht te controleren.

## Alternatief: gericht downgraden van één pakket

Als `dnf history undo` faalt door gewijzigde afhankelijkheden in latere transacties, kun je vaak eenvoudiger het specifieke pakket downgraden:

```bash change admin
sudo dnf downgrade nginx
```

Wil je naar een specifieke oudere versie, bekijk dan eerst welke versies in de geconfigureerde repositories beschikbaar zijn:

```bash safe
dnf list --showduplicates nginx
```

## Beperkingen van dnf history

Houd rekening met drie belangrijke technische grenzen:

1. **Beschikbaarheid van oude pakketten**: DNF kan alleen downgraden naar een eerdere versie als dat `.rpm`-pakket nog beschikbaar is in een ingeschakelde repository (zoals een lokale mirror of archive-repo) of in de lokale cache. Veel publieke mirrors bewaren alleen de nieuwste versie.
2. **Configuratiebestanden**: Aangepaste configuratiebestanden worden niet automatisch teruggezet naar een oude inhoud. Controleer na een rollback altijd op `.rpmsave`- en `.rpmnew`-bestanden in `/etc/`.
3. **Niet-omkeerbare scriptlets en databasemigraties**: Als een update een database-schema (bijvoorbeeld PostgreSQL of MariaDB) heeft geüpgraded, draait `dnf history undo` die datamigratie **niet** terug. Daarvoor is een snapshot of back-up nodig.

## Controle na het terugdraaien

Verifieer na de actie de geïnstalleerde versie, controleer of de bijbehorende service draait en voeg zo nodig tijdelijk een uitsluiting toe zodat automatische updates het pakket niet direct opnieuw bijwerken:

```bash safe
rpm -q nginx
systemctl status nginx --no-pager
```

> [!TIP] Moet het pakket tijdelijk op de oudere versie blijven tot een bug is opgelost? Gebruik dan het `python3-dnf-plugin-versionlock` pakket (`dnf versionlock add nginx`) zodat `dnf upgrade` het pakket overslaat.

---
id: lnx12-apt-cacher-ng-lokale-mirror-proxy
title: Bandbreedte besparen bij Linux-updates met een lokale apt-cacher-ng proxy
category: linux
subcategory: Pakketbeheer
description: Zet een lokale apt-cacher-ng caching-proxy op zodat Debian- en Ubuntu-clients pakketupdates eenmalig van internet halen en lokaal delen.
kind: procedure
platform: Debian / Ubuntu
difficulty: gemiddeld
tech: [Linux, APT, Debian, Ubuntu, Netwerk]
tags: [apt-cacher-ng, proxy, cache, bandbreedte, mirror, apt]
wp: [B1-K1-W2, P2-K1-W2]
related: [lnx12-apt-pinning-prioriteiten-beheren, lnx12-unattended-upgrades-ubuntu-automatisch]
status: unverified
---

# Bandbreedte besparen bij Linux-updates met een lokale apt-cacher-ng proxy

Wanneer tientallen Debian- of Ubuntu-servers, containers of werkstations dagelijks dezelfde `.deb`-pakketten van internet downloaden, verspilt dat bandbreedte en vertraagt het updates. Met `apt-cacher-ng` plaats je een lichte HTTP-caching-proxy in het lokale netwerk: de eerste client haalt het pakket op van de upstream-mirror, en alle volgende clients krijgen het met LAN-snelheid uit de lokale cache.

## Installatie op de proxy-server

Installeer `apt-cacher-ng` op een server met voldoende schijfruimte op `/var/cache/apt-cacher-ng` (reken op minimaal 10–20 GB voor een middelgrote omgeving):

```bash change admin
sudo apt update
sudo apt install -y apt-cacher-ng
```

Tijdens de installatie kan gevraagd worden of HTTPS-tunnels (`PassThroughPattern`) toegestaan moeten worden. Kies voor **Yes** als clients ook externe HTTPS-repositories (zoals Docker of NodeSource) via dezelfde proxy-instelling benaderen.

## Basisconfiguratie van apt-cacher-ng

De instellingen staan in `/etc/apt-cacher-ng/acng.conf`. Controleer of pas de belangrijkste opties aan:

```conf
CacheDir: /var/cache/apt-cacher-ng
LogDir: /var/log/apt-cacher-ng
Port: 3142
BindAddress: 0.0.0.0

# Sta HTTPS-repos toe als transparante tunnel (worden niet gecached, maar blijven wel werken)
PassThroughPattern: .*
```

Herstart de service na aanpassingen en controleer of poort `3142` luistert:

```bash change admin
sudo systemctl restart apt-cacher-ng
sudo systemctl status apt-cacher-ng --no-pager
```

```bash safe
ss -tlnp | grep 3142
```

Open poort `3142/tcp` in de firewall uitsluitend voor het interne netwerk (bijvoorbeeld met `ufw`):

```bash change admin
sudo ufw allow from 192.168.10.0/24 to any port 3142 proto tcp
```

> [!WAARSCHUWING] Stel poort `3142` nooit open voor het publieke internet, zeker niet in combinatie met `PassThroughPattern: .*`, omdat de proxy anders misbruikt kan worden als open HTTP-tunnel.

## Clients configureren

Op elke Debian- of Ubuntu-client hoef je `/etc/apt/sources.list` niet aan te passen. Maak één klein configuratiebestand aan in `/etc/apt/apt.conf.d/`:

```bash change admin
sudo tee /etc/apt/apt.conf.d/02proxy <<'EOF'
Acquire::http::Proxy "http://192.168.10.5:3142";
Acquire::https::Proxy "DIRECT";
EOF
```

Met `Acquire::https::Proxy "DIRECT";` gaan reguliere HTTP-mirrors door de cache (APT verifieert pakketten zelf cryptografisch via GPG-handtekeningen, dus HTTP naar de upstream-mirror is veilig), terwijl HTTPS-repositories direct naar buiten gaan zonder tunnelproblemen. Wil je dat clients helemaal geen directe internettoegang hebben, vervang `DIRECT` dan door `"http://192.168.10.5:3142"` in combinatie met `PassThroughPattern` op de proxy.

## Werking en cache-hits controleren

Voer op een client een update en installatie uit:

```bash change admin
sudo apt update
sudo apt install -y htop
```

Controleer vervolgens op de proxy-server het logbestand `/var/log/apt-cacher-ng/apt-cacher.log`:

```bash safe
tail -n 20 /var/log/apt-cacher-ng/apt-cacher.log
```

In het logbestand staat `I` voor een pakket dat van internet is binnengehaald (*cache miss*) en `O` voor een pakket dat aan een client is geleverd. Wanneer een tweede client hetzelfde pakket opvraagt, zie je alleen een `O`-regel zonder voorafgaande `I`-regel: een **cache hit**.

Daarnaast biedt `apt-cacher-ng` een webpagina voor statistieken en onderhoud op:

```text
http://192.168.10.5:3142/acng-report.html
```

## Veelgemaakte fouten

- **HTTPS-repositories in sources.list zonder `DIRECT` of `PassThroughPattern`**: APT geeft dan fouten zoals `403 CONNECT denied` bij `apt update`.
- **Onvoldoende schijfruimte in `/var`**: Als de cache-partitie volloopt, falen nieuwe downloads voor alle clients. Plan een ruime partitie of monteer een eigen volume op `/var/cache/apt-cacher-ng`.
- **Vergeten van de standaard cron-opschoning**: `apt-cacher-ng` verwijdert verlopen bestanden periodiek via `/etc/cron.daily/apt-cacher-ng`. Controleer via `acng-report.html` of expiratie zonder fouten draait.

> [!TIP] Rol `/etc/apt/apt.conf.d/02proxy` centraal uit met Ansible of Cloud-Init, zodat elke nieuw uitgerolde VM direct profiteert van de lokale cache.

---
id: lnx12-rpm-verify-pakketintegriteit-controle
title: Gewijzigde systeembestanden opsporen met rpm -V pakketverificatie
category: linux
subcategory: Pakketbeheer
description: Controleer de integriteit van geïnstalleerde RPM-pakketten met rpm -V en interpreteer alle 9 verificatievlaggen voor troubleshooting en beveiligingsaudits.
kind: reference
platform: RHEL / Rocky Linux / AlmaLinux / Fedora
difficulty: gemiddeld
tech: [Linux, RPM, RHEL, Rocky Linux, Security]
tags: [rpm, verify, integriteit, security, troubleshooting, audit]
wp: [B1-K2-W2, P2-K2-W1]
related: [lnx12-dnf-history-rollback-transactie, lnx12-dnf-automatic-rhel-rocky-patching]
status: unverified
---

# Gewijzigde systeembestanden opsporen met rpm -V pakketverificatie

De RPM-database op RHEL, Rocky Linux, AlmaLinux en Fedora bewaart van elk geïnstalleerd bestand de oorspronkelijke grootte, checksum, rechten, eigenaar en tijdstempel. Met `rpm -V` (of `rpm --verify`) vergelijk je de actuele bestanden op schijf met deze database. Dat is waardevol bij zowel troubleshooting (welke configuratie is gewijzigd?) als incident response (is een systeembinary aangepast?).

## Basiscommando's voor verificatie

| Commando | Doel |
|---|---|
| `rpm -V <pakket>` | Verifieer alle bestanden van één specifiek pakket. |
| `rpm -Vf /pad/naar/bestand` | Zoek bij welk pakket een bestand hoort en verifieer dat hele pakket. |
| `rpm -Va` | Verifieer **alle** geïnstalleerde pakketten op het systeem. |
| `rpm -qf /pad/naar/bestand` | Toon alleen de pakketnaam waar een bestand bij hoort. |

Voorbeeld: controleer het `openssh-server`-pakket:

```bash safe admin
sudo rpm -V openssh-server
```

Geen uitvoer betekent dat alle bestanden van het pakket exact overeenkomen met de RPM-database. Als er wél afwijkingen zijn, krijg je regels in dit formaat:

```output
S.5....T.  c /etc/ssh/sshd_config
.M.......    /usr/sbin/sshd
missing      /usr/share/doc/openssh-server/README
```

## Betekenis van de 9 verificatieposities

Elke regel begint met een reeks van 9 tekens. Een punt (`.`) betekent dat die eigenschap in orde is; een vraagteken (`?`) betekent dat de controle niet uitgevoerd kon worden (meestal door ontbrekende leesrechten als je niet als `root` draait).

| Positie | Symbool | Betekenis |
|---|---|---|
| 1 | `S` | Bestandsgrootte (**S**ize) verschilt. |
| 2 | `M` | Permissies of bestandstype (**M**ode) verschillen. |
| 3 | `5` | Cryptografische digest/checksum (historisch MD**5**, modern SHA-256) verschilt. |
| 4 | `D` | Major/minor apparaatnummer (**D**evice) verschilt. |
| 5 | `L` | Doelpad van symlink (**L**ink) verschilt. |
| 6 | `U` | Eigenaar (**U**ser) verschilt. |
| 7 | `G` | Groep (**G**roup) verschilt. |
| 8 | `T` | Wijzigingstijdstip (**T**ime / mtime) verschilt. |
| 9 | `P` | Linux capabilities (**P**ermissions/ca**P**abilities) verschillen. |

Tussen de 9 tekens en het bestandspad staat optioneel een enkel teken dat het bestandstype aangeeft:

| Type | Betekenis |
|---|---|
| `c` | Configuratiebestand (`%config`) — wijzigingen zijn hier vaak normaal. |
| `d` | Documentatiebestand (`%doc`). |
| `g` | Ghost-bestand (hoort bij pakket maar wordt pas tijdens gebruik aangemaakt). |
| `l` | Licentiebestand (`%license`). |
| `r` | README-bestand (`%readme`). |

## Systeemwijde controle filteren

Bij `rpm -Va` leveren gewijzigde configuratiebestanden (`c`) veel normale ruis op. Om snel te zoeken naar aangepaste binaries of bibliotheken filter je configuratiebestanden weg:

```bash safe admin
sudo rpm -Va | grep -v ' c '
```

Wil je specifiek controleren op gewijzigde checksums in uitvoerbare mappen:

```bash safe admin
sudo rpm -Va | grep -E '^..5.* /(bin|sbin|usr/bin|usr/sbin|usr/lib64)/'
```

> [!WAARSCHUWING] Een gewijzigde checksum (`5`) of permissie (`M`) op een systeembinary zoals `/usr/sbin/sshd` of `/usr/bin/sudo` is een sterk waarschuwingssignaal. Onderzoek dit direct voordat je het bestand overschrijft, zodat je eventueel forensisch bewijs niet vernietigt.

## Beschadigde bestanden herstellen

Wanneer een bestand per ongeluk is verwijderd of corrupt geraakt is (en je hebt uitgesloten dat het om een inbraak gaat), herstel je de oorspronkelijke pakketbestanden met `dnf reinstall`:

```bash change admin
sudo dnf reinstall -y openssh-server
```

Controleer daarna opnieuw met `rpm -V openssh-server` of de afwijking verdwenen is.

## Beperkingen ten opzichte van AIDE

`rpm -V` vertrouwt op de lokale RPM-database in `/var/lib/rpm/`. Als een aanvaller al root-rechten heeft bemachtigd, kan die in theorie ook de RPM-database of het `rpm`-commando zelf manipuleren. Voor echte intrusion detection gebruik je daarom een onafhankelijke integriteitscontrole zoals **AIDE** met een extern of read-only opgeslagen baseline.

---
id: lnx12-dpkg-reconfigure-broken-dependencies
title: Gebroken pakketafhankelijkheden en afgebroken upgrades herstellen met dpkg en apt
category: linux
subcategory: Pakketbeheer
description: Los afgebroken upgrades, dpkg-locks en gebroken pakketafhankelijkheden op Debian en Ubuntu systematisch op met dpkg en apt.
kind: troubleshooting
platform: Debian / Ubuntu
difficulty: gemiddeld
tech: [Linux, APT, dpkg, Debian, Ubuntu]
tags: [dpkg, apt, troubleshooting, dependencies, lock, herstel]
wp: [B1-K1-W3, B1-K2-W2]
related: [lnx12-apt-pinning-prioriteiten-beheren, lnx12-dnf-history-rollback-transactie, lnx12-needrestart-herstart-nodig-detecteren]
status: unverified
---

# Gebroken pakketafhankelijkheden en afgebroken upgrades herstellen met dpkg en apt

Een verbroken SSH-verbinding tijdens een upgrade, een volle schijf of een conflicterende externe repository kan het pakketsysteem op Debian of Ubuntu in een gebroken staat achterlaten. APT weigert vervolgens nieuwe commando's met meldingen zoals `dpkg was interrupted`, `Unmet dependencies` of `Could not get lock`. Met een vaste herstelvolgorde los je dit veilig op zonder het systeem verder te beschadigen.

## Stap 1: Diagnose van de pakketstatus

Controleer eerst welke pakketten niet schoon geïnstalleerd zijn (`ii` betekent volledig geïnstalleerd en geconfigureerd):

```bash safe
sudo dpkg --audit
dpkg -l | grep -v '^ii'
```

Veelvoorkomende probleemstatussen zijn `iU` (uitgepakt, niet geconfigureerd), `iF` (half-geconfigureerd) en `iH` (half-geïnstalleerd). Controleer daarnaast of er voldoende vrije schijfruimte is op `/` en `/boot`:

```bash safe
df -h / /boot /var
```

## Stap 2: Lock-meldingen veilig controleren

Krijg je de foutmelding `Could not get lock /var/lib/dpkg/lock-frontend`? Verwijder het lock-bestand **nooit** blindelings. Controleer eerst of een achtergrondproces (zoals `unattended-upgrades`) nog actief bezig is:

```bash safe admin
sudo fuser -v /var/lib/dpkg/lock-frontend /var/lib/dpkg/lock /var/cache/apt/archives/lock
```

- Toont `fuser` een actief PID (bijvoorbeeld `apt-get` of `dpkg`)? Wacht tot dat proces klaar is.
- Toont `fuser` niets (het lock-bestand is achtergebleven na een harde crash of stroomuitval)? Dan kun je de achtergebleven locks verwijderen en direct doorgaan naar stap 3:

```bash danger admin
sudo rm -f /var/lib/dpkg/lock-frontend /var/lib/dpkg/lock /var/cache/apt/archives/lock
```

> [!GEVAAR] Het verwijderen van een lock-bestand terwijl `dpkg` nog schrijft kan de pakketdatabase in `/var/lib/dpkg/status` ernstig beschadigen. Controleer altijd eerst met `fuser` of `ps aux | grep -E 'apt|dpkg'`.

## Stap 3: Afgebroken configuratie en afhankelijkheden herstellen

Voer deze twee commando's in exact deze volgorde uit:

```bash change admin
sudo dpkg --configure -a
sudo apt --fix-broken install
```

- `dpkg --configure -a` rondt de configuratiescripts af van pakketten die al waren uitgepakt maar onderbroken werden.
- `apt --fix-broken install` (korter: `apt install -f`) berekent ontbrekende afhankelijkheden en installeert of verwijdert wat nodig is om de database weer consistent te maken. Lees het voorstel van APT goed voordat je met `Y` bevestigt.

## Stap 4: Pakket opnieuw configureren met dpkg-reconfigure

Is een pakket wel geïnstalleerd maar is de configuratie (zoals debconf-vragen voor `tzdata`, `locales`, `postfix` of `unattended-upgrades`) verkeerd ingevuld of afgebroken? Start de configuratiedialoog opnieuw:

```bash change admin
sudo dpkg-reconfigure <pakketnaam>
```

## Stap 5: Geblokkeerde of falende maintainer-scripts oplossen

Blijft `dpkg --configure -a` hangen op één specifiek pakket met een fout zoals `subprocess installed post-installation script returned error exit status 1`?

1. Controleer eerst of een `hold` de upgrade blokkeert:

```bash safe
apt-mark showhold
```

2. Inspecteer het falende script in `/var/lib/dpkg/info/<pakketnaam>.postinst` (of `.prerm` bij verwijderen) en de logregels in `/var/log/dpkg.log`:

```bash safe
tail -n 40 /var/log/dpkg.log
```

Vaak wijst de fout naar een concrete oorzaak, zoals een ongeldige syntax in een eigen configuratiebestand waardoor een service niet kan herstarten tijdens `postinst`. Los eerst die configuratiefout op en voer daarna opnieuw `sudo dpkg --configure -a` uit.

## Controle na herstel

Verifieer dat de pakketdatabase weer volledig schoon is:

```bash safe admin
sudo dpkg --audit
sudo apt update
sudo apt check
```

Geen uitvoer bij `dpkg --audit` en een foutloze `apt check` bevestigen dat alle afhankelijkheden weer kloppen.

> [!TIP] Voer grote systeemupgrades op afstand altijd uit binnen een `tmux`- of `screen`-sessie, zodat een wegvallende SSH-verbinding de upgrade niet halverwege afbreekt.

---
id: lnx12-flatpak-snap-beheer-rechten-sandbox
title: Flatpak- en Snap-pakketten beheren, updaten en sandboxrechten controleren
category: linux
subcategory: Pakketbeheer
description: Beheer Flatpak- en Snap-applicaties op Linux, voer updates uit en controleer of beperk sandbox-permissies via de opdrachtregel.
kind: reference
platform: Linux (Ubuntu / Fedora / Debian)
difficulty: beginner
tech: [Linux, Flatpak, Snap, AppArmor, Sandbox]
tags: [flatpak, snap, sandbox, rechten, applicatiebeheer]
wp: [B1-K1-W2, P2-K1-W1]
related: [lnx12-unattended-upgrades-ubuntu-automatisch, lnx12-needrestart-herstart-nodig-detecteren]
status: unverified
---

# Flatpak- en Snap-pakketten beheren, updaten en sandboxrechten controleren

Naast traditionele pakketbeheerders (`apt`, `dnf`) worden op moderne Linux-desktops en servers steeds vaker **Flatpak** en **Snap** gebruikt. Beide leveren applicaties met eigen afhankelijkheden en draaien ze in een sandbox, maar ze verschillen in architectuur en beheer.

## Flatpak en Snap in het kort

| Eigenschap | Flatpak | Snap |
|---|---|---|
| Doelgroep | Vooral desktop-applicaties | Desktop, CLI-tools en serverdaemons |
| Sandbox-techniek | Linux namespaces (Bubblewrap) + XDG Desktop Portals | AppArmor, seccomp en Snap interfaces |
| Achtergronddienst | Geen permanente root-daemon vereist | `snapd` daemon (automatische achtergrond-updates) |
| Standaard repository | Vrij te kiezen (meestal Flathub) | Snap Store (Canonical) |

## Flatpak beheren

### Remotes, installeren en updaten

Bekijk geconfigureerde repositories, geïnstalleerde apps en werk alles bij:

```bash safe
flatpak remotes
flatpak list --app
```

```bash change
flatpak update
flatpak uninstall --unused
```

`flatpak uninstall --unused` verwijdert oude runtimes die door geen enkele applicatie meer gebruikt worden en bespaart vaak gigabytes aan schijfruimte.

### Sandboxrechten bekijken en aanpassen

Controleer welke bestanden, apparaten en netwerktoegang een Flatpak-app mag gebruiken:

```bash safe
flatpak info --show-permissions org.mozilla.firefox
```

Voorbeelduitvoer (ingekort):

```output
[Context]
shared=network;ipc;
sockets=x11;wayland;pulseaudio;
devices=dri;
filesystems=xdg-download;
```

Met `flatpak override` pas je permissies aan zonder de applicatie zelf te wijzigen. Gebruik `--user` voor wijzigingen voor de huidige gebruiker of `sudo` voor het hele systeem:

```bash change
# Toegang tot thuisdirectory intrekken en alleen één map toestaan
flatpak override --user --nofilesystem=home --filesystem=~/Documenten:ro org.libreoffice.LibreOffice

# Alle eigen overrides bekijken of terugzetten naar standaard
flatpak override --user --show org.libreoffice.LibreOffice
flatpak override --user --reset org.libreoffice.LibreOffice
```

## Snap beheren

### Pakketten, updates en uitstel

Bekijk geïnstalleerde snaps en controleer of voer updates uit:

```bash safe
snap list
snap refresh --list
```

```bash change admin
sudo snap refresh
```

Omdat `snapd` standaard meerdere keren per dag automatisch updatet, kun je op werkstations of servers updates tijdelijk pauzeren (of een eerdere versie terugzetten als een update problemen geeft):

```bash change admin
# Automatische updates voor één pakket 72 uur uitstellen
sudo snap refresh --hold=72h firefox

# Terugkeren naar de vorige geïnstalleerde revisie
sudo snap revert firefox

# Maximaal 2 oude revisies per snap bewaren (bespaart schijfruimte)
sudo snap set system refresh.retain=2
```

### Snap-interfaces (sandboxrechten) beheren

Snap gebruikt *plugs* en *slots* (interfaces) om toegang tot bijvoorbeeld webcam, verwijderbare opslag of het netwerk te regelen. Bekijk de huidige koppelingen van een pakket:

```bash safe
snap connections firefox
```

Koppel een interface los om rechten in te perken, of koppel deze juist aan als een app extra toegang nodig heeft:

```bash change admin
sudo snap disconnect firefox:camera
sudo snap connect firefox:removable-media
```

> [!LET OP] Snaps die met `--classic` zijn geïnstalleerd (zoals sommige IDE's of beheertools) draaien **zonder** sandbox-isolatie en hebben dezelfde toegangsrechten als reguliere systeemprogramma's. Controleer de kolom `Notes` in `snap list` op `classic`.

## Veelgemaakte fouten

- **Flatpak `--user` versus systeem-installatie door elkaar halen**: Een `flatpak override --user` heeft wel effect op een systeembreed geïnstalleerde app voor jouw gebruiker, maar `flatpak update --user` werkt alleen gebruikers-installaties bij. Gebruik `flatpak update` zonder vlag om beide bij te werken.
- **Volle schijf door oude Snap-revisies**: `snapd` bewaart oude versies in `/var/lib/snapd/snaps/`. Verlaag `refresh.retain` naar `2` (het minimum) als opslag schaars is.

---
id: lnx12-needrestart-herstart-nodig-detecteren
title: Services en kernels detecteren die na updates herstart moeten worden met needrestart
category: linux
subcategory: Pakketbeheer
description: Gebruik needrestart op Debian en Ubuntu en dnf needs-restarting op RHEL-systemen om processen met verouderde bibliotheken en verouderde kernels op te sporen.
kind: procedure
platform: Debian / Ubuntu / RHEL
difficulty: gemiddeld
tech: [Linux, APT, DNF, systemd, Patching]
tags: [needrestart, patching, reboot, services, security, monitoring]
wp: [B1-K1-W2, P2-K1-W1]
related: [lnx12-unattended-upgrades-ubuntu-automatisch, lnx12-dnf-automatic-rhel-rocky-patching, lnx12-livepatch-kernel-updates-zonder-reboot]
status: unverified
---

# Services en kernels detecteren die na updates herstart moeten worden met needrestart

Het installeren van een beveiligingsupdate (zoals voor `openssl`, `glibc` of de Linux-kernel) vervangt de bestanden op schijf, maar **draaiende processen** blijven de oude versies in het werkgeheugen gebruiken totdat de service of server opnieuw is gestart. Zolang die herstart niet heeft plaatsgevonden, is het systeem vaak nog steeds kwetsbaar. Met `needrestart` (Debian/Ubuntu) en `dnf needs-restarting` (RHEL/Rocky) spoor je deze processen betrouwbaar op.

## Installatie en handmatig gebruik op Debian en Ubuntu

Op Ubuntu Server 22.04 en nieuwer is `needrestart` standaard aanwezig; op Debian installeer je het pakket handmatig:

```bash change admin
sudo apt update
sudo apt install -y needrestart
```

Gebruik de vlag `-r` om te bepalen wat `needrestart` doet:

- `-r l`: alleen lijst tonen (*list*), niets herstarten.
- `-r i`: interactief vragen welke services herstart moeten worden.
- `-r a`: gedetecteerde services automatisch herstarten.

Alleen controleren zonder iets te wijzigen:

```bash safe admin
sudo needrestart -r l
```

Voorbeelduitvoer:

```output
Scanning processes...
Scanning candidates...
Scanning linux images...

Pending kernel upgrade!

Running kernel version:
  6.8.0-49-generic

Diagnostics:
  The currently running kernel version is 6.8.0-49-generic which is not the expected kernel version 6.8.0-51-generic.

Services to be restarted:
 systemctl restart nginx.service
 systemctl restart postgresql@16-main.service
```

## Modus voor scripts en monitoring

Met de batch-modus (`-b`) geeft `needrestart` machine-leesbare uitvoer die geschikt is voor monitoring (zoals Zabbix, Nagios of Ansible):

```bash safe admin
sudo needrestart -b
```

Voorbeelduitvoer:

```output
NEEDRESTART-VER: 3.6
NEEDRESTART-KCUR: 6.8.0-49-generic
NEEDRESTART-KEXP: 6.8.0-51-generic
NEEDRESTART-KSTA: 3
NEEDRESTART-SVC: nginx.service
```

De kernelstatus `NEEDRESTART-KSTA` betekent: `1` = actueel, `2` = ABI-wijziging/oude kernel, `3` = nieuwe kernel beschikbaar (herstart nodig).

## Gedrag aanpassen in /etc/needrestart/needrestart.conf

`needrestart` haakt automatisch in na elke `apt upgrade`. Om te voorkomen dat kritieke diensten (zoals databases of display managers) onverwacht automatisch worden herstart, of om juist op headless servers volledig automatisch te herstarten, maak je een drop-in bestand aan in `/etc/needrestart/conf.d/99-local.conf`:

```conf
# Modus: 'l' (alleen melden), 'i' (interactief), 'a' (automatisch)
$nrconf{restart} = 'a';

# Sluit kritieke services uit van automatische herstart (regex -> 0)
$nrconf{override_rc} = {
    qr(^postgresql) => 0,
    qr(^mariadb) => 0,
    qr(^docker\.service$) => 0,
};
```

> [!WAARSCHUWING] Pas op met `$nrconf{restart} = 'a'` op databaseservers of clusters zonder uitsluitingen in `override_rc`. Een ongeplande herstart van `postgresql` of `corosync` midden op de dag kan directe downtime of een failover veroorzaken.

## Equivalent op RHEL, Rocky Linux en AlmaLinux

Op RPM-gebaseerde distributies gebruik je de plugin `needs-restarting` uit het pakket `dnf-utils`:

```bash change admin
sudo dnf install -y dnf-utils
```

Controleer apart of een volledige reboot nodig is (`-r`) en welke individuele services herstart moeten worden (`-s`):

```bash safe
dnf needs-restarting -r
dnf needs-restarting -s
```

Voorbeelduitvoer van `dnf needs-restarting -s`:

```output
nginx.service
sshd.service
```

## Veelgemaakte fouten

- **Uitvoeren zonder `sudo`**: Zonder root-rechten kan `needrestart` `/proc/<pid>/maps` van andere gebruikers niet uitlezen en mist het daardoor systeemservices.
- **Verwarring over containers**: Processen in Docker- of Podman-containers kunnen in oudere `needrestart`-versies ten onrechte als host-services worden gemeld als containerdetectie is uitgeschakeld. Controleer `$nrconf{blacklist_rc}` als dit speelt.

> [!INFO] Zelf handmatig zien welke processen nog verwijderde bibliotheken openhouden? Dat kan ook zonder extra tools met `sudo lsof +c 0 | grep 'DEL.*lib'`.

---
id: lnx12-livepatch-kernel-updates-zonder-reboot
title: Linux kernel-beveiligingspatches toepassen zonder herstart met livepatching
category: linux
subcategory: Pakketbeheer
description: Pas kritieke Linux kernel-beveiligingspatches toe zonder het systeem te herstarten met Canonical Livepatch op Ubuntu en kpatch op RHEL.
kind: procedure
platform: Ubuntu / RHEL / Rocky Linux
difficulty: gevorderd
tech: [Linux, Kernel, Livepatch, Ubuntu, RHEL]
tags: [livepatch, kernel, kpatch, patching, uptime, security]
wp: [B1-K1-W2, P2-K2-W1]
related: [lnx12-needrestart-herstart-nodig-detecteren, lnx12-unattended-upgrades-ubuntu-automatisch, lnx12-dnf-automatic-rhel-rocky-patching]
status: unverified
---

# Linux kernel-beveiligingspatches toepassen zonder herstart met livepatching

Een nieuwe Linux-kernel wordt normaal gesproken pas actief na een volledige herstart. Op bedrijfskritieke servers met strikte beschikbaarheidseisen is een onmiddellijke reboot buiten het onderhoudsvenster niet altijd haalbaar. Met **kernel livepatching** worden beveiligingsfixes voor kritieke en hoge CVE's rechtstreeks in het geheugen van de draaiende kernel geladen door kwetsbare kernelfuncties via `ftrace` om te leiden naar gepatchte functies.

## Wat livepatching wel en niet doet

Livepatching is bedoeld om de tijd tussen het uitkomen van een kritieke kernel-CVE en je eerstvolgende geplande onderhoudsvenster veilig te overbruggen. Het vervangt periodieke herstarts **niet** volledig:

- **Wel ondersteund**: kritieke en hoge beveiligingspatches voor de ondersteunde distributie-kernel.
- **Niet ondersteund**: upgrades naar een nieuwe kernelversie, nieuwe hardware-drivers, bugfixes met lage prioriteit of wijzigingen aan kern-datastructuren die niet veilig live omgeleid kunnen worden.

## Ubuntu: Canonical Livepatch via Ubuntu Pro

Op Ubuntu LTS-systemen is Canonical Livepatch onderdeel van Ubuntu Pro (gratis voor persoonlijk gebruik tot 5 machines; commercieel voor zakelijke omgevingen).

Koppel het systeem aan Ubuntu Pro met je token en schakel `livepatch` in:

```bash change admin
sudo apt update
sudo apt install -y ubuntu-pro-client
sudo pro attach <JOUW-UBUNTU-PRO-TOKEN>
sudo pro enable livepatch
```

Controleer vervolgens de status en toegepaste patches:

```bash safe admin
sudo canonical-livepatch status --verbose
```

Voorbeelduitvoer:

```output
last check: 12 minutes ago
kernel: 6.8.0-49.49-generic
server check-in: succeeded
kernel state: ✓ kernel series 6.8 is covered by Livepatch
patch state: ✓ all applicable livepatch modules inserted
patch version: 108.1
```

Wil je direct handmatig controleren op nieuwe livepatches zonder op de periodieke timer te wachten:

```bash change admin
sudo canonical-livepatch refresh
```

## RHEL: Kernel Live Patching met kpatch

Op Red Hat Enterprise Linux (met een geldige RHEL-subscription die livepatching bevat) gebruik je `kpatch` en de `kpatch-dnf` plugin.

Installeer de benodigde pakketten en schakel automatische kpatch-updates voor de huidige kernel in:

```bash change admin
sudo dnf install -y kpatch kpatch-dnf
sudo dnf kpatch auto
```

Toon de momenteel geladen kpatch-modules:

```bash safe admin
sudo kpatch list
```

Voorbeelduitvoer:

```output
Loaded patch modules:
kpatch_5_14_0_427_13_1_el9_4_1_1 [enabled]

Installed patch modules:
kpatch_5_14_0_427_13_1_el9_4_1_1 (5.14.0-427.13.1.el9_4.x86_64)
```

> [!INFO] Op klonen zoals Rocky Linux en AlmaLinux is Red Hat's eigen kpatch-feed niet standaard inbegrepen; daar wordt in de praktijk vaak gekozen voor een commerciële livepatch-dienst (zoals TuxCare KernelCare) of een rolling-reboot-strategie in een cluster.

## Verificatie op kernelniveau

Onafhankelijk van de gebruikte tooling kun je direct in `sysfs` controleren welke livepatches actief zijn in de draaiende kernel:

```bash safe
ls -la /sys/kernel/livepatch/
uname -r
```

Let op dat `uname -r` het oorspronkelijke versienummer van de gestarte kernel blijft tonen, ook nadat livepatches zijn geladen. Controleer voor compliance-audits daarom altijd zowel `uname -r` als de uitvoer van `canonical-livepatch status` of `kpatch list`.

## Veelgemaakte fouten en aandachtspunten

- **Nooit meer herstarten**: Een kernel blijft slechts een beperkte periode binnen het livepatch-supportvenster van de leverancier. Plan daarom alsnog periodieke reboots (bijvoorbeeld maandelijks of per kwartaal) om op een recente basis-kernel te blijven.
- **Niet-ondersteunde kernel-variant**: Livepatching werkt alleen op de officiële standaard-kernels van de distributie (geen zelf gecompileerde kernels of willekeurige mainline-kernels).
- **Vergeten van user-space updates**: Kernel livepatching dicht alleen kernel-kwetsbaarheden. Bibliotheken zoals `openssl` of `glibc` vereisen nog steeds het herstarten van de betreffende services.

> [!TIP] Combineer livepatching voor de kernel met `needrestart` of `dnf needs-restarting -s` voor user-space services, zodat je zowel de kernel als draaiende applicaties actueel houdt zonder onnodige server-reboots.
