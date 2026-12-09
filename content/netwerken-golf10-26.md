---
id: mailprotocollen-imap-pop3-exchange
title: Mailprotocollen vergeleken: IMAP, POP3, SMTP, Exchange/EWS en moderne API's
category: netwerken
subcategory: Protocollen
description: Legt uit welke rol SMTP, IMAP en POP3 spelen, hoe ze verschillen van Exchange-protocollen en cloud-API's, welke poorten ze gebruiken en waarom basisauthenticatie wordt uitgefaseerd.
kind: concept
platform: Platformonafhankelijk
difficulty: beginner
tech: [Netwerken, E-mail, IMAP, SMTP]
tags: [imap, pop3, smtp, exchange, ews, graph-api, oauth, basisauthenticatie, mailpoorten]
wp: [B1-K2-W1, B1-K1-W1]
status: general
source: IETF RFC 9051 | https://datatracker.ietf.org/doc/html/rfc9051 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Bij een mailprobleem snappen welk protocol betrokken is en welke poort open moet zijn.

## Rollen

| Protocol | Wat het doet | Poorten |
| --- | --- | --- |
| SMTP | Mail versturen en tussen servers doorgeven | 25, 587, 465 |
| IMAP | Mail lezen; blijft op de server, mappen worden gesynchroniseerd | 143 (STARTTLS), 993 (TLS) |
| POP3 | Mail ophalen en meestal van de server verwijderen | 110 (STARTTLS), 995 (TLS) |
| Exchange (MAPI over HTTP, EWS, ActiveSync) | Mail, agenda en contacten bij Exchange | 443 |
| Cloud-API's (bijvoorbeeld Microsoft Graph) | Toegang voor applicaties | 443 |

## IMAP of POP3

- **IMAP:** meerdere apparaten zien dezelfde mailbox. Standaardkeuze.
- **POP3:** alleen nog voor bijzondere gevallen, zoals een applicatie die mail ophaalt en verwerkt.

## Basisauthenticatie

Grote mailproviders hebben inloggen met alleen gebruikersnaam en wachtwoord voor IMAP, POP3 en EWS uitgeschakeld of beperkt. Clients moeten **OAuth 2.0** (moderne authenticatie) gebruiken. Oude mailprogramma's, scripts en apparaten werken daardoor soms niet meer.

## Troubleshooting

```powershell
Test-NetConnection outlook.office365.com -Port 993
```

- Poort open maar inloggen mislukt: controleer of het protocol voor de mailbox is ingeschakeld en of de client OAuth ondersteunt.

## Controle achteraf

- Kun je per klacht ("ontvangen werkt, versturen niet") aangeven welk protocol en welke poort je onderzoekt?
---
id: printerprotocollen-ipp-raw-lpd-wsd
title: Printerprotocollen: IPP, RAW 9100, LPD en WSD vergeleken
category: netwerken
subcategory: Protocollen
description: Vergelijkt de netwerkprotocollen waarmee computers naar printers afdrukken, met poorten, beveiliging en ondersteuning, en geeft advies voor printerpoorten op een Windows-printserver.
kind: reference
platform: Windows, Linux, macOS
difficulty: beginner
tech: [Netwerken, Printen, IPP]
tags: [ipp, ipps, raw-9100, jetdirect, lpd, wsd, printerpoort, printserver, mdns]
wp: [B1-K1-W1, B1-K2-W2]
status: general
source: IETF RFC 8011 | https://datatracker.ietf.org/doc/html/rfc8011 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een netwerkprinter betrouwbaar aansluiten en printproblemen kunnen plaatsen.

## Overzicht

| Protocol | Poort | Kenmerken |
| --- | --- | --- |
| RAW / JetDirect | TCP 9100 | Zeer eenvoudig en betrouwbaar; geen status of versleuteling |
| LPD/LPR | TCP 515 | Oud; nog in gebruik bij Unix en sommige systemen |
| IPP | TCP 631 | Modern, met status en opties; basis voor driverloos printen |
| IPPS | TCP 443 of 631 met TLS | IPP versleuteld |
| WSD | Dynamisch, ontdekking via multicast | Automatisch gevonden door Windows; minder voorspelbaar |
| SMB (gedeelde printer) | TCP 445 | Via een Windows-printserver |

## Advies

- Gebruik op een printserver een **Standard TCP/IP-poort** met RAW 9100 of IPP naar een **vast IP-adres** (of DHCP-reservering) van de printer.
- Vermijd WSD-poorten voor bedrijfsprinters: ze verwijzen naar een apparaat-ID en raken bij wijzigingen de weg kwijt.
- Driverloos printen (IPP Everywhere, AirPrint, Mopria) ontdekt printers via mDNS. Over VLAN's heen is daar een mDNS-gateway of een printserver voor nodig.

## Troubleshooting

```powershell
Test-NetConnection 10.0.30.15 -Port 9100
Get-PrinterPort | Select-Object Name, PrinterHostAddress, PortNumber
```

## Controle achteraf

