---
id: linux-lm-sensors-temperatuur
title: CPU-temperatuur en ventilatoren bewaken met lm-sensors
category: linux
subcategory: Systeeminformatie
description: Installeer lm-sensors, detecteer de sensorchips en lees CPU-, ventilator- en schijftemperaturen uit.
kind: procedure
platform: Linux (Debian, Ubuntu, RHEL-familie)
difficulty: beginner
tech: [Linux, lm-sensors, smartmontools]
tags: [lm-sensors, sensors-detect, temperatuur, ventilator, hardwarebewaking]
wp: [B1-K1-W2, B1-K2-W1]
status: general
source: lm-sensors | https://github.com/lm-sensors/lm-sensors | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Zien hoe warm processor en schijven worden en of de ventilatoren draaien, bijvoorbeeld bij onverwachte uitschakelingen of een luidruchtige machine.

## Installeren en detecteren

```bash
sudo apt install lm-sensors        # Debian, Ubuntu
sudo dnf install lm_sensors        # RHEL-familie, Fedora
sudo sensors-detect
```

`sensors-detect` stelt per stap een vraag. De voorgestelde antwoorden zijn de veilige keuze. Aan het einde kun je de gevonden modules laten opslaan, zodat ze na een herstart weer laden.

## Waarden lezen

```bash
sensors
watch -n 2 sensors
```

De uitvoer is per chip gegroepeerd. `coretemp` hoort bij Intel-processors, `k10temp` bij AMD. Achter een waarde staat vaak `high` of `crit`: de grenzen die de hardware zelf meldt.

## Schijftemperatuur

```bash
sudo apt install smartmontools
sudo smartctl -A /dev/sda          # SATA: attribuut Temperature_Celsius
sudo smartctl -a /dev/nvme0        # NVMe: regel Temperature
sudo modprobe drivetemp            # SATA-temperatuur ook in sensors
```

## Richtwaarden

| Onderdeel | Meestal normaal | Reden voor onderzoek |
|---|---|---|
| CPU in rust | 30 tot 50 graden | Constant boven 70 |
| CPU onder belasting | 60 tot 85 graden | Tegen de `crit`-waarde aan |
| SATA-schijf | 25 tot 45 graden | Boven 55 |
| NVMe-schijf | 30 tot 70 graden | Boven de grens van de fabrikant |

Dit zijn globale waarden. Het datasheet van de hardware gaat altijd voor.

## Beperkingen

- In een virtuele machine zijn meestal geen sensoren zichtbaar. Meet dan op de hypervisor of via de beheerkaart van de server.
- Niet elk moederbord levert ventilatorsnelheden; een ontbrekende waarde betekent niet dat de ventilator stilstaat.
- Een waarde van 0 of een onmogelijk hoge waarde komt vaak van een niet aangesloten sensor.

## Controle achteraf

- `sensors` toont na een herstart nog dezelfde chips.
- Onder belasting loopt de CPU-temperatuur op en zakt daarna weer.
- Afwijkende waarden zijn vergeleken met de specificaties en vastgelegd.

---
id: linux-keepalived-unicast-notify
title: Keepalived verfijnen met unicast, nopreempt en notify-scripts
category: linux
subcategory: Netwerk
description: Pas een werkend keepalived-paar aan voor netwerken zonder multicast, voorkom ongewenst terugschakelen en laat een script reageren op statuswissels.
kind: procedure
platform: Linux
difficulty: gevorderd
tech: [Linux, keepalived, VRRP]
tags: [keepalived, unicast_peer, nopreempt, notify-script, failover]
wp: [B1-K2-W2, P2-K2-W2]
status: general
source: Keepalived-documentatie | https://keepalived.readthedocs.io/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Een bestaand keepalived-paar met een virtueel IP-adres geschikter maken voor productie. De basisinrichting met prioriteit en healthcheck staat in een apart artikel over keepalived; hier gaat het om gedrag na die eerste opzet.

## Unicast in plaats van multicast

VRRP gebruikt standaard multicast. Komt dat niet door je netwerk of hypervisor, dan blijven beide servers zich MASTER noemen. Stuur de advertenties dan rechtstreeks naar de partner:

```text
vrrp_instance WEB {
    state BACKUP
    interface eth0
    virtual_router_id 51
    priority 150
    nopreempt
    unicast_src_ip 192.0.2.11
    unicast_peer {
        192.0.2.12
    }
    virtual_ipaddress {
        192.0.2.100/24
    }
    notify_master "/usr/local/sbin/vip-status.sh master"
    notify_backup "/usr/local/sbin/vip-status.sh backup"
    notify_fault  "/usr/local/sbin/vip-status.sh fault"
}
```

Op de tweede server draai je de twee adressen om en geef je een lagere prioriteit. Sta in de firewall IP-protocol 112 toe vanaf het adres van de partner.

## Niet automatisch terugschakelen

| Instelling | Gedrag als de oude server terugkomt |
|---|---|
| standaard (preempt) | Neemt het adres direct terug |
| `nopreempt` | Blijft BACKUP tot de huidige master uitvalt |
| `preempt_delay 300` | Neemt het adres na 300 seconden terug |

`nopreempt` en `preempt_delay` werken alleen als de instantie met `state BACKUP` start.

## Notify-script

```bash
#!/bin/sh
logger -t vip-status "keepalived is nu: $1"
```

```bash
sudo chmod 750 /usr/local/sbin/vip-status.sh
```

Houd het script kort en laat alleen root het wijzigen, want keepalived voert het met hoge rechten uit.

## Testen

```bash
sudo keepalived -t
sudo systemctl restart keepalived
journalctl -t vip-status -f
```

Stop daarna keepalived op de master en start hem later weer.

## Controle achteraf

- Precies één server heeft het virtuele adres (`ip -br addr`).
- Het journaal toont bij elke wissel een regel van `vip-status`.
- Na terugkeer van de eerste server gedraagt het adres zich volgens je keuze.

---
id: linux-localectl-toetsenbordindeling
title: Toetsenbordindeling en systeemtaal instellen met localectl
category: linux
subcategory: Systeeminstellingen
description: Bekijk en wijzig met localectl de systeemtaal en toetsenbordindeling en genereer een ontbrekende locale.
kind: procedure
platform: Linux met systemd
difficulty: beginner
tech: [Linux, systemd, localectl]
tags: [localectl, keymap, locale, us-international, taalinstellingen]
wp: [B1-K1-W2, B1-K2-W1]
status: general
source: systemd localectl | https://www.freedesktop.org/software/systemd/man/latest/localectl.html | unverified | niet live gecontroleerd (2026-12)
---
## Doel

De systeemtaal en toetsenbordindeling goed zetten, zodat tekens zoals `@`, `"` en accenten kloppen en programma's de gewenste taal gebruiken.

## Huidige instellingen

```bash
localectl status
locale
locale -a
```

`localectl status` toont de systeeminstelling. `locale` toont wat in je huidige sessie geldt; dat kan afwijken, bijvoorbeeld via SSH.

## Ontbrekende locale genereren

Staat de gewenste taal niet bij `locale -a`:

```bash
sudo locale-gen nl_NL.UTF-8            # Ubuntu
sudo dpkg-reconfigure locales          # Debian en Ubuntu, menu
sudo dnf install glibc-langpack-nl     # RHEL-familie, Fedora
```

## Systeemtaal instellen

```bash
sudo localectl set-locale LANG=nl_NL.UTF-8
```

Wil je Engelse meldingen met Nederlandse datum en valuta:

```bash
sudo localectl set-locale LANG=en_US.UTF-8 LC_TIME=nl_NL.UTF-8 LC_MONETARY=nl_NL.UTF-8
```

Log opnieuw in om het effect te zien.

## Toetsenbordindeling

```bash
localectl list-keymaps | grep -i '^us'
sudo localectl set-keymap us
sudo localectl set-x11-keymap us pc105 intl
```

`set-keymap` geldt voor de tekstconsole, `set-x11-keymap` voor de grafische omgeving. De variant `intl` is US International. Een bureaubladomgeving kan per gebruiker een eigen indeling hebben die voorgaat.

## Debian en Ubuntu

Op Debian en veel Ubuntu-versies weigert `localectl` het wijzigen van de toetsenbordindeling. Gebruik dan:

```bash
sudo dpkg-reconfigure keyboard-configuration
sudo setupcon
```

De keuze komt in `/etc/default/keyboard`.

## Controle achteraf

