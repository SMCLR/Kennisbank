---
id: cisco-ios-pbr-policy-based-routing-route-map
title: Policy-Based Routing (PBR) instellen met een route-map op Cisco IOS
category: cisco
subcategory: Routing
description: Verkeer op basis van bronadres of protocol via een afwijkende next-hop sturen met Policy-Based Routing en een route-map.
kind: procedure
platform: Cisco IOS / IOS XE
difficulty: gevorderd
tech: [Cisco IOS, Routing, PBR, Route-map]
tags: [cisco, ios, pbr, policy-based routing, route-map, ip policy, next-hop, acl, match ip address, set ip next-hop, routing, bronroutering]
wp: [B1-K2-W1, B1-K2-W2]
related: [cisco-routingtabel-show-ip-route-lezen, cisco-routing-diagnosepad, cisco-ios-ip-cef-switching-verificatie-diagnose, cisco-ios-ping-extended-traceroute-source-interface]
status: practice
errorcodes: []
source: Cisco IOS / IOS XE Command Reference | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met Policy-Based Routing (PBR) stuur je inkomend IP-verkeer op een Cisco IOS-router via een gekozen next-hop of uitgaande interface, nog voordat de router de normale routingtabel gebruikt. Dit pas je toe wanneer bepaald bronverkeer, zoals een gast-VLAN of specifieke applicatie, over een aparte internetlijn of firewall moet lopen.

## Werking en onderdelen

PBR wordt altijd toegepast op de **inkomende** interface waar het verkeer de router binnenkomt. Een `route-map` bepaalt met `match`-regels welk verkeer wordt geselecteerd en met `set`-regels waar het verkeer heen gaat. Verkeer dat niet matcht valt automatisch terug op de gewone routingtabel.

| Onderdeel | Functie binnen PBR | Aandachtspunt |
|---|---|---|
| Extended ACL | Selecteert bron, bestemming en optioneel poort of protocol | Een `deny` in de ACL sluit verkeer uit van PBR, niet van routering |
| `match ip address` | Koppelt de ACL aan een `route-map`-regel | Zonder `match` geldt de regel voor al het IP-verkeer |
| `set ip next-hop` | Dwingt de next-hop af vóór de normale routingtabel | Next-hop moet direct bereikbaar zijn via een aangesloten subnet |
| `set ip default next-hop` | Gebruikt de next-hop pas als geen specifieke route bestaat | Handig om intern verkeer normaal te blijven routeren |
| `ip policy route-map` | Activeert de `route-map` op de inkomende interface | Geldt voor transitverkeer, niet voor lokaal gegenereerd routerverkeer |

> [!VERIFIEER]
> Op Catalyst Layer 3-switches vereist hardwarematige PBR vaak een geschikt SDM-template (zoals `routing`) en ondersteunen niet alle modellen elke `set`-optie of `verify-availability` met IP SLA. Controleer de platformdocumentatie van jouw IOS- of IOS XE-versie voordat je PBR uitrolt.

## Configuratie

In dit voorbeeld wordt verkeer uit VLAN 20 (`10.20.0.0/24`) richting internet via ISP2 (`198.51.100.2`) gestuurd, terwijl intern verkeer naar `10.0.0.0/8` normaal via de routingtabel loopt.

```cisco change
configure terminal
!
ip access-list extended ACL-PBR-GASTEN
 deny   ip 10.20.0.0 0.0.0.255 10.0.0.0 0.255.255.255
 permit ip 10.20.0.0 0.0.0.255 any
!
route-map RM-PBR-GASTEN permit 10
 match ip address ACL-PBR-GASTEN
 set ip next-hop 198.51.100.2
!
interface GigabitEthernet0/1.20
 ip policy route-map RM-PBR-GASTEN
!
end
```

Wil je ook verkeer vanaf de router zelf via PBR laten lopen, dan gebruik je in globale configuratiemodus `ip local policy route-map RM-PBR-GASTEN`. Controleer de werking daarna met alleen-lezen commando's.

```cisco safe
show ip policy
show route-map RM-PBR-GASTEN
show access-lists ACL-PBR-GASTEN
```

## Voorbeeld

