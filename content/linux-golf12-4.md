---
id: lnx12-selinux-semanage-fcontext-restorecon
title: SELinux-bestandscontexten blijvend herstellen met semanage fcontext en restorecon
category: linux
subcategory: SELinux
description: Bestandscontexten onder SELinux blijvend vastleggen met semanage fcontext en toepassen met restorecon zodat rechten na een relabel behouden blijven.
kind: procedure
platform: RHEL / Rocky Linux / AlmaLinux / Fedora
difficulty: gemiddeld
tech: [Linux, SELinux, semanage, restorecon]
tags: [selinux, fcontext, restorecon, semanage, security, labels]
wp: [B1-K1-W2, P2-K1-W2]
related: [lnx12-selinux-audit2allow-boolean-analyse, lnx12-apparmor-profiel-complain-enforce]
status: unverified
errorcodes: []
---

## Situatie

Wanneer je webcontent, databasebestanden of applicatiedata buiten de standaardmappen plaatst (bijvoorbeeld in `/srv/webapp` in plaats van `/var/www/html`), blokkeert SELinux de toegang vaak met `Permission denied`, ook al staan de Unix-rechten (`chmod`/`chown`) goed. Het tijdelijk aanpassen van labels met `chcon` werkt wel direct, maar gaat verloren zodra `restorecon` of een volledige filesystem-relabel draait.

Met `semanage fcontext` leg je de gewenste bestandscontext blijvend vast in het SELinux-beleid, waarna `restorecon` de labels daadwerkelijk op schijf aanpast.

## Benodigdheden en controle vooraf

Controleer eerst of SELinux actief is en of het hulpprogramma `semanage` is geïnstalleerd.

```bash safe
getenforce
ls -Zd /srv/webapp
```

Voorbeelduitvoer:

```output
Enforcing
unconfined_u:object_r:var_t:s0 /srv/webapp
```

Is `semanage` nog niet aanwezig, installeer dan het pakket `policycoreutils-python-utils`:

```bash change admin
sudo dnf install -y policycoreutils-python-utils
```

## Stappenplan

### 1. Bepaal de gewenste SELinux-typecontext

Bekijk welk type de standaardmap van de dienst gebruikt (zoals `/var/www/html` voor Apache/Nginx):

```bash safe
ls -Zd /var/www/html
```

Voorbeelduitvoer:

```output
system_u:object_r:httpd_sys_content_t:s0 /var/www/html
```

Voor alleen-lezen webcontent gebruik je `httpd_sys_content_t`. Moet de webserver ook kunnen schrijven (bijvoorbeeld een uploadmap), gebruik dan `httpd_sys_rw_content_t`.

### 2. Voeg een blijvende fcontext-regel toe

Voeg de regel toe met een reguliere expressie die zowel de map zelf als alle onderliggende mappen en bestanden omvat (`(/.*)?`):

```bash change admin
sudo semanage fcontext -a -t httpd_sys_content_t '/srv/webapp(/.*)?'
```

> [!TIP] Zet het pad met `(/.*)?` altijd tussen enkele aanhalingstekens zodat de shell de haakjes en het vraagteken niet zelf interpreteert.

### 3. Controleer de verwachte context en pas deze toe

Test eerst in dry-run-modus (`-n`) wat `restorecon` gaat aanpassen:

```bash safe admin
sudo restorecon -Rvn /srv/webapp
```

Pas daarna de contexten daadwerkelijk recursief toe:

```bash change admin
sudo restorecon -Rv /srv/webapp
```

Voorbeelduitvoer:

```output
Relabeled /srv/webapp from unconfined_u:object_r:var_t:s0 to unconfined_u:object_r:httpd_sys_content_t:s0
Relabeled /srv/webapp/index.html from unconfined_u:object_r:var_t:s0 to unconfined_u:object_r:httpd_sys_content_t:s0
```

## Controle en beheer van lokale regels

Controleer alle zelf toegevoegde fcontext-regels met `-C` (customizations) en verifieer het resultaat op schijf:

```bash safe admin
sudo semanage fcontext -l -C
matchpathcon /srv/webapp/index.html
ls -Z /srv/webapp/index.html
```

Een lokale regel wijzigen of verwijderen gaat met `-m` (modify) of `-d` (delete), gevolgd door `restorecon`:

```bash change admin
sudo semanage fcontext -d '/srv/webapp(/.*)?'
sudo restorecon -Rv /srv/webapp
```

## Veelgemaakte fouten

- **Gebruik van `chcon` in plaats van `semanage fcontext`**: `chcon` schrijft niet naar het beleid. Na een herlabelactie (`restorecon` of `/.autorelabel`) valt het bestand terug op het oude label en stopt de dienst weer.
- **Verkeerde regex**: `/srv/webapp/*` is een shell-glob en geen geldige PCRE-expressie voor `semanage`. Gebruik altijd `/srv/webapp(/.*)?` om zowel de map zelf als alle inhoud te raken.
- **Bestanden verplaatsen met `mv` in plaats van kopiëren met `cp`**: `mv` behoudt het oude SELinux-label (bijvoorbeeld `user_home_t` uit `/home/beheer`), terwijl `cp` het label van de doelmap overneemt. Voer na een `mv` altijd `restorecon -Rv` uit.

---
id: lnx12-selinux-audit2allow-boolean-analyse
title: SELinux-blokkades oplossen met sealert, booleans en audit2allow
category: linux
subcategory: SELinux
description: Systematisch SELinux AVC-denials analyseren en veilig oplossen via bestandscontexten, booleans of een minimale eigen beleidsmodule met audit2allow.
kind: troubleshooting
platform: RHEL / Rocky Linux / AlmaLinux / Fedora
difficulty: gevorderd
tech: [Linux, SELinux, sealert, audit2allow, semanage]
tags: [selinux, avc, sealert, audit2allow, booleans, troubleshooting]
wp: [B1-K1-W3, P2-K2-W1]
related: [lnx12-selinux-semanage-fcontext-restorecon, lnx12-auditd-regels-bestandswijzigingen-volgen]
status: unverified
errorcodes: []
---

## Situatie

Een dienst werkt niet of geeft `Permission denied`, terwijl bestandsrechten en firewallregels kloppen. In plaats van SELinux uit te schakelen (`setenforce 0`), los je de blokkade gericht op in een vaste volgorde:

1. Controleer of een bestandscontext verkeerd staat.
2. Controleer of er een bestaande SELinux-boolean is.
3. Controleer of een netwerkpoort moet worden gelabeld.
4. Maak alleen als laatste redmiddel een lokale beleidsmodule met `audit2allow`.

## Stap 1: AVC-denials opsporen

