---
id: studievertraging-foutzoeken-vlan
title: "Fout zoeken bij Onderwerp 3: VLAN: 5 kapotte netwerken repareren in Jip-en-Janneke taal"
category: studievertraging-uur
subcategory: Fout zoeken
description: Oefen het opsporen en oplossen van 5 veelvoorkomende VLAN-storingen op een Cisco-switch met een vaste 4-stappen-aanpak in makkelijke taal.
kind: procedure
platform: Cisco IOS op Catalyst-switches (Layer 2) en Packet Tracer
version: IEEE 802.1Q VLAN-configuratie
difficulty: beginner
tech: [VLAN, Cisco IOS, Catalyst, Packet Tracer]
tags: [vlan, fout zoeken, troubleshooting, show vlan brief, show interfaces status, show ip interface brief, switchport access vlan, svi, studievertraging, jip en janneke, oefenen]
wp: [B1-K2-W1, B1-K2-W2]
related: [studievertraging-studieplan, studievertraging-oefenen-vlan, cisco-vlan-aanmaken-toewijzen, cisco-vlan-verwijderen-inactieve-poorten, cisco-show-vlan-trunk-status]
rights: Oefenen in Packet Tracer vereist geen speciale rechten
status: practice
errorcodes: []
source: Cisco Networking Academy (CCNA leerstof) | https://www.netacad.com/ | general | 2026-12-17
---

## Waarom fouten zoeken je het meeste leert

Een netwerk vanaf nul bouwen is net als een IKEA-kast in elkaar zetten met het boekje erbij. Je volgt de stapjes en meestal lukt het. Maar als een deurtje daarna niet dichtgaat, moet je zelf uitzoeken *waarom*. Dáár leer je pas echt hoe de kast werkt.

Bij een switch is dat precies zo. Als een ping niet aankomt, moet je rustig kijken hoe de switch denkt. Zit de poort in het goede klaslokaal (VLAN)? Staat de poort wel aan? Hoe vaker je zulke storingen oplost, hoe sneller je ze op school of stage herkent.

> [!INFO] We gebruiken hier dezelfde opstelling als bij [Onderwerp 3: VLAN](studievertraging-oefenen-vlan): één Cisco 2960-switch (`SW1`) met VLAN 10 (`Docenten`, `192.168.10.0/24`), VLAN 20 (`Studenten`, `192.168.20.0/24`) en VLAN 30 (`Gasten`, `192.168.30.0/24`).

## De vaste 4-stappen-aanpak

Typ nooit zomaar commando's op de gok. Gebruik bij elke storing dit vaste recept:

1. **Eerst kijken:** Verzamel bewijs met `show`-commando's. Die veranderen niets; het is net als met een zaklamp in de meterkast kijken.
2. **Dan denken:** Vergelijk wat je *ziet* met wat je *verwacht*. Zit de poort in het juiste VLAN? Staat de deur open?
3. **Dan één ding veranderen:** Los precies die ene fout op. Niet vijf dingen tegelijk.
4. **Dan opnieuw controleren:** Draai je `show`-commando nog eens en test opnieuw met `ping`.

> [!TIP] Lees bij elke situatie eerst het symptoom en de uitvoer. Probeer zelf de oorzaak te vinden voordat je het antwoord bekijkt.

***

## Situatie 1: PC2 kan PC1 ineens niet meer pingen

**Symptoom:** `PC1` (`192.168.10.1` op `Fa0/1`) en `PC2` (`192.168.10.2` op `Fa0/2`) horen allebei bij **VLAN 10 (Docenten)**. Alle kabels zitten vast en de lampjes zijn groen, maar `ping 192.168.10.2` geeft `Request timed out`.

**Stap 1: Eerst kijken**

```cisco safe
SW1# show vlan brief
```

**Voorbeelduitvoer:**

```text output
VLAN Name                             Status    Ports
---- -------------------------------- --------- -------------------------------
1    default                          active    Fa0/2, Fa0/5, Fa0/6
10   Docenten                         active    Fa0/1
20   Studenten                        active    Fa0/3, Fa0/4
```

Waarom kunnen `PC1` en `PC2` elkaar niet bereiken, terwijl hun IP-adressen wel bij elkaar passen?

#### Antwoord (pas kijken als je het zelf geprobeerd hebt)

**Oorzaak:** `Fa0/1` zit in VLAN 10 (`Docenten`), maar `Fa0/2` zit nog in **VLAN 1 (`default`)**. Ze zitten dus in twee aparte klaslokalen! Zonder router laat een switch geen verkeer door tussen verschillende VLAN's.

