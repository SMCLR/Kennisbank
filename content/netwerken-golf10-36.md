---
id: honeypot-canary-intern-netwerk
title: Een honeypot of canary in het interne netwerk: aanvallers vroeg opmerken
category: netwerken
subcategory: Netwerkbeveiliging
description: Legt uit hoe een lokapparaat of lokbestand in het interne netwerk vrijwel zonder valse meldingen aangeeft dat iemand rondkijkt, welke soorten er zijn en hoe je zo'n melding opvolgt.
kind: concept
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, Beveiliging, Detectie]
tags: [honeypot, canary, canarytoken, detectie, laterale-beweging, lokmiddel, alarm, opencanary, incident]
wp: [B1-K2-W2, B1-K3-W1]
status: general
source: OpenCanary | https://github.com/thinkst/opencanary | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een indringer opmerken die al binnen is en het netwerk verkent, zonder dure detectiesystemen.

## Het idee

Een **honeypot** is een apparaat of dienst die er echt uitziet, maar die niemand nodig heeft. Wie er verbinding mee maakt, doet dus iets ongewoons. Daardoor zijn er zeer weinig valse meldingen.

## Soorten

| Soort | Voorbeeld |
| --- | --- |
| Lokapparaat | Een "fileserver" of "NAS" met SMB, SSH of een beheerpagina, die bij elke inlogpoging alarm slaat |
| Lokbestand (canarytoken) | Een document "wachtwoorden.xlsx" dat bij openen een melding stuurt |
| Lokaccount | Een gebruikersaccount dat nooit wordt gebruikt; elke aanmeldpoging is verdacht |
| Lok-DNS-naam | Een interne naam die niemand opvraagt |

## Inrichten (lokapparaat)

1. Plaats het in een segment waar aanvallers waarschijnlijk komen (werkplekken, servers).
2. Geef het een geloofwaardige naam en diensten die passen bij de omgeving.
3. Stuur meldingen naar het monitoringsysteem of de SIEM.
4. Leg vast wie de melding ontvangt en wat de eerste stappen zijn.

Open-sourcevoorbeelden zijn OpenCanary; er zijn ook commerciële diensten.

## Let op

- Een honeypot mag zelf geen zwakke plek worden: geen echte gegevens, geen route naar andere systemen.
- Informeer het eigen beheerteam, zodat scans door beheer niet onterecht alarm geven (of sluit hun scanner uit).

## Controle achteraf

- Maak bij wijze van test verbinding met de honeypot en controleer dat de melding binnen enkele minuten binnenkomt.
---
id: mac-filtering-geen-beveiliging
title: MAC-adresfiltering: waarom het weinig beveiligt en wat beter werkt
category: netwerken
subcategory: Netwerkbeveiliging
description: Legt uit waarom het toestaan van apparaten op basis van MAC-adres eenvoudig te omzeilen is, wat de nadelen zijn bij moderne apparaten met willekeurige MAC-adressen en welke maatregelen echte toegangscontrole geven.
kind: concept
platform: Platformonafhankelijk
difficulty: beginner
tech: [Netwerken, Beveiliging, Wi-Fi, Switching]
tags: [mac-filtering, mac-spoofing, random-mac, 802-1x, mab, toegangscontrole, port-security, wifi, mythe]
wp: [B1-K2-W2, B1-K3-W1]
status: general
source: IEEE 802.1X | https://standards.ieee.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een realistische inschatting geven van MAC-filtering als beveiligingsmaatregel.

## Waarom het niet goed beschermt

- MAC-adressen gaan onversleuteld over het netwerk en zijn eenvoudig te zien.
- Een aanvaller kan het MAC-adres van een toegestaan apparaat overnemen (MAC-spoofing), met één instelling in het besturingssysteem.
- Bij wifi zijn MAC-adressen van verbonden apparaten zelfs zichtbaar voor iedereen in de buurt.