Zoek recente SELinux-blokkades (Access Vector Cache denials) in het auditlog:

```bash safe admin
sudo ausearch -m avc,user_avc -ts recent
```

Voor een beter leesbare diagnose en concrete oplossingsvoorstellen gebruik je `sealert` (uit het pakket `setroubleshoot-server`):

```bash safe admin
sudo sealert -a /var/log/audit/audit.log
```

Voorbeelduitvoer (ingekort):

```output
SELinux is preventing /usr/sbin/httpd from name_connect access on the tcp_socket port 8080.

*****  Plugin catchall_boolean (89.3 confidence) suggests   ******************
If you want to allow httpd to can network connect
Then you must tell SELinux about this by enabling the 'httpd_can_network_connect' boolean.
Do
setsebool -P httpd_can_network_connect 1
```

## Stap 2: Oplossen met een SELinux-boolean

Veel gangbare scenario's (zoals Nginx/Apache als reverse proxy naar een backend-poort of toegang tot NFS/CIFS-shares) zijn vooraf ingebouwd als booleans.

Zoek relevante booleans en hun beschrijving:

```bash safe admin
sudo semanage boolean -l | grep httpd
```

Schakel de benodigde boolean blijvend (`-P`) in:

```bash change admin
sudo setsebool -P httpd_can_network_connect on
```

Controleer de status:

```bash safe
getsebool httpd_can_network_connect
```

## Stap 3: Niet-standaard netwerkpoorten labelen

Luistert een dienst op een afwijkende poort (bijvoorbeeld SSH op `2222` of Nginx op `8443`), voeg de poort dan toe aan het juiste poorttype:

```bash safe admin
sudo semanage port -l | grep http_port_t
```

```bash change admin
sudo semanage port -a -t http_port_t -p tcp 8443
```

## Stap 4: Lokale beleidsmodule met audit2allow (laatste redmiddel)

Als bestandscontexten, booleans en poortlabels het probleem niet oplossen (bijvoorbeeld bij maatwerksoftware), genereer je een minimale beleidsmodule uit de specifieke denials van dat proces.

```bash change admin
sudo ausearch -c 'myapp' --raw | sudo audit2allow -M my-myapp
```

Controleer **altijd** eerst het gegenereerde `.te`-bestand (Type Enforcement) om te voorkomen dat je te brede rechten toekent:

```bash safe
cat my-myapp.te
```

Voorbeelduitvoer:

```output
module my-myapp 1.0;

require {
        type myapp_t;
        type var_run_t;
        class sock_file write;
}

#============= myapp_t ==============
allow myapp_t var_run_t:sock_file write;
```

Is de regel nauwkeurig en verantwoord, installeer dan de gecompileerde `.pp`-module:

```bash change admin
sudo semodule -i my-myapp.pp
```

Controleer of de module actief is, en verwijder deze zo nodig weer:

```bash safe admin
sudo semodule -l | grep my-myapp
```

```bash change admin
sudo semodule -r my-myapp
```

> [!WAARSCHUWING] Zet een hele server tijdens troubleshooting niet op `Permissive` als dat niet nodig is. Je kunt tijdelijk één enkel domein in permissive-modus zetten met `sudo semanage permissive -a httpd_t` en na afloop weer terugzetten met `sudo semanage permissive -d httpd_t`.

## Veelgemaakte fouten

- **Blind `audit2allow` draaien op het volledige auditlog**: hierdoor worden ook oude of ongewenste denials toegestaan. Filter altijd eerst met `ausearch -c '<proces>' -ts recent`.
- **Vergeten van `-P` bij `setsebool`**: zonder `-P` gaat de wijziging verloren na een herstart van de server.
- **Geen nieuwe denials zien door `dontaudit`-regels**: sommige blokkades worden bewust niet gelogd. Tijdens diepgaande analyse kun je dit tijdelijk uitschakelen met `sudo semodule -DB` en daarna direct herstellen met `sudo semodule -B`.

---
id: lnx12-apparmor-profiel-complain-enforce
title: AppArmor-profielen beheren tussen complain- en enforce-modus op Ubuntu
category: linux
subcategory: AppArmor
description: AppArmor-profielen inspecteren, tijdelijk in complain-modus zetten, meldingen verwerken met aa-logprof en veilig terugschakelen naar enforce-modus.
kind: procedure
platform: Ubuntu / Debian
difficulty: gemiddeld
tech: [Linux, AppArmor, Ubuntu, systemd]
tags: [apparmor, security, ubuntu, complain, enforce, aa-logprof]
wp: [B1-K1-W2, P2-K1-W2]
related: [lnx12-selinux-semanage-fcontext-restorecon, lnx12-auditd-regels-bestandswijzigingen-volgen]
status: unverified
errorcodes: []
---

## Situatie

Ubuntu gebruikt standaard AppArmor als Mandatory Access Control (MAC)-systeem. In tegenstelling tot SELinux (dat met bestandslabels werkt) beperkt AppArmor processen op basis van pad-gebaseerde profielen in `/etc/apparmor.d/`. Wanneer een nieuwe applicatieversie of gewijzigde configuratie wordt geblokkeerd door AppArmor, wil je het profiel gecontroleerd in `complain`-modus testen, de benodigde uitzonderingen toevoegen en daarna terugkeren naar `enforce`-modus.

## Benodigdheden

Installeer `apparmor-utils` als de `aa-*` beheercommando's nog niet aanwezig zijn:

```bash change admin
sudo apt update && sudo apt install -y apparmor-utils
```

## Stappenplan

### 1. Huidige AppArmor-status bekijken

Bekijk welke profielen geladen zijn en in welke modus ze draaien:

```bash safe admin
sudo aa-status
```

Voorbeelduitvoer (ingekort):

```output
apparmor module is loaded.
42 profiles are loaded.
40 profiles are in enforce mode.
   /usr/sbin/named
   /usr/sbin/tcpdump
2 profiles are in complain mode.
   /usr/sbin/nginx
```

### 2. Een profiel in complain-modus zetten

In `complain`-modus blokkeert AppArmor niets, maar logt elke afwijkende actie als `ALLOWED`. Schakel een profiel om naar `complain`:

```bash change admin
sudo aa-complain /etc/apparmor.d/usr.sbin.nginx
```

Herstart of herlaad de betreffende dienst en voer de acties uit die eerder faalden, zodat alle benodigde toegangsrechten worden gelogd.

### 3. Meldingen controleren in het logboek

Bekijk AppArmor-meldingen via het kernellog of `journalctl`:

```bash safe admin
sudo journalctl -k --since "15 minutes ago" | grep -i apparmor
```

