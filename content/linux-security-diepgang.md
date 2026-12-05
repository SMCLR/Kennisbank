---
id: linux-pam-authenticatie-faillock-wachtwoordbeleid
title: Linux PAM beveiligen: authenticatie, pam_pwquality en pam_faillock
category: security
subcategory: Linux-security
description: De opbouw van Pluggable Authentication Modules (/etc/pam.d/) begrijpen, wachtwoordcomplexiteit afdwingen met pam_pwquality, brute-force aanmeldingen blokkeren met pam_faillock en zelfbuitensluiting voorkomen.
kind: procedure
platform: Linux (Ubuntu 22.04/24.04 LTS, Debian 12, RHEL/Rocky 9)
version: Linux-PAM 1.4/1.5+ (pam_faillock vervangt het verouderde pam_tally2)
difficulty: gevorderd
tech: [Linux, PAM, pam_pwquality, pam_faillock, Authenticatie]
tags: [pam, /etc/pam.d, authenticatie, auth, account, password, session, pam_pwquality, pwquality.conf, wachtwoordbeleid, wachtwoordcomplexiteit, pam_faillock, faillock, faillock.conf, lockout, account lockout, brute force, pam-auth-update, authselect, unlock, reset, buitensluiting, hardening, linux]
wp: [B1-K2-W1, B1-K2-W2, P2-K2-W1]
related: [linux-security-authentication-pam-stack-review, linux-security-failed-login-lockout-policy, wachtwoordrichtlijnen-nist-wachtwoordmanager, linux-fail2ban-ssh-bescherming, ssh-hardening, inlogaanvallen-brute-force-spraying-herkennen]
rights: Root of sudo vereist voor het wijzigen van PAM-configuratie en het beheren van vergrendelde accounts
status: official
errorcodes: [Authentication failure, Account locked due to failed logins, BAD PASSWORD, Permission denied]
source: Linux-PAM System Administrators' Guide | https://www.linux-pam.org/Linux-PAM-html/Linux-PAM_SAG.html | official | niet live gecontroleerd (2026-12)
source: pam_faillock(8) man-pagina (Debian) | https://manpages.debian.org/bookworm/libpam-modules/pam_faillock.8.en.html | official | niet live gecontroleerd (2026-12)
source: pam_pwquality(8) man-pagina (Debian) | https://manpages.debian.org/bookworm/libpam-pwquality/pam_pwquality.8.en.html | official | niet live gecontroleerd (2026-12)
---

## Doel

Op Linux verzorgt **PAM (Pluggable Authentication Modules)** de centrale authenticatie voor diensten zoals `sshd`, `sudo`, `su`, `login` en `passwd`. In plaats van dat elke applicatie eigen wachtwoord- en lockoutlogica bouwt, doorloopt de applicatie een modulaire keten in `/etc/pam.d/`. Met een goed ingerichte PAM-stack dwing je sterke wachtwoorden af (`pam_pwquality`) en rem je brute-force inlogpogingen automatisch af met tijdelijke accountvergrendeling (`pam_faillock`).

## Wanneer gebruik je dit?

- Je wilt op een Linux-server een centraal wachtwoordbeleid afdwingen bij het aanmaken of wijzigen van lokale gebruikerswachtwoorden.
- Je wilt herhaalde mislukte aanmeldingen via console, `sudo` of SSH per account tijdelijk blokkeren naast netwerkbescherming zoals Fail2ban.
- Een gebruiker of beheerder is vergrendeld na te veel foutieve pogingen en je moet de oorzaak inzien en het account veilig vrijgeven.
- Je moet een PAM-wijziging doorvoeren zonder het risico jezelf permanent buiten te sluiten.

## Opbouw van `/etc/pam.d/`

Elke dienst heeft een eigen configuratiebestand in `/etc/pam.d/` (bijvoorbeeld `/etc/pam.d/sshd` of `/etc/pam.d/sudo`), dat vaak gezamenlijke bestanden insluit (`@include common-auth` op Debian/Ubuntu of `include system-auth` op RHEL/Rocky). Een regel heeft de vorm: `type control module-pad [argumenten]`.

### De vier moduletypen

| Type | Taak in de authenticatieketen | Voorbeeld |
|---|---|---|
| `auth` | Verifieert de identiteit van de gebruiker (wachtwoord, MFA, telling mislukte pogingen) | `pam_unix.so`, `pam_faillock.so` |
| `account` | Controleert of het account mag inloggen (verlopen, vergrendeld, tijdslimieten) | `pam_faillock.so`, `pam_unix.so` |
| `password` | Regelt het wijzigen van wachtwoorden (complexiteit, geschiedenis, opslag) | `pam_pwquality.so`, `pam_unix.so` |
| `session` | Voert taken uit bij het openen en sluiten van een sessie (homedir, limieten, logging) | `pam_limits.so`, `pam_mkhomedir.so` |

### Belangrijkste control flags

| Control flag | Gedrag bij slagen of falen |
|---|---|
| `required` | Moet slagen. Bij falen loopt de rest van de keten nog wel door (verbergt welk deel faalde), maar de einduitkomst is altijd weigering. |
| `requisite` | Moet slagen en stopt bij falen **direct** met het doorlopen van de verdere modules. |
| `sufficient` | Als deze module slaagt (en geen eerdere `required`-module faalde), stopt de keten direct met succes. Falen wordt genegeerd. |
| `optional` | Alleen doorslaggevend als het de enige module van dat type is; meestal gebruikt voor logging of extra meldingen. |
| `[success=1 default=ignore]` | Uitgebreide syntaxis die precies bepaalt hoeveel regels worden overgeslagen of wanneer direct wordt afgebroken (`default=die`). |

## Voorkomen dat je jezelf buitensluit

Een enkele typefout in `/etc/pam.d/` kan ervoor zorgen dat zowel SSH als `sudo` elke aanmelding weigeren. Volg daarom altijd deze veiligheidsprocedure voordat je iets aanpast:

1. Open een **tweede aparte SSH-sessie** naar de server en schakel daarin direct over naar een actieve root-shell met `sudo -i`. Raak deze noodsessie niet aan totdat alle tests geslaagd zijn.
2. Maak een tijdgestempelde back-up van `/etc/pam.d/` en `/etc/security/`.
3. Test elke wijziging altijd in een **derde, nieuwe terminal** (zowel een normale SSH-login als `sudo -v` en `passwd`).

```bash change admin
# Tweede sessie openhouden als root-noodshell (voer dit uit in een apart venster)
sudo -i

# Back-up maken vóór elke PAM-wijziging
sudo cp -a /etc/pam.d /root/pam.d-backup-$(date +%F)
sudo cp -a /etc/security /root/security-backup-$(date +%F)
```

Huidige PAM-bestanden veilig inspecteren zonder iets te wijzigen:

```bash safe admin
# Belangrijkste PAM-bestanden bekijken (Debian/Ubuntu)
ls -la /etc/pam.d/
cat /etc/pam.d/common-auth /etc/pam.d/common-password
```

## Wachtwoordcomplexiteit met `pam_pwquality`

Op Debian en Ubuntu installeer je `libpam-pwquality`, waardoor `pam_pwquality.so` via `pam-auth-update` aan de wachtwoordketen wordt toegevoegd. Op RHEL/Rocky is `libpwquality` standaard aanwezig.

```bash change admin
# Installeren op Ubuntu/Debian
sudo apt update
sudo apt install libpam-pwquality
```

Bewerk vervolgens `/etc/security/pwquality.conf` (of maak een drop-in bestand in `/etc/security/pwquality.conf.d/99-beleid.conf` als jouw versie drop-ins ondersteunt). Let op het teken bij de `*credit`-parameters: een **negatieve waarde** verplicht een minimumaantal tekens van die klasse, terwijl een positieve waarde alleen bonuspunten geeft voor de lengte.

```ini change admin
# /etc/security/pwquality.conf (relevante regels)
minlen = 14
minclass = 3
dcredit = -1
ucredit = -1
lcredit = -1
ocredit = 0
difok = 4
maxrepeat = 3
dictcheck = 1
enforcing = 1
enforce_for_root
```

| Parameter | Betekenis |
|---|---|
| `minlen = 14` | Minimale wachtwoordlengte van 14 tekens (sluit aan op moderne wachtwoordzinnen) |
| `minclass = 3` | Vereist tekens uit minstens 3 van de 4 klassen (kleine letters, hoofdletters, cijfers, symbolen) |
| `dcredit = -1` | Verplicht minstens 1 cijfer (`ucredit = -1` = 1 hoofdletter, `lcredit = -1` = 1 kleine letter) |
| `difok = 4` | Minstens 4 tekens moeten verschillen van het vorige wachtwoord |
| `maxrepeat = 3` | Maximaal 3 identieke tekens direct achter elkaar (blokkeert bijvoorbeeld `aaaa`) |
| `dictcheck = 1` | Weigert woorden uit woordenboeken of varianten van de gebruikersnaam |
| `enforce_for_root` | Dwingt de controle ook af wanneer `root` via `passwd` een wachtwoord wijzigt |

## Account lockout met `pam_faillock`

`pam_faillock` houdt mislukte aanmeldingen per gebruiker bij in `/run/faillock` (of `/var/run/faillock`) en vergrendelt een account tijdelijk zodra de drempel wordt overschreden.

Stel het beleid centraal in via `/etc/security/faillock.conf`:

```ini change admin
# /etc/security/faillock.conf
deny = 5
fail_interval = 900
unlock_time = 600
audit
silent
```

- `deny = 5`: vergrendel het account na 5 mislukte pogingen.
- `fail_interval = 900`: tel mislukte pogingen binnen een venster van 900 seconden (15 minuten).
- `unlock_time = 600`: ontgrendel het account automatisch na 600 seconden (10 minuten). Zet dit liever niet op `0` (permanent vergrendeld) zonder duidelijke helpdeskprocedure, om Denial of Service door aanvallers te voorkomen.
- `audit`: schrijf de gebruikersnaam ook weg naar de auditlogs als de gebruiker niet bestaat.
- `silent`: toon geen extra mededeling die een aanvaller bevestigt dat een account bestaat of vergrendeld is.

### Activeren per distributie

Op **RHEL/Rocky Linux 9** activeer je `pam_faillock` uitsluitend via `authselect`, nooit door handmatig in de beheerde bestanden te schrijven:

```bash change admin
# Huidige authselect-profiel bekijken
sudo authselect current

# Faillock-functie inschakelen en toepassen
sudo authselect enable-feature with-faillock
sudo authselect apply-changes
```

Op **Ubuntu/Debian** beheer je PAM-modules via profielen in `/usr/share/pam-configs/` en het commando `pam-auth-update`, zodat systeemupdates je instellingen niet overschrijven. Een volledige `pam_faillock`-configuratie vereist drie haken: `preauth` vóór `pam_unix.so` in `auth`, `authfail` direct na mislukking in `auth`, en `pam_faillock.so` in `account`.

```text change admin
# /usr/share/pam-configs/faillock
Name: Enforce failed login attempt counter
Default: no
Priority: 0
Auth-Type: Primary
Auth:
    [default=die] pam_faillock.so authfail
Auth-Initial:
    [default=die] pam_faillock.so authfail
Account-Type: Primary
Account:
    required pam_faillock.so
```

Maak daarnaast een profiel `/usr/share/pam-configs/faillock-notify` met hogere prioriteit voor de `preauth`-fase (zodat een al vergrendeld account direct vóór wachtwoordcontrole wordt tegengehouden) en activeer beide profielen met:

```bash change admin
# Profielen interactief of gecontroleerd activeren
sudo pam-auth-update
```

> [!VERIFIEER] De exacte volgorde en prioriteiten van `/usr/share/pam-configs/`-profielen verschillen tussen Ubuntu 22.04, Ubuntu 24.04 en Debian 12 (onder andere ten opzichte van `pam_unix` met prioriteit 256). Controleer na `pam-auth-update` altijd het resultaat in `/etc/pam.d/common-auth` en `/etc/pam.d/common-account` voordat je je noodsessie sluit.

## Vergrendelde accounts bekijken en vrijgeven

Status van mislukte aanmeldingen opvragen (alleen lezen):

```bash safe admin
# Alle geregistreerde mislukte pogingen tonen
sudo faillock

# Pogingen voor één specifieke gebruiker bekijken
sudo faillock --user jansen
```

Voorbeelduitvoer (waarden verschillen per omgeving):

```text output
jansen:
When                Type  Source                                           Valid
2026-12-01 14:12:04 RHOST 198.51.100.42                                        V
2026-12-01 14:12:11 RHOST 198.51.100.42                                        V
2026-12-01 14:12:19 RHOST 198.51.100.42                                        V
2026-12-01 14:12:25 RHOST 198.51.100.42                                        V
2026-12-01 14:12:33 RHOST 198.51.100.42                                        V
```

Een `V` in de kolom `Valid` betekent dat de poging nog binnen `fail_interval` valt en meetelt. Na 5 geldige regels is gebruiker `jansen` vergrendeld. Controleer eerst of het om een legitieme gebruiker gaat (en niet om een lopende aanval) en geef het account daarna vrij:

```bash change admin
# Teller voor gebruiker jansen resetten en account direct vrijgeven
sudo faillock --user jansen --reset
```

## Veelvoorkomende fouten

