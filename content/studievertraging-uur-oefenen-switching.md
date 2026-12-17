---
id: studievertraging-oefenen-switching
title: Stap 3 oefenen (Switching): VLAN, Trunk en VTP in Jip-en-Janneke taal
category: studievertraging-uur
subcategory: Switching
description: Leer in simpele taal hoe VLAN's werken, wat het verschil is tussen een access-poort en een trunk-poort, en hoe VTP werkt zonder je netwerk per ongeluk te wissen.
kind: procedure
platform: Cisco IOS op Catalyst-switches en Packet Tracer
version: IEEE 802.1Q VLAN-tagging, Cisco DTP en VTP
difficulty: gemiddeld
tech: [VLAN, Trunk, Access, 802.1Q, VTP, Cisco IOS, Packet Tracer]
tags: [studieplan, jip en janneke, oefenen, switching, vlan, access, trunk, native vlan, vtp, revisienummer, studievertraging]
wp: [B1-K2-W1, B1-K2-W2]
related: [studievertraging-studieplan, studievertraging-vlan, studievertraging-access-trunking, studievertraging-vtp, studievertraging-oefenen-basis, studievertraging-oefenen-ontdekking]
rights: Oefenen in Packet Tracer vereist geen speciale rechten
status: practice
errorcodes: []
source: IEEE 802.1Q en Cisco IOS Switching | https://www.cisco.com/ | general | 2026-12-17
---

## Waar gaat dit over? (in 1 minuut)

Stel je een groot schoolgebouw voor zonder muren. Iedereen zit in één enorme zaal. Als een docent iets roept, horen alle studenten en gasten dat ook. Dat wordt al snel een drukke, onveilige chaos. Precies zo werkt een switch zonder instellingen: iedereen zit bij elkaar in één netwerk.

Met **VLAN's**, **Trunks** en **VTP** maak je orde in dat gebouw. Dat werkt precies zoals op een echte school:

- **VLAN** = aparte klaslokalen in één schoolgebouw. Klas 10 (Docenten) en Klas 20 (Studenten) zitten in hetzelfde gebouw (dezelfde switch), maar kunnen elkaar niet zomaar horen of storen.
- **Access-poort** = de deur naar één klaslokaal. Een pc die op deze poort zit, hoort bij precies één VLAN.
- **Trunk-poort** = de brede gang tussen twee schoolgebouwen (twee switches). Leerlingen uit allerlei klassen lopen door diezelfde gang. Om ze niet door elkaar te halen, krijgen ze in de gang een gekleurd naamkaartje op hun jas: de **802.1Q-tag**.
- **VTP** = één meester met de officiële klassenlijst. Als hij een nieuwe klas op het bord zet, kopieert hij die lijst automatisch naar de andere schoolgebouwen.

> [!TIP] Neem de tijd voor deze stap. Als je het verschil tussen een access-poort en een trunk-poort snapt, ben je al over de helft van het hele switching-verhaal.

## Woordenlijstje (geen moeilijke taal)

| Begrip | Wat betekent het in gewone taal? |
|---|---|
| **VLAN** | Een apart, afgesloten netwerkje (klaslokaal) binnen één of meer switches. |
| **Access-poort** | Een switchpoort voor één eindapparaat (zoals een pc of printer) in precies één VLAN. Verkeer gaat hier zonder label. |
| **Trunk-poort** | Een snelle verbindingspoort tussen twee switches (of naar een router) waar meerdere VLAN's tegelijk overheen mogen. |
| **802.1Q-tag** | Het digitale naamkaartje (4 bytes extra in het pakketje) dat op een trunk aangeeft bij welk VLAN het verkeer hoort. |
| **Native VLAN** | Het ene VLAN dat over een trunk mag lopen *zonder* naamkaartje. Beide kanten van de kabel moeten hier hetzelfde nummer kiezen. |
| **DTP** | Dynamic Trunking Protocol: een oud Cisco-trucje waarmee poorten zelf proberen te raden of ze access of trunk moeten zijn. Dat zet je liever uit. |
| **VTP (Server, Client, Transparent)** | Een systeem dat VLAN-namen automatisch deelt over trunks. **Server** mag aanpassen, **Client** luistert alleen, **Transparent** doet zijn eigen ding en geeft berichten alleen door. |
| **Revisienummer** | Een soort versieteller bij VTP. Bij elke VLAN-wijziging gaat het getal met 1 omhoog. Het hoogste getal wint altijd! |