Voorbeelduitvoer:

```output
audit: type=1400 audit(1715001234.120:88): apparmor="ALLOWED" operation="open" profile="/usr/sbin/nginx" name="/srv/webapp/index.html" pid=1482 comm="nginx" requested_mask="r" denied_mask="r"
```

### 4. Profiel bijwerken met aa-logprof of local override

Je kunt gelogde meldingen interactief verwerken met `aa-logprof`:

```bash change admin
sudo aa-logprof
```

Voor eigen paden verdient het vaak de voorkeur om een lokale aanvulling te plaatsen in `/etc/apparmor.d/local/<profielnaam>` (bijvoorbeeld `/etc/apparmor.d/local/usr.sbin.nginx`), zodat pakketupdates het hoofdprofiel niet overschrijven:

```text
/srv/webapp/ r,
/srv/webapp/** r,
```

Herlaad het profiel na handmatige bewerking:

```bash change admin
sudo apparmor_parser -r /etc/apparmor.d/usr.sbin.nginx
```

### 5. Terugschakelen naar enforce-modus

Zet het profiel weer op `enforce` zodra alle legitieme acties zijn toegestaan:

```bash change admin
sudo aa-enforce /etc/apparmor.d/usr.sbin.nginx
```

## Controle

Verifieer dat het profiel in `enforce`-modus staat en dat de dienst zonder nieuwe `DENIED`-meldingen functioneert:

```bash safe admin
sudo aa-status | grep -E "enforce|complain|nginx"
sudo journalctl -k --since "5 minutes ago" | grep -i 'apparmor="DENIED"'
```

> [!LET OP] Gebruik `aa-disable` alleen als tijdelijke noodmaatregel. Het plaatst een symlink in `/etc/apparmor.d/disable/` waardoor het proces helemaal geen AppArmor-bescherming meer heeft.

## Veelgemaakte fouten

- **Vergeten het profiel te herladen na handmatig aanpassen**: een wijziging in `/etc/apparmor.d/` wordt pas actief na `apparmor_parser -r` of `systemctl reload apparmor`.
- **Komma vergeten aan het einde van een regel**: elke regel in een AppArmor-profiel moet eindigen met een komma (`,`), anders weigert `apparmor_parser` het profiel te laden.
- **Hoofdprofiel direct bewerken in plaats van `/etc/apparmor.d/local/`**: bij een `apt upgrade` ontstaan er dan merge-conflicten of worden je regels overschreven.

---
id: lnx12-auditd-regels-bestandswijzigingen-volgen
title: Kritieke bestanden en commando's monitoren met Linux auditd en ausearch
category: linux
subcategory: Auditing
description: Blijvende auditd-regels instellen in /etc/audit/rules.d om wijzigingen aan systeem- en configuratiebestanden en root-commando's te loggen en doorzoeken met ausearch.
kind: procedure
platform: Linux (RHEL / Ubuntu / Debian)
difficulty: gemiddeld
tech: [Linux, auditd, auditctl, ausearch, aureport]
tags: [auditd, auditing, ausearch, aureport, logging, security]
wp: [B1-K1-W2, P2-K2-W1]
related: [lnx12-aide-bestandsintegriteit-baseline, lnx12-sudoers-visudo-granulaire-rechten, lnx12-selinux-audit2allow-boolean-analyse]
status: unverified
errorcodes: []
---

## Situatie

Voor beveiligingsmonitoring en incidentonderzoek wil je exact kunnen nagaan wie een gevoelig bestand (zoals `/etc/passwd` of `/etc/sudoers`) heeft gewijzigd, of welke commando's als `root` zijn uitgevoerd. Het Linux Audit Framework (`auditd`) legt deze gebeurtenissen op kernelniveau vast in `/var/log/audit/audit.log`, inclusief gebruikers-ID (`auid`), procesnaam en tijdstip.

## Installatie en status

Controleer of `auditd` actief is (op Ubuntu/Debian installeer je het pakket `auditd`, op RHEL-systemen `audit`):

```bash safe admin
sudo systemctl status auditd
sudo auditctl -s
```

## Blijvende auditregels configureren

Plaats eigen regels niet rechtstreeks in `/etc/audit/audit.rules`, maar in een los bestand in `/etc/audit/rules.d/`, bijvoorbeeld `/etc/audit/rules.d/50-security.rules`:

```conf
# Wijzigingen aan gebruikers- en wachtwoordbestanden volgen
-w /etc/passwd -p wa -k identity_changes
-w /etc/group -p wa -k identity_changes
-w /etc/shadow -p wa -k identity_changes

# Sudo-configuratie bewaken
-w /etc/sudoers -p wa -k sudoers_changes
-w /etc/sudoers.d/ -p wa -k sudoers_changes

# SSH-serverconfiguratie bewaken
-w /etc/ssh/sshd_config -p wa -k sshd_config_changes
-w /etc/ssh/sshd_config.d/ -p wa -k sshd_config_changes

# Uitgevoerde commando's met effectief root-recht (64-bit)
-a always,exit -F arch=b64 -S execve -F euid=0 -F auid>=1000 -F auid!=4294967295 -k root_commands
```

Toelichting op de belangrijkste opties:

| Optie | Betekenis |
|---|---|
| `-w <pad>` | Watch op een bestand of map |
| `-p wa` | Log bij schrijven (`w`) en attribuutwijzigingen (`a` zoals `chmod`/`chown`) |
| `-k <sleutel>` | Eigen zoeklabel (key) om later gericht te filteren met `ausearch` |
| `auid>=1000` | Filtert op interactieve gebruikers en negeert systeemdaemons (`auid=-1` oftewel `4294967295`) |

Laad de regels en verifieer de actieve regelset:

```bash change admin
sudo augenrules --load
```

```bash safe admin
sudo auditctl -l
```

## Gebeurtenissen doorzoeken met ausearch en aureport

Zoek gebeurtenissen op basis van de gekozen sleutel (`-k`). De vlag `-i` (interpret) vertaalt numerieke UID's en tijdstempels naar leesbare namen en datums:

```bash safe admin
sudo ausearch -k sudoers_changes -i
sudo ausearch -k root_commands -ts today -i
```

Voorbeelduitvoer (ingekort):

```output
type=PROCTITLE msg=audit(05/12/2026 14:10:02.411:312) : proctitle=visudo -f /etc/sudoers.d/webadmins
type=PATH msg=audit(05/12/2026 14:10:02.411:312) : item=1 name=/etc/sudoers.d/webadmins nametype=CREATE
type=SYSCALL msg=audit(05/12/2026 14:10:02.411:312) : arch=x86_64 syscall=openat success=yes auid=beheer uid=root comm=visudo exe=/usr/sbin/visudo key=sudoers_changes
```

