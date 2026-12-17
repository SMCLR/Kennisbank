---
id: studievertraging-foutzoeken-dhcp
title: 'Fout zoeken bij Onderwerp 13: DHCP: 5 kapotte netwerken repareren in Jip-en-Janneke taal'
category: studievertraging-uur
subcategory: Fout zoeken
description: Oefen in gewone taal met 5 veelvoorkomende DHCP-storingen op Cisco-routers in Packet Tracer, van APIPA-adressen tot een kapotte DHCP-relay.
kind: procedure
platform: Cisco IOS op routers en Packet Tracer
version: Cisco IOS 15.x
difficulty: gemiddeld
tech: [DHCP, DHCPv4, DHCP relay, Cisco IOS, Packet Tracer]
tags: [dhcp, dora, apipa, ip dhcp pool, excluded-address, ip helper-address, troubleshooting, fout zoeken, studievertraging, jip en janneke, oefenen]
wp: [B1-K2-W1, B1-K2-W2]
related: [studievertraging-studieplan, studievertraging-oefenen-dhcp, cisco-dhcpv4-dora-server-relay-client, cisco-dhcp-server-relay-ip-helper]
rights: Oefenen in Packet Tracer vereist geen speciale rechten
status: practice
errorcodes: []
source: Cisco Networking Academy (CCNA leerstof) | https://www.netacad.com/ | general | 2026-12-17
---

## Waarom je van fouten zoeken het meeste leert

Commando's overtypen lukt bijna iedereen. Maar je merkt pas of je **DHCP** echt snapt als het netwerk het ineens niet doet. Dat is net als bij een fiets: pas als de ketting er een keer afloopt en je hem zelf weer goed legt, snap je hoe het werkt.

Bij DHCP zit een fout vaak in een klein detail: één verkeerd getal in een pool, een vergeten adres in de uitsluitlijst, of een tussenpersoon (`ip helper-address`) op de verkeerde poort. Als je die fouten leert herkennen uit een paar korte `show`-commando's, los je op je toets en op stage storingen veel sneller op.

> [!INFO] Nog even kort: DHCP is de **receptie** van je netwerk. Een pc roept om een adres (**Discover**), de router biedt er één aan (**Offer**), de pc neemt het aan (**Request**) en de router bevestigt (**Ack**). Krijgt de pc geen antwoord, dan kiest hij zelf een noodadres dat begint met `169.254` (**APIPA**).

## De vaste 4-stappen-aanpak

Begin nooit zomaar dingen te veranderen. Werk altijd in deze 4 stappen:

1. **Eerst kijken:** lees de klacht en typ alleen veilige `show`-commando's. Kijk wat er echt staat.
2. **Dan denken:** leg de uitvoer naast het netwerkplan. Wat klopt er niet?
3. **Dan één ding veranderen:** pas precies die ene fout aan. Verander nooit drie dingen tegelijk.
4. **Dan opnieuw controleren:** vraag op de pc opnieuw een adres aan en check met een `show`-commando of het nu werkt.

> [!LET OP] In Packet Tracer vraagt een pc na een reparatie niet altijd vanzelf een nieuw adres op. Zet de pc bij **Desktop → IP Configuration** even op *Static* en weer terug op *DHCP*.

## 5 kapotte situaties om zelf op te lossen

Lees bij elke situatie het symptoom en de uitvoer. Zoek eerst zelf de fout voordat je het antwoord leest.

### Situatie 1: PC1 blijft hangen op een noodadres (`169.254.x.x`)

**Symptoom:** PC1 hangt aan switch SW1 en router R1 (`GigabitEthernet0/0`). Alle lampjes zijn groen en PC1 staat op DHCP. Toch laat `ipconfig` het adres `169.254.42.11` zien.

**Wat je typt op R1:**

```cisco safe
R1# show ip interface brief
R1# show ip dhcp pool
```

**Uitvoer:**

```text output
Interface              IP-Address      OK? Method Status                Protocol
GigabitEthernet0/0     192.168.10.1    YES manual up                    up
GigabitEthernet0/1     unassigned      YES unset  administratively down down

Pool LAN10 :
 Utilization mark (high/low)    : 100 / 0
 Total addresses                : 254
 Leased addresses               : 0
 Excluded addresses             : 20
 Current index        IP address range                    Leased/Excluded/Total
 192.168.20.1         192.168.20.1     - 192.168.20.254    0     / 20    / 254
```

#### Antwoord (pas kijken als je het zelf geprobeerd hebt)

