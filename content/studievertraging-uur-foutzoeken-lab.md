---
id: studievertraging-foutzoeken-lab
title: "Fout zoeken bij Onderwerp 1: Lab (devices aanmaken, kabels, ping): 5 kapotte netwerken repareren in Jip-en-Janneke taal"
category: studievertraging-uur
subcategory: Fout zoeken
description: Leer stap voor stap 5 veelvoorkomende lab-storingen in Packet Tracer opsporen en oplossen met echte show-commando's in simpele taal.
kind: procedure
platform: Cisco IOS op Catalyst 2960 en Packet Tracer
version: Packet Tracer 8.x / Cisco IOS 15
difficulty: beginner
tech: [Packet Tracer, Cisco IOS, Catalyst 2960, PC, Ethernet, Ping]
tags: [fout zoeken, troubleshooting, lab, packet tracer, kabels, ping, interfaces, studievertraging, jip en janneke, oefenen]
wp: [B1-K2-W1, B1-K2-W2]
related: [studievertraging-studieplan, studievertraging-oefenen-lab, cisco-packet-tracer-werken-met, cisco-diagnose-ping-werkt-niet, cisco-interface-status-up-down-betekenis]
rights: Oefenen in Packet Tracer vereist geen speciale rechten
status: practice
errorcodes: []
source: Cisco Networking Academy (CCNA leerstof) | https://www.netacad.com/ | general | 2026-12-17
---

## Waarom fouten zoeken je het meeste leert

Als een netwerk in één keer werkt, leer je maar een klein beetje. Pas als een lampje **rood** blijft of een `ping` steeds `Request timed out` geeft, ga je echt snappen hoe alles werkt. Zie het als een lekke fietsband plakken: pas als je hem zelf repareert, weet je hoe het wiel in elkaar zit.

Hieronder krijg je **5 kleine kapotte netwerken** uit Packet Tracer. Bij elke situatie zie je wat er misgaat en welke `show`-commando's je op de switch typt. Raad eerst zelf de oorzaak, en kijk pas daarna onder **Antwoord**!

> [!INFO] Alle commando's werken op een **Cisco Catalyst 2960**-switch in **Packet Tracer**. De `show`-commando's lezen alleen uit en veranderen niets.

## De vaste 4-stappen-aanpak

Rondklikken op goed geluk kost veel tijd. Gebruik bij elke storing deze 4 stappen:

1. **Eerst kijken:** Kijk naar de lampjes (groen, oranje of rood) en lees met `show`-commando's af wat de switch ziet.
2. **Dan denken:** Vergelijk wat je ziet met hoe het *hoort*. Klopt de kabel? Staat de poort aan? Zit iedereen in dezelfde IP-straat?
3. **Dan één ding veranderen:** Pas steeds maar één ding tegelijk aan, zodat je weet wat de oplossing was.
4. **Dan opnieuw controleren:** Typ het `show`-commando nog eens en test opnieuw met `ping`.

> [!TIP] Is een lampje **oranje**? Geen paniek: de switch start dan nog op (30 seconden). Klik onderaan op **Fast Forward Time** voordat je gaat foutzoeken.

***

## Situatie 1: Het rode lampje bij PC1

**Symptoom:** `PC1` zit met een rechte kabel (Straight-Through) op `FastEthernet0/1` van switch `S1`. Het lampje bij `PC2` (`Fa0/2`) is groen, maar bij `PC1` blijft het **rood**. Pingen vanaf `PC1` geeft `Request timed out`.

Je opent de CLI van `S1` en bekijkt alle poorten:

```cisco safe
S1> enable
S1# show ip interface brief
```

Uitvoer:

```text output
Interface              IP-Address      OK? Method Status                Protocol
FastEthernet0/1        unassigned      YES unset  administratively down down
FastEthernet0/2        unassigned      YES unset  up                    up
Vlan1                  192.168.10.2    YES manual up                    up
```

Vergelijk **Status** bij `FastEthernet0/1` met `FastEthernet0/2`. Wat is er mis?

#### Antwoord (pas kijken als je het zelf geprobeerd hebt)

**Oorzaak:** `FastEthernet0/1` staat op `administratively down`. Iemand heeft de poort handmatig **uitgezet** (`shutdown`). Zie het als een stekkerdoos waarvan het rode knopje op **uit** staat.

