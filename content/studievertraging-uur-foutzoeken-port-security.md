---
id: studievertraging-foutzoeken-port-security
title: 'Fout zoeken bij Onderwerp 14: Port security: 5 kapotte netwerken repareren in Jip-en-Janneke taal'
category: studievertraging-uur
subcategory: Fout zoeken
description: Oefen het opsporen en repareren van 5 veelvoorkomende port security-storingen op een Cisco-switch met een vaste 4-stappen-aanpak in makkelijke taal.
kind: procedure
platform: Cisco IOS op Catalyst-switches en Packet Tracer
version: Cisco IOS 15.x (Catalyst 2960 in Packet Tracer)
difficulty: gemiddeld
tech: [Port Security, Switchport, Sticky MAC, Err-disabled, Cisco IOS, Catalyst, Packet Tracer]
tags: [port security, fout zoeken, troubleshooting, switchport, sticky, violation, err-disabled, studievertraging, jip en janneke, oefenen]
wp: [B1-K2-W1, B1-K2-W2]
related: [studievertraging-studieplan, studievertraging-oefenen-port-security, cisco-port-security-basis-configuratie, cisco-port-security-sticky-aging, cisco-port-security-violation-modes]
rights: Oefenen in Packet Tracer vereist geen speciale rechten
status: practice
errorcodes: []
source: Cisco Networking Academy (CCNA leerstof) | https://www.netacad.com/ | general | 2026-12-17
---

## Waarom fouten zoeken je het meeste leert

Een switch instellen met een lijstje commando's erbij lukt meestal wel. Maar pas als er iets **stuk** is, merk je of je het echt snapt. Net als bij een fiets: pas als je zelf een lekke band plakt, weet je hoe het werkt.

Bij **port security** klinkt elke storing hetzelfde: "mijn internet doet het niet!". Toch kan de oorzaak elke keer anders zijn. Soms zit de deur op slot (`err-disabled`), soms staat een oud MAC-adres in de weg, en soms staat de beveiliging stiekem helemaal uit. Met deze 5 kapotte situaties oefen je hoe je rustig de echte fout vindt.

> [!INFO] Nog even opfrissen hoe port security werkt (de hotelkamer met sleutelkaart)? Kijk dan eerst bij [Onderwerp 14: Port security](studievertraging-oefenen-port-security).

## De vaste 4-stappen-aanpak

Typ nooit zomaar commando's in als iets niet werkt. Gebruik altijd deze vier stappen:

1. **Eerst kijken:** Verzamel bewijs met `show`-commando's. Verander nog niets.
2. **Dan denken:** Lees wat de switch zegt. Bedenk één logische oorzaak.
3. **Dan één ding veranderen:** Pas alleen dat ene ding aan. Verander niet alles tegelijk.
4. **Dan opnieuw controleren:** Test opnieuw met `ping` en kijk nog een keer met `show`.

> [!TIP] Bedenk bij elke situatie eerst zelf de oorzaak en de oplossing. Kijk pas daarna onder het kopje met het antwoord.

***

## Situatie 1: Vreemde laptop geweest, nu werkt de eigen pc niet meer

**Symptoom:** Een medewerker prikt op `FastEthernet0/1` even zijn eigen laptop in. Dat werkt niet. Hij prikt zijn normale werk-pc (PC1) weer terug, maar nu heeft PC1 ook geen netwerk meer en het lampje op de switch is uit.

```cisco safe
SW1# show interfaces status
SW1# show port-security interface fastethernet0/1
```

```text output
Port  Name       Status       Vlan Duplex Speed Type
Fa0/1 Werkplek-1 err-disabled 10   auto   auto  10/100BaseTX

Port Security            : Enabled
Port Status              : Secure-shutdown
Violation Mode           : Shutdown
Maximum MAC Addresses    : 1
Sticky MAC Addresses     : 1
Last Source Address:Vlan : 0060.2F11.2222:10
Security Violation Count : 1
```

### Antwoord (pas kijken als je het zelf geprobeerd hebt)

**Oorzaak:** De eigen laptop had een ander MAC-adres dan PC1. Omdat `Violation Mode` op `Shutdown` staat, ging de poort op slot (`err-disabled` / `Secure-shutdown`). PC1 terugprikken opent de deur niet vanzelf.

**Fix:** Controleer of PC1 weer is aangesloten en herstart de poort met uit en aan:

```cisco change
SW1# configure terminal
SW1(config)# interface fastethernet0/1
SW1(config-if)# shutdown
SW1(config-if)# no shutdown
SW1(config-if)# end
```

Check daarna met `show port-security interface fastethernet0/1` of er weer `Secure-up` staat en laat PC1 pingen.

***

## Situatie 2: De switch weigert `switchport port-security`

**Symptoom:** Je wilt op `FastEthernet0/4` port security aanzetten voor een nieuwe pc. Zodra je `switchport port-security` typt, krijg je de foutmelding: `Command rejected: FastEthernet0/4 is a dynamic port.`

```cisco safe
SW1# show interfaces fastethernet0/4 switchport
SW1# show running-config interface fastethernet0/4
```

```text output
Name: Fa0/4
Switchport: Enabled
Administrative Mode: dynamic auto
Operational Mode: static access
Access Mode VLAN: 10 (KANTOOR)

interface FastEthernet0/4
 switchport access vlan 10
```

### Antwoord (pas kijken als je het zelf geprobeerd hebt)

**Oorzaak:** Bij `Administrative Mode` staat `dynamic auto`. De poort staat nog open om een trunk te worden. Port security werkt alleen als de poort **hard** op access staat — een kamerslot zet je op een echte deur, niet op een klapdeur.

**Fix:** Zet de poort eerst vast op `switchport mode access` en schakel daarna port security in:

```cisco change
SW1# configure terminal
SW1(config)# interface fastethernet0/4
SW1(config-if)# switchport mode access
SW1(config-if)# switchport port-security
SW1(config-if)# switchport port-security maximum 1
SW1(config-if)# switchport port-security mac-address sticky
SW1(config-if)# end
```

Check met `show port-security interface fastethernet0/4` of `Port Security` nu op `Enabled` staat.

***

## Situatie 3: Nieuwe pc werkt niet, maar het lampje is groen

**Symptoom:** De kapotte pc op `FastEthernet0/6` is vervangen door een nieuwe pc. Het lampje op de switch is gewoon groen, maar de nieuwe pc kan niemand pingen.

```cisco safe
SW1# show port-security interface fastethernet0/6
SW1# show running-config interface fastethernet0/6
```

```text output
Port Security            : Enabled
Port Status              : Secure-up
Violation Mode           : Restrict
Maximum MAC Addresses    : 1
Sticky MAC Addresses     : 1
Last Source Address:Vlan : 00D0.58AA.7744:10
Security Violation Count : 18

interface FastEthernet0/6
 switchport access vlan 10
 switchport mode access
 switchport port-security
 switchport port-security mac-address sticky
 switchport port-security mac-address sticky 0001.4321.1111
 switchport port-security violation restrict
```

### Antwoord (pas kijken als je het zelf geprobeerd hebt)

**Oorzaak:** De poort onthoudt nog het oude sticky MAC-adres (`0001.4321.1111`) en laat maar 1 adres toe. Omdat de modus op `Restrict` staat, blijft het lampje groen (`Secure-up`), maar de switch gooit alle pakketjes van de nieuwe pc weg. Dat zie je aan `Security Violation Count : 18`.

**Fix:** Verwijder het oude sticky-adres, laat de nieuwe pc pingen zodat de switch hem leert, en sla op:

```cisco change
SW1# configure terminal
SW1(config)# interface fastethernet0/6
SW1(config-if)# no switchport port-security mac-address sticky 0001.4321.1111
SW1(config-if)# end
```

Laat de nieuwe pc pingen en bewaar het nieuwe adres met:

```cisco change
SW1# write memory
```

> [!LET OP] Op een echte switch kun je ook `clear port-security sticky interface fastethernet0/6` gebruiken, maar in Packet Tracer werkt dat commando niet altijd. Verwijderen met `no switchport port-security mac-address sticky <mac>` werkt wel altijd.

Check daarna met `show port-security address` of het nieuwe MAC-adres als `SecureSticky` op `Fa0/6` staat.

***

## Situatie 4: Telefoon en pc op één poort vallen steeds samen uit

**Symptoom:** Op `FastEthernet0/8` zit een IP-telefoon, met de werk-pc daarachter ingeprikt. De telefoon alleen werkt prima. Zodra de pc aangaat, vallen telefoon én pc meteen uit.