## Stap voor stap oefenen (3 delen)

Open Packet Tracer en zet het volgende klaar:
- Twee switches (2960): noem ze **SW1** en **SW2**.
- Vier pc's: **PC1** en **PC2** op SW1, **PC3** en **PC4** op SW2.
- Verbind **PC1** met SW1 `Fa0/1` en **PC2** met SW1 `Fa0/2`.
- Verbind **PC3** met SW2 `Fa0/1` en **PC4** met SW2 `Fa0/2`.
- Verbind **SW1 `Gi0/1`** met **SW2 `Gi0/1`** (dat wordt straks onze trunk).

Geef de pc's alvast deze IP-adressen (subnetmasker `255.255.255.0`):
- PC1: `192.168.10.11` (komt in VLAN 10)
- PC2: `192.168.20.12` (komt in VLAN 20)
- PC3: `192.168.10.13` (komt in VLAN 10)
- PC4: `192.168.20.14` (komt in VLAN 20)

### Deel A: VLAN's maken en poorten toewijzen

We beginnen op **SW1**. We maken drie klaslokalen aan: VLAN 10 (Docenten), VLAN 20 (Studenten) en VLAN 99 (Beheer).

```cisco change
SW1> enable
SW1# configure terminal
SW1(config)# vlan 10
SW1(config-vlan)# name Docenten
SW1(config-vlan)# exit
SW1(config)# vlan 20
SW1(config-vlan)# name Studenten
SW1(config-vlan)# exit
SW1(config)# vlan 99
SW1(config-vlan)# name Beheer
SW1(config-vlan)# exit
```

Nu zetten we PC1 in VLAN 10 en PC2 in VLAN 20. We vertellen de poorten ook duidelijk dat ze een **access-poort** zijn.

```cisco change
SW1(config)# interface fastethernet0/1
SW1(config-if)# switchport mode access
SW1(config-if)# switchport access vlan 10
SW1(config-if)# no shutdown
SW1(config-if)# exit
SW1(config)# interface fastethernet0/2
SW1(config-if)# switchport mode access
SW1(config-if)# switchport access vlan 20
SW1(config-if)# no shutdown
SW1(config-if)# end
```

Controleer nu of je klaslokalen goed zijn ingericht met `show vlan brief`:

```cisco safe
SW1# show vlan brief
```

Je ziet iets dat hierop lijkt:

```text output
VLAN Name                             Status    Ports
---- -------------------------------- --------- -------------------------------
1    default                          active    Fa0/3, Fa0/4, Gi0/1, Gi0/2
10   Docenten                         active    Fa0/1
20   Studenten                        active    Fa0/2
99   Beheer                           active
```

> [!INFO] Kijk goed naar de kolom Ports: Fa0/1 staat bij VLAN 10 en Fa0/2 staat bij VLAN 20. Als je een pc in VLAN 10 laat pingen naar een pc in VLAN 20, lukt dat nu niet. De deur tussen die twee klaslokalen zit netjes dicht.

Herhaal dezelfde stappen ook even op **SW2** (VLAN 10, 20 en 99 aanmaken, `Fa0/1` in VLAN 10 en `Fa0/2` in VLAN 20).

### Deel B: Twee switches koppelen met een Trunk

PC1 (op SW1) en PC3 (op SW2) zitten allebei in VLAN 10. Probeer nu vanaf PC1 te pingen naar PC3 (`192.168.10.13`). Dat werkt nog **niet**! Waarom? Omdat de kabel tussen SW1 en SW2 (`Gi0/1`) nog een gewone poort in VLAN 1 is. Verkeer van VLAN 10 mag daar nog niet overheen.