```text output
R1# show ip policy
Interface      Route map
Gi0/1.20       RM-PBR-GASTEN

R1# show route-map RM-PBR-GASTEN
route-map RM-PBR-GASTEN, permit, sequence 10
  Match clauses:
    ip address (access-lists): ACL-PBR-GASTEN
  Set clauses:
    ip next-hop 198.51.100.2
  Policy routing matches: 1482 packets, 214890 bytes
```

## Veelvoorkomende fouten

- **PBR op de uitgaande interface zetten**: `ip policy route-map` werkt alleen op inkomend verkeer op de ontvangende interface.
- **Intern verkeer vergeten uit te sluiten**: zonder `deny` voor interne RFC1918-subnetten in de ACL worden ook interne pings naar de alternatieve ISP gestuurd.
- **Next-hop uitvallen zonder controle**: als de next-hop zelf niet direct down gaat op laag 1/2 (bijvoorbeeld achter een switch), blijft PBR pakketten zwartgaten tenzij je `set ip next-hop verify-availability` met een IP SLA-track gebruikt.
- **Testen vanaf de router zelf**: een standaard `ping` vanaf de router raakt `ip policy route-map` niet; test vanaf een client in het juiste subnet of met `ip local policy`.

## Controle achteraf

- Controleer met `show route-map` of de teller `Policy routing matches` oploopt tijdens een test vanaf een client.
- Voer een `traceroute` uit vanaf een host in het bron-VLAN en verifieer dat de eerste externe hop `198.51.100.2` is.
- Test of verkeer naar interne netwerken nog steeds de reguliere routingtabel volgt.
- Sla de werkende configuratie op met `copy running-config startup-config`.

**Rollback:** verwijder bij problemen eerst `no ip policy route-map RM-PBR-GASTEN` van de inkomende interface; het verkeer volgt dan direct weer de routingtabel. Herstel daarna de vorige route-map en ACL volgens changebeheer.
---
id: cisco-ios-ip-cef-switching-verificatie-diagnose
title: Cisco Express Forwarding (CEF) controleren en problemen opsporen
category: cisco
subcategory: Routing
description: De werking van CEF, de FIB-tabel en de adjacency-tabel op Cisco IOS en IOS XE verifiëren en switchingfouten opsporen.
kind: concept
platform: Cisco IOS / IOS XE
difficulty: gevorderd
tech: [Cisco IOS, CEF, Routing, Switching, Troubleshooting]
tags: [cisco, ios, cef, ip cef, fib, adjacency, switching, process switching, fast switching, show ip cef, punt, hardware forwarding]
wp: [B1-K2-W1, B1-K2-W2]
related: [cisco-routingtabel-show-ip-route-lezen, cisco-routing-diagnosepad, cisco-ios-pbr-policy-based-routing-route-map, cisco-ios-iosxe-nxos-verschillen]
status: practice
errorcodes: []
source: Cisco IOS / IOS XE Command Reference | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Cisco Express Forwarding (CEF) is het standaard doorstuurmechanisme op Cisco IOS en IOS XE. Door de FIB-tabel en adjacency-tabel goed te lezen, herken je snel of een router verkeer efficiënt in de data plane doorstuurt of onnodig naar de CPU (process switching) stuurt.

## Werking en tabellen van CEF

Bij normaal routeren bouwt de control plane eerst de routingtabel (RIB) en de ARP-tabel op. CEF zet deze gegevens vooraf om in twee geoptimaliseerde data-plane-tabellen, zodat pakketten zonder vertraging kunnen worden doorgestuurd.

| Tabel of mechanisme | Broninformatie | Taak tijdens doorsturen |
|---|---|---|
| RIB (`show ip route`) | OSPF, BGP, EIGRP, static, connected | Kiest de beste route in de control plane |
| FIB (`show ip cef`) | Kopie van de beste routes uit de RIB | Bepaalt direct het uitgaande pad per doel-IP |
| Adjacency-tabel (`show adjacency`) | ARP-tabel en laag-2 headers | Levert direct de juiste Ethernet- of tunnelheader |
| Punt naar CPU | Onbekende ARP, TTL verlopen, opties, beheerverkeer | Stuurt uitzonderingen naar de CPU voor afhandeling |

