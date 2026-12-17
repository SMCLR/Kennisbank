---
id: oefenopdracht-linux-harde-symbolische-links
title: Oefenopdracht: Harde en symbolische koppelingen maken en het verschil aantonen met ls -li
category: oefenopdrachten
subcategory: linux
description: De student maakt beide soorten koppelingen en laat aan de hand van inodenummers en het verwijderen van het origineel zien hoe ze verschillen.
kind: template
platform: Linux (Debian, Ubuntu of RHEL-familie)
difficulty: beginner
tech: [Linux, ln, ls, inode]
tags: [oefenopdracht, ln, hardlink, symlink, inode]
wp: [B1-K1-W2]
status: general
source: Linux man-pages | https://man7.org/linux/man-pages/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je leert het verschil tussen een harde koppeling (hard link) en een symbolische koppeling (symlink) en je bewijst dat verschil met inodenummers.

## Voorbereiding

Je hebt een Linux-VM en een gewone gebruiker. Werk in een lege testmap in je homedirectory.

## Opdracht

1. Maak de map `~/linktest` en een bestand `origineel.txt` met een regel tekst.
2. Maak een harde koppeling `hard.txt` en een symbolische koppeling `zacht.txt` naar het bestand.
3. Bekijk de inodenummers en het aantal koppelingen met `ls -li`.
4. Voeg een regel toe via `hard.txt` en lees `origineel.txt`.
5. Verwijder `origineel.txt` en probeer beide koppelingen te lezen.
6. Probeer een harde koppeling te maken naar een map en uit te leggen waarom dat niet mag.

## Voorbeeldcommando's

```bash change
mkdir ~/linktest && cd ~/linktest
echo "eerste regel" > origineel.txt
ln origineel.txt hard.txt
ln -s origineel.txt zacht.txt
echo "tweede regel" >> hard.txt
```

```bash safe
ls -li
cat origineel.txt
stat origineel.txt | grep -i links
```

Verwijder het origineel en kijk wat er gebeurt:

```bash danger
rm origineel.txt
```

```bash safe
cat hard.txt
cat zacht.txt
ls -li
```

## Wat je ziet

| Eigenschap | Harde koppeling | Symbolische koppeling |
| --- | --- | --- |
| Inodenummer | gelijk aan het origineel | eigen inode |
| Na `rm` van het origineel | inhoud blijft leesbaar | wijst nergens meer naar (dangling) |
| Over bestandssystemen heen | niet mogelijk | wel mogelijk |
| Naar een map | niet toegestaan | wel mogelijk |

## Controle achteraf

- In `ls -li` hadden origineel en `hard.txt` hetzelfde inodenummer en een linkteller van 2.
- Na het verwijderen van het origineel gaf `cat hard.txt` nog beide regels en gaf `cat zacht.txt` de melding `No such file or directory`.
- Je kunt in twee zinnen uitleggen waarom een harde koppeling niet over bestandssystemen heen werkt.
- Je hebt `~/linktest` opgeruimd met `rm -r ~/linktest`.

---
id: oefenopdracht-linux-suid-sgid-opsporen
title: Oefenopdracht: SUID- en SGID-bestanden opsporen met find en beoordelen
category: oefenopdrachten
subcategory: linux
description: De student zoekt bestanden met speciale rechtenbits en beoordeelt of ze daar thuishoren.
kind: template
platform: Linux (Debian, Ubuntu of RHEL-familie)
difficulty: gemiddeld
tech: [Linux, find, chmod, SUID, SGID]
tags: [oefenopdracht, suid, sgid, find, hardening]
wp: [B1-K1-W2, B1-K3-W1]
status: general
source: Linux man-pages | https://man7.org/linux/man-pages/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je leert welke bestanden met de rechten van hun eigenaar of groep draaien, en hoe je ongewone exemplaren herkent.

## Voorbereiding