We maken van `Gi0/1` op **SW1** een stevige trunk-poort. We kiezen VLAN 99 als native VLAN, laten alleen VLAN 10, 20 en 99 door, en zetten het automatische gokwerk (DTP) uit met `switchport nonegotiate`.

```cisco change
SW1(config)# interface gigabitethernet0/1
SW1(config-if)# switchport mode trunk
SW1(config-if)# switchport trunk native vlan 99
SW1(config-if)# switchport trunk allowed vlan 10,20,99
SW1(config-if)# switchport nonegotiate
SW1(config-if)# no shutdown
SW1(config-if)# end
```

Doe precies hetzelfde op **SW2**:

```cisco change
SW2(config)# interface gigabitethernet0/1
SW2(config-if)# switchport mode trunk
SW2(config-if)# switchport trunk native vlan 99
SW2(config-if)# switchport trunk allowed vlan 10,20,99
SW2(config-if)# switchport nonegotiate
SW2(config-if)# no shutdown
SW2(config-if)# end
```

Controleer je trunk met `show interfaces trunk`:

```cisco safe
SW1# show interfaces trunk
```

```text output
Port        Mode         Encapsulation  Status        Native vlan
Gi0/1       on           802.1q         trunking      99

Port        Vlans allowed on trunk
Gi0/1       10,20,99
```

Test het nu opnieuw:
- Ping vanaf **PC1** naar **PC3** (`192.168.10.13`): **gelukt!** Beide zitten in VLAN 10 en reizen met een 802.1Q-naamkaartje over de trunk.
- Ping vanaf **PC1** naar **PC4** (`192.168.20.14`): **lukt niet** (en dat hoort zo, want PC4 zit in VLAN 20).

**Klein experiment: wat als de native VLAN niet klopt?**
Verander op **SW2** heel even de native VLAN terug naar 1:

```cisco change
SW2(config)# interface gigabitethernet0/1
SW2(config-if)# switchport trunk native vlan 1
SW2(config-if)# end
```

Wacht een paar seconden en kijk op het scherm van je switch. Je ziet een duidelijke waarschuwing verschijnen:

```text output
%CDP-4-NATIVE_VLAN_MISMATCH: Native VLAN mismatch discovered on GigabitEthernet0/1 (99), with SW2 GigabitEthernet0/1 (1).
```

De switches merken dat het ongetagde verkeer aan de ene kant uit klas 99 komt en aan de andere kant in klas 1 wordt gegooid. Zet het op SW2 meteen weer netjes terug naar `switchport trunk native vlan 99`!

### Deel C: VTP begrijpen en veilig instellen

Stel je hebt niet twee switches, maar twintig. Dan word je gek als je op elke switch met de hand VLAN 30 moet aanmaken. Daarvoor heeft Cisco **VTP** bedacht.

We maken **SW1** de baas (**Server**) en **SW2** de volger (**Client**). Ze moeten in precies hetzelfde **VTP-domein** zitten (let op hoofdletters!).

Op **SW1**:

```cisco change
SW1(config)# vtp domain SCHOOL
SW1(config)# vtp mode server
SW1(config)# end
```

Op **SW2**:

```cisco change
SW2(config)# vtp domain SCHOOL
SW2(config)# vtp mode client
SW2(config)# end
```

Maak nu op **SW1** een nieuw VLAN aan:

```cisco change
SW1(config)# vlan 30
SW1(config-vlan)# name Gasten
SW1(config-vlan)# end
```

Kijk nu op **SW2** met `show vlan brief` en `show vtp status`:

```cisco safe
SW2# show vtp status
SW2# show vlan brief
```

Je ziet dat VLAN 30 (Gasten) helemaal vanzelf op SW2 is verschenen! Ook zie je bij `show vtp status` dat het `Configuration Revision` nummer omhoog is gegaan.

```text output
VTP Domain Name                 : SCHOOL
VTP Operating Mode              : Client
Configuration Revision          : 1
Number of existing VLANs        : 9
```

> [!LET OP] De grote VTP-valkuil: stel dat je een oude switch uit de voorraadkast pakt en aansluit op je netwerk. Als die oude switch toevallig ook het domein SCHOOL heeft, maar een hoger revisienummer (bijvoorbeeld 15, terwijl jouw netwerk op 4 staat), dan wint die oude switch! Al jouw goede switches gooien direct hun hele VLAN-lijst weg en nemen de lege of verkeerde lijst van die oude switch over. Alle pc's verliezen meteen hun verbinding.

