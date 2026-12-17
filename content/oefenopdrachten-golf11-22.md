---
id: oefenopdracht-wireshark-tcp-handshake-afbouw
title: Oefenopdracht: De TCP-driewegshandshake en verbindingsafbouw herkennen in Wireshark
category: oefenopdrachten
subcategory: netwerken
description: Een verbinding wordt opgevangen en de handshake, volgnummers en afbouw worden benoemd.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Wireshark, TCP]
tags: [oefenopdracht, oefening, wireshark, tcp, handshake, syn, fin]
labs: [Pc met Wireshark en een webserver in het lab of een eigen testpagina]
wp: [B1-K1-W2]
status: general
source: Wireshark | https://www.wireshark.org/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je vangt één TCP-verbinding op en laat zien hoe die wordt opgebouwd en afgesloten. Je leert de vlaggen en volgnummers lezen.

## De opdracht

1. Start Wireshark op de netwerkkaart die verkeer naar de server stuurt en begin met opnemen.
2. Open in de browser één pagina van de testserver. Stop daarna de opname.
3. Pas dit weergavefilter toe en kies een stroom om te volgen:

```text
tcp.flags.syn == 1
```

4. Rechtsklik op het eerste pakket en kies Conversation Filter, TCP. Je ziet nu alleen die ene verbinding.
5. Zoek de drie pakketten van de handshake en vul een tabel in:

| Pakket | Vlaggen | Richting | Relatief volgnummer | Bevestigingsnummer |
|--------|---------|----------|---------------------|--------------------|
| 1 | SYN | client naar server | | |
| 2 | SYN, ACK | server naar client | | |
| 3 | ACK | client naar server | | |

6. Controleer onder Edit, Preferences, Protocols, TCP of relatieve volgnummers aanstaan. Noteer het verschil met de echte waarde in het detailvenster.
7. Zoek de afbouw met `tcp.flags.fin == 1 || tcp.flags.reset == 1` en beschrijf of de verbinding netjes (FIN) of abrupt (RST) is gesloten.

## Beoordelingscriteria

- De drie handshakepakketten zijn juist benoemd met vlaggen en richting.
- Je legt uit dat het bevestigingsnummer in pakket 2 het volgnummer van pakket 1 plus één is.
- Je noemt het verschil tussen FIN en RST.
- Je vermeldt de venstergrootte (Window) uit het SYN-pakket.

## Controle achteraf

Open de tab Statistics, Conversations en controleer dat de verbinding daar met hetzelfde aantal pakketten verschijnt als in je gefilterde weergave.
---
id: oefenopdracht-wireshark-dhcp-dora
title: Oefenopdracht: Het DHCP-DORA-proces vastleggen en analyseren in Wireshark
category: oefenopdrachten
subcategory: netwerken
description: De vier DHCP-berichten worden opgevangen en de aangeboden opties uitgelezen.
kind: template
platform: Windows
difficulty: gemiddeld
tech: [Wireshark, DHCP, ipconfig]
tags: [oefenopdracht, oefening, wireshark, dhcp, dora, lease]
labs: [Windows-pc met Wireshark in een netwerk met DHCP-server]
wp: [B1-K1-W2]
status: general
source: Wireshark | https://www.wireshark.org/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je legt de vier berichten van DHCP vast (Discover, Offer, Request, Acknowledge) en leest af welke instellingen de server meegeeft.

## De opdracht

1. Start Wireshark op de bedrade netwerkkaart met dit opnamefilter: `port 67 or port 68`.
2. Open een opdrachtprompt als beheerder en laat het adres los en opnieuw ophalen:

```text
ipconfig /release
ipconfig /renew
```

3. Stop de opname en pas het weergavefilter `dhcp` toe.
4. Vul per bericht de tabel in:

| Bericht | Bron-IP | Doel-IP | Verzonden door |
|---------|---------|---------|----------------|
| Discover | | | |
| Offer | | | |
| Request | | | |
| Acknowledge | | | |

5. Open het Acknowledge-pakket, klap Dynamic Host Configuration Protocol uit en noteer deze opties:

| Optie | Betekenis | Waarde |
|-------|-----------|--------|
| 1 | Subnetmasker | |
| 3 | Router (standaardgateway) | |
| 6 | DNS-server | |
| 51 | Leaseduur | |
| 54 | DHCP-server-ID | |

6. Vergelijk de waarden met de uitvoer van `ipconfig /all`.

## Beoordelingscriteria

- Alle vier de berichten zijn gevonden en in de juiste volgorde gezet.
- Je legt uit waarom Discover van 0.0.0.0 naar 255.255.255.255 gaat.
- De opties komen overeen met `ipconfig /all`.
- Je rekent de leaseduur om naar uren of dagen.

## Controle achteraf

Controleer dat je pc het adres uit de Offer heeft behouden en dat de leasegegevens in `ipconfig /all` kloppen met het Acknowledge-pakket.
---
id: oefenopdracht-wireshark-weergavefilters
title: Oefenopdracht: Weergavefilters opbouwen in Wireshark om verkeer van één host en protocol te isoleren
category: oefenopdrachten
subcategory: netwerken
description: Filters op adres, poort en protocol worden gecombineerd om een grote opname te verkleinen.
kind: template
platform: Platformonafhankelijk
difficulty: gemiddeld
tech: [Wireshark]
tags: [oefenopdracht, oefening, wireshark, weergavefilter, ip, poort]
labs: [Een opname van minstens enkele minuten normaal verkeer, Wireshark]
wp: [B1-K1-W2]
status: general
source: Wireshark | https://www.wireshark.org/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je brengt een grote opname in stappen terug tot alleen het verkeer van één host en één protocol. Je oefent met operatoren en filtersyntaxis.

## De opdracht

1. Open een opname en noteer het totale aantal pakketten onderin het scherm.
2. Pas de filters hieronder één voor één toe en noteer na elk filter het aantal getoonde pakketten:

```text
ip.addr == 192.168.1.20
ip.addr == 192.168.1.20 && tcp.port == 443
ip.src == 192.168.1.20 && dns
ip.addr == 192.168.1.0/24 && !(arp || dns)
tcp.port == 80 || tcp.port == 443
```

3. Vervang 192.168.1.20 door een adres dat echt in jouw opname voorkomt. Een filter dat rood kleurt is ongeldig, een groen filter is geldig.
4. Bouw zelf drie filters:
   - alleen DNS-verkeer van één host;
   - alle TCP-verkeer behalve poort 443;
   - verkeer tussen twee opgegeven hosts.
5. Sla een van de filters op via de knop Bladwijzer naast de filterbalk.

| Operator | Betekenis |
|----------|-----------|
| `==` | gelijk aan |
| `&&` of `and` | beide voorwaarden |
| `\|\|` of `or` | een van beide |
| `!` of `not` | ontkenning |

## Beoordelingscriteria

- Alle filters zijn geldig en leveren een logisch aantal pakketten.
- Je legt het verschil uit tussen `ip.addr` en `ip.src`.
- Je legt uit waarom `!ip.addr == x` fout kan gaan en `!(ip.addr == x)` veilig is.
- Een weergavefilter verbergt pakketten, een opnamefilter gooit ze weg. Je legt dit verschil uit.

## Controle achteraf