- **Geen open root-sessie bij PAM-wijzigingen**: een verkeerde regel in `common-auth` of `system-auth` blokkeert alle nieuwe logins en `sudo`-aanroepen. Zonder open root-shell moet je de server herstarten in rescue- of single-user-modus.
- **Handmatig `common-auth` bewerken op Ubuntu/Debian**: bij een volgende pakketupdate kan `pam-auth-update` handmatige wijzigingen overschrijven of weigeren uit te voeren.
- **Positieve in plaats van negatieve `dcredit`/`ucredit` waarden**: `dcredit = 1` verplicht geen cijfer, maar geeft slechts een lengtekrediet; gebruik `dcredit = -1` om minstens één cijfer af te dwingen.
- **`even_deny_root` inschakelen zonder plan**: als een aanvaller (of een foutief script) root-aanmeldingen probeert, kun je het lokale `root`-account buitensluiten. Gebruik bij noodzaak altijd een korte `root_unlock_time` en schakel directe SSH-rootlogin uit.
- **Vergeten dat SSH-sleutelauthenticatie PAM-`auth` overslaat**: `pam_faillock` telt wachtwoordpogingen via PAM-`auth`, terwijl publieke SSH-sleutels alleen de `account`- en `session`-fase doorlopen.

## Controle achteraf

- Test met een testaccount het instellen van een te kort of zwak wachtwoord (`passwd`) en controleer of `pam_pwquality` het weigert met `BAD PASSWORD`.
- Simuleer op het testaccount 5 mislukte aanmeldingen, controleer met `sudo faillock --user testgebruiker` of alle 5 pogingen met `V` verschijnen en test dat de 6e poging met het juiste wachtwoord toch geweigerd wordt.
- Geef het testaccount vrij met `sudo faillock --user testgebruiker --reset` en bevestig dat inloggen en `sudo` weer direct werken in een nieuwe sessie voordat je de root-noodshell sluit.

## Waarschuwingen

> [!GEVAAR] Sluit je tweede root-sessie pas nadat je in een derde, nieuw geopende SSH-sessie succesvol hebt ingelogd én `sudo` hebt getest. Als de nieuwe sessie faalt, herstel je direct je back-up met `cp -a /root/pam.d-backup-*/* /etc/pam.d/`.

> [!LET OP] `pam_faillock` vervangt het oude `pam_tally2` dat in moderne Linux-PAM-versies is verwijderd. Kopieer daarom geen verouderde handleidingen met `pam_tally2.so`; een niet-bestaande `required`-module sluit onmiddellijk alle gebruikers buiten.

---
id: linux-kernel-hardening-sysctl-beveiliging
title: Linux kernel-hardening met sysctl: geheugen- en netwerkbeveiliging
category: security
subcategory: Hardening
description: Kernelparameters voor geheugenisolatie, procesbescherming en netwerkbeveiliging configureren in /etc/sysctl.d/99-hardening.conf, toepassen met sysctl --system en controleren met sysctl -a.
kind: procedure
platform: Linux (Ubuntu 22.04/24.04 LTS, Debian 12, RHEL/Rocky 9)
version: Linux-kernel 5.15/6.x met procps en systemd-sysctl
difficulty: gevorderd
tech: [Linux, sysctl, Kernel, Netwerk, Hardening]
tags: [sysctl, kernel, hardening, /etc/sysctl.d, 99-hardening.conf, proc, aslr, randomize_va_space, kptr_restrict, dmesg_restrict, ptrace_scope, yama, tcp_syncookies, syn flood, rp_filter, accept_redirects, send_redirects, ip_forward, accept_source_route, log_martians, icmp, sysctl --system, sysctl -a, beveiliging]
wp: [B1-K2-W1, B1-K2-W2, P2-K2-W1]
related: [hardening-checklist-windows-linux, lynis-linux-audit-concept, cis-benchmarks-security-baselines, linux-systemd-sandboxing-hardening-directives, linux-capabilities-setcap-getcap-beveiliging, linux-firewall-icmp-policy]
rights: Uitlezen van veel parameters werkt zonder root; wijzigen met sysctl en schrijven in /etc/sysctl.d/ vereist root of sudo
status: official
errorcodes: [sysctl: cannot stat, permission denied on key, Invalid argument, Read-only file system]
source: Linux Kernel sysctl-documentatie | https://docs.kernel.org/admin-guide/sysctl/index.html | official | niet live gecontroleerd (2026-12)
source: sysctl(8) man-pagina (Debian) | https://manpages.debian.org/bookworm/procps/sysctl.8.en.html | official | niet live gecontroleerd (2026-12)
source: Linux Kernel IP Sysctl-referentie | https://docs.kernel.org/networking/ip-sysctl.html | official | niet live gecontroleerd (2026-12)
---

## Doel

De Linux-kernel biedt via het virtuele bestandssysteem `/proc/sys/` en het hulpmiddel `sysctl` directe controle over geheugenbescherming, procesisolatie en het gedrag van de TCP/IP-stack. Door gerichte kernelparameters blijvend vast te leggen in `/etc/sysctl.d/99-hardening.conf` maak je geheugenexploits, informatielekken, IP-spoofing, ICMP-redirects en SYN-floods aanzienlijk moeilijker.

## Wanneer gebruik je dit?

- Je richt een nieuwe Linux-server in volgens een security baseline zoals CIS Benchmarks of naar aanleiding van een Lynis-audit.
- Je wilt de kernel- en netwerkinstellingen van een productieserver controleren op zwakke standaardwaarden.
- Je wilt beveiligingsparameters beheren in een apart configuratiebestand dat pakketupdates veilig overleeft.

## Werking en laadvolgorde van `sysctl`

Elke `sysctl`-sleutel komt overeen met een bestand onder `/proc/sys/`. De sleutel `net.ipv4.tcp_syncookies` verwijst bijvoorbeeld naar `/proc/sys/net/ipv4/tcp_syncookies`.

Bij het opstarten (en bij `sysctl --system`) worden configuratiebestanden in alfabetische volgorde ingelezen uit onder meer:

1. `/usr/lib/sysctl.d/*.conf` (standaardwaarden van pakketten en het OS)
2. `/run/sysctl.d/*.conf` (tijdelijke runtime-configuratie)
3. `/etc/sysctl.d/*.conf` (lokale beheerinstellingen — hoogste prioriteit)
4. `/etc/sysctl.conf` (indien nog aanwezig op het systeem)

Als dezelfde parameter in meerdere bestanden staat, wint de **laatst gelezen** waarde (of het bestand met dezelfde naam in `/etc/sysctl.d/`). Daarom plaats je eigen hardeningregels in `/etc/sysctl.d/99-hardening.conf`.

## Huidige waarden inspecteren

Bekijk eerst wat er nu actief is voordat je iets wijzigt (alleen lezen):

```bash safe
# Alle actieve kernelparameters opvragen en filteren
sysctl -a 2>/dev/null | grep -E "randomize_va_space|kptr_restrict|dmesg_restrict|ptrace_scope"

# Specifieke netwerkparameters direct opvragen
sysctl net.ipv4.tcp_syncookies net.ipv4.ip_forward net.ipv4.conf.all.rp_filter net.ipv4.conf.all.accept_redirects

# Alleen de waarde tonen (handig voor scripts of checklists)
sysctl -n kernel.randomize_va_space
```

Om alle door pakketten en het OS ingestelde bestanden in de juiste volgorde te zien:

```bash safe admin
sudo sysctl --system --dry-run 2>/dev/null || ls -la /usr/lib/sysctl.d/ /etc/sysctl.d/
```

## Overzicht van belangrijke hardeningparameters

### Geheugen, kernel en procesisolatie

| Parameter | Aanbevolen | Beveiligingseffect |
|---|---|---|
| `kernel.randomize_va_space` | `2` | Volledige ASLR (Address Space Layout Randomization): randomiseert stack, heap en bibliotheken tegen geheugenexploits |
| `kernel.kptr_restrict` | `2` | Verbergt kernel-geheugenadressen (bijv. in `/proc/kallsyms`) voor niet-geprivilegieerde gebruikers en beperkt exploit-ontwikkeling |
| `kernel.dmesg_restrict` | `1` | Voorkomt dat gewone gebruikers met `dmesg` gevoelige kernel- en hardwaremeldingen kunnen lezen |
| `kernel.yama.ptrace_scope` | `1` | Beperkt `ptrace` (procesgeheugen inspecteren/debuggen) zodat processen alleen directe eigen child-processen kunnen traceren |
| `fs.protected_hardlinks` | `1` | Voorkomt hardlink-aanvallen in gedeelde mappen zoals `/tmp` op bestanden waarvan je geen eigenaar bent |
| `fs.protected_symlinks` | `1` | Voorkomt symlink-volgaanvallen in wereld-schrijfbare sticky-bit mappen zoals `/tmp` |
| `kernel.unprivileged_bpf_disabled` | `1` | Schakelt `eBPF`-syscalls uit voor gewone gebruikers (beperkt een bekend aanvalsoppervlak in de kernel) |

### Netwerkstack (IPv4 en IPv6)

| Parameter | Aanbevolen | Beveiligingseffect |
|---|---|---|
| `net.ipv4.tcp_syncookies` | `1` | Beschermt de TCP-backlog tegen SYN-flood Denial of Service zonder legitieme verbindingen direct te verliezen |
| `net.ipv4.conf.all.rp_filter` / `default.rp_filter` | `1` | Strict Reverse Path Filtering: weigert pakketten die via een andere interface binnenkomen dan de retourroute (tegen IP-spoofing) |
| `net.ipv4.conf.all.accept_redirects` / `default` | `0` | Weigert ICMP-redirects die kwaadwillig de lokale routeringstabel kunnen manipuleren (ook voor `net.ipv6`) |
| `net.ipv4.conf.all.send_redirects` / `default` | `0` | Voorkomt dat een normale server (geen router) ICMP-redirects verstuurt |
| `net.ipv4.conf.all.accept_source_route` / `default` | `0` | Blokkeert source-routed pakketten waarbij de afzender zelf het routepad probeert af te dwingen |
| `net.ipv4.ip_forward` | `0` | Schakelt pakketdoorsturing tussen interfaces uit op standaard servers (alleen `1` op routers, VPN-gateways of container-hosts!) |
| `net.ipv4.icmp_echo_ignore_broadcasts` | `1` | Negeert ICMP-echo naar broadcast-adressen (tegen Smurf-versterkingsaanvallen) |
| `net.ipv4.conf.all.log_martians` / `default` | `1` | Logt pakketten met onmogelijke bronadressen in het kernellog voor detectie |

## Hardeningbestand aanmaken en toepassen

Maak `/etc/sysctl.d/99-hardening.conf` aan met parameters die passen bij de rol van de server. Controleer vóór het opnemen van `net.ipv4.ip_forward = 0` altijd of de server geen router, VPN-server, NAT-gateway of Docker/Kubernetes-host is.

```ini change admin
# /etc/sysctl.d/99-hardening.conf
# --- Geheugen- en kernelbeveiliging ---
kernel.randomize_va_space = 2
kernel.kptr_restrict = 2
kernel.dmesg_restrict = 1
kernel.yama.ptrace_scope = 1
kernel.unprivileged_bpf_disabled = 1
fs.protected_hardlinks = 1
fs.protected_symlinks = 1

# --- Netwerkbeveiliging (standaard server, geen router of Docker-host) ---
net.ipv4.ip_forward = 0
net.ipv4.tcp_syncookies = 1
net.ipv4.conf.all.rp_filter = 1
net.ipv4.conf.default.rp_filter = 1
net.ipv4.conf.all.accept_redirects = 0
net.ipv4.conf.default.accept_redirects = 0
net.ipv4.conf.all.secure_redirects = 0
net.ipv4.conf.default.secure_redirects = 0
net.ipv4.conf.all.send_redirects = 0
net.ipv4.conf.default.send_redirects = 0
net.ipv4.conf.all.accept_source_route = 0
net.ipv4.conf.default.accept_source_route = 0
net.ipv4.icmp_echo_ignore_broadcasts = 1
net.ipv4.icmp_ignore_bogus_error_responses = 1
net.ipv4.conf.all.log_martians = 1
net.ipv4.conf.default.log_martians = 1

# --- IPv6-redirects en source routing uitschakelen ---
net.ipv6.conf.all.accept_redirects = 0
net.ipv6.conf.default.accept_redirects = 0
net.ipv6.conf.all.accept_source_route = 0
net.ipv6.conf.default.accept_source_route = 0
```

Wil je eerst één parameter tijdelijk testen (verdwijnt na een herstart), gebruik dan `sysctl -w`. Om alle drop-ins blijvend te laden, gebruik je `sysctl --system`:

```bash change admin
# Eén parameter tijdelijk testen zonder bestand te wijzigen
sudo sysctl -w kernel.dmesg_restrict=1

# Alleen het nieuwe configuratiebestand direct testen en laden
sudo sysctl -p /etc/sysctl.d/99-hardening.conf

# Alle systeemconfiguraties in de juiste volgorde toepassen (zoals bij boot)
sudo sysctl --system
```

## Voorbeelduitvoer

Voorbeelduitvoer van het toepassen en controleren (waarden verschillen per omgeving):

```text output
* Applying /usr/lib/sysctl.d/50-default.conf ...
* Applying /etc/sysctl.d/99-hardening.conf ...
kernel.randomize_va_space = 2
kernel.kptr_restrict = 2
kernel.dmesg_restrict = 1
kernel.yama.ptrace_scope = 1
net.ipv4.ip_forward = 0
net.ipv4.tcp_syncookies = 1
net.ipv4.conf.all.rp_filter = 1
net.ipv4.conf.all.accept_redirects = 0
```

## Veelvoorkomende fouten