Je hebt een Linux-VM met sudo-rechten. Het zoeken zelf is alleen-lezen. Voor stap 4 maak je een eigen testbestand.

## Opdracht

1. Zoek alle bestanden met de SUID-bit op het hoofdbestandssysteem.
2. Zoek daarna de bestanden met de SGID-bit.
3. Zoek bij drie resultaten uit welk pakket het bestand bezit en wat het doet.
4. Maak een testbestand, geef het de SUID-bit en controleer dat `find` het vindt. Haal de bit daarna weer weg.
5. Bepaal welke bestanden je zou onderzoeken als ze niet bij een pakket horen.

## Voorbeeldcommando's

```bash safe
sudo find / -xdev -type f -perm -4000 -ls 2>/dev/null
sudo find / -xdev -type f -perm -2000 -ls 2>/dev/null
```

Zoek het pakket bij een bestand:

```bash safe
dpkg -S /usr/bin/passwd
rpm -qf /usr/bin/passwd
```

Gebruik `dpkg` op Debian en Ubuntu en `rpm` op de RHEL-familie.

```bash change
touch ~/suidtest
chmod u+s ~/suidtest
sudo find /home -type f -perm -4000 -ls
chmod u-s ~/suidtest
rm ~/suidtest
```

## Beoordelen

| Vraag | Bevinding |
| --- | --- |
| Hoort het bij een bekend pakket? | `passwd`, `mount` en `sudo` horen er meestal bij |
| Staat het in een map waar gebruikers schrijven? | verdacht, bijvoorbeeld `/tmp` of een homemap |
| Is het bestand recent gewijzigd? | vergelijk met de pakketinstallatie |

## Controle achteraf

- Je hebt een lijst van SUID- en SGID-bestanden en weet bij minstens drie het bijbehorende pakket.
- Het testbestand verscheen in de zoekopdracht en is daarna opgeruimd.
- Je kunt uitleggen waarom `passwd` de SUID-bit nodig heeft.
- Je hebt genoteerd welke bestanden je bij een echte controle zou laten onderzoeken.

---
id: oefenopdracht-linux-eenmalige-taak-at
title: Oefenopdracht: Een eenmalige onderhoudstaak plannen met at en het resultaat controleren
category: oefenopdrachten
subcategory: linux
description: De student plant een eenmalige taak met at, bekijkt de wachtrij met atq en controleert achteraf de uitvoer.
kind: template
platform: Linux (Debian of Ubuntu)
difficulty: beginner
tech: [Linux, at, atd, atq]
tags: [oefenopdracht, at, atq, planning, onderhoud]
wp: [B1-K1-W2]
status: general
source: Linux man-pages | https://man7.org/linux/man-pages/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je plant een taak die precies één keer draait, bekijkt de wachtrij en controleert of de taak echt is uitgevoerd.

## Voorbereiding

Je hebt een Linux-VM met sudo-rechten. Het pakket `at` is nodig en de dienst `atd` moet draaien.

## Opdracht

1. Installeer `at` als het ontbreekt en controleer dat `atd` actief is.
2. Plan een taak over twee minuten die schijfgebruik en tijdstip naar een bestand schrijft.
3. Bekijk de wachtrij met `atq` en de inhoud van de taak.
4. Plan een tweede taak en verwijder die weer voordat hij draait.
5. Wacht tot de eerste taak is uitgevoerd en lees het resultaat.

## Voorbeeldcommando's

```bash change
sudo apt install at
sudo systemctl enable --now atd
echo "date >> ~/at-test.txt; df -h / >> ~/at-test.txt" | at now + 2 minutes
```

```bash safe
systemctl status atd
atq
at -c <taaknummer> | tail -5
```

Verwijder de tweede taak met het nummer uit `atq`:

```bash change
echo "date >> ~/at-nooit.txt" | at now + 10 minutes
atrm <taaknummer>
```

Na twee minuten:

