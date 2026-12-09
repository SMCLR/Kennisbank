---
id: pppoe-mtu-1492-mss-clamping
title: Websites laden half bij PPPoE: MTU 1492 en MSS clamping
category: netwerken
subcategory: WAN en internet
description: Legt uit waarom PPPoE 8 bytes van elk pakket gebruikt, waardoor pakketten van 1500 bytes niet passen, hoe dat leidt tot websites die half laden en hoe je het oplost met een MTU van 1492 en MSS clamping.
kind: troubleshooting
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, WAN, PPPoE, TCP]
tags: [pppoe, mtu-1492, mss-clamping, tcp-mss, fragmentatie, pmtud, websites-laden-niet, ping-df, wan]
wp: [B1-K2-W1, P2-K2-W2]
status: general
source: IETF RFC 2516 | https://datatracker.ietf.org/doc/html/rfc2516 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een bekend probleem bij PPPoE-verbindingen herkennen en oplossen.

## Symptomen

- Sommige websites laden niet of half, andere wel.
- Ping werkt, maar grote downloads of HTTPS-sites blijven hangen.
- Kleine pakketten gaan goed, grote niet.

## Oorzaak

PPPoE voegt 8 bytes toe aan elk pakket. Op een Ethernetverbinding van 1500 bytes blijft er dus **1492** over voor het IP-pakket. Een pakket van 1500 bytes past niet. Normaal meldt een router dat met ICMP ("fragmentation needed"), maar als die meldingen ergens worden geblokkeerd, blijft de verbinding hangen.

## Testen

Windows (1464 bytes data + 28 bytes headers = 1492):

```powershell
ping 8.8.8.8 -f -l 1464
ping 8.8.8.8 -f -l 1472
```

Linux:

```bash
ping -M do -s 1464 8.8.8.8
```

Lukt 1464 wel en 1472 niet, dan is de maximale grootte 1492.

## Oplossen

1. Zet de MTU van de PPPoE-interface op **1492**.
2. Schakel **MSS clamping** in. De router past dan in TCP-verbindingen de maximale segmentgrootte aan naar 1452 (1492 − 40), zodat clients nooit te grote pakketten sturen.

Voorbeeld met nftables:

```bash
nft add rule inet filter forward oifname "ppp0" tcp flags syn tcp option maxseg size set rt mtu
```

Op Cisco IOS:

```text
interface Dialer1
 ip mtu 1492
 ip tcp adjust-mss 1452
```

## Controle achteraf

- De eerder problematische websites laden volledig, en `ping -f -l 1464` lukt.
---
id: zakelijke-internetverbinding-typen-vergelijken
title: Zakelijke internetverbindingen vergeleken: glasvezel, coax, DSL, 4G/5G en satelliet
category: netwerken
subcategory: WAN en internet
description: Vergelijkt de gangbare soorten internetaansluitingen op snelheid, symmetrie, vertraging, betrouwbaarheid en geschiktheid als hoofd- of back-upverbinding voor een bedrijf.
kind: concept
platform: Platformonafhankelijk
difficulty: beginner
tech: [Netwerken, WAN, Internet]
tags: [glasvezel, coax, dsl, 4g, 5g, satelliet, symmetrisch, back-upverbinding, internetaansluiting]
wp: [B1-K2-W2, P2-K1-W1]
status: general
source: IETF RFC-standaarden | https://datatracker.ietf.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een organisatie adviseren over een geschikte internetverbinding en een back-up daarvoor.

## Vergelijking

| Type | Snelheid | Symmetrisch | Vertraging | Opmerkingen |
| --- | --- | --- | --- | --- |
| Glasvezel (zakelijk) | 100 Mbit/s tot 10 Gbit/s | Ja | Laag | Beste keuze als het beschikbaar is |
| Coax (kabel) | Hoog download | Nee, upload veel lager | Laag tot gemiddeld | Gedeeld medium in de wijk |
| DSL (VDSL) | Tot ongeveer 100–200 Mbit/s | Nee | Laag | Afhankelijk van afstand tot de wijkkast; wordt uitgefaseerd |
| 4G/5G | Wisselend | Nee | Gemiddeld, wisselend | Goede back-up, geen vast adres zonder extra dienst |
| Satelliet (lage baan) | Tientallen tot honderden Mbit/s | Nee | Gemiddeld | Voor afgelegen plaatsen |

## Waar je op let

- **Upload:** clouddiensten, back-ups naar buiten en videovergaderen hebben upload nodig. Symmetrische verbindingen zijn dan in het voordeel.
- **SLA:** zakelijke abonnementen hebben vaak hersteltijden en een storingsnummer, consumentenabonnementen niet.
- **Vaste IP-adressen:** nodig voor eigen VPN-servers of diensten die van buiten bereikbaar moeten zijn.
- **Andere route:** een back-up over hetzelfde medium (zelfde kabel in de straat) helpt niet bij graafschade. Kies een ander medium, bijvoorbeeld glasvezel plus 5G.

