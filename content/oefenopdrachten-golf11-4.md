---
id: oefen-lnx-schijf-mounten-fstab
title: Oefenopdracht: Een extra schijf partitioneren, formatteren en blijvend mounten via fstab
category: oefenopdrachten
subcategory: Opslag en bestandssystemen
description: De student koppelt een nieuwe schijf op UUID en test de fstab-regel met mount -a.
kind: template
platform: Linux
difficulty: gemiddeld
tech: [Linux, fstab, ext4]
tags: [oefenopdracht, oefening, fstab, mount, uuid, schijf, ext4]
labs: [Linux-VM met een lege extra virtuele schijf van 2 GB]
wp: [B1-K1-W2]
status: general
source: Naam | https://www.kernel.org/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je voegt een lege schijf toe aan een Linux-VM, maakt er een bestandssysteem op en laat het systeem de schijf bij elke start automatisch koppelen.

## De opdracht

> Waarschuwing: de stappen met parted en mkfs wissen alle gegevens op de gekozen schijf. Controleer met lsblk dat je de lege schijf kiest en niet de systeemschijf.

1. Zoek de nieuwe schijf: `lsblk`. In deze opdracht heet hij /dev/sdb.
2. Maak een partitietabel en een partitie:

```bash
sudo parted /dev/sdb mklabel gpt
sudo parted -a optimal /dev/sdb mkpart primary ext4 0% 100%
```

3. Maak het bestandssysteem: `sudo mkfs.ext4 /dev/sdb1`.
4. Maak een koppelpunt en lees de UUID uit:

```bash
sudo mkdir /data
sudo blkid /dev/sdb1
```

5. Voeg onderaan /etc/fstab een regel toe met je eigen UUID:

```text
UUID=<uuid-uit-blkid>  /data  ext4  defaults,nofail  0  2
```

6. Test de regel zonder herstart: `sudo mount -a`, daarna `findmnt /data`.
7. Herstart de VM en controleer of /data nog gekoppeld is.

## Beoordelingscriteria

- De partitie sdb1 staat in lsblk en heeft een ext4-bestandssysteem.
- De fstab-regel gebruikt een UUID en geen apparaatnaam als /dev/sdb1.
- mount -a geeft geen foutmelding.
- Je legt uit waarom een fout in fstab een systeem niet meer normaal kan laten opstarten, en wat nofail daaraan verandert.

## Controle achteraf

Voer `df -h /data` en `findmnt /data` uit na de herstart. Maak een testbestand met `sudo touch /data/test.txt` en controleer dat het er na een tweede herstart nog staat.

---
id: oefen-lnx-swapbestand
title: Oefenopdracht: Een swapbestand aanmaken, activeren en blijvend maken
category: oefenopdrachten
subcategory: Opslag en bestandssystemen
description: De student voegt extra swap toe en controleert het resultaat met free en swapon.
kind: template
platform: Linux
difficulty: beginner
tech: [Linux, swap, fstab]
tags: [oefenopdracht, oefening, swap, swapfile, mkswap, swapon, geheugen]
labs: [Linux-VM met minimaal 2 GB vrije schijfruimte]
wp: [B1-K1-W2]
status: general
source: Naam | https://www.kernel.org/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je geeft een Linux-systeem extra swapruimte zonder een nieuwe partitie te maken, en je zorgt dat die ruimte na een herstart weer actief is.

## De opdracht

1. Noteer de beginsituatie: `free -h` en `swapon --show`.
2. Maak een bestand van 1 GB en beperk de rechten, want swap mag alleen door root leesbaar zijn:

```bash
sudo fallocate -l 1G /swapfile
sudo chmod 600 /swapfile
```

3. Werkt fallocate niet op jouw bestandssysteem, gebruik dan `sudo dd if=/dev/zero of=/swapfile bs=1M count=1024`.
4. Maak er swap van en activeer het:

```bash
sudo mkswap /swapfile
sudo swapon /swapfile
```

5. Maak het blijvend met deze regel onderaan /etc/fstab:

```text
/swapfile  none  swap  sw  0  0
```

