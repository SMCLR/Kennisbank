---
id: ccna-notitie-nat-dynamic-part2
title: "NAT (Dynamic) deel 2: dynamische NAT en PAT (NAT overload)"
category: studievertraging-uur
subcategory: CCNA-cursusnotities
description: Je leert hoe dynamische NAT met een ACL en NAT-pool werkt, wat pool exhaustion is en hoe PAT met poortnummers veel hosts één publiek adres laat delen.
kind: procedure
platform: Cisco IOS
version: CCNA 200-301
difficulty: gemiddeld
tech: [Dynamic NAT, PAT, NAT overload, NAT pool, ACL]
tags: [ccna, cursusnotities, nat, dynamic nat, pat, nat overload, nat pool, pool exhaustion, inside global, acl]
wp: [B1-K2-W2]
related: [ccna-notitie-nat-static-part1, ccna-notitie-standard-access-control-lists, ccna-notitie-ipv4-addressing-part1, ccna-notitie-tcp-and-udp]
rights: Privileged EXEC (enable) en global configuration mode
status: general
errorcodes: []
source: Jeremy's IT Lab CCNA-cursus, cursusnotities van psaumur (vertaald en bewerkt) | https://github.com/psaumur/CCNA_Course_Notes | general | 2026-12-19
source: Jeremy's IT Lab: Free CCNA 200-301 Complete Course (YouTube-afspeellijst, Engelstalig) | https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ | general | 2026-12-19
---

## Waar gaat dit over?

Static NAT koppelt vast één privé-adres aan één publiek adres. Dynamic NAT maakt die koppelingen automatisch en alleen als ze nodig zijn. PAT gaat een stap verder en laat veel hosts één publiek adres delen.

## Terugblik op static NAT

- Static NAT is een handmatige één-op-één-koppeling van private naar publieke IP-adressen.
- Als verkeer van de interne host naar het externe netwerk gaat, vertaalt de router het bronadres.
- Diezelfde één-op-één-koppeling zorgt er ook voor dat **externe hosts** de interne host kunnen bereiken via het **inside global** adres.

## Dynamic NAT

- Bij dynamic NAT koppelt de router **inside local**-adressen naar behoefte dynamisch aan **inside global**-adressen.
- Een **ACL** bepaalt welk verkeer wordt vertaald:
  - Bron-IP wordt **permitted**: het bronadres wordt vertaald.
  - Bron-IP wordt **denied**: het bronadres wordt **niet** vertaald.

> [!INFO] Een deny in de ACL betekent hier niet dat het packet wordt gedropt. Het verkeer wordt alleen niet vertaald.

- Een **NAT-pool** definieert de beschikbare inside global adressen.
- Hoewel de koppelingen dynamisch worden toegewezen, blijven ze één-op-één: één inside local adres per inside global adres.

### NAT pool exhaustion

Als er niet genoeg inside global adressen zijn (alle adressen worden gebruikt), heet dat **NAT pool exhaustion**.

- Komt er een packet van een andere interne host dat NAT nodig heeft maar er geen adres beschikbaar is, dan **dropt de router het packet**.
- Die host kan geen externe netwerken bereiken totdat een van de inside global adressen weer vrijkomt.
- Dynamische NAT-vermeldingen verlopen automatisch (timeout) als ze niet worden gebruikt. Je kunt ze ook handmatig wissen.

Voorbeeld uit de bron: als de vertaling van 192.168.0.167 verloopt, kan 192.168.0.98 een vertaald bronadres krijgen.

### Dynamic NAT-configuratie

De stappen:

1. Markeer de interfaces met `ip nat inside` en `ip nat outside`.
2. Maak een ACL die het te vertalen verkeer toestaat.
3. Definieer een NAT-pool.
4. Koppel de ACL aan de pool.