## Controle achteraf

- Leg per locatie vast: type, provider, snelheid, SLA, vaste adressen en het storingsnummer.
---
id: dual-wan-failover-load-balancing
title: Twee internetverbindingen: failover en load balancing op een firewall
category: netwerken
subcategory: Redundantie
description: Legt uit hoe een firewall met twee WAN-verbindingen kan omschakelen bij uitval of verkeer kan verdelen, hoe de gezondheid van een verbinding wordt gemeten en welke beperkingen er zijn voor inkomend verkeer en lopende sessies.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, WAN, Redundantie, Firewall]
tags: [dual-wan, failover, load-balancing, link-monitor, sla-probe, policy-based-routing, sessies, inkomend-verkeer, nat]
wp: [B1-K2-W2, P2-K2-W1]
status: general
source: IETF RFC-standaarden | https://datatracker.ietf.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een organisatie online houden als één internetverbinding uitvalt.

## Failover

- Verbinding A is primair, B staat klaar.
- De firewall test regelmatig of A werkt, bijvoorbeeld door een ping naar een paar betrouwbare adressen op internet (niet alleen de gateway van de provider).
- Faalt de test een paar keer achter elkaar, dan gaat het verkeer via B.

**Let op:** lopende verbindingen breken bij het omschakelen, omdat het publieke bronadres verandert. Gebruikers merken dat als een korte onderbreking.

## Load balancing

Nieuwe verbindingen worden over beide lijnen verdeeld. Eén download wordt daardoor niet sneller, maar het totaal wel. Sommige websites (bankieren, beheerportalen) raken in de war als opeenvolgende verbindingen van verschillende adressen komen. Gebruik daarom *sticky* verbindingen per bron, of stuur zulke bestemmingen vast via één lijn.

## Inkomend verkeer

Diensten die van buiten bereikbaar zijn, hebben een vast adres op één lijn. Valt die uit, dan zijn ze onbereikbaar, tenzij:

- DNS met een korte TTL wordt omgezet naar het adres van de andere lijn;
- of je eigen adresruimte via BGP over beide providers aankondigt (alleen voor grotere organisaties).

## Controle achteraf

- Trek tijdens een onderhoudsvenster de kabel van de primaire verbinding los. Meet hoe lang het duurt voordat internet weer werkt, en controleer of terugschakelen goed gaat.
---
id: latency-lichtsnelheid-afstand-berekenen
title: Minimale vertraging berekenen uit afstand: waarom Amsterdam–New York nooit onder 40 ms komt
category: netwerken
subcategory: Prestaties
description: Laat zien hoe je de theoretische minimale vertraging van een verbinding berekent uit de afstand en de lichtsnelheid in glasvezel, en hoe je daarmee beoordeelt of een gemeten pingtijd redelijk is.
kind: concept
platform: Platformonafhankelijk
difficulty: beginner
tech: [Netwerken, Prestaties, Glasvezel]
tags: [latency, lichtsnelheid, glasvezel, rtt, propagatievertraging, afstand, ping, geografie, prestaties]
wp: [B1-K2-W1, P2-K2-W1]
status: general
source: IETF RFC-standaarden | https://datatracker.ietf.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Inschatten of een gemeten vertraging normaal is, of dat er iets mis is.

## De vuistregel

Licht gaat in glasvezel ongeveer **200.000 km per seconde** (twee derde van de snelheid in vacuüm). Dat is **200 km per milliseconde**.

Een ping meet heen en terug (RTT). Dus:

```text
minimale RTT (ms) = 2 × afstand (km) / 200 = afstand (km) / 100
```

## Voorbeelden

| Traject | Afstand (hemelsbreed) | Minimale RTT |
| --- | --- | --- |
| Amsterdam – Frankfurt | ca. 360 km | ca. 4 ms |
| Amsterdam – Londen | ca. 360 km | ca. 4 ms |
| Amsterdam – New York | ca. 5.900 km | ca. 59 ms |
| Amsterdam – Singapore | ca. 10.500 km | ca. 105 ms |

Kabels volgen nooit de rechte lijn, en routers voegen elk een beetje vertraging toe. Reken in de praktijk op 1,3 tot 2 keer de theoretische waarde.

## Toepassing

- Een RTT van 80 ms naar een server in Amsterdam vanuit Utrecht is **niet** normaal: zoek naar wachtrijen, een overbelaste lijn of een omweg.
- Een RTT van 80 ms naar New York is wel normaal; dat kun je niet verbeteren met meer bandbreedte.
- Bij keuze van een cloudregio: kies er een dicht bij de gebruikers als vertraging belangrijk is.