Maak een beknopt overzicht per sleutel of gewijzigd bestand met `aureport`:

```bash safe admin
sudo aureport -k --summary
sudo aureport -f --summary
```

> [!WAARSCHUWING] Voeg de optie `-e 2` (immutable mode) pas toe in een eigen afsluitend regelbestand (zoals `99-finalize.rules`) wanneer je regels volledig zijn getest. In immutable-modus kunnen auditregels pas weer worden gewijzigd na een herstart van het systeem.

## Veelgemaakte fouten

- **Gebruik van `-p rwxa` op drukke bestanden**: het loggen van elke leesactie (`r`) op `/etc/passwd` vult `/var/log/audit/audit.log` razendsnel. Gebruik `-p wa` voor wijzigingen.
- **Herstarten met `systemctl restart auditd`**: `auditd` blokkeert standaard een gewone `systemctl restart` vanuit de kernelbescherming. Gebruik `sudo service auditd restart` of laad regels zonder herstart via `sudo augenrules --load`.
- **Vergeten van `auid!=4294967295` bij `execve`-regels**: zonder dit filter worden ook alle interne cronjobs en systemd-processen gelogd, wat veel ruis oplevert.

---
id: lnx12-aide-bestandsintegriteit-baseline
title: Bestandsintegriteit op Linux bewaken met AIDE-baseline en periodieke checks
category: linux
subcategory: Auditing
description: Een AIDE-baseline aanmaken, wijzigingen aan systeembestanden detecteren en de database veilig bijwerken na regulier onderhoud.
kind: procedure
platform: Linux (RHEL / Ubuntu / Debian)
difficulty: gemiddeld
tech: [Linux, AIDE, systemd]
tags: [aide, fim, integriteit, baseline, security, monitoring]
wp: [B1-K1-W2, P2-K2-W1]
related: [lnx12-auditd-regels-bestandswijzigingen-volgen, lnx12-pam-faillock-account-vergrendeling]
status: unverified
errorcodes: []
---

## Situatie

AIDE (Advanced Intrusion Detection Environment) is een File Integrity Monitoring (FIM)-hulpmiddel dat cryptografische hashes, rechten, eigenaarschap en tijdstempels van systeembestanden opslaat in een lokale database. Door periodiek de huidige toestand tegen deze baseline te vergelijken, merk je ongeautoriseerde aanpassingen aan binaries, bibliotheken of configuratiebestanden snel op.

## Installatie

Op RHEL / Rocky / AlmaLinux:

```bash change admin
sudo dnf install -y aide
```

Op Ubuntu / Debian:

```bash change admin
sudo apt update && sudo apt install -y aide aide-common
```

## Stappenplan

### 1. Configuratie controleren en vluchtige mappen uitsluiten

Het configuratiebestand staat op RHEL in `/etc/aide.conf` en op Debian/Ubuntu in `/etc/aide/aide.conf` (met modulaire regels in `/etc/aide/aide.conf.d/`). Sluit mappen uit die continu veranderen om valse meldingen te voorkomen:

```conf
# Voorbeeld van gerichte opname en uitsluiting in /etc/aide.conf
/etc    CONTENT_EX
/usr/sbin CONTENT_EX
/usr/bin CONTENT_EX
!/var/log/.*
!/tmp/.*
!/run/.*
```

### 2. Initiële baseline aanmaken

Maak de eerste database aan op een schoon, pas ingericht en gepatched systeem.

Op RHEL / Rocky / AlmaLinux:

```bash change admin
sudo aide --init
sudo mv /var/lib/aide/aide.db.new.gz /var/lib/aide/aide.db.gz
```

Op Ubuntu / Debian:

```bash change admin
sudo aideinit
sudo mv /var/lib/aide/aide.db.new /var/lib/aide/aide.db
```

> [!TIP] Bewaar een kopie van `aide.db` (of de SHA-256-hash ervan) op een extern alleen-lezen systeem. Als een aanvaller root-rechten krijgt op de server, kan hij anders ook de lokale AIDE-database aanpassen.

### 3. Integriteitscontrole uitvoeren

Vergelijk het actuele bestandssysteem met de baseline:

```bash safe admin
sudo aide --check
```

Op Debian/Ubuntu kun je expliciet de gegenereerde configuratie meegeven als dat nodig is:

```bash safe admin
sudo aide --config=/etc/aide/aide.conf --check
```

Voorbeelduitvoer bij een gedetecteerde wijziging:

```output
Start timestamp: 2026-05-12 09:00:01 +0200 (AIDE 0.16)
AIDE found differences between database and filesystem!!

Summary:
  Total number of entries:      48210
  Added entries:                1
  Removed entries:              0
  Changed entries:              1

Added entries:
f+++++++++++++++++: /etc/cron.d/onbekend-script

Changed entries:
f   ...   ..C.. : /etc/ssh/sshd_config
```

### 4. Baseline bijwerken na gepland onderhoud

Na een reguliere update (`dnf update` of `apt upgrade`) rapporteert AIDE veel gewijzigde bestanden. Werk daarna de baseline gecontroleerd bij:

Op RHEL / Rocky / AlmaLinux:

```bash change admin
sudo aide --update
sudo mv /var/lib/aide/aide.db.new.gz /var/lib/aide/aide.db.gz
```

Op Ubuntu / Debian:

```bash change admin
sudo aide --config=/etc/aide/aide.conf --update
sudo mv /var/lib/aide/aide.db.new /var/lib/aide/aide.db
```

### 5. Periodieke controle plannen met systemd

Maak een eenvoudige systemd-service (`/etc/systemd/system/aide-check.service`) en timer (`/etc/systemd/system/aide-check.timer`) aan voor een dagelijkse check:

```ini
[Unit]
Description=Dagelijkse AIDE bestandsintegriteitscontrole

[Service]
Type=oneshot
ExecStart=/usr/sbin/aide --check
```

```ini
[Unit]
Description=Start AIDE controle dagelijks om 04:00

[Timer]
OnCalendar=*-*-* 04:00:00
Persistent=true

[Install]
WantedBy=timers.target
```

Activeer de timer:

```bash change admin
sudo systemctl daemon-reload
sudo systemctl enable --now aide-check.timer
```

## Controle

Controleer of de timer gepland staat en bekijk de uitkomst van de laatste run:

```bash safe admin
systemctl list-timers aide-check.timer
sudo journalctl -u aide-check.service -n 30
```

## Veelgemaakte fouten