**Oorzaak:** `GigabitEthernet0/0` zit in netwerk `192.168.10.0/24` (`192.168.10.1`), maar pool `LAN10` staat op `192.168.20.0/24`. De receptie heeft alleen kaartjes voor zaal 20, terwijl de klant in zaal 10 staat. R1 deelt dus niets uit en PC1 kiest een noodadres (`169.254.x.x`).

**De fix op R1:**

```cisco change
R1# configure terminal
R1(config)# ip dhcp pool LAN10
R1(dhcp-config)# network 192.168.10.0 255.255.255.0
R1(dhcp-config)# end
```

Zet PC1 even op *Static* en terug op *DHCP*, en check met `show ip dhcp binding` of PC1 een `192.168.10.x`-adres kreeg.

***

### Situatie 2: PC1 kan de buurman pingen, maar komt het netwerk niet uit

**Symptoom:** PC1 kreeg `192.168.10.21` via DHCP en kan buur-pc PC2 (`192.168.10.22`) pingen. Maar een ping naar een server in een ander netwerk (`10.0.0.2`) mislukt. R1 zelf kan `10.0.0.2` wel pingen.

**Wat je typt op R1:**

```cisco safe
R1# show ip interface brief
R1# show running-config
```

**Uitvoer (het belangrijke deel):**

```text output
Interface              IP-Address      OK? Method Status                Protocol
GigabitEthernet0/0     192.168.10.1    YES manual up                    up
GigabitEthernet0/1     10.0.0.1        YES manual up                    up

!
ip dhcp excluded-address 192.168.10.1 192.168.10.20
!
ip dhcp pool LAN10
 network 192.168.10.0 255.255.255.0
 default-router 192.168.10.254
 dns-server 8.8.8.8
!
```

#### Antwoord (pas kijken als je het zelf geprobeerd hebt)

**Oorzaak:** Bij `default-router` staat `192.168.10.254`, maar de echte voordeur (gateway) van R1 is `192.168.10.1`. Voor PC2 in hetzelfde netwerk heb je geen voordeur nodig, maar naar `10.0.0.2` loopt PC1 naar een deur die niet bestaat.

**De fix op R1:**

```cisco change
R1# configure terminal
R1(config)# ip dhcp pool LAN10
R1(dhcp-config)# default-router 192.168.10.1
R1(dhcp-config)# end
```

Laat PC1 opnieuw een adres ophalen, check met `ipconfig` of `Default Gateway` nu `192.168.10.1` is en ping `10.0.0.2`.

***

### Situatie 3: De nieuwe laptop en de vaste printer hebben ruzie

**Symptoom:** De netwerkprinter heeft het vaste adres `192.168.10.5`. Vanmorgen werd een nieuwe laptop (PC3) aangesloten. Sindsdien valt de verbinding van de printer én van PC3 steeds weg.

**Wat je typt op R1:**

```cisco safe
R1# show ip dhcp binding
R1# show running-config
```

**Uitvoer:**

```text output
IP address       Client-ID/              Lease expiration        Type
                 Hardware address
192.168.10.2     0001.6458.2D39          --                      Automatic
192.168.10.5     0007.EC22.91F0          --                      Automatic

!
ip dhcp excluded-address 192.168.10.1
!
ip dhcp pool LAN10
 network 192.168.10.0 255.255.255.0
 default-router 192.168.10.1
 dns-server 8.8.8.8
!
```

#### Antwoord (pas kijken als je het zelf geprobeerd hebt)

**Oorzaak:** Alleen `192.168.10.1` staat in `ip dhcp excluded-address`. Het vaste adres van de printer (`192.168.10.5`) is niet uitgesloten, dus de receptie gaf stoel `.5` ook aan PC3. Twee apparaten op één adres geeft een **IP-conflict**.

**De fix op R1:**

```cisco change
R1# configure terminal
R1(config)# ip dhcp excluded-address 192.168.10.1 192.168.10.20
R1(config)# end
R1# clear ip dhcp binding *
```

> [!LET OP] `clear ip dhcp binding *` wist alle leases in je oefenlab zodat de foute uitgifte verdwijnt. In een echt netwerk wis je liever één adres (`clear ip dhcp binding 192.168.10.5`). Laat de pc's daarna opnieuw een adres ophalen; ze starten nu bij `.21`.

***

### Situatie 4: DHCP-server in een ander netwerk reageert niet