- **`net.ipv4.ip_forward = 0` op een Docker-, Podman-, KVM- of WireGuard-host**: container- en VPN-verkeer stopt direct met routeren omdat de host pakketten tussen virtuele bruggen en fysieke NIC's moet doorsturen. Laat `ip_forward` op zulke hosts op `1` en beperk verkeer met de firewall.
- **`rp_filter = 1` bij asymmetrische routing**: een server met meerdere netwerkinterfaces en meerdere gateways kan legitieme pakketten droppen bij strict mode (`1`). Gebruik op zulke systemen loose mode (`2`) na netwerktest.
- **Alleen `default` aanpassen en `all` vergeten (of omgekeerd)**: `default` geldt alleen voor **nieuw aangemaakte** interfaces; `all` geldt voor bestaande interfaces, maar bij sommige opties zoals `rp_filter` gebruikt de kernel het maximum van `all` en de specifieke interface. Stel daarom altijd zowel `all` als `default` in.
- **`sysctl: cannot stat /proc/sys/kernel/yama/ptrace_scope`**: de Yama LSM-module is in die specifieke kernel of container niet geladen, of je draait het commando binnen een onbevoorrechte container waar `/proc/sys` alleen-lezen is.
- **Monitoring- of debugtools blokkeren bij `ptrace_scope = 2`**: met waarde `1` werken reguliere tools zoals `strace` op eigen child-processen nog; bij waarde `2` kan zelfs een gebruiker zijn eigen proces niet meer debuggen zonder `CAP_SYS_PTRACE`.

## Controle achteraf

```bash safe
# Controleren of alle ingestelde waarden echt actief zijn in de kernel
sysctl kernel.randomize_va_space kernel.kptr_restrict kernel.dmesg_restrict kernel.yama.ptrace_scope
sysctl net.ipv4.ip_forward net.ipv4.tcp_syncookies net.ipv4.conf.all.rp_filter net.ipv4.conf.all.accept_redirects
```

- Test netwerkconnectiviteit, SSH en draaiende diensten (en eventuele containers of VPN-tunnels) direct na `sysctl --system`.
- Herstart bij voorkeur een testserver om te bevestigen dat de waarden ook na een reboot via `systemd-sysctl.service` behouden blijven en niet door een ander bestand worden overschreven.

## Waarschuwingen

> [!WAARSCHUWING] Zet `net.ipv4.ip_forward = 0` nooit blind aan op een productieserver zonder eerst met `sysctl net.ipv4.ip_forward` en `ip route` te controleren of de host router-, NAT-, VPN- of containerverkeer doorstuurt.

> [!VERIFIEER] Op nieuwere Debian- en RHEL-versies kan `/etc/sysctl.conf` ontbreken of leeg zijn omdat distributies volledig overstappen op `/etc/sysctl.d/*.conf`. Daarnaast ondersteunen niet alle kernels dezelfde parameters (zoals `kernel.yama.ptrace_scope` of `kernel.unprivileged_bpf_disabled`). Controleer uitvoer van `sudo sysctl --system` altijd op foutmeldingen.

---
id: linux-luks-schijfversleuteling-cryptsetup
title: Schijfversleuteling op Linux met LUKS2 en cryptsetup
category: security
subcategory: Linux-security
description: Schijven en partities versleutelen met LUKS2 en cryptsetup: aanmaken met luksFormat, openen en sluiten, koppelen via /etc/crypttab en /etc/fstab, key slots beheren en de LUKS-header veilig back-uppen.
kind: procedure
platform: Linux (Ubuntu 22.04/24.04 LTS, Debian 12, RHEL/Rocky 9)
version: cryptsetup 2.4+ met LUKS2 en Argon2id
difficulty: gevorderd
tech: [Linux, LUKS2, cryptsetup, dm-crypt, Encryptie]
tags: [luks, luks2, cryptsetup, dm-crypt, schijfversleuteling, disk encryption, luksformat, open, close, crypttab, fstab, keyslot, luksaddkey, lukschangekey, luksremovekey, luksdump, luksheaderbackup, luksheaderrestore, blkid, lsblk, mapper, encryptie, data at rest, herstel]
wp: [B1-K2-W1, B1-K2-W2, P2-K2-W1, P2-K2-W2]
related: [password-hashing-encryptie-symmetrisch-asymmetrisch, cryptografische-sleutels-levenscyclus, opslagmedia-veilig-sanitizen-afvoeren, windows-bitlocker-schijfversleuteling, bitlocker-herstelkeys-toegang-review, linux-systemd-emergency-mode-mount]
rights: Root of sudo vereist voor alle cryptsetup-, mkfs-, mount- en crypttab-bewerkingen
status: official
errorcodes: [Device is busy, No key available with this passphrase, Device is not a valid LUKS device, Cannot format device]
source: cryptsetup(8) man-pagina (Debian) | https://manpages.debian.org/bookworm/cryptsetup-bin/cryptsetup.8.en.html | official | niet live gecontroleerd (2026-12)
source: cryptsetup projectdocumentatie en FAQ | https://gitlab.com/cryptsetup/cryptsetup/-/wikis/FrequentlyAskedQuestions | official | niet live gecontroleerd (2026-12)
source: crypttab(5) man-pagina (Debian) | https://manpages.debian.org/bookworm/cryptsetup/crypttab.5.en.html | official | niet live gecontroleerd (2026-12)
---

## Doel

Met **LUKS2 (Linux Unified Key Setup versie 2)** en `cryptsetup` versleutel je volledige schijven, partities of LVM-volumes op blokniveau via de Linux-kernelmodule `dm-crypt`. Daarmee bescherm je opgeslagen gegevens (*data at rest*) wanneer een laptop wordt gestolen, een defecte serverschijf retour gaat naar de leverancier of een externe back-upschijf kwijtraakt.

## Wanneer gebruik je dit?

- Je richt een aparte datapartitie of externe back-upschijf in waarop persoonsgegevens, logbestanden of configuratiesecrets staan.
- Je wilt een extra herstelsleutel toevoegen aan een bestaande versleutelde Linux-partitie of een gecompromitteerd wachtwoord intrekken.
- Je wilt de LUKS-header veiligstellen zodat een beschadigde schijfsector het volume niet onherstelbaar maakt.

## Hoe LUKS2 werkt

LUKS2 gebruikt een **twee-laags sleutelmodel**:

1. De gegevens op de partitie worden versleuteld met één willekeurige **volume key** (master key, meestal `aes-xts-plain64`).
2. Deze volume key wordt versleuteld opgeslagen in de **LUKS-header** aan het begin van de partitie, in een of meer **key slots** (maximaal 32 bij LUKS2). Elk key slot wordt ontgrendeld door een wachtwoordzin of sleutelbestand via een sterke sleutelafleidingsfunctie (`argon2id`).

Dit model heeft twee grote gevolgen voor beheer:
- Je kunt wachtwoorden wijzigen, herstelsleutels toevoegen of oude wachtwoorden verwijderen zonder de terabytes aan data opnieuw te versleutelen.
- Als de **LUKS-header** wordt overschreven of beschadigt en je hebt geen header-back-up, is alle data op de partitie definitief verloren — zelfs als je het juiste wachtwoord nog weet.

## Stap 1: Doelpartitie controleren en installeren

Installeer `cryptsetup` indien nodig en controleer altijd dubbel welk blokapparaat je gaat versleutelen:

```bash safe
# Schijven, partities, bestandssystemen en mountpoints inventariseren
lsblk -f
```

```bash change admin
# Installeren op Ubuntu/Debian
sudo apt update
sudo apt install cryptsetup
```

## Stap 2: LUKS2-volume aanmaken (`luksFormat`)

Het onderstaande commando formatteert partitie `/dev/sdb1` als nieuw LUKS2-volume. **Alle bestaande gegevens op `/dev/sdb1` worden onherroepelijk gewist.**

```bash danger admin
# Partitie initialiseren als LUKS2-volume (vereist bevestiging met YES in hoofdletters)
sudo cryptsetup luksFormat --type luks2 /dev/sdb1
```

Kies een lange, unieke wachtwoordzin (bij voorkeur opgeslagen in de wachtwoordkluis van het beheerteam).

## Stap 3: Openen, bestandssysteem aanmaken en sluiten

Na `luksFormat` bestaat er nog geen bestandssysteem. Je opent het versleutelde volume onder een zelfgekozen mappernaam (hier `data_crypt`), waarna het ontsleutelde blokapparaat verschijnt als `/dev/mapper/data_crypt`:

```bash change admin
# Versleutelde partitie openen (vraagt om de wachtwoordzin)
sudo cryptsetup open /dev/sdb1 data_crypt

# Bestandssysteem aanmaken op het geopende mapper-apparaat (éénmalig bij nieuwe partitie!)
sudo mkfs.ext4 -L secure-data /dev/mapper/data_crypt

# Mountpoint aanmaken en koppelen
sudo mkdir -p /srv/secure
sudo mount /dev/mapper/data_crypt /srv/secure
```

Om een versleuteld volume weer netjes te ontkoppelen en te vergrendelen (bijvoorbeeld bij een externe back-upschijf):

```bash change admin
sudo umount /srv/secure
sudo cryptsetup close data_crypt
```

## Stap 4: Automatisch koppelen via `/etc/crypttab` en `/etc/fstab`

Gebruik in configuratiebestanden altijd de **UUID** in plaats van `/dev/sdb1`, omdat schijfletters na herstart of hardwarewijzigingen kunnen verschuiven. Let goed op het verschil tussen beide UUID's:

```bash safe admin
# UUID van de ONDERLIGGENDE versleutelde partitie (/dev/sdb1, TYPE="crypto_LUKS")
sudo blkid /dev/sdb1

# UUID van het bestandssysteem BINNEN het geopende volume (/dev/mapper/data_crypt)
sudo blkid /dev/mapper/data_crypt
```

In `/etc/crypttab` koppel je de mappernaam aan de UUID van de `crypto_LUKS`-partitie. Met `none` wordt tijdens het opstarten om een wachtwoord gevraagd; voeg `nofail` toe bij niet-kritieke datapartities zodat de server niet vastloopt in emergency mode als een schijf ontbreekt.

```text change admin
# /etc/crypttab
# <naam>     <UUID van /dev/sdb1 (crypto_LUKS)>          <sleutel>  <opties>
data_crypt   UUID=11111111-2222-3333-4444-555555555555   none       luks,nofail
```

In `/etc/fstab` koppel je vervolgens `/dev/mapper/data_crypt` aan het mountpoint:

```text change admin
# /etc/fstab
/dev/mapper/data_crypt  /srv/secure  ext4  defaults,nofail  0  2
```

Als een server zonder handmatige invoer bij herstart een datapartitie moet openen, kun je een sleutelbestand gebruiken — maar **alleen** als de rootpartitie zelf ook versleuteld is (of als je netwerkontgrendeling zoals Tang/Clevis of TPM2 gebruikt). Een sleutelbestand op een onversleutelde rootpartitie biedt namelijk geen bescherming bij diefstal van de hele server.

```bash change admin
# Map en sleutelbestand met sterke random data aanmaken en strikt afschermen
sudo mkdir -p /etc/luks-keys && sudo chmod 0700 /etc/luks-keys
sudo dd if=/dev/urandom of=/etc/luks-keys/data_crypt.key bs=64 count=1
sudo chmod 0400 /etc/luks-keys/data_crypt.key
sudo cryptsetup luksAddKey /dev/sdb1 /etc/luks-keys/data_crypt.key
```

## Stap 5: Key slots inspecteren en beheren

Bekijk metadata, encryptie-algoritme en actieve key slots zonder iets te wijzigen:

```bash safe admin
sudo cryptsetup luksDump /dev/sdb1
```

Voorbeelduitvoer (waarden verschillen per omgeving):

```text output
LUKS header information
Version:        2
Epoch:          4
Metadata area:  16384 [bytes]
Keyslots area:  16744448 [bytes]
UUID:           11111111-2222-3333-4444-555555555555
Data segments:
  0: crypt
        offset: 16777216 [bytes]
        length: (whole device)
        cipher: aes-xts-plain64
Keyslots:
  0: luks2
        Key:        512 bits
        PBKDF:      argon2id
  1: luks2
        Key:        512 bits
        PBKDF:      argon2id
```

Key slots toevoegen, wijzigen of verwijderen:

```bash change admin
# Tweede (herstel)wachtwoord toevoegen in een vrij key slot
sudo cryptsetup luksAddKey /dev/sdb1

# Bestaand wachtwoord wijzigen
sudo cryptsetup luksChangeKey /dev/sdb1
```

```bash danger admin
# Een specifiek wachtwoord definitief uit zijn key slot verwijderen (laat altijd minstens één geldige sleutel over!)
sudo cryptsetup luksRemoveKey /dev/sdb1

# Een specifiek slotnummer (bijv. slot 1) wissen zonder dat wachtwoord te kennen (vereist een ander geldig wachtwoord)
sudo cryptsetup luksKillSlot /dev/sdb1 1
```

## Stap 6: Header-back-up en herstelrisico's

Maak direct na het aanmaken én na wijzigingen in key slots een back-up van de LUKS-header en bewaar deze **buiten de versleutelde schijf** (in een beveiligde back-upkluis of versleuteld offline medium):

```bash change admin
# Header-back-up opslaan en strikt beveiligen
sudo cryptsetup luksHeaderBackup /dev/sdb1 --header-backup-file /root/sdb1-luks-header.img
sudo chmod 0600 /root/sdb1-luks-header.img
```

Alleen in een noodgeval bij een beschadigde header herstel je deze met `luksHeaderRestore`:

```bash danger admin
# NOODHERSTEL: overschrijft de huidige LUKS-header op /dev/sdb1 met de back-up
sudo cryptsetup luksHeaderRestore /dev/sdb1 --header-backup-file /root/sdb1-luks-header.img
```

Let op twee grote herstelrisico's rond header-back-ups:
- **Oude sleutels blijven werken via oude back-ups**: als je later een uitgelekt wachtwoord verwijdert met `luksRemoveKey`, bevat een oude header-back-up nog steeds dat oude key slot én dezelfde master key. Vernietig oude header-back-ups veilig wanneer een sleutel is ingetrokken, en maak een nieuwe back-up.
- **Geen volledige hercodering bij sleutelrotatie**: `luksRemoveKey` verwijdert alleen de toegang via dat wachtwoord, niet de onderliggende master key. Als een aanvaller ooit een kopie van de oude header én het oude wachtwoord had, blijft het volume kwetsbaar tot je een herversleuteling uitvoert (`cryptsetup reencrypt`) of data migreert naar een nieuw volume.

