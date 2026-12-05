---
id: cisco-nat-concepten-inside-outside
title: Cisco NAT: inside, outside en de vier adrestypen
category: cisco
subcategory: NAT
description: Uitleg van NAT op Cisco IOS: wat ip nat inside en ip nat outside doen, de termen inside local/global en outside local/global, en welke NAT-vorm (statisch, dynamisch, PAT) je wanneer kiest.
kind: concept
platform: Cisco IOS en IOS XE (router); syntaxis per versie controleren
version: Algemeen concept; IOS 15.x en IOS XE
difficulty: gemiddeld
tech: [Cisco IOS, NAT, PAT, IPv4]
tags: [nat, pat, overload, inside local, inside global, outside local, outside global, ip nat inside, ip nat outside, network address translation, vertaling, rfc 1918, rfc 3022, privé adres, publiek adres, source nat, adresvertaling, cisco]
wp: [B1-K2-W1, B1-K2-W2]
related: [arp-nat-pat-uitleg, ip-bereiken-rfc1918-apipa-loopback, cisco-nat-statisch, cisco-nat-dynamisch-pool, cisco-nat-pat-overload, cisco-nat-troubleshooting]
rights: Privileged EXEC (enable) op de router om te configureren; lezen kan met show-commando's
status: practice
errorcodes: []
source: RFC 3022 Traditional IP Network Address Translator | https://www.rfc-editor.org/rfc/rfc3022 | official | niet live gecontroleerd (2026-12)
source: Cisco IOS IP Addressing Services Command Reference | https://www.cisco.com/ | unverified | niet live gecontroleerd; exacte syntaxis per platform en IOS-versie controleren
---

## Doel

NAT (Network Address Translation) vertaalt IPv4-adressen terwijl verkeer door een router gaat. Het wordt vooral gebruikt om clients met privé-adressen (RFC 1918, zoals `192.168.10.0/24`) toegang tot het internet te geven via één of enkele publieke adressen. Dit artikel legt de begrippen uit; de configuratie staat in de aparte artikelen over statische NAT, dynamische NAT en PAT.

## Inside en outside

Op een Cisco-router wijs je per interface aan of die aan de **inside** (eigen netwerk) of aan de **outside** (internet of ISP) zit. NAT vertaalt alleen verkeer dat tussen een inside- en een outside-interface wordt gerouteerd.

```cisco change admin
interface GigabitEthernet0/0.10
 ip nat inside
interface GigabitEthernet0/1
 ip nat outside
```

Zonder `ip nat inside` en `ip nat outside` op de juiste interfaces gebeurt er niets, ook al staat de vertaalregel correct in de configuratie.

## De vier adrestypen

Cisco gebruikt vier termen. De naam zegt eerst waar het apparaat zit (inside of outside) en dan hoe het adres eruitziet (local of global).

| Term | Betekenis | Voorbeeld |
|---|---|---|
| Inside local | Het adres van de inside-host zoals het op het eigen netwerk bekend is | `192.168.10.50` |
| Inside global | Het adres van die inside-host zoals de buitenwereld het ziet (na NAT) | `203.0.113.2` |
| Outside local | Het adres van de outside-host zoals het op het eigen netwerk bekend is | `198.51.100.10` |
| Outside global | Het echte adres van de outside-host | `198.51.100.10` |

In de gewone situatie (inside-clients naar het internet) zijn outside local en outside global gelijk. Je ziet ze apart terug in de kolommen van `show ip nat translations`.

## Welke vorm kies je?

| Vorm | Verhouding | Gebruik |
|---|---|---|
| Statische NAT | 1 inside-adres naar 1 vast global adres | Server die van buiten bereikbaar moet zijn |
| Dynamische NAT | Inside-adressen naar een pool van global adressen (1 op 1 zolang de vertaling bestaat) | Zeldzaam; pool raakt op |
| PAT (overload) | Veel inside-adressen naar 1 global adres, onderscheid op poortnummer | Standaard internettoegang voor kantoor en thuis |

## Hoe een vertaling ontstaat

1. Een inside-client stuurt een pakket naar het internet; de router ontvangt het op een inside-interface.
2. De router bepaalt via de routeringstabel de uitgaande interface (outside).
3. Matcht het pakket de NAT-regel (ACL of pool), dan maakt de router een vertaling aan en herschrijft het bronadres.
4. Het antwoord komt terug op het global adres; de router zoekt de vertaling op en herschrijft het doeladres terug naar het inside local adres.

## Beperkingen en aandachtspunten

- NAT is geen firewall. Het verbergt adressen, maar filtert niet. Gebruik hiervoor ACL's of een firewall.
- Sommige protocollen met adressen in de payload (bijvoorbeeld oudere FTP of SIP) hebben een ALG of speciale behandeling nodig.
- Voor IPv6 is NAT niet de normale oplossing; zie het artikel over IPv6 op Cisco.
- Bij ACL's op dezelfde router bepaalt de richting welke adressen de ACL ziet: inkomend op de inside-interface zie je nog de inside local adressen (voor NAT); uitgaand op de outside-interface zie je al de inside global adressen (na NAT).

## Controle achteraf

```cisco safe
show ip nat translations
show ip nat statistics
show running-config | include ip nat
```

> [!INFO] Dit artikel beschrijft traditionele NAT op IPv4 (RFC 3022). Platformen met NAT virtual interface (NVI) of zone-based firewall gebruiken andere commando's.

---
id: cisco-nat-statisch
title: Cisco statische NAT en port forwarding configureren
category: cisco
subcategory: NAT
description: Statische NAT op Cisco IOS instellen voor een server in het eigen netwerk, inclusief statische port forwarding naar een enkele poort, met controle en veelgemaakte fouten.
kind: procedure
platform: Cisco IOS en IOS XE (router)
version: IOS 15.x en IOS XE; syntaxis per versie controleren
difficulty: gemiddeld
tech: [Cisco IOS, NAT, Port forwarding]
tags: [statische nat, static nat, port forwarding, poortdoorsturing, ip nat inside source static, server publiceren, dmz, inside source static, publiek adres, cisco, portmapping, virtual server]
wp: [B1-K2-W1, P2-K2-W1]
related: [cisco-nat-concepten-inside-outside, cisco-nat-pat-overload, cisco-nat-troubleshooting, cisco-acl-extended-regels-en-volgorde, poorten-veelgebruikt]
rights: Privileged EXEC (enable); configuratiemodus voor wijzigingen
status: practice
errorcodes: []
source: Cisco IOS IP Addressing Services Command Reference | https://www.cisco.com/ | unverified | niet live gecontroleerd; exacte syntaxis per platform en IOS-versie controleren
source: RFC 3022 Traditional IP Network Address Translator | https://www.rfc-editor.org/rfc/rfc3022 | official | niet live gecontroleerd (2026-12)
---

## Doel

Met statische NAT koppel je één vast inside-adres aan één vast global adres. Zo is een interne server (bijvoorbeeld webserver `192.168.20.10`) van buiten bereikbaar. Met statische port forwarding stuur je alleen een bepaalde poort door, bijvoorbeeld TCP 443.

## Voorbeeldsituatie

| Onderdeel | Waarde |
|---|---|
| Inside-server | `192.168.20.10` (VLAN 20, interface `GigabitEthernet0/0.20`) |
| Outside-interface | `GigabitEthernet0/1` met `203.0.113.2/30` |
| Extra publiek adres | `203.0.113.10` (alleen bruikbaar als de ISP dit naar jouw router routeert) |

`203.0.113.0/24` is een documentatiebereik (RFC 5737) en wordt hier als voorbeeld gebruikt.

## Stap 1: interfaces markeren

```cisco change admin
interface GigabitEthernet0/0.20
 ip nat inside
interface GigabitEthernet0/1
 ip nat outside
```

## Stap 2a: volledige 1-op-1 vertaling

```cisco change admin
ip nat inside source static 192.168.20.10 203.0.113.10
```

Al het verkeer naar `203.0.113.10` gaat nu naar `192.168.20.10`, en de server gebruikt dat adres ook als bron naar buiten. Het adres moet door de ISP naar jouw router worden gerouteerd.

## Stap 2b: alleen één poort doorsturen

Met één publiek adres op de WAN-interface stuur je HTTPS door naar de server:

```cisco change admin
ip nat inside source static tcp 192.168.20.10 443 203.0.113.2 443
```

Variant met de interface in plaats van het vaste adres, handig bij een adres dat kan wijzigen:

```cisco change admin
ip nat inside source static tcp 192.168.20.10 443 interface GigabitEthernet0/1 443
```

## Stap 3: toegang beperken met een ACL

Statische NAT laat verkeer niet vanzelf toe of weigeren; met een inkomende ACL op de outside-interface regel je wat binnenkomt. Een inkomende ACL op de outside-interface ziet het doeladres nog vóór de vertaling, dus het global adres:

```cisco change admin
ip access-list extended OUTSIDE-IN
 permit tcp any host 203.0.113.2 eq 443
 deny ip any any log
interface GigabitEthernet0/1
 ip access-group OUTSIDE-IN in
```

## Controle achteraf

```cisco safe
show ip nat translations
show ip nat statistics
show ip access-lists OUTSIDE-IN
```

Voorbeelduitvoer (de exacte opmaak verschilt per IOS-versie):

```text output
Pro Inside global      Inside local       Outside local      Outside global
tcp 203.0.113.2:443    192.168.20.10:443  ---                ---
```

Een statische vertaling blijft altijd in de tabel staan, ook zonder verkeer. Test van buiten met een externe verbinding, bijvoorbeeld `Test-NetConnection 203.0.113.2 -Port 443` vanaf een host buiten je netwerk.

## Veelvoorkomende fouten

- `ip nat inside` of `ip nat outside` staat niet op de juiste interface.
- Het publieke adres wordt door de ISP niet naar de router gerouteerd; dan komt er niets binnen.
- De server heeft niet de router als default gateway; antwoorden nemen een andere route en de verbinding mislukt.
- De ACL op de outside-interface weigert het verkeer, bijvoorbeeld omdat hij het inside local adres gebruikt in plaats van het global adres.
- Een poort wordt met zowel een statische vertaling als PAT op hetzelfde adres gebruikt; de statische regel heeft voorrang op de poort.

## Waarschuwingen

> [!WAARSCHUWING] Een server publiceren vergroot het aanvalsoppervlak. Open alleen de poorten die echt nodig zijn, houd de server gepatcht en overweeg een aparte DMZ-VLAN met een ACL naar het interne netwerk.

> [!VERIFIEER] Controleer de exacte syntaxis van `ip nat inside source static tcp ...` en de interfacevariant in de Command Reference van de gebruikte IOS-versie.

---
id: cisco-nat-dynamisch-pool
title: Cisco dynamische NAT met een adrespool
category: cisco
subcategory: NAT
description: Dynamische NAT op Cisco IOS met een ip nat pool en een ACL, inclusief rekenvoorbeeld voor de poolgrootte, het gedrag als de pool leeg raakt en hoe je vertalingen wist.
kind: procedure
platform: Cisco IOS en IOS XE (router)
version: IOS 15.x en IOS XE; syntaxis per versie controleren
difficulty: gemiddeld
tech: [Cisco IOS, NAT, ACL]
tags: [dynamische nat, dynamic nat, nat pool, ip nat pool, ip nat inside source list, pool uitgeput, clear ip nat translation, timeout, cisco, poolgrootte, netmask, prefix-length]
wp: [B1-K2-W1]
related: [cisco-nat-concepten-inside-outside, cisco-nat-pat-overload, cisco-nat-troubleshooting, cisco-acl-wildcard-masker-rekenen]
rights: Privileged EXEC (enable); configuratiemodus voor wijzigingen
status: practice
errorcodes: []
source: Cisco IOS IP Addressing Services Command Reference | https://www.cisco.com/ | unverified | niet live gecontroleerd; exacte syntaxis per platform en IOS-versie controleren
source: RFC 3022 Traditional IP Network Address Translator | https://www.rfc-editor.org/rfc/rfc3022 | official | niet live gecontroleerd (2026-12)
---

## Doel

Bij dynamische NAT krijgt elke inside-host tijdelijk een eigen adres uit een pool van publieke adressen (1 op 1, zonder poortvertaling). Zodra een vertaling verloopt, komt het adres vrij voor een volgende host. Het is de minder gebruikte vorm: wie veel clients heeft en weinig publieke adressen, gebruikt PAT (zie het aparte artikel).

## Voorbeeld

Pool van vier adressen `203.0.113.17` tot en met `203.0.113.20` binnen `203.0.113.16/29` (netmask `255.255.255.248`, dus 8 adressen waarvan `.16` het netwerkadres en `.23` het broadcastadres is). Alleen VLAN 10 (`192.168.10.0/24`) mag vertaald worden.

```cisco change admin
ip access-list standard NAT-VLAN10
 permit 192.168.10.0 0.0.0.255
ip nat pool PUBLIEK 203.0.113.17 203.0.113.20 prefix-length 29
ip nat inside source list NAT-VLAN10 pool PUBLIEK
interface GigabitEthernet0/0.10
 ip nat inside
interface GigabitEthernet0/1
 ip nat outside
```

Je kunt in plaats van `prefix-length 29` ook `netmask 255.255.255.248` gebruiken. Het begin- en eindadres moeten binnen dat subnet vallen.

## Hoe het werkt

- De ACL bepaalt welke inside-adressen vertaald **mogen** worden; de ACL filtert hier geen verkeer.
- De pool bepaalt de beschikbare global adressen. Met vier adressen kunnen maximaal vier inside-hosts tegelijk naar buiten.
- Host nummer vijf krijgt geen vertaling; het pakket wordt weggegooid en de gebruiker ziet een time-out. In `show ip nat statistics` loopt de teller **Misses** op.
- Vertalingen vervallen na een time-out; standaardwaarden hangen af van de versie.

## Rekenhulp poolgrootte

Het aantal gelijktijdige hosts is gelijk aan het aantal poladressen. Voor 60 gelijktijdig actieve hosts heb je 60 publieke adressen nodig (een `/26` heeft 62 bruikbare adressen). Dat is zelden realistisch, vandaar PAT.

## Controle achteraf

```cisco safe
show ip nat translations
show ip nat statistics
show ip nat pool
```

Voorbeeld van een regel in `show ip nat translations` (voorbeelduitvoer):

```text output
Pro Inside global      Inside local       Outside local      Outside global
--- 203.0.113.17       192.168.10.50      ---                ---
```

## Vertalingen wissen

Bij het testen wis je de dynamische vertalingen. Dit onderbreekt lopende verbindingen van gebruikers.

```cisco change admin
clear ip nat translation *
```

## Veelvoorkomende fouten

- De ACL is te breed of te smal, waardoor hosts niet of juist te veel hosts worden vertaald.
- Pool en ACL zijn niet aan elkaar gekoppeld met `ip nat inside source list ... pool ...`.
- De ISP routeert de pooladressen niet naar jouw router.
- Pool uitgeput: `Misses` neemt toe, nieuwe gebruikers hebben geen internet.

> [!LET OP] Wissen van vertalingen op een productierouter kapt actieve sessies af. Doe dit buiten kantooruren of beperk tot een enkele vertaling.

---
id: cisco-nat-pat-overload
title: Cisco PAT (NAT overload) configureren
category: cisco
subcategory: NAT
description: PAT oftewel NAT overload op een Cisco router instellen zodat een heel kantoornetwerk via één publiek adres naar het internet kan, met interface-overload, pool-overload, controle en testen.
kind: procedure
platform: Cisco IOS en IOS XE (router)
version: IOS 15.x en IOS XE; syntaxis per versie controleren
difficulty: gemiddeld
tech: [Cisco IOS, NAT, PAT, ACL]
tags: [pat, nat overload, overload, ip nat inside source list interface overload, internettoegang, kantoor, poortvertaling, port address translation, one-to-many, show ip nat translations, default route, cisco, nat pool overload]
wp: [B1-K2-W1, B1-K2-W2]
related: [cisco-nat-concepten-inside-outside, cisco-nat-statisch, cisco-nat-troubleshooting, arp-nat-pat-uitleg, cisco-config-template-klein-kantoor]
rights: Privileged EXEC (enable); configuratiemodus voor wijzigingen
status: practice
errorcodes: []
source: Cisco IOS IP Addressing Services Command Reference | https://www.cisco.com/ | unverified | niet live gecontroleerd; exacte syntaxis per platform en IOS-versie controleren
source: RFC 3022 Traditional IP Network Address Translator | https://www.rfc-editor.org/rfc/rfc3022 | official | niet live gecontroleerd (2026-12)
---

## Doel

PAT (Port Address Translation, in Cisco-taal NAT overload) laat veel inside-hosts hetzelfde global adres delen. De router onderscheidt de sessies aan de hand van het bronpoortnummer. Dit is de standaardmanier om een kantoor met privé-adressen op het internet aan te sluiten.

## Voorbeeld met het adres van de WAN-interface

Uitgangspunt: WAN-interface `GigabitEthernet0/1` met `203.0.113.2/30`, de ISP-gateway is `203.0.113.1`. Inside-netwerken zijn `192.168.10.0/24`, `192.168.20.0/24` en `192.168.30.0/24`.

```cisco change admin
ip access-list standard NAT-INSIDE
 permit 192.168.10.0 0.0.0.255
 permit 192.168.20.0 0.0.0.255
 permit 192.168.30.0 0.0.0.255
ip nat inside source list NAT-INSIDE interface GigabitEthernet0/1 overload
interface GigabitEthernet0/0.10
 ip nat inside
interface GigabitEthernet0/0.20
 ip nat inside
interface GigabitEthernet0/0.30
 ip nat inside
interface GigabitEthernet0/1
 ip address 203.0.113.2 255.255.255.252
 ip nat outside
ip route 0.0.0.0 0.0.0.0 203.0.113.1
```

Het `/30`-voorbeeld rekent zo: `203.0.113.0` netwerk, `.1` ISP, `.2` jouw router, `.3` broadcast. Zonder default route kent de router geen weg naar het internet en mislukt de test, ook al staat NAT goed.

## Variant met een pool en overload

Met een pool (bijvoorbeeld één adres) en `overload` gebruik je een ander global adres dan dat van de interface:

```cisco change admin
ip nat pool PAT-POOL 203.0.113.17 203.0.113.17 prefix-length 29
ip nat inside source list NAT-INSIDE pool PAT-POOL overload
```

## Controle achteraf

```cisco safe
show ip nat translations
show ip nat statistics
show ip route 0.0.0.0
```

Genereer verkeer vanaf een client (bijvoorbeeld `ping 8.8.8.8` of een webpagina) en bekijk de tabel. Voorbeelduitvoer; de opmaak verschilt per versie:

```text output
Pro Inside global         Inside local          Outside local         Outside global
icmp 203.0.113.2:1        192.168.10.50:1       8.8.8.8:1             8.8.8.8:1
tcp 203.0.113.2:1025      192.168.10.51:50412   198.51.100.10:443     198.51.100.10:443
```

Alle vertalingen delen `203.0.113.2`, maar hebben een eigen poortnummer. Het veld **Hits** in `show ip nat statistics` stijgt als er verkeer wordt vertaald.

## Capaciteit

Een global adres heeft per protocol ongeveer 65.000 bronpoorten; in de praktijk is dat voor een klein tot middelgroot kantoor ruim genoeg. Bij zeer veel gelijktijdige sessies of hoge sessiedichtheid (bijvoorbeeld peer-to-peer) kan de vertaaltabel uitgeput raken.

## Veelvoorkomende fouten

- Het woord `overload` ontbreekt; dan is het dynamische NAT zonder poortvertaling en heeft maar één host internet.
- De ACL bevat het inside-netwerk niet, bijvoorbeeld een nieuw VLAN dat is vergeten.
- Er is geen default route, of de default route wijst naar het verkeerde adres.
- `ip nat inside` op een sub-interface ontbreekt na het toevoegen van een nieuwe VLAN.
- De ACL die voor NAT dient is ook op een interface toegepast als filter en blokkeert onbedoeld verkeer.

> [!TIP] Gebruik een benoemde ACL (`ip access-list standard NAT-INSIDE`) zodat je later makkelijk een inside-netwerk kunt toevoegen met een eigen regel.

---
id: cisco-nat-troubleshooting
title: Cisco NAT troubleshooten: geen internet vanaf inside
category: cisco
subcategory: NAT
description: Stapsgewijs diagnosepad voor NAT-problemen op een Cisco router: interfaces, ACL, route, vertaaltabel, statistics, debug en veelvoorkomende oorzaken.
kind: troubleshooting
platform: Cisco IOS en IOS XE (router)
version: IOS 15.x en IOS XE
difficulty: gevorderd
tech: [Cisco IOS, NAT, PAT, ACL]
tags: [nat troubleshooting, nat werkt niet, geen internet, show ip nat translations, show ip nat statistics, debug ip nat, misses, hits, clear ip nat translation, nat fout, pat probleem, cisco]
wp: [B1-K1-W1, B1-K2-W2]
related: [cisco-nat-pat-overload, cisco-nat-statisch, cisco-nat-dynamisch-pool, netwerk-geen-verbinding-troubleshooting, ping-tracert-pathping-traceroute]
rights: Privileged EXEC (enable)
status: practice
errorcodes: []
source: Cisco IOS IP Addressing Services Command Reference | https://www.cisco.com/ | unverified | niet live gecontroleerd; exacte syntaxis per platform en IOS-versie controleren
---

## Doel

Een client heeft geen internet, terwijl de router wel online lijkt. Met dit pad bepaal je of het probleem in NAT, in routering, in een ACL of bij de ISP zit.

## Diagnosepad

1. **Werkt de router zelf?** Ping vanaf de router naar het internet.
2. **Werkt de client binnen?** Kan de client de default gateway pingen?
3. **Staat NAT goed ingesteld?** Controleer inside/outside en de NAT-regel.
4. **Ontstaan er vertalingen?** Kijk in de vertaaltabel terwijl de client verkeer genereert.
5. **Komen er antwoorden terug?** Kijk naar de ACL en de route.

## Stap 1: router naar internet

```cisco safe
ping 8.8.8.8
show ip route 0.0.0.0
show ip interface brief
```

Mislukt dit, dan ligt het niet aan NAT maar aan de WAN-lijn, het ISP-adres of de default route. Test ook met bron: `ping 8.8.8.8 source GigabitEthernet0/0.10` laat zien of antwoorden de weg terug vinden voor het inside-subnet.

## Stap 2: configuratie nalopen

```cisco safe
show running-config | include ip nat
show running-config | section interface
show ip access-lists NAT-INSIDE
```

Controleer of:

- iedere interface naar de clients `ip nat inside` heeft;
- de WAN-interface `ip nat outside` heeft;
- de NAT-regel naar de juiste ACL en de juiste interface of pool wijst;
- de ACL het inside-subnet bevat (kijk ook naar de tellers achter de regels).

## Stap 3: vertaaltabel en statistieken

```cisco safe
show ip nat translations
show ip nat statistics
```

| Waarneming | Waarschijnlijke oorzaak |
|---|---|
| Tabel leeg tijdens verkeer | Pakketten bereiken de router niet, of de ACL of inside/outside klopt niet |
| Vertalingen aanwezig, geen antwoord | Probleem na de router: ISP, routering, ACL op de outside, of server weigert |
| `Misses` loopt snel op | Pool uitgeput, ACL matcht niet, of pakketten zonder passende regel |
| Hits stijgen niet | Verkeer komt niet langs een inside-interface of geen outside-route |

## Stap 4: debug (spaarzaam)

Gebruik debug alleen kort en beperk het verkeer. Op een drukke router kan het de CPU zwaar belasten.

```cisco change admin
debug ip nat
```

Zet het daarna meteen weer uit:

```cisco change admin
undebug all
```

> [!WAARSCHUWING] Debug op een productierouter kan de router vertragen of de console overspoelen. Doe het liever met een gericht filter of in een onderhoudsvenster.

## Veelvoorkomende oorzaken

- Ontbrekende of verkeerd geplaatste `ip nat inside` of `ip nat outside`.
- De ACL voor NAT bevat een verkeerd wildcardmasker (bijvoorbeeld `0.0.0.0` in plaats van `0.0.0.255`).
- Geen default route, of een route die naar een inactieve next hop wijst.
- Een inkomende ACL op de inside-interface blokkeert verkeer voordat NAT het ziet (zie de volgorde in het conceptartikel).
- De client gebruikt een ander subnet of gateway dan verwacht; controleer met `ipconfig` of `ip a`.
- DNS-probleem: pingen op IP werkt, namen niet. Dat is geen NAT-fout, controleer de DNS-instelling die DHCP uitdeelt.

## Na het herstellen

Wis eventueel oude vertalingen en test opnieuw.

```cisco change admin
clear ip nat translation *
```

```cisco safe
show ip nat translations
```

> [!LET OP] `clear ip nat translation *` onderbreekt lopende sessies. Gebruik het alleen als een oude vertaling het probleem veroorzaakt.

---
id: cisco-acl-wildcard-masker-rekenen
title: Wildcardmaskers voor Cisco ACL's uitrekenen
category: cisco
subcategory: ACL
description: Hoe je een wildcardmasker bepaalt uit een subnetmasker voor Cisco ACL's en OSPF, met een tabel, rekenvoorbeelden, host en any, en veelgemaakte rekenfouten.
kind: reference
platform: Cisco IOS en IOS XE
version: Algemeen
difficulty: beginner
tech: [Cisco IOS, ACL, Subnetting]
tags: [wildcard, wildcardmasker, wildcard mask, inverse mask, acl, subnetmasker, 0.0.0.255, 0.0.0.63, host, any, bereken, rekenen, cisco, ospf network statement]
wp: [B1-K2-W1]
related: [subnetting-cidr, cisco-acl-standaard-genummerd-benoemd, cisco-acl-extended-regels-en-volgorde, cisco-acl-standaard-uitgebreid]
rights: Geen
status: practice
errorcodes: []
source: Cisco IOS Security Command Reference (access-list) | https://www.cisco.com/ | unverified | niet live gecontroleerd; exacte syntaxis per platform en IOS-versie controleren
---