```bash safe
cat ~/at-test.txt
atq
```

## Let op

`at` stuurt de uitvoer van een taak standaard per mail naar de gebruiker. Zonder mailsysteem zie je die niet, dus schrijf het resultaat altijd zelf naar een bestand zoals hierboven.

## Controle achteraf

- `atq` toonde de taak vóór de uitvoering en is daarna leeg.
- `~/at-test.txt` bevat een tijdstip en de schijfruimte.
- De tweede taak is verwijderd en `~/at-nooit.txt` bestaat niet.
- Je kunt uitleggen wanneer `at` handiger is dan `cron`.

---
id: oefenopdracht-linux-tmux-sessie-hervatten
title: Oefenopdracht: Een onderhoudsklus in tmux uitvoeren en na een verbroken verbinding hervatten
category: oefenopdrachten
subcategory: linux
description: De student start een langlopende taak in tmux, verbreekt de SSH-verbinding en koppelt daarna weer aan de sessie.
kind: template
platform: Linux met SSH
difficulty: beginner
tech: [Linux, tmux, SSH]
tags: [oefenopdracht, tmux, ssh, sessie, onderhoud]
wp: [B1-K1-W2]
status: general
source: tmux | https://github.com/tmux/tmux/wiki | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je leert dat een taak in tmux blijft doorlopen als je SSH-verbinding wegvalt, en hoe je daarna weer in dezelfde sessie komt.

## Voorbereiding

Je hebt een Linux-server met `tmux` en een tweede machine of terminal om vandaaruit via SSH in te loggen.

## Opdracht

1. Log in via SSH en start een benoemde tmux-sessie.
2. Start een taak die een tijd duurt en regelmatig iets uitvoert.
3. Verbreek de verbinding abrupt door het terminalvenster te sluiten.
4. Log opnieuw in en bekijk de lopende sessies.
5. Koppel weer aan de sessie en controleer dat de taak niet is gestopt.
6. Ontkoppel netjes met de sneltoets en sluit de sessie af.

## Voorbeeldcommando's

```bash change
ssh student@server01
tmux new -s onderhoud
for i in $(seq 1 120); do echo "stap $i $(date +%T)"; sleep 5; done
```

Sluit nu het venster. Log daarna opnieuw in:

```bash safe
ssh student@server01
tmux ls
```

```bash change
tmux attach -t onderhoud
```

## Sneltoetsen

| Handeling | Toets |
| --- | --- |
| Ontkoppelen (detach) | Ctrl-b, daarna d |
| Sessie beëindigen | `exit` in het laatste venster |

Met `tmux kill-session -t onderhoud` ruim je een sessie op die je niet meer nodig hebt.

## Controle achteraf

- `tmux ls` toonde na het opnieuw inloggen de sessie `onderhoud`.
- De uitvoer liet doorgenummerde stappen zien, ook voor het moment dat je verbinding weg was.
- Je kunt uitleggen waarom een gewone SSH-shell de taak wel zou afbreken.
- De sessie is afgesloten en `tmux ls` meldt geen sessies meer.

---
id: oefenopdracht-ssh-tunnel-local-forwarding
title: Oefenopdracht: Een interne webinterface bereiken via een SSH-tunnel met local port forwarding
category: oefenopdrachten
subcategory: linux
description: De student opent een beheerpagina die alleen intern luistert via een SSH-tunnel naar een lokale poort.
kind: template
platform: Linux met OpenSSH
difficulty: gemiddeld
tech: [OpenSSH, ssh, curl, Python]
tags: [oefenopdracht, ssh, tunnel, portforwarding, beheer]
wp: [B1-K1-W2, B1-K2-W1]
status: general
source: OpenSSH | https://www.openssh.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je bereikt een webpagina die alleen op de loopback-interface van een server luistert, zonder die poort open te zetten voor het netwerk.

## Voorbereiding