Naast normale next-hops kent de FIB speciale entries zoals `receive` (eigen IP-adressen van de router), `drop` (bijvoorbeeld `Null0`), `glean` (aangesloten subnet waarvan het ARP-adres nog opgevraagd moet worden) en `punt` (verkeer dat de CPU moet verwerken).

> [!VERIFIEER]
> Op Cisco IOS XE is CEF architecturaal onderdeel van de data plane en staat dit standaard altijd aan; het commando `no ip cef` wordt op veel IOS XE-platformen geweigerd of niet ondersteund. Op klassieke Cisco IOS-routers kan `ip cef` per platform verschillen voor IPv4 en IPv6 (`ipv6 cef`).

## Belangrijke verificatiecommando's

Gebruik onderstaande veilige commando's om de status van CEF, een specifieke route en eventuele uitzonderingen te bekijken.

```cisco safe
show ip cef summary
show ip cef 10.20.30.0/24 detail
show adjacency summary
show adjacency detail
show ip cef exact-route 10.10.1.5 10.20.30.10
show cef not-cef-switched
```

Staat CEF op een oudere klassieke IOS-router uit, dan schakel je dit globaal in. Schakel CEF in productie **niet** uit om te testen, omdat dit direct tot hoge CPU-belasting en pakketverlies leidt.

```cisco change
configure terminal
 ip cef
end
```

```cisco danger
configure terminal
 ! Alleen in een geïsoleerd lab, nooit in productie
 no ip cef
end
```

## Voorbeeld

```text output
R1# show ip cef 10.20.30.0/24 detail
10.20.30.0/24, epoch 0, flags [rib defined all labels]
  nexthop 172.16.12.2 GigabitEthernet0/0

R1# show adjacency summary
Adjacency Table has 4 adjacencies
  Table incomplete adjacency count: 0
  Interface              Adjacency count
  GigabitEthernet0/0     2
  GigabitEthernet0/1     2

R1# show ip cef exact-route 10.10.1.5 10.20.30.10
10.10.1.5 -> 10.20.30.10 => IP adj out of GigabitEthernet0/0, addr 172.16.12.2
```

## Veelvoorkomende fouten

- **Alleen `show ip route` bekijken**: een route kan in de RIB staan terwijl de adjacency incompleet is (`incomplete` of `glean`), waardoor verkeer toch faalt.
- **Load balancing verkeerd inschatten**: CEF verdeelt bij gelijke kosten standaard per bron/bestemming-hash (`per-destination`), waardoor een enkele ping-stroom steeds hetzelfde pad volgt; controleer het gekozen pad met `show ip cef exact-route`.
- **Hoge CPU door punt-verkeer negeren**: stijgende tellers bij `show cef not-cef-switched` wijzen vaak op fragmentatie, IP-opties, ontbrekende ARP-entries of een misgeconfigureerde feature.
- **`no ip cef` gebruiken tijdens troubleshooting**: hierdoor schakelt de router terug naar langzamere switching en raakt een druk netwerk direct overbelast.

## Controle achteraf

- Controleer met `show ip cef summary` dat CEF actief is en het aantal prefixes overeenkomt met de routingtabel.
- Verifieer met `show adjacency summary` dat het aantal `incomplete` adjacencies gelijk is aan `0`.
- Controleer bij ECMP (meerdere gelijke paden) met `show ip cef exact-route` welk pad een specifieke verkeersstroom neemt.
---
id: cisco-ios-debug-veilig-gebruiken-undebug-all
title: Cisco IOS debug veilig gebruiken en direct stoppen met undebug all
category: cisco
subcategory: Troubleshooting
description: Real-time debug-uitvoer op Cisco IOS gericht inzetten zonder de CPU of console te overbelasten en direct stoppen met undebug all.
kind: procedure
platform: Cisco IOS / IOS XE
difficulty: gemiddeld
tech: [Cisco IOS, Troubleshooting, Logging, CLI]
tags: [cisco, ios, debug, undebug all, u all, logging buffered, terminal monitor, conditional debug, cpu, troubleshooting, console, timestamps]
wp: [B1-K2-W2]
related: [cisco-show-commandos-spiekbrief, cisco-routing-diagnosepad, cisco-ios-ping-extended-traceroute-source-interface, cisco-ios-ip-cef-switching-verificatie-diagnose]
status: practice
errorcodes: []
source: Cisco IOS / IOS XE Command Reference | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Met `debug` bekijk je live protocolberichten en gebeurtenissen op een Cisco IOS-apparaat. Omdat debug-uitvoer door de CPU wordt verwerkt, leer je met deze procedure hoe je veilig voorbereidt, gericht filtert en elke debug direct uitschakelt met `undebug all`.