## Praktische nadelen

- Telefoons en laptops gebruiken steeds vaker een **willekeurig MAC-adres** per netwerk, of wisselen het periodiek. De lijst moet dan steeds worden bijgewerkt.
- Het bijhouden van lijsten kost veel tijd en leidt tot fouten.

## Wanneer het wel nut heeft

- Als aanvulling (MAC Authentication Bypass, MAB) voor apparaten die geen 802.1X kunnen, zoals printers, **gecombineerd** met een beperkt VLAN en firewallregels.
- Om onbedoeld aansluiten van apparaten te ontmoedigen, niet om een aanvaller tegen te houden.

## Betere maatregelen

| Maatregel | Bescherming |
| --- | --- |
| 802.1X met certificaten | Echte identiteit per apparaat of gebruiker |
| WPA3/WPA2-Enterprise | Versleuteling en eigen inlog op wifi |
| Segmentatie en firewallregels | Beperkt de schade als iemand toch binnenkomt |
| Ongebruikte switchpoorten uitschakelen | Minder plekken om aan te sluiten |

## Controle achteraf

- Kun je uitleggen waarom MAB altijd met een beperkt VLAN moet worden gecombineerd?
---
id: rogue-access-point-opsporen
title: Een rogue access point opsporen en verwijderen
category: netwerken
subcategory: Draadloze beveiliging
description: Legt uit wat een rogue en een evil-twin access point is, hoe je ze opspoort met de wifi-controller, scans en de switch, en welke maatregelen voorkomen dat iemand een eigen access point op het bedrijfsnetwerk aansluit.
kind: troubleshooting
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Netwerken, Wi-Fi, Beveiliging]
tags: [rogue-ap, evil-twin, wips, wifi-scan, switchpoort, 802-1x, onbevoegd-access-point, beveiliging, detectie]
wp: [B1-K2-W1, B1-K3-W1]
status: general
source: Wi-Fi Alliance | https://www.wi-fi.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Onbevoegde access points vinden die een achterdeur naar het netwerk vormen of gebruikers misleiden.

## Soorten

| Soort | Risico |
| --- | --- |
| **Rogue AP** | Iemand sluit een eigen access point of router aan op het bedrijfsnetwerk, vaak met zwakke of geen beveiliging |
| **Evil twin** | Een aanvaller zendt dezelfde netwerknaam uit om gebruikers en wachtwoorden te vangen |
| **Buur-AP** | Een access point van een buurbedrijf: onschuldig, wel storing |

## Opsporen

1. **Controller of WIPS:** veel zakelijke wifi-systemen melden onbekende access points en kunnen aangeven of ze ook op het bekabelde netwerk zijn aangesloten.
2. **Wifi-scan:** loop rond met een scanner en noteer onbekende netwerken met een sterk signaal binnen het gebouw.
3. **Bekabelde kant:** zoek naar onbekende MAC-adressen van bekende fabrikanten van consumentenrouters in de MAC-adrestabel, of naar meerdere MAC-adressen op een werkplekpoort.
4. **Lokaliseren:** volg de signaalsterkte (signaal sterker = dichterbij) of traceer het MAC-adres naar de switchpoort.

## Verwijderen

- Zet de switchpoort uit en verwijder het apparaat, in overleg met de leidinggevende.
- Leg vast wie het apparaat aansloot en waarom; vaak is het een gebruiker die slechte dekking wilde oplossen.

## Voorkomen

- 802.1X of MAB met een beperkt VLAN op werkplekpoorten.
- Een beleid dat eigen netwerkapparatuur verbiedt, en voldoende wifi-dekking zodat de behoefte verdwijnt.
- Gebruikers leren alleen het juiste netwerk te gebruiken en certificaatwaarschuwingen niet weg te klikken.

## Controle achteraf

