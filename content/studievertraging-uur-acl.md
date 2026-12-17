---
id: studievertraging-acl
title: ACL's uitgelegd: standaard en uitgebreid, wildcardmasks, volgorde en toepassen
category: studievertraging-uur
subcategory: Beveiliging
description: Hoe een access control list pakketten filtert: van boven naar beneden, impliciete deny, wildcardmasks, standaard versus uitgebreid, plaatsing, toepassen met in/out, en verificatie met show en match-tellers.
kind: procedure
platform: Cisco IOS op routers en L3-switches; in Packet Tracer met router-on-a-stick. Port-ACL's op L2-switches verschillen per model
version: IPv4 ACL's, Cisco IOS 15.x
difficulty: gevorderd
tech: [ACL, Cisco IOS, wildcard mask, router-on-a-stick, Packet Tracer]
tags: [acl, access list, access-list, ip access-group, access-class, standard acl, extended acl, named acl, wildcard, wildcard mask, host, any, implicit deny, permit, deny, remark, resequence, show access-lists, match, in, out, studievertraging]
wp: [B1-K2-W1, B1-K2-W2]
related: [pt-standaard-en-uitgebreide-acl, cisco-acl-extended-regels-en-volgorde, cisco-acl-troubleshooting, cisco-acl-vty-access-class, studievertraging-access-trunking, studievertraging-vlan]
rights: Aanmaken en koppelen van ACL's vraagt configuratierechten; een verkeerde ACL op een productie-router kan verkeer blokkeren, en de beheertoegang afsnijden
status: practice
errorcodes: []
source: Cisco IOS Security Configuration Guide (IP access lists) | https://www.cisco.com/ | unverified | niet live gecontroleerd (2026-12); exacte syntaxis en poortnamen per IOS-versie controleren
---

## Doel

Een router verbindt netwerken. Standaard laat hij al het verkeer door dat hij kan routeren. Een **ACL (access control list)** zegt: "hier mag dit wel, hier niet". Denk aan een portier met een lijst. Elk pakket wordt tegen de lijst gelegd, van boven naar beneden, en bij de eerste treffer wordt beslist.

Dit artikel legt uit hoe die lijst werkt, hoe je hem schrijft zonder jezelf buiten te sluiten, en hoe je controleert wat hij doet.

## Kernbegrippen

- **ACE (access control entry)**: één regel in de ACL, bijvoorbeeld `permit tcp ... eq www`.
- **Permit / deny**: laat het pakket door, of gooit het weg.
- **Impliciete deny any**: aan het einde van elke ACL staat een onzichtbare regel die alles weigert wat nog niet gematcht is. Daarom is `permit ip any any` vaak nodig.
- **Eerste match wint**: na een treffer stopt de verwerking. Specifiek moet dus vóór algemeen staan.
- **Wildcardmask**: het omgekeerde van een subnetmasker. Een **0** betekent "deze bit moet kloppen", een **1** betekent "deze bit maakt niet uit".
- **Standaard ACL**: filtert alleen op **bron-IP**. Nummers 1–99 en 1300–1999.
- **Uitgebreide ACL**: filtert op protocol, bron-IP, doel-IP, poorten. Nummers 100–199 en 2000–2699.
- **Named ACL**: dezelfde types, maar met een naam. Regels krijgen volgnummers, zodat je later tussen regels kunt invoegen.
- **Richting**: `in` is het pakket dat de router binnenkomt op die interface, vóór de routeringsbeslissing. `out` is het pakket dat de router verlaat via die interface. Altijd vanuit de router gezien.

## Wildcardmask

De wildcard bepaalt welke bits van een adres gecontroleerd worden.

| Doel | Subnetmasker | Wildcard |
|---|---|---|
| Eén host | 255.255.255.255 | 0.0.0.0 (of keyword `host`) |
| /30 | 255.255.255.252 | 0.0.0.3 |
| /27 | 255.255.255.224 | 0.0.0.31 |
| /24 | 255.255.255.0 | 0.0.0.255 |
| /16 | 255.255.0.0 | 0.0.255.255 |
| Alles | 0.0.0.0 | 255.255.255.255 (of keyword `any`) |

Berekening: wildcard = 255 min elk octet van het subnetmasker. 255 − 255 = 0, 255 − 0 = 255, 255 − 224 = 31.