- **Vergeten om `aide.db.new` te hernoemen naar `aide.db`**: `aide --init` en `aide --update` schrijven bewust naar een `.new`-bestand zodat de oude database niet per ongeluk wordt overschreven. Zonder `mv` blijft `aide --check` tegen de verouderde database controleren.
- **Database bijwerken zonder de meldingen te bekijken**: draai vóór een update-onderhoudsvenster altijd eerst `aide --check`, zodat je zeker weet dat je geen ongewenste wijzigingen meeneemt in de nieuwe baseline.

---
id: lnx12-pam-faillock-account-vergrendeling
title: Brute-force blokkeren met pam_faillock en vergrendelde accounts vrijgeven
category: linux
subcategory: Authenticatie
description: Accounts automatisch tijdelijk vergrendelen na herhaalde mislukte aanmeldpogingen met pam_faillock en vergrendelingen beheren met het faillock-commando.
kind: procedure
platform: Linux (RHEL 8/9 / Ubuntu 22.04+ / Debian 12+)
difficulty: gemiddeld
tech: [Linux, PAM, pam_faillock, authselect]
tags: [pam, faillock, brute-force, authenticatie, security, lockout]
wp: [B1-K1-W2, P2-K1-W2]
related: [lnx12-sudoers-visudo-granulaire-rechten, lnx12-ssh-certificate-authority-host-user]
status: unverified
errorcodes: []
---

## Situatie

Om wachtwoord-brute-force op SSH en lokale logins te beperken, gebruik je op moderne Linux-distributies de PAM-module `pam_faillock` (de opvolger van het verouderde `pam_tally2`). Na een instelbaar aantal mislukte aanmeldpogingen wordt het account automatisch tijdelijk vergrendeld.

> [!GEVAAR] Fouten in PAM-configuratie kunnen alle logins (inclusief `sudo` en SSH) blokkeren. Houd tijdens het testen altijd een aparte, al ingelogde root-sessie open en test inloggen in een tweede terminal voordat je de eerste sluit.

## Stappenplan

### 1. Beleid instellen in `/etc/security/faillock.conf`

Moderne versies van `pam_faillock` lezen hun centrale instellingen uit `/etc/security/faillock.conf`. Configureer duidelijke drempelwaarden:

```conf
# Aantal mislukte pogingen voordat vergrendeling optreedt
deny = 5

# Tijdvenster in seconden waarin mislukte pogingen worden geteld (15 min)
fail_interval = 900

# Duur van de vergrendeling in seconden (10 min; 0 = alleen handmatig vrijgeven)
unlock_time = 600

# Log vergrendelingen naar syslog/audit
audit

# Geef de gebruiker geen hint over de vergrendeling bij login
silent
```

> [!LET OP] Voeg `even_deny_root` alleen toe als je ook `root_unlock_time = 60` instelt en console-toegang hebt, anders kan een aanvaller het root-account langdurig blokkeren (Denial of Service).

### 2. pam_faillock activeren

#### Op RHEL / Rocky / AlmaLinux (met authselect)

Gebruik `authselect` in plaats van handmatig de PAM-bestanden aan te passen:

```bash safe admin
sudo authselect current
```

```bash change admin
sudo authselect enable-feature with-faillock
sudo authselect apply-changes
```

#### Op Ubuntu / Debian

Controleer eerst of `pam_faillock.so` aanwezig is in `/lib/x86_64-linux-gnu/security/` of `/usr/lib/x86_64-linux-gnu/security/`. Voeg de regels toe in `/etc/pam.d/common-auth` rond `pam_unix.so` (maak eerst een back-up van de bestanden):

```conf
# Vóór pam_unix.so:
auth    required                        pam_faillock.so preauth

# Direct na pam_unix.so (vervang [success=1 default=ignore] door [success=2 default=ignore] indien nodig):
auth    [default=die]                   pam_faillock.so authfail
auth    sufficient                      pam_faillock.so authsucc
```

En voeg in `/etc/pam.d/common-account` bovenaan toe:

```conf
account required                        pam_faillock.so
```

## Vergrendelde accounts inspecteren en vrijgeven

Bekijk het aantal mislukte aanmeldpogingen voor een specifieke gebruiker of voor alle gebruikers:

```bash safe admin
sudo faillock --user jan
```

Voorbeelduitvoer:

```output
jan:
When                Type  Source                                           Valid
2026-05-12 10:14:01 RHOST 192.168.50.22                                        V
2026-05-12 10:14:08 RHOST 192.168.50.22                                        V
2026-05-12 10:14:15 RHOST 192.168.50.22                                        V
2026-05-12 10:14:21 RHOST 192.168.50.22                                        V
2026-05-12 10:14:29 RHOST 192.168.50.22                                        V
```

Geef het account direct vrij door de teller te resetten:

```bash change admin
sudo faillock --user jan --reset
```

## Controle

Test in een tweede sessie met een testaccount: voer 5 keer een fout wachtwoord in, controleer met `sudo faillock --user testgebruiker` dat er 5 geldige (`V`) meldingen staan, en verifieer dat inloggen met het juiste wachtwoord pas weer lukt na `unlock_time` of na `faillock --user testgebruiker --reset`.

## Veelgemaakte fouten

- **`pam_faillock.so` vergeten in `account`-stack**: zonder `account required pam_faillock.so` kan een vergrendeld account soms toch inloggen via SSH-keys, omdat de `auth`-stack bij public-key authenticatie wordt overgeslagen.
- **Verkeerde sprongtelling (`[success=N]`) in Ubuntu's `common-auth`**: als je extra regels toevoegt na `pam_unix.so`, moet de `success`-sprong exact kloppen, anders wordt `pam_faillock.so authfail` ook bij een geldig wachtwoord uitgevoerd.
- **`unlock_time = 0` zonder goed beheerproces**: permanente vergrendeling dwingt beheerders om elk verkeerd getypt wachtwoord handmatig vrij te geven en maakt account-lockout-aanvallen aantrekkelijker.

---
id: lnx12-sudoers-visudo-granulaire-rechten
title: Granulaire sudo-rechten veilig beheren via /etc/sudoers.d en visudo
category: linux
subcategory: Authenticatie
description: Beperkte sudo-rechten toekennen per groep of taak via /etc/sudoers.d met syntaxiscontrole via visudo en zonder gevaarlijke wildcards.
kind: procedure
platform: Linux (RHEL / Ubuntu / Debian)
difficulty: beginner
tech: [Linux, sudo, visudo]
tags: [sudo, sudoers, visudo, least-privilege, rechten, security]
wp: [B1-K1-W2, P2-K1-W2]
related: [lnx12-auditd-regels-bestandswijzigingen-volgen, lnx12-pam-faillock-account-vergrendeling]
status: unverified
errorcodes: []
---