**De fix:** Zet `Fa0/2` als access-poort in VLAN 10:

```cisco change
SW1# configure terminal
SW1(config)# interface fastethernet0/2
SW1(config-if)# switchport mode access
SW1(config-if)# switchport access vlan 10
SW1(config-if)# end
```

**Opnieuw controleren:** Typ `show vlan brief`. Nu staan `Fa0/1` en `Fa0/2` samen bij VLAN 10 en slaagt de ping.

***

## Situatie 2: Alle studenten zijn offline na een "opruimactie"

**Symptoom:** `PC3` (`Fa0/3`) en `PC4` (`Fa0/4`) zitten in **VLAN 20 (Studenten)**. Een collega ruimde net een oud VLAN op, en sindsdien hebben alle studenten geen netwerk meer. Zelfs naar elkaar pingen lukt niet.

**Stap 1: Eerst kijken**

```cisco safe
SW1# show vlan brief
SW1# show interfaces status
```

**Voorbeelduitvoer van `show vlan brief`:**

```text output
VLAN Name                             Status    Ports
---- -------------------------------- --------- -------------------------------
1    default                          active    Fa0/5, Fa0/6
10   Docenten                         active    Fa0/1, Fa0/2
```

**Voorbeelduitvoer van `show interfaces status`:**

```text output
Port   Name   Status     Vlan  Duplex  Speed Type
Fa0/1         connected  10    a-full  a-100 10/100BaseTX
Fa0/3         inactive   20    auto    auto  10/100BaseTX
Fa0/4         inactive   20    auto    auto  10/100BaseTX
```

Wat valt je op bij `Fa0/3` en `Fa0/4`?

#### Antwoord (pas kijken als je het zelf geprobeerd hebt)

**Oorzaak:** De collega heeft `no vlan 20` getypt terwijl de poorten er nog in zaten. Een switch zet die poorten **niet** terug naar VLAN 1. Ze blijven gekoppeld aan nummer 20, maar krijgen de status `inactive` (op pauze) en laten niets meer door.

**De fix:** Maak VLAN 20 opnieuw aan. Zodra het klaslokaal weer bestaat, worden `Fa0/3` en `Fa0/4` vanzelf weer `connected`:

```cisco change
SW1# configure terminal
SW1(config)# vlan 20
SW1(config-vlan)# name Studenten
SW1(config-vlan)# end
```

**Opnieuw controleren:** Draai `show vlan brief` en `show interfaces status`. VLAN 20 staat weer in de lijst en de studenten kunnen weer pingen.

***

## Situatie 3: De nieuwe printer in VLAN 10 blijft doodstil

**Symptoom:** Een nieuwe printer (`192.168.10.50`) zit op `Fa0/5` en is al netjes in **VLAN 10** gezet. Toch kan niemand printen of pingen. Het lampje bij `Fa0/5` blijft rood (uit).

**Stap 1: Eerst kijken**

```cisco safe
SW1# show vlan brief
SW1# show ip interface brief
```

**Voorbeelduitvoer van `show vlan brief`:**

```text output
VLAN Name                             Status    Ports
---- -------------------------------- --------- -------------------------------
10   Docenten                         active    Fa0/1, Fa0/2, Fa0/5
```

**Voorbeelduitvoer van `show ip interface brief`:**

```text output
Interface         IP-Address   OK? Method Status                Protocol
FastEthernet0/1   unassigned   YES unset  up                    up
FastEthernet0/5   unassigned   YES unset  administratively down down
```

Waarom werkt de printer niet, terwijl het VLAN wel klopt?

#### Antwoord (pas kijken als je het zelf geprobeerd hebt)

**Oorzaak:** `Fa0/5` zit in het juiste klaslokaal, maar de schakelaar van de poort staat uit! `administratively down` betekent dat iemand de poort ooit handmatig heeft uitgezet met `shutdown` (wat vaak gebeurt bij lege poorten) en hem vergeten is aan te zetten.

**De fix:** Zet `Fa0/5` weer aan:

```cisco change
SW1# configure terminal
SW1(config)# interface fastethernet0/5
SW1(config-if)# no shutdown
SW1(config-if)# end
```

**Opnieuw controleren:** Controleer met `show ip interface brief` of `FastEthernet0/5` op `up / up` staat. Daarna lukt de ping naar `192.168.10.50`.

***

## Situatie 4: Het hele gasten-VLAN doet niets

**Symptoom:** Op `Fa0/6` en `Fa0/7` hangen twee gastenlaptops (`192.168.30.1` en `192.168.30.2`) in **VLAN 30 (Gasten)**. Beide poorten staan op `up / up`, maar de laptops kunnen elkaar niet pingen.