## Doel

Een ACL (en het `network`-commando bij OSPF) gebruikt een **wildcardmasker**. Bij een wildcard betekent een 0-bit "moet gelijk zijn" en een 1-bit "maakt niet uit". Het is het omgekeerde van het subnetmasker.

## Rekenregel

Wildcard = `255.255.255.255` min het subnetmasker, per octet.

Voorbeeld: subnetmasker `255.255.255.192` (`/26`). Octet 4: `255 - 192 = 63`. Wildcard `0.0.0.63`.

## Tabel voor veelgebruikte prefixlengtes

| Prefix | Subnetmasker | Wildcard | Aantal adressen |
|---|---|---|---|
| `/8` | `255.0.0.0` | `0.255.255.255` | 16.777.216 |
| `/12` | `255.240.0.0` | `0.15.255.255` | 1.048.576 |
| `/16` | `255.255.0.0` | `0.0.255.255` | 65.536 |
| `/24` | `255.255.255.0` | `0.0.0.255` | 256 |
| `/25` | `255.255.255.128` | `0.0.0.127` | 128 |
| `/26` | `255.255.255.192` | `0.0.0.63` | 64 |
| `/27` | `255.255.255.224` | `0.0.0.31` | 32 |
| `/28` | `255.255.255.240` | `0.0.0.15` | 16 |
| `/29` | `255.255.255.248` | `0.0.0.7` | 8 |
| `/30` | `255.255.255.252` | `0.0.0.3` | 4 |
| `/32` | `255.255.255.255` | `0.0.0.0` | 1 |

## Voorbeelden

| Doel | Regel |
|---|---|
| Eén host | `host 192.168.10.5` of `192.168.10.5 0.0.0.0` |
| Alles | `any` of `0.0.0.0 255.255.255.255` |
| Netwerk `192.168.10.0/24` | `192.168.10.0 0.0.0.255` |
| Subnet `192.168.10.64/26` (adressen .64 t/m .127) | `192.168.10.64 0.0.0.63` |
| Het privé-bereik `10.0.0.0/8` | `10.0.0.0 0.255.255.255` |
| Het privé-bereik `172.16.0.0/12` | `172.16.0.0 0.15.255.255` |
| Het privé-bereik `192.168.0.0/16` | `192.168.0.0 0.0.255.255` |

In een ACL ziet dat er zo uit:

```cisco change admin
ip access-list standard VOORBEELD
 permit 192.168.10.64 0.0.0.63
 deny host 192.168.10.5
```

## Netwerkadres moet kloppen

Het adres voor het wildcardmasker hoort het netwerkadres van het blok te zijn. `192.168.10.70 0.0.0.63` geeft in de praktijk hetzelfde bereik als `192.168.10.64 0.0.0.63`, omdat de 1-bits genegeerd worden, maar het is verwarrend en foutgevoelig. Schrijf altijd het netwerkadres.

## Veelvoorkomende fouten

- Subnetmasker gebruiken in een ACL in plaats van een wildcard (`255.255.255.0` in plaats van `0.0.0.255`).
- Verkeerd getal in het laatste octet: voor `/27` is het `31`, niet `32`.
- Een blok dat niet op een grens begint (bijvoorbeeld `192.168.10.10 0.0.0.63`) en dus een ander bereik dekt dan bedoeld.
- Vergeten dat `0.0.0.0` betekent: alle bits moeten overeenkomen, dus precies één adres.

## Controle achteraf

```cisco safe
show access-lists VOORBEELD
```

> [!TIP] Rekenen met een bereik zoals `.64` t/m `.127`: wildcard in het laatste octet is `127 - 64 = 63`.

---
id: cisco-acl-standaard-genummerd-benoemd
title: Cisco standaard ACL: genummerd en benoemd
category: cisco
subcategory: ACL
description: Standaard ACL's op Cisco IOS opstellen en bewerken: genummerd (1-99, 1300-1999) en benoemd, regelvolgorde, sequentienummers, remark, toepassen met ip access-group en controleren met show access-lists.
kind: procedure
platform: Cisco IOS en IOS XE (router of layer-3-switch)
version: IOS 15.x en IOS XE; syntaxis per versie controleren
difficulty: gemiddeld
tech: [Cisco IOS, ACL]
tags: [standaard acl, standard acl, genummerd, named acl, benoemde acl, access-list 10, ip access-list standard, remark, sequentienummer, resequence, show access-lists, impliciete deny, implicit deny, cisco, access-group]
wp: [B1-K2-W1, P2-K2-W1]
related: [cisco-acl-standaard-uitgebreid, cisco-acl-wildcard-masker-rekenen, cisco-acl-extended-regels-en-volgorde, cisco-acl-vty-access-class, cisco-acl-troubleshooting]
rights: Privileged EXEC (enable); configuratiemodus voor wijzigingen
status: practice
errorcodes: []
source: Cisco IOS Security Command Reference (access-list, ip access-list) | https://www.cisco.com/ | unverified | niet live gecontroleerd; exacte syntaxis per platform en IOS-versie controleren
---

## Doel

Een standaard ACL filtert alleen op **bronadres**. Je gebruikt hem voor eenvoudig filteren, voor beheertoegang (vty), voor NAT-selectie en voor routefiltering. Voor filteren op protocol of poort gebruik je een uitgebreide ACL.

## Nummerbereiken

| Type | Genummerd | Naam |
|---|---|---|
| Standaard IPv4 | 1-99 en 1300-1999 | `ip access-list standard NAAM` |
| Uitgebreid IPv4 | 100-199 en 2000-2699 | `ip access-list extended NAAM` |

## Genummerd

```cisco change admin
access-list 10 remark Beheerwerkplek en beheernetwerk
access-list 10 permit host 192.168.10.5
access-list 10 permit 192.168.99.0 0.0.0.255
```

Een regel zonder `permit` of `deny` bestaat niet; een standaard ACL met alleen een `deny` weigert alles, vanwege de impliciete `deny any` aan het einde.

## Benoemd (aanbevolen)

```cisco change admin
ip access-list standard BEHEER-HOSTS
 remark Alleen beheernetwerk en admin-pc
 permit host 192.168.10.5
 permit 192.168.99.0 0.0.0.255
```

Voordelen van een naam: leesbaarder, en je kunt regels toevoegen en verwijderen via het sequentienummer zonder de hele ACL te herschrijven.

## Bewerken met sequentienummers

IOS nummert de regels in stappen van 10. Je kunt een regel op een bepaalde plek invoegen of verwijderen:

```cisco change admin
ip access-list standard BEHEER-HOSTS
 5 deny host 192.168.10.66
 no 20
```

Daarna nummer je de regels opnieuw met stappen van 10:

```cisco change admin
ip access-list resequence BEHEER-HOSTS 10 10
```

> [!VERIFIEER] Bewerken van genummerde ACL's met sequentienummers en `ip access-list resequence` werkt in moderne IOS-versies; op oudere versies moest je de ACL verwijderen en opnieuw aanmaken. Controleer dit voor het gebruikte platform.

## Toepassen op een interface

Een ACL doet pas iets als je hem koppelt. Voor een standaard ACL plaats je hem zo dicht mogelijk bij het **doel**, want hij kijkt alleen naar het bronadres.

```cisco change admin
interface GigabitEthernet0/0.20
 ip access-group BEHEER-HOSTS out
```

## Controle achteraf

```cisco safe
show access-lists
show ip access-lists BEHEER-HOSTS
show ip interface GigabitEthernet0/0.20
```

Voorbeelduitvoer (opmaak verschilt per versie):

```text output
Standard IP access list BEHEER-HOSTS
    10 permit 192.168.10.5 (4 matches)
    20 permit 192.168.99.0, wildcard bits 0.0.0.255
```

De tellers tonen hoe vaak een regel is geraakt. In `show ip interface` zie je regels als `Inbound  access list is ...` en `Outgoing access list is ...`.

## Veelvoorkomende fouten

- Per interface, richting en protocol kan maar één ACL actief zijn; een tweede `ip access-group` in dezelfde richting vervangt de eerste.
- Een ACL die niet bestaat, laat alle verkeer door (als hij alleen is gekoppeld, niet gedefinieerd). Een bestaande ACL zonder `permit` blokkeert alles.
- Een nieuwe regel op een genummerde ACL komt achteraan; als er al een brede `permit` voor staat, doet de nieuwe regel niets.
- Verkeer dat de router zelf genereert wordt niet door een uitgaande ACL gefilterd.

> [!WAARSCHUWING] Test een ACL die op een beheerinterface wordt gezet met een console-verbinding bij de hand. Een verkeerde ACL kan je buitensluiten.

---
id: cisco-nat-show-commandos-lezen
title: Cisco NAT-uitvoer lezen: show ip nat translations en statistics
category: cisco
subcategory: NAT
description: Leer de uitvoer van show ip nat translations en show ip nat statistics lezen, de kolommen inside local/global begrijpen, hits en misses interpreteren en NAT-tabellen veilig opschonen.
kind: reference
platform: Cisco IOS en IOS XE (router)
version: IOS 15.x en IOS XE; opmaak van de uitvoer verschilt per versie
difficulty: gemiddeld
tech: [Cisco IOS, NAT, PAT]
tags: [show ip nat translations, show ip nat statistics, clear ip nat translation, debug ip nat, nat tabel, translation table, hits, misses, inside global, inside local, nat verbose, nat timeout, troubleshooting, cisco]
wp: [B1-K2-W2]
related: [cisco-nat-concepten-inside-outside, cisco-nat-pat-overload, cisco-nat-troubleshooting, cisco-show-commandos-spiekbrief]
rights: Privileged EXEC (enable) voor show; clear en debug vereisen privilege 15
status: practice
errorcodes: []
source: Cisco IOS IP Addressing Services Command Reference | https://www.cisco.com/ | unverified | niet live gecontroleerd; uitvoerformaat per IOS-versie controleren
---

## Doel

Bij NAT-problemen wil je zien of er vertalingen ontstaan en welke interfaces als inside of outside zijn gemarkeerd. Twee commando's geven dat inzicht: `show ip nat translations` (de tabel) en `show ip nat statistics` (de tellers en de configuratie in samenvatting).

## De vertalingstabel

```cisco safe
show ip nat translations
show ip nat translations verbose
```

Voorbeelduitvoer bij PAT (de adressen zijn voorbeeldwaarden):

```text output
Pro Inside global         Inside local          Outside local         Outside global
tcp 203.0.113.2:1024      192.168.10.21:51522   198.51.100.10:443     198.51.100.10:443
udp 203.0.113.2:1025      192.168.10.21:60113   198.51.100.53:53      198.51.100.53:53
icmp 203.0.113.2:7        192.168.10.30:7       198.51.100.10:7       198.51.100.10:7
```

| Kolom | Betekenis |
|---|---|
| Pro | Protocol (tcp, udp, icmp). Bij statische NAT zonder poorten staat er `---`. |
| Inside global | Hoe het inside-apparaat er voor de buitenwereld uitziet (publiek adres, bij PAT met poort). |
| Inside local | Het echte (privé)adres van het inside-apparaat. |
| Outside local | Hoe het externe apparaat er vanaf de inside uitziet. |
| Outside global | Het echte adres van het externe apparaat. |

Zonder outside-NAT zijn outside local en outside global gelijk. Meer over de vier termen staat in het concept-artikel over inside en outside.

Met `verbose` zie je ook de resterende levensduur en de vlaggen per vertaling. Dynamische vertalingen verlopen vanzelf; statische blijven staan.

## De statistieken

```cisco safe
show ip nat statistics
```

Voorbeelduitvoer (opmaak verschilt per versie):

```text output
Total active translations: 3 (1 static, 2 dynamic; 2 extended)
Outside interfaces:
  GigabitEthernet0/1
Inside interfaces:
  GigabitEthernet0/0.10, GigabitEthernet0/0.20
Hits: 1250  Misses: 14
Expired translations: 9
Dynamic mappings:
-- Inside Source
[Id: 1] access-list NAT-INSIDE interface GigabitEthernet0/1 refcount 2
```

Waar let je op?

- **Outside interfaces / Inside interfaces**: staat de WAN-poort bij outside en staan de LAN-poorten bij inside? Een omgewisselde markering is de meest voorkomende fout.
- **Hits** tellen pakketten die een bestaande vertaling gebruikten. **Misses** zijn pakketten waarvoor een nieuwe vertaling moest worden aangemaakt (of waarvoor geen vertaling kon komen). Een snel oplopende `Misses` zonder nieuwe regels in de tabel wijst op een ACL die niet matcht of een uitgeputte pool.
- **Dynamic mappings**: laat zien welke ACL en welke pool of interface zijn gekoppeld. Een ACL-naam die hier niet klopt met je configuratie betekent dat je de verkeerde ACL aan NAT hebt gehangen.

## Tabel opschonen

```cisco change admin
clear ip nat translation *
```

> [!LET OP] `clear ip nat translation *` verwijdert ook de dynamische vertalingen van lopende sessies; die verbindingen breken. Doe dit niet op een drukke router overdag, tenzij een oude vertaling aantoonbaar het probleem is.

## Debuggen met voorzichtigheid

```cisco change admin
debug ip nat
undebug all
```

> [!WAARSCHUWING] `debug ip nat` genereert voor elk vertaald pakket een regel. Op een router met veel verkeer kan dat de CPU belasten. Zet een debug alleen kort aan en schakel hem direct weer uit met `undebug all`.

## Veelvoorkomende fouten

- De tabel is leeg: er komt geen verkeer binnen op een inside-interface, de NAT-ACL matcht het bronnetwerk niet, of er is geen `ip nat inside source`-regel.
- `Misses` loopt op en de tabel blijft leeg: controleer of de route naar de outside-interface bestaat en of `ip nat inside` en `ip nat outside` op de juiste interfaces staan.
- Vertalingen zijn er wel maar internet werkt niet: het probleem zit dan buiten NAT (routering, ISP, DNS). Zie het troubleshoot-artikel.

## Controle achteraf

Start vanaf een client een ping of een webverzoek naar een extern adres en kijk daarna of er een nieuwe regel in `show ip nat translations` staat. Zo bewijs je dat NAT verkeer vertaalt.

---
id: cisco-acl-scenarios-voorbeelden
title: Cisco ACL-voorbeelden voor typische scenario's
category: cisco
subcategory: ACL
description: Kant-en-klare uitgebreide ACL's voor veelvoorkomende situaties: gastnetwerk isoleren, alleen web naar een server toestaan, WAN-ingang beveiligen, ICMP beperken, Telnet blokkeren en printertoegang beperken, met uitleg waarom de regelvolgorde zo is.
kind: reference
platform: Cisco IOS en IOS XE (router of layer-3-switch)
version: IOS 15.x en IOS XE; syntaxis per versie controleren
difficulty: gevorderd
tech: [Cisco IOS, ACL, Extended ACL]
tags: [acl voorbeelden, extended acl, gastnetwerk, guest vlan, isoleren, established, wan acl, ingress filtering, rfc1918, icmp filter, telnet blokkeren, printer, web server, permit tcp, deny ip, log, scenario, firewall regels, cisco]
wp: [B1-K2-W1, P2-K2-W1]
related: [cisco-acl-extended-regels-en-volgorde, cisco-acl-wildcard-masker-rekenen, cisco-acl-troubleshooting, cisco-acl-vty-access-class, cisco-nat-pat-overload]
rights: Privileged EXEC (enable); configuratiemodus voor wijzigingen
status: practice
errorcodes: []
source: Cisco IOS Security Configuration Guide (IP Access Lists) | https://www.cisco.com/ | unverified | niet live gecontroleerd; syntaxis per platform en IOS-versie controleren
---

## Doel

Een uitgebreide ACL beslist per regel op protocol, bron, bestemming en poort. De voorbeelden hieronder gaan uit van één adresplan; pas de adressen aan voor je eigen netwerk.

| VLAN | Netwerk | Gateway (router) |
|---|---|---|
| 10 Kantoor | 192.168.10.0/24 | 192.168.10.1 |
| 20 Gast | 192.168.20.0/24 | 192.168.20.1 |
| 30 Servers | 192.168.30.0/24 | 192.168.30.1 |

Webserver: 192.168.30.10. Printer: 192.168.10.40. WAN-adres van de router: 203.0.113.2 (documentatiebereik, voorbeeldwaarde).

> [!LET OP] Een ACL wordt van boven naar beneden gelezen; de eerste treffer wint. Aan het einde staat altijd een onzichtbare `deny ip any any`. Zet specifieke regels boven algemene regels.

## Scenario 1: gastnetwerk mag alleen naar internet

Doel: gasten krijgen DHCP en bereiken internet, maar geen enkel intern netwerk. De ACL staat inkomend op de gast-interface (dichtbij de bron).

```cisco change admin
ip access-list extended GAST-IN
 remark Gast: DHCP toestaan
 permit udp any eq bootpc any eq bootps
 remark Gast: DNS naar publieke resolvers
 permit udp 192.168.20.0 0.0.0.255 any eq domain
 permit tcp 192.168.20.0 0.0.0.255 any eq domain
 remark Gast: niets naar privenetwerken
 deny ip any 10.0.0.0 0.255.255.255
 deny ip any 172.16.0.0 0.15.255.255
 deny ip any 192.168.0.0 0.0.255.255
 remark Gast: de rest (internet) mag
 permit ip any any
!
interface GigabitEthernet0/0.20
 ip access-group GAST-IN in
```

Let op de volgorde: de DNS-regels staan boven de `deny` voor 192.168.0.0/16 en laten DNS naar elk adres toe. Een DNS-vraag naar een intern adres komt dus ook door; wil je dat niet, zet dan eerst een `deny` voor de interne DNS-server. Gasten gebruiken in dit voorbeeld een publieke resolver.

## Scenario 2: alleen web naar de webserver vanaf het kantoor

```cisco change admin
ip access-list extended SERVERS-OUT
 remark Kantoor mag HTTP en HTTPS naar de webserver
 permit tcp 192.168.10.0 0.0.0.255 host 192.168.30.10 eq www
 permit tcp 192.168.10.0 0.0.0.255 host 192.168.30.10 eq 443
 deny ip any any log
!
interface GigabitEthernet0/0.30
 ip access-group SERVERS-OUT out
```

Een uitgaande ACL op de server-interface filtert verkeer richting de servers. Antwoorden van de server naar de clients lopen via de andere richting en worden door deze ACL niet geraakt. `log` bij de laatste regel schrijft elke geweigerde poging naar het log (en kost CPU; gebruik het voor korte tijd of op beperkte verkeersstromen).

## Scenario 3: WAN-interface beveiligen (inkomend)

Bij een inkomende ACL op de WAN-poort wordt de ACL gecontroleerd **voordat** NAT de bestemming vertaalt. Gebruik dus het publieke (inside global) adres als bestemming.

```cisco change admin
ip access-list extended WAN-IN
 remark Spoofing: privebereiken van buiten weigeren
 deny ip 10.0.0.0 0.255.255.255 any
 deny ip 172.16.0.0 0.15.255.255 any
 deny ip 192.168.0.0 0.0.255.255 any
 deny ip 127.0.0.0 0.255.255.255 any
 remark Antwoorden op uitgaand verkeer
 permit tcp any any established
 permit udp any eq domain any
 permit icmp any any echo-reply
 permit icmp any any unreachable
 permit icmp any any time-exceeded
 remark Gepubliceerde webserver (statische NAT naar 192.168.30.10)
 permit tcp any host 203.0.113.2 eq www
 permit tcp any host 203.0.113.2 eq 443
 deny ip any any log
!
interface GigabitEthernet0/1
 ip access-group WAN-IN in
```

> [!WAARSCHUWING] `permit tcp any any established` laat elk TCP-segment met ACK of RST door. Het is geen echte stateful firewall; een aanvaller kan zulke pakketten zelf maken. Voor serieuze bescherming is een stateful firewall of de zone-based firewall van IOS nodig.

## Scenario 4: ICMP beperken

Ping naar binnen blokkeren maar de belangrijke foutmeldingen laten staan (zodat Path MTU Discovery blijft werken):

```cisco change admin
ip access-list extended ICMP-BEPERKEN
 permit icmp any any echo-reply
 permit icmp any any unreachable
 permit icmp any any time-exceeded
 deny icmp any any echo
 permit ip any any
```

## Scenario 5: Telnet blokkeren, de rest toestaan

```cisco change admin
ip access-list extended GEEN-TELNET
 deny tcp any any eq telnet
 permit ip any any
```

## Scenario 6: printer alleen bereikbaar voor het kantoor

Poort 9100 (raw printing) en 631 (IPP) zijn gangbaar voor netwerkprinters; controleer welke poort jouw printer gebruikt.

```cisco change admin
ip access-list extended PRINTER-IN
 permit tcp 192.168.10.0 0.0.0.255 host 192.168.10.40 eq 9100
 permit tcp 192.168.10.0 0.0.0.255 host 192.168.10.40 eq 631
 deny ip any host 192.168.10.40 log
 permit ip any any
```

## Controle achteraf

```cisco safe
show access-lists
show ip interface GigabitEthernet0/0.20
```

Voorbeelduitvoer (opmaak verschilt per versie):

```text output
Extended IP access list GAST-IN
    10 permit udp any eq bootpc any eq bootps (12 matches)
    20 permit udp 192.168.20.0 0.0.0.255 any eq domain (40 matches)
    30 permit tcp 192.168.20.0 0.0.0.255 any eq domain
    40 deny ip any 10.0.0.0 0.255.255.255
    70 permit ip any any (310 matches)
```

Test vanuit een gastclient: een ping naar 192.168.10.1 moet falen, een bezoek aan een publieke website moet werken. De tellers laten zien welke regel raakt.

## Veelvoorkomende fouten

- Een brede `permit ip any any` te vroeg: de latere `deny`-regels worden dan nooit bereikt.
- DHCP geblokkeerd op een inkomende ACL: clients krijgen dan 169.254.x.x. De DHCP-regel moet vroeg in de ACL staan.
- Verkeerde richting (`in` of `out`) op de interface: bepaal de richting vanuit de router, niet vanuit de client.
- Het privé-adres gebruiken in plaats van het WAN-adres: bij inkomende ACL's op de buitenkant geldt het adres vóór NAT.

---
id: cisco-dhcp-pool-reserveringen-conflicten
title: Cisco DHCP-server verdiepen: reserveringen, opties, conflicten en uitschakelen
category: cisco
subcategory: DHCP
description: DHCP-pool op een Cisco router of switch uitwerken met excluded-address, lease, DNS en domeinnaam, een reservering per MAC, optie 150, en controle met show ip dhcp binding, pool, conflict en statistics.
kind: procedure
platform: Cisco IOS en IOS XE (router of layer-3-switch)
version: IOS 15.x en IOS XE; syntaxis per versie controleren
difficulty: gemiddeld
tech: [Cisco IOS, DHCP]
tags: [ip dhcp pool, ip dhcp excluded-address, default-router, dns-server, lease, option 150, reservering, manual binding, hardware-address, show ip dhcp binding, show ip dhcp conflict, service dhcp, dhcp server, dhcp pool, cisco, adressen uitdelen]
wp: [B1-K2-W1, B1-K2-W2]
related: [cisco-dhcp-server-relay-ip-helper, dhcp-dora, dhcp-opties-lease-gedrag, dhcp-scope-uitputting-diagnose, dhcp-probleem-169-254-diagnosepad]
rights: Privileged EXEC (enable); configuratiemodus voor wijzigingen
status: practice
errorcodes: []
source: Cisco IOS IP Addressing Services Configuration Guide (DHCP) | https://www.cisco.com/ | unverified | niet live gecontroleerd; syntaxis per platform en IOS-versie controleren
source: RFC 2131 Dynamic Host Configuration Protocol | https://www.rfc-editor.org/rfc/rfc2131 | official | niet live gecontroleerd (2026-12)
---

## Doel

Een Cisco router (of layer-3-switch) kan DHCP-server zijn voor kleine netwerken. Dit artikel gaat dieper dan de basis: welke adressen je uitsluit, welke opties je meegeeft, hoe je een vast adres reserveert en hoe je conflicten vindt. Voor de relay (`ip helper-address`) zie het aparte artikel.

## Volgorde van werken

1. Sluit eerst de adressen uit die niet uitgedeeld mogen worden (gateway, servers, printers, switches).
2. Maak per netwerk een pool.
3. Controleer of `service dhcp` aanstaat (standaard aan in de meeste versies).
4. Test met een client en controleer de bindings.

## Adressen uitsluiten

```cisco change admin
ip dhcp excluded-address 192.168.10.1 192.168.10.20
ip dhcp excluded-address 192.168.10.40
```

De eerste regel sluit een bereik uit (.1 t/m .20), de tweede één adres. Zonder uitsluiting kan de router het adres van zijn eigen interface of van een printer uitdelen en ontstaat een adresconflict.

## Pool met standaardopties

```cisco change admin
ip dhcp pool KANTOOR
 network 192.168.10.0 255.255.255.0
 default-router 192.168.10.1
 dns-server 192.168.30.10 9.9.9.9
 domain-name kantoor.example.local
 lease 7
```

- `network` bepaalt het bereik waaruit wordt uitgedeeld. De router kiest de pool die past bij het interface-adres waarop het verzoek binnenkomt (of bij het relay-adres van een `ip helper-address`).
- `default-router` is de gateway die clients ontvangen.
- `lease 7` is zeven dagen. Voor een gastnetwerk kies je korter, bijvoorbeeld `lease 0 4` (0 dagen, 4 uur).
- Een pool zonder uitgesloten adressen deelt het hele subnet uit, inclusief adressen die al in gebruik zijn.

## Reservering voor één apparaat

Een vast adres per MAC regel je met een aparte pool met de opdracht `host`:

```cisco change admin
ip dhcp pool PRINTER-HR
 host 192.168.10.41 255.255.255.0
 hardware-address aabb.cc00.1234 ethernet
 default-router 192.168.10.1
```