- `localectl status` toont de nieuwe `LANG` en indeling.
- Na opnieuw inloggen geeft `date` het verwachte formaat.
- Typ op de console en in de grafische sessie `@ " ' |` en controleer de tekens.

---
id: linux-ubuntu-server-installeren
title: Ubuntu Server installeren: stappen en keuzes in de installer
category: linux
subcategory: Installatie
description: Van installatie-USB tot eerste updates, met uitleg van de keuzes in de Subiquity-installer.
kind: procedure
platform: Ubuntu Server LTS
difficulty: beginner
tech: [Linux, Ubuntu, LVM, OpenSSH]
tags: [ubuntu-server, installatie, subiquity, lvm, openssh]
wp: [B1-K1-W2, B1-K1-W3]
status: general
source: Ubuntu Server-documentatie | https://documentation.ubuntu.com/server/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Een nette, herhaalbare installatie van Ubuntu Server op een fysieke machine of lege virtuele machine.

## Installatie-USB maken

1. Download de LTS-ISO van ubuntu.com.
2. Vergelijk de SHA256-waarde: `sha256sum bestand.iso` of in PowerShell `Get-FileHash bestand.iso`.
3. Schrijf de ISO met Rufus of balenaEtcher naar een USB-stick. De stick wordt gewist.
4. Start de machine via het bootmenu van de firmware vanaf de stick.

## Keuzes in de installer

| Scherm | Aandachtspunt |
|---|---|
| Taal en toetsenbord | Kies de echte indeling, anders klopt je wachtwoord later niet |
| Type installatie | `Ubuntu Server`, of de geminimaliseerde variant voor een kale server |
| Netwerk | DHCP of handmatig: subnet, adres, gateway, DNS |
| Proxy en mirror | Alleen invullen als het netwerk dat vereist |
| Opslag | Hele schijf met LVM, eventueel met LUKS-versleuteling |
| Profiel | Servernaam, gebruikersnaam en sterk wachtwoord |
| SSH | Vink de installatie van OpenSSH server aan |
| Snaps | Alleen kiezen wat je echt nodig hebt |

Controleer in het opslagoverzicht welke schijf gewist wordt voordat je bevestigt.

## Let op bij LVM

De begeleide indeling geeft het root-volume vaak niet de hele schijf. Pas dat aan in de installer of vergroot later:

```bash
sudo lvextend -l +100%FREE /dev/ubuntu-vg/ubuntu-lv
sudo resize2fs /dev/ubuntu-vg/ubuntu-lv
```

## Eerste stappen

```bash
sudo apt update && sudo apt full-upgrade
sudo timedatectl set-timezone Europe/Amsterdam
sudo ufw allow OpenSSH
sudo ufw enable
ip -br addr
```

Log daarna vanaf je werkplek in met `ssh gebruiker@serveradres` en stel sleutelauthenticatie in.

## Controle achteraf

- De server start zonder USB-stick op.
- `df -h /` toont de verwachte grootte.
- SSH werkt en `apt update` loopt zonder fouten.

---
id: linux-distributiefamilies-vergelijken
title: Linux-distributiefamilies vergeleken: Debian, Ubuntu, RHEL-klonen en SUSE
category: linux
subcategory: Installatie
description: Vergelijkt de grote distributiefamilies op pakketbeheer, releasemodel, ondersteuning en beveiligingsstandaarden.
kind: reference
platform: Linux
difficulty: beginner
tech: [Linux, Debian, Ubuntu, RHEL, SUSE]
tags: [distributies, lts, pakketbeheer, rhel-klonen, keuzehulp]
wp: [B1-K1-W1, B1-K1-W2]
status: general
source: Debian-releases | https://www.debian.org/releases/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Een onderbouwde distributiekeuze maken en weten welke commando's en standaarden je op een onbekende server kunt verwachten.

## Overzicht

| Familie | Voorbeelden | Pakketbeheer | Releasemodel |
|---|---|---|---|
| Debian | Debian | `apt`, `.deb` | Stabiele release ongeveer elke twee jaar |
| Ubuntu | Server, Desktop | `apt`, `.deb`, snap | Elk half jaar, LTS elke twee jaar |
| Red Hat | RHEL, Rocky Linux, AlmaLinux | `dnf`, `.rpm` | Grote versies met kleine tussenreleases |
| SUSE | SLES, openSUSE | `zypper`, `.rpm` | Vaste releases (SLES, Leap) of rolling (Tumbleweed) |