**Stap 1: Eerst kijken**

```cisco safe
SW1# show vlan brief
```

**Voorbeelduitvoer:**

```text output
VLAN Name                             Status    Ports
---- -------------------------------- --------- -------------------------------
10   Docenten                         active    Fa0/1, Fa0/2, Fa0/5
20   Studenten                        active    Fa0/3, Fa0/4
30   Gasten                           act/lshut Fa0/6, Fa0/7
```

> [!LET OP] Afhankelijk van het switch-model of de IOS-versie kun je hier ook `suspended` zien (bij `state suspend`). In Packet Tracer op een 2960-switch krijg je bij `shutdown` in een VLAN de status `act/lshut`.

Wat betekent `act/lshut` achter VLAN 30?

#### Antwoord (pas kijken als je het zelf geprobeerd hebt)

**Oorzaak:** Het hele klaslokaal (VLAN 30) zit op slot! `act/lshut` betekent *active / locally shutdown*: een beheerder heeft in `vlan 30` het commando `shutdown` getypt. Dan werkt geen enkele poort in VLAN 30 meer, ook al staan de losse poorten gewoon aan.

**De fix:** Haal VLAN 30 van het slot met `no shutdown`:

```cisco change
SW1# configure terminal
SW1(config)# vlan 30
SW1(config-vlan)# no shutdown
SW1(config-vlan)# end
```

**Opnieuw controleren:** Draai `show vlan brief`. Achter `30 Gasten` staat nu weer `active` en de laptops kunnen elkaar pingen.

***

## Situatie 5: De beheerder kan de switch zelf niet pingen

**Symptoom:** `PC1` (`192.168.10.1`) en `PC2` (`192.168.10.2`) kunnen elkaar prima pingen in VLAN 10. De beheerder gaf `SW1` een beheeradres op `interface vlan 10` (`192.168.10.254`), maar een ping vanaf `PC1` naar `192.168.10.254` faalt.

**Stap 1: Eerst kijken**

```cisco safe
SW1# show ip interface brief
```

**Voorbeelduitvoer:**

```text output
Interface         IP-Address      OK? Method Status                Protocol
FastEthernet0/1   unassigned      YES unset  up                    up
FastEthernet0/2   unassigned      YES unset  up                    up
Vlan1             unassigned      YES unset  administratively down down
Vlan10            192.168.10.254  YES manual administratively down down
```

Kijk naar de onderste regel bij `Vlan10`. Wat is hier vergeten?

#### Antwoord (pas kijken als je het zelf geprobeerd hebt)

**Oorzaak:** De virtuele netwerkkaart van de switch (**SVI**, `interface vlan 10`) heeft wel een IP-adres, maar staat nog op `administratively down`. Net als een nieuwe deur die nog dicht zit, moet je een SVI eerst openen met `no shutdown`.

**De fix:** Zet `interface vlan 10` aan:

```cisco change
SW1# configure terminal
SW1(config)# interface vlan 10
SW1(config-if)# no shutdown
SW1(config-if)# end
```

**Opnieuw controleren:** Typ `show ip interface brief`. Bij `Vlan10` staat nu `up / up` en de ping vanaf `PC1` naar `192.168.10.254` werkt.

> [!TIP] Blijft `Vlan10` op `up / down` staan? Dan zit er nog geen enkele werkende (actieve) poort in VLAN 10. Zodra één aangesloten pc in VLAN 10 actief is, springt de SVI naar `up / up`.

***

## Aftekenlijst

Vink aan wat je nu zelfstandig kunt:

- [ ] Ik gebruik de 4-stappen-aanpak: eerst kijken, dan denken, dan één ding veranderen, dan opnieuw controleren.
- [ ] Ik zie met `show vlan brief` of een poort in het verkeerde VLAN zit.
- [ ] Ik herken `inactive` in `show interfaces status` bij een verwijderd VLAN en kan het herstellen.
- [ ] Ik zie met `show ip interface brief` of een poort of SVI (`interface vlan`) op `administratively down` staat.
- [ ] Ik herken een uitgezet VLAN (`act/lshut` of `suspended`) en zet het weer aan met `no shutdown`.

## Handige vervolgstappen

- Terug naar het overzicht: [Studieplan](studievertraging-studieplan)
- De basis nog eens rustig herhalen: [Onderwerp 3: VLAN](studievertraging-oefenen-vlan)
- Meer diepgang over verwijderde VLAN's: [Cisco VLAN verwijderen en inactieve poorten](cisco-vlan-verwijderen-inactieve-poorten)