- De printerpoort verwijst naar het vaste adres, en een testpagina komt uit.
---
id: mqtt-iot-protocol-netwerkbeheer
title: MQTT voor IoT: broker, topics en wat de netwerkbeheerder moet regelen
category: netwerken
subcategory: Protocollen
description: Legt uit hoe MQTT werkt met een broker, publish/subscribe en topics, welke poorten en QoS-niveaus er zijn en hoe je MQTT-verkeer van IoT-apparaten beveiligt en scheidt.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, IoT, MQTT]
tags: [mqtt, broker, publish-subscribe, topic, poort-1883, poort-8883, tls, iot, mosquitto]
wp: [B1-K2-W1, B1-K2-W2, B1-K3-W1]
status: general
source: OASIS MQTT | https://mqtt.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen hoe IoT-apparaten zoals sensoren en gebouwbeheersystemen communiceren, zodat je het netwerk en de firewall goed kunt inrichten.

## Werking

- Een centrale **broker** (bijvoorbeeld Mosquitto) ontvangt alle berichten.
- Apparaten **publiceren** berichten op een **topic**, zoals `gebouw/verdieping2/temperatuur`.
- Andere apparaten of applicaties **abonneren** zich op topics en krijgen de berichten.
- Apparaten praten dus niet rechtstreeks met elkaar; alles gaat via de broker. De verbinding wordt altijd door het apparaat opgezet.

## Poorten

| Poort | Gebruik |
| --- | --- |
| 1883 | MQTT zonder versleuteling |
| 8883 | MQTT over TLS |
| 443 | MQTT over WebSockets (vaak bij clouddiensten) |

## QoS-niveaus in MQTT

| Niveau | Garantie |
| --- | --- |
| 0 | Hooguit één keer (geen bevestiging) |
| 1 | Minimaal één keer (kan dubbel aankomen) |
| 2 | Precies één keer |

Dit staat los van QoS in het netwerk.

## Netwerkbeheer en beveiliging

- Zet IoT-apparaten in een eigen VLAN en sta alleen verkeer naar de broker toe.
- Gebruik TLS (8883) en per apparaat eigen inloggegevens of certificaten.
- Beperk per apparaat welke topics het mag publiceren en lezen.
- Zet een broker nooit zonder inloggen open op internet.

## Controle achteraf

```bash
mosquitto_sub -h broker.intern -p 8883 --cafile ca.crt -u test -P '...' -t 'gebouw/#' -v
```

- Berichten van sensoren komen binnen, en een poging zonder inloggegevens wordt geweigerd.
---
id: modbus-tcp-ot-netwerk-risico
title: Modbus/TCP in industriële netwerken: werking en beveiligingsrisico's
category: netwerken
subcategory: Netwerkbeveiliging
description: Legt uit hoe Modbus/TCP werkt tussen besturingssystemen en apparatuur, waarom het protocol geen authenticatie of versleuteling kent en welke netwerkmaatregelen nodig zijn om OT-omgevingen te beschermen.
kind: concept
platform: Industriële omgevingen
difficulty: gemiddeld
tech: [Netwerken, OT, Modbus, Beveiliging]
tags: [modbus, modbus-tcp, poort-502, ot, plc, scada, segmentatie, ics, beveiliging]
wp: [B1-K2-W1, B1-K3-W1]
status: general
source: Modbus Organization | https://modbus.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een industriële netwerkomgeving (OT) herkennen en de belangrijkste risico's kunnen benoemen.

## Werking

- Een **client** (bijvoorbeeld een SCADA-systeem) vraagt gegevens op bij een **server** (bijvoorbeeld een PLC of meter).
- Gegevens zitten in registers en coils (aan/uit-waarden), aangeduid met nummers.
- Modbus/TCP gebruikt **TCP-poort 502**.

## Het beveiligingsprobleem

Modbus is ontworpen voor gesloten netwerken:

- **Geen authenticatie:** elk apparaat dat de poort bereikt, kan waarden lezen én schrijven.
- **Geen versleuteling:** alles is leesbaar in een packet capture.
- Een schrijfopdracht kan een machine starten, stoppen of instellingen wijzigen.

## Netwerkmaatregelen

1. **Scheiding:** OT-netwerk strikt gescheiden van het kantoornetwerk, met een firewall en zo min mogelijk toegestane verbindingen.
2. **Alleen vaste paren:** sta poort 502 alleen toe van de bekende SCADA-server naar de bekende PLC's.
3. **Geen internettoegang** voor OT-apparatuur; externe toegang alleen via een beveiligde, gelogde route.
4. **Monitoring:** gebruik een IDS dat Modbus begrijpt om onverwachte schrijfopdrachten te zien.
5. Er bestaat een beveiligde variant (Modbus/TCP Security met TLS, poort 802), maar die wordt niet door alle apparatuur ondersteund.

## Let op

Scan een OT-netwerk niet zomaar met nmap of andere scanners; sommige oude apparaten kunnen daardoor vastlopen. Overleg altijd eerst met de verantwoordelijke.

