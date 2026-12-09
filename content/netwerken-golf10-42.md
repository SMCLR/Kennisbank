---
id: bufferbloat-sqm-fq-codel
title: Bufferbloat: hoge vertraging bij een volle lijn en hoe SQM het oplost
category: netwerken
subcategory: Prestaties
description: Legt uit waarom te grote buffers in routers en modems bij een volle verbinding tot honderden milliseconden vertraging leiden, hoe je dat meet en hoe Smart Queue Management met fq_codel of CAKE dat oplost.
kind: concept
platform: Linux, OPNsense, OpenWrt
difficulty: gemiddeld
tech: [Netwerken, Prestaties, QoS]
tags: [bufferbloat, sqm, fq-codel, cake, latency-onder-belasting, wachtrij, upload, videobellen, shaping]
wp: [B1-K2-W1, P2-K2-W1]
status: general
source: Bufferbloat-project | https://www.bufferbloat.net/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Verklaren waarom videobellen en gamen haperen zodra iemand een groot bestand uploadt of downloadt, en dat verhelpen.

## Wat er gebeurt

- Een router of modem heeft een buffer voor pakketten die niet direct verstuurd kunnen worden.
- Is die buffer groot en de lijn vol, dan staan er veel pakketten in de wachtrij.
- Een nieuw pakket (bijvoorbeeld spraak) moet achter in de rij aansluiten. De vertraging loopt op van tientallen naar honderden milliseconden.

Dit heet **bufferbloat**. Het speelt vooral bij de upload, omdat die meestal kleiner is.

## Meten

Meet de vertraging **tijdens** een volle up- of download. Een ping die van 15 ms naar 300 ms gaat bij een upload, wijst op bufferbloat. Veel online snelheidstests tonen ook *latency under load*.

```bash
ping 9.9.9.9 &
iperf3 -c iperf-server.example -R -t 30
```

## Oplossing: Smart Queue Management (SQM)

1. Laat de eigen router de bandbreedte begrenzen op iets **onder** de werkelijke lijnsnelheid (bijvoorbeeld 90–95 %). Zo ontstaat de wachtrij in de eigen router, niet in het modem van de provider.
2. Gebruik een slimme wachtrij, zoals **fq_codel** of **CAKE**:
   - verkeer wordt per stroom verdeeld, zodat één grote upload de rest niet blokkeert;
   - pakketten die te lang wachten, worden vroegtijdig weggegooid zodat TCP zijn snelheid aanpast.

Op Linux:

```bash
sudo tc qdisc replace dev eth0 root cake bandwidth 45mbit
```

Firewalls en routerplatformen zoals OPNsense en OpenWrt hebben er een instelling voor.

## Controle achteraf

- Herhaal de meting: de vertraging bij een volle lijn blijft dicht bij de waarde zonder belasting.
---
id: snelheidstest-juist-interpreteren
title: Een snelheidstest goed uitvoeren en interpreteren
category: netwerken
subcategory: Prestaties
description: Legt uit wat een internetsnelheidstest wel en niet meet, welke factoren de uitkomst beïnvloeden (wifi, apparaat, server, tijdstip) en hoe je een betrouwbare meting doet om een klacht te onderbouwen.
kind: procedure
platform: Platformonafhankelijk
difficulty: beginner
tech: [Netwerken, Prestaties, Troubleshooting]
tags: [snelheidstest, speedtest, doorvoer, wifi, bekabeld, testserver, latency, meting, klacht-provider]
wp: [B1-K1-W1, B1-K2-W1]
status: general
source: IETF RFC 6349 | https://datatracker.ietf.org/doc/html/rfc6349 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een uitkomst van een snelheidstest op waarde schatten en een betrouwbare meting doen.

## Wat de test meet

De doorvoer tussen **jouw apparaat** en **één testserver** op dat moment. Alles daartussen telt mee: wifi, netwerkkaart, router, de verbinding, de provider, en de server zelf.

## Wat de uitkomst beïnvloedt

| Factor | Effect |
| --- | --- |
| Wifi | Vaak de grootste beperking; afstand, muren, band |
| Apparaat | Oude netwerkkaart (100 Mbit/s), trage processor, VPN-client |
| Ander verkeer | Updates, back-ups en andere gebruikers op hetzelfde moment |
| Testserver | Ver weg of druk |
| Tijdstip | Avonddrukte bij de provider |
| Overhead | Een gigabitlijn haalt in de praktijk ongeveer 940 Mbit/s |

## Betrouwbaar meten

1. Gebruik een **kabel**, direct aan de router of firewall.
2. Zet VPN uit en sluit programma's die verkeer gebruiken.
3. Controleer dat de netwerkkaart op gigabit verbindt.
4. Meet meerdere keren, op verschillende tijdstippen, bij voorkeur ook met een server bij de eigen provider.
5. Noteer ook de vertraging en de vertraging onder belasting.

## Interpreteren

- Bekabeld goed, wifi slecht: het probleem zit in de wifi.
- Bekabeld ook slecht, op elk tijdstip: neem contact op met de provider, met de meetresultaten.
- Alleen 's avonds slecht: mogelijk drukte bij de provider.