> [!VERIFIEER] De opdracht `hardware-address` met `ethernet`, en `client-identifier` voor apparaten die een eigen client-ID sturen, kunnen per apparaat en IOS-versie verschillen. Controleer de syntaxis in de documentatie van het gebruikte platform voor je het in productie zet.

Sluit het gereserveerde adres ook uit het algemene bereik (met `ip dhcp excluded-address`), zodat het niet aan een ander apparaat wordt gegeven.

## Optie 150 voor IP-telefoons

Cisco IP-telefoons zoeken hun TFTP-server (voor configuratie) via optie 150:

```cisco change admin
ip dhcp pool TELEFOON
 network 192.168.40.0 255.255.255.0
 default-router 192.168.40.1
 option 150 ip 192.168.30.20
```

## Controle achteraf

```cisco safe
show ip dhcp binding
show ip dhcp pool
show ip dhcp conflict
show ip dhcp server statistics
```

Voorbeelduitvoer van `show ip dhcp binding` (opmaak verschilt per versie):

```text output
IP address      Client-ID/Hardware address   Lease expiration        Type
192.168.10.21   0100.5056.a1b2.c3            Dec 08 2026 09:12 AM    Automatic
```

In `show ip dhcp pool` zie je het aantal gebruikte en beschikbare adressen. Staat het aantal beschikbare adressen op nul, dan is de pool uitgeput.

`show ip dhcp conflict` toont adressen die de router **niet** meer uitdeelt omdat ze in gebruik bleken (via een ping-controle voor het uitdelen of een gedetecteerd conflict). Zijn de conflicten opgelost, dan maak je ze vrij:

```cisco change admin
clear ip dhcp conflict *
```

Een binding verwijderen (de client krijgt dan bij de volgende aanvraag een nieuw adres) kan zo:

```cisco change admin
clear ip dhcp binding 192.168.10.21
```

## DHCP-server uitzetten

Als een andere server DHCP doet:

```cisco change admin
no service dhcp
```

> [!LET OP] Op sommige versies schakelt `no service dhcp` ook de DHCP-relayfunctie uit. Controleer na het uitzetten of clients nog een adres krijgen als je `ip helper-address` gebruikt.

## Veelvoorkomende fouten

- Clients krijgen een adres uit een verkeerde pool: er staat een tweede pool met een overlappend netwerk, of de interface heeft een verkeerd IP-adres.
- Adresconflict met de gateway of een server: het adres is niet met `ip dhcp excluded-address` uitgesloten.
- Pool uitgeput bij een gastnetwerk: kort de lease in of vergroot het netwerk.
- Clients krijgen 169.254.x.x: de router ontvangt het DHCP-verzoek niet (VLAN, trunk, ACL of relay-instelling).

---
id: cisco-ntp-configuratie-authenticatie
title: Cisco NTP configureren: client, master, authenticatie en controle
category: cisco
subcategory: NTP
description: Tijdsynchronisatie op Cisco IOS opzetten: ntp server, tijdzone en zomertijd, een router als lokale tijdbron met ntp master, optionele MD5-authenticatie en controle met show ntp status en associations.
kind: procedure
platform: Cisco IOS en IOS XE (router en switch)
version: IOS 15.x en IOS XE; syntaxis per versie controleren
difficulty: gemiddeld
tech: [Cisco IOS, NTP]
tags: [ntp, ntp server, ntp master, ntp authenticate, ntp source, clock timezone, summer-time, show ntp status, show ntp associations, stratum, tijdsynchronisatie, klok, logging timestamps, cisco, synchronized]
wp: [B1-K2-W1, B1-K2-W2]
related: [cisco-logging-klok-ntp, cisco-syslog-severity-logging-host, windows-time-w32tm-ntp-domein, cisco-show-commandos-spiekbrief]
rights: Privileged EXEC (enable); configuratiemodus voor wijzigingen
status: practice
errorcodes: []
source: RFC 5905 Network Time Protocol Version 4 | https://www.rfc-editor.org/rfc/rfc5905 | official | niet live gecontroleerd (2026-12)
source: Cisco IOS Network Management Command Reference (NTP) | https://www.cisco.com/ | unverified | niet live gecontroleerd; syntaxis per platform en IOS-versie controleren
---

## Doel

Een juiste klok is nodig om logregels van verschillende apparaten te kunnen vergelijken, voor certificaten en voor tijdgebonden functies. Op Cisco IOS stel je NTP in zodat apparaten hun tijd van één betrouwbare bron halen.

## Stap 1: tijdzone en zomertijd

NTP levert UTC; de tijdzone bepaalt wat je op het apparaat ziet. Voor Nederland (CET, UTC+1, met zomertijd):

```cisco change admin
clock timezone CET 1
clock summer-time CEST recurring last Sun Mar 2:00 last Sun Oct 3:00
```

Controleer daarna met `show clock detail`.

## Stap 2: NTP-server instellen (client)

```cisco change admin
ntp server 192.0.2.10
ntp server 192.0.2.11
ntp source Loopback0
```

- Gebruik bij voorkeur twee of meer bronnen; met één bron is er geen vergelijking mogelijk.
- `192.0.2.x` is een voorbeeldadres; vervang het door een interne tijdserver of een externe NTP-server.
- Een hostnaam werkt alleen als DNS is ingesteld (`ip name-server` en `ip domain-lookup`).
- `ntp source` bepaalt van welke interface de verzoeken komen; handig als de server op bronadres filtert. De interface (hier Loopback0) moet bestaan en een IP-adres hebben.

## Een router als lokale tijdbron (lab)

In een lab zonder internet kan een router tijd uitdelen op basis van zijn eigen klok:

```cisco change admin
ntp master 3
```

Het getal is het stratum dat de router aan zichzelf toekent. Andere apparaten gebruiken hem dan als `ntp server`.

> [!LET OP] Gebruik `ntp master` niet in productie naast een echte tijdbron. Een apparaat met een eigen, onbetrouwbare klok kan andere apparaten de verkeerde tijd geven.

## Optioneel: authenticatie met MD5

Authenticatie voorkomt dat een apparaat tijd accepteert van een onbekende bron.

```cisco change admin
ntp authenticate
ntp authentication-key 1 md5 VERVANG-DIT-GEHEIM
ntp trusted-key 1
ntp server 192.0.2.10 key 1
```

De server moet dezelfde sleutel (zelfde nummer en tekst) hebben. Een sleutel die niet overeenkomt leidt ertoe dat de client niet synchroniseert.

> [!INFO] MD5 is een oudere methode. Nieuwere IOS-versies ondersteunen mogelijk ook andere hashes; controleer wat jouw versie aanbiedt voor je een nieuw ontwerp maakt.

## Controle achteraf

```cisco safe
show ntp status
show ntp associations
show clock detail
```

Voorbeelduitvoer van een gesynchroniseerd apparaat (opmaak verschilt per versie):

```text output
Clock is synchronized, stratum 3, reference is 192.0.2.10
```

Bij een apparaat dat nog niet synchroon is staat er `Clock is unsynchronized`. In `show ntp associations` herken je de gekozen bron aan een `*` vóór het adres; een `~` betekent dat de bron is geconfigureerd, een `+` dat hij een goede kandidaat is.

Het duurt na de eerste configuratie enkele minuten voor een apparaat gesynchroniseerd meldt. Wacht dus even voor je conclusies trekt.

## Veelvoorkomende fouten

- Firewall of ACL blokkeert UDP-poort 123 tussen apparaat en tijdserver.
- De tijdserver is niet bereikbaar via de interface van `ntp source`.
- Tijd lijkt een uur of twee uur af: de tijdzone of zomertijd is niet of verkeerd ingesteld, terwijl NTP zelf klopt.
- De klok staat ver af (bijvoorbeeld na een lege batterij): NTP corrigeert soms niet bij een zeer groot verschil. Zet dan eenmalig de klok handmatig met `clock set` in de privileged EXEC-modus en laat NTP daarna bijwerken.

---
id: cisco-syslog-severity-logging-host
title: Cisco syslog: logging host, severity-levels en logbuffer
category: cisco
subcategory: Logging
description: Logging op Cisco IOS inrichten: de acht severity-levels, logging host naar een syslog-server, logging buffered, console en monitor, tijdstempels en het formaat van een logregel lezen.
kind: reference
platform: Cisco IOS en IOS XE (router en switch)
version: IOS 15.x en IOS XE; syntaxis per versie controleren
difficulty: beginner
tech: [Cisco IOS, syslog]
tags: [syslog, logging host, logging trap, logging buffered, logging console, logging monitor, terminal monitor, severity, severity level, emergencies, alerts, critical, errors, warnings, notifications, informational, debugging, service timestamps, show logging, udp 514, cisco, logregel]
wp: [B1-K2-W2, P2-K2-W2]
related: [cisco-logging-klok-ntp, cisco-ntp-configuratie-authenticatie, cisco-show-commandos-spiekbrief, cisco-device-hardening-checklist]
rights: Privileged EXEC (enable); configuratiemodus voor wijzigingen
status: practice
errorcodes: []
source: RFC 5424 The Syslog Protocol | https://www.rfc-editor.org/rfc/rfc5424 | official | niet live gecontroleerd (2026-12)
source: Cisco IOS Network Management Command Reference (logging) | https://www.cisco.com/ | unverified | niet live gecontroleerd; syntaxis per platform en IOS-versie controleren
---

## Doel

Een Cisco-apparaat schrijft gebeurtenissen weg als logregels: een interface die omhoog of omlaag gaat, een gewijzigde configuratie, een mislukte login. Je bepaalt waar die regels naartoe gaan en hoe gedetailleerd. Syslog is de standaard manier om ze naar een centrale server te sturen.

## De acht severity-levels

Lager getal is ernstiger. Een instelling op een level omvat dat level en alle ernstiger levels.

| Nummer | Naam | Typisch voorbeeld |
|---|---|---|
| 0 | emergencies | systeem onbruikbaar |
| 1 | alerts | directe actie nodig |
| 2 | critical | kritieke toestand |
| 3 | errors | foutmeldingen |
| 4 | warnings | waarschuwingen |
| 5 | notifications | normale maar belangrijke gebeurtenis (bijvoorbeeld een interface die omhoog komt) |
| 6 | informational | informatieve berichten |
| 7 | debugging | uitvoer van debug-commando's |

Wat de standaardwaarde is verschilt per bestemming en versie; controleer het met `show logging`.

## Het formaat van een logregel

```text output
Dec  1 09:15:02.123: %LINK-3-UPDOWN: Interface GigabitEthernet0/1, changed state to down
Dec  1 09:15:03.125: %LINEPROTO-5-UPDOWN: Line protocol on Interface GigabitEthernet0/1, changed state to down
```

Een regel heeft de vorm `%FACILITY-SEVERITY-MNEMONIC: tekst`. In het voorbeeld is `LINK` de facility, `3` de severity (errors) en `UPDOWN` de mnemonic. Aan het getal zie je meteen hoe ernstig het bericht is.

## Tijdstempels aanzetten

Zonder tijdstempel is een logregel moeilijk te plaatsen. Zet ze aan met datum, tijd en milliseconden:

```cisco change admin
service timestamps log datetime msec localtime show-timezone
service timestamps debug datetime msec localtime show-timezone
```

Zorg ook dat de klok klopt (zie het NTP-artikel); een tijdstempel is alleen nuttig als de tijd correct is.

## Naar een syslog-server sturen

```cisco change admin
logging host 192.168.99.10
logging trap informational
logging source-interface Loopback0
```

- `logging host` zet de syslog-server; berichten gaan standaard via UDP-poort 514.
- `logging trap informational` stuurt level 6 en lager (dus 0 t/m 6) naar de server. Wil je minder verkeer, kies dan `warnings`.
- `logging source-interface` zorgt dat het bronadres altijd hetzelfde is, handig voor filters en herkenning op de server.

> [!INFO] Klassiek syslog via UDP is onbetrouwbaar: berichten kunnen zonder melding verloren gaan. Sommige platformen ondersteunen ook TCP of TLS; controleer dat voor jouw versie.

## Lokaal bewaren in het geheugen

```cisco change admin
logging buffered 16384 informational
```

Het getal is de buffergrootte in bytes. Het buffer is een rondlopend geheugen: oude regels verdwijnen als het vol is, en na een herstart is alles weg.

## Console en vty

```cisco change admin
logging console warnings
logging monitor informational
```

Zet de consolelogging niet te hoog: bij veel berichten kan een lage consolesnelheid de router vertragen. Met `no logging console` zet je de consolelogging uit. Op een telnet- of SSH-sessie zie je logberichten pas na `terminal monitor`:

```cisco safe
terminal monitor
terminal no monitor
```

Zet in de line-configuratie `logging synchronous` zodat logregels niet midden in wat je typt komen:

```cisco change admin
line console 0
 logging synchronous
line vty 0 4
 logging synchronous
```

## Controle achteraf

```cisco safe
show logging
```

De eerste regels tonen welke bestemmingen aan staan (console, monitor, buffer, trap) met het level en het aantal berichten. Onderaan staan de berichten in het buffer, de nieuwste onderaan.

Test het doorsturen: ga in configuratiemodus naar een interface en terug, en kijk of de server een regel ontvangt.

## Veelvoorkomende fouten

- Er komt niets op de syslog-server: UDP 514 wordt geblokkeerd, het bronadres is onbekend bij de server, of `logging trap` staat te streng.
- Berichten zonder datum: `service timestamps` is niet gezet.
- Debug-uitvoer verschijnt niet op de server: debug-berichten zijn level 7; `logging trap debugging` is nodig en geeft veel verkeer.
- Het buffer is te klein: belangrijke regels zijn al overschreven voor je ze leest.

> [!WAARSCHUWING] Logregels bevatten soms gevoelige informatie, zoals gebruikersnamen of IP-adressen. Beveilig de syslog-server en beperk wie erbij kan.

---
id: cisco-snmp-v2c-v3-basis-waarschuwingen
title: Cisco SNMP: v2c en v3 basis en de beveiligingsrisico's
category: cisco
subcategory: Beheer
description: SNMP op Cisco IOS instellen voor monitoring: v2c community met ACL, traps naar een beheerserver, de basis van SNMPv3, en waarom community-strings als public en private en schrijfrechten gevaarlijk zijn.
kind: procedure
platform: Cisco IOS en IOS XE (router en switch)
version: IOS 15.x en IOS XE; syntaxis per versie controleren
difficulty: gemiddeld
tech: [Cisco IOS, SNMP]
tags: [snmp, snmp-server community, snmpv2c, snmpv3, community string, read-only, read-write, snmp-server host, traps, snmp-server enable traps, snmp-server group, snmp-server user, authpriv, monitoring, udp 161, udp 162, public, private, cisco, nms]
wp: [B1-K2-W2, P2-K2-W1]
related: [snmp-concept, cisco-snmpv3-polling-configureren, cisco-device-hardening-checklist, cisco-acl-standaard-genummerd-benoemd]
rights: Privileged EXEC (enable); configuratiemodus voor wijzigingen
status: practice
errorcodes: []
source: RFC 3411 Architecture for SNMP Management Frameworks | https://www.rfc-editor.org/rfc/rfc3411 | official | niet live gecontroleerd (2026-12)
source: Cisco IOS Network Management Command Reference (snmp-server) | https://www.cisco.com/ | unverified | niet live gecontroleerd; syntaxis per platform en IOS-versie controleren
---

## Doel

SNMP laat een monitoringsysteem (NMS) gegevens van een Cisco-apparaat ophalen, zoals interfaceverkeer, CPU en geheugen, en laat het apparaat meldingen (traps) sturen. Dit artikel laat de basis van v2c en v3 zien en benadrukt wat er misgaat als je SNMP slordig inricht. Voor een uitgewerkte v3-polling zie het aparte artikel.

## Verschillen in het kort

| Versie | Beveiliging | Advies |
|---|---|---|
| v1 | community-string in leesbare tekst | niet meer gebruiken |
| v2c | community-string in leesbare tekst | alleen read-only, met ACL, in een afgeschermd beheernetwerk |
| v3 | gebruikersnaam, authenticatie en optioneel versleuteling | voorkeur voor alles dat niet strikt v2c moet zijn |

## SNMPv2c: read-only met ACL

Maak eerst een ACL die alleen de monitoringserver toelaat:

```cisco change admin
ip access-list standard SNMP-NMS
 permit host 192.168.99.10
 deny any log
```

Koppel daarna de community aan die ACL:

```cisco change admin
snmp-server community EenLangUniekGeheim RO SNMP-NMS
snmp-server location Kantoor-Serverkast-1
snmp-server contact beheer@example.local
```

- `RO` staat voor read-only. `RW` (schrijfrechten) geeft iemand die de string kent de mogelijkheid configuratie te wijzigen. Gebruik `RW` niet, tenzij je het echt nodig hebt en de toegang hard beperkt is.
- Gebruik nooit `public` of `private`; dat zijn de eerste waarden die een aanvaller probeert.
- De community-string reist onversleuteld over het netwerk en staat leesbaar in de configuratie.

## Traps naar een beheerserver

```cisco change admin
snmp-server host 192.168.99.10 version 2c EenLangUniekGeheim
snmp-server enable traps snmp linkdown linkup
snmp-server enable traps config
```

Een trap is een melding die het apparaat zelf verstuurt (UDP-poort 162). Welke traptypen beschikbaar zijn, hangt af van platform en versie; met `snmp-server enable traps ?` zie je de lijst.

## SNMPv3: gebruiker met authenticatie en versleuteling

```cisco change admin
snmp-server group BEHEER-GROEP v3 priv read LEZEN-VIEW
snmp-server view LEZEN-VIEW iso included
snmp-server user nmsmonitor BEHEER-GROEP v3 auth sha VERVANG-AUTH-WACHTWOORD priv aes 128 VERVANG-PRIV-WACHTWOORD
```

`priv` betekent authenticatie en versleuteling (authPriv). In de configuratie zie je de wachtwoorden daarna niet terug; ze zijn omgezet naar een sleutel. De ondersteunde algoritmen verschillen per versie.

> [!VERIFIEER] Controleer voor jouw platform of SHA en AES 128 worden ondersteund en of sterkere varianten (SHA-256, AES 256) beschikbaar zijn. De exacte `snmp-server user`-syntaxis verschilt tussen IOS-versies.

## Controle achteraf

```cisco safe
show snmp
show snmp community
show snmp user
show snmp group
```

`show snmp` laat onder meer het aantal ontvangen verzoeken en fouten zien (bijvoorbeeld bad community names). Test vanaf de monitoringserver met een SNMP-tool, bijvoorbeeld een `snmpwalk` van de systeemgroep, en kijk of de tellers oplopen.

## Veelvoorkomende fouten

- De NMS krijgt geen antwoord: de ACL laat het bronadres van de NMS niet toe, of UDP 161 wordt onderweg geblokkeerd.
- `bad community names` loopt op in `show snmp`: een apparaat of scanner gebruikt een onjuiste string.
- Traps komen niet aan: `snmp-server host` ontbreekt, het traptype staat niet aan, of UDP 162 wordt geblokkeerd.
- Een v3-gebruiker mislukt: auth- of priv-wachtwoord of algoritme verschilt tussen apparaat en NMS.

> [!GEVAAR] Een SNMP-community met schrijfrechten (`RW`) die erg voorspelbaar is (`private`) geeft een aanvaller mogelijk volledige controle over het apparaat. Controleer bestaande configuraties met `show running-config | include snmp` en verwijder onnodige communities met `no snmp-server community NAAM`.

---
id: cisco-ssh-inschakelen-stap-voor-stap
title: SSH inschakelen op Cisco IOS en Telnet uitzetten
category: cisco
subcategory: Beheer
description: Stap voor stap SSH versie 2 op een Cisco router of switch inschakelen: hostname, domeinnaam, RSA-sleutel, gebruiker, vty-lijnen op alleen SSH, en controleren met show ip ssh en show ssh.
kind: procedure
platform: Cisco IOS en IOS XE (router en switch met crypto-image)
version: IOS 15.x en IOS XE; crypto-imagevereiste per platform controleren
difficulty: beginner
tech: [Cisco IOS, SSH]
tags: [ssh, ssh versie 2, ip ssh version 2, crypto key generate rsa, ip domain-name, line vty, transport input ssh, telnet uitzetten, username, login local, show ip ssh, show ssh, beheer, remote beheer, cisco, rsa sleutel]
wp: [B1-K2-W1, P2-K2-W1]
related: [cisco-ssh-aaa-tacacs-radius-beheer, cisco-line-vty-console-beveiligen, cisco-aaa-lokaal-username-privilege, ssh-hardening, cisco-acl-vty-access-class]
rights: Privileged EXEC (enable); configuratiemodus voor wijzigingen
status: practice
errorcodes: []
source: RFC 4253 The Secure Shell (SSH) Transport Layer Protocol | https://www.rfc-editor.org/rfc/rfc4253 | official | niet live gecontroleerd (2026-12)
source: Cisco IOS Security Configuration Guide (Secure Shell) | https://www.cisco.com/ | unverified | niet live gecontroleerd; syntaxis per platform en IOS-versie controleren
---

## Doel

Telnet stuurt gebruikersnaam, wachtwoord en commando's onversleuteld over het netwerk. SSH versleutelt de verbinding. Dit artikel zet SSH versie 2 aan en laat Telnet uit.

## Voorwaarden

- Een IOS-image met crypto-ondersteuning (sommige oude of beperkte images missen SSH).
- Een IP-adres op een interface waarmee je het apparaat kunt bereiken.
- Een hostname en een domeinnaam: de RSA-sleutel wordt daaruit opgebouwd.

## Stap 1: hostname en domeinnaam

```cisco change admin
hostname R1
ip domain-name kantoor.example.local
```

## Stap 2: RSA-sleutel genereren

```cisco change admin
crypto key generate rsa modulus 2048
```

Een sleutel van minimaal 2048 bits wordt aanbevolen; SSH versie 2 vereist een sleutel van minimaal 768 bits, maar kleine sleutels zijn zwak. Het genereren duurt op een klein apparaat enkele seconden tot een minuut. Als er al een sleutel bestaat, vraagt IOS of je hem wilt vervangen.

## Stap 3: SSH versie 2 en tijdslimieten

```cisco change admin
ip ssh version 2
ip ssh time-out 60
ip ssh authentication-retries 3
```

## Stap 4: lokale gebruiker

```cisco change admin
username beheer privilege 15 secret VERVANG-DIT-WACHTWOORD
```

Gebruik `secret` en geen `password`: een secret wordt als hash opgeslagen.

## Stap 5: vty-lijnen op alleen SSH

```cisco change admin
line vty 0 4
 login local
 transport input ssh
 exec-timeout 5 0
```

Op veel switches heeft de vty-range 0 15; stel dan `line vty 0 15` in, of beide ranges apart. Met `transport input ssh` wordt Telnet geweigerd.

> [!WAARSCHUWING] Doe dit via de console of een bestaande sessie, en controleer dat je met SSH kunt inloggen voor je de sessie sluit. Een verkeerde `login local` zonder bestaande gebruiker kan je buitensluiten.

## Stap 6: opslaan

```cisco change admin
copy running-config startup-config
```

## Controle achteraf

```cisco safe
show ip ssh
show ssh
show crypto key mypubkey rsa
```

Voorbeelduitvoer van `show ip ssh` (opmaak verschilt per versie):

```text output
SSH Enabled - version 2.0
Authentication timeout: 60 secs; Authentication retries: 3
```

`show ssh` toont actieve SSH-sessies. Test vanaf een client met `ssh beheer@192.168.99.1` (vervang door het beheeradres). Een Telnet-poging moet nu worden geweigerd.

## Veelvoorkomende fouten

- `crypto key generate rsa` geeft een foutmelding over de ontbrekende domeinnaam of hostname: stel eerst `hostname` en `ip domain-name` in.
- SSH start niet na het instellen: er is nog geen RSA-sleutel, of het image ondersteunt geen crypto.
- Een moderne SSH-client meldt dat er geen overeenkomende sleutelwisselmethode of hostsleutelalgoritme is: het apparaat draait oude software met alleen verouderde algoritmen. Werk de IOS-versie bij; schakel in de client alleen als tijdelijke noodgreep verouderde algoritmen in.
- Inloggen mislukt terwijl het wachtwoord klopt: de lijn staat op `login` zonder lokale gebruikersdatabase, of `aaa new-model` is aan zonder passende methodelijst.
- Verbinding wordt geweigerd: een ACL met `access-class` op de vty laat jouw bronadres niet toe.

## Opruimen of opnieuw beginnen

Een sleutel verwijderen is destructief voor SSH-toegang:

```cisco danger admin
crypto key zeroize rsa
```

> [!GEVAAR] Na `crypto key zeroize rsa` werkt SSH niet meer tot je een nieuwe sleutel hebt gegenereerd. Doe dit alleen met console-toegang bij de hand.

---
id: cisco-line-vty-console-beveiligen
title: Cisco console en vty-lijnen beveiligen
category: cisco
subcategory: Beheer
description: De beheertoegang van een Cisco-apparaat beveiligen: console en vty met login local, exec-timeout, transport input ssh, access-class, aux uitzetten en login block-for tegen wachtwoord-raden.
kind: procedure
platform: Cisco IOS en IOS XE (router en switch)
version: IOS 15.x en IOS XE; syntaxis per versie controleren
difficulty: gemiddeld
tech: [Cisco IOS, SSH, line vty]
tags: [line console 0, line vty, line aux, exec-timeout, login local, transport input ssh, access-class, login block-for, login on-failure, logging synchronous, privilege level, beheertoegang, remote access, brute force, cisco, sessietime-out]
wp: [B1-K2-W1, P2-K2-W1]
related: [cisco-ssh-inschakelen-stap-voor-stap, cisco-acl-vty-access-class, cisco-aaa-lokaal-username-privilege, cisco-device-hardening-checklist, cisco-switch-hardening]
rights: Privileged EXEC (enable); configuratiemodus voor wijzigingen
status: practice
errorcodes: []
source: Cisco IOS Security Configuration Guide (Securing the router) | https://www.cisco.com/ | unverified | niet live gecontroleerd; syntaxis per platform en IOS-versie controleren
---

