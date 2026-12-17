---
id: oefen-lnx-logrotate
title: Oefenopdracht: Logrotatie instellen voor een eigen applicatielog
category: oefenopdrachten
subcategory: logging
description: Een logrotate-configuratie wordt geschreven en met een geforceerde run getest.
kind: template
platform: Linux
difficulty: gemiddeld
tech: [Linux, logrotate]
tags: [oefenopdracht, oefening, logrotate, logging, rotatie, compressie]
labs: [Ubuntu Server-VM met sudo-rechten]
wp: [B1-K1-W2]
status: general
source: Naam | https://github.com/logrotate/logrotate | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Een applicatie schrijft naar een eigen logbestand dat steeds groter wordt. Je stelt logrotate zo in dat het bestand wekelijks wordt gedraaid, gecomprimeerd en beperkt bewaard blijft.

## De opdracht

1. Maak een map en een testlog:

```bash
sudo mkdir -p /var/log/mijnapp
sudo sh -c 'seq 1 2000 > /var/log/mijnapp/app.log'
```

2. Maak het bestand /etc/logrotate.d/mijnapp met deze inhoud:

```text
/var/log/mijnapp/app.log {
    weekly
    rotate 4
    compress
    delaycompress
    missingok
    notifempty
    create 0640 root adm
}
```

3. Doe eerst een droge run, die niets wijzigt maar wel laat zien wat er zou gebeuren:

```bash
sudo logrotate -d /etc/logrotate.d/mijnapp
```

4. Forceer nu een echte rotatie: `sudo logrotate -f /etc/logrotate.d/mijnapp`.
5. Bekijk het resultaat met `ls -l /var/log/mijnapp/`. Voer de forceeropdracht nog twee keer uit en kijk hoe de nummering doorschuift.

## Beoordelingscriteria

- Er is een nieuw, leeg app.log met rechten 0640 en daarnaast app.log.1.
- Na de tweede rotatie staat er een gecomprimeerd app.log.2.gz door delaycompress.
- Je kunt uitleggen wat rotate 4 betekent en waarom missingok en notifempty nuttig zijn.
- Je weet dat een applicatie die het logbestand open houdt een signaal of herstart nodig kan hebben (postrotate of copytruncate).

## Controle achteraf

Controleer met `cat /var/lib/logrotate/status` dat het bestand daar met een datum staat. Ruim daarna op met `sudo rm -r /var/log/mijnapp /etc/logrotate.d/mijnapp`.
---
id: oefen-lnx-lvm-vergroten
title: Oefenopdracht: Een logisch volume en bestandssysteem online vergroten met LVM
category: oefenopdrachten
subcategory: opslag
description: Een LV wordt uitgebreid en het bestandssysteem zonder downtime vergroot.
kind: template
platform: Linux
difficulty: gemiddeld
tech: [Linux, LVM, ext4]
tags: [oefenopdracht, oefening, lvm, lvextend, resize2fs, opslag]
labs: [Linux-VM met een volumegroep vg_data met minstens 1 GB vrije ruimte en een LV lv_data met ext4 gekoppeld op /data]
wp: [B1-K1-W2]
status: general
source: Naam | https://sourceware.org/lvm2/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Een gekoppeld volume raakt vol. Je vergroot het logische volume en het bestandssysteem terwijl /data in gebruik blijft.

## De opdracht

1. Leg de beginsituatie vast:

```bash
sudo vgs vg_data
sudo lvs vg_data
df -h /data
```

Kijk in de kolom VFree van vgs of er minstens 1 GB vrij is. Is dat niet zo, dan moet je eerst een schijf aan de volumegroep toevoegen (vgextend).

2. Vergroot het logische volume met 1 GB:

```bash
sudo lvextend -L +1G /dev/vg_data/lv_data
```

3. Het bestandssysteem is nog even groot. Controleer dat met `df -h /data` en vergroot het dan:

```bash
sudo resize2fs /dev/vg_data/lv_data
```

4. Bij XFS gebruik je in plaats daarvan `sudo xfs_growfs /data`. Een alternatief voor beide is `lvextend -r`, dat het bestandssysteem direct mee vergroot.
5. Controleer opnieuw met `df -h /data` en `sudo lvs vg_data`.

