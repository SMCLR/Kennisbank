---
id: voip-codec-bandbreedte-berekenen
title: Bandbreedte voor VoIP berekenen per codec, inclusief headers
category: netwerken
subcategory: Spraak en video
description: Laat zien hoe je de werkelijke bandbreedte van een spraakgesprek berekent uit de codecsnelheid, de pakketgrootte en de overhead van RTP, UDP, IP en Ethernet, met een tabel voor G.711, G.729 en Opus.
kind: reference
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, VoIP, RTP, QoS]
tags: [voip, codec, g711, g729, opus, rtp, bandbreedte, packetization, overhead]
wp: [B1-K2-W2, P2-K1-W1]
status: general
source: IETF RFC 3550 | https://datatracker.ietf.org/doc/html/rfc3550 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Inschatten hoeveel gelijktijdige gesprekken een verbinding aankan, en hoe groot de QoS-klasse voor spraak moet zijn.

## Opbouw van een spraakpakket

Bij 20 ms per pakket worden 50 pakketten per seconde per richting verstuurd. Elk pakket bevat:

| Onderdeel | Bytes |
| --- | --- |
| Spraakdata (G.711, 20 ms) | 160 |
| RTP-header | 12 |
| UDP-header | 8 |
| IPv4-header | 20 |
| Ethernet-header en FCS | 18 |

## Berekening voor G.711

```text
pakket op Ethernet = 160 + 12 + 8 + 20 + 18 = 218 bytes
per seconde       = 218 × 50 = 10.900 bytes = 87,2 kbit/s per richting
```

De codec zelf is 64 kbit/s, maar op het netwerk is het ongeveer 87 kbit/s.

## Overzicht (20 ms, Ethernet, per richting)

| Codec | Codecsnelheid | Op het netwerk (ongeveer) |
| --- | --- | --- |
| G.711 | 64 kbit/s | 87 kbit/s |
| G.729 | 8 kbit/s | 31 kbit/s |
| Opus (spraak) | 16–32 kbit/s, variabel | 40–55 kbit/s |

Bij VPN-tunnels en IPv6 komt er extra overhead bij.

## Toepassing

Voor 20 gelijktijdige G.711-gesprekken: 20 × 87 kbit/s ≈ 1,75 Mbit/s per richting. Reserveer dat in de QoS-klasse voor spraak, met wat marge.

## Controle achteraf

- Vergelijk de berekening met de gemeten bandbreedte van één testgesprek in Wireshark (Telephony > RTP > RTP Streams).
---
id: tftp-server-voor-netwerkapparatuur
title: Een TFTP-server gebruiken voor configuraties en firmware van netwerkapparatuur
category: netwerken
subcategory: Beheer en remote access
description: Legt uit wat TFTP is, hoe je een TFTP-server opzet op Linux of Windows, hoe je configuraties en images van en naar een switch kopieert en waarom TFTP alleen in een beheernetwerk thuishoort.
kind: procedure
platform: Linux, Windows, Cisco IOS
difficulty: beginner
tech: [Netwerken, TFTP, Cisco, Beheer]
tags: [tftp, udp-69, tftpd-hpa, copy-running-config, firmware, back-up, beheernetwerk, onveilig, scp]
wp: [B1-K2-W2, P2-K2-W2]
status: general
source: IETF RFC 1350 | https://datatracker.ietf.org/doc/html/rfc1350 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Snel configuraties en firmware uitwisselen met netwerkapparatuur, bijvoorbeeld bij herstel of in een lab.

## Wat TFTP is

Trivial File Transfer Protocol: zeer eenvoudig, werkt over UDP 69, **zonder** inloggen en **zonder** versleuteling. Daardoor ondersteunt bijna elk apparaat het, ook in herstelmodus.

## Server op Linux

```bash
sudo apt install tftpd-hpa
sudo mkdir -p /srv/tftp && sudo chown tftp:tftp /srv/tftp
sudo systemctl restart tftpd-hpa
```

Wil je ook bestanden naar de server laten schrijven, voeg dan `--create` toe aan de opties in `/etc/default/tftpd-hpa`.

Op Windows kun je een kleine TFTP-server zoals Tftpd64 gebruiken; sta UDP 69 alleen toe in de firewall voor het beheernetwerk.

## Gebruik op een Cisco-switch

```text
copy running-config tftp://10.0.99.10/sw01-config.txt
copy tftp://10.0.99.10/image.bin flash:
```

## Beveiliging

- Iedereen in het netwerk kan bestanden ophalen; configuraties bevatten gevoelige gegevens.
- Gebruik TFTP alleen in het beheer-VLAN, en zet de server uit als je klaar bent.
- Gebruik voor dagelijks gebruik liever **SCP** of **SFTP**:

```text
copy running-config scp://beheer@10.0.99.10/sw01-config.txt
```

## Controle achteraf