## Doel

Elke manier om een Cisco-apparaat te beheren (console, vty, aux) is een mogelijke ingang. Dit artikel zorgt dat elke ingang een login vraagt, na inactiviteit afsluit en alleen toegankelijk is voor wie het hoort.

## De lijnen in het kort

| Lijn | Wat is het | Beveiliging |
|---|---|---|
| `line console 0` | Fysieke seriële console | login vragen, timeout, fysieke bescherming van het apparaat |
| `line vty 0 4` (of 0 15) | Telnet/SSH-sessies over het netwerk | alleen SSH, login local of AAA, ACL met access-class |
| `line aux 0` | Hulpingang op oudere routers | uitzetten als je hem niet gebruikt |

## Console

```cisco change admin
line console 0
 login local
 exec-timeout 5 0
 logging synchronous
```

- `login local` vraagt gebruikersnaam en wachtwoord uit de lokale gebruikersdatabase.
- `exec-timeout 5 0` sluit een inactieve sessie na 5 minuten en 0 seconden. Met `exec-timeout 0 0` verloopt de sessie nooit; dat is handig in een lab maar niet veilig in productie.
- `logging synchronous` voorkomt dat logregels midden in een commando verschijnen.

> [!LET OP] De console blijft een noodingang. Bescherm hem fysiek (afgesloten kast). Wie fysieke toegang heeft kan met wachtwoordherstel het apparaat vaak overnemen.

## Vty-lijnen

```cisco change admin
line vty 0 4
 login local
 transport input ssh
 transport output none
 exec-timeout 5 0
 access-class BEHEER-HOSTS in
 logging synchronous
```

`transport input ssh` laat alleen SSH toe. `access-class BEHEER-HOSTS in` beperkt de toegang tot de adressen in de ACL; zie het artikel over vty access-class voor het opstellen van die ACL. Heeft je apparaat meer vty-lijnen (bijvoorbeeld 0 15), configureer dan alle lijnen, anders blijft er een onbeveiligde ingang over.

## Auxiliary-poort

```cisco change admin
line aux 0
 no exec
 transport input none
```

## Bescherming tegen wachtwoord-raden

```cisco change admin
login block-for 120 attempts 3 within 60
login on-failure log
login on-success log
```

Na 3 mislukte pogingen binnen 60 seconden blokkeert de router nieuwe loginpogingen 120 seconden. Tijdens die tijd worden vty-logins geweigerd.

> [!WAARSCHUWING] `login block-for` blokkeert ook jouw eigen beheerverbindingen tijdens de blokkade. Zorg dat jouw beheerwerkplek is vrijgesteld met `login quiet-mode access-class NAAM`, of dat je via de console kunt werken.

## Controle achteraf

```cisco safe
show running-config | section line
show users
show login
```

`show users` toont wie er ingelogd is, via welke lijn en vanaf welk adres. `show login` laat zien of de quiet-mode actief is (afhankelijk van de configuratie). Test: open een SSH-sessie vanaf een toegestane host en een vanaf een niet-toegestane host; de tweede moet geweigerd worden.

## Veelvoorkomende fouten

- Alleen `line vty 0 4` ingesteld op een apparaat met 16 lijnen: lijnen 5 t/m 15 staan nog open.
- `login` zonder wachtwoord of `login local` zonder gebruiker: je kunt niet meer inloggen via vty.
- Een sessie die blijft hangen na het sluiten van het venster: stel `exec-timeout` in, of ruim hem op met `clear line vty 5` (nummer uit `show users`).
- De `access-class` verwijst naar een ACL die niet bestaat: dan wordt alle toegang toegestaan op sommige versies. Controleer altijd met een proefverbinding.

---
id: cisco-aaa-lokaal-username-privilege
title: Cisco AAA lokaal: aaa new-model, gebruikers en privilege levels
category: cisco
subcategory: Beheer
description: Lokale gebruikersdatabase op Cisco IOS inrichten met username en secret, privilege levels 0 t/m 15, aaa new-model met method lists voor authenticatie en autorisatie, en de valkuilen waarmee je jezelf buitensluit.
kind: procedure
platform: Cisco IOS en IOS XE (router en switch)
version: IOS 15.x en IOS XE; syntaxis per versie controleren
difficulty: gevorderd
tech: [Cisco IOS, AAA]
tags: [aaa, aaa new-model, aaa authentication login, aaa authorization exec, username, privilege level, privilege 15, privilege exec level, enable secret level, method list, login authentication, lokale database, local, tacacs, radius, rbac, buitengesloten, cisco]
wp: [B1-K2-W1, P2-K2-W1]
related: [cisco-ssh-aaa-tacacs-radius-beheer, cisco-ssh-inschakelen-stap-voor-stap, cisco-line-vty-console-beveiligen, cisco-enable-secret-type7-wachtwoorden]
rights: Privileged EXEC (enable); configuratiemodus voor wijzigingen
status: practice
errorcodes: []
source: Cisco IOS Security Configuration Guide (AAA) | https://www.cisco.com/ | unverified | niet live gecontroleerd; syntaxis per platform en IOS-versie controleren
---

## Doel

AAA staat voor Authentication (wie ben je), Authorization (wat mag je) en Accounting (wat deed je). Zonder `aaa new-model` gebruik je de oude `login`/`password`-methode per lijn. Met AAA werk je met method lists, die later makkelijk te koppelen zijn aan een TACACS+- of RADIUS-server. Dit artikel blijft bij AAA op lokale gebruikers.

## Privilege levels

Cisco kent 16 niveaus (0 t/m 15):

| Level | Gebruik |
|---|---|
| 0 | zeer beperkt (logout, enable, disable, help, exit) |
| 1 | gebruikers-EXEC (prompt met `>`) |
| 2-14 | vrij in te stellen met `privilege`-opdrachten |
| 15 | volledige rechten (prompt met `#`) |

## Stap 1: gebruikers aanmaken

```cisco change admin
username beheer privilege 15 secret VERVANG-DIT-WACHTWOORD
username helpdesk privilege 5 secret VERVANG-OOK-DIT
```

Gebruik `secret`, niet `password`: een secret wordt als hash opgeslagen.

## Stap 2: commando's aan een niveau koppelen (optioneel)

Laat de helpdesk een paar extra opdrachten uitvoeren, zonder alle rechten te geven:

```cisco change admin
privilege exec level 5 ping
privilege exec level 5 traceroute
```

Een gebruiker met level 5 mag dan die opdrachten gebruiken naast de commando's van lagere niveaus. Wat er precies standaard onder welk niveau valt, verschilt per versie; test het met een proefgebruiker.

Een enable-wachtwoord voor een tussenniveau stel je zo in:

```cisco change admin
enable secret level 5 VERVANG-DIT-LEVEL5-WACHTWOORD
```

## Stap 3: AAA aanzetten met method lists

```cisco change admin
aaa new-model
aaa authentication login VTY-LOGIN local
aaa authentication login CONSOLE-LOGIN local
aaa authorization exec VTY-EXEC local
!
line vty 0 4
 login authentication VTY-LOGIN
 authorization exec VTY-EXEC
 transport input ssh
!
line console 0
 login authentication CONSOLE-LOGIN
```

- `aaa new-model` activeert AAA. Direct daarna gelden de standaardregels van AAA: lijnen zonder expliciete method list gebruiken de lijst `default`.
- Een named list (`VTY-LOGIN`) wordt alleen gebruikt als je hem aan een lijn koppelt met `login authentication`.
- `aaa authorization exec ... local` zorgt dat het privilege level uit de `username`-regel wordt gebruikt, zodat een gebruiker met `privilege 15` direct in `#` komt.

> [!WAARSCHUWING] Maak **eerst** de gebruikers aan en test vervolgens met een tweede sessie voor je de eerste sluit. Na `aaa new-model` zonder werkende gebruiker kun je niet meer inloggen. Houd consoletoegang bij de hand en bewaar de configuratie pas na een geslaagde test.

> [!TIP] Voeg als terugvaloptie `none` of `enable` pas toe na afweging: `none` laat inloggen zonder wachtwoord toe en is in productie een zwak punt. Een betere terugval voor TACACS+ is `local`.

## Controle achteraf

```cisco safe
show running-config | section aaa
show running-config | include username
show privilege
show users
```

`show privilege` toont het niveau van de huidige sessie. Test met `ssh helpdesk@192.168.99.1`: je moet in `>` komen (level 5), `ping` moet werken, `configure terminal` niet. Test daarna met `beheer`: je moet direct `#` zien.

## Veelvoorkomende fouten

- Buitengesloten na `aaa new-model`: er is geen lokale gebruiker of de lijn verwijst naar een lijst die niet bestaat. Herstel via de console.
- Gebruiker met `privilege 15` komt toch in `>`: `aaa authorization exec` ontbreekt of staat niet op de lijn.
- Wachtwoord werkt niet voor `enable`: een gebruikersnaam-wachtwoord en het enable-wachtwoord zijn verschillende dingen.
- Verschillen tussen ouder en nieuwer IOS: sommige platformen laten bij `username ... secret` extra algoritmen toe; zie het artikel over secrets.

---
id: cisco-enable-secret-type7-wachtwoorden
title: Cisco enable secret versus password en de zwakte van type 7
category: cisco
subcategory: Beveiliging
description: Het verschil tussen enable password en enable secret, wat service password-encryption doet, waarom wachtwoordtype 7 geen echte beveiliging is en welke hashtypes (5, 8, 9) je op Cisco IOS ziet.
kind: concept
platform: Cisco IOS en IOS XE (router en switch)
version: IOS 15.x en IOS XE; ondersteuning voor type 8 en 9 afhankelijk van versie
difficulty: gemiddeld
tech: [Cisco IOS, wachtwoorden]
tags: [enable secret, enable password, service password-encryption, type 7, type 5, type 8, type 9, md5, scrypt, sha256, hash, vigenere, versleuteld, wachtwoordopslag, running-config, config delen, algorithm-type, cisco, wachtwoord]
wp: [B1-K2-W1, P2-K2-W1]
related: [cisco-aaa-lokaal-username-privilege, cisco-device-hardening-checklist, cisco-configuratie-opslaan-back-uppen, cisco-wachtwoordherstel-rommon-concept]
rights: Privileged EXEC (enable); configuratiemodus voor wijzigingen
status: practice
errorcodes: []
source: Cisco IOS Security Command Reference (enable secret, service password-encryption) | https://www.cisco.com/ | unverified | niet live gecontroleerd; ondersteunde algoritmen per versie controleren
---

## Doel

In een Cisco-configuratie staan wachtwoorden in verschillende vormen. Wie een configuratie deelt, back-upt of in een ticket plakt, moet weten welke vormen veilig zijn en welke bijna niets beschermen.

## Enable password versus enable secret

| Opdracht | Opslag in de configuratie | Beoordeling |
|---|---|---|
| `enable password X` | leesbare tekst (of type 7 als `service password-encryption` aan staat) | vermijden |
| `enable secret X` | hash (type 5 of sterker) | gebruiken |

Als beide zijn ingesteld, gebruikt het apparaat `enable secret`; het `enable password` doet dan niets. Gebruik daarom alleen `enable secret`.

```cisco change admin
enable secret VERVANG-DIT-WACHTWOORD
no enable password
```

Het commando `enable secret` slaat het wachtwoord op als hash, bijvoorbeeld:

```text output
enable secret 5 $1$abcd$exampleexampleexampleex
```

Dit is een voorbeeldregel, geen echte hash. Het cijfer na `secret` is het type.

## Wat doet service password-encryption?

```cisco change admin
service password-encryption
```

Dit commando versleutelt de wachtwoorden die in leesbare tekst staan (zoals `password` onder een line of `username ... password`) met **type 7**. Het is bedoeld om te voorkomen dat iemand over je schouder meeleest, niet als echte beveiliging.

> [!GEVAAR] Type 7 is een omkeerbare, eenvoudige versleuteling. Er bestaan online tools en scripts die een type 7-wachtwoord in een fractie van een seconde terugrekenen. Behandel een configuratie met type 7-wachtwoorden als een configuratie met leesbare wachtwoorden: deel hem niet, en zet hem niet in een open ticket of repository.

## De wachtwoordtypes

| Type | Betekenis | Sterkte |
|---|---|---|
| 0 | leesbare tekst | geen |
| 5 | MD5-gebaseerde hash met salt | verouderd, maar niet omkeerbaar |
| 7 | omkeerbare Cisco-versleuteling | zwak, geen bescherming |
| 8 | PBKDF2 met SHA-256 | sterker dan 5 |
| 9 | scrypt | sterker dan 5 |

Type 8 en 9 zijn beschikbaar vanaf nieuwere IOS-versies. Een voorbeeld voor het instellen van een sterker algoritme:

```cisco change admin
enable algorithm-type scrypt secret VERVANG-DIT-WACHTWOORD
username beheer privilege 15 algorithm-type scrypt secret VERVANG-OOK-DIT
```

> [!VERIFIEER] De optie `algorithm-type` bestaat niet op elke IOS-versie of elk platform. Controleer in de documentatie of jouw image type 8 en type 9 ondersteunt. Een hash van type 9 is niet terug te zetten naar een oudere versie; bewaar een back-up voordat je downgrade.

## Controle achteraf

```cisco safe
show running-config | include enable
show running-config | include username
```

Je zou `enable secret 5`, `8` of `9` moeten zien en geen `enable password` meer. Staan er nog regels als `password 7 ...` onder een line, dan gebruik je daar nog het zwakke type; stap over op `login local` met `username ... secret`.

## Veelvoorkomende fouten

- Denken dat `service password-encryption` genoeg is: het beschermt alleen tegen meelezen.
- `enable password` laten staan naast `enable secret`: verwarrend en een restrisico als iemand `enable secret` verwijdert.
- Een gekopieerde configuratie met type 7 of 5 delen in chat of ticket: ook hashes zijn aanvalsmateriaal voor offline raden.
- Een type 9-hash terugzetten op een apparaat dat het type niet kent: het wachtwoord werkt dan niet meer.

## Praktijkadvies

Gebruik lange wachtwoorden (minstens 12 tekens, liefst een zin) en een wachtwoordmanager. Gebruik AAA met individuele accounts, zodat je kunt zien wie wat deed. Haal geheimen uit configuraties voor je ze deelt.

---
id: cisco-banners-login-motd-exec
title: Cisco banners: login, motd en exec
category: cisco
subcategory: Beveiliging
description: Waarschuwingsbanners op Cisco IOS instellen met banner login, banner motd en banner exec: de delimiter, de volgorde van weergave, wat je er wel en niet in zet en hoe je controleert.
kind: procedure
platform: Cisco IOS en IOS XE (router en switch)
version: IOS 15.x en IOS XE
difficulty: beginner
tech: [Cisco IOS, banner]
tags: [banner, banner login, banner motd, banner exec, banner incoming, delimiter, waarschuwingsbanner, legal notice, autorisatie, toegang, welkomstbericht, ssh banner, cisco, melding bij inloggen]
wp: [B1-K2-W1, P2-K2-W1]
related: [cisco-device-hardening-checklist, cisco-line-vty-console-beveiligen, cisco-switch-hardening]
rights: Privileged EXEC (enable); configuratiemodus voor wijzigingen
status: practice
errorcodes: []
source: Cisco IOS Configuration Fundamentals Command Reference (banner) | https://www.cisco.com/ | unverified | niet live gecontroleerd; syntaxis per platform en IOS-versie controleren
---

## Doel

Een banner is een tekst die verschijnt als iemand verbinding maakt of inlogt. Het doel is een duidelijke waarschuwing: het apparaat is alleen voor geautoriseerd gebruik en activiteit kan worden gelogd. Een banner met een vriendelijke begroeting ("Welkom") is juist ongewenst: dat kan iemand later aanvoeren als uitnodiging.

## De soorten banners

| Banner | Wanneer getoond | Gebruik |
|---|---|---|
| `banner motd` | bij het starten van een verbinding, vóór de login | berichten aan alle gebruikers (onderhoud) en de waarschuwing |
| `banner login` | na motd, vóór de gebruikersnaam/wachtwoord-vraag | juridische waarschuwing |
| `banner exec` | na een geslaagde login | informatie voor ingelogde gebruikers |
| `banner incoming` | bij omgekeerde Telnet-verbindingen | zelden nodig |

## De delimiter

De tekst staat tussen twee delimitertekens: een teken dat niet in de tekst zelf voorkomt, zoals `^C` of `#`. Je typt het teken, de tekst, en hetzelfde teken nogmaals.

```cisco change admin
banner login #
LET OP: alleen voor geautoriseerd gebruik.
Toegang en activiteit kunnen worden vastgelegd.
Bent u niet geautoriseerd, verbreek dan nu de verbinding.
#
```

Op een regel invoer in de CLI werkt ook een korte vorm:

```cisco change admin
banner motd # Onderhoudsvenster zondag 02:00-04:00 #
```

## Wat je wel en niet opneemt

- Wel: dat toegang alleen voor geautoriseerde personen is, dat gebruik kan worden gelogd.
- Niet: de naam van het bedrijf, apparaattype, softwareversie of beheerdetails; dat helpt een aanvaller. Het advies van je organisatie en juridische afdeling gaat voor op deze tekst.
- Geen woorden als "welkom".

> [!INFO] De exacte tekst van een juridische banner hoort bij het beleid van je organisatie. Dit artikel geeft de techniek, geen juridisch advies.

## Controle achteraf

```cisco safe
show running-config | section banner
```

Zet vervolgens een nieuwe verbinding op, bijvoorbeeld met `ssh beheer@192.168.99.1`. Je moet de banner zien voor de wachtwoordvraag. Bij SSH wordt `banner login` meestal getoond na de gebruikersnaam of vóór de wachtwoordvraag, afhankelijk van versie en client; controleer dat in je eigen situatie.

## Banner verwijderen

```cisco change admin
no banner motd
no banner login
no banner exec
```

## Veelvoorkomende fouten

- De delimiter komt in de tekst voor: de banner stopt te vroeg en de rest wordt als commando's geïnterpreteerd. Kies een teken dat je niet in de tekst gebruikt.
- De banner verschijnt niet via SSH: controleer of je `banner login` of `banner motd` hebt gezet; sommige clients tonen een SSH-banner pas op een ander moment.
- Een lange banner met veel regels wordt afgekapt: er is een maximumlengte per platform.
- Per ongeluk een commando in de banner: bij plakken vanuit een tekstbestand kan het delimiterteken verloren gaan.

---
id: cisco-device-hardening-checklist
title: Cisco device hardening: checklist voor routers en switches
category: cisco
subcategory: Beveiliging
description: Praktische hardening-checklist voor Cisco IOS-apparaten: beheertoegang, wachtwoorden, services uitzetten, logging, NTP, SNMP, ongebruikte interfaces en een basis-template om te controleren en te vergelijken.
kind: reference
platform: Cisco IOS en IOS XE (router en switch)
version: IOS 15.x en IOS XE; sommige commando's zijn versie- of platformafhankelijk
difficulty: gevorderd
tech: [Cisco IOS, hardening]
tags: [hardening, checklist, beveiliging, device hardening, no ip http server, no ip source-route, no ip domain-lookup, no cdp run, service password-encryption, login block-for, exec-timeout, shutdown ongebruikte poorten, best practice, baseline, audit, cisco, security baseline, cis benchmark]
wp: [B1-K2-W2, P2-K2-W1]
related: [cisco-switch-hardening, cisco-unused-ports-beveiligen, cisco-line-vty-console-beveiligen, cisco-ssh-inschakelen-stap-voor-stap, cisco-enable-secret-type7-wachtwoorden, cisco-snmp-v2c-v3-basis-waarschuwingen, cisco-syslog-severity-logging-host, cisco-ntp-configuratie-authenticatie, cisco-banners-login-motd-exec]
rights: Privileged EXEC (enable); configuratiemodus voor wijzigingen
status: practice
errorcodes: []
source: Cisco Guide to Harden Cisco IOS Devices | https://www.cisco.com/ | unverified | niet live gecontroleerd; zoek de actuele versie van de hardening-gids op cisco.com
---

## Doel

Een nieuw Cisco-apparaat heeft een open configuratie: ongebruikte services staan aan, poorten zijn actief en wachtwoorden zijn zwak of afwezig. Deze checklist helpt je een basisniveau van beveiliging te halen en te controleren. Ze vervangt geen eigen beleid of een externe benchmark.

## Checklist

| Onderdeel | Doel | Hoe |
|---|---|---|
| Beheertoegang | alleen versleuteld en beperkt | SSH, `transport input ssh`, `access-class`, geen Telnet |
| Wachtwoorden | geen leesbare of omkeerbare wachtwoorden | `enable secret`, `username ... secret`, `no enable password` |
| Sessietime-out | verlaten sessies sluiten | `exec-timeout 5 0` op console en vty |
| Aanmeldpogingen | brute force vertragen | `login block-for` |
| Banner | waarschuwing tonen | `banner login` |
| Tijd en logging | gebeurtenissen kunnen herleiden | NTP en syslog naar een centrale server |
| SNMP | geen standaard- of schrijfstring | v3 of v2c read-only met ACL |
| Services | alles wat niet nodig is uit | zie de lijst hieronder |
| Poorten | geen open ongebruikte poorten | `shutdown`, aparte VLAN, port security |
| Configuratie | back-up en versiebeheer | centrale opslag zonder geheimen in de open tekst |

## Services en functies uitzetten

```cisco change admin
no ip http server
no ip http secure-server
no ip bootp server
no ip source-route
no ip domain-lookup
no service pad
```

Wat doen ze?

- `no ip http server` en `no ip http secure-server` zetten de web-interface uit als je die niet gebruikt.
- `no ip bootp server` zet de BOOTP-server uit.
- `no ip source-route` verbiedt pakketten met een ingebouwde route (misbruik).
- `no ip domain-lookup` voorkomt dat een typefout een DNS-opzoeking van 30 seconden start. Zet het alleen uit als je het apparaat niet voor DNS-opzoekingen gebruikt.
- `no service pad` zet een oude X.25-functie uit.

> [!VERIFIEER] Niet elke opdracht bestaat of staat standaard aan op elke IOS-versie of elk platform. Op nieuwere versies krijg je een foutmelding bij een opdracht die al niet meer van toepassing is. Dat is geen probleem; controleer met `show running-config`.

## Per interface

```cisco change admin
interface GigabitEthernet0/1
 no ip redirects
 no ip unreachables
 no ip proxy-arp
```

Deze opdrachten beperken informatie en gedrag dat een aanvaller kan gebruiken. Zet `no ip unreachables` alleen op interfaces naar onvertrouwde netwerken; het beïnvloedt ook Path MTU Discovery en traceroute.

## CDP en LLDP

CDP en LLDP geven buren informatie over type, versie en adres. Zet ze uit op poorten naar eindgebruikers en naar het internet:

```cisco change admin
interface GigabitEthernet0/1
 no cdp enable
```

Wil je het globaal uitzetten: `no cdp run` (let op: IP-telefoons en beheertools kunnen er van afhankelijk zijn).

## Controles uitvoeren

```cisco safe
show running-config | include http|source-route|domain-lookup|password
show ip interface brief
show control-plane host open-ports
show users
show logging
```

`show control-plane host open-ports` laat zien welke poorten het apparaat zelf open heeft (niet op elk platform beschikbaar). Een lijst van open services helpt om te beoordelen of er nog iets aanstaat dat niet nodig is.

## Veelvoorkomende fouten

- Hardening toepassen zonder consoletoegang: één fout in vty of ACL en je sluit jezelf buiten.
- Alles in één keer wijzigen: wijzig stap voor stap en test na elke stap.
- Configuratie niet opslaan na de test, of juist opslaan zonder te testen.
- Alleen de router doen en de switches vergeten.

## Controle achteraf

Bewaar de definitieve configuratie met `copy running-config startup-config` en leg een kopie vast (zonder geheimen) in je documentatie. Herhaal de controle na elke firmware-update: standaardinstellingen kunnen wijzigen.

---
id: cisco-port-security-basis-overzicht
title: Cisco port-security: basis en verwijzing naar de uitgebreide aanpak
category: cisco
subcategory: Beveiliging
description: Overzicht van port-security op een Cisco-switch: maximum aantal MAC-adressen, sticky, violation-modi (protect, restrict, shutdown), err-disabled herstellen, en verwijzing naar de uitgebreide artikelen over DHCP snooping en DAI.
kind: procedure
platform: Cisco IOS en IOS XE (Catalyst-switch)
version: IOS 15.x en IOS XE; syntaxis per versie controleren
difficulty: gemiddeld
tech: [Cisco IOS, Port Security]
tags: [port-security, switchport port-security, sticky, violation, shutdown, restrict, protect, err-disabled, errdisable recovery, mac-adres beperken, show port-security, access poort, layer 2 beveiliging, cisco, mac flooding]
wp: [B1-K2-W1, P2-K2-W1]
related: [cisco-port-security-dhcp-snooping-dai, cisco-unused-ports-beveiligen, cisco-switch-hardening, cisco-mac-adrestabel, cisco-device-hardening-checklist]
rights: Privileged EXEC (enable); configuratiemodus voor wijzigingen
status: practice
errorcodes: []
source: Cisco Catalyst Security Configuration Guide (Port Security) | https://www.cisco.com/ | unverified | niet live gecontroleerd; syntaxis per platform en IOS-versie controleren
---

## Doel

Port-security beperkt welke apparaten op een switchpoort mogen aansluiten, op basis van MAC-adres. Het beschermt tegen een niet-geautoriseerd apparaat en tegen MAC-flooding. Dit artikel geeft de basis; voor DHCP snooping en Dynamic ARP Inspection zie het uitgebreide artikel.