Fedora en CentOS Stream lopen voor op RHEL en zijn geen kloon ervan.

## Ondersteuningstermijn

| Distributie | Globale termijn |
|---|---|
| Debian stable | Ongeveer vijf jaar inclusief LTS |
| Ubuntu LTS | Vijf jaar standaard, langer met Ubuntu Pro |
| RHEL en klonen | Rond tien jaar |
| SLES | Tien jaar of meer, afhankelijk van het contract |

Controleer altijd de actuele einddatum bij de leverancier voordat je kiest.

## Standaarden voor beveiliging

| Distributie | Firewall | Toegangscontrole |
|---|---|---|
| Debian | nftables beschikbaar, geen actieve regels | AppArmor |
| Ubuntu | `ufw` aanwezig, standaard uit | AppArmor |
| RHEL-familie | `firewalld` | SELinux (enforcing) |
| SUSE | `firewalld` | AppArmor; nieuwere versies SELinux |

Cloud-images en minimale installaties kunnen hiervan afwijken.

## Welke past waar?

- **Server met leverancierssupport:** RHEL, SLES of Ubuntu LTS met abonnement; volg wat de applicatieleverancier ondersteunt.
- **Server zonder abonnement:** Debian, Ubuntu LTS, Rocky Linux of AlmaLinux.
- **Desktop:** Ubuntu of Fedora om recente hardware makkelijk te ondersteunen.
- **Leeromgeving:** oefen met een Debian-achtige en een RHEL-achtige in virtuele machines.

## Controle achteraf

Stel vast wat er op een machine draait:

```bash
cat /etc/os-release
```

- De gekozen versie is nog lang genoeg ondersteund.
- De applicatie noemt deze distributie in haar systeemeisen.
- Het beheerteam kent het pakketbeheer en de beveiligingslaag.

---
id: linux-modprobe-blacklist-parameters
title: Kernelmodules laden, parameters meegeven en blacklisten met modprobe
category: linux
subcategory: Opstarten en kernel
description: Laad en verwijder kernelmodules, stel moduleparameters permanent in en voorkom dat een driver automatisch laadt.
kind: procedure
platform: Linux
difficulty: gevorderd
tech: [Linux, kernel, modprobe]
tags: [modprobe, modinfo, blacklist, moduleparameters, driver]
wp: [B1-K2-W1, P2-K1-W1]
status: general
source: kmod modprobe.d | https://man7.org/linux/man-pages/man5/modprobe.d.5.html | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Het gedrag van drivers sturen: handmatig laden, instellen met parameters of juist tegenhouden.

## Laden en verwijderen

```bash
lsmod | grep dummy
sudo modprobe dummy
sudo modprobe -r dummy
modprobe --show-depends dummy
```

`modprobe` laadt ook de afhankelijke modules. Verwijderen lukt niet zolang de module in gebruik is.

## Parameters bekijken en instellen

```bash
modinfo -p dummy
sudo modprobe dummy numdummies=2
ls /sys/module/dummy/parameters/
```

Niet elke parameter is in `/sys` zichtbaar. Permanent instellen doe je in een eigen bestand:

```text
# /etc/modprobe.d/dummy.conf
options dummy numdummies=2
```

Moet een module altijd bij het opstarten laden, zet dan alleen de naam in `/etc/modules-load.d/dummy.conf`.

## Blacklisten

```text
# /etc/modprobe.d/blacklist-pcspkr.conf
blacklist pcspkr
```

`blacklist` voorkomt automatisch laden op basis van hardwareherkenning. Handmatig laden of laden als afhankelijkheid blijft mogelijk. Wil je dat ook blokkeren, voeg dan toe:

```text
install pcspkr /bin/false
```

## Initramfs bijwerken

Modules die vroeg bij het opstarten laden, lezen de instelling uit de initramfs:

```bash
sudo update-initramfs -u      # Debian, Ubuntu
sudo dracut -f                # RHEL-familie
```

## Risico

Blacklist nooit zomaar een opslag- of netwerkdriver van een server op afstand. Je kunt de machine onbereikbaar of niet opstartbaar maken. Zorg voor consoletoegang. Blijft het opstarten juist hangen op een driver, dan kun je als noodgreep in het opstartmenu eenmalig `modprobe.blacklist=modulenaam` aan de kernelregel toevoegen.