```cisco
R1(config)# interface g0/0
R1(config-if)# ip nat inside
R1(config-if)# exit
R1(config)# interface g0/1
R1(config-if)# ip nat outside
R1(config-if)# exit
R1(config)# access-list 1 permit 192.168.0.0 0.0.0.255
R1(config)# ip nat pool POOL1 203.0.113.1 203.0.113.4 netmask 255.255.255.248
R1(config)# ip nat inside source list 1 pool POOL1
```

Bekijk de vertalingen met:

```cisco
R1# show ip nat translations
```

De uitvoer toont per vermelding het inside global adres, het inside local adres en het outside local en outside global adres.

## Dynamic PAT (NAT overload)

- **PAT** (Port Address Translation, ook NAT overload genoemd) vertaalt zowel het **IP-adres** als het **poortnummer** (indien nodig).
- Met een uniek poortnummer per communicatiestroom kan **één publiek IP-adres** door veel verschillende interne hosts worden gebruikt.
  - Poortnummers zijn 16 bits, dus er zijn meer dan 65.000 poortnummers.
- De router houdt bij welk inside local adres welk inside global adres en welke poort gebruikt.

### PAT-configuratie met pool

Zoals bij dynamic NAT, maar met het sleutelwoord `overload`:

```cisco
R1(config)# access-list 1 permit 192.168.0.0 0.0.0.255
R1(config)# ip nat pool POOL1 203.0.113.1 203.0.113.1 netmask 255.255.255.248
R1(config)# ip nat inside source list 1 pool POOL1 overload
```

In `show ip nat translations` zie je nu poortnummers achter de adressen. Verschillende interne hosts delen hetzelfde inside global adres, maar met verschillende poorten.

```cisco
R1# show ip nat translations
```

### PAT-configuratie met interface

Je kunt ook het IP-adres van de uitgaande interface zelf gebruiken in plaats van een pool. Dit is de meest gebruikte vorm:

```cisco
R1(config)# access-list 1 permit 192.168.0.0 0.0.0.255
R1(config)# ip nat inside source list 1 interface g0/1 overload
```

```cisco
R1# show ip nat translations
```

## Commando-overzicht

| Commando | Doel |
|---|---|
| `ip nat inside` / `ip nat outside` | Markeert de interfaces |
| `access-list <nr> permit ...` | Bepaalt welk verkeer vertaald wordt |
| `ip nat pool <naam> <start> <eind> netmask <mask>` | Definieert de pool met inside global adressen |
| `ip nat inside source list <nr> pool <naam>` | Dynamic NAT met pool |
| `ip nat inside source list <nr> pool <naam> overload` | PAT met pool |
| `ip nat inside source list <nr> interface <if> overload` | PAT met interface-adres |
| `show ip nat translations` | Toont de NAT-tabel |
| `clear ip nat translation *` | Wist vertalingen |

## Onthoud

- Static NAT is vast en één-op-één; externe hosts kunnen de interne host via het inside global adres bereiken.
- Dynamic NAT gebruikt een ACL (wat wordt vertaald) en een NAT-pool (welke adressen beschikbaar zijn).
- Een denied adres in de ACL wordt niet vertaald maar ook niet gedropt.
- NAT pool exhaustion treedt op als alle adressen in de pool in gebruik zijn; extra hosts worden gedropt tot een adres vrijkomt.
- PAT (NAT overload) vertaalt IP-adres en poort, waardoor één publiek adres voor veel hosts volstaat.
- PAT kan met een pool of direct met een interface.

## Videomateriaal

Bij deze notitie hoort video's uit de gratis CCNA-cursus van Jeremy's IT Lab (op YouTube, Engelstalig). Kijk de uitleg als je de stof wilt zien, en doe de lab mee om het zelf te oefenen.

- [Dag 45: NAT (deel 2, dynamisch), uitleg](https://www.youtube.com/watch?v=kILDNs4KjYE)
- [Dag 45: lab, dynamische NAT](https://www.youtube.com/watch?v=vNs1xxiwGJs)

De hele cursus staat in [deze YouTube-afspeellijst](https://www.youtube.com/playlist?list=PLxbwE86jKRgMpuZuLBivzlM8s2Dk5lXBQ).