## Beoordelingscriteria

- De LV is precies 1 GB groter in lvs.
- df toont de nieuwe grootte en /data is tijdens de hele opdracht gekoppeld gebleven.
- Je legt uit waarom vergroten online kan, maar verkleinen van ext4 niet (eerst ontkoppelen) en bij XFS helemaal niet kan.
- Je noemt het verschil tussen PV, VG en LV.

## Controle achteraf

Maak met `dd if=/dev/zero of=/data/test.img bs=1M count=1500` een bestand groter dan de oude ruimte en verwijder het daarna weer. Slaagt dat, dan is de extra ruimte echt beschikbaar.
---
id: oefen-lnx-netplan-statisch-ip
title: Oefenopdracht: Een statisch IP-adres instellen met netplan op Ubuntu Server
category: oefenopdrachten
subcategory: netwerkconfiguratie
description: Adres, gateway en DNS worden in netplan gezet en veilig toegepast.
kind: template
platform: Linux
difficulty: beginner
tech: [Linux, netplan, Ubuntu]
tags: [oefenopdracht, oefening, netplan, ip-adres, gateway, dns]
labs: [Ubuntu Server-VM met een netwerkadapter in een eigen labnetwerk]
wp: [B1-K1-W2]
status: general
source: Naam | https://netplan.io/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je zet een server van DHCP naar een vast IP-adres en past dat toe op een manier waarbij een fout zichzelf terugdraait.

## De opdracht

Gebruik in deze opdracht de adressen van jouw eigen labnetwerk. Hieronder staat 192.168.50.0/24 als voorbeeld.

1. Zoek de interfacenaam en het huidige adres: `ip -br a`. In het voorbeeld heet de interface ens33.
2. Kijk welke bestanden er staan: `ls /etc/netplan/`. Maak een kopie van het bestaande bestand als back-up.
3. Pas het bestand aan (let op de inspringing met spaties, geen tabs):

```yaml
network:
  version: 2
  ethernets:
    ens33:
      dhcp4: false
      addresses:
        - 192.168.50.10/24
      routes:
        - to: default
          via: 192.168.50.1
      nameservers:
        addresses: [192.168.50.1, 9.9.9.9]
```

4. Pas de configuratie toe met terugdraaien bij een fout: `sudo netplan try`. Bevestig met Enter binnen de getoonde tijd. Doe je dat niet, dan keert netplan terug naar de oude instellingen.
5. Op oudere netplan-versies kent `to: default` niet; daar gebruik je `gateway4: 192.168.50.1`, dat inmiddels verouderd is.

## Beoordelingscriteria

- `ip -br a` toont het vaste adres en `ip route` toont de default route via de gateway.
- `resolvectl status` toont de ingestelde DNS-servers.
- Je legt uit waarom `netplan try` veiliger is dan `netplan apply` bij een SSH-verbinding.
- Het YAML-bestand gebruikt alleen spaties.

## Controle achteraf

Herstart de VM en test met `ping -c 3 192.168.50.1` en `ping -c 3 example.com` dat adres, route en naamomzetting blijven werken.
---
id: oefen-lnx-selinux-context
title: Oefenopdracht: Een SELinux-weigering voor een webmap oplossen met de juiste context
category: oefenopdrachten
subcategory: beveiliging
description: Een AVC-melding wordt opgespoord en met de correcte bestandscontext opgelost.
kind: template
platform: Linux
difficulty: gevorderd
tech: [Linux, SELinux, Apache]
tags: [oefenopdracht, oefening, selinux, avc, semanage, restorecon]
labs: [AlmaLinux- of Rocky Linux-VM met httpd geinstalleerd en SELinux in enforcing-modus]
wp: [B1-K3-W1]
status: general
source: Naam | https://github.com/SELinuxProject | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Apache krijgt geen toegang tot een webmap buiten /var/www omdat de bestanden de verkeerde SELinux-context hebben. Je lost dit op zonder SELinux uit te zetten.

## De opdracht