- Het bestand staat op de server met de verwachte grootte, en bij firmware komt de checksum overeen.
---
id: chrony-ntp-server-intern-netwerk
title: Een interne NTP-server inrichten met chrony
category: netwerken
subcategory: Netwerkdiensten
description: Laat zien hoe je met chrony een Linux-server laat synchroniseren met externe bronnen en zelf tijd laat uitdelen aan het interne netwerk, met toegangsbeperking en controle van de synchronisatie.
kind: procedure
platform: Linux
difficulty: gemiddeld
tech: [Netwerken, NTP, Linux, chrony]
tags: [chrony, ntp, tijdserver, chronyc, allow, pool, stratum, udp-123, tijdsynchronisatie]
wp: [B1-K2-W2, P2-K2-W2]
status: general
source: chrony-documentatie | https://chrony-project.org/documentation.html | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Alle netwerkapparatuur, servers en camera's één betrouwbare interne tijdbron geven. Correcte tijd is nodig voor logboeken, certificaten en Kerberos.

## Configuratie

`/etc/chrony/chrony.conf` (pad kan per distributie verschillen):

```ini
pool nl.pool.ntp.org iburst
server time.cloudflare.com iburst nts

allow 10.0.0.0/8
allow 192.168.0.0/16

local stratum 10
makestep 1.0 3
```

- `pool` en `server`: externe bronnen. Gebruik er meerdere.
- `nts`: versleutelde en geauthenticeerde tijd (Network Time Security), als de bron dat ondersteunt.
- `allow`: welke netwerken tijd mogen opvragen.
- `local stratum 10`: blijf tijd uitdelen als de externe bronnen tijdelijk weg zijn.

```bash
sudo systemctl restart chrony
```

Open UDP 123 in de firewall van de server voor de interne netwerken.

## Controleren

```bash
chronyc tracking
chronyc sources -v
chronyc clients
```

Een `*` voor een bron in `sources` betekent dat die wordt gebruikt.

## Clients instellen

Op switches en routers:

```text
ntp server 10.0.99.20
```

In een Windows-domein synchroniseert de PDC-emulator met deze server, de rest met het domein.

## Controle achteraf

- `chronyc clients` toont de verwachte apparaten, en hun tijd wijkt minder dan een seconde af.
---
id: snmpwalk-snmpv3-uitlezen
title: Netwerkapparatuur uitlezen met snmpwalk en snmpget via SNMPv3
category: netwerken
subcategory: Monitoring
description: Laat zien hoe je met de Net-SNMP-commando's snmpwalk en snmpget via SNMPv3 met authenticatie en versleuteling interfaces, uptime en tellers van een apparaat opvraagt, en hoe je veelgebruikte OID's leest.
kind: command
platform: Linux
difficulty: gemiddeld
tech: [Netwerken, SNMP, Monitoring, Linux]
tags: [snmpwalk, snmpget, snmpv3, authpriv, oid, ifdescr, sysuptime, net-snmp, mib]
wp: [B1-K2-W1, P2-K2-W2]
status: general
source: Net-SNMP | http://www.net-snmp.org/docs/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Controleren of SNMP werkt voordat je een apparaat aan een monitoringsysteem toevoegt, en snel een waarde opvragen.

## Installeren

```bash
sudo apt install snmp snmp-mibs-downloader
```

## SNMPv3 met authenticatie en versleuteling

```bash
snmpwalk -v3 -l authPriv -u monitor \
  -a SHA -A 'Auth-Wachtwoord' \
  -x AES -X 'Priv-Wachtwoord' \
  10.0.99.2 system
```

| Optie | Betekenis |
| --- | --- |
| `-l authPriv` | Authenticatie én versleuteling |
| `-u` | SNMPv3-gebruikersnaam |
| `-a` / `-A` | Hash-algoritme en wachtwoord |
| `-x` / `-X` | Versleutelingsalgoritme en wachtwoord |

Zet wachtwoorden liever in `~/.snmp/snmp.conf` dan op de opdrachtregel, zodat ze niet in de shellgeschiedenis komen.

## Veelgebruikte OID's

| Naam | OID | Inhoud |
| --- | --- | --- |
| sysDescr | 1.3.6.1.2.1.1.1 | Beschrijving en versie |
| sysUpTime | 1.3.6.1.2.1.1.3 | Tijd sinds herstart |
| ifDescr | 1.3.6.1.2.1.2.2.1.2 | Namen van interfaces |
| ifOperStatus | 1.3.6.1.2.1.2.2.1.8 | 1 = up, 2 = down |
| ifHCInOctets | 1.3.6.1.2.1.31.1.1.1.6 | 64-bits teller binnenkomend verkeer |

```bash
snmpget -v3 -l authPriv -u monitor -a SHA -A '...' -x AES -X '...' 10.0.99.2 1.3.6.1.2.1.1.3.0
```

## Veelvoorkomende fouten

- `Timeout`: geen SNMP-toegang vanaf dit adres (ACL op het apparaat) of UDP 161 geblokkeerd.
- `Authentication failure` of `Decryption error`: verkeerde wachtwoorden of algoritmen.

