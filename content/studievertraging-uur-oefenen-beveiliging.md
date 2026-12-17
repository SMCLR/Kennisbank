---
id: studievertraging-oefenen-beveiliging
title: Stap 5 oefenen (Beveiliging): ACL's in Jip-en-Janneke taal
category: studievertraging-uur
subcategory: Beveiliging
description: Leer in simpele taal hoe een ACL werkt als een uitsmijter met een gastenlijst: van boven naar beneden, impliciete deny, wildcardmasks, standaard vs uitgebreid en in/out.
kind: procedure
platform: Cisco IOS op routers en L3-switches (Packet Tracer met router-on-a-stick)
version: IPv4 ACL's, Cisco IOS 15.x
difficulty: gevorderd
tech: [ACL, Cisco IOS, wildcard mask, router-on-a-stick, Packet Tracer]
tags: [studieplan, jip en janneke, oefenen, beveiliging, acl, wildcard mask, implicit deny, standard acl, extended acl, in, out, studievertraging]
wp: [B1-K2-W1, B1-K2-W2]
related: [studievertraging-studieplan, studievertraging-acl, studievertraging-oefenen-ontdekking]
rights: Oefenen in Packet Tracer vereist geen speciale rechten
status: practice
errorcodes: []
source: Cisco IOS IP Access Lists | https://www.cisco.com/ | general | 2026-12-17
---

## Waar gaat dit over? (in 1 minuut)

Een router verbindt verschillende netwerken met elkaar. Zonder regels is een router heel gastvrij: hij laat gewoon iedereen door. Soms wil je dat juist niet. Bijvoorbeeld: leerlingen mogen wel naar een website, maar niet naar de server van de administratie.

Daar gebruik je een **ACL** voor. Zie een ACL als een **uitsmijter bij de deur met een gastenlijst**.

Die uitsmijter werkt volgens drie hele simpele regels:
1. **Hij leest altijd van boven naar beneden.** Regel 1 eerst, dan regel 2, dan regel 3.
2. **Zodra hij je naam ziet, stopt hij met lezen.** Staat er "welkom" bij? Dan mag je naar binnen. Staat er "verboden" bij? Dan mag je niet door. De rest van de lijst leest hij niet meer.
3. **Onderaan de lijst staat een onzichtbare regel.** Daar staat: *"Staat je naam niet op de lijst? Dan kom je er NIET in."*

> [!INFO] Onthoud dit beeld van de uitsmijter. Als je die drie regels snapt, snap je eigenlijk al hoe elke ACL werkt.

## Woordenlijstje (geen moeilijke taal)

| Begrip | Wat het betekent in gewone taal |
|---|---|
| **ACL** | Access Control List. De gastenlijst van de router. |
| **Permit / Deny** | **Permit** = je mag door. **Deny** = stop, je pakket wordt weggegooid. |
| **Impliciete deny any** | De onzichtbare laatste regel onderaan elke ACL: alles wat niet op de lijst staat, wordt geblokkeerd. |
| **Wildcardmask** | Het omgekeerde van een subnetmasker. Rekentruc: **255 min elk getal van het subnetmasker**. Een `0` betekent "moet precies kloppen", een `255` betekent "maakt niet uit". |
| **Standaard ACL** | Een simpele gastenlijst die alleen kijkt naar **wie je bent** (bron-IP). Nummers 1 tot en met 99. Zet je dicht bij de **bestemming**. |
| **Uitgebreide ACL** | Een slimme gastenlijst die kijkt naar **wie je bent, waar je heen wilt en wat je komt doen** (bron-IP, doel-IP, protocol en poort). Nummers 100 tot en met 199, of met een duidelijke naam. Zet je dicht bij de **bron**. |
| **In vs Out** | De richting, altijd bekeken **vanuit de router**. `in` = pakket komt de router binnen via die poort. `out` = pakket verlaat de router via die poort. |

> [!TIP] Twijfel je over `in` of `out`? Ga in gedachten óp de router zitten en kijk naar het pakketje. Komt het naar je toe? Dan is het `in`. Gaat het bij je weg? Dan is het `out`.

## Stap voor stap oefenen (3 kleine opdrachten)

We oefenen op een router-on-a-stick (R1) met twee VLAN's:
- **VLAN 10** (`192.168.10.0/24`) op subinterface `GigabitEthernet0/0.10`, met onder andere PC1 (`192.168.10.10`) en PC3 (`192.168.10.11`).
- **VLAN 20** (`192.168.20.0/24`) op subinterface `GigabitEthernet0/0.20`, met onder andere PC2 (`192.168.20.10`) en een server (`192.168.20.100`).

Zorg dat alle pc's elkaar eerst kunnen pingen voordat je begint. Dan weet je zeker dat een blokkade straks echt door jouw ACL komt.

### Oefening 1: Wildcardmasks oefenen zonder hoofdpijn