## Veelvoorkomende fouten

- **Verkeerde UUID in `/etc/crypttab`**: als je de ext4-UUID van `/dev/mapper/data_crypt` invult in plaats van de `crypto_LUKS`-UUID van `/dev/sdb1`, vindt het systeem het versleutelde apparaat niet bij boot.
- **Vergeten `nofail` bij optionele datapartities**: een fout in `/etc/crypttab` of een ontbrekende externe schijf laat `systemd` tijdens het opstarten stoppen in emergency mode.
- **Root- of vroege bootpartitie wijzigen zonder initramfs bij te werken**: wijzigingen in `/etc/crypttab` voor schijven die al tijdens de opstartfase nodig zijn, werken pas nadat de initramfs opnieuw is opgebouwd.
- **Laatste key slot verwijderen**: wis nooit een slot zonder eerst met `luksDump` te controleren of er een tweede getest key slot actief is.
- **`Device is busy` bij `cryptsetup close`**: er is nog een mountpoint of open bestand actief. Controleer met `mount | grep data_crypt` of `lsof /srv/secure` en koppel eerst netjes af met `umount`.

## Controle achteraf

```bash safe admin
# Status van het geopende mapper-apparaat controleren (cipher, sleutellengte, modus)
sudo cryptsetup status data_crypt

# Valideren of fstab-koppeling werkt zonder fouten
sudo mount -a
lsblk -f
```

## Waarschuwingen

> [!GEVAAR] `cryptsetup luksFormat` en `mkfs` wissen zonder genade alle bestaande data op het opgegeven apparaat. Controleer de exacte partitienaam altijd eerst met `lsblk -f` voordat je het commando uitvoert.

> [!WAARSCHUWING] Verlies je zowel alle geldige wachtwoorden/keyfiles als de LUKS-header, dan is herstel cryptografisch onmogelijk. Test een tweede herstelsleutel altijd voordat je de partitie in productie neemt en bewaar de header-back-up op een afgeschermde externe locatie.

> [!VERIFIEER] Wanneer `/etc/crypttab` een partitie bevat die al tijdens de vroege bootfase moet worden geopend, moet de initramfs opnieuw worden opgebouwd: op Ubuntu/Debian met `sudo update-initramfs -u`, en op RHEL/Rocky Linux met `sudo dracut --regenerate-all --force`. Ook kan de optie `luks` in `/etc/crypttab` per distributie en systemd-versie licht afwijkend worden verwerkt; test altijd met een gecontroleerde herstart.

---
id: linux-capabilities-setcap-getcap-beveiliging
title: Linux Capabilities beheren met getcap, setcap en getpcaps
category: security
subcategory: Hardening
description: Linux Capabilities gebruiken als veiliger alternatief voor SUID-root: rechten per bestand opvragen met getcap, gericht toekennen en verwijderen met setcap, processen inspecteren met getpcaps en risico's bij misconfiguratie herkennen.
kind: command
platform: Linux (Ubuntu 22.04/24.04 LTS, Debian 12, RHEL/Rocky 9)
version: libcap 2.44+ (getcap, setcap, getpcaps, capsh)
difficulty: gevorderd
tech: [Linux, Capabilities, setcap, getcap, Hardening]
tags: [capabilities, setcap, getcap, getpcaps, capsh, suid, setuid, least privilege, cap_net_bind_service, cap_net_raw, cap_dac_override, cap_sys_admin, cap_setuid, /proc/pid/status, capeff, capprm, capinh, capbnd, privilege escalation, xattr, hardening, linux]
wp: [B1-K2-W1, B1-K2-W2, P2-K2-W1]
related: [cia-triad-least-privilege, linux-file-capabilities-audit, linux-security-file-capability-drift, linux-security-suid-inventory, linux-gewijzigde-bestanden-suid-onderzoek, linux-systemd-sandboxing-hardening-directives]
rights: Opvragen van afzonderlijke bestanden en eigen processen kan zonder root; volledig scannen en wijzigen met setcap vereist root of sudo
status: official
errorcodes: [Operation not permitted, Failed to set capabilities, Invalid argument, command not found]
source: capabilities(7) man-pagina (Linux man-pages) | https://man7.org/linux/man-pages/man7/capabilities.7.html | official | niet live gecontroleerd (2026-12)
source: setcap(8) en getcap(8) man-pagina's (Debian) | https://manpages.debian.org/bookworm/libcap2-bin/setcap.8.en.html | official | niet live gecontroleerd (2026-12)
source: getpcaps(8) man-pagina (Debian) | https://manpages.debian.org/bookworm/libcap2-bin/getpcaps.8.en.html | official | niet live gecontroleerd (2026-12)
---

## Doel

Traditioneel kende Linux bij bestandsrechten een alles-of-niets-model: een programma draaide óf als gewone gebruiker, óf via het SUID-bit volledig als `root` (UID 0). Met **Linux Capabilities** splitst de kernel de macht van `root` op in tientallen afzonderlijke deelrechten. Zo kan een webserver bijvoorbeeld poort 443 openen (`CAP_NET_BIND_SERVICE`) zonder dat het proces toegang krijgt tot de rest van het systeem.

## Wanneer gebruik je dit?

- Je wilt een eigen applicatie of service laten luisteren op een geprivilegieerde poort (onder 1024) zonder die als `root` te draaien.
- Je wilt tijdens een beveiligingsaudit controleren welke binaries op een server extra kernelprivileges bezitten.
- Je wilt tijdens troubleshooting of incidentonderzoek nagaan welke capabilities een draaiend proces effectief bezit.

## Hoe capabilities werken

File capabilities worden niet in de klassieke `rwx`-bits opgeslagen, maar als een extended attribute (`security.capability`) op het bestand. Bij `setcap` geef je achter de naam een operator (`+`, `-` of `=`) en een of meer setletters mee:

- `p` (**Permitted**): de bovengrens van capabilities die het proces mag gebruiken.
- `e` (**Effective**): de capabilities die direct actief zijn zodra het programma start.
- `i` (**Inheritable**): capabilities die via `execve()` kunnen worden doorgegeven aan child-processen.

De notatie `cap_net_bind_service=+ep` betekent dus: ken exact `CAP_NET_BIND_SERVICE` toe als zowel toegestaan (`p`) als direct actief (`e`).

### Veelvoorkomende capabilities en hun risico

| Capability | Functie | Risiconiveau bij misbruik |
|---|---|---|
| `CAP_NET_BIND_SERVICE` | Binden aan TCP/UDP-poorten lager dan 1024 (zoals 80 en 443) | Laag tot gemiddeld (beperkt tot poortbinding) |
| `CAP_NET_RAW` | Openen van ruwe sockets (bijv. voor `ping` of pakketcapture met `tcpdump`) | Gemiddeld (netwerksniffing of pakketspoofing mogelijk) |
| `CAP_NET_ADMIN` | Netwerkinterfaces, routering en firewallregels aanpassen | Hoog (kan verkeer omleiden of firewall openen) |
| `CAP_DAC_READ_SEARCH` | Omzeilen van lees- en mapdoorzoekrechten op alle bestanden | Hoog (kan `/etc/shadow` en privésleutels lezen) |
| `CAP_DAC_OVERRIDE` | Omzeilen van lees-, schrijf- en uitvoerrechten op alle bestanden | Kritiek (kan `/etc/passwd` of `/etc/sudoers` aanpassen -> direct root) |
| `CAP_SETUID` / `CAP_SETGID` | De UID/GID van het eigen proces veranderen naar elke gebruiker (inclusief UID 0) | Kritiek (praktisch gelijk aan volledige root-rechten) |
| `CAP_SYS_ADMIN` | Verzamel-capability voor mounts, namespaces en kernelinstellingen | Kritiek ("het nieuwe root") |

## File capabilities opvragen met `getcap`

Inventariseren van capabilities op één bestand of op het hele systeem (alleen lezen):

```bash safe admin
# Alle bestanden met file capabilities op de server opsporen
sudo getcap -r / 2>/dev/null

# Alleen systeemmappen met uitvoerbare bestanden controleren (sneller)
sudo getcap -r /usr /bin /sbin /opt /usr/local 2>/dev/null

# Eén specifiek bestand controleren
getcap /usr/bin/mtr-packet
```

## Capabilities toekennen en verwijderen met `setcap`

Installeer op Ubuntu/Debian zo nodig eerst `libcap2-bin` (op RHEL/Rocky is dit het pakket `libcap`):

```bash change admin
sudo apt update
sudo apt install libcap2-bin
```

Ken een capability altijd toe op het **echte binaire bestand** (niet op een symlink) en verifieer direct daarna het resultaat:

```bash change admin
# Werkelijk bestandspad achterhalen als er een symlink is
readlink -f /usr/local/bin/mijn-app

# Alleen poortbinding onder 1024 toestaan voor een eigen binary
sudo setcap 'cap_net_bind_service=+ep' /usr/local/bin/mijn-app

# Alle file capabilities weer volledig van het bestand verwijderen
sudo setcap -r /usr/local/bin/mijn-app
```

Controleren of een bestand exact de verwachte capability bezit (alleen lezen):

```bash safe
setcap -v 'cap_net_bind_service=+ep' /usr/local/bin/mijn-app
```

## Draaiende processen inspecteren (`getpcaps` en `/proc`)

Om te zien welke capabilities een actief proces daadwerkelijk gebruikt, gebruik je `getpcaps` of lees je `/proc/PID/status` uit (alleen lezen):

```bash safe admin
# PID van een service (bijvoorbeeld nginx) opzoeken en capabilities tonen
pidof nginx
sudo getpcaps $(pidof nginx)

# De vijf capability-bitmaskers rechtstreeks uit /proc lezen (vervang 1234 door echte PID)
grep Cap /proc/1234/status

# Een hexadecimaal bitmasker uit /proc leesbaar decoderen met capsh
capsh --decode=0000000000000400
```

In `/proc/PID/status` staan vijf velden: `CapInh` (Inheritable), `CapPrm` (Permitted), `CapEff` (Effective — wat het proces nu echt gebruikt), `CapBnd` (Bounding set — het absolute plafond) en `CapAmb` (Ambient — doorgeefbare capabilities voor niet-root processen).

## Voorbeelduitvoer

Voorbeelduitvoer van `getcap`, `getpcaps` en `capsh --decode` (waarden verschillen per omgeving):

```text output
$ sudo getcap -r /usr/bin /usr/local/bin 2>/dev/null
/usr/bin/mtr-packet cap_net_raw=ep
/usr/local/bin/mijn-app cap_net_bind_service=ep

$ sudo getpcaps 2418
2418: cap_net_bind_service=ep

$ capsh --decode=0000000000000400
0x0000000000000400=cap_net_bind_service
```

## Risico's bij misconfiguratie

Capabilities zijn alleen veiliger dan SUID-root als ze **klein en doelgericht** blijven. Bij verkeerde toepassing leveren ze directe **lokale privilege escalation** op:

- **Gevaarlijke capability op een algemene interpreter of editor**: geef **nooit** `cap_setuid+ep` of `cap_dac_override+ep` aan `/usr/bin/python3`, `/usr/bin/perl`, `/usr/bin/node`, `vim`, `tar` of `gdb`. Elke lokale gebruiker kan die interpreter dan starten om `/etc/shadow` te lezen, een extra root-gebruiker toe te voegen of een root-shell te openen.
- **Te ruime rechten op `setcap`**: als een gebruiker een binary mag overschrijven waaraan een capability hangt, of als een script-taal een capability krijgt voor één enkele applicatie, kan elke gebruiker op de host die capability misbruiken.
- **Stille terugval na pakketupdates**: wanneer `apt` of `dnf` een binary vervangt, gaan handmatig ingestelde file capabilities verloren. Voor systemd-services is het daarom meestal robuuster én veiliger om de capability via `AmbientCapabilities=CAP_NET_BIND_SERVICE` in de systemd-unit te verlenen in plaats van via `setcap` op het bestand.

## Veelvoorkomende fouten

- **`setcap` op een shellscript proberen**: de Linux-kernel negeert file capabilities (net als SUID) op geïnterpreteerde scripts met een shebang (`#!/bin/bash` of `#!/usr/bin/env python3`). Gebruik voor scripts liever een systemd-service met `AmbientCapabilities=` of een veilige poortmapping/reverse proxy.
- **`Failed to set capabilities` op een symlink**: `setcap` werkt niet op symbolische links; los eerst het echte pad op met `readlink -f`.
- **Capabilities kwijtraken bij kopiëren of back-uppen**: een gewone `cp` of standaard `tar` neemt extended attributes niet altijd mee. Gebruik `cp -a` of `tar --xattrs` als file capabilities behouden moeten blijven.
- **Bestandssysteem zonder xattr-ondersteuning**: bestandssystemen zoals FAT32/exFAT ondersteunen geen Linux extended attributes; file capabilities werken alleen op ondersteunde Linux-bestandssystemen zoals ext4, XFS of Btrfs.

## Controle achteraf

- Controleer met `getcap` of het beoogde bestand exact de gevraagde capability heeft en niet meer.
- Start de dienst als niet-root gebruiker en verifieer met `getpcaps` dat `CapEff` alleen de vereiste capability bevat en het proces niet als `root` draait (`ps -o user,pid,cmd -p PID`).
- Vergelijk de uitvoer van `sudo getcap -r / 2>/dev/null` periodiek met je gedocumenteerde serverbaseline om onverwachte nieuwe capabilities direct op te sporen.

## Waarschuwingen