- De controller meldt geen onbekende access points meer die op het bekabelde netwerk zijn aangesloten.
---
id: vlan-hopping-switch-spoofing-double-tagging
title: VLAN hopping: switch spoofing en double tagging voorkomen
category: netwerken
subcategory: Switchbeveiliging
description: Legt de twee klassieke manieren uit waarop een aanvaller verkeer in een ander VLAN krijgt (via DTP onderhandelen over een trunk en via dubbele VLAN-tags) en welke instellingen beide aanvallen voorkomen.
kind: concept
platform: Cisco IOS en andere switches
difficulty: gemiddeld
tech: [Netwerken, VLAN, Switching, Beveiliging]
tags: [vlan-hopping, switch-spoofing, double-tagging, dtp, native-vlan, switchport-nonegotiate, trunk, cisco, beveiliging]
wp: [B1-K2-W2, B1-K3-W1]
status: general
source: IEEE 802.1Q | https://standards.ieee.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Switchpoorten zo instellen dat een apparaat niet ongemerkt in andere VLAN's kan komen.

## Aanval 1: switch spoofing

Op poorten waar DTP (Dynamic Trunking Protocol) actief is, kan een apparaat zich voordoen als switch en een **trunk** afspreken. Dan krijgt het toegang tot alle VLAN's op die trunk.

**Voorkomen:**

```text
interface range GigabitEthernet1/0/1 - 46
 switchport mode access
 switchport nonegotiate
```

Zet ook op echte trunks DTP uit:

```text
interface GigabitEthernet1/0/48
 switchport mode trunk
 switchport nonegotiate
```

## Aanval 2: double tagging

Een aanvaller in het **native VLAN** stuurt een frame met twee tags. De eerste switch haalt de buitenste tag weg (want native VLAN gaat ongetagd over de trunk) en stuurt het frame door. De volgende switch ziet de binnenste tag en zet het frame in het doel-VLAN. Het werkt maar in één richting, maar is genoeg om bijvoorbeeld een aanval te versturen.

**Voorkomen:**

- Gebruik als native VLAN een **ongebruikt** VLAN dat op geen enkele access-poort staat.
- Of tag het native VLAN ook:

```text
vlan dot1q tag native
```

## Algemene maatregelen

- Ongebruikte poorten uitschakelen en in een ongebruikt VLAN zetten.
- Op trunks alleen de benodigde VLAN's toestaan (`switchport trunk allowed vlan`).

## Controle achteraf

```text
show interfaces trunk
show interfaces GigabitEthernet1/0/5 switchport
```

- Access-poorten tonen `Negotiation of Trunking: Off`, en het native VLAN op trunks is ongebruikt.
---
id: mac-flooding-cam-overflow-port-security
title: MAC flooding: de MAC-adrestabel laten overlopen en hoe port security helpt
category: netwerken
subcategory: Switchbeveiliging
description: Legt uit hoe een aanvaller met duizenden nep-MAC-adressen de MAC-adrestabel van een switch vult, waardoor die verkeer naar alle poorten stuurt, en hoe port security en andere maatregelen dat voorkomen.
kind: concept
platform: Cisco IOS en andere switches
difficulty: gemiddeld
tech: [Netwerken, Switching, Beveiliging]
tags: [mac-flooding, cam-overflow, port-security, maximum-mac, violation-restrict, afluisteren, macof, switchbeveiliging, cisco]
wp: [B1-K2-W2, B1-K3-W1]
status: general
source: IEEE 802.1Q | https://standards.ieee.org/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Begrijpen waarom een switch in sommige gevallen al het verkeer naar iedereen stuurt, en hoe je dat tegengaat.

## De aanval

1. De MAC-adrestabel van een switch heeft een maximale grootte.
2. Een aanvaller stuurt in korte tijd frames met duizenden verschillende, verzonnen bron-MAC-adressen.
3. De tabel raakt vol, en echte adressen verdwijnen eruit of worden niet meer geleerd.
4. De switch kent de doeladressen niet meer en stuurt frames naar **alle** poorten in het VLAN (flooding).
5. De aanvaller kan nu verkeer van anderen meelezen.