## Controle achteraf

- Kun je met een toegangsmatrix aantonen welke systemen poort 502 mogen bereiken?
---
id: ot-netwerk-purdue-model-segmentatie
title: Het Purdue-model: lagen en zones in industriële netwerken
category: netwerken
subcategory: Netwerkontwerp
description: Legt de lagen van het Purdue-referentiemodel uit, van fysieke processen tot bedrijfsnetwerk, en hoe een gedemilitariseerde zone tussen IT en OT wordt gebruikt om de omgevingen veilig te scheiden.
kind: concept
platform: Industriële omgevingen
difficulty: gemiddeld
tech: [Netwerken, OT, Segmentatie, Beveiliging]
tags: [purdue-model, ot, ics, scada, idmz, segmentatie, iec-62443, zones, conduits]
wp: [B1-K2-W2, P2-K1-W1, B1-K3-W1]
status: general
source: ISA/IEC 62443 | https://www.isa.org/standards-and-publications/isa-standards/isa-iec-62443-series-of-standards | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Het ontwerp van een fabrieks- of gebouwbeheersnetwerk kunnen lezen en beoordelen.

## De lagen

| Niveau | Inhoud | Voorbeelden |
| --- | --- | --- |
| 0 | Fysiek proces | Sensoren, motoren, kleppen |
| 1 | Basisbesturing | PLC's, regelaars |
| 2 | Toezicht | HMI-panelen, SCADA-werkstations |
| 3 | Productiebeheer | Historian, productieplanning |
| 3,5 | IT/OT-DMZ | Gespiegelde historian, updateservers, jumphost |
| 4–5 | Bedrijfsnetwerk en internet | Kantoor, ERP, e-mail |

## Uitgangspunten

- Verkeer gaat bij voorkeur alleen tussen **aangrenzende** niveaus.
- **Geen directe verbinding** tussen het kantoornetwerk (4) en de besturing (1–2): alles loopt via de DMZ.
- In de DMZ staan kopieën van gegevens, zodat kantoorgebruikers niet in het OT-netwerk hoeven.
- Externe toegang voor leveranciers loopt via een jumphost in de DMZ, met MFA en logging.

## Zones en conduits (IEC 62443)

De norm IEC 62443 verdeelt een omgeving in **zones** met een gelijk beveiligingsniveau en **conduits**: de gecontroleerde verbindingen ertussen. Dat sluit aan op het Purdue-model, maar is flexibeler.

## Controle achteraf

- Kun je in een netwerktekening aanwijzen waar de DMZ ligt en welke verbindingen erdoorheen gaan?
---
id: scp-sftp-bestanden-netwerkapparatuur
title: Bestanden veilig kopiëren met SCP en SFTP, ook naar netwerkapparatuur
category: netwerken
subcategory: Beheer en remote access
description: Laat zien hoe je met scp en sftp bestanden veilig kopieert tussen pc, server en netwerkapparatuur, hoe je de SCP-server op een Cisco-switch inschakelt en wat het verschil is tussen de twee.
kind: command
platform: Linux, Windows, Cisco IOS
difficulty: beginner
tech: [Netwerken, SSH, SCP, SFTP]
tags: [scp, sftp, ssh, bestand-kopieren, ip-scp-server-enable, firmware, back-up, openssh, cisco]
wp: [B1-K2-W2, P2-K2-W2]
status: general
source: OpenSSH-handleiding | https://man.openbsd.org/scp | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Configuraties, logs en firmware versleuteld kopiëren, als veilig alternatief voor TFTP en FTP.

## SCP

Kopiëren in één opdracht (werkt ook in PowerShell met de ingebouwde OpenSSH-client):

```bash
scp ./firmware.bin beheer@10.0.99.2:flash:/firmware.bin
scp beheer@server.example.nl:/var/log/syslog ./syslog-server.txt
scp -r ./configs beheer@server.example.nl:/srv/back-up/
```

## SFTP

Een interactieve sessie, zoals een FTP-client maar over SSH:

```bash
sftp beheer@server.example.nl
sftp> ls
sftp> get rapport.pdf
sftp> put config.txt
sftp> bye
```

## Verschil

| | SCP | SFTP |
| --- | --- | --- |
| Gebruik | Eén opdracht per kopie | Interactief, mappen bekijken, hervatten |
| Ondersteuning op netwerkapparatuur | Vaak | Wisselend |

Recente OpenSSH-versies gebruiken onder de motorkap SFTP, ook voor het commando `scp`. Een oude server zonder SFTP-ondersteuning vraagt dan de optie `-O`.

## SCP-server op een Cisco-switch

```text
ip scp server enable
username beheer privilege 15 secret ...
aaa new-model
aaa authorization exec default local
```

Daarna kun je vanaf de pc een image naar de switch kopiëren. De gebruiker moet bevoegd zijn (privilege 15).

## Controle achteraf

- Vergelijk na het kopiëren de grootte of checksum met het origineel.