## Risico's en logbestemmingen

Een ongefilterde `debug` op een drukke router kan de CPU naar 100 procent duwen en de seriële console blokkeren. Kies daarom eerst de juiste logbestemming en controleer altijd vooraf de huidige CPU-belasting.

| Logbestemming | Commando | Impact op CPU | Advies bij debuggen |
|---|---|---|---|
| Consolepoort | `logging console` | Hoog (blokkeert CLI bij veel output) | Uitschakelen met `no logging console` tijdens debug |
| Geheugenbuffer | `logging buffered` | Laag | Voorkeursmethode, achteraf uitlezen met `show logging` |
| SSH/Telnet-sessie | `terminal monitor` | Gemiddeld | Alleen tijdelijk gebruiken bij laag volume |
| Syslog-server | `logging host` | Laag tot gemiddeld | Handig voor centrale opslag bij langere analyse |

> [!VERIFIEER]
> Op Cisco IOS XE zijn naast klassieke `debug`-commando's vaak ook `debug condition` en `debug platform condition` beschikbaar, met per platform afwijkende parameters. Controleer met `?` op het apparaat welke filters jouw IOS- of IOS XE-versie ondersteunt.

## Veilig voorbereiden en gericht debuggen

Controleer eerst de CPU-belasting en actieve debugs voordat je iets aanzet.

```cisco safe
show processes cpu sorted | exclude 0.00
show debugging
```

Stel vervolgens nauwkeurige tijdstempels en bufferlogging in, en zet consolelogging uit zodat je niet buitengesloten raakt.

```cisco change
configure terminal
 service timestamps debug datetime msec localtime
 no logging console
 logging buffered 65536 debugging
 !
 ip access-list extended ACL-DEBUG-ICMP
  permit icmp host 10.10.1.5 host 10.20.30.10
  permit icmp host 10.20.30.10 host 10.10.1.5
end
```

Start daarna uitsluitend een gefilterde of specifieke protocol-debug. Gebruik nooit `debug all` of ongefilterde `debug ip packet` op een productiesysteem.

```cisco danger
! Alleen met ACL-filter en nooit lang aan laten staan
debug ip packet detail ACL-DEBUG-ICMP
```

Schakel zodra je genoeg gegevens hebt direct alle debugs uit en lees de buffer rustig uit.

```cisco admin
undebug all
show debugging
show logging | last 40
```

## Voorbeeld

```text output
R1# show debugging
IP:
  IP packet debugging is on (detailed) for access list ACL-DEBUG-ICMP

R1# undebug all
All possible debugging has been turned off

R1# show logging | last 4
*Dec  6 14:12:03.412: IP: s=10.10.1.5 (GigabitEthernet0/1), d=10.20.30.10 (GigabitEthernet0/0), g=172.16.12.2, len 100, forward
*Dec  6 14:12:03.415: IP: s=10.20.30.10 (GigabitEthernet0/0), d=10.10.1.5 (GigabitEthernet0/1), g=10.10.1.5, len 100, forward
```

## Veelvoorkomende fouten

- **Geen output zien via SSH**: op een VTY-sessie verschijnen debug-meldingen pas na `terminal monitor` of door `show logging` te bekijken.
- **Debug vergeten uit te zetten**: na het sluiten van je SSH-sessie blijft een debug op de router actief en belast deze het systeem tot iemand `undebug all` (afgekort `u all`) uitvoert.
- **`debug ip packet` gebruiken zonder ACL**: op een router met veel transitverkeer kan de console volledig bevriezen; bovendien zie je CEF-geschakelde pakketten vaak niet in `debug ip packet`.
- **Geen milliseconden in timestamps**: zonder `service timestamps debug datetime msec` kun je volgorde en vertraging tussen pakketten moeilijk correleren.

