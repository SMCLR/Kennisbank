---
id: studievertraging-oefenen-dhcp
title: 'Onderwerp 13 oefenen (DHCP): automatisch een IP-adres krijgen in Jip-en-Janneke taal'
category: studievertraging-uur
subcategory: Diensten
description: Leer in simpele taal hoe DHCPv4 automatisch IP-adressen uitdeelt, hoe DORA werkt, hoe je een DHCP-pool maakt op een Cisco-router en hoe relay werkt met ip helper-address.
kind: procedure
platform: Cisco IOS-routers en Packet Tracer
version: Cisco IOS 15.x / Packet Tracer
difficulty: gemiddeld
tech: [DHCPv4, Cisco IOS, Packet Tracer, UDP]
tags: [studieplan, jip en janneke, oefenen, dhcp, dhcpv4, dora, dhcp pool, excluded-address, ip helper-address, relay, apipa, studievertraging]
wp: [B1-K2-W1, B1-K2-W2]
related: [studievertraging-studieplan, studievertraging-oefenen-lab, cisco-dhcpv4-dora-server-relay-client]
rights: Oefenen in Packet Tracer vereist geen speciale rechten
status: practice
errorcodes: []
source: Cisco Networking Academy (CCNA leerstof) | https://www.netacad.com/ | general | 2026-12-17
---

## Waar gaat dit over? (in 1 minuut)

Stel je voor dat je op een school tweehonderd laptops hebt. Zonder hulp moet je op elke laptop met de hand een IP-adres, subnetmasker, gateway en DNS-server invullen. Dat kost uren en één typfout geeft al een storing.

**DHCP (Dynamic Host Configuration Protocol)** doet dit automatisch. Zie het als een **kapper of receptie** die kaartjes met een stoelnummer uitdeelt zodra er een klant binnenloopt. Sommige nummers geef je **nooit** uit — bijvoorbeeld 1 t/m 10, omdat die vast gereserveerd zijn voor de baas. In een netwerk zijn dat de **excluded addresses** (voor je router, switches en printers).

Het gesprek tussen pc en DHCP-server verloopt in vier vaste stapjes: **DORA**.

1. **Discover (zoeken):** de pc schreeuwt door het netwerk: *"Is er iemand met een IP-adres voor mij?"* (broadcast).
2. **Offer (aanbod):** de server antwoordt: *"Ja! Je mag `192.168.10.11` lenen, met gateway `192.168.10.1` en DNS `8.8.8.8`."*
3. **Request (aanvragen):** de pc zegt: *"Top, dat adres neem ik graag!"*
4. **Ack (bevestigen):** de server schrijft het op en zegt: *"Afgesproken, hij is van jou."*

> [!INFO] Een pc krijgt een IP-adres via DHCP niet voor altijd, maar te leen (**lease**). Halverwege de leentijd vraagt de pc netjes om verlenging.

## Woordenlijstje (geen moeilijke taal)

| Begrip | Wat betekent het in gewone taal? |
|---|---|
| **DHCPv4** | De automatische kaartjesuitdeler voor IP-adres, subnetmasker, gateway en DNS. |
| **DORA** | De 4 stappen van het gesprek: **D**iscover, **O**ffer, **R**equest, **A**ck. |
| **Excluded addresses** | Gereserveerde adressen die de router **nooit** mag uitdelen (routers, switches, servers). |
| **DHCP-pool** | De stapel vrije adressen waaruit de server kaartjes uitdeelt. |
| **Default-router** | De standaardgateway die de server meestuurt met het IP-adres. |
| **Binding** | Het boekje waarin staat welk IP-adres aan welke pc (MAC-adres) is uitgeleend. |
| **DHCP Relay (`ip helper-address`)** | De boodschapper op een router die DHCP-vragen doorstuurt naar een server in een ander netwerk. |
| **APIPA (`169.254.x.x`)** | Het noodadres dat een pc zichzelf geeft als geen enkele DHCP-server antwoordt. |

> [!TIP] Oefening 3 gebruikt een terugroute. Twijfel je nog over `ip route`? Kijk dan even terug bij [Onderwerp 12: Statische routes](studievertraging-oefenen-statische-routes).

## Stap voor stap oefenen (3 kleine opdrachten)

Open **Packet Tracer** en zet voor Oefening 1 en 2 één router (**R1**, Cisco 1941/2911), één switch (**SW1**, 2960) en twee pc's (**PC1** en **PC2**) neer:

```text output
[PC1] --- Fa0/1 [SW1] Gi0/1 --- Gi0/0 [R1 (DHCP-server)]
[PC2] --- Fa0/2 [SW1]
```

**IP-plan (Oefening 1 en 2):**