**Symptoom:** De DHCP-server staat op router R2 (`10.0.0.2`). R1 is de gateway van de pc's op `Gi0/0` (`192.168.10.1`) en praat via `Gi0/1` (`10.0.0.1`) met R2. Op R2 staan pool `LAN10` en de route terug goed. Toch krijgen alle pc's `169.254.x.x`.

**Wat je typt op R1:**

```cisco safe
R1# show ip interface gigabitethernet0/0
R1# show ip interface gigabitethernet0/1
```

**Uitvoer (het belangrijke deel):**

```text output
GigabitEthernet0/0 is up, line protocol is up (connected)
  Internet address is 192.168.10.1/24
  Helper address is not set

GigabitEthernet0/1 is up, line protocol is up (connected)
  Internet address is 10.0.0.1/30
  Helper address is 10.0.0.2
```

#### Antwoord (pas kijken als je het zelf geprobeerd hebt)

**Oorzaak:** `ip helper-address 10.0.0.2` staat op de **verkeerde interface** (`Gi0/1`, bij de server) in plaats van op `Gi0/0` (bij de pc's). De roep (broadcast) van een pc komt niet voorbij `Gi0/0`, dus de tussenpersoon hoort niets.

**De fix op R1:**

```cisco change
R1# configure terminal
R1(config)# interface gigabitethernet0/1
R1(config-if)# no ip helper-address 10.0.0.2
R1(config-if)# exit
R1(config)# interface gigabitethernet0/0
R1(config-if)# ip helper-address 10.0.0.2
R1(config-if)# end
```

Check met `show ip interface gigabitethernet0/0` dat `Helper address is 10.0.0.2` er staat en test opnieuw op PC1.

***

### Situatie 5: De relay staat goed, maar het aanbod komt nooit terug

**Symptoom:** Op R1 staat `ip helper-address 10.0.0.2` nu goed op `Gi0/0`. R1 en R2 kunnen elkaar pingen en op R2 staat pool `LAN10` (`192.168.10.0/24`). Toch blijft PC1 op `169.254.x.x`.

**Wat je typt op R2:**

```cisco safe
R2# show ip route
R2# show ip dhcp binding
```

**Uitvoer:**

```text output
Codes: L - local, C - connected, S - static

     10.0.0.0/8 is variably subnetted, 2 subnets, 2 masks
C       10.0.0.0/30 is directly connected, GigabitEthernet0/0
L       10.0.0.2/32 is directly connected, GigabitEthernet0/0

IP address       Client-ID/              Lease expiration        Type
                 Hardware address
```

#### Antwoord (pas kijken als je het zelf geprobeerd hebt)

**Oorzaak:** R2 kent alleen zijn eigen kabel (`10.0.0.0/30`), maar heeft **geen route terug** naar `192.168.10.0/24`. R1 belt R2 netjes op, maar R2 weet de weg terug voor het aanbod (Offer) niet. Daarom blijft `show ip dhcp binding` leeg.

**De fix op R2:**

```cisco change
R2# configure terminal
R2(config)# ip route 192.168.10.0 255.255.255.0 10.0.0.1
R2(config)# end
```

Check met `show ip route` of de `S`-route naar `192.168.10.0/24` erbij staat en vraag op PC1 opnieuw een adres op.

> [!TIP] Onthoud bij een DHCP-relay: **heen via `ip helper-address` op de klant-interface, terug via een geldige route op de DHCP-server.**

## Aftekenlijst

Kun je deze punten afvinken? Dan ben je veel sterker geworden in het opsporen van DHCP-fouten!

- [ ] Ik werk altijd in 4 stappen: kijken, denken, één ding veranderen, opnieuw controleren.
- [ ] Ik herken dat `169.254.x.x` betekent dat de pc geen DHCP-antwoord kreeg.
- [ ] Ik kan met `show ip interface brief` en `show ip dhcp pool` een verkeerd pool-netwerk vinden.
- [ ] Ik herken een verkeerde `default-router` en een vergeten `ip dhcp excluded-address`.
- [ ] Ik kan bij een DHCP-relay controleren of `ip helper-address` op de klant-interface staat én of de server een route terug heeft.

## Handige vervolgstappen

- Terug naar het overzicht: [Studieplan](studievertraging-studieplan)
- De basis stap voor stap oefenen: [Onderwerp 13: DHCP](studievertraging-oefenen-dhcp)
- Meer diepgang over DHCP op Cisco IOS: [DHCPv4 uitgebreid](cisco-dhcpv4-dora-server-relay-client)