## Controle achteraf

- Voer altijd `undebug all` (of `u all`) uit en bevestig met `show debugging` dat er geen enkele debug meer actief is.
- Controleer met `show processes cpu sorted` dat de CPU-belasting weer op het normale niveau ligt.
- Schakel op een SSH-sessie desgewenst live meldingen weer uit met `terminal no monitor` en herstel eventueel je standaard `logging console`-niveau.
---
id: cisco-ios-ping-extended-traceroute-source-interface
title: Extended ping en traceroute uitvoeren met een specifieke source-interface
category: cisco
subcategory: Troubleshooting
description: Bereikbaarheid, retourroutering en MTU-problemen gericht testen met extended ping en traceroute vanaf een gekozen broninterface op Cisco IOS.
kind: command
platform: Cisco IOS / IOS XE
difficulty: gemiddeld
tech: [Cisco IOS, Troubleshooting, ICMP, Routing]
tags: [cisco, ios, ping, extended ping, traceroute, source interface, df-bit, mtu, vrf, icmp, connectiviteit, retourroutering]
wp: [B1-K2-W1, B1-K2-W2]
related: [cisco-routing-diagnosepad, cisco-routingtabel-show-ip-route-lezen, cisco-show-commandos-spiekbrief, cisco-ios-pbr-policy-based-routing-route-map]
status: practice
errorcodes: []
source: Cisco IOS / IOS XE Command Reference | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Een gewone `ping` vanaf een Cisco-router gebruikt automatisch het IP-adres van de uitgaande interface als bronadres. Met extended `ping` en `traceroute` kies je zelf de broninterface, pakketgrootte, VRF en DF-bit, zodat je retourroutering, ACL's en pad-MTU gericht kunt testen.

## Opties en ping-uitvoercodes

Door een LAN-interface of Loopback-interface als bron te kiezen, simuleer je verkeer vanuit het betreffende netwerk. De eenletterige symbolen van Cisco `ping` geven direct aan wat er onderweg gebeurt.