| Onderdeel | Interface / bereik | IP-adres | Masker |
|---|---|---|---|
| **R1** (gateway & DHCP) | `GigabitEthernet0/0` | `192.168.10.1` | `255.255.255.0` |
| **Excluded** (gereserveerd) | Niet uitdelen | `192.168.10.1` – `192.168.10.10` | `255.255.255.0` |
| **Pool `KANTOOR`** | PC1 en PC2 | Vanaf `192.168.10.11` | `255.255.255.0` |

### Oefening 1: R1 als DHCP-server instellen en pc's op DHCP zetten

**Stap 1: Stel het gateway-IP, de excluded addresses en de DHCP-pool in op R1**

```cisco change
R1> enable
R1# configure terminal
R1(config)# interface gigabitethernet0/0
R1(config-if)# ip address 192.168.10.1 255.255.255.0
R1(config-if)# no shutdown
R1(config-if)# exit
R1(config)# ip dhcp excluded-address 192.168.10.1 192.168.10.10
R1(config)# ip dhcp pool KANTOOR
R1(dhcp-config)# network 192.168.10.0 255.255.255.0
R1(dhcp-config)# default-router 192.168.10.1
R1(dhcp-config)# dns-server 8.8.8.8
R1(dhcp-config)# end
```

Stel `ip dhcp excluded-address` altijd **eerst** in, zodat R1 nooit per ongeluk zijn eigen gateway-IP (`192.168.10.1`) uitdeelt.

**Stap 2: Zet PC1 en PC2 op DHCP in Packet Tracer**

Klik op **PC1** → **Desktop** → **IP Configuration** → kies **DHCP**. Wacht tot er `DHCP request successful` staat en doe hetzelfde op **PC2**. PC1 krijgt `192.168.10.11`, PC2 krijgt `192.168.10.12`, beide met gateway `192.168.10.1` en DNS `8.8.8.8`. Test met `ping 192.168.10.1` vanaf PC1.

***

### Oefening 2: Uitgedeelde adressen checken + mini-fout-experiment

**Stap 1: Bekijk het uitdeelboekje en de pool op R1**

```cisco safe
R1# show ip dhcp binding
R1# show ip dhcp pool
```

Bij `show ip dhcp binding` zie je iets zoals dit (de MAC-adressen verschillen per lab):

```text output
IP address       Client-ID/              Lease expiration        Type
                 Hardware address
192.168.10.11    0001.42A1.88C3          --                      Automatic
192.168.10.12    0002.17B4.91D0          --                      Automatic
```

Bij `show ip dhcp pool` zie je hoeveel adressen er vrij en uitgeleend zijn (`Leased addresses : 2`).

**Stap 2 (mini-fout-experiment): Zet de poort even uit en zie APIPA**

```cisco change
R1# configure terminal
R1(config)# interface gigabitethernet0/0
R1(config-if)# shutdown
R1(config-if)# end
```

Klik op **PC2** bij **IP Configuration** even op **Static** en weer op **DHCP**. Na enkele seconden zie je `DHCP failed. APIPA is being used.` en krijgt PC2 een noodadres uit `169.254.x.x`. Zet daarna `Gi0/0` weer aan met `no shutdown` en klik op PC2 opnieuw op **Static** → **DHCP** om zijn gewone adres terug te krijgen.

***

### Oefening 3: DHCP Relay met `ip helper-address` (server in een ander netwerk)

Staat de DHCP-server in een *ander* netwerk, dan houdt een router de `DHCPDISCOVER`-broadcast tegen. Met `ip helper-address` speelt **R1** voor boodschapper (relay): hij stuurt de vraag gericht (unicast) door naar de centrale DHCP-server **R2**.

Voeg router **R2** toe en verbind `Gi0/1` van R1 met `Gi0/0` van R2:

```text output
[PC1/PC2] --- [SW1] --- Gi0/0 [R1 (relay)] Gi0/1 --- Gi0/0 [R2 (DHCP-server)]
```

| Apparaat | Interface | IP-adres | Masker |
|---|---|---|---|
| **R1** (relay) | `Gi0/0` (client-LAN) | `192.168.10.1` | `255.255.255.0` |
| **R1** | `Gi0/1` (koppelnet) | `10.0.0.1` | `255.255.255.252` |
| **R2** (DHCP-server) | `Gi0/0` (koppelnet) | `10.0.0.2` | `255.255.255.252` |

**Stap 1: Haal de oude pool weg op R1 en stel de relay in**

```cisco change
R1# configure terminal
R1(config)# no ip dhcp pool KANTOOR
R1(config)# no ip dhcp excluded-address 192.168.10.1 192.168.10.10
R1(config)# interface gigabitethernet0/0
R1(config-if)# ip helper-address 10.0.0.2
R1(config-if)# exit
R1(config)# interface gigabitethernet0/1
R1(config-if)# ip address 10.0.0.1 255.255.255.252
R1(config-if)# no shutdown
R1(config-if)# end
```

**Stap 2: Stel R2 in als DHCP-server (inclusief terugroute!)**