## Controle achteraf

- Je hebt een reeks bekabelde metingen met tijdstip, server en resultaat, als onderbouwing van de conclusie.
---
id: ethernet-wan-dienst-huurlijn-e-line
title: Zakelijke Ethernet-verbindingen tussen locaties: E-Line, E-LAN en dark fiber
category: netwerken
subcategory: WAN en internet
description: Legt uit welke soorten privéverbindingen providers leveren om vestigingen te koppelen (point-to-point E-Line, multipoint E-LAN, dark fiber), hoe ze verschillen van een VPN over internet en waar je bij inrichting op let.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, WAN, Ethernet, Glasvezel]
tags: [e-line, e-lan, dark-fiber, huurlijn, carrier-ethernet, point-to-point, vestigingen-koppelen, mtu, vlan]
wp: [B1-K2-W2, P2-K1-W1]
status: general
source: MEF | https://www.mef.net/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een passende verbinding kiezen tussen twee of meer vestigingen.

## Soorten

| Dienst | Werking | Kenmerken |
| --- | --- | --- |
| **E-Line** (point-to-point) | Een "virtuele kabel" tussen twee locaties | Voorspelbare vertraging en bandbreedte |
| **E-LAN** (multipoint) | Meerdere locaties alsof ze aan één switch hangen | Eén laag 2-netwerk over alle locaties |
| **Dark fiber** | Je huurt een onbelichte glasvezel en zet er zelf apparatuur op | Hoogste capaciteit en controle, zelf beheer |
| **VPN over internet** | Versleutelde tunnel over gewone internetverbindingen | Goedkoop, vertraging wisselend |

## Verschillen met VPN

- Een Ethernetdienst gaat niet over het openbare internet. De prestaties zijn voorspelbaar en de provider geeft vaak een SLA op vertraging.
- Versleuteling is niet standaard. Voor gevoelige gegevens kun je zelf versleuteling toevoegen (bijvoorbeeld MACsec of IPsec).

## Inrichting

- **Laag 2 of laag 3:** routeer bij voorkeur tussen de locaties in plaats van VLAN's over de verbinding te strekken. Zo blijft een laag 2-probleem op één locatie.
- **MTU:** vraag na welke framegrootte de dienst ondersteunt.
- **VLAN-tags:** sommige diensten geven alleen bepaalde VLAN's door.
- **Redundantie:** een tweede verbinding via een andere route of een VPN als back-up.

## Controle achteraf

- Meet na oplevering vertraging, doorvoer en maximale framegrootte en vergelijk die met het contract.
---
id: wan-optimalisatie-concept
title: WAN-optimalisatie: deduplicatie, compressie en protocolversnelling
category: netwerken
subcategory: WAN en internet
description: Legt uit hoe WAN-optimalisatieapparaten verkeer tussen vestigingen versnellen met caching, deduplicatie, compressie en protocolversnelling, en waarom dat door versleuteling en de cloud minder vaak wordt toegepast.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, WAN, Prestaties]
tags: [wan-optimalisatie, deduplicatie, compressie, caching, protocolversnelling, smb, tcp-optimalisatie, sd-wan, vestigingen]
wp: [B1-K2-W1, P2-K1-W1]
status: general
source: IETF RFC 3135 | https://datatracker.ietf.org/doc/html/rfc3135 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen wat WAN-optimalisatie doet en wanneer het nog zinvol is.

## Technieken

| Techniek | Werking |
| --- | --- |
| Deduplicatie | Herhaalde gegevensblokken worden niet opnieuw verstuurd, alleen een verwijzing |
| Compressie | Gegevens worden kleiner gemaakt voor verzending |
| Caching | Veelgebruikte bestanden staan lokaal op de vestiging |
| TCP-optimalisatie | Grotere vensters en snellere herstelmethoden over lange verbindingen |
| Protocolversnelling | "Praatgrage" protocollen zoals oudere SMB-versies worden lokaal beantwoord |

Er staat een apparaat aan beide kanten van de verbinding; samen versnellen ze het verkeer.

## Waarom het minder wordt gebruikt

- **Versleuteling:** de meeste verbindingen zijn versleuteld (TLS, SMB-versleuteling). Deduplicatie en compressie werken dan alleen als het apparaat het verkeer mag openen.
- **Cloud:** veel toepassingen draaien niet meer in het eigen datacenter maar bij een clouddienst, die zelf al optimaliseert.
- **Meer bandbreedte:** verbindingen zijn sneller en goedkoper geworden.
- **Nieuwere protocollen:** SMB 3 en moderne TCP-varianten gaan beter om met vertraging.

## Waar het nog speelt

- Locaties met zeer beperkte of dure verbindingen (schepen, afgelegen locaties).
- Grote hoeveelheden herhaalde gegevens tussen eigen datacenters (back-up, replicatie).
- Als functie binnen SD-WAN-oplossingen.

## Controle achteraf