**Fix:** Zet de poort weer aan:

```cisco change
S1# configure terminal
S1(config)# interface fastethernet0/1
S1(config-if)# no shutdown
S1(config-if)# end
```

Klik op **Fast Forward Time** en check opnieuw met `show ip interface brief`: er staat nu `up` en `up`.

***

## Situatie 2: Twee switches willen niet met elkaar praten

**Symptoom:** `PC1` zit op `S1` (`Fa0/1`) en `PC2` op `S2` (`Fa0/2`). Tussen `S1` (`Fa0/24`) en `S2` (`Fa0/24`) ligt een kabel, maar beide lampjes blijven **rood**. Pingen van `PC1` naar `PC2` mislukt.

Je bekijkt op `S1` de poortstatus:

```cisco safe
S1# show interfaces status
```

Uitvoer:

```text output
Port      Name               Status       Vlan       Duplex  Speed Type
Fa0/1                        connected    1          a-full  a-100 10/100BaseTX
Fa0/24                       notconnect   1          auto    auto  10/100BaseTX
```

Er staat `notconnect` (geen verbinding), en **niet** `disabled`. De poort staat dus wel aan, maar ziet geen signaal. Wat is er fout?

#### Antwoord (pas kijken als je het zelf geprobeerd hebt)

**Oorzaak:** Er ligt een **verkeerde kabel** (straight-through) tussen de switches. Twee switches zijn **dezelfde** apparaten en hebben in Packet Tracer een **Copper Cross-Over** kabel (zwarte gestippelde lijn) nodig. Zonder gekruiste draadjes praten ze allebei over dezelfde lijn en horen ze elkaar niet.

> [!LET OP] Echte moderne switches lossen dit vaak zelf op met Auto-MDIX. In Packet Tracer is de 2960 strenger: kies tussen twee switches altijd zelf een **Copper Cross-Over** kabel.

**Fix:** Vervang de kabel tussen `S1` (`Fa0/24`) en `S2` (`Fa0/24`) door een **Copper Cross-Over** kabel. Zet daarna op `S1` een duidelijke naam op de poort en zorg dat hij aanstaat:

```cisco change
S1# configure terminal
S1(config)# interface fastethernet0/24
S1(config-if)# description Uplink naar S2
S1(config-if)# no shutdown
S1(config-if)# end
```

Klik op **Fast Forward Time** en check met `show interfaces status`: `Fa0/24` is nu `connected`.

***

## Situatie 3: Alle lampjes groen, maar de switch reageert niet op ping

**Symptoom:** `PC1` (`192.168.10.10`, masker `255.255.255.0`) kan `PC2` (`192.168.10.11`) pingen en alle lampjes zijn groen. Toch geeft `ping 192.168.10.2` (naar `S1`) vier keer `Request timed out`.

Je kijkt op `S1` naar het IP-overzicht:

```cisco safe
S1# show ip interface brief
```

Uitvoer:

```text output
Interface              IP-Address      OK? Method Status                Protocol
FastEthernet0/1        unassigned      YES unset  up                    up
FastEthernet0/2        unassigned      YES unset  up                    up
Vlan1                  192.168.20.2    YES manual up                    up
```

Vergelijk het IP-adres achter `Vlan1` met dat van `PC1` (`192.168.10.10`). Zie je het verschil?

#### Antwoord (pas kijken als je het zelf geprobeerd hebt)

**Oorzaak:** Er staat een **typfout in het IP-adres** van de switch. `PC1` woont in straat `192.168.10`, maar `S1` staat op `192.168.20.2` (straat `.20.`). Zonder router kunnen twee verschillende straten elkaar niet bereiken.

**Fix:** Zet het goede IP-adres op `interface vlan 1`:

```cisco change
S1# configure terminal
S1(config)# interface vlan 1
S1(config-if)# ip address 192.168.10.2 255.255.255.0
S1(config-if)# no shutdown
S1(config-if)# end
```

Test opnieuw met `ping 192.168.10.2` vanaf `PC1`: nu krijg je direct `Reply` terug.

***

## Situatie 4: PC1 en PC2 op dezelfde switch zien elkaar niet