## Port security

Beperk het aantal MAC-adressen per poort:

```text
interface GigabitEthernet1/0/10
 switchport mode access
 switchport port-security
 switchport port-security maximum 2
 switchport port-security violation restrict
 switchport port-security mac-address sticky
```

| Violation-modus | Gedrag |
| --- | --- |
| shutdown (standaard) | Poort gaat in err-disabled |
| restrict | Extra adressen worden geweigerd en gelogd |
| protect | Extra adressen worden geweigerd zonder melding |

Een maximum van 2 of 3 past bij een werkplek met een IP-telefoon en een pc.

## Andere maatregelen

- 802.1X: alleen geauthenticeerde apparaten op de poort.
- Monitoring op ongewoon veel nieuwe MAC-adressen.
- Versleutelde protocollen, zodat meelezen weinig oplevert.

## Controle achteraf

```text
show port-security
show port-security interface GigabitEthernet1/0/10
```

- Poorten met werkplekken hebben port security aan, en het aantal overtredingen is bekend en verklaard.
---
id: dns-tunneling-herkennen
title: DNS-tunneling herkennen: gegevens verstopt in DNS-verkeer
category: netwerken
subcategory: Netwerkbeveiliging
description: Legt uit hoe malware en aanvallers DNS-vragen en -antwoorden gebruiken om gegevens het netwerk uit te smokkelen of opdrachten te ontvangen, welke kenmerken daarop wijzen en welke maatregelen helpen.
kind: concept
platform: Platformonafhankelijk
difficulty: gevorderd
tech: [Netwerken, DNS, Beveiliging, Detectie]
tags: [dns-tunneling, exfiltratie, command-and-control, txt-records, lange-subdomeinen, entropie, dns-logging, egress-filtering, detectie]
wp: [B1-K2-W1, B1-K3-W1]
status: general
source: IETF RFC 1035 | https://datatracker.ietf.org/doc/html/rfc1035 | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Verdacht DNS-verkeer kunnen herkennen in logs.

## Hoe het werkt

DNS mag bijna overal naar buiten, ook als ander verkeer is geblokkeerd. Een aanvaller registreert een domein en beheert de nameserver daarvan. Malware stuurt dan vragen zoals:

```text
aGVsbG8gd2VyZWxk.x7.aanvaller-domein.example
```

Het eerste deel bevat gecodeerde gegevens. De nameserver van de aanvaller ontvangt ze, en kan in het antwoord (bijvoorbeeld een TXT-record) opdrachten terugsturen.

## Kenmerken

| Kenmerk | Normaal | Verdacht |
| --- | --- | --- |
| Lengte subdomein | Kort, leesbaar | Lang, willekeurige tekens |
| Aantal unieke subdomeinen per domein | Weinig | Zeer veel |
| Recordtypen | Vooral A, AAAA | Veel TXT, NULL of ongebruikelijke typen |
| Volume per client | Gelijkmatig | Een client met duizenden vragen naar één domein |
| Domein | Bekende diensten | Recent geregistreerd, onbekend |

Let op: sommige legitieme diensten (antivirus, CDN's) gebruiken ook lange, willekeurige namen. Maak een lijst met bekende uitzonderingen.

## Maatregelen

1. **Alleen interne DNS-servers** mogen naar buiten (egress filtering op poort 53, en ook DNS over HTTPS beperken).
2. **Log alle DNS-vragen** op de interne resolvers en analyseer ze (SIEM, Zeek).
3. Gebruik een **beschermende DNS-dienst** die bekende kwaadaardige en nieuwe domeinen blokkeert.

## Controle achteraf

- Maak uit de DNS-logs een top 10 van domeinen met de meeste unieke subdomeinen en verklaar elk ervan.