Je hebt twee machines: een server met SSH en een client. Op de server draait een proefwebinterface die alleen op 127.0.0.1 luistert.

```bash change
mkdir ~/beheer && echo "beheerpagina" > ~/beheer/index.html
cd ~/beheer && python3 -m http.server 9090 --bind 127.0.0.1
```

Laat dit venster open.

## Opdracht

1. Probeer vanaf de client rechtstreeks `http://server01:9090` te openen en leg vast dat dit mislukt.
2. Open vanaf de client een tunnel van lokale poort 8081 naar poort 9090 op de server.
3. Open in een tweede venster `http://127.0.0.1:8081` met curl of een browser.
4. Controleer op de client welk proces op poort 8081 luistert.
5. Sluit de tunnel en toon dat de pagina niet meer bereikbaar is.

## Voorbeeldcommando's

```bash safe
curl --connect-timeout 3 http://server01:9090
```

```bash change
ssh -N -L 8081:127.0.0.1:9090 student@server01
```

```bash safe
curl http://127.0.0.1:8081
ss -tlnp | grep 8081
```

De optie `-N` voert geen opdracht uit op de server en houdt alleen de tunnel open. Stop de tunnel met Ctrl-C.

## Controle achteraf

- De rechtstreekse poging gaf een verbindingsfout, via de tunnel kreeg je de tekst `beheerpagina`.
- `ss` toonde een SSH-proces op 127.0.0.1:8081.
- Na het sluiten van de tunnel gaf curl op poort 8081 een fout.
- Je kunt uitleggen waarom het verkeer tussen client en server versleuteld is, maar de laatste stap op de server niet.
- De proefwebserver op de server is gestopt met Ctrl-C.

---
id: oefenopdracht-ssh-clientconfig-jumphost
title: Oefenopdracht: Een SSH-clientconfiguratie met hostaliassen en een jumphost opstellen
category: oefenopdrachten
subcategory: linux
description: De student legt verbindingen vast in ~/.ssh/config en bereikt een achterliggende server via ProxyJump.
kind: template
platform: Linux of Windows met OpenSSH-client
difficulty: gemiddeld
tech: [OpenSSH, ssh_config, ProxyJump]
tags: [oefenopdracht, ssh, ssh-config, jumphost, proxyjump]
wp: [B1-K1-W2, B1-K2-W1]
status: general
source: OpenSSH | https://www.openssh.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je vervangt lange SSH-commando's door korte aliassen en bereikt een server die alleen via een tussenserver (jumphost) toegankelijk is.

## Voorbereiding

Je hebt drie systemen: je client, een jumphost met een publiek bereikbaar adres en een binnenserver die alleen vanaf de jumphost bereikbaar is. Gebruik sleutelauthenticatie en geen wachtwoord in de configuratie.

## Opdracht

1. Verbind eerst op de lange manier met de binnenserver via de optie `-J`.
2. Maak of open `~/.ssh/config` en beperk de rechten.
3. Leg een alias `jump` vast voor de jumphost.
4. Leg een alias `intern` vast voor de binnenserver met `ProxyJump jump`.
5. Verbind met `ssh intern` en controleer welke host je bereikt.
6. Controleer de uiteindelijke instellingen met `ssh -G intern`.

## Voorbeeldconfiguratie

```text
Host jump
    HostName jump.voorbeeld.nl
    User student
    Port 22
    IdentityFile ~/.ssh/id_ed25519

Host intern
    HostName 10.0.20.15
    User beheer
    ProxyJump jump
    IdentityFile ~/.ssh/id_ed25519
```

## Voorbeeldcommando's

```bash safe
ssh -J student@jump.voorbeeld.nl beheer@10.0.20.15 hostname
```

```bash change
chmod 600 ~/.ssh/config
```

```bash safe
ssh intern hostname
ssh -G intern | grep -iE "^(hostname|user|proxyjump) "
```

## Controle achteraf