## Controle achteraf

- Herstart en controleer met `lsmod` dat de module wel of niet geladen is.
- `modprobe -c | grep modulenaam` toont de actieve regels.
- `journalctl -k -b` bevat geen nieuwe driverfouten.

---
id: linux-bashrc-prompt-aliassen
title: Bash-prompt en aliassen aanpassen in .bashrc
category: linux
subcategory: Basis en shell
description: Maak eigen aliassen en een informatieve prompt en begrijp het verschil tussen persoonlijke en systeembrede instellingen.
kind: procedure
platform: Linux met Bash
difficulty: beginner
tech: [Linux, Bash]
tags: [bashrc, alias, ps1, prompt, shellconfiguratie]
wp: [B1-K1-W2, B1-K2-W1]
status: general
source: GNU Bash Reference Manual | https://www.gnu.org/software/bash/manual/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Veelgebruikte commando's korter maken en in de prompt direct zien als wie, op welke machine en in welke map je werkt.

## Eerst een kopie

```bash
cp ~/.bashrc ~/.bashrc.bak
nano ~/.bashrc
```

## Aliassen

Voeg onderaan toe:

```bash
alias ll='ls -alF'
alias ..='cd ..'
alias poorten='ss -tulpn'
alias update='sudo apt update && sudo apt upgrade'
```

Er mogen geen spaties rond `=` staan. Ubuntu leest daarnaast `~/.bash_aliases` als dat bestand bestaat. Met `\ls` of `command ls` omzeil je een alias, met `unalias ll` verwijder je hem uit de sessie.

## Prompt (PS1)

```bash
PS1='\u@\h:\w\$ '
```

| Code | Betekenis |
|---|---|
| `\u` | Gebruikersnaam |
| `\h` | Hostnaam tot de eerste punt |
| `\w` | Huidige map |
| `\t` | Tijd in 24-uursnotatie |
| `\$` | `#` voor root, anders `$` |

Met kleur, handig om een productieserver rood te markeren:

```bash
PS1='\[\e[31m\]\u@\h\[\e[0m\]:\w\$ '
```

De haken `\[` en `\]` om kleurcodes voorkomen dat lange regels verkeerd afbreken.

## Activeren

```bash
bash -n ~/.bashrc     # syntaxcontrole
source ~/.bashrc
```

## Persoonlijk of systeembreed

| Bestand | Geldt voor |
|---|---|
| `~/.bashrc` | Alleen jouw interactieve shells |
| `/etc/bash.bashrc` | Alle gebruikers op Debian en Ubuntu |
| `/etc/bashrc` | Alle gebruikers op de RHEL-familie |
| `/etc/profile.d/*.sh` | Alle login-shells |

Scripts lezen deze aliassen normaal niet; gebruik daarin volledige commando's.

## Controle achteraf

- Open een nieuwe terminal en controleer de prompt.
- `type ll` meldt dat het een alias is.
- Bij problemen zet je `~/.bashrc.bak` terug.

---
id: linux-bash-globbing-brace-expansion
title: Wildcards en brace expansion in Bash: *, ?, [ ] en { }
category: linux
subcategory: Basis en shell
description: Hoe Bash patronen uitbreidt naar bestandsnamen en reeksen, en waar je op moet letten.
kind: concept
platform: Linux met Bash
difficulty: beginner
tech: [Linux, Bash]
tags: [globbing, wildcards, brace-expansion, nullglob, shell]
wp: [B1-K1-W2, B1-K2-W1]
status: general
source: GNU Bash Reference Manual | https://www.gnu.org/software/bash/manual/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Begrijpen dat de shell patronen uitbreidt voordat een programma start, zodat je geen verkeerde bestanden verwijdert of kopieert.

## Wildcards

| Patroon | Betekenis |
|---|---|
| `*` | Nul of meer willekeurige tekens |
| `?` | Precies een teken |
| `[abc]` | Een van deze tekens |
| `[a-z]` | Een teken uit een bereik (afhankelijk van de locale) |
| `[!0-9]` | Geen cijfer |
| `[[:digit:]]` | Een cijfer, los van de taalinstelling |

```bash
ls *.log
ls server?.conf
ls backup-[[:digit:]]*.tar.gz
```

## Brace expansion

