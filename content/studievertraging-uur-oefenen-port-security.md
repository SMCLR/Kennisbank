---
id: studievertraging-oefenen-port-security
title: 'Onderwerp 14 oefenen (Port security): alleen bekende apparaten op je switch in Jip-en-Janneke taal'
category: studievertraging-uur
subcategory: Beveiliging
description: Leer in simpele taal hoe port security op een Cisco-switch alleen bekende apparaten op een poort toelaat, wat sticky en de violation-modi doen en hoe je een err-disabled poort herstelt.
kind: procedure
platform: Cisco IOS op Catalyst-switches en Packet Tracer
version: Cisco IOS 15.x (Catalyst 2960 in Packet Tracer)
difficulty: gemiddeld
tech: [Port Security, Switchport, Sticky MAC, Err-disabled, Cisco IOS, Catalyst, Packet Tracer]
tags: [studieplan, jip en janneke, oefenen, port security, switchport port-security, sticky, violation, shutdown, restrict, protect, err-disabled, errdisable recovery, dhcp snooping, studievertraging]
wp: [B1-K2-W1, B1-K2-W2]
related: [studievertraging-studieplan, studievertraging-oefenen-beveiliging, studievertraging-oefenen-basis, cisco-port-security-dhcp-snooping-dai]
rights: Oefenen in Packet Tracer vereist geen speciale rechten
status: practice
errorcodes: []
source: Cisco Networking Academy (CCNA leerstof) | https://www.netacad.com/ | general | 2026-12-17
---

## Waar gaat dit over? (in 1 minuut)

Stel je voor dat je in een hotel verblijft. Bij de balie krijg je een **sleutelkaart** voor kamer 1. Die kaart werkt alleen voor jou. Een ander hotelgast kan er de deur niet mee open krijgen. Staat er toch een vreemde bij jouw deur te prutsen, dan gaat de deur **op slot**. Het hotel moet dan eerst even komen kijken voordat er weer iemand naar binnen mag.

**Port security** werkt precies zo op een switch. Elke poort is een hotelkamer. Elk apparaat heeft een eigen **MAC-adres**. Dat is het unieke serienummer van de netwerkkaart, zoals een naam op de sleutelkaart. Met port security zeg je: "Op deze poort mag alleen *dit* apparaat." Sluit iemand een ander apparaat aan, dan reageert de switch. Standaard zet hij de poort uit.

Zo kan een bezoeker niet zomaar zijn eigen laptop in het netwerk prikken. Ook kan niemand de switch vol gooien met nepadressen.

> [!INFO] Port security werkt alleen op poorten die **hard** op `switchport mode access` staan. Staat een poort op `dynamic auto` of `dynamic desirable`, dan weigert de switch het commando.

## Woordenlijstje (geen moeilijke taal)

| Begrip | Wat betekent het in gewone taal? |
|---|---|
| **MAC-adres** | Het serienummer van een netwerkkaart. Zoals de naam op je sleutelkaart. |
| **Access-poort** | Een poort voor één gewoon apparaat, zoals een pc. Je zet hem vast met `switchport mode access`. |
| **Maximum** | Hoeveel verschillende apparaten (MAC-adressen) er op de poort mogen. Met `maximum 1` is dat één. |
| **Sticky** | De switch onthoudt zelf het eerste apparaat dat hij ziet. Net alsof de baliemedewerker jouw naam op de kaart schrijft. |
| **Violation** | Een overtreding: een ander apparaat dan toegestaan probeert op de poort te komen. |
| **Violation-modus** | Wat de switch doet bij een overtreding: `shutdown` (deur op slot), `restrict` (vreemde weren en melden) of `protect` (vreemde stil weren). |
| **Err-disabled** | De poort is door de switch zelf uitgezet omdat er iets mis was. Een soort "deur op slot". |

> [!TIP] Wil je nog even terug naar de basis van een switch en poorten? Kijk dan eerst bij [Onderwerp 1: Basisconfiguratie](studievertraging-oefenen-basis).

## Stap voor stap oefenen (3 kleine opdrachten)

Open **Packet Tracer** en zet het volgende neer:

- Eén **Catalyst 2960-switch**, noem hem **SW1**.
- **PC1** op poort `FastEthernet0/1` (het eigenlijke apparaat).
- **PC2** op poort `FastEthernet0/2` (een tweede, normale pc).
- Een extra **laptop** (of pc) met de naam **Indringer**. Sluit hem nog **niet** aan. Zet hem ernaast.

Geef de pc's een vast IP-adres via het tabblad *Desktop* en dan *IP Configuration*: PC1 `192.168.10.11`, PC2 `192.168.10.12` en Indringer `192.168.10.99`, allemaal met masker `255.255.255.0`. Check eerst dat PC1 en PC2 elkaar kunnen pingen.

### Oefening 1: Port security aanzetten op Fa0/1

We geven poort Fa0/1 een "sleutelkaart" die alleen voor PC1 werkt.

**Stap 1: Zet de poort vast op access en zet port security aan**