> [!LET OP] Port-security werkt alleen op een poort die expliciet als access of trunk staat, niet op een poort in dynamic-modus. Zet de poort eerst vast met `switchport mode access`.

## Basisconfiguratie

```cisco change admin
interface GigabitEthernet0/5
 switchport mode access
 switchport access vlan 10
 switchport port-security
 switchport port-security maximum 2
 switchport port-security mac-address sticky
 switchport port-security violation restrict
```

- `maximum 2` laat twee MAC-adressen toe (bijvoorbeeld een pc en een telefoon met doorgelust pc).
- `mac-address sticky` leert de MAC-adressen dynamisch en zet ze in de running-config.
- `violation` bepaalt wat er gebeurt als een extra apparaat verschijnt.

## Violation-modi

| Modus | Gedrag | Logmelding | Poort gaat uit |
|---|---|---|---|
| protect | verkeer van onbekende MAC wordt stil geblokkeerd | nee | nee |
| restrict | verkeer wordt geblokkeerd | ja (en teller loopt op) | nee |
| shutdown (standaard) | poort gaat naar err-disabled | ja | ja |

Kies `restrict` als je zichtbaarheid wilt zonder uitval, en `shutdown` waar een onbekend apparaat echt niet welkom is.

## Controle achteraf

```cisco safe
show port-security
show port-security interface GigabitEthernet0/5
show port-security address
```

Voorbeelduitvoer (opmaak verschilt per versie):

```text output
Port Security              : Enabled
Port Status                : Secure-up
Violation Mode             : Restrict
Maximum MAC Addresses      : 2
Total MAC Addresses        : 1
Sticky MAC Addresses       : 1
Security Violation Count   : 0
```

`Secure-up` betekent een werkende beveiligde poort; `Secure-shutdown` betekent dat de poort door een overtreding is uitgezet.

## Een poort herstellen na shutdown

Eerst de oorzaak weghalen (het onbekende apparaat loskoppelen), daarna de poort opnieuw activeren:

```cisco change admin
interface GigabitEthernet0/5
 shutdown
 no shutdown
```

Automatisch herstel kan met errdisable recovery:

```cisco change admin
errdisable recovery cause psecure-violation
errdisable recovery interval 300
```

> [!WAARSCHUWING] Met automatisch herstel gaat de poort na 300 seconden weer aan, ook als het onbekende apparaat er nog steeds hangt. Dan zie je een herhalende cyclus van overtreding en herstel.

## Wanneer je een apparaat vervangt

Bij sticky-adressen onthoudt de poort het oude MAC-adres. Bij vervanging van een pc moet het oude adres weg:

```cisco change admin
clear port-security sticky interface GigabitEthernet0/5
```

## Veelvoorkomende fouten

- De poort gaat err-disabled na het aansluiten van een tweede apparaat (zoals een switch of hub): het maximum is 1.
- Telefoon plus pc op één poort met maximum 1: verhoog het maximum of gebruik een voice-VLAN-ontwerp.
- Sticky-adressen worden niet bewaard na herstart: sla de configuratie op met `copy running-config startup-config`.
- Port-security op een trunk of een poort met veel virtuele machines: het maximum raakt snel overschreden.

## Verwijzing

Voor aanvullende bescherming op layer 2 (DHCP snooping, DAI) zie het artikel over port-security, DHCP snooping en DAI. Voor het opruimen van ongebruikte poorten zie het artikel over ongebruikte poorten beveiligen.

---
id: cisco-ipv6-basis-unicast-routing-adressen
title: IPv6 op Cisco IOS: unicast-routing, adressen en link-local
category: cisco
subcategory: IPv6
description: IPv6 op een Cisco router inschakelen met ipv6 unicast-routing, globale en link-local adressen instellen, EUI-64 begrijpen en controleren met show ipv6 interface brief, show ipv6 route en ping.
kind: procedure
platform: Cisco IOS en IOS XE (router, layer-3-switch)
version: IOS 15.x en IOS XE; syntaxis per versie controleren
difficulty: gemiddeld
tech: [Cisco IOS, IPv6]
tags: [ipv6, ipv6 unicast-routing, ipv6 address, link-local, fe80, eui-64, show ipv6 interface brief, show ipv6 route, ping ipv6, 2001:db8, documentatieprefix, global unicast, solicited-node, cisco, dual stack, ipv6 enable]
wp: [B1-K2-W1, B1-K2-W2]
related: [ipv6-basis, cisco-ipv6-configuratie-statisch-ospfv3, cisco-ipv6-slaac-dhcpv6-nd, ipv6-subnetting-slaac-dhcpv6]
rights: Privileged EXEC (enable); configuratiemodus voor wijzigingen
status: practice
errorcodes: []
source: RFC 4291 IP Version 6 Addressing Architecture | https://www.rfc-editor.org/rfc/rfc4291 | official | niet live gecontroleerd (2026-12)
source: Cisco IOS IPv6 Configuration Guide | https://www.cisco.com/ | unverified | niet live gecontroleerd; syntaxis per platform en IOS-versie controleren
---

## Doel

Een Cisco router routeert standaard geen IPv6, ook al heeft een interface een IPv6-adres. Eerst zet je IPv6-routering aan, daarna geef je interfaces een adres. Dit artikel geeft de basis; voor statische routes en OSPFv3 zie het aparte artikel.

## Adresplan voor de voorbeelden

De voorbeelden gebruiken het documentatieprefix 2001:db8::/32 (bedoeld voor voorbeelden; niet routeerbaar op internet).

| Netwerk | Prefix | Router-adres |
|---|---|---|
| Kantoor | 2001:db8:10:1::/64 | 2001:db8:10:1::1 |
| Servers | 2001:db8:10:30::/64 | 2001:db8:10:30::1 |

## Stap 1: IPv6-routering aanzetten

```cisco change admin
ipv6 unicast-routing
```

Zonder dit commando stuurt de router geen router advertisements en routeert hij geen IPv6-verkeer tussen interfaces.

## Stap 2: adressen op interfaces

```cisco change admin
interface GigabitEthernet0/0
 description Kantoor
 ipv6 address 2001:db8:10:1::1/64
 ipv6 address FE80::1 link-local
 no shutdown
!
interface GigabitEthernet0/1
 description Servers
 ipv6 address 2001:db8:10:30::1/64
 ipv6 address FE80::1 link-local
 no shutdown
```

- Een IPv6-interface krijgt automatisch een link-local adres (FE80::/10), afgeleid van het MAC-adres. Met `link-local` stel je een handmatig, makkelijk te onthouden adres in. Hetzelfde link-local adres op verschillende interfaces mag, omdat het alleen op die link telt.
- Een prefix-lengte van /64 is de norm voor een LAN; SLAAC werkt alleen met /64.
- Met `ipv6 address 2001:db8:10:1::/64 eui-64` laat je de router de laatste 64 bits (interface-ID) uit het MAC-adres afleiden.
- `ipv6 enable` zet IPv6 aan op een interface zonder globaal adres, alleen met een link-local adres.

## Controle achteraf

```cisco safe
show ipv6 interface brief
show ipv6 interface GigabitEthernet0/0
show ipv6 route
show ipv6 neighbors
```

Voorbeelduitvoer van `show ipv6 interface brief` (opmaak verschilt per versie):

```text output
GigabitEthernet0/0     [up/up]
    FE80::1
    2001:DB8:10:1::1
GigabitEthernet0/1     [up/up]
    FE80::1
    2001:DB8:10:30::1
```

In `show ipv6 interface` zie je ook de multicastgroepen waaraan de interface deelneemt, waaronder `FF02::1` (alle nodes), `FF02::2` (alle routers, alleen met unicast-routing) en de solicited-node-groep `FF02::1:FFxx:xxxx`.

Test bereikbaarheid met een ping naar het adres van een buur:

```cisco safe
ping 2001:db8:10:1::10
ping FE80::2 GigabitEthernet0/0
```

Een link-local adres vraagt altijd om een interface, omdat hetzelfde adres op meerdere links kan voorkomen.

## Veelvoorkomende fouten

- Een adres ingesteld, maar clients krijgen geen prefix: `ipv6 unicast-routing` ontbreekt, dus de router stuurt geen router advertisements.
- De interface is `[up/down]` of `[administratively down]`: `no shutdown` vergeten of er hangt niets aan de poort.
- Ping naar een link-local adres mislukt met een foutmelding: de uitgaande interface is niet opgegeven.
- Overlappende of verkeerd getypte prefixen (een dubbele punt te veel of te weinig): lees de uitvoer van `show ipv6 interface brief` goed na.
- Windows-client heeft wel een adres maar geen route: controleer of de router advertisements verstuurt (zie het artikel over SLAAC en ND).

> [!TIP] Schrijf IPv6-adressen in kleine letters in documentatie en laat nullen weg met `::` slechts één keer per adres. IOS toont adressen in hoofdletters; dat is hetzelfde adres.

---
id: cisco-ipv6-slaac-dhcpv6-nd
title: Cisco IPv6: SLAAC, DHCPv6 en Neighbor Discovery
category: cisco
subcategory: IPv6
description: Hoe IPv6-clients een adres krijgen via SLAAC, stateless en stateful DHCPv6, en hoe Neighbor Discovery en router advertisements werken op een Cisco router, met een voorbeeld van stateless DHCPv6 voor DNS-informatie.
kind: concept
platform: Cisco IOS en IOS XE (router, layer-3-switch)
version: IOS 15.x en IOS XE; syntaxis per versie controleren
difficulty: gevorderd
tech: [Cisco IOS, IPv6, DHCPv6]
tags: [slaac, dhcpv6, stateless dhcpv6, stateful dhcpv6, neighbor discovery, nd, router advertisement, router solicitation, neighbor solicitation, neighbor advertisement, icmpv6, ipv6 nd other-config-flag, managed-config-flag, ipv6 dhcp pool, ipv6 dhcp server, ra, ndp, cisco]
wp: [B1-K2-W1, B1-K2-W2]
related: [cisco-ipv6-basis-unicast-routing-adressen, ipv6-subnetting-slaac-dhcpv6, ipv6-router-advertisement-nd-diagnose, ipv6-basis]
rights: Privileged EXEC (enable); configuratiemodus voor wijzigingen
status: practice
errorcodes: []
source: RFC 4861 Neighbor Discovery for IP version 6 (IPv6) | https://www.rfc-editor.org/rfc/rfc4861 | official | niet live gecontroleerd (2026-12)
source: RFC 4862 IPv6 Stateless Address Autoconfiguration | https://www.rfc-editor.org/rfc/rfc4862 | official | niet live gecontroleerd (2026-12)
source: Cisco IOS IPv6 Configuration Guide | https://www.cisco.com/ | unverified | niet live gecontroleerd; syntaxis per platform en IOS-versie controleren
---

## Doel

In IPv4 deelt DHCP adressen uit en zoekt ARP het MAC-adres bij een IP-adres. IPv6 doet dit anders: clients stellen zelf een adres samen (SLAAC) en Neighbor Discovery (ND) vervangt ARP. Dit artikel legt het uit en laat zien wat je op een Cisco router instelt.

## Neighbor Discovery in het kort

ND gebruikt ICMPv6-berichten:

| Bericht | Type | Doel |
|---|---|---|
| Router Solicitation (RS) | 133 | een host vraagt om een router advertisement |
| Router Advertisement (RA) | 134 | de router meldt prefix, gateway en vlaggen |
| Neighbor Solicitation (NS) | 135 | wie heeft dit IPv6-adres? (vervangt ARP-verzoek) |
| Neighbor Advertisement (NA) | 136 | antwoord met het MAC-adres |
| Redirect | 137 | verwijzing naar een betere eerste hop |

Een router met `ipv6 unicast-routing` stuurt periodiek RA's naar `FF02::1` en antwoordt op RS.

## Drie manieren om aan een adres te komen

| Methode | Adres | Extra informatie (DNS) | RA-vlaggen |
|---|---|---|---|
| SLAAC | client maakt het zelf uit prefix en interface-ID | geen, of via RDNSS-optie in RA | A=1, M=0, O=0 |
| Stateless DHCPv6 | SLAAC | via DHCPv6 | A=1, M=0, O=1 |
| Stateful DHCPv6 | uit DHCPv6-server | via DHCPv6 | M=1 |

`M` is de managed-flag (adres via DHCPv6), `O` de other-config-flag (overige instellingen via DHCPv6). Clients lezen deze vlaggen in de RA.

> [!INFO] Of een client een DNS-server uit de RA zelf (RDNSS) kan lezen, hangt van het besturingssysteem af. Stateless DHCPv6 is daarom in veel kantooromgevingen de praktische keuze. Test met je eigen clients.

## SLAAC: geen extra configuratie

Met een adres van /64 en `ipv6 unicast-routing` werkt SLAAC meteen:

```cisco change admin
ipv6 unicast-routing
interface GigabitEthernet0/0
 ipv6 address 2001:db8:10:1::1/64
 no shutdown
```

De client stelt zijn adres samen uit 2001:db8:10:1::/64 plus een interface-ID. De interface-ID is afgeleid van het MAC-adres of willekeurig (privacy-adressen); dat bepaalt het besturingssysteem.

## Stateless DHCPv6 voor DNS-gegevens

```cisco change admin
ipv6 dhcp pool STATELESS-KANTOOR
 dns-server 2001:db8:10:30::10
 domain-name kantoor.example.local
!
interface GigabitEthernet0/0
 ipv6 nd other-config-flag
 ipv6 dhcp server STATELESS-KANTOOR
```

De vlag `O` vertelt de client dat hij aanvullende informatie via DHCPv6 moet vragen. De router geeft in dit voorbeeld alleen DNS-gegevens, geen adressen.

## Stateful DHCPv6 (concept)

Bij stateful DHCPv6 deelt de server adressen uit uit een bereik, vergelijkbaar met DHCPv4. De router zet dan de `M`-vlag met `ipv6 nd managed-config-flag` en de DHCPv6-pool bevat een `address prefix`.

> [!VERIFIEER] Controleer de exacte syntaxis voor stateful DHCPv6 (`address prefix` in de pool, aanvullende opties) in de documentatie van jouw IOS-versie. Veel clients, onder andere Android, gebruiken stateful DHCPv6 niet; dan werkt alleen SLAAC.

## Router advertisements beheersen

Op interfaces waar geen clients zitten (bijvoorbeeld de WAN-kant) wil je geen RA's:

```cisco change admin
interface GigabitEthernet0/1
 ipv6 nd ra suppress all
```

> [!VERIFIEER] De syntaxis om RA's uit te zetten verschilt per versie (`ipv6 nd suppress-ra` op oudere en `ipv6 nd ra suppress all` op nieuwere versies). Gebruik `?` in de CLI om de variant van jouw apparaat te zien.

## Controle achteraf

```cisco safe
show ipv6 interface GigabitEthernet0/0
show ipv6 neighbors
show ipv6 routers
show ipv6 dhcp pool
show ipv6 dhcp binding
```

In `show ipv6 interface` staan onder meer het ND-gedrag en de RA-instellingen (zoals het RA-interval en of de managed-flag of other-flag aan staat). `show ipv6 neighbors` is het IPv6-equivalent van de ARP-tabel. Controleer op de client met `ipconfig` (Windows) of `ip -6 addr` (Linux) of er een adres uit het juiste prefix is gekomen.

## Veelvoorkomende fouten

- Clients krijgen geen adres: `ipv6 unicast-routing` ontbreekt, de RA's worden onderdrukt, of het prefix is niet /64.
- Clients hebben een adres maar geen DNS: stateless DHCPv6 niet ingesteld, of de client ondersteunt het niet.
- Twee routers sturen RA's met verschillende prefixen of vlaggen: clients krijgen een onverwachte gateway (een "rogue RA", per ongeluk of kwaadwillend).
- Een firewall of ACL blokkeert ICMPv6: ND werkt dan niet. ICMPv6 mag je niet zomaar blokkeren zoals ICMP in IPv4.

---
id: cisco-ipv6-acl-traffic-filter
title: Cisco IPv6 ACL's: ipv6 access-list en traffic-filter
category: cisco
subcategory: IPv6
description: IPv6-verkeer filteren op Cisco IOS met ipv6 access-list en ipv6 traffic-filter, inclusief de impliciete regels voor Neighbor Discovery, het verschil met IPv4-ACL's en een voorbeeld voor een gastnetwerk.
kind: procedure
platform: Cisco IOS en IOS XE (router, layer-3-switch)
version: IOS 15.x en IOS XE; syntaxis per versie controleren
difficulty: gevorderd
tech: [Cisco IOS, IPv6, ACL]
tags: [ipv6 access-list, ipv6 traffic-filter, ipv6 acl, icmpv6, nd-na, nd-ns, impliciete regels, gastnetwerk, prefix, dhcpv6, udp 546, udp 547, filter ipv6, cisco, dual stack]
wp: [B1-K2-W1, P2-K2-W1]
related: [cisco-ipv6-basis-unicast-routing-adressen, cisco-ipv6-slaac-dhcpv6-nd, cisco-acl-scenarios-voorbeelden, cisco-acl-extended-regels-en-volgorde]
rights: Privileged EXEC (enable); configuratiemodus voor wijzigingen
status: unverified
errorcodes: []
source: Cisco IOS IPv6 Configuration Guide (IPv6 Access Control Lists) | https://www.cisco.com/ | unverified | niet live gecontroleerd; syntaxis per platform en IOS-versie controleren
---

## Doel

IPv6 heeft eigen ACL's. IPv4-ACL's filteren geen IPv6-verkeer, dus een dual-stack netwerk dat alleen IPv4 filtert laat IPv6 ongehinderd door. Dit artikel laat zien hoe je IPv6-ACL's maakt en toepast.

> [!VERIFIEER] De voorbeelden zijn opgezet vanuit de bekende syntaxis, maar ICMPv6-sleutelwoorden en de impliciete regels verschillen per versie en platform. Test elke ACL in een lab en controleer de keywords met `?` voor je ze in productie zet.

## Verschillen met IPv4

- Een IPv6-ACL is altijd benoemd: `ipv6 access-list NAAM`. Genummerde IPv6-ACL's bestaan niet.
- Je koppelt hem aan een interface met `ipv6 traffic-filter NAAM in|out`, niet met `ip access-group`.
- Prefixen schrijf je met prefix-lengte (bijvoorbeeld `2001:db8:10::/48`), niet met een wildcardmasker.
- Aan het einde staan, naast de impliciete `deny ipv6 any any`, twee impliciete `permit`-regels voor Neighbor Discovery (`nd-na` en `nd-ns`), zodat ND blijft werken. Voeg je zelf een `deny ipv6 any any` toe, dan vervallen die impliciete regels en breekt ND, tenzij je ze zelf toevoegt.

## Voorbeeld: gastnetwerk zonder toegang tot intern IPv6

Intern prefix: 2001:db8:10::/48. Het gastnetwerk gebruikt 2001:db8:10:20::/64.

```cisco change admin
ipv6 access-list GAST6-IN
 remark Neighbor Discovery en router-ontdekking toestaan
 permit icmp any any nd-na
 permit icmp any any nd-ns
 permit icmp any any router-solicitation
 remark DHCPv6-client naar server
 permit udp any eq 546 any eq 547
 remark Geen toegang tot intern
 deny ipv6 any 2001:db8:10::/48
 remark De rest (internet) toestaan
 permit ipv6 any any
!
interface GigabitEthernet0/0.20
 ipv6 traffic-filter GAST6-IN in
```

Omdat dit een ACL is die eindigt op `permit ipv6 any any`, hoeft er niets extra voor ND te worden toegevoegd; de regels bovenaan zijn voor de duidelijkheid.

## Controle achteraf

```cisco safe
show ipv6 access-list
show ipv6 interface GigabitEthernet0/0.20
```

De uitvoer van `show ipv6 access-list` toont de regels met sequentienummers en tellers van het aantal matches. In `show ipv6 interface` staat bij `Inbound access list is` de naam van de gekoppelde ACL. Test vanaf een gastclient: een verbinding naar een intern IPv6-adres moet falen, een publieke website moet werken.

## Veelvoorkomende fouten

- Alleen IPv4 filteren en vergeten dat clients dual-stack zijn: IPv6 omzeilt dan je regels.
- Een eindregel `deny ipv6 any any` toevoegen zonder ND-regels: buren vinden elkaar niet meer en de interface lijkt "dood".
- ICMPv6 helemaal blokkeren: Path MTU Discovery en ND werken dan niet. Blokkeer ICMPv6 nooit volledig.
- De ACL verkeerd om geplaatst (`in` versus `out`): bepaal de richting vanuit de router.

---
id: cisco-gre-tunnel-basis
title: Cisco GRE-tunnel: configureren, routeren en MTU
category: cisco
subcategory: VPN en tunnels
description: Een GRE-tunnel tussen twee Cisco routers opzetten: tunnel source en destination, een tunnelnetwerk, routering over de tunnel, MTU en MSS, controle met show interfaces tunnel en de bekende valkuil recursive routing.
kind: procedure
platform: Cisco IOS en IOS XE (router)
version: IOS 15.x en IOS XE; syntaxis per versie controleren
difficulty: gevorderd
tech: [Cisco IOS, GRE]
tags: [gre, tunnel, interface tunnel, tunnel source, tunnel destination, tunnel mode gre ip, mtu, ip tcp adjust-mss, recursive routing, show interfaces tunnel, overlay, site-to-site, ipsec over gre, cisco, rfc 2784]
wp: [B1-K2-W1, B1-K2-W2]
related: [cisco-ipsec-site-to-site-concept, cisco-statische-routes-default-route, cisco-ospfv2-single-area-config, vpn-typen]
rights: Privileged EXEC (enable); configuratiemodus voor wijzigingen
status: practice
errorcodes: []
source: RFC 2784 Generic Routing Encapsulation (GRE) | https://www.rfc-editor.org/rfc/rfc2784 | official | niet live gecontroleerd (2026-12)
source: Cisco IOS Interface and Hardware Component Configuration Guide (Tunnels) | https://www.cisco.com/ | unverified | niet live gecontroleerd; syntaxis per platform en IOS-versie controleren
---

## Doel

GRE (Generic Routing Encapsulation) verpakt een pakket in een nieuw IP-pakket, zodat twee routers via een ander netwerk (bijvoorbeeld internet) een virtuele point-to-point-verbinding hebben. Je kunt er routingprotocollen en multicast overheen sturen. GRE zelf versleutelt niets; voor versleuteling combineer je het met IPsec.

## Voorbeeldopzet

| Onderdeel | Router A (hoofdkantoor) | Router B (filiaal) |
|---|---|---|
| WAN-adres | 203.0.113.2 | 198.51.100.2 |
| LAN | 192.168.10.0/24 | 192.168.50.0/24 |
| Tunnel-adres | 10.255.0.1/30 | 10.255.0.2/30 |

Het tunnelnetwerk 10.255.0.0/30 bevat precies twee bruikbare adressen: .1 en .2. De WAN-adressen zijn voorbeeldwaarden uit documentatiebereiken; de routers moeten elkaars WAN-adres kunnen bereiken.

## Configuratie op Router A

```cisco change admin
interface Tunnel0
 description GRE-naar-filiaal
 ip address 10.255.0.1 255.255.255.252
 tunnel source GigabitEthernet0/1
 tunnel destination 198.51.100.2
 ip mtu 1400
 ip tcp adjust-mss 1360
!
ip route 192.168.50.0 255.255.255.0 10.255.0.2
```

## Configuratie op Router B

```cisco change admin
interface Tunnel0
 description GRE-naar-hoofdkantoor
 ip address 10.255.0.2 255.255.255.252
 tunnel source GigabitEthernet0/1
 tunnel destination 203.0.113.2
 ip mtu 1400
 ip tcp adjust-mss 1360
!
ip route 192.168.10.0 255.255.255.0 10.255.0.1
```

- `tunnel source` is de lokale interface of het lokale adres; `tunnel destination` is het WAN-adres van de andere kant. Aan beide kanten moeten ze elkaars spiegelbeeld zijn.
- De standaard tunnelmodus is GRE over IPv4; je hoeft `tunnel mode gre ip` niet in te stellen.
- Over de tunnel kun je statische routes of een dynamisch protocol (zoals OSPF of EIGRP) gebruiken; het tunnelnetwerk gedraagt zich als een gewone point-to-point-link.

## MTU en MSS

GRE voegt een extra IP-header en GRE-header toe (24 bytes bij een gewone GRE over IPv4). Een pakket van 1500 bytes past daardoor niet meer in de tunnel zonder fragmentatie. IOS stelt de tunnel-MTU meestal zelf lager in; met `ip mtu 1400` en `ip tcp adjust-mss 1360` zorg je voor een ruime marge, zodat ook IPsec eroverheen past. Een te grote MTU geeft het klassieke verschijnsel dat pings werken maar bestanden of webpagina's vastlopen.

## Controle achteraf

```cisco safe
show interfaces Tunnel0
show ip interface brief
show ip route 192.168.50.0
ping 10.255.0.2
ping 192.168.50.1 source GigabitEthernet0/0
```

Voorbeelduitvoer van `show interfaces Tunnel0` (opmaak verschilt per versie):

```text output
Tunnel0 is up, line protocol is up
  Internet address is 10.255.0.1/30
  Tunnel source 203.0.113.2 (GigabitEthernet0/1), destination 198.51.100.2
  Tunnel protocol/transport GRE/IP
```

Test ook met grotere pakketten, bijvoorbeeld `ping 192.168.50.1 size 1400 df-bit`, om MTU-problemen te vinden.

> [!INFO] Een GRE-tunnel blijft `up/up` zolang de tunnelbron werkt en er een route naar de bestemming bestaat, ook als de andere kant uitgevallen is. Zonder keepalives zie je een gebroken tunnel dus niet aan de interfacestatus. Op sommige platformen zijn GRE-keepalives beschikbaar; controleer dat voor jouw versie.

## Veelvoorkomende fouten