1. Controleer `getenforce`; de uitkomst moet Enforcing zijn.
2. Maak de site:

```bash
sudo mkdir -p /srv/mijnsite
echo "Hallo SELinux" | sudo tee /srv/mijnsite/index.html
```

3. Maak /etc/httpd/conf.d/mijnsite.conf met `DocumentRoot "/srv/mijnsite"` en een blok `<Directory "/srv/mijnsite">` met daarin `Require all granted`. Start daarna Apache: `sudo systemctl enable --now httpd`.
4. Test met `curl -I http://localhost`. Je krijgt 403 Forbidden.
5. Zoek de oorzaak:

```bash
ls -dZ /srv/mijnsite
sudo ausearch -m avc -ts recent
```

De melding noemt httpd_t en een context als var_t, die httpd niet mag lezen.
6. Leg de juiste context blijvend vast en pas hem toe (semanage staat in het pakket policycoreutils-python-utils):

```bash
sudo semanage fcontext -a -t httpd_sys_content_t "/srv/mijnsite(/.*)?"
sudo restorecon -Rv /srv/mijnsite
```

7. Test opnieuw met curl.

## Beoordelingscriteria

- curl geeft 200 en de tekst van index.html.
- SELinux staat nog steeds op Enforcing.
- Je legt uit waarom chcon niet blijvend is bij een relabel en semanage fcontext wel.
- Je noemt waarom setenforce 0 geen oplossing is.

## Controle achteraf