- Kun je voor een vestiging uitleggen of de beperking zit in bandbreedte (helpt deduplicatie) of in vertraging (helpt protocol- en TCP-optimalisatie)?
---
id: netwerklogs-privacy-bewaartermijn
title: Netwerklogs en privacy: wat je bewaart, hoe lang en wie erbij mag
category: netwerken
subcategory: Monitoring
description: Legt uit welke netwerklogs persoonsgegevens bevatten, hoe je met doelbinding, bewaartermijnen en toegangsbeperking omgaat volgens de AVG en hoe je een logbeleid opstelt.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, Monitoring, Privacy]
tags: [avg, privacy, netwerklogs, bewaartermijn, doelbinding, toegangsbeperking, logbeleid, dns-logs, proxy-logs]
wp: [B1-K2-W1, B1-K3-W1, B1-K3-W2]
status: general
source: Autoriteit Persoonsgegevens | https://www.autoriteitpersoonsgegevens.nl/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Netwerklogs inzetten voor beheer en beveiliging, zonder de privacy van medewerkers en gasten onnodig te raken.

## Welke logs persoonsgegevens bevatten

| Log | Waarom |
| --- | --- |
| DHCP- en RADIUS-logs | Koppelen een apparaat of gebruiker aan een adres en tijdstip |
| Firewall- en proxylogs | Tonen welke websites en diensten iemand gebruikte |
| DNS-logs | Tonen welke domeinen een apparaat opvroeg |
| Wifi-logs | Tonen waar in het gebouw een apparaat was |
| VPN-logs | Tonen wanneer en vanaf waar iemand inlogde |

Als een IP- of MAC-adres te koppelen is aan een persoon, zijn het persoonsgegevens.

## Uitgangspunten

- **Doelbinding:** leg vast waarvoor je logt (storingen oplossen, beveiliging, wettelijke plicht). Gebruik logs niet voor iets anders, zoals het beoordelen van individuele medewerkers, zonder dat dat apart is geregeld.
- **Dataminimalisatie:** log niet meer dan nodig. Voor capaciteitsplanning zijn geaggregeerde cijfers genoeg.
- **Bewaartermijn:** zo kort als het doel toelaat, vastgelegd per soort log.
- **Toegang:** alleen voor wie het nodig heeft, met registratie van wie logs inzag.
- **Transparantie:** medewerkers weten welke logs er zijn en waarvoor (bijvoorbeeld in een reglement).

## Logbeleid opstellen

Maak per soort log een regel: doel, inhoud, bewaartermijn, wie toegang heeft en hoe logs worden verwijderd. Stem het beleid af met de privacy officer of functionaris gegevensbescherming, en bij medewerkersmonitoring ook met de ondernemingsraad.

## Controle achteraf

- Voor elk logsysteem is een bewaartermijn ingesteld en technisch afgedwongen (automatisch verwijderen).
---
id: dhcp-fingerprinting-apparaatherkenning
title: Apparaten herkennen met DHCP-fingerprinting en andere passieve methoden
category: netwerken
subcategory: Analyse en monitoring
description: Legt uit hoe netwerkapparatuur en NAC-systemen apparaattypen herkennen aan de opties in DHCP-verzoeken, MAC-fabrikantcodes, LLDP en verkeerspatronen, en wat de beperkingen daarvan zijn.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, DHCP, NAC, Beveiliging]
tags: [dhcp-fingerprinting, apparaatherkenning, profiling, nac, oui, lldp, optie-55, inventarisatie, iot]
wp: [B1-K2-W1, B1-K3-W1]
status: general
source: IETF RFC 2132 | https://datatracker.ietf.org/doc/html/rfc2132 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen hoe een netwerk zonder agent kan inschatten wat voor apparaat er is aangesloten, bijvoorbeeld om printers of camera's automatisch in het juiste segment te plaatsen.

## Methoden

| Methode | Wat het verraadt |
| --- | --- |
| **DHCP-fingerprint** | De lijst met gevraagde opties (optie 55) en hun volgorde verschilt per besturingssysteem |
| DHCP-optie 60 en hostnaam | Leverancier of type (bijvoorbeeld een telefoon of printer) |
| MAC-fabrikantcode (OUI) | De fabrikant van de netwerkkaart |
| LLDP/CDP | Apparaattype, model, soms firmware |
| HTTP-user-agent, mDNS | Besturingssysteem en dienstnamen |
| Verkeerspatroon | Bestemmingen en protocollen die het apparaat gebruikt |

NAC-systemen combineren deze gegevens tot een profiel en passen daar beleid op toe.

## Beperkingen

- Alles kan worden nagebootst: een aanvaller kan zich voordoen als printer.
- Willekeurige MAC-adressen verbergen de fabrikantcode.
- Nieuwe versies van besturingssystemen veranderen hun fingerprint.

Gebruik profiling daarom om apparaten in een **beperkt** segment te plaatsen, niet om ze volledig te vertrouwen.

## Toepassing

- Inventaris: overzicht van wat er werkelijk in het netwerk zit.
- Automatisch toewijzen van VLAN's voor apparaten zonder 802.1X.
- Signaleren van onbekende of verdachte apparaattypen.

## Controle achteraf

- Vergelijk het profiel dat het systeem aan een paar bekende apparaten geeft met wat ze werkelijk zijn.