6. Herstart en controleer opnieuw met `free -h` en `swapon --show`.

## Beoordelingscriteria

- Het bestand /swapfile heeft rechten 600 (controleer met `ls -l /swapfile`).
- De swapruimte is na stap 4 precies 1 GB groter dan in stap 1.
- De fstab-regel zorgt dat de swap ook na een herstart actief is.
- Je legt uit wanneer extra swap zinvol is en waarom swap geen vervanging is voor meer werkgeheugen.

## Controle achteraf

Zet de swap tijdelijk uit met `sudo swapoff /swapfile` en weer aan met `sudo swapon -a`. Dat laatste commando leest fstab; verschijnt het bestand weer in `swapon --show`, dan klopt je regel.

---
id: oefen-lnx-tijdzone-ntp
title: Oefenopdracht: Tijdzone en tijdsynchronisatie controleren met timedatectl
category: oefenopdrachten
subcategory: Services en systemd
description: De student stelt de juiste tijdzone in en controleert of de systeemklok gesynchroniseerd wordt.
kind: template
platform: Linux
difficulty: beginner
tech: [Linux, timedatectl, systemd]
tags: [oefenopdracht, oefening, timedatectl, tijdzone, ntp, systeemklok, logboeken]
labs: [Linux-VM met systemd en een netwerkverbinding]
wp: [B1-K1-W2]
status: general
source: Naam | https://systemd.io/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je zorgt dat een Linux-systeem de juiste tijdzone gebruikt en de klok automatisch gelijk houdt. Een afwijkende tijd geeft problemen met logboeken, certificaten en inloggen met tokens.

## De opdracht

1. Bekijk de huidige instellingen: `timedatectl status`. Noteer de lokale tijd, de tijdzone en de regels System clock synchronized en NTP service.
2. Zoek de juiste tijdzone en stel die in:

```bash
timedatectl list-timezones | grep Amsterdam
sudo timedatectl set-timezone Europe/Amsterdam
```

3. Zet tijdsynchronisatie aan: `sudo timedatectl set-ntp true`.
4. Controleer na een minuut opnieuw met `timedatectl status`.
5. Staat de synchronisatie door systemd-timesyncd uit, bekijk dan de status met `timedatectl timesync-status`. Gebruikt de VM chrony, kijk dan met `chronyc tracking`.
6. Vergelijk de tijd met een betrouwbare klok, bijvoorbeeld die van je host.

## Beoordelingscriteria

- De tijdzone staat op Europe/Amsterdam.
- System clock synchronized toont yes.
- Je legt het verschil uit tussen de tijdzone (weergave) en de systeemtijd (UTC op de achtergrond).
- Je noemt twee problemen die ontstaan als de klok enkele minuten afwijkt.

## Controle achteraf

Vergelijk de uitvoer van `date` en `date -u`. Het verschil is de afwijking van je tijdzone ten opzichte van UTC, inclusief zomertijd. Klopt dat met wat je verwacht, dan is de configuratie in orde.

---
id: oefen-lnx-acl-setfacl
title: Oefenopdracht: Extra toegangsrechten geven met setfacl en getfacl
category: oefenopdrachten
subcategory: Gebruikers en rechten
description: De student geeft één extra gebruiker leesrecht op een map zonder de groepsrechten te wijzigen.
kind: template
platform: Linux
difficulty: gemiddeld
tech: [Linux, ACL, setfacl, getfacl]
tags: [oefenopdracht, oefening, acl, setfacl, getfacl, rechten, chmod]
labs: [Linux-VM met een bestandssysteem dat ACL ondersteunt, Drie testgebruikers: eigenaar, lezer en buitenstaander]
wp: [B1-K1-W2]
status: general
source: Naam | https://savannah.nongnu.org/projects/acl | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Met chmod en chown kun je één eigenaar, één groep en de rest instellen. Met ACL's geef je daarnaast rechten aan een losse gebruiker zonder de groep aan te passen.

## De opdracht

1. Maak de map en zet de basisrechten. Gebruik de namen van je eigen testgebruikers:

```bash
sudo mkdir /srv/project
sudo chown eigenaar:eigenaar /srv/project
sudo chmod 750 /srv/project
```

2. Controleer dat gebruiker lezer de map nog niet kan openen: `sudo -u lezer ls /srv/project`.
3. Geef lezer alleen leesrecht:

```bash
sudo setfacl -m u:lezer:rx /srv/project
getfacl /srv/project
```

4. Test opnieuw met `sudo -u lezer ls /srv/project` en probeer daarna een bestand te maken als lezer. Dat moet mislukken.
5. Kijk met `ls -ld /srv/project` naar het plusteken achter de rechten.
6. Verwijder de extra regel: `sudo setfacl -x u:lezer /srv/project`.

## Beoordelingscriteria

- getfacl toont een regel user:lezer:r-x en een mask-regel.
- lezer kan de map lezen maar er niet in schrijven.
- De groepsrechten van de map zijn niet gewijzigd.
- Je legt uit wat de mask doet bij het beperken van ACL-rechten.

## Controle achteraf

Voer `getfacl /srv/project` uit na stap 6. De regel voor lezer is weg en `sudo -u lezer ls /srv/project` geeft weer een melding dat toegang is geweigerd.

---
id: oefen-net-arp-tabel
title: Oefenopdracht: De ARP-tabel lezen en een IP-adresconflict herkennen
category: oefenopdrachten
subcategory: Netwerkdiagnose
description: De student vergelijkt IP- en MAC-koppelingen en verklaart een dubbel adres in het netwerk.
kind: template
platform: Windows en Linux
difficulty: gemiddeld
tech: [ARP, arp, ip neigh]
tags: [oefenopdracht, oefening, arp, mac-adres, ip-conflict, neighbor, diagnose]
labs: [Twee of meer VM's in hetzelfde netwerk, Een tabel met IP- en MAC-adressen uit de opdracht]
wp: [B1-K1-W1]
status: general
source: Naam | https://www.iana.org/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je leert lezen welke MAC-adressen bij welke IP-adressen horen en je herkent daaraan een IP-adresconflict.

## De opdracht

1. Laat je computer verkeer sturen naar een andere host, bijvoorbeeld met `ping 192.168.1.20`.
2. Bekijk de ARP-tabel. Windows: `arp -a`. Linux: `ip neigh`.
3. Noteer per regel het IP-adres, het MAC-adres en het type (dynamisch of statisch).
4. Bestudeer deze uitgelezen tabel van een computer met een storing:

| IP-adres | MAC-adres |
|---|---|
| 192.168.1.1 | aa-bb-cc-00-00-01 |
| 192.168.1.20 | aa-bb-cc-00-00-14 |
| 192.168.1.21 | aa-bb-cc-00-00-14 |
| 192.168.1.30 | aa-bb-cc-00-00-1e |

5. Beantwoord: welke twee IP-adressen delen een MAC-adres, en is dat altijd een fout? Hint: een router met proxy-ARP of een host met twee adressen geeft dit ook.
6. Op Linux kun je een adres vooraf testen met `sudo arping -D -I eth0 -c 3 192.168.1.50`. Een antwoord betekent dat het adres al in gebruik is.
7. Leeg de tabel en bouw hem opnieuw op: Windows `arp -d *` (als beheerder) of Linux `sudo ip neigh flush all`.

## Beoordelingscriteria

- Je legt uit dat ARP een IP-adres omzet naar een MAC-adres in hetzelfde subnet.
- Je herkent dat een conflict pas bewezen is als één IP-adres bij verschillende MAC-adressen wordt gemeld.
- Je noemt twee mogelijke oorzaken, zoals een dubbel handmatig adres of een DHCP-reservering die botst met een statisch adres.

## Controle achteraf

Voer na het legen van de tabel opnieuw een ping uit en controleer dat het MAC-adres van de buurhost weer verschijnt en overeenkomt met de netwerkkaart van die host.

---
id: oefen-net-dhcp-lease-vernieuwen
title: Oefenopdracht: Een DHCP-lease vrijgeven, vernieuwen en de leasegegevens interpreteren
category: oefenopdrachten
subcategory: IP-adressering en subnetten
description: De student gebruikt ipconfig /release en /renew en legt leaseduur, DHCP-server en APIPA-adressen uit.
kind: template
platform: Windows
difficulty: beginner
tech: [Windows, DHCP, ipconfig]
tags: [oefenopdracht, oefening, dhcp, lease, ipconfig, apipa, renew]
labs: [Windows-VM met een netwerkadapter die adressen via DHCP krijgt, Een DHCP-server in hetzelfde netwerk]
wp: [B1-K1-W1]
status: general
source: Naam | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je leert hoe een client een adres van een DHCP-server krijgt, hoe lang het geldt en wat je ziet als er geen server bereikbaar is.

## De opdracht

> Werk je via extern bureaublad of SSH? Dan verbreek je de verbinding met ipconfig /release. Werk dan op de console van de VM.

1. Open een opdrachtprompt als beheerder en noteer de leasegegevens: `ipconfig /all`.
2. Zoek bij je adapter het IPv4-adres, het subnetmasker, de standaardgateway, de DHCP-server en de regels voor het verkrijgen en verlopen van de lease.
3. Geef de lease vrij: `ipconfig /release`. Controleer met `ipconfig` dat het adres verdwenen is.
4. Vraag een nieuw adres aan: `ipconfig /renew`.
5. Vergelijk de gegevens met de beginsituatie. Kreeg je hetzelfde adres terug? Zo ja, waarom?
6. Koppel de VM-netwerkadapter los van het netwerk (of zet de DHCP-server uit), voer `ipconfig /renew` uit en noteer het adres dat de computer nu zelf kiest.

## Beoordelingscriteria

- Je noemt de leaseduur en het tijdstip waarop de lease verloopt.
- Je legt uit dat een adres in het bereik 169.254.0.0/16 (APIPA) betekent dat er geen DHCP-server antwoordde.
- Je geeft aan dat zo'n adres wel lokaal werkt maar niet via een router.
- Je noemt de rol van de DHCP-server in de uitvoer.

## Controle achteraf

Sluit de adapter weer aan, voer `ipconfig /renew` uit en controleer met `ipconfig /all` dat het adres weer uit het eigen subnet komt en dat de gateway is ingevuld.

---
id: oefen-net-utp-kabel-maken
title: Oefenopdracht: Een UTP-kabel volgens T568B maken en testen
category: oefenopdrachten
subcategory: Bekabeling
description: De student krimpt een netwerkkabel en controleert de aderparen met een kabeltester.
kind: template
platform: Platformonafhankelijk
difficulty: beginner
tech: [UTP, RJ45, T568B]
tags: [oefenopdracht, oefening, utp, t568b, rj45, krimptang, kabeltester]
labs: [UTP-kabel Cat 5e of Cat 6, Twee RJ45-connectoren, Krimptang en striptang, Kabeltester]
wp: [B1-K1-W1]
status: general
source: Naam | https://www.tiaonline.org/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je maakt een rechte patchkabel met aan beide kanten dezelfde aansluiting en controleert met een tester of alle acht aders goed zitten.

## De opdracht

1. Strip ongeveer 3 cm van de buitenmantel en ontvlecht de vier paren. Knip het kruisje of de trekdraad weg.
2. Leg de aders in de volgorde van T568B, van pin 1 tot pin 8, met de clip van de connector van je af:

| Pin | Kleur |
|---|---|
| 1 | wit/oranje |
| 2 | oranje |
| 3 | wit/groen |
| 4 | blauw |
| 5 | wit/blauw |
| 6 | groen |
| 7 | wit/bruin |
| 8 | bruin |

3. Knip de aders gelijk, schuif ze helemaal tot aan het uiteinde van de connector en controleer de volgorde nog een keer.
4. Krimp de connector. De mantel moet ook in de connector worden vastgeklemd.
5. Maak de andere kant op dezelfde manier, ook volgens T568B.
6. Steek beide kanten in de kabeltester en lees af of de lampjes 1 tot en met 8 in volgorde oplichten.

## Beoordelingscriteria

- De tester toont de pinnen 1 tot en met 8 in de juiste volgorde, zonder open of kruislings contact.
- Je legt uit dat de paren 1-2, 3-6, 4-5 en 7-8 zijn. Pin 3 en 6 horen bij één paar, ook al staan ze niet naast elkaar.
- Je legt uit waarom de aders zo kort mogelijk ontdraaid blijven (minder overspraak).
- Je geeft de maximale lengte van een koperkabel voor Ethernet: 100 meter in totaal.

## Controle achteraf

Sluit de kabel aan tussen een computer en een switch en controleer dat de link actief wordt. Een link die alleen op 100 Mbit/s komt terwijl 1 Gbit/s verwacht wordt, wijst vaak op een slecht aangesloten ader.

---
id: oefen-net-ipv6-notatie
title: Oefenopdracht: IPv6-adressen inkorten, uitschrijven en het adrestype herkennen
category: oefenopdrachten
subcategory: IP-adressering en subnetten
description: De student oefent met de verkortingsregels en deelt adressen in als link-local, global unicast of multicast.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [IPv6]
tags: [oefenopdracht, oefening, ipv6, notatie, link-local, global unicast, multicast]
labs: [Papier of tekstbestand, Lijst met IPv6-adressen uit de opdracht]
wp: [B1-K1-W1]
status: general
source: Naam | https://www.iana.org/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je leert IPv6-adressen correct inkorten en weer volledig uitschrijven, en je herkent aan het begin van het adres welk type het is.

## De opdracht

De verkortingsregels:

- Laat voorloopnullen in elk blok weg.
- Vervang één reeks blokken met alleen nullen door `::`. Gebruik `::` maximaal één keer per adres, bij voorkeur bij de langste reeks.

Opdracht 1. Kort in:

- 2001:0db8:0000:0000:0000:ff00:0042:8329
- fe80:0000:0000:0000:0202:b3ff:fe1e:8329

Opdracht 2. Schrijf volledig uit (acht blokken van vier tekens):

- 2001:db8::1
- ff02::1

Opdracht 3. Deel in met behulp van deze tabel:

| Begin van het adres | Type |
|---|---|
| fe80::/10 | link-local |
| 2000::/3 | global unicast |
| fc00::/7 | unique local |
| ff00::/8 | multicast |
| ::1 | loopback |

Adressen: fe80::1, 2001:db8:10::5, ff02::2, fd12:3456::1, ::1.

Opdracht 4. Controleer je eigen computer: Windows `ipconfig`, Linux `ip -6 addr`. Deel elk gevonden adres in.

## Beoordelingscriteria

- Je antwoorden bij opdracht 1 zijn 2001:db8::ff00:42:8329 en fe80::202:b3ff:fe1e:8329.
- Je legt uit waarom `::` maar één keer mag voorkomen (anders is het aantal weggelaten blokken niet te bepalen).
- Je merkt op dat 2001:db8::/32 een reeks voor documentatie is en niet op het internet wordt gebruikt.
- Alle adressen bij opdracht 3 zijn juist ingedeeld.

## Controle achteraf

Pak de uitgeschreven versies van opdracht 2 en kort ze weer in. Je moet op de oorspronkelijke notatie uitkomen.

---
id: oefen-net-nmap-labnetwerk
title: Oefenopdracht: Apparaten en diensten in een eigen labnetwerk vinden met nmap
category: oefenopdrachten
subcategory: Netwerkdiagnose
description: De student voert een hostdiscovery en poortscan uit op het eigen lab en maakt er een overzicht van.
kind: template
platform: Linux
difficulty: gemiddeld
tech: [nmap]
tags: [oefenopdracht, oefening, nmap, hostdiscovery, poortscan, labnetwerk, inventarisatie]
labs: [Geïsoleerd labnetwerk met drie of meer VM's, Een VM met nmap]
wp: [B1-K1-W1]
status: general
source: Naam | https://nmap.org/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je maakt een overzicht van alle apparaten en open poorten in je eigen labnetwerk. Zo oefen je netwerkinventarisatie, die ook beheerders gebruiken.

## De opdracht

> Scan alleen netwerken waarvan jij de eigenaar bent of waarvoor je schriftelijk toestemming hebt. Scannen van andermans netwerk kan strafbaar zijn. Gebruik hier alleen je geïsoleerde lab.

1. Stel vast in welk subnet je lab zit: `ip addr`. In dit voorbeeld 192.168.56.0/24.
2. Zoek de aanwezige hosts zonder poortscan:

```bash
nmap -sn 192.168.56.0/24
```

3. Scan de poorten van één gevonden host en vraag naar de versies van de diensten:

```bash
nmap -sV 192.168.56.10
```

4. Scan daarna de 1000 meest gebruikte poorten van alle hosts en sla het resultaat op:

```bash
nmap 192.168.56.0/24 -oN labscan.txt
```

5. Maak een tabel met per host: IP-adres, open poorten, dienst en versie.
6. Vergelijk de tabel met wat er volgens jou draait. Staat er een dienst open die je niet verwacht?

## Beoordelingscriteria

- Je overzicht bevat elke host uit het lab en de bijbehorende open poorten.
- Je legt het verschil uit tussen hostdiscovery (-sn) en een poortscan.
- Je noemt een voorbeeld van een dienst die je zou uitzetten of met een firewall zou afschermen.
- Je vermeldt dat een host met een firewall mogelijk niet op de hostdiscovery reageert.

## Controle achteraf

Zet in één VM een dienst uit, bijvoorbeeld SSH, en voer de scan van stap 3 opnieuw uit. De poort moet nu als closed of niet zichtbaar worden gemeld.

---
id: oefen-net-netwerkkaart-snelheid-duplex
title: Oefenopdracht: Linksnelheid en duplex van een netwerkkaart controleren
category: oefenopdrachten
subcategory: Netwerkdiagnose
description: De student leest de onderhandelde snelheid uit op Windows en Linux en verklaart een te lage waarde.
kind: template
platform: Windows en Linux
difficulty: beginner
tech: [Get-NetAdapter, ethtool]
tags: [oefenopdracht, oefening, linksnelheid, duplex, ethtool, get-netadapter, auto-onderhandeling]
labs: [Windows-computer of VM, Linux-computer of VM, Switch of fysieke netwerkkaart met kabel]
wp: [B1-K1-W1]
status: general
source: Naam | https://learn.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je leest af op welke snelheid en in welke duplexstand een netwerkkaart met de switch heeft onderhandeld, en je verklaart een lagere snelheid dan verwacht.

## De opdracht

1. Windows (PowerShell):

```powershell
Get-NetAdapter | Format-Table Name, Status, LinkSpeed, FullDuplex
```

2. Linux:

```bash
sudo ethtool eth0
```

Gebruik de naam van je eigen interface, te vinden met `ip link`. Zoek de regels Speed, Duplex en Auto-negotiation.

3. Noteer per systeem de snelheid en de duplexstand.
4. Verwachtte je 1 Gbit/s maar zie je 100 Mbit/s? Werk deze lijst af:

| Controle | Mogelijke uitkomst |
|---|---|
| Kabel | Beschadigd, slecht gekrimpt of Cat 5 met een gebroken ader |
| Switchpoort | Staat vast op 100 Mbit/s of is een 100 Mbit-poort |
| Instelling netwerkkaart | Snelheid en duplex niet op automatisch |
| Aansluitpunt | Wandcontact of patchpaneel slecht aangesloten |

5. Wissel de kabel of de poort om en lees de waarden opnieuw af.

## Beoordelingscriteria

- Je geeft voor beide systemen de onderhandelde snelheid en duplexstand juist weer.
- Je legt uit dat gigabit alle vier de paren gebruikt en 100 Mbit/s er maar twee, zodat een kapotte ader vaak de snelheid verlaagt.
- Je legt uit dat een vaste instelling aan één kant en automatisch aan de andere kant een duplexmismatch kan geven.

## Controle achteraf

Controleer na een kabel- of poortwissel dat de snelheid de verwachte waarde heeft en dat de duplexstand Full is. Test daarna met een groot bestand of de overdracht stabiel blijft.