Let op de valkuil: `192.168.10.0 255.255.255.0` is **geen** subnetmasker maar een wildcard. Die betekent: alleen het adres 192.168.10.0 exact. Let altijd op welk getal je invult.

## Standaard versus uitgebreid: waar zet je de ACL?

| | Standaard | Uitgebreid |
|---|---|---|
| Filtert op | bron-IP | bron, bestemming, protocol, poort |
| Plaatsing | **dicht bij de bestemming** | **dicht bij de bron** |
| Waarom | Een standaard ACL kan niet onderscheiden waar het verkeer heen gaat. Dicht bij de bron zou je al het verkeer van die bron blokkeren, ook naar plekken waar het mag. | Je kunt precies beschrijven wat je wilt tegenhouden, dus het kan zo vroeg mogelijk weg. |

## Configuratie

Voorbeeldopzet: router-on-a-stick, met subinterfaces voor VLAN 10 (192.168.10.0/24), VLAN 20 (192.168.20.0/24) en de server op 192.168.20.100 (zie [studievertraging-vlan](studievertraging-vlan)).

### A. Standaard genummerde ACL: PC3 mag niet naar VLAN 20

PC3 heeft adres 192.168.10.11. De ACL staat dicht bij de bestemming, dus op de interface naar VLAN 20, uitgaand.

```cisco change
R1(config)# access-list 10 remark Blokkeer PC3 naar VLAN 20
R1(config)# access-list 10 deny host 192.168.10.11
R1(config)# access-list 10 permit any
R1(config)# interface gigabitethernet0/0.20
R1(config-subif)# ip access-group 10 out
```

- `remark` is commentaar. Het staat in de config, niet in de uitvoer van `show access-lists`.
- `deny host 192.168.10.11` is hetzelfde als `deny 192.168.10.11 0.0.0.0`.
- `permit any` is nodig. Zonder deze regel blokkeert de impliciete deny alles naar VLAN 20.
- `out` op de VLAN 20-subinterface: verkeer dat VLAN 20 binnenkomt, is niet gefilterd. Verkeer dat de router naar VLAN 20 stuurt, wordt gefilterd.

### B. Uitgebreide named ACL: VLAN 10 mag alleen web en ping naar de server

De ACL staat dicht bij de bron, dus inkomend op de VLAN 10-subinterface.

```cisco change
R1(config)# ip access-list extended VLAN10-IN
R1(config-ext-nacl)# remark Web naar de server toestaan
R1(config-ext-nacl)# 10 permit tcp 192.168.10.0 0.0.0.255 host 192.168.20.100 eq www
R1(config-ext-nacl)# 20 permit tcp 192.168.10.0 0.0.0.255 host 192.168.20.100 eq 443
R1(config-ext-nacl)# 30 permit icmp 192.168.10.0 0.0.0.255 192.168.20.0 0.0.0.255 echo
R1(config-ext-nacl)# 40 deny ip 192.168.10.0 0.0.0.255 192.168.20.0 0.0.0.255
R1(config-ext-nacl)# 50 permit ip any any
R1(config-ext-nacl)# exit
R1(config)# interface gigabitethernet0/0.10
R1(config-subif)# ip access-group VLAN10-IN in
```