```cisco change
R2> enable
R2# configure terminal
R2(config)# interface gigabitethernet0/0
R2(config-if)# ip address 10.0.0.2 255.255.255.252
R2(config-if)# no shutdown
R2(config-if)# exit
R2(config)# ip route 192.168.10.0 255.255.255.0 10.0.0.1
R2(config)# ip dhcp excluded-address 192.168.10.1 192.168.10.10
R2(config)# ip dhcp pool KANTOOR
R2(dhcp-config)# network 192.168.10.0 255.255.255.0
R2(dhcp-config)# default-router 192.168.10.1
R2(dhcp-config)# dns-server 8.8.8.8
R2(dhcp-config)# end
```

Zonder de `ip route` weet R2 de weg terug naar `192.168.10.0/24` niet en komt het DHCP-antwoord nooit aan.

**Stap 3: Vernieuw PC1 en controleer op R2**

Klik op **PC1** op **Static** → **DHCP**. Controleer op R2 dat R2 nu het adres heeft uitgedeeld:

```cisco safe
R2# show ip dhcp binding
```

> [!LET OP] Zet `ip helper-address` altijd op de **client-interface** (`Gi0/0` op R1, waar de pc's binnenkomen), niet op de poort richting de server.

## Kleine testvragen (check of je het snapt)

Probeer deze 4 vragen eerst even uit je hoofd te beantwoorden.

1. Wat zijn de 4 stappen van **DORA** in de juiste volgorde?
2. Waarom stel je altijd `ip dhcp excluded-address` in voordat pc's adressen opvragen?
3. Een pc krijgt `169.254.88.14`. Wat betekent dat?
4. Op welke poort van R1 zet je `ip helper-address`: richting de pc's (`Gi0/0`) of richting de DHCP-server (`Gi0/1`)?

| Vraag | Antwoord |
|---|---|
| **Vraag 1** | **D**iscover, **O**ffer, **R**equest, **A**ck. |
| **Vraag 2** | Om vaste adressen (zoals gateway `192.168.10.1`, switches en printers) vrij te houden tegen dubbele uitgifte. |
| **Vraag 3** | Een **APIPA**-noodadres: de pc kreeg geen reactie van een DHCP-server. |
| **Vraag 4** | Richting de **pc's** (`Gi0/0`), want daar komt de `DHCPDISCOVER`-broadcast binnen. |

## Wat doe je als het niet werkt?

Krijgt je pc geen goed IP-adres? Loop deze top 3 fouten langs:

1. **Pc krijgt `169.254.x.x` (APIPA).** De pc kreeg geen antwoord. Check kabels, `no shutdown` op de routerpoort en of de pool bestaat. Bij relay: controleer of `ip helper-address` op de client-poort staat én of de server een terugroute (`ip route`) heeft.
2. **`ip dhcp excluded-address` vergeten.** De router deelt dan zijn eigen gateway-IP (`192.168.10.1`) uit aan een pc, wat een IP-conflict geeft. Voeg het alsnog toe, wis oude leases met `clear ip dhcp binding *` en vernieuw DHCP op de pc.
3. **Het `network` in de pool klopt niet met de interface.** Staat `Gi0/0` op `192.168.10.1 /24` maar de pool per ongeluk op `192.168.20.0` of een fout masker? Dan deelt de router niets uit. Vergelijk `show ip interface brief` met `show ip dhcp pool`.

> [!TIP] In Packet Tracer laat je een pc snel opnieuw DHCP aanvragen door in **IP Configuration** even op **Static** en meteen weer op **DHCP** te klikken.

## Aftekenlijst (klaar voor Onderwerp 14?)

Kun je alle vakjes afvinken? Dan snap je DHCPv4 en kun je door!

- [ ] Ik kan uitleggen waarom DHCP handig is en wat de 4 stappen van **DORA** doen.
- [ ] Ik weet waarom ik altijd eerst `ip dhcp excluded-address` instel.
- [ ] Ik kan een DHCP-pool maken (`network`, `default-router`, `dns-server`) en pc's in Packet Tracer op DHCP zetten.
- [ ] Ik kan met `show ip dhcp binding` en `show ip dhcp pool` uitgedeelde adressen checken en herken APIPA (`169.254.x.x`).
- [ ] Ik weet wanneer en op welke interface ik `ip helper-address` gebruik en waarom de server een terugroute nodig heeft.

Handige vervolgstappen:

- Terug naar het overzicht: [Studieplan](studievertraging-studieplan)
- Meer diepgang (leasetijden T1/T2 en UDP-poorten): [DHCPv4 uitgebreid](cisco-dhcpv4-dora-server-relay-client)
- Vorige oefenonderwerp: [Onderwerp 12: Statische routes](studievertraging-oefenen-statische-routes)
- Volgende oefenonderwerp: [Onderwerp 14: Port security](studievertraging-oefenen-port-security)