Controleer met `ls -dZ /srv/mijnsite` dat de context httpd_sys_content_t toont en met `sudo semanage fcontext -l | grep mijnsite` dat de regel is opgeslagen.
---
id: oefen-lnx-nfs-share
title: Oefenopdracht: Een NFS-share exporteren en op een client mounten
category: oefenopdrachten
subcategory: bestandsdeling
description: Een map wordt via exports gedeeld en op een tweede machine gemount.
kind: template
platform: Linux
difficulty: gemiddeld
tech: [Linux, NFS, Ubuntu]
tags: [oefenopdracht, oefening, nfs, exports, mount, bestandsdeling]
labs: [Twee Ubuntu Server-VM's in hetzelfde labnetwerk: nfs-server en nfs-client]
wp: [B1-K1-W2]
status: general
source: Naam | https://nfs.sourceforge.net/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je deelt een map van de ene Linux-machine en gebruikt hem op een andere, zodat je het exportbeleid en het mounten leert kennen.

## De opdracht

Voorbeeld: de server heeft 192.168.50.10 en het netwerk is 192.168.50.0/24.

Op de server:

1. Installeer en maak de map:

```bash
sudo apt install nfs-kernel-server
sudo mkdir -p /srv/nfs/gedeeld
sudo chown nobody:nogroup /srv/nfs/gedeeld
```

2. Voeg in /etc/exports toe:

```text
/srv/nfs/gedeeld 192.168.50.0/24(rw,sync,no_subtree_check)
```

3. Laad de export en controleer hem:

```bash
sudo exportfs -ra
sudo exportfs -v
```

Op de client:

4. Installeer `sudo apt install nfs-common` en bekijk de exports met `showmount -e 192.168.50.10`.
5. Mount de share:

```bash
sudo mkdir -p /mnt/nfs
sudo mount -t nfs 192.168.50.10:/srv/nfs/gedeeld /mnt/nfs
```

6. Maak een bestand: `touch /mnt/nfs/clienttest.txt` en zoek het op de server terug.

## Beoordelingscriteria

- showmount toont de export alleen voor het opgegeven netwerk.
- Het bestand van de client staat op de server in /srv/nfs/gedeeld.
- Je legt uit waarom je exports beperkt tot een netwerk of host en niet naar iedereen opent.
- Je noemt wat er bij de client misgaat als de server uitvalt terwijl de share gemount is.

## Controle achteraf

Controleer met `findmnt /mnt/nfs` het type nfs4 en ontkoppel daarna met `sudo umount /mnt/nfs`. Een blijvende mount via /etc/fstab hoort niet bij deze opdracht.
---
id: oefen-lnx-samba-share
title: Oefenopdracht: Een Samba-share inrichten die bereikbaar is vanaf Windows
category: oefenopdrachten
subcategory: bestandsdeling
description: Een gedeelde map op Linux wordt met een Samba-gebruiker vanaf Windows geopend.
kind: template
platform: Linux
difficulty: gemiddeld
tech: [Linux, Samba, Windows]
tags: [oefenopdracht, oefening, samba, smb, share, windows]
labs: [Ubuntu Server-VM en een Windows-client in hetzelfde labnetwerk]
wp: [B1-K1-W2]
status: general
source: Naam | https://www.samba.org/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je maakt op Linux een map beschikbaar via SMB, beveiligd met een eigen Samba-gebruiker, en opent die vanaf Windows.

## De opdracht

Op de server (voorbeeld-IP 192.168.50.10):

1. Installeer Samba en maak de map en een gebruiker zonder inlogshell:

```bash
sudo apt install samba
sudo mkdir -p /srv/samba/gedeeld
sudo useradd -M -s /usr/sbin/nologin smbstudent
sudo chown smbstudent:smbstudent /srv/samba/gedeeld
```

2. Geef de gebruiker een Samba-wachtwoord. Het commando vraagt zelf om het wachtwoord, zodat het niet in je shellgeschiedenis komt:

```bash
sudo smbpasswd -a smbstudent
```

3. Voeg onderaan /etc/samba/smb.conf toe:

```text
[gedeeld]
   path = /srv/samba/gedeeld
   read only = no
   valid users = smbstudent
```

4. Controleer de syntaxis met `testparm` en herstart: `sudo systemctl restart smbd`.
5. Staat ufw aan, open dan Samba: `sudo ufw allow samba`.

Op Windows:

6. Open in Verkenner `\\192.168.50.10\gedeeld` of gebruik in een opdrachtprompt:

```text
net use Z: \\192.168.50.10\gedeeld /user:smbstudent
```

Voer het wachtwoord <wachtwoord> in wanneer erom gevraagd wordt.

## Beoordelingscriteria

- Windows toont de share en je kunt een bestand aanmaken.
- Het bestand staat op Linux in de map met smbstudent als eigenaar.
- Je legt uit waarom een Samba-wachtwoord los staat van het Linux-wachtwoord.
- testparm geeft geen fouten.

## Controle achteraf

Controleer op de server met `sudo smbstatus` dat de verbinding zichtbaar is en verwijder op Windows de koppeling met `net use Z: /delete`.
---
id: oefen-lnx-geheugengebruik
title: Oefenopdracht: Geheugengebruik beoordelen met free, top en /proc/meminfo
category: oefenopdrachten
subcategory: prestaties
description: De student verklaart het verschil tussen gebruikt, buff/cache en beschikbaar geheugen.
kind: template
platform: Linux
difficulty: beginner
tech: [Linux, free, top]
tags: [oefenopdracht, oefening, geheugen, free, top, meminfo, cache]
labs: [Linux-VM met minstens 1 GB geheugen]
wp: [B1-K1-W3]
status: general
source: Naam | https://www.kernel.org/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Veel beheerders schrikken van een server waarvan het geheugen vol lijkt. Je leert zien dat Linux ongebruikt geheugen als cache inzet en welke waarde echt telt.

## De opdracht

1. Lees de basiswaarden: `free -h`. Noteer total, used, free, buff/cache en available.
2. Kijk naar de ruwe bron:

```bash
grep -E 'MemTotal|MemFree|MemAvailable|Buffers|^Cached|SwapTotal|SwapFree' /proc/meminfo
```

3. Vergroot de cache bewust met een groot bestand en lees het daarna terug:

```bash
dd if=/dev/zero of=$HOME/cachetest bs=1M count=500
cat $HOME/cachetest > /dev/null
free -h
```

4. Open `top` en druk op Shift+M om op geheugengebruik te sorteren. Noteer de kolommen RES en %MEM van het grootste proces.
5. Verwijder het testbestand met `rm $HOME/cachetest` en voer `free -h` opnieuw uit.

## Beoordelingscriteria

- Je vult een tabel met de waarden voor en na stap 3 en laat zien dat buff/cache steeg.
- Je legt uit dat free alleen echt ongebruikt geheugen is en dat available (MemAvailable) schat hoeveel geheugen programma's kunnen krijgen zonder te swappen.
- Je noemt wanneer er wel een probleem is: available laag en swapgebruik dat blijft groeien.
- Je legt uit wat RES in top betekent.

## Controle achteraf

Controleer met `swapon --show` of er swap in gebruik is en of `vmstat 1 5` in de kolommen si en so waarden boven nul toont. Waarden die steeds boven nul blijven wijzen op echte geheugendruk.
---
id: oefen-lnx-grub-rescue
title: Oefenopdracht: Een server opstarten in rescue-modus via het GRUB-menu
category: oefenopdrachten
subcategory: opstarten
description: Via het GRUB-menu wordt een andere kernel of rescue-target gekozen.
kind: template
platform: Linux
difficulty: gevorderd
tech: [Linux, GRUB, systemd]
tags: [oefenopdracht, oefening, grub, rescue, systemd, opstarten]
labs: [Linux-VM met GRUB en een ingesteld rootwachtwoord, snapshot vooraf]
wp: [B1-K3-W2]
status: general
source: Naam | https://www.gnu.org/software/grub/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Als een server niet normaal opstart, moet je via het GRUB-menu bij een minimale omgeving kunnen komen. Je oefent dat op een lab-VM.

## De opdracht

> Let op: doe dit alleen op een VM waarvan je vooraf een snapshot hebt gemaakt. Rescue-modus geeft een rootshell. Op Ubuntu is het rootaccount standaard vergrendeld; stel in het lab met `sudo passwd root` een wachtwoord in of kies in stap 2 de recovery-modus.

1. Start de VM opnieuw. Houd tijdens het opstarten Shift ingedrukt (BIOS) of druk herhaald op Esc (UEFI) tot het GRUB-menu verschijnt.
2. Kies Advanced options en zie de lijst met kernels. Kies een oudere kernel als die er is, en start hem op om te zien dat het systeem normaal opstart.
3. Start opnieuw naar GRUB, markeer de gewone ingang en druk op e om de opstartregels te bewerken.
4. Ga naar het einde van de regel die met linux begint en voeg een spatie en dit toe:

```text
systemd.unit=rescue.target
```

5. Start met Ctrl+X of F10. Geef het rootwachtwoord op.
6. Controleer in de shell:

```bash
cat /proc/cmdline
systemctl get-default
systemctl list-units --type=target --state=active
```

7. Verlaat de rescue-modus met `systemctl default` of herstart met `reboot`.

## Beoordelingscriteria

- Je bereikt een rootshell met weinig actieve services.
- cat /proc/cmdline toont de toegevoegde parameter.
- Je legt uit dat de wijziging in het menu eenmalig is en niet in /etc/default/grub staat.
- Je noemt het beveiligingsrisico van een GRUB-menu zonder wachtwoord of schijfversleuteling.

## Controle achteraf

Na de herstart moet `cat /proc/cmdline` de extra parameter niet meer tonen en `systemctl is-system-running` de waarde running. Draai anders het snapshot terug.
---
id: oefen-lnx-hardware-inventaris
title: Oefenopdracht: Hardware inventariseren met lsblk, lspci en dmidecode
category: oefenopdrachten
subcategory: hardware
description: Schijven, kaarten, serienummer en BIOS-versie worden vastgelegd in een overzicht.
kind: template
platform: Linux
difficulty: beginner
tech: [Linux, lsblk, lspci, dmidecode]
tags: [oefenopdracht, oefening, hardware, inventaris, dmidecode, lspci]
labs: [Linux-machine of VM met sudo-rechten]
wp: [B1-K1-W1]
status: general
source: Naam | https://www.nongnu.org/dmidecode/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Voor beheer en garantie wil je weten welke hardware een server bevat. Je legt dat vast met standaard Linux-hulpmiddelen en verzamelt het in een tekstbestand.

## De opdracht

1. Maak een bestand om in te werken: `mkdir -p ~/inventaris && cd ~/inventaris`.
2. Schijven en partities:

```bash
lsblk -o NAME,SIZE,TYPE,MOUNTPOINTS,MODEL > schijven.txt
```

3. Kaarten en controllers aan de PCI-bus:

```bash
lspci > pci.txt
```

4. Gegevens uit de firmware (DMI) vraag je met rechten van root op:

```bash
sudo dmidecode -s system-manufacturer
sudo dmidecode -s system-product-name
sudo dmidecode -s system-serial-number
sudo dmidecode -s bios-version
sudo dmidecode -s bios-release-date
```

5. Het geheugen per module: `sudo dmidecode -t memory > geheugen.txt`.
6. Voeg de resultaten samen in een overzicht met deze kolommen:

| Onderdeel | Waarde | Bron |
|---|---|---|
| Fabrikant en model | | dmidecode |
| Serienummer | | dmidecode |
| BIOS-versie en datum | | dmidecode |
| Schijven (naam, grootte) | | lsblk |
| Netwerkkaart | | lspci |

## Beoordelingscriteria

- Alle vijf rijen zijn ingevuld met waarden van de eigen machine.
- Je noemt dat een VM vaak generieke of lege waarden geeft voor serienummer en fabrikant.
- Je legt uit waarom dmidecode root nodig heeft.
- Je weet dat de serienummers van schijven met `lsblk -o NAME,SERIAL` zijn op te vragen.

## Controle achteraf

Controleer of schijven.txt, pci.txt en geheugen.txt bestaan en niet leeg zijn met `wc -l ~/inventaris/*.txt`.
---
id: oefen-lnx-fail2ban-ssh
title: Oefenopdracht: SSH-inlogpogingen afremmen met fail2ban in een lab
category: oefenopdrachten
subcategory: beveiliging
description: Een jail wordt ingesteld en een blokkade na mislukte logins aangetoond.
kind: template
platform: Linux
difficulty: gemiddeld
tech: [Linux, fail2ban, SSH]
tags: [oefenopdracht, oefening, fail2ban, ssh, brute-force, jail]
labs: [Ubuntu Server-VM met SSH en een tweede VM als aanvaller]
wp: [B1-K3-W1]
status: general
source: Naam | https://github.com/fail2ban/fail2ban | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je beperkt het aantal inlogpogingen via SSH. Na een paar mislukte logins blokkeert fail2ban het IP-adres van de afzender tijdelijk.

## De opdracht

> Waarschuwing: voer deze test uit in een lab. Zet het IP-adres van je eigen beheermachine in ignoreip, zodat je jezelf niet buitensluit.

1. Installeer fail2ban op de server: `sudo apt install fail2ban`.
2. Maak /etc/fail2ban/jail.local (pas het bestand jail.conf niet aan):

```text
[DEFAULT]
ignoreip = 127.0.0.1/8 <ip-van-je-beheermachine>

[sshd]
enabled = true
maxretry = 3
findtime = 10m
bantime = 10m
```

3. Start en controleer: `sudo systemctl enable --now fail2ban` en daarna `sudo fail2ban-client status sshd`.
4. Probeer vanaf de aanvaller-VM drie keer in te loggen met een verkeerd wachtwoord:

```bash
ssh onbekend@<ip-van-de-server>
```

5. De vierde verbinding wordt geweigerd of krijgt een time-out. Bekijk de blokkade op de server met `sudo fail2ban-client status sshd` en bij Banned IP list.
6. Hef de blokkade op: `sudo fail2ban-client set sshd unbanip <ip-van-de-aanvaller>`.

## Beoordelingscriteria

- Het IP-adres van de aanvaller staat na drie mislukte pogingen in de banlijst.
- Het log /var/log/fail2ban.log toont een regel met Ban.
- Je legt uit wat maxretry, findtime en bantime doen.
- Je noemt dat fail2ban een aanvulling is en sleutelauthenticatie niet vervangt.

## Controle achteraf

Controleer met `sudo fail2ban-client status sshd` dat de lijst na unbanip leeg is en dat de aanvaller opnieuw verbinding kan maken.