```cisco change
SW1> enable
SW1# configure terminal
SW1(config)# interface fastethernet0/1
SW1(config-if)# switchport mode access
SW1(config-if)# switchport port-security
SW1(config-if)# switchport port-security maximum 1
SW1(config-if)# switchport port-security mac-address sticky
SW1(config-if)# switchport port-security violation shutdown
SW1(config-if)# end
```

Kort uitgelegd: `switchport port-security` zet de beveiliging aan (zonder deze regel doen de andere regels niets). `maximum 1` laat één MAC-adres toe. `sticky` laat de switch het adres van PC1 zelf leren. `violation shutdown` zet de poort uit bij een vreemde (de standaardstand).

**Stap 2: Laat PC1 even verkeer maken**

Ga naar PC1, open de *Command Prompt* en ping PC2: `ping 192.168.10.12`. De switch ziet dan het MAC-adres van PC1 en onthoudt het.

**Stap 3: Controleer wat de switch onthouden heeft**

```cisco safe
SW1# show port-security
SW1# show port-security interface fastethernet0/1
SW1# show port-security address
```

Je ziet uitvoer die lijkt op dit voorbeeld (jouw MAC-adres is anders):

```text output
Port Security              : Enabled
Port Status                : Secure-up
Violation Mode             : Shutdown
Aging Time                 : 0 mins
Aging Type                 : Absolute
SecureStatic Address Aging : Disabled
Maximum MAC Addresses      : 1
Total MAC Addresses        : 1
Configured MAC Addresses   : 0
Sticky MAC Addresses       : 1
Last Source Address:Vlan   : 0001.4321.ABCD:1
Security Violation Count   : 0
```

Kijk vooral naar `Port Status` (nu `Secure-up`, dus alles goed) en `Security Violation Count` (nog `0`). Bij `show port-security address` staat het MAC-adres van PC1 met het type `SecureSticky`.

***

### Oefening 2: Mini-fout-experiment, de indringer laten binnenkomen

Nu gaan we expres iets "fout" doen om te zien wat de switch doet. Dit is veilig in Packet Tracer.

**Stap 1: Haal PC1 los en sluit de Indringer aan op Fa0/1**

Trek in Packet Tracer de kabel van PC1 los en sluit de **Indringer** aan op `FastEthernet0/1` van SW1. Wacht tot het lampje op de kabel groen is. Zet eventueel eerst even *Fast Forward Time* aan.

**Stap 2: Laat de Indringer verkeer maken**

Open op de Indringer de *Command Prompt* en ping PC2: `ping 192.168.10.12`. De ping mislukt. Op de switch verschijnt (in de console) een melding die lijkt op deze voorbeeldregels:

```text output
%PORT_SECURITY-2-PSECURE_VIOLATION: Security violation occurred, caused by MAC address 0060.2F11.2222 on port FastEthernet0/1.
%PM-4-ERR_DISABLE: psecure-violation error detected on Fa0/1, putting Fa0/1 in err-disable state
%LINK-5-CHANGED: Interface FastEthernet0/1, changed state to administratively down
```

De deur is dus op slot. Het MAC-adres in de melding hoort bij de Indringer.

**Stap 3: Bekijk de schade**

```cisco safe
SW1# show port-security interface fastethernet0/1
SW1# show interfaces status
```

Je ziet nu `Port Status : Secure-shutdown` en bij `Security Violation Count` staat een getal hoger dan `0`. Bij `show interfaces status` staat poort Fa0/1 op `err-disabled`. Daarmee weet je dat de beveiliging werkt.

***

### Oefening 3: De poort herstellen, de modi proberen en opslaan

**Stap 1: Haal de Indringer weg en sluit PC1 weer aan**

Maak eerst de **oorzaak** weg. Trek de Indringer los en prik PC1 weer in `FastEthernet0/1`. Herstel dan de poort met uit en weer aan:

```cisco change
SW1# configure terminal
SW1(config)# interface fastethernet0/1
SW1(config-if)# shutdown
SW1(config-if)# no shutdown
SW1(config-if)# end
```

Ping nu weer vanaf PC1 naar PC2. Het werkt weer, want PC1 is nog steeds bekend als sticky-adres. Check het met `show port-security interface fastethernet0/1`.

> [!LET OP] Prik je de Indringer nog in terwijl je `shutdown` en `no shutdown` doet? Dan gaat de poort meteen weer op slot. Haal dus altijd eerst de oorzaak weg.

**Stap 2: Probeer de zachtere modus `restrict`**

```cisco change
SW1# configure terminal
SW1(config)# interface fastethernet0/1
SW1(config-if)# switchport port-security violation restrict
SW1(config-if)# end
```

Sluit de Indringer nog eens aan op Fa0/1 en ping. Nu blijft de poort **aan** (`Secure-up`). De Indringer komt niet door, maar PC1 kan na terugprikken gewoon verder. De teller `Security Violation Count` loopt wel op. Zet daarna PC1 terug en zet de modus weer terug op `shutdown`.

| Modus | Vreemd apparaat geweerd? | Melding en teller? | Poort |
|---|---|---|---|
| `shutdown` | Ja, de hele poort gaat uit | Ja | Wordt `err-disabled` |
| `restrict` | Ja | Ja | Blijft aan |
| `protect` | Ja | Nee, het gaat stil | Blijft aan |