## Controle achteraf

- `snmpwalk ... ifDescr` toont alle interfaces van het apparaat.
---
id: rsyslog-centrale-logserver
title: Een centrale syslog-server inrichten met rsyslog
category: netwerken
subcategory: Monitoring
description: Laat zien hoe je rsyslog laat luisteren op UDP en TCP 514, logs van netwerkapparatuur per apparaat in een eigen bestand opslaat, logrotatie regelt en apparatuur naar de server laat loggen.
kind: procedure
platform: Linux
difficulty: gemiddeld
tech: [Netwerken, Syslog, Linux, Monitoring]
tags: [rsyslog, syslog, centrale-logging, udp-514, tcp-514, logrotate, logging-host, template, netwerkapparatuur]
wp: [B1-K2-W2, P2-K2-W2, B1-K3-W2]
status: general
source: rsyslog-documentatie | https://www.rsyslog.com/doc/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Logs van alle switches, routers en firewalls op één plek bewaren, zodat ze ook na een herstart of storing beschikbaar zijn.

## Server inrichten

`/etc/rsyslog.d/10-netwerk.conf`:

```text
module(load="imudp")
input(type="imudp" port="514" ruleset="netwerk")
module(load="imtcp")
input(type="imtcp" port="514" ruleset="netwerk")

template(name="PerHost" type="string" string="/var/log/netwerk/%HOSTNAME%.log")

ruleset(name="netwerk") {
  action(type="omfile" dynaFile="PerHost")
}
```

```bash
sudo mkdir -p /var/log/netwerk
sudo rsyslogd -N1
sudo systemctl restart rsyslog
```

`rsyslogd -N1` controleert de configuratie.

Sta UDP/TCP 514 in de firewall alleen toe vanaf het beheernetwerk.

## Logrotatie

`/etc/logrotate.d/netwerk`:

```text
/var/log/netwerk/*.log {
    daily
    rotate 90
    compress
    missingok
    notifempty
}
```

Stem de bewaartermijn af op het beleid van de organisatie.

## Apparatuur laten loggen (Cisco)

```text
logging host 10.0.99.30
logging trap informational
service timestamps log datetime msec localtime show-timezone
```

## Controle achteraf

```bash
logger -n 127.0.0.1 -P 514 "testbericht"
ls /var/log/netwerk/
```

- Per apparaat verschijnt een eigen bestand, met de juiste tijden (controleer NTP op de apparaten).
---
id: smtp-poorten-25-465-587
title: SMTP-poorten 25, 465 en 587: welke waarvoor
category: netwerken
subcategory: Protocollen
description: Legt uit welke SMTP-poort wordt gebruikt voor verkeer tussen mailservers en welke voor het versturen door clients en apparaten, het verschil tussen STARTTLS en directe TLS, en waarom providers poort 25 blokkeren.
kind: reference
platform: Platformonafhankelijk
difficulty: beginner
tech: [Netwerken, E-mail, SMTP, TLS]
tags: [smtp, poort-25, poort-465, poort-587, starttls, submission, scan-to-mail, relay, tls]
wp: [B1-K2-W1, B1-K2-W2]
status: general
source: IETF RFC 8314 | https://datatracker.ietf.org/doc/html/rfc8314 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een multifunctionele printer, applicatie of script juist instellen om mail te versturen, en verklaren waarom verzenden niet lukt.

## Overzicht

| Poort | Gebruik | Versleuteling | Inloggen |
| --- | --- | --- | --- |
| 25 | Tussen mailservers | STARTTLS (optioneel) | Nee |
| 587 | Versturen door clients en apparaten (submission) | STARTTLS | Ja |
| 465 | Versturen door clients (submission over TLS) | Directe TLS vanaf het begin | Ja |

- **STARTTLS:** de verbinding begint onversleuteld en schakelt daarna over op TLS.
- **Directe TLS:** de verbinding is vanaf het eerste pakket versleuteld. Volgens RFC 8314 heeft dit de voorkeur voor clients.

## Waarom poort 25 vaak niet werkt

Veel internetproviders blokkeren uitgaand verkeer naar poort 25 vanaf gewone aansluitingen, om spam vanaf besmette computers tegen te gaan. Apparaten en applicaties moeten daarom via 587 of 465 met inloggen versturen.

## Scan-to-mail van een printer

Gangbare opties:

1. Versturen via 587 of 465 met een eigen mailbox of app-wachtwoord.
2. Een interne relay die alleen vanaf het IP-adres van de printer mail accepteert.
3. Een relaydienst van de mailprovider met een connector op basis van het publieke IP-adres.

Oude printers ondersteunen soms geen moderne TLS-versies; dan is een interne relay de oplossing.

## Testen

```powershell
Test-NetConnection smtp.example.nl -Port 587
```

## Controle achteraf

- Een testmail komt aan, en de headers tonen dat TLS is gebruikt.