Accolades maken tekstreeksen, ook als er geen bestand bestaat:

```bash
echo {web,db,mail}01
mkdir -p project/{bin,etc,log}
touch dag{01..31}.txt
echo {0..20..5}
cp nginx.conf{,.bak}
```

Brace expansion gebeurt voor het invullen van variabelen. `{1..$n}` werkt daarom niet; gebruik `seq 1 "$n"`.

## Verborgen bestanden

`*` slaat namen die met een punt beginnen over. Gebruik `.[!.]*` of zet de optie `dotglob` aan:

```bash
shopt -s dotglob
```

## Geen treffer

Past er niets, dan blijft het patroon letterlijk staan. `ls *.xyz` meldt dan dat het bestand `*.xyz` niet bestaat, en een lus verwerkt die tekst als bestandsnaam.

| Optie | Gedrag zonder treffer |
|---|---|
| `shopt -s nullglob` | Patroon verdwijnt |
| `shopt -s failglob` | Foutmelding, commando start niet |

Met `shopt -s globstar` doorzoekt `**` ook submappen.

## Aanhalingstekens

Tussen quotes wordt niets uitgebreid. Dat is nodig als een programma het patroon zelf moet krijgen: `find . -name '*.log'`.

## Controle achteraf

- Voer `echo patroon` of `ls patroon` uit voordat je `rm` gebruikt.
- Controleer met `shopt dotglob nullglob` welke opties aanstaan.
- Test lussen in scripts ook in een lege map.

---
id: linux-xrdp-extern-bureaublad
title: Grafisch extern bureaublad naar Linux met xrdp
category: linux
subcategory: Beheertools
description: Installeer xrdp, verbind vanuit Windows, los bekende sessieproblemen op en scherm de toegang af.
kind: procedure
platform: Ubuntu en Debian met grafische desktop
difficulty: gemiddeld
tech: [Linux, xrdp, RDP, UFW]
tags: [xrdp, extern-bureaublad, rdp, zwart-scherm, ssh-tunnel]
wp: [B1-K2-W1, B1-K3-W1]
status: general
source: xrdp-project | https://github.com/neutrinolabs/xrdp | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Vanaf een Windows-pc een grafische sessie op een Linux-machine openen met de standaard client voor Extern bureaublad.

## Installeren

```bash
sudo apt update
sudo apt install xrdp
sudo adduser xrdp ssl-cert
sudo systemctl enable --now xrdp
systemctl status xrdp
```

## Verbinden vanuit Windows

1. Start `mstsc`.
2. Vul het IP-adres of de naam van de Linux-machine in.
3. Controleer de certificaatwaarschuwing: xrdp gebruikt standaard een zelfondertekend certificaat.
4. Kies in het xrdp-venster de sessie `Xorg` en log in met je Linux-account.

## Sessiekeuze

Zware desktops presteren soms matig via RDP. Een lichte omgeving zoals Xfce werkt vaak stabieler:

```bash
sudo apt install xfce4
echo "xfce4-session" > ~/.xsession
```

## Bekende problemen

| Probleem | Oorzaak en oplossing |
|---|---|
| Zwart scherm of direct verbroken | Dezelfde gebruiker is al lokaal ingelogd: log lokaal uit |
| Zwart scherm blijft | Voeg in `/etc/xrdp/startwm.sh`, voor de regels die de sessie starten, `unset DBUS_SESSION_BUS_ADDRESS` en `unset XDG_RUNTIME_DIR` toe |
| Geen verbinding | Controleer `ss -tlnp` op poort 3389 en de firewall |
| Onduidelijke fout | Lees `/var/log/xrdp.log` en `/var/log/xrdp-sesman.log` |

## Toegang afschermen

Stel poort 3389 nooit rechtstreeks aan internet bloot. Beperk tot het beheernetwerk:

```bash
sudo ufw allow from 192.168.1.0/24 to any port 3389 proto tcp
```

Van buiten gebruik je een VPN of een SSH-tunnel:

```bash
ssh -L 13389:localhost:3389 gebruiker@server
```

Verbind daarna in `mstsc` met `localhost:13389`.

## Controle achteraf

- Inloggen levert een bruikbaar bureaublad op en afmelden sluit de sessie.
- Vanaf een niet toegestaan netwerk mislukt de verbinding.
- Na een herstart is de dienst weer actief.