> [!GEVAAR] Ken nooit krachtige capabilities zoals `CAP_SETUID`, `CAP_DAC_OVERRIDE`, `CAP_DAC_READ_SEARCH` of `CAP_SYS_ADMIN` toe aan algemene interpreters (`python3`, `node`, `perl`), archieftools (`tar`) of editors. Dit staat in de praktijk gelijk aan het weggeven van volledige root-toegang aan iedere lokale gebruiker.

> [!VERIFIEER] Op moderne Linux-distributies heeft `/usr/bin/ping` vaak geen SUID-bit en soms ook geen `cap_net_raw` meer, omdat ICMP-echo voor gewone gebruikers via de sysctl-parameter `net.ipv4.ping_group_range` wordt toegestaan. Daarnaast heet het pakket met `getcap`/`setcap` op Debian/Ubuntu `libcap2-bin` en op RHEL/Rocky `libcap`.


---
id: linux-systemd-sandboxing-hardening-directives
title: Systemd-services opsluiten met sandboxing- en hardening-directives
category: security
subcategory: Hardening
description: Linux-services met systemd drop-in overrides (systemctl edit) afschermen via NoNewPrivileges, PrivateTmp, ProtectSystem, ProtectHome, ReadWritePaths, RestrictAddressFamilies en CapabilityBoundingSet, en het resultaat meten met systemd-analyze security.
kind: procedure
platform: Linux (Ubuntu 22.04/24.04 LTS, Debian 12, RHEL/Rocky 9)
version: systemd 249/252/255+
difficulty: gevorderd
tech: [Linux, systemd, Sandboxing, Hardening]
tags: [systemd, sandboxing, hardening, systemctl edit, drop-in, override, systemd-analyze security, exposure, nonewprivileges, privatetmp, protectsystem, protecthome, readwritepaths, restrictaddressfamilies, capabilityboundingset, protectkernelmodules, protectkerneltunables, protectcontrolgroups, systemcallfilter, dynamicuser, service, beveiliging]
wp: [B1-K2-W1, B1-K2-W2, P2-K2-W1]
related: [linux-systemd-unit-aanmaken, linux-systemd-unit-override, linux-systemd-service-sandboxing, linux-security-systemd-no-new-privileges, linux-security-systemd-protectsystem, linux-capabilities-setcap-getcap-beveiliging]
rights: Exposure-score meten werkt grotendeels zonder root; drop-in overrides aanmaken en services herstarten vereist root of sudo
status: official
errorcodes: [Read-only file system, Permission denied, Operation not permitted, Failed at step NAMESPACE]
source: systemd.exec(5) man-pagina (freedesktop.org) | https://www.freedesktop.org/software/systemd/man/latest/systemd.exec.html | official | niet live gecontroleerd (2026-12)
source: systemd-analyze(1) man-pagina (freedesktop.org) | https://www.freedesktop.org/software/systemd/man/latest/systemd-analyze.html | official | niet live gecontroleerd (2026-12)
source: systemd.resource-control(5) man-pagina (freedesktop.org) | https://www.freedesktop.org/software/systemd/man/latest/systemd.resource-control.html | official | niet live gecontroleerd (2026-12)
---

## Doel

Zelfs een netjes geschreven netwerkdienst of webapplicatie kan een kwetsbaarheid bevatten waardoor een aanvaller code in dat proces kan uitvoeren. Met **systemd sandboxing** perk je een service op kernelniveau in (via mount namespaces, seccomp-filters en capability-grenzen), zodat een gecompromitteerd proces niet bij gebruikersmappen, systeemconfiguratie, andere diensten of extra rechten kan komen.

## Wanneer gebruik je dit?

- Je zet een eigen applicatie (zoals een Python-, Go- of Node.js-service) in productie en wilt deze volgens *least privilege* en *defense in depth* afschermen.
- Je wilt bestaande Linux-daemons auditen op onnodige privileges en hun blootstelling meetbaar verlagen.
- Je wilt hardening toevoegen aan een door het OS geleverde service zonder het originele unitbestand in `/usr/lib/systemd/system/` aan te passen.

## Stap 1: Exposure-score meten met `systemd-analyze security`

Meet altijd eerst de huidige situatie voordat je iets wijzigt (alleen lezen):

```bash safe
# Overzicht van alle actieve services met hun blootstellingsscore (0.0 SAFE t/m 10.0 UNSAFE)
systemd-analyze security

# Gedetailleerde beoordeling per directive voor één specifieke service
systemd-analyze security mijn-api.service

# Effectieve configuratie van de service inclusief bestaande drop-ins bekijken
systemctl cat mijn-api.service
```

Een lagere score betekent strengere isolatie (`0.0` tot `2.0` is `SAFE` / `OK`, boven `7.5` is `EXPOSED` of `UNSAFE`). Behandel de score als hulpmiddel om openstaande risico's te zien — niet als doel om blind `0.0` te halen ten koste van stabiliteit.

## Stap 2: Belangrijkste sandboxing-directives

| Directive | Aanbevolen waarde | Effect op de service |
|---|---|---|
| `NoNewPrivileges=` | `yes` | Blokkeert elke vorm van privilegeverhoging via SUID/SGID-binaries of file capabilities |
| `PrivateTmp=` | `yes` | Geeft de service een eigen afgeschermde `/tmp` en `/var/tmp`, los van de rest van de host |
| `ProtectSystem=` | `strict` (of `full`) | Maakt bij `strict` het volledige bestandssysteem alleen-lezen (behalve `/dev`, `/proc`, `/sys`); schrijfpaden open je gericht met `ReadWritePaths=` |
| `ProtectHome=` | `yes` (of `read-only`) | Maakt `/home`, `/root` en `/run/user` volledig leeg en ontoegankelijk voor de service |
| `ReadWritePaths=` | `/var/lib/mijn-api /var/log/mijn-api` | Staat uitsluitend schrijven toe op expliciet genoemde paden naast `ProtectSystem=strict` |
| `CapabilityBoundingSet=` | *(leeg)* of specifieke cap | Beperkt het maximale pakket Linux Capabilities; leeg laten ontneemt alle capabilities |
| `RestrictAddressFamilies=` | `AF_INET AF_INET6 AF_UNIX` | Staat alleen IPv4, IPv6 en lokale Unix-sockets toe (blokkeert o.a. `AF_PACKET` voor ruwe pakketten) |
| `PrivateDevices=` | `yes` | Schermt fysieke apparaten onder `/dev` af (laat alleen basisnodes zoals `/dev/null` en `/dev/urandom` over) |
| `ProtectKernelTunables=` | `yes` | Maakt `/proc/sys`, `/sys` en andere kernelinstellingen alleen-lezen |
| `ProtectKernelModules=` | `yes` | Blokkeert het laden of ontladen van kernelmodules |
| `ProtectControlGroups=` | `yes` | Maakt de cgroup-hiërarchie onder `/sys/fs/cgroup` alleen-lezen |
| `LockPersonality=` | `yes` | Voorkomt wijzigen van het kernel-uitvoeringsdomein (tegen bepaalde exploitketens) |
| `SystemCallFilter=` | `@system-service` | Beperkt toegestane Linux-systeemaanroepen via seccomp tot normale service-aanroepen |

## Stap 3: Drop-in override veilig aanmaken (`systemctl edit`)

Bewerk **nooit** rechtstreeks bestanden in `/usr/lib/systemd/system/` of `/lib/systemd/system/`, omdat pakketupdates die overschrijven. Maak in plaats daarvan een drop-in override in `/etc/systemd/system/mijn-api.service.d/override.conf`:

```bash change admin
# Opent (of maakt) de drop-in override en herlaadt systemd automatisch na opslaan
sudo systemctl edit mijn-api.service
```

Plaats je hardening-directives onder `[Service]`. Onderstaand voorbeeld schermt een eigen web-API af die als niet-root gebruiker `mijn-api` draait, op poort 443 bindt via `AmbientCapabilities`, en alleen schrijft naar `/var/lib/mijn-api`:

```ini change admin
# /etc/systemd/system/mijn-api.service.d/override.conf
[Service]
User=mijn-api
Group=mijn-api

# Privilegebeperking
NoNewPrivileges=yes
CapabilityBoundingSet=CAP_NET_BIND_SERVICE
AmbientCapabilities=CAP_NET_BIND_SERVICE

# Bestandssysteem-isolatie
PrivateTmp=yes
ProtectSystem=strict
ProtectHome=yes
ReadWritePaths=/var/lib/mijn-api
UMask=0027

# Kernel-, apparaat- en netwerkbeperkingen
PrivateDevices=yes
ProtectKernelTunables=yes
ProtectKernelModules=yes
ProtectControlGroups=yes
RestrictAddressFamilies=AF_INET AF_INET6 AF_UNIX
RestrictNamespaces=yes
LockPersonality=yes
RestrictRealtime=yes
RestrictSUIDSGID=yes
SystemCallArchitectures=native
SystemCallFilter=@system-service
SystemCallFilter=~@privileged @resources
```

Draait je service op een hoge poort (bijvoorbeeld 8080 achter een reverse proxy), laat `AmbientCapabilities=` dan weg en houd `CapabilityBoundingSet=` volledig leeg (`CapabilityBoundingSet=`).

## Stap 4: Valideren, toepassen en testen

Controleer eerst de syntaxis van de unit, herstart daarna de service en bekijk logs en de nieuwe exposure-score:

```bash safe admin
# Statische controle van unit en drop-in op typefouten of ongeldige opties
sudo systemd-analyze verify /etc/systemd/system/mijn-api.service.d/override.conf 2>&1 || sudo systemd-analyze verify mijn-api.service
```

```bash change admin
# Service herstarten zodat de nieuwe sandbox-omgeving actief wordt
sudo systemctl restart mijn-api.service
```

```bash safe admin
# Status, recente foutlogs en nieuwe exposure-score controleren
sudo systemctl status mijn-api.service --no-pager
sudo journalctl -u mijn-api.service -n 40 --no-pager
systemd-analyze security mijn-api.service
```

Als een service door te strenge directives niet meer opstart, kun je de drop-in direct aanpassen met `sudo systemctl edit mijn-api.service` of volledig terugdraaien naar de standaardinstellingen:

```bash danger admin
# Alle eigen drop-in overrides voor deze service verwijderen en terugkeren naar standaardconfiguratie
sudo systemctl revert mijn-api.service
sudo systemctl restart mijn-api.service
```

## Voorbeelduitvoer

Voorbeelduitvoer van `systemd-analyze security mijn-api.service` na het toepassen van de drop-in (waarden verschillen per omgeving):

```text output
NAME                                                        DESCRIPTION                                                              EXPOSURE
✗ PrivateNetwork=                                           Service has access to the host's network                                        0.5
✓ User=/DynamicUser=                                        Service runs under a static non-root user identity                                -
✓ CapabilityBoundingSet=~CAP_SYS_ADMIN                      Service has no administrator privileges                                           -
✓ NoNewPrivileges=                                          Service processes cannot acquire new privileges                                   -
✓ PrivateDevices=                                           Service has no access to hardware devices                                         -
✓ PrivateTmp=                                               Service has no access to other software's temporary files                         -
✓ ProtectHome=                                              Service has no access to home directories                                         -
✓ ProtectSystem=                                            Service has strict read-only access to the OS file hierarchy                      -
✓ RestrictAddressFamilies=~AF_PACKET                        Service may not allocate packet sockets                                           -

-> Overall exposure level for mijn-api.service: 1.8 OK
```

## Veelvoorkomende fouten

- **`Read-only file system` na `ProtectSystem=strict`**: de applicatie probeert een cache-, log-, PID- of databasebestand weg te schrijven buiten `ReadWritePaths=`. Inspecteer de foutmelding in `journalctl -u` en voeg alleen de echt benodigde map toe aan `ReadWritePaths=` (of gebruik `StateDirectory=` / `LogsDirectory=`).
- **`Failed at step NAMESPACE`**: een pad in `ReadWritePaths=` bestaat nog niet op de schijf. Maak de map eerst aan (of plaats een `-` voor optionele paden zoals `ReadWritePaths=-/var/cache/mijn-api`).
- **`MemoryDenyWriteExecute=yes` breekt JIT-applicaties**: deze optie (niet standaard in het basisvoorbeeld opgenomen) blokkeert geheugen dat tegelijk schrijfbaar en uitvoerbaar is. Dat werkt uitstekend voor C/Go/Rust-binaries, maar laat Node.js, Java (JVM), .NET of sommige Python-extensies crashen.
- **`PrivateTmp=yes` breekt communicatie via `/tmp`**: als twee losse services via een socket of bestand in `/tmp` met elkaar praten, kunnen ze elkaar met `PrivateTmp=yes` niet meer zien. Gebruik daarvoor liever een dedicated map onder `/run` via `RuntimeDirectory=`.
- **`NoNewPrivileges=yes` bij services die SUID-helpers aanroepen**: een dienst die bijvoorbeeld `sudo`, `su` of een SUID-mailbinary aanroept, krijgt `Permission denied`. Analyseer dan of die aanroep echt nodig is voordat je `NoNewPrivileges=yes` aanzet.

## Controle achteraf

- Test alle functies van de service (niet alleen of `systemctl is-active` op `active` staat): API-aanroepen, wegschrijven van data, logrotatie en herladen van configuratie.
- Controleer met `systemctl show mijn-api.service -p NoNewPrivileges,ProtectSystem,ProtectHome,PrivateTmp,CapabilityBoundingSet` of de gewenste instellingen daadwerkelijk zijn geladen.
- Vergelijk de oude en nieuwe score van `systemd-analyze security mijn-api.service` en leg eventuele bewuste uitzonderingen (zoals `PrivateNetwork=no` voor een netwerkservice) vast in de documentatie.

## Waarschuwingen