Een wildcardmask klinkt spannend, maar het is eigenlijk gewoon aftrekken van 255. Je neemt het subnetmasker en doet bij elk van de vier getallen: **255 min dat getal**.

Kijk maar naar deze drie voorbeelden die je in de praktijk het vaakst gebruikt:

| Wat je wilt pakken | Subnetmasker | Rekensom (255 min ...) | Wildcardmask | Korte naam in Cisco |
|---|---|---|---|---|
| Precies één PC (bijv. `192.168.10.11`) | `255.255.255.255` | 255-255, 255-255, 255-255, 255-255 | `0.0.0.0` | `host 192.168.10.11` |
| Een heel `/24`-netwerk (bijv. VLAN 10) | `255.255.255.0` | 255-255, 255-255, 255-255, 255-0 | `0.0.0.255` | `192.168.10.0 0.0.0.255` |
| Echt iedereen (alles) | `0.0.0.0` | 255-0, 255-0, 255-0, 255-0 | `255.255.255.255` | `any` |

**Mini-oefening op papier:**
1. Wat is de wildcardmask voor een `/16`-netwerk (`255.255.0.0`)? Antwoord: `0.0.255.255`.
2. Hoe schrijf je korter `192.168.20.100 0.0.0.0`? Antwoord: `host 192.168.20.100`.
3. Hoe schrijf je korter `0.0.0.0 255.255.255.255`? Antwoord: `any`.

> [!LET OP] Vul nooit per ongeluk een subnetmasker in waar Cisco een wildcard verwacht. `192.168.10.0 255.255.255.0` doet iets heel anders dan je denkt!

### Oefening 2: Je eerste standaard ACL maken en toepassen

**Doel:** PC3 (`192.168.10.11`) mag niet meer naar VLAN 20. Alle andere pc's (zoals PC1) mogen wel gewoon naar VLAN 20.

Omdat een standaard ACL alleen kijkt naar het bron-IP, zetten we hem **dicht bij de bestemming**: uitgaand (`out`) op `GigabitEthernet0/0.20` (de poort naar VLAN 20).

Typ dit in op router `R1`:

```cisco change
R1(config)# access-list 10 remark Blokkeer PC3 naar VLAN 20
R1(config)# access-list 10 deny host 192.168.10.11
R1(config)# access-list 10 permit any
R1(config)# interface gigabitethernet0/0.20
R1(config-subif)# ip access-group 10 out
```

Kijk even goed naar wat elke regel doet:
- `remark` is een briefje voor jezelf, zodat je later nog weet waar deze lijst voor is.
- `deny host 192.168.10.11` blokkeert alleen PC3.
- `permit any` is superbelangrijk! Zonder deze regel gooit de onzichtbare *impliciete deny any* ook PC1 en alle andere pc's weg.
- `ip access-group 10 out` plakt de gastenlijst op de uitgang richting VLAN 20.

**Testen en controleren:**
1. Ping vanaf PC3 naar `192.168.20.10`. Dit moet **mislukken**.
2. Ping vanaf PC1 naar `192.168.20.10`. Dit moet **lukken**.
3. Kijk nu op `R1` naar de tellers met `show access-lists`:

```cisco safe
R1# show access-lists
```

Je ziet zoiets als dit:

```text output
Standard IP access list 10
    10 deny   host 192.168.10.11 (4 match(es))
    20 permit any (27 match(es))
```

Zie je `(4 match(es))` achter de deny-regel? Dat zijn precies de 4 pings van PC3 die de uitsmijter heeft tegengehouden!

### Oefening 3: Uitgebreide named ACL + het "vergeten permit any"-experiment

**Doel:** We maken een slimme gastenlijst met een naam (`VLAN10-IN`). VLAN 10 mag alleen **web** (poort 80 / `www` en poort `443`) naar de server (`192.168.20.100`) en **ping** (`echo`) naar VLAN 20. Al het andere naar VLAN 20 is verboden, maar verkeer naar andere netwerken (zoals internet) mag wel door.

Een uitgebreide ACL zetten we **dicht bij de bron**: inkomend (`in`) op `GigabitEthernet0/0.10`.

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

Controleer op `R1` of de ACL echt aan de juiste interface en richting hangt:

```cisco safe
R1# show ip interface gigabitethernet0/0.10
```

Je verwacht deze regels terug te zien:

```text output
GigabitEthernet0/0.10 is up, line protocol is up
  Internet address is 192.168.10.1/24
  Outgoing access list is not set
  Inbound  access list is VLAN10-IN
```

Test nu vanaf PC1:
- Open de webbrowser en ga naar `http://192.168.20.100`: **lukt**.
- Ping naar `192.168.20.10`: **lukt**.
- Probeer een Telnet-verbinding naar `192.168.20.100`: **mislukt** (regel 40 houdt dit tegen).