## Controle achteraf

- Vergelijk een gemeten pingtijd met afstand/100. Is de meting meer dan het dubbele, onderzoek dan het pad met traceroute.
---
id: internet-exchange-peering-transit
title: Hoe internetproviders verbonden zijn: transit, peering en internet exchanges
category: netwerken
subcategory: WAN en internet
description: Legt het verschil uit tussen transit (betalen voor bereikbaarheid van heel internet) en peering (rechtstreeks verkeer uitwisselen), wat een internet exchange zoals AMS-IX is en waarom dat de snelheid van verbindingen beïnvloedt.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, BGP, Internet]
tags: [transit, peering, internet-exchange, ams-ix, nl-ix, autonomous-system, bgp, tier-1, interconnectie]
wp: [B1-K2-W1]
status: general
source: IETF RFC 4271 | https://datatracker.ietf.org/doc/html/rfc4271 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen hoe het internet als netwerk van netwerken in elkaar zit.

## Autonome systemen

Elke provider, groot bedrijf of contentnetwerk met eigen routering is een **autonoom systeem (AS)** met een eigen nummer. Ze wisselen routes uit via BGP.

## Transit

Een kleine provider betaalt een grotere provider om **heel internet** te kunnen bereiken. De grotere provider kondigt alle routes aan en vervoert het verkeer.

## Peering

Twee netwerken wisselen verkeer **rechtstreeks** uit, alleen voor elkaars eigen klanten. Vaak kosteloos, omdat beide er baat bij hebben. Voordeel: korter pad, minder vertraging, minder transitkosten.

## Internet exchange (IX)

Een plek (meestal een datacenter of een netwerk van datacenters) waar veel netwerken samenkomen op een gedeelde switch om met elkaar te peeren. Amsterdam heeft met **AMS-IX** en **NL-IX** grote exchanges; daardoor is Nederland een belangrijk knooppunt.

## Waarom dit ertoe doet

- Verkeer tussen twee Nederlandse providers die peeren, blijft in Nederland en is snel.
- Peeren ze niet, dan kan het verkeer via een buitenlandse transitprovider omlopen.
- Contentnetwerken (streaming, cloud) zetten servers bij of in providers om verkeer dicht bij gebruikers te houden.

## Controle achteraf

- Gebruik een looking glass of `traceroute` naar een andere provider en kijk of het pad via een exchange in Amsterdam loopt.
---
id: cdn-werking-concept
title: Hoe een CDN werkt: content dicht bij de gebruiker
category: netwerken
subcategory: WAN en internet
description: Legt uit hoe een Content Delivery Network inhoud van een website op servers wereldwijd bewaart, hoe gebruikers via DNS of anycast bij de dichtstbijzijnde server uitkomen en wat caching, TTL en purgen betekenen.
kind: concept
platform: Platformonafhankelijk
difficulty: beginner
tech: [Netwerken, CDN, DNS, HTTP]
tags: [cdn, edge-server, cache, anycast, geodns, ttl, purge, origin, prestaties]
wp: [B1-K2-W1, P2-K1-W1]
status: general
source: IETF RFC 9111 | https://datatracker.ietf.org/doc/html/rfc9111 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen waarom websites snel laden vanaf overal ter wereld, en waarom een wijziging op een website soms pas later zichtbaar is.

## Werking

1. De website staat op de **origin server**.
2. Het CDN heeft **edge servers** op veel plekken in de wereld.
3. Een bezoeker wordt naar de dichtstbijzijnde edge server geleid, via DNS (een ander antwoord per regio) of anycast (hetzelfde adres op veel plekken).
4. Heeft de edge server de gevraagde inhoud in zijn cache, dan levert hij die direct. Zo niet, dan haalt hij het bij de origin en bewaart het.

## Voordelen

- Lagere vertraging voor bezoekers ver weg.
- Minder belasting van de origin server.
- Bescherming tegen DDoS-aanvallen, omdat het verkeer over veel servers wordt verdeeld.

## Begrippen

| Begrip | Betekenis |
| --- | --- |
| Cache hit / miss | Inhoud wel of niet al aanwezig op de edge |
| TTL / `Cache-Control` | Hoe lang inhoud bewaard mag worden |
| Purge | Inhoud direct uit alle caches verwijderen |

## Troubleshooting

- Wijziging niet zichtbaar? Controleer de `Cache-Control`-header en purge zo nodig.
- Controleer in de antwoordheaders van welke edge het antwoord kwam en of het een hit was (de headernamen verschillen per CDN).

```bash
curl -sI https://www.example.nl/ | grep -i -E "cache|age|server"
```

## Controle achteraf

- Na een purge geeft het eerste verzoek een miss en het tweede een hit.