- Tunnel is `up/down`: `tunnel source` of `tunnel destination` ontbreekt, of er is geen route naar de bestemming.
- Recursive routing: de route naar het tunnelbestemmingsadres loopt zelf via de tunnel. De router meldt dit als `%TUN-5-RECURDOWN` en schakelt de tunnel tijdelijk uit. Zorg dat het WAN-adres van de andere kant via de WAN-interface wordt bereikt, niet via de tunnel.
- Pings werken maar grote overdrachten falen: MTU of MSS is te groot.
- Verkeer door de tunnel wordt door een firewall geblokkeerd: GRE is IP-protocol 47, niet TCP of UDP. Laat protocol 47 toe in ACL's en firewalls.
- Verkeerd gespiegelde configuratie: bron en bestemming omgedraaid is correct, maar twee keer hetzelfde adres is een veelgemaakte typefout.

---
id: cisco-ipsec-site-to-site-concept
title: Site-to-site IPsec VPN op Cisco: concept en voorbeeldconfiguratie
category: cisco
subcategory: VPN en tunnels
description: Uitleg van een site-to-site IPsec VPN tussen twee Cisco routers: IKE fase 1 en 2, transform set, interessant verkeer, NAT-uitzondering en verificatie, met een voorbeeldconfiguratie die je voor gebruik moet controleren.
kind: concept
platform: Cisco IOS en IOS XE (router met crypto-image)
version: Voorbeeld in IKEv1 met crypto map; nieuwere versies bieden IKEv2 en tunnel-profielen
difficulty: gevorderd
tech: [Cisco IOS, IPsec, IKE]
tags: [ipsec, vpn, site-to-site, ike, isakmp, ikev1, ikev2, crypto map, transform set, esp, aes, sha, pre-shared key, interesting traffic, show crypto isakmp sa, show crypto ipsec sa, nat exemption, phase 1, phase 2, tunnelmodus, cisco]
wp: [B1-K2-W1, P2-K2-W1]
related: [cisco-gre-tunnel-basis, vpn-typen, wireguard-openvpn-ipsec-vergelijking, cisco-acl-scenarios-voorbeelden, cisco-nat-pat-overload]
rights: Privileged EXEC (enable); configuratiemodus voor wijzigingen
status: unverified
errorcodes: []
source: RFC 4301 Security Architecture for the Internet Protocol | https://www.rfc-editor.org/rfc/rfc4301 | official | niet live gecontroleerd (2026-12)
source: Cisco IOS Security Configuration Guide (IPsec VPN) | https://www.cisco.com/ | unverified | niet live gecontroleerd; syntaxis en ondersteunde algoritmen per platform en IOS-versie controleren
---

## Doel

Een site-to-site IPsec VPN verbindt twee netwerken via internet met een versleutelde tunnel. Verkeer tussen de netwerken wordt automatisch versleuteld; gebruikers merken er niets van. Dit artikel legt de onderdelen uit en geeft een voorbeeld.

> [!VERIFIEER] De voorbeeldconfiguratie hieronder gebruikt de klassieke IKEv1-aanpak met een crypto map. Ondersteunde algoritmen, de aanbevolen Diffie-Hellman-groep en de syntaxis verschillen per IOS-versie en platform, en Cisco raadt voor nieuwe ontwerpen IKEv2 aan. Controleer elke regel in de documentatie van jouw versie en test in een lab voordat je het gebruikt. Gebruik nooit de voorbeeldsleutel.

## Hoe het werkt

1. **Interessant verkeer**: een ACL bepaalt welk verkeer door de tunnel moet (LAN naar LAN).
2. **IKE fase 1**: de twee routers onderhandelen over een beveiligd kanaal (versleuteling, hash, authenticatie, Diffie-Hellman-groep) en authenticeren elkaar, hier met een vooraf gedeelde sleutel.
3. **IKE fase 2**: ze onderhandelen over de IPsec-parameters (transform set) en maken de eigenlijke tunnel.
4. **Dataverkeer**: ESP versleutelt de pakketten. In tunnelmodus wordt het hele oorspronkelijke pakket ingepakt.

## Voorbeeldopzet

| Onderdeel | Router A | Router B |
|---|---|---|
| WAN-adres | 203.0.113.2 | 198.51.100.2 |
| LAN | 192.168.10.0/24 | 192.168.50.0/24 |

## Configuratie op Router A (voorbeeld)

```cisco change admin
crypto isakmp policy 10
 encryption aes 256
 hash sha256
 authentication pre-share
 group 14
 lifetime 86400
!
crypto isakmp key VERVANG-DIT-GEDEELDE-GEHEIM address 198.51.100.2
!
crypto ipsec transform-set TS-AES esp-aes 256 esp-sha256-hmac
 mode tunnel
!
ip access-list extended VPN-VERKEER
 permit ip 192.168.10.0 0.0.0.255 192.168.50.0 0.0.0.255
!
crypto map VPN-MAP 10 ipsec-isakmp
 set peer 198.51.100.2
 set transform-set TS-AES
 match address VPN-VERKEER
!
interface GigabitEthernet0/1
 crypto map VPN-MAP
```

Router B krijgt het spiegelbeeld: het peer-adres is 203.0.113.2, en de ACL heeft bron en bestemming omgedraaid (`permit ip 192.168.50.0 0.0.0.255 192.168.10.0 0.0.0.255`). De ISAKMP-policy, de sleutel en de transform set moeten aan beide kanten gelijk zijn.

## NAT en de VPN

Als de router ook PAT doet naar internet, moet het VPN-verkeer **niet** vertaald worden. Zet in de NAT-ACL eerst een `deny` voor het VPN-verkeer, daarna de `permit`:

```cisco change admin
ip access-list extended NAT-INSIDE
 deny ip 192.168.10.0 0.0.0.255 192.168.50.0 0.0.0.255
 permit ip 192.168.10.0 0.0.0.255 any
```

Zonder die uitzondering wordt het verkeer eerst vertaald, matcht het niet meer met de VPN-ACL en gaat het onversleuteld of helemaal niet door de tunnel.

## Controle achteraf

```cisco safe
show crypto isakmp sa
show crypto ipsec sa
show crypto map
```

Bij een werkende fase 1 staat in `show crypto isakmp sa` de status `QM_IDLE`. In `show crypto ipsec sa` moeten de tellers `#pkts encaps` en `#pkts decaps` oplopen als je verkeer stuurt (bijvoorbeeld `ping 192.168.50.1 source GigabitEthernet0/0`). Loopt `encaps` op maar `decaps` niet, dan komt er niets terug van de andere kant.

## Veelvoorkomende fouten

- Fase 1 komt niet op: de ISAKMP-policy of de sleutel verschilt tussen de twee routers, of UDP 500 (en bij NAT-traversal UDP 4500) wordt geblokkeerd.
- Fase 1 is op maar fase 2 niet: de transform set of de ACL's zijn niet elkaars exacte spiegelbeeld.
- Geen verkeer door de tunnel: het interessante verkeer matcht niet, of het wordt vooraf door NAT vertaald.
- De tunnel komt pas op na verkeer: IPsec start vaak pas bij het eerste pakket dat de ACL matcht; stuur een ping om hem op te zetten.
- Een ACL op de WAN-interface blokkeert ESP (IP-protocol 50) of UDP 500/4500.
- De tunnel werkt maar grote pakketten niet: IPsec-overhead; verlaag de MTU of MSS (zie het GRE-artikel).

## Wanneer GRE erbij?

IPsec in tunnelmodus met een crypto map ondersteunt geen multicast, dus geen dynamische routingprotocollen. Wil je OSPF of EIGRP over de VPN, dan gebruik je meestal GRE over IPsec of een virtuele tunnelinterface. Dat is een uitbreiding op dit voorbeeld.

---
id: cisco-qos-cbwfq-llq-concept
title: Cisco QoS met CBWFQ en LLQ: concept en voorbeeld
category: cisco
subcategory: QoS
description: Hoe CBWFQ en LLQ werken in de Cisco MQC: class-map, policy-map en service-policy, bandwidth en priority, shaping op een WAN-link, en controle met show policy-map interface.
kind: concept
platform: Cisco IOS en IOS XE (router)
version: IOS 15.x en IOS XE; syntaxis en beschikbare opties per platform controleren
difficulty: gevorderd
tech: [Cisco IOS, QoS, MQC]
tags: [qos, cbwfq, llq, mqc, class-map, policy-map, service-policy, bandwidth percent, priority percent, shape average, dscp, ef, af31, class-default, fair-queue, congestie, wachtrij, show policy-map interface, voice, cisco]
wp: [B1-K2-W2, P2-K1-W1]
related: [qos-concept, cisco-qos-mqc-voice-queue, cisco-voice-vlan, cisco-ip-sla-track-concept]
rights: Privileged EXEC (enable); configuratiemodus voor wijzigingen
status: practice
errorcodes: []
source: RFC 2474 Definition of the Differentiated Services Field | https://www.rfc-editor.org/rfc/rfc2474 | official | niet live gecontroleerd (2026-12)
source: Cisco IOS Quality of Service Solutions Configuration Guide | https://www.cisco.com/ | unverified | niet live gecontroleerd; syntaxis per platform en IOS-versie controleren
---

## Doel

QoS (Quality of Service) bepaalt wat er met verkeer gebeurt als een link vol raakt. Zonder QoS gaat alle verkeer in één wachtrij, en stotteren spraak en video zodra een bestandsoverdracht de lijn vult. Dit artikel legt de twee belangrijkste queueingmechanismen op een Cisco router uit.

## Het Modular QoS CLI (MQC)

Je werkt met drie bouwstenen:

1. **class-map**: welk verkeer hoort bij welke klasse (op DSCP, ACL, protocol).
2. **policy-map**: wat doet de router met elke klasse (bandbreedte, prioriteit, maximum).
3. **service-policy**: koppel de policy-map aan een interface, in- of uitgaand.

## CBWFQ en LLQ

- **CBWFQ** (Class-Based Weighted Fair Queueing) geeft elke klasse een gegarandeerd minimum aan bandbreedte (`bandwidth`) bij congestie. Wat een klasse niet gebruikt, kunnen andere klassen gebruiken.
- **LLQ** (Low Latency Queueing) voegt een prioriteitswachtrij (`priority`) toe, bedoeld voor spraak. Die wachtrij wordt eerst geleegd, maar kreeg een bovengrens, zodat hij de rest niet uithongert.

QoS werkt alleen op het moment dat er congestie is, dus waar de uitgaande link smaller is dan het binnenkomende verkeer: meestal de WAN-uitgang.

## Voorbeeld

Spraak met DSCP EF krijgt prioriteit (maximaal 20 procent), zakelijk verkeer met DSCP AF31 krijgt 40 procent gegarandeerd, de rest deelt de overige bandbreedte.

```cisco change admin
class-map match-any SPRAAK
 match dscp ef
!
class-map match-any ZAKELIJK
 match dscp af31
!
policy-map WAN-UIT
 class SPRAAK
  priority percent 20
 class ZAKELIJK
  bandwidth percent 40
 class class-default
  fair-queue
!
interface GigabitEthernet0/1
 service-policy output WAN-UIT
```

Voor het markeren van verkeer in de eerste plaats (bijvoorbeeld bij de bron of op de eerste router) heb je een aparte policy nodig die DSCP-waarden zet; zie het artikel over MQC voor spraak.

## Shaping bij een langzamere WAN-link

Een ISP-verbinding van 100 Mbit/s op een GigabitEthernet-poort: de poort zelf is nooit vol, dus de router ziet geen congestie en QoS doet niets. Pas met een shaper de uitgaande snelheid terug naar de afgenomen snelheid, en leg de queueing er als child-policy onder:

```cisco change admin
policy-map WAN-SHAPER
 class class-default
  shape average 100000000
  service-policy WAN-UIT
!
interface GigabitEthernet0/1
 no service-policy output WAN-UIT
 service-policy output WAN-SHAPER
```

`shape average 100000000` is in bits per seconde. Pas de waarde aan op de afgenomen snelheid, rekening houdend met overhead; bij sommige verbindingen kies je iets lager (bijvoorbeeld 95 procent).

> [!LET OP] Het tijdelijk wegnemen van de service-policy op een productie-interface heeft effect op het verkeer. Voer het uit in een onderhoudsvenster, of zet de policy in één keer om als je platform dat toestaat.

## Controle achteraf

```cisco safe
show policy-map
show policy-map interface GigabitEthernet0/1
show class-map
```

In `show policy-map interface` zie je per klasse het aantal pakketten dat is gematcht, hoeveel er zijn gedropt en de actuele snelheid. Een klasse die altijd nul matcht, heeft een verkeerde match of het verkeer is nooit gemarkeerd. Staan er drops in `class-default` terwijl de andere klassen niets droppen, dan werkt de prioritering zoals bedoeld.

## Veelvoorkomende fouten

- Een `priority`-klasse die te groot is: alle andere verkeer krijgt dan minder dan verwacht. Houd prioriteitsverkeer klein (denk aan een derde of minder van de link).
- De policy hangt op een interface waar geen congestie ontstaat: zonder shaper naar de werkelijke snelheid doet QoS niets.
- Markering bij de bron wordt onderweg gewist: een ISP of switch herschrijft DSCP. QoS werkt end-to-end alleen als het pad de markering respecteert.
- Een `bandwidth`- of `priority`-totaal boven wat de interface toestaat: de CLI weigert de policy met een foutmelding over de gereserveerde bandbreedte. Controleer de instelling `max-reserved-bandwidth` op de interface van jouw platform.

---
id: cisco-wireless-basis-wlc-lightweight-ap
title: Cisco wireless: autonomous AP, lightweight AP en WLC
category: cisco
subcategory: Wireless
description: Uitleg van de Cisco wireless-architecturen: autonomous access points, lightweight access points met een WLC via CAPWAP, SSID's en VLAN's, beveiliging met WPA2 en WPA3, en de voorwaarden voor een AP om een controller te vinden.
kind: concept
platform: Cisco wireless (access points en wireless LAN controllers)
version: Algemeen concept; menu's en commando's verschillen per controller- en AP-model
difficulty: gemiddeld
tech: [Cisco Wireless, WLC, CAPWAP, WPA2, WPA3]
tags: [wireless, wlan, wlc, lightweight ap, autonomous ap, capwap, ssid, bssid, vlan, wpa2, wpa3, psk, 802.1x, enterprise, flexconnect, local mode, controller, access point, ap join, option 43, poe, cisco, wifi]
wp: [B1-K2-W1, B1-K2-W2]
related: [wifi-basis, wifi-standaarden-kanalen-frequenties, wifi-wpa2-wpa3-enterprise-8021x, wifi-roaming-80211kvr-diagnose, wifi-problemen-diagnosepad]
rights: Beheerder op controller of access point; fysieke toegang tot de switchpoort voor PoE
status: practice
errorcodes: []
source: RFC 5415 Control And Provisioning of Wireless Access Points (CAPWAP) Protocol Specification | https://www.rfc-editor.org/rfc/rfc5415 | official | niet live gecontroleerd (2026-12)
source: Cisco Wireless Documentation | https://www.cisco.com/ | unverified | niet live gecontroleerd; model- en versiespecifieke instellingen controleren
---

## Doel

Voor een klein tot groot kantoor heeft Cisco meerdere manieren om wifi te beheren. De keuze bepaalt hoe je configureert, hoe verkeer loopt en wat er nodig is aan apparatuur.

## De drie architecturen

| Architectuur | Beschrijving | Geschikt voor |
|---|---|---|
| Autonomous AP | Elk access point wordt zelfstandig geconfigureerd (eigen IOS) | één of enkele AP's, labs |
| Lightweight AP + WLC | AP's krijgen hun configuratie van een wireless LAN controller via CAPWAP | middelgrote en grote omgevingen |
| Cloudbeheerd | beheer via een clouddienst (bijvoorbeeld het Meraki-platform) | omgevingen zonder eigen controller |

> [!INFO] Dit artikel richt zich op de eerste twee. Cloudbeheerde omgevingen hebben een eigen dashboard en een andere werkwijze.

## Lightweight AP en WLC

De AP is "licht": configuratie en veel besluiten staan op de controller. De AP bouwt twee CAPWAP-tunnels naar de WLC op:

- **Control**: UDP-poort 5246, voor beheer en configuratie.
- **Data**: UDP-poort 5247, voor clientverkeer (bij centrale switching).

In de standaard **local mode** loopt al het clientverkeer via de WLC en komt het daar op het juiste VLAN uit. In **FlexConnect** kan de AP verkeer lokaal op het eigen VLAN afleveren, wat handig is voor filialen met een trage verbinding naar de controller.

## Hoe vindt een AP de controller?

Een AP die opstart doorloopt grofweg:

1. De AP krijgt een IP-adres via DHCP.
2. Hij zoekt een controller via DHCP optie 43 (adres van de WLC), via een DNS-naam (`CISCO-CAPWAP-CONTROLLER.<domein>`) of via een eerder onthouden controller.
3. Hij meldt zich ("join"), downloadt zo nodig de software en haalt zijn configuratie op.

Voor het DHCP-deel zie je het artikel over de DHCP-server; optie 43 is een Cisco-specifiek formaat voor de controlleradressen.

> [!VERIFIEER] Het exacte formaat van optie 43 voor jouw AP- en controllermodel moet je in de documentatie van het model nazoeken; een fout formaat zorgt ervoor dat de AP de controller niet vindt.

## SSID, BSSID en VLAN

- Een **SSID** is de netwerknaam die gebruikers zien. Eén AP kan meerdere SSID's uitzenden.
- Een **BSSID** is het MAC-adres van de radio per SSID.
- Je koppelt elke SSID aan een **VLAN**, zodat bijvoorbeeld "Kantoor" en "Gast" gescheiden netwerken zijn. Het gastnetwerk koppel je aan een geïsoleerd VLAN met beperkte toegang (zie het artikel met ACL-voorbeelden).

## Beveiliging in het kort

| Modus | Hoe | Opmerking |
|---|---|---|
| WPA2-Personal | gedeelde wachtwoordzin (PSK) | prima voor klein of gast, maar iedereen kent de sleutel |
| WPA2-Enterprise | 802.1X met RADIUS, per gebruiker | voor kantoor; geen gedeeld wachtwoord |
| WPA3-Personal | SAE in plaats van PSK-handshake | beschermt beter tegen offline raden |
| Open | geen versleuteling | alleen met een aparte portal, bij voorkeur vermijden |

Zie het artikel over WPA2, WPA3 en 802.1X voor de achtergrond.

## De switchpoort van een AP

Een AP hangt meestal aan een access-poort, en krijgt stroom via PoE:

```cisco change admin
interface GigabitEthernet0/10
 description AP-Kantoor-1
 switchport mode access
 switchport access vlan 99
 power inline auto
 spanning-tree portfast
```

VLAN 99 is hier het beheer-VLAN voor AP's (voorbeeldwaarde). In FlexConnect-opstelling gebruik je een trunk (`switchport mode trunk`) met de benodigde VLAN's.

## Controle achteraf

Op de switch:

```cisco safe
show power inline GigabitEthernet0/10
show interfaces status
show mac address-table interface GigabitEthernet0/10
```

`show power inline` toont of de AP stroom krijgt. In de grafische interface of CLI van de controller controleer je of de AP als "joined" of "registered" staat en met welk IP-adres. Test met een clientapparaat: verbind met de SSID en controleer of het apparaat een adres uit het juiste VLAN krijgt.

## Veelvoorkomende fouten

- De AP krijgt geen stroom: de switch levert te weinig PoE-vermogen, of de kabel is te lang of defect.
- De AP vindt de controller niet: optie 43 of DNS niet ingesteld, of UDP 5246/5247 wordt tussen AP en WLC geblokkeerd.
- Clients krijgen een adres uit het verkeerde VLAN: de SSID is aan het verkeerde VLAN gekoppeld, of de trunk laat dat VLAN niet toe.
- Klokverschil: AP's met certificaten kunnen niet joinen als de tijd op de controller of AP niet klopt.
- Kanaaloverlap en storing: kies in de 2,4 GHz-band bij voorkeur niet-overlappende kanalen (veel gebruikt: 1, 6 en 11) en gebruik de 5 GHz-band waar kan. Zie het artikel over kanalen en frequenties.