**Stap 3: Sla de sticky-adressen op**

Een sticky-adres staat eerst alleen in de *running-config* (het werkgeheugen). Sla je het niet op, dan is het weg na een herstart.

```cisco change
SW1# write memory
```

(Je kunt ook `copy running-config startup-config` gebruiken, dat doet hetzelfde.)

**Extra: Laat de switch de poort vanzelf herstellen (alleen kort)**

Je hoeft niet elke keer zelf `shutdown` en `no shutdown` te typen. Met `errdisable recovery` zet de switch de poort na een tijdje zelf weer aan, als de oorzaak weg is.

```cisco change
SW1# configure terminal
SW1(config)# errdisable recovery cause psecure-violation
SW1(config)# errdisable recovery interval 300
SW1(config)# end
```

De poort probeert het dan na 300 seconden opnieuw. Kent jouw Packet Tracer deze regel niet, dan is dat niet erg.

> [!INFO] Een volgende stap na port security is **DHCP snooping**. Dat is een andere beveiliging op de switch die nep-DHCP-servers weert, want alleen de echte DHCP-server (de "vertrouwde" poort) mag IP-adressen uitdelen. Hier noemen we het alleen. Meer vind je in [Port security, DHCP snooping en DAI](cisco-port-security-dhcp-snooping-dai).

## Kleine testvragen (check of je het snapt)

Probeer deze 4 vragen eerst even uit je hoofd te beantwoorden.

1. Wat moet je eerst met de poort doen voordat de switch `switchport port-security` accepteert?
2. Wat doet `switchport port-security mac-address sticky`?
3. Wat gebeurt er bij `violation shutdown` met de poort als er een vreemd apparaat op komt en hoe herstel je dat?
4. Wat is het verschil tussen `restrict` en `protect`?

| Vraag | Antwoord |
|---|---|
| **Vraag 1** | De poort moet **hard** op `switchport mode access` staan. Pas daarna werkt `switchport port-security`. Port security werkt dus niet op `dynamic auto` of `dynamic desirable`. |
| **Vraag 2** | De switch **leert** het MAC-adres van het eerste apparaat zelf en schrijft het als vast adres in de running-config. Met `write memory` blijft het ook na een herstart. |
| **Vraag 3** | De poort gaat naar **err-disabled** (uit). Haal eerst het vreemde apparaat weg en doe dan `shutdown` en daarna `no shutdown` op de poort. |
| **Vraag 4** | Bij beide wordt het vreemde apparaat geweerd en blijft de poort aan. Bij `restrict` krijg je een melding en loopt de teller op. Bij `protect` gebeurt dat stil, zonder melding. |

## Wat doe je als het niet werkt?

Doet port security niet wat je verwacht? Loop dan deze top 3 beginnersfouten langs:

1. **De poort staat niet op access.** Krijg je een foutmelding bij `switchport port-security`? Staat de poort nog op `dynamic auto`? Zet hem dan eerst vast met `switchport mode access` en controleer met `show running-config interface fastethernet0/1`.
2. **De poort is err-disabled na een violation.** Een poort die niets meer doet, staat waarschijnlijk op slot. Kijk met `show interfaces status` of er `err-disabled` staat. Haal het vreemde apparaat weg en doe `shutdown` en `no shutdown`. Of laat `errdisable recovery` het voor je doen.
3. **Het sticky-adres is niet opgeslagen.** Na een herstart van de switch is het geleerde adres weg? Dan heb je de configuratie niet bewaard. Gebruik `write memory` (of `copy running-config startup-config`) nadat het adres is geleerd. Controleer eerst met `show port-security address` of het adres als `SecureSticky` te zien is.

## Aftekenlijst (klaar voor Onderwerp 15?)

Kun je alle vakjes hieronder met een gerust hart afvinken? Dan snap je port security en ben je klaar voor het volgende onderwerp!

- [ ] Ik kan in mijn eigen woorden uitleggen wat port security doet (de hotelkamer met sleutelkaart).
- [ ] Ik weet dat de poort eerst op `switchport mode access` moet staan.
- [ ] Ik heb in Packet Tracer port security met `maximum 1` en `sticky` aangezet en het adres gezien met `show port-security address`.
- [ ] Ik heb een indringer aangesloten, de poort zien err-disablen en weer hersteld met `shutdown` en `no shutdown`.
- [ ] Ik ken het verschil tussen `shutdown`, `restrict` en `protect`.
- [ ] Ik weet dat ik sticky-adressen moet opslaan met `write memory` en dat `errdisable recovery` een poort automatisch kan herstellen.

Handige vervolgstappen:

- Terug naar het overzicht: [Studieplan](studievertraging-studieplan)
- Meer diepgang: [Port security, DHCP snooping en DAI](cisco-port-security-dhcp-snooping-dai)
- Vorig oefenonderwerp: [Onderwerp 13: DHCP](studievertraging-oefenen-dhcp)
- Eerder beveiligingsonderwerp: [Onderwerp 8: ACL](studievertraging-oefenen-beveiliging)