```cisco safe
SW1# show port-security interface fastethernet0/8
SW1# show running-config interface fastethernet0/8
```

```text output
Port Security            : Enabled
Port Status              : Secure-shutdown
Violation Mode           : Shutdown
Maximum MAC Addresses    : 1
Sticky MAC Addresses     : 1
Last Source Address:Vlan : 0050.0F22.8899:10
Security Violation Count : 1

interface FastEthernet0/8
 switchport access vlan 10
 switchport voice vlan 20
 switchport mode access
 switchport port-security
 switchport port-security maximum 1
 switchport port-security mac-address sticky
```

### Antwoord (pas kijken als je het zelf geprobeerd hebt)

**Oorzaak:** Er zitten **twee** apparaten op één poort: de telefoon en de pc. Dat zijn twee MAC-adressen, maar `maximum 1` laat er maar één toe. Zodra de pc verkeer stuurt, sluit de switch de poort (`Secure-shutdown`).

**Fix:** Verhoog het maximum naar 2 en herstel de poort:

```cisco change
SW1# configure terminal
SW1(config)# interface fastethernet0/8
SW1(config-if)# switchport port-security maximum 2
SW1(config-if)# shutdown
SW1(config-if)# no shutdown
SW1(config-if)# end
```

> [!INFO] In echte bedrijfsnetwerken vraagt een Cisco IP-telefoon soms om `maximum 3` (voor telefoon + data-VLAN + pc). In Packet Tracer is `maximum 2` voor telefoon plus pc meestal genoeg.

Check met `show port-security interface fastethernet0/8` of `Maximum MAC Addresses` op `2` staat en de poort `Secure-up` blijft.

***

## Situatie 5: Alles ingesteld, maar een indringer komt er toch doorheen

**Symptoom:** Op `FastEthernet0/10` heb je `sticky` en `violation shutdown` ingesteld. Je prikt om te testen een vreemde laptop in. Die kan gewoon pingen en de poort gaat niet op slot.

```cisco safe
SW1# show port-security interface fastethernet0/10
SW1# show running-config interface fastethernet0/10
```

```text output
Port Security            : Disabled
Port Status              : Secure-down
Violation Mode           : Shutdown
Maximum MAC Addresses    : 1
Sticky MAC Addresses     : 0
Security Violation Count : 0

interface FastEthernet0/10
 switchport access vlan 10
 switchport mode access
 switchport port-security mac-address sticky
 switchport port-security violation shutdown
```

### Antwoord (pas kijken als je het zelf geprobeerd hebt)

**Oorzaak:** Bovenaan staat `Port Security : Disabled`! Je hebt de losse regels wel ingesteld, maar de **hoofdschakelaar** (`switchport port-security`) vergeten. Net als een alarm waarvan je de pincode instelt, maar dat je vergeet aan te zetten.

**Fix:** Zet de hoofdschakelaar aan op `FastEthernet0/10`:

```cisco change
SW1# configure terminal
SW1(config)# interface fastethernet0/10
SW1(config-if)# switchport port-security
SW1(config-if)# end
```

Laat de echte pc pingen, check met `show port-security interface fastethernet0/10` of er `Port Security : Enabled` en `Secure-up` staat, en sla op met `write memory`.

***

## Aftekenlijst

- [ ] Ik begin altijd met `show`-commando's voordat ik iets aanpas.
- [ ] Ik herken een `err-disabled`-poort (`Secure-shutdown`) en herstel die na het weghalen van de oorzaak met `shutdown` en `no shutdown`.
- [ ] Ik weet waarom `switchport port-security` faalt op `dynamic auto` en zet de poort eerst op `switchport mode access`.
- [ ] Ik herken wanneer een oud sticky-adres bij modus `restrict` een nieuwe pc blokkeert terwijl het lampje groen blijft.
- [ ] Ik weet dat telefoon plus pc op één poort minstens `maximum 2` nodig heeft.
- [ ] Ik check altijd of de hoofdschakelaar (`Port Security : Enabled`) echt aan staat.

## Handige vervolgstappen

- [Studieplan](studievertraging-studieplan)
- [Onderwerp 14: Port security](studievertraging-oefenen-port-security)
- [Cisco Port Security: basisconfiguratie op een access-poort](cisco-port-security-basis-configuratie)
- [Cisco Port Security: violation modes shutdown, restrict en protect](cisco-port-security-violation-modes)