---
id: cisco-config-template-kantoor-services-nat-dhcp
title: Cisco sjabloon klein kantoor met NAT, DHCP, ACL, NTP en syslog (router, 2 switches, 4 VLAN's)
category: cisco
subcategory: Sjablonen
description: Volledig en consistent configuratiesjabloon voor een klein kantoor met een router en twee switches: VLAN 10/20/30/99, router-on-a-stick, DHCP-pools, PAT en port forwarding naar een webserver, gast-ACL, SSH-beheer, NTP en syslog, met een adrestabel waarvan de berekeningen zijn nagelopen.
kind: template
platform: Cisco IOS en IOS XE (router met twee GigabitEthernet-poorten, twee Layer 2 Catalyst-switches)
version: IOS 15.x en IOS XE; poortnamen en trunk-opdrachten per model aanpassen
difficulty: gevorderd
tech: [Cisco IOS, VLAN, NAT, DHCP, ACL, SSH, NTP, syslog]
tags: [cisco, template, sjabloon, klein kantoor, router-on-a-stick, vlan, trunk, dhcp, pat, nat overload, port forwarding, static nat, acl, gast, ssh, ntp, syslog, hardening, voorbeeldconfiguratie, adresplan, subnetberekening, packet tracer]
wp: [B1-K2-W1, B1-K2-W2, P2-K1-W2]
related: [cisco-config-template-klein-kantoor, cisco-router-subinterfaces-inter-vlan, cisco-nat-pat-overload, cisco-nat-statisch, cisco-dhcp-pool-reserveringen-conflicten, cisco-acl-scenarios-voorbeelden, cisco-ssh-inschakelen-stap-voor-stap, cisco-ntp-configuratie-authenticatie, cisco-syslog-severity-logging-host, cisco-device-hardening-checklist]
rights: Privileged EXEC (enable); console-toegang aanbevolen
status: practice
errorcodes: []
source: Cisco IOS Configuration Guides (VLAN, NAT, DHCP, ACL) | https://www.cisco.com/ | unverified | niet live gecontroleerd; syntaxis per platform en IOS-versie controleren
---

## Doel

Dit sjabloon is een complete uitwerking die je als geheel kunt overnemen en aanpassen. Het is bedoeld voor een klein kantoor met één router, twee switches en vier netwerken. Het is een tweede variant naast het bestaande kantoorsjabloon: dit gebruikt het adresplan 192.168.x.0/24 en voegt een server-VLAN met poortdoorverwijzing, NTP en syslog toe. Alle waarden (adressen, wachtwoorden, namen) zijn voorbeeldwaarden.

> [!WAARSCHUWING] Pas in elk geval alle `VERVANG-...`-wachtwoorden aan en gebruik echte wachtwoorden uit een wachtwoordmanager. Werk bij voorkeur via de console, zodat een fout in trunk, ACL of SSH je niet buitensluit.

## Topologie

- **R1** (router): Gi0/0 is de trunk naar SW1 (router-on-a-stick), Gi0/1 is de WAN-verbinding.
- **SW1**: Gi0/1 trunk naar R1, Gi0/2 trunk naar SW2, Gi0/3-10 kantoor, Gi0/11-12 servers, Gi0/13-16 gast.
- **SW2**: Gi0/1 trunk naar SW1, Gi0/2-12 kantoor, Gi0/13-16 gast.

## Adresplan en berekeningen

| VLAN | Naam | Netwerk | Masker | Gateway | Bruikbaar bereik | Broadcast |
|---|---|---|---|---|---|---|
| 10 | KANTOOR | 192.168.10.0/24 | 255.255.255.0 | 192.168.10.1 | .1 t/m .254 | 192.168.10.255 |
| 20 | GAST | 192.168.20.0/24 | 255.255.255.0 | 192.168.20.1 | .1 t/m .254 | 192.168.20.255 |
| 30 | SERVERS | 192.168.30.0/24 | 255.255.255.0 | 192.168.30.1 | .1 t/m .254 | 192.168.30.255 |
| 99 | BEHEER | 192.168.99.0/24 | 255.255.255.0 | 192.168.99.1 | .1 t/m .254 | 192.168.99.255 |
| WAN | ISP-link | 203.0.113.0/30 | 255.255.255.252 | 203.0.113.1 (ISP) | .1 en .2 | 203.0.113.3 |

Nagerekend: een /24 heeft 256 adressen, waarvan 254 bruikbaar (netwerk- en broadcastadres vallen af). Een /30 heeft 4 adressen, waarvan 2 bruikbaar; hier is .1 de ISP en .2 de router. Het wildcardmasker bij een /24 is 0.0.0.255.

| Apparaat | Adres | Opmerking |
|---|---|---|
| R1 WAN | 203.0.113.2/30 | voorbeeldadres uit het documentatiebereik |
| Webserver | 192.168.30.10 | poort 443 via R1 gepubliceerd |
| Syslog- en NTP-server | 192.168.99.10 | in het beheer-VLAN |
| SW1 beheer | 192.168.99.11 | VLAN 99 |
| SW2 beheer | 192.168.99.12 | VLAN 99 |

DHCP: kantoor deelt uit van .21 t/m .254 (de adressen .1 t/m .20 zijn uitgesloten), gast van .11 t/m .254 (.1 t/m .10 uitgesloten). Servers en beheer krijgen vaste adressen.

## R1: basis en beheer

```cisco change admin
hostname R1
no ip domain-lookup
ip domain-name kantoor.example.local
service password-encryption
service timestamps log datetime msec localtime show-timezone
service timestamps debug datetime msec localtime show-timezone
enable secret VERVANG-ENABLE-WACHTWOORD
username beheer privilege 15 secret VERVANG-BEHEER-WACHTWOORD
banner login #
Alleen voor geautoriseerd gebruik. Activiteit kan worden vastgelegd.
#
crypto key generate rsa modulus 2048
ip ssh version 2
ip ssh time-out 60
ip ssh authentication-retries 3
login block-for 120 attempts 3 within 60
!
ip access-list standard BEHEER-HOSTS
 permit 192.168.99.0 0.0.0.255
!
line console 0
 login local
 exec-timeout 5 0
 logging synchronous
line vty 0 4
 login local
 transport input ssh
 access-class BEHEER-HOSTS in
 exec-timeout 5 0
 logging synchronous
line aux 0
 no exec
 transport input none
```

## R1: tijd en logging

```cisco change admin
clock timezone CET 1
clock summer-time CEST recurring last Sun Mar 2:00 last Sun Oct 3:00
ntp server 192.168.99.10
logging host 192.168.99.10
logging trap informational
logging buffered 16384 informational
```

## R1: interfaces en subinterfaces

```cisco change admin
interface GigabitEthernet0/0
 description Trunk-naar-SW1-Gi0/1
 no ip address
 no shutdown
!
interface GigabitEthernet0/0.10
 description KANTOOR
 encapsulation dot1Q 10
 ip address 192.168.10.1 255.255.255.0
 ip nat inside
!
interface GigabitEthernet0/0.20
 description GAST
 encapsulation dot1Q 20
 ip address 192.168.20.1 255.255.255.0
 ip nat inside
 ip access-group GAST-IN in
!
interface GigabitEthernet0/0.30
 description SERVERS
 encapsulation dot1Q 30
 ip address 192.168.30.1 255.255.255.0
 ip nat inside
!
interface GigabitEthernet0/0.99
 description BEHEER
 encapsulation dot1Q 99
 ip address 192.168.99.1 255.255.255.0
!
interface GigabitEthernet0/1
 description WAN-naar-ISP
 ip address 203.0.113.2 255.255.255.252
 ip nat outside
 no ip redirects
 no ip proxy-arp
 no shutdown
```

Het beheer-VLAN heeft bewust geen `ip nat inside`: beheerverkeer hoort niet naar internet. Wil je dat de apparaten in VLAN 99 toch internet bereiken (bijvoorbeeld voor een externe NTP-bron), voeg dan `ip nat inside` toe en neem het netwerk op in de NAT-ACL.

## R1: DHCP

```cisco change admin
ip dhcp excluded-address 192.168.10.1 192.168.10.20
ip dhcp excluded-address 192.168.20.1 192.168.20.10
!
ip dhcp pool KANTOOR
 network 192.168.10.0 255.255.255.0
 default-router 192.168.10.1
 dns-server 9.9.9.9 1.1.1.1
 domain-name kantoor.example.local
 lease 7
!
ip dhcp pool GAST
 network 192.168.20.0 255.255.255.0
 default-router 192.168.20.1
 dns-server 9.9.9.9 1.1.1.1
 lease 0 4
```

## R1: NAT, routering en gast-ACL

```cisco change admin
ip access-list standard NAT-INSIDE
 permit 192.168.10.0 0.0.0.255
 permit 192.168.20.0 0.0.0.255
 permit 192.168.30.0 0.0.0.255
!
ip nat inside source list NAT-INSIDE interface GigabitEthernet0/1 overload
ip nat inside source static tcp 192.168.30.10 443 interface GigabitEthernet0/1 443
!
ip route 0.0.0.0 0.0.0.0 203.0.113.1
!
ip access-list extended GAST-IN
 remark DHCP en DNS toestaan
 permit udp any eq bootpc any eq bootps
 permit udp 192.168.20.0 0.0.0.255 any eq domain
 permit tcp 192.168.20.0 0.0.0.255 any eq domain
 remark Gast mag niet naar interne netwerken
 deny ip any 10.0.0.0 0.255.255.255
 deny ip any 172.16.0.0 0.15.255.255
 deny ip any 192.168.0.0 0.0.255.255
 remark Internet toestaan
 permit ip any any
```

Een regel met `ip nat inside source static tcp ... interface` publiceert poort 443 van de webserver op het WAN-adres van R1. Wil je ook HTTP, voeg dan een tweede regel met poort 80 toe.

> [!LET OP] De gast-ACL staat op de inkomende kant van de gast-subinterface en staat DNS toe vóór de `deny`. Zonder de DHCP-regel krijgen gasten geen adres.

Sluit de configuratiemodus af met `end` en sla op:

```cisco change admin
copy running-config startup-config
```

## SW1: VLAN's, trunks, poorten en beheer

```cisco change admin
hostname SW1
no ip domain-lookup
ip domain-name kantoor.example.local
service password-encryption
enable secret VERVANG-ENABLE-WACHTWOORD
username beheer privilege 15 secret VERVANG-BEHEER-WACHTWOORD
crypto key generate rsa modulus 2048
ip ssh version 2
!
vlan 10
 name KANTOOR
vlan 20
 name GAST
vlan 30
 name SERVERS
vlan 99
 name BEHEER
vlan 999
 name NIET-GEBRUIKT
!
spanning-tree mode rapid-pvst
!
interface GigabitEthernet0/1
 description Trunk-naar-R1-Gi0/0
 switchport trunk encapsulation dot1q
 switchport mode trunk
 switchport trunk native vlan 999
 switchport trunk allowed vlan 10,20,30,99
!
interface GigabitEthernet0/2
 description Trunk-naar-SW2-Gi0/1
 switchport trunk encapsulation dot1q
 switchport mode trunk
 switchport trunk native vlan 999
 switchport trunk allowed vlan 10,20,30,99
!
interface range GigabitEthernet0/3 - 10
 description KANTOOR-poort
 switchport mode access
 switchport access vlan 10
 spanning-tree portfast
 spanning-tree bpduguard enable
!
interface range GigabitEthernet0/11 - 12
 description SERVER-poort
 switchport mode access
 switchport access vlan 30
 spanning-tree portfast
!
interface range GigabitEthernet0/13 - 16
 description GAST-poort
 switchport mode access
 switchport access vlan 20
 spanning-tree portfast
 spanning-tree bpduguard enable
!
interface Vlan99
 description Beheer
 ip address 192.168.99.11 255.255.255.0
 no shutdown
!
ip default-gateway 192.168.99.1
!
ip access-list standard BEHEER-HOSTS
 permit 192.168.99.0 0.0.0.255
!
line console 0
 login local
 exec-timeout 5 0
 logging synchronous
line vty 0 15
 login local
 transport input ssh
 access-class BEHEER-HOSTS in
 exec-timeout 5 0
!
ntp server 192.168.99.10
logging host 192.168.99.10
logging trap informational
clock timezone CET 1
clock summer-time CEST recurring last Sun Mar 2:00 last Sun Oct 3:00
!
end
```

Sla daarna op met `copy running-config startup-config`.

> [!VERIFIEER] De opdracht `switchport trunk encapsulation dot1q` bestaat alleen op switches die ook ISL ondersteunen; op een model dat alleen 802.1Q kent geeft de CLI een foutmelding. Laat de regel dan weg. Poortnamen (Gi0/1...) en het aantal poorten verschillen per model.

Ongebruikte poorten (hier de poorten die niet in een bereik staan) zet je uit en geef je een niet-gebruikt VLAN:

```cisco change admin
interface range GigabitEthernet0/17 - 24
 switchport mode access
 switchport access vlan 999
 shutdown
```

## SW2: afwijkingen ten opzichte van SW1

Hostname `SW2`, beheeradres 192.168.99.12 en deze poortindeling:

```cisco change admin
hostname SW2
!
interface GigabitEthernet0/1
 description Trunk-naar-SW1-Gi0/2
 switchport trunk encapsulation dot1q
 switchport mode trunk
 switchport trunk native vlan 999
 switchport trunk allowed vlan 10,20,30,99
!
interface range GigabitEthernet0/2 - 12
 description KANTOOR-poort
 switchport mode access
 switchport access vlan 10
 spanning-tree portfast
 spanning-tree bpduguard enable
!
interface range GigabitEthernet0/13 - 16
 description GAST-poort
 switchport mode access
 switchport access vlan 20
 spanning-tree portfast
 spanning-tree bpduguard enable
!
interface Vlan99
 ip address 192.168.99.12 255.255.255.0
 no shutdown
```

De overige onderdelen (VLAN-database, SSH, vty, NTP, syslog, `ip default-gateway`) zijn gelijk aan SW1.

## Controle achteraf

Op de router:

```cisco safe
show ip interface brief
show ip route
show ip dhcp binding
show ip nat translations
show ip nat statistics
show access-lists
show ip ssh
show ntp status
show logging
```

Op de switches:

```cisco safe
show vlan brief
show interfaces trunk
show spanning-tree summary
show ip interface brief
show running-config | section line vty
```

Verwachte uitkomsten:

- `show interfaces trunk` toont op beide switches de trunkpoorten met allowed VLAN's 10, 20, 30 en 99 en native VLAN 999.
- Een kantoor-client krijgt een adres tussen 192.168.10.21 en .254 met gateway 192.168.10.1; een gastclient een adres vanaf 192.168.20.11.
- Een ping vanuit VLAN 10 naar 9.9.9.9 geeft een regel in `show ip nat translations`.
- Een gastclient bereikt internet maar niet 192.168.10.1 of 192.168.30.10.
- `ssh beheer@192.168.99.1` werkt vanaf het beheer-VLAN en wordt vanaf andere VLAN's geweigerd.
- `show ntp status` meldt na enkele minuten `Clock is synchronized` (als de tijdserver bereikbaar is).

## Veelvoorkomende fouten

- Trunk-native-VLAN verschilt tussen R1 (geen native), SW1 en SW2: zorg dat beide kanten van een trunk dezelfde native VLAN gebruiken en dat de router de subinterfaces voor alle VLAN's in `allowed vlan` heeft.
- Een VLAN ontbreekt in `allowed vlan` van een trunk: clients in dat VLAN krijgen geen adres.
- `ip nat inside` of `ip nat outside` vergeten op een subinterface: verkeer van dat VLAN wordt niet vertaald.
- De NAT-ACL bevat een netwerk dat je niet wilt vertalen of mist er een dat wel moet.
- De webserver is vanaf internet niet bereikbaar: controleer de ACL's, de standaardgateway op de server (192.168.30.1) en of de ISP poort 443 doorlaat.
- Beheer via SSH lukt niet vanaf je pc: je zit niet in 192.168.99.0/24; sluit je pc tijdelijk aan op een poort in VLAN 99, of voeg je beheeradres toe aan `BEHEER-HOSTS`.

---
id: cisco-packet-tracer-werken-met
title: Cisco Packet Tracer: werken met de simulator
category: cisco
subcategory: Packet Tracer
description: Inleiding op Cisco Packet Tracer: de werkomgeving, apparaten en kabels kiezen, de CLI en Config-tabs, realtime en simulatiemodus, een netwerk opslaan en de handigste werkwijze voor oefenopdrachten.
kind: procedure
platform: Cisco Packet Tracer (Windows, macOS en Linux)
version: Packet Tracer 8.x; menu's verschillen per versie
difficulty: beginner
tech: [Cisco Packet Tracer]
tags: [packet tracer, pt, simulator, netacad, cisco, oefenen, lab, kabel, console, straight-through, crossover, simulatiemodus, realtime, pdu, cli, config tab, pkt, ccna, virtueel lab]
wp: [B1-K2-W1]
related: [cisco-packet-tracer-ios-verschillen, cisco-packet-tracer-oefenopdrachten, cisco-cli-modi-navigatie, cisco-ios-switch-basis]
rights: Geen; installatie vereist een Cisco Networking Academy-account op de officiële site
status: practice
errorcodes: []
source: Cisco Networking Academy (Packet Tracer) | https://www.netacad.com/ | unverified | niet live gecontroleerd; beschikbaarheid, licentie en versies bij Cisco controleren
---

## Doel

Cisco Packet Tracer is een simulator waarmee je netwerken bouwt en configureert zonder echte apparatuur. Het is ideaal om opdrachten uit dit kennisbank veilig uit te proberen: een fout kost niets en je kunt altijd opnieuw beginnen.

> [!INFO] Packet Tracer wordt aangeboden via de Cisco Networking Academy. Controleer op de officiële site hoe je het downloadt en welke voorwaarden gelden. Download alleen van die officiële bron.

## De werkomgeving

- **Apparatenbalk (linksonder)**: kies eerst de categorie (routers, switches, eindapparaten, verbindingen), daarna het model. Sleep een model naar het werkgebied.
- **Logical view** is het standaardwerkgebied. **Physical view** toont gebouwen en kasten; zelden nodig.
- **Realtime mode**: het netwerk draait zoals een echt netwerk. **Simulation mode**: je ziet pakketten stap voor stap door het netwerk lopen, met een lijst van gebeurtenissen en filters per protocol. Dat is zeer handig om te begrijpen wat er gebeurt.

## Kabels kiezen

| Kabel | Gebruik |
|---|---|
| Automatisch kiezen (bliksemschicht) | handig voor beginners; PT kiest een passend type |
| Copper Straight-Through | PC naar switch, router naar switch, switch naar router |
| Copper Cross-Over | zelfde type apparaat naar elkaar (switch-switch, PC-PC, router-router); moderne poorten doen vaak auto-MDIX |
| Console (lichtblauw) | PC (RS232-poort) naar de consolepoort van een router of switch |
| Serieel DCE/DTE | WAN-verbindingen tussen routers met seriële interface |

Kleuren op de linkpunten: groen betekent actief, rood betekent niet verbonden of uitgeschakeld, oranje op een switchpoort betekent dat spanning-tree de poort nog opstart (blokkerend of luisterend). Wacht een halve minuut voor je conclusies trekt.

## Configureren

Klik op een apparaat. De tabs zijn:

- **Physical**: modules toevoegen of verwijderen (apparaat eerst uitzetten met de aan/uit-knop).
- **Config**: grafische instellingen per interface; handig als snelle controle.
- **CLI**: de echte opdrachtregel waarin je IOS-commando's typt. Hier leer je de opdrachten uit de artikelen.
- **Desktop** (op pc's en servers): IP-configuratie, terminal, command prompt, webbrowser.

Een pc stel je in via Desktop, IP Configuration, met een statisch adres of DHCP. Via Desktop, Terminal en een consolekabel kun je op een router of switch inloggen.

## Een eerste voorbeeld

Een pc, een switch en een router verbinden en testen:

```cisco change
enable
configure terminal
hostname R1
interface GigabitEthernet0/0
 ip address 192.168.10.1 255.255.255.0
 no shutdown
end
copy running-config startup-config
```

Controleer daarna:

```cisco safe
show ip interface brief
```

De interface moet `up/up` zijn voordat een ping vanaf de pc werkt.

## Opslaan en bestanden

- Sla je werk op als `.pkt`-bestand (File, Save). Dat bevat de topologie en de opgeslagen configuratie.
- Voer in de CLI `copy running-config startup-config` uit. Zonder die stap verdwijnt de configuratie van een apparaat bij een herstart of na het uitzetten en weer aanzetten.
- Houd per oefening één bestand aan; zet de opgave en je eigen adresplan in een notitie in het bestand (Notes-gereedschap).

## Veelvoorkomende fouten

- De poort blijft rood of oranje: de kabel zit op de verkeerde poort, de poort staat `shutdown`, of spanning-tree is nog bezig.
- De eerste ping geeft een time-out, de volgende slagen: de eerste ping heeft ARP nodig; dat is normaal.
- Een configuratie is weg na een herstart van een apparaat: niet opgeslagen met `copy running-config startup-config`.
- De pc krijgt geen adres: DHCP niet ingesteld op de router of het pc-venster staat op statisch.
- Je typt een commando op de verkeerde plek: let op de prompt (`>`, `#`, `(config)#`, `(config-if)#`).

## Tips

- Gebruik de tab-toets om commando's aan te vullen en `?` voor hulp.
- Gebruik de simulatiemodus met de filters ICMP, ARP en DHCP om te zien waar een pakket stopt.
- Kopieer configuraties uit je artikelen naar het CLI-venster in kleine blokken en controleer na elk blok.

---
id: cisco-packet-tracer-ios-verschillen
title: Cisco Packet Tracer versus echte IOS: verschillen en beperkingen
category: cisco
subcategory: Packet Tracer
description: Waarin Packet Tracer afwijkt van een echte Cisco-router of -switch: beperkte IOS-ondersteuning, afwijkende uitvoer, ontbrekende functies, poortnamen en modellen, en hoe je configuraties veilig van de simulator naar echte apparatuur vertaalt.
kind: reference
platform: Cisco Packet Tracer en echte Cisco IOS-apparatuur
version: Packet Tracer 8.x; ondersteunde functies verschillen per versie en per apparaat
difficulty: gemiddeld
tech: [Cisco Packet Tracer, Cisco IOS]
tags: [packet tracer, ios verschillen, simulator, beperkingen, niet ondersteund, emulatie, echte hardware, gns3, ios versie, show commando, uitvoer, ccna, lab, cisco, simulatie versus emulatie]
wp: [B1-K2-W1, B1-K2-W2]
related: [cisco-packet-tracer-werken-met, cisco-packet-tracer-oefenopdrachten, cisco-ios-iosxe-nxos-verschillen, cisco-show-commandos-spiekbrief]
rights: Geen
status: unverified
errorcodes: []
source: Cisco Networking Academy (Packet Tracer) | https://www.netacad.com/ | unverified | niet live gecontroleerd; ondersteunde functies per versie in de Packet Tracer-documentatie controleren
---

## Doel

Packet Tracer is een **simulator**: het bootst het gedrag van Cisco-apparaten na, maar draait geen echte IOS-images. Daardoor werkt veel precies zoals je het kent, maar zijn er verschillen. Dit artikel helpt je die te herkennen, zodat je niet denkt dat een opdracht fout is als de simulator hem alleen niet kent.

> [!VERIFIEER] De details hieronder zijn algemene ervaringspunten. Welke commando's en functies ondersteund worden, verschilt per Packet Tracer-versie en per apparaatmodel. Controleer bij twijfel de documentatie van jouw versie of probeer het commando met `?` in de CLI.

## Simulatie versus emulatie

| Eigenschap | Packet Tracer | Echt apparaat of emulator (zoals GNS3 of een lab met echte images) |
|---|---|---|
| Software | nagebootst gedrag | echte IOS-image |
| Aantal commando's | een deelverzameling | volledig |
| Prestaties en timing | niet realistisch | echt |
| Hardwarefouten (kabelfouten, PoE-vermogen) | niet of beperkt | echt |
| Uitvoerformaat van `show` | benadert de echte uitvoer | exact |

## Veelvoorkomende verschillen

- **Onbekende of ontbrekende commando's**: een opdracht die op echte apparatuur bestaat kan in Packet Tracer ontbreken of een eenvoudiger resultaat geven. Dat geldt vaker voor geavanceerde opties (QoS, geavanceerde crypto-instellingen, sommige `debug`-varianten).
- **Uitvoer**: kolommen, tellers en meldingen kunnen er iets anders uitzien. Gebruik de uitvoer om te leren, niet als bewijs voor een productiesituatie.
- **Modellen en poorten**: een Catalyst 2960 heeft FastEthernet- en GigabitEthernet-poorten; een router heeft modules die je zelf moet plaatsen. Poortnamen in je configuratie moeten bij het gekozen model passen.
- **Layer 3-switches**: voor `ip routing` en SVI's gebruik je een layer-3-model; de 2960 in veel opdrachten is een layer-2-model (met een beheer-SVI).
- **Trunking**: op een model dat ook ISL kent is `switchport trunk encapsulation dot1q` nodig, op een 2960 niet. Een foutmelding betekent dat het model dit niet nodig heeft.
- **SSH en crypto**: het aanmaken van een RSA-sleutel en SSH werkt in de simulator, maar de ondersteunde algoritmen zijn beperkt. Een SSH-client op een pc in Packet Tracer gedraagt zich anders dan OpenSSH.
- **Tijd**: de klok in de simulator is nagebootst. NTP en tijdgebonden functies zijn beperkt bruikbaar.
- **Persistentie**: configuratie verdwijnt na een herstart van een apparaat als je niet `copy running-config startup-config` uitvoert. Dit is hetzelfde als echt.

## Wat wel goed werkt

De kernonderwerpen van een CCNA-achtig lab werken in de regel prima: VLAN's, trunks, spanning-tree-basis, inter-VLAN-routering, statische routes, OSPF, DHCP, NAT/PAT, standaard en uitgebreide ACL's, port-security en IPv6-basis. Gebruik de simulator dus om de logica en de volgorde van commando's te oefenen.

## Van simulator naar echte apparatuur

1. Controleer elke interfacenaam: `GigabitEthernet0/0` in de simulator bestaat misschien niet op jouw echte model.
2. Controleer de IOS-versie en het platform; bekijk de syntaxis in het artikel en met `?`.
3. Kopieer een configuratie nooit blind naar een productieapparaat. Plak in kleine delen en houd consoletoegang bij de hand.
4. Controleer alle adressen en wachtwoorden; sjablonen bevatten voorbeeldwaarden.
5. Test na elk blok met de `show`-commando's uit het artikel.

## Controle achteraf

Vergelijk de uitkomst van dezelfde `show`-commando's in de simulator en op het echte apparaat:

```cisco safe
show running-config
show ip interface brief
show ip route
show interfaces trunk
```

Een afwijking in de manier van weergeven is normaal; een afwijking in de **inhoud** (ontbrekende route, verkeerde VLAN-toewijzing) wijst op een echt verschil in configuratie.

## Veelvoorkomende fouten

- Aannemen dat een foutmelding in de simulator ook op echte apparatuur zou komen, en omgekeerd.
- Een eigenschap leren die alleen in de simulator werkt (zoals een afwijkende standaardinstelling).
- Opdrachten van een nieuwere IOS-versie gebruiken op een apparaat met een oudere versie.
- De simulator gebruiken als bewijs van prestaties: doorvoersnelheid en latentie zijn niet realistisch.

---
id: cisco-packet-tracer-oefenopdrachten
title: Cisco Packet Tracer oefenopdrachten: van basis tot services en security
category: cisco
subcategory: Packet Tracer
description: Een reeks oefenopdrachten voor Packet Tracer van eenvoudig naar complex: basisconfiguratie, VLAN's, router-on-a-stick, DHCP, NAT, ACL's, SSH, NTP en syslog, IPv6 en een afsluitende kantooropdracht, met per opdracht controlepunten.
kind: reference
platform: Cisco Packet Tracer en echte Cisco IOS-apparatuur
version: Packet Tracer 8.x; opdrachten zijn ook bruikbaar op echte apparatuur
difficulty: gemiddeld
tech: [Cisco Packet Tracer, Cisco IOS]
tags: [packet tracer, oefenopdrachten, oefenen, lab, ccna, vlan, router-on-a-stick, dhcp, nat, pat, acl, ssh, ntp, syslog, ipv6, port security, opdracht, controlepunten, mbo, praktijkopdracht, cisco]
wp: [B1-K2-W1, B1-K2-W2, P2-K2-W1]
related: [cisco-packet-tracer-werken-met, cisco-packet-tracer-ios-verschillen, cisco-config-template-kantoor-services-nat-dhcp, cisco-vlan-aanmaken-toewijzen, cisco-nat-pat-overload, cisco-acl-scenarios-voorbeelden]
rights: Geen
status: practice
errorcodes: []
source: Eigen oefenopdrachten; geen officiële Cisco-bron | https://www.netacad.com/ | general | niet live gecontroleerd; opdrachten zijn zelf opgesteld
---

## Doel

Het beste leer je netwerkconfiguratie door het te doen. Deze opdrachten zijn zelf opgesteld en bouwen op elkaar voort. Werk met een eigen adresplan, noteer de commando's en controleer het resultaat met de `show`-commando's.

## Werkwijze per opdracht

1. Teken de topologie en maak een adrestabel (netwerken, gateways, hostadressen).
2. Bouw de topologie in Packet Tracer en gebruik de juiste kabels.
3. Configureer één blok tegelijk en test na elk blok.
4. Sla de configuratie op met `copy running-config startup-config` en sla het bestand op.
5. Controleer de eindsituatie met de controlepunten.

## De opdrachten

| Nr | Opdracht | Je oefent | Controlepunt |
|---|---|---|---|
| 1 | Twee pc's via een switch met statische adressen | kabels, IP-instellingen, ping | ping tussen pc's lukt |
| 2 | Basisinstellingen op router en switch | hostname, enable secret, banner, `copy run start` | `show running-config` toont de instellingen |
| 3 | Twee VLAN's met trunk tussen twee switches | VLAN's, access- en trunkpoorten | `show vlan brief` en `show interfaces trunk` kloppen; pc's in hetzelfde VLAN pingen elkaar, in verschillende VLAN's niet |
| 4 | Router-on-a-stick | subinterfaces, dot1Q | pc's in verschillende VLAN's pingen elkaar via de router |
| 5 | DHCP-server op de router | pool, uitsluitingen, relay | pc's krijgen adres; `show ip dhcp binding` toont ze |
| 6 | PAT naar een "internet"-router | NAT inside/outside, overload | `show ip nat translations` toont vertalingen bij een ping naar buiten |
| 7 | Poortdoorverwijzing naar een webserver | statische NAT met poort | de webbrowser op een externe pc toont de webpagina |
| 8 | Standaard-ACL voor beheertoegang | access-class op vty | SSH vanaf een toegestane pc werkt, vanaf een andere niet |
| 9 | Uitgebreide ACL voor een gastnetwerk | ACL-volgorde, deny/permit | gast bereikt de server niet, wel internet |
| 10 | SSH instellen en Telnet uitzetten | hostname, domein, RSA, `transport input ssh` | `show ip ssh` en een geslaagde SSH-sessie |
| 11 | Port-security op accesspoorten | maximum, sticky, violation | een extra pc veroorzaakt een violation; `show port-security` toont het |
| 12 | NTP en syslog | tijdbron, logging host | `show ntp status` en logregels op de syslog-server |
| 13 | IPv6 op een router en twee pc's | unicast-routing, SLAAC | pc's krijgen een IPv6-adres en pingen elkaar |
| 14 | Statische en standaardroutes tussen twee kantoren | `ip route` | ping tussen de LAN's van beide routers |
| 15 | Afsluiting: klein kantoor met alles | VLAN's, DHCP, NAT, ACL, SSH, NTP | zie het sjabloon voor een klein kantoor |

## Uitwerking van opdracht 6 (PAT)

Topologie: een LAN 192.168.10.0/24 achter R1, een WAN-link 203.0.113.0/30 (R1 .2, "ISP" .1) en een "internet"-router of server achter de ISP. De uitwerking met een standaard-ACL:

```cisco change
ip access-list standard NAT-INSIDE
 permit 192.168.10.0 0.0.0.255
!
interface GigabitEthernet0/0
 ip nat inside
!
interface GigabitEthernet0/1
 ip nat outside
!
ip nat inside source list NAT-INSIDE interface GigabitEthernet0/1 overload
ip route 0.0.0.0 0.0.0.0 203.0.113.1
```

Controle:

```cisco safe
show ip nat translations
show ip nat statistics
show ip route
```

Zorg dat de "ISP"-router een route heeft terug naar het WAN-netwerk (de buitenkant van NAT); naar het privé-LAN heeft hij geen route nodig, omdat alle verkeer vertaald wordt naar het WAN-adres.

## Uitwerking van opdracht 8 (vty beperken)

```cisco change
ip access-list standard BEHEER-HOSTS
 permit host 192.168.10.5
!
line vty 0 4
 access-class BEHEER-HOSTS in
 transport input ssh
 login local
```

Test vanaf de pc met adres 192.168.10.5 met de SSH-client (Desktop, Command Prompt) en vanaf een andere pc. Controleer de tellers met `show access-lists`.

## Afronding en beoordeling

Een goede oplevering bevat: de topologie met adrestabel, de eindconfiguratie van elk apparaat, de uitvoer van de controle-commando's en een korte lijst van problemen die je tegenkwam en hoe je ze oploste.

## Veelvoorkomende fouten

- Alles tegelijk configureren en dan zoeken: bouw stap voor stap en test onderweg.
- Het adresplan wijzigen zonder alle apparaten aan te passen.
- Vergeten op te slaan voor een apparaat wordt herstart.
- Een standaardroute naar het verkeerde next-hop-adres: controleer met `show ip route` en een ping naar de next hop.

---
id: cisco-ssh-troubleshooting-diagnosepad
title: SSH naar een Cisco-apparaat werkt niet: diagnosepad
category: cisco
subcategory: Beheer
description: Stapsgewijs uitzoeken waarom een SSH-verbinding naar een Cisco router of switch faalt: connection refused, time-out, permission denied, algoritme-fouten van moderne clients en een gewijzigde hostsleutel.
kind: troubleshooting
platform: Cisco IOS en IOS XE; SSH-client op Windows, Linux of macOS
version: IOS 15.x en IOS XE; clientmeldingen verschillen per client en versie
difficulty: gemiddeld
tech: [Cisco IOS, SSH, OpenSSH]
tags: [ssh, ssh werkt niet, connection refused, connection timed out, permission denied, no matching key exchange method, host key verification failed, remote host identification has changed, debug ip ssh, show ip ssh, show ssh, vty, access-class, troubleshooting, diagnose, cisco, telnet]
wp: [B1-K1-W1, B1-K2-W2]
related: [cisco-ssh-inschakelen-stap-voor-stap, cisco-line-vty-console-beveiligen, cisco-acl-vty-access-class, cisco-aaa-lokaal-username-privilege, cisco-ssh-aaa-tacacs-radius-beheer]
rights: Console- of bestaande beheertoegang op het apparaat; gewone gebruiker op de client
status: practice
errorcodes: []
source: Cisco IOS Security Configuration Guide (Secure Shell) | https://www.cisco.com/ | unverified | niet live gecontroleerd; syntaxis en meldingen per versie controleren
---

## Symptoom

Je kunt niet met SSH inloggen op een Cisco-apparaat. De foutmelding op de client vertelt in welke laag het probleem zit. Werk van onder naar boven.

## Stap 1: is het apparaat bereikbaar?

Vanaf de client:

```powershell safe
ping 192.168.99.1
Test-NetConnection 192.168.99.1 -Port 22
```

- Ping en poort 22 lukken niet: routing, VLAN, firewall of ACL tussen client en apparaat. Zie het diagnosepad voor layer 2 en routing.
- Ping lukt, poort 22 niet (`TcpTestSucceeded : False`): SSH staat niet aan op het apparaat, een ACL blokkeert, of de vty staat niet op SSH.

## Stap 2: wat zegt de client?

| Melding | Betekenis | Actie |
|---|---|---|
| `Connection refused` | het apparaat luistert niet op poort 22 | controleer of SSH aan staat en of `transport input ssh` klopt |
| `Connection timed out` | pakketten komen niet aan of niet terug | routing, ACL, firewall, `access-class` |
| `Permission denied` | login mislukt | gebruikersnaam, wachtwoord, AAA-methode |
| `no matching key exchange method found` | client en apparaat hebben geen gezamenlijk algoritme | zie hieronder |
| `REMOTE HOST IDENTIFICATION HAS CHANGED` | hostsleutel is gewijzigd | zie hieronder |

## Stap 3: controleer op het apparaat (via console)

```cisco safe
show ip ssh
show ssh
show running-config | section line vty
show running-config | include username|aaa|domain-name|hostname
show crypto key mypubkey rsa
show access-lists
```

Wat controleer je?

- `show ip ssh` meldt `SSH Enabled - version 2.0`? Zo niet: er is geen RSA-sleutel of de hostname of domeinnaam ontbreekt.
- Staat onder `line vty` een `transport input` die SSH toelaat, en een `login local` of `login authentication` die klopt?
- Is er een `access-class`? Staat het bronadres van de client in die ACL (`show access-lists` laat de tellers zien)?
- Zijn er voldoende vty-lijnen vrij? `show users` laat zien wie de lijnen bezet.

## Stap 4: live meekijken

```cisco change admin
debug ip ssh
```

Maak een nieuwe verbinding en lees de meldingen. Zet de debug daarna uit:

```cisco change admin
undebug all
```

> [!WAARSCHUWING] Zet debug-uitvoer niet lang aan op een drukke productierouter, en doe het bij voorkeur op de console zodat de uitvoer jouw eigen SSH-sessie niet verstoort.

## Oude apparaten en moderne clients

Een moderne SSH-client weigert verouderde algoritmen. Je ziet dan een melding als `Unable to negotiate with ... no matching key exchange method found`. De juiste oplossing is de software op het apparaat bijwerken. Als noodgreep, tijdelijk, kun je op de client een verouderd algoritme toestaan:

```bash change
ssh -o KexAlgorithms=+diffie-hellman-group14-sha1 -o HostKeyAlgorithms=+ssh-rsa beheer@192.168.99.1
```

> [!VERIFIEER] Welk algoritme het apparaat aanbiedt staat in de foutmelding van de client onder "Their offer". Vul die naam in, in plaats van het voorbeeld. Verouderde algoritmen verzwakken de beveiliging; gebruik dit alleen tijdelijk en alleen naar het apparaat dat het nodig heeft.

## Gewijzigde hostsleutel

Na het opnieuw aanmaken van de RSA-sleutel of het vervangen van het apparaat meldt de client dat de hostsleutel is gewijzigd. Controleer eerst of dat klopt (heb jij of een collega de sleutel net vervangen?). Zo ja, verwijder de oude sleutel uit het bestand met bekende hosts:

```bash change
ssh-keygen -R 192.168.99.1
```

> [!LET OP] Een onverwachte hostsleutelwijziging kan wijzen op een man-in-the-middle-aanval. Verwijder de sleutel pas als je zeker weet dat de wijziging legitiem is.

## Veelvoorkomende oorzaken op het apparaat

- Geen RSA-sleutel of ontbrekende `ip domain-name`.
- `login local` ingesteld zonder `username`.
- `aaa new-model` aan, maar de lijn gebruikt een niet-bestaande method list.
- Een `access-class` laat de client niet toe.
- `transport input` bevat geen `ssh` (bijvoorbeeld `transport input none`).
- Een tijdelijke blokkade door `login block-for` na mislukte pogingen (je kunt de verbinding enige tijd niet opzetten).

## Controle achteraf

Een geslaagde verbinding laat `show users` en `show ssh` een sessie van jouw client zien. Sla een werkende configuratie op met `copy running-config startup-config`.

---
id: cisco-dhcp-troubleshooting-diagnosepad
title: Cisco DHCP-server of relay werkt niet: diagnosepad
category: cisco
subcategory: DHCP
description: Systematisch uitzoeken waarom clients geen adres krijgen van een Cisco DHCP-server of via een relay: VLAN en trunk, pool en uitsluitingen, conflicten, helper-address, ACL's en DHCP snooping, met show- en debugopdrachten.
kind: troubleshooting
platform: Cisco IOS en IOS XE (router of layer-3-switch)
version: IOS 15.x en IOS XE; syntaxis per versie controleren
difficulty: gemiddeld
tech: [Cisco IOS, DHCP]
tags: [dhcp, dhcp troubleshooting, geen ip-adres, 169.254, apipa, ip helper-address, dhcp relay, show ip dhcp binding, show ip dhcp pool, show ip dhcp conflict, debug ip dhcp server, dhcp snooping, trust, bootps, udp 67, udp 68, cisco, diagnose]
wp: [B1-K1-W1, B1-K2-W2]
related: [cisco-dhcp-pool-reserveringen-conflicten, cisco-dhcp-server-relay-ip-helper, dhcp-probleem-169-254-diagnosepad, dhcp-scope-uitputting-diagnose, cisco-port-security-dhcp-snooping-dai]
rights: Privileged EXEC (enable) op router of switch
status: practice
errorcodes: []
source: Cisco IOS IP Addressing Services Configuration Guide (DHCP) | https://www.cisco.com/ | unverified | niet live gecontroleerd; syntaxis en uitvoer per versie controleren
---

## Symptoom

Clients krijgen geen IP-adres (een Windows-client meldt 169.254.x.x) of een adres uit het verkeerde netwerk, terwijl DHCP op een Cisco router of layer-3-switch is ingesteld.

## Stap 1: bepaal waar DHCP wordt afgehandeld

- Zit de client in hetzelfde netwerk als de DHCP-server (de router zelf)? Dan komt het verzoek rechtstreeks binnen op de interface.
- Zit de DHCP-server in een ander netwerk? Dan moet de gateway van de client het verzoek doorsturen met `ip helper-address`.

## Stap 2: controleer de laag eronder

DHCP gebruikt broadcast binnen het VLAN. Controleer eerst de basis:

```cisco safe
show vlan brief
show interfaces trunk
show interfaces status
show ip interface brief
```

- Staat de poort van de client in het juiste VLAN?
- Staat het VLAN op de trunk naar de router of layer-3-switch (allowed VLAN's)?
- Is de gateway-interface (subinterface of SVI) `up/up` met een adres in het juiste netwerk?

## Stap 3: controleer de DHCP-server

```cisco safe
show running-config | section dhcp
show ip dhcp pool
show ip dhcp binding
show ip dhcp conflict
show ip dhcp server statistics
```

Zoek naar:

- Bestaat er een pool voor het netwerk van de interface waarop het verzoek binnenkomt?
- Is de pool uitgeput (geen adressen meer beschikbaar)? Pas de lease aan of vergroot het bereik.
- Staan adressen in de conflictlijst? Verwijder ze met `clear ip dhcp conflict *` nadat je de oorzaak weghaalt.
- Is `service dhcp` niet uitgezet? Zie `show running-config | include service dhcp`.
- In `show ip dhcp server statistics`: loopt het aantal `DHCPDISCOVER` op, terwijl `DHCPOFFER` nul blijft? Dan komen verzoeken wel aan, maar vindt de server geen pool of adres.

## Stap 4: controleer de relay (als de server elders staat)

```cisco safe
show running-config interface GigabitEthernet0/0.10
show ip route 192.168.30.10
ping 192.168.30.10
```

- Staat `ip helper-address <server>` op de interface waar de clients zitten (de kant van de client, niet van de server)?
- Heeft de DHCP-server een pool voor het netwerk van de client en een route terug naar het adres van de relay-interface?
- Staat er een ACL tussen relay en server die UDP-poorten 67 en 68 blokkeert?

## Stap 5: kijk wat er gebeurt

```cisco change admin
debug ip dhcp server events
debug ip dhcp server packet
```

Laat een client een nieuw adres vragen (op Windows: `ipconfig /release` en `ipconfig /renew`) en lees de meldingen. Zet de debug daarna uit:

```cisco change admin
undebug all
```

> [!WAARSCHUWING] Debug-uitvoer kan op een drukke router veel berichten geven. Zet hem alleen kort aan.

## Stap 6: DHCP snooping en andere beveiligingen

Staat DHCP snooping aan op de switch? Dan accepteren alleen vertrouwde poorten (naar de DHCP-server of de router) DHCP-antwoorden.

```cisco safe
show ip dhcp snooping
show ip dhcp snooping binding
show port-security
```

- Is de poort naar de router of server als `trust` ingesteld? Zo niet, dan worden antwoorden weggegooid.
- Staat een port-security-overtreding op de poort (poort err-disabled)?

## Veelvoorkomende oorzaken

| Oorzaak | Herkenning |
|---|---|
| Client in het verkeerde VLAN | `show vlan brief` toont de poort in een ander VLAN |
| VLAN niet op de trunk | `show interfaces trunk` laat het VLAN niet zien |
| Pool ontbreekt of overlapt | `show ip dhcp pool` toont niets voor dit netwerk |
| Pool uitgeput | geen beschikbare adressen in `show ip dhcp pool` |
| `ip helper-address` ontbreekt | `show running-config interface ...` mist de regel |
| Snooping blokkeert antwoord | poort naar de server niet `trust` |
| Tweede (onbedoelde) DHCP-server | clients krijgen een vreemd adres of een vreemde gateway |

## Controle achteraf

Laat een client opnieuw een adres vragen en controleer:

```cisco safe
show ip dhcp binding
```

De client moet verschijnen met een adres uit het juiste bereik. Test daarna een ping naar de gateway en naar buiten.

---
id: cisco-hardening-basis-sjabloon
title: Cisco hardening-sjabloon: basisconfiguratie voor beheer en services
category: cisco
subcategory: Sjablonen
description: Kopieerbaar basis-hardeningsjabloon voor een Cisco router of switch: beheertoegang, wachtwoorden, logging, NTP, services en interfaces, met aanwijzingen wat je per omgeving moet aanpassen en hoe je het controleert.
kind: template
platform: Cisco IOS en IOS XE (router en switch)
version: IOS 15.x en IOS XE; sommige regels zijn platformafhankelijk
difficulty: gevorderd
tech: [Cisco IOS, hardening]
tags: [hardening, sjabloon, template, baseline, basisconfiguratie, beveiliging, ssh, login block-for, exec-timeout, no ip http server, logging, ntp, snmp, banner, standaardconfiguratie, nieuw apparaat, uitrol, cisco]
wp: [B1-K2-W1, P2-K2-W1]
related: [cisco-device-hardening-checklist, cisco-ssh-inschakelen-stap-voor-stap, cisco-line-vty-console-beveiligen, cisco-enable-secret-type7-wachtwoorden, cisco-syslog-severity-logging-host, cisco-ntp-configuratie-authenticatie, cisco-banners-login-motd-exec]
rights: Privileged EXEC (enable); console-toegang aanbevolen
status: practice
errorcodes: []
source: Cisco Guide to Harden Cisco IOS Devices | https://www.cisco.com/ | unverified | niet live gecontroleerd; zoek de actuele hardening-gids op cisco.com
---

## Doel

Dit sjabloon geeft een veilige beginconfiguratie voor een nieuw Cisco-apparaat. Pas de waarden aan voor je omgeving en breng het in kleine blokken aan, met consoletoegang bij de hand. De achtergrond per onderdeel staat in de afzonderlijke artikelen en in de hardening-checklist.

> [!WAARSCHUWING] Dit is een sjabloon met voorbeeldwaarden. Vervang alle `VERVANG-...`-teksten en adressen. Plak het niet blind op een productieapparaat: een verkeerde `access-class` of `aaa`-instelling kan je buitensluiten.

## Variabelen om aan te passen

| Variabele | Voorbeeld |
|---|---|
| Hostname | R1 |
| Domeinnaam | kantoor.example.local |
| Beheernetwerk | 192.168.99.0/24 |
| NTP- en syslog-server | 192.168.99.10 |
| Tijdzone | CET (UTC+1) met zomertijd |

## Blok 1: identiteit en wachtwoorden

```cisco change admin
hostname R1
ip domain-name kantoor.example.local
no ip domain-lookup
service password-encryption
enable secret VERVANG-ENABLE-WACHTWOORD
no enable password
username beheer privilege 15 secret VERVANG-BEHEER-WACHTWOORD
```

## Blok 2: SSH en lijnen

```cisco change admin
crypto key generate rsa modulus 2048
ip ssh version 2
ip ssh time-out 60
ip ssh authentication-retries 3
login block-for 120 attempts 3 within 60
login on-failure log
!
ip access-list standard BEHEER-HOSTS
 permit 192.168.99.0 0.0.0.255
!
line console 0
 login local
 exec-timeout 5 0
 logging synchronous
line vty 0 4
 login local
 transport input ssh
 access-class BEHEER-HOSTS in
 exec-timeout 5 0
 logging synchronous
line aux 0
 no exec
 transport input none
```

Heeft het apparaat meer vty-lijnen (zie `show line`), stel dan `line vty 0 15` in.

## Blok 3: banner

```cisco change admin
banner login #
Alleen voor geautoriseerd gebruik. Activiteit kan worden vastgelegd.
#
```

## Blok 4: tijd en logging

```cisco change admin
clock timezone CET 1
clock summer-time CEST recurring last Sun Mar 2:00 last Sun Oct 3:00
ntp server 192.168.99.10
service timestamps log datetime msec localtime show-timezone
service timestamps debug datetime msec localtime show-timezone
logging host 192.168.99.10
logging trap informational
logging buffered 16384 informational
```

## Blok 5: onnodige services

```cisco change admin
no ip http server
no ip http secure-server
no ip bootp server
no ip source-route
no service pad
```

> [!VERIFIEER] Niet elke regel bestaat op elke IOS-versie of elk platform. Een foutmelding bij een regel die niet (meer) bestaat is geen probleem; controleer wel of de bedoelde functie echt uit staat.

## Blok 6: interfaces

Voor interfaces naar onvertrouwde netwerken (bijvoorbeeld de WAN-poort):

```cisco change admin
interface GigabitEthernet0/1
 no ip redirects
 no ip proxy-arp
 no cdp enable
```

Voor ongebruikte switchpoorten:

```cisco change admin
interface range GigabitEthernet0/17 - 24
 switchport mode access
 switchport access vlan 999
 shutdown
```

VLAN 999 is hier een voorbeeld van een ongebruikt VLAN dat je eerst moet aanmaken.

## Opslaan

```cisco change admin
end
copy running-config startup-config
```

## Controle achteraf

```cisco safe
show running-config | section line
show running-config | include http|source-route|password|enable
show ip ssh
show ntp status
show logging
show ip interface brief
```

Controleer ook vanaf een ander apparaat dat Telnet geweigerd wordt, dat SSH vanaf het beheernetwerk werkt en dat het apparaat logregels naar de syslog-server stuurt.

## Veelvoorkomende fouten

- Het sjabloon in één keer plakken en jezelf buitensluiten: werk per blok en test SSH in een tweede sessie voor je de eerste sluit.
- Vergeten op te slaan, waardoor de beveiliging na een herstart weg is.
- Een gedeelde of standaardwachtwoord laten staan: elk apparaat een eigen, sterk wachtwoord.
- Het sjabloon eenmalig toepassen en daarna niet meer controleren: leg het vast in je documentatie en herhaal de controle na updates.

---
id: cisco-services-security-spiekbrief
title: Cisco services en security: spiekbrief van commando's
category: cisco
subcategory: Naslag
description: Compacte spiekbrief met de belangrijkste commando's en controle-opdrachten voor NAT, ACL, DHCP, NTP, syslog, SNMP, SSH, AAA, IPv6, GRE, IPsec en QoS op Cisco IOS, met verwijzing naar de uitgebreide artikelen.
kind: reference
platform: Cisco IOS en IOS XE (router en switch)
version: IOS 15.x en IOS XE; syntaxis per versie controleren
difficulty: beginner
tech: [Cisco IOS]
tags: [spiekbrief, cheat sheet, naslag, commando overzicht, nat, acl, dhcp, ntp, syslog, snmp, ssh, aaa, ipv6, gre, ipsec, qos, show commando, cisco, samenvatting]
wp: [B1-K2-W1, B1-K2-W2]
related: [cisco-show-commandos-spiekbrief, cisco-nat-show-commandos-lezen, cisco-acl-scenarios-voorbeelden, cisco-dhcp-pool-reserveringen-conflicten, cisco-ntp-configuratie-authenticatie, cisco-syslog-severity-logging-host, cisco-snmp-v2c-v3-basis-waarschuwingen, cisco-ssh-inschakelen-stap-voor-stap, cisco-aaa-lokaal-username-privilege, cisco-ipv6-basis-unicast-routing-adressen, cisco-gre-tunnel-basis, cisco-ipsec-site-to-site-concept, cisco-qos-cbwfq-llq-concept]
rights: Privileged EXEC (enable)
status: practice
errorcodes: []
source: Cisco IOS Command References | https://www.cisco.com/ | unverified | niet live gecontroleerd; syntaxis per platform en IOS-versie controleren
---

## Doel

Een overzicht om snel een commando terug te vinden. Voor uitleg, volgorde, risico's en voorbeelden volg je de verwijzingen. Een commando zonder uitleg is nooit een vervanging voor begrip van wat het doet.

## NAT

| Taak | Commando |
|---|---|
| Interface als inside of outside | `ip nat inside` of `ip nat outside` (onder de interface) |
| PAT met interfaceadres | `ip nat inside source list NAAM interface Gi0/1 overload` |
| Statische NAT met poort | `ip nat inside source static tcp 192.168.30.10 443 interface Gi0/1 443` |
| Vertalingen tonen | `show ip nat translations` |
| Tellers en interfaces | `show ip nat statistics` |
| Tabel wissen (let op) | `clear ip nat translation *` |

## ACL

| Taak | Commando |
|---|---|
| Benoemde standaard ACL | `ip access-list standard NAAM` |
| Benoemde uitgebreide ACL | `ip access-list extended NAAM` |
| Koppelen aan een interface | `ip access-group NAAM in` of `out` |
| Koppelen aan vty | `access-class NAAM in` |
| Regels en tellers tonen | `show access-lists` |
| Koppeling per interface | `show ip interface Gi0/0` |
| IPv6-ACL toepassen | `ipv6 traffic-filter NAAM in` |

## DHCP

| Taak | Commando |
|---|---|
| Adressen uitsluiten | `ip dhcp excluded-address 192.168.10.1 192.168.10.20` |
| Pool maken | `ip dhcp pool NAAM` met `network`, `default-router`, `dns-server` |
| Relay | `ip helper-address 192.168.30.10` (onder de clientinterface) |
| Bindings tonen | `show ip dhcp binding` |
| Pool en conflicten | `show ip dhcp pool`, `show ip dhcp conflict` |

## NTP, syslog en SNMP

| Taak | Commando |
|---|---|
| Tijdzone | `clock timezone CET 1` |
| NTP-server | `ntp server 192.0.2.10` |
| NTP-status | `show ntp status`, `show ntp associations` |
| Syslog-server | `logging host 192.168.99.10` |
| Niveau naar server | `logging trap informational` |
| Logbuffer | `logging buffered 16384 informational`, `show logging` |
| SNMP v2c read-only met ACL | `snmp-server community STRING RO ACL` |
| SNMP tonen | `show snmp`, `show snmp user` |

## Beheer en beveiliging

| Taak | Commando |
|---|---|
| RSA-sleutel | `crypto key generate rsa modulus 2048` |
| SSH versie 2 | `ip ssh version 2` |
| Alleen SSH op vty | `transport input ssh` |
| Time-out | `exec-timeout 5 0` |
| Loginblokkade | `login block-for 120 attempts 3 within 60` |
| Gebruiker | `username NAAM privilege 15 secret WACHTWOORD` |
| AAA aanzetten | `aaa new-model` (eerst gebruikers aanmaken) |
| Enable secret | `enable secret WACHTWOORD` |
| Banner | `banner login #tekst#` |
| SSH-status | `show ip ssh`, `show ssh` |

## IPv6

| Taak | Commando |
|---|---|
| Routering aan | `ipv6 unicast-routing` |
| Adres | `ipv6 address 2001:db8:10:1::1/64` |
| Link-local | `ipv6 address FE80::1 link-local` |
| Overzicht | `show ipv6 interface brief` |
| Buren | `show ipv6 neighbors` |
| Routes | `show ipv6 route` |

## Tunnels, VPN en QoS

| Taak | Commando |
|---|---|
| GRE-tunnel | `interface Tunnel0` met `tunnel source` en `tunnel destination` |
| GRE controleren | `show interfaces Tunnel0` |
| IPsec fase 1 | `show crypto isakmp sa` |
| IPsec fase 2 | `show crypto ipsec sa` |
| QoS-policy koppelen | `service-policy output NAAM` |
| QoS tonen | `show policy-map interface Gi0/1` |

## Controle achteraf

Een set controlecommando's die altijd veilig is (alleen lezen):

```cisco safe
show running-config | section line
show ip interface brief
show access-lists
show ip nat statistics
show ntp status
show logging
```

## Veelvoorkomende fouten

- Een configuratiecommando uitvoeren op het verkeerde apparaat of in de verkeerde modus: controleer altijd de prompt.
- Een ACL of AAA-wijziging doorvoeren zonder consoletoegang.
- Een werkende configuratie niet opslaan met `copy running-config startup-config`.
- Aannemen dat een commando op elk platform hetzelfde werkt: controleer syntaxis met `?`.
