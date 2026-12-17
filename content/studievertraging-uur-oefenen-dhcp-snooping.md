---
id: studievertraging-oefenen-dhcp-snooping
title: Onderwerp 47 oefenen (DHCP Snooping): nep-DHCP-servers blokkeren in Jip-en-Janneke taal
category: studievertraging-uur
subcategory: Beveiliging
description: Leer in simpele taal hoe DHCP Snooping een nep-DHCP-server blokkeert, hoe je trusted poorten instelt en hoe je de binding-tabel uitleest in Packet Tracer.
kind: procedure
platform: Cisco IOS op Catalyst-switches en Packet Tracer
version: Cisco IOS (Catalyst 2960 in Packet Tracer)
difficulty: gemiddeld
tech: [DHCP Snooping, DHCP, VLAN, Switch-beveiliging, Cisco IOS, Catalyst, Packet Tracer]
tags: [dhcp snooping, ip dhcp snooping, trusted, untrusted, rogue dhcp, binding table, layer 2 beveiliging, studievertraging, jip en janneke, oefenen]
wp: [B1-K2-W1, B1-K2-W2]
related: [studievertraging-studieplan, cisco-dhcp-snooping-configureren, studievertraging-oefenen-dhcp, studievertraging-oefenen-port-security, netwerk-dhcp-snooping-binding-database-uitleg]
rights: Oefenen in Packet Tracer vereist geen speciale rechten
status: practice
errorcodes: []
source: Cisco Networking Academy (CCNA leerstof) | https://www.netacad.com/ | general | 2026-12-17
---

## Waar gaat dit over? (in 1 minuut)

Stel je een groot pretpark voor. Bij de ingang staat één officiële kassa die geldige toegangskaartjes uitdeelt. Ineens zet een oplichter een **nepbalie** neer naast de ingang. Hij roept nog harder dan de echte kassa en deelt nepkaartjes uit met een verkeerde route. Bezoekers pakken gewoon het eerste kaartje dat ze krijgen.

In een netwerk werkt **DHCP** precies zo. Zodra een pc opstart, vraagt hij om een IP-adres. De echte DHCP-server geeft een geldig adres en het adres van de router (gateway). Maar prikt iemand stiekem een thuisrouter of laptop met een **rogue DHCP-server** (nep-DHCP-server) in een wandcontactdoos? Dan kan die sneller antwoorden en pc's een fout adres of een nep-gateway geven.

**DHCP Snooping** is de bewaker op de switch die de nepbalie weert. Jij vertelt de switch op welke poort de officiële kassa zit (een **trusted** poort). Alle andere poorten zijn automatisch **untrusted**. Probeert een nepbalie daar kaartjes (DHCP-antwoorden) uit te delen? Dan gooit de switch ze direct weg. Ondertussen houdt de bewaker een logboek bij (**binding table**) met elke pc en het geldige IP-adres dat die kreeg.

> [!INFO] DHCP Snooping staat standaard **uit**. Zodra je het aanzet voor een VLAN, zijn **alle poorten standaard untrusted**, totdat jij een poort expliciet vertrouwt.

## Woordenlijstje (geen moeilijke taal)

| Begrip | Wat betekent het in gewone taal? |
|---|---|
| **DHCP Snooping** | Bewaker op de switch die meeluistert met DHCP en nep-DHCP-servers blokkeert. |
| **Rogue DHCP-server** | Een nep-DHCP-server die zonder toestemming IP-adressen uitdeelt. |
| **Trusted poort** | Betrouwbare poort. Alleen hier mogen DHCP-serverantwoorden (`Offer`, `Ack`) binnenkomen (poort naar echte server of uplink). |
| **Untrusted poort** | Gewone gebruikerspoort (standaard). Pc's mogen wel een adres *vragen*, maar geen adressen *uitdelen*. |
| **Binding table** | Het logboek van de switch: welk MAC-adres hoort bij welk IP-adres, VLAN en switchpoort. |
| **Rate limit** | Maximaal aantal DHCP-berichten per seconde op een gebruikerspoort, tegen een stortvloed aan nepaanvragen. |

> [!TIP] Eerst even opfrissen hoe een gewone DHCP-server werkt? Kijk bij [DHCP oefenen](studievertraging-oefenen-dhcp).

## Stap voor stap oefenen (3 kleine opdrachten)

Open **Packet Tracer** en plaats deze vier apparaten:

- **SW1**: Catalyst 2960-switch
- **DHCP-ECHT** (*Server-PT*) op `FastEthernet0/1`
- **PC1** op `FastEthernet0/2`
- **DHCP-NEP** (*Server-PT*) op `FastEthernet0/3`

Gebruik dit **IP-plan** voor **VLAN 10** (Kantoor):

| Apparaat | Poort | IP-adres en masker | Instelling |
|---|---|---|---|
| **DHCP-ECHT** | `Fa0/1` | `192.168.10.2` / `255.255.255.0` | DHCP AAN: start `192.168.10.50`, gateway `192.168.10.1` |
| **PC1** | `Fa0/2` | Via DHCP | Desktop -> IP Configuration -> **DHCP** |
| **DHCP-NEP** | `Fa0/3` | `192.168.10.99` / `255.255.255.0` | DHCP AAN: start `192.168.99.50`, gateway `192.168.99.1` |

### Oefening 1: VLAN 10 klaarzetten en het gevaar zien

**Stap 1: Zet de drie poorten op SW1 in VLAN 10**

```cisco change
SW1> enable
SW1# configure terminal
SW1(config)# vlan 10
SW1(config-vlan)# name KANTOOR
SW1(config-vlan)# exit
SW1(config)# interface range fastethernet0/1 - 3
SW1(config-if-range)# switchport mode access
SW1(config-if-range)# switchport access vlan 10
SW1(config-if-range)# no shutdown
SW1(config-if-range)# end
```

**Stap 2: Stel beide servers in en test PC1**

Geef **DHCP-ECHT** en **DHCP-NEP** het IP-adres en de DHCP-pool uit het IP-plan (via **Desktop** -> **IP Configuration** en **Services** -> **DHCP** -> **On** -> **Save**). Klik nu op **PC1** een paar keer op *Static* en terug op *DHCP*. Zonder bewaker is het een loterij: als **DHCP-NEP** sneller is, krijgt PC1 een fout adres uit `192.168.99.x`.

***

### Oefening 2: DHCP Snooping aanzetten en Fa0/1 vertrouwen

Markeer **eerst** de poort van de echte server als **trusted**, en zet **daarna** pas DHCP Snooping aan. Zo krijgen echte pc's geen storing.

**Stap 1: Vertrouw Fa0/1, stel een rate limit in en activeer snooping**

```cisco change
SW1# configure terminal
SW1(config)# interface fastethernet0/1
SW1(config-if)# ip dhcp snooping trust
SW1(config-if)# exit
SW1(config)# interface range fastethernet0/2 - 3
SW1(config-if-range)# ip dhcp snooping limit rate 15
SW1(config-if-range)# exit
SW1(config)# ip dhcp snooping
SW1(config)# ip dhcp snooping vlan 10
SW1(config)# end
```

**Stap 2: Controleer de instellingen op SW1**

```cisco safe
SW1# show ip dhcp snooping
```

Je ziet nu een overzicht zoals dit:

```text output
Switch DHCP snooping is enabled
DHCP snooping is configured on following VLANs:
10
Insertion of option 82 is enabled
Interface                  Trusted    Rate limit (pps)
-----------------------    -------    ----------------
FastEthernet0/1            yes        unlimited
FastEthernet0/2            no         15
FastEthernet0/3            no         15
```

Alleen `FastEthernet0/1` staat op `Trusted: yes`. De poorten `Fa0/2` en `Fa0/3` staan op `no`.

> [!LET OP] Op echte Catalyst-switches voegt snooping soms **Option 82** toe, waardoor een router-DHCP-server aanvragen kan weigeren (op te lossen met `no ip dhcp snooping information option`). In **Packet Tracer** is dat meestal niet nodig en wordt het commando in sommige versies niet ondersteund.

***

### Oefening 3: Nepserver blokkeren en de binding-tabel lezen

Laat **DHCP-NEP** op `Fa0/3` aan staan en vernieuw op **PC1** via **Command Prompt** het IP-adres:

```cmd safe
ipconfig /release
ipconfig /renew
```

Doe dit drie keer achter elkaar. PC1 krijgt nu **altijd** een geldig adres uit `192.168.10.50` van **DHCP-ECHT**. De antwoorden van **DHCP-NEP** op `Fa0/3` worden door SW1 direct weggegooid.

Bekijk daarna het logboek op SW1:

```cisco safe
SW1# show ip dhcp snooping binding
```

```text output
MacAddress          IpAddress        Lease(sec)  Type           VLAN  Interface
------------------  ---------------  ----------  -------------  ----  --------------------
00:01:42:A5:11:22   192.168.10.50    86400       dhcp-snooping  10    FastEthernet0/2
Total number of bindings: 1
```

Je ziet precies welk MAC-adres, IP-adres, VLAN (`10`) en poort (`FastEthernet0/2`) bij PC1 horen.

## Kleine testvragen (check of je het snapt)

Probeer deze 4 vragen eerst uit je hoofd te beantwoorden.

1. Je typt alleen `ip dhcp snooping`, maar vergeet `ip dhcp snooping vlan 10`. Wordt een nepserver in VLAN 10 al geblokkeerd?
2. Wat is de standaardstatus van elke switchpoort als DHCP Snooping aan staat: **trusted** of **untrusted**?
3. Op welke poorten zet je `ip dhcp snooping trust`?
4. Wat laat `show ip dhcp snooping binding` zien?

| Vraag | Antwoord |
|---|---|
| **Vraag 1** | **Nee.** Zonder `ip dhcp snooping vlan 10` filtert de switch nog niets in VLAN 10. |
| **Vraag 2** | **Untrusted.** Elke poort wordt standaard gewantrouwd. |
| **Vraag 3** | Op de poort naar de **echte DHCP-server** en op **uplinks** naar switches/routers waar de echte server achter zit. |
| **Vraag 4** | De binding-tabel met gekoppelde **MAC-adressen**, **IP-adressen**, **leasetijd**, **VLAN** en **poort**. |

## Wat doe je als het niet werkt?

Krijgt PC1 geen adres (`169.254.x.x`) of wint de nepserver toch? Check deze top 3 fouten:

1. **Vergeten de echte server of uplink op `trusted` te zetten.** Dan blokkeert de switch ook de echte DHCP-server. Check met `show ip dhcp snooping` of `Fa0/1` op `Trusted: yes` staat.
2. **Vergeten `ip dhcp snooping vlan 10` in te stellen.** Zonder het VLAN-nummer doet snooping niets.
3. **Verkeerde poort of VLAN.** Controleer met `show vlan brief` of alle drie de apparaten echt in VLAN 10 zitten en in de juiste poort prikken.

### Mini-fout-experiment: wat gebeurt er zonder trusted poort?

Haal tijdelijk het vertrouwen van `Fa0/1` weg:

```cisco change
SW1# configure terminal
SW1(config)# interface fastethernet0/1
SW1(config-if)# no ip dhcp snooping trust
SW1(config-if)# end
```

Typ op **PC1** weer `ipconfig /release` en `ipconfig /renew`. DHCP mislukt en PC1 krijgt een `169.254.x.x`-noodadres (APIPA), omdat de bewaker geen enkele balie meer vertrouwt. Zet daarna `ip dhcp snooping trust` weer terug op `Fa0/1` en vernieuw nog eens op PC1.

> [!TIP] Valt op een echte switch een gebruikerspoort uit (`err-disabled`) door `limit rate`? Dan stuurt dat apparaat te veel DHCP-aanvragen per seconde.

## Aftekenlijst (klaar voor het volgende onderwerp?)

- [ ] Ik kan uitleggen wat een rogue DHCP-server is en hoe DHCP Snooping die weert.
- [ ] Ik ken het verschil tussen een **trusted** en een **untrusted** poort.
- [ ] Ik kan `ip dhcp snooping`, `ip dhcp snooping vlan` en `ip dhcp snooping trust` in de juiste volgorde instellen.
- [ ] Ik heb in Packet Tracer gezien dat de nepserver wordt geblokkeerd en PC1 een echt adres krijgt.
- [ ] Ik kan `show ip dhcp snooping` en `show ip dhcp snooping binding` uitlezen.

Handige vervolgstappen:

- Terug naar het overzicht: [Studieplan](studievertraging-studieplan)
- Meer diepgang en Option 82: [Cisco DHCP Snooping (uitgebreid)](cisco-dhcp-snooping-configureren)
- Eerst DHCP opfrissen: [DHCP oefenen](studievertraging-oefenen-dhcp)
- Verder met switchbeveiliging: [Port Security oefenen](studievertraging-oefenen-port-security)