> [!WAARSCHUWING] Test sandboxing-overrides altijd eerst op een test- of acceptatieomgeving en voer directives bij voorkeur stapsgewijs in (eerst `NoNewPrivileges`, `PrivateTmp` en `ProtectHome`, daarna `ProtectSystem=strict` en `SystemCallFilter`).

> [!VERIFIEER] Niet elke directive bestaat in elke `systemd`-versie: nieuwere opties (zoals `ProtectProc=` of `RestrictSUIDSGID=`) kunnen op oudere kernels of distributies afwijken of worden genegeerd. Controleer daarom op Ubuntu 22.04/24.04, Debian 12 en RHEL/Rocky 9 altijd met `sudo systemd-analyze verify` en `journalctl -u` of systemd waarschuwingen meldt.

---
id: linux-integriteitscontrole-aide-file-integrity
title: Bestandsintegriteit controleren met AIDE (File Integrity Monitoring)
category: security
subcategory: Linux-security
description: Ongeautoriseerde wijzigingen aan Linux-systeembestanden detecteren met AIDE: configuratie, baseline initialiseren met aideinit of aide --init, periodiek scannen met aide --check, veilig bijwerken na patches en de referentiedatabase offline of alleen-lezen bewaren.
kind: procedure
platform: Linux (Ubuntu 22.04/24.04 LTS, Debian 12, RHEL/Rocky 9)
version: AIDE 0.17/0.18+
difficulty: gemiddeld
tech: [Linux, AIDE, FIM, Integriteit, Detectie]
tags: [aide, fim, file integrity monitoring, bestandsintegriteit, integriteitscontrole, aideinit, aide --init, aide --check, aide --update, aide.conf, aide.db, baseline, hash, sha256, intrusion detection, ids, systemd timer, cron, read-only, offline, detectie]
wp: [B1-K2-W1, B1-K2-W2, P2-K2-W2]
related: [linux-security-file-hash-manifest-audit, linux-auditd-beveiligingslogs, linux-gewijzigde-bestanden-suid-onderzoek, linux-persistentie-controleren-incident, linux-systemd-timers-naast-cron, linux-malware-rootkit-detectie-clamav-rkhunter]
rights: Root of sudo vereist voor installatie, database-initialisatie, integriteitscontroles en configuratiebeheer van AIDE
status: official
errorcodes: [Couldn't open file, Different entries, Entry was added, Entry was removed, Entry was changed]
source: AIDE handleiding en documentatie | https://aide.github.io/doc/ | official | niet live gecontroleerd (2026-12)
source: aide(1) en aide.conf(5) man-pagina's (Debian) | https://manpages.debian.org/bookworm/aide/aide.1.en.html | official | niet live gecontroleerd (2026-12)
source: aideinit(8) man-pagina (Debian) | https://manpages.debian.org/bookworm/aide-common/aideinit.8.en.html | official | niet live gecontroleerd (2026-12)
---

## Doel

**AIDE (Advanced Intrusion Detection Environment)** is een hulpmiddel voor **File Integrity Monitoring (FIM)**. AIDE legt een cryptografische nulmeting (baseline) vast van belangrijke mappen en bestanden — inclusief hashes (zoals SHA-256/SHA-512), bestandsrechten, eigenaarschap, bestandsgrootte en inodes. Bij elke volgende controle vergelijkt AIDE het actuele bestandssysteem met die baseline en rapporteert exact wat er is toegevoegd, gewijzigd of verwijderd.

## Wanneer gebruik je dit?

- Je wilt op kritieke Linux-servers vroegtijdig opmerken dat iemand binaries in `/usr/bin`, SSH-configuratie, PAM-bestanden, cronjobs of een webapplicatiemap heeft aangepast.
- Je wilt voldoen aan beveiligingsrichtlijnen (zoals CIS Benchmarks) die periodieke integriteitscontrole voorschrijven.
- Je wilt na een verdachte melding snel kunnen nagaan welke systeembestanden sinds de laatste bekende schone toestand zijn veranderd.

## Hoe AIDE-configuratie is opgebouwd

AIDE gebruikt regelgroepen die bepalen *welke eigenschappen* per pad worden gecontroleerd. Veelgebruikte kenmerken zijn:

| Attribuut | Betekenis |
|---|---|
| `p` | Permissies (bestandsrechten) |
| `i` / `n` | Inode-nummer (`i`) en aantal hard links (`n`) |
| `u` / `g` | Eigenaar (`u`) en groep (`g`) |
| `s` | Bestandsgrootte |
| `m` / `c` | Wijzigingstijdstip van inhoud (`m`) en metadata (`c`) |
| `sha256` / `sha512` | Cryptografische bestands-hash |
| `acl` / `xattrs` | POSIX ACL's en extended attributes (zoals file capabilities) |

Een eigen regelset voor een web- of applicatiemap (waarbij tijdelijke cache- of uploadmappen met `!` worden uitgesloten om ruis te voorkomen) ziet er bijvoorbeeld zo uit:

```text change admin
# Voorbeeld van eigen AIDE-regels (bijv. in /etc/aide/aide.conf.d/99_local_rules op Debian/Ubuntu
# of onderaan /etc/aide.conf op RHEL/Rocky)
WEBAPP = p+i+n+u+g+s+m+c+sha256+xattrs

/etc/ssh/sshd_config WEBAPP
/var/www/html WEBAPP
!/var/www/html/cache
!/var/log
```

## Stap 1: Installeren en baseline-database initialiseren

Initialiseer AIDE altijd op een **pas ingericht, volledig gepatcht en vertrouwd systeem** — nooit nadat een incident al wordt vermoed.

### Op Ubuntu / Debian

Debian en Ubuntu leveren het hulpscript `aideinit` en modulaire regels onder `/etc/aide/aide.conf.d/`:

```bash change admin
# AIDE installeren
sudo apt update
sudo apt install aide aide-common

# Baseline-database opbouwen (maakt /var/lib/aide/aide.db.new en kan deze direct activeren)
sudo aideinit -y -f
```

Zonder `-y -f` maakt `aideinit` alleen `/var/lib/aide/aide.db.new` aan; je activeert de database dan zelf met `sudo cp /var/lib/aide/aide.db.new /var/lib/aide/aide.db`.

### Op RHEL / Rocky Linux

RHEL en Rocky gebruiken één hoofdconfiguratie `/etc/aide.conf` en rechtstreeks het commando `aide`:

```bash change admin
# AIDE installeren
sudo dnf install aide

# Baseline-database initialiseren en als actieve referentiedatabase plaatsen
sudo aide --init
sudo mv /var/lib/aide/aide.db.new.gz /var/lib/aide/aide.db.gz
```

> [!VERIFIEER] De exacte bestandsnamen en commando's verschillen sterk per distributie: Ubuntu/Debian werken meestal met `/etc/aide/aide.conf`, `aideinit`, `aide.wrapper --check` en `/var/lib/aide/aide.db`, terwijl RHEL/Rocky `/etc/aide.conf`, `aide --init`, `aide --check` en gecomprimeerde databases (`/var/lib/aide/aide.db.gz`) gebruiken. Controleer de `database_in`- en `database_out`-paden in jouw lokale configuratiebestand.

## Stap 2: Handmatige integriteitscontrole uitvoeren

Voer een controle uit tegen de actieve referentiedatabase (alleen lezen):

```bash safe admin
# Op RHEL/Rocky (of universeel met expliciet configuratiepad)
sudo aide --check

# Op Ubuntu/Debian via de meegeleverde wrapper die de gegenereerde configuratie gebruikt
sudo aide.wrapper --check
```

AIDE gebruikt een **bitmasker als exitcode** (handig in monitoringscripts):
- `0`: geen wijzigingen gevonden.
- `1`: nieuwe bestanden toegevoegd.
- `2`: bestanden verwijderd.
- `4`: bestanden gewijzigd.
- Combinaties worden opgeteld (bijvoorbeeld `5` = toegevoegd én gewijzigd, `7` = toegevoegd, verwijderd én gewijzigd).

## Stap 3: Periodieke controle inplannen

Op Debian en Ubuntu wordt vaak al een dagelijkse systemd-timer (`dailyaidecheck.timer`) of cronjob (`/etc/cron.daily/aide`) meegeleverd. Controleer eerst of die al actief is:

```bash safe admin
systemctl list-timers --all | grep -i aide
ls -la /etc/cron.daily/aide /etc/cron.d/ 2>/dev/null
```

Als je op RHEL/Rocky zelf een dagelijkse controle wilt plannen (bijvoorbeeld elke nacht om 04:15 uur met loguitvoer naar `/var/log/aide/`), kun je een systemd-timer of een cronbestand in `/etc/cron.d/aide-check` aanmaken:

```text change admin
# /etc/cron.d/aide-check
# Dagelijks om 04:15 controleren en rapport wegschrijven voor centrale logverzameling
15 4 * * * root /usr/sbin/aide --check > /var/log/aide/aide-check-$(date +\%F).log 2>&1
```

Zorg dat de map `/var/log/aide` bestaat met strikte rechten (`chmod 0750 /var/log/aide`) en stuur afwijkingen (exitcode ongelijk aan `0`) door naar je centrale monitoring of SIEM.

## Stap 4: Baseline veilig bijwerken na geplande updates

Na systeemupdates (`apt upgrade` of `dnf upgrade`) veranderen honderden legitieme bestanden. Werk de baseline dan **beheerst** bij volgens dit vaste stappenplan:

1. Draai **vóór** het onderhoud eerst `aide --check` om te bevestigen dat er nog geen onverklaarde wijzigingen zijn.
2. Voer het geplande onderhoud of patchvenster uit.
3. Draai `--update`: AIDE controleert het systeem én schrijft direct een nieuwe database weg zonder de oude meteen te overschrijven.
4. Beoordeel het rapport: horen alle gerapporteerde bestanden daadwerkelijk bij de uitgevoerde updates?
5. Vervang daarna pas de actieve referentiedatabase door de nieuwe database.

```bash change admin
# Voorbeeld op RHEL/Rocky: controleren én nieuwe database genereren
sudo aide --update

# Na controle van de gerapporteerde wijzigingen de nieuwe baseline activeren
sudo mv /var/lib/aide/aide.db.new.gz /var/lib/aide/aide.db.gz
```

Op Ubuntu/Debian genereer je na het controleren van de verschillen de bijgewerkte database met `sudo aide.wrapper --update` en kopieer je daarna `/var/lib/aide/aide.db.new` naar `/var/lib/aide/aide.db`.

## Stap 5: Referentiedatabase offline of alleen-lezen bewaren

Als een aanvaller `root`-rechten bemachtigt op de server, kan hij naast systeembestanden ook lokaal `/var/lib/aide/aide.db` en `/etc/aide.conf` aanpassen zodat AIDE geen alarm meer slaat. Bescherm de integriteit van AIDE zelf daarom extra:

- Kopieer na elke goedgekeurde baseline-update zowel `aide.db` (of `aide.db.gz`) als `aide.conf` naar een **externe, voor deze server alleen-lezen locatie** (bijvoorbeeld een centrale beheerserver die de database ophaalt, WORM-opslag of offline medium).
- Bereken en bewaar de SHA-256-hash van de database extern:

```bash safe admin
sha256sum /var/lib/aide/aide.db* /etc/aide* 2>/dev/null
```

- Vergelijk bij een incidentverdacht systeem altijd tegen de **extern bewaarde** referentiedatabase, bij voorkeur door de schijf offline of read-only te inspecteren vanaf een schone beheeromgeving.

## Voorbeelduitvoer

Voorbeelduitvoer van `sudo aide --check` bij één nieuw en één gewijzigd bestand (waarden verschillen per omgeving):

```text output
Start timestamp: 2026-12-01 04:15:02 +0100 (AIDE 0.18.6)
AIDE found differences between database and filesystem!!

Summary:
  Total number of entries:      48215
  Added entries:                1
  Removed entries:              0
  Changed entries:              1

---------------------------------------------------
Added entries:
---------------------------------------------------
f+++++++++++++++++: /usr/local/bin/helper-sync

---------------------------------------------------
Changed entries:
---------------------------------------------------
f =....mc..C..... : /etc/ssh/sshd_config

---------------------------------------------------
Detailed information about changes:
---------------------------------------------------
File: /etc/ssh/sshd_config
  Mtime    : 2026-11-10 09:20:11 +0100        | 2026-12-01 02:41:08 +0100
  SHA256   : 9a4f1c...                        | 3d88b2...
```

## Veelvoorkomende fouten

- **Vergeten de nieuwe database te verplaatsen**: `aide --init` en `aide --update` schrijven naar `aide.db.new` (of `.new.gz`). Als je die niet over `aide.db` plaatst, blijft elke controle tegen de verouderde baseline falen.
- **Automatisch blind de database bijwerken na elke cron-run**: als een script elke nacht zonder menselijke controle `aide --update` + `mv` draait, wordt ook een aanval na één dag automatisch "goedgekeurd" in de nieuwe baseline.
- **Te veel vluchtige mappen opnemen**: wanneer `/var/log`, `/var/cache`, `/tmp` of actieve databasemappen met hashes worden gemonitord, ontstaan elke dag honderden meldingen (*alert fatigue*), waardoor echte incidenten onopgemerkt blijven.
- **Geen koppeling met patchbeheer**: als beheerders wel patchen maar AIDE vergeten bij te werken, stapelen duizenden oude verschillen zich op.

## Controle achteraf

- Test de werking met een onschuldige proef: maak een leeg testbestand aan in een gemonitorde map (bijv. `/etc/aide-test.tmp`), draai `aide --check`, bevestig dat AIDE het bestand als `Added` meldt, verwijder het testbestand weer en controleer opnieuw dat het resultaat weer schoon is (exitcode `0`).
- Verifieer dat de automatische taak daadwerkelijk draait en dat meldingen op een centrale plaats worden gelezen.

## Waarschuwingen

> [!WAARSCHUWING] Een lokaal opgeslagen AIDE-database biedt geen garantie tegen een aanvaller met root-toegang. Bewaar altijd een actuele kopie en de SHA-256-hash van de referentiedatabase buiten de server op een alleen-lezen of offline locatie.

> [!TIP] Combineer AIDE met `auditd`: AIDE vertelt *wat* er tussen twee meetmomenten op schijf is gewijzigd, terwijl `auditd` (weggeschreven naar een centrale logserver) helpt reconstrueren *wie* en *welk proces* die wijziging uitvoerde.

---
id: linux-malware-rootkit-detectie-clamav-rkhunter
title: Malware- en rootkitdetectie op Linux met ClamAV en rkhunter
category: security
subcategory: Linux-security
description: Bestanden scannen op malware met ClamAV (freshclam en clamscan), systeemindicatoren controleren met rkhunter (--check en --propupd), false positives beoordelen en de beperkingen van lokale scanners begrijpen.
kind: procedure
platform: Linux (Ubuntu 22.04/24.04 LTS, Debian 12, RHEL/Rocky 9)
version: ClamAV 0.103/1.0/1.4+ en Rootkit Hunter (rkhunter) 1.4.6+
difficulty: gemiddeld
tech: [Linux, ClamAV, rkhunter, Malware, Rootkit]
tags: [clamav, clamscan, clamdscan, freshclam, rkhunter, rootkit, malware, antivirus, detectie, propupd, false positives, signature, quarantaine, incidentrespons, offline analyse, fim, threat hunting, linux]
wp: [B1-K2-W2, P2-K2-W2]
related: [linux-security-rootkit-scan-limitations, edr-xdr-antivirus-detectie, malware-ransomware-incident-procedure, linux-integriteitscontrole-aide-file-integrity, linux-persistentie-controleren-incident, bewijs-veiligstellen-forensisch]
rights: Root of sudo vereist voor pakketinstallatie, freshclam-servicebeheer, rkhunter-scans en toegang tot beveiligde systeemmappen
status: official
errorcodes: [FOUND, Can't lock database, Warning: file properties changed, Invalid WEB_CMD]
source: ClamAV officiële documentatie (Cisco Talos) | https://docs.clamav.net/ | official | niet live gecontroleerd (2026-12)
source: clamscan(1) en freshclam(1) man-pagina's (Debian) | https://manpages.debian.org/bookworm/clamav/clamscan.1.en.html | official | niet live gecontroleerd (2026-12)
source: rkhunter(8) man-pagina (Debian) | https://manpages.debian.org/bookworm/rkhunter/rkhunter.8.en.html | official | niet live gecontroleerd (2026-12)
---

## Doel

Ook Linux-servers zijn doelwit van malware (zoals webshells, cryptominers, ransomware en backdoors) en fungeren daarnaast vaak als bestands-, mail- of uploadserver voor Windows-clients. Met **ClamAV** scan je gericht op bekende malwaresignatures, terwijl **rkhunter (Rootkit Hunter)** controleert op sporen van bekende rootkits, gewijzigde systeembestanden en afwijkende systeeminstellingen. Even belangrijk is begrijpen hoe je false positives uitfiltert en waarom lokale scanners nooit je enige detectielaag mogen zijn.

## Wanneer gebruik je dit?

- Je beheert een Linux-bestandsserver, mailrelay of webapplicatie met gebruikersuploads en wilt bestanden gericht op malware scannen.
- Je wilt periodiek of tijdens een eerste triage controleren of bekende rootkit-indicatoren of verdachte bestandswijzigingen zichtbaar zijn.
- Je krijgt een waarschuwing uit `rkhunter` en moet beoordelen of het een legitieme pakketupdate (false positive) of een echt incident is.

## Vergelijking: ClamAV versus `rkhunter`

| Aspect | ClamAV (`clamscan` / `clamdscan`) | Rootkit Hunter (`rkhunter`) |
|---|---|---|
| Doel | Signature-gebaseerde malwarescan van bestanden (Windows- en Linux-malware, webshells, scripts) | Controle op bekende rootkitsporen, bestands-hashes van systeembestanden, verborgen bestanden en verdachte instellingen |
| Typisch scandoel | Uploadmappen (`/var/www`, `/srv/shares`), `/home`, `/tmp`, mailqueues | Systeembestanden (`/bin`, `/usr/bin`, `/sbin`), kernelmodules, poorten, opstartscripts |
| Update-mechanisme | `freshclam` (dagelijks meerdere updates via `clamav-freshclam`) | `rkhunter --propupd` (lokale baseline) en eventueel `--update` |
| Beperking | Detecteert vooral bekende signatures; gebruikt merkbaar RAM/CPU tijdens scannen | Veel kans op false positives na updates; kan door actieve kernel-rootkits worden misleid |

## Deel 1: Malware scannen met ClamAV

### Installeren en definities updaten (`freshclam`)

```bash change admin
# Ubuntu/Debian: ClamAV en de achtergrondservice voor updates installeren
sudo apt update
sudo apt install clamav clamav-daemon

# Status van de automatische update-service controleren
sudo systemctl status clamav-freshclam --no-pager
```

Wil je handmatig direct de nieuwste definities ophalen, stop dan eerst kort de achtergrondservice (anders meldt `freshclam` dat de database gelockt is):

```bash change admin
sudo systemctl stop clamav-freshclam
sudo freshclam
sudo systemctl start clamav-freshclam
```

### Gericht scannen met `clamscan`

Scan bij voorkeur gerichte mappen in plaats van onbeperkt `/`, en sluit virtuele bestandssystemen (`/proc`, `/sys`, `/dev`) altijd uit. Gebruik in eerste instantie een **alleen-lezen** scan zonder automatische verwijdering:

```bash safe admin
# Gerichte scan van upload- en gebruikersmappen (toont alleen treffers met -i)
sudo clamscan -r -i --log=/var/log/clamav/handmatige-scan.log /var/www/uploads /home /tmp

# Brede systeemscan met expliciete uitsluiting van virtuele bestandssystemen
sudo clamscan -r -i --exclude-dir="^/(proc|sys|dev|run)" /
```

Alleen wanneer je bewust gevonden bestanden wilt isoleren zonder bewijs te vernietigen, verplaats je ze naar een afgeschermde quarantainemap (gebruik **nooit** blind `--remove` op productiedata):

```bash change admin
sudo mkdir -p /var/quarantaine && sudo chmod 0700 /var/quarantaine
sudo clamscan -r -i --move=/var/quarantaine --log=/var/log/clamav/quarantaine.log /var/www/uploads
```

Voor terugkerende scans is `clamdscan` vaak sneller dan `clamscan`, omdat `clamd` de virusdatabase al in het geheugen houdt in plaats van die bij elke aanroep opnieuw te laden.

## Deel 2: Systeemcontrole met `rkhunter`

Installeer `rkhunter` op een schoon systeem en bouw de lokale eigenschappendatabase (`--propupd`) op:

```bash change admin
# Installeren op Ubuntu/Debian
sudo apt install rkhunter

# Lokale baseline van systeembestanden vastleggen (alleen op een gegarandeerd schone server!)
sudo rkhunter --propupd
```

Voer vervolgens een controle uit. Met `--sk` (`--skip-keypress`) hoef je niet na elke sectie op Enter te drukken; met `--rwo` (`--report-warnings-only`) zie je direct alleen de waarschuwingen:

```bash safe admin
# Volledige check draaien en alleen waarschuwingen tonen
sudo rkhunter --check --sk --rwo

# Volledige details en aanleiding van elke waarschuwing teruglezen in het logboek
sudo grep -i -E "warning|infected" /var/log/rkhunter.log
```

## Voorbeelduitvoer

Voorbeelduitvoer van een `clamscan`-treffer en een `rkhunter`-waarschuwing (waarden verschillen per omgeving):

```text output
$ sudo clamscan -r -i /var/www/uploads
/var/www/uploads/invoice-preview.php: Php.Malware.Webshell-12345 FOUND

----------- SCAN SUMMARY -----------
Known viruses: 8694210
Engine version: 1.0.7
Scanned directories: 14
Scanned files: 382
Infected files: 1
Time: 18.421 sec

$ sudo rkhunter --check --sk --rwo
Warning: The file properties have changed:
         File: /usr/bin/curl
         Current hash: 7b4e...
         Stored hash : 1c92...
Warning: The SSH configuration option 'PermitRootLogin' has not been set.
```

## Resultaten beoordelen en omgaan met false positives

`rkhunter` genereert regelmatig **false positives** die onschuldig lijken maar wel serieus gecontroleerd moeten worden:

1. **Gewijzigde binaries direct na `apt upgrade` of `dnf upgrade`**: controleer of het bestand echt bij een officieel, recent bijgewerkt pakket hoort:

```bash safe admin
# Debian/Ubuntu: controleren tot welk pakket een bestand behoort en integriteit verifiëren
dpkg -S /usr/bin/curl
dpkg -V curl

# RHEL/Rocky: integriteit van pakketbestanden verifiëren tegen de RPM-database
rpm -qf /usr/bin/curl
rpm -V curl
```

2. **Scripts in plaats van binaire bestanden**: op Debian/Ubuntu zijn hulpmiddelen zoals `/usr/bin/egrep`, `/usr/bin/fgrep`, `/usr/bin/ldd` of `/usr/bin/which` standaard shellscripts, waar `rkhunter` soms op aanslaat tenzij ze in `/etc/rkhunter.conf.local` expliciet met `SCRIPTWHITELIST=` zijn toegestaan.
3. **Verborgen bestanden in `/dev` of `/etc`**: systemd of udev maakt legitieme puntbestanden aan (zoals `/etc/.updated`). Controleer eigenaar, aanmaakdatum en herkomst via pakketbeheer voordat je een uitzondering toevoegt.
4. **Eigen uitzonderingen altijd in `/etc/rkhunter.conf.local`**: pas geen standaardregels in `/etc/rkhunter.conf` aan, maar plaats uitsluitend goed onderbouwde whitelists in `/etc/rkhunter.conf.local`, en draai pas na bevestiging van legitieme updates opnieuw `sudo rkhunter --propupd`.

## Waarom scanners alleen nooit genoeg zijn

Een schone uitvoer van ClamAV en `rkhunter` is **geen bewijs** dat een Linux-server vrij is van compromittering:

- **Het blinde-vlekprobleem van live scans**: een geavanceerde kernel-rootkit of gemanipuleerde systeembibliotheek (`LD_PRELOAD`) onderschept systeemaanroepen op de draaiende host en verbergt zijn eigen bestanden, processen en poorten voor lokale scanners. Je vraagt feitelijk een mogelijk gecompromitteerd besturingssysteem om zichzelf te onderzoeken.
- **Alleen bekende patronen**: signature-scanners missen aangepaste malware, *fileless* aanvallen in RAM en misbruik van legitieme beheertools (*living off the land*, zoals `ssh`, `curl`, `python3` of `cron`).
- **Sterkere verdediging in lagen**:
  - **Bestandsintegriteit met externe baseline (AIDE)**: detecteert *elke* onbekende aanpassing aan systeembestanden, ook zonder malwaresignature.
  - **Centrale logging (`auditd`, `journald` -> SIEM)**: bewaart proces- en authenticatiesporen buiten bereik van een lokale aanvaller.
  - **Offline analyse bij incidentvermoeden**: koppel bij vermoeden van een rootkit een schijf-image of snapshot **alleen-lezen** aan een schone, vertrouwde analyse- of rescue-omgeving en scan en inspecteer het bestandssysteem van buitenaf.

## Veelvoorkomende fouten

- **`rkhunter --propupd` draaien bij vermoeden van een hack**: daarmee leg je mogelijk al besmette bestanden vast als de nieuwe "vertrouwde" baseline.
- **`Can't lock database` bij `freshclam`**: de achtergrondservice `clamav-freshclam` houdt het lockbestand vast. Stop de service tijdelijk voordat je handmatig `freshclam` draait, of laat de daemon het werk doen.
- **`Invalid WEB_CMD` bij `rkhunter --update` op Ubuntu/Debian**: het Debian/Ubuntu-pakket zet uit veiligheidsoverwegingen standaard `WEB_CMD="/bin/false"` om het downloaden van niet-ondertekende externe tekstbestanden te blokkeren. Werk bij voorkeur bij via reguliere distributiepakketten in plaats van ongetekende mirrors.
- **ClamAV loopt vast op geheugen (OOM)**: de volledige ClamAV-signaturedatabase vraagt al snel 1 tot 1,5 GB RAM tijdens een scan. Controleer beschikbare werkgeheugenruimte voordat je `clamscan` op een kleine VPS start.

## Controle achteraf

- Controleer de datum van de actuele ClamAV-definities met `clamscan --version` (toont engineversie, databaseversie en datum).
- Verifieer na elke legitieme updatecyclus dat `rkhunter --check --sk --rwo` geen onverklaarde waarschuwingen meer toont.
- Leg bij elke echte `FOUND`-melding het pad, de SHA-256-hash en het tijdstip vast en start direct de incidentresponsprocedure in plaats van het bestand zwijgend te verwijderen.

## Waarschuwingen

> [!WAARSCHUWING] Gebruik nooit `--remove` bij `clamscan` op een productieserver zonder voorafgaande verificatie: een false positive op een configuratie- of applicatiebestand kan een volledige dienst platleggen en vernietigt bovendien forensisch bewijs.

> [!VERIFIEER] Op RHEL en Rocky Linux staan zowel `clamav` als `rkhunter` niet in de standaard repositories, maar in **EPEL** (`epel-release`), en heet de update-service vaak `clamav-freshclam` of gebruikt men `/etc/freshclam.conf` na het verwijderen van de regel `Example`. Controleer pakketnamen en service-status op jouw distributie.

---
id: linux-containers-docker-security-hardening
title: Linux-containers beveiligen: Docker en Podman hardening
category: security
subcategory: Hardening
description: Docker- en Podman-containers veilig draaien op Linux met een non-root gebruiker, read-only rootbestandssysteem, minimale capabilities, no-new-privileges, resourcelimieten, rootless containers en bescherming tegen docker.sock-misbruik.
kind: procedure
platform: Linux (Ubuntu 22.04/24.04 LTS, Debian 12, RHEL/Rocky 9)
version: Docker Engine 24/27+ en Podman 4/5+
difficulty: gevorderd
tech: [Linux, Docker, Podman, Containers, Hardening]
tags: [docker, podman, container, containerbeveiliging, hardening, non-root, user, read-only, tmpfs, cap-drop, cap-add, no-new-privileges, security-opt, memory, cpus, pids-limit, docker.sock, rootless, namespaces, seccomp, dockerfile, compose, beveiliging]
wp: [B1-K2-W1, B1-K2-W2, P2-K2-W1]
related: [linux-docker-basis-installatie-run, linux-docker-compose-volumes-networks, linux-docker-daemon-socket-rechten, linux-security-container-host-mount-review, linux-capabilities-setcap-getcap-beveiliging, linux-kernel-hardening-sysctl-beveiliging]
rights: Podman en Docker Rootless werken zonder root; standaard Docker-commando's vereisen root-rechten of docker-groepslidmaatschap
status: official
errorcodes: [Read-only file system, Operation not permitted, permission denied, OOMKilled]
source: Docker Engine Security documentatie | https://docs.docker.com/engine/security/ | official | niet live gecontroleerd (2026-12)
source: Docker Rootless mode documentatie | https://docs.docker.com/engine/security/rootless/ | official | niet live gecontroleerd (2026-12)
source: Podman documentatie (rootless en security) | https://docs.podman.io/en/latest/ | official | niet live gecontroleerd (2026-12)
---

## Doel

Een Linux-container is **geen volledige virtuele machine**: alle containers op een host delen dezelfde Linux-kernel en worden gescheiden met namespaces, cgroups, Linux Capabilities, seccomp en AppArmor/SELinux. Standaardinstellingen van Docker richten zich op gebruiksgemak (zoals draaien als `root` binnen de container en een schrijfbaar bestandssysteem). Met gerichte container-hardening verklein je het aanvalsoppervlak en beperk je de schade bij een kwetsbaarheid in de applicatie.

## Wanneer gebruik je dit?

- Je bouwt eigen container-images (via een `Dockerfile` of `Containerfile`) of rolt applicaties uit met Docker Compose of Podman.
- Je wilt een bestaande containeromgeving auditen op risicovolle instellingen zoals `--privileged`, root-processen of gevoelige hostmounts.
- Je wilt beoordelen of een workload rootloos met Podman of Docker Rootless kan draaien.

## De zes pijlers van container-hardening

| Maatregel | Vlag / instelling | Wat het voorkomt |
|---|---|---|
| Non-root gebruiker | `USER 10001:10001` of `--user 10001:10001` | Beperkt rechten in de container én voorkomt UID 0-risico's bij onjuiste mounts of container escape |
| Alleen-lezen rootfs | `--read-only` + `--tmpfs /tmp:rw,noexec,nosuid,size=64m` | Voorkomt dat een aanvaller binaries overschrijft, webshells plaatst of malware permanent in het container-image schrijft |
| Capabilities droppen | `--cap-drop=ALL` (+ alleen strikt nodige `--cap-add`) | Verwijdert standaard Docker-capabilities (zoals `NET_RAW`, `CHOWN`, `SETUID`) die de app niet nodig heeft |
| Geen privilege-escalatie | `--security-opt=no-new-privileges:true` | Voorkomt dat een proces via SUID/SGID-binaries of file capabilities binnen de container toch hogere rechten krijgt |
| Resource-limieten | `--memory`, `--cpus`, `--pids-limit` | Beschermt de host en andere containers tegen geheugenuitlekken, CPU-uitputting en fork-bombs |
| Minimale netwerk- en hostblootstelling | `-p 127.0.0.1:8080:8080`, geen `docker.sock`, `:ro` mounts | Voorkomt onbedoelde publieke blootstelling en directe host-overname |

## Stap 1: Veilige `Dockerfile` met non-root gebruiker

Leg de niet-root gebruiker bij voorkeur al vast tijdens het bouwen van het image en laat de applicatie luisteren op een hoge poort (bijvoorbeeld `8080`), zodat zelfs `CAP_NET_BIND_SERVICE` niet nodig is:

```dockerfile change
FROM python:3.12-slim

# Vaste non-root gebruiker zonder interactieve login-shell aanmaken
RUN groupadd --gid 10001 appgroup \
    && useradd --uid 10001 --gid 10001 --shell /usr/sbin/nologin --create-home appuser

WORKDIR /app
COPY --chown=10001:10001 requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY --chown=10001:10001 src/ ./src/

# Overschakelen naar non-root gebruiker vóór ENTRYPOINT/CMD
USER 10001:10001
EXPOSE 8080
CMD ["python3", "src/app.py"]
```

## Stap 2: Geharde container starten (CLI en Compose)

Onderstaand voorbeeld werkt vrijwel identiek voor zowel `docker run` als `podman run`:

```bash change
docker run -d \
  --name web-api \
  --user 10001:10001 \
  --read-only \
  --tmpfs /tmp:rw,noexec,nosuid,size=64m \
  --cap-drop=ALL \
  --security-opt=no-new-privileges:true \
  --memory=512m \
  --memory-swap=512m \
  --cpus=1.0 \
  --pids-limit=100 \
  -p 127.0.0.1:8080:8080 \
  -v /srv/web-api/config:/app/config:ro \
  mijn-registry.intern/web-api:1.4.2
```

Heeft een container echt een poort onder 1024 nodig (bijvoorbeeld een reverse proxy die rechtstreeks op 80/443 luistert), voeg dan alleen die ene capability terug met `--cap-add=NET_BIND_SERVICE` in plaats van alle capabilities open te laten.

Het equivalent in `compose.yaml`:

```yaml change
services:
  web-api:
    image: mijn-registry.intern/web-api:1.4.2
    user: "10001:10001"
    read_only: true
    tmpfs:
      - /tmp:rw,noexec,nosuid,size=64m
    cap_drop:
      - ALL
    security_opt:
      - no-new-privileges:true
    mem_limit: 512m
    cpus: 1.0
    pids_limit: 100
    ports:
      - "127.0.0.1:8080:8080"
    volumes:
      - /srv/web-api/config:/app/config:ro
    restart: unless-stopped
```

## Waarom `/var/run/docker.sock` mounten levensgevaarlijk is

Sommige monitoring-, CI/CD- of dashboard-containers vragen om `-v /var/run/docker.sock:/var/run/docker.sock`. Begrijp goed wat dat betekent: **toegang tot `docker.sock` staat gelijk aan onbeperkte `root`-toegang op de host**.

Een aanvaller die controle krijgt over zo'n container kan via de Docker-API op die socket direct een nieuwe container starten met `--privileged` en `-v /:/host`, waardoor hij het volledige hostbestandssysteem (inclusief `/etc/shadow`, SSH-sleutels en cronjobs) kan lezen en aanpassen — zelfs als de oorspronkelijke container als non-root of met `--read-only` draaide.

- Mount `/var/run/docker.sock` **nooit** in een container die vanaf het netwerk bereikbaar is of onvertrouwde invoer verwerkt.
- Is container-inspectie voor monitoring echt vereist, plaats dan een strikt gefilterde read-only API-proxy tussen de daemon en de monitoringcontainer, of verzamel metrics vanaf de host zelf.
- Behandel lidmaatschap van de Linux-groep `docker` met precies dezelfde strengheid als wachtwoordloze `sudo`-rechten.

## Rootless containers: Podman en Docker Rootless

In klassieke Docker draait `dockerd` als `root` op de host. Bij **rootless containers** draait zowel de containerengine als elk containerproces volledig onder een gewone, niet-geprivilegieerde Linux-gebruiker met behulp van **user namespaces** (`/etc/subuid` en `/etc/subgid`). Zelfs als een aanvaller uit de container ontsnapt, heeft hij op de host geen root-rechten.

- **Podman** is daemonloos en draait standaard rootless als gewone gebruiker (`podman run ...` werkt zonder `sudo` en zonder achtergronddaemon als root). Op RHEL en Rocky Linux is Podman de standaard containertool.
- **Docker Rootless mode** draait een aparte `dockerd` per gebruiker. Controleer eerst of sub-UID/GID-bereiken zijn toegewezen (`grep "$USER" /etc/subuid /etc/subgid`) en installeer op een ondersteunde Linux-host het pakket `uidmap` + `docker-ce-rootless-extras`, waarna je als gewone gebruiker `dockerd-rootless-setuptool.sh install` uitvoert.

```bash safe
# Controleren of user-namespace mappings voor de huidige gebruiker aanwezig zijn
grep "^$USER:" /etc/subuid /etc/subgid

# Bij Podman controleren of de engine rootless draait
podman info --format '{{.Host.Security.Rootless}}'
```

## Draaiende containers auditen

Controleer bestaande containers snel op ontbrekende hardeninginstellingen (alleen lezen):

```bash safe
# Belangrijkste beveiligingsinstellingen van alle draaiende containers overzichtelijk tonen
docker ps -q | xargs -r docker inspect --format \
  '{{.Name}} | User={{.Config.User}} | Privileged={{.HostConfig.Privileged}} | RO={{.HostConfig.ReadonlyRootfs}} | CapDrop={{.HostConfig.CapDrop}} | SecOpt={{.HostConfig.SecurityOpt}} | PidLim={{.HostConfig.PidsLimit}}'

# Controleren of een container de Docker-socket of gevoelige hostpaden mount
docker ps -q | xargs -r docker inspect --format '{{.Name}} -> {{range .Mounts}}{{.Source}}:{{.Destination}}({{.RW}}) {{end}}'
```

Voorbeelduitvoer (waarden verschillen per omgeving):

```text output
/web-api | User=10001:10001 | Privileged=false | RO=true | CapDrop=[ALL] | SecOpt=[no-new-privileges:true] | PidLim=100
/legacy-app | User= | Privileged=false | RO=false | CapDrop=[] | SecOpt=[] | PidLim=0
```

In dit voorbeeld is `/web-api` stevig gehard, terwijl `/legacy-app` een lege `User` heeft (draait dus als `root` in de container), schrijfbaar is (`RO=false`), geen capabilities dropt en geen `PidsLimit` kent.

## Veelvoorkomende fouten

- **`--privileged` gebruiken om een rechtenfout "snel op te lossen"**: `--privileged` schakelt vrijwel alle containerisolatie uit (geeft alle host-capabilities en toegang tot host-apparaten). Zoek altijd uit welke ene specifieke capability of mount echt nodig is.
- **Onbedoeld poorten op `0.0.0.0` publiceren (en UFW omzeilen)**: `-p 8080:8080` bindt op alle interfaces, én de standaard Docker-daemon schrijft eigen `iptables`/`nftables`-regels die `ufw`-blokkades op Ubuntu kunnen omzeilen. Bind interne diensten expliciet op `127.0.0.1:8080:8080` als ze alleen via een lokale reverse proxy bereikbaar mogen zijn.
- **`--read-only` zonder `--tmpfs` voor schrijfpaden**: veel applicaties (zoals Nginx of Python-apps) schrijven tijdelijke bestanden naar `/tmp`, `/var/cache` of `/run`. Voeg alleen die specifieke paden als beperkte `--tmpfs` toe.
- **Image-tags zoals `:latest` gebruiken zonder updates**: pin images op een specifieke versie (en bij kritieke workloads op SHA-256 digest) en scan images regelmatig op bekende CVE's.
- **Secrets in `ENV`-variabelen of `Dockerfile` bakken**: omgevingsvariabelen zijn zichtbaar via `docker inspect`. Gebruik gemounte secret-bestanden met strikte bestandsrechten (`0400`) en `:ro`.

## Controle achteraf

- Controleer binnen de draaiende container met `docker exec web-api id` dat het proces niet als `uid=0(root)` draait.
- Test dat schrijven naar het rootbestandssysteem geblokkeerd wordt: `docker exec web-api touch /testbestand` moet falen met `Read-only file system`.
- Verifieer met `ss -tlnp` op de host dat gepubliceerde poorten alleen op het bedoelde IP-adres (`127.0.0.1` of het gewenste netwerk) luisteren.

## Waarschuwingen

> [!GEVAAR] Mount `/var/run/docker.sock` nooit in een container die blootstaat aan gebruikersinvoer of onvertrouwd netwerkverkeer, en gebruik `--privileged` nooit voor reguliere applicaties. Beide geven bij compromittering vrijwel directe volledige controle over de Linux-host.

> [!WAARSCHUWING] Wie op een Ubuntu-host lid is van de groep `docker` kan zonder `sudo`-wachtwoord root worden op de host. Geef deze groepsrechten alleen aan volledige systeembeheerders of schakel over op rootless Podman of Docker Rootless.

> [!VERIFIEER] In `compose.yaml` ondersteunt Docker Compose v2 zowel rechtstreekse sleutels (`mem_limit`, `cpus`, `pids_limit`) als `deploy.resources.limits`; afhankelijk van de versie van Docker Compose of `podman-compose` kan de exacte sleutelnaam verschillen. Gebruik op RHEL/Rocky met SELinux bij bind-mounts daarnaast het juiste label (`:ro,Z` voor een privé-mount of `:ro,z` voor een gedeelde mount), anders blokkeert SELinux de toegang.