- `ssh intern hostname` toont de naam van de binnenserver, niet die van de jumphost.
- `ssh -G intern` toont HostName `10.0.20.15`, User `beheer` en de ProxyJump naar `jump`.
- De rechten van `~/.ssh/config` zijn 600.
- Je kunt uitleggen waarom de privésleutel op je client blijft en niet op de jumphost staat.

---
id: oefenopdracht-linux-verwijderd-geopend-bestand-lsof
title: Oefenopdracht: Een volle schijf door een verwijderd maar nog geopend logbestand verklaren met lsof
category: oefenopdrachten
subcategory: linux
description: De student verklaart het verschil tussen df en du door met lsof een vastgehouden verwijderd bestand te vinden en de ruimte vrij te maken.
kind: template
platform: Linux (Debian, Ubuntu of RHEL-familie)
difficulty: gevorderd
tech: [Linux, lsof, df, du]
tags: [oefenopdracht, lsof, df, du, schijfruimte]
wp: [B1-K1-W3, B1-K2-W2]
status: general
source: Linux man-pages | https://man7.org/linux/man-pages/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je begrijpt waarom `df` meer gebruikte ruimte toont dan `du` kan terugvinden, en je maakt die ruimte vrij zonder herstart.

## Voorbereiding

Gebruik een lab-VM met sudo-rechten en minstens 1 GB vrije ruimte in `/var/tmp`. Dit is een simulatie: er draait geen echte dienst.

## Opdracht

1. Noteer het gebruik van het bestandssysteem met `df` en `du`.
2. Maak een bestand van 500 MB en laat een proces het openhouden.
3. Verwijder het bestand en vergelijk `df` en `du` opnieuw.
4. Zoek het verwijderde bestand met `lsof`.
5. Maak de ruimte vrij door het proces te stoppen.

## Voorbeeldcommando's

```bash safe
df -h /var/tmp
sudo du -sh /var/tmp
```

```bash change
fallocate -l 500M /var/tmp/demo.log
tail -f /var/tmp/demo.log > /dev/null &
echo $!
```

```bash danger
rm /var/tmp/demo.log
```

```bash safe
df -h /var/tmp
sudo du -sh /var/tmp
sudo lsof +L1
```

De optie `+L1` toont geopende bestanden met nul koppelingen: verwijderd, maar nog in gebruik. Let op de kolommen PID en FD.

Stop het proces met het nummer dat `echo $!` gaf:

```bash change
kill <pid>
df -h /var/tmp
```

Bij een echte dienst kun je liever het bestand leegmaken via `: > /proc/<pid>/fd/<fd>` dan de dienst stoppen.

## Controle achteraf

- Na `rm` bleef `df` ongeveer 500 MB hoger staan dan `du`.
- `lsof +L1` toonde `tail` met de naam `/var/tmp/demo.log (deleted)`.
- Na `kill` daalde het gebruik in `df` weer.
- Je kunt uitleggen waarom een logrotatie zonder herstart of heropenen van het logbestand dit probleem veroorzaakt.

---
id: oefenopdracht-linux-raid1-mdadm-uitval
title: Oefenopdracht: Een RAID 1-array bouwen met mdadm en een schijfuitval simuleren in een lab
category: oefenopdrachten
subcategory: linux
description: De student bouwt een gespiegelde array in een lab-VM, markeert een schijf als defect en laat de array herstellen.
kind: template
platform: Linux-VM met twee extra virtuele schijven
difficulty: gevorderd
tech: [Linux, mdadm, RAID 1, ext4]
tags: [oefenopdracht, mdadm, raid1, softwareraid, schijfuitval]
wp: [B1-K1-W3, B1-K2-W2]
status: general
source: Linux RAID wiki | https://raid.wiki.kernel.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je bouwt een softwarematige RAID 1-spiegel, ziet hoe de array reageert op een defecte schijf en herstelt de redundantie.

## Voorbereiding