| Symbool of optie | Betekenis | Praktische diagnose |
|---|---|---|
| `!` | Echo Reply ontvangen | Heen- en retourpad werken voor dit bronadres |
| `.` | Time-out | Pakket verloren, firewall blokkeert of retourroute ontbreekt |
| `U` | Destination Unreachable | Router onderweg heeft geen route of een ACL blokkeert met unreachable |
| `M` | Fragmentatie nodig maar DF-bit gezet | MTU-knelpunt op het pad (bijvoorbeeld bij GRE of IPsec) |
| `source` | Kiest broninterface of bron-IP | Test retourroutering en bronspecifieke ACL's |
| `df-bit` | Verbiedt fragmentatie (Don't Fragment) | Bepaal exact de maximale werkende MTU over een link of tunnel |

> [!VERIFIEER]
> Niet elke oudere Cisco IOS-release accepteert alle eenregelige opties zoals `df-bit`, `numeric` of `probe` direct achter `ping` en `traceroute`. Gebruik in privileged EXEC de interactieve variant (`ping` gevolgd door Enter) als een inline parameter niet wordt herkend.

## Directe commando's en interactieve modus

Gebruik de eenregelige vorm voor snelle tests met broninterface, MTU-controle of een specifieke VRF.

```cisco safe
ping 10.20.30.10 source GigabitEthernet0/1 repeat 10
ping 10.20.30.10 source Loopback0 size 1472 df-bit repeat 5
ping vrf KLANT-A 192.168.50.1 source Loopback10
traceroute 10.20.30.10 source GigabitEthernet0/1 numeric
traceroute vrf KLANT-A 192.168.50.1 source Loopback10 numeric
```

Voor volledige controle (zoals `sweep range of sizes` of losse timeoutwaarden) start je zonder argumenten in privileged EXEC.

```cisco safe
ping
traceroute
```

## Voorbeeld

```text output
R1# ping 10.20.30.10 source Loopback0 size 1472 df-bit repeat 3
Type escape sequence to abort.
Sending 3, 1472-byte ICMP Echos to 10.20.30.10, timeout is 2 seconds:
Packet sent with a source address of 10.255.0.1
Packet sent with the DF bit set
MMM
Success rate is 0 percent (0/3)

R1# ping 10.20.30.10 source Loopback0 size 1400 df-bit repeat 3
Type escape sequence to abort.
Sending 3, 1400-byte ICMP Echos to 10.20.30.10, timeout is 2 seconds:
Packet sent with a source address of 10.255.0.1
Packet sent with the DF bit set
!!!
Success rate is 100 percent (3/3), round-trip min/avg/max = 2/3/4 ms

R1# traceroute 10.20.30.10 source Loopback0 numeric
Type escape sequence to abort.
Tracing the route to 10.20.30.10
  1 172.16.12.2 2 msec 1 msec 1 msec
  2 10.20.30.10 3 msec 2 msec 3 msec
```

## Veelvoorkomende fouten

- **Verkeerde broninterface aannemen**: een standaard `ping` slaagt soms via het transit-subnet, terwijl clients uit het LAN geen verbinding hebben omdat de terugroute naar het LAN-subnet ontbreekt.
- **Vergeten dat Cisco `size` inclusief headers is**: bij Cisco IOS is `size 1500` de totale IP-pakketgrootte (IP-header + ICMP-header + payload), in tegenstelling tot Windows `ping -l 1472`.
- **Trage traceroute door DNS-lookups**: zonder `numeric` probeert de router elke hop reverse-DNS op te lossen; gebruik `numeric` voor directe uitvoer.
- **Extended ping proberen in user EXEC**: de interactieve extended `ping` is alleen beschikbaar in privileged EXEC (`#`), niet op de `>`-prompt.

## Controle achteraf

- Vergelijk het resultaat van een standaard `ping` met een `ping ... source` vanaf de LAN-interface om retourroutering uit te sluiten.
- Noteer bij `M`-meldingen de hoogste werkende `size` met `df-bit` en stem `ip mtu` en `ip tcp adjust-mss` op de tunnel of WAN-link hierop af.
- Controleer met `traceroute ... numeric` of het werkelijke pad overeenkomt met het verwachte routingontwerp.
---
id: cisco-ios-license-smart-licensing-status-uitleg
title: Cisco IOS en IOS XE Smart Licensing status controleren en uitleggen
category: cisco
subcategory: Beheer
description: De licentiestatus, registratiemodus en actieve functiesets op Cisco IOS en IOS XE uitlezen en interpreteren met show license commando's.
kind: concept
platform: Cisco IOS / IOS XE
difficulty: gemiddeld
tech: [Cisco IOS, IOS XE, Beheer, Smart Licensing]
tags: [cisco, ios, ios xe, license, smart licensing, slup, show license, show license summary, trust code, cssm, evaluation, licentiebeheer]
wp: [B1-K2-W1, B1-K2-W2]
related: [cisco-ios-iosxe-nxos-verschillen, cisco-show-commandos-spiekbrief, cisco-ios-ip-cef-switching-verificatie-diagnose, cisco-ios-debug-veilig-gebruiken-undebug-all]
status: practice
errorcodes: []
source: Cisco IOS / IOS XE Command Reference | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12)
---

## Doel

Op Cisco IOS en IOS XE bepalen licenties welke functiesets actief zijn, zoals `network-essentials`, `network-advantage`, `securityk9` of hogere doorvoersnelheden. Met de juiste `show license`-commando's controleer je snel welk licentiemodel actief is en of een apparaat netjes gerapporteerd en conform is.

## Licentiemodellen en statuswaarden

Afhankelijk van hardware en softwareversie kom je drie licentiemodellen tegen. Sinds IOS XE 17.3.2 is Smart Licensing Using Policy (SLUP) de standaard, waarbij apparaten niet meer blokkeren bij tijdelijk verlies van internetverbinding, maar wel periodiek gebruik rapporteren.