**Symptoom:** Je hergebruikt switch `S1` uit een oud lab. `PC1` (`192.168.10.10`) zit op `Fa0/1` en `PC2` (`192.168.10.11`) op `Fa0/2`. Beide lampjes zijn groen en de IP-adressen kloppen, maar `ping 192.168.10.11` vanaf `PC1` geeft `Request timed out`.

Je bekijkt op `S1` de poorttabel:

```cisco safe
S1# show interfaces status
```

Uitvoer:

```text output
Port      Name               Status       Vlan       Duplex  Speed Type
Fa0/1     PC1                connected    1          a-full  a-100 10/100BaseTX
Fa0/2     PC2                connected    99         a-full  a-100 10/100BaseTX
```

Kijk naar de kolom **Vlan** bij `Fa0/1` en `Fa0/2`. Waarom horen de PC's elkaar niet?

#### Antwoord (pas kijken als je het zelf geprobeerd hebt)

**Oorzaak:** Poort `Fa0/2` zit nog in **VLAN 99**, terwijl `Fa0/1` in het standaard-VLAN (**VLAN 1**) zit. Zie een VLAN als een aparte kamer op dezelfde switch: `PC1` zit in kamer 1 en `PC2` in kamer 99. Door de dichte muur ertussen kunnen ze elkaar niet pingen.

**Fix:** Zet `FastEthernet0/2` terug in het standaardgroepje `vlan 1`:

```cisco change
S1# configure terminal
S1(config)# interface fastethernet0/2
S1(config-if)# switchport mode access
S1(config-if)# switchport access vlan 1
S1(config-if)# end
```

Klik op **Fast Forward Time**, check met `show interfaces status` of beide poorten op VLAN `1` staan, en ping opnieuw.

***

## Situatie 5: Na herstarten is alles ineens weer weg

**Symptoom:** Gisteren heette je switch netjes `S1` en werkte `ping 192.168.10.2`. Vandaag herstart je de switch en ineens heet hij weer `Switch` en werkt de ping niet meer.

Je kijkt op de switch wat er echt is opgeslagen:

```cisco safe
Switch> enable
Switch# show startup-config
```

Uitvoer:

```text output
startup-config is not present
```

Waarom is alles verdwenen na het herstarten?

#### Antwoord (pas kijken als je het zelf geprobeerd hebt)

**Oorzaak:** Alles wat je typt komt eerst in het tijdelijke geheugen (`running-config`, zeg maar een **kladblaadje**). Gaat de stroom eraf, dan waait dat weg. Je bent vergeten op te slaan in het vaste geheugen (`startup-config`, de **ordner**).

**Fix:** Stel naam en IP opnieuw in en sla daarna **direct op**:

```cisco change
Switch# configure terminal
Switch(config)# hostname S1
S1(config)# interface vlan 1
S1(config-if)# ip address 192.168.10.2 255.255.255.0
S1(config-if)# no shutdown
S1(config-if)# end
S1# copy running-config startup-config
```

Druk op **Enter** bij `Destination filename [startup-config]?`. Controleer met `show startup-config`: nu blijft je werk bewaard!

***

## Aftekenlijst

Vink af wat je na deze 5 storingen zelf kunt oplossen:

- [ ] Ik gebruik de 4-stappen-aanpak: eerst kijken, dan denken, één ding veranderen en opnieuw controleren.
- [ ] Ik herken het verschil tussen `administratively down` (poort uitgezet) en `notconnect` (kabel los of verkeerde kabel).
- [ ] Ik weet dat twee switches in Packet Tracer een **Copper Cross-Over** kabel nodig hebben.
- [ ] Ik kan met `show ip interface brief` een typfout in het IP-adres van `Vlan1` vinden en herstellen.
- [ ] Ik kan met `show interfaces status` zien of twee poorten wel in hetzelfde VLAN zitten.
- [ ] Ik weet waarom ik altijd `copy running-config startup-config` moet gebruiken voordat ik een switch herstart.

## Handige vervolgstappen

- Terug naar het overzicht: [Studieplan](studievertraging-studieplan)
- Nog even rustig de basis herhalen: [Onderwerp 1: Lab (devices aanmaken, kabels, ping)](studievertraging-oefenen-lab)
- Meer leren over lampjes en poortstatussen: [Interface status up/down betekenis](cisco-interface-status-up-down-betekenis)
- Dieper duiken in ping-storingen: [Diagnose: ping werkt niet](cisco-diagnose-ping-werkt-niet)