Gebruik uitsluitend een lab-VM met twee lege extra schijven, hier `/dev/sdb` en `/dev/sdc`. Controleer de namen met `lsblk`: het aanmaken wist alles op de gekozen schijven. Het pakket `mdadm` moet geïnstalleerd zijn.

## Opdracht

1. Controleer met `lsblk` dat beide schijven leeg en onbenut zijn.
2. Maak de array `/dev/md0` met twee schijven.
3. Maak een bestandssysteem, koppel het en schrijf een testbestand.
4. Markeer `/dev/sdc` als defect en bekijk de status.
5. Verwijder de schijf, voeg hem opnieuw toe en volg de synchronisatie.

## Voorbeeldcommando's

```bash safe
lsblk
```

Dit wist de gekozen schijven:

```bash danger
sudo mdadm --create /dev/md0 --level=1 --raid-devices=2 /dev/sdb /dev/sdc
```

```bash change
sudo mkfs.ext4 /dev/md0
sudo mkdir -p /mnt/raid && sudo mount /dev/md0 /mnt/raid
echo "testgegevens" | sudo tee /mnt/raid/test.txt
```

Simuleer de uitval:

```bash change
sudo mdadm /dev/md0 --fail /dev/sdc
sudo mdadm /dev/md0 --remove /dev/sdc
cat /proc/mdstat
sudo mdadm --detail /dev/md0
cat /mnt/raid/test.txt
sudo mdadm /dev/md0 --add /dev/sdc
```

## Statusindicatie

| Weergave in `/proc/mdstat` | Betekenis |
| --- | --- |
| `[UU]` | beide schijven gezond |
| `[U_]` | array werkt verminderd (degraded) |
| `recovery` met percentage | spiegel wordt opnieuw opgebouwd |

## Controle achteraf

- Tijdens de uitval stond de array op `[U_]` en was `test.txt` nog leesbaar.
- Na `--add` liep een recovery en keerde de status terug naar `[UU]`.
- Je kunt uitleggen waarom RAID 1 geen vervanging voor een back-up is.
- Je hebt de array in het lab opgeruimd met `umount` en `mdadm --stop /dev/md0`.

---
id: oefenopdracht-linux-usb-luks-versleutelen
title: Oefenopdracht: Een USB-stick versleutelen met LUKS en op een andere machine openen
category: oefenopdrachten
subcategory: linux
description: De student versleutelt een verwisselbare schijf met cryptsetup en toont aan dat de gegevens zonder wachtwoordzin onleesbaar zijn.
kind: template
platform: Linux met cryptsetup
difficulty: gemiddeld
tech: [Linux, cryptsetup, LUKS, ext4]
tags: [oefenopdracht, luks, cryptsetup, versleuteling, usb]
wp: [B1-K1-W2, B1-K3-W2]
status: general
source: cryptsetup | https://gitlab.com/cryptsetup/cryptsetup | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je versleutelt een USB-stick met LUKS en toont aan dat de inhoud zonder wachtwoordzin niet te lezen is.

## Voorbereiding

Gebruik een lege testmemorystick of een virtuele schijf. In de voorbeelden staat `/dev/sdX1` voor de partitie: bepaal de echte naam met `lsblk` en vervang die zorgvuldig. Alle gegevens op de partitie gaan verloren.

## Opdracht

1. Zoek de juiste partitie op met `lsblk`.
2. Versleutel de partitie en kies een sterke wachtwoordzin. Schrijf die niet in je opdrachten.
3. Open het volume, maak er een bestandssysteem op en zet een testbestand erop.
4. Koppel het volume af en sluit het.
5. Toon aan dat het ruwe apparaat versleuteld is.
6. Steek de stick in een tweede machine en open hem daar met de wachtwoordzin.

## Voorbeeldcommando's

```bash safe
lsblk
```

Dit wist de partitie. Het commando vraagt zelf om bevestiging met hoofdletters YES en daarna om de wachtwoordzin:

```bash danger
sudo cryptsetup luksFormat /dev/sdX1
```

```bash change
sudo cryptsetup open /dev/sdX1 usbkluis
sudo mkfs.ext4 /dev/mapper/usbkluis
sudo mkdir -p /mnt/usb && sudo mount /dev/mapper/usbkluis /mnt/usb
echo "geheim" | sudo tee /mnt/usb/test.txt
sudo umount /mnt/usb
sudo cryptsetup close usbkluis
```

```bash safe
sudo blkid /dev/sdX1
sudo cryptsetup luksDump /dev/sdX1 | head -15
```

Op de tweede machine herhaal je alleen `cryptsetup open`, het koppelen en het lezen.

## Controle achteraf

- `blkid` toont als type `crypto_LUKS`.
- Zonder `cryptsetup open` is er geen leesbaar bestandssysteem op de partitie.
- Op de tweede machine kun je `test.txt` lezen na het invoeren van de wachtwoordzin.
- Je kunt uitleggen wat er gebeurt met de gegevens als de wachtwoordzin kwijt is.
- Het volume is afgesloten met `cryptsetup close`.

---
id: oefenopdracht-linux-opstarttijd-systemd-analyze
title: Oefenopdracht: De opstarttijd van een server analyseren met systemd-analyze
category: oefenopdrachten
subcategory: linux
description: De student gebruikt blame en critical-chain om te bepalen welke units het opstarten vertragen.
kind: template
platform: Linux met systemd
difficulty: gemiddeld
tech: [Linux, systemd, systemd-analyze]
tags: [oefenopdracht, systemd-analyze, opstarttijd, blame, critical-chain]
wp: [B1-K1-W3, B1-K2-W2]
status: general
source: systemd | https://systemd.io/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Je meet hoe lang een systeem over het opstarten doet en zoekt uit welke units daar de meeste tijd aan kosten.

## Voorbereiding

Je hebt een Linux-VM met systemd die minstens één keer opnieuw is opgestart. Alle commando's zijn alleen-lezen.

## Opdracht

1. Bekijk de totale opstarttijd, verdeeld in kernel, initrd en userspace.
2. Toon de units gesorteerd op duur met `blame`.
3. Toon de kritieke keten met `critical-chain` en vergelijk die met de lijst van `blame`.
4. Kies de unit die in de keten het langst duurt en zoek uit waarvoor hij dient.
5. Maak een tijdlijn als SVG-bestand en open die in een browser.
6. Bepaal of vertragen van die unit verantwoord is of dat hij kan worden uitgesteld.

## Voorbeeldcommando's

```bash safe
systemd-analyze
systemd-analyze blame | head -10
systemd-analyze critical-chain
systemd-analyze plot > ~/opstart.svg
```

Zoek op wat een trage unit doet:

```bash safe
systemctl status <unit>
systemctl cat <unit>
```

## Lezen van de uitvoer

| Onderdeel | Betekenis |
| --- | --- |
| `blame` | hoe lang elke unit zelf actief werd, ook als hij parallel liep |
| `critical-chain` | de reeks units waar het opstarten daadwerkelijk op wachtte |
| `@` in de keten | tijdstip waarop de unit actief werd |
| `+` in de keten | duur van de unit zelf |

Een unit die bovenaan `blame` staat, hoeft het opstarten niet te vertragen als er niets op wacht. Alleen units in de kritieke keten verlengen de totale tijd.

## Controle achteraf

- Je hebt de opstarttijd in kernel en userspace genoteerd.
- Je hebt minstens één unit genoemd die zowel in `blame` als in de kritieke keten staat, of uitgelegd waarom dat niet zo is.
- `~/opstart.svg` toont de tijdlijn.
- Je kunt in je eigen woorden uitleggen waarom `blame` alleen niet genoeg is om een knelpunt aan te wijzen.