## Situatie

Gebruikers volledige `ALL=(ALL:ALL) ALL`-rechten geven is in strijd met het principe van *least privilege*. Door rechten op te splitsen in losse bestanden onder `/etc/sudoers.d/` en alleen specifieke commando's met volledige paden toe te staan, houd je het beheer overzichtelijk, veilig en bestand tegen pakketupdates.

## Basisregels voor veilig sudo-beheer

1. Bewerk `/etc/sudoers` en bestanden in `/etc/sudoers.d/` **altijd** via `visudo` (dit voorkomt syntaxisfouten die `sudo` onbruikbaar maken).
2. Bestandsnamen in `/etc/sudoers.d/` mogen geen punt (`.`) bevatten en niet eindigen op `~` (anders negeert `sudo` het bestand).
3. Bestandsrechten moeten `0440` zijn met eigenaar `root:root`.

## Stappenplan

### 1. Een drop-in bestand aanmaken met visudo

Maak een nieuw beleidsbestand aan voor bijvoorbeeld webbeheerders (groep `webadmins`):

```bash change admin
sudo visudo -f /etc/sudoers.d/10-webadmins
```

Plaats gerichte regels met volledige paden naar de binaries:

```conf
# Beveiligde defaults voor deze groep
Defaults:%webadmins use_pty, logfile="/var/log/sudo-webadmins.log", timestamp_timeout=5

# Groep webadmins mag alleen Nginx controleren, testen en herladen
%webadmins ALL=(root) /usr/bin/systemctl status nginx, \
                      /usr/bin/systemctl reload nginx, \
                      /usr/sbin/nginx -t
```

> [!TIP] Controleer altijd het exacte pad van een commando met `command -v systemctl` of `which nginx`, omdat `/bin` vs `/usr/bin` per distributie kan verschillen.

### 2. Rechten en syntaxis controleren

Controleer de syntaxis van alle sudoers-bestanden én de bestandsrechten:

```bash safe admin
sudo visudo -c
ls -l /etc/sudoers.d/10-webadmins
```

Voorbeelduitvoer:

```output
/etc/sudoers: parsed OK
/etc/sudoers.d/10-webadmins: parsed OK
-r--r----- 1 root root 284 May 12 11:05 /etc/sudoers.d/10-webadmins
```

### 3. Effectieve rechten van een gebruiker testen

Controleer welke commando's een specifieke gebruiker daadwerkelijk mag uitvoeren:

```bash safe admin
sudo -l -U lisa
```

Voorbeelduitvoer:

```output
Matching Defaults entries for lisa on web01:
    env_reset, mail_badpass, use_pty, logfile=/var/log/sudo-webadmins.log, timestamp_timeout=5

User lisa may run the following commands on web01:
    (root) /usr/bin/systemctl status nginx, /usr/bin/systemctl reload nginx, /usr/sbin/nginx -t
```

## Veelgemaakte fouten en beveiligingsvalkuilen

- **Editors of pagers toestaan met sudo**: geef nooit sudo-rechten op `vim`, `nano`, `less`, `more`, `find` of `awk`. Vanuit al deze programma's kan een gebruiker direct een root-shell starten (bijvoorbeeld `:!sh` in `vim`). Gebruik `sudoedit` (`sudo -e`) als een gebruiker één specifiek configuratiebestand mag bewerken:

```conf
%webadmins ALL=(root) sudoedit /etc/nginx/conf.d/app.conf
```

- **Gevaarlijke wildcards (`*`)**: een regel zoals `/usr/bin/cat /var/log/nginx/*` lijkt onschuldig, maar staat ook `sudo /usr/bin/cat /var/log/nginx/../../etc/shadow` toe via path traversal.
- **Onbedoeld `NOPASSWD` gebruiken**: gebruik `NOPASSWD:` uitsluitend voor geautomatiseerde service-accounts met een enkel veilig commando, niet voor interactieve beheerdersaccounts.

---
id: lnx12-ssh-certificate-authority-host-user
title: SSH-certificaten uitgeven met een eigen SSH CA voor beheer zonder losse sleutels
category: linux
subcategory: SSH
description: Een eigen OpenSSH Certificate Authority opzetten om host- en gebruikerscertificaten met beperkte geldigheid te signeren en authorized_keys-beheer te elimineren.
kind: procedure
platform: Linux (OpenSSH)
difficulty: gevorderd
tech: [Linux, OpenSSH, ssh-keygen, SSH CA]
tags: [ssh, ca, certificaten, authenticatie, security, openssh]
wp: [P2-K1-W1, P2-K1-W2]
related: [lnx12-ssh-proxyjump-bastion-configuratie, lnx12-pam-faillock-account-vergrendeling]
status: unverified
errorcodes: []
---

## Situatie

In grotere Linux-omgevingen wordt het handmatig verspreiden van losse public keys in `~/.ssh/authorized_keys` en het wegklikken van `Are you sure you want to continue connecting` (TOFU) al snel foutgevoelig en onveilig. Met een eigen OpenSSH Certificate Authority (CA) vertrouwen servers één User CA-sleutel en vertrouwen werkstations één Host CA-sleutel. Gebruikerscertificaten kunnen bovendien automatisch verlopen na bijvoorbeeld 8 uur.

## Stappenplan

### 1. CA-sleutelparen genereren (op een beveiligd CA-systeem)

Maak bij voorkeur aparte CA-sleutels voor gebruikers en voor hosts, beschermd met een sterke passphrase:

```bash change
ssh-keygen -t ed25519 -f ca_user -C "Bedrijf SSH User CA"
ssh-keygen -t ed25519 -f ca_host -C "Bedrijf SSH Host CA"
```

> [!GEVAAR] Bewaar de privésleutels (`ca_user` en `ca_host`) nooit op gewone applicatieservers. Alleen de `.pub`-bestanden worden verspreid.

### 2. Hostcertificaat uitgeven voor een server