**Het "vergeten permit any"-experiment:**
Wat gebeurt er als je de laatste regel (`permit ip any any`) vergeet? Laten we dat één keer bewust uitproberen! Haal regel 50 weg uit `VLAN10-IN`:

```cisco change
R1(config)# ip access-list extended VLAN10-IN
R1(config-ext-nacl)# no 50
R1(config-ext-nacl)# exit
```

Probeer nu vanaf PC1 een ander netwerk te bereiken (niet VLAN 20, bijvoorbeeld een ander VLAN of internet). Het lukt niet meer! Waarom? Omdat er geen regel meer matcht en het pakket onderaan tegen de onzichtbare **impliciete deny any** aanbotst.

Zet regel 50 daarna meteen weer netjes terug:

```cisco change
R1(config)# ip access-list extended VLAN10-IN
R1(config-ext-nacl)# 50 permit ip any any
R1(config-ext-nacl)# exit
```

> [!TIP] Bij een named ACL kun je makkelijk één regel weghalen met `no 50` of ertussen zetten met bijvoorbeeld `25 ...`. Bij een klassieke genummerde ACL verwijdert `no access-list 10` meteen de hele lijst.

## Kleine testvragen (check of je het snapt)

Beantwoord eerst voor jezelf, en kijk dan pas in de tabel eronder.

1. Een ACL heeft alleen maar één regel: `access-list 10 deny host 192.168.10.11`. Welke pc's mogen er nog door?
2. Wat is de wildcardmask voor het subnetmasker `255.255.255.0`?
3. Waar zet je een **standaard** ACL het best: dicht bij de bron of dicht bij de bestemming?
4. Een pakket komt vanaf VLAN 10 de router binnen op `GigabitEthernet0/0.10`. Welke richting hoort bij een ACL op die interface: `in` of `out`?

| Vraag | Antwoord | Korte uitleg |
|---|---|---|
| 1 | Niemand (0 pc's) | Onderaan staat altijd de onzichtbare `deny any`. Zonder `permit`-regel wordt alles geblokkeerd. |
| 2 | `0.0.0.255` | 255 min 255 = 0, en 255 min 0 = 255. |
| 3 | Dicht bij de bestemming | Een standaard ACL kijkt alleen naar het bron-IP. Dicht bij de bron zou hij al het verkeer van die PC naar elk netwerk blokkeren. |
| 4 | `in` | Je kijkt altijd vanuit de router. Het pakket komt de router binnen via die interface. |

## Wat doe je als het niet werkt?

Werkt je ACL niet zoals je had gedacht? 9 van de 10 keer is het één van deze drie beginnersfouten:

1. **Alleen deny-regels getypt (impliciete deny vergeten)**
   *Hoe merk je het?* Echt álles ligt eruit op die interface, ook verkeer dat wel mocht.
   *Oplossing:* Kijk met `show access-lists` of je onderaan een `permit any` (standaard) of `permit ip any any` (uitgebreid) hebt staan.

2. **Subnetmasker ingevuld in plaats van wildcardmask**
   *Hoe merk je het?* Je ACL lijkt niets te doen en de match-tellers bij `show access-lists` blijven op 0 staan.
   *Oplossing:* Reken je wildcard opnieuw uit met **255 min subnetmasker**. Voor een `/24`-netwerk moet er `0.0.0.255` staan, nooit `255.255.255.0`.

3. **`in` en `out` omgedraaid**
   *Hoe merk je het?* Verkeer dat je wilde blokkeren komt er vrolijk doorheen, of het verkeerde verkeer wordt tegengehouden.
   *Oplossing:* Controleer met `show ip interface` welke kant op je ACL staat. Ga in gedachten op de router zitten en volg de route van het pakketje.

## Aftekenlijst (hele studieplan klaar?)

Vink af wat je nu zelf kunt:

- [ ] Ik kan in eigen woorden uitleggen hoe een ACL werkt (van boven naar beneden, eerste match wint, onzichtbare `deny any` onderaan).
- [ ] Ik kan zelf een wildcardmask uitrekenen met 255 min subnetmasker, en ik ken `host` en `any`.
- [ ] Ik weet het verschil tussen een standaard ACL (dicht bij de bestemming) en een uitgebreide ACL (dicht bij de bron).
- [ ] Ik heb in Packet Tracer een standaard ACL en een uitgebreide named ACL gebouwd en gekoppeld met `in` of `out`.
- [ ] Ik kan met `show access-lists` en `show ip interface` controleren of mijn ACL werkt en matches telt.

Goed bezig! Je hebt alle 5 stappen van het studieplan doorlopen. Wil je terug naar het overzicht of juist nog dieper de ACL-stof in (zoals retourverkeer en `access-class` voor SSH)?

- Terug naar het overzicht: [Studieplan](studievertraging-studieplan)
- Alle details en extra voorbeelden: [ACL's uitgelegd (uitgebreid)](studievertraging-acl)