Lees het van boven naar beneden:
- 10 en 20: HTTP en HTTPS van VLAN 10 naar de server.
- 30: ping-verzoeken naar VLAN 20.
- 40: al het andere van VLAN 10 naar VLAN 20 is verboden.
- 50: al het overige verkeer (internet, andere VLAN's) is toegestaan.

[!LET OP] Regel 40 blokkeert ook **antwoorden** die VLAN 10 terugkrijgt. Dat is de reden waarom ACL's "stateless" zijn: het retourverkeer moet je zelf expliciet toestaan.

### C. Retourverkeer: waarom ping van PC2 naar PC1 faalt

Vraag voor de les: kan PC2 (VLAN 20) PC1 (VLAN 10) pingen?

- De echo-request van PC2 naar PC1 gaat de router in via VLAN 20. Op VLAN 20 is er geen ACL, dus die mag door.
- De echo-reply van PC1 naar PC2 komt de router in via VLAN 10. Die matcht regel 40 (deny), dus die wordt weggegooid.

Oplossing: voeg een regel toe die de echo-reply van VLAN 10 toestaat:

```cisco change
R1(config)# ip access-list extended VLAN10-IN
R1(config-ext-nacl)# 25 permit icmp 192.168.10.0 0.0.0.255 192.168.20.0 0.0.0.255 echo-reply
```

Voor TCP-antwoorden gebruik je `established` in plaats van de hele retourregel.

### D. Regels bewerken en invoegen

Named ACL's hebben volgnummers. Daardoor kun je tussenin invoegen en individuele regels verwijderen.

```cisco change
R1(config)# ip access-list extended VLAN10-IN
R1(config-ext-nacl)# 25 permit icmp 192.168.10.0 0.0.0.255 192.168.20.0 0.0.0.255 echo-reply
R1(config-ext-nacl)# no 20
R1(config-ext-nacl)# exit
```

- `25 ...` voegt de regel in tussen 20 en 30.
- `no 20` verwijdert alleen regel 20.
- Hernummeren met gaten: `ip access-list resequence VLAN10-IN 10 10`.

[!LET OP] Bij een **genummerde** ACL (klassieke syntaxis) komt een nieuwe regel onderaan, na de `permit any`. Die regel wordt dan nooit geraakt. Gebruik named ACL's of het volgnummer-formaat als je regels wilt toevoegen.

### E. Beheertoegang beperken met access-class

Op vty-lijnen (Telnet en SSH) gebruik je `access-class`, niet `ip access-group`. Dit werkt ook op een L2-switch.

```cisco change
S1(config)# access-list 5 permit 192.168.99.0 0.0.0.255
S1(config)# line vty 0 15
S1(config-line)# access-class 5 in
```

Alleen het beheer-VLAN 99 mag nu inloggen. Zie ook [cisco-acl-vty-access-class](cisco-acl-vty-access-class).

### F. ACL verwijderen

Eerst loskoppelen van de interface, dan verwijderen. Anders blijft er een gekoppelde ACL zonder regels achter.

```cisco change
R1(config)# interface gigabitethernet0/0.10
R1(config-subif)# no ip access-group VLAN10-IN in
R1(config-subif)# exit
R1(config)# no ip access-list extended VLAN10-IN
R1(config)# no access-list 10
```

- `no access-list 10` verwijdert de **hele** ACL 10, niet één regel.

## Poortnamen

Veelgebruikt in uitgebreide ACL's:

| Naam | Poort | Naam | Poort |
|---|---|---|---|
| `www` | 80 | `domain` | 53 (DNS) |
| `443` (of `https`) | 443 | `ftp` | 21 |
| `22` (SSH) | 22 | `ftp-data` | 20 |
| `telnet` | 23 | `smtp` | 25 |
| `tftp` | 69 | `bootps` / `bootpc` | 67 / 68 (DHCP) |

Operatoren: `eq` (gelijk), `neq`, `lt`, `gt`, `range 1000 2000`.

Let op bij DNS: UDP-verkeer voor DNS (`udp ... eq domain`) en TCP-verkeer voor zone-transfers (`tcp ... eq domain`) zijn twee aparte regels.

## Verificatie en verwachte uitvoer

```cisco safe
R1# show access-lists
R1# show ip access-lists VLAN10-IN
R1# show ip interface gigabitethernet0/0.10
R1# show running-config | include access-group
R1# clear access-list counters
```

Voorbeeld van `show access-lists` (`output`):

```text output
Standard IP access list 10
    10 deny   host 192.168.10.11 (4 match(es))
    20 permit any (27 match(es))
Extended IP access list VLAN10-IN
    10 permit tcp 192.168.10.0 0.0.0.255 host 192.168.20.100 eq www (12 match(es))
    20 permit tcp 192.168.10.0 0.0.0.255 host 192.168.20.100 eq 443
    25 permit icmp 192.168.10.0 0.0.0.255 192.168.20.0 0.0.0.255 echo-reply (4 match(es))
    30 permit icmp 192.168.10.0 0.0.0.255 192.168.20.0 0.0.0.255 echo (8 match(es))
    40 deny ip 192.168.10.0 0.0.0.255 192.168.20.0 0.0.0.255 (3 match(es))
    50 permit ip any any (15 match(es))
```

- De **match-tellers** zijn je beste hulpmiddel. Zie welke regel welk verkeer vangt.
- Een regel die 0 matches heeft terwijl je hem verwacht, staat te laat of is te smal.
- De impliciete deny heeft geen teller. Wil je die zien, zet als laatste regel `deny ip any any log`.

Voorbeeld van `show ip interface` (`output`):

```text output
GigabitEthernet0/0.10 is up, line protocol is up
  Internet address is 192.168.10.1/24
  Outgoing access list is not set
  Inbound  access list is VLAN10-IN
```

Functionele tests vanaf PC1:
- Webbrowser naar `http://192.168.20.100`: moet lukken.
- Ping naar 192.168.20.10: moet lukken.
- Telnet naar 192.168.20.100: moet falen.

## Stap-voor-stap lab (Packet Tracer)

1. Bouw de router-on-a-stick uit [studievertraging-vlan](studievertraging-vlan). Controleer dat alle pings werken. Dit is je nulmeting; schrijf hem op.
2. Bedenk zelf waar ACL 10 moet staan, voordat je hem typt. Dicht bij de bestemming: VLAN 20 subinterface, uitgaand.
3. Configureer ACL 10 en test. PC3 mag VLAN 20 niet meer bereiken; PC1 wel.
4. Bekijk de match-tellers. Kloppen ze met wat je verwachtte?
5. Maak een fout bewust: verwijder `permit any` uit ACL 10. Nu komt niemand meer bij VLAN 20. Verklaar het met de impliciete deny. Herstel.
6. Configureer de named ACL VLAN10-IN en koppel hem inkomend op VLAN 10.
7. Test HTTP, ping en Telnet naar de server.
8. Laat PC2 PC1 pingen. Het faalt. Verklaar het met regel 40 en de tellers. Voeg regel 25 toe en test opnieuw.
9. Voeg per ongeluk `5 deny ip any any` bovenaan toe. Alles blokkeert. Verklaar waarom. Verwijder hem.
10. Simulatiemodus: volg een geblokkeerd pakket. Je ziet het verdwijnen bij R1.

## Veelgemaakte fouten en hoe je ze herkent

| Fout | Symptoom |
|---|---|
| Alleen deny-regels | Al het verkeer op die interface in die richting is weg |
| Algemene regel vóór specifieke | De specifieke regel heeft 0 matches; de algemene vangt alles |
| Subnetmasker als wildcard | Matcht een ander adres dan bedoeld; tellers blijven 0 |
| In en out door elkaar | Geen effect, of het verkeer dat je wilde blokkeren, komt wel door |
| Retourverkeer vergeten | Eén kant werkt, de andere niet (ping-reply, TCP-antwoord) |
| Standaard ACL dicht bij de bron | De bron wordt naar alle bestemmingen geblokkeerd |
| Tweede `ip access-group` op dezelfde interface en richting | De eerste wordt stilzwijgend vervangen; controleer met `show ip interface` |
| `access-class` op een interface, of `ip access-group` op vty | Werkt niet; gebruik de juiste koppeling |
| `no access-list 10 deny ...` | Verwijdert de hele ACL, niet één regel |
| Regel toevoegen aan een genummerde ACL onder een `permit any` | De nieuwe regel wordt nooit geraakt |
| ACL koppelen die nog niet bestaat | Geen filtering tot je hem aanmaakt |
| Inbound ACL die DHCP of routingverkeer blokkeert | PC's krijgen geen IP, of een routingbuur valt weg; de impliciete deny vangt ook dit |

## Samenhang met andere onderwerpen

- ACL's filteren verkeer tussen VLAN's en werken alleen op een L3-apparaat. Hier de router-on-a-stick uit [studievertraging-vlan](studievertraging-vlan), over de trunk uit [studievertraging-access-trunking](studievertraging-access-trunking).
- De beheerbeveiliging met `access-class` hangt samen met de basisconfiguratie van de switch (zie [studievertraging-basisconfiguratie-switch](studievertraging-basisconfiguratie-switch)).
- De wildcards volgen uit het adresplan van de labopzet.

## Checklist

- [ ] Ik weet dat de ACL van boven naar beneden gelezen wordt en dat de eerste match wint.
- [ ] Ik weet dat er een impliciete `deny any` aan het einde staat.
- [ ] Ik reken wildcards uit met 255 min het subnetmasker, en let op het verschil met een subnetmasker.
- [ ] Ik plaats standaard ACL's dicht bij de bestemming, uitgebreide dicht bij de bron.
- [ ] Ik denk aan retourverkeer en controleer met de match-tellers.
- [ ] Ik koppel een ACL pas nadat ik hem gecontroleerd heb, en ik zet een `permit ip any any` erachter wanneer dat nodig is.