Daarom kiezen veel netwerkbeheerders in het echt voor de veilige stand **Transparent**. Dan doet de switch niet mee aan het automatisch overschrijven:

```cisco change
SW2(config)# vtp mode transparent
SW2(config)# end
```

## Kleine testvragen (check of je het snapt)

Probeer de 4 vragen eerst zelf uit je hoofd te beantwoorden. Kijk daarna pas in de antwoordtabel.

1. Op welk type poort sluit je een gewone pc of printer aan: een access-poort of een trunk-poort?
2. Waarvoor dient de 802.1Q-tag op een trunk-poort?
3. Wat gebeurt er als je op SW1 `switchport trunk native vlan 99` instelt, maar op SW2 het native VLAN op 1 laat staan?
4. Een oude switch met domein `SCHOOL` en revisienummer `25` wordt aangesloten op een draaiend netwerk met domein `SCHOOL` en revisienummer `6`. Wie wint er?

| Vraag | Antwoord |
|---|---|
| **Vraag 1** | Een **access-poort**. Een gewone pc snapt geen 802.1Q-tags en hoort in precies één VLAN. |
| **Vraag 2** | Het is een label (naamkaartje) in het pakketje zodat de ontvangende switch weet bij welk VLAN het verkeer hoort. |
| **Vraag 3** | Je krijgt een **Native VLAN mismatch**-melding en ongetagd verkeer komt aan de overkant in het verkeerde VLAN terecht. |
| **Vraag 4** | De **oude switch met revisienummer 25** wint! Het hoogste revisienummer overschrijft de VLAN-database van de andere switches in hetzelfde domein. |

## Wat doe je als het niet werkt?

Lukt een ping niet terwijl je denkt dat alles klopt? Loop deze top 3 beginnersfouten rustig na:

1. **Je hebt een pc op een trunk-poort gezet.** Een pc begrijpt geen 802.1Q-labels en gooit het verkeer weg. Controleer met `show interfaces fastethernet0/1 switchport` of de poort echt op `access` staat.
2. **Native VLAN mismatch op de trunk.** Staat aan de ene kant VLAN 99 en aan de andere kant VLAN 1? Kijk met `show interfaces trunk` op **beide** switches of de kolom `Native vlan` gelijk is.
3. **VLAN vergeten aan te maken op de tweede switch (of vergeten in de allowed-lijst).** Zonder VTP bestaat een VLAN dat je op SW1 maakt niet automatisch op SW2. Controleer op beide switches zowel `show vlan brief` (bestaat het VLAN?) als `show interfaces trunk` (mag het VLAN wel over de trunk?).

## Aftekenlijst (klaar voor Stap 4?)

Vink af wat je zonder spieken kunt uitvoeren in Packet Tracer:

- [ ] Ik kan uitleggen wat het verschil is tussen een VLAN, een access-poort en een trunk-poort.
- [ ] Ik kan VLAN's aanmaken met een naam en poorten toewijzen met `switchport mode access` en `switchport access vlan`.
- [ ] Ik kan twee switches koppelen met een trunk, een eigen native VLAN kiezen en `switchport nonegotiate` instellen.
- [ ] Ik kan met `show vlan brief` en `show interfaces trunk` controleren of alles goed staat.
- [ ] Ik kan uitleggen wat het verschil is tussen VTP Server, Client en Transparent, en waarom een hoog revisienummer gevaarlijk is.

Wil je iets dieper induiken of door naar de volgende stap?
- Terug naar het overzicht: [Studieplan](studievertraging-studieplan)
- De volledige uitleg per onderwerp: [VLAN's](studievertraging-vlan), [Access & Trunk](studievertraging-access-trunking) en [VTP](studievertraging-vtp)
- Klaar voor de volgende stap? Ga door naar [Stap 4 oefenen: Ontdekking](studievertraging-oefenen-ontdekking)