Wis het filter en controleer dat het totale aantal pakketten weer gelijk is aan het aantal uit stap 1.
---
id: oefenopdracht-packet-tracer-simulatiemodus
title: Oefenopdracht: Een pakket volgen in de simulatiemodus van Packet Tracer
category: oefenopdrachten
subcategory: netwerken
description: Een ping wordt stap voor stap gevolgd en per apparaat wordt de verwerking beschreven.
kind: template
platform: Cisco Packet Tracer
difficulty: beginner
tech: [Cisco Packet Tracer, ICMP]
tags: [oefenopdracht, oefening, packet-tracer, simulatie, osi, ping]
labs: [Packet Tracer met twee pc's, een switch en een router in twee netwerken]
wp: [B1-K1-W1]
status: general
source: Cisco | https://www.netacad.com/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je volgt één ICMP-pakket door het netwerk en beschrijft per apparaat welke OSI-lagen en headers worden gebruikt.

## De opdracht

1. Bouw pc1 (192.168.10.10/24), een switch, een router en pc2 (192.168.20.10/24). Geef de router op elke kant een adres uit het eigen netwerk als gateway.
2. Schakel rechtsonder om naar Simulation. Open Edit Filters en laat alleen ICMP en ARP aan staan.
3. Kies Add Simple PDU (het envelopje) en klik eerst op pc1, dan op pc2.
4. Druk herhaaldelijk op Capture / Forward. Open bij elk apparaat het pakket in de Event List en bekijk de tabbladen OSI Model, Inbound PDU Details en Outbound PDU Details.
5. Vul de tabel in:

| Apparaat | Hoogste OSI-laag | Gelezen adres | Actie |
|----------|------------------|---------------|-------|
| pc1 | | | |
| Switch | | | |
| Router | | | |
| pc2 | | | |

6. Beschrijf waarom het eerste pakket een ARP-verzoek is en niet de ping zelf.
7. Noteer hoe de bron- en doel-MAC in de Ethernet-header veranderen na de router, terwijl de IP-adressen gelijk blijven.

## Beoordelingscriteria

- Per apparaat is de juiste laag genoemd: switch laag 2, router laag 3.
- Je laat zien dat de MAC-adressen per segment wisselen en de IP-adressen niet.
- Je noemt het ARP-verkeer als voorbereiding op de ping.
- Je legt uit wat een mislukte ping in de Event List laat zien als de gateway ontbreekt.

## Controle achteraf

Zet de modus terug naar Realtime en voer in de opdrachtprompt van pc1 `ping 192.168.20.10` uit. Alle pakketten moeten antwoord krijgen.
---
id: oefenopdracht-pathping-mtr-pakketverlies
title: Oefenopdracht: Pakketverlies op een traject lokaliseren met pathping en mtr
category: oefenopdrachten
subcategory: netwerken
description: Verlies en vertraging worden per hop gemeten en echt verlies wordt onderscheiden van ICMP-beperking.
kind: template
platform: Windows en Linux
difficulty: gevorderd
tech: [pathping, mtr, ICMP]
tags: [oefenopdracht, oefening, pathping, mtr, pakketverlies, traceroute]
labs: [Windows-pc, Linux-systeem met mtr, Een bereikbaar doeladres]
wp: [B1-K1-W3]
status: general
source: Microsoft | https://www.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je meet het verlies per hop en leert beoordelen of een hop echt pakketten verliest of alleen zijn eigen ICMP-antwoorden beperkt.

## De opdracht

1. Voer op Windows een meting uit zonder naamresolutie:

```text
pathping -n -q 50 <doeladres>
```

2. Wacht tot de berekening (Computing statistics) klaar is. Dat duurt enkele minuten.
3. Voer op Linux een rapport uit met honderd pakketten per hop:

```bash
mtr -n -r -c 100 <doeladres>
```

4. Zet de resultaten in een tabel:

| Hop | Adres | Verlies % | Gemiddelde ms |
|-----|-------|-----------|---------------|
| 1 | | | |
| 2 | | | |

5. Bepaal per hop met verlies of het verlies ook op de latere hops zichtbaar is.

| Patroon | Conclusie |
|---------|-----------|
| Verlies op één hop, daarna 0 % | De router beperkt ICMP-antwoorden, geen echt verlies |
| Verlies vanaf een hop tot het einde | Echt verlies vanaf die hop of de verbinding erna |

6. Herhaal de meting op een ander tijdstip en vergelijk.

## Beoordelingscriteria

- Je baseert je conclusie op het verlies op het eindpunt, niet op een tussenhop.
- Je legt uit waarom tussenliggende routers ICMP kunnen afknijpen.
- Je noemt een piek in vertraging die op alle volgende hops terugkomt als teken van een echte knelpunt.
- Je herhaalt de meting minstens één keer.

## Controle achteraf

Vergelijk beide metingen. Een echt probleem komt in beide metingen op dezelfde plek terug.
---
id: oefenopdracht-wake-on-lan-instellen
title: Oefenopdracht: Wake-on-LAN instellen en een pc op afstand opstarten
category: oefenopdrachten
subcategory: netwerken
description: Wake-on-LAN wordt in BIOS en netwerkkaart ingeschakeld en getest met een magic packet.
kind: template
platform: Windows en Linux
difficulty: gemiddeld
tech: [Wake-on-LAN, BIOS, ethtool]
tags: [oefenopdracht, oefening, wake-on-lan, magic-packet, bios, ethtool]
labs: [Pc met bedrade netwerkkaart en WoL-ondersteuning, Tweede systeem in hetzelfde netwerk]
wp: [B1-K1-W2]
status: general
source: Microsoft | https://www.microsoft.com/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je zet een pc op afstand aan met een magic packet. Je stelt BIOS en netwerkkaart goed in.

## De opdracht

1. Noteer het MAC-adres van de bedrade kaart van de doel-pc met `ipconfig /all` (Windows) of `ip link` (Linux).
2. Zoek in het BIOS of UEFI de optie voor Wake on LAN (de naam verschilt per fabrikant) en schakel die in.
3. Windows: open Apparaatbeheer, dubbelklik op de netwerkkaart en ga naar het tabblad Energiebeheer. Vink Dit apparaat kan de computer uit slaapstand halen en Alleen een magic packet kan de computer uit slaapstand halen aan. Schakel indien nodig ook Snel opstarten uit.
4. Linux: controleer en zet WoL aan:

```bash
sudo ethtool eth0 | grep Wake-on
sudo ethtool -s eth0 wol g
```

   Staat er `Wake-on: g`, dan is het magic packet ingeschakeld. Deze instelling blijft niet altijd na een herstart bewaard.
5. Sluit de doel-pc af.
6. Stuur vanaf het tweede systeem in hetzelfde netwerk een magic packet, bijvoorbeeld met het programma wakeonlan:

```bash
wakeonlan AA:BB:CC:DD:EE:FF
```

7. Noteer of de pc opstart en na hoeveel seconden.

## Beoordelingscriteria

- Je hebt BIOS, besturingssysteem en MAC-adres alle drie juist ingesteld.
- Je legt uit dat een magic packet het MAC-adres 16 keer bevat, na zes keer FF.
- Je legt uit waarom WoL standaard niet over een router werkt: het pakket is een broadcast.
- Je noemt het risico van WoL: iedereen in het netwerk kan de pc aanzetten.

## Controle achteraf

Start de pc nogmaals op via een magic packet na een volledige afsluiting. Lukt dit niet, controleer dan de kabel, het BIOS en de energie-instelling van de kaart.
---
id: oefenopdracht-cisco-hsrp-failover
title: Oefenopdracht: Een redundante gateway inrichten met HSRP en failover testen
category: oefenopdrachten
subcategory: cisco
description: HSRP wordt op twee routers ingesteld en het doorwerken bij uitval wordt aangetoond.
kind: template
platform: Cisco IOS
difficulty: gevorderd
tech: [Cisco IOS, HSRP]
tags: [oefenopdracht, oefening, cisco, hsrp, redundantie, failover]
labs: [Cisco Packet Tracer met twee routers, een switch en een pc]
wp: [P2-K1-W1]
status: general
source: Cisco | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je geeft twee routers één virtueel gateway-adres en toont aan dat de pc blijft werken als de actieve router uitvalt.

## De opdracht

Netwerk 192.168.10.0/24. R1 krijgt .2, R2 krijgt .3, het virtuele adres is .1. De pc gebruikt .1 als gateway.

1. Configureer R1 als voorkeursrouter:

```text
interface GigabitEthernet0/0
 ip address 192.168.10.2 255.255.255.0
 standby 1 ip 192.168.10.1
 standby 1 priority 110
 standby 1 preempt
 no shutdown
```

2. Configureer R2 met hetzelfde groepsnummer en de standaardprioriteit 100:

```text
interface GigabitEthernet0/0
 ip address 192.168.10.3 255.255.255.0
 standby 1 ip 192.168.10.1
 standby 1 preempt
 no shutdown
```

3. Controleer op beide routers met `show standby brief`. R1 moet Active zijn, R2 Standby.
4. Start op de pc een doorlopende ping naar een adres achter de routers: `ping -t <doeladres>`.
5. Zet de LAN-interface van R1 uit met `shutdown`. Noteer hoeveel pakketten verloren gaan en welke router nu Active is.
6. Zet R1 weer aan en controleer of R1 door preempt weer Active wordt.

## Beoordelingscriteria

- `show standby brief` toont de juiste rollen voor en na de storing.
- De ping werkt na een korte onderbreking verder.
- Je legt uit wat preempt doet en waarom R2 zonder preempt Active blijft.
- Je legt uit dat de pc zijn gateway-instelling niet hoeft te wijzigen.

## Controle achteraf

Controleer dat de pc nog steeds .1 als gateway heeft en dat R1 na herstel weer Active is.
---
id: oefenopdracht-cisco-errdisable-herstel
title: Oefenopdracht: Een poort in err-disabled-status herstellen en automatisch herstel instellen
category: oefenopdrachten
subcategory: cisco
description: De oorzaak van een uitgeschakelde poort wordt gevonden, de poort hersteld en automatisch herstel ingesteld.
kind: template
platform: Cisco IOS
difficulty: gemiddeld
tech: [Cisco IOS, port security]
tags: [oefenopdracht, oefening, cisco, errdisable, port-security, herstel]
labs: [Cisco-switch of Packet Tracer met een pc op poort Fa0/5]
wp: [B1-K3-W1]
status: general
source: Cisco | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Een switchpoort is door een overtreding uitgeschakeld. Je zoekt de oorzaak, herstelt de poort en laat de switch voortaan zelf herstellen.

## De opdracht

1. Zet port security aan op Fa0/5 en veroorzaak een overtreding door een ander apparaat aan te sluiten:

```text
interface FastEthernet0/5
 switchport mode access
 switchport port-security
 switchport port-security maximum 1
 switchport port-security violation shutdown
```

2. Toon de uitgeschakelde poorten en de reden:

```text
show interfaces status err-disabled
show port-security interface FastEthernet0/5
```

3. Verwijder eerst de oorzaak (het onbekende apparaat). Herstel de poort daarna handmatig:

```text
interface FastEthernet0/5
 shutdown
 no shutdown
```

4. Stel automatisch herstel in:

```text
errdisable recovery cause psecure-violation
errdisable recovery interval 300
```

5. Controleer met `show errdisable recovery`. De oorzaak moet op Enabled staan en de interval op 300 seconden.

## Beoordelingscriteria

- Je noemt de reden uit de uitvoer (psecure-violation) voordat je herstelt.
- De poort is pas hersteld nadat de oorzaak is verholpen.
- Je legt uit dat herstel zonder oorzaakverwijdering de poort opnieuw uitschakelt.
- Je legt uit waarom een korte interval op een echte aanval weinig zin heeft.

## Controle achteraf

Sluit het onbekende apparaat opnieuw aan en wacht de interval af. Kijk met `show errdisable recovery` of de timer loopt en of de poort daarna weer aanspringt.
---
id: oefenopdracht-cisco-ospf-router-id-kosten
title: Oefenopdracht: Het OSPF-pad sturen met een vaste router-ID en aangepaste interfacekosten
category: oefenopdrachten
subcategory: cisco
description: Router-ID's worden vastgelegd en interfacekosten aangepast zodat verkeer een ander pad kiest.
kind: template
platform: Cisco IOS
difficulty: gevorderd
tech: [Cisco IOS, OSPF]
tags: [oefenopdracht, oefening, cisco, ospf, router-id, kosten, loopback]
labs: [Cisco Packet Tracer met drie routers in een driehoek, elk met een loopback]
wp: [B1-K1-W2]
status: general
source: Cisco | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Je legt de router-ID van elke router vast met een loopback en stuurt het verkeer via een ander pad door de kosten aan te passen.

## De opdracht

Drie routers R1, R2 en R3 in een driehoek met OSPF-proces 1, gebied 0.

1. Maak op elke router een loopback aan, bijvoorbeeld op R1:

```text
interface Loopback0
 ip address 1.1.1.1 255.255.255.255
router ospf 1
 router-id 1.1.1.1
 network 1.1.1.1 0.0.0.0 area 0
```

   Gebruik 2.2.2.2 voor R2 en 3.3.3.3 voor R3.
2. Herstart het OSPF-proces met `clear ip ospf process` (bevestig met yes) en controleer met `show ip ospf` of de router-ID gewijzigd is.
3. Kijk met `show ip route ospf` op R1 hoe 3.3.3.3 wordt bereikt. Noteer de kosten tussen haakjes.
4. Verhoog de kosten op de directe link R1-R3:

```text
interface GigabitEthernet0/1
 ip ospf cost 100
```

5. Bekijk de route opnieuw. Het verkeer moet nu via R2 lopen.
6. Controleer met `traceroute 3.3.3.3` dat het pad is veranderd en met `show ip ospf interface brief` dat de kosten kloppen.

## Beoordelingscriteria

- Elke router heeft een vaste, unieke router-ID.
- De route naar 3.3.3.3 staat voor en na de wijziging in je notities.
- Je legt uit dat OSPF het pad met de laagste totale kosten kiest.
- Je legt uit waarom kosten aan beide kanten van de link gelijk moeten staan als het verkeer terug hetzelfde pad moet nemen.

## Controle achteraf

Zet de kosten terug naar de standaardwaarde met `no ip ospf cost` en controleer dat de directe link weer wordt gekozen.
---
id: oefenopdracht-cisco-aaa-radius-fallback
title: Oefenopdracht: Beheeraanmelding op een switch via RADIUS met lokale terugval instellen
category: oefenopdrachten
subcategory: cisco
description: AAA met een RADIUS-server wordt ingesteld en de lokale terugval wordt getest bij een onbereikbare server.
kind: template
platform: Cisco IOS
difficulty: gevorderd
tech: [Cisco IOS, AAA, RADIUS]
tags: [oefenopdracht, oefening, cisco, aaa, radius, vty, terugval]
labs: [Cisco-switch met SSH, RADIUS-server in het lab op 10.0.0.50, Beheerpc]
wp: [P2-K2-W1]
status: general
source: Cisco | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---
## Doel

Beheerders loggen in met hun RADIUS-account. Bij een onbereikbare server blijft het lokale noodaccount werken.

## De opdracht

> Waarschuwing: houd tijdens deze opdracht een tweede sessie via de console open. Een foutieve AAA-configuratie kan je buitensluiten.

1. Maak eerst het lokale noodaccount aan:

```text
username noodbeheer privilege 15 secret <wachtwoord>
```

2. Zet AAA aan en definieer de RADIUS-server:

```text
aaa new-model
radius server LAB-RADIUS
 address ipv4 10.0.0.50 auth-port 1812 acct-port 1813
 key <sleutel>
```

3. Maak een inlogmethode met RADIUS eerst en lokaal als terugval, en koppel die aan de VTY-lijnen:

```text
aaa authentication login BEHEER group radius local
line vty 0 4
 login authentication BEHEER
 transport input ssh
```

4. Log via SSH in met een RADIUS-account. Controleer met `show users`.
5. Maak de RADIUS-server onbereikbaar (netwerkkabel eruit of poort blokkeren) en log opnieuw in met noodbeheer. Dit lukt pas na het verstrijken van de timeout.
6. Beantwoord: wat gebeurt er als de server bereikbaar is maar het wachtwoord afwijst?

## Beoordelingscriteria

- Het lokale account bestaat vóór het inschakelen van AAA.
- Beide inlogmethoden zijn getest en genoteerd.
- Je legt uit dat de terugval alleen werkt bij geen antwoord van de server, niet bij een geweigerd wachtwoord.
- Het geheim en het wachtwoord staan niet leesbaar in je verslag.

## Controle achteraf

Controleer met `show running-config | section aaa` dat de methode BEHEER bestaat en aan de VTY-lijnen is gekoppeld.