Kopieer de publieke hostkey `/etc/ssh/ssh_host_ed25519_key.pub` van de doelserver (`web01.intern.local`) naar de CA en signeer deze met `-h` (hostcertificaat), `-n` (geldige hostnamen/IP's) en `-V` (geldigheidsduur):

```bash change
ssh-keygen -s ca_host \
  -I "web01.intern.local" \
  -h \
  -n "web01.intern.local,web01,10.10.20.10" \
  -V +52w \
  ssh_host_ed25519_key.pub
```

Dit maakt `ssh_host_ed25519_key-cert.pub` aan. Kopieer dit certificaat én `ca_user.pub` naar `/etc/ssh/` op de doelserver.

### 3. SSH-server configureren

Maak op de doelserver `/etc/ssh/sshd_config.d/10-ssh-ca.conf` aan:

```conf
HostCertificate /etc/ssh/ssh_host_ed25519_key-cert.pub
TrustedUserCAKeys /etc/ssh/ca_user.pub
```

Test de configuratie en herlaad `sshd`:

```bash safe admin
sudo sshd -t
```

```bash change admin
sudo systemctl reload sshd
```

### 4. Gebruikerscertificaat uitgeven

Signeer de publieke sleutel van een beheerder (`id_ed25519.pub`) met de toegestane Linux-accountnamen (`-n`, principals) en een korte geldigheidsduur (`+8h`):

```bash change
ssh-keygen -s ca_user \
  -I "jan@bedrijf.nl" \
  -n "beheer,jan" \
  -V +8h \
  id_ed25519.pub
```

De gebruiker plaatst het gegenereerde `id_ed25519-cert.pub` naast `id_ed25519` in `~/.ssh/`. OpenSSH gebruikt dit certificaat automatisch bij het verbinden.

### 5. Werkstation de Host CA laten vertrouwen

Voeg op het werkstation één regel toe aan `~/.ssh/known_hosts` (of systeemwijd in `/etc/ssh/ssh_known_hosts`):

```text
@cert-authority *.intern.local ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAA... Bedrijf SSH Host CA
```

## Controle

Inspecteer de inhoud, geldigheid en principals van een certificaat met `ssh-keygen -L`:

```bash safe
ssh-keygen -L -f ~/.ssh/id_ed25519-cert.pub
```

Voorbeelduitvoer (ingekort):

```output
        Type: ssh-ed25519-cert-v01@openssh.com user certificate
        Key ID: "jan@bedrijf.nl"
        Valid: from 2026-05-12T08:55:00 to 2026-05-12T17:00:00
        Principals:
                beheer
                jan
```

Verbind daarna met de server (`ssh beheer@web01.intern.local`): er verschijnt geen hostkey-waarschuwing meer en je logt in zonder dat je sleutel in `authorized_keys` staat.

## Veelgemaakte fouten

- **Klokverschil tussen CA en servers**: certificaten hebben strikte `Valid: from ... to ...`-tijden. Zorg dat NTP/Chrony op alle systemen synchroon loopt.
- **Vergeten van `-h` bij het signeren van een hostkey**: zonder `-h` wordt een gebruikerscertificaat gemaakt, dat door `sshd` als `HostCertificate` wordt geweigerd.
- **Certificaat zonder `-n` (principals) uitgeven**: een gebruikerscertificaat zonder principals kan op elk account inloggen dat geen expliciete principal-lijst afdwingt. Geef altijd expliciet `-n` mee.

---
id: lnx12-ssh-proxyjump-bastion-configuratie
title: Veilig verbinden via een bastion host met SSH ProxyJump en ~/.ssh/config
category: linux
subcategory: SSH
description: Interne Linux-servers veilig bereiken via een bastion host met SSH ProxyJump zonder privésleutels of SSH-agent forwarding bloot te stellen op de jump host.
kind: procedure
platform: Linux / macOS / Windows (OpenSSH)
difficulty: beginner
tech: [Linux, OpenSSH, ProxyJump, Bastion]
tags: [ssh, proxyjump, bastion, jumphost, security, netwerk]
wp: [B1-K1-W2, P2-K1-W1]
related: [lnx12-ssh-certificate-authority-host-user, lnx12-sudoers-visudo-granulaire-rechten]
status: unverified
errorcodes: []
---

## Situatie

Interne servers staan in een afgeschermd netwerksegment en zijn niet direct vanaf internet of het kantoornetwerk via SSH bereikbaar. Beheerders verbinden daarom via een **bastion host** (jump host). Met `ProxyJump` bouwt je lokale SSH-client een versleutelde tunnel door de bastion heen naar de doelserver. Je privésleutel blijft daarbij altijd op je eigen werkstation.

> [!WAARSCHUWING] Vermijd `ForwardAgent yes` (`ssh -A`) op een bastion host. Een beheerder met root-rechten (of een aanvaller) op de bastion kan tijdens je sessie misbruik maken van de doorgestuurde agent-socket om zelf op andere servers in te loggen. `ProxyJump` heeft dit risico niet.

## Ad-hoc verbinden met `-J`

Voor een eenmalige verbinding gebruik je de vlag `-J`:

```bash safe
ssh -J beheer@bastion.bedrijf.nl beheer@10.20.30.15
```

Meerdere sprongen achter elkaar (multi-hop) scheid je met een komma:

```bash safe
ssh -J beheer@bastion1.bedrijf.nl,beheer@bastion2.intern.local beheer@10.20.40.20
```

## Blijvende configuratie in `~/.ssh/config`

Configureer de bastion en het interne subnet in `~/.ssh/config` (zet bestandsrechten op `chmod 600 ~/.ssh/config`):

```conf
# Bastion host
Host bastion
    HostName bastion.bedrijf.nl
    User beheer
    Port 22
    IdentityFile ~/.ssh/id_ed25519_beheer
    IdentitiesOnly yes
    ServerAliveInterval 60
    ServerAliveCountMax 3

# Alle interne servers in het beheernetwerk automatisch via de bastion
Host 10.20.30.*
    User beheer
    ProxyJump bastion
    IdentityFile ~/.ssh/id_ed25519_beheer
    IdentitiesOnly yes
    ForwardAgent no
```

Hierna volstaat een kort commando om direct op een interne server in te loggen:

```bash safe
ssh 10.20.30.15
```

## Bestanden kopiëren via ProxyJump

Ook `scp` en `rsync` werken direct over dezelfde `ProxyJump`-configuratie:

```bash change
scp rapport.tar.gz 10.20.30.15:/tmp/
rsync -avz -e "ssh -J bastion" ./config/ beheer@10.20.30.15:/srv/config/
```

## Vereiste instellingen op de bastion host

Op de bastion host zelf hoeft een beheerder geen interactieve shell op de interne servers te kunnen starten via lokale sleutels, maar TCP-forwarding moet in `/etc/ssh/sshd_config` (of `sshd_config.d/`) wel aanstaan voor `ProxyJump`:

```conf
AllowTcpForwarding yes
X11Forwarding no
PermitRootLogin no
PasswordAuthentication no
```

## Controle en troubleshooting

Lukt het verbinden niet, gebruik dan `-vvv` om te zien of de fout bij de bastion of bij de doelserver optreedt:

```bash safe
ssh -vvv 10.20.30.15
```

Let in de uitvoer op de melding `channel 0: open failed: administratively prohibited: open failed`. Dat wijst er vrijwel altijd op dat `AllowTcpForwarding no` actief is op de bastion host.

## Veelgemaakte fouten

- **Te ruime rechten op `~/.ssh/config`**: OpenSSH weigert het bestand met `Bad owner or permissions` als anderen schrijfrechten hebben. Herstel met `chmod 600 ~/.ssh/config`.
- **Vergeten van `IdentitiesOnly yes`**: wanneer je veel sleutels in `ssh-agent` hebt geladen, probeert SSH ze allemaal achter elkaar en raak je op de bastion of doelserver de limiet `Too many authentication failures`.
- **`AllowTcpForwarding no` op de bastion**: dit blokkeert `ProxyJump` volledig, omdat `ProxyJump` onder water een `direct-tcpip`-kanaal opent.

---
id: lnx12-luks2-cryptsetup-tang-clevis-auto-unlock
title: LUKS2-schijfversleuteling automatisch ontgrendelen in het bedrijfsnetwerk met Tang en Clevis
category: linux
subcategory: Schijfversleuteling
description: Network-Bound Disk Encryption (NBDE) inrichten met een Tang-server en Clevis op LUKS2-volumes zodat servers in het eigen netwerk zonder handmatig wachtwoord herstarten.
kind: procedure
platform: Linux (RHEL 8/9 / Rocky / AlmaLinux / Ubuntu 22.04+)
difficulty: gevorderd
tech: [Linux, LUKS2, cryptsetup, Tang, Clevis]
tags: [luks2, cryptsetup, tang, clevis, nbde, encryptie, security]
wp: [P2-K1-W1, P2-K1-W2]
related: [lnx12-auditd-regels-bestandswijzigingen-volgen, lnx12-aide-bestandsintegriteit-baseline]
status: unverified
errorcodes: []
---

## Situatie

Volledige schijfversleuteling met LUKS2 beschermt data bij diefstal van servers of schijven, maar vereist bij elke herstart handmatige invoer van een wachtwoord op de console. Met **Network-Bound Disk Encryption (NBDE)** via **Tang** (server in het bedrijfsnetwerk) en **Clevis** (client op de versleutelde Linux-server) wordt een LUKS2-volume automatisch ontgrendeld zolang de server verbinding kan maken met het interne netwerk. Wordt de server fysiek meegenomen buiten het netwerk, dan blijft de schijf versleuteld.

Tang slaat geen schijfsleutels op en verstuurt geen geheimen over het netwerk; het werkt via een cryptografische uitwisseling (McCallum-Relyea).

## Deel 1: Tang-server inrichten (op een aparte interne server)

Installeer `tang` en activeer de systemd-socket:

Op RHEL / Rocky / AlmaLinux:

```bash change admin
sudo dnf install -y tang
sudo systemctl enable --now tangd.socket
sudo firewall-cmd --permanent --add-service=http
sudo firewall-cmd --reload
```

Op Ubuntu / Debian:

```bash change admin
sudo apt update && sudo apt install -y tang
sudo systemctl enable --now tangd.socket
```

Toon de cryptografische thumbprint van de Tang-server (nodig voor verificatie op de client):

```bash safe admin
sudo tang-show-keys
```

Voorbeelduitvoer:

```output
8xK9pL2mN4qR7tV0wZ3bC6fH9jM1nP4sT7vX0yB2dE5
```

## Deel 2: Clevis koppelen aan een LUKS2-volume (op de client)

### 1. Pakketten installeren en LUKS-slots controleren

Op RHEL / Rocky / AlmaLinux:

```bash change admin
sudo dnf install -y clevis clevis-luks clevis-dracut
```

Op Ubuntu / Debian:

```bash change admin
sudo apt update && sudo apt install -y clevis clevis-luks clevis-initramfs
```

Inspecteer de huidige keyslots van het versleutelde blokapparaat (vervang `/dev/nvme0n1p3` door jouw LUKS2-partitie):

```bash safe admin
sudo cryptsetup luksDump /dev/nvme0n1p3
```

### 2. LUKS2-volume binden aan de Tang-server

Koppel het volume aan de Tang-server. Je wordt gevraagd om het bestaande LUKS-wachtwoord en om bevestiging van de Tang-thumbprint:

```bash change admin
sudo clevis luks bind -d /dev/nvme0n1p3 tang '{"url":"http://tang.intern.local"}'
```

> [!TIP] Voor hoge beschikbaarheid kun je met Shamir Secret Sharing (`sss`) aan twee Tang-servers binden met drempelwaarde `t:1` (minstens 1 van de 2 bereikbaar): `sudo clevis luks bind -d /dev/nvme0n1p3 sss '{"t":1,"pins":{"tang":[{"url":"http://tang1.intern.local"},{"url":"http://tang2.intern.local"}]}}'`

### 3. Initramfs bijwerken voor root-volumes

Als het om het root-bestandssysteem gaat, moet Clevis al tijdens het opstarten (vóór het mounten van `/`) netwerktoegang hebben.

Op RHEL / Rocky / AlmaLinux:

```bash change admin
sudo dracut -fv --regenerate-all
sudo systemctl enable clevis-luks-askpass.path
```

Op Ubuntu / Debian:

```bash change admin
sudo update-initramfs -u -k all
```

## Controle

Controleer of de Clevis-pin correct in een LUKS2-keyslot is opgeslagen:

```bash safe admin
sudo clevis luks list -d /dev/nvme0n1p3
```

Voorbeelduitvoer:

```output
1: tang '{"url":"http://tang.intern.local"}'
```

Herstart daarna de server en controleer of het volume zonder handmatige wachtwoordinvoer wordt ontgrendeld.

> [!WAARSCHUWING] Verwijder nooit je handmatige herstelwachtwoord uit LUKS-slot 0. Als de Tang-server of het netwerk onbereikbaar is, moet je de server altijd via de console met dat wachtwoord kunnen ontgrendelen.

## Veelgemaakte fouten

- **Geen netwerk in de initramfs**: op systemen met een statisch IP-adres of zonder `ip=dhcp` in de kernelparameters kan Clevis de Tang-server tijdens boot niet bereiken. Zorg dat netwerkconfiguratie in dracut/initramfs aanwezig is.
- **Tang-server op dezelfde host of VM-host draaien**: als de Tang-server meegaat met de gestolen hardware, vervalt het hele beveiligingsmodel. Plaats Tang altijd op een aparte, beveiligde infrastructuurlaag.
- **Vergeten om `dracut` of `update-initramfs` te draaien**: zonder vernieuwde initramfs wordt Clevis tijdens het opstarten niet geladen en vraagt de server alsnog om het wachtwoord.