| Licentiemodel of status | Betekenis | Praktische impact |
|---|---|---|
| Classic PAK / RTU (IOS 15) | Licentiebestand lokaal op flash of Right-To-Use | Geen verbinding met Cisco Smart Software Manager (CSSM) nodig |
| Smart Licensing (IOS XE 16.9 - 17.3.1) | Directe registratie met token bij CSSM of satelliet | Vereist registratie met `idtoken` en regelmatige vernieuwing |
| Smart Licensing Using Policy (SLUP) | Beleidsgestuurde rapportage vanaf IOS XE 17.3.2 | Gebruik wordt gerapporteerd via RUM-rapporten; geen verplichte eval-blokkade voor standaardfuncties |
| `IN USE` / `AUTHORIZED` | Licentie is actief en geldig toegewezen | Gewenste normaalstatus in productie |
| `OUT OF COMPLIANCE` | Meer licenties in gebruik dan beschikbaar in Smart Account | Waarschuwing in CSSM en logs; licentietekort oplossen |
| `EVALUATION` / `EVAL EXPIRED` | Tijdelijke proefperiode actief of verlopen | Controleer of een definitieve licentie of trust code ontbreekt |

> [!VERIFIEER]
> De exacte uitvoer en beschikbare subcommando's verschillen sterk tussen klassieke IOS 15 (`show license feature`), vroege IOS XE 16 (`license smart register idtoken`) en IOS XE 17.3.2+ met SLUP (`license smart trust idtoken` en `license smart sync all`). Controleer altijd eerst de softwareversie met `show version`.

## Licentiestatus uitlezen en beheren

Gebruik onderstaande alleen-lezen commando's om de actieve licenties, UDI (Unique Device Identifier) en rapportagestatus te controleren.

```cisco safe
show version | include IOS|License|Technology
show license summary
show license status
show license udi
show license all
```

Voor het wijzigen van het opstartniveau of het synchroniseren van een SLUP-rapport gebruik je beheercommando's. Een wijziging van het boot-level vereist meestal een herstart van het apparaat.

```cisco admin
license smart sync all
configure terminal
 license boot level network-advantage addon dna-advantage
end
```

## Voorbeeld

```text output
SW1# show license summary
Account Information:
  Smart Account: Voorbeeld-Organisatie As of Dec 06 13:45:10 2026 UTC
  Virtual Account: Campus-Netwerk

License Usage:
  License                 Entitlement Tag               Count Status
  -----------------------------------------------------------------------------
  network-advantage       (C9300-48 Network Advan...)       1 IN USE
  dna-advantage           (C9300-48 DNA Advantage)          1 IN USE

SW1# show license status
Utility:
  Status: DISABLED

Smart Licensing Using Policy:
  Status: ENABLED

Transport:
  Type: Smart
  URL: https://smartreceiver.cisco.com/licservice/license
  Proxy:
    Not Configured

Trust Code Installed: Dec 06 13:40:02 2026 UTC
```

## Veelvoorkomende fouten

- **Oude registratiecommando's proberen op IOS XE 17.3.2+**: op SLUP gebruik je geen `license smart register idtoken` meer, maar een trust code of rapportagesynchronisatie (`license smart sync all`).
- **Geen DNS, NTP of proxy ingesteld**: zonder juiste tijd (NTP) of uitgaande HTTPS-toegang (poort 443) mislukt de communicatie met `smartreceiver.cisco.com`.
- **Vergeten op te slaan en te herladen na `license boot level`**: de nieuwe functieset wordt pas actief na `copy running-config startup-config` en `reload`.
- **Throughput-beperking over het hoofd zien**: op routers zoals ISR 4000 en Catalyst 8000 kan een ontbrekende performance- of boost-licentie de doorvoer softwarematig begrenzen.

## Controle achteraf

- Controleer met `show license summary` dat de benodigde licenties de status `IN USE` of `AUTHORIZED` hebben.
- Verifieer met `show license status` dat `Transport`, `Trust Code` en de laatste rapportagetijd geen fouten tonen.
- Controleer na een herstart met `show version` of het juiste boot-level en de gewenste functieset actief zijn.
